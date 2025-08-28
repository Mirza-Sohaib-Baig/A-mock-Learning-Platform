# Learner Courses API Implementation Guide

## Overview

This guide explains how to implement the enhanced Learner Courses API that supports tab-based filtering for different course views. The API now supports five main tabs: All Available Courses, Enrolled Courses, Popular Courses, Top Rated, and Favorites.

## API Endpoints

### Main Courses Endpoint

**GET** `/api/learner/courses`

This is the primary endpoint that handles all tab-based filtering. It replaces the need for separate endpoints for each tab type.

#### Query Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `tab` | string | No | `all-available` | Tab filter: `all-available`, `enrolled`, `popular`, `top-rated`, `favorites` |
| `search` | string | No | - | Search term for course title or description |
| `level` | string | No | - | Course level filter: `Beginner`, `Intermediate`, `Advanced` |
| `language` | string | No | - | Course language filter |
| `deliveryMode` | string | No | - | Course delivery mode: `Online`, `Offline`, `Hybrid` |
| `instructorId` | string | No | - | Filter by specific instructor |
| `page` | number | No | 1 | Page number for pagination |
| `limit` | number | No | 10 | Items per page (max 100) |
| `sortBy` | string | No | `dateCreated` | Sort field: `title`, `dateCreated`, `duration`, `level`, `rating`, `popularity`, `enrollmentCount` |
| `sortOrder` | string | No | `DESC` | Sort order: `ASC` or `DESC` |

#### Tab Types

1. **All Available Courses** (`tab=all-available`)
   - Shows all published courses
   - Default tab when no tab parameter is provided
   - Includes favorite status for authenticated users

2. **Enrolled Courses** (`tab=enrolled`)
   - Shows only courses the user is enrolled in
   - Requires authentication
   - Includes enrollment details (progress, enrollment date, status)
   - Automatically sorts by enrollment date

3. **Popular Courses** (`tab=popular`)
   - Shows courses sorted by enrollment count
   - Courses with more enrollments appear first
   - Includes enrollment count in response

4. **Top Rated** (`tab=top-rated`)
   - Shows courses sorted by average rating
   - Only includes courses that have been rated
   - Includes rating information (average rating, number of ratings)
   - Requires rating interactions to exist

5. **Favorites** (`tab=favorites`)
   - Shows only courses favorited by the user
   - Requires authentication
   - Automatically sets `isFavorited: true` for all returned courses

## Response Structure

### Paginated Response

```typescript
interface PaginatedLearnerCoursesResponseDto {
  courses: LearnerCourseResponseDto[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}
```

### Course Response

```typescript
interface LearnerCourseResponseDto {
  courseId: string;
  title: string;
  description: string;
  imageUrl: string;
  duration: number;
  level: string;
  language: string;
  deliveryMode: string;
  bucketUrl: string;
  githubRepoUrl: string;
  dateCreated: Date;
  updatedAt: Date;
  manifest: any;
  instructor: {
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  isFavorited: boolean;
  
  // Optional fields based on tab type
  enrollment?: {
    enrollmentId: string;
    enrollmentStatus: string;
    enrollmentDate: Date;
    progressPercentage: number;
  };
  
  rating?: {
    averageRating: number;
    ratingCount: number;
  };
  
  popularity?: {
    enrollmentCount: number;
  };
}
```

## Frontend Implementation

### 1. Tab State Management

```typescript
enum CourseTab {
  ALL_AVAILABLE = 'all-available',
  ENROLLED = 'enrolled',
  POPULAR = 'popular',
  TOP_RATED = 'top-rated',
  FAVORITES = 'favorites'
}

interface CourseFilters {
  tab: CourseTab;
  search?: string;
  level?: string;
  language?: string;
  deliveryMode?: string;
  instructorId?: string;
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 'ASC' | 'DESC';
}
```

### 2. API Service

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
    
    // Important: Use /learner/courses, not /api/learner/courses
    // The backend automatically adds the /api prefix globally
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

**Note**: The backend has a global prefix set to `/api`, so the frontend should use `/learner/courses` in the fetch URL. The full URL will automatically become `/api/learner/courses`.

### 3. Tab Component

```typescript
const CourseTabs: React.FC<{
  activeTab: CourseTab;
  onTabChange: (tab: CourseTab) => void;
}> = ({ activeTab, onTabChange }) => {
  const tabs = [
    { id: CourseTab.ALL_AVAILABLE, label: 'All Available Courses' },
    { id: CourseTab.ENROLLED, label: 'Enrolled Courses' },
    { id: CourseTab.POPULAR, label: 'Popular Courses' },
    { id: CourseTab.TOP_RATED, label: 'Top Rated' },
    { id: CourseTab.FAVORITES, label: 'Favorites' }
  ];
  
  return (
    <div className="course-tabs">
      {tabs.map(tab => (
        <button
          key={tab.id}
          className={`tab ${activeTab === tab.id ? 'active' : ''}`}
          onClick={() => onTabChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
};
```

### 4. Course List Component

```typescript
const CourseList: React.FC = () => {
  const [filters, setFilters] = useState<CourseFilters>({
    tab: CourseTab.ALL_AVAILABLE,
    page: 1,
    limit: 10,
    sortBy: 'dateCreated',
    sortOrder: 'DESC'
  });
  
  const [courses, setCourses] = useState<PaginatedLearnerCoursesResponseDto | null>(null);
  const [loading, setLoading] = useState(false);
  
  const fetchCourses = async () => {
    setLoading(true);
    try {
      const data = await learnerCoursesService.getCourses(filters);
      setCourses(data);
    } catch (error) {
      console.error('Failed to fetch courses:', error);
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    fetchCourses();
  }, [filters]);
  
  const handleTabChange = (tab: CourseTab) => {
    setFilters(prev => ({
      ...prev,
      tab,
      page: 1 // Reset to first page when changing tabs
    }));
  };
  
  const handleSearch = (searchTerm: string) => {
    setFilters(prev => ({
      ...prev,
      search: searchTerm,
      page: 1
    }));
  };
  
  const handlePageChange = (page: number) => {
    setFilters(prev => ({ ...prev, page }));
  };
  
  if (loading) return <div>Loading courses...</div>;
  if (!courses) return <div>No courses found</div>;
  
  return (
    <div className="course-list">
      <CourseTabs activeTab={filters.tab} onTabChange={handleTabChange} />
      <SearchBar onSearch={handleSearch} />
      
      <div className="courses-grid">
        {courses.courses.map(course => (
          <CourseCard key={course.courseId} course={course} />
        ))}
      </div>
      
      <Pagination
        currentPage={courses.page}
        totalPages={courses.totalPages}
        hasNextPage={courses.hasNextPage}
        hasPrevPage={courses.hasPrevPage}
        onPageChange={handlePageChange}
      />
    </div>
  );
};
```

### 5. Course Card Component

```typescript
const CourseCard: React.FC<{ course: LearnerCourseResponseDto }> = ({ course }) => {
  return (
    <div className="course-card">
      <img src={course.imageUrl} alt={course.title} className="course-image" />
      <div className="course-content">
        <h3 className="course-title">{course.title}</h3>
        <p className="course-description">{course.description}</p>
        
        <div className="course-meta">
          <span className="course-level">{course.level}</span>
          <span className="course-duration">{course.duration} min</span>
          <span className="course-language">{course.language}</span>
        </div>
        
        <div className="course-instructor">
          <span>{course.instructor.firstName} {course.instructor.lastName}</span>
        </div>
        
        {/* Tab-specific information */}
        {course.enrollment && (
          <div className="enrollment-info">
            <span className="progress">Progress: {course.enrollment.progressPercentage}%</span>
            <span className="enrollment-date">
              Enrolled: {new Date(course.enrollment.enrollmentDate).toLocaleDateString()}
            </span>
          </div>
        )}
        
        {course.rating && (
          <div className="rating-info">
            <span className="stars">★ {course.rating.averageRating.toFixed(1)}</span>
            <span className="rating-count">({course.rating.ratingCount} ratings)</span>
          </div>
        )}
        
        {course.popularity && (
          <div className="popularity-info">
            <span className="enrollment-count">{course.popularity.enrollmentCount} students enrolled</span>
          </div>
        )}
        
        <div className="course-actions">
          <button className="favorite-btn">
            {course.isFavorited ? '❤️' : '🤍'}
          </button>
          <button className="enroll-btn">Enroll Now</button>
        </div>
      </div>
    </div>
  );
};
```

## Error Handling

### Authentication Errors

- **401 Unauthorized**: User not authenticated
- **403 Forbidden**: User doesn't have permission to access certain tabs (e.g., enrolled courses without authentication)

### Tab-Specific Requirements

- **Enrolled Courses**: Requires user authentication
- **Favorites**: Requires user authentication
- **Top Rated**: Only shows courses with existing ratings

### Validation Errors

- Invalid tab values
- Invalid UUID for instructorId
- Invalid sort fields
- Invalid pagination parameters

## Performance Considerations

### 1. Caching

- Cache course data for each tab separately
- Implement cache invalidation when user interactions change (favorites, enrollments)
- Use React Query or SWR for efficient data fetching and caching

### 2. Pagination

- Implement infinite scroll for better UX on mobile
- Use cursor-based pagination for large datasets
- Pre-fetch next page data

### 3. Search Optimization

- Implement debounced search to avoid excessive API calls
- Cache search results
- Use backend search indexing for better performance

## Testing

### Unit Tests

- Test each tab filter logic
- Test pagination calculations
- Test error handling for different scenarios

### Integration Tests

- Test API responses for each tab
- Test authentication requirements
- Test filter combinations

### E2E Tests

- Test tab switching
- Test search functionality
- Test pagination
- Test responsive design

## Security Considerations

### 1. Authentication

- All endpoints require valid JWT token
- User can only access their own enrolled courses and favorites
- Validate user permissions for each tab

### 2. Input Validation

- Sanitize search terms
- Validate UUID parameters
- Limit pagination limits

### 3. Rate Limiting

- Implement rate limiting per user
- Prevent excessive API calls
- Monitor for abuse patterns

## Deployment Notes

### 1. Environment Variables

- Ensure JWT_SECRET is properly configured
- Configure database connection strings
- Set up CORS origins for frontend

### 2. Database Indexes

- Index on course.enrollmentStatus
- Index on user_course_interactions (userId, interactionType)
- Index on course_enrollments (userId, enrollmentStatus)

### 3. Monitoring

- Monitor API response times
- Track error rates by tab type
- Monitor database query performance

## Troubleshooting

### Common Issues

1. **Empty results for enrolled courses**: Check if user has valid enrollments
2. **No ratings shown**: Ensure courses have rating interactions
3. **Authentication errors**: Verify JWT token validity and expiration
4. **Slow performance**: Check database indexes and query optimization

### Debug Information

- Enable detailed logging in development
- Use browser dev tools to inspect API requests
- Check database query execution plans

## Conclusion

This enhanced Learner Courses API provides a flexible, tab-based approach to course browsing that improves user experience while maintaining good performance and security. The single endpoint design simplifies frontend implementation while providing rich functionality for different course views.

For frontend developers, focus on implementing the tab switching logic, proper state management, and responsive design. The API handles all the complex filtering and sorting logic, making the frontend implementation straightforward and maintainable.
