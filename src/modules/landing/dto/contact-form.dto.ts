import {
  IsString,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  Equals,
  MaxLength,
  MinLength,
  Matches,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class LandingContactFormDto {
  @ApiProperty({
    example: 'John Doe',
    description: 'Full name (required)',
    minLength: 1,
    maxLength: 200,
  })
  @IsNotEmpty({ message: 'Full name is required' })
  @IsString()
  @MinLength(1, { message: 'Full name is required' })
  @MaxLength(200)
  @Matches(/\S/, { message: 'Full name cannot be only spaces' })
  fullName: string;

  @ApiProperty({
    example: 'john@example.com',
    description: 'Email address (required)',
  })
  @IsNotEmpty({ message: 'Email is required' })
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email: string;

  @ApiPropertyOptional({ example: '+1-555-0123', description: 'Phone number (optional)' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  phone?: string;

  @ApiProperty({
    example: 'I would like to learn more about Stellar-Learn for my organization.',
    description: 'Message / inquiry (optional)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  message?: string;

  @ApiProperty({
    example: true,
    description: 'Required: you must accept the Privacy Policy to submit this form.',
  })
  @IsBoolean({ message: 'You must accept the Privacy Policy' })
  @Equals(true, { message: 'You must accept the Privacy Policy to submit this form' })
  acceptPrivacyPolicy: boolean;
}
