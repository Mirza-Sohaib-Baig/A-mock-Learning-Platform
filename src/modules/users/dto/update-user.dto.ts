import { IsEmail, IsString, IsOptional, IsArray } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateUserDto {
  @ApiProperty({ example: 'John', description: 'First name', required: false })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiProperty({ example: 'Doe', description: 'Last name', required: false })
  @IsOptional()
  @IsString()
  lastName?: string;

  @ApiProperty({ example: 'https://example.com/avatar.jpg', description: 'Avatar URL', required: false })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiProperty({ example: 'john_doe_updated', description: 'Username', required: false })
  @IsOptional()
  @IsString()
  username?: string;

  @ApiProperty({ example: 'newpassword123', description: 'Password', required: false })
  @IsOptional()
  @IsString()
  password?: string;

  @ApiProperty({ example: 'john.updated@example.com', description: 'Email', required: false })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({ example: { key: 'updated' }, description: 'Custom fields', required: false })
  @IsOptional()
  customFields?: Record<string, any>;

  @ApiProperty({ example: { theme: 'light' }, description: 'User configuration', required: false })
  @IsOptional()
  config?: Record<string, any>;

  @ApiProperty({ example: 'auth0|654321', description: 'Auth0 user ID', required: false })
  @IsOptional()
  @IsString()
  auth0UserId?: string;

  @ApiProperty({ example: ['sub_123', 'sub_456'], description: 'Subscription IDs', required: false })
  @IsOptional()
  @IsArray()
  subscriptionIds?: string[];

  @ApiProperty({ example: 'sub_123456', description: 'Stripe subscription ID', required: false })
  @IsOptional()
  @IsString()
  stripeSubId?: string;

  @ApiProperty({ example: '2025-12-31T23:59:59Z', description: 'Subscription expiration date', required: false })
  @IsOptional()
  stripeSubExpirationDate?: Date;

  @ApiProperty({ example: 'cus_123456', description: 'Stripe customer ID', required: false })
  @IsOptional()
  @IsString()
  stripeCustomerId?: string;

  @ApiProperty({ example: ['product1', 'product2'], description: 'Subscription product names', required: false })
  @IsOptional()
  @IsArray()
  subscriptionProductNames?: string[];

  @ApiProperty({ example: 1700000000, description: 'Last webhook timestamp', required: false })
  @IsOptional()
  subscriptionLastWebhookTimestamp?: number;

  @ApiProperty({ example: '2023-12-15T10:30:00Z', description: 'Last active timestamp', required: false })
  @IsOptional()
  lastActive?: Date;
  roleIds?: number[];
}