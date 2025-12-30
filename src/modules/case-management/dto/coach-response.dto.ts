import { ApiProperty } from '@nestjs/swagger';

export class CoachResponseDto {
  @ApiProperty({ description: 'User ID' })
  userId: string;

  @ApiProperty({ description: 'First name', required: false })
  firstName: string | null;

  @ApiProperty({ description: 'Last name', required: false })
  lastName: string | null;

  @ApiProperty({ description: 'Email' })
  email: string;

  @ApiProperty({ description: 'Username' })
  username: string;
}

