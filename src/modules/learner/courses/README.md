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

## API Endpoints

### 1. Get All Courses
```
GET /learner/courses
```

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
  "courses": [...],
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

**Query Parameters:** Same as "Get All Courses"

## Usage Examples

### Basic Course Listing
```bash
curl "http://localhost:3000/learner/courses?page=1&limit=20"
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
curl "http://localhost:3000/learner/courses/instructor/uuid-here?page=1&limit=10"
```

## Architecture

The module is designed with separation of concerns:

- **Controller**: Handles HTTP requests and responses
- **Service**: Contains business logic and data access
- **DTOs**: Define request/response structures and validation
- **Entities**: Leverage existing Course and User entities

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