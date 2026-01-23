import { ApiProperty } from '@nestjs/swagger';

export class RequestAccessCodeResponseDto {
  @ApiProperty({
    example: true,
    description: 'Success status',
  })
  success: boolean;

  @ApiProperty({
    example: 'Access code has been sent to your email',
    description: 'Success message',
  })
  message: string;

  @ApiProperty({
    example: 'http://localhost:3000/rq-resilience/22517aa6-c5bb-4b67-8ce2-53b3f7ce9313/results?responseId=abc123',
    description: 'Results link if assessment is already completed',
    required: false,
    nullable: true,
  })
  link?: string | null;
}

export class SectionDto {
  @ApiProperty({
    example: 'uuid-section-id',
    description: 'Section ID',
  })
  sectionId: string;

  @ApiProperty({
    example: 'Section Title',
    description: 'Section title',
  })
  title: string;

  @ApiProperty({
    example: 'Section description',
    description: 'Section description',
    nullable: true,
  })
  description: string | null;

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
}

export class VerifyAccessCodeResponseDto {
  @ApiProperty({
    example: true,
    description: 'Success status',
  })
  success: boolean;

  @ApiProperty({
    example: 'jwt-token-here',
    description: 'JWT access token',
  })
  accessToken: string;

  @ApiProperty({
    example: 'uuid-response-id',
    description: 'External Assessment Response ID',
  })
  responseId: string;

  @ApiProperty({
    example: 'uuid-here',
    description: 'Assessment ID',
    nullable: true,
  })
  assessmentId: string | null;

  @ApiProperty({
    example: 'RRI Resilience Assessment',
    description: 'Assessment title',
    nullable: true,
  })
  title: string | null;

  @ApiProperty({
    example: 'A comprehensive assessment of your resilience across 8 key domains...',
    description: 'Assessment description',
    nullable: true,
  })
  description: string | null;

  @ApiProperty({
    example: '/assessment/uuid-here',
    description: 'Redirect URL for assessment',
  })
  redirectUrl: string;

  @ApiProperty({
    type: [SectionDto],
    description: 'Assessment sections ordered by title and description',
    example: [
      {
        sectionId: 'uuid-section-1',
        title: 'Section 1',
        description: 'Description 1',
        order: 1,
        isRequired: true,
      },
      {
        sectionId: 'uuid-section-2',
        title: 'Section 2',
        description: 'Description 2',
        order: 2,
        isRequired: false,
      },
    ],
  })
  sections: SectionDto[];
}

