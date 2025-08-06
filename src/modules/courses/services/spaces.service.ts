import { Injectable, Logger } from '@nestjs/common';
import { S3Client, CreateBucketCommand, DeleteBucketCommand, ListObjectsV2Command, DeleteObjectsCommand, PutObjectCommand, GetObjectCommand, HeadObjectCommand, CopyObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class SpacesService {
  private readonly logger = new Logger(SpacesService.name);
  private readonly s3Client: S3Client;
  private readonly bucketPrefix: string;

  constructor(private configService: ConfigService) {
    const endpoint = this.configService.get<string>('SPACES_ENDPOINT');
    const accessKeyId = this.configService.get<string>('SPACES_ACCESS_KEY_ID');
    const secretAccessKey = this.configService.get<string>('SPACES_SECRET_ACCESS_KEY');

    if (!endpoint || !accessKeyId || !secretAccessKey) {
      throw new Error('Missing required DigitalOcean Spaces configuration');
    }

    this.s3Client = new S3Client({
      endpoint,
      region: 'nyc3',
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
  async createCourseBucket(courseId: string, courseTitle: string): Promise<string> {
    try {
      // Create a sanitized bucket name
      const bucketName = this.generateBucketName(courseId, courseTitle);
      
      this.logger.log(`Creating bucket: ${bucketName} for course: ${courseTitle}`);

      const command = new CreateBucketCommand({
        Bucket: bucketName,
      });

      await this.s3Client.send(command);

      this.logger.log(`Successfully created bucket: ${bucketName}`);
      return bucketName;
    } catch (error) {
      this.logger.error(`Failed to create bucket for course ${courseId}:`, error);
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
            Objects: listResult.Contents.map(obj => ({ Key: obj.Key })),
          },
        });

        await this.s3Client.send(deleteCommand);
        this.logger.log(`Deleted ${listResult.Contents.length} objects from bucket: ${bucketName}`);
      }
    } catch (error) {
      this.logger.error(`Failed to delete objects from bucket ${bucketName}:`, error);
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
      this.logger.error(`Failed to extract bucket name from URL: ${bucketUrl}`, error);
      return null;
    }
  }

  /**
   * Upload file content to a course bucket
   */
  async uploadFile(bucketName: string, filePath: string, content: string, contentType: string): Promise<{ url: string; size: number }> {
    try {
      this.logger.log(`Uploading file: ${filePath} to bucket: ${bucketName}`);
      console.log(`=== SPACES SERVICE: uploadFile called ===`);
      console.log(`bucketName: ${bucketName}`);
      console.log(`filePath: ${filePath}`);
      console.log(`contentType: ${contentType}`);
      console.log(`content length: ${content.length}`);

      // Check if this is binary content that needs to be handled as Buffer
      const isBinaryContent = this.isBinaryContentType(contentType);
      console.log(`isBinaryContent: ${isBinaryContent}`);
      
      let body: string | Buffer;
      
      if (isBinaryContent) {
        // For binary files, convert base64 string to Buffer
        body = Buffer.from(content, 'base64');
        console.log(`Processing as binary file, converted base64 to Buffer`);
        console.log(`Buffer length: ${body.length}`);
        console.log(`First 50 bytes of buffer (hex):`, body.slice(0, 50).toString('hex'));
      } else {
        // For text files, use content as-is
        body = content;
        console.log(`Processing as text file`);
        console.log(`Text content length: ${body.length}`);
        console.log(`First 100 chars of content:`, body.substring(0, 100));
      }

      const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: filePath,
        Body: body,
        ContentType: contentType,
      });

      console.log('Sending upload command to S3...');
      const result = await this.s3Client.send(command);
      console.log('Upload command result:', result);
      
      const fileUrl = `https://${bucketName}.nyc3.digitaloceanspaces.com/${filePath}`;
      const size = isBinaryContent ? (body as Buffer).length : Buffer.byteLength(content, 'utf8');

      this.logger.log(`Successfully uploaded file: ${filePath}, size: ${size} bytes`);
      console.log(`Successfully uploaded file: ${filePath}, size: ${size} bytes`);
      
      return { url: fileUrl, size };
    } catch (error) {
      this.logger.error(`Failed to upload file ${filePath} to bucket ${bucketName}:`, error);
      console.error(`Failed to upload file ${filePath} to bucket ${bucketName}:`, error);
      throw new Error(`Failed to upload file: ${error.message}`);
    }
  }

  /**
   * Get file content from a course bucket
   */
  async getFile(bucketName: string, filePath: string): Promise<{ content: string; contentType: string; size: number }> {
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

      this.logger.log(`Successfully retrieved file: ${filePath}, size: ${size} bytes`);
      
      return { content, contentType, size };
    } catch (error) {
      this.logger.error(`Failed to get file ${filePath} from bucket ${bucketName}:`, error);
      throw new Error(`Failed to get file: ${error.message}`);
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
   * Copy a file within the same bucket
   */
  async copyFile(bucketName: string, sourcePath: string, destinationPath: string): Promise<void> {
    try {
      const command = new CopyObjectCommand({
        Bucket: bucketName,
        CopySource: `${bucketName}/${sourcePath}`,
        Key: destinationPath,
      });

      await this.s3Client.send(command);
      this.logger.log(`Copied file from ${sourcePath} to ${destinationPath}`);
    } catch (error) {
      this.logger.error(`Failed to copy file from ${sourcePath} to ${destinationPath}:`, error);
      throw new Error(`Failed to copy file: ${error.message}`);
    }
  }

  /**
   * Delete a specific file from bucket
   */
  async deleteFile(bucketName: string, filePath: string): Promise<void> {
    try {
      this.logger.log(`Deleting file: ${filePath} from bucket: ${bucketName}`);
      console.log(`=== SPACES SERVICE: deleteFile called ===`);
      console.log(`bucketName: ${bucketName}`);
      console.log(`filePath: ${filePath}`);

      const command = new DeleteObjectCommand({
        Bucket: bucketName,
        Key: filePath,
      });

      console.log('Sending delete command to S3...');
      const result = await this.s3Client.send(command);
      console.log('Delete command result:', result);
      
      this.logger.log(`Successfully deleted file: ${filePath}`);
      console.log(`Successfully deleted file: ${filePath}`);
    } catch (error) {
      this.logger.error(`Failed to delete file ${filePath}:`, error);
      console.error(`Failed to delete file ${filePath}:`, error);
      console.error('Error details:', {
        name: error.name,
        message: error.message,
        code: error.$metadata?.httpStatusCode,
        requestId: error.$metadata?.requestId
      });
      throw new Error(`Failed to delete file: ${error.message}`);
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
      'application/octet-stream'
    ];
    
    const isBinary = binaryTypes.includes(contentType);
    console.log(`isBinary: ${isBinary}`);
    console.log(`binaryTypes includes ${contentType}: ${binaryTypes.includes(contentType)}`);
    
    return isBinary;
  }
} 