import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsOptional, IsString, ValidateIf } from 'class-validator';

export class ExportRolesCsvDto {
  @ApiProperty({
    description: 'Array of role IDs to export. Use "all" to export all roles.',
    example: ['uuid1', 'uuid2'],
    required: false,
  })
  @ValidateIf((o) => o.exportAll !== 'all')
  @IsArray()
  @IsOptional()
  roleIds?: string[];

  @ApiProperty({
    description: 'Set to "all" to export all roles',
    example: 'all',
    required: false,
  })
  @ValidateIf((o) => !o.roleIds || o.roleIds.length === 0)
  @IsString()
  @IsOptional()
  exportAll?: string;
} 