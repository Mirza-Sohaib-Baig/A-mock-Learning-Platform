import { ApiProperty } from '@nestjs/swagger';

export class QuestionDto {
  @ApiProperty({
    example: 'uuid-question-id',
    description: 'Question ID',
  })
  questionId: string;

  @ApiProperty({
    example: 'What is your current role?',
    description: 'Question text',
  })
  questionText: string;

  @ApiProperty({
    example: 'multiple_choice',
    description: 'Question type',
  })
  questionType: string;

  @ApiProperty({
    example: 1,
    description: 'Question order',
  })
  order: number;

  @ApiProperty({
    example: true,
    description: 'Whether question is required',
  })
  isRequired: boolean;

  @ApiProperty({
    example: { choices: ['Option 1', 'Option 2'] },
    description: 'Question options (for choice-based questions)',
    nullable: true,
  })
  options: any | null;

  @ApiProperty({
    example: { min: 1, max: 5 },
    description: 'Question settings (min/max for rating, etc.)',
    nullable: true,
  })
  settings: any | null;
}

export class SectionWithQuestionsDto {
  @ApiProperty({
    example: 'uuid-section-id',
    description: 'Section ID',
  })
  sectionId: string;

  @ApiProperty({
    example: 'Section Title',
    description: 'Section title',
    required: false,
    nullable: true,
  })
  title?: string | null;

  @ApiProperty({
    example: 'Section description',
    description: 'Section description',
    required: false,
    nullable: true,
  })
  description?: string | null;

  @ApiProperty({
    example: 1,
    description: 'Section order',
  })
  order: number;

  @ApiProperty({
    example: true,
    description: 'Whether section is required',
  })
  isRequired: boolean;

  @ApiProperty({
    type: [QuestionDto],
    description: 'Questions in this section',
  })
  questions: QuestionDto[];
}

export class AssessmentQuestionsResponseDto {
  @ApiProperty({
    example: 'uuid-assessment-id',
    description: 'Assessment ID',
  })
  assessmentId: string;

  @ApiProperty({
    example: 'RRI Resilience Assessment',
    description: 'Assessment title',
    required: false,
    nullable: true,
  })
  title?: string | null;

  @ApiProperty({
    example: 'A comprehensive assessment of your resilience...',
    description: 'Assessment description',
    required: false,
    nullable: true,
  })
  description?: string | null;

  @ApiProperty({
    example: 'Instructions for taking the assessment...',
    description: 'Assessment instructions',
    nullable: true,
  })
  instructions: string | null;

  @ApiProperty({
    example: 'Overview of the assessment...',
    description: 'Assessment overview',
    nullable: true,
  })
  overview: string | null;

  @ApiProperty({
    type: [SectionWithQuestionsDto],
    description: 'Sections with questions ordered by order field',
  })
  sections: SectionWithQuestionsDto[];
}

