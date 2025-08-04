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

      const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: filePath,
        Body: content,
        ContentType: contentType,
      });

      const result = await this.s3Client.send(command);
      
      const fileUrl = `https://${bucketName}.nyc3.digitaloceanspaces.com/${filePath}`;
      const size = Buffer.byteLength(content, 'utf8');

      this.logger.log(`Successfully uploaded file: ${filePath}, size: ${size} bytes`);
      
      return { url: fileUrl, size };
    } catch (error) {
      this.logger.error(`Failed to upload file ${filePath} to bucket ${bucketName}:`, error);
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

      const command = new DeleteObjectCommand({
        Bucket: bucketName,
        Key: filePath,
      });

      await this.s3Client.send(command);
      this.logger.log(`Successfully deleted file: ${filePath}`);
    } catch (error) {
      this.logger.error(`Failed to delete file ${filePath}:`, error);
      throw new Error(`Failed to delete file: ${error.message}`);
    }
  }
} 