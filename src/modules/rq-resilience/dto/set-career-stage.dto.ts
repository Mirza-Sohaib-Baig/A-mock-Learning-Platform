import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsIn } from 'class-validator';

export class SetCareerStageDto {
  @ApiProperty({
    description: 'Career stage selection',
    enum: [
      'New to Workforce',
      'Individual Contributor',
      'Manager',
      'Executive',
    ],
    example: 'Individual Contributor',
  })
  @IsNotEmpty()
  @IsIn(['New to Workforce', 'Individual Contributor', 'Manager', 'Executive'])
  careerStage: string;
}
