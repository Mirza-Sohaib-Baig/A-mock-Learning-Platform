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

  // Temporary storage for validated files (in-memory cache)
  // In production, consider using Redis or filesystem with TTL
  private tempFileCache = new Map<
    string,
    {
      file: Express.Multer.File;
      validationResult: any;
      userId: string;
      importSettings: ImportCourseDto;
      timestamp: number;
    }
  >();

  /**
   * Generate a collision-free unique importId
   * Checks against both DB and temp cache to ensure uniqueness
   */
  private async generateUniqueImportId(): Promise<string> {
    let attempts = 0;
    const maxAttempts = 5;

    while (attempts < maxAttempts) {
      const importId = uuidv4();

      // Check if exists in temp cache
      if (this.tempFileCache.has(importId)) {
        attempts++;
        this.logger.warn(
          `ImportId collision in cache (attempt ${attempts}): ${importId}`,
        );
        continue;
      }

      // Check if exists in database
      const existingImport = await this.scormImportRepository.findOne({
        where: { importId },
      });

      if (!existingImport) {
        // Unique ID found!
        this.logger.log(`Generated unique importId: ${importId}`);
        return importId;
      }

      attempts++;
      this.logger.warn(
        `ImportId collision in DB (attempt ${attempts}): ${importId}`,
      );
    }

    // Fallback: add timestamp suffix for extra uniqueness
    const fallbackId = `${uuidv4()}-${Date.now()}`;
    this.logger.warn(
      `Using fallback importId after ${maxAttempts} attempts: ${fallbackId}`,
    );
    return fallbackId;
  }

  /**
   * Start SCORM import process (Validation only - NO DB records created)
   * This validates the SCORM package and caches it temporarily with a unique importId
   * DB records are created later when completeImport is called WITH THE SAME importId
   */
  async startImport(
    file: Express.Multer.File,
    userId: string,
    importSettings: ImportCourseDto,
  ): Promise<{ importId: string; validationResult: any }> {
    this.logger.log(
      `Starting SCORM validation (no DB records) for user ${userId}`,
    );

    try {
      // Generate a collision-free unique importId
      // This same ID will be used when creating the DB record in completeImport
      const uniqueImportId = await this.generateUniqueImportId();

      // Validate SCORM package IN-MEMORY (no DB records)
      const validationResult =
        await this.scormPackageService.validateScormPackageInMemory(file);

      // Cache the file and validation result temporarily
      // This will be used when user clicks "Complete Import"
      this.tempFileCache.set(uniqueImportId, {
        file,
        validationResult,
        userId,
        importSettings,
        timestamp: Date.now(),
      });

      // Schedule cleanup after 1 hour to prevent memory leaks
      setTimeout(
        () => {
          if (this.tempFileCache.has(uniqueImportId)) {
            this.logger.log(
              `Cleaning up expired temp file for import ${uniqueImportId}`,
            );
            this.tempFileCache.delete(uniqueImportId);
          }
        },
        60 * 60 * 1000,
      ); // 1 hour TTL

      this.logger.log(
        `SCORM validation completed for temp import ${uniqueImportId}. Valid: ${validationResult.isValid}`,
      );

      return {
        importId: uniqueImportId, // This ID will be used in DB when user completes import
        validationResult,
      };
    } catch (error) {
      this.logger.error(
        `Failed to validate SCORM package: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException(
        `Failed to validate SCORM package: ${error.message}`,
      );
    }
  }

  /**
   * Complete SCORM import process
   * This is where DB records are actually created and the import is processed
   * ASYNC: Returns immediately and processes in the background to avoid gateway timeouts
   */
  async completeImport(
    importId: string,
    userId: string,
    instructorId?: string,
  ): Promise<{ importId: string; status: string; message: string }> {
    this.logger.log(`Completing SCORM import ${importId} for user ${userId}`);

    // Check if this is a temporary import (from validation) or existing DB record
    const tempData = this.tempFileCache.get(importId);

    if (tempData) {
      // This is a NEW import from temp cache - create DB records now
      this.logger.log(
        `Found temp cached import ${importId}, creating DB records...`,
      );

      // Verify user matches
      if (tempData.userId !== userId) {
        throw new BadRequestException('Unauthorized to complete this import');
      }

      // Check if validation was successful
      if (!tempData.validationResult.isValid) {
        throw new BadRequestException(
          'Cannot complete import - validation failed',
        );
      }

      try {
        // NOW create the DB records (only when user confirms import)
        // IMPORTANT: Use the SAME importId that was generated during validation
        const scormImport = this.scormImportRepository.create({
          importId: importId, // Use the pre-generated importId from validation
          originalFilename: tempData.file.originalname,
          fileSize: tempData.file.size,
          importStatus: ScormImportStatus.PENDING,
          importSettings: tempData.importSettings,
          importedBy: userId,
          validationErrors: tempData.validationResult.errors || [],
          importPreview: tempData.validationResult.preview,
          scormVersion: tempData.validationResult.scormVersion,
          progressPercentage: 0,
        });

        const savedImport = await this.scormImportRepository.save(scormImport);
        this.logger.log(
          `Created ScormImport DB record with importId: ${savedImport.importId}`,
        );

        // Upload file as attachment
        const attachment = await this.attachmentsService.uploadAttachment({
          file: tempData.file,
          attachableType: 'scorm_import',
          attachableId: savedImport.importId,
          field: 'scorm_package',
          uploadedById: userId,
          type: AttachmentType.OTHER,
        });

        // Link attachment to import
        savedImport.attachmentId = attachment.attachmentId;
        await this.scormImportRepository.save(savedImport);

        // Update status to processing
        await this.scormPackageService.updateImportStatus(
          savedImport,
          ScormImportStatus.PROCESSING,
          10,
        );

        // Start processing in the background (non-blocking)
        this.processImportInBackground(
          savedImport,
          tempData.file,
          importId,
          instructorId,
        );

        // Return immediately with processing status
        return {
          importId: savedImport.importId,
          status: 'processing',
          message:
            'SCORM import is being processed. Use the status endpoint to check progress.',
        };
      } catch (error) {
        // Clean up temp cache on error
        this.tempFileCache.delete(importId);

        this.logger.error(
          `Failed to complete SCORM import from temp cache: ${error.message}`,
          error.stack,
        );
        throw new BadRequestException(
          `Failed to complete SCORM import: ${error.message}`,
        );
      }
    }

    // FALLBACK: Check if this is an existing DB record (for backwards compatibility)
    const scormImport = await this.scormImportRepository.findOne({
      where: { importId, importedBy: userId },
      relations: ['attachment'],
    });

    if (!scormImport) {
      throw new NotFoundException(
        'SCORM import not found. The import may have expired (1 hour timeout) or the import ID is invalid.',
      );
    }

    // Handle existing DB record (old flow - for backwards compatibility)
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
        buffer: fileBuffer,
        stream: null as any,
        destination: '',
        filename: attachment.fileName,
        path: attachment.filePath,
      };

      // Start processing in the background (non-blocking)
      this.processImportInBackground(scormImport, file, null, instructorId);

      // Return immediately with processing status
      return {
        importId: scormImport.importId,
        status: 'processing',
        message:
          'SCORM import is being processed. Use the status endpoint to check progress.',
      };
    } catch (error) {
      this.logger.error(
        `Failed to complete SCORM import: ${error.message}`,
        error.stack,
      );
      await this.scormPackageService.updateImportStatus(
        scormImport,
        ScormImportStatus.FAILED,
        0,
        error.message,
      );
      throw new BadRequestException(
        `Failed to complete SCORM import: ${error.message}`,
      );
    }
  }

  /**
   * Process import in the background (non-blocking)
   * This prevents gateway timeouts in production
   */
  private async processImportInBackground(
    scormImport: ScormImport,
    file: Express.Multer.File,
    tempImportId: string | null,
    instructorId?: string,
  ): Promise<void> {
    try {
      this.logger.log(
        `Starting background processing for import ${scormImport.importId}`,
      );

      // Process SCORM package
      const result = await this.scormPackageService.processScormPackage(
        scormImport,
        file,
        instructorId,
      );

      // Update import with course information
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
        100,
      );

      // Clean up temp cache if this was from temp
      if (tempImportId) {
        this.tempFileCache.delete(tempImportId);
        this.logger.log(`Cleaned up temp cache for import ${tempImportId}`);
      }

      this.logger.log(
        `Successfully completed background processing for import ${scormImport.importId}`,
      );
    } catch (error) {
      this.logger.error(
        `Background processing failed for import ${scormImport.importId}: ${error.message}`,
        error.stack,
      );

      // Clean up temp cache on error
      if (tempImportId) {
        this.tempFileCache.delete(tempImportId);
      }

      // Update status to failed
      await this.scormPackageService.updateImportStatus(
        scormImport,
        ScormImportStatus.FAILED,
        0,
        error.message,
      );
    }
  }

  /**
   * Get import status
   * Checks DB first (for processing imports), then temp cache (for validation-only)
   */
  async getImportStatus(
    importId: string,
    userId: string,
  ): Promise<ImportStatusDto> {
    // PRIORITY 1: Check DB first for processing/completed imports
    const scormImport = await this.scormImportRepository.findOne({
      where: { importId, importedBy: userId },
    });

    if (scormImport) {
      // Found in DB - return actual processing status
      return {
        importId: scormImport.importId,
        status: scormImport.importStatus,
        progress: scormImport.progressPercentage,
        totalFiles: scormImport.totalFiles,
        currentFileNumber: scormImport.currentFileNumber,
        currentFileName: scormImport.currentFileName,
        errorMessage: scormImport.errorMessage,
        courseId: scormImport.courseId,
        bucketUrl: scormImport.bucketUrl,
      };
    }

    // PRIORITY 2: Check temp cache for validation-only imports (not yet started)
    const tempData = this.tempFileCache.get(importId);

    if (tempData) {
      // Verify user matches
      if (tempData.userId !== userId) {
        throw new NotFoundException('SCORM import not found');
      }

      // Return validation status (no DB record yet)
      return {
        importId: importId,
        status: tempData.validationResult.isValid
          ? ScormImportStatus.VALIDATING
          : ScormImportStatus.FAILED,
        progress: tempData.validationResult.isValid ? 10 : 0, // 10% after validation
        totalFiles: null,
        currentFileNumber: null,
        currentFileName: null,
        errorMessage: tempData.validationResult.isValid
          ? null
          : tempData.validationResult.errors?.join(', '),
        courseId: null,
        bucketUrl: null,
      };
    }

    // Not found in DB or cache
    throw new NotFoundException(
      'SCORM import not found. The import may have expired (1 hour timeout) or the import ID is invalid.',
    );
  }

  /**
   * Get recent imports for user
   * Includes both DB-persisted imports AND validation-only imports from temp cache
   */
  async getRecentImports(
    userId: string,
    limit: number = 10,
  ): Promise<RecentImportDto[]> {
    // 1. Get imports from database
    const dbImports = await this.scormImportRepository.find({
      where: { importedBy: userId },
      order: { importedAt: 'DESC' },
      take: limit,
      relations: ['course'],
    });

    // 2. Get validation-only imports from temp cache
    const tempImports: RecentImportDto[] = [];
    this.tempFileCache.forEach((tempData, importId) => {
      if (tempData.userId === userId) {
        // Extract module highlights
        const moduleHighlights: string[] = [];
        if (tempData.validationResult?.preview?.scormMetadata) {
          const modules = this.extractModuleTitles(
            tempData.validationResult.preview.scormMetadata,
          );
          moduleHighlights.push(...modules.slice(0, 3));
        }

        tempImports.push({
          importId: importId,
          courseTitle:
            tempData.validationResult?.preview?.title || 'Untitled Course',
          description: tempData.validationResult?.preview?.description || '',
          importedAt: new Date(tempData.timestamp),
          importedBy: tempData.userId,
          status: tempData.validationResult?.isValid
            ? ScormImportStatus.VALIDATING
            : ScormImportStatus.FAILED,
          courseId: null,
          totalModules: tempData.validationResult?.preview?.totalModules || 0,
          totalLessons: tempData.validationResult?.preview?.totalLessons || 0,
          estimatedDuration:
            tempData.validationResult?.preview?.estimatedDuration,
          scormVersion: tempData.validationResult?.scormVersion,
          moduleHighlights:
            moduleHighlights.length > 0
              ? moduleHighlights
              : this.generateDefaultHighlights(
                  tempData.validationResult?.preview?.totalModules || 0,
                  tempData.validationResult?.preview?.totalLessons || 0,
                ),
        });
      }
    });

    // 3. Map DB imports to DTO format
    const dbImportDtos = dbImports.map((importItem) => {
      // Extract module highlights (first 3 module titles) for preview
      const moduleHighlights: string[] = [];
      if (importItem.importPreview?.scormMetadata) {
        const modules = this.extractModuleTitles(
          importItem.importPreview.scormMetadata,
        );
        moduleHighlights.push(...modules.slice(0, 3)); // First 3 modules as bullet points
      }

      return {
        importId: importItem.importId,
        courseTitle: importItem.importPreview?.title || 'Untitled Course',
        description: importItem.importPreview?.description || '',
        importedAt: importItem.importedAt,
        importedBy: importItem.importedBy,
        status: importItem.importStatus,
        courseId: importItem.courseId,
        totalModules: importItem.importPreview?.totalModules || 0,
        totalLessons: importItem.importPreview?.totalLessons || 0,
        estimatedDuration: importItem.importPreview?.estimatedDuration,
        scormVersion: importItem.scormVersion,
        moduleHighlights:
          moduleHighlights.length > 0
            ? moduleHighlights
            : this.generateDefaultHighlights(
                importItem.importPreview?.totalModules || 0,
                importItem.importPreview?.totalLessons || 0,
              ),
      };
    });

    // 4. Combine temp cache imports and DB imports
    const allImports = [...tempImports, ...dbImportDtos];

    // 5. Sort by date (most recent first) and limit
    return allImports
      .sort((a, b) => b.importedAt.getTime() - a.importedAt.getTime())
      .slice(0, limit);
  }

  /**
   * Extract module titles from SCORM metadata for preview
   */
  private extractModuleTitles(scormMetadata: any): string[] {
    const titles: string[] = [];

    try {
      const manifestElement =
        scormMetadata.manifest ||
        scormMetadata['imsmanifest:manifest'] ||
        scormMetadata;

      if (!manifestElement) return titles;

      const organizations =
        manifestElement.organizations ||
        manifestElement['imsmanifest:organizations'];

      if (!organizations) return titles;

      const organization =
        organizations.organization || organizations['imsmanifest:organization'];

      if (!organization) return titles;

      const items = organization.item || organization['imsmanifest:item'];

      if (!items) return titles;

      const itemsArray = Array.isArray(items) ? items : [items];

      itemsArray.forEach((item) => {
        const title = item.title || `Module ${titles.length + 1}`;
        titles.push(title);
      });
    } catch (error) {
      this.logger.warn(`Failed to extract module titles: ${error.message}`);
    }

    return titles;
  }

  /**
   * Generate default highlights when module titles not available
   */
  private generateDefaultHighlights(
    totalModules: number,
    totalLessons: number,
  ): string[] {
    const highlights: string[] = [];

    if (totalModules > 0) {
      highlights.push(
        `${totalModules} ${totalModules === 1 ? 'module' : 'modules'}`,
      );
    }

    if (totalLessons > 0) {
      highlights.push(
        `${totalLessons} ${totalLessons === 1 ? 'lesson' : 'lessons'}`,
      );
    }

    if (highlights.length === 0) {
      highlights.push('Interactive content');
      highlights.push('Self-paced learning');
    }

    return highlights;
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
