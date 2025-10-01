# Eligible Students API Documentation

## Overview
This API provides functionality for administrators to get students who are eligible to take selected exams. It filters students based on their enrollment status in courses that contain the selected exams.

## Base Configuration
- **Base URL**: `/api/exams`
- **Authentication**: JWT Bearer token required
- **Authorization**: Admin/Editor roles only

## API Endpoint

### Get Eligible Students for Selected Exams
**POST** `/api/exams/eligible-students`

Get students who are enrolled in courses containing the selected exams.

#### Request Body
```json
{
  "examIds": [
    "b3ab9c0b-ba5d-4c3d-8fef-273bdf6bbfcc",
    "d3c80320-0658-4ff3-b6b6-66627ed8644a",
    "0c3a40d9-98d9-43fa-8e61-6a6877dc1d74"
  ],
  "search": "john",
  "page": 1,
  "limit": 10
}
```

#### Response
```json
{
  "eligibleStudents": [
    {
      "userId": "7386a047-d9b2-4908-9e6c-d2d8c09266ef",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john.doe@example.com",
      "username": "johndoe",
      "enrolledCourses": [
        {
          "courseId": "9a390743-c639-4bd4-95bb-2a91f217e46d",
          "courseTitle": "Advanced Programming",
          "enrollmentStatus": "enrolled",
          "enrollmentDate": "2024-01-15T00:00:00.000Z",
          "eligibleExams": [
            {
              "examId": "d3c80320-0658-4ff3-b6b6-66627ed8644a",
              "examTitle": "Midterm Exam",
              "examType": "proctored",
              "availableTimeslots": 3,
              "totalTimeslots": 5
            }
          ]
        }
      ],
      "totalEligibleExams": 1
    }
  ],
  "summary": {
    "totalEligibleStudents": 25,
    "coursesInvolved": 3,
    "examsInvolved": 3,
    "totalPossibleAssignments": 75
  },
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 25,
    "totalPages": 3
  }
}
```

## Field Descriptions

### Request Fields
- **examIds** (required): Array of exam UUIDs to check eligibility for
- **search** (optional): Search term to filter students by name or email
- **page** (optional): Page number for pagination (default: 1)
- **limit** (optional): Number of students per page (default: 10)

### Response Fields

#### EligibleStudentDto
- **userId**: Student's unique identifier
- **firstName**: Student's first name
- **lastName**: Student's last name
- **email**: Student's email address
- **username**: Student's username
- **enrolledCourses**: Array of courses the student is enrolled in
- **totalEligibleExams**: Total number of eligible exams across all courses

#### EnrolledCourseDto
- **courseId**: Course unique identifier
- **courseTitle**: Course title
- **enrollmentStatus**: Student's enrollment status in the course
- **enrollmentDate**: Date when student enrolled
- **eligibleExams**: Array of exams in this course that the student can take

#### EligibleExamDto
- **examId**: Exam unique identifier
- **examTitle**: Exam title
- **examType**: Type of exam (proctored, practice, etc.)
- **availableTimeslots**: Number of available timeslots
- **totalTimeslots**: Total number of timeslots for this exam

#### Summary
- **totalEligibleStudents**: Total number of students who can take the selected exams
- **coursesInvolved**: Number of different courses involved
- **examsInvolved**: Number of exams selected
- **totalPossibleAssignments**: Total possible assignments (students × exams)

## Usage Examples

### Basic Usage
```bash
curl -X POST /api/exams/eligible-students \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "examIds": [
      "b3ab9c0b-ba5d-4c3d-8fef-273bdf6bbfcc",
      "d3c80320-0658-4ff3-b6b6-66627ed8644a"
    ]
  }'
```

### With Search and Pagination
```bash
curl -X POST /api/exams/eligible-students \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "examIds": [
      "b3ab9c0b-ba5d-4c3d-8fef-273bdf6bbfcc"
    ],
    "search": "john",
    "page": 1,
    "limit": 20
  }'
```

## How It Works

### 1. Exam Validation
- Validates that all provided exam IDs exist
- Returns error if any exam is not found

### 2. Course Discovery
- Finds all courses that contain the selected exams
- Gets unique course IDs for enrollment checking

### 3. Student Filtering
- Finds students who are enrolled in the discovered courses
- Filters by student/learner roles only
- Applies search filter if provided

### 4. Enrollment Mapping
- Maps each student to their enrolled courses
- Shows which exams in each course they're eligible for
- Includes timeslot availability information

### 5. Response Building
- Builds comprehensive response with student details
- Includes course-exam mapping for each student
- Provides summary statistics and pagination info

## Benefits

### ✅ Pre-validation
- Only returns students who can actually take the selected exams
- Eliminates enrollment-related assignment failures

### ✅ Smart Filtering
- Automatically handles multiple courses
- Shows course-exam relationships for each student

### ✅ Rich Information
- Includes timeslot availability for each exam
- Shows enrollment details and dates
- Provides summary statistics

### ✅ Search & Pagination
- Supports searching by name or email
- Includes pagination for large result sets

## Integration with Bulk Assignment

### Workflow
1. **Select Exams**: Admin selects exams from different courses
2. **Get Eligible Students**: Call this API to get students who can take those exams
3. **Select Students**: Admin selects from the filtered list of eligible students
4. **Bulk Assign**: Use the bulk assignment API with confidence that all assignments will succeed

### Example Integration
```javascript
// Step 1: Get eligible students
const eligibleStudents = await fetch('/api/exams/eligible-students', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${token}` },
  body: JSON.stringify({
    examIds: selectedExamIds
  })
});

// Step 2: Show students to admin for selection
const studentIds = selectedStudentIds; // From admin selection

// Step 3: Bulk assign with confidence
const result = await fetch('/api/exams/bulk-assign', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${token}` },
  body: JSON.stringify({
    studentIds,
    exams: selectedExams
  })
});
```

## Error Handling

### Common Error Responses

#### 400 Bad Request
- Invalid UUID format in examIds
- Empty examIds array
- Invalid pagination parameters

#### 404 Not Found
- One or more exam IDs not found
- Exams exist but have no associated courses

#### 401 Unauthorized
- Missing or invalid JWT token
- User doesn't have Admin/Editor role

## Performance Considerations

### Optimization Features
- **Efficient Queries**: Uses optimized SQL joins for enrollment checking
- **Pagination**: Supports large datasets with pagination
- **Caching**: Can be cached since enrollment data doesn't change frequently
- **Batch Processing**: Handles multiple exams efficiently

### Database Impact
- Uses efficient JOIN operations
- Proper indexing on user_roles and course_enrollments tables
- Minimal database queries for maximum performance

## Related Endpoints
- `POST /api/exams/bulk-assign` - Assign exams to eligible students
- `GET /api/exams` - List available exams for selection
- `GET /api/courses/{courseId}/enrollments` - Get course enrollments
- `GET /api/exams/{examId}/timeslots` - Get exam timeslots
