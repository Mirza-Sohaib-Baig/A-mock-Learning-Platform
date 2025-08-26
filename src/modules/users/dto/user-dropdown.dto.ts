import { ApiProperty } from '@nestjs/swagger';

export class UserDropdownItemDto {
  @ApiProperty({ 
    description: 'User ID',
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  userId: string;

  @ApiProperty({ 
    description: 'User full name (firstName + lastName)',
    example: 'John Doe'
  })
  fullName: string;
}

export class UsersByRoleResponseDto {
  @ApiProperty({ 
    description: 'Array of users with userId and fullName',
    type: [UserDropdownItemDto]
  })
  items: UserDropdownItemDto[];

  @ApiProperty({ 
    description: 'Total number of users found',
    example: 5
  })
  total: number;
}
