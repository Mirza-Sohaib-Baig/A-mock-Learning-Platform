# SCORM Course Import API Documentation

## Overview

This API provides comprehensive SCORM course import functionality for the Stellar LMS. It allows users to upload SCORM packages (.zip files), validate their structure, and create courses from them.

## Features

### Core Functionality

- **SCORM Package Upload**: Upload .zip SCORM packages with validation
- **Package Validation**: Validate SCORM manifest and structure
- **Course Creation**: Create courses from validated SCORM packages
- **Import Tracking**: Track import status and progress
- **Recent Imports**: View recent import history
- **Error Handling**: Comprehensive error reporting and logging

### Supported SCORM Versions

- SCORM 1.2
- SCORM 2004 (1st, 2nd, 3rd, and 4th editions)

### File Requirements

- **Format**: ZIP archive (.zip)
- **Maximum Size**: 120 MB
- **Required Files**: Must contain `imsmanifest.xml` in root directory

## API Endpoints

### Base URL

```
/api/scorm-import
```

### Authentication

All endpoints require JWT authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

---

## 1. Upload SCORM Package

**Endpoint**: `POST /api/scorm-import/upload`

**Description**: Upload a SCORM package and validate its structure.

**Request**:

- **Content-Type**: `multipart/form-data`
- **Body**:
  - `file` (required): SCORM package ZIP file
  - `courseType` (optional): `"self-paced"` or `"instructor-led"`
  - `saveAsDraft` (optional): `true` or `false` (default: `true`)
  - `publishImmediately` (optional): `true` or `false` (default: `false`)

**Example Request**:

```bash
curl -X POST http://localhost:3000/api/scorm-import/upload \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "file=@scorm-package.zip" \
  -F "courseType=self-paced" \
  -F "saveAsDraft=true"
```

**Response** (201 Created):

```json
{
  "importId": "123e4567-e89b-12d3-a456-426614174000",
  "validationResult": {
    "isValid": true,
    "scormVersion": "1.2",
    "errors": [],
    "preview": {
      "title": "JavaScript Fundamentals",
      "description": "Learn the basics of JavaScript programming",
      "totalModules": 5,
      "totalLessons": 25,
      "estimatedDuration": 180,
      "scormMetadata": {
        "identifier": "js-fundamentals",
        "version": "1.0"
      }
    }
  }
}
```

**Error Response** (400 Bad Request):

```json
{
  "statusCode": 400,
  "message": "SCORM package validation failed: Missing imsmanifest.xml",
  "error": "Bad Request"
}
```

---

## 2. Complete Import Process

**Endpoint**: `POST /api/scorm-import/{importId}/complete`

**Description**: Complete the import process and create course from validated SCORM package.

**Parameters**:

- `importId` (path): Import ID returned from upload endpoint

**Example Request**:

```bash
curl -X POST http://localhost:3000/api/scorm-import/123e4567-e89b-12d3-a456-426614174000/complete \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response** (200 OK):

```json
{
  "courseId": "course-123e4567-e89b-12d3-a456-426614174000",
  "bucketUrl": "https://scorm-course-123e4567e89b12d3a456426614174000.nyc3.digitaloceanspaces.com"
}
```

**Error Response** (404 Not Found):

```json
{
  "statusCode": 404,
  "message": "SCORM import not found",
  "error": "Not Found"
}
```

---

## 3. Get Import Status

**Endpoint**: `GET /api/scorm-import/{importId}/status`

**Description**: Get the current status and progress of a SCORM import.

**Parameters**:

- `importId` (path): Import ID

**Example Request**:

```bash
curl -X GET http://localhost:3000/api/scorm-import/123e4567-e89b-12d3-a456-426614174000/status \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response** (200 OK):

```json
{
  "importId": "123e4567-e89b-12d3-a456-426614174000",
  "status": "processing",
  "progress": 75,
  "errorMessage": null,
  "courseId": null,
  "logs": [
    {
      "level": "info",
      "message": "SCORM package validation completed",
      "timestamp": "2025-01-16T10:30:00.000Z"
    },
    {
      "level": "info",
      "message": "Starting SCORM package processing",
      "timestamp": "2025-01-16T10:31:00.000Z"
    }
  ]
}
```

---

## 4. Get Recent Imports

**Endpoint**: `GET /api/scorm-import/recent`

**Description**: Get list of recent SCORM imports for the current user.

**Query Parameters**:

- `limit` (optional): Number of imports to return (default: 10)

**Example Request**:

```bash
curl -X GET "http://localhost:3000/api/scorm-import/recent?limit=5" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response** (200 OK):

```json
[
  {
    "importId": "123e4567-e89b-12d3-a456-426614174000",
    "courseTitle": "JavaScript Fundamentals",
    "importedAt": "2025-01-16T10:30:00.000Z",
    "importedBy": "user-123",
    "status": "completed",
    "courseId": "course-123e4567-e89b-12d3-a456-426614174000"
  },
  {
    "importId": "456e7890-e89b-12d3-a456-426614174001",
    "courseTitle": "Python Basics",
    "importedAt": "2025-01-15T14:20:00.000Z",
    "importedBy": "user-123",
    "status": "failed",
    "courseId": null
  }
]
```

---

## 5. Get Import Details

**Endpoint**: `GET /api/scorm-import/{importId}`

**Description**: Get detailed information about a specific SCORM import.

**Parameters**:

- `importId` (path): Import ID

**Example Request**:

```bash
curl -X GET http://localhost:3000/api/scorm-import/123e4567-e89b-12d3-a456-426614174000 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response** (200 OK):

```json
{
  "importId": "123e4567-e89b-12d3-a456-426614174000",
  "courseId": "course-123e4567-e89b-12d3-a456-426614174000",
  "originalFilename": "javascript-fundamentals.zip",
  "fileSize": 52428800,
  "scormVersion": "1.2",
  "importStatus": "completed",
  "importSettings": {
    "courseType": "self-paced",
    "saveAsDraft": true,
    "publishImmediately": false
  },
  "validationErrors": [],
  "importPreview": {
    "title": "JavaScript Fundamentals",
    "description": "Learn the basics of JavaScript programming",
    "totalModules": 5,
    "totalLessons": 25,
    "estimatedDuration": 180
  },
  "importedBy": "user-123",
  "importedAt": "2025-01-16T10:30:00.000Z",
  "completedAt": "2025-01-16T10:35:00.000Z",
  "errorMessage": null,
  "bucketUrl": "https://scorm-course-123e4567e89b12d3a456426614174000.nyc3.digitaloceanspaces.com",
  "attachmentId": "attachment-123",
  "updatedAt": "2025-01-16T10:35:00.000Z"
}
```

---

## 6. Cancel Import

**Endpoint**: `DELETE /api/scorm-import/{importId}`

**Description**: Cancel a pending or in-progress SCORM import.

**Parameters**:

- `importId` (path): Import ID

**Example Request**:

```bash
curl -X DELETE http://localhost:3000/api/scorm-import/123e4567-e89b-12d3-a456-426614174000 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response** (204 No Content):
No response body

**Error Response** (400 Bad Request):

```json
{
  "statusCode": 400,
  "message": "Cannot cancel completed import",
  "error": "Bad Request"
}
```

---

## 7. Get All Imports (Admin)

**Endpoint**: `GET /api/scorm-import/admin/all`

**Description**: Get all SCORM imports across all users (admin only).

**Query Parameters**:

- `limit` (optional): Number of imports to return (default: 50)
- `offset` (optional): Number of imports to skip (default: 0)

**Example Request**:

```bash
curl -X GET "http://localhost:3000/api/scorm-import/admin/all?limit=20&offset=0" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response** (200 OK):

```json
{
  "imports": [
    {
      "importId": "123e4567-e89b-12d3-a456-426614174000",
      "courseId": "course-123e4567-e89b-12d3-a456-426614174000",
      "originalFilename": "javascript-fundamentals.zip",
      "fileSize": 52428800,
      "scormVersion": "1.2",
      "importStatus": "completed",
      "importedBy": "user-123",
      "importedAt": "2025-01-16T10:30:00.000Z",
      "completedAt": "2025-01-16T10:35:00.000Z",
      "importer": {
        "userId": "user-123",
        "email": "instructor@example.com",
        "firstName": "John",
        "lastName": "Doe"
      }
    }
  ],
  "total": 1
}
```

---

## Import Status Values

| Status       | Description                               |
| ------------ | ----------------------------------------- |
| `pending`    | Import created, waiting to start          |
| `validating` | Validating SCORM package structure        |
| `extracting` | Extracting and analyzing package contents |
| `processing` | Creating course and uploading files       |
| `completed`  | Import completed successfully             |
| `failed`     | Import failed with errors                 |
| `cancelled`  | Import was cancelled by user              |

## Error Handling

### Common Error Responses

**400 Bad Request**:

```json
{
  "statusCode": 400,
  "message": "Error description",
  "error": "Bad Request"
}
```

**401 Unauthorized**:

```json
{
  "statusCode": 401,
  "message": "Unauthorized",
  "error": "Unauthorized"
}
```

**404 Not Found**:

```json
{
  "statusCode": 404,
  "message": "SCORM import not found",
  "error": "Not Found"
}
```

**413 Payload Too Large**:

```json
{
  "statusCode": 413,
  "message": "File size exceeds maximum limit of 120 MB",
  "error": "Payload Too Large"
}
```

### Validation Errors

Common validation errors include:

- `File must be a ZIP archive`
- `SCORM manifest (imsmanifest.xml) not found`
- `Unable to determine SCORM version`
- `Invalid SCORM package structure`
- `File size exceeds maximum limit of 120 MB`

## Integration with Existing System

### Course Creation

- Imported SCORM courses are tagged as "Imported (SCORM)" in metadata
- Courses integrate with existing SCORM progress tracking system
- SCORM-defined completion, score, and progress events are tracked
- Course manifest includes metadata indicating SCORM import source and version

### File Storage

- SCORM packages are stored on DigitalOcean Spaces
- Files are organized in course-specific buckets
- Original ZIP files are preserved as attachments

### Progress Tracking

- Integrates with existing `scorm_sessions` table
- Tracks SCORM-defined completion and success status
- Maintains suspend data and lesson locations

## Frontend Integration

### Upload Flow

1. User selects SCORM package file
2. Frontend validates file size and format
3. Upload file to `/api/scorm-import/upload`
4. Display validation results and preview
5. Allow user to complete import or cancel

### Status Monitoring

1. Poll `/api/scorm-import/{importId}/status` for updates
2. Display progress and logs to user
3. Handle completion or failure states

### Recent Imports

1. Fetch recent imports from `/api/scorm-import/recent`
2. Display import history with status indicators
3. Allow users to view details or retry failed imports

## Security Considerations

- All endpoints require authentication
- File uploads are validated for size and format
- SCORM packages are scanned for malicious content
- User can only access their own imports (except admin endpoints)
- File paths are sanitized to prevent directory traversal

## Performance Considerations

- Large SCORM packages are processed asynchronously
- Import status is cached for quick retrieval
- File uploads use streaming for large files
- Database queries are optimized with proper indexing
