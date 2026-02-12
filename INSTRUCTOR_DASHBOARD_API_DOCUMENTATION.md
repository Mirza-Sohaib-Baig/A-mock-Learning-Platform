# Instructor Dashboard API Documentation

## Overview

This document describes the Instructor Dashboard API that provides comprehensive statistics and data for instructor users. The API automatically extracts the instructor ID and organization ID from the authentication token and provides metrics about students taught, assigned courses, and assigned events.

## Authentication

All endpoints require:
- JWT Bearer token authentication
- Instructor role access with `dashboard.instructor.view` permission

## Base URL

```
/instructor
```

---

## API Endpoints

### 1. Get Instructor Dashboard Data

Retrieve comprehensive dashboard statistics including total students taught, assigned courses, and assigned events. The API automatically filters data based on the instructor ID and organization ID from the authentication token.

**Endpoint:** `GET /instructor/dashboard`

**Request Example:**

```http
GET /instructor/dashboard
Authorization: Bearer <token>
```

**Response Structure:**

```json
{
  "totalStudentsTaught": {
    "total": 125
  },
  "totalAssignedCourses": {
    "total": 8,
    "courses": [
      {
        "courseId": "course-uuid-1",
        "title": "Introduction to Web Development",
        "description": "Learn the fundamentals of web development including HTML, CSS, and JavaScript"
      },
      {
        "courseId": "course-uuid-2",
        "title": "Advanced React Patterns",
        "description": "Deep dive into React patterns and best practices"
      }
    ]
  },
  "activeLearners": {
    "total": 45
  },
  "assignedEvents": {
    "total": 12,
    "events": [
      {
        "id": "event-uuid-1",
        "title": "Introduction to Web Development",
        "description": "Learn the fundamentals of web development",
        "type": "webinar",
        "startTime": "2024-12-15T10:00:00Z",
        "endTime": "2024-12-15T12:00:00Z",
        "status": "scheduled",
        "format": "online",
        "visibility": "public",
        "meetingLink": "https://meet.example.com/abc123",
        "imageUrl": "https://example.com/event-image.jpg"
      },
      {
        "id": "event-uuid-2",
        "title": "Advanced React Patterns Workshop",
        "description": "Deep dive into React patterns and best practices",
        "type": "coach",
        "startTime": "2024-12-20T14:00:00Z",
        "endTime": "2024-12-20T16:00:00Z",
        "status": "published",
        "format": "hybrid",
        "visibility": "org",
        "meetingLink": null,
        "imageUrl": null
      }
    ]
  }
}
```

---

## Response Fields

### totalStudentsTaught

- **total** (number): Total number of unique students who have completed courses assigned to the instructor. This count includes students who have completed courses through either:
  - Course enrollment with status `completed`
  - Unified course progress with completion status `completed`

### totalAssignedCourses

- **total** (number): Total number of courses assigned to the instructor (where `instructor_id` matches the instructor's user ID)
- **courses** (array): List of courses assigned to the instructor
  - **courseId** (string): Unique course identifier
  - **title** (string | null): Course title
  - **description** (string | null): Course description

### activeLearners

- **total** (number): Total number of active learners currently enrolled in instructor's courses. Active learners are:
  - Currently enrolled (enrollment status is `enrolled` or `completed`)
  - Active within the last 30 days (based on `lastActive` field)

### assignedEvents

- **total** (number): Total number of events assigned to the instructor
- **events** (array): List of events assigned to the instructor, ordered by start time (most recent first)

#### Event Object Fields

- **id** (string): Unique event identifier
- **title** (string): Event title
- **description** (string | null): Event description (optional)
- **type** (string): Event type (`coach`, `webinar`, `group_coaching`)
- **startTime** (string): Event start time (ISO 8601 format)
- **endTime** (string): Event end time (ISO 8601 format)
- **status** (string): Event status (`published`, `scheduled`, `completed`, `cancelled`)
- **format** (string): Event format (`online`, `in_person`, `hybrid`)
- **visibility** (string): Event visibility (`public`, `org`, `private`)
- **meetingLink** (string | null): Meeting link for online events (optional)
- **imageUrl** (string | null): Event image URL (optional)

---

## Response Status Codes

| Status Code | Description |
|-------------|-------------|
| 200 | Success - Dashboard data retrieved successfully |
| 401 | Unauthorized - Authentication token is missing or invalid |
| 403 | Forbidden - User does not have `dashboard.instructor.view` permission |
| 500 | Internal Server Error - An error occurred while processing the request |

---

## Example Responses

### Success Response (200 OK)

```json
{
  "totalStudentsTaught": {
    "total": 125
  },
  "totalAssignedCourses": {
    "total": 8
  },
  "assignedEvents": {
    "total": 12,
    "events": [
      {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "title": "JavaScript Fundamentals",
        "description": "Introduction to JavaScript programming",
        "type": "webinar",
        "startTime": "2024-12-15T10:00:00Z",
        "endTime": "2024-12-15T12:00:00Z",
        "status": "scheduled",
        "format": "online",
        "visibility": "public",
        "meetingLink": "https://zoom.us/j/123456789",
        "imageUrl": "https://example.com/js-fundamentals.jpg"
      }
    ]
  }
}
```

### Error Response (403 Forbidden)

```json
{
  "statusCode": 403,
  "message": "Insufficient permissions - dashboard.instructor.view permission required",
  "error": "Forbidden"
}
```

### Error Response (401 Unauthorized)

```json
{
  "statusCode": 401,
  "message": "Unauthorized",
  "error": "Unauthorized"
}
```

---

## Data Filtering

The API automatically filters data based on:

1. **Instructor ID**: Extracted from the JWT token (`req.user.userId`)
   - Only courses where `instructor_id` matches the instructor's user ID are included
   - Only events where `host_id` matches the instructor's user ID and `host_role` is `instructor` are included

2. **Organization ID**: Extracted from the JWT token (`req.user.userOrganizations`)
   - Only data from organizations the instructor belongs to is included
   - If the instructor belongs to multiple organizations, data from all organizations is aggregated

---

## Business Logic

### Total Students Taught Calculation

The `totalStudentsTaught` metric counts unique learners who have completed courses assigned to the instructor. The calculation:

1. Finds all courses where `instructor_id` matches the instructor's user ID
2. Identifies learners who have completed these courses through:
   - **CourseEnrollment**: Enrollments with `enrollmentStatus = 'completed'`
   - **UnifiedCourseProgress**: Progress records with `overallCompletionStatus = 'completed'`
3. Counts unique user IDs across both sources
4. Returns the total count of unique students

### Total Assigned Courses Calculation

The `totalAssignedCourses` metric provides all courses assigned to the instructor with their details:

1. Queries the `course` table where `instructor_id` matches the instructor's user ID
2. Filters by the instructor's organization IDs
3. Returns the total count and list of courses with their `courseId`, `title`, and `description`

### Active Learners Calculation

The `activeLearners` metric counts learners who are currently enrolled and active in instructor's courses:

1. Finds all courses assigned to the instructor
2. Identifies learners enrolled in these courses with status `enrolled` or `completed` (excluding `dropped` and `suspended`)
3. Filters learners who were active in the last 30 days (based on `lastActive` field)
4. Returns the count of unique active learners

### Assigned Events Calculation

The `assignedEvents` metric includes all events assigned to the instructor:

1. Queries the `events` table where:
   - `host_id` matches the instructor's user ID
   - `host_role` is `'instructor'`
2. Filters by the instructor's organization IDs
3. Orders results by `startTime` in descending order (most recent first)
4. Returns both the total count and the full list of events

---

## Usage Examples

### cURL Example

```bash
curl -X GET "https://api.example.com/instructor/dashboard" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json"
```

### JavaScript (Fetch) Example

```javascript
const response = await fetch('https://api.example.com/instructor/dashboard', {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${jwtToken}`,
    'Content-Type': 'application/json'
  }
});

const dashboardData = await response.json();
console.log('Total Students Taught:', dashboardData.totalStudentsTaught.total);
console.log('Total Assigned Courses:', dashboardData.totalAssignedCourses.total);
console.log('Active Learners:', dashboardData.activeLearners.total);
console.log('Total Assigned Events:', dashboardData.assignedEvents.total);
```

### TypeScript Example

```typescript
interface InstructorDashboardResponse {
  totalStudentsTaught: {
    total: number;
  };
  totalAssignedCourses: {
    total: number;
    courses: Array<{
      courseId: string;
      title: string | null;
      description?: string | null;
    }>;
  };
  activeLearners: {
    total: number;
  };
  assignedEvents: {
    total: number;
    events: Array<{
      id: string;
      title: string;
      description?: string | null;
      type: string;
      startTime: string;
      endTime: string;
      status: string;
      format: string;
      visibility: string;
      meetingLink?: string | null;
      imageUrl?: string | null;
    }>;
  };
}

async function getInstructorDashboard(
  token: string
): Promise<InstructorDashboardResponse> {
  const response = await fetch('https://api.example.com/instructor/dashboard', {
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
}
```

---

## Notes

1. **Token-Based Filtering**: The API automatically extracts the instructor ID and organization IDs from the JWT token. No manual filtering parameters are required.

2. **Multiple Organizations**: If an instructor belongs to multiple organizations, the API aggregates data from all organizations they belong to.

3. **Course Completion**: A course is considered completed if either:
   - The enrollment status is `completed` in the `course_enrollments` table, OR
   - The overall completion status is `completed` in the `course_progress_unified` table

4. **Event Filtering**: Only events where the instructor is the host (`host_id` matches) and the host role is `instructor` are included.

5. **Performance**: The API uses efficient database queries with proper indexing on:
   - `course.instructor_id`
   - `course.organization_id`
   - `events.host_id`
   - `events.host_role`
   - `events.organization_id`
   - `course_enrollments.course_id` and `enrollment_status`
   - `course_progress_unified.course_id` and `overall_completion_status`

6. **Empty Results**: If an instructor has no assigned courses, students, or events, the API returns zero values and empty arrays rather than errors.

---

## Related APIs

- **Admin Dashboard V3**: `/admin/dashboard/v3` - Comprehensive admin dashboard statistics
- **Learner Dashboard**: `/learner/dashboard` - Learner-specific dashboard data
- **Courses API**: `/courses` - Course management endpoints
- **Events API**: `/events` - Event management endpoints

---

## Support

For issues or questions regarding the Instructor Dashboard API, please contact the development team or refer to the main API documentation.

