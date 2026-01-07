import {
  IsString,
  IsOptional,
  IsArray,
  IsUUID,
  MinLength,
  MaxLength,
  IsObject,
  IsBoolean,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class FunctionPermissionDto {
  @ApiProperty({ example: true })
  Create: boolean;

  @ApiProperty({ example: true })
  View: boolean;

  @ApiProperty({ example: false })
  Edit: boolean;
}

export class UpdateRoleDto {
  @ApiProperty({
    description: 'Role name',
    example: 'Manager',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @ApiProperty({
    description: 'Role description',
    example: 'Manager role with full access to user management',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string;

  @ApiProperty({
    description: 'Role status (true = active, false = inactive)',
    example: true,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  status?: boolean;

  @ApiProperty({
    description: 'Array of permission IDs',
    example: ['uuid1', 'uuid2'],
    required: false,
  })
  @IsArray()
  @IsOptional()
  @IsUUID('4', { each: true })
  permissionIds?: string[];

  @ApiProperty({
    description:
      'Module-based permissions object. Accepts any module structure.',
    example: {
      User: {
        Account: { Create: true, View: true, Edit: false },
        Roles: { Create: false, View: true, Edit: false },
      },
      Dashboard: {
        Admin: { Create: false, View: true, Edit: false },
      },
    },
    required: false,
  })
  @IsObject()
  @IsOptional()
  permissions?: Record<
    string,
    Record<string, { Create?: boolean; View?: boolean; Edit?: boolean }>
  >;

  @ApiProperty({
    description: 'ID of the base role this role extends',
    example: 'uuid',
    required: false,
  })
  @IsUUID('4')
  @IsOptional()
  baseRoleId?: string;

  @ApiProperty({
    description: 'Array of base role IDs this role extends (multiple base roles)',
    example: ['uuid1', 'uuid2', 'uuid3'],
    required: false,
  })
  @IsArray()
  @IsOptional()
  @IsUUID('4', { each: true })
  baseRoleIds?: string[];

  @ApiProperty({
    description:
      'Organization ID (null for global roles, only superadmin can set global roles)',
    example: 'uuid',
    required: false,
  })
  @IsUUID('4')
  @IsOptional()
  organizationId?: string;
}
