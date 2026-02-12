# Superadmin Dashboard API Documentation

## Overview

This document describes the Superadmin Dashboard APIs that provide comprehensive statistics and data visualization for superadmin users. These APIs allow filtering by organization and provide detailed metrics about customers, users, courses, and enrollments.

## Authentication

All endpoints require:
- JWT Bearer token authentication
- Superadmin role access

## Base URL

```
/superadmin/dashboard
```

---

## API Endpoints

### 1. Get Superadmin Dashboard Data

Retrieve comprehensive dashboard statistics including total customers, users, enrolled courses, and course popularity visualization.

**Endpoint:** `GET /superadmin/dashboard`

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `organizationId` | string | No | Filter results by organization ID. If not provided, returns data for all organizations. |
| `includeVisualization` | boolean | No | Include course popularity visualization data. Default: `false` |
| `month` | string | No | Filter course popularity by month (format: `YYYY-MM`). Example: `2024-01` |
| `year` | string | No | Filter course popularity by year (format: `YYYY`). Example: `2024` |
| `startDate` | string | No | Custom start date for course popularity filter (format: `YYYY-MM-DD`). Example: `2024-01-01` |
| `endDate` | string | No | Custom end date for course popularity filter (format: `YYYY-MM-DD`). Example: `2024-12-31` |

**Request Example:**

```http
GET /superadmin/dashboard?organizationId=123e4567-e89b-12d3-a456-426614174000&includeVisualization=true
Authorization: Bearer <token>
```

**Response Structure:**

```json
{
  "totalCustomers": {
    "total": 50,
    "active": 45,
    "inactive": 5
  },
  "totalUsers": {
    "total": 1250,
    "active": 1100,
    "inactive": 150
  },
  "totalEnrolledCourses": {
    "totalEnrollments": 5000,
    "topCourses": [
      {
        "courseId": "course-uuid-1",
        "title": "Introduction to JavaScript",
        "learnersCount": 250,
        "organizationId": "org-uuid-1",
        "organizationName": "Tech Corp"
      },
      {
        "courseId": "course-uuid-2",
        "title": "Advanced React Patterns",
        "learnersCount": 180,
        "organizationId": "org-uuid-2",
        "organizationName": "Dev Academy"
      },
      {
        "courseId": "course-uuid-3",
        "title": "Python for Data Science",
        "learnersCount": 150,
        "organizationId": null,
        "organizationName": null
      },
      {
        "courseId": "course-uuid-4",
        "title": "Cloud Architecture Fundamentals",
        "learnersCount": 120,
        "organizationId": "org-uuid-1",
        "organizationName": "Tech Corp"
      },
      {
        "courseId": "course-uuid-5",
        "title": "Machine Learning Basics",
        "learnersCount": 100,
        "organizationId": "org-uuid-3",
        "organizationName": "AI Institute"
      }
    ]
  },
  "instructorStatistics": {
    "total": 15,
    "instructors": [
      {
        "instructorId": "instructor-uuid-1",
        "instructorName": "John Smith",
        "organizationName": "Tech Corp",
        "totalStudentsTaught": 125,
        "totalAssignedCourses": 8,
        "activeLearners": 45
      },
      {
        "instructorId": "instructor-uuid-2",
        "instructorName": "Jane Doe",
        "organizationName": "Dev Academy",
        "totalStudentsTaught": 98,
        "totalAssignedCourses": 6,
        "activeLearners": 32
      },
      {
        "instructorId": "instructor-uuid-3",
        "instructorName": "Robert Johnson",
        "organizationName": "AI Institute",
        "totalStudentsTaught": 156,
        "totalAssignedCourses": 10,
        "activeLearners": 58
      }
    ]
  },
  "coursePopularityVisualization": {
    "courses": [
      {
        "courseId": "course-uuid-1",
        "courseName": "Introduction to JavaScript",
        "learnersEnrolled": 250,
        "organizationId": "org-uuid-1",
        "organizationName": "Tech Corp"
      },
      {
        "courseId": "course-uuid-2",
        "courseName": "Advanced React Patterns",
        "learnersEnrolled": 180,
        "organizationId": "org-uuid-2",
        "organizationName": "Dev Academy"
      }
    ],
    "filterPeriod": "All time"
  }
}
```

**Response Fields:**

#### totalCustomers
- `total` (number): Total number of organizations (customers)
- `active` (number): Number of active organizations
- `inactive` (number): Number of inactive organizations

#### totalUsers
- `total` (number): Total number of users
- `active` (number): Number of active users (status = 1)
- `inactive` (number): Number of inactive users (status != 1)

#### totalEnrolledCourses
- `totalEnrollments` (number): Total number of course enrollments across all courses
- `topCourses` (array): Top 5 courses with the most learners enrolled
  - `courseId` (string): Unique course identifier
  - `title` (string): Course title
  - `learnersCount` (number): Number of learners (users with learner role) enrolled in this course
  - `organizationId` (string | null): Organization ID if course belongs to an organization
  - `organizationName` (string | null): Organization name if course belongs to an organization

#### coursePopularityVisualization
- `courses` (array): Course popularity data for bar chart visualization
  - `courseId` (string): Unique course identifier
  - `courseName` (string): Course title
  - `learnersEnrolled` (number): Total number of learners enrolled
  - `organizationId` (string | null): Organization ID if applicable
  - `organizationName` (string | null): Organization name if applicable
- `filterPeriod` (string): Description of the filter period applied (e.g., "All time", "Month: 2024-01", "Year: 2024", "2024-01-01 to 2024-12-31")

#### instructorStatistics
- `total` (number): Total number of instructors
- `instructors` (array): List of instructor statistics with their names
  - `instructorId` (string): Unique instructor user ID
  - `instructorName` (string): Instructor's full name (firstName + lastName)
  - `organizationName` (string | null): Organization name. 
    - When `organizationId` filter is provided: Shows the filtered organization's name
    - When no filter: Shows the organization name where the instructor has the most assigned courses. If instructor has no courses, this will be `null`.
  - `totalStudentsTaught` (number): Total number of unique students who have completed courses assigned to this instructor. This count includes students who have completed courses through either:
    - Course enrollment with status `completed`
    - Unified course progress with completion status `completed`
  - `totalAssignedCourses` (number): Total number of courses assigned to this instructor (where `instructor_id` matches the instructor's user ID)
  - `activeLearners` (number): Total number of active learners currently enrolled in this instructor's courses. Active learners are:
    - Currently enrolled (enrollment status is `enrolled` or `completed`)
    - Active within the last 30 days (based on `lastActive` field)

**Status Codes:**

- `200 OK`: Dashboard data retrieved successfully
- `401 Unauthorized`: Authentication required
- `403 Forbidden`: Access denied - Superadmin role required

**Notes:**

- By default, the API returns complete data for all organizations
- When `organizationId` is provided, all statistics (including instructor statistics) are filtered to that specific organization
- The `topCourses` array is sorted by `learnersCount` in descending order (highest first)
- Only users with "learner" role are counted in `learnersCount`
- Course popularity visualization data is only included when `includeVisualization=true`
- Date filters (month, year, startDate, endDate) only apply to course popularity visualization data
- **Instructor Statistics**: 
  - By default, returns statistics for all instructors across all organizations
  - When `organizationId` is provided, only instructors belonging to that organization are included
  - Each instructor's statistics are calculated based on courses assigned to them within the filtered organization(s)
  - Active learners are determined by enrollment status (`enrolled` or `completed`) and `lastActive` date within the last 30 days

---

### 2. Get Organizations List for Dropdown

Retrieve a simple list of all organizations (active and inactive) for use in dropdowns.

**Endpoint:** `GET /superadmin/dashboard/organizations`

**Request Example:**

```http
GET /superadmin/dashboard/organizations
Authorization: Bearer <token>
```

**Response Structure:**

```json
[
  {
    "organizationId": "123e4567-e89b-12d3-a456-426614174000",
    "name": "Tech Corp",
    "status": "active"
  },
  {
    "organizationId": "223e4567-e89b-12d3-a456-426614174001",
    "name": "Dev Academy",
    "status": "active"
  },
  {
    "organizationId": "323e4567-e89b-12d3-a456-426614174002",
    "name": "AI Institute",
    "status": "inactive"
  }
]
```

**Response Fields:**

- `organizationId` (string): Unique organization identifier
- `name` (string): Organization name
- `status` (string): Organization status (`active`, `inactive`, or `unknown`)

**Status Codes:**

- `200 OK`: Organizations list retrieved successfully
- `401 Unauthorized`: Authentication required
- `403 Forbidden`: Access denied - Superadmin role required

**Notes:**

- Organizations are sorted alphabetically by name
- Both active and inactive organizations are included
- This endpoint is designed for populating dropdown/select components in the frontend

---

## Usage Examples

### Example 1: Get Complete Dashboard Data

```bash
curl -X GET "https://api.example.com/superadmin/dashboard?includeVisualization=true" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Example 2: Get Dashboard Data for Specific Organization

```bash
curl -X GET "https://api.example.com/superadmin/dashboard?organizationId=123e4567-e89b-12d3-a456-426614174000&includeVisualization=true" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Example 3: Get Course Popularity for Specific Month

```bash
curl -X GET "https://api.example.com/superadmin/dashboard?includeVisualization=true&month=2024-01" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Example 4: Get Course Popularity for Date Range

```bash
curl -X GET "https://api.example.com/superadmin/dashboard?includeVisualization=true&startDate=2024-01-01&endDate=2024-12-31" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Example 5: Get Organizations List

```bash
curl -X GET "https://api.example.com/superadmin/dashboard/organizations" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## Frontend Integration

### Using the Organizations Dropdown API

```typescript
// Fetch organizations for dropdown
const fetchOrganizations = async () => {
  try {
    const response = await fetch('/superadmin/dashboard/organizations', {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    const organizations = await response.json();
    // Use organizations array to populate dropdown
    return organizations;
  } catch (error) {
    console.error('Error fetching organizations:', error);
  }
};
```

### Using the Dashboard API with Organization Filter

```typescript
// Fetch dashboard data with organization filter
const fetchDashboardData = async (organizationId?: string) => {
  try {
    const params = new URLSearchParams();
    if (organizationId) {
      params.append('organizationId', organizationId);
    }
    params.append('includeVisualization', 'true');
    
    const response = await fetch(
      `/superadmin/dashboard?${params.toString()}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }
    );
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
  }
};
```

### Rendering Course Popularity Bar Chart

```typescript
// Example using the coursePopularityVisualization data
const renderBarChart = (visualizationData) => {
  const chartData = visualizationData.courses.map(course => ({
    name: course.courseName,
    value: course.learnersEnrolled,
  }));
  
  // Use your preferred charting library (e.g., Chart.js, Recharts, etc.)
  // Example with Recharts:
  return (
    <BarChart data={chartData}>
      <Bar dataKey="value" fill="#8884d8" />
      <XAxis dataKey="name" />
      <YAxis />
    </BarChart>
  );
};
```

---

## Error Handling

### Common Error Responses

**401 Unauthorized:**
```json
{
  "statusCode": 401,
  "message": "Unauthorized"
}
```

**403 Forbidden:**
```json
{
  "statusCode": 403,
  "message": "Access denied - Superadmin role required"
}
```

**500 Internal Server Error:**
```json
{
  "statusCode": 500,
  "message": "Internal server error"
}
```

---

## Notes

1. **Learner Role Identification**: The API identifies learners by checking if a user has a role with `name = 'learner'` or `persona = 'learner'`.

2. **Organization Filtering**: When `organizationId` is provided, all statistics (customers, users, courses) are filtered to that specific organization.

3. **Date Filters**: Date filters (month, year, startDate, endDate) only apply to the `coursePopularityVisualization` data, not to other statistics.

4. **Performance**: The API uses parallel queries to fetch different statistics simultaneously for better performance.

5. **Top Courses**: The top 5 courses are determined by counting learners (users with learner role) enrolled in each course, sorted in descending order.

6. **Active/Inactive Status**:
   - Organizations: `status = 'active'` for active, anything else for inactive
   - Users: `status = 1` for active, anything else for inactive

---

## Changelog

### Version 1.0.0 (Initial Release)
- Added GET `/superadmin/dashboard` endpoint
- Added GET `/superadmin/dashboard/organizations` endpoint
- Support for organization filtering
- Support for course popularity visualization with date filters
- Complete statistics for customers, users, and enrolled courses

