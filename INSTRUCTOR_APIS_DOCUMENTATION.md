# Instructor APIs Documentation

This document provides a comprehensive list of all instructor-related APIs with their request and response structures for frontend integration.

## Table of Contents

1. [Course Management APIs](#course-management-apis)
2. [Scheduled Course APIs](#scheduled-course-apis)
3. [Exam Management APIs](#exam-management-apis)
4. [User Management APIs](#user-management-apis)
5. [File Management APIs](#file-management-apis)

---

## Course Management APIs

### 1. Create Course

**Endpoint:** `POST /courses`
**Authentication:** Required (JWT)
**Roles:** Admin, Editor

#### Request Structure

```json
{
  "title": "Introduction to Programming",
  "description": "Learn the basics of programming",
  "duration": 120,
  "level": "Beginner",
  "language": "English",
  "deliveryMode": "Online",
  "imageUrl": "https://example.com/course-image.jpg",
  "instructorId": "uuid-here",
  "organizationId": "uuid-here",
  "isInstructorLed": false,
  "bucketUrl": "https://bucket.example.com/course-materials",
  "githubRepoUrl": "https://github.com/user/repo",
  "manifest": {
    "course_id": "abc123",
    "title": "Intro to JavaScript",
    "modules": [
      {
        "order": 1,
        "title": "JS Basics",
        "slug": "module-1-js-basics",
        "lessons": [
          {
            "order": 1,
            "title": "JS Overview",
            "slug": "lesson-1-js-overview",
            "files": [
              {
                "order": 1,
                "title": "Lecture: JS Overview",
                "type": "lecture",
                "path": "module-1/lesson-1/lecture.html"
              }
            ]
          }
        ]
      }
    ]
  }
}
```

#### Response Structure

```json
{
  "courseId": "uuid-here",
  "title": "Introduction to Programming",
  "description": "Learn the basics of programming",
  "duration": 120,
  "level": "Beginner",
  "language": "English",
  "deliveryMode": "Online",
  "imageUrl": "https://example.com/course-image.jpg",
  "instructorId": "uuid-here",
  "organizationId": "uuid-here",
  "isInstructorLed": false,
  "bucketUrl": "https://bucket.example.com/course-materials",
  "githubRepoUrl": "https://github.com/user/repo",
  "manifest": {
    /* course structure */
  },
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

### 2. Get All Courses

**Endpoint:** `GET /courses`
**Authentication:** Required (JWT)
**Query Parameters:**

- `search` (optional): Search term for course title or description
- `page` (optional): Page number for pagination (default: 1)
- `limit` (optional): Number of items per page (default: 10)
- `sortOrder` (optional): Sort order (ASC or DESC, default: DESC)

#### Response Structure

```json
{
  "items": [
    {
      "courseId": "uuid-here",
      "title": "Introduction to Programming",
      "description": "Learn the basics of programming",
      "duration": 120,
      "level": "Beginner",
      "language": "English",
      "deliveryMode": "Online",
      "imageUrl": "https://example.com/course-image.jpg",
      "instructorId": "uuid-here",
      "organizationId": "uuid-here",
      "isInstructorLed": false,
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z"
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 10,
  "totalPages": 1
}
```

### 2.1. Get Instructor's Courses

**Endpoint:** `GET /courses/instructor/:instructorId`
**Authentication:** Required (JWT)
**Description:** Get all courses assigned to a specific instructor
**Query Parameters:**

- `search` (optional): Search term for course title or description
- `page` (optional): Page number for pagination (default: 1)
- `limit` (optional): Number of items per page (default: 10)
- `sortOrder` (optional): Sort order (ASC or DESC, default: DESC)

#### Response Structure

```json
{
  "items": [
    {
      "courseId": "uuid-here",
      "title": "Introduction to Programming",
      "description": "Learn the basics of programming",
      "duration": 120,
      "level": "Beginner",
      "language": "English",
      "deliveryMode": "Online",
      "imageUrl": "https://example.com/course-image.jpg",
      "instructorId": "uuid-here",
      "instructorName": "John Doe",
      "organizationId": "uuid-here",
      "isInstructorLed": false,
      "enrollmentCount": 25,
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z"
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 10,
  "totalPages": 1
}
```

### 2.2. Get My Courses

**Endpoint:** `GET /courses/my`
**Authentication:** Required (JWT)
**Description:** Get all courses assigned to the authenticated instructor
**Query Parameters:**

- `search` (optional): Search term for course title or description
- `page` (optional): Page number for pagination (default: 1)
- `limit` (optional): Number of items per page (default: 10)
- `sortOrder` (optional): Sort order (ASC or DESC, default: DESC)

#### Response Structure

```json
{
  "items": [
    {
      "courseId": "uuid-here",
      "title": "Introduction to Programming",
      "description": "Learn the basics of programming",
      "duration": 120,
      "level": "Beginner",
      "language": "English",
      "deliveryMode": "Online",
      "imageUrl": "https://example.com/course-image.jpg",
      "instructorId": "uuid-here",
      "instructorName": "John Doe",
      "organizationId": "uuid-here",
      "isInstructorLed": false,
      "enrollmentCount": 25,
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z"
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 10,
  "totalPages": 1
}
```

### 3. Get Course by ID

**Endpoint:** `GET /courses/:id`
**Authentication:** Required (JWT)

#### Response Structure

```json
{
  "courseId": "uuid-here",
  "title": "Introduction to Programming",
  "description": "Learn the basics of programming",
  "duration": 120,
  "level": "Beginner",
  "language": "English",
  "deliveryMode": "Online",
  "imageUrl": "https://example.com/course-image.jpg",
  "instructorId": "uuid-here",
  "organizationId": "uuid-here",
  "isInstructorLed": false,
  "bucketUrl": "https://bucket.example.com/course-materials",
  "githubRepoUrl": "https://github.com/user/repo",
  "manifest": {
    /* course structure */
  },
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

### 4. Update Course

**Endpoint:** `PUT /courses/:id`
**Authentication:** Required (JWT)
**Roles:** Admin, Editor

#### Request Structure

```json
{
  "title": "Updated Course Title",
  "description": "Updated description",
  "duration": 150,
  "level": "Intermediate",
  "language": "English",
  "deliveryMode": "Hybrid",
  "imageUrl": "https://example.com/new-image.jpg",
  "instructorId": "uuid-here",
  "organizationId": "uuid-here",
  "studentIds": ["uuid1", "uuid2"],
  "manifest": {
    /* updated course structure */
  },
  "isInstructorLed": true,
  "scheduledCourseData": {
    "courseName": "Advanced JavaScript Course",
    "instructorId": "uuid-here",
    "startDate": "2024-01-15",
    "endDate": "2024-03-15",
    "recurrence": "weekly",
    "daySchedules": {
      "monday": { "startTime": "09:00", "endTime": "17:00" },
      "wednesday": { "startTime": "09:00", "endTime": "17:00" }
    }
  }
}
```

### 5. Partial Update Course

**Endpoint:** `PATCH /courses/:id`
**Authentication:** Required (JWT)
**Roles:** Admin, Editor

#### Request Structure

Same as Update Course, but all fields are optional.

### 6. Delete Course

**Endpoint:** `DELETE /courses/:id`
**Authentication:** Required (JWT)
**Roles:** Admin, Editor

#### Response Structure

```json
{
  "message": "Course deleted successfully"
}
```

### 7. Get Course Outline

**Endpoint:** `GET /courses/:id/outline`
**Authentication:** Required (JWT)

#### Response Structure

```json
{
  "courseId": "uuid-here",
  "title": "Introduction to Programming",
  "outline": {
    "modules": [
      {
        "order": 1,
        "title": "Module 1",
        "lessons": [
          {
            "order": 1,
            "title": "Lesson 1",
            "files": [
              {
                "order": 1,
                "title": "File 1",
                "type": "lecture"
              }
            ]
          }
        ]
      }
    ]
  }
}
```

### 8. Get Course Progress

**Endpoint:** `GET /courses/:id/progress`
**Authentication:** Required (JWT)

#### Response Structure

```json
{
  "courseId": "uuid-here",
  "userId": "uuid-here",
  "totalModules": 5,
  "completedModules": 2,
  "totalLessons": 20,
  "completedLessons": 8,
  "progressPercentage": 40,
  "lastAccessedAt": "2024-01-01T00:00:00Z",
  "moduleProgress": [
    {
      "moduleId": "uuid-here",
      "moduleTitle": "Module 1",
      "totalLessons": 4,
      "completedLessons": 2,
      "progressPercentage": 50
    }
  ]
}
```

---

## Scheduled Course APIs

### 1. Create Scheduled Course

**Endpoint:** `POST /scheduled-courses`
**Authentication:** Required (JWT)

#### Request Structure

```json
{
  "courseId": "uuid-here",
  "courseName": "Advanced JavaScript Course",
  "instructorId": "uuid-here",
  "startDate": "2024-01-15",
  "endDate": "2024-03-15",
  "recurrence": "weekly",
  "daySchedules": {
    "monday": { "startTime": "09:00", "endTime": "17:00" },
    "wednesday": { "startTime": "09:00", "endTime": "17:00" }
  },
  "registrationStartDate": "2024-01-01T09:00:00Z",
  "registrationEndDate": "2024-01-10T17:00:00Z",
  "totalCourseDurationWeeks": 8,
  "customRecurrenceConfig": {
    "interval": 2,
    "days": ["monday", "wednesday"]
  }
}
```

#### Response Structure

```json
{
  "scheduledCourseId": "uuid-here",
  "courseId": "uuid-here",
  "courseName": "Advanced JavaScript Course",
  "instructorId": "uuid-here",
  "instructorName": "John Doe",
  "startDate": "2024-01-15",
  "endDate": "2024-03-15",
  "recurrence": "weekly",
  "daySchedules": {
    "monday": { "startTime": "09:00", "endTime": "17:00" },
    "wednesday": { "startTime": "09:00", "endTime": "17:00" }
  },
  "registrationStartDate": "2024-01-01T09:00:00Z",
  "registrationEndDate": "2024-01-10T17:00:00Z",
  "totalCourseDurationWeeks": 8,
  "isActive": true,
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z",
  "sessions": [
    {
      "sessionId": "uuid-here",
      "sessionDate": "2024-01-15",
      "startTime": "09:00",
      "endTime": "17:00",
      "status": "scheduled",
      "meetingLink": "https://meet.example.com/abc123",
      "meetingId": "123 456 789",
      "passcode": "123456"
    }
  ]
}
```

### 2. Get Scheduled Course by ID

**Endpoint:** `GET /scheduled-courses/:scheduledCourseId`
**Authentication:** Required (JWT)

#### Response Structure

Same as Create Scheduled Course response.

### 3. Get Scheduled Courses by Instructor

**Endpoint:** `GET /scheduled-courses/instructor/:instructorId`
**Authentication:** Required (JWT)

#### Response Structure

```json
[
  {
    "scheduledCourseId": "uuid-here",
    "courseId": "uuid-here",
    "courseName": "Advanced JavaScript Course",
    "instructorId": "uuid-here",
    "instructorName": "John Doe",
    "startDate": "2024-01-15",
    "endDate": "2024-03-15",
    "recurrence": "weekly",
    "daySchedules": {
      "monday": { "startTime": "09:00", "endTime": "17:00" }
    },
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:00Z"
  }
]
```

### 4. Update Scheduled Course

**Endpoint:** `PUT /scheduled-courses/:scheduledCourseId`
**Authentication:** Required (JWT)

#### Request Structure

Same as Create Scheduled Course, but all fields are optional.

### 5. Delete Scheduled Course

**Endpoint:** `DELETE /scheduled-courses/:scheduledCourseId`
**Authentication:** Required (JWT)

#### Response Structure

```json
{
  "message": "Scheduled course deleted successfully"
}
```

---

## Exam Management APIs

### 1. Create Exam

**Endpoint:** `POST /exams`
**Authentication:** Required (JWT)
**Roles:** Admin, Editor

#### Request Structure

```json
{
  "title": "Introduction to JavaScript Quiz",
  "description": "This quiz covers the basics of JavaScript programming",
  "examType": "practicum",
  "examCategory": "final",
  "maxAttempts": 3,
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "passingScore": 70.0,
  "duration": 60,
  "examScore": 100,
  "examDate": "2024-02-15T10:00:00Z",
  "instructions": "Please read all questions carefully before answering."
}
```

#### Response Structure

```json
{
  "examId": "uuid-here",
  "title": "Introduction to JavaScript Quiz",
  "description": "This quiz covers the basics of JavaScript programming",
  "examType": "practicum",
  "examCategory": "final",
  "maxAttempts": 3,
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "passingScore": 70.0,
  "duration": 60,
  "examScore": 100,
  "examDate": "2024-02-15T10:00:00Z",
  "instructions": "Please read all questions carefully before answering.",
  "status": "draft",
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

### 2. Get All Exams

**Endpoint:** `GET /exams`
**Authentication:** Required (JWT)
**Query Parameters:**

- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `search` (optional): Search term
- `status` (optional): Exam status (draft, published, scheduled, archived)
- `examType` (optional): Exam type (practicum, proctored, practice_assignment)
- `courseId` (optional): Course ID filter
- `hasValidTimeslots` (optional): Filter exams with available timeslots

#### Response Structure

```json
{
  "items": [
    {
      "examId": "uuid-here",
      "title": "Introduction to JavaScript Quiz",
      "description": "This quiz covers the basics of JavaScript programming",
      "examType": "practicum",
      "examCategory": "final",
      "maxAttempts": 3,
      "courseId": "550e8400-e29b-41d4-a716-446655440000",
      "passingScore": 70.0,
      "duration": 60,
      "examScore": 100,
      "examDate": "2024-02-15T10:00:00Z",
      "instructions": "Please read all questions carefully before answering.",
      "status": "draft",
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z"
    }
  ],
  "total": 1
}
```

### 3. Get Exam by ID

**Endpoint:** `GET /exams/:id`
**Authentication:** Required (JWT)

#### Response Structure

Same as Create Exam response.

### 4. Update Exam

**Endpoint:** `PATCH /exams/:id`
**Authentication:** Required (JWT)
**Roles:** Admin, Editor

#### Request Structure

Same as Create Exam, but all fields are optional.

### 5. Delete Exam

**Endpoint:** `DELETE /exams/:id`
**Authentication:** Required (JWT)
**Roles:** Admin, Editor

#### Response Structure

```json
{
  "message": "Exam and all related data deleted successfully",
  "examId": "uuid-here",
  "deletedData": {
    "exam": true,
    "questions": true,
    "rubrics": true
  }
}
```

### 6. Duplicate Exam

**Endpoint:** `POST /exams/:id/duplicate`
**Authentication:** Required (JWT)
**Roles:** Admin, Editor

#### Request Structure

```json
{
  "newTitle": "Copy of Introduction to JavaScript Quiz"
}
```

#### Response Structure

Same as Create Exam response.

### 7. Publish Exam

**Endpoint:** `POST /exams/:id/publish`
**Authentication:** Required (JWT)
**Roles:** Admin, Editor

#### Request Structure

```json
{
  "publishImmediately": true,
  "scheduledDate": "2024-02-15T10:00:00Z"
}
```

### 8. Get Exam Questions

**Endpoint:** `GET /exams/:id/questions`
**Authentication:** Required (JWT)

#### Response Structure

```json
[
  {
    "questionId": "uuid-here",
    "examId": "uuid-here",
    "questionText": "What is JavaScript?",
    "questionType": "multiple_choice",
    "difficultyLevel": "beginner",
    "category": "javascript_basics",
    "points": 10,
    "options": [
      {
        "optionId": "uuid-here",
        "text": "A programming language",
        "isCorrect": true
      },
      {
        "optionId": "uuid-here",
        "text": "A markup language",
        "isCorrect": false
      }
    ],
    "correctAnswer": "A programming language",
    "explanation": "JavaScript is a programming language used for web development.",
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:00Z"
  }
]
```

### 9. Add Question to Exam

**Endpoint:** `POST /exams/:id/questions`
**Authentication:** Required (JWT)
**Roles:** Admin, Editor

#### Request Structure

```json
{
  "questionText": "What is JavaScript?",
  "questionType": "multiple_choice",
  "difficultyLevel": "beginner",
  "category": "javascript_basics",
  "points": 10,
  "options": [
    {
      "text": "A programming language",
      "isCorrect": true
    },
    {
      "text": "A markup language",
      "isCorrect": false
    }
  ],
  "correctAnswer": "A programming language",
  "explanation": "JavaScript is a programming language used for web development."
}
```

### 10. Update Question

**Endpoint:** `PATCH /exams/questions/:questionId`
**Authentication:** Required (JWT)
**Roles:** Admin, Editor

#### Request Structure

Same as Add Question, but all fields are optional.

### 11. Remove Question

**Endpoint:** `DELETE /exams/questions/:questionId`
**Authentication:** Required (JWT)
**Roles:** Admin, Editor

#### Response Structure

```json
{
  "message": "Question removed successfully"
}
```

### 12. Get Exam Timeslots

**Endpoint:** `GET /exams/:examId/timeslots`
**Authentication:** Required (JWT)
**Query Parameters:**

- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `status` (optional): Timeslot status filter
- `startDate` (optional): Filter by start date
- `endDate` (optional): Filter by end date

#### Response Structure

```json
{
  "items": [
    {
      "timeslotId": "uuid-here",
      "examId": "uuid-here",
      "startTime": "2024-02-15T10:00:00Z",
      "endTime": "2024-02-15T11:00:00Z",
      "maxCapacity": 30,
      "currentBookings": 15,
      "status": "available",
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z"
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 10,
  "totalPages": 1
}
```

### 13. Create Exam Timeslot

**Endpoint:** `POST /exams/:examId/timeslots`
**Authentication:** Required (JWT)
**Roles:** Admin, Editor

#### Request Structure

```json
{
  "startTime": "2024-02-15T10:00:00Z",
  "endTime": "2024-02-15T11:00:00Z",
  "maxCapacity": 30
}
```

#### Response Structure

```json
{
  "timeslotId": "uuid-here",
  "examId": "uuid-here",
  "startTime": "2024-02-15T10:00:00Z",
  "endTime": "2024-02-15T11:00:00Z",
  "maxCapacity": 30,
  "currentBookings": 0,
  "status": "available",
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

### 14. Create Multiple Timeslots

**Endpoint:** `POST /exams/:examId/timeslots/bulk`
**Authentication:** Required (JWT)
**Roles:** Admin, Editor

#### Request Structure

```json
{
  "timeslots": [
    {
      "startTime": "2024-02-15T10:00:00Z",
      "endTime": "2024-02-15T11:00:00Z",
      "maxCapacity": 30
    },
    {
      "startTime": "2024-02-16T10:00:00Z",
      "endTime": "2024-02-16T11:00:00Z",
      "maxCapacity": 30
    }
  ]
}
```

#### Response Structure

```json
{
  "created": 2,
  "timeslots": [
    {
      "timeslotId": "uuid-here",
      "examId": "uuid-here",
      "startTime": "2024-02-15T10:00:00Z",
      "endTime": "2024-02-15T11:00:00Z",
      "maxCapacity": 30,
      "status": "available"
    },
    {
      "timeslotId": "uuid-here",
      "examId": "uuid-here",
      "startTime": "2024-02-16T10:00:00Z",
      "endTime": "2024-02-16T11:00:00Z",
      "maxCapacity": 30,
      "status": "available"
    }
  ]
}
```

### 15. Generate Timeslots Automatically

**Endpoint:** `POST /exams/:examId/timeslots/generate`
**Authentication:** Required (JWT)
**Roles:** Admin, Editor

#### Request Structure

```json
{
  "startDate": "2024-02-15",
  "endDate": "2024-02-20",
  "startTime": "10:00",
  "endTime": "11:00",
  "maxCapacity": 30,
  "intervalDays": 1,
  "excludeWeekends": true
}
```

#### Response Structure

```json
{
  "generated": 5,
  "timeslots": [
    {
      "timeslotId": "uuid-here",
      "examId": "uuid-here",
      "startTime": "2024-02-15T10:00:00Z",
      "endTime": "2024-02-15T11:00:00Z",
      "maxCapacity": 30,
      "status": "available"
    }
  ]
}
```

### 16. Update Timeslot

**Endpoint:** `PATCH /exams/timeslots/:timeslotId`
**Authentication:** Required (JWT)
**Roles:** Admin, Editor

#### Request Structure

```json
{
  "startTime": "2024-02-15T10:30:00Z",
  "endTime": "2024-02-15T11:30:00Z",
  "maxCapacity": 25
}
```

### 17. Delete Timeslot

**Endpoint:** `DELETE /exams/timeslots/:timeslotId`
**Authentication:** Required (JWT)
**Roles:** Admin, Editor

#### Response Structure

```json
{
  "message": "Timeslot deleted successfully"
}
```

---

## User Management APIs

### 1. Get Users by Role

**Endpoint:** `GET /users/by-role/:role`
**Authentication:** Required (JWT)

#### Response Structure

```json
{
  "users": [
    {
      "userId": "uuid-here",
      "fullName": "John Doe",
      "email": "john.doe@example.com",
      "role": "Instructor"
    }
  ],
  "total": 1
}
```

### 2. Get User by ID

**Endpoint:** `GET /users/:id`
**Authentication:** Required (JWT)

#### Response Structure

```json
{
  "userId": "uuid-here",
  "username": "johndoe",
  "email": "john.doe@example.com",
  "fullName": "John Doe",
  "firstName": "John",
  "lastName": "Doe",
  "role": "Instructor",
  "isActive": true,
  "lastActiveAt": "2024-01-01T00:00:00Z",
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

### 3. Update User

**Endpoint:** `PUT /users/:id`
**Authentication:** Required (JWT)

#### Request Structure

```json
{
  "username": "johndoe",
  "email": "john.doe@example.com",
  "fullName": "John Doe",
  "firstName": "John",
  "lastName": "Doe",
  "isActive": true
}
```

### 4. Get User Quick Stats

**Endpoint:** `GET /users/quick-stats`
**Authentication:** Required (JWT)

#### Response Structure

```json
{
  "coursesCompleted": 5,
  "certificatesEarned": 3,
  "studyStreak": 7,
  "totalStudyTime": 120,
  "lastActivity": "2024-01-01T00:00:00Z"
}
```

---

## File Management APIs

### 1. Upload File to Course

**Endpoint:** `POST /courses/:id/files`
**Authentication:** Required (JWT)

#### Request Structure

```json
{
  "fileName": "lecture.pdf",
  "fileContent": "base64-encoded-content",
  "fileType": "application/pdf",
  "filePath": "module-1/lesson-1/lecture.pdf"
}
```

#### Response Structure

```json
{
  "fileId": "uuid-here",
  "fileName": "lecture.pdf",
  "filePath": "module-1/lesson-1/lecture.pdf",
  "fileSize": 1024000,
  "fileType": "application/pdf",
  "uploadedAt": "2024-01-01T00:00:00Z",
  "url": "https://bucket.example.com/course-materials/module-1/lesson-1/lecture.pdf"
}
```

### 2. Get File from Course

**Endpoint:** `GET /courses/:id/files/*filePath`
**Authentication:** Required (JWT)

#### Response Structure

```json
{
  "content": "file-content-as-string",
  "contentType": "application/pdf",
  "size": 1024000
}
```

### 3. List Course Files

**Endpoint:** `GET /courses/:id/files`
**Authentication:** Required (JWT)
**Query Parameters:**

- `prefix` (optional): File path prefix to filter by

#### Response Structure

```json
{
  "files": [
    "module-1/lesson-1/lecture.pdf",
    "module-1/lesson-1/video.mp4",
    "module-1/lesson-2/assignment.docx"
  ]
}
```

### 4. Delete File from Course

**Endpoint:** `DELETE /courses/:id/files/*filePath`
**Authentication:** Required (JWT)

#### Response Structure

```json
{
  "message": "File deleted successfully"
}
```

---

## Error Responses

All APIs may return the following error responses:

### 400 Bad Request

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "error": "Bad Request"
}
```

### 401 Unauthorized

```json
{
  "statusCode": 401,
  "message": "Unauthorized",
  "error": "Unauthorized"
}
```

### 403 Forbidden

```json
{
  "statusCode": 403,
  "message": "Forbidden - insufficient permissions",
  "error": "Forbidden"
}
```

### 404 Not Found

```json
{
  "statusCode": 404,
  "message": "Resource not found",
  "error": "Not Found"
}
```

### 409 Conflict

```json
{
  "statusCode": 409,
  "message": "Conflict - resource already exists",
  "error": "Conflict"
}
```

### 500 Internal Server Error

```json
{
  "statusCode": 500,
  "message": "Internal server error",
  "error": "Internal Server Error"
}
```

---

## Authentication

All instructor APIs require JWT authentication. Include the JWT token in the Authorization header:

```
Authorization: Bearer <jwt-token>
```

## Role-Based Access Control

- **Admin**: Full access to all instructor APIs
- **Editor**: Access to course and exam management APIs
- **Instructor**: Access to view and manage their own courses and exams

## Notes

1. All UUIDs should be valid UUID v4 format
2. All dates should be in ISO 8601 format (YYYY-MM-DDTHH:mm:ss.sssZ)
3. File uploads support base64 encoding for the file content
4. Pagination is 1-based (page 1, 2, 3, etc.)
5. All optional fields can be omitted from requests
6. Response structures may include additional fields not shown in examples
7. Error responses follow the standard HTTP status code conventions
8. **✅ IMPLEMENTED**: The instructor-specific course endpoints (2.1 and 2.2) are now available
