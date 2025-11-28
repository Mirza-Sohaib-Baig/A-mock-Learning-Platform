import { IsArray, IsUUID, IsOptional, IsNumber } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AddQuestionsToExamDto {
  @ApiProperty({
    description: 'Array of question IDs from the library to add to the exam',
    type: [String],
  })
  @IsArray()
  @IsUUID('4', { each: true })
  questionIds: string[];

  @ApiPropertyOptional({
    description: 'Order number for the questions in the exam',
  })
  @IsOptional()
  @IsNumber()
  order?: number;

  @ApiPropertyOptional({
    description: 'Points override for the questions in this exam',
  })
  @IsOptional()
  @IsNumber()
  points?: number;
}
