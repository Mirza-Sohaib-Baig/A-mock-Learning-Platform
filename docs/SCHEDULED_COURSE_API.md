# Scheduled Instructor-Led Course API Documentation

## Overview

This document describes the API endpoints for managing scheduled instructor-led courses. The system allows administrators to create recurring course schedules with flexible timing and recurrence patterns.

## Features

- **Course Scheduling**: Create instructor-led courses with recurring sessions
- **Flexible Recurrence**: Support for weekly, bi-weekly, and custom recurrence patterns
- **Day Selection**: Choose specific days of the week for sessions
- **Time Management**: Set independent start and end times for each day
- **Registration Windows**: Configure registration start and end dates
- **Session Generation**: Automatically generate individual session instances
- **Validation**: Comprehensive validation for scheduling requirements

## Entities

### ScheduledCourse
- `scheduledCourseId`: Unique identifier
- `courseId`: Reference to the main course
- `courseName`: Display name for the scheduled course
- `instructorId`: Instructor user ID
- `startDate`: Course start date
- `endDate`: Course end date
- `recurrence`: Recurrence pattern (weekly/bi-weekly/custom)
- `daySchedules`: JSON object with day-specific schedules
- `registrationStartDate`: When registration opens
- `registrationEndDate`: When registration closes
- `totalCourseDurationWeeks`: Total course duration
- `isActive`: Whether the schedule is active

### CourseSession
- `sessionId`: Unique identifier
- `scheduledCourseId`: Reference to the scheduled course
- `sessionDate`: Date of the session
- `startTime`: Session start time
- `endTime`: Session end time
- `instructorId`: Instructor for the session
- `status`: Session status (scheduled/in_progress/completed/cancelled)
- `meetingLink`: Optional meeting link
- `meetingId`: Optional meeting ID
- `passcode`: Optional meeting passcode

## API Endpoints

### 1. Create Scheduled Course

**POST** `/scheduled-courses`

Creates a new scheduled instructor-led course with recurring sessions.

**Request Body:**
```json
{
  "courseName": "Advanced JavaScript Course",
  "instructorId": "uuid-here",
  "startDate": "2024-01-15",
  "endDate": "2024-03-15",
  "recurrence": "weekly",
  "daySchedules": {
    "monday": {
      "startTime": "09:00",
      "endTime": "17:00"
    },
    "wednesday": {
      "startTime": "09:00",
      "endTime": "17:00"
    }
  },
  "registrationStartDate": "2024-01-01T09:00:00Z",
  "registrationEndDate": "2024-01-10T17:00:00Z",
  "totalCourseDurationWeeks": 8
}
```

**Response:**
```json
{
  "scheduledCourseId": "uuid-here",
  "courseId": null,
  "courseName": "Advanced JavaScript Course",
  "instructorId": "uuid-here",
  "instructorName": "John Doe",
  "startDate": "2024-01-15",
  "endDate": "2024-03-15",
  "recurrence": "weekly",
  "daySchedules": {
    "monday": {
      "startTime": "09:00",
      "endTime": "17:00"
    },
    "wednesday": {
      "startTime": "09:00",
      "endTime": "17:00"
    }
  },
  "registrationStartDate": "2024-01-01T09:00:00Z",
  "registrationEndDate": "2024-01-10T17:00:00Z",
  "totalCourseDurationWeeks": 8,
  "isActive": true,
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z",
  "sessions": [
    {
      "sessionId": "uuid-here",
      "sessionDate": "2024-01-15",
      "startTime": "09:00",
      "endTime": "17:00",
      "status": "scheduled",
      "meetingLink": null,
      "meetingId": null,
      "passcode": null
    }
  ]
}
```

### 2. Get Scheduled Course

**GET** `/scheduled-courses/{scheduledCourseId}`

Retrieves a specific scheduled course with its sessions.

**Response:** Same as create response

### 3. Get Scheduled Courses by Instructor

**GET** `/scheduled-courses/instructor/{instructorId}`

Retrieves all scheduled courses for a specific instructor.

**Response:**
```json
[
  {
    "scheduledCourseId": "uuid-here",
    "courseName": "Advanced JavaScript Course",
    "instructorId": "uuid-here",
    "instructorName": "John Doe",
    "startDate": "2024-01-15",
    "endDate": "2024-03-15",
    "recurrence": "weekly",
    "daySchedules": { ... },
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:00Z",
    "sessions": [ ... ]
  }
]
```

### 4. Update Scheduled Course

**PUT** `/scheduled-courses/{scheduledCourseId}`

Updates an existing scheduled course. Changes to schedule will regenerate sessions.

**Request Body:** Same as create request (all fields optional)

**Response:** Same as create response

### 5. Delete Scheduled Course

**DELETE** `/scheduled-courses/{scheduledCourseId}`

Deletes a scheduled course and all its sessions.

**Response:** 204 No Content

## Validation Rules

### Required Fields
- `courseName`: Must not be empty
- `instructorId`: Must be a valid UUID
- `startDate`: Must be a valid date
- `endDate`: Must be a valid date
- `recurrence`: Must be one of: weekly, bi-weekly, custom
- `daySchedules`: Must have at least one day selected

### Date Validation
- `endDate` must be after `startDate`
- `registrationEndDate` must be after `registrationStartDate` (if provided)

### Time Validation
- For each selected day, `endTime` must be after `startTime`
- Time format must be "HH:MM" (24-hour format)

### Day Selection
- At least one day must be selected
- Available days: monday, tuesday, wednesday, thursday, friday, saturday, sunday

## Recurrence Patterns

### Weekly
- Sessions occur every week on selected days
- Example: Every Monday and Wednesday

### Bi-Weekly
- Sessions occur every two weeks on selected days
- Example: Every other Monday and Wednesday

### Custom
- Advanced configuration through `customRecurrenceConfig`
- Supports custom intervals and patterns
- Example: Every 3 weeks on specific days

## Session Generation

When a scheduled course is created or updated, the system automatically generates individual session instances based on:

1. **Date Range**: Between start and end dates
2. **Recurrence Pattern**: Weekly, bi-weekly, or custom
3. **Selected Days**: Only generates sessions for selected days
4. **Time Configuration**: Uses day-specific start and end times

## Error Handling

### 400 Bad Request
- Validation errors (missing fields, invalid dates, etc.)
- Invalid time formats
- End time before start time

### 404 Not Found
- Instructor not found
- Scheduled course not found

### 500 Internal Server Error
- Database errors
- System errors

## Example Usage

### Creating a Weekly Course
```bash
curl -X POST /scheduled-courses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "courseName": "Python Programming",
    "instructorId": "instructor-uuid",
    "startDate": "2024-02-01",
    "endDate": "2024-04-01",
    "recurrence": "weekly",
    "daySchedules": {
      "tuesday": {
        "startTime": "10:00",
        "endTime": "12:00"
      },
      "thursday": {
        "startTime": "10:00",
        "endTime": "12:00"
      }
    }
  }'
```

### Creating a Bi-Weekly Course
```bash
curl -X POST /scheduled-courses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "courseName": "Advanced React",
    "instructorId": "instructor-uuid",
    "startDate": "2024-02-01",
    "endDate": "2024-06-01",
    "recurrence": "bi-weekly",
    "daySchedules": {
      "monday": {
        "startTime": "14:00",
        "endTime": "18:00"
      }
    }
  }'
```

## Integration with Course Creation

The scheduled course functionality integrates with the existing course creation system:

1. **Course Type Selection**: When creating a course, users can select "Instructor-led" as the delivery mode
2. **Scheduling Modal**: The frontend can open the scheduling modal when "Instructor-led" is selected
3. **Course Association**: Scheduled courses can be associated with existing courses or created independently
4. **Session Management**: Individual sessions can be managed separately from the main course

## Database Schema

### scheduled_courses table
- `scheduled_course_id` (uuid, primary key)
- `course_id` (uuid, foreign key to course)
- `course_name` (varchar)
- `instructor_id` (uuid, foreign key to user)
- `start_date` (date)
- `end_date` (date)
- `recurrence` (varchar)
- `custom_recurrence_config` (jsonb)
- `day_schedules` (jsonb)
- `registration_start_date` (timestamp)
- `registration_end_date` (timestamp)
- `total_course_duration_weeks` (integer)
- `is_active` (boolean)
- `created_at` (timestamp)
- `updated_at` (timestamp)

### course_sessions table
- `session_id` (uuid, primary key)
- `scheduled_course_id` (uuid, foreign key to scheduled_courses)
- `session_date` (date)
- `start_time` (time)
- `end_time` (time)
- `instructor_id` (uuid, foreign key to user)
- `status` (varchar)
- `meeting_link` (varchar)
- `meeting_id` (varchar)
- `passcode` (varchar)
- `notes` (text)
- `metadata` (jsonb)
- `created_at` (timestamp)
- `updated_at` (timestamp)

## Security Considerations

- All endpoints require JWT authentication
- Users can only access their own scheduled courses
- Instructors can only manage their own courses
- Admin users have full access to all scheduled courses
- Input validation prevents SQL injection and other attacks
- Date/time validation prevents invalid scheduling
