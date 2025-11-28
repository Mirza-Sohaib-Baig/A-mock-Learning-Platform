import {
  SupportTicketStatus,
  SupportTicketPriority,
} from '../entities/support-ticket.entity';

export class SupportTicketResponseDto {
  supportTicketId: string;
  userId: string | null;
  subject: string;
  description: string;
  status: SupportTicketStatus;
  priority: SupportTicketPriority;
  assignedTo: string | null;
  resolvedAt: Date | null;
  closedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  attachmentsCount?: number;
}
