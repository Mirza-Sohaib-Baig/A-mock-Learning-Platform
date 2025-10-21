import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsUUID } from 'class-validator';

export class ReorderQuestionsDto {
  @ApiProperty({
    description: 'Array of question IDs in the new order',
    example: [
      '550e8400-e29b-41d4-a716-446655440001',
      '550e8400-e29b-41d4-a716-446655440002',
      '550e8400-e29b-41d4-a716-446655440003',
    ],
  })
  @IsArray()
  @IsUUID(undefined, { each: true })
  questionIds: string[];
}

