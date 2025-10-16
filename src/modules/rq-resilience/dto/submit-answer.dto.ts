import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsNotEmpty } from 'class-validator';

export class SubmitAnswerDto {
  @ApiProperty({
    description: 'Question ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID()
  questionId: string;

  @ApiProperty({
    description: 'Answer value (format depends on question type)',
    example: { selectedChoice: 'opt1' },
  })
  @IsNotEmpty()
  answerValue: any;
}

