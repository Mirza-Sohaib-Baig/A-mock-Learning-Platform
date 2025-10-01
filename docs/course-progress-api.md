# Course Progress Tracking API

## Overview

This API provides detailed progress tracking information for courses, including module and lesson completion status.

## Endpoint

### Get Course Progress

**Endpoint:** `GET /api/courses/:id/progress`

**Description:** Retrieve detailed progress information including total lessons, modules, and their completion status for the authenticated user.

**Authentication:** Required (Bearer Token)

**Path Parameters:**

- `id`: Course UUID

**Response:** `200 OK`

```typescript
{
  success: boolean;
  message: string;
  data: {
    courseId: string;
    userId: string;
    courseTitle: string;
    overallCompletionStatus: 'not_started' | 'in_progress' | 'completed' | 'failed';
    overallProgressPercentage: number; // 0-100
    totalModules: number;
    totalLessons: number;
    completedModules: number;
    completedLessons: number;
    inProgressLessons: number;
    notStartedLessons: number;
    totalTimeSpent: number; // seconds
    estimatedTotalTime?: number; // seconds
    firstAccessed?: Date;
    lastAccessed?: Date;
    completedAt?: Date;
    modules: [
      {
        moduleSlug: string;
        moduleTitle: string;
        completionStatus: 'not_started' | 'in_progress' | 'completed' | 'failed';
        progressPercentage: number; // 0-100
        totalLessons: number;
        completedLessons: number;
        inProgressLessons: number;
        notStartedLessons: number;
        timeSpent: number; // seconds
        lessons: [
          {
            lessonSlug: string;
            lessonTitle: string;
            moduleSlug: string;
            completionStatus: 'not_started' | 'in_progress' | 'completed' | 'failed';
            progressPercentage: number; // 0-100
            timeSpent: number; // seconds
            firstAccessed?: Date;
            lastAccessed?: Date;
            completedAt?: Date;
            score?: number;
            passed?: boolean;
          }
        ];
      }
    ];
  }
}
```

**Error Responses:**

- `401 Unauthorized`: User not authenticated
- `404 Not Found`: Course not found or user not enrolled in course
- `500 Internal Server Error`: Server error

## Example Usage

### JavaScript/TypeScript

```javascript
const getCourseProgress = async (courseId, token) => {
  try {
    const response = await fetch(`/api/courses/${courseId}/progress`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const progressData = await response.json();
    return progressData;
  } catch (error) {
    console.error('Error fetching course progress:', error);
    throw error;
  }
};

// Usage
const courseId = '05ecbb91-29a1-4121-89ad-45980ccef92f';
const token = 'your-jwt-token';

getCourseProgress(courseId, token)
  .then((progress) => {
    console.log('Course Progress:', progress);
    console.log(
      `Overall Progress: ${progress.data.overallProgressPercentage}%`,
    );
    console.log(
      `Completed Lessons: ${progress.data.completedLessons}/${progress.data.totalLessons}`,
    );
    console.log(
      `Completed Modules: ${progress.data.completedModules}/${progress.data.totalModules}`,
    );
  })
  .catch((error) => {
    console.error('Failed to get progress:', error);
  });
```

### cURL Example

```bash
curl -X GET 'http://localhost:4000/api/courses/05ecbb91-29a1-4121-89ad-45980ccef92f/progress' \
  -H 'Accept: application/json' \
  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' \
  -H 'Content-Type: application/json'
```

## Response Fields Explanation

### Course Level

- **overallCompletionStatus**: Overall completion status of the course
- **overallProgressPercentage**: Percentage of course completion (0-100) - Calculated as: (completedLessons / totalLessons) × 100
- **totalModules/totalLessons**: Total count of modules and lessons in the course
- **completedModules/completedLessons**: Count of completed modules and lessons
- **inProgressLessons**: Count of lessons currently in progress
- **notStartedLessons**: Count of lessons not yet started
- **totalTimeSpent**: Total time spent on the course in seconds

### Module Level

- **completionStatus**: Module completion status
- **progressPercentage**: Module progress percentage
- **lessons**: Array of lesson progress details within the module

### Lesson Level

- **completionStatus**: Individual lesson completion status
- **progressPercentage**: Lesson progress percentage (0-100)
- **timeSpent**: Time spent on the lesson in seconds
- **score**: Score achieved (if applicable)
- **passed**: Whether the lesson was passed (if applicable)

## Integration Notes

1. **Authentication Required**: This endpoint requires a valid JWT token in the Authorization header.

2. **Enrollment Check**: The API verifies that the user is enrolled in the course before returning progress data.

3. **Initial State**: If a user hasn't started the course yet, the API returns a structure with all lessons marked as 'not_started' with 0% progress.

4. **Real-time Data**: The progress data reflects the current state stored in the unified progress tracking system.

5. **Time Tracking**: All time values are in seconds and represent actual time spent on content.

This API is perfect for building progress dashboards, completion tracking, and learning analytics in your frontend application.

## Mock Response Examples

To help with frontend development and testing, here are comprehensive mock responses showing different progress states:

### 1. In-Progress Course (Partial Completion)

**File:** `course-progress-api-mock-response.json`

Shows a user who has:

- Completed 1 full module (HTML & CSS Fundamentals)
- Partially completed another module (JavaScript Programming)
- Not started remaining modules
- Overall progress: 45.5%

### 2. New User (Just Enrolled)

**File:** `course-progress-api-mock-response-new-user.json`

Shows a user who has:

- Just enrolled in the course
- No progress on any lessons
- All modules and lessons marked as "not_started"
- Overall progress: 0%

### 3. Completed Course

**File:** `course-progress-api-mock-response-completed.json`

Shows a user who has:

- Completed all modules and lessons
- Scores and completion dates for all lessons
- Overall progress: 100%
- Course completion date set

These mock responses demonstrate:

- Different completion statuses (`not_started`, `in_progress`, `completed`)
- Time tracking (in seconds)
- Score tracking and pass/fail status
- Timestamp tracking (first accessed, last accessed, completed at)
- Hierarchical progress (course → module → lesson)

Use these examples to:

- Design your frontend UI components
- Test different progress states
- Understand the data structure
- Build progress visualization components
