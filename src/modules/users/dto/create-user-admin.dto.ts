import {
  IsEmail,
  IsNotEmpty,
  IsString,
  IsOptional,
  IsDateString,
  IsUUID,
  IsArray,
  IsIn,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserAdminDto {
  @ApiProperty({
    example: 'John',
    description: 'First name of the user',
  })
  @IsNotEmpty()
  @IsString()
  firstName: string;

  @ApiProperty({
    example: 'Doe',
    description: 'Last name of the user',
  })
  @IsNotEmpty()
  @IsString()
  lastName: string;

  @ApiProperty({
    example: 'john.doe@example.com',
    description: 'User email address',
  })
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @ApiProperty({
    example: 'SecurePass123',
    description: 'User password (required, min 8 characters)',
    required: true,
    minLength: 8,
  })
  @IsNotEmpty({ message: 'Password is required' })
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  password: string;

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
    description: 'Single role ID to assign to the user (for backward compatibility). Either roleId or roleIds must be provided. If both are provided, roleIds takes precedence.',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  roleId?: string;

  @ApiProperty({
    example: ['550e8400-e29b-41d4-a716-446655440000', '1822875d-042d-43cd-a6c0-f8e2505dae46'],
    description: 'Array of role IDs to assign to the user (multiple roles supported). Either roleId or roleIds must be provided. If both are provided, roleIds takes precedence.',
    required: false,
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  roleIds?: string[];

  @ApiProperty({
    example: 'core',
    description: 'Assigned tier (subscription product name)',
    enum: ['free', 'core', 'advance'],
    required: false,
  })
  @IsOptional()
  @ValidateIf((o) => o.assignedTier != null && o.assignedTier !== '')
  @IsString()
  @IsIn(['free', 'core', 'advance'], {
    message: 'assignedTier must be one of: free, core, advance',
  })
  assignedTier?: string;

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
