import { ApiProperty } from '@nestjs/swagger';

export class LearnerResponseDto {
  @ApiProperty({ description: 'User ID' })
  userId: string;

  @ApiProperty({ description: 'First name', required: false })
  firstName: string | null;

  @ApiProperty({ description: 'Last name', required: false })
  lastName: string | null;

  @ApiProperty({ description: 'Email' })
  email: string;

  @ApiProperty({ description: 'Username' })
  username: string;

  @ApiProperty({ description: 'Enrollment date', required: false })
  enrollmentDate?: Date;

  @ApiProperty({ description: 'Enrollment status', required: false })
  enrollmentStatus?: string;

  @ApiProperty({ description: 'Progress percentage', required: false })
  progressPercentage?: number;
}

