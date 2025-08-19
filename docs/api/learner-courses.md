# Learner Course Enrollment API

This API provides endpoints for learners to view courses they are enrolled in. These endpoints are designed to support both detailed course listings and dropdown/selection components in the frontend.

## Base URL
```
/api/learner/resources/courses
```

## Authentication
All endpoints require:
- **JWT Authentication**: Include `Authorization: Bearer <token>` header
- **Role Authorization**: User must have the `learner` role

## Endpoints

### 1. Get Enrolled Courses List

**Endpoint:** `GET /api/learner/resources/courses`

**Description:** Returns a list of courses the authenticated learner is enrolled in. Optimized for dropdowns and course selection components.

**Query Parameters:**
- `search` (optional, string): Filter courses by title or description

**Request Example:**
```bash
curl -X GET "http://localhost:3000/api/learner/resources/courses?search=javascript" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json"
```

**Response Example:**
```json
[
  {
    "courseId": "550e8400-e29b-41d4-a716-446655440000",
    "title": "Introduction to JavaScript",
    "imageUrl": "https://example.com/course-images/js-intro.jpg"
  },
  {
    "courseId": "550e8400-e29b-41d4-a716-446655440001",
    "title": "Advanced JavaScript Concepts",
    "imageUrl": null
  }
]
```

**Response Fields:**
- `courseId` (string): Unique identifier for the course
- `title` (string): Course title (defaults to "Untitled" if null)
- `imageUrl` (string|null): Course thumbnail/banner image URL

**HTTP Status Codes:**
- `200 OK`: Success
- `401 Unauthorized`: Invalid or missing JWT token
- `403 Forbidden`: User doesn't have learner role

---

### 2. Get Course Details

**Endpoint:** `GET /api/learner/resources/courses/:courseId`

**Description:** Returns detailed information about a specific course the learner is enrolled in.

**Path Parameters:**
- `courseId` (string, required): The unique identifier of the course

**Request Example:**
```bash
curl -X GET "http://localhost:3000/api/learner/resources/courses/550e8400-e29b-41d4-a716-446655440000" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json"
```

**Response Example:**
```json
{
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "title": "Introduction to JavaScript",
  "description": "Learn the fundamentals of JavaScript programming language including variables, functions, objects, and modern ES6+ features.",
  "imageUrl": "https://example.com/course-images/js-intro.jpg",
  "duration": 120,
  "level": "beginner",
  "language": "English"
}
```

**Response Fields:**
- `courseId` (string): Unique identifier for the course
- `title` (string): Course title (defaults to "Untitled" if null)
- `description` (string|null): Detailed course description
- `imageUrl` (string|null): Course thumbnail/banner image URL
- `duration` (number|null): Course duration in minutes
- `level` (string|null): Course difficulty level (e.g., "beginner", "intermediate", "advanced")
- `language` (string|null): Course language

**HTTP Status Codes:**
- `200 OK`: Success
- `401 Unauthorized`: Invalid or missing JWT token
- `403 Forbidden`: User doesn't have learner role OR not enrolled in this course
- `404 Not Found`: Course doesn't exist

---

## Frontend Integration

### Dropdown/Select Component Usage

The courses list endpoint is optimized for dropdown components:

```javascript
// Fetch courses for dropdown
const fetchCoursesForDropdown = async (searchTerm = '') => {
  const response = await fetch(`/api/learner/resources/courses?search=${searchTerm}`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  return response.json();
};

// Usage in React component
const CourseSelector = () => {
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchCoursesForDropdown(search).then(setCourses);
  }, [search]);

  return (
    <select>
      {courses.map(course => (
        <option key={course.courseId} value={course.courseId}>
          {course.title}
        </option>
      ))}
    </select>
  );
};
```

### Course Details Page Usage

```javascript
// Fetch detailed course information
const fetchCourseDetails = async (courseId) => {
  const response = await fetch(`/api/learner/resources/courses/${courseId}`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  
  if (!response.ok) {
    if (response.status === 403) {
      throw new Error('You are not enrolled in this course');
    }
    throw new Error('Failed to fetch course details');
  }
  
  return response.json();
};
```

## Error Handling

### Common Error Responses

**401 Unauthorized:**
```json
{
  "statusCode": 401,
  "message": "Unauthorized",
  "error": "Unauthorized"
}
```

**403 Forbidden (Not Enrolled):**
```json
{
  "statusCode": 403,
  "message": "You are not enrolled in this course",
  "error": "Forbidden"
}
```

**404 Not Found:**
```json
{
  "statusCode": 404,
  "message": "Course not found",
  "error": "Not Found"
}
```

## Data Model

### Course Progress (Enrollment)
The enrollment is tracked through the `course_progress` table:

```sql
course_progress (
  progress_id UUID PRIMARY KEY,
  user_id UUID REFERENCES lms_user(user_id),
  course_id UUID REFERENCES course(course_id),
  progress_details JSONB,
  last_accessed TIMESTAMP
)
```

A user is considered "enrolled" in a course if there's a record in `course_progress` linking their `user_id` to a `course_id`.

## Security Considerations

1. **Authentication Required**: All endpoints require valid JWT token
2. **Role-Based Access**: Only users with `learner` role can access these endpoints
3. **Enrollment Verification**: Course details endpoint verifies user enrollment
4. **Data Isolation**: Users can only see courses they are enrolled in

## Rate Limiting

These endpoints are subject to the application's global rate limiting policies. For dropdown/typeahead usage, consider implementing client-side debouncing to reduce API calls.

## Related APIs

- **Learner Resources**: `/api/learner/resources` - Main learner resources API
- **Course Management**: `/api/courses` - General course management (admin/instructor)
- **User Management**: `/api/users` - User and role management

## Changelog

### v1.0.0 (Initial Release)
- Added `GET /api/learner/resources/courses` for enrolled courses list
- Added `GET /api/learner/resources/courses/:courseId` for course details
- Implemented enrollment verification through `course_progress` table
- Added search functionality for course filtering
