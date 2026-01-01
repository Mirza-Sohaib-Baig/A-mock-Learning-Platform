import { Injectable, Logger } from '@nestjs/common';
import {
  S3Client,
  CreateBucketCommand,
  DeleteBucketCommand,
  ListObjectsV2Command,
  DeleteObjectsCommand,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  CopyObjectCommand,
  DeleteObjectCommand,
  CreateMultipartUploadCommand,
  UploadPartCommand,
  CompleteMultipartUploadCommand,
  AbortMultipartUploadCommand,
  PutObjectAclCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class SpacesService {
  private readonly logger = new Logger(SpacesService.name);
  private readonly s3Client: S3Client;
  private readonly bucketPrefix: string;

  constructor(private configService: ConfigService) {
    const endpoint = this.configService.get<string>('SPACES_ENDPOINT');
    const accessKeyId = this.configService.get<string>('SPACES_ACCESS_KEY_ID');
    const secretAccessKey = this.configService.get<string>(
      'SPACES_SECRET_ACCESS_KEY',
    );

    if (!endpoint || !accessKeyId || !secretAccessKey) {
      throw new Error('Missing required DigitalOcean Spaces configuration');
    }

    this.s3Client = new S3Client({
      endpoint,
      region: this.configService.get<string>('SPACES_REGION') || 'nyc3',
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });

    this.bucketPrefix = '';
  }

  /**
   * Create a bucket for a course
   */
  async createCourseBucket(
    courseId: string,
    courseTitle: string,
  ): Promise<string> {
    try {
      // Create a sanitized bucket name
      const bucketName = this.generateBucketName(courseId, courseTitle);

      this.logger.log(
        `Creating bucket: ${bucketName} for course: ${courseTitle}`,
      );

      const command = new CreateBucketCommand({
        Bucket: bucketName,
      });

      await this.s3Client.send(command);

      this.logger.log(`Successfully created bucket: ${bucketName}`);
      return bucketName;
    } catch (error) {
      this.logger.error(
        `Failed to create bucket for course ${courseId}:`,
        error,
      );
      throw new Error(`Failed to create course bucket: ${error.message}`);
    }
  }

  /**
   * Delete a course bucket and all its contents
   */
  async deleteCourseBucket(bucketName: string): Promise<void> {
    try {
      this.logger.log(`Deleting bucket: ${bucketName}`);

      // First, delete all objects in the bucket
      await this.deleteAllObjects(bucketName);

      // Then delete the bucket itself
      const command = new DeleteBucketCommand({
        Bucket: bucketName,
      });

      await this.s3Client.send(command);

      this.logger.log(`Successfully deleted bucket: ${bucketName}`);
    } catch (error) {
      this.logger.error(`Failed to delete bucket ${bucketName}:`, error);
      throw new Error(`Failed to delete course bucket: ${error.message}`);
    }
  }

  /**
   * Delete all objects in a bucket
   */
  private async deleteAllObjects(bucketName: string): Promise<void> {
    try {
      const listCommand = new ListObjectsV2Command({
        Bucket: bucketName,
      });

      const listResult = await this.s3Client.send(listCommand);

      if (listResult.Contents && listResult.Contents.length > 0) {
        const deleteCommand = new DeleteObjectsCommand({
          Bucket: bucketName,
          Delete: {
            Objects: listResult.Contents.map((obj) => ({ Key: obj.Key })),
          },
        });

        await this.s3Client.send(deleteCommand);
        this.logger.log(
          `Deleted ${listResult.Contents.length} objects from bucket: ${bucketName}`,
        );
      }
    } catch (error) {
      this.logger.error(
        `Failed to delete objects from bucket ${bucketName}:`,
        error,
      );
      throw error;
    }
  }

  /**
   * Generate a unique bucket name for a course
   */
  private generateBucketName(courseId: string, courseTitle: string): string {
    // Sanitize the course title for bucket naming
    const sanitizedTitle = courseTitle
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .substring(0, 20); // Shorter limit

    // Use just the first 6 characters of courseId for uniqueness
    const shortId = courseId.substring(0, 6);

    return `${sanitizedTitle}-${shortId}`;
  }

  /**
   * Extract bucket name from bucket URL
   */
  extractBucketNameFromUrl(bucketUrl: string): string | null {
    try {
      // Extract bucket name from URL like: https://bucket-name.nyc3.digitaloceanspaces.com
      const url = new URL(bucketUrl);
      const hostname = url.hostname;

      // Split by dots and take the first part (bucket name)
      const parts = hostname.split('.');
      if (parts.length >= 1) {
        return parts[0];
      }

      return null;
    } catch (error) {
      this.logger.error(
        `Failed to extract bucket name from URL: ${bucketUrl}`,
        error,
      );
      return null;
    }
  }

  /**
   * Upload file content to a course bucket
   */
  async uploadFile(
    bucketName: string,
    filePath: string,
    content: string,
    contentType: string,
    makePublic: boolean = false,
  ): Promise<{ url: string; size: number }> {
    try {
      // Check if this is binary content that needs to be handled as Buffer
      const isBinaryContent = this.isBinaryContentType(contentType);

      let body: string | Buffer;

      if (isBinaryContent) {
        // For binary files, convert base64 string to Buffer
        body = Buffer.from(content, 'base64');
      } else {
        // For text files, use content as-is
        body = content;
      }

      const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: filePath,
        Body: body,
        ContentType: contentType,
        ACL: makePublic ? 'public-read' : 'private', // Make file public if requested
      });

      const result = await this.s3Client.send(command);

      const fileUrl = `https://${bucketName}.nyc3.digitaloceanspaces.com/${filePath}`;
      const size = isBinaryContent
        ? (body as Buffer).length
        : Buffer.byteLength(content, 'utf8');

      return { url: fileUrl, size };
    } catch (error) {
      this.logger.error(
        `Failed to upload file ${filePath} to bucket ${bucketName}:`,
        error,
      );
      console.error(
        `Failed to upload file ${filePath} to bucket ${bucketName}:`,
        error,
      );
      throw new Error(`Failed to upload file: ${error.message}`);
    }
  }

  /**
   * Upload file from Buffer to S3/Spaces
   */
  async uploadFileFromBuffer(
    bucketName: string,
    filePath: string,
    buffer: Buffer,
    contentType: string,
    makePublic: boolean = true,
  ): Promise<{ url: string; size: number }> {
    try {
      const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: filePath,
        Body: buffer,
        ContentType: contentType,
        ACL: makePublic ? 'public-read' : 'private',
      });

      await this.s3Client.send(command);

      const region = this.configService.get<string>('SPACES_REGION') || 'nyc3';
      const fileUrl = `https://${bucketName}.${region}.digitaloceanspaces.com/${filePath}`;
      const size = buffer.length;

      this.logger.log(
        `Successfully uploaded file to ${fileUrl}, size: ${size} bytes`,
      );
      return { url: fileUrl, size };
    } catch (error) {
      this.logger.error(
        `Failed to upload file ${filePath} to bucket ${bucketName}:`,
        error,
      );
      throw new Error(`Failed to upload file: ${error.message}`);
    }
  }

  /**
   * Get file content from a course bucket
   */
  async getFile(
    bucketName: string,
    filePath: string,
  ): Promise<{ content: string; contentType: string; size: number }> {
    try {
      this.logger.log(`Getting file: ${filePath} from bucket: ${bucketName}`);

      const command = new GetObjectCommand({
        Bucket: bucketName,
        Key: filePath,
      });

      const result = await this.s3Client.send(command);

      if (!result.Body) {
        throw new Error('File not found or empty');
      }

      const content = await result.Body.transformToString();
      const contentType = result.ContentType || 'application/octet-stream';
      const size = result.ContentLength || 0;

      this.logger.log(
        `Successfully retrieved file: ${filePath}, size: ${size} bytes`,
      );

      return { content, contentType, size };
    } catch (error) {
      this.logger.error(
        `Failed to get file ${filePath} from bucket ${bucketName}:`,
        error,
      );

      // Check if it's a NoSuchKey error (file doesn't exist)
      if (error.Code === 'NoSuchKey' || error.name === 'NoSuchKey') {
        const notFoundError = new Error(`File not found: ${filePath}`);
        notFoundError.name = 'FileNotFound';
        throw notFoundError;
      }

      // Check if it's a NoSuchBucket error (bucket doesn't exist)
      if (error.Code === 'NoSuchBucket' || error.name === 'NoSuchBucket') {
        const bucketError = new Error(`Bucket not found: ${bucketName}`);
        bucketError.name = 'BucketNotFound';
        throw bucketError;
      }

      // For other errors, throw a generic error
      throw new Error(`Failed to get file: ${error.message}`);
    }
  }

  /**
   * Get file as buffer (for binary files like PDFs, images, etc.)
   */
  async getFileAsBuffer(
    bucketName: string,
    filePath: string,
  ): Promise<{ buffer: Buffer; contentType: string; size: number }> {
    try {
      this.logger.log(`Getting file as buffer: ${filePath} from bucket: ${bucketName}`);

      const command = new GetObjectCommand({
        Bucket: bucketName,
        Key: filePath,
      });

      const result = await this.s3Client.send(command);

      if (!result.Body) {
        throw new Error('File not found or empty');
      }

      // Convert stream to buffer using transformToByteArray
      const byteArray = await result.Body.transformToByteArray();
      const buffer = Buffer.from(byteArray);

      const contentType = result.ContentType || 'application/octet-stream';
      const size = result.ContentLength || buffer.length;

      this.logger.log(
        `Successfully retrieved file as buffer: ${filePath}, size: ${size} bytes`,
      );

      return { buffer, contentType, size };
    } catch (error) {
      this.logger.error(
        `Failed to get file as buffer ${filePath} from bucket ${bucketName}:`,
        error,
      );

      // Check if it's a NoSuchKey error (file doesn't exist)
      if (error.Code === 'NoSuchKey' || error.name === 'NoSuchKey') {
        const notFoundError = new Error(`File not found: ${filePath}`);
        notFoundError.name = 'FileNotFound';
        throw notFoundError;
      }

      throw error;
    }
  }

  /**
   * Check if file exists in bucket
   */
  async fileExists(bucketName: string, filePath: string): Promise<boolean> {
    try {
      const command = new HeadObjectCommand({
        Bucket: bucketName,
        Key: filePath,
      });

      await this.s3Client.send(command);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * List all files in a bucket (for debugging)
   */
  async listFiles(bucketName: string, prefix?: string): Promise<string[]> {
    try {
      const command = new ListObjectsV2Command({
        Bucket: bucketName,
        Prefix: prefix,
      });

      const result = await this.s3Client.send(command);

      if (!result.Contents) {
        return [];
      }

      return result.Contents.map((obj) => obj.Key).filter(
        (key): key is string => Boolean(key),
      );
    } catch (error) {
      this.logger.error(`Failed to list files in bucket ${bucketName}:`, error);
      throw new Error(`Failed to list files: ${error.message}`);
    }
  }

  /**
   * Copy a file within the same bucket
   */
  async copyFile(
    bucketName: string,
    sourcePath: string,
    destinationPath: string,
  ): Promise<void> {
    try {
      const command = new CopyObjectCommand({
        Bucket: bucketName,
        CopySource: `${bucketName}/${sourcePath}`,
        Key: destinationPath,
      });

      await this.s3Client.send(command);
      this.logger.log(`Copied file from ${sourcePath} to ${destinationPath}`);
    } catch (error) {
      this.logger.error(
        `Failed to copy file from ${sourcePath} to ${destinationPath}:`,
        error,
      );
      throw new Error(`Failed to copy file: ${error.message}`);
    }
  }

  /**
   * Make a file public by setting its ACL
   */
  async makeFilePublic(bucketName: string, filePath: string): Promise<void> {
    try {
      const command = new PutObjectAclCommand({
        Bucket: bucketName,
        Key: filePath,
        ACL: 'public-read',
      });

      await this.s3Client.send(command);
      this.logger.log(`Made file public: ${filePath}`);
    } catch (error) {
      this.logger.error(`Failed to make file public ${filePath}:`, error);
      throw new Error(`Failed to make file public: ${error.message}`);
    }
  }

  /**
   * Delete a specific file from bucket
   */
  async deleteFile(bucketName: string, filePath: string): Promise<void> {
    try {
      const command = new DeleteObjectCommand({
        Bucket: bucketName,
        Key: filePath,
      });

      const result = await this.s3Client.send(command);
    } catch (error) {
      this.logger.error(`Failed to delete file ${filePath}:`, error);
      console.error(`Failed to delete file ${filePath}:`, error);
      console.error('Error details:', {
        name: error.name,
        message: error.message,
        code: error.$metadata?.httpStatusCode,
        requestId: error.$metadata?.requestId,
      });
      throw new Error(`Failed to delete file: ${error.message}`);
    }
  }

  /**
   * Initiate a multipart upload for large files
   */
  async initiateMultipartUpload(
    fileName: string,
    contentType: string,
    bucketName?: string,
  ): Promise<{ uploadId: string; key: string }> {
    try {
      const targetBucket =
        bucketName || this.configService.get<string>('SPACES_BUCKET_NAME');
      const key = `uploads/${Date.now()}-${fileName}`;

      this.logger.log(
        `Initiating multipart upload for ${fileName} in bucket ${targetBucket}`,
      );

      const command = new CreateMultipartUploadCommand({
        Bucket: targetBucket,
        Key: key,
        ContentType: contentType,
      });

      const result = await this.s3Client.send(command);

      if (!result.UploadId) {
        throw new Error('Failed to get upload ID from AWS response');
      }

      this.logger.log(`Multipart upload initiated: ${result.UploadId}`);

      return {
        uploadId: result.UploadId,
        key: key,
      };
    } catch (error) {
      this.logger.error(
        `Failed to initiate multipart upload for ${fileName}:`,
        error,
      );
      throw new Error(`Failed to initiate multipart upload: ${error.message}`);
    }
  }

  /**
   * Generate pre-signed URL for uploading a part
   */
  async generatePresignedUrl(
    key: string,
    uploadId: string,
    partNumber: number,
    bucketName?: string,
  ): Promise<string> {
    try {
      const targetBucket =
        bucketName || this.configService.get<string>('SPACES_BUCKET_NAME');

      const command = new UploadPartCommand({
        Bucket: targetBucket,
        Key: key,
        UploadId: uploadId,
        PartNumber: partNumber,
      });

      const url = await getSignedUrl(this.s3Client, command, {
        expiresIn: 60 * 30,
      }); // 30 minutes

      this.logger.log(
        `Generated pre-signed URL for part ${partNumber} of upload ${uploadId}`,
      );

      return url;
    } catch (error) {
      this.logger.error(
        `Failed to generate pre-signed URL for part ${partNumber}:`,
        error,
      );
      throw new Error(`Failed to generate pre-signed URL: ${error.message}`);
    }
  }

  /**
   * Complete a multipart upload
   */
  async completeMultipartUpload(
    key: string,
    uploadId: string,
    parts: { PartNumber: number; ETag: string }[],
    bucketName?: string,
  ): Promise<{ location: string; etag: string }> {
    try {
      const targetBucket =
        bucketName || this.configService.get<string>('SPACES_BUCKET_NAME');

      this.logger.log(
        `Completing multipart upload ${uploadId} with ${parts.length} parts`,
      );

      const command = new CompleteMultipartUploadCommand({
        Bucket: targetBucket,
        Key: key,
        UploadId: uploadId,
        MultipartUpload: { Parts: parts },
      });

      const result = await this.s3Client.send(command);

      if (!result.Location || !result.ETag) {
        throw new Error('Failed to get location or ETag from AWS response');
      }

      this.logger.log(
        `Multipart upload completed successfully: ${result.Location}`,
      );

      return {
        location: result.Location,
        etag: result.ETag,
      };
    } catch (error) {
      this.logger.error(
        `Failed to complete multipart upload ${uploadId}:`,
        error,
      );
      throw new Error(`Failed to complete multipart upload: ${error.message}`);
    }
  }

  /**
   * Abort a multipart upload
   */
  async abortMultipartUpload(
    key: string,
    uploadId: string,
    bucketName?: string,
  ): Promise<void> {
    try {
      const targetBucket =
        bucketName || this.configService.get<string>('SPACES_BUCKET_NAME');

      this.logger.log(`Aborting multipart upload ${uploadId}`);

      const command = new AbortMultipartUploadCommand({
        Bucket: targetBucket,
        Key: key,
        UploadId: uploadId,
      });

      await this.s3Client.send(command);

      this.logger.log(`Multipart upload ${uploadId} aborted successfully`);
    } catch (error) {
      this.logger.error(`Failed to abort multipart upload ${uploadId}:`, error);
      throw new Error(`Failed to abort multipart upload: ${error.message}`);
    }
  }

  /**
   * Check if a content type represents binary content
   */
  private isBinaryContentType(contentType: string): boolean {
    console.log(`=== isBinaryContentType called ===`);
    console.log(`contentType: ${contentType}`);

    const binaryTypes = [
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
      'video/mp4',
      'video/avi',
      'video/mov',
      'audio/mpeg',
      'audio/wav',
      'application/zip',
      'application/x-rar-compressed',
      'application/x-7z-compressed',
      'application/x-tar',
      'application/gzip',
      'application/octet-stream',
      'application/vnd.ms-fontobject',
      'application/x-shockwave-flash',
      'text/csv',
      'application/csv',
      // Font types
      'font/woff',
      'font/woff2',
      'font/ttf',
      'font/otf',
    ];

    const isBinary = binaryTypes.includes(contentType);
    console.log(`isBinary: ${isBinary}`);
    console.log(
      `binaryTypes includes ${contentType}: ${binaryTypes.includes(contentType)}`,
    );

    return isBinary;
  }

  async getDownloadUrl(
    bucketName: string,
    key: string,
    expiresInSeconds = 3600,
  ): Promise<string> {
    const command = new GetObjectCommand({ Bucket: bucketName, Key: key });
    return getSignedUrl(this.s3Client, command, {
      expiresIn: expiresInSeconds,
    });
  }
}
