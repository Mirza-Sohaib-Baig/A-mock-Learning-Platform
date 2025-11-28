import { ApiProperty } from '@nestjs/swagger';

export class DomainScoreDto {
  @ApiProperty({ description: 'Domain name', example: 'Emotional Regulation' })
  domainName: string;

  @ApiProperty({
    description: 'Raw score (average of responses)',
    example: 3.5,
  })
  rawScore: number;

  @ApiProperty({ description: 'Percentage score', example: 70 })
  percentage: number;

  @ApiProperty({
    description: 'Classification level',
    enum: ['Low', 'Developing', 'Strong'],
    example: 'Developing',
  })
  classification: 'Low' | 'Developing' | 'Strong';

  @ApiProperty({
    description: 'Domain definition',
    example: 'Ability to manage emotions effectively',
  })
  definition?: string;

  @ApiProperty({
    description: 'Your result narrative',
    example: 'You show good emotional awareness...',
  })
  yourResult?: string;

  @ApiProperty({
    description: 'How others may see you',
    example: 'Others perceive you as...',
  })
  howOthersMaySeeYou?: string;

  @ApiProperty({
    description: 'Quick tip for improvement',
    example: 'Practice mindfulness daily',
  })
  quickTip?: string;
}

export class AssessmentResultsDto {
  @ApiProperty({ description: 'Response ID' })
  responseId: string;

  @ApiProperty({ description: 'Assessment ID' })
  assessmentId: string;

  @ApiProperty({
    description: 'Career stage selected',
    example: 'Individual Contributor',
  })
  careerStage: string;

  @ApiProperty({
    description: 'Overall Resilience Index (mean of all domain percentages)',
    example: 65.5,
  })
  overallResilienceIndex: number;

  @ApiProperty({ description: 'Domain scores', type: [DomainScoreDto] })
  domainScores: DomainScoreDto[];

  @ApiProperty({
    description: 'Summary narrative',
    example: 'Your resilience profile shows...',
  })
  summaryNarrative: string;

  @ApiProperty({ description: 'Submission date' })
  submittedAt: Date;
}
