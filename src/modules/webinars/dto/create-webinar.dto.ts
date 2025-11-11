import { IsString, IsOptional, IsEnum, IsInt, IsPositive, IsISO8601, IsUUID, Length, MaxLength, Min } from 'class-validator';
import { WebinarStatus } from '../../learner/entities/webinar.entity';
import { MeetingPlatform } from '../../../common/enums/meeting-platform.enum';

export class CreateWebinarDto {
  @IsString()
  @Length(1, 255)
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsISO8601()
  scheduledDate: string;

  @IsInt()
  @IsPositive()
  duration: number; // Duration in minutes

  @IsUUID()
  instructorId: string;

  @IsOptional()
  @IsEnum(MeetingPlatform)
  meetingPlatform?: MeetingPlatform;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  meetingLink?: string;

  @IsOptional()
  @IsInt()
  @IsPositive()
  @Min(1)
  maxCapacity?: number;

  @IsOptional()
  @IsEnum(WebinarStatus)
  status?: WebinarStatus;

  @IsOptional()
  @IsString()
  imageUrl?: string;
}


