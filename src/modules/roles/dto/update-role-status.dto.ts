import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty } from 'class-validator';

export class UpdateRoleStatusDto {
  @ApiProperty({
    description: 'Role status (true = active, false = inactive)',
    example: true,
  })
  @IsBoolean()
  @IsNotEmpty()
  status: boolean;
} 