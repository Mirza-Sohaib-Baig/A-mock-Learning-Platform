# Course Outline API

## Overview

The Course Outline API provides a secure way to fetch course structure for AI help functionality. This endpoint returns only the course outline without exposing internal course structure to users, improving performance and security.

## Endpoint

```
GET /api/courses/{courseId}/outline
```

## Authentication

- **Required**: JWT Bearer Token
- **Guard**: JwtAuthGuard

## Parameters

| Parameter | Type | Description | Required |
|-----------|------|-------------|----------|
| courseId | string (UUID) | The unique identifier of the course | Yes |

## Response Format

### Success Response (200 OK)

```json
{
  "success": true,
  "data": {
    "courseId": "550e8400-e29b-41d4-a716-446655440001",
    "title": "Introduction to JavaScript",
    "description": "Learn the fundamentals of JavaScript programming",
    "manifest": {
      "title": "Introduction to JavaScript",
      "modules": [
        {
          "title": "Module 1: JavaScript Basics",
          "description": "Introduction to JavaScript syntax and concepts",
          "lessons": [
            {
              "title": "Lesson 1: Variables and Data Types",
              "description": "Understanding JavaScript variables and data types",
              "files": [
                {
                  "title": "Lecture: Variables and Data Types",
                  "type": "lecture",
                  "path": "module-1/lesson-1/lecture.html"
                },
                {
                  "title": "Intro Video",
                  "type": "video",
                  "path": "module-1/lesson-1/video.json"
                },
                {
                  "title": "Variables Quiz",
                  "type": "quiz",
                  "path": "module-1/lesson-1/quiz"
                }
              ]
            }
          ]
        }
      ]
    }
  }
}
```

### Error Responses

#### 404 Not Found
```json
{
  "statusCode": 404,
  "message": "Course not found",
  "error": "Not Found"
}
```

#### 404 Not Found (Manifest)
```json
{
  "statusCode": 404,
  "message": "Course manifest not found",
  "error": "Not Found"
}
```

#### 401 Unauthorized
```json
{
  "statusCode": 401,
  "message": "Unauthorized",
  "error": "Unauthorized"
}
```

## Usage Examples

### JavaScript/TypeScript

```typescript
const fetchCourseOutline = async (courseId: string, token: string) => {
  const response = await fetch(`/api/courses/${courseId}/outline`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return await response.json();
};

// Usage
try {
  const outline = await fetchCourseOutline('550e8400-e29b-41d4-a716-446655440001', 'your-jwt-token');
  console.log('Course outline:', outline.data);
} catch (error) {
  console.error('Error fetching course outline:', error);
}
```

### cURL

```bash
curl -X GET \
  "https://your-api-domain.com/api/courses/550e8400-e29b-41d4-a716-446655440001/outline" \
  -H "Authorization: Bearer your-jwt-token" \
  -H "Content-Type: application/json"
```

## Data Structure

### CourseOutlineDataDto

| Field | Type | Description |
|-------|------|-------------|
| courseId | string | Unique course identifier |
| title | string | Course title |
| description | string | Course description |
| manifest | CourseManifestDto | Course structure manifest |

### CourseManifestDto

| Field | Type | Description |
|-------|------|-------------|
| title | string | Course title (from manifest) |
| modules | ModuleDto[] | Array of course modules |

### ModuleDto

| Field | Type | Description |
|-------|------|-------------|
| title | string | Module title |
| description | string | Module description |
| lessons | LessonDto[] | Array of lessons in this module |

### LessonDto

| Field | Type | Description |
|-------|------|-------------|
| title | string | Lesson title |
| description | string | Lesson description |
| files | FileDto[] | Array of files in this lesson |

### FileDto

| Field | Type | Description |
|-------|------|-------------|
| title | string | File title |
| type | string | File type (lecture, video, project, quiz, etc.) |
| path | string | File path within the course structure |

## Security Considerations

1. **Authentication Required**: All requests must include a valid JWT token
2. **User Access Control**: Users can only access courses they have permission to view
3. **Minimal Data Exposure**: Only course outline structure is returned, not full course content
4. **No Sensitive Information**: Internal course metadata and user-specific data are not included

## Performance Benefits

1. **Reduced Payload**: Only essential course structure is returned
2. **Faster Response Times**: No need to fetch and process full course content
3. **Bandwidth Optimization**: Smaller response size compared to full course data
4. **AI-Friendly Format**: Structured data optimized for AI processing

## Integration with AI Help

This endpoint is specifically designed for AI help functionality:

1. **Context Provision**: Provides course structure context for AI responses
2. **Structured Data**: Well-formatted data that AI can easily parse and understand
3. **Performance Optimized**: Fast response times for real-time AI interactions
4. **Security Compliant**: Safe to use in user-facing AI chat interfaces

## Error Handling

The API follows standard HTTP status codes and includes descriptive error messages. Always check the response status and handle errors appropriately in your client application.

## Rate Limiting

This endpoint is subject to the same rate limiting as other authenticated endpoints. Consider implementing appropriate caching strategies for frequently accessed course outlines.
