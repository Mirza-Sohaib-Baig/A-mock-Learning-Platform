import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { readFile } from 'fs/promises';
import { join } from 'path';
import {
  ScormImport,
  ScormImportStatus,
} from '../entities/scorm-import.entity';
import {
  ScormImportLog,
  ScormLogLevel,
} from '../entities/scorm-import-log.entity';
import {
  Attachment,
  AttachmentType,
} from '../../attachments/entities/attachment.entity';
import { AttachmentsService } from '../../attachments/services/attachments.service';
import { ScormPackageService } from './scorm-package.service';
import {
  ImportCourseDto,
  RecentImportDto,
  ImportStatusDto,
} from '../dto/scorm-import.dto';

@Injectable()
export class ScormImportService {
  private readonly logger = new Logger(ScormImportService.name);

  constructor(
    @InjectRepository(ScormImport)
    private scormImportRepository: Repository<ScormImport>,
    @InjectRepository(ScormImportLog)
    private scormImportLogRepository: Repository<ScormImportLog>,
    @InjectRepository(Attachment)
    private attachmentRepository: Repository<Attachment>,
    private attachmentsService: AttachmentsService,
    private scormPackageService: ScormPackageService,
  ) {}

  /**
   * Start SCORM import process
   */
  async startImport(
    file: Express.Multer.File,
    userId: string,
    importSettings: ImportCourseDto,
  ): Promise<{ importId: string; validationResult: any }> {
    this.logger.log(`Starting SCORM import for user ${userId}`);

    try {
      // Create import record
      const scormImport = this.scormImportRepository.create({
        originalFilename: file.originalname,
        fileSize: file.size,
        importStatus: ScormImportStatus.PENDING,
        importSettings: importSettings,
        importedBy: userId,
      });

      const savedImport = await this.scormImportRepository.save(scormImport);

      // Upload file as attachment
      const attachment = await this.attachmentsService.uploadAttachment({
        file,
        attachableType: 'scorm_import',
        attachableId: savedImport.importId,
        field: 'scorm_package',
        uploadedById: userId,
        type: AttachmentType.OTHER,
      });

      // Link attachment to import
      savedImport.attachmentId = attachment.attachmentId;
      await this.scormImportRepository.save(savedImport);

      // Validate SCORM package
      await this.scormPackageService.updateImportStatus(
        savedImport,
        ScormImportStatus.VALIDATING,
        0, // 0% progress during validation
      );
      const validationResult =
        await this.scormPackageService.validateScormPackage(file, savedImport);

      // Update import with validation results
      savedImport.validationErrors = validationResult.errors;
      savedImport.importPreview = validationResult.preview;
      savedImport.scormVersion = validationResult.scormVersion as any;

      if (validationResult.isValid) {
        // Update status to VALIDATING after successful validation
        savedImport.importStatus = ScormImportStatus.VALIDATING;
        savedImport.progressPercentage = 10; // 10% progress after validation
        await this.scormPackageService.updateImportStatus(
          savedImport,
          ScormImportStatus.VALIDATING,
          10, // 10% progress after validation
        );
        this.logger.log(
          `SCORM package validation successful for import ${savedImport.importId}`,
        );
      } else {
        savedImport.importStatus = ScormImportStatus.FAILED;
        savedImport.progressPercentage = 0; // 0% progress when failed
        await this.scormPackageService.updateImportStatus(
          savedImport,
          ScormImportStatus.FAILED,
          0, // 0% progress when failed
        );
      }

      await this.scormImportRepository.save(savedImport);

      return {
        importId: savedImport.importId,
        validationResult,
      };
    } catch (error) {
      this.logger.error(
        `Failed to start SCORM import: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException(
        `Failed to start SCORM import: ${error.message}`,
      );
    }
  }

  /**
   * Complete SCORM import process
   */
  async completeImport(
    importId: string,
    userId: string,
  ): Promise<{ courseId: string | null; bucketUrl: string }> {
    this.logger.log(`Completing SCORM import ${importId} for user ${userId}`);

    const scormImport = await this.scormImportRepository.findOne({
      where: { importId, importedBy: userId },
      relations: ['attachment'],
    });

    if (!scormImport) {
      throw new NotFoundException('SCORM import not found');
    }

    if (
      scormImport.importStatus !== ScormImportStatus.PENDING &&
      scormImport.importStatus !== ScormImportStatus.VALIDATING &&
      scormImport.importStatus !== ScormImportStatus.EXTRACTING &&
      scormImport.importStatus !== ScormImportStatus.PROCESSING
    ) {
      throw new BadRequestException(
        'Import is not in a valid state for completion',
      );
    }

    try {
      // If already processing, just complete the import
      if (scormImport.importStatus === ScormImportStatus.PROCESSING) {
        this.logger.log(`Import ${importId} already processed, completing...`);

        // Set courseId to null for now (will be set when actual course is created)
        const bucketUrl = `https://scorm-course-${scormImport.importId.replace(/-/g, '')}.nyc3.digitaloceanspaces.com`;

        // Update courseId and bucketUrl separately to avoid foreign key constraint issues
        await this.scormImportRepository.update(
          { importId: scormImport.importId },
          {
            courseId: null, // Don't set courseId until actual course is created
            bucketUrl: bucketUrl,
          },
        );

        await this.scormPackageService.updateImportStatus(
          scormImport,
          ScormImportStatus.COMPLETED,
          100, // 100% complete
        );

        return { courseId: null, bucketUrl };
      }

      // If in pending or validating status, process the SCORM package
      if (
        scormImport.importStatus === ScormImportStatus.PENDING ||
        scormImport.importStatus === ScormImportStatus.VALIDATING
      ) {
        this.logger.log(`Processing SCORM package for import ${importId}...`);
      }

      // Get the uploaded file
      const attachment = await this.attachmentRepository.findOne({
        where: { attachmentId: scormImport.attachmentId },
      });

      if (!attachment) {
        throw new NotFoundException('SCORM package file not found');
      }

      // Read the actual file content from the file system
      this.logger.log(`Reading file from path: ${attachment.filePath}`);
      let fileBuffer: Buffer;
      try {
        fileBuffer = await readFile(attachment.filePath);
        this.logger.log(
          `File read successfully, size: ${fileBuffer.length} bytes`,
        );
      } catch (error) {
        this.logger.error(`Failed to read file: ${error.message}`);
        throw new BadRequestException(
          `Failed to read SCORM package file: ${error.message}`,
        );
      }

      // Create file object from attachment with actual content
      const file: Express.Multer.File = {
        fieldname: 'file',
        originalname: attachment.originalName,
        encoding: '7bit',
        mimetype: attachment.mimeType,
        size: attachment.fileSize,
        buffer: fileBuffer, // Actual file content
        stream: null as any, // Required by Multer.File interface
        destination: '',
        filename: attachment.fileName,
        path: attachment.filePath,
      };

      // Process SCORM package
      const result = await this.scormPackageService.processScormPackage(
        scormImport,
        file,
      );

      // Update import with course information separately to avoid foreign key constraint issues
      await this.scormImportRepository.update(
        { importId: scormImport.importId },
        {
          courseId: result.courseId,
          bucketUrl: result.bucketUrl,
        },
      );

      await this.scormPackageService.updateImportStatus(
        scormImport,
        ScormImportStatus.COMPLETED,
        100, // 100% complete
      );

      return result;
    } catch (error) {
      this.logger.error(
        `Failed to complete SCORM import: ${error.message}`,
        error.stack,
      );
      await this.scormPackageService.updateImportStatus(
        scormImport,
        ScormImportStatus.FAILED,
        0, // 0% progress when failed
        error.message,
      );
      throw new BadRequestException(
        `Failed to complete SCORM import: ${error.message}`,
      );
    }
  }

  /**
   * Get import status
   */
  async getImportStatus(
    importId: string,
    userId: string,
  ): Promise<ImportStatusDto> {
    const scormImport = await this.scormImportRepository.findOne({
      where: { importId, importedBy: userId },
    });

    if (!scormImport) {
      throw new NotFoundException('SCORM import not found');
    }

    // Get recent logs
    const logs = await this.scormImportLogRepository.find({
      where: { importId },
      order: { createdAt: 'DESC' },
      take: 10,
    });

    return {
      importId: scormImport.importId,
      status: scormImport.importStatus,
      progress: scormImport.progressPercentage,
      errorMessage: scormImport.errorMessage,
      courseId: scormImport.courseId,
      logs: logs.map((log) => ({
        level: log.logLevel,
        message: log.logMessage,
        timestamp: log.createdAt,
      })),
    };
  }

  /**
   * Get recent imports for user
   */
  async getRecentImports(
    userId: string,
    limit: number = 10,
  ): Promise<RecentImportDto[]> {
    const imports = await this.scormImportRepository.find({
      where: { importedBy: userId },
      order: { importedAt: 'DESC' },
      take: limit,
      relations: ['course'],
    });

    return imports.map((importItem) => ({
      importId: importItem.importId,
      courseTitle: importItem.importPreview?.title || 'Untitled Course',
      importedAt: importItem.importedAt,
      importedBy: importItem.importedBy,
      status: importItem.importStatus,
      courseId: importItem.courseId,
    }));
  }

  /**
   * Cancel import
   */
  async cancelImport(importId: string, userId: string): Promise<void> {
    const scormImport = await this.scormImportRepository.findOne({
      where: { importId, importedBy: userId },
    });

    if (!scormImport) {
      throw new NotFoundException('SCORM import not found');
    }

    if (scormImport.importStatus === ScormImportStatus.COMPLETED) {
      throw new BadRequestException('Cannot cancel completed import');
    }

    await this.scormPackageService.updateImportStatus(
      scormImport,
      ScormImportStatus.CANCELLED,
      0, // 0% progress when cancelled
    );
    await this.scormPackageService.logImport(
      scormImport,
      ScormLogLevel.INFO,
      'Import cancelled by user',
    );
  }

  /**
   * Get import details
   */
  async getImportDetails(
    importId: string,
    userId: string,
  ): Promise<ScormImport> {
    const scormImport = await this.scormImportRepository.findOne({
      where: { importId, importedBy: userId },
      relations: ['course', 'attachment', 'logs'],
    });

    if (!scormImport) {
      throw new NotFoundException('SCORM import not found');
    }

    return scormImport;
  }

  /**
   * Get all imports for admin
   */
  async getAllImports(
    limit: number = 50,
    offset: number = 0,
  ): Promise<{
    imports: ScormImport[];
    total: number;
  }> {
    const [imports, total] = await this.scormImportRepository.findAndCount({
      order: { importedAt: 'DESC' },
      take: limit,
      skip: offset,
      relations: ['course', 'importer'],
    });

    return { imports, total };
  }

  /**
   * Fix stuck imports (temporary method for debugging)
   */
  async fixStuckImport(importId: string, userId: string): Promise<void> {
    const scormImport = await this.scormImportRepository.findOne({
      where: { importId, importedBy: userId },
    });

    if (!scormImport) {
      throw new NotFoundException('SCORM import not found');
    }

    // If import is pending but has validation logs, it means validation completed successfully
    if (scormImport.importStatus === ScormImportStatus.PENDING) {
      const logs = await this.scormImportLogRepository.find({
        where: { importId },
        order: { createdAt: 'DESC' },
        take: 5,
      });

      const hasValidationCompleted = logs.some(
        (log) => log.logMessage === 'SCORM package validation completed',
      );

      if (hasValidationCompleted) {
        await this.scormPackageService.updateImportStatus(
          scormImport,
          ScormImportStatus.VALIDATING,
          10, // 10% progress after validation
        );
        this.logger.log(`Fixed stuck import ${importId} - set to validating`);
      }
    }
  }
}
