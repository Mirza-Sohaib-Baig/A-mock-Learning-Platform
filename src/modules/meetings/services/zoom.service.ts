import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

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
export class ZoomService {
  private readonly logger = new Logger(ZoomService.name);
  private axiosInstance: AxiosInstance;
  private accountId: string;
  private clientId: string;
  private clientSecret: string;
  private accessToken: string | null = null;
  private tokenExpiry: Date | null = null;

  constructor(private configService: ConfigService) {
    this.initializeZoom();
  }

  private initializeZoom() {
    try {
      this.accountId = this.configService.get<string>('ZOOM_ACCOUNT_ID') || '';
      this.clientId = this.configService.get<string>('ZOOM_CLIENT_ID') || '';
      this.clientSecret =
        this.configService.get<string>('ZOOM_CLIENT_SECRET') || '';

      if (!this.accountId || !this.clientId || !this.clientSecret) {
        this.logger.warn(
          'Zoom credentials not configured. Zoom integration will be disabled.',
        );
        return;
      }

      this.axiosInstance = axios.create({
        baseURL: 'https://api.zoom.us/v2',
      });

      this.logger.log('Zoom API initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize Zoom API', error);
    }
  }

  private async getAccessToken(): Promise<string> {
    // Check if we have a valid token
    if (this.accessToken && this.tokenExpiry && new Date() < this.tokenExpiry) {
      return this.accessToken as string; // Type assertion since we've checked it's not null
    }

    if (!this.accountId || !this.clientId || !this.clientSecret) {
      throw new BadRequestException('Zoom integration is not configured');
    }

    try {
      // Zoom uses Server-to-Server OAuth
      const credentials = Buffer.from(
        `${this.clientId}:${this.clientSecret}`,
      ).toString('base64');

      const response = await axios.post(
        `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${this.accountId}`,
        {},
        {
          headers: {
            Authorization: `Basic ${credentials}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        },
      );

      const token = response.data.access_token;
      if (!token) {
        throw new BadRequestException('Failed to get access token from Zoom');
      }

      this.accessToken = token;
      // Set expiry to 50 minutes (tokens typically last 1 hour)
      this.tokenExpiry = new Date(Date.now() + 50 * 60 * 1000);

      return token; // Return the validated token directly
    } catch (error: any) {
      this.logger.error('Failed to get Zoom access token', error);
      throw new BadRequestException(
        `Failed to authenticate with Zoom: ${error.message}`,
      );
    }
  }

  async createMeeting(options: CreateMeetingOptions): Promise<MeetingDetails> {
    if (!this.axiosInstance) {
      throw new BadRequestException(
        'Zoom integration is not configured. Please set up ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, and ZOOM_CLIENT_SECRET in your environment variables.',
      );
    }

    try {
      const accessToken = await this.getAccessToken();

      // Calculate duration in minutes
      const duration = Math.round(
        (options.endTime.getTime() - options.startTime.getTime()) / (1000 * 60),
      );

      const meetingData = {
        topic: options.title,
        type: 2, // Scheduled meeting
        start_time: options.startTime.toISOString().replace(/\.\d{3}Z$/, 'Z'),
        duration: duration,
        timezone: options.timezone || 'UTC',
        agenda: options.description || '',
        settings: {
          host_video: true,
          participant_video: true,
          join_before_host: false,
          mute_upon_entry: false,
          waiting_room: false,
          approval_type: 0, // Automatically approve
          audio: 'both', // Both telephony and VoIP
          auto_recording: 'none',
          enforce_login: false,
        },
      };

      const response = await this.axiosInstance.post(
        '/users/me/meetings',
        meetingData,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        },
      );

      const meeting = response.data;
      const meetingLink = meeting.join_url;
      const meetingId = meeting.id.toString();
      const passcode = meeting.password || undefined;

      if (!meetingLink) {
        throw new BadRequestException('Failed to create Zoom meeting link');
      }

      return {
        meetingLink,
        meetingId,
        passcode,
        dialInNumber:
          meeting.settings?.audio_conference_info?.toll_free_numbers?.[0] ||
          undefined,
        organizerEmail: meeting.host_email,
      };
    } catch (error: any) {
      this.logger.error('Failed to create Zoom meeting', error);
      throw new BadRequestException(
        `Failed to create Zoom meeting: ${error.response?.data?.message || error.message}`,
      );
    }
  }

  async updateMeeting(
    meetingId: string,
    options: Partial<CreateMeetingOptions>,
  ): Promise<MeetingDetails> {
    if (!this.axiosInstance) {
      throw new BadRequestException('Zoom integration is not configured');
    }

    try {
      const accessToken = await this.getAccessToken();

      const updateData: any = {};

      if (options.title) updateData.topic = options.title;
      if (options.description !== undefined)
        updateData.agenda = options.description || '';
      if (options.startTime) {
        updateData.start_time = options.startTime
          .toISOString()
          .replace(/\.\d{3}Z$/, 'Z');
      }
      if (options.endTime && options.startTime) {
        const duration = Math.round(
          (options.endTime.getTime() - options.startTime.getTime()) /
            (1000 * 60),
        );
        updateData.duration = duration;
      }

      const response = await this.axiosInstance.patch(
        `/meetings/${meetingId}`,
        updateData,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        },
      );

      const meeting = response.data;
      const meetingLink = meeting.join_url || '';

      return {
        meetingLink,
        meetingId: meeting.id?.toString() || meetingId,
        passcode: meeting.password || undefined,
        dialInNumber:
          meeting.settings?.audio_conference_info?.toll_free_numbers?.[0] ||
          undefined,
        organizerEmail: meeting.host_email,
      };
    } catch (error: any) {
      this.logger.error('Failed to update Zoom meeting', error);
      throw new BadRequestException(
        `Failed to update Zoom meeting: ${error.response?.data?.message || error.message}`,
      );
    }
  }

  async deleteMeeting(meetingId: string): Promise<void> {
    if (!this.axiosInstance) {
      throw new BadRequestException('Zoom integration is not configured');
    }

    try {
      const accessToken = await this.getAccessToken();

      await this.axiosInstance.delete(`/meetings/${meetingId}`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
    } catch (error: any) {
      this.logger.error('Failed to delete Zoom meeting', error);
      throw new BadRequestException(
        `Failed to delete Zoom meeting: ${error.response?.data?.message || error.message}`,
      );
    }
  }

  isConfigured(): boolean {
    return (
      !!this.axiosInstance &&
      !!this.accountId &&
      !!this.clientId &&
      !!this.clientSecret
    );
  }
}
