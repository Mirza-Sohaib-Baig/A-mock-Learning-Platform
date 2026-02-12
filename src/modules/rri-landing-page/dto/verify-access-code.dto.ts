import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Length, IsOptional, IsUUID } from 'class-validator';

export class VerifyAccessCodeDto {
  @ApiProperty({
    example: 'user@example.com',
    description: 'User email address',
  })
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email: string;

  @ApiProperty({
    example: '123456',
    description: '6-digit access code',
  })
  @IsString()
  @Length(6, 6, { message: 'Access code must be exactly 6 digits' })
  code: string;

  @ApiProperty({
    example: 'uuid-here',
    description: 'Optional assessment ID',
    required: false,
  })
  @IsOptional()
  @IsUUID('4', { message: 'Assessment ID must be a valid UUID' })
  assessmentId?: string;
}




