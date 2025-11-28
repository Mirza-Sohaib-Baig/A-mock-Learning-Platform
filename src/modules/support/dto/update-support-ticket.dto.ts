import { IsString, IsOptional, IsEnum, MaxLength } from 'class-validator';
import {
  SupportTicketStatus,
  SupportTicketPriority,
} from '../entities/support-ticket.entity';

export class UpdateSupportTicketDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  subject?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(SupportTicketStatus)
  status?: SupportTicketStatus;

  @IsOptional()
  @IsEnum(SupportTicketPriority)
  priority?: SupportTicketPriority;

  @IsOptional()
  @IsString()
  assignedTo?: string;
}
