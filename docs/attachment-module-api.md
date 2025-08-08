# Attachment Module API Documentation

## Overview

The Attachment Module is a comprehensive file management system that allows uploading, storing, and serving various types of files (images, documents, videos, audio, PDFs) in the Stellar LMS backend. It provides a flexible polymorphic attachment system that can be associated with any entity in the system.

## Table of Contents

1. [Database Schema](#database-schema)
2. [API Endpoints](#api-endpoints)
3. [File Types Supported](#file-types-supported)
4. [Usage Examples](#usage-examples)
5. [Implementation Details](#implementation-details)
6. [Security Considerations](#security-considerations)
7. [Error Handling](#error-handling)
8. [Performance Optimizations](#performance-optimizations)

## Database Schema

### Attachments Table

```sql
CREATE TABLE "attachments" (
    "attachment_id" uuid NOT NULL DEFAULT gen_random_uuid(),
    "original_name" varchar(255) NOT NULL,
    "file_name" varchar(255) NOT NULL,
    "file_path" varchar(500) NOT NULL,
    "mime_type" varchar(100) NOT NULL,
    "file_size" bigint NOT NULL,
    "type" enum('image', 'document', 'video', 'audio', 'pdf', 'other') NOT NULL DEFAULT 'other',
    "attachable_type" varchar(100) NOT NULL,
    "attachable_id" uuid NOT NULL,
    "field" varchar(100) NULL,
    "uploaded_by_id" uuid NOT NULL,
    "download_count" int NOT NULL DEFAULT 0,
    "is_active" boolean NOT NULL DEFAULT true,
    "created_at" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PK_attachments" PRIMARY KEY ("attachment_id")
);
```

### Indexes

- `IDX_ATTACHMENTS_ATTACHABLE` on (`attachable_type`, `attachable_id`)
- `IDX_ATTACHMENTS_UPLOADED_BY` on (`uploaded_by_id`)
- `IDX_ATTACHMENTS_TYPE` on (`type`)
- `IDX_ATTACHMENTS_ACTIVE` on (`is_active`)

### Entity Structure

```typescript
export enum AttachmentType {
  IMAGE = 'image',
  DOCUMENT = 'document',
  VIDEO = 'video',
  AUDIO = 'audio',
  PDF = 'pdf',
  OTHER = 'other',
}

export class Attachment {
  @PrimaryGeneratedColumn('uuid', { name: 'attachment_id' })
  attachmentId: string;

  @Column({ type: 'varchar', length: 255, name: 'original_name' })
  originalName: string;

  @Column({ type: 'varchar', length: 255, name: 'file_name' })
  fileName: string;

  @Column({ type: 'varchar', length: 500, name: 'file_path' })
  filePath: string;

  @Column({ type: 'varchar', length: 100, name: 'mime_type' })
  mimeType: string;

  @Column({ type: 'bigint', name: 'file_size' })
  fileSize: number;

  @Column({ type: 'enum', enum: AttachmentType, default: AttachmentType.OTHER })
  type: AttachmentType;

  @Column({ type: 'varchar', length: 100, name: 'attachable_type' })
  attachableType: string;

  @Column({ type: 'uuid', name: 'attachable_id' })
  attachableId: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  field: string;

  @Column({ type: 'uuid', name: 'uploaded_by_id' })
  uploadedById: string;

  @Column({ type: 'int', default: 0, name: 'download_count' })
  downloadCount: number;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
```

## API Endpoints

### 1. Get Attachment File by ID

**Endpoint:** `GET /attachments/:id`

**Description:** Serves a file by attachment ID with inline display

**Authentication:** Public (no authentication required)

**Parameters:**
- `id` (string, required): Attachment UUID

**Response:**
- `200`: File served successfully
- `404`: Attachment not found
- `500`: Internal server error

**Headers Set:**
- `Content-Type`: Based on file MIME type
- `Content-Disposition`: `inline; filename="original_name"`
- `Cache-Control`: `public, max-age=31536000` (1 year cache)

**Example:**
```bash
curl -X GET "http://localhost:3000/attachments/123e4567-e89b-12d3-a456-426614174000"
```

### 2. Get Attachment File by File Name

**Endpoint:** `GET /attachments/file/:fileName`

**Description:** Serves a file directly by filename (for resource images)

**Authentication:** Public (no authentication required)

**Parameters:**
- `fileName` (string, required): File name (UUID with extension)

**Response:**
- `200`: File served successfully
- `404`: File not found
- `500`: Internal server error

**Headers Set:**
- `Content-Type`: `image/jpeg`
- `Cache-Control`: `public, max-age=31536000`

**Example:**
```bash
curl -X GET "http://localhost:3000/attachments/file/abc123-def456-ghi789.jpg"
```

### 3. Download Attachment File

**Endpoint:** `GET /attachments/:id/download`

**Description:** Downloads a file with attachment tracking

**Authentication:** JWT Bearer Token required

**Parameters:**
- `id` (string, required): Attachment UUID

**Response:**
- `200`: File downloaded successfully
- `404`: Attachment not found
- `500`: Internal server error

**Headers Set:**
- `Content-Type`: Based on file MIME type
- `Content-Disposition`: `attachment; filename="original_name"`

**Example:**
```bash
curl -X GET "http://localhost:3000/attachments/123e4567-e89b-12d3-a456-426614174000/download" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## File Types Supported

The attachment module automatically detects and categorizes files based on MIME type and file extension:

### Image Types
- **MIME Types:** `image/*`
- **Extensions:** jpg, jpeg, png, gif, webp, svg
- **Category:** `image`

### Video Types
- **MIME Types:** `video/*`
- **Extensions:** mp4, avi, mov, wmv, flv, webm
- **Category:** `video`

### Audio Types
- **MIME Types:** `audio/*`
- **Extensions:** mp3, wav, ogg, aac, flac
- **Category:** `audio`

### PDF Files
- **MIME Types:** `application/pdf`
- **Extensions:** pdf
- **Category:** `pdf`

### Document Types
- **MIME Types:** `application/msword`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, etc.
- **Extensions:** doc, docx, txt, rtf, odt
- **Category:** `document`

### Other Files
- **Category:** `other` (default for unrecognized types)

## Usage Examples

### 1. Uploading an Attachment

```typescript
import { AttachmentsService } from './attachments/services/attachments.service';

// In your service
async uploadResourceImage(file: Express.Multer.File, resourceId: string, userId: string) {
  const attachment = await this.attachmentsService.uploadAttachment({
    file,
    attachableType: 'Resource',
    attachableId: resourceId,
    field: 'image',
    uploadedById: userId,
  });
  
  return attachment;
}
```

### 2. Getting Attachments for an Entity

```typescript
// Get all attachments for a resource
const attachments = await this.attachmentsService.getAttachments('Resource', resourceId);

// Get only image attachments
const images = await this.attachmentsService.getAttachments('Resource', resourceId, 'image');
```

### 3. Serving Files in Frontend

```javascript
// Display an image
const imageUrl = `/attachments/${attachmentId}`;
<img src={imageUrl} alt="Resource Image" />

// Download a file
const downloadUrl = `/attachments/${attachmentId}/download`;
<a href={downloadUrl} download>Download File</a>
```

### 4. File Upload with Multer

```typescript
import { FileInterceptor } from '@nestjs/platform-express';

@Post('upload')
@UseInterceptors(FileInterceptor('file'))
async uploadFile(@UploadedFile() file: Express.Multer.File) {
  const attachment = await this.attachmentsService.uploadAttachment({
    file,
    attachableType: 'Resource',
    attachableId: 'resource-uuid',
    uploadedById: 'user-uuid',
  });
  
  return attachment;
}
```

## Implementation Details

### File Storage Structure

Files are organized in the following directory structure:

```
uploads/
├── resource/
│   ├── abc123-def456-ghi789.jpg
│   └── xyz789-abc123-def456.pdf
├── course/
│   ├── course123-image.png
│   └── course123-document.docx
├── user/
│   └── user123-avatar.jpg
└── other/
    └── misc-file.txt
```

### File Naming Convention

- **Generated Filename:** UUID + original extension
- **Example:** `123e4567-e89b-12d3-a456-426614174000.jpg`
- **Purpose:** Prevents filename conflicts and ensures uniqueness

### Polymorphic Association

The attachment system uses a polymorphic approach:

- **attachable_type:** Entity type (e.g., 'Resource', 'Course', 'User')
- **attachable_id:** Entity UUID
- **field:** Optional field name for multiple attachments per entity

### File Type Detection

```typescript
private detectFileType(mimeType: string, extension: string): AttachmentType {
  const mimeTypeLower = mimeType.toLowerCase();
  const extensionLower = extension.toLowerCase();

  // Image types
  if (mimeTypeLower.startsWith('image/') || ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(extensionLower)) {
    return AttachmentType.IMAGE;
  }

  // Video types
  if (mimeTypeLower.startsWith('video/') || ['mp4', 'avi', 'mov', 'wmv', 'flv', 'webm'].includes(extensionLower)) {
    return AttachmentType.VIDEO;
  }

  // Audio types
  if (mimeTypeLower.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'aac', 'flac'].includes(extensionLower)) {
    return AttachmentType.AUDIO;
  }

  // PDF
  if (mimeTypeLower === 'application/pdf' || extensionLower === 'pdf') {
    return AttachmentType.PDF;
  }

  // Document types
  if (mimeTypeLower.includes('document') || mimeTypeLower.includes('word') || 
      ['doc', 'docx', 'txt', 'rtf', 'odt'].includes(extensionLower)) {
    return AttachmentType.DOCUMENT;
  }

  return AttachmentType.OTHER;
}
```

## Security Considerations

### 1. File Upload Security

- **File Size Limits:** Implemented at the Multer level
- **File Type Validation:** Automatic MIME type and extension detection
- **Path Traversal Prevention:** Files stored in controlled directory structure
- **Virus Scanning:** Consider implementing virus scanning for uploaded files

### 2. Access Control

- **Public Files:** Images and resources can be served publicly
- **Protected Downloads:** Download endpoint requires authentication
- **User Tracking:** All uploads are tracked with user ID

### 3. File Storage Security

- **Directory Permissions:** Ensure upload directory has proper permissions
- **File Permissions:** Generated files should have appropriate read permissions
- **Backup Strategy:** Implement regular backups of uploaded files

## Error Handling

### Common Error Scenarios

1. **File Not Found (404)**
   - Physical file missing from disk
   - Attachment record exists but file deleted
   - Invalid file path

2. **Upload Failures (500)**
   - Disk space issues
   - Permission problems
   - Invalid file buffer

3. **Database Errors (500)**
   - Connection issues
   - Constraint violations
   - Transaction failures

### Error Response Format

```json
{
  "statusCode": 404,
  "message": "File not found on disk",
  "error": "Not Found"
}
```

## Performance Optimizations

### 1. Caching Strategy

- **Browser Cache:** 1-year cache for static files
- **CDN Integration:** Consider using CDN for frequently accessed files
- **Image Optimization:** Implement image compression and resizing

### 2. Database Optimization

- **Indexes:** Proper indexing on frequently queried columns
- **Query Optimization:** Efficient queries with proper joins
- **Connection Pooling:** Optimized database connections

### 3. File Serving Optimization

- **Streaming:** Large files served as streams
- **Compression:** Enable gzip compression for text files
- **Range Requests:** Support for partial content requests

### 4. Storage Optimization

- **File Deduplication:** Consider implementing file deduplication
- **Cleanup Jobs:** Regular cleanup of orphaned files
- **Storage Monitoring:** Monitor disk usage and implement alerts

## Migration History

### CreateAttachmentsTable1752764032227

This migration creates the initial attachments table with all necessary columns and indexes:

```sql
-- Creates the attachments table
-- Adds all required columns with proper data types
-- Creates indexes for performance optimization
-- Sets up enum types for file categorization
```

## Testing

### Unit Tests

```typescript
describe('AttachmentsService', () => {
  it('should upload attachment successfully', async () => {
    // Test file upload functionality
  });

  it('should detect file type correctly', async () => {
    // Test file type detection
  });

  it('should handle file deletion', async () => {
    // Test file deletion
  });
});
```

### Integration Tests

```typescript
describe('AttachmentsController', () => {
  it('should serve file by ID', async () => {
    // Test file serving endpoint
  });

  it('should download file with authentication', async () => {
    // Test download endpoint
  });
});
```

## Future Enhancements

1. **Image Processing:** Add image resizing and optimization
2. **Video Processing:** Add video thumbnail generation
3. **Cloud Storage:** Integrate with AWS S3 or similar services
4. **File Versioning:** Implement file version control
5. **Bulk Operations:** Add bulk upload and download capabilities
6. **Advanced Search:** Implement file search and filtering
7. **Analytics:** Add file usage analytics and reporting

## Support and Maintenance

For issues related to the attachment module:

1. Check the application logs for detailed error messages
2. Verify file permissions on the upload directory
3. Ensure sufficient disk space is available
4. Validate database connectivity and indexes
5. Review file upload limits and configurations

---

**Last Updated:** December 2024  
**Version:** 1.0.0  
**Maintainer:** Stellar LMS Development Team 