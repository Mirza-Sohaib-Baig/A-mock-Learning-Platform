# Course Module API Documentation

## Overview

The Course Module provides comprehensive course management functionality including CRUD operations, file management, and advanced upload capabilities. It integrates with DigitalOcean Spaces for file storage and supports multipart uploads for large files.

## Base URL

```
/api/courses
```

## Authentication

All endpoints require JWT authentication. Include the JWT token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## Course Management Endpoints

### 1. Create Course

**Endpoint:** `POST /api/courses`

**Description:** Create a new course with optional instructor assignment and DigitalOcean Spaces bucket creation.

**Request Body:**
```typescript
{
  title: string;                    // Required: Course title
  description?: string;             // Optional: Course description
  duration?: number;                // Optional: Duration in minutes
  level?: string;                   // Optional: Course level (e.g., "Beginner")
  language?: string;                // Optional: Course language (e.g., "English")
  deliveryMode?: string;            // Optional: Delivery mode (e.g., "Online")
  imageUrl?: string;                // Optional: Course image URL
  instructorId?: string;            // Optional: UUID of instructor user
  organizationId?: string;          // Optional: UUID of organization
  bucketUrl?: string;               // Optional: Course bucket URL (auto-generated)
  githubRepoUrl?: string;           // Optional: GitHub repository URL
  manifest?: object;                // Optional: Course structure manifest
}
```

**Response:** `201 Created`
```typescript
{
  courseId: string;
  title: string;
  description?: string;
  duration?: number;
  level?: string;
  language?: string;
  deliveryMode?: string;
  imageUrl?: string;
  bucketUrl: string;                // Auto-generated DigitalOcean Spaces URL
  githubRepoUrl?: string;
  manifest?: object;
  dateCreated: Date;
  updatedAt: Date;
  instructor?: User;
}
```

**Example Request:**
```javascript
const response = await fetch('/api/courses', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + token
  },
  body: JSON.stringify({
    title: 'Introduction to JavaScript',
    description: 'Learn the fundamentals of JavaScript programming',
    duration: 180,
    level: 'Beginner',
    language: 'English',
    deliveryMode: 'Online',
    instructorId: 'uuid-here'
  })
});
```

### 2. Get All Courses

**Endpoint:** `GET /api/courses`

**Description:** Retrieve all courses with optional search functionality.

**Query Parameters:**
- `search` (optional): Search term to filter courses by title or description

**Response:** `200 OK`
```typescript
Course[]
```

**Example Request:**
```javascript
// Get all courses
const response = await fetch('/api/courses', {
  headers: { 'Authorization': 'Bearer ' + token }
});

// Search courses
const response = await fetch('/api/courses?search=javascript', {
  headers: { 'Authorization': 'Bearer ' + token }
});
```

### 3. Get Course by ID

**Endpoint:** `GET /api/courses/:id`

**Description:** Retrieve a specific course by its UUID.

**Path Parameters:**
- `id`: Course UUID

**Response:** `200 OK`
```typescript
Course
```

**Example Request:**
```javascript
const response = await fetch('/api/courses/uuid-here', {
  headers: { 'Authorization': 'Bearer ' + token }
});
```

### 4. Update Course

**Endpoint:** `PUT /api/courses/:id`

**Description:** Update all fields of a course.

**Path Parameters:**
- `id`: Course UUID

**Request Body:** Same as Create Course DTO

**Response:** `200 OK`
```typescript
Course
```

### 5. Partial Update Course

**Endpoint:** `PATCH /api/courses/:id`

**Description:** Update specific fields of a course. Only send the fields you want to change.

**Path Parameters:**
- `id`: Course UUID

**Request Body:** Partial Create Course DTO

**Response:** `200 OK`
```typescript
Course
```

**Example Request:**
```javascript
const response = await fetch('/api/courses/uuid-here', {
  method: 'PATCH',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + token
  },
  body: JSON.stringify({
    title: 'Updated Course Title',
    duration: 240
  })
});
```

### 6. Delete Course

**Endpoint:** `DELETE /api/courses/:id`

**Description:** Delete a course and its associated DigitalOcean Spaces bucket.

**Path Parameters:**
- `id`: Course UUID

**Response:** `200 OK`

**Example Request:**
```javascript
const response = await fetch('/api/courses/uuid-here', {
  method: 'DELETE',
  headers: { 'Authorization': 'Bearer ' + token }
});
```

## File Management Endpoints

### 7. Upload File to Course

**Endpoint:** `POST /api/courses/:id/files`

**Description:** Upload a file to a course bucket and update the course manifest.

**Path Parameters:**
- `id`: Course UUID

**Request Body:**
```typescript
{
  fileName: string;                 // File name
  filePath: string;                 // Path within course structure
  fileType: FileType;               // Type of file (lecture, video, project, quiz)
  title: string;                    // Display title
  order: number;                    // Order in sequence
  meta?: object;                    // Additional metadata
  moduleSlug?: string;              // Module identifier
  lessonSlug?: string;              // Lesson identifier
}
```

**Response:** `201 Created`
```typescript
{
  fileId: string;
  fileName: string;
  filePath: string;
  fileType: string;
  title: string;
  order: number;
  meta?: object;
  url: string;                      // Accessible file URL
  size: number;                     // File size in bytes
  uploadedAt: Date;
}
```

### 8. Get File from Course

**Endpoint:** `GET /api/courses/:id/files/*filePath`

**Description:** Retrieve a file from a course bucket.

**Path Parameters:**
- `id`: Course UUID
- `filePath`: Encoded file path within the course structure

**Response:** `200 OK`
```typescript
{
  content: string;                  // File content
  contentType: string;              // MIME type
  size: number;                     // File size in bytes
}
```

**Example Request:**
```javascript
const filePath = encodeURIComponent('module-1/lesson-1/lecture.html');
const response = await fetch(`/api/courses/uuid-here/files/${filePath}`, {
  headers: { 'Authorization': 'Bearer ' + token }
});
```

### 9. Delete File from Course

**Endpoint:** `DELETE /api/courses/:id/files/*filePath`

**Description:** Delete a file from a course bucket.

**Path Parameters:**
- `id`: Course UUID
- `filePath`: Encoded file path within the course structure

**Response:** `200 OK`

## Advanced Upload Endpoints

### 10. Initialize Multipart Upload

**Endpoint:** `POST /api/upload/init`

**Description:** Initialize a multipart upload for large files (videos, documents, etc.).

**Request Body:**
```typescript
{
  fileName: string;                 // Name of the file to upload
  contentType: string;              // MIME type of the file
  chunkCount: number;               // Number of chunks to split the file into
  bucketName: string;               // DigitalOcean Spaces bucket name
}
```

**Response:** `201 Created`
```typescript
{
  uploadId: string;                 // Unique upload identifier
  fileKey: string;                  // File key in the bucket
  chunkUrls: string[];              // Array of pre-signed URLs for each chunk
  message: string;                  // Success message
}
```

### 11. Upload Chunk

**Endpoint:** `POST /api/upload/chunk`

**Description:** Upload a single chunk of a multipart upload.

**Request Body:** `multipart/form-data`
```typescript
{
  chunk: File;                      // File chunk data
  partNumber: number;               // Chunk sequence number
  uploadId: string;                 // Upload identifier from init
  fileKey: string;                  // File key from init
  bucketName: string;               // Bucket name from init
}
```

**Response:** `200 OK`
```typescript
{
  ETag: string;                     // ETag for the uploaded chunk
  PartNumber: number;               // Chunk sequence number
}
```

### 12. Complete Multipart Upload

**Endpoint:** `POST /api/upload/complete`

**Description:** Complete a multipart upload after all chunks are uploaded.

**Request Body:**
```typescript
{
  uploadId: string;                 // Upload identifier from init
  fileKey: string;                  // File key from init
  parts: Array<{                    // Array of uploaded chunk information
    PartNumber: number;             // Chunk sequence number
    ETag: string;                   // ETag from chunk upload
  }>;
  bucketName: string;               // Bucket name from init
}
```

**Response:** `200 OK`
```typescript
{
  status: string;                   // "completed"
  location: string;                 // Final file location
  etag: string;                     // Final file ETag
  message: string;                  // Success message
}
```

### 13. Abort Multipart Upload

**Endpoint:** `POST /api/upload/abort`

**Description:** Abort a multipart upload and clean up resources.

**Request Body:**
```typescript
{
  uploadId: string;                 // Upload identifier from init
  fileKey: string;                  // File key from init
  bucketName: string;               // Bucket name from init
}
```

**Response:** `200 OK`
```typescript
{
  status: string;                   // "aborted"
  message: string;                  // Success message
}
```

## Frontend Integration Guide

### File Upload Implementation

#### Simple File Upload
```javascript
class CourseFileManager {
  async uploadFile(courseId, fileData) {
    const response = await fetch(`/api/courses/${courseId}/files`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + this.token
      },
      body: JSON.stringify(fileData)
    });
    
    if (!response.ok) {
      throw new Error('Upload failed');
    }
    
    return response.json();
  }
}
```

#### Large File Upload with Chunking
```javascript
class LargeFileUploader {
  constructor() {
    this.chunkSize = 5 * 1024 * 1024; // 5MB chunks
  }

  async uploadLargeFile(courseId, file, bucketName) {
    // 1. Initialize upload
    const chunkCount = Math.ceil(file.size / this.chunkSize);
    const initResponse = await this.initUpload(file.name, file.type, chunkCount, bucketName);
    
    // 2. Upload chunks
    const parts = [];
    for (let i = 0; i < chunkCount; i++) {
      const start = i * this.chunkSize;
      const end = Math.min(start + this.chunkSize, file.size);
      const chunk = file.slice(start, end);
      
      const partResponse = await this.uploadChunk(
        chunk, 
        i + 1, 
        initResponse.uploadId, 
        initResponse.fileKey, 
        bucketName
      );
      
      parts.push(partResponse);
    }
    
    // 3. Complete upload
    return await this.completeUpload(
      initResponse.uploadId,
      initResponse.fileKey,
      parts,
      bucketName
    );
  }

  async initUpload(fileName, contentType, chunkCount, bucketName) {
    const response = await fetch('/api/upload/init', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + this.token
      },
      body: JSON.stringify({
        fileName,
        contentType,
        chunkCount,
        bucketName
      })
    });
    
    return response.json();
  }

  async uploadChunk(chunk, partNumber, uploadId, fileKey, bucketName) {
    const formData = new FormData();
    formData.append('chunk', chunk);
    formData.append('partNumber', partNumber.toString());
    formData.append('uploadId', uploadId);
    formData.append('fileKey', fileKey);
    formData.append('bucketName', bucketName);

    const response = await fetch('/api/upload/chunk', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + this.token
      },
      body: formData
    });
    
    return response.json();
  }

  async completeUpload(uploadId, fileKey, parts, bucketName) {
    const response = await fetch('/api/upload/complete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + this.token
      },
      body: JSON.stringify({
        uploadId,
        fileKey,
        parts,
        bucketName
      })
    });
    
    return response.json();
  }
}
```

### Course Management Implementation

```javascript
class CourseManager {
  constructor(token) {
    this.token = token;
    this.baseUrl = '/api/courses';
  }

  async createCourse(courseData) {
    const response = await fetch(this.baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + this.token
      },
      body: JSON.stringify(courseData)
    });
    
    if (!response.ok) {
      throw new Error('Failed to create course');
    }
    
    return response.json();
  }

  async getCourses(search = '') {
    const url = search ? `${this.baseUrl}?search=${encodeURIComponent(search)}` : this.baseUrl;
    const response = await fetch(url, {
      headers: { 'Authorization': 'Bearer ' + this.token }
    });
    
    return response.json();
  }

  async getCourse(courseId) {
    const response = await fetch(`${this.baseUrl}/${courseId}`, {
      headers: { 'Authorization': 'Bearer ' + this.token }
    });
    
    if (!response.ok) {
      throw new Error('Course not found');
    }
    
    return response.json();
  }

  async updateCourse(courseId, updateData) {
    const response = await fetch(`${this.baseUrl}/${courseId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + this.token
      },
      body: JSON.stringify(updateData)
    });
    
    if (!response.ok) {
      throw new Error('Failed to update course');
    }
    
    return response.json();
  }

  async deleteCourse(courseId) {
    const response = await fetch(`${this.baseUrl}/${courseId}`, {
      method: 'DELETE',
      headers: { 'Authorization': 'Bearer ' + this.token }
    });
    
    if (!response.ok) {
      throw new Error('Failed to delete course');
    }
  }
}
```

### Error Handling

```javascript
class CourseAPIError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'CourseAPIError';
    this.status = status;
    this.details = details;
  }
}

async function handleAPIResponse(response) {
  if (response.ok) {
    return response.json();
  }
  
  let errorDetails;
  try {
    errorDetails = await response.json();
  } catch {
    errorDetails = { message: response.statusText };
  }
  
  throw new CourseAPIError(
    errorDetails.message || 'API request failed',
    response.status,
    errorDetails
  );
}

// Usage
try {
  const course = await courseManager.createCourse(courseData);
} catch (error) {
  if (error instanceof CourseAPIError) {
    console.error(`API Error ${error.status}:`, error.message);
    // Handle specific error cases
    if (error.status === 409) {
      // Course title already exists
    } else if (error.status === 400) {
      // Bad request - validation errors
    }
  } else {
    console.error('Unexpected error:', error);
  }
}
```

## Supported File Types

The system supports the following file types for upload:

### Video Formats
- MP4, AVI, MOV, WMV, FLV, WebM, MKV

### Document Formats
- PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX

### Image Formats
- PNG, JPEG, GIF, SVG

### Audio Formats
- MP3, WAV, MPEG

### Other Formats
- CSV

## Course Manifest Structure

The course manifest is a JSON object that defines the course structure:

```json
{
  "course_id": "abc123",
  "title": "Intro to JavaScript",
  "modules": [
    {
      "order": 1,
      "title": "JS Basics",
      "slug": "module-1-js-basics",
      "lessons": [
        {
          "order": 1,
          "title": "JS Overview",
          "slug": "lesson-1-js-overview",
          "files": [
            {
              "order": 1,
              "title": "Lecture: JS Overview",
              "type": "lecture",
              "path": "module-1/lesson-1/lecture.html"
            },
            {
              "order": 2,
              "title": "Intro Video",
              "type": "video",
              "path": "module-1/lesson-1/video.json",
              "meta": {
                "mux_playback_id": "vD12345",
                "duration_sec": 360,
                "thumbnail": "https://image.mux.com/vD12345/thumbnail.png",
                "transcript": "module-1/lesson-1/transcript.vtt"
              }
            }
          ]
        }
      ]
    }
  ]
}
```

## Rate Limits and Best Practices

1. **File Uploads**: Use chunked uploads for files larger than 10MB
2. **Concurrent Requests**: Limit concurrent file uploads to 3-5 per user
3. **Error Handling**: Implement exponential backoff for failed uploads
4. **Progress Tracking**: Track upload progress for better user experience
5. **Validation**: Validate file types and sizes on the frontend before upload

## Testing

Use the provided test files in the `test/modules/courses/` directory to test the API endpoints:

- `courses.controller.spec.ts` - Controller unit tests
- `courses.service.spec.ts` - Service unit tests
- `courses.integration.spec.ts` - Integration tests

Run tests with:
```bash
npm run test:unit -- --testPathPattern=courses
npm run test:integration -- --testPathPattern=courses
```
