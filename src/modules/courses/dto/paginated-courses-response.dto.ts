import { ApiProperty } from '@nestjs/swagger';
import { Course } from '../entities/course.entity';

export class PaginatedCoursesResponseDto {
  @ApiProperty({ 
    description: 'Array of courses',
    type: [Course]
  })
  items: Course[];

  @ApiProperty({ 
    description: 'Total number of courses',
    example: 25
  })
  total: number;

  @ApiProperty({ 
    description: 'Current page number',
    example: 1
  })
  page: number;

  @ApiProperty({ 
    description: 'Number of items per page',
    example: 10
  })
  limit: number;

  @ApiProperty({ 
    description: 'Total number of pages',
    example: 3
  })
  totalPages: number;
}
