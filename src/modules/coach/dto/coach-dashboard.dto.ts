import { ApiProperty } from '@nestjs/swagger';

export class AssignedStudentsDto {
  @ApiProperty({
    description: 'Total number of students assigned to the coach through course enrollments',
  })
  total: number;
}

export class UniqueStudentsCoachedDto {
  @ApiProperty({
    description: 'Total number of unique learners flagged by the coach',
  })
  total: number;
}

export class FlaggedStudentsCountDto {
  @ApiProperty({
    description: 'Total number of flagged students (cases) assigned to the coach',
  })
  total: number;

  @ApiProperty({
    description: 'Number of open cases',
  })
  open: number;

  @ApiProperty({
    description: 'Number of in-progress cases',
  })
  inProgress: number;

  @ApiProperty({
    description: 'Number of resolved cases',
  })
  resolved: number;

  @ApiProperty({
    description: 'Number of closed cases',
  })
  closed: number;
}

export class FlaggedStudentsDto {
  @ApiProperty({
    description: 'Count management of learners flagged by the coach',
  })
  count: FlaggedStudentsCountDto;
}

export class CoachDashboardResponseDto {
  @ApiProperty({ description: 'Assigned students statistics' })
  assignedStudents: AssignedStudentsDto;

  @ApiProperty({ description: 'Unique students coached statistics' })
  uniqueStudentsCoached: UniqueStudentsCoachedDto;

  @ApiProperty({ description: 'Flagged students statistics' })
  flaggedStudents: FlaggedStudentsDto;
}

