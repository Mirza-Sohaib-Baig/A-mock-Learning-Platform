import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  HttpStatus,
  HttpException,
  UseInterceptors,
  UploadedFile,
  Logger,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { SpacesService } from '../services/spaces.service';
import { InitUploadDto } from '../dto/init-upload.dto';
import { CompleteUploadDto } from '../dto/complete-upload.dto';
import { AbortUploadDto } from '../dto/abort-upload.dto';
import { UploadChunkDto } from '../dto/upload-chunk.dto';

@ApiTags('Upload')
@Controller('upload')
@ApiBearerAuth()
export class UploadController {
  private readonly logger = new Logger(UploadController.name);

  constructor(private readonly spacesService: SpacesService) {}

  @Post('init')
  @ApiOperation({ summary: 'Initialize a multipart upload for large files' })
  @ApiResponse({
    status: 201,
    description: 'Upload initialized successfully',
    schema: {
      type: 'object',
      properties: {
        uploadId: { type: 'string' },
        fileKey: { type: 'string' },
        chunkUrls: {
          type: 'array',
          items: { type: 'string' },
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid request data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async initUpload(@Body() body: InitUploadDto, @Request() req) {
    try {
      const { fileName, contentType, chunkCount, bucketName } = body;

      // Simple environment check
      if (
        !process.env.SPACES_ENDPOINT ||
        !process.env.SPACES_ACCESS_KEY_ID ||
        !process.env.SPACES_SECRET_ACCESS_KEY
      ) {
        throw new HttpException(
          'Digital Ocean Spaces configuration is missing. Please check your environment variables.',
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }

      // Validate file type
      this.validateFileType(contentType);

      // Ensure container exists before initiating upload
      if (bucketName) {
        await this.spacesService.ensureContainerExists(bucketName);
      }

      // Initiate multipart upload
      const { uploadId, key } =
        await this.spacesService.initiateMultipartUpload(
          fileName,
          contentType,
          bucketName,
        );

      // Generate pre-signed URLs for all chunks
      const chunkUrls: string[] = [];
      for (let partNumber = 1; partNumber <= chunkCount; partNumber++) {
        const url = await this.spacesService.generatePresignedUrl(
          key,
          uploadId,
          partNumber,
          bucketName,
        );
        chunkUrls.push(url);
      }

      return {
        uploadId,
        fileKey: key,
        chunkUrls,
        message:
          'Upload initialized successfully. Use the chunk URLs to upload parts.',
      };
    } catch (error) {
      throw new HttpException(
        `Failed to initialize upload: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Post('complete')
  @ApiOperation({ summary: 'Complete a multipart upload' })
  @ApiResponse({
    status: 200,
    description: 'Upload completed successfully',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string' },
        location: { type: 'string' },
        etag: { type: 'string' },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid request data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async completeUpload(@Body() body: CompleteUploadDto, @Request() req) {
    try {
      const { uploadId, fileKey, parts, bucketName } = body;

      if (!uploadId || !fileKey || !parts || !bucketName) {
        throw new HttpException(
          `Missing required parameters: uploadId=${uploadId}, fileKey=${fileKey}, parts=${parts}, bucketName=${bucketName}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      if (!Array.isArray(parts) || parts.length === 0) {
        throw new HttpException(
          'Parts array is required and must not be empty',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Validate each part has required fields
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        if (!part.PartNumber || !part.ETag) {
          throw new HttpException(
            `Part ${i} is missing required fields: PartNumber=${part.PartNumber}, ETag=${part.ETag}`,
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      // Ensure container exists before completing upload
      await this.spacesService.ensureContainerExists(bucketName);

      // Complete the multipart upload
      const result = await this.spacesService.completeMultipartUpload(
        fileKey,
        uploadId,
        parts,
        bucketName,
      );

      return {
        status: 'completed',
        location: result.location,
        etag: result.etag,
        message:
          'Upload completed successfully. File is being processed in the background.',
      };
    } catch (error) {
      this.logger.error(`Failed to complete upload: ${error.message}`);

      throw new HttpException(
        `Failed to complete upload: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Post('abort')
  @ApiOperation({ summary: 'Abort a multipart upload' })
  @ApiResponse({ status: 200, description: 'Upload aborted successfully' })
  @ApiResponse({ status: 400, description: 'Invalid request data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async abortUpload(@Body() body: AbortUploadDto, @Request() req) {
    try {
      const { uploadId, fileKey, bucketName } = body;

      if (!bucketName) {
        throw new HttpException(
          `Missing required parameter: bucketName`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // Ensure container exists before aborting upload
      await this.spacesService.ensureContainerExists(bucketName);

      await this.spacesService.abortMultipartUpload(
        fileKey,
        uploadId,
        bucketName,
      );

      return {
        status: 'aborted',
        message: 'Upload aborted successfully',
      };
    } catch (error) {
      throw new HttpException(
        `Failed to abort upload: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Post('chunk')
  @UseInterceptors(FileInterceptor('chunk'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        chunk: {
          type: 'string',
          format: 'binary',
        },
        partNumber: {
          type: 'number',
          example: 1,
        },
        uploadId: {
          type: 'string',
          example: 'abc123def456',
        },
        fileKey: {
          type: 'string',
          example: 'uploads/1234567890-video.mp4',
        },
        bucketName: {
          type: 'string',
          example: 'new-b5c9e0',
        },
      },
    },
  })
  @ApiOperation({ summary: 'Upload a chunk of a multipart upload' })
  @ApiResponse({
    status: 200,
    description: 'Chunk uploaded successfully',
    schema: {
      type: 'object',
      properties: {
        ETag: { type: 'string', example: '"abc123def456"' },
        PartNumber: { type: 'number', example: 1 },
      },
    },
  })
  async uploadChunk(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: any,
    @Request() req,
  ) {
    try {
      // Parse FormData body parameters
      const partNumber = parseInt(body.partNumber);
      const uploadId = body.uploadId;
      const fileKey = body.fileKey;
      const bucketName = body.bucketName;

      if (!file) {
        throw new HttpException('No file uploaded', HttpStatus.BAD_REQUEST);
      }

      if (!partNumber || !uploadId || !fileKey || !bucketName) {
        throw new HttpException(
          `Missing required parameters: partNumber=${partNumber}, uploadId=${uploadId}, fileKey=${fileKey}, bucketName=${bucketName}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // Ensure container exists before generating presigned URL
      await this.spacesService.ensureContainerExists(bucketName);

      // Get the pre-signed URL for this part
      const presignedUrl = await this.spacesService.generatePresignedUrl(
        fileKey,
        uploadId,
        partNumber,
        bucketName,
      );

      // For Azure, we also need the block ID for later use
      // Generate it the same way as in generatePresignedUrl
      let blockId: string | null = null;
      if (presignedUrl.includes('.blob.core.windows.net')) {
        const blockIdString = `${uploadId}-part-${partNumber}`;
        const blockIdBuffer = Buffer.alloc(64);
        Buffer.from(blockIdString).copy(blockIdBuffer);
        blockId = blockIdBuffer.toString('base64');
      }

      // Upload the chunk using the pre-signed URL
      // For Azure Blob Storage, we need to add x-ms-blob-type header for block uploads
      const headers: Record<string, string> = {
        'Content-Type': file.mimetype || 'application/octet-stream',
      };

      // Check if this is an Azure Blob Storage URL and add required header
      if (presignedUrl.includes('.blob.core.windows.net')) {
        headers['x-ms-blob-type'] = 'BlockBlob';
      }

      const response = await fetch(presignedUrl, {
        method: 'PUT',
        body: file.buffer as any,
        headers,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new HttpException(
          `Failed to upload chunk: ${response.status} ${response.statusText} - ${errorText}`,
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }

      // Get the ETag from the response headers
      // Azure Blob Storage Put Block operation returns ETag in 'ETag' header
      // Digital Ocean Spaces uses 'etag' (lowercase) header
      // Note: Headers are case-insensitive in HTTP, but some implementations are case-sensitive
      let etag: string | null = null;

      // Try different header name variations
      const headerNames = ['ETag', 'etag', 'ETAG', 'Etag'];
      for (const headerName of headerNames) {
        etag = response.headers.get(headerName);
        if (etag) break;
      }

      // For Azure, if ETag is not found but upload was successful (201), use block ID
      // Azure Put Block returns ETag, but if we can't access it, we can use the block ID
      // since we generate it and will use it for commit anyway
      if (!etag && presignedUrl.includes('.blob.core.windows.net')) {
        if (response.status === 201 && blockId) {
          // Upload was successful, use block ID as ETag (we'll use block IDs for commit anyway)
          this.logger.log(
            `ETag not found in headers for Azure block upload, using block ID: ${blockId}`,
          );
          etag = blockId;
        } else {
          // Log headers for debugging
          const allHeaders: Record<string, string> = {};
          response.headers.forEach((value, key) => {
            allHeaders[key] = value;
          });
          this.logger.warn('ETag not found in standard headers, checking all headers:', {
            headers: allHeaders,
            status: response.status,
            statusText: response.statusText,
          });

          // If upload failed or block ID not available, throw error
          throw new HttpException(
            `No ETag received from Azure Blob Storage. Response status: ${response.status}. This may indicate the block upload failed or the SAS URL is invalid.`,
            HttpStatus.INTERNAL_SERVER_ERROR,
          );
        }
      }

      if (!etag) {
        throw new HttpException(
          'No ETag received from storage service',
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }

      // Remove quotes from ETag if present (Azure sometimes returns ETags with quotes)
      etag = etag.replace(/^"|"$/g, '');

      return {
        ETag: etag,
        PartNumber: partNumber,
      };
    } catch (error) {
      this.logger.error(`Failed to upload chunk: ${error.message}`);

      throw new HttpException(
        `Failed to upload chunk: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  private validateFileType(contentType: string): void {
    const allowedTypes = [
      'video/mp4',
      'video/avi',
      'video/mov',
      'video/wmv',
      'video/flv',
      'video/webm',
      'video/x-matroska', // Add this line for MKV support
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'image/png',
      'image/jpeg',
      'image/gif',
      'image/svg+xml',
      'audio/mpeg',
      'audio/wav',
      'audio/mp3',
      'text/csv',
      'application/csv',
    ];

    if (!allowedTypes.includes(contentType)) {
      throw new HttpException(
        `File type ${contentType} is not allowed`,
        HttpStatus.BAD_REQUEST,
      );
    }
  }
}
