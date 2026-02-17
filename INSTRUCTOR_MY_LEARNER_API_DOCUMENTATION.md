# Instructor My Learner Dashboard API Documentation

## Overview

This document describes the **Instructor My Learner** API. It returns KPIs for a **specific learner** by passing the learner's `userId`. Data is **only** scoped to the learner: no instructor/coach course filter is applied. Only **user_org** rows with status **"Active"** are considered for the learner's organization; courses in those orgs (or with null org) and the learner's enrollments in them are used. You can filter by **course** and **date range** (e.g. Last 7 days, Current Month, or all).

## Authentication

All endpoints require:

- JWT Bearer token authentication
- Instructor dashboard permission: `dashboard.instructor.view`

## Base URL

```
/instructor
```

---

## API Endpoint

### Get My Learner Dashboard

Returns attendance rate, assessment scores (quizzes and assignments with class comparison), activity tracking (active hours), and **enrolled courses** for a single learner. **enrolledCourses** is the same data as `GET /learner/dashboard/enrolled-courses` for that learner. Data is the learner's own data in courses under the learner's **active** organization (user_org status = "Active" only). No instructor/coach course restriction is applied. Quiz scores come from **scorm_quiz_attempts** (status = completed, score not null). Assignment scores come from **assignment_instance** (submission_status in submitted/graded, score not null). Class averages are computed from the same tables for other learners in the same courses (same courseIds).

**Endpoint:** `GET /instructor/my-learner`

**Query Parameters:**

| Parameter   | Type   | Required | Description                                                                 |
|------------|--------|----------|-----------------------------------------------------------------------------|
| `userId`   | string | Yes      | Learner user ID (the learner whose KPIs you want to view).                 |
| `courseId` | string | No       | Filter all KPIs to a single course. Learner must be enrolled in that course. |
| `dateRange`| string | No       | One of: `all`, `last7Days`, `currentMonth`, `custom`. Default: `currentMonth`. `all` = no date filter (all time). |
| `startDate`| string | No       | ISO date (YYYY-MM-DD). Required when `dateRange=custom`.                    |
| `endDate`  | string | No       | ISO date (YYYY-MM-DD). Required when `dateRange=custom`.                    |

**Request Example:**

```http
GET /instructor/my-learner?userId=a1b2c3d4-e5f6-7890-abcd-ef1234567890&dateRange=currentMonth
Authorization: Bearer <token>
```

All time (no date filter):

```http
GET /instructor/my-learner?userId=a1b2c3d4-e5f6-7890-abcd-ef1234567890&dateRange=all
Authorization: Bearer <token>
```

With course and date range:

```http
GET /instructor/my-learner?userId=a1b2c3d4-e5f6-7890-abcd-ef1234567890&courseId=b2c3d4e5-f6a7-8901-bcde-f12345678901&dateRange=last7Days
Authorization: Bearer <token>
```

Custom date range:

```http
GET /instructor/my-learner?userId=a1b2c3d4-e5f6-7890-abcd-ef1234567890&dateRange=custom&startDate=2026-02-01&endDate=2026-02-28
Authorization: Bearer <token>
```

**Response (example):**

```json
{
  "userId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "dateRange": {
    "start": "2026-02-01",
    "end": "2026-02-28"
  },
  "courseIdFilter": null,
  "attendanceRate": {
    "totalScheduledSessions": 0,
    "attendedSessions": 0,
    "attendanceRatePercentage": 0
  },
  "assessmentScores": {
    "averageQuizScore": 82.5,
    "averageAssignmentScore": 75,
    "classAverageQuizScore": 78.2,
    "classAverageAssignmentScore": 72.1,
    "quizPerformanceVsClass": "above",
    "assignmentPerformanceVsClass": "above",
    "quizzes": [
      { "score": 90, "completedAt": "2026-02-10T14:30:00.000Z", "lastAccessed": "2026-02-10T14:35:00.000Z", "timeSpentHours": 0.167, "lessonSlug": "module-1:lesson-1-1", "courseId": "b2c3d4e5-f6a7-8901-bcde-f12345678901" }
    ],
    "assignments": [
      { "score": 75, "completedAt": "2026-02-12T10:00:00.000Z", "lastAccessed": "2026-02-12T10:15:00.000Z", "timeSpentHours": 0.25, "lessonSlug": "module-1:lesson-1-1", "courseId": "b2c3d4e5-f6a7-8901-bcde-f12345678901" }
    ]
  },
  "activityTracking": {
    "activeHours": 12.5,
    "byCourse": [
      { "courseId": "b2c3d4e5-f6a7-8901-bcde-f12345678901", "courseTitle": "Introduction to TypeScript", "hours": 7.25 },
      { "courseId": "c3d4e5f6-a7b8-9012-cdef-123456789012", "courseTitle": "Advanced React", "hours": 5.25 }
    ]
  },
  "enrolledCourses": [
    {
      "courseId": "b2c3d4e5-f6a7-8901-bcde-f12345678901",
      "title": "Introduction to TypeScript",
      "imageUrl": "https://...",
      "progressPercentage": 65,
      "enrollmentDate": "2026-01-15T00:00:00.000Z",
      "status": "enrolled",
      "instructorName": "Jane Doe",
      "level": "Beginner",
      "duration": 20,
      "modulesCount": 4,
      "lessonsCount": 12
    }
  ]
}
```

---

## Response Fields

### Top-level

- **userId** (string): The learner's user ID.
- **dateRange** (object): Applied date range:
  - **start** (string): Start date (YYYY-MM-DD).
  - **end** (string): End date (YYYY-MM-DD).
- **courseIdFilter** (string | null): The course ID filter if applied; otherwise `null`.

### attendanceRate

- **totalScheduledSessions** (number): Held (completed) sessions in the period. *Currently always `0`.*
- **attendedSessions** (number): Sessions attended. *Currently always `0`.*
- **attendanceRatePercentage** (number): Percentage; currently `0`.

### assessmentScores

- **averageQuizScore** (number | null): Learner's average score (percentage or raw as used) for **completed quizzes** in the filtered courses.
- **averageAssignmentScore** (number | null): Learner's average score for **completed assignments** in the filtered courses.
- **classAverageQuizScore** (number | null): Class average for quizzes (other learners in the same courses, from **scorm_quiz_attempts**).
- **classAverageAssignmentScore** (number | null): Class average for assignments (other learners in the same courses, from **assignment_instance**).
- **quizPerformanceVsClass** (`'above' | 'at' | 'below' | 'no_data'`): How the learner compares to the class on quizzes.
- **assignmentPerformanceVsClass** (`'above' | 'at' | 'below' | 'no_data'`): How the learner compares to the class on assignments.

**quizzes** and **assignments** arrays: each item has score, completedAt, lastAccessed, **timeSpentHours** (number, in hours; **0.0** when null), lessonSlug, courseId. Quizzes from **scorm_quiz_attempts** (status completed); assignments from **assignment_instance** (submitted/graded).
### activityTracking

- **activeHours** (number): Total activity time in **hours**, from **course_progress_unified** only: sum of `total_time_spent` (seconds) / 3600 across the learner’s progress rows for the filtered courses.
- **byCourse** (array, optional): Present when **no** `courseId` filter is applied. Each item has:
  - **courseId** (string)
  - **courseTitle** (string)
  - **hours** (number): that course’s `total_time_spent` (seconds) / 3600 from **course_progress_unified**.

### enrolledCourses

Same payload as **GET /learner/dashboard/enrolled-courses** for this learner. Array of courses the learner is enrolled in. Each item includes:

- **courseId**, **title**, **imageUrl**, **progressPercentage**, **enrollmentDate**, **status**, **instructorName**, **level**, **duration**, **modulesCount**, **lessonsCount**

---

## Data Filtering Rules

1. **Learner’s active organization**  
   Only organizations where the learner has status **"Active"** in `user_org` are used (case-insensitive). If the learner has no active organization, the API returns `400` with a message that the learner has no active organization.

2. **No instructor/coach filter**  
   The API does **not** restrict by instructor/coach courses. It returns all data for the learner in courses they are enrolled in under their active org.

3. **Course filter**  
   If `courseId` is provided, the learner must be enrolled in that course’s/coach’s course. All KPIs are limited to that course.

4. **Date range**  
   - **all**: No date filter — all time (attendance and activity include all records).  
   - **last7Days**: Last 7 days (including today).  
   - **currentMonth**: From the 1st to the last day of the current month.  
   - **custom**: Requires `startDate` and `endDate` (YYYY-MM-DD).  
   Attendance and activity use this range; assessment scores are not restricted by this range (all completed quizzes/assignments in the filtered courses are considered).

---

## Response Status Codes

| Status Code | Description |
|-------------|-------------|
| 200 | Success – My Learner dashboard data returned. |
| 400 | Bad Request – e.g. missing `userId`, or `dateRange=custom` without `startDate`/`endDate`, or learner has no active organization. |
| 401 | Unauthorized – Authentication token missing or invalid. |
| 403 | Forbidden – User does not have `dashboard.instructor.view`, or learner has no enrollments in their active organization. |
| 500 | Internal Server Error – An error occurred while processing the request. |

---

## Notes

- **Attendance**: Currently the API always returns `totalScheduledSessions: 0`, `attendedSessions: 0`, `attendanceRatePercentage: 0`. Attendance tracking will be wired later.
- **Quiz scores**: From **scorm_quiz_attempts** (status = completed, score not null). **Assignment scores**: From **assignment_instance** (submission_status in submitted/graded, score not null).
- **quizzes / assignments arrays**: Each item includes score, completedAt, lastAccessed, **timeSpentHours** (in hours; **0.0** when null). Quizzes: from **scorm_quiz_attempts.time_spent** (minutes → hours); assignments: no duration, so always **0.0**.
- **Class average**: Other learners in the same courses; quiz class average from **scorm_quiz_attempts**, assignment class average from **assignment_instance**.
- **Active hours**: From **course_progress_unified** only: `total_time_spent` (seconds) converted to hours — total and per course. All values in hours.
- **enrolledCourses**: Same data as **GET /learner/dashboard/enrolled-courses** for the given `userId` (learner).

---

## Example Error Responses

**Learner has no enrollments (403):**

```json
{
  "statusCode": 403,
  "message": "Learner has no enrollments in courses under their active organization."
}
```

**Learner has no active organization (400):**

```json
{
  "statusCode": 400,
  "message": "Learner has no active organization. Only user_org rows with status \"Active\" are considered."
}
```

**Invalid custom date range (400):**

```json
{
  "statusCode": 400,
  "message": "startDate and endDate are required when dateRange=custom"
}
```
