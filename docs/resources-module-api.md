# Resources Module API Documentation

## Overview

The Resources module provides a comprehensive system for managing educational resources with rich text content, categorization, and file format support. Resources can be associated with courses and include features like download tracking, view counting, and search functionality.

## Database Schema

### Resources Table
```sql
CREATE TABLE resources (
  resource_id UUID PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  category_id UUID NOT NULL REFERENCES categories(category_id),
  format ENUM('article', 'video', 'pdf', 'document', 'image', 'audio', 'link', 'other'),
  course_id UUID REFERENCES course(course_id),
  uploaded_by_id UUID NOT NULL REFERENCES lms_user(user_id),
  content TEXT,
  is_active BOOLEAN DEFAULT true,
  download_count INT DEFAULT 0,
  view_count INT DEFAULT 0,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

### Categories Table
```sql
CREATE TABLE categories (
  category_id UUID PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(255),
  type ENUM('resource', 'exam', 'course', 'general'),
  color VARCHAR(50),
  icon VARCHAR(100),
  sort_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

## Authentication

All endpoints require JWT authentication. Include the token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

## API Endpoints

### Resources Management

#### 1. Create Resource
**POST** `/api/resources`

**Permissions:** Admin, Editor

**Request Body:**
```json
{
  "title": "SQL Extraction Guide",
  "categoryId": "123e4567-e89b-12d3-a456-426614174000",
  "format": "article",
  "courseId": "123e4567-e89b-12d3-a456-426614174000", // Optional
  "content": "# SQL Extraction\n\nThis guide covers various SQL extraction methods.\n\n## Basic SELECT\n```sql\nSELECT * FROM users;\n```"
}
```

**Response:**
```json
{
  "resourceId": "456e7890-e89b-12d3-a456-426614174000",
  "title": "SQL Extraction Guide",
  "categoryId": "123e4567-e89b-12d3-a456-426614174000",
  "format": "article",
  "courseId": "123e4567-e89b-12d3-a456-426614174000",
  "uploadedById": "789e0123-e89b-12d3-a456-426614174000",
  "content": "# SQL Extraction\n\nThis guide covers various SQL extraction methods.",
  "isActive": true,
  "downloadCount": 0,
  "viewCount": 0,
  "createdAt": "2024-01-15T10:30:00Z",
  "updatedAt": "2024-01-15T10:30:00Z",
  "category": {
    "categoryId": "123e4567-e89b-12d3-a456-426614174000",
    "name": "Technology",
    "description": "Technology related resources",
    "type": "resource",
    "color": "#3B82F6",
    "icon": "computer"
  },
  "course": {
    "courseId": "123e4567-e89b-12d3-a456-426614174000",
    "title": "Database Fundamentals"
  },
  "uploadedBy": {
    "userId": "789e0123-e89b-12d3-a456-426614174000",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@example.com"
  }
}
```

#### 2. Get All Resources
**GET** `/api/resources`

**Query Parameters:**
- `page` (number, default: 1) - Page number
- `limit` (number, default: 10) - Items per page
- `search` (string) - Search in title and content
- `categoryId` (string) - Filter by category ID
- `format` (string) - Filter by format
- `courseId` (string) - Filter by course ID
- `uploadedById` (string) - Filter by uploader ID

**Response:**
```json
{
  "items": [
    {
      "resourceId": "456e7890-e89b-12d3-a456-426614174000",
      "title": "SQL Extraction Guide",
      "categoryId": "123e4567-e89b-12d3-a456-426614174000",
      "format": "article",
      "courseId": "123e4567-e89b-12d3-a456-426614174000",
      "uploadedById": "789e0123-e89b-12d3-a456-426614174000",
      "content": "# SQL Extraction\n\nThis guide covers...",
      "isActive": true,
      "downloadCount": 15,
      "viewCount": 45,
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-15T10:30:00Z",
      "category": {
        "categoryId": "123e4567-e89b-12d3-a456-426614174000",
        "name": "Technology",
        "description": "Technology related resources",
        "type": "resource",
        "color": "#3B82F6",
        "icon": "computer"
      },
      "course": {
        "courseId": "123e4567-e89b-12d3-a456-426614174000",
        "title": "Database Fundamentals"
      },
      "uploadedBy": {
        "userId": "789e0123-e89b-12d3-a456-426614174000",
        "firstName": "John",
        "lastName": "Doe",
        "email": "john.doe@example.com"
      }
    }
  ],
  "total": 25
}
```

#### 3. Get Resource by ID
**GET** `/api/resources/:id`

**Response:** Same as individual resource object above

**Note:** This endpoint automatically increments the view count.

#### 4. Update Resource
**PATCH** `/api/resources/:id`

**Permissions:** Admin, Editor

**Request Body:**
```json
{
  "title": "Updated SQL Extraction Guide",
  "categoryId": "123e4567-e89b-12d3-a456-426614174000",
  "format": "article",
  "courseId": "123e4567-e89b-12d3-a456-426614174000",
  "content": "# Updated SQL Extraction\n\nUpdated content here...",
  "isActive": true
}
```

**Response:** Updated resource object

#### 5. Delete Resource
**DELETE** `/api/resources/:id`

**Permissions:** Admin, Editor

**Response:** 200 OK (soft delete - sets isActive to false)

#### 6. Increment Download Count
**POST** `/api/resources/:id/download`

**Response:** 200 OK

#### 7. Get Resource Formats
**GET** `/api/resources/formats`

**Response:**
```json
[
  {
    "key": "ARTICLE",
    "value": "article",
    "label": "Article"
  },
  {
    "key": "VIDEO",
    "value": "video",
    "label": "Video"
  },
  {
    "key": "PDF",
    "value": "pdf",
    "label": "PDF"
  },
  {
    "key": "DOCUMENT",
    "value": "document",
    "label": "Document"
  },
  {
    "key": "IMAGE",
    "value": "image",
    "label": "Image"
  },
  {
    "key": "AUDIO",
    "value": "audio",
    "label": "Audio"
  },
  {
    "key": "LINK",
    "value": "link",
    "label": "Link"
  },
  {
    "key": "OTHER",
    "value": "other",
    "label": "Other"
  }
]
```

### Categories Management

#### 1. Get All Categories
**GET** `/api/categories`

**Query Parameters:**
- `type` (string) - Filter by type: 'resource', 'exam', 'course', 'general'
- `isActive` (boolean) - Filter by active status

**Response:**
```json
[
  {
    "categoryId": "123e4567-e89b-12d3-a456-426614174000",
    "name": "Technology",
    "description": "Technology related resources",
    "type": "resource",
    "color": "#3B82F6",
    "icon": "computer",
    "sortOrder": 1,
    "isActive": true,
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
]
```

#### 2. Get Resource Categories
**GET** `/api/categories/resource`

**Response:** Array of resource categories

#### 3. Get Exam Categories
**GET** `/api/categories/exam`

**Response:** Array of exam categories

#### 4. Get Course Categories
**GET** `/api/categories/course`

**Response:** Array of course categories

#### 5. Get Category by ID
**GET** `/api/categories/:id`

**Response:** Single category object

#### 6. Create Category
**POST** `/api/categories`

**Permissions:** Admin

**Request Body:**
```json
{
  "name": "New Category",
  "description": "Description of the category",
  "type": "resource",
  "color": "#FF5733",
  "icon": "star",
  "sortOrder": 5
}
```

#### 7. Update Category
**PATCH** `/api/categories/:id`

**Permissions:** Admin

**Request Body:**
```json
{
  "name": "Updated Category Name",
  "description": "Updated description",
  "color": "#33FF57",
  "icon": "heart",
  "sortOrder": 3,
  "isActive": true
}
```

#### 8. Delete Category
**DELETE** `/api/categories/:id`

**Permissions:** Admin

**Note:** Cannot delete categories that are being used by resources.

## Error Responses

### 400 Bad Request
```json
{
  "statusCode": 400,
  "message": ["title should not be empty", "categoryId must be a UUID"],
  "error": "Bad Request"
}
```

### 401 Unauthorized
```json
{
  "statusCode": 401,
  "message": "Unauthorized",
  "error": "Unauthorized"
}
```

### 403 Forbidden
```json
{
  "statusCode": 403,
  "message": "Forbidden resource",
  "error": "Forbidden"
}
```

### 404 Not Found
```json
{
  "statusCode": 404,
  "message": "Resource with ID 123e4567-e89b-12d3-a456-426614174000 not found",
  "error": "Not Found"
}
```

### 409 Conflict
```json
{
  "statusCode": 409,
  "message": "Resource with this title already exists",
  "error": "Conflict"
}
```

### 500 Internal Server Error
```json
{
  "statusCode": 500,
  "message": "Failed to create resource",
  "error": "Internal Server Error"
}
```

## Data Types

### Resource Format Enum
- `article` - Text-based articles
- `video` - Video content
- `pdf` - PDF documents
- `document` - Word documents, etc.
- `image` - Image files
- `audio` - Audio files
- `link` - External links
- `other` - Other formats

### Category Type Enum
- `resource` - For resources
- `exam` - For exams
- `course` - For courses
- `general` - General purpose

## Best Practices

1. **Content Formatting**: Use Markdown for rich text content
2. **Category Management**: Create categories before creating resources
3. **Search**: Use the search parameter for finding resources by title or content
4. **Pagination**: Always use pagination for large datasets
5. **Error Handling**: Check response status codes and handle errors appropriately
6. **Authentication**: Ensure JWT token is valid and has required permissions

## Rate Limiting

- Standard rate limiting applies to all endpoints
- Download tracking is limited to prevent abuse
- View counting is automatically handled by the system

## Migration Notes

Run the following migrations in order:
1. `1752764032224-CreateResourcesTable.ts` - Creates resources table
2. `1752764032225-CreateCategoriesAndUpdateResources.ts` - Creates categories table and adds foreign key

Default categories are automatically created for resources during migration. 