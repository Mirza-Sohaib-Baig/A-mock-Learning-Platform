import { WebinarStatus } from '../../learner/entities/webinar.entity';
import { MeetingPlatform } from '../../../common/enums/meeting-platform.enum';

export class WebinarResponseDto {
  webinarId: string;
  title: string;
  description: string | null;
  scheduledDate: string;
  duration: number;
  instructorId: string;
  instructorName?: string;
  meetingLink: string | null;
  meetingId: string | null;
  passcode: string | null;
  meetingPlatform: MeetingPlatform | null;
  maxCapacity: number;
  currentRegistrations: number;
  availableSlots: number;
  status: WebinarStatus;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
  registrationStatus?: 'registered' | 'attended' | 'cancelled' | 'no_show' | null;
  isRegistered?: boolean;
}


