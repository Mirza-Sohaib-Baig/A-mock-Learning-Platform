import { ApiProperty } from '@nestjs/swagger';

export class OrganizationLogosDto {
  @ApiProperty({
    description: 'SAS URL for the 64x64 logo',
    example: 'https://storage.azure.com/container/logo.png?sas-token',
    required: false,
  })
  logo?: string;

  @ApiProperty({
    description: 'SAS URL for the 256x60 logo with organization name',
    example: 'https://storage.azure.com/container/logo-with-name.png?sas-token',
    required: false,
  })
  logoWithName?: string;
}

export class OrganizationResponseDto {
  @ApiProperty({ example: 'uuid', description: 'Organization ID' })
  organizationId: string;

  @ApiProperty({ example: 'Acme Corporation', description: 'Organization name' })
  name: string;

  @ApiProperty({ example: '123 Main St', description: 'Organization address', nullable: true })
  address: string | null;

  @ApiProperty({ example: 'contact@acme.com', description: 'Organization email', nullable: true })
  email: string | null;

  @ApiProperty({ description: 'Organization configuration', nullable: true })
  config: Record<string, any> | null;

  @ApiProperty({ example: 'active', description: 'Organization status', nullable: true })
  status: string | null;

  @ApiProperty({ example: 'A great organization', description: 'Organization description', nullable: true })
  description: string | null;

  @ApiProperty({ example: '+1-555-0123', description: 'Phone number', nullable: true })
  phoneNumber: string | null;

  @ApiProperty({ example: 'https://acme.com', description: 'Website URL', nullable: true })
  website: string | null;

  @ApiProperty({ example: '2024-01-15T10:30:00Z', description: 'Created date' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T10:30:00Z', description: 'Last updated date' })
  updatedAt: Date;

  @ApiProperty({
    type: OrganizationLogosDto,
    description: 'Organization logos with SAS URLs',
  })
  logos: OrganizationLogosDto;
}
