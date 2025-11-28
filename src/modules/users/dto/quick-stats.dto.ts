import { ApiProperty } from '@nestjs/swagger';

export class QuickStatsResponseDto {
  @ApiProperty({
    description: 'Number of courses completed by the user',
    example: 5,
  })
  coursesCompleted: number;

  @ApiProperty({
    description: 'Number of certificates earned by the user',
    example: 2,
  })
  certificatesEarned: number;

  @ApiProperty({
    description:
      'Current study streak in days (placeholder - returns 0 for now)',
    example: 0,
  })
  studyStreak: number;
}
