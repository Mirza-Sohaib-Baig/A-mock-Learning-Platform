import {
  IsEmail,
  IsString,
  IsOptional,
  IsArray,
  IsDate,
  IsNumber,
  IsIn,
  Validate,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type, Transform } from 'class-transformer';
import { IsValidStatus } from '../validators/is-valid-status.validator';

export class UpdateUserDto {
  @ApiProperty({ example: 'John', description: 'First name', required: false })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiProperty({ example: 'Doe', description: 'Last name', required: false })
  @IsOptional()
  @IsString()
  lastName?: string;

  @ApiProperty({
    example: 'John Doe',
    description: 'Full name',
    required: false,
  })
  @IsOptional()
  @IsString()
  fullName?: string;

  @ApiProperty({
    example: 'https://example.com/avatar.jpg',
    description: 'Avatar URL',
    required: false,
  })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiProperty({
    example: 'john_doe_updated',
    description: 'Username',
    required: false,
  })
  @IsOptional()
  @IsString()
  username?: string;

  @ApiProperty({
    example: 'newpassword123',
    description: 'Password (min 8 characters when provided)',
    required: false,
    minLength: 8,
  })
  @IsOptional()
  @IsString()
  @ValidateIf((o) => o.password !== undefined && o.password !== '')
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  password?: string;

  @ApiProperty({
    example: 'john.updated@example.com',
    description: 'Email',
    required: false,
  })
  @IsOptional()
  @IsEmail()
  email?: string;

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
    description: 'Department',
    required: false,
  })
  @IsOptional()
  @IsString()
  department?: string;

  @ApiProperty({
    example: '2024-01-15',
    description: 'Join date',
    required: false,
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  joinDate?: Date;

  @ApiProperty({
    example: 1,
    description: 'User status (1=active, 0=inactive)',
    required: false,
  })
  @IsOptional()
  @Validate(IsValidStatus)
  status?: number | string;

  @ApiProperty({
    example: { key: 'updated' },
    description: 'Custom fields',
    required: false,
  })
  @IsOptional()
  customFields?: Record<string, any>;

  @ApiProperty({
    example: { theme: 'light' },
    description: 'User configuration',
    required: false,
  })
  @IsOptional()
  config?: Record<string, any>;

  @ApiProperty({
    example: 'auth0|654321',
    description: 'Auth0 user ID',
    required: false,
  })
  @IsOptional()
  @IsString()
  auth0UserId?: string;

  @ApiProperty({
    example: ['sub_123', 'sub_456'],
    description: 'Subscription IDs',
    required: false,
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  subscriptionIds?: string[];

  @ApiProperty({
    example: 'sub_123456',
    description: 'Stripe subscription ID',
    required: false,
  })
  @IsOptional()
  @IsString()
  stripeSubId?: string;

  @ApiProperty({
    example: '2025-12-31T23:59:59Z',
    description: 'Subscription expiration date',
    required: false,
  })
  @IsOptional()
  @IsDate()
  stripeSubExpirationDate?: Date;

  @ApiProperty({
    example: 'cus_123456',
    description: 'Stripe customer ID',
    required: false,
  })
  @IsOptional()
  @IsString()
  stripeCustomerId?: string;

  @ApiProperty({
    example: ['product1', 'product2'],
    description: 'Subscription product names',
    required: false,
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  subscriptionProductNames?: string[];

  @ApiProperty({
    example: 1700000000,
    description: 'Last webhook timestamp',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  subscriptionLastWebhookTimestamp?: number;

  @ApiProperty({
    example: '2023-12-15T10:30:00Z',
    description: 'Last active timestamp',
    required: false,
  })
  @IsOptional()
  @IsDate()
  lastActive?: Date;

  @ApiProperty({
    example: ['45de93d3-3250-4891-813c-74047582b610', '1822875d-042d-43cd-a6c0-f8e2505dae46'],
    description: 'Array of role IDs to assign to the user (multiple roles supported). If provided, will replace all existing roles.',
    required: false,
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  roleIds?: string[];

  @ApiProperty({
    example: '45de93d3-3250-4891-813c-74047582b610',
    description: 'Single role ID to assign to the user (for backward compatibility). If both roleId and roleIds are provided, roleIds takes precedence.',
    required: false,
  })
  @IsOptional()
  @IsString()
  roleId?: string;

  @ApiProperty({
    example: ['permission-id-1', 'permission-id-2'],
    description: 'Permission IDs to assign directly',
    required: false,
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissionIds?: string[];

  @ApiProperty({
    example: '1b6fcfea-af5c-4daa-8c71-e6e3194763d7',
    description: 'Organization ID to assign to the user',
    required: false,
  })
  @IsOptional()
  @IsString()
  organizationId?: string;
}
