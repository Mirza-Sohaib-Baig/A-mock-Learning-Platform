# Bulk Exam Assignment API Documentation

## Overview
This API provides functionality for administrators to assign multiple exams to multiple students in bulk operations. This supports the "Quick Schedule" feature described in User Story 1370.

## Base Configuration
- **Base URL**: `/api/exams`
- **Authentication**: JWT Bearer token required
- **Authorization**: Admin/Editor roles only for all bulk assignment operations

## API Endpoints

### 1. Bulk Assign Multiple Exams to Multiple Students
**POST** `/api/exams/bulk-assign`

Assign multiple exams to multiple students in a single operation.

#### Request Body
```json
{
  "studentIds": [
    "123e4567-e89b-12d3-a456-426614174000",
    "123e4567-e89b-12d3-a456-426614174001"
  ],
  "exams": [
    {
      "examId": "123e4567-e89b-12d3-a456-426614174002",
      "timeslotId": "123e4567-e89b-12d3-a456-426614174003",
      "notes": "Priority assignment for advanced students"
    },
    {
      "examId": "123e4567-e89b-12d3-a456-426614174004"
    }
  ],
  "courseId": "123e4567-e89b-12d3-a456-426614174005",
  "notes": "Bulk assignment for midterm exams"
}
```

#### Response
```json
{
  "totalAssignments": 4,
  "successfulAssignments": 3,
  "failedAssignments": 1,
  "successful": [
    {
      "studentId": "123e4567-e89b-12d3-a456-426614174000",
      "examId": "123e4567-e89b-12d3-a456-426614174002",
      "timeslotId": "123e4567-e89b-12d3-a456-426614174003",
      "bookingId": "123e4567-e89b-12d3-a456-426614174006"
    }
  ],
  "failed": [
    {
      "studentId": "123e4567-e89b-12d3-a456-426614174001",
      "examId": "123e4567-e89b-12d3-a456-426614174002",
      "error": "User already has an active booking for exam"
    }
  ]
}
```

### 2. Assign Multiple Students to Single Exam
**POST** `/api/exams/assign-students`

Assign multiple students to a specific exam.

#### Request Body
```json
{
  "examId": "123e4567-e89b-12d3-a456-426614174002",
  "studentIds": [
    "123e4567-e89b-12d3-a456-426614174000",
    "123e4567-e89b-12d3-a456-426614174001"
  ],
  "timeslotId": "123e4567-e89b-12d3-a456-426614174003",
  "courseId": "123e4567-e89b-12d3-a456-426614174005",
  "notes": "Midterm exam assignment for advanced students"
}
```

### 3. Assign Multiple Exams to Single Student
**POST** `/api/exams/assign-exams-to-student`

Assign multiple exams to a specific student.

#### Request Body
```json
{
  "studentId": "123e4567-e89b-12d3-a456-426614174000",
  "exams": [
    {
      "examId": "123e4567-e89b-12d3-a456-426614174002",
      "timeslotId": "123e4567-e89b-12d3-a456-426614174003",
      "notes": "Priority assignment"
    },
    {
      "examId": "123e4567-e89b-12d3-a456-426614174004"
    }
  ],
  "courseId": "123e4567-e89b-12d3-a456-426614174005",
  "notes": "Multiple exam assignment for comprehensive assessment"
}
```

## Field Descriptions

### ExamAssignmentDto
- **examId** (required): UUID of the exam to assign
- **timeslotId** (optional): Specific timeslot ID. If not provided, assigns to first available timeslot
- **notes** (optional): Assignment-specific notes

### BulkAssignExamsDto
- **studentIds** (required): Array of student UUIDs
- **exams** (required): Array of exam assignments
- **courseId** (optional): Course context for enrollment validation
- **notes** (optional): General notes for all assignments

### AssignStudentsToExamDto
- **examId** (required): UUID of the exam
- **studentIds** (required): Array of student UUIDs
- **timeslotId** (optional): Specific timeslot ID
- **courseId** (optional): Course context for enrollment validation
- **notes** (optional): Assignment notes

### AssignExamsToStudentDto
- **studentId** (required): UUID of the student
- **exams** (required): Array of exam assignments
- **courseId** (optional): Course context for enrollment validation
- **notes** (optional): Assignment notes

## Validation Rules

### Enrollment Validation
- If `courseId` is provided, all students must be enrolled in that course
- If `courseId` is not provided, students must be enrolled in the exam's course

### Conflict Prevention
- Students cannot have multiple active bookings for the same exam
- Students cannot have multiple bookings for the same timeslot
- Timeslots must be available (not full or past due)

### Timeslot Assignment Logic
- If `timeslotId` is provided, assigns to that specific timeslot
- If `timeslotId` is not provided, assigns to the first available timeslot (earliest date/time)
- Automatically updates timeslot booking count

## Error Handling

### Common Error Responses

#### 400 Bad Request
- Invalid UUID format
- Students not enrolled in course
- No available timeslots
- Validation errors

#### 404 Not Found
- Exam not found
- Student not found
- Timeslot not found

#### 409 Conflict
- User already has active booking for exam
- User already has booking for timeslot

## Usage Examples

### Example 1: Quick Schedule for Midterm Exams
```bash
curl -X POST /api/exams/bulk-assign \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "studentIds": ["student1", "student2", "student3"],
    "exams": [
      {"examId": "midterm1"},
      {"examId": "midterm2"}
    ],
    "courseId": "course123",
    "notes": "Midterm exam assignments"
  }'
```

### Example 2: Assign Specific Timeslot
```bash
curl -X POST /api/exams/assign-students \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "examId": "final-exam",
    "studentIds": ["student1", "student2"],
    "timeslotId": "timeslot-morning",
    "notes": "Morning session assignment"
  }'
```

### Example 3: Assign Multiple Exams to One Student
```bash
curl -X POST /api/exams/assign-exams-to-student \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "studentId": "student1",
    "exams": [
      {"examId": "quiz1"},
      {"examId": "quiz2"},
      {"examId": "final"}
    ],
    "notes": "Complete assessment package"
  }'
```

## Implementation Notes

### Transaction Safety
- All bulk operations use database transactions
- Partial failures are handled gracefully with detailed error reporting
- Successful assignments are committed even if some fail

### Performance Considerations
- Bulk operations are optimized for large datasets
- Database queries use efficient batch operations
- Proper indexing on exam bookings for conflict detection

### Admin Interface Integration
This API supports the "Quick Schedule" feature by allowing:
1. Admin selects multiple exams from dropdown
2. Admin selects multiple students from list
3. System validates enrollments and availability
4. Bulk assignment creates all bookings atomically
5. Detailed success/failure reporting for admin review

## Related Endpoints
- `POST /api/exams/eligible-students` - **NEW!** Get students eligible for selected exams
- `GET /api/exams` - List available exams for selection
- `GET /api/exams/{examId}/timeslots` - View exam timeslots
- `GET /api/courses/{courseId}/enrollments` - List enrolled students
- `GET /api/exams/bookings/my` - View student's exam bookings

## Recommended Workflow

### Step 1: Get Eligible Students
Before bulk assignment, get students who can actually take the selected exams:

```bash
POST /api/exams/eligible-students
{
  "examIds": ["exam1", "exam2", "exam3"]
}
```

This returns only students enrolled in courses containing these exams, eliminating enrollment failures.

### Step 2: Bulk Assign with Confidence
Use the eligible student IDs for bulk assignment:

```bash
POST /api/exams/bulk-assign
{
  "studentIds": ["student1", "student2"], // From eligible students response
  "exams": [
    {"examId": "exam1"},
    {"examId": "exam2"}
  ]
}
```

This workflow ensures 100% success rate for bulk assignments.
