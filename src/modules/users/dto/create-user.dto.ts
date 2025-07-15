import { IsEmail, IsNotEmpty, IsString, IsOptional, MinLength, IsArray, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Role } from '../../../common/enums/role.enum';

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

  @ApiProperty({ example: 'https://example.com/avatar.jpg', description: 'Avatar URL', required: false })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiProperty({ example: 'password123', description: 'User password', required: false })
  @IsOptional()
  @IsString()
  @MinLength(8)
  password?: string;

  @ApiProperty({ example: { key: 'value' }, description: 'Custom fields', required: false })
  @IsOptional()
  customFields?: Record<string, any>;

  @ApiProperty({ example: { theme: 'dark' }, description: 'User configuration', required: false })
  @IsOptional()
  config?: Record<string, any>;

  @ApiProperty({ example: 'auth0|123456', description: 'Auth0 user ID', required: false })
  @IsOptional()
  @IsString()
  auth0UserId?: string;

  @ApiProperty({ 
    example: [Role.User], 
    description: 'User roles',
    enum: Role,
    isArray: true,
    required: false 
  })
  @IsOptional()
  @IsArray()
  @IsEnum(Role, { each: true })
  roles?: Role[];
}