import { ApiProperty } from '@nestjs/swagger';

export class RoleResponseDto {
  @ApiProperty({
    description: 'Role ID',
    example: 'uuid',
  })
  id: string;

  @ApiProperty({
    description: 'Role name',
    example: 'Manager',
  })
  name: string;

  @ApiProperty({
    description: 'Role description',
    example: 'Manager role with full access to user management',
    required: false,
  })
  description?: string;

  @ApiProperty({
    description: 'Role status (true = active, false = inactive)',
    example: true,
  })
  status: boolean;

  @ApiProperty({
    description: 'Permissions grouped by module and function',
    example: {
      User: {
        Account: { Create: true, View: true, Edit: false },
        Roles: { Create: false, View: true, Edit: false },
      },
    },
  })
  permissions: {
    [moduleName: string]: {
      [functionName: string]: {
        [action: string]: boolean;
      };
    };
  };

  @ApiProperty({
    description: 'Creation timestamp',
    example: '2024-01-15T10:30:00Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Last update timestamp',
    example: '2024-01-15T10:30:00Z',
  })
  updatedAt: Date;

  @ApiProperty({
    description: 'ID of the base role this role extends (single base role - for backward compatibility)',
    example: 'uuid',
    required: false,
  })
  baseRoleId?: string | null;

  @ApiProperty({
    description: 'Array of base role IDs this role extends (multiple base roles)',
    example: ['uuid1', 'uuid2', 'uuid3'],
    required: false,
  })
  baseRoleIds?: string[];

  @ApiProperty({
    description: 'Organization ID (null for global roles)',
    example: 'uuid',
    required: false,
  })
  organizationId?: string | null;

  @ApiProperty({
    description: 'Organization name (null for global roles)',
    example: 'Acme Corporation',
    required: false,
  })
  organizationName?: string | null;

  @ApiProperty({
    description:
      'Whether this is a system role (true for superadmin, base personas)',
    example: false,
  })
  isSystemRole: boolean;

  @ApiProperty({
    description: 'Total count of permissions assigned to this role',
    example: 15,
  })
  permissionCount: number;
}
