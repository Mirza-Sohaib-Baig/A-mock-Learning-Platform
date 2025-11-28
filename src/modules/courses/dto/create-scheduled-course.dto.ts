import {
  IsNotEmpty,
  IsString,
  IsUUID,
  IsDateString,
  IsEnum,
  IsOptional,
  IsObject,
  IsBoolean,
  IsInt,
  Min,
  ValidateNested,
  IsArray,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { RecurrenceType, DayOfWeek } from '../entities/scheduled-course.entity';

export class DayScheduleDto {
  @ApiProperty({ example: '09:00', description: 'Start time in HH:MM format' })
  @IsNotEmpty()
  @IsString()
  startTime: string;

  @ApiProperty({ example: '17:00', description: 'End time in HH:MM format' })
  @IsNotEmpty()
  @IsString()
  endTime: string;
}

export class CreateScheduledCourseDto {
  @ApiProperty({
    example: 'uuid-here',
    description: 'Course ID',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  courseId?: string;

  @ApiProperty({
    example: 'Advanced JavaScript Course',
    description: 'Course name',
  })
  @IsNotEmpty()
  @IsString()
  courseName: string;

  @ApiProperty({ example: 'uuid-here', description: 'Instructor user ID' })
  @IsNotEmpty()
  @IsUUID()
  instructorId: string;

  @ApiProperty({
    example: '2024-01-15',
    description: 'Start date in YYYY-MM-DD format',
  })
  @IsNotEmpty()
  @IsDateString()
  startDate: string;

  @ApiProperty({
    example: '2024-03-15',
    description: 'End date in YYYY-MM-DD format',
  })
  @IsNotEmpty()
  @IsDateString()
  endDate: string;

  @ApiProperty({
    example: RecurrenceType.WEEKLY,
    description: 'Recurrence pattern',
    enum: RecurrenceType,
  })
  @IsNotEmpty()
  @IsEnum(RecurrenceType)
  recurrence: RecurrenceType;

  @ApiProperty({
    example: {
      monday: { startTime: '09:00', endTime: '17:00' },
      wednesday: { startTime: '09:00', endTime: '17:00' },
    },
    description: 'Day schedules for each selected day',
    type: 'object',
    additionalProperties: true,
  })
  @IsNotEmpty()
  @IsObject()
  daySchedules: {
    [key in DayOfWeek]?: DayScheduleDto;
  };

  @ApiProperty({
    example: '2024-01-01T09:00:00Z',
    description: 'Registration start date and time',
    required: false,
  })
  @IsOptional()
  @IsDateString()
  registrationStartDate?: string;

  @ApiProperty({
    example: '2024-01-10T17:00:00Z',
    description: 'Registration end date and time',
    required: false,
  })
  @IsOptional()
  @IsDateString()
  registrationEndDate?: string;

  @ApiProperty({
    example: 8,
    description: 'Total course duration in weeks',
    required: false,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  totalCourseDurationWeeks?: number;

  @ApiProperty({
    example: { interval: 2, days: ['monday', 'wednesday'] },
    description: 'Custom recurrence configuration',
    required: false,
  })
  @IsOptional()
  @IsObject()
  customRecurrenceConfig?: any;
}
