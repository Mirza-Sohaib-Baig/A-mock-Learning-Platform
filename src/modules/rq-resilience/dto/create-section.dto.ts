import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsNumber } from 'class-validator';

export class CreateSectionDto {
  @ApiProperty({
    description: 'Section title',
    example: 'Personal Information',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    description: 'Section description',
    example: 'Tell us about yourself',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: 'Section order',
    example: 1,
    required: false,
  })
  @IsNumber()
  @IsOptional()
  order?: number;
}

