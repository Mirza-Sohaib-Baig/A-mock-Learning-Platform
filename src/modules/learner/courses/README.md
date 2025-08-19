# Learner Courses Module

This module provides a dedicated service for learners to fetch courses with advanced filtering, sorting, and pagination capabilities.

## Features

- **Course Listing**: Get all available courses with pagination
- **Advanced Filtering**: Filter by search term, level, language, delivery mode, and instructor
- **Sorting**: Sort by title, date created, duration, or level
- **Pagination**: Configurable page size and navigation
- **Course Details**: Get detailed information about specific courses
- **Instructor Courses**: Find courses by specific instructor
- **Statistics**: Get course statistics and analytics
- **Course Favorites**: Mark courses as favorites and manage favorite lists
- **Favorite Status**: See which courses are favorited by the current user (included in all course listing endpoints)

## API Endpoints

### 1. Get All Courses
```
GET /learner/courses
```

**Authentication:** Required (JWT Token) - To get favorite status for each course

**Query Parameters:**
- `search` (optional): Search term for course title or description
- `level` (optional): Course level (Beginner, Intermediate, Advanced)
- `language` (optional): Course language
- `deliveryMode` (optional): Delivery mode (Online, Offline, Hybrid)
- `instructorId` (optional): Filter by specific instructor
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10, max: 100)
- `sortBy` (optional): Sort field (title, dateCreated, duration, level)
- `sortOrder` (optional): Sort order (ASC, DESC)

**Response:**
```json
{
  "courses": [
    {
      "courseId": "uuid",
      "title": "Course Title",
      "description": "Course Description",
      "imageUrl": "https://example.com/image.jpg",
      "duration": 120,
      "level": "Beginner",
      "language": "English",
      "deliveryMode": "Online",
      "bucketUrl": "https://bucket.example.com",
      "githubRepoUrl": "https://github.com/repo",
      "dateCreated": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z",
      "manifest": {...},
      "instructor": {
        "userId": "uuid",
        "firstName": "John",
        "lastName": "Doe",
        "email": "john@example.com"
      },
      "isFavorited": true
    }
  ],
  "page": 1,
  "limit": 10,
  "total": 50,
  "totalPages": 5,
  "hasNextPage": true,
  "hasPrevPage": false
}
```

### 2. Get Course Statistics
```
GET /learner/courses/stats
```

**Response:**
```json
{
  "totalCourses": 50,
  "coursesByLevel": {
    "Beginner": 20,
    "Intermediate": 25,
    "Advanced": 5
  },
  "coursesByLanguage": {
    "English": 45,
    "Spanish": 5
  },
  "coursesByDeliveryMode": {
    "Online": 40,
    "Offline": 5,
    "Hybrid": 5
  }
}
```

### 3. Get Course by ID
```
GET /learner/courses/:courseId
```

**Response:**
```json
{
  "courseId": "uuid",
  "title": "Course Title",
  "description": "Course Description",
  "imageUrl": "https://example.com/image.jpg",
  "duration": 120,
  "level": "Beginner",
  "language": "English",
  "deliveryMode": "Online",
  "bucketUrl": "https://bucket.example.com",
  "githubRepoUrl": "https://github.com/repo",
  "dateCreated": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z",
  "manifest": {...},
  "instructor": {
    "userId": "uuid",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com"
  }
}
```

### 4. Get Courses by Instructor
```
GET /learner/courses/instructor/:instructorId
```

**Authentication:** Required (JWT Token) - To get favorite status for each course

**Query Parameters:** Same as "Get All Courses"

### 5. Toggle Course Favorite
```
POST /learner/courses/:courseId/favorite
```

**Authentication:** Required (JWT Token)

**Request Body:**
```json
{
  "courseId": "uuid",
  "metadata": {
    "note": "Great course for beginners",
    "priority": "high"
  }
}
```

**Response:**
```json
{
  "isFavorited": true,
  "action": "added_to_favorites",
  "courseId": "uuid",
  "userId": "uuid",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

**Notes:**
- This endpoint toggles the favorite status
- If course is already favorited, it will be removed from favorites
- If course is not favorited, it will be added to favorites
- Optional metadata can be included for additional information

### 6. Get Course Favorite Status
```
GET /learner/courses/:courseId/favorite/status
```

**Authentication:** Required (JWT Token)

**Response:**
```json
{
  "isFavorited": true,
  "courseId": "uuid"
}
```

### 7. Get User's Favorite Courses
```
GET /learner/courses/favorites
```

**Authentication:** Required (JWT Token)

**Query Parameters:**
- `search` (optional): Search term for course title or description
- `level` (optional): Course level (Beginner, Intermediate, Advanced)
- `language` (optional): Course language
- `deliveryMode` (optional): Delivery mode (Online, Offline, Hybrid)
- `instructorId` (optional): Filter by specific instructor
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10, max: 100)
- `sortBy` (optional): Sort field (title, dateCreated, duration, level)
- `sortOrder` (optional): Sort order (ASC, DESC)

**Response:**
```json
{
  "courses": [
    {
      "courseId": "uuid",
      "title": "Course Title",
      "description": "Course Description",
      "imageUrl": "https://example.com/image.jpg",
      "duration": 120,
      "level": "Beginner",
      "language": "English",
      "deliveryMode": "Online",
      "bucketUrl": "https://bucket.example.com",
      "githubRepoUrl": "https://github.com/repo",
      "dateCreated": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z",
      "manifest": {...},
      "instructor": {
        "userId": "uuid",
        "firstName": "John",
        "lastName": "Doe",
        "email": "john@example.com"
      },
      "isFavorited": true
    }
  ],
  "page": 1,
  "limit": 10,
  "total": 25,
  "totalPages": 3,
  "hasNextPage": true,
  "hasPrevPage": false
}

**Note:** All courses in this response will have `isFavorited: true` since they are from the user's favorites list.
```

## Usage Examples

### Basic Course Listing
```bash
curl "http://localhost:3000/learner/courses?page=1&limit=20" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Search and Filter
```bash
curl "http://localhost:3000/learner/courses?search=programming&level=Beginner&language=English&deliveryMode=Online"
```

### Sort by Duration
```bash
curl "http://localhost:3000/learner/courses?sortBy=duration&sortOrder=ASC"
```

### Get Instructor Courses
```bash
curl "http://localhost:3000/learner/courses/instructor/uuid-here?page=1&limit=10" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Toggle Course Favorite
```bash
# Add course to favorites
curl -X POST "http://localhost:3000/learner/courses/uuid-here/favorite" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"metadata": {"note": "Great course for beginners"}}'

# Remove course from favorites (same endpoint, toggles status)
curl -X POST "http://localhost:3000/learner/courses/uuid-here/favorite" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Check Favorite Status
```bash
curl "http://localhost:3000/learner/courses/uuid-here/favorite/status" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Get User's Favorite Courses
```bash
# Get all favorite courses
curl "http://localhost:3000/learner/courses/favorites" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Get favorite courses with filtering and pagination
curl "http://localhost:3000/learner/courses/favorites?search=programming&level=Beginner&page=1&limit=20" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Sort favorite courses by duration
curl "http://localhost:3000/learner/courses/favorites?sortBy=duration&sortOrder=ASC" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Get favorite courses from specific instructor
curl "http://localhost:3000/learner/courses/favorites?instructorId=uuid-here" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Architecture

The module is designed with separation of concerns:

- **Controller**: Handles HTTP requests and responses
- **Service**: Contains business logic and data access
- **DTOs**: Define request/response structures and validation
- **Entities**: Leverage existing Course and User entities, plus UserCourseInteraction for tracking favorites

## Security

- All endpoints are protected by JWT authentication
- Public endpoints are marked with `@Public()` decorator
- Input validation using class-validator
- SQL injection protection through TypeORM query builder

## Performance

- Efficient database queries with proper joins
- Pagination to handle large datasets
- Indexed queries on commonly filtered fields
- Optimized response transformation

## Database Schema

### User Course Interactions Table
The module uses a dedicated table to track user interactions with courses:

```sql
CREATE TABLE user_course_interactions (
  interaction_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES lms_user(user_id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES course(course_id) ON DELETE CASCADE,
  interaction_type VARCHAR NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  metadata JSONB,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now(),
  UNIQUE(user_id, course_id, interaction_type)
);
```

**Indexes:**
- `user_id` - For fast user-based queries
- `course_id` - For fast course-based queries  
- `interaction_type` - For fast type-based filtering

**Supported Interaction Types:**
- `favorite` - Course favorites
- `like` - Course likes
- `dislike` - Course dislikes
- `enroll` - Course enrollments
- `complete` - Course completions
- `rate` - Course ratings 