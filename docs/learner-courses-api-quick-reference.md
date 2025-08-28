# Learner Courses API - Quick Reference

## Base URL
```
GET /api/learner/courses
```

**Note**: The backend automatically adds the `/api` prefix globally, so the frontend should use `/learner/courses` in the fetch URL, not `/api/learner/courses`.

## Quick Examples

### 1. All Available Courses (Default)
```bash
curl 'http://localhost:3000/api/learner/courses' \
  -H 'Authorization: Bearer YOUR_JWT_TOKEN'
```

### 2. Enrolled Courses
```bash
curl 'http://localhost:3000/api/learner/courses?tab=enrolled' \
  -H 'Authorization: Bearer YOUR_JWT_TOKEN'
```

### 3. Popular Courses
```bash
curl 'http://localhost:3000/api/learner/courses?tab=popular' \
  -H 'Authorization: Bearer YOUR_JWT_TOKEN'
```

### 4. Top Rated Courses
```bash
curl 'http://localhost:3000/api/learner/courses?tab=top-rated' \
  -H 'Authorization: Bearer YOUR_JWT_TOKEN'
```

### 5. Favorite Courses
```bash
curl 'http://localhost:3000/api/learner/courses?tab=favorites' \
  -H 'Authorization: Bearer YOUR_JWT_TOKEN'
```

### 6. With Search and Filters
```bash
curl 'http://localhost:3000/api/learner/courses?tab=all-available&search=javascript&level=Beginner&page=1&limit=20' \
  -H 'Authorization: Bearer YOUR_JWT_TOKEN'
```

## Frontend Implementation

### Correct API Service Implementation
```typescript
class LearnerCoursesService {
  async getCourses(filters: CourseFilters): Promise<PaginatedLearnerCoursesResponseDto> {
    const params = new URLSearchParams();
    
    // Add all filter parameters
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, value.toString());
      }
    });
    
    // Note: Use /learner/courses, not /api/learner/courses
    const response = await fetch(`/learner/courses?${params.toString()}`, {
      headers: {
        'Authorization': `Bearer ${this.getAuthToken()}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      throw new Error(`Failed to fetch courses: ${response.statusText}`);
    }
    
    return response.json();
  }
}
```

## Tab Values
- `all-available` - All published courses
- `enrolled` - User's enrolled courses
- `popular` - Courses by enrollment count
- `top-rated` - Courses by rating
- `favorites` - User's favorite courses

## Common Query Parameters
- `tab` - Course view type
- `search` - Search term
- `level` - Course level (Beginner, Intermediate, Advanced)
- `language` - Course language
- `deliveryMode` - Online, Offline, Hybrid
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10, max: 100)
- `sortBy` - Sort field
- `sortOrder` - ASC or DESC

## Response Structure
```json
{
  "courses": [...],
  "page": 1,
  "limit": 10,
  "total": 100,
  "totalPages": 10,
  "hasNextPage": true,
  "hasPrevPage": false
}
```

## Frontend Implementation Tips

1. **URL Structure**: Use `/learner/courses` in frontend, not `/api/learner/courses`
2. **Tab Switching**: Use the `tab` parameter to switch between views
3. **State Management**: Reset page to 1 when changing tabs
4. **Authentication**: Required for `enrolled` and `favorites` tabs
5. **Pagination**: Use `hasNextPage` and `hasPrevPage` for navigation
6. **Search**: Debounce search input to avoid excessive API calls

## Error Codes
- `401` - Unauthorized (missing/invalid token)
- `403` - Forbidden (insufficient permissions)
- `400` - Bad Request (invalid parameters)
- `404` - Not Found (incorrect URL)
- `500` - Internal Server Error

## Common Issues

### Double /api/ in URL
**Problem**: Getting 404 error with `/api/api/learner/courses`
**Solution**: Use `/learner/courses` in frontend, the backend adds `/api` automatically

### Authentication Required
**Problem**: Getting 401/403 for enrolled/favorites tabs
**Solution**: Ensure JWT token is included in Authorization header
