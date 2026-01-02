# Assessment Tracking API Documentation

## Overview

The Assessment Tracking API allows instructors and admins to view and grade learner exam submissions. The system supports viewing all submissions in a grid format and provides detailed views for practicum exams with questions, marks, and rubrics. Manual grading functionality enables instructors to enter marks for each question, with automatic calculation of total scores and percentages.

## Authentication

All endpoints require JWT authentication via Bearer token in the Authorization header:

```
Authorization: Bearer <token>
```

## Permissions

- **Viewing Submissions**: Requires `assessment.view` permission
- **Grading Submissions**: Requires `assessment.grade` permission

## Base URL

```
/api/exams
```

---

## Endpoints

### 1. Get All Submissions

Retrieve a paginated list of all exam submissions with filtering options.

**Endpoint:** `GET /exams/submissions`

**Permissions Required:** `assessment.view`

**Query Parameters:**

| Parameter | Type | Required | Description | Example |
|-----------|------|----------|-------------|---------|
| `page` | number | No | Page number for pagination (default: 1) | `1` |
| `limit` | number | No | Number of items per page (default: 10) | `10` |
| `learnerId` | string (UUID) | No | Filter by learner user ID | `123e4567-e89b-12d3-a456-426614174000` |
| `courseId` | string (UUID) | No | Filter by course ID | `123e4567-e89b-12d3-a456-426614174001` |
| `examCategory` | string | No | Filter by exam category (`practicum`, `proctored`, `practice_assignment`, `pre_assessment`, `post_assessment`) | `practicum` |
| `status` | string | No | Filter by status (`graded`, `pending`) | `graded` |
| `search` | string | No | Search by learner name or course name | `John Doe` |

**Request Example:**

```http
GET /api/exams/submissions?page=1&limit=10&status=pending&examCategory=practicum
Authorization: Bearer <token>
```

**Response Structure:**

```typescript
{
  items: [
    {
      instanceId: string;           // Exam instance ID
      learnerName: string;          // Full name of learner
      learnerId: string;            // Learner user ID
      courseName: string;           // Course title
      courseId: string;             // Course ID
      assessmentType: string;       // "Practicum", "Proctored", etc.
      submittedAt: Date;            // Submission timestamp
      grade: string | null;         // Score/percentage or null if not graded
      status: "Graded" | "Pending"; // Submission status
      attemptNumber: number;        // Attempt number (1, 2, 3, etc.)
      examId: string;               // Exam ID
      examTitle: string;            // Exam title
    }
  ],
  total: number;                    // Total number of submissions
  page: number;                     // Current page number
  limit: number;                    // Items per page
  totalPages: number;               // Total number of pages
}
```

**Response Example:**

```json
{
  "items": [
    {
      "instanceId": "550e8400-e29b-41d4-a716-446655440000",
      "learnerName": "Noah Carter",
      "learnerId": "123e4567-e89b-12d3-a456-426614174000",
      "courseName": "Intro to Python",
      "courseId": "223e4567-e89b-12d3-a456-426614174001",
      "assessmentType": "Practicum",
      "submittedAt": "2026-01-01T17:00:00.000Z",
      "grade": "85.5",
      "status": "Graded",
      "attemptNumber": 1,
      "examId": "323e4567-e89b-12d3-a456-426614174002",
      "examTitle": "Python Fundamentals Practicum"
    },
    {
      "instanceId": "660e8400-e29b-41d4-a716-446655440001",
      "learnerName": "Charlie Kim",
      "learnerId": "423e4567-e89b-12d3-a456-426614174003",
      "courseName": "System Design",
      "courseId": "523e4567-e89b-12d3-a456-426614174004",
      "assessmentType": "Proctored",
      "submittedAt": "2026-08-04T17:00:00.000Z",
      "grade": null,
      "status": "Pending",
      "attemptNumber": 1,
      "examId": "623e4567-e89b-12d3-a456-426614174005",
      "examTitle": "System Design Final Exam"
    }
  ],
  "total": 2,
  "page": 1,
  "limit": 10,
  "totalPages": 1
}
```

**Status Codes:**

- `200 OK` - Success
- `401 Unauthorized` - Missing or invalid authentication token
- `403 Forbidden` - Insufficient permissions

**Notes:**

- **Grade Format**: 
  - If `score` exists: displays raw score (e.g., "85.5")
  - If only `percentage` exists: displays percentage (e.g., "85.5%")
  - If neither exists: `null` (not graded yet)
- **Status Mapping**:
  - `GRADED` → "Graded"
  - `SUBMITTED` → "Pending"
- **Permission Filtering**:
  - **Instructors**: Only see submissions from courses they teach
  - **Organization Admins**: See all submissions in their organization
  - **Superadmins**: See all submissions across all organizations

---

### 2. Get Practicum Submission Details

Retrieve detailed information about a specific practicum exam submission, including questions, learner answers, marks, and rubrics.

**Endpoint:** `GET /exams/submissions/practicum/:instanceId`

**Permissions Required:** `assessment.view`

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `instanceId` | string (UUID) | Yes | Exam instance ID |

**Request Example:**

```http
GET /api/exams/submissions/practicum/550e8400-e29b-41d4-a716-446655440000
Authorization: Bearer <token>
```

**Response Structure:**

```typescript
{
  instanceId: string;
  learner: {
    userId: string;
    fullName: string;
    email: string;
  };
  exam: {
    examId: string;
    title: string;
    duration: number;        // Duration in minutes
    passingScore: number;   // Passing score percentage
    maxAttempts: number;     // Maximum attempts (-1 for unlimited)
    examScore: number;       // Total exam score (max marks)
  };
  submission: {
    attemptNumber: number;
    submittedAt: Date;
    gradedAt: Date | null;
    score: number | null;
    percentage: number | null;
    passed: boolean | null;
    status: string;
    answers: any;            // User's answers (JSON object)
    grading: any;            // Grading details (JSON object)
    feedback: string | null;
  };
  questions: [
    {
      id: string;           // Question ID
      content: string;       // Question content (rich text)
      maxMarks: number;      // Maximum marks for this question
      awardedMarks: number | null;  // Marks awarded (null if not graded)
      order: number;         // Question order
      required: boolean;     // Whether question is required
      userAnswer: any;       // Learner's answer
      grading: any;          // Grading details for this question
    }
  ];
  rubric: {
    criteria: any;           // Rubric criteria (JSON object)
    totalPoints: number;     // Total points in rubric
  } | null;
  summary: {
    duration: number;       // Duration in minutes
    questionsCount: number; // Number of questions
    maxMarks: number;       // Maximum marks
    passingScore: number;   // Passing score percentage
    maxAttempts: string;    // "Unlimited" or number as string
  };
}
```

**Response Example:**

```json
{
  "instanceId": "550e8400-e29b-41d4-a716-446655440000",
  "learner": {
    "userId": "123e4567-e89b-12d3-a456-426614174000",
    "fullName": "Noah Carter",
    "email": "noah.carter@example.com"
  },
  "exam": {
    "examId": "323e4567-e89b-12d3-a456-426614174002",
    "title": "Python Fundamentals Practicum",
    "duration": 30,
    "passingScore": 70,
    "maxAttempts": -1,
    "examScore": 15
  },
  "submission": {
    "attemptNumber": 1,
    "submittedAt": "2026-01-01T17:00:00.000Z",
    "gradedAt": "2026-01-02T10:30:00.000Z",
    "score": 13,
    "percentage": 86.67,
    "passed": true,
    "status": "graded",
    "answers": {
      "q1": "I often think about how to make apps or websites easier to use. I focus on user experience and accessibility.",
      "q2": "I prefer working in teams because collaboration leads to better solutions."
    },
    "grading": {
      "q1": {
        "awardedMarks": 8,
        "maxMarks": 10,
        "feedback": "Good understanding of UX principles"
      },
      "q2": {
        "awardedMarks": 5,
        "maxMarks": 5,
        "feedback": "Excellent answer"
      }
    },
    "feedback": "Overall good performance. Well done!"
  },
  "questions": [
    {
      "id": "q1",
      "content": "I often think about how to make apps or websites easier to use?",
      "maxMarks": 10,
      "awardedMarks": 8,
      "order": 1,
      "required": true,
      "userAnswer": "I often think about how to make apps or websites easier to use. I focus on user experience and accessibility.",
      "grading": {
        "awardedMarks": 8,
        "maxMarks": 10,
        "feedback": "Good understanding of UX principles"
      }
    },
    {
      "id": "q2",
      "content": "Do you prefer working individually or in teams?",
      "maxMarks": 5,
      "awardedMarks": 5,
      "order": 2,
      "required": true,
      "userAnswer": "I prefer working in teams because collaboration leads to better solutions.",
      "grading": {
        "awardedMarks": 5,
        "maxMarks": 5,
        "feedback": "Excellent answer"
      }
    }
  ],
  "rubric": {
    "criteria": {
      "understanding": {
        "maxPoints": 5,
        "description": "Demonstrates understanding of concepts"
      },
      "clarity": {
        "maxPoints": 5,
        "description": "Clear and well-structured response"
      },
      "examples": {
        "maxPoints": 5,
        "description": "Provides relevant examples"
      }
    },
    "totalPoints": 15
  },
  "summary": {
    "duration": 30,
    "questionsCount": 2,
    "maxMarks": 15,
    "passingScore": 70,
    "maxAttempts": "Unlimited"
  }
}
```

**Status Codes:**

- `200 OK` - Success
- `400 Bad Request` - Not a practicum exam
- `401 Unauthorized` - Missing or invalid authentication token
- `403 Forbidden` - Insufficient permissions or not authorized to view this submission
- `404 Not Found` - Submission not found

**Notes:**

- This endpoint is **only for practicum exams**. Other exam types will return a 400 error.
- Questions are sorted by `order` field.
- `awardedMarks` will be `null` if the question hasn't been graded yet.
- The `rubric` field may be `null` if no rubric is configured for the exam.

---

### 3. Grade Submission

Manually grade a submission by entering marks for each question. The system automatically calculates total score, percentage, and pass/fail status.

**Endpoint:** `PATCH /exams/submissions/:instanceId/grade`

**Permissions Required:** `assessment.grade`

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `instanceId` | string (UUID) | Yes | Exam instance ID |

**Request Body:**

```typescript
{
  questionGrades: [
    {
      questionId: string;        // Question ID (from exam.problem.questions[].id)
      awardedMarks: number;       // Marks awarded (0 to maxMarks)
      feedback?: string;          // Optional feedback for this question
    }
  ],
  overallFeedback?: string;       // Optional overall feedback
}
```

**Request Example:**

```http
PATCH /api/exams/submissions/550e8400-e29b-41d4-a716-446655440000/grade
Authorization: Bearer <token>
Content-Type: application/json

{
  "questionGrades": [
    {
      "questionId": "q1",
      "awardedMarks": 8,
      "feedback": "Good understanding of UX principles, but could provide more examples."
    },
    {
      "questionId": "q2",
      "awardedMarks": 5,
      "feedback": "Excellent answer demonstrating strong collaboration skills."
    }
  ],
  "overallFeedback": "Overall good performance. Well done! Continue to work on providing concrete examples."
}
```

**Response Structure:**

```typescript
{
  instanceId: string;
  score: number;              // Total score calculated from question marks
  percentage: number;         // Percentage calculated (score / maxMarks * 100)
  passed: boolean;            // Whether percentage >= passingScore
  status: "Graded";          // Always "Graded" after successful grading
  gradedAt: Date;            // Grading timestamp
  feedback: string | null;   // Overall feedback
}
```

**Response Example:**

```json
{
  "instanceId": "550e8400-e29b-41d4-a716-446655440000",
  "score": 13,
  "percentage": 86.67,
  "passed": true,
  "status": "Graded",
  "gradedAt": "2026-01-02T10:30:00.000Z",
  "feedback": "Overall good performance. Well done! Continue to work on providing concrete examples."
}
```

**Status Codes:**

- `200 OK` - Successfully graded
- `400 Bad Request` - Invalid grading data (missing required questions, invalid marks, etc.)
- `401 Unauthorized` - Missing or invalid authentication token
- `403 Forbidden` - Insufficient permissions or not authorized to grade this submission
- `404 Not Found` - Submission not found

**Validation Rules:**

1. **Required Questions**: All required questions (where `required !== false`) must have `awardedMarks` provided.
2. **Marks Range**: `awardedMarks` must be between `0` and `maxMarks` (inclusive) for each question.
3. **Submission Status**: Submission must be in `SUBMITTED` or `GRADED` status (allows re-grading).
4. **Question IDs**: All `questionId` values must exist in the exam's questions.

**Error Response Examples:**

**Missing Required Question:**

```json
{
  "statusCode": 400,
  "message": "Required question q1 must have marks assigned",
  "error": "Bad Request"
}
```

**Invalid Marks Range:**

```json
{
  "statusCode": 400,
  "message": "Awarded marks for question q1 must be between 0 and 10",
  "error": "Bad Request"
}
```

**Question Not Found:**

```json
{
  "statusCode": 400,
  "message": "Question invalid-id not found in exam",
  "error": "Bad Request"
}
```

**Calculation Logic:**

1. **Total Score**: Sum of all `awardedMarks` from `questionGrades`
2. **Percentage**: `(totalScore / exam.examScore) * 100`
3. **Pass/Fail**: `percentage >= exam.passingScore`

**Notes:**

- You can **re-grade** a submission by calling this endpoint again with updated marks.
- The `grading` field in `ExamInstance` is updated with question-level marks and feedback.
- The submission status is automatically changed to `GRADED` after successful grading.
- `gradedAt` timestamp is set to the current time when grading is completed.

---

## Permission-Based Access Control

### Instructor Access

- Can view and grade submissions **only from courses they teach**
- Filtered by: `exam.instructorId = currentUser.userId` OR `exam.createdBy = currentUser.userId`

### Organization Admin Access

- Can view and grade submissions **from all courses in their organization**
- Filtered by: `exam.organizationId IN (user's organization IDs)` OR `course.organizationId IN (user's organization IDs)`

### Superadmin Access

- Can view and grade submissions **from all courses across all organizations**
- No filtering applied

---

## Data Models

### Assessment Submission Item

Represents a single submission in the list view.

```typescript
interface AssessmentSubmissionItem {
  instanceId: string;
  learnerName: string;
  learnerId: string;
  courseName: string;
  courseId: string;
  assessmentType: string;        // "Practicum", "Proctored", etc.
  submittedAt: Date;
  grade: string | null;          // Score/percentage or null
  status: "Graded" | "Pending";
  attemptNumber: number;
  examId: string;
  examTitle: string;
}
```

### Question Detail

Represents a question with learner answer and grading information.

```typescript
interface QuestionDetail {
  id: string;                    // Question ID
  content: string;               // Question content (rich text)
  maxMarks: number;             // Maximum marks
  awardedMarks: number | null;  // Marks awarded (null if not graded)
  order: number;                // Question order
  required: boolean;             // Whether required
  userAnswer: any;              // Learner's answer
  grading: any;                 // Grading details
}
```

### Grading Structure

The `grading` field in `ExamInstance` stores question-level grading information:

```typescript
{
  [questionId: string]: {
    awardedMarks: number;
    maxMarks: number;
    feedback: string | null;
  }
}
```

---

## Common Use Cases

### 1. View All Pending Submissions

```http
GET /api/exams/submissions?status=pending&page=1&limit=20
```

### 2. View Submissions for a Specific Course

```http
GET /api/exams/submissions?courseId=223e4567-e89b-12d3-a456-426614174001
```

### 3. Search for Submissions by Learner Name

```http
GET /api/exams/submissions?search=John%20Doe
```

### 4. View Practicum Submission and Grade It

```http
# Step 1: Get submission details
GET /api/exams/submissions/practicum/550e8400-e29b-41d4-a716-446655440000

# Step 2: Grade the submission
PATCH /api/exams/submissions/550e8400-e29b-41d4-a716-446655440000/grade
{
  "questionGrades": [
    { "questionId": "q1", "awardedMarks": 8, "feedback": "Good work" },
    { "questionId": "q2", "awardedMarks": 5 }
  ],
  "overallFeedback": "Well done!"
}
```

### 5. Filter by Exam Category

```http
GET /api/exams/submissions?examCategory=practicum&status=graded
```

---

## Error Handling

All endpoints follow standard HTTP status codes:

- **200 OK**: Request successful
- **400 Bad Request**: Invalid request data or validation error
- **401 Unauthorized**: Missing or invalid authentication
- **403 Forbidden**: Insufficient permissions
- **404 Not Found**: Resource not found
- **500 Internal Server Error**: Server error

Error responses follow this format:

```json
{
  "statusCode": 400,
  "message": "Error message describing what went wrong",
  "error": "Error Type"
}
```

---

## Learner Endpoints

### Get My Exam Submissions

**Endpoint**: `GET /api/exams/my-submissions`

Get all exam/assessment submissions made by the current learner with filtering and pagination.

#### Request

**URL**: `GET /api/exams/my-submissions`

**Query Parameters**:

| Parameter | Type | Required | Description | Example |
|-----------|------|----------|-------------|---------|
| `page` | number | No | Page number (default: 1) | `1` |
| `limit` | number | No | Items per page (default: 10) | `10` |
| `courseId` | string (UUID) | No | Filter by course ID | `457dff19-a62a-47b5-8b80-625dceccdc86` |
| `examCategory` | string | No | Filter by exam category (`practicum`, `proctored`, etc.) | `practicum` |
| `status` | string | No | Filter by status (`graded`, `pending`) | `graded` |

**Headers**:
```
Authorization: Bearer {jwt_token}
```

#### Response

**Success (200 OK)**:
```json
{
  "items": [
    {
      "instanceId": "uuid-here",
      "courseName": "Introduction to JavaScript",
      "courseId": "457dff19-a62a-47b5-8b80-625dceccdc86",
      "assessmentType": "Practicum",
      "submittedAt": "2025-01-20T10:30:00Z",
      "grade": "85",
      "status": "Graded",
      "attemptNumber": 1,
      "examId": "exam-uuid",
      "examTitle": "JavaScript Fundamentals Practicum"
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 10,
  "totalPages": 1
}
```

### Get My Exam Submission Detail

**Endpoint**: `GET /api/exams/my-submissions/:instanceId`

Get detailed information about a specific practicum exam submission, including questions, answers, marks, and rubrics.

#### Request

**URL**: `GET /api/exams/my-submissions/{instanceId}`

**Path Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `instanceId` | string (UUID) | Yes | Exam instance ID |

**Headers**:
```
Authorization: Bearer {jwt_token}
```

#### Response

**Success (200 OK)**:
```json
{
  "instanceId": "uuid-here",
  "learner": {
    "userId": "learner-uuid",
    "fullName": "John Doe",
    "email": "learner@example.com"
  },
  "exam": {
    "examId": "exam-uuid",
    "title": "JavaScript Fundamentals Practicum",
    "duration": 120,
    "passingScore": 70,
    "maxAttempts": 1,
    "examScore": 100
  },
  "submission": {
    "attemptNumber": 1,
    "submittedAt": "2025-01-20T10:30:00Z",
    "gradedAt": "2025-01-21T14:30:00Z",
    "score": 85,
    "percentage": 85.0,
    "passed": true,
    "status": "graded",
    "answers": {
      "q1": "My answer here"
    },
    "grading": {
      "q1": {
        "awardedMarks": 85,
        "maxMarks": 100,
        "feedback": "Good work!"
      }
    },
    "feedback": "Overall good performance."
  },
  "questions": [
    {
      "id": "q1",
      "content": "Explain the concept of closures in JavaScript.",
      "maxMarks": 100,
      "awardedMarks": 85,
      "order": 1,
      "required": true,
      "userAnswer": "My answer here",
      "grading": {
        "awardedMarks": 85,
        "maxMarks": 100,
        "feedback": "Good work!"
      }
    }
  ],
  "rubric": {
    "criteria": {
      "understanding": {
        "maxPoints": 50,
        "description": "Demonstrates understanding of the concept"
      }
    },
    "totalPoints": 100
  },
  "summary": {
    "duration": 120,
    "questionsCount": 1,
    "maxMarks": 100,
    "passingScore": 70,
    "maxAttempts": "1"
  }
}
```

**Error Responses**:

- **403 Forbidden**: User does not own this submission
- **404 Not Found**: Submission not found
- **400 Bad Request**: Submission is not a practicum exam
- **401 Unauthorized**: User not authenticated

**Note**: This endpoint is currently only available for practicum exam submissions.

---

## Notes and Best Practices

1. **Pagination**: Always use pagination for large result sets. Default limit is 10, but you can increase it up to a reasonable maximum (e.g., 100).

2. **Question IDs**: For practicum exams, question IDs come from `exam.problem.questions[].id`. If no `id` is present, use the `order` field as a string identifier.

3. **Re-grading**: You can call the grade endpoint multiple times to update marks. The system will recalculate scores and percentages.

4. **Status Updates**: After grading, the submission status automatically changes to `GRADED` and `gradedAt` is set.

5. **Grade Display**: The list view shows grades as strings. Use `null` checks in your frontend to handle ungraded submissions.

6. **Permission Checks**: The system automatically filters results based on user permissions. Instructors only see their courses, admins see their organization, and superadmins see everything.

7. **Multiple Attempts**: Each attempt is tracked separately with `attemptNumber`. All attempts are shown in the list view.

---

## Integration Examples

### JavaScript/TypeScript (Fetch API)

```typescript
// Get all submissions
const response = await fetch('/api/exams/submissions?status=pending', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});
const data = await response.json();

// Get practicum submission details
const detailResponse = await fetch(
  `/api/exams/submissions/practicum/${instanceId}`,
  {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  }
);
const submissionDetail = await detailResponse.json();

// Grade a submission
const gradeResponse = await fetch(
  `/api/exams/submissions/${instanceId}/grade`,
  {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      questionGrades: [
        { questionId: 'q1', awardedMarks: 8, feedback: 'Good work' },
        { questionId: 'q2', awardedMarks: 5 }
      ],
      overallFeedback: 'Well done!'
    })
  }
);
const gradeResult = await gradeResponse.json();
```

### cURL Examples

```bash
# Get all submissions
curl -X GET "https://api.example.com/api/exams/submissions?page=1&limit=10" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Get practicum submission details
curl -X GET "https://api.example.com/api/exams/submissions/practicum/550e8400-e29b-41d4-a716-446655440000" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Grade a submission
curl -X PATCH "https://api.example.com/api/exams/submissions/550e8400-e29b-41d4-a716-446655440000/grade" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "questionGrades": [
      {"questionId": "q1", "awardedMarks": 8, "feedback": "Good work"},
      {"questionId": "q2", "awardedMarks": 5}
    ],
    "overallFeedback": "Well done!"
  }'
```

---

## Changelog

### Version 1.0.0 (Initial Release)

- Added `GET /exams/submissions` endpoint for listing all submissions
- Added `GET /exams/submissions/practicum/:instanceId` endpoint for detailed practicum view
- Added `PATCH /exams/submissions/:instanceId/grade` endpoint for manual grading
- Implemented permission-based filtering
- Implemented automatic score and percentage calculation

