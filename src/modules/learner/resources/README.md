# Learner Resources Module

This module provides a dedicated Resources interface for learners, allowing them to view, interact with, and manage their favorite resources. It's separate from the admin Resources module to maintain clear role separation.

## Features

### Core Functionality
- **View Resources**: Browse all available resources with pagination and filtering
- **Resource Details**: View individual resource details with automatic view count increment
- **User Interactions**: Like, dislike, and favorite resources
- **Favorites Management**: View and filter favorite resources
- **Download Tracking**: Track resource downloads
- **Course Integration**: Check course enrollment status for course-specific resources

### User Interactions
- **Like/Dislike**: Toggle like or dislike status for resources
- **Favorites**: Mark resources as favorites for easy access
- **Statistics**: View aggregated interaction statistics for each resource

### Filtering & Search
- **Search**: Search by title or content
- **Category Filter**: Filter by resource category
- **Format Filter**: Filter by resource format (article, video, PDF, etc.)
- **Course Filter**: Filter by specific course
- **Favorites Filter**: Show only favorited resources

## API Endpoints

### Base URL
```
/learner/resources
```

### Authentication
All endpoints require JWT authentication and the `learner` role.

### Endpoints

#### 1. Get All Resources
```
GET /learner/resources
```

**Query Parameters:**
- `page` (number, default: 1): Page number
- `limit` (number, default: 10): Items per page
- `search` (string, optional): Search term for title or content
- `categoryId` (string, optional): Filter by category ID
- `format` (string, optional): Filter by resource format
- `courseId` (string, optional): Filter by course ID
- `showFavoritesOnly` (boolean, optional): Show only favorited resources

**Response:**
```json
{
  "items": [
    {
      "resourceId": "uuid",
      "title": "Resource Title",
      "format": "article",
      "content": "Resource content...",
      "isActive": true,
      "downloadCount": 150,
      "viewCount": 500,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z",
      "category": {
        "categoryId": "uuid",
        "name": "Programming",
        "description": "Programming related resources"
      },
      "course": {
        "courseId": "uuid",
        "title": "Web Development",
        "publicCourseId": "WEB101"
      },
      "uploadedBy": {
        "userId": "uuid",
        "firstName": "John",
        "lastName": "Doe",
        "email": "john.doe@example.com"
      },
      "userInteractions": {
        "isFavorited": true,
        "isLiked": true,
        "isDisliked": false
      },
      "isEnrolledInCourse": true,
      "statistics": {
        "totalLikes": 25,
        "totalDislikes": 2,
        "totalFavorites": 15
      }
    }
  ],
  "total": 100,
  "page": 1,
  "limit": 10,
  "totalPages": 10
}
```

#### 2. Get Resource Formats
```
GET /learner/resources/formats
```

**Response:**
```json
[
  { "key": "ARTICLE", "value": "article", "label": "Article" },
  { "key": "VIDEO", "value": "video", "label": "Video" },
  { "key": "PDF", "value": "pdf", "label": "PDF" },
  { "key": "DOCUMENT", "value": "document", "label": "Document" },
  { "key": "IMAGE", "value": "image", "label": "Image" },
  { "key": "AUDIO", "value": "audio", "label": "Audio" },
  { "key": "LINK", "value": "link", "label": "Link" },
  { "key": "OTHER", "value": "other", "label": "Other" }
]
```

#### 3. Get Resource by ID
```
GET /learner/resources/:id
```

**Response:** Same as individual resource object from the list endpoint.

#### 4. Like Resource
```
POST /learner/resources/:id/like
```

**Response:**
```json
{
  "message": "like added successfully",
  "isActive": true
}
```

#### 5. Dislike Resource
```
POST /learner/resources/:id/dislike
```

**Response:**
```json
{
  "message": "dislike added successfully",
  "isActive": true
}
```

#### 6. Favorite Resource
```
POST /learner/resources/:id/favorite
```

**Response:**
```json
{
  "message": "favorite added successfully",
  "isActive": true
}
```

#### 7. Toggle Interaction (Generic)
```
POST /learner/resources/:id/interactions?type=like
```

**Query Parameters:**
- `type` (string): Interaction type (like, dislike, favorite)

#### 8. Increment Download Count
```
POST /learner/resources/:id/download
```

#### 9. Get Favorite Resources
```
GET /learner/resources/favorites
```

**Query Parameters:**
- `page` (number, default: 1): Page number
- `limit` (number, default: 10): Items per page

#### 10. Get Enrolled Courses (NEW)
```
GET /learner/resources/courses
```

**Query Parameters:**
- `search` (string, optional): Search by course title or description

**Response:**
```json
[
  {
    "courseId": "uuid",
    "title": "Introduction to JavaScript",
    "imageUrl": "https://example.com/course-images/js-intro.jpg"
  }
]
```

#### 11. Get Course Details (NEW)
```
GET /learner/resources/courses/:courseId
```

**Response:**
```json
{
  "courseId": "uuid",
  "title": "Introduction to JavaScript",
  "description": "Learn JavaScript fundamentals...",
  "imageUrl": "https://example.com/course-images/js-intro.jpg",
  "duration": 120,
  "level": "beginner",
  "language": "English"
}
```

> **Note:** Both course endpoints require the user to be enrolled in the course. See [detailed course API documentation](../../../docs/api/learner-courses.md) for complete usage guide.

## Database Schema

### User Resource Interactions Table
```sql
CREATE TABLE user_resource_interactions (
  interaction_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  resource_id UUID NOT NULL REFERENCES resources(resource_id) ON DELETE CASCADE,
  interaction_type ENUM('favorite', 'like', 'dislike') NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now(),
  UNIQUE(user_id, resource_id, interaction_type)
);
```

## Usage Examples

### Frontend Integration

#### 1. Fetch Resources with Filtering
```javascript
const fetchResources = async (filters = {}) => {
  const params = new URLSearchParams(filters);
  const response = await fetch(`/learner/resources?${params}`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  return response.json();
};

// Usage
const resources = await fetchResources({
  page: 1,
  limit: 20,
  search: 'javascript',
  categoryId: 'programming-category-id',
  format: 'video'
});
```

#### 2. Toggle Resource Interaction
```javascript
const toggleInteraction = async (resourceId, interactionType) => {
  const response = await fetch(`/learner/resources/${resourceId}/${interactionType}`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  return response.json();
};

// Usage
await toggleInteraction('resource-id', 'like');
await toggleInteraction('resource-id', 'favorite');
```

#### 3. Get User's Favorites
```javascript
const getFavorites = async (page = 1, limit = 10) => {
  const response = await fetch(`/learner/resources/favorites?page=${page}&limit=${limit}`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  return response.json();
};
```

## Security Considerations

1. **Role-Based Access**: All endpoints require the `learner` role
2. **User Isolation**: Users can only interact with their own data
3. **Resource Validation**: All resource operations validate resource existence and active status
4. **Input Validation**: All inputs are validated using DTOs with class-validator

## Error Handling

The module provides comprehensive error handling:

- **404 Not Found**: Resource doesn't exist or is inactive
- **403 Forbidden**: User doesn't have required permissions
- **400 Bad Request**: Invalid input parameters
- **500 Internal Server Error**: Server-side errors

## Dependencies

- **TypeORM**: Database operations and entity management
- **NestJS**: Framework and dependency injection
- **class-validator**: Input validation
- **@nestjs/swagger**: API documentation
- **JWT**: Authentication

## Future Enhancements

1. **Course Enrollment Integration**: Implement actual course enrollment checking
2. **Resource Recommendations**: Suggest resources based on user interactions
3. **Advanced Analytics**: Track user behavior and resource popularity
4. **Offline Support**: Cache resources for offline viewing
5. **Social Features**: Share resources and see what others are viewing 