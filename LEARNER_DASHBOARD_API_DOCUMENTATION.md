# Learner Dashboard API Documentation

## Overview

This document describes the Learner Dashboard APIs that provide learner-specific dashboard data and metrics. All data is automatically scoped to the **authenticated learner** (the API reads `userId` from the JWT).

## Authentication

All endpoints require:
- JWT Bearer token authentication
- Learner dashboard permission: `dashboard.learner.view`

## Base URL

```
/learner/dashboard
```

---

## API Endpoints

### 1) Get Complete Learner Dashboard

Returns the full learner dashboard payload (resume course, overview, activity hours, enrolled courses, assignments).

**Endpoint:** `GET /learner/dashboard`

**Request Example:**

```http
GET /learner/dashboard
Authorization: Bearer <token>
```

**Response (example):**

```json
{
  "resumeCourse": null,
  "overview": {
    "ongoingCourses": 2,
    "certificatesEarned": 0,
    "completedCourses": 1,
    "totalLearningHours": 5.25
  },
  "activityHours": {
    "data": [
      { "date": "2026-02-01", "hours": 0.5 },
      { "date": "2026-02-03", "hours": 1.25 }
    ],
    "totalHours": 1.75,
    "averageDailyHours": 0.06
  },
  "enrolledCourses": [],
  "assignments": [],
  "webinars": []
}
```

---

### 2) Get Learner Dashboard Metrics (Top Cards)

This is the **single API** for the metrics you requested:
- **OngoingEnrolledCourses**
- **ActiveEnrolledCourses**
- **CertificateEarned**
- **Completed Courses**
- **Recent Activity (in hrs)** (last 7 days; uses `total_time_spent` + `last_accessed`)
- **Recent Activity Trend** (daily buckets for bar chart)
- **Time Spent By Course** (per-course hours for bar chart UI)
- **Time Spent (in hrs)** (all-time + daily/weekly/monthly breakdowns)

**Endpoint:** `GET /learner/dashboard/metrics`

**Request Example:**

```http
GET /learner/dashboard/metrics
Authorization: Bearer <token>
```

**Response (example):**

```json
{
  "ongoingEnrolledCourses": 6,
  "activeEnrolledCourses": 3,
  "certificatesEarned": 3,
  "completedCourses": 3,
  "recentActivityHours": 1.25,
  "recentActivityTrend": {
    "range": "last7Days",
    "data": [
      { "date": "2026-02-06", "hours": 0 },
      { "date": "2026-02-07", "hours": 0.25 },
      { "date": "2026-02-08", "hours": 0 },
      { "date": "2026-02-09", "hours": 0.5 },
      { "date": "2026-02-10", "hours": 0 },
      { "date": "2026-02-11", "hours": 0.25 },
      { "date": "2026-02-12", "hours": 0 }
    ],
    "totalHours": 1.25
  },
  "timeSpentByCourse": [
    { "courseId": "550e8400-e29b-41d4-a716-446655440000", "courseTitle": "Introduction to TypeScript", "hours": 5.25, "status": "complete", "courseDurationMinutes": 300, "courseDurationHours": 5 },
    { "courseId": "660e8400-e29b-41d4-a716-446655440001", "courseTitle": "Advanced React", "hours": 3.5, "status": "in_progress", "courseDurationMinutes": 210, "courseDurationHours": 3.5 }
  ],
  "timeSpent": {
    "totalHours": 42.75,
    "daily": 10.5,
    "weekly": 25.75,
    "monthly": 80.25
  }
}
```

#### Metric definitions / filters

- **ongoingEnrolledCourses**
  - Total enrollments for the learner where `enrollmentStatus` is **`enrolled` or `completed`**
  - Excludes withdrawn/canceled equivalents: **`dropped`** and **`suspended`**
- **activeEnrolledCourses**
  - Only `enrollmentStatus = enrolled`
  - Excludes `completed`, `dropped`, `suspended`
- **completedCourses**
  - `enrollmentStatus = completed`
- **certificatesEarned**
  - **Currently derived as 1 certificate per completed course**
  - Note: there is no dedicated certificate table/entity in the current codebase, so this is the best-available mapping
- **recentActivityHours**
  - Sum of **`total_time_spent`** (converted to hours) for courses whose **`last_accessed`** is within the last **7 days**
  - Source: `course_progress_unified.total_time_spent` + `course_progress_unified.last_accessed`
- **recentActivityTrend**
  - Bar-chart ready daily buckets for the **last 7 days** (UTC `YYYY-MM-DD`), from lesson-level activity
  - `totalHours` is the sum of the `data[].hours` buckets (may differ from `recentActivityHours` which is course-level)
- **timeSpentByCourse**
  - Per-course time spent (hours) from **`total_time_spent`**, for bar chart UI
  - Each item: `courseId`, `courseTitle`, `hours`, `status`, `courseDurationMinutes`, `courseDurationHours`
  - **courseDurationMinutes** / **courseDurationHours**: course ki jo duration likhi hai (from `course.duration`, stored in minutes)
  - When **`overall_progress_percentage`** is 100% or course is completed: **`status`** is `"complete"`, and **`hours`** shows full hours (max of time spent and `estimated_total_time` when available)
  - `status`: `"complete"` | `"in_progress"` | `"not_started"`
- **timeSpent**
  - `totalHours`: all-time total (sum of `course_progress_unified.totalTimeSpent` in seconds across courses), converted to hours
  - `daily`: default last **30 days**
  - `weekly`: default last **12 weeks**
  - `monthly`: default last **12 months**

---

### 3) Get Resume Course

Returns the most recently accessed **currently enrolled** course (not completed).

**Endpoint:** `GET /learner/dashboard/resume-course`

```http
GET /learner/dashboard/resume-course
Authorization: Bearer <token>
```

---

### 4) Get Overview

Returns overview stats (ongoing courses, completed courses, certificates earned, total learning hours).

**Endpoint:** `GET /learner/dashboard/overview`

```http
GET /learner/dashboard/overview
Authorization: Bearer <token>
```

---

### 5) Get Activity Hours

Returns activity hours chart data (based on `learner_activities`) with filters.

**Endpoint:** `GET /learner/dashboard/activity-hours`

**Query Parameters:**

| Parameter | Type | Required | Description |
|----------|------|----------|-------------|
| `filterBy` | `month` \| `year` \| `custom` | No | Default: `month` |
| `month` | number | No | Month (1-12) |
| `year` | number | No | Year |
| `startDate` | string | No | Custom range start (`YYYY-MM-DD`) |
| `endDate` | string | No | Custom range end (`YYYY-MM-DD`) |

**Request Example:**

```http
GET /learner/dashboard/activity-hours?filterBy=month&month=2&year=2026
Authorization: Bearer <token>
```

---

### 6) Get Enrolled Courses

Returns learner enrollments (currently includes `enrolled` and `completed`).

**Endpoint:** `GET /learner/dashboard/enrolled-courses`

```http
GET /learner/dashboard/enrolled-courses
Authorization: Bearer <token>
```

---

### 7) Track Time Spent (Frontend polling)

Frontend can call this endpoint periodically (e.g., every 30 seconds) to store learning time.

**Endpoint:** `POST /learner/dashboard/track-time`

```http
POST /learner/dashboard/track-time
Authorization: Bearer <token>
Content-Type: application/json

{
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "timeSpent": 30,
  "timestamp": "2026-02-11T10:30:00Z"
}
```

---

## Notes for Frontend

- All endpoints are **scoped to the logged-in learner** (no `userId` param required).
- For your dashboard cards, prefer **`GET /learner/dashboard/metrics`**.


