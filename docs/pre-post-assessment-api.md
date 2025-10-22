# Pre-Assessment and Post-Assessment API Documentation

## Overview

Pre-assessments and post-assessments are special types of exams that evaluate learner knowledge before and after course completion. They are built on top of the existing exam module and share the same 3-tab workflow:

1. **Assessment Details Tab** - Basic assessment configuration
2. **Questions Tab** - Question management using the Question Library
3. **Preview & Publish Tab** - Review and publishing functionality

### Key Features

- **One per course**: Only one pre-assessment and one post-assessment are allowed per course
- **Question Library Integration**: Select from existing questions with filtering by type, difficulty, and category
- **Advanced Question Types**: Assessments support advanced question types like Likert scales, ranking, and rating questions
- **Same workflow as exams**: Uses the same endpoints and structure as the existing exam module
- **Validation**: Backend automatically prevents duplicate assessments for the same course

## Assessment Categories

The system now supports the following exam categories:

- `final` - Final exam
- `midterm` - Midterm exam
- `quiz` - Quiz
- `assignment` - Assignment
- `practical` - Practical exam
- `project` - Project
- `homework` - Homework
- **`pre_assessment`** - Pre-course assessment (NEW)
- **`post_assessment`** - Post-course assessment (NEW)

## Supported Question Types for Assessments

Assessments support both traditional and advanced question types:

### Traditional Question Types

- `multiple_choice` - Multiple choice questions
- `true_false` - True/False questions
- `short_answer` - Short text answers
- `fill_in_the_blank` - Fill in the blank questions
- `numerical` - Numerical input questions

### Advanced Question Types (Assessment-Specific)

- `likert_scale` - Likert scale questions (e.g., "Strongly Disagree" to "Strongly Agree")
- `ranking` - Ranking/ordering questions
- `rating` - Rating scale questions (e.g., 1-5 stars, 1-10 scale)
- `single_choice` - Single choice from multiple options
- `text` - Long text responses
- `long_text` - Extended text responses

**Note**: Advanced question types are only available for assessments (`pre_assessment` and `post_assessment`). Regular exams continue to use only traditional question types.

## Creating Assessments

### Create Pre-Assessment

**POST** `/exams`

**Authorization**: Admin, Editor

**Request Body (Minimal Fields):**

```json
{
  "title": "JavaScript Pre-Assessment",
  "description": "Evaluate your JavaScript knowledge before starting the course",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "duration": 30,
  "instructions": "This pre-assessment will help us understand your current knowledge level. Take your time and answer honestly.",
  "examCategory": "pre_assessment"
}
```

**Note:** The following fields are automatically applied by the backend:

- `examType`: "proctored" (default for assessments)
- `maxAttempts`: 1 (single attempt for assessment integrity)
- `passingScore`: 0 (no passing score required)
- `examScore`: 100 (standard total score)
- `examDate`: 1 year from creation date (no specific deadline)

**Response (With Applied Defaults):**

```json
{
  "examId": "550e8400-e29b-41d4-a716-446655440001",
  "title": "JavaScript Pre-Assessment",
  "description": "Evaluate your JavaScript knowledge before starting the course",
  "examType": "proctored", // ← Applied automatically
  "examCategory": "pre_assessment",
  "maxAttempts": 1, // ← Applied automatically
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "passingScore": 0, // ← Applied automatically (0% = no passing required)
  "duration": 30,
  "examScore": 100, // ← Applied automatically
  "examDate": "2026-01-10T10:00:00.000Z", // ← Applied automatically (1 year from now)
  "instructions": "This pre-assessment will help us understand your current knowledge level. Take your time and answer honestly.",
  "status": "draft",
  "publishedAt": null,
  "scheduledFor": null,
  "isActive": false,
  "createdBy": "user-123",
  "instructorId": "user-123",
  "createdAt": "2025-01-10T10:00:00.000Z",
  "updatedAt": "2025-01-10T10:00:00.000Z"
}
```

### Create Post-Assessment

**POST** `/exams`

**Authorization**: Admin, Editor

**Request Body (Minimal Fields):**

```json
{
  "title": "JavaScript Post-Assessment",
  "description": "Evaluate what you learned after completing the course",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "duration": 45,
  "instructions": "This post-assessment will measure your learning progress. Apply what you've learned throughout the course.",
  "examCategory": "post_assessment"
}
```

**Note:** The same safe defaults are automatically applied as for pre-assessments.

**Response (With Applied Defaults):**

```json
{
  "examId": "550e8400-e29b-41d4-a716-446655440002",
  "title": "JavaScript Post-Assessment",
  "description": "Evaluate what you learned after completing the course",
  "examType": "proctored", // ← Applied automatically
  "examCategory": "post_assessment",
  "maxAttempts": 1, // ← Applied automatically (not 2)
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "passingScore": 0, // ← Applied automatically (not 70%)
  "duration": 45,
  "examScore": 100, // ← Applied automatically
  "examDate": "2026-01-10T10:00:00.000Z", // ← Applied automatically (1 year from now)
  "instructions": "This post-assessment will measure your learning progress. Apply what you've learned throughout the course.",
  "status": "draft",
  "publishedAt": null,
  "scheduledFor": null,
  "isActive": false,
  "createdBy": "user-123",
  "instructorId": "user-123",
  "createdAt": "2025-01-10T10:00:00.000Z",
  "updatedAt": "2025-01-10T10:00:00.000Z"
}
```

## Safe Defaults for Assessments

The backend automatically applies safe defaults for pre/post assessments to simplify frontend implementation:

| Field          | Default Value          | Rationale                                               |
| -------------- | ---------------------- | ------------------------------------------------------- |
| `examType`     | `"proctored"`          | Assessments should be taken seriously                   |
| `maxAttempts`  | `1`                    | Single attempt maintains assessment integrity           |
| `passingScore` | `0`                    | No passing score required (measurement, not evaluation) |
| `examScore`    | `100`                  | Standard total for reporting and analytics              |
| `examDate`     | `1 year from creation` | No specific deadline, always available                  |

### Benefits

1. **Frontend Simplicity**: Only requires essential fields from the UI form
2. **Backward Compatibility**: Existing exam creation unchanged
3. **Assessment Integrity**: Single attempt ensures honest measurements
4. **No Breaking Changes**: All existing functionality preserved

### Validation Rules

When creating or updating an assessment:

1. **Uniqueness Constraint**: Only one pre-assessment and one post-assessment per course
   - Attempting to create a duplicate will return a `409 Conflict` error
2. **Error Response (Duplicate Assessment):**

```json
{
  "statusCode": 409,
  "message": "A Pre-assessment already exists for this course. Only one pre-assessment is allowed per course.",
  "error": "Conflict"
}
```

## Adding Questions to Assessments

Once an assessment is created, use the Question Library endpoints to add questions.

### Step 1: Browse Question Library

**GET** `/question-library`

**Query Parameters:**

- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `search` (optional): Search term for question text
- `questionType` (optional): Filter by type (`multiple_choice`, `true_false`, `short_answer`, `likert_scale`, `ranking`, `rating`, `single_choice`, `text`, `long_text`, etc.)
- `difficultyLevel` (optional): Filter by difficulty (`easy`, `medium`, `hard`)
- `category` (optional): Filter by category (`programming`, `mathematics`, `science`, etc.)
- `isActive` (optional): Filter by active status (default: true)

**Example Request:**

```
GET /question-library?category=programming&difficultyLevel=easy&limit=20
```

**Response:**

```json
{
  "items": [
    {
      "questionId": "question-123",
      "questionText": "What is the difference between let and var in JavaScript?",
      "questionType": "multiple_choice",
      "difficultyLevel": "easy",
      "category": "programming",
      "points": 5,
      "options": {
        "choices": ["Scope", "Hoisting", "Both", "Neither"]
      },
      "correctAnswer": {
        "answer": "Both"
      },
      "explanation": "let and var differ in both scope and hoisting behavior",
      "isActive": true,
      "createdAt": "2025-01-01T00:00:00.000Z"
    }
  ],
  "total": 45
}
```

### Step 2: Add Questions to Assessment

**POST** `/question-library/exams/:examId/add-questions`

**Request Body:**

```json
{
  "questionIds": ["question-123", "question-456", "question-789"],
  "points": 10
}
```

**Response:**

```json
{
  "message": "Questions added successfully",
  "addedCount": 3,
  "questions": [
    {
      "questionId": "exam-question-001",
      "examId": "550e8400-e29b-41d4-a716-446655440001",
      "questionLibraryId": "question-123",
      "order": 1,
      "points": 10
    },
    {
      "questionId": "exam-question-002",
      "examId": "550e8400-e29b-41d4-a716-446655440001",
      "questionLibraryId": "question-456",
      "order": 2,
      "points": 10
    },
    {
      "questionId": "exam-question-003",
      "examId": "550e8400-e29b-41d4-a716-446655440001",
      "questionLibraryId": "question-789",
      "order": 3,
      "points": 10
    }
  ]
}
```

### Step 3: Create New Question (Optional)

If you need to create a new question:

**POST** `/question-library`

**Request Body:**

```json
{
  "questionText": "What does DOM stand for?",
  "questionType": "multiple_choice",
  "difficultyLevel": "easy",
  "category": "programming",
  "points": 5,
  "options": {
    "choices": [
      "Document Object Model",
      "Data Object Model",
      "Digital Object Model",
      "Document Oriented Model"
    ]
  },
  "correctAnswer": {
    "answer": "Document Object Model"
  },
  "explanation": "DOM stands for Document Object Model, which represents the structure of HTML documents",
  "isRequired": false
}
```

## Publishing Assessments

### Publish or Schedule Assessment

**POST** `/exams/:examId/publish`

**Request Body:**

```json
{
  "publishNow": true
}
```

Or schedule for later:

```json
{
  "publishNow": false,
  "scheduledFor": "2025-02-15T08:00:00Z"
}
```

**Response:**

```json
{
  "examId": "550e8400-e29b-41d4-a716-446655440001",
  "title": "JavaScript Pre-Assessment",
  "status": "published",
  "publishedAt": "2025-01-10T10:00:00.000Z",
  "scheduledFor": null,
  "isActive": true
}
```

## Retrieving Assessments

### Get All Assessments for a Course

**GET** `/exams?courseId=550e8400-e29b-41d4-a716-446655440000`

This will return all exams for the course, including pre and post assessments.

To filter specifically for assessments, you can filter client-side by `examCategory`.

### Get Specific Assessment

**GET** `/exams/:examId`

**Response:**

```json
{
  "examId": "550e8400-e29b-41d4-a716-446655440001",
  "title": "JavaScript Pre-Assessment",
  "description": "Evaluate your JavaScript knowledge before starting the course",
  "examType": "proctored",
  "examCategory": "pre_assessment",
  "maxAttempts": 1,
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "passingScore": 60.0,
  "duration": 30,
  "examScore": 100,
  "examDate": "2025-02-15T10:00:00.000Z",
  "instructions": "This pre-assessment will help us understand your current knowledge level.",
  "status": "published",
  "publishedAt": "2025-01-10T10:00:00.000Z",
  "isActive": true,
  "questions": [
    {
      "questionId": "exam-question-001",
      "order": 1,
      "points": 10,
      "questionLibrary": {
        "questionId": "question-123",
        "questionText": "What is the difference between let and var in JavaScript?",
        "questionType": "multiple_choice",
        "difficultyLevel": "easy",
        "category": "programming",
        "options": {
          "choices": ["Scope", "Hoisting", "Both", "Neither"]
        }
      }
    }
  ],
  "course": {
    "courseId": "550e8400-e29b-41d4-a716-446655440000",
    "title": "JavaScript Fundamentals"
  }
}
```

## Updating Assessments

**PATCH** `/exams/:examId`

**Request Body** (partial update):

```json
{
  "title": "Updated JavaScript Pre-Assessment",
  "duration": 35,
  "instructions": "Updated instructions for the assessment"
}
```

**Note**: If you try to change the `examCategory` and it would create a duplicate assessment for the course, you'll receive a `409 Conflict` error.

## Deleting Assessments

**DELETE** `/exams/:examId`

This will delete the assessment and all associated questions.

**Response:**

```json
{
  "message": "Exam deleted successfully"
}
```

## Question Management

### Remove Question from Assessment

**DELETE** `/exams/questions/:questionId`

This removes a specific question from the assessment (note: this is the exam question ID, not the question library ID).

### Update Question Order/Points

**PATCH** `/exams/questions/:questionId`

**Request Body:**

```json
{
  "order": 2,
  "points": 15
}
```

## Complete Workflow Example

Here's a complete example of creating a pre-assessment:

```javascript
// 1. Create the pre-assessment
const assessment = await fetch('/exams', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    title: 'JavaScript Pre-Assessment',
    description: 'Evaluate your JavaScript knowledge',
    examType: 'proctored',
    examCategory: 'pre_assessment',
    maxAttempts: 1,
    courseId: 'course-123',
    passingScore: 60.0,
    duration: 30,
    examScore: 100,
    examDate: '2025-02-15T10:00:00Z',
    instructions: 'Take your time and answer honestly.',
  }),
}).then((r) => r.json());

// 2. Browse question library
const questions = await fetch(
  '/question-library?category=programming&difficultyLevel=easy&limit=10',
).then((r) => r.json());

// 3. Add selected questions to assessment
const addedQuestions = await fetch(
  `/question-library/exams/${assessment.examId}/add-questions`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      questionIds: questions.items.slice(0, 5).map((q) => q.questionId),
      points: 10,
    }),
  },
).then((r) => r.json());

// 4. Publish the assessment
const published = await fetch(`/exams/${assessment.examId}/publish`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ publishNow: true }),
}).then((r) => r.json());

console.log('Assessment published:', published);
```

## Important Notes

1. **Use `examType: "proctored"`** for question-based assessments
2. **Assessment Type is not editable** - This should be enforced on the frontend by making the field read-only after selection
3. **One assessment per type per course** - Backend validates this automatically
4. **Question Library is shared** - Questions can be reused across multiple assessments and exams
5. **All existing exam endpoints work** - Assessments use the same endpoints as regular exams

## Related Documentation

- [Question Library API](./question-library-api.md)
- [Exam Module API](./exam-module-api.md)
- [Proctored Exam Integration](./proctored-exam-integration.md)
