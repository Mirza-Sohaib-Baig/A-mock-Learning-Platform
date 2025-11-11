import { EventType, HostRole, EventStatus, EventVisibility, EventFormat, MeetingPlatform } from '../entities/event.entity';

export class EventResponseDto {
  id: string;
  title: string;
  description: string | null;
  type: EventType;
  hostId: string | null;
  hostName: string;
  hostRole: HostRole;
  meetingLink: string | null;
  meetingId: string | null;
  meetingPasscode: string | null;
  meetingPlatform: MeetingPlatform | null;
  imageUrl: string | null;
  startTime: string;
  endTime: string;
  capacity: number | null;
  seatsRemaining: number | null;
  isFull: boolean;
  priceCents: number | null;
  currency: string;
  registrationRequired: boolean;
  visibility: EventVisibility;
  status: EventStatus;
  format: EventFormat;
  registrationStatus?: 'registered' | 'waitlisted' | 'cancelled' | 'attended' | 'no_show' | null;
  isRegistered?: boolean;
  createdAt: string;
  updatedAt: string;
}


