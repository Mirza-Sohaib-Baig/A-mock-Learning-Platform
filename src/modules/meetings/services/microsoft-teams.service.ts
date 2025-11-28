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
      const clientSecret = this.configService.get<string>(
        'MICROSOFT_CLIENT_SECRET',
      );
      this.organizerEmail =
        this.configService.get<string>('MICROSOFT_ORGANIZER_EMAIL') || '';

      if (!tenantId || !clientId || !clientSecret) {
        this.logger.warn(
          'Microsoft Teams credentials not configured. Microsoft Teams integration will be disabled.',
        );
        return;
      }

      const credential = new ClientSecretCredential(
        tenantId,
        clientId,
        clientSecret,
      );
      const authProvider = new TokenCredentialAuthenticationProvider(
        credential,
        {
          scopes: ['https://graph.microsoft.com/.default'],
        },
      );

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
      throw new BadRequestException(
        'MICROSOFT_ORGANIZER_EMAIL is required for creating Teams meetings',
      );
    }

    try {
      // First, verify the user exists and get their details
      let userObjectId: string | null = null;
      let userPrincipalName: string | null = null;
      try {
        const user = await this.graphClient
          .api(`/users/${this.organizerEmail}`)
          .get();
        userObjectId = user.id;
        userPrincipalName = user.userPrincipalName;
        this.logger.debug(
          `Found organizer user: ${user.displayName} (${user.userPrincipalName}, ID: ${user.id})`,
        );

        // Update organizerEmail to use the verified UPN if different
        if (userPrincipalName && userPrincipalName !== this.organizerEmail) {
          this.logger.debug(
            `Using user principal name "${userPrincipalName}" instead of "${this.organizerEmail}"`,
          );
        }
      } catch (userError: any) {
        if (userError.statusCode === 404) {
          throw new BadRequestException(
            `Organizer user "${this.organizerEmail}" not found in Azure AD. Please verify the MICROSOFT_ORGANIZER_EMAIL environment variable is correct and the user exists in your tenant.`,
          );
        }
        this.logger.warn(
          `Could not verify organizer user: ${userError.message}`,
        );
      }

      const onlineMeeting = {
        subject: options.title,
        startDateTime: options.startTime.toISOString(),
        endDateTime: options.endTime.toISOString(),
        participants: {
          attendees:
            options.attendeeEmails?.map((email) => ({
              upn: email,
              role: 'attendee',
            })) || [],
        },
      };

      // Use object ID if available, otherwise fall back to email/UPN
      const userIdentifier =
        userObjectId || userPrincipalName || this.organizerEmail;

      // Create online meeting
      const meeting = await this.graphClient
        .api(`/users/${userIdentifier}/onlineMeetings`)
        .post(onlineMeeting);

      const meetingLink = meeting.joinUrl || meeting.joinWebUrl;
      const meetingId = meeting.id;

      if (!meetingLink) {
        throw new BadRequestException(
          'Failed to create Microsoft Teams meeting link',
        );
      }

      return {
        meetingLink,
        meetingId,
        passcode: meeting.participants?.meetingInfo?.passcode,
        dialInNumber: meeting.audioConferencing?.tollNumber,
        organizerEmail: this.organizerEmail,
      };
    } catch (error: any) {
      this.logger.error('Failed to create Microsoft Teams meeting', error);

      // Handle Graph API errors with better messages
      if (error.statusCode === 404) {
        const errorMessage =
          error.body && typeof error.body === 'string'
            ? JSON.parse(error.body)?.message || ''
            : error.message || '';

        if (
          errorMessage.includes('user') ||
          errorMessage.includes('not found')
        ) {
          throw new BadRequestException(
            `Organizer user "${this.organizerEmail}" not found or doesn't have a valid Teams license. Please verify: 1) The user exists in Azure AD, 2) The user has a Microsoft Teams license, 3) The email address is correct.`,
          );
        }
        throw new BadRequestException(
          `Failed to create Microsoft Teams meeting: User "${this.organizerEmail}" not found or doesn't have Teams access. Status: 404. Please verify the organizer email and ensure the user has a valid Teams license.`,
        );
      }

      if (error.statusCode === 403) {
        // Extract error message from Graph API response
        let errorMessage = error.message || '';
        if (error.body) {
          try {
            const errorBody =
              typeof error.body === 'string'
                ? JSON.parse(error.body)
                : error.body;
            if (errorBody.message) {
              errorMessage = errorBody.message;
            }
          } catch (e) {
            // Ignore JSON parse errors
          }
        }

        // Check for specific Application Access Policy error
        if (
          errorMessage.includes('application access policy') ||
          errorMessage.includes('No application access policy found')
        ) {
          throw new BadRequestException(
            `Application Access Policy Error: Your organization has an Application Access Policy that is blocking this app from accessing user "${this.organizerEmail}". To fix this: 1) Contact your Microsoft 365 admin, 2) Add your app's Client ID (${this.configService.get<string>('MICROSOFT_CLIENT_ID') || 'from MICROSOFT_CLIENT_ID env var'}) to the Application Access Policy, or 3) Grant the policy to allow your app for this user. See: https://docs.microsoft.com/en-us/microsoftteams/teams-application-access-policies`,
          );
        }

        throw new BadRequestException(
          `Permission denied (403): The application doesn't have permission to create meetings for user "${this.organizerEmail}". Error: ${errorMessage}. Please ensure: 1) The app has "OnlineMeetings.ReadWrite.All" permission, 2) Admin consent has been granted, 3) No Application Access Policy is blocking the app.`,
        );
      }

      if (error.statusCode === 401) {
        throw new BadRequestException(
          `Authentication failed: Invalid credentials or expired token. Please verify MICROSOFT_TENANT_ID, MICROSOFT_CLIENT_ID, and MICROSOFT_CLIENT_SECRET are correct.`,
        );
      }

      // Extract error message from Graph API error
      let errorMessage = error.message || 'Unknown error';
      if (error.body) {
        try {
          const errorBody =
            typeof error.body === 'string'
              ? JSON.parse(error.body)
              : error.body;
          if (errorBody.message) {
            errorMessage = errorBody.message;
          } else if (errorBody.error?.message) {
            errorMessage = errorBody.error.message;
          }
        } catch (e) {
          // Ignore JSON parse errors
        }
      }

      throw new BadRequestException(
        `Failed to create Microsoft Teams meeting: ${errorMessage}${error.statusCode ? ` (Status: ${error.statusCode})` : ''}`,
      );
    }
  }

  async updateMeeting(
    meetingId: string,
    options: Partial<CreateMeetingOptions>,
  ): Promise<MeetingDetails> {
    if (!this.graphClient) {
      throw new BadRequestException(
        'Microsoft Teams integration is not configured',
      );
    }

    if (!this.organizerEmail) {
      throw new BadRequestException('MICROSOFT_ORGANIZER_EMAIL is required');
    }

    try {
      const updateData: any = {};

      if (options.title) updateData.subject = options.title;
      if (options.startTime)
        updateData.startDateTime = options.startTime.toISOString();
      if (options.endTime)
        updateData.endDateTime = options.endTime.toISOString();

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
      throw new BadRequestException(
        `Failed to update Microsoft Teams meeting: ${error.message}`,
      );
    }
  }

  async deleteMeeting(meetingId: string): Promise<void> {
    if (!this.graphClient) {
      throw new BadRequestException(
        'Microsoft Teams integration is not configured',
      );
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
      throw new BadRequestException(
        `Failed to delete Microsoft Teams meeting: ${error.message}`,
      );
    }
  }

  isConfigured(): boolean {
    return !!this.graphClient && !!this.organizerEmail;
  }
}
