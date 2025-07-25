# Exam Module API Documentation

## Overview

The Exam Module provides comprehensive APIs for creating, managing, and administering exams in the Stellar LMS platform. The module supports different exam types with varying workflows:

### **Practicum Exams** (4-tab single-screen interface)
1. **Exam Details Tab** - Basic exam configuration
2. **Assessment Tab** - Single programming problem definition
3. **Rubrics Tab** - Grading criteria for the problem
4. **Preview & Publish Tab** - Review and publishing functionality

### **Proctored Exams** (3-tab interface)
1. **Exam Details Tab** - Basic exam configuration
2. **Questions Tab** - Multiple question management
3. **Preview & Publish Tab** - Review and publishing functionality

### **Practice Assignment Exams** (3-tab interface)
1. **Exam Details Tab** - Basic exam configuration
2. **Questions Tab** - Multiple question management
3. **Preview & Publish Tab** - Review and publishing functionality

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

## Practicum Exams - 4-Tab Single-Screen Interface

Practicum exams are designed for programming and practical assessments with a single programming problem. They use a 4-tab interface where all data is managed within a single exam entity.

### Authentication & Authorization

All practicum exam endpoints require JWT authentication with Bearer token.

**Authorization Requirements:**
- **Admin/Editor**: Can create, edit, and manage practicum exams
- **Students**: Can take practicum exams and view their instances

### Base URL

```
POST /exams/practicum
```

### 1. Exam Creation & Management

#### Create Practicum Exam

**POST** `/exams/practicum`

Create a new practicum exam with basic details.

**Authorization**: Admin, Editor

**Request Body:**
```json
{
  "title": "Build a Functional Tic Tac Toe Game Engine",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "duration": 30,
  "examType": "practicum",
  "examScore": 20,
  "passingScore": 70,
  "examDate": "2024-02-15T10:00:00Z",
  "maxAttempts": -1,
  "instructions": "Complete the programming challenge within the time limit",
  "description": "This practicum tests your ability to implement game logic"
}
```

**Response:**
```json
{
  "examId": "exam-123",
  "title": "Build a Functional Tic Tac Toe Game Engine",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "duration": 30,
  "examType": "practicum",
  "examScore": 20,
  "passingScore": 70,
  "examDate": "2024-02-15T10:00:00Z",
  "maxAttempts": -1,
  "instructions": "Complete the programming challenge within the time limit",
  "description": "This practicum tests your ability to implement game logic",
  "status": "draft",
  "problem": null,
  "rubric": null,
  "createdAt": "2024-01-15T10:00:00Z",
  "updatedAt": "2024-01-15T10:00:00Z"
}
```

#### Get Practicum Exam by ID (Complete with all tabs data)

**GET** `/exams/practicum/{examId}`

Retrieve a complete practicum exam with all tab data.

**Authorization**: Admin, Editor, Student (for published exams)

**Response:**
```json
{
  "examId": "exam-123",
  "title": "Build a Functional Tic Tac Toe Game Engine",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "duration": 30,
  "examType": "practicum",
  "examScore": 20,
  "passingScore": 70,
  "examDate": "2024-02-15T10:00:00Z",
  "maxAttempts": -1,
  "instructions": "Complete the programming challenge within the time limit",
  "description": "This practicum tests your ability to implement game logic",
  "status": "draft",
  "problem": {
    "problemId": "problem-123",
    "title": "Build a Functional Tic Tac Toe Game Engine",
    "description": "You are tasked with implementing the core game logic for a classic 3x3 Tic Tac Toe game. This will be part of a larger learning module on game development or algorithmic thinking. Your goal is to build a game engine that allows two players to play against each other in turns, detects winning conditions, and prevents invalid moves. You must write a program with the following features:",
    "functionalRequirements": [
      "Initialize an empty 3x3 board",
      "Alternate between Player X and Player O",
      "Accept input as a coordinate pair (row, column) for moves",
      "Validate moves: Reject moves to already occupied cells",
      "Validate moves: Reject out-of-bound moves",
      "Display the current state of the board after each move",
      "Detect and declare a winner if a player aligns three of their marks",
      "Detect and declare a draw if all cells are filled with no winner"
    ],
    "inputFormat": "The game accepts a pair of integers for each turn:\nExample:\nEnter your move (row and column): 12\n(Meaning row 1, column 2)\nThe first player is always X.",
    "outputFormat": "Display the board state after each move and declare winner/draw when appropriate",
    "testCases": [
      {
        "input": "12",
        "expectedOutput": "Board with X at position (1,2)"
      }
    ]
  },
  "rubric": {
    "rubricId": "rubric-123",
    "title": "Code Quality and Functionality Rubric",
    "criteria": {
      "functionality": {
        "maxPoints": 40,
        "criteria": "Code works correctly and handles edge cases"
      },
      "codeQuality": {
        "maxPoints": 30,
        "criteria": "Clean, readable, and well-structured code"
      },
      "documentation": {
        "maxPoints": 20,
        "criteria": "Clear comments and documentation"
      },
      "efficiency": {
        "maxPoints": 10,
        "criteria": "Optimal algorithm and performance"
      }
    },
    "totalPoints": 100,
    "instructions": "Grade each criterion independently and sum the points"
  },
  "createdAt": "2024-01-15T10:00:00Z",
  "updatedAt": "2024-01-15T10:00:00Z"
}
```

### 2. Tab 1: Exam Details - Basic Configuration

#### Update Exam Details

**PATCH** `/exams/practicum/{examId}/details`

Update basic exam configuration (Tab 1).

**Authorization**: Admin, Editor

**Request Body:**
```json
{
  "title": "Updated Tic Tac Toe Game Engine",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "duration": 45,
  "examScore": 25,
  "passingScore": 75,
  "examDate": "2024-02-20T10:00:00Z",
  "maxAttempts": 2,
  "instructions": "Updated instructions for the programming challenge",
  "description": "Updated description of the practicum"
}
```

**Response:**
```json
{
  "examId": "exam-123",
  "title": "Updated Tic Tac Toe Game Engine",
  "duration": 45,
  "examScore": 25,
  "passingScore": 75,
  "examDate": "2024-02-20T10:00:00Z",
  "maxAttempts": 2,
  "instructions": "Updated instructions for the programming challenge",
  "description": "Updated description of the practicum",
  "updatedAt": "2024-01-15T11:00:00Z"
}
```

### 3. Tab 2: Assessment - Problem Definition

#### Update Problem Definition

**PATCH** `/exams/practicum/{examId}/problem`

Update the programming problem definition (Tab 2).

**Authorization**: Admin, Editor

**Request Body:**
```json
{
  "title": "Build a Functional Tic Tac Toe Game Engine",
  "description": "You are tasked with implementing the core game logic for a classic 3x3 Tic Tac Toe game. This will be part of a larger learning module on game development or algorithmic thinking. Your goal is to build a game engine that allows two players to play against each other in turns, detects winning conditions, and prevents invalid moves. You must write a program with the following features:",
  "functionalRequirements": [
    "Initialize an empty 3x3 board",
    "Alternate between Player X and Player O",
    "Accept input as a coordinate pair (row, column) for moves",
    "Validate moves: Reject moves to already occupied cells",
    "Validate moves: Reject out-of-bound moves",
    "Display the current state of the board after each move",
    "Detect and declare a winner if a player aligns three of their marks",
    "Detect and declare a draw if all cells are filled with no winner"
  ],
  "inputFormat": "The game accepts a pair of integers for each turn:\nExample:\nEnter your move (row and column): 12\n(Meaning row 1, column 2)\nThe first player is always X.",
  "outputFormat": "Display the board state after each move and declare winner/draw when appropriate",
  "testCases": [
    {
      "input": "12",
      "expectedOutput": "Board with X at position (1,2)"
    },
    {
      "input": "21",
      "expectedOutput": "Board with O at position (2,1)"
    }
  ]
}
```

**Response:**
```json
{
  "problemId": "problem-123",
  "title": "Build a Functional Tic Tac Toe Game Engine",
  "description": "You are tasked with implementing the core game logic...",
  "functionalRequirements": [...],
  "inputFormat": "The game accepts a pair of integers...",
  "outputFormat": "Display the board state...",
  "testCases": [...],
  "updatedAt": "2024-01-15T11:30:00Z"
}
```

### 4. Tab 3: Rubrics - Grading Criteria

#### Update Rubric

**PATCH** `/exams/practicum/{examId}/rubric`

Update the grading rubric (Tab 3).

**Authorization**: Admin, Editor

**Request Body:**
```json
{
  "title": "Code Quality and Functionality Rubric",
  "criteria": {
    "functionality": {
      "maxPoints": 40,
      "criteria": "Code works correctly and handles edge cases"
    },
    "codeQuality": {
      "maxPoints": 30,
      "criteria": "Clean, readable, and well-structured code"
    },
    "documentation": {
      "maxPoints": 20,
      "criteria": "Clear comments and documentation"
    },
    "efficiency": {
      "maxPoints": 10,
      "criteria": "Optimal algorithm and performance"
    }
  },
  "totalPoints": 100,
  "instructions": "Grade each criterion independently and sum the points"
}
```

**Response:**
```json
{
  "rubricId": "rubric-123",
  "title": "Code Quality and Functionality Rubric",
  "criteria": {
    "functionality": {
      "maxPoints": 40,
      "criteria": "Code works correctly and handles edge cases"
    },
    "codeQuality": {
      "maxPoints": 30,
      "criteria": "Clean, readable, and well-structured code"
    },
    "documentation": {
      "maxPoints": 20,
      "criteria": "Clear comments and documentation"
    },
    "efficiency": {
      "maxPoints": 10,
      "criteria": "Optimal algorithm and performance"
    }
  },
  "totalPoints": 100,
  "instructions": "Grade each criterion independently and sum the points",
  "updatedAt": "2024-01-15T12:00:00Z"
}
```

### 5. Tab 4: Preview & Publish

#### Get Exam Preview (Summary)

**GET** `/exams/practicum/{examId}/preview`

Get exam summary for preview and validation (Tab 4).

**Authorization**: Admin, Editor

**Response:**
```json
{
  "examId": "exam-123",
  "summary": {
    "duration": 30,
    "problems": 1,
    "maxMarks": 20,
    "passingScore": 70,
    "attempts": "Unlimited"
  },
  "problemDetails": {
    "title": "Build a Functional Tic Tac Toe Game Engine",
    "description": "You are tasked with implementing the core game logic...",
    "functionalRequirements": [
      "Initialize an empty 3x3 board",
      "Alternate between Player X and Player O",
      "Accept input as a coordinate pair (row, column) for moves",
      "Validate moves: Reject moves to already occupied cells",
      "Validate moves: Reject out-of-bound moves",
      "Display the current state of the board after each move",
      "Detect and declare a winner if a player aligns three of their marks",
      "Detect and declare a draw if all cells are filled with no winner"
    ]
  },
  "validation": {
    "hasProblem": true,
    "hasRubric": true,
    "isComplete": true,
    "missingFields": []
  }
}
```

#### Publish Exam

**POST** `/exams/practicum/{examId}/publish`

Publish the practicum exam.

**Authorization**: Admin, Editor

**Request Body:**
```json
{
  "status": "published",
  "isActive": true
}
```

**Response:**
```json
{
  "examId": "exam-123",
  "title": "Build a Functional Tic Tac Toe Game Engine",
  "status": "published",
  "publishedAt": "2024-01-15T10:00:00Z",
  "isActive": true
}
```

### 6. Student-Facing APIs

#### Get Available Practicum Exams

**GET** `/exams/practicum/available`

Get all published practicum exams available to students.

**Authorization**: All authenticated users

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `courseId` (optional): Filter by course ID

**Response:**
```json
{
  "items": [
    {
      "examId": "exam-123",
      "title": "Build a Functional Tic Tac Toe Game Engine",
      "duration": 30,
      "examScore": 20,
      "passingScore": 70,
      "examDate": "2024-02-15T10:00:00Z",
      "maxAttempts": -1,
      "course": {
        "courseId": "course-123",
        "title": "JavaScript Programming"
      }
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 10
}
```

#### Start Practicum Exam

**POST** `/exams/practicum/{examId}/start`

Start taking a practicum exam (creates an exam instance).

**Authorization**: All authenticated users

**Response:**
```json
{
  "instanceId": "instance-123",
  "examId": "exam-123",
  "problem": {
    "title": "Build a Functional Tic Tac Toe Game Engine",
    "description": "You are tasked with implementing the core game logic...",
    "functionalRequirements": [
      "Initialize an empty 3x3 board",
      "Alternate between Player X and Player O",
      "Accept input as a coordinate pair (row, column) for moves",
      "Validate moves: Reject moves to already occupied cells",
      "Validate moves: Reject out-of-bound moves",
      "Display the current state of the board after each move",
      "Detect and declare a winner if a player aligns three of their marks",
      "Detect and declare a draw if all cells are filled with no winner"
    ],
    "inputFormat": "The game accepts a pair of integers for each turn...",
    "outputFormat": "Display the board state after each move..."
  },
  "duration": 30,
  "startedAt": "2024-01-15T10:00:00Z"
}
```

#### Submit Practicum Solution

**POST** `/exams/practicum/instances/{instanceId}/submit`

Submit solution for a practicum exam.

**Authorization**: All authenticated users

**Request Body:**
```json
{
  "solution": "function createTicTacToe() {\n  // Student's code implementation\n  const board = [['', '', ''], ['', '', ''], ['', '', '']];\n  \n  function makeMove(row, col, player) {\n    if (row < 0 || row > 2 || col < 0 || col > 2) {\n      return false; // Out of bounds\n    }\n    if (board[row][col] !== '') {\n      return false; // Already occupied\n    }\n    board[row][col] = player;\n    return true;\n  }\n  \n  function checkWinner() {\n    // Check rows, columns, and diagonals\n    // Implementation details...\n  }\n  \n  return { makeMove, checkWinner, getBoard: () => board };\n}",
  "language": "javascript",
  "timeSpent": 1800
}
```

**Response:**
```json
{
  "instanceId": "instance-123",
  "examId": "exam-123",
  "status": "submitted",
  "submittedAt": "2024-01-15T10:30:00Z",
  "timeSpent": 1800,
  "solution": "function createTicTacToe() { ... }",
  "language": "javascript"
}
```

#### Get My Practicum Exam Instances

**GET** `/exams/practicum/instances/my`

Get current user's practicum exam instances.

**Authorization**: All authenticated users

**Response:**
```json
[
  {
    "instanceId": "instance-123",
    "examId": "exam-123",
    "examTitle": "Build a Functional Tic Tac Toe Game Engine",
    "attemptNumber": 1,
    "status": "submitted",
    "startedAt": "2024-01-15T10:00:00Z",
    "submittedAt": "2024-01-15T10:30:00Z",
    "score": 85.0,
    "percentage": 85.0,
    "passed": true,
    "timeSpent": 1800,
    "feedback": "Excellent implementation! Good handling of edge cases."
  }
]
```

### 7. Grading and Analytics

#### Grade Practicum Instance

**POST** `/exams/practicum/instances/{instanceId}/grade`

Grade a submitted practicum instance.

**Authorization**: Admin, Editor

**Request Body:**
```json
{
  "scores": {
    "functionality": 35,
    "codeQuality": 28,
    "documentation": 18,
    "efficiency": 9
  },
  "totalScore": 90,
  "feedback": "Excellent implementation! Good handling of edge cases and clean code structure. Minor improvements could be made in documentation.",
  "gradedBy": "instructor-123"
}
```

**Response:**
```json
{
  "instanceId": "instance-123",
  "examId": "exam-123",
  "status": "graded",
  "score": 90.0,
  "percentage": 90.0,
  "passed": true,
  "feedback": "Excellent implementation! Good handling of edge cases and clean code structure. Minor improvements could be made in documentation.",
  "gradedAt": "2024-01-15T11:00:00Z",
  "gradedBy": "instructor-123"
}
```

#### Get Practicum Exam Analytics

**GET** `/exams/practicum/{examId}/analytics`

Get comprehensive analytics for a practicum exam.

**Authorization**: Admin, Editor

**Response:**
```json
{
  "examId": "exam-123",
  "title": "Build a Functional Tic Tac Toe Game Engine",
  "totalAttempts": 25,
  "completedAttempts": 22,
  "gradedAttempts": 20,
  "averageScore": 78.5,
  "passRate": 85.0,
  "status": "published",
  "rubricBreakdown": {
    "functionality": {
      "averageScore": 32.5,
      "maxPoints": 40
    },
    "codeQuality": {
      "averageScore": 24.2,
      "maxPoints": 30
    },
    "documentation": {
      "averageScore": 15.8,
      "maxPoints": 20
    },
    "efficiency": {
      "averageScore": 8.0,
      "maxPoints": 10
    }
  }
}
```

### Practicum Exam Data Models

#### PracticumExam Entity

```typescript
interface PracticumExam {
  examId: string;
  title: string;
  courseId: string;
  duration: number; // minutes
  examType: 'practicum';
  examScore: number;
  passingScore: number;
  examDate: Date;
  maxAttempts: number; // -1 for unlimited
  instructions?: string;
  description?: string;
  status: 'draft' | 'published' | 'scheduled' | 'archived';
  publishedAt?: Date;
  scheduledFor?: Date;
  isActive: boolean;
  instructorId: string;
  problem?: PracticumProblem;
  rubric?: PracticumRubric;
  createdAt: Date;
  updatedAt: Date;
}
```

#### PracticumProblem Entity

```typescript
interface PracticumProblem {
  problemId: string;
  examId: string;
  title: string;
  description: string;
  functionalRequirements: string[];
  inputFormat: string;
  outputFormat: string;
  testCases?: Array<{
    input: string;
    expectedOutput: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
}
```

#### PracticumRubric Entity

```typescript
interface PracticumRubric {
  rubricId: string;
  examId: string;
  title: string;
  criteria: Record<string, {
    maxPoints: number;
    criteria: string;
  }>;
  totalPoints: number;
  instructions?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

#### PracticumInstance Entity

```typescript
interface PracticumInstance {
  instanceId: string;
  examId: string;
  userId: string;
  attemptNumber: number;
  status: 'started' | 'in_progress' | 'submitted' | 'graded' | 'timed_out' | 'abandoned';
  startedAt: Date;
  submittedAt?: Date;
  gradedAt?: Date;
  solution?: string;
  language?: string;
  score?: number;
  percentage?: number;
  passed?: boolean;
  rubricScores?: Record<string, number>;
  feedback?: string;
  timeSpent?: number; // seconds
  gradedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

### Practicum Exam Business Rules

1. **Single Problem Focus**: Each practicum exam contains exactly one programming problem
2. **Rubric Requirement**: Practicum exams must have a rubric before publishing
3. **Manual Grading**: All practicum submissions require manual grading using rubrics
4. **Code Submission**: Students submit code solutions in various programming languages
5. **Time Tracking**: Exam instances track time spent and enforce duration limits
6. **Attempt Limits**: Students cannot exceed the maximum number of attempts
7. **Rich Text Rubrics**: Rubrics support rich text formatting for detailed criteria

### Practicum Exam Error Responses

#### 400 Bad Request - Missing Rubric

```json
{
  "statusCode": 400,
  "message": "Practicum exams must have a rubric before publishing",
  "error": "Bad Request"
}
```

#### 400 Bad Request - Missing Problem

```json
{
  "statusCode": 400,
  "message": "Practicum exams must have a problem definition before publishing",
  "error": "Bad Request"
}
```

#### 409 Conflict - Title Already Exists

```json
{
  "statusCode": 409,
  "message": "Exam with this title already exists",
  "error": "Conflict"
}
```

#### 403 Forbidden - Cannot Modify Published Exam

```json
{
  "statusCode": 403,
  "message": "Cannot modify a published practicum exam",
  "error": "Forbidden"
}
``` 