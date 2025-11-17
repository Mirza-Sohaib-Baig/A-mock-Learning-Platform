import { IsUUID, IsOptional, IsString, IsEnum, IsBoolean, IsInt, IsPositive, IsISO8601, Length, MaxLength } from 'class-validator';
import { EventType, HostRole, EventStatus, EventVisibility, EventFormat, MeetingPlatform } from '../entities/event.entity';

export class CreateEventDto {
  @IsString()
  @Length(1, 200)
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(EventType)
  type: EventType;

  @IsOptional()
  @IsUUID()
  hostId?: string;

  @IsString()
  @Length(1, 120)
  hostName: string;

  @IsEnum(HostRole)
  hostRole: HostRole;

  @IsOptional()
  @IsEnum(MeetingPlatform)
  meetingPlatform?: MeetingPlatform;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  meetingLink?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  stripePriceId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  imageUrl?: string;

  @IsISO8601()
  startTime: string;

  @IsISO8601()
  endTime: string;

  @IsOptional()
  @IsInt()
  @IsPositive()
  capacity?: number;

  @IsOptional()
  @IsInt()
  priceCents?: number;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency?: string;

  @IsOptional()
  @IsBoolean()
  registrationRequired?: boolean;

  @IsOptional()
  @IsEnum(EventVisibility)
  visibility?: EventVisibility;

  @IsOptional()
  @IsEnum(EventStatus)
  status?: EventStatus;

  @IsOptional()
  @IsEnum(EventFormat)
  format?: EventFormat;
}


