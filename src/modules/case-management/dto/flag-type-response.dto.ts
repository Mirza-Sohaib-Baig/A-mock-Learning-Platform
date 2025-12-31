import { ApiProperty } from '@nestjs/swagger';

export class FlagTypeResponseDto {
  @ApiProperty({ description: 'Flag type ID' })
  flagTypeId: string;

  @ApiProperty({ description: 'Flag type name (key)' })
  name: string;

  @ApiProperty({ description: 'Flag type label (display name)' })
  label: string;

  @ApiProperty({ description: 'Flag type description', required: false })
  description: string | null;

  @ApiProperty({ description: 'Whether the flag type is active' })
  isActive: boolean;
}

