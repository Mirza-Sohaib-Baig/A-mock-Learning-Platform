import { IsNotEmpty, IsUUID, IsOptional, IsObject } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class StartQuizAttemptDto {
  @ApiProperty({ example: 'uuid-here', description: 'Course quiz ID' })
  @IsNotEmpty()
  @IsUUID()
  quizId: string;

  @ApiProperty({ 
    example: {
      browser: "Chrome",
      version: "120.0.0.0",
      platform: "Windows"
    }, 
    description: 'Additional metadata for the attempt', 
    required: false 
  })
  @IsOptional()
  @IsObject()
  metadata?: any;
} 