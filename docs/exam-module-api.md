# Exam Module API Documentation

## Overview

The Exam Module provides comprehensive APIs for creating, managing, and administering exams in the Stellar LMS platform. The module supports a 4-tab exam creation process:

1. **Exam Details Tab** - Basic exam configuration
2. **Assessment Tab** - Question management and configuration
3. **Rubrics Tab** - Grading rubrics for subjective questions
4. **Preview & Publish Tab** - Review and publishing functionality

## Authentication & Authorization

All exam endpoints require JWT authentication. Different endpoints have different authorization requirements:

- **Admin/Editor**: Can create, edit, and manage exams
- **All Users**: Can take exams and view their instances

## Base URL

```
POST /exams
```

## Exam Details Tab - CRUD Operations

### Create Exam

**POST** `/exams`

Create a new exam with basic details.

**Authorization**: Admin, Editor

**Request Body:**
```json
{
  "title": "JavaScript Fundamentals Quiz",
  "description": "Test your knowledge of JavaScript basics",
  "examType": "quiz",
  "maxAttempts": 3,
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "passingScore": 70.0,
  "duration": 60,
  "examDate": "2024-02-15T10:00:00Z",
  "instructions": "Read all questions carefully before answering"
}
```

**Response:**
```json
{
  "examId": "exam-123",
  "title": "JavaScript Fundamentals Quiz",
  "description": "Test your knowledge of JavaScript basics",
  "examType": "quiz",
  "maxAttempts": 3,
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "passingScore": 70.0,
  "duration": 60,
  "examDate": "2024-02-15T10:00:00Z",
  "instructions": "Read all questions carefully before answering",
  "status": "draft",
  "instructorId": "instructor-123",
  "createdAt": "2024-01-15T10:00:00Z",
  "updatedAt": "2024-01-15T10:00:00Z"
}
```

### Get All Exams

**GET** `/exams`

Retrieve paginated list of exams with filtering options.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `search` (optional): Search term for title/description
- `status` (optional): Filter by status (draft, published, scheduled, archived)
- `courseId` (optional): Filter by course ID

**Response:**
```json
{
  "items": [
    {
      "examId": "exam-123",
      "title": "JavaScript Fundamentals Quiz",
      "examType": "quiz",
      "status": "draft",
      "duration": 60,
      "examDate": "2024-02-15T10:00:00Z",
      "course": {
        "courseId": "course-123",
        "title": "JavaScript Course"
      },
      "instructor": {
        "userId": "instructor-123",
        "firstName": "John",
        "lastName": "Doe"
      }
    }
  ],
  "total": 1
}
```

### Get Exam by ID

**GET** `/exams/:id`

Retrieve detailed exam information including questions and rubrics.

**Response:**
```json
{
  "examId": "exam-123",
  "title": "JavaScript Fundamentals Quiz",
  "description": "Test your knowledge of JavaScript basics",
  "examType": "quiz",
  "maxAttempts": 3,
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "passingScore": 70.0,
  "duration": 60,
  "examDate": "2024-02-15T10:00:00Z",
  "instructions": "Read all questions carefully before answering",
  "status": "draft",
  "instructorId": "instructor-123",
  "course": {
    "courseId": "course-123",
    "title": "JavaScript Course"
  },
  "instructor": {
    "userId": "instructor-123",
    "firstName": "John",
    "lastName": "Doe"
  },
  "questions": [
    {
      "questionId": "question-123",
      "questionText": "What is the correct way to declare a variable in JavaScript?",
      "questionType": "multiple_choice",
      "points": 5,
      "order": 1,
      "options": {
        "A": "var x = 5;",
        "B": "let x = 5;",
        "C": "const x = 5;",
        "D": "All of the above"
      },
      "correctAnswer": { "answer": "B" },
      "explanation": "let is the modern way to declare variables"
    }
  ],
  "rubrics": [
    {
      "rubricId": "rubric-123",
      "title": "Essay Grading Rubric",
      "description": "Rubric for grading essay questions",
      "criteria": {
        "content": { "maxPoints": 40, "criteria": "Relevance and depth" },
        "structure": { "maxPoints": 30, "criteria": "Organization" },
        "grammar": { "maxPoints": 20, "criteria": "Grammar and spelling" },
        "creativity": { "maxPoints": 10, "criteria": "Originality" }
      },
      "totalPoints": 100
    }
  ]
}
```

### Update Exam

**PATCH** `/exams/:id`

Update exam details (only allowed for draft exams).

**Authorization**: Admin, Editor

**Request Body:**
```json
{
  "title": "Updated JavaScript Quiz",
  "duration": 90,
  "passingScore": 75.0
}
```

### Delete Exam

**DELETE** `/exams/:id`

Delete an exam (only allowed if no attempts exist).

**Authorization**: Admin, Editor

## Assessment Tab - Question Management

### Add Question

**POST** `/exams/:id/questions`

Add a question to an exam.

**Authorization**: Admin, Editor

**Request Body:**
```json
{
  "questionText": "What is the correct way to declare a variable in JavaScript?",
  "questionType": "multiple_choice",
  "points": 5,
  "order": 1,
  "options": {
    "A": "var x = 5;",
    "B": "let x = 5;",
    "C": "const x = 5;",
    "D": "All of the above"
  },
  "correctAnswer": { "answer": "B" },
  "explanation": "let is the modern way to declare variables",
  "isRequired": true
}
```

**Question Types Supported:**
- `multiple_choice`: Multiple choice questions
- `true_false`: True/False questions
- `essay`: Essay questions (requires rubric)
- `short_answer`: Short answer questions
- `matching`: Matching questions
- `fill_in_the_blank`: Fill in the blank questions
- `numerical`: Numerical answer questions

### Update Question

**PATCH** `/exams/questions/:questionId`

Update an existing question.

**Authorization**: Admin, Editor

**Request Body:**
```json
{
  "questionText": "Updated question text",
  "points": 10
}
```

### Remove Question

**DELETE** `/exams/questions/:questionId`

Remove a question from an exam.

**Authorization**: Admin, Editor

## Rubrics Tab - Rubric Management

### Add Rubric

**POST** `/exams/:id/rubrics`

Add a grading rubric to an exam.

**Authorization**: Admin, Editor

**Request Body:**
```json
{
  "title": "Essay Grading Rubric",
  "description": "Rubric for grading essay questions",
  "criteria": {
    "content": {
      "maxPoints": 40,
      "criteria": "Relevance and depth of content"
    },
    "structure": {
      "maxPoints": 30,
      "criteria": "Organization and flow"
    },
    "grammar": {
      "maxPoints": 20,
      "criteria": "Grammar and spelling"
    },
    "creativity": {
      "maxPoints": 10,
      "criteria": "Originality and creativity"
    }
  },
  "totalPoints": 100,
  "instructions": "Grade each criterion independently and sum the points"
}
```

### Update Rubric

**PATCH** `/exams/rubrics/:rubricId`

Update an existing rubric.

**Authorization**: Admin, Editor

**Request Body:**
```json
{
  "title": "Updated Rubric Title",
  "totalPoints": 120
}
```

### Remove Rubric

**DELETE** `/exams/rubrics/:rubricId`

Remove a rubric from an exam.

**Authorization**: Admin, Editor

## Preview & Publish Tab - Publishing and Scheduling

### Publish Exam

**POST** `/exams/:id/publish`

Publish an exam immediately or schedule it for later.

**Authorization**: Admin, Editor

**Request Body:**
```json
{
  "status": "published",
  "isActive": true
}
```

**Publishing Options:**
- `status`: "published" (immediate) or "scheduled" (future)
- `scheduledFor`: Date/time for scheduled exams (ISO string)
- `isActive`: Whether the exam is active for students

**Response:**
```json
{
  "examId": "exam-123",
  "title": "JavaScript Fundamentals Quiz",
  "status": "published",
  "publishedAt": "2024-01-15T10:00:00Z",
  "isActive": true
}
```

## Student Exam Taking

### Start Exam

**POST** `/exams/:id/start`

Start taking an exam (creates an exam instance).

**Response:**
```json
{
  "instanceId": "instance-123",
  "examId": "exam-123",
  "userId": "user-123",
  "attemptNumber": 1,
  "status": "started",
  "startedAt": "2024-01-15T10:00:00Z"
}
```

### Submit Exam

**POST** `/exams/instances/:instanceId/submit`

Submit exam answers.

**Request Body:**
```json
{
  "answers": {
    "question-123": "B",
    "question-124": "This is my essay answer...",
    "question-125": "42"
  }
}
```

**Response:**
```json
{
  "instanceId": "instance-123",
  "status": "submitted",
  "submittedAt": "2024-01-15T10:30:00Z",
  "timeSpent": 1800
}
```

## Analytics and Reports

### Get Exam Analytics

**GET** `/exams/:id/analytics`

Get comprehensive analytics for an exam.

**Authorization**: Admin, Editor

**Response:**
```json
{
  "examId": "exam-123",
  "title": "JavaScript Fundamentals Quiz",
  "totalAttempts": 25,
  "completedAttempts": 22,
  "averageScore": 78.5,
  "passRate": 85.0,
  "status": "published"
}
```

### Get User's Exam Instances

**GET** `/exams/instances/my`

Get current user's exam instances.

**Response:**
```json
[
  {
    "instanceId": "instance-123",
    "examId": "exam-123",
    "attemptNumber": 1,
    "status": "submitted",
    "startedAt": "2024-01-15T10:00:00Z",
    "submittedAt": "2024-01-15T10:30:00Z",
    "score": 85.0,
    "percentage": 85.0,
    "passed": true,
    "timeSpent": 1800
  }
]
```

## Data Models

### Exam Entity

```typescript
interface Exam {
  examId: string;
  title: string;
  description?: string;
  examType: 'quiz' | 'midterm' | 'final' | 'assignment' | 'certification';
  maxAttempts: number;
  courseId: string;
  passingScore: number;
  duration: number; // minutes
  examDate: Date;
  instructions?: string;
  status: 'draft' | 'published' | 'scheduled' | 'archived';
  publishedAt?: Date;
  scheduledFor?: Date;
  isActive: boolean;
  instructorId: string;
  createdAt: Date;
  updatedAt: Date;
  course?: Course;
  instructor?: User;
  questions?: ExamQuestion[];
  rubrics?: ExamRubric[];
  instances?: ExamInstance[];
}
```

### ExamQuestion Entity

```typescript
interface ExamQuestion {
  questionId: string;
  examId: string;
  questionText: string;
  questionType: 'multiple_choice' | 'true_false' | 'essay' | 'short_answer' | 'matching' | 'fill_in_the_blank' | 'numerical';
  points: number;
  order: number;
  options?: any; // For multiple choice, true/false, matching
  correctAnswer?: any; // Structured answer data
  explanation?: string;
  isRequired: boolean;
  timeLimit?: number; // seconds
  rubricId?: string; // For essay questions
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

### ExamRubric Entity

```typescript
interface ExamRubric {
  rubricId: string;
  examId: string;
  title: string;
  description?: string;
  criteria: any; // Structured rubric criteria with points
  totalPoints: number;
  instructions?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

### ExamInstance Entity

```typescript
interface ExamInstance {
  instanceId: string;
  examId: string;
  userId: string;
  attemptNumber: number;
  status: 'started' | 'in_progress' | 'submitted' | 'graded' | 'timed_out' | 'abandoned';
  startedAt: Date;
  submittedAt?: Date;
  gradedAt?: Date;
  score?: number;
  percentage?: number;
  passed?: boolean;
  answers?: any; // Student's answers
  grading?: any; // Grading details and feedback
  feedback?: string;
  timeSpent?: number; // seconds
  isLate: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

## Error Responses

### 400 Bad Request

```json
{
  "statusCode": 400,
  "message": "Cannot update a published exam",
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
  "message": "Forbidden resource",
  "error": "Forbidden"
}
```

### 404 Not Found

```json
{
  "statusCode": 404,
  "message": "Exam with ID exam-123 not found",
  "error": "Not Found"
}
```

### 409 Conflict

```json
{
  "statusCode": 409,
  "message": "Exam with this title already exists",
  "error": "Conflict"
}
```

## Business Rules

### Exam Creation and Management

1. **Title Uniqueness**: Exam titles must be unique across the system
2. **Published Exam Protection**: Published exams cannot be modified (questions, rubrics, basic details)
3. **Question Requirements**: Exams must have at least one question before publishing
4. **Attempt Limits**: Students cannot exceed the maximum number of attempts
5. **Active Session Prevention**: Students cannot have multiple active exam sessions

### Question Types and Validation

1. **Multiple Choice**: Requires options and correct answer
2. **Essay Questions**: Can be linked to rubrics for grading
3. **Time Limits**: Individual questions can have time limits
4. **Point Values**: All questions must have positive point values

### Grading and Scoring

1. **Automatic Grading**: Objective questions (multiple choice, true/false) are graded automatically
2. **Manual Grading**: Subjective questions (essay, short answer) require manual grading
3. **Rubric Scoring**: Essay questions use rubrics for consistent grading
4. **Pass/Fail Calculation**: Based on passing score percentage

### Scheduling and Availability

1. **Immediate Publishing**: Exams can be published immediately
2. **Future Scheduling**: Exams can be scheduled for specific dates/times
3. **Access Control**: Only published and scheduled exams are available to students
4. **Time Tracking**: Exam instances track time spent and enforce duration limits

## Best Practices

### For Instructors/Admins

1. **Plan Questions**: Design questions with clear learning objectives
2. **Use Rubrics**: Create detailed rubrics for subjective questions
3. **Test Exams**: Preview exams before publishing
4. **Monitor Analytics**: Use analytics to improve exam quality
5. **Set Realistic Limits**: Configure appropriate time limits and attempt counts

### For Students

1. **Read Instructions**: Carefully read exam instructions before starting
2. **Manage Time**: Monitor time remaining during the exam
3. **Save Progress**: Ensure answers are saved before submitting
4. **Review Answers**: Use any remaining time to review responses

## Security Considerations

1. **Input Validation**: All user inputs are validated and sanitized
2. **Access Control**: Role-based access control for all operations
3. **Data Integrity**: Foreign key constraints ensure data consistency
4. **Audit Trail**: All exam activities are logged for audit purposes
5. **Session Management**: Secure session handling for exam instances

## Performance Considerations

1. **Pagination**: Large result sets are paginated
2. **Indexing**: Database indexes optimize query performance
3. **Caching**: Frequently accessed data can be cached
4. **Async Processing**: Heavy operations are processed asynchronously
5. **Resource Limits**: File uploads and data sizes are limited

## Future Enhancements

1. **Question Banks**: Reusable question libraries
2. **Randomization**: Question and answer option randomization
3. **Proctoring**: Advanced proctoring features
4. **Analytics Dashboard**: Enhanced reporting and analytics
5. **Mobile Support**: Mobile-optimized exam taking
6. **Offline Support**: Offline exam taking with sync
7. **Integration**: Third-party LMS integrations
8. **Accessibility**: Enhanced accessibility features 