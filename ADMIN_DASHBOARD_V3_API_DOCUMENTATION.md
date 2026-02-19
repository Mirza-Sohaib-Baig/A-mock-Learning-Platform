# Admin Dashboard V3 API Documentation

## Overview

This document describes the Admin Dashboard V3 APIs that provide comprehensive statistics and data for admin users. These APIs allow filtering by organization and provide detailed metrics about learners, courses, enrollments, instructors, coaches, and case management.

## Authentication

All endpoints require:
- JWT Bearer token authentication
- Admin role access with `dashboard.admin.view` permission

## Base URL

```
/admin
```

---

## API Endpoints

### 1. Get Admin Dashboard V3 Data

Retrieve comprehensive dashboard statistics including total learners, courses, enrolled courses, instructors, coaches, and case management.

**Endpoint:** `GET /admin/dashboard/v3`

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `organizationId` | string | No | Filter results by organization ID. If not provided, returns data for admin user's organization. |

**Request Example:**

```http
GET /admin/dashboard/v3?organizationId=123e4567-e89b-12d3-a456-426614174000
Authorization: Bearer <token>
```

**Response Structure:**

```json
{
  "totalLearners": {
    "total": 250,
    "active": 180,
    "inactive": 70
  },
  "totalCourses": {
    "total": 45
  },
  "totalEnrolledCourses": {
    "totalEnrollments": 1200,
    "topCourses": [
      {
        "courseId": "course-uuid-1",
        "title": "Introduction to JavaScript",
        "learnersEnrolled": 85,
        "rank": 1
      },
      {
        "courseId": "course-uuid-2",
        "title": "Advanced React Patterns",
        "learnersEnrolled": 72,
        "rank": 2
      },
      {
        "courseId": "course-uuid-3",
        "title": "Python for Data Science",
        "learnersEnrolled": 65,
        "rank": 3
      },
      {
        "courseId": "course-uuid-4",
        "title": "Cloud Architecture Fundamentals",
        "learnersEnrolled": 58,
        "rank": 4
      },
      {
        "courseId": "course-uuid-5",
        "title": "Machine Learning Basics",
        "learnersEnrolled": 45,
        "rank": 5
      }
    ]
  },
  "totalInstructors": {
    "total": 15,
    "active": 12,
    "inactive": 3
  },
  "totalCoach": {
    "total": 20,
    "active": 18,
    "inactive": 2
  },
  "totalCase": {
    "total": 35,
    "unresolved": 12
  }
}
```

**Response Fields:**

#### totalLearners
- `total` (number): Total number of learners in the organization (users with learner role)
- `active` (number): Number of active learners (users active in last 30 days)
- `inactive` (number): Number of inactive learners (total - active)

#### totalCourses
- `total` (number): Total number of courses created in the organization

#### totalEnrolledCourses
- `totalEnrollments` (number): Total number of course enrollments across all courses in the organization
- `topCourses` (array): Top 5 ranked courses by enrollment count
  - `courseId` (string): Unique course identifier
  - `title` (string): Course title
  - `learnersEnrolled` (number): Number of learners enrolled in this course
  - `rank` (number): Rank of the course (1-5)

#### totalInstructors
- `total` (number): Total number of instructors in the organization (users with instructor role)
- `active` (number): Number of active instructors (status = 1)
- `inactive` (number): Number of inactive instructors (total - active)

#### totalCoach
- `total` (number): Total number of coaches in the organization (users with coach role)
- `active` (number): Number of active coaches (status = 1)
- `inactive` (number): Number of inactive coaches (total - active)

#### totalCase
- `total` (number): Total number of case management cases raised in the organization
- `unresolved` (number): Number of unresolved/open cases (status = 'open' or 'in_progress')

**Status Codes:**

- `200 OK`: Dashboard data retrieved successfully
- `401 Unauthorized`: Authentication required
- `403 Forbidden`: Access denied - Admin role with dashboard.admin.view permission required

**Notes:**

- By default, the API returns data for the admin user's organization
- When `organizationId` is provided, all statistics are filtered to that specific organization
- The `topCourses` array is sorted by `learnersEnrolled` in descending order (highest first)
- Only users with "learner" role are counted in `learnersEnrolled`
- Active learners are determined by `lastActive` date within the last 30 days
- Instructors and coaches are identified by role name or persona ('instructor' or 'coach')
- Unresolved cases include cases with status 'open' or 'in_progress'

---

### 2. Get Organizations List for Dropdown

Retrieve a simple list of organizations that the admin user has access to, for use in dropdowns.

**Endpoint:** `GET /admin/organizations`

**Request Example:**

```http
GET /admin/organizations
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
- `403 Forbidden`: Access denied - Admin role with dashboard.admin.view permission required

**Notes:**

- Organizations are sorted alphabetically by name
- Only organizations that the admin user has access to are returned
- This endpoint is designed for populating dropdown/select components in the frontend

---

## Usage Examples

### Example 1: Get Complete Dashboard Data (Default Organization)

```bash
curl -X GET "https://api.example.com/admin/dashboard/v3" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Example 2: Get Dashboard Data for Specific Organization

```bash
curl -X GET "https://api.example.com/admin/dashboard/v3?organizationId=123e4567-e89b-12d3-a456-426614174000" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Example 3: Get Organizations List

```bash
curl -X GET "https://api.example.com/admin/organizations" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## Frontend Integration

### Using the Organizations Dropdown API

```typescript
// Fetch organizations for dropdown
const fetchOrganizations = async () => {
  try {
    const response = await fetch('/admin/organizations', {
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
    
    const response = await fetch(
      `/admin/dashboard/v3?${params.toString()}`,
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

### Rendering Dashboard Statistics

```typescript
// Example React component
const AdminDashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [selectedOrg, setSelectedOrg] = useState(null);

  useEffect(() => {
    fetchDashboardData(selectedOrg).then(setDashboardData);
  }, [selectedOrg]);

  if (!dashboardData) return <Loading />;

  return (
    <div>
      <h1>Admin Dashboard</h1>
      
      {/* Organization Filter */}
      <select onChange={(e) => setSelectedOrg(e.target.value)}>
        <option value="">Default Organization</option>
        {organizations.map(org => (
          <option key={org.organizationId} value={org.organizationId}>
            {org.name}
          </option>
        ))}
      </select>

      {/* Statistics Cards */}
      <div className="stats-grid">
        <StatCard
          title="Total Learners"
          value={dashboardData.totalLearners.total}
          active={dashboardData.totalLearners.active}
          inactive={dashboardData.totalLearners.inactive}
        />
        
        <StatCard
          title="Total Courses"
          value={dashboardData.totalCourses.total}
        />
        
        <StatCard
          title="Total Instructors"
          value={dashboardData.totalInstructors.total}
          active={dashboardData.totalInstructors.active}
          inactive={dashboardData.totalInstructors.inactive}
        />
        
        <StatCard
          title="Total Coaches"
          value={dashboardData.totalCoach.total}
          active={dashboardData.totalCoach.active}
          inactive={dashboardData.totalCoach.inactive}
        />
        
        <StatCard
          title="Total Cases"
          value={dashboardData.totalCase.total}
          unresolved={dashboardData.totalCase.unresolved}
        />
      </div>

      {/* Top Courses Table */}
      <div className="top-courses">
        <h2>Top 5 Enrolled Courses</h2>
        <table>
          <thead>
            <tr>
              <th>Rank</th>
              <th>Course Title</th>
              <th>Learners Enrolled</th>
            </tr>
          </thead>
          <tbody>
            {dashboardData.totalEnrolledCourses.topCourses.map(course => (
              <tr key={course.courseId}>
                <td>{course.rank}</td>
                <td>{course.title}</td>
                <td>{course.learnersEnrolled}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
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
  "message": "Insufficient permissions - dashboard.admin.view permission required"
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

1. **Organization Filtering**: 
   - If `organizationId` is not provided, the API automatically uses the admin user's organization
   - Admin users can only access data from organizations they belong to

2. **Learner Role Identification**: 
   - The API identifies learners by checking if a user has a role with `name = 'learner'` or `persona = 'learner'`

3. **Active Learners**: 
   - Active learners are users who have been active in the last 30 days (based on `lastActive` field)
   - Inactive learners = Total learners - Active learners

4. **Instructor/Coach Identification**: 
   - Instructors are identified by role name or persona ('instructor')
   - Coaches are identified by role name or persona ('coach')
   - Active status is determined by `user.status = 1`

5. **Top Courses Ranking**: 
   - Top 5 courses are determined by counting learners (users with learner role) enrolled in each course
   - Courses are sorted in descending order by enrollment count
   - If there are fewer than 5 courses, all available courses are returned

6. **Case Management**: 
   - Total cases include all cases raised in the organization
   - Unresolved cases include cases with status 'open' or 'in_progress'
   - Resolved cases have status 'resolved' or 'closed'

7. **Performance**: 
   - The API uses parallel queries to fetch different statistics simultaneously for better performance

---

## Changelog

### Version 3.0.0 (Initial Release)
- Added GET `/admin/dashboard/v3` endpoint
- Added GET `/admin/organizations` endpoint
- Support for organization filtering
- Complete statistics for learners, courses, enrollments, instructors, coaches, and case management
- Top 5 ranked courses by enrollment
- Active/inactive breakdown for learners, instructors, and coaches
- Unresolved cases count



