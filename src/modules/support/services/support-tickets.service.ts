import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  SupportTicket,
  SupportTicketStatus,
} from '../entities/support-ticket.entity';
import { CreateSupportTicketDto } from '../dto/create-support-ticket.dto';
import { UpdateSupportTicketDto } from '../dto/update-support-ticket.dto';
import { SupportTicketResponseDto } from '../dto/support-ticket-response.dto';
import { AttachmentsService } from '../../attachments/services/attachments.service';
import { TenantFilterUtils } from '../../../common/utils/tenant-filter.utils';

@Injectable()
export class SupportTicketsService {
  private readonly logger = new Logger(SupportTicketsService.name);

  constructor(
    @InjectRepository(SupportTicket)
    private readonly ticketRepository: Repository<SupportTicket>,
    private readonly attachmentsService: AttachmentsService,
  ) {}

  async create(
    dto: CreateSupportTicketDto,
    userId?: string,
  ): Promise<SupportTicketResponseDto> {
    const ticket = this.ticketRepository.create({
      ...dto,
      userId: userId || null,
      priority: dto.priority,
    });

    const saved = await this.ticketRepository.save(ticket);
    return this.map(saved);
  }

  async findAll(
    userId?: string,
    status?: SupportTicketStatus,
    limit?: number,
    offset?: number,
    user?: any,
  ): Promise<{ tickets: SupportTicketResponseDto[]; total: number }> {
    if (!userId) {
      throw new ForbiddenException('User not authenticated');
    }

    const isSuperadmin = user && TenantFilterUtils.isSuperadmin(user);

    const qb = this.ticketRepository
      .createQueryBuilder('ticket')
      .orderBy('ticket.createdAt', 'DESC');

    // Regular users can only see their own tickets
    // Superadmins can see all tickets
    if (!isSuperadmin) {
      qb.where('ticket.userId = :userId', { userId });
    }
    // If superadmin, no filter applied - they see all tickets

    if (status) {
      qb.andWhere('ticket.status = :status', { status });
    }

    const total = await qb.getCount();

    if (limit !== undefined) {
      qb.take(limit);
    }
    if (offset !== undefined) {
      qb.skip(offset);
    }

    const tickets = await qb.getMany();

    // Get attachment counts for each ticket
    const ticketsWithAttachments = await Promise.all(
      tickets.map(async (ticket) => {
        const attachments = await this.attachmentsService.getAttachments(
          'SupportTicket',
          ticket.supportTicketId,
        );
        return {
          ...this.map(ticket),
          attachmentsCount: attachments.length,
        };
      }),
    );

    return {
      tickets: ticketsWithAttachments,
      total,
    };
  }

  async findOne(
    id: string,
    userId?: string,
    user?: any,
  ): Promise<SupportTicketResponseDto> {
    if (!userId) {
      throw new ForbiddenException('User not authenticated');
    }

    const ticket = await this.ticketRepository.findOne({
      where: { supportTicketId: id },
    });

    if (!ticket) {
      throw new NotFoundException('Support ticket not found');
    }

    const isSuperadmin = user && TenantFilterUtils.isSuperadmin(user);

    // Regular users can only view their own tickets
    // Superadmins can view any ticket
    if (!isSuperadmin && ticket.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to view this ticket',
      );
    }

    const attachments = await this.attachmentsService.getAttachments(
      'SupportTicket',
      id,
    );
    return {
      ...this.map(ticket),
      attachmentsCount: attachments.length,
    };
  }

  async update(
    id: string,
    dto: UpdateSupportTicketDto,
    userId?: string,
    user?: any,
  ): Promise<SupportTicketResponseDto> {
    // Only superadmins can update support tickets
    if (!user || !TenantFilterUtils.isSuperadmin(user)) {
      throw new ForbiddenException(
        'Only superadmins can update support tickets',
      );
    }

    const ticket = await this.ticketRepository.findOne({
      where: { supportTicketId: id },
    });

    if (!ticket) {
      throw new NotFoundException('Support ticket not found');
    }

    // Update status timestamps
    if (dto.status === SupportTicketStatus.RESOLVED && !ticket.resolvedAt) {
      ticket.resolvedAt = new Date();
    }
    if (dto.status === SupportTicketStatus.CLOSED && !ticket.closedAt) {
      ticket.closedAt = new Date();
    }

    Object.assign(ticket, dto);
    const updated = await this.ticketRepository.save(ticket);
    return this.map(updated);
  }

  async remove(id: string, userId?: string, user?: any): Promise<void> {
    // Only superadmins can delete support tickets
    if (!user || !TenantFilterUtils.isSuperadmin(user)) {
      throw new ForbiddenException(
        'Only superadmins can delete support tickets',
      );
    }

    const ticket = await this.ticketRepository.findOne({
      where: { supportTicketId: id },
    });

    if (!ticket) {
      throw new NotFoundException('Support ticket not found');
    }

    await this.ticketRepository.remove(ticket);
  }

  private map(ticket: SupportTicket): SupportTicketResponseDto {
    return {
      supportTicketId: ticket.supportTicketId,
      userId: ticket.userId || null,
      subject: ticket.subject,
      description: ticket.description,
      status: ticket.status,
      priority: ticket.priority,
      assignedTo: ticket.assignedTo || null,
      resolvedAt: ticket.resolvedAt || null,
      closedAt: ticket.closedAt || null,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
    };
  }
}
