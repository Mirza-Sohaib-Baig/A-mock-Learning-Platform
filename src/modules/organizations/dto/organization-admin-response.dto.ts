import { ApiProperty } from '@nestjs/swagger';

export class OrganizationAdminResponseDto {
  @ApiProperty({ example: 'uuid', description: 'User ID' })
  userId: string;

  @ApiProperty({ example: 'John', description: 'First name' })
  firstName: string;

  @ApiProperty({ example: 'Doe', description: 'Last name' })
  lastName: string;

  @ApiProperty({ example: 'admin@acme.com', description: 'Email address' })
  email: string;

  @ApiProperty({ example: 'johndoe', description: 'Username' })
  username: string;

  @ApiProperty({ example: 'uuid', description: 'Organization ID' })
  organizationId: string;

  @ApiProperty({
    example: 'Acme Corporation',
    description: 'Organization name',
  })
  organizationName: string;

  @ApiProperty({
    example: 'admin',
    description: 'Role within organization',
    nullable: true,
  })
  role: string | null;

  @ApiProperty({
    example: 'uuid',
    description: 'Role ID',
    nullable: true,
  })
  roleId: string | null;

  @ApiProperty({
    example: true,
    description: 'Whether user is admin of the organization',
  })
  isAdmin: boolean;

  @ApiProperty({ example: 'active', description: 'Status', nullable: true })
  status: string | null;

  @ApiProperty({ example: '2024-01-15T10:30:00Z', description: 'Created date' })
  createdAt: Date;

  @ApiProperty({
    example: '2024-01-15T10:30:00Z',
    description: 'Last updated date',
  })
  updatedAt: Date;
}

export class OrganizationAdminsListResponseDto {
  @ApiProperty({
    type: [OrganizationAdminResponseDto],
    description: 'List of organization admins',
  })
  admins: OrganizationAdminResponseDto[];

  @ApiProperty({ example: 25, description: 'Total number of admins' })
  total: number;

  @ApiProperty({ example: 1, description: 'Current page' })
  page: number;

  @ApiProperty({ example: 10, description: 'Items per page' })
  limit: number;

  @ApiProperty({ example: 3, description: 'Total pages' })
  totalPages: number;
}
