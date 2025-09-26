# Learner Dashboard API

This API provides comprehensive dashboard functionality for learners, including course progress tracking, activity monitoring, assignment management, and webinar information.

## Overview

The Learner Dashboard API consists of several endpoints that provide different aspects of the learner's learning journey:

- **Resume Course**: Get the current course being studied
- **Overview Stats**: Get statistics about learning progress
- **Activity Hours**: Track and visualize learning activity over time
- **Enrolled Courses**: List all enrolled courses with progress
- **Assignments**: Manage pending and completed assignments
- **Webinars**: View upcoming webinars and registration status

## Base URL

All endpoints are prefixed with `/learner/dashboard`

## Authentication

All endpoints require JWT authentication with learner role permissions.

## Endpoints

### GET `/learner/dashboard`

Get complete dashboard data including all sections.

**Response:**

```json
{
  "resumeCourse": {
    "courseId": "uuid",
    "title": "JavaScript Fundamentals",
    "description": "Learn the basics of JavaScript programming",
    "imageUrl": "https://example.com/image.jpg",
    "progressPercentage": 65,
    "lastAccessed": "2024-01-15T10:30:00Z",
    "instructorName": "John Doe",
    "level": "Beginner",
    "duration": 40
  },
  "overview": {
    "ongoingCourses": 3,
    "certificatesEarned": 2,
    "completedCourses": 5,
    "totalLearningHours": 120.5
  },
  "activityHours": {
    "data": [
      {
        "date": "2024-01-01",
        "hours": 2.5
      },
      {
        "date": "2024-01-02",
        "hours": 3.0
      }
    ],
    "totalHours": 5.5,
    "averageDailyHours": 2.75
  },
  "enrolledCourses": [
    {
      "courseId": "uuid",
      "title": "React Development",
      "imageUrl": "https://example.com/react.jpg",
      "progressPercentage": 45,
      "enrollmentDate": "2024-01-01T00:00:00Z",
      "status": "enrolled",
      "instructorName": "Jane Smith",
      "level": "Intermediate",
      "duration": 60
    }
  ],
  "assignments": [
    {
      "assignmentId": "uuid",
      "title": "Build a Todo App",
      "description": "Create a todo application using React",
      "dueDate": "2024-01-20T23:59:59Z",
      "courseId": "uuid",
      "courseName": "React Development",
      "level": "Intermediate",
      "category": "pending",
      "completionPercentage": 0,
      "status": "pending"
    }
  ],
  "webinars": [
    {
      "webinarId": "uuid",
      "title": "Advanced React Patterns",
      "description": "Learn advanced patterns in React development",
      "scheduledDate": "2024-01-25T15:00:00Z",
      "duration": 60,
      "instructorName": "John Doe",
      "meetingLink": "https://zoom.us/j/123456789",
      "imageUrl": "https://example.com/webinar.jpg",
      "availableSlots": 45,
      "registrationStatus": "registered"
    }
  ]
}
```

### GET `/learner/dashboard/resume-course`

Get the current course being studied (most recently accessed enrolled course).

**Response:**

```json
{
  "courseId": "uuid",
  "title": "JavaScript Fundamentals",
  "description": "Learn the basics of JavaScript programming",
  "imageUrl": "https://example.com/image.jpg",
  "progressPercentage": 65,
  "lastAccessed": "2024-01-15T10:30:00Z",
  "instructorName": "John Doe",
  "level": "Beginner",
  "duration": 40
}
```

### GET `/learner/dashboard/overview`

Get overview statistics including ongoing courses, certificates earned, completed courses, and total learning hours.

**Response:**

```json
{
  "ongoingCourses": 3,
  "certificatesEarned": 2,
  "completedCourses": 5,
  "totalLearningHours": 120.5
}
```

### GET `/learner/dashboard/activity-hours`

Get learner activity hours data with filtering options.

**Query Parameters:**

- `filterBy` (optional): Filter by time period - `month`, `year`, or `custom` (default: `month`)
- `startDate` (optional): Start date for custom filter (YYYY-MM-DD format)
- `endDate` (optional): End date for custom filter (YYYY-MM-DD format)
- `month` (optional): Month (1-12) for month filter
- `year` (optional): Year for month/year filter

**Examples:**

- `/learner/dashboard/activity-hours` - Current month
- `/learner/dashboard/activity-hours?filterBy=year&year=2024` - Full year 2024
- `/learner/dashboard/activity-hours?filterBy=month&month=12&year=2023` - December 2023
- `/learner/dashboard/activity-hours?filterBy=custom&startDate=2024-01-01&endDate=2024-01-31` - Custom range

**Response:**

```json
{
  "data": [
    {
      "date": "2024-01-01",
      "hours": 2.5
    },
    {
      "date": "2024-01-02",
      "hours": 3.0
    }
  ],
  "totalHours": 5.5,
  "averageDailyHours": 2.75
}
```

### GET `/learner/dashboard/enrolled-courses`

Get list of courses the learner is enrolled in.

**Response:**

```json
[
  {
    "courseId": "uuid",
    "title": "React Development",
    "imageUrl": "https://example.com/react.jpg",
    "progressPercentage": 45,
    "enrollmentDate": "2024-01-01T00:00:00Z",
    "status": "enrolled",
    "instructorName": "Jane Smith",
    "level": "Intermediate",
    "duration": 60
  }
]
```

### GET `/learner/dashboard/assignments`

Get list of assignments with filtering options.

**Query Parameters:**

- `status` (optional): Filter by assignment status - `pending`, `completed`, or `all` (default: `all`)
- `courseId` (optional): Filter by course ID
- `sortBy` (optional): Sort by field - `dueDate`, `title`, or `courseName` (default: `dueDate`)
- `sortOrder` (optional): Sort order - `ASC` or `DESC` (default: `ASC`)

**Response:**

```json
[
  {
    "assignmentId": "uuid",
    "title": "Build a Todo App",
    "description": "Create a todo application using React",
    "dueDate": "2024-01-20T23:59:59Z",
    "courseId": "uuid",
    "courseName": "React Development",
    "level": "Intermediate",
    "category": "pending",
    "completionPercentage": 0,
    "status": "pending"
  }
]
```

### GET `/learner/dashboard/webinars`

Get list of upcoming webinars with filtering options.

**Query Parameters:**

- `status` (optional): Filter by webinar status - `upcoming`, `registered`, or `all` (default: `upcoming`)
- `daysAhead` (optional): Number of days to look ahead for upcoming webinars (default: 30)

**Response:**

```json
[
  {
    "webinarId": "uuid",
    "title": "Advanced React Patterns",
    "description": "Learn advanced patterns in React development",
    "scheduledDate": "2024-01-25T15:00:00Z",
    "duration": 60,
    "instructorName": "John Doe",
    "meetingLink": "https://zoom.us/j/123456789",
    "imageUrl": "https://example.com/webinar.jpg",
    "availableSlots": 45,
    "registrationStatus": "registered"
  }
]
```

## Activity Tracking

The system automatically tracks various learner activities to populate the activity hours data:

### Activity Types

- `course_access`: When a learner accesses a course
- `lesson_completion`: When a learner completes a lesson
- `quiz_attempt`: When a learner attempts a quiz
- `assignment_submission`: When a learner submits an assignment
- `resource_download`: When a learner downloads a resource
- `video_watch`: When a learner watches a video
- `discussion_post`: When a learner posts in discussions
- `exam_attempt`: When a learner attempts an exam

### Automatic Tracking

Activities are automatically tracked when learners interact with the system. The duration is estimated based on the type of activity:

- Course access: 5 minutes
- Lesson completion: 15 minutes
- Quiz attempt: 10 minutes
- Assignment submission: 30 minutes
- Resource download: 1 minute
- Video watch: Actual watch time
- Exam attempt: 60 minutes

## Error Responses

### 401 Unauthorized

```json
{
  "statusCode": 401,
  "message": "Unauthorized",
  "error": "Unauthorized"
}
```

### 404 Not Found

```json
{
  "statusCode": 404,
  "message": "User not found",
  "error": "Not Found"
}
```

### 400 Bad Request

```json
{
  "statusCode": 400,
  "message": ["Start date and end date are required for custom filter"],
  "error": "Bad Request"
}
```

## Implementation Notes

1. **Resume Course Logic**: Returns the most recently accessed enrolled course based on the `lastAccessed` field in the course progress table.

2. **Activity Hours Calculation**: Activity hours are calculated from the `learner_activities` table, which tracks all learning activities with their duration.

3. **Progress Calculation**: Course progress is calculated based on completed lessons, assignments, and other course components.

4. **Webinar Integration**: Webinars are a new feature added to support the dashboard requirements. The system includes webinar scheduling, registration, and attendance tracking.

5. **Assignment Status**: Assignment status is determined by checking if there's a submission record and whether it's been graded.

6. **Caching**: Consider implementing caching for frequently accessed data like overview stats to improve performance.

## Database Schema

### New Tables Added

#### webinars

- `webinarId`: UUID primary key
- `title`: Webinar title
- `description`: Webinar description
- `scheduledDate`: When the webinar is scheduled
- `duration`: Duration in minutes
- `instructorId`: Reference to instructor
- `meetingLink`: Link to join the webinar
- `maxCapacity`: Maximum number of attendees
- `currentRegistrations`: Current number of registrations
- `status`: scheduled, live, completed, cancelled
- `imageUrl`: Webinar image
- `metadata`: Additional webinar data

#### webinar_registrations

- `registrationId`: UUID primary key
- `webinarId`: Reference to webinar
- `userId`: Reference to user
- `registrationStatus`: registered, attended, cancelled, no_show
- `attendedAt`: When the user attended
- `registeredAt`: When the user registered

#### learner_activities

- `activityId`: UUID primary key
- `userId`: Reference to user
- `courseId`: Reference to course (optional)
- `activityType`: Type of activity (enum)
- `activityDescription`: Description of the activity
- `durationMinutes`: Duration in minutes
- `metadata`: Additional activity data
- `activityDate`: When the activity occurred

## Migration

Run the following migration to create the new tables:

```bash
npm run migration:run
```

The migration file `1757000000000-CreateLearnerDashboardTables.ts` will create all necessary tables and indexes.

