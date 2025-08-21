import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsNumber, Min, Max, IsEnum, IsString } from 'class-validator';
import { Transform, Type } from 'class-transformer';

export enum TimeslotSortBy {
  DATE = 'date',
  START_TIME = 'startTime',
  END_TIME = 'endTime',
  MAX_CAPACITY = 'maxCapacity',
  CURRENT_BOOKINGS = 'currentBookings',
  STATUS = 'status',
  CREATED_AT = 'createdAt',
  UPDATED_AT = 'updatedAt'
}

export enum SortOrder {
  ASC = 'ASC',
  DESC = 'DESC'
}

export class TimeslotPaginationDto {
  @ApiProperty({ 
    description: 'Page number (starts from 1)', 
    example: 1, 
    required: false,
    default: 1
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page: number = 1;

  @ApiProperty({ 
    description: 'Number of items per page', 
    example: 10, 
    required: false,
    default: 10,
    minimum: 1,
    maximum: 100
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit: number = 10;

  @ApiProperty({ 
    description: 'Sort by field', 
    enum: TimeslotSortBy,
    example: TimeslotSortBy.DATE,
    required: false,
    default: TimeslotSortBy.DATE
  })
  @IsOptional()
  @IsEnum(TimeslotSortBy)
  sortBy: TimeslotSortBy = TimeslotSortBy.DATE;

  @ApiProperty({ 
    description: 'Sort order', 
    enum: SortOrder,
    example: SortOrder.DESC,
    required: false,
    default: SortOrder.DESC
  })
  @IsOptional()
  @IsEnum(SortOrder)
  sortOrder: SortOrder = SortOrder.DESC;

  @ApiProperty({ 
    description: 'Filter by status', 
    example: 'available',
    required: false
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiProperty({ 
    description: 'Filter by date (YYYY-MM-DD)', 
    example: '2024-03-15',
    required: false
  })
  @IsOptional()
  @IsString()
  date?: string;

  @ApiProperty({ 
    description: 'Search by time range (HH:MM)', 
    example: '09:00',
    required: false
  })
  @IsOptional()
  @IsString()
  startTime?: string;

  @ApiProperty({ 
    description: 'Search by time range (HH:MM)', 
    example: '17:00',
    required: false
  })
  @IsOptional()
  @IsString()
  endTime?: string;

  @ApiProperty({ 
    description: 'Filter by minimum capacity', 
    example: 5,
    required: false
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minCapacity?: number;

  @ApiProperty({ 
    description: 'Filter by maximum capacity', 
    example: 50,
    required: false
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxCapacity?: number;

  // Computed properties
  get offset(): number {
    return (this.page - 1) * this.limit;
  }

  get skip(): number {
    return this.offset;
  }

  get take(): number {
    return this.limit;
  }
}
