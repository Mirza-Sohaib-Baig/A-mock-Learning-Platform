import {
  IsString,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  IsBoolean,
  MinLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateOrganizationAdminDto {
  @ApiProperty({
    example: 'admin@acme.com',
    description: 'Admin email address',
  })
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'John', description: 'Admin first name' })
  @IsNotEmpty()
  @IsString()
  firstName: string;

  @ApiProperty({ example: 'Doe', description: 'Admin last name' })
  @IsNotEmpty()
  @IsString()
  lastName: string;

  @ApiProperty({ example: 'johndoe', description: 'Admin username' })
  @IsNotEmpty()
  @IsString()
  username: string;

  @ApiProperty({
    example: 'password123',
    description: 'Admin password (required, min 8 characters)',
    required: true,
    minLength: 8,
  })
  @IsNotEmpty({ message: 'Password is required' })
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  password: string;

  @ApiProperty({
    example: 'uuid-of-organization',
    description: 'Organization ID',
  })
  @IsNotEmpty()
  @IsUUID()
  organizationId: string;

  @ApiProperty({
    example: 'admin',
    description: 'Role within organization (must exist in system)',
  })
  @IsOptional()
  @IsString()
  role?: string;

  @ApiProperty({
    example: true,
    description: 'Whether user is admin of the organization',
  })
  @IsOptional()
  @IsBoolean()
  isAdmin?: boolean;
}
