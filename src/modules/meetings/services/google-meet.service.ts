import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { google } from 'googleapis';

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
export class GoogleMeetService {
  private readonly logger = new Logger(GoogleMeetService.name);
  private calendar: any;

  constructor(private configService: ConfigService) {
    this.initializeGoogleCalendar();
  }

  private initializeGoogleCalendar() {
    try {
      const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
      const clientSecret = this.configService.get<string>(
        'GOOGLE_CLIENT_SECRET',
      );
      const redirectUri = this.configService.get<string>('GOOGLE_REDIRECT_URI');
      const refreshToken = this.configService.get<string>(
        'GOOGLE_REFRESH_TOKEN',
      );

      if (!clientId || !clientSecret) {
        this.logger.warn(
          'Google Meet credentials not configured. Google Meet integration will be disabled.',
        );
        return;
      }

      const oauth2Client = new google.auth.OAuth2(
        clientId,
        clientSecret,
        redirectUri,
      );

      if (refreshToken) {
        oauth2Client.setCredentials({ refresh_token: refreshToken });
      }

      this.calendar = google.calendar({ version: 'v3', auth: oauth2Client });
      this.logger.log('Google Calendar API initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize Google Calendar API', error);
    }
  }

  async createMeeting(options: CreateMeetingOptions): Promise<MeetingDetails> {
    if (!this.calendar) {
      throw new BadRequestException(
        'Google Meet integration is not configured. Please set up GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REFRESH_TOKEN in your environment variables.',
      );
    }

    try {
      const event = {
        summary: options.title,
        description: options.description || '',
        start: {
          dateTime: options.startTime.toISOString(),
          timeZone: options.timezone || 'UTC',
        },
        end: {
          dateTime: options.endTime.toISOString(),
          timeZone: options.timezone || 'UTC',
        },
        conferenceData: {
          createRequest: {
            requestId: `meet-${Date.now()}-${Math.random().toString(36).substring(7)}`,
            conferenceSolutionKey: {
              type: 'hangoutsMeet',
            },
          },
        },
        attendees: options.attendeeEmails?.map((email) => ({ email })) || [],
      };

      const response = await this.calendar.events.insert({
        calendarId: 'primary',
        conferenceDataVersion: 1,
        requestBody: event,
      });

      const meetingLink =
        response.data.hangoutLink ||
        response.data.conferenceData?.entryPoints?.[0]?.uri;
      const meetingId = response.data.id;

      if (!meetingLink) {
        throw new BadRequestException('Failed to create Google Meet link');
      }

      return {
        meetingLink,
        meetingId,
        organizerEmail: response.data.organizer?.email,
      };
    } catch (error) {
      this.logger.error('Failed to create Google Meet', error);
      throw new BadRequestException(
        `Failed to create Google Meet: ${error.message}`,
      );
    }
  }

  async updateMeeting(
    meetingId: string,
    options: Partial<CreateMeetingOptions>,
  ): Promise<MeetingDetails> {
    if (!this.calendar) {
      throw new BadRequestException(
        'Google Meet integration is not configured',
      );
    }

    try {
      const event: any = {};

      if (options.title) event.summary = options.title;
      if (options.description !== undefined)
        event.description = options.description;
      if (options.startTime) {
        event.start = {
          dateTime: options.startTime.toISOString(),
          timeZone: options.timezone || 'UTC',
        };
      }
      if (options.endTime) {
        event.end = {
          dateTime: options.endTime.toISOString(),
          timeZone: options.timezone || 'UTC',
        };
      }

      const response = await this.calendar.events.patch({
        calendarId: 'primary',
        eventId: meetingId,
        requestBody: event,
      });

      const meetingLink =
        response.data.hangoutLink ||
        response.data.conferenceData?.entryPoints?.[0]?.uri;

      return {
        meetingLink: meetingLink || '',
        meetingId: response.data.id,
        organizerEmail: response.data.organizer?.email,
      };
    } catch (error) {
      this.logger.error('Failed to update Google Meet', error);
      throw new BadRequestException(
        `Failed to update Google Meet: ${error.message}`,
      );
    }
  }

  async deleteMeeting(meetingId: string): Promise<void> {
    if (!this.calendar) {
      throw new BadRequestException(
        'Google Meet integration is not configured',
      );
    }

    try {
      await this.calendar.events.delete({
        calendarId: 'primary',
        eventId: meetingId,
      });
    } catch (error) {
      this.logger.error('Failed to delete Google Meet', error);
      throw new BadRequestException(
        `Failed to delete Google Meet: ${error.message}`,
      );
    }
  }

  isConfigured(): boolean {
    return !!this.calendar;
  }
}
