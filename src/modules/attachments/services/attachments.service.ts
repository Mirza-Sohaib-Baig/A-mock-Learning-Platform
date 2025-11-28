import {
  Injectable,
  Logger,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { writeFile, mkdir, unlink } from 'fs/promises';
import { join } from 'path';
import { v4 as uuidv4 } from 'uuid';
import { Attachment, AttachmentType } from '../entities/attachment.entity';

export interface UploadAttachmentOptions {
  file: Express.Multer.File;
  attachableType: string; // Model name (e.g., 'Resource', 'Course')
  attachableId: string; // ID of the related model
  field?: string; // Field name (e.g., 'image', 'document')
  uploadedById: string; // User who uploaded the file
  type?: AttachmentType; // File type (auto-detected if not provided)
}

@Injectable()
export class AttachmentsService {
  private readonly logger = new Logger(AttachmentsService.name);
  private readonly uploadDir = 'uploads';

  constructor(
    @InjectRepository(Attachment)
    private readonly attachmentRepository: Repository<Attachment>,
  ) {}

  async uploadAttachment(
    options: UploadAttachmentOptions,
  ): Promise<Attachment> {
    try {
      const { file, attachableType, attachableId, field, uploadedById, type } =
        options;

      // Create upload directory if it doesn't exist
      const moduleDir = join(this.uploadDir, attachableType.toLowerCase());
      await mkdir(moduleDir, { recursive: true });

      // Generate unique filename
      const fileExtension = file.originalname.split('.').pop() || 'bin';
      const fileName = `${uuidv4()}.${fileExtension}`;
      const filePath = join(moduleDir, fileName);

      // Save file from buffer
      if (!file.buffer || file.buffer.length === 0) {
        throw new Error('No file content found');
      }

      await writeFile(filePath, file.buffer);

      // Determine file type if not provided
      const fileType =
        type || this.detectFileType(file.mimetype, fileExtension);

      // Create attachment record
      const attachmentData = {
        originalName: file.originalname,
        fileName,
        filePath: `${moduleDir}/${fileName}`.replace(/\\/g, '/'), // Use forward slashes
        mimeType: file.mimetype,
        fileSize: file.size,
        type: fileType,
        attachableType,
        attachableId,
        field,
        uploadedById,
      };

      const attachment = this.attachmentRepository.create(attachmentData);
      const savedAttachment = await this.attachmentRepository.save(attachment);

      this.logger.log(
        `Attachment uploaded successfully: ${savedAttachment.attachmentId}`,
      );
      return savedAttachment;
    } catch (error) {
      this.logger.error(`Failed to upload attachment: ${error.message}`);
      throw new InternalServerErrorException('Failed to upload attachment');
    }
  }

  async getAttachments(
    attachableType: string,
    attachableId: string,
    field?: string,
  ): Promise<Attachment[]> {
    try {
      const queryBuilder = this.attachmentRepository
        .createQueryBuilder('attachment')
        .where('attachment.attachableType = :attachableType', {
          attachableType,
        })
        .andWhere('attachment.attachableId = :attachableId', { attachableId })
        .andWhere('attachment.isActive = :isActive', { isActive: true });

      if (field) {
        queryBuilder.andWhere('attachment.field = :field', { field });
      }

      const attachments = await queryBuilder
        .orderBy('attachment.createdAt', 'DESC')
        .getMany();

      console.log('🔍 DEBUG: Found attachments:', attachments.length);
      attachments.forEach((attachment, index) => {
        console.log(
          `  ${index + 1}. ${attachment.originalName} (${attachment.attachmentId})`,
        );
      });

      return attachments;
    } catch (error) {
      console.error('❌ Error in getAttachments:', error.message);
      this.logger.error(`Failed to get attachments: ${error.message}`);
      throw new InternalServerErrorException('Failed to get attachments');
    }
  }

  async getAttachment(attachmentId: string): Promise<Attachment> {
    try {
      const attachment = await this.attachmentRepository.findOne({
        where: { attachmentId, isActive: true },
      });

      if (!attachment) {
        throw new NotFoundException(
          `Attachment with ID ${attachmentId} not found`,
        );
      }

      return attachment;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Failed to get attachment: ${error.message}`);
      throw new InternalServerErrorException('Failed to get attachment');
    }
  }

  async deleteAttachment(attachmentId: string): Promise<void> {
    try {
      const attachment = await this.getAttachment(attachmentId);

      // Delete physical file
      try {
        await unlink(attachment.filePath);
        this.logger.log(`Physical file deleted: ${attachment.filePath}`);
      } catch (fileError) {
        this.logger.warn(
          `Failed to delete physical file: ${fileError.message}`,
        );
      }

      // Soft delete attachment record
      attachment.isActive = false;
      await this.attachmentRepository.save(attachment);

      this.logger.log(`Attachment deleted successfully: ${attachmentId}`);
    } catch (error) {
      this.logger.error(`Failed to delete attachment: ${error.message}`);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to delete attachment');
    }
  }

  async incrementDownloadCount(attachmentId: string): Promise<void> {
    try {
      const attachment = await this.getAttachment(attachmentId);
      attachment.downloadCount += 1;
      await this.attachmentRepository.save(attachment);
    } catch (error) {
      this.logger.error(`Failed to increment download count: ${error.message}`);
      throw new InternalServerErrorException(
        'Failed to increment download count',
      );
    }
  }

  private detectFileType(mimeType: string, extension: string): AttachmentType {
    const mimeTypeLower = mimeType.toLowerCase();
    const extensionLower = extension.toLowerCase();

    // Image types
    if (
      mimeTypeLower.startsWith('image/') ||
      ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(extensionLower)
    ) {
      return AttachmentType.IMAGE;
    }

    // Video types
    if (
      mimeTypeLower.startsWith('video/') ||
      ['mp4', 'avi', 'mov', 'wmv', 'flv', 'webm'].includes(extensionLower)
    ) {
      return AttachmentType.VIDEO;
    }

    // Audio types
    if (
      mimeTypeLower.startsWith('audio/') ||
      ['mp3', 'wav', 'ogg', 'aac', 'flac'].includes(extensionLower)
    ) {
      return AttachmentType.AUDIO;
    }

    // PDF
    if (mimeTypeLower === 'application/pdf' || extensionLower === 'pdf') {
      return AttachmentType.PDF;
    }

    // Document types
    if (
      mimeTypeLower.includes('document') ||
      mimeTypeLower.includes('word') ||
      ['doc', 'docx', 'txt', 'rtf', 'odt'].includes(extensionLower)
    ) {
      return AttachmentType.DOCUMENT;
    }

    return AttachmentType.OTHER;
  }
}
