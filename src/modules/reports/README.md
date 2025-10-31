# Reports Module

## Overview

The Reports module provides a comprehensive reporting system that allows admins to generate customized reports by selecting specific filters, parameters, and output options. Reports are saved to the database and can be regenerated on-demand.

## Features

- **Dynamic Filtering**: Filter by user roles, status, courses, enrollments, assessments, engagement metrics, employment data, and organization
- **Flexible Metrics**: Include evaluation scores, activity hours, login frequency, completion rates, employment status, and wages
- **Report Storage**: Save reports to database with filter configurations for regeneration
- **Multi-Format Support**: Prepare data for PDF, Excel, or CSV export (frontend handles actual export)
- **Tenant Isolation**: Automatic organization-based filtering for non-superadmin users
- **Audit Trail**: Track who created reports and when

## API Endpoints

All endpoints require authentication and Admin/Superadmin role.

### 1. Generate Report

**POST** `/api/reports/generate`

Generate a new report with selected filters and save it to the database.

**Request Body:**

```json
{
  "title": "Q3 Learner Progress Report",
  "userRoles": ["learner", "student"],
  "statuses": ["active", "completed"],
  "courseIds": ["uuid1", "uuid2"],
  "enrollmentDateRange": {
    "from": "2025-09-01",
    "to": "2025-09-30"
  },
  "assessmentTypes": ["pre_assessment", "quiz"],
  "engagementMetrics": {
    "loginFrequency": true,
    "activityHours": true
  },
  "evaluationMetrics": {
    "scores": true,
    "attempts": true
  },
  "employmentMetrics": {
    "employmentStatus": true,
    "wages": false
  },
  "completionMetrics": {
    "courseCompletion": true
  },
  "organizationIds": ["org-uuid"],
  "sortBy": "enrollmentDate",
  "sortOrder": "DESC",
  "exportFormat": "csv"
}
```

**Response:**

```json
{
  "report": {
    "reportId": "uuid",
    "title": "Q3 Learner Progress Report",
    "createdBy": "user-uuid",
    "generatedAt": "2025-10-30T10:00:00Z",
    "filterSummary": "Roles: learner, student | Status: active, completed | Enrolled: 2025-09-01 to 2025-09-30",
    "reportType": "table",
    "outputFormat": "csv"
  },
  "data": {
    "columns": [
      "Student Name",
      "Course Title",
      "Enrollment Date",
      "Status",
      "Completion %",
      "Assessment Score",
      "Attempts",
      "Activity Hours",
      "Last Login",
      "Employment Status"
    ],
    "rows": [
      [
        "Kane William",
        "Computer Science",
        "2025-09-30",
        "completed",
        "100%",
        "85%",
        2,
        "45 hrs",
        "2025-10-15",
        "Employed (Full Time)"
      ]
    ],
    "totalRecords": 1
  }
}
```

### 2. List Reports

**GET** `/api/reports`

Get all reports created by the current user (or all reports for superadmins).

**Response:**

```json
{
  "reports": [
    {
      "reportId": "uuid",
      "title": "Q3 Learner Progress Report",
      "createdBy": "user-uuid",
      "generatedAt": "2025-10-30T10:00:00Z",
      "filterSummary": "Roles: learner | 2 course(s) selected",
      "reportType": "table",
      "outputFormat": "csv"
    }
  ],
  "totalReports": 1
}
```

### 3. Get Report by ID

**GET** `/api/reports/:reportId`

Retrieve a specific report and regenerate its data with fresh data from the database.

**Response:**
Same structure as "Generate Report" response.

### 4. Get Report Data Only

**GET** `/api/reports/:reportId/data`

Get only the report data without metadata.

**Response:**

```json
{
  "columns": ["Student Name", "Course Title", "Enrollment Date", "Status"],
  "rows": [["Kane William", "Computer Science", "2025-09-30", "completed"]],
  "totalRecords": 1
}
```

### 5. Delete Report

**DELETE** `/api/reports/:reportId`

Delete a saved report. Only the creator or superadmin can delete a report.

**Response:**

```json
{
  "message": "Report deleted successfully"
}
```

## Available Filters

### User Roles

- `learner` - Learner role
- `student` - Student role (alias for learner)
- `instructor` - Instructor role
- `coach` - Coach role
- `admin` - Admin role

### Statuses

- `active` / `inactive` - User account status
- `enrolled` / `completed` / `suspended` - Enrollment status

### Assessment Types

- `pre_assessment` - Pre-assessments
- `post_assessment` - Post-assessments
- `quiz` - Quizzes
- `proctored` - Proctored exams
- `practicum` - Practicum exams

### Sort Options

- `learnerName` - Sort by student name
- `courseName` - Sort by course title
- `completionRate` - Sort by completion percentage
- `enrollmentDate` - Sort by enrollment date (default)

### Sort Order

- `ASC` - Ascending order
- `DESC` - Descending order (default)

## Metrics Included

### Engagement Metrics

- **Login Frequency**: Last login date
- **Activity Hours**: Total time spent on platform

### Evaluation Metrics

- **Scores**: Assessment scores and percentages
- **Attempts**: Number of attempts on assessments

### Employment Metrics

- **Employment Status**: Current employment type (Full Time, Part Time, etc.)
- **Wages**: Salary and currency

### Completion Metrics

- **Course Completion**: Overall completion percentage

## Implementation Details

### Query Strategy

The service builds dynamic queries based on selected filters:

1. Starts with `course_enrollments` as the base table
2. Joins related tables conditionally based on selected filters
3. Applies filters progressively
4. Supports complex multi-table joins for comprehensive reporting

### Tenant Isolation

- Superadmins see all data across all organizations
- Organization admins only see data from their organization(s)
- Automatic filtering applied using `TenantFilterUtils`

### Performance Considerations

- Indexes on `createdBy` and `generatedAt` for efficient report listing
- Conditional joins to avoid unnecessary table access
- Reports are regenerated on-demand to ensure fresh data

## Usage Example

```typescript
// Generate a basic learner progress report
const report = await fetch('/api/reports/generate', {
  method: 'POST',
  headers: {
    Authorization: 'Bearer YOUR_TOKEN',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    title: 'Weekly Learner Progress',
    userRoles: ['learner'],
    statuses: ['active'],
    completionMetrics: {
      courseCompletion: true,
    },
    sortBy: 'completionRate',
    sortOrder: 'DESC',
  }),
});

// Later, regenerate the report with fresh data
const freshData = await fetch(`/api/reports/${report.reportId}`);
```

## Security

- All endpoints protected by JWT authentication
- Role-based access control (Admin/Superadmin only)
- Foreign key cascade deletion when users are deleted
- Ownership verification for report access/deletion
- Automatic tenant isolation for organization admins

## Database Schema

### reports Table

- `reportId` (UUID, PK)
- `title` (VARCHAR)
- `createdBy` (UUID, FK → lms_user.user_id)
- `generatedAt` (TIMESTAMP)
- `filterConfig` (JSONB) - Stores the complete filter configuration
- `reportType` (VARCHAR) - table, chart, or summary
- `outputFormat` (VARCHAR) - pdf, excel, or csv

## Future Enhancements

Potential features for future implementation:

- Scheduled report generation
- Email delivery of reports
- Chart/visualization data formats
- Report templates
- Report sharing with other users
- Export limits and pagination for large datasets
