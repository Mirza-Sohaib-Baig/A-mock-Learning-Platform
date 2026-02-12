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
- **Recent Activity (in hrs)** (last 24 hours)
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
  - Sum of `learner_activities.durationMinutes` for the last **24 hours**, converted to hours
- **timeSpent**
  - `totalHours`: all-time total (sum of `learner_activities.durationMinutes`), converted to hours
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


