import {
  IsString,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  IsBoolean,
  IsIn,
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

  @ApiProperty({ example: 'password123', description: 'Admin password' })
  @IsNotEmpty()
  @IsString()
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
    description: 'Role within organization',
    enum: ['admin', 'editor', 'viewer'],
  })
  @IsOptional()
  @IsIn(['admin', 'editor', 'viewer'])
  role?: string;

  @ApiProperty({
    example: true,
    description: 'Whether user is admin of the organization',
  })
  @IsOptional()
  @IsBoolean()
  isAdmin?: boolean;
}
