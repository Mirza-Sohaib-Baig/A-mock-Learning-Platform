# Exam Structure API Guide - Frontend Documentation

## Overview

The exam system has been restructured to follow a hierarchical structure where **Categories** (Practicum, Proctored, etc.) can have **Subtypes** (Final, Midterm, Quiz, etc.).

## New Structure

```
Assessment
│
├── Practicum (Category)
│     ├── Final (Subtype)
│     ├── Midterm (Subtype)
│     ├── Quiz (Subtype)
│     ├── Assignment (Subtype)
│     ├── Practical (Subtype)
│     ├── Project (Subtype)
│     └── Homework (Subtype)
│
├── Proctored (Category)
│     ├── Final (Subtype)
│     ├── Midterm (Subtype)
│     ├── Quiz (Subtype)
│     ├── Assignment (Subtype)
│     ├── Practical (Subtype)
│     ├── Project (Subtype)
│     └── Homework (Subtype)
│
├── Practice Assessment (Category)
│     ├── Final (Subtype)
│     ├── Midterm (Subtype)
│     ├── Quiz (Subtype)
│     ├── Assignment (Subtype)
│     ├── Practical (Subtype)
│     ├── Project (Subtype)
│     └── Homework (Subtype)
│
├── Pre-Assessment (Category)
│     └── No Subtypes (examSubtype = null)
│
└── Post-Assessment (Category)
      └── No Subtypes (examSubtype = null)
```

## Database Column Mapping

- **`examCategory`**: Contains the category (Practicum, Proctored, Practice Assessment, Pre-Assessment, Post-Assessment)
- **`examSubtype`**: Contains the subtype (Final, Midterm, Quiz, etc.) - **nullable**, only used for Practicum, Proctored, and Practice Assessment

## API Endpoints

### 1. Create Exam

**POST** `/api/exams`

**Request Body:**

```json
{
  "title": "JavaScript Fundamentals Quiz",
  "description": "Test your knowledge of JavaScript basics",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "duration": 60,
  "examCategory": "proctored", // Required: practicum | proctored | practice_assignment | pre_assessment | post_assessment
  "examSubtype": "quiz", // Required for practicum/proctored/practice_assignment: final | midterm | quiz | assignment | practical | project | homework
  "maxAttempts": 3, // Optional, default: 1
  "passingScore": 70.0, // Optional, default: 70.0
  "instructions": "Read all questions carefully", // Optional
  "examDate": "2024-02-15T10:00:00Z" // Optional
}
```

**Important Rules:**

1. **For Practicum, Proctored, and Practice Assessment:**
   - `examCategory` is **required**
   - `examSubtype` is **required** (must be one of: final, midterm, quiz, assignment, practical, project, homework)

2. **For Pre-Assessment and Post-Assessment:**
   - `examCategory` is **required** (must be "pre_assessment" or "post_assessment")
   - `examSubtype` must be **null** or **omitted** (they don't have subtypes)

**Example Requests:**

#### Create a Proctored Quiz

```json
{
  "title": "Database Design Quiz",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "duration": 30,
  "examCategory": "proctored",
  "examSubtype": "quiz"
}
```

#### Create a Practicum Final Exam

```json
{
  "title": "Final Programming Challenge",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "duration": 120,
  "examCategory": "practicum",
  "examSubtype": "final",
  "examScore": 100,
  "passingScore": 70
}
```

#### Create a Pre-Assessment

```json
{
  "title": "Course Pre-Assessment",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "duration": 30,
  "examCategory": "pre_assessment"
  // Note: examSubtype is NOT included (will be null)
}
```

#### Create a Post-Assessment

```json
{
  "title": "Course Post-Assessment",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "duration": 30,
  "examCategory": "post_assessment"
  // Note: examSubtype is NOT included (will be null)
}
```

### 2. Get All Exams (with Filtering)

**GET** `/api/exams`

**Query Parameters:**

| Parameter           | Type    | Values                                                                               | Description                       |
| ------------------- | ------- | ------------------------------------------------------------------------------------ | --------------------------------- |
| `page`              | number  | Any number                                                                           | Page number (default: 1)          |
| `limit`             | number  | Any number                                                                           | Items per page (default: 10)      |
| `search`            | string  | Any text                                                                             | Search in title/description       |
| `status`            | string  | `draft`, `published`, `scheduled`, `archived`                                        | Filter by status                  |
| `examCategory`      | string  | `practicum`, `proctored`, `practice_assignment`, `pre_assessment`, `post_assessment` | Filter by category                |
| `examSubtype`       | string  | `final`, `midterm`, `quiz`, `assignment`, `practical`, `project`, `homework`         | Filter by subtype                 |
| `courseId`          | string  | UUID                                                                                 | Filter by course ID               |
| `hasValidTimeslots` | boolean | `true`, `false`                                                                      | Filter exams with valid timeslots |

**Example Requests:**

```bash
# Get all draft exams
GET /api/exams?page=1&limit=10&status=draft

# Get all proctored exams
GET /api/exams?examCategory=proctored

# Get all quiz subtypes (across all categories)
GET /api/exams?examSubtype=quiz

# Get proctored final exams
GET /api/exams?examCategory=proctored&examSubtype=final

# Get pre-assessments
GET /api/exams?examCategory=pre_assessment

# Combined filters
GET /api/exams?status=published&examCategory=proctored&examSubtype=quiz&page=1&limit=20
```

**Response:**

```json
{
  "code": 200,
  "status": "success",
  "message": "Success",
  "data": {
    "items": [
      {
        "examId": "d8b7f828-20cb-4370-8a45-18a28d1e89d1",
        "title": "Database Design Quiz",
        "description": "Test your knowledge",
        "examCategory": "proctored",
        "examSubtype": "quiz",
        "duration": 30,
        "maxAttempts": 3,
        "passingScore": 70.0,
        "status": "draft",
        "courseId": "550e8400-e29b-41d4-a716-446655440000",
        "createdAt": "2024-01-15T10:00:00Z",
        "updatedAt": "2024-01-15T10:00:00Z"
      }
    ],
    "total": 1
  }
}
```

### 3. Get Exam by ID

**GET** `/api/exams/:examId`

**Response:**

```json
{
  "code": 200,
  "status": "success",
  "message": "Success",
  "data": {
    "examId": "d8b7f828-20cb-4370-8a45-18a28d1e89d1",
    "title": "Database Design Quiz",
    "description": "Test your knowledge",
    "examCategory": "proctored",
    "examSubtype": "quiz",
    "duration": 30,
    "maxAttempts": 3,
    "passingScore": 70.0,
    "status": "draft",
    "courseId": "550e8400-e29b-41d4-a716-446655440000"
  }
}
```

### 4. Update Exam

**PATCH** `/api/exams/:examId`

**Request Body:**

```json
{
  "title": "Updated Exam Title",
  "examCategory": "proctored",
  "examSubtype": "final",
  "duration": 45
}
```

**Note:** Same validation rules apply as create. You cannot set `examSubtype` for pre/post assessments.

### 5. Create Proctored Exam (Specific Endpoint)

**POST** `/api/exams/proctored`

**Request Body:**

```json
{
  "title": "Proctored Exam",
  "description": "Description here",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "duration": 60,
  "examCategory": "proctored", // Can be omitted, will default to proctored
  "examSubtype": "quiz", // Required
  "instructions": "Instructions here"
}
```

### 6. Create Practicum Exam (Specific Endpoint)

**POST** `/api/exams/practicum`

**Request Body:**

```json
{
  "title": "Practicum Exam",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "duration": 120,
  "examCategory": "practicum", // Can be omitted, will default to practicum
  "examSubtype": "final", // Required
  "examScore": 100,
  "passingScore": 70
}
```

## Response DTOs

### Exam Object in Responses

```typescript
{
  examId: string;
  title: string;
  description?: string;
  examCategory: "practicum" | "proctored" | "practice_assignment" | "pre_assessment" | "post_assessment";
  examSubtype: "final" | "midterm" | "quiz" | "assignment" | "practical" | "project" | "homework" | null;
  duration: number;
  maxAttempts: number;
  passingScore: number;
  status: "draft" | "published" | "scheduled" | "archived";
  courseId: string;
  instructions?: string;
  examDate?: string;
  createdAt: string;
  updatedAt: string;
}
```

### Upcoming Exams Response

**GET** `/api/exams/upcoming`

```json
{
  "code": 200,
  "status": "success",
  "data": [
    {
      "bookingId": "aa196599-9b32-421d-9560-0cd45d885b2f",
      "status": "booked",
      "bookingDate": "2025-08-15T10:29:50.261Z",
      "course": {
        "courseId": "b1759a1b-10ba-4c29-92b4-24719c74fc53",
        "title": "Database Design Principles"
      },
      "exam": {
        "examId": "d8b7f828-20cb-4370-8a45-18a28d1e89d1",
        "title": "Entity relationship diagram",
        "examCategory": "proctored",
        "examSubtype": "quiz",
        "duration": 120,
        "maxAttempts": 3,
        "passingScore": 70
      },
      "timeslot": {
        "timeslotId": "e32fbd45-1efd-4e83-bbd5-2c31f75cc79f",
        "date": "2025-08-25",
        "startTime": "10:00",
        "endTime": "12:00",
        "status": "available"
      }
    }
  ]
}
```

## Validation Rules

### Category and Subtype Combinations

| examCategory          | examSubtype Required? | Valid examSubtype Values                                       |
| --------------------- | --------------------- | -------------------------------------------------------------- |
| `practicum`           | ✅ **Yes**            | final, midterm, quiz, assignment, practical, project, homework |
| `proctored`           | ✅ **Yes**            | final, midterm, quiz, assignment, practical, project, homework |
| `practice_assignment` | ✅ **Yes**            | final, midterm, quiz, assignment, practical, project, homework |
| `pre_assessment`      | ❌ **No**             | Must be `null` or omitted                                      |
| `post_assessment`     | ❌ **No**             | Must be `null` or omitted                                      |

### Error Responses

#### Missing Required Subtype

```json
{
  "code": 400,
  "status": "error",
  "message": [
    "proctored exams must have a subtype (final, midterm, quiz, assignment, practical, project, or homework)."
  ],
  "data": null
}
```

#### Invalid Subtype for Pre/Post Assessment

```json
{
  "code": 400,
  "status": "error",
  "message": [
    "Pre-Assessment exams cannot have a subtype. They are standalone assessment types."
  ],
  "data": null
}
```

#### Invalid Subtype Value

```json
{
  "code": 400,
  "status": "error",
  "message": [
    "Invalid subtype for proctored exam. Allowed subtypes are: final, midterm, quiz, assignment, practical, project, homework."
  ],
  "data": null
}
```

## Frontend Implementation Examples

### TypeScript Types

```typescript
enum ExamCategory {
  PRACTICUM = 'practicum',
  PROCTORED = 'proctored',
  PRACTICE_ASSIGNMENT = 'practice_assignment',
  PRE_ASSESSMENT = 'pre_assessment',
  POST_ASSESSMENT = 'post_assessment',
}

enum ExamSubtype {
  FINAL = 'final',
  MIDTERM = 'midterm',
  QUIZ = 'quiz',
  ASSIGNMENT = 'assignment',
  PRACTICAL = 'practical',
  PROJECT = 'project',
  HOMEWORK = 'homework',
}

interface CreateExamRequest {
  title: string;
  description?: string;
  courseId: string;
  duration: number;
  examCategory: ExamCategory;
  examSubtype?: ExamSubtype | null; // Required for practicum/proctored/practice_assignment, null for pre/post assessment
  maxAttempts?: number;
  passingScore?: number;
  instructions?: string;
  examDate?: string;
}

interface Exam {
  examId: string;
  title: string;
  description?: string;
  examCategory: ExamCategory;
  examSubtype: ExamSubtype | null;
  duration: number;
  maxAttempts: number;
  passingScore: number;
  status: 'draft' | 'published' | 'scheduled' | 'archived';
  courseId: string;
  instructions?: string;
  examDate?: string;
  createdAt: string;
  updatedAt: string;
}
```

### React Example - Create Exam Form

```typescript
import { useState } from 'react';

function CreateExamForm() {
  const [formData, setFormData] = useState({
    title: '',
    courseId: '',
    duration: 60,
    examCategory: 'proctored' as ExamCategory,
    examSubtype: 'quiz' as ExamSubtype | null,
  });

  const requiresSubtype = ['practicum', 'proctored', 'practice_assignment'].includes(
    formData.examCategory
  );

  const handleCategoryChange = (category: ExamCategory) => {
    setFormData({
      ...formData,
      examCategory: category,
      examSubtype: requiresSubtype ? 'quiz' : null, // Reset subtype if not needed
    });
  };

  const handleSubmit = async () => {
    const payload: CreateExamRequest = {
      title: formData.title,
      courseId: formData.courseId,
      duration: formData.duration,
      examCategory: formData.examCategory,
      ...(requiresSubtype && { examSubtype: formData.examSubtype }),
    };

    const response = await fetch('/api/exams', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();
    // Handle response
  };

  return (
    <form onSubmit={handleSubmit}>
      <select
        value={formData.examCategory}
        onChange={(e) => handleCategoryChange(e.target.value as ExamCategory)}
      >
        <option value="practicum">Practicum</option>
        <option value="proctored">Proctored</option>
        <option value="practice_assignment">Practice Assessment</option>
        <option value="pre_assessment">Pre-Assessment</option>
        <option value="post_assessment">Post-Assessment</option>
      </select>

      {requiresSubtype && (
        <select
          value={formData.examSubtype || ''}
          onChange={(e) =>
            setFormData({ ...formData, examSubtype: e.target.value as ExamSubtype })
          }
        >
          <option value="final">Final</option>
          <option value="midterm">Midterm</option>
          <option value="quiz">Quiz</option>
          <option value="assignment">Assignment</option>
          <option value="practical">Practical</option>
          <option value="project">Project</option>
          <option value="homework">Homework</option>
        </select>
      )}

      {/* Other form fields */}
    </form>
  );
}
```

### Filtering Exams Example

```typescript
async function getFilteredExams(filters: {
  category?: ExamCategory;
  subtype?: ExamSubtype;
  status?: string;
}) {
  const params = new URLSearchParams();

  if (filters.category) params.append('examCategory', filters.category);
  if (filters.subtype) params.append('examSubtype', filters.subtype);
  if (filters.status) params.append('status', filters.status);
  params.append('page', '1');
  params.append('limit', '10');

  const response = await fetch(`/api/exams?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();
  return result.data;
}

// Usage
const proctoredQuizzes = await getFilteredExams({
  category: ExamCategory.PROCTORED,
  subtype: ExamSubtype.QUIZ,
  status: 'published',
});
```

## Migration Notes

⚠️ **Important:** The database structure has changed. All existing exams have been migrated:

- Old `examType` column → New `examCategory` column
- Old `examCategory` values (final, midterm, etc.) → New `examSubtype` column
- Pre/Post assessments now use `examCategory` instead of `examCategory`

Make sure your frontend code is updated to use the new field names.

## Summary

- Use `examCategory` for: practicum, proctored, practice_assignment, pre_assessment, post_assessment
- Use `examSubtype` for: final, midterm, quiz, assignment, practical, project, homework (only for first 3 categories)
- Pre/Post assessments don't have subtypes (set to `null` or omit the field)
- All filtering and querying now uses `examCategory` and `examSubtype` instead of the old `examType`
