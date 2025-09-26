# Bulk Exam Assignment API - Quick Reference

## Overview
APIs for admins to assign multiple exams to multiple students in bulk operations.

## Authentication
- **Required**: JWT Bearer token
- **Roles**: Admin/Editor only

## Endpoints

### 1. Bulk Assign (Multiple Exams → Multiple Students)
```http
POST /api/exams/bulk-assign
```

**Request:**
```json
{
  "studentIds": ["student1", "student2"],
  "exams": [
    {"examId": "exam1", "timeslotId": "slot1"},
    {"examId": "exam2"}
  ],
  "courseId": "course123",
  "notes": "Bulk assignment"
}
```

**Response:**
```json
{
  "totalAssignments": 4,
  "successfulAssignments": 3,
  "failedAssignments": 1,
  "successful": [...],
  "failed": [...]
}
```

### 2. Assign Students to Exam (Multiple Students → Single Exam)
```http
POST /api/exams/assign-students
```

**Request:**
```json
{
  "examId": "exam1",
  "studentIds": ["student1", "student2"],
  "timeslotId": "slot1",
  "courseId": "course123",
  "notes": "Midterm assignment"
}
```

### 3. Assign Exams to Student (Multiple Exams → Single Student)
```http
POST /api/exams/assign-exams-to-student
```

**Request:**
```json
{
  "studentId": "student1",
  "exams": [
    {"examId": "exam1", "timeslotId": "slot1"},
    {"examId": "exam2"}
  ],
  "courseId": "course123",
  "notes": "Complete assessment"
}
```

## Key Features

### ✅ Automatic Timeslot Assignment
- If `timeslotId` not provided, assigns to first available timeslot
- Automatically updates booking counts

### ✅ Enrollment Validation
- Validates students are enrolled in course
- Uses exam's course if `courseId` not provided

### ✅ Conflict Prevention
- Prevents duplicate exam bookings per student
- Prevents overlapping timeslot bookings
- Handles partial failures gracefully

### ✅ Transaction Safety
- All operations use database transactions
- Detailed success/failure reporting
- Partial failures don't rollback successful assignments

## Common Use Cases

### Quick Schedule (User Story 1370)
```bash
# Admin selects exams and students, bulk assigns
curl -X POST /api/exams/bulk-assign \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "studentIds": ["student1", "student2", "student3"],
    "exams": [
      {"examId": "midterm1"},
      {"examId": "midterm2"}
    ],
    "courseId": "course123"
  }'
```

### Specific Timeslot Assignment
```bash
# Assign students to specific morning timeslot
curl -X POST /api/exams/assign-students \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "examId": "final-exam",
    "studentIds": ["student1", "student2"],
    "timeslotId": "morning-slot"
  }'
```

### Individual Student Assessment Package
```bash
# Assign multiple exams to one student
curl -X POST /api/exams/assign-exams-to-student \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "studentId": "student1",
    "exams": [
      {"examId": "quiz1"},
      {"examId": "quiz2"},
      {"examId": "final"}
    ]
  }'
```

## Error Codes

| Code | Description |
|------|-------------|
| 400 | Bad request - validation errors, not enrolled, no timeslots |
| 404 | Not found - exam, student, or timeslot not found |
| 409 | Conflict - duplicate booking exists |

## Response Format

All endpoints return the same response structure:

```json
{
  "totalAssignments": 4,
  "successfulAssignments": 3,
  "failedAssignments": 1,
  "successful": [
    {
      "studentId": "student1",
      "examId": "exam1",
      "timeslotId": "slot1",
      "bookingId": "booking1"
    }
  ],
  "failed": [
    {
      "studentId": "student2",
      "examId": "exam1",
      "error": "User already has an active booking for exam"
    }
  ]
}
```

## Integration Notes

### Frontend Integration
1. **Exam Selection**: Use `GET /api/exams?status=published` to populate exam dropdown
2. **Student Selection**: Use `GET /api/courses/{courseId}/enrollments` to populate student list
3. **Timeslot Display**: Use `GET /api/exams/{examId}/timeslots` to show available timeslots
4. **Results Display**: Show success/failure counts and details to admin

### Database Impact
- Creates `ExamBooking` records for successful assignments
- Updates `ExamTimeslot.currentBookings` count
- Uses transactions for data consistency
- Maintains referential integrity with existing entities

### Performance Considerations
- Optimized for bulk operations (100+ assignments)
- Efficient batch database operations
- Proper indexing on booking conflicts
- Transaction rollback on critical failures only
