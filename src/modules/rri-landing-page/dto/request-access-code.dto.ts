import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsUUID } from 'class-validator';

export class RequestAccessCodeDto {
  @ApiProperty({
    example: 'user@example.com',
    description: 'User email address',
  })
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email: string;

  @ApiProperty({
    example: 'uuid-here',
    description: 'Optional assessment ID',
    required: false,
  })
  @IsOptional()
  @IsUUID('4', { message: 'Assessment ID must be a valid UUID' })
  assessmentId?: string;
}




