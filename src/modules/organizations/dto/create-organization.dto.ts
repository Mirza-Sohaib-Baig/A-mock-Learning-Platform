import {
  IsString,
  IsEmail,
  IsOptional,
  IsNotEmpty,
  MaxLength,
  IsUrl,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateOrganizationDto {
  @ApiProperty({
    example: 'Acme Corporation',
    description: 'Organization name',
  })
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({
    example: '123 Business St, City, State',
    description: 'Organization address',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  address?: string;

  @ApiProperty({
    example: 'contact@acme.com',
    description: 'Organization email',
    required: false,
  })
  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  email?: string;

  @ApiProperty({
    example: 'https://example.com/logo.png',
    description: 'Organization logo URL',
    required: false,
  })
  @IsOptional()
  @IsUrl()
  logoUrl?: string;

  @ApiProperty({
    example: 'Leading provider of innovative solutions',
    description: 'Organization description',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    example: '+1-555-0123',
    description: 'Organization phone number',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phoneNumber?: string;

  @ApiProperty({
    example: 'https://acme.com',
    description: 'Organization website',
    required: false,
  })
  @IsOptional()
  @IsUrl()
  @MaxLength(100)
  website?: string;

  @ApiProperty({
    example: { theme: 'corporate', features: ['analytics'] },
    description: 'Organization configuration',
    required: false,
  })
  @IsOptional()
  config?: Record<string, any>;
}
