# Admin Panel API Implementation Guide

## Overview

This guide provides comprehensive documentation for the Admin Panel APIs that provide statistics, analytics, and dashboard data for administrators and superadmins.

## Base Configuration
- **Base URL**: `/api/admin`
- **Authentication**: JWT Bearer token required
- **Authorization**: Admin or SuperAdmin roles only

## API Endpoints

### 1. Main Dashboard Endpoint

**GET** `/admin/dashboard`

**Purpose**: Get comprehensive dashboard data in a single API call

**Response**: Complete dashboard data including:
- User statistics (total, active, new users, by role/status)
- Course statistics (total, published, draft, by level/language/delivery mode, enrollments)
- Exam statistics (total, published, draft, by type, attempts, scores, pass rates)
- Resource statistics (total, by type, downloads, top resources)
- System statistics (storage, sessions, uptime, backups, database size)
- Recent activity (registrations, course creations, exam completions)

**Example Response**:
```json
{
  "userStats": {
    "totalUsers": 1250,
    "activeUsers": 890,
    "newUsersThisMonth": 45,
    "usersByRole": {
      "Admin": 5,
      "Editor": 12,
      "Learner": 1233
    },
    "usersByStatus": {
      "active": 1200,
      "inactive": 50
    }
  },
  "courseStats": {
    "totalCourses": 85,
    "publishedCourses": 72,
    "draftCourses": 13,
    "coursesByLevel": {
      "Beginner": 35,
      "Intermediate": 30,
      "Advanced": 20
    },
    "coursesByLanguage": {
      "English": 70,
      "Spanish": 15
    },
    "coursesByDeliveryMode": {
      "Online": 60,
      "Offline": 15,
      "Hybrid": 10
    },
    "totalEnrollments": 2150,
    "averageEnrollmentsPerCourse": 25.29
  },
  "examStats": {
    "totalExams": 45,
    "publishedExams": 38,
    "draftExams": 7,
    "examsByType": {
      "Quiz": 25,
      "Final": 15,
      "Assignment": 5
    },
    "totalAttempts": 1250,
    "averageScore": 78.5,
    "passRate": 85.2
  },
  "resourceStats": {
    "totalResources": 320,
    "resourcesByType": {
      "PDF": 150,
      "Video": 100,
      "Audio": 50,
      "Document": 20
    },
    "totalDownloads": 5420,
    "topResources": [
      {
        "resourceId": "uuid",
        "title": "Introduction to Programming",
        "downloadCount": 450
      }
    ]
  },
  "systemStats": {
    "totalStorageUsed": 0,
    "activeSessions": 0,
    "systemUptime": 0,
    "lastBackupDate": "2024-01-15T10:00:00Z",
    "databaseSize": 0
  },
  "recentActivity": {
    "recentRegistrations": [
      {
        "userId": "uuid",
        "firstName": "John",
        "lastName": "Doe",
        "email": "john@example.com",
        "createdAt": "2024-01-15T10:00:00Z"
      }
    ],
    "recentCourseCreations": [
      {
        "courseId": "uuid",
        "title": "Advanced JavaScript",
        "instructorName": "Jane Smith",
        "createdAt": "2024-01-15T09:00:00Z"
      }
    ],
    "recentExamCompletions": [
      {
        "examId": "uuid",
        "examTitle": "JavaScript Fundamentals",
        "userName": "John Doe",
        "score": 85,
        "completedAt": "2024-01-15T08:30:00Z"
      }
    ]
  },
  "lastUpdated": "2024-01-15T10:30:00Z"
}
```

### 2. Individual Statistics Endpoints

#### User Statistics
**GET** `/admin/stats/users`

**Purpose**: Get only user statistics

#### Course Statistics  
**GET** `/admin/stats/courses`

**Purpose**: Get only course statistics

#### Exam Statistics
**GET** `/admin/stats/exams`

**Purpose**: Get only exam statistics

#### Resource Statistics
**GET** `/admin/stats/resources`

**Purpose**: Get only resource statistics

#### Recent Activity
**GET** `/admin/activity/recent`

**Purpose**: Get only recent activity data

### 3. Detailed Analytics Endpoints

#### User Analytics
**GET** `/admin/analytics/users`

**Query Parameters**:
- `startDate` (optional): Start date for analytics (ISO 8601 format)
- `endDate` (optional): End date for analytics (ISO 8601 format)  
- `days` (optional): Number of days for trend analysis (default: 30)
- `groupBy` (optional): Group by period - day, week, month (default: day)

**Purpose**: Get detailed user analytics including growth trends, engagement metrics, and retention rates

#### Course Analytics
**GET** `/admin/analytics/courses`

**Query Parameters**: Same as user analytics

**Purpose**: Get detailed course analytics including enrollment trends, completion rates, and popular courses

#### Exam Analytics
**GET** `/admin/analytics/exams`

**Query Parameters**: Same as user analytics

**Purpose**: Get detailed exam analytics including performance trends, question analysis, and difficulty metrics

## Usage Recommendations

### For Main Dashboard
Use the single `/admin/dashboard` endpoint when you need to display the main admin dashboard with all key metrics. This provides the best performance for initial page load.

### For Individual Components
Use the individual `/admin/stats/*` endpoints when you need to:
- Update specific sections without refreshing the entire dashboard
- Implement lazy loading for different dashboard sections
- Create focused admin pages for specific areas

### For Detailed Analysis
Use the `/admin/analytics/*` endpoints when you need:
- Drill-down analysis and detailed reporting
- Trend analysis over time periods
- Advanced filtering and grouping options

## Performance Considerations

1. **Caching**: Consider implementing caching for dashboard data since it doesn't change frequently
2. **Pagination**: For large datasets, implement pagination in the analytics endpoints
3. **Background Updates**: Consider updating dashboard data in the background to improve response times
4. **Selective Loading**: Use individual endpoints to load only the data you need

## Security

- All endpoints require JWT authentication
- Only users with Admin or SuperAdmin roles can access these endpoints
- The SuperAdmin role can see all data across the system
- Regular Admin role sees data based on their permissions

## Error Handling

The API returns standard HTTP status codes:
- `200 OK`: Successful request
- `401 Unauthorized`: Missing or invalid authentication token
- `403 Forbidden`: Insufficient permissions (not Admin/SuperAdmin)
- `500 Internal Server Error`: Server error

## Example Frontend Implementation

```javascript
// Get dashboard data
const getDashboardData = async () => {
  try {
    const response = await fetch('/api/admin/dashboard', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
  }
};

// Get specific user analytics
const getUserAnalytics = async (startDate, endDate) => {
  try {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    
    const response = await fetch(`/api/admin/analytics/users?${params}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching user analytics:', error);
  }
};
```

## Next Steps

1. **Test the endpoints** using the provided examples
2. **Implement caching** for better performance
3. **Add real-time updates** using WebSockets if needed
4. **Create frontend components** to consume these APIs
5. **Add more detailed analytics** as requirements evolve
