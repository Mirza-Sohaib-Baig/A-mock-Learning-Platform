import { ApiProperty } from '@nestjs/swagger';

export class LandingPageAssessmentDto {
  @ApiProperty({ example: 'uuid', description: 'Assessment ID' })
  assessmentId: string;

  @ApiProperty({ example: 'RRI Resilience Assessment', description: 'Assessment title' })
  title: string;

  @ApiProperty({
    example: 'A comprehensive assessment of your resilience...',
    description: 'Assessment description',
    nullable: true,
  })
  description: string | null;

  @ApiProperty({
    example: 'Please read each statement carefully...',
    description: 'Assessment instructions',
    nullable: true,
  })
  instructions: string | null;

  @ApiProperty({
    example: 'The RRI (Resilience Readiness Index) model...',
    description: 'Assessment overview',
    nullable: true,
  })
  overview: string | null;

  @ApiProperty({
    example: 'published',
    description: 'Assessment status',
  })
  status: string;

  @ApiProperty({
    example: '2024-01-15T10:30:00Z',
    description: 'Published date',
    nullable: true,
  })
  publishedAt: Date | null;

  @ApiProperty({
    example: '2024-01-15T10:30:00Z',
    description: 'Created date',
  })
  createdAt: Date;

  @ApiProperty({
    example: '2024-01-15T10:30:00Z',
    description: 'Updated date',
  })
  updatedAt: Date;
}

export class LandingPageAssessmentsResponseDto {
  @ApiProperty({
    type: [LandingPageAssessmentDto],
    description: 'List of active assessments',
  })
  assessments: LandingPageAssessmentDto[];

  @ApiProperty({ example: 5, description: 'Total count of active assessments' })
  total: number;
}




