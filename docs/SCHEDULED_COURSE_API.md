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
- **Bi-Weekly Recurrence**: Exactly 2 days must be selected (validation enforced)
- Available days: monday, tuesday, wednesday, thursday, friday, saturday, sunday

## Recurrence Patterns

### Weekly
- Sessions occur every week on selected days
- **IMPORTANT**: At least one day must be selected in `daySchedules` (backend validation enforced)
- Example: Every Monday and Wednesday
- **Frontend Fields Required:**
  - Course Name
  - Instructor
  - Start Date (Main Course Dates)
  - End Date (Main Course Dates)
  - Weekly Duration Start Date (maps to `startDate`)
  - Weekly Duration End Date (maps to `endDate`)
  - **Day Selection**: At least one day must be selected with start/end times (required in `daySchedules`)
  - Registration Start Date & Time (maps to `registrationStartDate`)
  - Registration End Date & Time (maps to `registrationEndDate`)
  - Total Course Duration (In weeks) (maps to `totalCourseDurationWeeks`)
- **Note**: For weekly recurrence, the "Weekly Duration" dates are the same as the main course start/end dates
- **Backend Format**: Must include at least one day in `daySchedules` with `startTime` and `endTime`

### Bi-Weekly
- Sessions occur every two weeks on selected days
- **IMPORTANT**: Exactly 2 days must be selected (backend validation enforced)
- Example: Every other Monday and Wednesday
- **Frontend Fields Required:**
  - Course Name
  - Instructor
  - Start Date (Main Course Dates)
  - End Date (Main Course Dates)
  - "Bi-Weekly On" section with day checkboxes (exactly 2 must be selected)
  - Start Time (single time field - applies to both selected days)
  - End Time (single time field - applies to both selected days)
  - Registration Start Date & Time (maps to `registrationStartDate`)
  - Registration End Date & Time (maps to `registrationEndDate`)
  - Total Course Duration (In weeks) (maps to `totalCourseDurationWeeks`)
- **Backend Format**: When sending to API, use the same `startTime` and `endTime` for both selected days in `daySchedules`
- **Validation**: Backend will reject if more or less than 2 days are selected

### Custom
- Advanced configuration through `customRecurrenceConfig`
- Supports custom intervals and patterns
- Example: Every 3 weeks on specific days
- **Frontend Fields Required:**
  - Course Name
  - Instructor
  - Start Date (Main Course Dates)
  - End Date (Main Course Dates)
  - "Days of the Week" section with:
    - Checkbox for each day (Mon, Tue, Wed, Thu, Fri, Sat, Sun)
    - Individual Start Time field for each selected day
    - Individual End Time field for each selected day
  - Registration Start Date & Time (maps to `registrationStartDate`)
  - Registration End Date & Time (maps to `registrationEndDate`)
  - Total Course Duration (In weeks) (maps to `totalCourseDurationWeeks`)
- **Backend Format**: Each selected day in `daySchedules` can have different start/end times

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
- **Bi-weekly recurrence with more or less than 2 days selected** (error message: "Bi-weekly recurrence requires exactly 2 days to be selected")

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
    },
    "registrationStartDate": "2024-01-15T09:00:00Z",
    "registrationEndDate": "2024-01-25T17:00:00Z",
    "totalCourseDurationWeeks": 8
  }'
```
**Important**: `daySchedules` is **REQUIRED** for weekly recurrence. You must include at least one day with `startTime` and `endTime`. The `daySchedules` object cannot be empty `{}`.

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
      },
      "wednesday": {
        "startTime": "14:00",
        "endTime": "18:00"
      }
    },
    "registrationStartDate": "2024-01-15T09:00:00Z",
    "registrationEndDate": "2024-01-25T17:00:00Z",
    "totalCourseDurationWeeks": 12
  }'
```
**Note**: Bi-weekly requires exactly 2 days. Both days can have the same start/end times (as shown) or different times.

### Creating a Custom Recurrence Course
```bash
curl -X POST /scheduled-courses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "courseName": "Custom Schedule Course",
    "instructorId": "instructor-uuid",
    "startDate": "2024-02-01",
    "endDate": "2024-06-01",
    "recurrence": "custom",
    "daySchedules": {
      "monday": {
        "startTime": "09:00",
        "endTime": "11:00"
      },
      "wednesday": {
        "startTime": "14:00",
        "endTime": "16:00"
      },
      "friday": {
        "startTime": "10:00",
        "endTime": "12:00"
      }
    },
    "customRecurrenceConfig": {
      "interval": 2
    },
    "registrationStartDate": "2024-01-15T09:00:00Z",
    "registrationEndDate": "2024-01-25T17:00:00Z",
    "totalCourseDurationWeeks": 16
  }'
```

## Frontend Implementation Guide

### Form Field Requirements by Recurrence Type

#### Weekly Recurrence
**Visible Fields:**
1. Course Name (text input)
2. Instructor (text input / dropdown)
3. Start Date (date picker) - Main Course Dates section
4. End Date (date picker) - Main Course Dates section
5. Weekly Duration Start Date (date picker) - Weekly Duration section
6. Weekly Duration End Date (date picker) - Weekly Duration section
7. **Day Selection Section** (REQUIRED):
   - Day checkboxes (Mon, Tue, Wed, Thu, Fri, Sat, Sun) - at least one must be selected
   - Start Time (time picker) - can be same for all selected days or individual per day
   - End Time (time picker) - can be same for all selected days or individual per day
8. Registration Start Date & Time (datetime picker)
9. Registration End Date & Time (datetime picker)
10. Total Course Duration (In weeks) (number input)

**API Mapping:**
- Weekly Duration dates map to `startDate` and `endDate`
- Selected days with their times map to `daySchedules` object
- Example: If Mon, Wed selected with 09:00-17:00:
  ```json
  "daySchedules": {
    "monday": { "startTime": "09:00", "endTime": "17:00" },
    "wednesday": { "startTime": "09:00", "endTime": "17:00" }
  }
  ```
- All other fields map directly to their respective API fields

#### Bi-Weekly Recurrence
**Visible Fields:**
1. Course Name (text input)
2. Instructor (text input / dropdown)
3. Start Date (date picker) - Main Course Dates section
4. End Date (date picker) - Main Course Dates section
5. "Bi-Weekly On" section with day checkboxes (Mon, Tue, Wed, Thu, Fri, Sat, Sun)
   - **Validation**: Exactly 2 days must be selected (enforce in frontend before submission)
   - **UI Hint**: Show error if user tries to select more than 2 days
6. Start Time (time picker) - Single field that applies to both selected days
7. End Time (time picker) - Single field that applies to both selected days
8. Registration Start Date & Time (datetime picker)
9. Registration End Date & Time (datetime picker)
10. Total Course Duration (In weeks) (number input)

**Hidden/Not Shown:**
- Individual day time fields (use single Start/End Time for both days)
- Weekly Duration section

**API Mapping:**
- Selected 2 days go into `daySchedules` with the same `startTime` and `endTime` for both
- Example: If Mon and Wed selected with 14:00-18:00, send:
  ```json
  "daySchedules": {
    "monday": { "startTime": "14:00", "endTime": "18:00" },
    "wednesday": { "startTime": "14:00", "endTime": "18:00" }
  }
  ```

#### Custom Recurrence
**Visible Fields:**
1. Course Name (text input)
2. Instructor (text input / dropdown)
3. Start Date (date picker) - Main Course Dates section
4. End Date (date picker) - Main Course Dates section
5. "Days of the Week" section with:
   - Checkbox for each day (Mon, Tue, Wed, Thu, Fri, Sat, Sun)
   - For each checked day, show:
     - Start Time (time picker)
     - End Time (time picker)
6. Registration Start Date & Time (datetime picker)
7. Registration End Date & Time (datetime picker)
8. Total Course Duration (In weeks) (number input)

**Hidden/Not Shown:**
- Weekly Duration section
- Single Start/End Time fields
- "Bi-Weekly On" section

**API Mapping:**
- Each selected day in `daySchedules` can have different times
- Only include days that are checked in the `daySchedules` object

### Frontend Validation Rules

1. **Weekly Day Selection:**
   - Must select at least 1 day
   - Show error message if no days selected: "Weekly recurrence requires at least one day to be selected"
   - Can select multiple days with same or different times

2. **Bi-Weekly Day Selection:**
   - Must select exactly 2 days
   - Show error message if user tries to select a third day: "Bi-weekly recurrence allows only 2 days"
   - Disable other checkboxes once 2 are selected (or allow deselecting to select different days)

2. **Time Format:**
   - Convert frontend time format (e.g., "09:00 AM") to API format ("09:00" - 24-hour format)
   - Ensure end time is after start time for each day

3. **Date Format:**
   - Dates: Send as "YYYY-MM-DD" (e.g., "2024-01-15")
   - DateTimes: Send as ISO 8601 format (e.g., "2024-01-01T09:00:00Z")

4. **Required Fields:**
   - All recurrence types: courseName, instructorId, startDate, endDate
   - Bi-Weekly: Must have exactly 2 days selected
   - Custom: Must have at least 1 day selected
   - Weekly: No day selection required (handled differently)

### Error Handling

**Backend Error Responses:**
```json
{
  "statusCode": 400,
  "message": "Bi-weekly recurrence requires exactly 2 days to be selected",
  "error": "Bad Request"
}
```

**Frontend Error Handling:**
- Display backend error messages to users
- Validate bi-weekly day selection before API call
- Show field-level validation errors
- Highlight invalid fields

### UI/UX Recommendations

1. **Recurrence Type Selection:**
   - Use toggle buttons or radio buttons for recurrence type
   - Show/hide relevant fields based on selected recurrence type
   - Clear form sections when switching recurrence types

2. **Bi-Weekly Day Selection:**
   - Show visual indicator when 2 days are selected
   - Disable remaining checkboxes (or show warning) when 2 are selected
   - Allow deselecting to choose different days

3. **Custom Day Selection:**
   - Show time fields inline with each day checkbox
   - Only show time fields for checked days
   - Allow different times for each day

4. **Form Layout:**
   - Group related fields in sections
   - Use clear labels and placeholders
   - Show validation errors inline
   - Provide helpful hints/instructions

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
