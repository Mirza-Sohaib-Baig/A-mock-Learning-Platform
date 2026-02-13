import {
  IsString,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  MinLength,
  MaxLength,
  IsUrl,
  ValidateIf,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateOrganizationWithAdminDto {
  // Organization fields
  @ApiProperty({
    example: 'Acme Corporation',
    description: 'Organization name',
  })
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  organizationName: string;

  @ApiPropertyOptional({
    example: 'Leading provider of innovative solutions',
    description: 'Organization description',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example: 'contact@acme.com',
    description: 'Organization contact email',
  })
  @IsOptional()
  @ValidateIf((o) => o.organizationEmail !== '')
  @IsEmail()
  @MaxLength(255)
  organizationEmail?: string;

  @ApiPropertyOptional({
    example: '123 Business St, City, State',
    description: 'Organization address',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  organizationAddress?: string;

  @ApiPropertyOptional({
    example: 'https://acme.com',
    description: 'Organization website',
  })
  @IsOptional()
  @IsUrl()
  @MaxLength(100)
  organizationWebsite?: string;

  @ApiPropertyOptional({
    example: '+1-555-0123',
    description: 'Organization phone number',
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  organizationPhoneNumber?: string;

  // Admin user fields
  @ApiProperty({ example: 'John', description: 'Admin first name' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(100)
  firstName: string;

  @ApiProperty({ example: 'Doe', description: 'Admin last name' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(100)
  lastName: string;

  @ApiProperty({
    example: 'admin@acme.com',
    description: 'Admin email address (used for login)',
  })
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @ApiProperty({
    example: 'password123',
    description: 'Admin password (required, min 8 characters)',
    minLength: 8,
  })
  @IsNotEmpty({ message: 'Password is required' })
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  password: string;

  @ApiPropertyOptional({
    example: 'johndoe',
    description:
      'Admin username for login. If omitted, derived from email (e.g. john.doe from john.doe@example.com).',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  username?: string;
}
