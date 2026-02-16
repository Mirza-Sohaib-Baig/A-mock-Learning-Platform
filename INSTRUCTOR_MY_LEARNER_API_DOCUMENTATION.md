# Instructor My Learner Dashboard API Documentation

## Overview

This document describes the **Instructor My Learner** API. It allows instructors (or coaches) to view KPIs for a **specific learner** by passing the learner's `userId`. Data is scoped to the **learner's active organization(s)** and can be filtered by **course** and **date range** (e.g. Last 7 days, Current Month).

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

Returns attendance rate, assessment scores (quizzes and assignments with class comparison), and activity tracking (active hours) for a single learner. The learner must be enrolled in at least one course where the current user is instructor or coach. Data is filtered by the learner's **active organization** only.

**Endpoint:** `GET /instructor/my-learner`

**Query Parameters:**

| Parameter   | Type   | Required | Description                                                                 |
|------------|--------|----------|-----------------------------------------------------------------------------|
| `userId`   | string | Yes      | Learner user ID (the learner whose KPIs you want to view).                 |
| `courseId` | string | No       | Filter all KPIs to a single course. Learner must be enrolled in that course. |
| `dateRange`| string | No       | One of: `last7Days`, `currentMonth`, `custom`. Default: `currentMonth`.    |
| `startDate`| string | No       | ISO date (YYYY-MM-DD). Required when `dateRange=custom`.                    |
| `endDate`  | string | No       | ISO date (YYYY-MM-DD). Required when `dateRange=custom`.                    |

**Request Example:**

```http
GET /instructor/my-learner?userId=a1b2c3d4-e5f6-7890-abcd-ef1234567890&dateRange=currentMonth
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
    "totalScheduledSessions": 8,
    "attendedSessions": 0,
    "attendanceRatePercentage": 0
  },
  "assessmentScores": {
    "averageQuizScore": 82.5,
    "averageAssignmentScore": 75,
    "classAverageQuizScore": 78.2,
    "classAverageAssignmentScore": 72.1,
    "quizPerformanceVsClass": "above",
    "assignmentPerformanceVsClass": "above"
  },
  "activityTracking": {
    "activeHours": 12.5,
    "byCourse": [
      { "courseId": "b2c3d4e5-f6a7-8901-bcde-f12345678901", "courseTitle": "Introduction to TypeScript", "hours": 7.25 },
      { "courseId": "c3d4e5f6-a7b8-9012-cdef-123456789012", "courseTitle": "Advanced React", "hours": 5.25 }
    ]
  }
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

- **totalScheduledSessions** (number): Total number of **held** (completed) sessions in the selected period for courses the learner is enrolled in (via scheduled courses).
- **attendedSessions** (number): Number of those sessions **attended** by the learner. *Currently always `0` until a session-attendance feature is implemented.*
- **attendanceRatePercentage** (number): `(attendedSessions / totalScheduledSessions) * 100`, or `0` if no sessions.

### assessmentScores

- **averageQuizScore** (number | null): Learner's average score (percentage or raw as used) for **completed quizzes** in the filtered courses.
- **averageAssignmentScore** (number | null): Learner's average score for **completed assignments** in the filtered courses.
- **classAverageQuizScore** (number | null): Class/course average for quizzes (other learners in the same exams/courses).
- **classAverageAssignmentScore** (number | null): Class/course average for assignments.
- **quizPerformanceVsClass** (`'above' | 'at' | 'below' | 'no_data'`): How the learner compares to the class on quizzes.
- **assignmentPerformanceVsClass** (`'above' | 'at' | 'below' | 'no_data'`): How the learner compares to the class on assignments.

Quizzes and assignments are identified by the exam entity’s `examSubtype` (e.g. `quiz`, `assignment`). Only submitted/graded instances with a score or percentage are included.

### activityTracking

- **activeHours** (number): Total **active hours** in the selected date range: cumulative time the learner spent in classroom/course modules (from learner activity records), in hours.
- **byCourse** (array, optional): Present when **no** `courseId` filter is applied. Each item has:
  - **courseId** (string)
  - **courseTitle** (string)
  - **hours** (number)

---

## Data Filtering Rules

1. **Learner’s active organization**  
   Only organizations where the learner has an **active** (or null) status in `user_org` are used. If the learner has no active organization, the API returns `400` with a message that the learner has no active organization.

2. **Instructor/coach access**  
   The learner must be enrolled in at least one course where the current user is **instructor** or **coach**. Otherwise the API returns `403`.

3. **Course filter**  
   If `courseId` is provided, the learner must be enrolled in that course and it must be one of the instructor’s/coach’s courses. All KPIs are then limited to that course.

4. **Date range**  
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
| 403 | Forbidden – User does not have `dashboard.instructor.view`, or learner is not in any of your courses. |
| 500 | Internal Server Error – An error occurred while processing the request. |

---

## Notes

- **Attendance**: `attendedSessions` is currently always `0`. Once a session-attendance tracking feature exists, this field and `attendanceRatePercentage` will reflect actual attendance.
- **Class average**: Computed from other learners who have attempted the same exams (same `examId`) in the same courses.
- **Active hours**: Sourced from the learner activity table (e.g. course access, video watch) within the selected date range, summed and converted to hours.

---

## Example Error Responses

**Learner not in your courses (403):**

```json
{
  "statusCode": 403,
  "message": "Learner is not enrolled in any of your courses, or learner has no active organization"
}
```

**Learner has no active organization (400):**

```json
{
  "statusCode": 400,
  "message": "Learner has no active organization."
}
```

**Invalid custom date range (400):**

```json
{
  "statusCode": 400,
  "message": "startDate and endDate are required when dateRange=custom"
}
```
