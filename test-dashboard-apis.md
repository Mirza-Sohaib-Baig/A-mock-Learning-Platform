# Test Learner Dashboard APIs

## Prerequisites

1. Start the server: `npm run start:dev`
2. Get your JWT token from login
3. Replace `YOUR_JWT_TOKEN` in commands below

## Test Activity Hours (Like your UI chart)

### 12 Months View

```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  "http://localhost:3000/learner/dashboard/activity-hours?filterBy=year&year=2024"
```

### Current Month

```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  "http://localhost:3000/learner/dashboard/activity-hours"
```

### Custom Range

```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  "http://localhost:3000/learner/dashboard/activity-hours?filterBy=custom&startDate=2024-01-01&endDate=2024-12-31"
```

## Test Enrolled Courses

### Get All Enrolled Courses

```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  "http://localhost:3000/learner/dashboard/enrolled-courses"
```

### Get Complete Dashboard (includes everything)

```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  "http://localhost:3000/learner/dashboard"
```

## Test Individual Sections

### Resume Course

```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  "http://localhost:3000/learner/dashboard/resume-course"
```

### Overview Stats

```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  "http://localhost:3000/learner/dashboard/overview"
```

### Assignments

```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  "http://localhost:3000/learner/dashboard/assignments"
```

### Webinars

```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  "http://localhost:3000/learner/dashboard/webinars"
```

## Response Examples

### Activity Hours Response

```json
{
  "data": [
    { "date": "2024-01-01", "hours": 85.5 },
    { "date": "2024-02-01", "hours": 132.0 },
    { "date": "2024-03-01", "hours": 118.5 }
  ],
  "totalHours": 1247.5,
  "averageDailyHours": 3.42
}
```

### Enrolled Courses Response

```json
[
  {
    "courseId": "uuid",
    "title": "React Development",
    "imageUrl": "https://example.com/react.jpg",
    "progressPercentage": 45,
    "enrollmentDate": "2024-01-01T00:00:00Z",
    "status": "enrolled",
    "instructorName": "Jane Smith",
    "level": "Intermediate",
    "duration": 60
  }
]
```

