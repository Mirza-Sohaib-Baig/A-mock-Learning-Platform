import { IsString, IsNotEmpty, IsOptional, IsBoolean } from 'class-validator';

export class CreateSupportTicketCommentDto {
  @IsString()
  @IsNotEmpty()
  comment: string;

  @IsOptional()
  @IsBoolean()
  isInternal?: boolean;
}

