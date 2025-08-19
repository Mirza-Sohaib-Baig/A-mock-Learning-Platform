import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsNotEmpty } from 'class-validator';

export class StartExamDto {
  @ApiProperty({
    description: 'Exam ID to start',
    example: 'd8b7f828-20cb-4370-8a45-18a28d1e89d1',
  })
  @IsNotEmpty()
  @IsUUID()
  examId: string;

  @ApiProperty({
    description: 'Booking ID for this exam attempt',
    example: 'f49baf78-3831-4632-a09e-e5914673a652',
  })
  @IsNotEmpty()
  @IsUUID()
  bookingId: string;
}

