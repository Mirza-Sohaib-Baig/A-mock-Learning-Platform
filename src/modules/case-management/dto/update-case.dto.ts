import { PartialType } from '@nestjs/swagger';
import { CreateCaseDto } from './create-case.dto';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { CaseStatus } from '../entities/case.entity';

export class UpdateCaseDto extends PartialType(CreateCaseDto) {
  @ApiProperty({
    description: 'Status of the case',
    enum: CaseStatus,
    example: CaseStatus.IN_PROGRESS,
    required: false,
  })
  @IsEnum(CaseStatus, { message: 'Status must be a valid enum value' })
  @IsOptional()
  status?: CaseStatus;

  @ApiProperty({
    description: 'Optional note to add when updating the case (especially useful when changing status)',
    example: 'Moving to in progress as we have contacted the learner',
    required: false,
  })
  @IsString({ message: 'Note must be a string' })
  @IsOptional()
  note?: string;
}

