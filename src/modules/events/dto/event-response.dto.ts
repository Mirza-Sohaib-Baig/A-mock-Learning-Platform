import {
  EventType,
  HostRole,
  EventStatus,
  EventVisibility,
  EventFormat,
  MeetingPlatform,
  EventAccessType,
} from '../entities/event.entity';

export class EventParticipantDto {
  userId: string;
  username: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  imageUrl: string | null;
  registeredAt: string;
}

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
  stripePriceId: string | null;
  startTime: string;
  endTime: string;
  capacity: number | null;
  seatsRemaining: number | null;
  isFull: boolean;
  priceCents: number | null;
  price: number | null; // Price in decimal format (e.g., 29.99)
  currency: string;
  registrationRequired: boolean;
  visibility: EventVisibility;
  status: EventStatus;
  format: EventFormat;
  accessType: EventAccessType;
  organizationId: string | null;
  registrationStatus?:
    | 'registered'
    | 'waitlisted'
    | 'cancelled'
    | 'attended'
    | 'no_show'
    | null;
  isRegistered?: boolean;
  participants?: EventParticipantDto[];
  createdAt: string;
  updatedAt: string;
}
