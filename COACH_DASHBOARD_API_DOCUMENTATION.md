# Coach Dashboard API Documentation

## Overview

This document describes the Coach Dashboard API that provides comprehensive statistics and data for coach users. The API automatically extracts the coach ID and organization ID from the authentication token and provides metrics about assigned students, unique students coached, and flagged students.

## Authentication

All endpoints require:
- JWT Bearer token authentication
- Coach role access with `dashboard.coach.view` permission

## Base URL

```
/coach
```

---

## API Endpoints

### 1. Get Coach Dashboard Data

Retrieve comprehensive dashboard statistics including assigned students, unique students coached, and flagged students. The API automatically filters data based on the coach ID and organization ID from the authentication token.

**Endpoint:** `GET /coach/dashboard`

**Request Example:**

```http
GET /coach/dashboard
Authorization: Bearer <token>
```

**Response Structure:**

```json
{
  "assignedStudents": {
    "total": 45
  },
  "uniqueStudentsCoached": {
    "total": 12
  },
  "flaggedStudents": {
    "count": {
      "total": 15,
      "open": 5,
      "inProgress": 3,
      "resolved": 4,
      "closed": 3
    }
  }
}
```

---

## Response Fields

### assignedStudents

- **total** (number): Total number of unique students enrolled in courses assigned to the coach. This count includes all students who are enrolled in courses where the coach is assigned through `course_coach_assignments`.

### uniqueStudentsCoached

- **total** (number): Total number of unique learners flagged by the coach. This count represents distinct learners who have been assigned to the coach through case management (where `assignedTo` matches the coach's user ID).

### flaggedStudents

- **count** (object): Count management of learners flagged by the coach, broken down by case status:
  - **total** (number): Total number of cases assigned to the coach
  - **open** (number): Number of cases with status `open`
  - **inProgress** (number): Number of cases with status `in_progress`
  - **resolved** (number): Number of cases with status `resolved`
  - **closed** (number): Number of cases with status `closed`

---

## Response Status Codes

| Status Code | Description |
|-------------|-------------|
| 200 | Success - Dashboard data retrieved successfully |
| 401 | Unauthorized - Authentication token is missing or invalid |
| 403 | Forbidden - User does not have `dashboard.coach.view` permission |
| 500 | Internal Server Error - An error occurred while processing the request |

---

## Example Responses

### Success Response (200 OK)

```json
{
  "assignedStudents": {
    "total": 45
  },
  "uniqueStudentsCoached": {
    "total": 12
  },
  "flaggedStudents": {
    "count": {
      "total": 15,
      "open": 5,
      "inProgress": 3,
      "resolved": 4,
      "closed": 3
    }
  }
}
```

### Error Response (403 Forbidden)

```json
{
  "statusCode": 403,
  "message": "Insufficient permissions - dashboard.coach.view permission required",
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

1. **Coach ID**: Extracted from the JWT token (`req.user.userId`)
   - Only courses where the coach is assigned (through `course_coach_assignments`) are included
   - Only cases where `assignedTo` matches the coach's user ID are included

2. **Organization ID**: Extracted from the JWT token (`req.user.userOrganizations`)
   - Only data from organizations the coach belongs to is included
   - If the coach belongs to multiple organizations, data from all organizations is aggregated

---

## Business Logic

### Assigned Students Calculation

The `assignedStudents` metric counts unique students enrolled in courses assigned to the coach. The calculation:

1. Finds all courses where the coach is assigned through `course_coach_assignments` table (where `coachId` matches the coach's user ID)
2. Filters courses by the coach's organization IDs
3. Identifies all unique students enrolled in these courses (from `course_enrollments` table)
4. Returns the total count of unique student user IDs

### Unique Students Coached Calculation

The `uniqueStudentsCoached` metric counts unique learners who have been flagged and assigned to the coach. The calculation:

1. Queries the `case` table where `assignedTo` matches the coach's user ID
2. Filters by the coach's organization IDs
3. Counts distinct `learnerId` values
4. Returns the total count of unique learners

### Flagged Students Calculation

The `flaggedStudents` metric provides count management of learners flagged by the coach, broken down by case status. The calculation:

1. Queries the `case` table where `assignedTo` matches the coach's user ID
2. Filters by the coach's organization IDs
3. Groups cases by status (`open`, `in_progress`, `resolved`, `closed`)
4. Returns:
   - Total count of all cases
   - Count of cases in each status category

---

## Usage Examples

### cURL Example

```bash
curl -X GET "https://api.example.com/coach/dashboard" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json"
```

### JavaScript (Fetch) Example

```javascript
const response = await fetch('https://api.example.com/coach/dashboard', {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${jwtToken}`,
    'Content-Type': 'application/json'
  }
});

const dashboardData = await response.json();
console.log('Assigned Students:', dashboardData.assignedStudents.total);
console.log('Unique Students Coached:', dashboardData.uniqueStudentsCoached.total);
console.log('Total Flagged Students:', dashboardData.flaggedStudents.count.total);
console.log('Open Cases:', dashboardData.flaggedStudents.count.open);
```

### TypeScript Example

```typescript
interface CoachDashboardResponse {
  assignedStudents: {
    total: number;
  };
  uniqueStudentsCoached: {
    total: number;
  };
  flaggedStudents: {
    count: {
      total: number;
      open: number;
      inProgress: number;
      resolved: number;
      closed: number;
    };
  };
}

async function getCoachDashboard(
  token: string
): Promise<CoachDashboardResponse> {
  const response = await fetch('https://api.example.com/coach/dashboard', {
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

1. **Token-Based Filtering**: The API automatically extracts the coach ID and organization IDs from the JWT token. No manual filtering parameters are required.

2. **Multiple Organizations**: If a coach belongs to multiple organizations, the API aggregates data from all organizations they belong to.

3. **Course Assignment**: A coach is considered assigned to a course if there exists a record in the `course_coach_assignments` table with the coach's user ID as `coachId`.

4. **Case Assignment**: A case is considered assigned to a coach if the `assignedTo` field in the `case` table matches the coach's user ID.

5. **Performance**: The API uses efficient database queries with proper indexing on:
   - `course_coach_assignments.coachId`
   - `course_coach_assignments.courseId`
   - `course.organizationId`
   - `course_enrollments.courseId`
   - `course_enrollments.userId`
   - `case.assignedTo`
   - `case.organizationId`
   - `case.learnerId`
   - `case.status`

6. **Empty Results**: If a coach has no assigned courses, students, or cases, the API returns zero values rather than errors.

7. **Unique Counts**: Both `assignedStudents` and `uniqueStudentsCoached` return unique counts (distinct user IDs), so a student enrolled in multiple courses or a learner with multiple cases is only counted once.

---

## Related APIs

- **Admin Dashboard V3**: `/admin/dashboard/v3` - Comprehensive admin dashboard statistics
- **Instructor Dashboard**: `/instructor/dashboard` - Instructor-specific dashboard data
- **Learner Dashboard**: `/learner/dashboard` - Learner-specific dashboard data
- **Case Management API**: `/cases` - Case management endpoints
- **Courses API**: `/courses` - Course management endpoints

---

## Support

For issues or questions regarding the Coach Dashboard API, please contact the development team or refer to the main API documentation.

