import { IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class UpdateUserStatusDto {
  @ApiProperty({ 
    example: 1, 
    description: 'User status (1=active, 0=inactive)', 
    enum: [0, 1],
    required: true 
  })
  @IsIn([0, 1])
  @Transform(({ value }) => {
    if (value === 'active') return 1;
    if (value === 'inactive') return 0;
    return value;
  })
  status: number;
} 