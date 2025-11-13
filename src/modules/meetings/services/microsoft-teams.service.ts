import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from '@microsoft/microsoft-graph-client';
import { TokenCredentialAuthenticationProvider } from '@microsoft/microsoft-graph-client/authProviders/azureTokenCredentials';
import { ClientSecretCredential } from '@azure/identity';

export interface CreateMeetingOptions {
  title: string;
  description?: string;
  startTime: Date;
  endTime: Date;
  timezone?: string;
  attendeeEmails?: string[];
}

export interface MeetingDetails {
  meetingLink: string;
  meetingId: string;
  passcode?: string;
  dialInNumber?: string;
  organizerEmail?: string;
}

@Injectable()
export class MicrosoftTeamsService {
  private readonly logger = new Logger(MicrosoftTeamsService.name);
  private graphClient: any;
  private organizerEmail: string;

  constructor(private configService: ConfigService) {
    this.initializeMicrosoftGraph();
  }

  private initializeMicrosoftGraph() {
    try {
      const tenantId = this.configService.get<string>('MICROSOFT_TENANT_ID');
      const clientId = this.configService.get<string>('MICROSOFT_CLIENT_ID');
      const clientSecret = this.configService.get<string>('MICROSOFT_CLIENT_SECRET');
      this.organizerEmail = this.configService.get<string>('MICROSOFT_ORGANIZER_EMAIL') || '';

      if (!tenantId || !clientId || !clientSecret) {
        this.logger.warn('Microsoft Teams credentials not configured. Microsoft Teams integration will be disabled.');
        return;
      }

      const credential = new ClientSecretCredential(tenantId, clientId, clientSecret);
      const authProvider = new TokenCredentialAuthenticationProvider(credential, {
        scopes: ['https://graph.microsoft.com/.default'],
      });

      this.graphClient = Client.initWithMiddleware({ authProvider });
      this.logger.log('Microsoft Graph API initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize Microsoft Graph API', error);
    }
  }

  async createMeeting(options: CreateMeetingOptions): Promise<MeetingDetails> {
    if (!this.graphClient) {
      throw new BadRequestException(
        'Microsoft Teams integration is not configured. Please set up MICROSOFT_TENANT_ID, MICROSOFT_CLIENT_ID, MICROSOFT_CLIENT_SECRET, and MICROSOFT_ORGANIZER_EMAIL in your environment variables.',
      );
    }

    if (!this.organizerEmail) {
      throw new BadRequestException('MICROSOFT_ORGANIZER_EMAIL is required for creating Teams meetings');
    }

    try {
      const onlineMeeting = {
        subject: options.title,
        startDateTime: options.startTime.toISOString(),
        endDateTime: options.endTime.toISOString(),
        participants: {
          attendees: options.attendeeEmails?.map((email) => ({
            upn: email,
            role: 'attendee',
          })) || [],
        },
      };

      // Create online meeting
      const meeting = await this.graphClient
        .api(`/users/${this.organizerEmail}/onlineMeetings`)
        .post(onlineMeeting);

      const meetingLink = meeting.joinUrl || meeting.joinWebUrl;
      const meetingId = meeting.id;

      if (!meetingLink) {
        throw new BadRequestException('Failed to create Microsoft Teams meeting link');
      }

      return {
        meetingLink,
        meetingId,
        passcode: meeting.participants?.meetingInfo?.passcode,
        dialInNumber: meeting.audioConferencing?.tollNumber,
        organizerEmail: this.organizerEmail,
      };
    } catch (error) {
      this.logger.error('Failed to create Microsoft Teams meeting', error);
      throw new BadRequestException(`Failed to create Microsoft Teams meeting: ${error.message}`);
    }
  }

  async updateMeeting(meetingId: string, options: Partial<CreateMeetingOptions>): Promise<MeetingDetails> {
    if (!this.graphClient) {
      throw new BadRequestException('Microsoft Teams integration is not configured');
    }

    if (!this.organizerEmail) {
      throw new BadRequestException('MICROSOFT_ORGANIZER_EMAIL is required');
    }

    try {
      const updateData: any = {};

      if (options.title) updateData.subject = options.title;
      if (options.startTime) updateData.startDateTime = options.startTime.toISOString();
      if (options.endTime) updateData.endDateTime = options.endTime.toISOString();

      const meeting = await this.graphClient
        .api(`/users/${this.organizerEmail}/onlineMeetings/${meetingId}`)
        .patch(updateData);

      const meetingLink = meeting.joinUrl || meeting.joinWebUrl;

      return {
        meetingLink: meetingLink || '',
        meetingId: meeting.id,
        passcode: meeting.participants?.meetingInfo?.passcode,
        dialInNumber: meeting.audioConferencing?.tollNumber,
        organizerEmail: this.organizerEmail,
      };
    } catch (error) {
      this.logger.error('Failed to update Microsoft Teams meeting', error);
      throw new BadRequestException(`Failed to update Microsoft Teams meeting: ${error.message}`);
    }
  }

  async deleteMeeting(meetingId: string): Promise<void> {
    if (!this.graphClient) {
      throw new BadRequestException('Microsoft Teams integration is not configured');
    }

    if (!this.organizerEmail) {
      throw new BadRequestException('MICROSOFT_ORGANIZER_EMAIL is required');
    }

    try {
      await this.graphClient
        .api(`/users/${this.organizerEmail}/onlineMeetings/${meetingId}`)
        .delete();
    } catch (error) {
      this.logger.error('Failed to delete Microsoft Teams meeting', error);
      throw new BadRequestException(`Failed to delete Microsoft Teams meeting: ${error.message}`);
    }
  }

  isConfigured(): boolean {
    return !!this.graphClient && !!this.organizerEmail;
  }
}



