import { ApiProperty } from '@nestjs/swagger';
import {
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  Min,
  Max,
  IsEnum,
  ValidateNested,
  IsArray,
  ArrayMinSize,
  Matches,
} from 'class-validator';
import { Type } from 'class-transformer';
import { TimeslotStatus } from '../entities/exam-timeslot.entity';

export class CreateTimeslotDto {
  @ApiProperty({
    description: 'Date of the timeslot',
    example: '2024-03-15',
  })
  @IsNotEmpty()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Date must be in YYYY-MM-DD format',
  })
  date: string;

  @ApiProperty({
    description: 'Start time of the timeslot (24-hour format)',
    example: '10:00',
  })
  @IsNotEmpty()
  startTime: string;

  @ApiProperty({
    description: 'End time of the timeslot (24-hour format)',
    example: '12:00',
  })
  @IsNotEmpty()
  endTime: string;

  @ApiProperty({
    description: 'Maximum number of students that can book this timeslot',
    example: 30,
    minimum: 1,
    maximum: 200,
  })
  @IsNumber()
  @Min(1)
  @Max(200)
  maxCapacity: number;

  @ApiProperty({
    description: 'Status of the timeslot',
    enum: TimeslotStatus,
    example: TimeslotStatus.AVAILABLE,
    required: false,
  })
  @IsEnum(TimeslotStatus)
  @IsOptional()
  status?: TimeslotStatus = TimeslotStatus.AVAILABLE;
}

export class CreateMultipleTimeslotsDto {
  @ApiProperty({
    description: 'Array of timeslots to create for the exam',
    type: [CreateTimeslotDto],
    example: [
      {
        date: '2024-03-15',
        startTime: '10:00',
        endTime: '12:00',
        maxCapacity: 30,
        status: 'available',
      },
      {
        date: '2024-03-15',
        startTime: '14:00',
        endTime: '16:00',
        maxCapacity: 25,
        status: 'available',
      },
    ],
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'At least one timeslot must be provided' })
  @ValidateNested({ each: true })
  @Type(() => CreateTimeslotDto)
  timeslots: CreateTimeslotDto[];
}

export class BulkTimeslotGenerationDto {
  @ApiProperty({
    description: 'Start date for generating timeslots',
    example: '2024-03-15',
  })
  @IsDateString()
  @IsNotEmpty()
  startDate: string;

  @ApiProperty({
    description: 'End date for generating timeslots',
    example: '2024-03-20',
  })
  @IsDateString()
  @IsNotEmpty()
  endDate: string;

  @ApiProperty({
    description: 'Start time for each day (24-hour format)',
    example: '09:00',
  })
  @IsNotEmpty()
  startTime: string;

  @ApiProperty({
    description: 'End time for each day (24-hour format)',
    example: '17:00',
  })
  @IsNotEmpty()
  endTime: string;

  @ApiProperty({
    description: 'Duration of each timeslot in minutes (can match exam duration, e.g. 1 for 1-min exams)',
    example: 120,
    minimum: 1,
    maximum: 480,
  })
  @IsNumber()
  @Min(1)
  @Max(480)
  slotDuration: number;

  @ApiProperty({
    description: 'Break time between slots in minutes (0 = no break)',
    example: 0,
    minimum: 0,
    maximum: 60,
    required: false,
  })
  @IsNumber()
  @Min(0)
  @Max(60)
  @IsOptional()
  breakTime?: number = 0;

  @ApiProperty({
    description: 'Maximum capacity for each generated timeslot',
    example: 30,
    minimum: 1,
    maximum: 200,
  })
  @IsNumber()
  @Min(1)
  @Max(200)
  maxCapacity: number;

  @ApiProperty({
    description: 'Days of week to include (0=Sunday, 1=Monday, etc.)',
    example: [1, 2, 3, 4, 5],
    required: false,
  })
  @IsArray()
  @IsNumber({}, { each: true })
  @IsOptional()
  daysOfWeek?: number[] = [1, 2, 3, 4, 5]; // Monday to Friday by default
}
