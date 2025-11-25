import {
  IsUUID,
  IsOptional,
  IsString,
  IsEnum,
  IsBoolean,
  IsInt,
  IsPositive,
  IsISO8601,
  Length,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import {
  EventType,
  HostRole,
  EventStatus,
  EventVisibility,
  EventFormat,
  MeetingPlatform,
  EventAccessType,
} from '../entities/event.entity';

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
  @Transform(({ value }) => {
    if (value === '' || value === null || value === undefined) return undefined;
    const num = parseInt(value, 10);
    return isNaN(num) ? undefined : num;
  })
  @IsInt()
  @IsPositive()
  capacity?: number;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === '' || value === null || value === undefined) return undefined;
    const num = parseInt(value, 10);
    return isNaN(num) ? undefined : num;
  })
  @IsInt()
  priceCents?: number;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency?: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === '' || value === null || value === undefined) return undefined;
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true' || value === '1';
    }
    return Boolean(value);
  })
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

  @IsOptional()
  @IsEnum(EventAccessType)
  accessType?: EventAccessType;

  @IsOptional()
  @IsUUID()
  organizationId?: string;
}
