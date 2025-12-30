import { PartialType } from '@nestjs/swagger';
import { CreateCaseDto } from './create-case.dto';
import { IsEnum, IsOptional } from 'class-validator';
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
}

