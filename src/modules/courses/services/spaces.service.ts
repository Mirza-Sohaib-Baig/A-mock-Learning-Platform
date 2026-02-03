import { Injectable, Logger } from '@nestjs/common';
import {
  BlobServiceClient,
  ContainerClient,
  BlobClient,
  BlockBlobClient,
  BlobSASPermissions,
  StorageSharedKeyCredential,
} from '@azure/storage-blob';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class SpacesService {
  private readonly logger = new Logger(SpacesService.name);
  private readonly blobServiceClient: BlobServiceClient;
  private readonly accountName: string;
  private readonly defaultContainerName: string;

  constructor(private configService: ConfigService) {
    // Support both connection string and account key authentication
    const connectionString = this.configService.get<string>(
      'AZURE_STORAGE_CONNECTION_STRING',
    );
    const accountName = this.configService.get<string>(
      'AZURE_STORAGE_ACCOUNT_NAME',
    );
    const accountKey = this.configService.get<string>(
      'AZURE_STORAGE_ACCOUNT_KEY',
    );

    if (connectionString) {
      this.blobServiceClient = BlobServiceClient.fromConnectionString(
        connectionString,
      );
      // Extract account name from connection string
      const match = connectionString.match(/AccountName=([^;]+)/);
      this.accountName = match ? match[1] : accountName || '';
    } else if (accountName && accountKey) {
      const sharedKeyCredential = new StorageSharedKeyCredential(
        accountName,
        accountKey,
      );
      this.blobServiceClient = new BlobServiceClient(
        `https://${accountName}.blob.core.windows.net`,
        sharedKeyCredential,
      );
      this.accountName = accountName;
    } else {
      throw new Error(
        'Missing required Azure Blob Storage configuration. Provide either AZURE_STORAGE_CONNECTION_STRING or both AZURE_STORAGE_ACCOUNT_NAME and AZURE_STORAGE_ACCOUNT_KEY',
      );
    }

    this.defaultContainerName =
      this.configService.get<string>('AZURE_STORAGE_DEFAULT_CONTAINER') ||
      this.configService.get<string>('SPACES_BUCKET_NAME') ||
      'default-container';
  }

  /**
   * Get the course images container name (for course cover/thumbnail images)
   */
  getCourseImagesContainerName(): string {
    return (
      this.configService.get<string>('AZURE_STORAGE_COURSE_IMAGES_CONTAINER') ||
      'course-images'
    );
  }

  /**
   * Ensure the course images container exists
   */
  async ensureCourseImagesContainerExists(): Promise<void> {
    const containerName = this.getCourseImagesContainerName();
    await this.ensureContainerExists(containerName, false);
  }

  /**
   * Upload a course cover image to the course images container.
   * Blob path is {courseId}/course-cover.{ext}. Returns the blob path for storing in DB.
   */
  async uploadCourseImage(
    courseId: string,
    buffer: Buffer,
    contentType: string,
    originalFilename?: string,
  ): Promise<string> {
    const containerName = this.getCourseImagesContainerName();
    await this.ensureCourseImagesContainerExists();

    const ext = this.getImageExtensionFromFilenameOrContentType(
      originalFilename,
      contentType,
    );
    const blobPath = `${courseId}/course-cover.${ext}`;

    const { url } = await this.uploadFileFromBuffer(
      containerName,
      blobPath,
      buffer,
      contentType,
      false,
    );
    this.logger.log(
      `Uploaded course image for ${courseId} to ${containerName}/${blobPath}`,
    );
    // Return blob path (not URL) so we can generate SAS when returning API response
    return blobPath;
  }

  /**
   * Get image file extension from filename or content type
   */
  private getImageExtensionFromFilenameOrContentType(
    originalFilename?: string,
    contentType?: string,
  ): string {
    if (originalFilename) {
      const ext = originalFilename
        .toLowerCase()
        .substring(originalFilename.lastIndexOf('.') + 1);
      if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) {
        return ext === 'jpeg' ? 'jpg' : ext;
      }
    }
    const mimeToExt: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg',
      'image/png': 'png',
      'image/gif': 'gif',
      'image/webp': 'webp',
    };
    return mimeToExt[contentType?.toLowerCase() || ''] || 'jpg';
  }

  /**
   * Get container client for a given container name
   */
  private getContainerClient(containerName: string): ContainerClient {
    return this.blobServiceClient.getContainerClient(containerName);
  }

  /**
   * Get blob client for a given container and blob name
   */
  private getBlobClient(
    containerName: string,
    blobName: string,
  ): BlobClient {
    return this.getContainerClient(containerName).getBlobClient(blobName);
  }

  /**
   * Ensure a container exists, create it if it doesn't
   * @param containerName - Name of the container
   * @param makePublic - Whether to create the container with public access (default: false)
   */
  async ensureContainerExists(
    containerName: string,
    makePublic: boolean = false,
  ): Promise<void> {
    try {
      const containerClient = this.getContainerClient(containerName);
      const exists = await containerClient.exists();

      if (!exists) {
        this.logger.log(
          `Container ${containerName} does not exist, creating it...`,
        );
        // Create container with optional public access
        const options = makePublic
          ? { access: 'blob' as const } // 'blob' allows public read access to blobs
          : {};
        await containerClient.create(options);
        this.logger.log(
          `Successfully created container: ${containerName}${makePublic ? ' with public access' : ''}`,
        );
      } else if (makePublic) {
        // Container exists, but we need to ensure it has public access
        try {
          await containerClient.setAccessPolicy('blob');
          this.logger.log(
            `Updated container ${containerName} to have public access`,
          );
        } catch (error) {
          if (error.code === 'PublicAccessNotPermitted') {
            this.logger.warn(
              `Cannot set public access on container ${containerName} (public access not permitted on storage account)`,
            );
          } else {
            this.logger.error(
              `Failed to set public access on container ${containerName}:`,
              error,
            );
          }
        }
      }
    } catch (error) {
      // If container already exists, that's fine
      if (error.code === 'ContainerAlreadyExists') {
        this.logger.log(`Container ${containerName} already exists`);
        // If we need public access, try to set it
        if (makePublic) {
          try {
            const containerClient = this.getContainerClient(containerName);
            await containerClient.setAccessPolicy('blob');
            this.logger.log(
              `Updated existing container ${containerName} to have public access`,
            );
          } catch (setError) {
            if (setError.code === 'PublicAccessNotPermitted') {
              this.logger.warn(
                `Cannot set public access on container ${containerName} (public access not permitted on storage account)`,
              );
            }
          }
        }
        return;
      }
      this.logger.error(
        `Failed to ensure container exists: ${containerName}`,
        error,
      );
      throw new Error(
        `Failed to ensure container exists: ${error.message}`,
      );
    }
  }

  /**
   * Generate Azure-compliant container name
   * Azure requirements: lowercase, 3-63 chars, alphanumeric and hyphens only, cannot start/end with hyphen
   */
  private generateBucketName(courseId: string, courseTitle: string): string {
    // Sanitize the course title for container naming
    let sanitizedTitle = courseTitle
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .substring(0, 20); // Shorter limit

    // Use just the first 6 characters of courseId for uniqueness
    const shortId = courseId.substring(0, 6).toLowerCase();

    let containerName = `${sanitizedTitle}-${shortId}`;

    // Ensure it meets Azure requirements
    // Remove leading/trailing hyphens
    containerName = containerName.replace(/^-|-$/g, '');
    // Ensure minimum length of 3
    if (containerName.length < 3) {
      containerName = `course-${containerName}`;
    }
    // Ensure maximum length of 63
    if (containerName.length > 63) {
      containerName = containerName.substring(0, 63);
      containerName = containerName.replace(/-$/, ''); // Remove trailing hyphen if cut off
    }

    return containerName;
  }

  /**
   * Generate Azure Blob Storage URL
   */
  generateBlobUrl(containerName: string, blobName: string): string {
    return `https://${this.accountName}.blob.core.windows.net/${containerName}/${blobName}`;
  }

  /**
   * Generate container URL (bucket URL equivalent)
   */
  generateContainerUrl(containerName: string): string {
    return `https://${this.accountName}.blob.core.windows.net/${containerName}`;
  }

  /**
   * Create a container (bucket) for a course
   */
  async createCourseBucket(
    courseId: string,
    courseTitle: string,
  ): Promise<string> {
    try {
      // Create a sanitized container name
      const containerName = this.generateBucketName(courseId, courseTitle);

      this.logger.log(
        `Creating container: ${containerName} for course: ${courseTitle}`,
      );

      const containerClient = this.getContainerClient(containerName);
      // Create container without public access (private by default)
      // Public access is not permitted on this storage account
      // Use SAS URLs for secure access instead
      await containerClient.create();

      this.logger.log(`Successfully created container: ${containerName}`);
      return containerName;
    } catch (error) {
      this.logger.error(
        `Failed to create container for course ${courseId}:`,
        error,
      );
      throw new Error(`Failed to create course container: ${error.message}`);
    }
  }

  /**
   * Delete a course container and all its contents
   */
  async deleteCourseBucket(containerName: string): Promise<void> {
    try {
      this.logger.log(`Deleting container: ${containerName}`);

      // First, delete all blobs in the container
      await this.deleteAllObjects(containerName);

      // Then delete the container itself
      const containerClient = this.getContainerClient(containerName);
      await containerClient.delete();

      this.logger.log(`Successfully deleted container: ${containerName}`);
    } catch (error) {
      this.logger.error(`Failed to delete container ${containerName}:`, error);
      throw new Error(`Failed to delete course container: ${error.message}`);
    }
  }

  /**
   * Delete all objects in a container
   */
  private async deleteAllObjects(containerName: string): Promise<void> {
    try {
      const containerClient = this.getContainerClient(containerName);
      let blobCount = 0;

      for await (const blob of containerClient.listBlobsFlat()) {
        await containerClient.deleteBlob(blob.name);
        blobCount++;
      }

      if (blobCount > 0) {
        this.logger.log(
          `Deleted ${blobCount} blobs from container: ${containerName}`,
        );
      }
    } catch (error) {
      this.logger.error(
        `Failed to delete blobs from container ${containerName}:`,
        error,
      );
      throw error;
    }
  }

  /**
   * Extract container name from bucket URL
   * Supports both Digital Ocean and Azure URL formats
   */
  extractBucketNameFromUrl(bucketUrl: string): string | null {
    try {
      const url = new URL(bucketUrl);
      const hostname = url.hostname;
      const pathname = url.pathname;

      // Check if it's an Azure Blob Storage URL
      if (hostname.includes('.blob.core.windows.net')) {
        // Azure format: https://accountName.blob.core.windows.net/containerName/blobName
        const pathParts = pathname.split('/').filter((p) => p);
        if (pathParts.length > 0) {
          return pathParts[0]; // First path segment is container name
        }
        return null;
      }

      // Check if it's a Digital Ocean Spaces URL (for backward compatibility)
      if (hostname.includes('digitaloceanspaces.com')) {
        // Digital Ocean format: https://bucket-name.nyc3.digitaloceanspaces.com
        const parts = hostname.split('.');
        if (parts.length >= 1) {
          return parts[0]; // First part is bucket name
        }
        return null;
      }

      // Try to extract from path if it's a generic URL
      const pathParts = pathname.split('/').filter((p) => p);
      if (pathParts.length > 0) {
        return pathParts[0];
      }

      return null;
    } catch (error) {
      this.logger.error(
        `Failed to extract container name from URL: ${bucketUrl}`,
        error,
      );
      return null;
    }
  }

  /**
   * Upload file content to a course container
   */
  async uploadFile(
    containerName: string,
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

      const blobClient = this.getBlobClient(containerName, filePath);
      const blockBlobClient = blobClient.getBlockBlobClient();

      await blockBlobClient.upload(body, body.length, {
        blobHTTPHeaders: {
          blobContentType: contentType,
        },
      });

      // If makePublic is true, set blob access tier (Azure doesn't have per-blob ACL like S3)
      // Public access is typically controlled at container level
      if (makePublic) {
        await this.makeFilePublic(containerName, filePath);
      }

      const fileUrl = this.generateBlobUrl(containerName, filePath);
      const size = isBinaryContent
        ? (body as Buffer).length
        : Buffer.byteLength(content, 'utf8');

      return { url: fileUrl, size };
    } catch (error) {
      this.logger.error(
        `Failed to upload file ${filePath} to container ${containerName}:`,
        error,
      );
      console.error(
        `Failed to upload file ${filePath} to container ${containerName}:`,
        error,
      );
      throw new Error(`Failed to upload file: ${error.message}`);
    }
  }

  /**
   * Upload file from Buffer to Azure Blob Storage
   */
  async uploadFileFromBuffer(
    containerName: string,
    filePath: string,
    buffer: Buffer,
    contentType: string,
    makePublic: boolean = true,
  ): Promise<{ url: string; size: number }> {
    try {
      const blobClient = this.getBlobClient(containerName, filePath);
      const blockBlobClient = blobClient.getBlockBlobClient();

      await blockBlobClient.upload(buffer, buffer.length, {
        blobHTTPHeaders: {
          blobContentType: contentType,
        },
      });

      let fileUrl: string;
      const size = buffer.length;

      // If makePublic is true, try to set blob access
      if (makePublic) {
        const isPublic = await this.makeFilePublic(containerName, filePath);
        if (isPublic) {
          // If successful, use direct blob URL
          fileUrl = this.generateBlobUrl(containerName, filePath);
          this.logger.log(
            `Successfully uploaded file to ${fileUrl} (public), size: ${size} bytes`,
          );
        } else {
          // If making public failed (e.g., public access not permitted),
          // generate a SAS URL instead (valid for 1 year for banner images)
          this.logger.log(
            `Public access not available, generating SAS URL for ${filePath}`,
          );
          // Generate SAS URL valid for 1 year (31536000 seconds) for banner images
          fileUrl = await this.getDownloadUrl(containerName, filePath, 31536000);
          this.logger.log(
            `Successfully uploaded file with SAS URL, size: ${size} bytes`,
          );
        }
      } else {
        // If makePublic is false, use direct blob URL
        fileUrl = this.generateBlobUrl(containerName, filePath);
        this.logger.log(
          `Successfully uploaded file to ${fileUrl}, size: ${size} bytes`,
        );
      }

      return { url: fileUrl, size };
    } catch (error) {
      this.logger.error(
        `Failed to upload file ${filePath} to container ${containerName}:`,
        error,
      );
      throw new Error(`Failed to upload file: ${error.message}`);
    }
  }

  /**
   * Get file content from a course container
   */
  async getFile(
    containerName: string,
    filePath: string,
  ): Promise<{ content: string; contentType: string; size: number }> {
    try {
      this.logger.log(
        `Getting file: ${filePath} from container: ${containerName}`,
      );

      const blobClient = this.getBlobClient(containerName, filePath);

      // Check if blob exists
      const exists = await blobClient.exists();
      if (!exists) {
        const notFoundError = new Error(`File not found: ${filePath}`);
        notFoundError.name = 'FileNotFound';
        throw notFoundError;
      }

      // Get blob properties
      const properties = await blobClient.getProperties();
      const contentType = properties.contentType || 'application/octet-stream';
      const size = properties.contentLength || 0;

      // Download blob content
      const downloadResponse = await blobClient.download();
      if (!downloadResponse.readableStreamBody) {
        throw new Error('File not found or empty');
      }

      // Convert stream to string
      const chunks: Buffer[] = [];
      for await (const chunk of downloadResponse.readableStreamBody) {
        chunks.push(Buffer.from(chunk));
      }
      const buffer = Buffer.concat(chunks);
      const content = buffer.toString('utf8');

      this.logger.log(
        `Successfully retrieved file: ${filePath}, size: ${size} bytes`,
      );

      return { content, contentType, size };
    } catch (error) {
      this.logger.error(
        `Failed to get file ${filePath} from container ${containerName}:`,
        error,
      );

      // Check if it's a FileNotFound error
      if (error.name === 'FileNotFound' || error.statusCode === 404) {
        const notFoundError = new Error(`File not found: ${filePath}`);
        notFoundError.name = 'FileNotFound';
        throw notFoundError;
      }

      // Check if it's a ContainerNotFound error
      if (error.statusCode === 404 && error.code === 'ContainerNotFound') {
        const containerError = new Error(`Container not found: ${containerName}`);
        containerError.name = 'ContainerNotFound';
        throw containerError;
      }

      // For other errors, throw a generic error
      throw new Error(`Failed to get file: ${error.message}`);
    }
  }

  /**
   * Get file as buffer (for binary files like PDFs, images, etc.)
   */
  async getFileAsBuffer(
    containerName: string,
    filePath: string,
  ): Promise<{ buffer: Buffer; contentType: string; size: number }> {
    try {
      this.logger.log(
        `Getting file as buffer: ${filePath} from container: ${containerName}`,
      );

      const blobClient = this.getBlobClient(containerName, filePath);

      // Check if blob exists
      const exists = await blobClient.exists();
      if (!exists) {
        const notFoundError = new Error(`File not found: ${filePath}`);
        notFoundError.name = 'FileNotFound';
        throw notFoundError;
      }

      // Get blob properties
      const properties = await blobClient.getProperties();
      const contentType = properties.contentType || 'application/octet-stream';
      const size = properties.contentLength || 0;

      // Download blob content
      const downloadResponse = await blobClient.download();
      if (!downloadResponse.readableStreamBody) {
        throw new Error('File not found or empty');
      }

      // Convert stream to buffer
      const chunks: Buffer[] = [];
      for await (const chunk of downloadResponse.readableStreamBody) {
        chunks.push(Buffer.from(chunk));
      }
      const buffer = Buffer.concat(chunks);

      this.logger.log(
        `Successfully retrieved file as buffer: ${filePath}, size: ${size} bytes`,
      );

      return { buffer, contentType, size };
    } catch (error) {
      this.logger.error(
        `Failed to get file as buffer ${filePath} from container ${containerName}:`,
        error,
      );

      // Check if it's a FileNotFound error
      if (error.name === 'FileNotFound' || error.statusCode === 404) {
        const notFoundError = new Error(`File not found: ${filePath}`);
        notFoundError.name = 'FileNotFound';
        throw notFoundError;
      }

      throw error;
    }
  }

  /**
   * Check if file exists in container
   */
  async fileExists(containerName: string, filePath: string): Promise<boolean> {
    try {
      const blobClient = this.getBlobClient(containerName, filePath);
      return await blobClient.exists();
    } catch (error) {
      return false;
    }
  }

  /**
   * List all files in a container (for debugging)
   */
  async listFiles(containerName: string, prefix?: string): Promise<string[]> {
    try {
      const containerClient = this.getContainerClient(containerName);
      const fileNames: string[] = [];

      const options = prefix ? { prefix } : {};
      for await (const blob of containerClient.listBlobsFlat(options)) {
        if (blob.name) {
          fileNames.push(blob.name);
        }
      }

      return fileNames;
    } catch (error) {
      this.logger.error(
        `Failed to list files in container ${containerName}:`,
        error,
      );
      throw new Error(`Failed to list files: ${error.message}`);
    }
  }

  /**
   * Copy a file within the same container
   */
  async copyFile(
    containerName: string,
    sourcePath: string,
    destinationPath: string,
  ): Promise<void> {
    try {
      const sourceBlobClient = this.getBlobClient(containerName, sourcePath);
      const destBlobClient = this.getBlobClient(containerName, destinationPath);

      // Start copy operation
      await destBlobClient.beginCopyFromURL(sourceBlobClient.url);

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
   * Make a file public by setting container access policy
   * Note: If the storage account doesn't allow public access, this will fail silently
   * Files can still be accessed via SAS URLs which is more secure
   */
  async makeFilePublic(
    containerName: string,
    filePath: string,
  ): Promise<boolean> {
    try {
      const containerClient = this.getContainerClient(containerName);

      // Try to set container access to 'blob' which allows public read access to blobs
      // If public access is not permitted on the storage account, this will fail
      await containerClient.setAccessPolicy('blob');

      this.logger.log(`Made file public: ${filePath}`);
      return true;
    } catch (error) {
      // If public access is not permitted, log a warning but don't throw
      // Files can still be accessed via SAS URLs
      if (error.code === 'PublicAccessNotPermitted') {
        this.logger.warn(
          `Cannot make file public (public access not permitted on storage account). File ${filePath} will be accessible via SAS URLs only.`,
        );
        return false;
      }
      this.logger.error(`Failed to make file public ${filePath}:`, error);
      throw new Error(`Failed to make file public: ${error.message}`);
    }
  }

  /**
   * Delete a specific file from container
   * This operation is idempotent - if the file doesn't exist, it's treated as success
   */
  async deleteFile(containerName: string, filePath: string): Promise<void> {
    try {
      const blobClient = this.getBlobClient(containerName, filePath);
      await blobClient.delete();
    } catch (error) {
      // If the blob doesn't exist (404), treat it as success (idempotent delete)
      // This matches S3/Digital Ocean Spaces behavior
      if (error.statusCode === 404 || error.code === 'BlobNotFound') {
        this.logger.log(
          `File ${filePath} does not exist, treating delete as successful (idempotent)`,
        );
        return;
      }

      this.logger.error(`Failed to delete file ${filePath}:`, error);
      console.error(`Failed to delete file ${filePath}:`, error);
      console.error('Error details:', {
        name: error.name,
        message: error.message,
        statusCode: error.statusCode,
        code: error.code,
      });
      throw new Error(`Failed to delete file: ${error.message}`);
    }
  }

  /**
   * Initiate a multipart upload for large files (using block blobs)
   */
  async initiateMultipartUpload(
    fileName: string,
    contentType: string,
    containerName?: string,
  ): Promise<{ uploadId: string; key: string }> {
    try {
      const targetContainer =
        containerName ||
        this.configService.get<string>('AZURE_STORAGE_DEFAULT_CONTAINER') ||
        this.configService.get<string>('SPACES_BUCKET_NAME') ||
        this.defaultContainerName;

      // Ensure container exists before initiating upload
      await this.ensureContainerExists(targetContainer);

      const key = `uploads/${Date.now()}-${fileName}`;

      this.logger.log(
        `Initiating multipart upload for ${fileName} in container ${targetContainer}`,
      );

      // For Azure, we use a unique upload ID (timestamp-based)
      const uploadId = `upload-${Date.now()}-${Math.random()
        .toString(36)
        .substring(7)}`;

      this.logger.log(`Multipart upload initiated: ${uploadId}`);

      return {
        uploadId: uploadId,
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
   * Generate pre-signed URL (SAS URL) for uploading a part
   * For Azure, this generates a URL for the Put Block operation
   */
  async generatePresignedUrl(
    key: string,
    uploadId: string,
    partNumber: number,
    containerName?: string,
  ): Promise<string> {
    try {
      const targetContainer =
        containerName ||
        this.configService.get<string>('AZURE_STORAGE_DEFAULT_CONTAINER') ||
        this.configService.get<string>('SPACES_BUCKET_NAME') ||
        this.defaultContainerName;

      // Ensure container exists before generating presigned URL
      await this.ensureContainerExists(targetContainer);

      const blobClient = this.getBlobClient(targetContainer, key);

      // For Azure Blob Storage, we need to use the Put Block operation for multipart uploads
      // Generate a consistent block ID based on uploadId and partNumber
      // Azure requires block IDs to be exactly 64 bytes when decoded and use standard base64
      const blockIdString = `${uploadId}-part-${partNumber}`;
      // Create a 64-byte buffer by padding with zeros if needed
      const blockIdBuffer = Buffer.alloc(64);
      Buffer.from(blockIdString).copy(blockIdBuffer);
      // Use standard base64 encoding (Azure doesn't accept URL-safe base64 for block IDs)
      const blockId = blockIdBuffer.toString('base64');

      // Generate SAS URL for write access
      let sasUrl = await blobClient.generateSasUrl({
        permissions: BlobSASPermissions.parse('w'), // Write permission
        expiresOn: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
      });

      // For Azure, append the block operation parameters
      // Azure requires ?comp=block&blockid=<base64-block-id> for Put Block operation
      if (sasUrl.includes('.blob.core.windows.net')) {
        const separator = sasUrl.includes('?') ? '&' : '?';
        sasUrl = `${sasUrl}${separator}comp=block&blockid=${blockId}`;
      }

      this.logger.log(
        `Generated pre-signed URL for part ${partNumber} of upload ${uploadId} (blockId: ${blockId})`,
      );

      return sasUrl;
    } catch (error) {
      this.logger.error(
        `Failed to generate pre-signed URL for part ${partNumber}:`,
        error,
      );
      throw new Error(`Failed to generate pre-signed URL: ${error.message}`);
    }
  }

  /**
   * Complete a multipart upload (commit block list)
   */
  async completeMultipartUpload(
    key: string,
    uploadId: string,
    parts: { PartNumber: number; ETag: string }[],
    containerName?: string,
  ): Promise<{ location: string; etag: string }> {
    try {
      const targetContainer =
        containerName ||
        this.configService.get<string>('AZURE_STORAGE_DEFAULT_CONTAINER') ||
        this.configService.get<string>('SPACES_BUCKET_NAME') ||
        this.defaultContainerName;

      // Ensure container exists before completing upload
      await this.ensureContainerExists(targetContainer);

      this.logger.log(
        `Completing multipart upload ${uploadId} with ${parts.length} parts`,
      );

      const blockBlobClient = this.getBlobClient(
        targetContainer,
        key,
      ).getBlockBlobClient();

      // For Azure, we need to commit the block list using the block IDs
      // Generate the same block IDs that were used during upload
      const blockList = parts
        .sort((a, b) => a.PartNumber - b.PartNumber) // Ensure parts are in order
        .map((part) => {
          // Generate the same block ID that was used in generatePresignedUrl
          // Azure requires block IDs to be exactly 64 bytes when decoded and use standard base64
          const blockIdString = `${uploadId}-part-${part.PartNumber}`;
          // Create a 64-byte buffer by padding with zeros if needed
          const blockIdBuffer = Buffer.alloc(64);
          Buffer.from(blockIdString).copy(blockIdBuffer);
          // Use standard base64 encoding (Azure doesn't accept URL-safe base64 for block IDs)
          const blockId = blockIdBuffer.toString('base64');
          return blockId;
        });

      // Commit the block list with the block IDs
      await blockBlobClient.commitBlockList(blockList);

      const location = this.generateBlobUrl(targetContainer, key);
      const properties = await blockBlobClient.getProperties();
      const etag = properties.etag || '';

      this.logger.log(
        `Multipart upload completed successfully: ${location}`,
      );

      return {
        location: location,
        etag: etag,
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
   * Abort a multipart upload (delete uncommitted blocks)
   */
  async abortMultipartUpload(
    key: string,
    uploadId: string,
    containerName?: string,
  ): Promise<void> {
    try {
      const targetContainer =
        containerName ||
        this.configService.get<string>('AZURE_STORAGE_DEFAULT_CONTAINER') ||
        this.configService.get<string>('SPACES_BUCKET_NAME') ||
        this.defaultContainerName;

      // Ensure container exists before aborting upload
      await this.ensureContainerExists(targetContainer);

      this.logger.log(`Aborting multipart upload ${uploadId}`);

      const blobClient = this.getBlobClient(targetContainer, key);

      // Delete the blob if it exists (this will remove all uncommitted blocks)
      try {
        await blobClient.delete();
      } catch (error) {
        // Ignore if blob doesn't exist
        if (error.statusCode !== 404) {
          throw error;
        }
      }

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

  /**
   * Generate download URL (SAS URL) for a blob
   */
  async getDownloadUrl(
    containerName: string,
    key: string,
    expiresInSeconds = 3600,
  ): Promise<string> {
    try {
      const blobClient = this.getBlobClient(containerName, key);

      // Generate SAS URL for read access
      const sasUrl = await blobClient.generateSasUrl({
        permissions: BlobSASPermissions.parse('r'), // Read permission
        expiresOn: new Date(Date.now() + expiresInSeconds * 1000),
      });

      return sasUrl;
    } catch (error) {
      this.logger.error(
        `Failed to generate download URL for ${key}:`,
        error,
      );
      throw new Error(`Failed to generate download URL: ${error.message}`);
    }
  }
}
