import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsOptional, IsString, ValidateIf, IsUUID, IsIn, ArrayMinSize } from 'class-validator';

export class ExportRolesCsvDto {
  @ApiProperty({
    description: 'Array of role IDs to export. Use "all" to export all roles.',
    example: ['uuid1', 'uuid2'],
    required: false,
  })
  @ValidateIf((o) => o.exportAll !== 'all')
  @IsArray()
  @IsOptional()
  @ArrayMinSize(1, { message: 'roleIds must not be empty when provided' })
  @IsUUID('4', { each: true })
  roleIds?: string[];

  @ApiProperty({
    description: 'Set to "all" to export all roles',
    example: 'all',
    required: false,
  })
  @ValidateIf((o) => !o.roleIds || o.roleIds.length === 0)
  @IsString()
  @IsOptional()
  @IsIn(['all'], { message: 'exportAll must be "all"' })
  exportAll?: string;
} 