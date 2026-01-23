import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
  UseInterceptors,
  UploadedFiles,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { SupportTicketsService } from '../services/support-tickets.service';
import { CreateSupportTicketDto } from '../dto/create-support-ticket.dto';
import { UpdateSupportTicketDto } from '../dto/update-support-ticket.dto';
import { SupportTicketStatus } from '../entities/support-ticket.entity';
import { AttachmentsService } from '../../attachments/services/attachments.service';
import { AttachmentType } from '../../attachments/entities/attachment.entity';

interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    [key: string]: any;
  };
}

@Controller('support/tickets')
@UseGuards(JwtAuthGuard)
export class SupportTicketsController {
  constructor(
    private readonly supportTicketsService: SupportTicketsService,
    private readonly attachmentsService: AttachmentsService,
  ) {}

  @Post()
  @UseInterceptors(FileFieldsInterceptor([{ name: 'files', maxCount: 10 }]))
  async create(
    @Body() dto: CreateSupportTicketDto,
    @Request() req: AuthenticatedRequest,
    @UploadedFiles() files?: { files?: Express.Multer.File[] },
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Validate file sizes (max 5MB per file)
    const maxFileSize = 5 * 1024 * 1024; // 5MB
    if (files?.files && files.files.length > 0) {
      for (const file of files.files) {
        if (file.size > maxFileSize) {
          throw new BadRequestException(
            `File "${file.originalname}" exceeds the maximum file size limit of 5MB.`,
          );
        }
      }
    }

    const ticket = await this.supportTicketsService.create(dto, userId);

    // Upload attachments if provided
    if (files?.files && files.files.length > 0) {
      await Promise.all(
        files.files.map((file) =>
          this.attachmentsService.uploadAttachment({
            file,
            attachableType: 'SupportTicket',
            attachableId: ticket.supportTicketId,
            field: 'attachment',
            uploadedById: userId,
            type: AttachmentType.DOCUMENT,
          }),
        ),
      );
    }

    return ticket;
  }

  @Get()
  async findAll(
    @Query('status') status?: SupportTicketStatus,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Request() req?: AuthenticatedRequest,
  ) {
    const userId = req?.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.supportTicketsService.findAll(
      userId,
      status,
      limit ? parseInt(limit, 10) : undefined,
      offset ? parseInt(offset, 10) : undefined,
      req.user, // Pass full user object for superadmin check
    );
  }

  @Get(':id/attachments')
  async getAttachments(
    @Param('id') id: string,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Verify ticket exists and user has access (same logic as findOne)
    await this.supportTicketsService.findOne(id, userId, req.user);

    // Get attachments for the ticket
    const attachments = await this.attachmentsService.getAttachments(
      'SupportTicket',
      id,
    );

    return { attachments };
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.supportTicketsService.findOne(id, userId, req.user);
  }

  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateSupportTicketDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.supportTicketsService.update(id, dto, userId, req.user);
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    await this.supportTicketsService.remove(id, userId, req.user);
    return { message: 'Support ticket deleted successfully' };
  }

  @Post(':id/attachments')
  @UseInterceptors(FileFieldsInterceptor([{ name: 'files', maxCount: 10 }]))
  async uploadAttachments(
    @Param('id') id: string,
    @Request() req: AuthenticatedRequest,
    @UploadedFiles() files?: { files?: Express.Multer.File[] },
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Verify ticket exists and user has access (same logic as findOne)
    await this.supportTicketsService.findOne(id, userId, req.user);

    if (!files?.files || files.files.length === 0) {
      throw new BadRequestException('No files provided');
    }

    // Validate file sizes (max 5MB per file)
    const maxFileSize = 5 * 1024 * 1024; // 5MB
    for (const file of files.files) {
      if (file.size > maxFileSize) {
        throw new BadRequestException(
          `File "${file.originalname}" exceeds the maximum file size limit of 5MB.`,
        );
      }
    }

    const attachments = await Promise.all(
      files.files.map((file) =>
        this.attachmentsService.uploadAttachment({
          file,
          attachableType: 'SupportTicket',
          attachableId: id,
          field: 'attachment',
          uploadedById: userId,
          type: AttachmentType.DOCUMENT,
        }),
      ),
    );

    return { attachments };
  }
}
