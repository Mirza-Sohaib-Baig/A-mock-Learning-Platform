import {
  IsEmail,
  IsNotEmpty,
  IsString,
  IsOptional,
  IsDateString,
  IsUUID,
  IsArray,
  IsIn,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserAdminDto {
  @ApiProperty({
    example: 'John Doe',
    description:
      'Full name of the user (will be split into first and last name)',
  })
  @IsNotEmpty()
  @IsString()
  fullName: string;

  @ApiProperty({
    example: 'john.doe@example.com',
    description: 'User email address',
  })
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @ApiProperty({
    example: '+1234567890',
    description: 'Phone number',
    required: false,
  })
  @IsOptional()
  @IsString()
  phoneNumber?: string;

  @ApiProperty({
    example: 'Engineering',
    description: 'Department name',
    required: false,
  })
  @IsOptional()
  @IsString()
  department?: string;

  @ApiProperty({
    example: '2024-01-15',
    description: 'Join date in ISO format (YYYY-MM-DD)',
    required: false,
  })
  @IsOptional()
  @IsDateString()
  joinDate?: string;

  @ApiProperty({
    example: '550e8400-e29b-41d4-a716-446655440000',
    description: 'Role ID to assign to the user',
  })
  @IsNotEmpty()
  @IsUUID()
  roleId: string;

  @ApiProperty({
    example: 'premium',
    description: 'Assigned tier (subscription product name)',
    enum: ['free', 'core', 'advance'],
  })
  @IsNotEmpty()
  @IsString()
  @IsIn(['free', 'core', 'advance'])
  assignedTier: string;

  @ApiProperty({
    example: '550e8400-e29b-41d4-a716-446655440000',
    description:
      'Organization ID to associate the user with (optional, for super admin use)',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  organizationId?: string;
}
