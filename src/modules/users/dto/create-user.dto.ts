import {
  IsEmail,
  IsNotEmpty,
  IsString,
  IsOptional,
  MinLength,
  IsArray,
  IsInt,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({ example: 'john_doe', description: 'Unique username' })
  @IsNotEmpty()
  @IsString()
  username: string;

  @ApiProperty({ example: 'john@example.com', description: 'User email' })
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'John', description: 'First name', required: false })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiProperty({ example: 'Doe', description: 'Last name', required: false })
  @IsOptional()
  @IsString()
  lastName?: string;

  @ApiProperty({
    example: 'https://example.com/avatar.jpg',
    description: 'Avatar URL',
    required: false,
  })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiProperty({
    example: 'password123',
    description: 'User password (required, min 8 characters)',
    required: true,
    minLength: 8,
  })
  @IsNotEmpty({ message: 'Password is required' })
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  password: string;

  @ApiProperty({
    example: { key: 'value' },
    description: 'Custom fields',
    required: false,
  })
  @IsOptional()
  customFields?: Record<string, any>;

  @ApiProperty({
    example: { theme: 'dark' },
    description: 'User configuration',
    required: false,
  })
  @IsOptional()
  config?: Record<string, any>;

  @ApiProperty({
    example: 'auth0|123456',
    description: 'Auth0 user ID',
    required: false,
  })
  @IsOptional()
  @IsString()
  auth0UserId?: string;

  @ApiProperty({
    example: ['45de93d3-3250-4891-813c-74047582b610', '1822875d-042d-43cd-a6c0-f8e2505dae46'],
    description: 'Array of role IDs to assign to the user (multiple roles supported)',
    required: false,
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  roleIds?: string[];

  @ApiProperty({
    example: [1, 3],
    description: 'Direct permission IDs to assign to the user',
    required: false,
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissionIds?: string[];

  @ApiProperty({
    example: [],
    description: 'Subscription IDs',
    required: false,
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  subscriptionIds?: string[];

  @ApiProperty({ example: null, required: false })
  @IsOptional()
  @IsString()
  stripeSubId?: string;

  @ApiProperty({ example: null, required: false })
  @IsOptional()
  @IsString()
  stripeCustomerId?: string;

  @ApiProperty({
    example: [],
    required: false,
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  subscriptionProductNames?: string[];

  @ApiProperty({ example: null, required: false })
  @IsOptional()
  subscriptionLastWebhookTimestamp?: number;
}
