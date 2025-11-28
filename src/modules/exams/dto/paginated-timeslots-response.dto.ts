import { ApiProperty } from '@nestjs/swagger';
import { TimeslotStatus } from '../entities/exam-timeslot.entity';

export class PaginatedTimeslotsResponseDto {
  @ApiProperty({ description: 'Array of timeslots for the current page' })
  data: Array<{
    timeslotId: string;
    examId: string;
    date: string;
    startTime: string;
    endTime: string;
    maxCapacity: number;
    currentBookings: number;
    status: TimeslotStatus;
    createdAt: Date;
    updatedAt: Date;
    availableSpots: number;
  }>;

  @ApiProperty({ description: 'Current page number', example: 1 })
  page: number;

  @ApiProperty({ description: 'Number of items per page', example: 10 })
  limit: number;

  @ApiProperty({
    description: 'Total number of items across all pages',
    example: 150,
  })
  total: number;

  @ApiProperty({ description: 'Total number of pages', example: 15 })
  totalPages: number;

  @ApiProperty({ description: 'Whether there is a next page', example: true })
  hasNextPage: boolean;

  @ApiProperty({
    description: 'Whether there is a previous page',
    example: false,
  })
  hasPrevPage: boolean;

  @ApiProperty({
    description: 'Next page number (null if no next page)',
    example: 2,
  })
  nextPage: number | null;

  @ApiProperty({
    description: 'Previous page number (null if no previous page)',
    example: null,
  })
  prevPage: number | null;

  @ApiProperty({
    description: 'Starting item number for current page',
    example: 1,
  })
  startItem: number;

  @ApiProperty({
    description: 'Ending item number for current page',
    example: 10,
  })
  endItem: number;
}
