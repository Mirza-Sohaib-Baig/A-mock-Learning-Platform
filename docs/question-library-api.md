# Question Library API Documentation

## Overview

The Question Library feature allows you to create, manage, and reuse questions across multiple exams. Questions are stored in a central library and can be added to exams as needed. This provides better organization and reusability of questions.

## Architecture

- **Question Library Table**: Stores all questions with their metadata (exact same structure as the original exam_questions)
- **Exam Questions Table**: Now acts as a proper pivot table, linking questions from the library to specific exams
- **Relationships**: 
  - One question in the library can be used in multiple exams
  - Each exam can have multiple questions from the library
  - Questions can be customized per exam (points, order, etc.)

### Structure Comparison

**Question Library Table** (contains all question data):
- ✅ `questionId` (Primary Key)
- ✅ `questionText`
- ✅ `questionType`
- ✅ `difficultyLevel`
- ✅ `category`
- ✅ `points`
- ✅ `options`
- ✅ `correctAnswer`
- ✅ `explanation`
- ✅ `isRequired`
- ✅ `isActive`
- ✅ `createdAt`
- ✅ `updatedAt`
- ✅ `createdBy` (Additional field for tracking)

**Exam Questions Table** (now a proper pivot table):
- ✅ `questionId` (Primary Key)
- ✅ `examId` (Foreign Key to exams)
- ✅ `questionLibraryId` (Foreign Key to question_library)
- ✅ `order` (Order in the exam)
- ✅ `points` (Points for this question in this exam)

### Data Migration

All existing exam_questions data has been moved to the question_library table, and the exam_questions table has been restructured as a pivot table. This ensures:
- No data loss during the transition
- Proper separation of concerns
- Better reusability of questions

## API Endpoints

### Core CRUD Operations

#### 1. Create Question in Library
```http
POST /question-library
```

**Request Body:**
```json
{
  "questionText": "What is the capital of France?",
  "questionType": "multiple_choice",
  "difficultyLevel": "easy",
  "category": "geography",
  "points": 5,
  "options": {
    "choices": ["London", "Berlin", "Paris", "Madrid"]
  },
  "correctAnswer": {
    "answer": "Paris",
    "explanation": "Paris is the capital and largest city of France."
  },
  "explanation": "Paris has been the capital of France since 987 CE.",
  "isRequired": false,
  "isActive": true
}
```

#### 2. Get All Questions (with Basic Filtering)
```http
GET /question-library?page=1&limit=10&search=capital&questionType=multiple_choice&difficultyLevel=easy&category=geography&isActive=true
```

**Query Parameters:**
- `page` (optional): Page number for pagination
- `limit` (optional): Number of items per page
- `search` (optional): Search in question text and explanation
- `questionType` (optional): Filter by question type. Use "all" to include all types
- `difficultyLevel` (optional): Filter by difficulty level. Use "all" to include all levels
- `category` (optional): Filter by category. Use "all" to include all categories
- `isActive` (optional): Filter by active status

**Response:**
```json
{
  "items": [
    {
      "questionId": "uuid",
      "questionText": "What is the capital of France?",
      "questionType": "multiple_choice",
      "difficultyLevel": "easy",
      "category": "geography",
      "points": 5,
      "options": {...},
      "correctAnswer": {...},
      "explanation": "...",
      "isRequired": false,
      "isActive": true,
      "createdBy": "user-uuid",
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "total": 1
}
```

**Filter Examples:**

1. **Get all questions from all types:**
   ```http
   GET /question-library?questionType=all
   ```

2. **Get all questions from all difficulty levels:**
   ```http
   GET /question-library?difficultyLevel=all
   ```

3. **Get all questions from all categories:**
   ```http
   GET /question-library?category=all
   ```

4. **Get all questions (no filters):**
   ```http
   GET /question-library
   ```

5. **Get easy questions from all categories:**
   ```http
   GET /question-library?difficultyLevel=easy&category=all
   ```

6. **Get multiple choice questions from all difficulty levels:**
   ```http
   GET /question-library?questionType=multiple_choice&difficultyLevel=all
   ```

#### 3. Get Question by ID
```http
GET /question-library/{questionId}
```

#### 4. Update Question in Library
```http
PATCH /question-library/{questionId}
```

#### 5. Delete Question from Library
```http
DELETE /question-library/{questionId}
```

**Note:** Questions can only be deleted if they are not being used in any exams.

#### 6. Duplicate Question in Library
```http
POST /question-library/duplicate/{questionId}
```

#### 7. Get Question Categories
```http
GET /question-library/categories
```

**Response:**
```json
[
  {
    "key": "GENERAL",
    "value": "general",
    "label": "General"
  },
  {
    "key": "SCIENCE",
    "value": "science",
    "label": "Science"
  }
  // ... more categories
]
```

#### 8. Get Questions by Category
```http
GET /question-library/categories/{category}
```

### Exam Integration

#### 9. Add Questions from Library to Exam
```http
POST /question-library/exams/{examId}/add-questions
```

**Request Body:**
```json
{
  "questionIds": ["uuid1", "uuid2", "uuid3"],
  "order": 1,
  "points": 10
}
```

**Response:**
```json
[
  {
    "questionId": "exam-question-uuid",
    "examId": "exam-uuid",
    "questionLibraryId": "library-question-uuid",
    "questionText": "What is the capital of France?",
    "questionType": "multiple_choice",
    "difficultyLevel": "easy",
    "category": "geography",
    "order": 1,
    "points": 10,
    "options": {...},
    "correctAnswer": {...},
    "explanation": "...",
    "isRequired": false,
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

#### 10. Get Questions from Library (via Exams endpoint)
```http
GET /exams/questions/library?page=1&limit=10&search=capital&questionType=multiple_choice&difficultyLevel=easy&category=geography
```

**Query Parameters:**
- `page` (optional): Page number for pagination
- `limit` (optional): Number of items per page
- `search` (optional): Search in question text and explanation
- `questionType` (optional): Filter by question type. Use "all" to include all types
- `difficultyLevel` (optional): Filter by difficulty level. Use "all" to include all levels
- `category` (optional): Filter by category. Use "all" to include all categories

**Examples:**
```http
# Get all questions from all types
GET /exams/questions/library?questionType=all

# Get easy questions from all categories
GET /exams/questions/library?difficultyLevel=easy&category=all

# Get multiple choice questions from all difficulty levels
GET /exams/questions/library?questionType=multiple_choice&difficultyLevel=all
```

## Question Types

The following question types are supported:

- `multiple_choice`: Multiple choice questions
- `true_false`: True/False questions
- `essay`: Essay questions
- `short_answer`: Short answer questions
- `matching`: Matching questions
- `fill_in_the_blank`: Fill in the blank questions
- `numerical`: Numerical questions

## Difficulty Levels

- `easy`: Easy questions
- `medium`: Medium difficulty questions
- `hard`: Hard questions

## Categories

- `general`: General questions
- `science`: Science questions
- `mathematics`: Mathematics questions
- `programming`: Programming questions
- `literature`: Literature questions
- `history`: History questions
- `geography`: Geography questions
- `physics`: Physics questions
- `chemistry`: Chemistry questions
- `biology`: Biology questions
- `computer_science`: Computer Science questions
- `business`: Business questions
- `economics`: Economics questions
- `psychology`: Psychology questions
- `sociology`: Sociology questions
- `other`: Other categories

## Usage Workflow

### For Proctored Exam Creation:

1. **Create Questions in Library**: Use the question library endpoints to create and manage questions
2. **Browse Questions**: Use the search and filter endpoints to find relevant questions
3. **Add to Exam**: Use the `add-questions` endpoint to add selected questions to your exam
4. **Customize**: Questions can be customized per exam (points, order, etc.)

### Example Workflow:

```javascript
// 1. Create a question in the library
const question = await axios.post('/question-library', {
  questionText: "What is 2 + 2?",
  questionType: "multiple_choice",
  difficultyLevel: "easy",
  category: "mathematics",
  points: 5,
  options: { choices: ["3", "4", "5", "6"] },
  correctAnswer: { answer: "4" }
});

// 2. Search for questions
const questions = await axios.get('/question-library?category=mathematics&difficultyLevel=easy');

// 3. Add questions to exam
const examQuestions = await axios.post(`/question-library/exams/${examId}/add-questions`, {
  questionIds: [question.data.questionId],
  points: 10
});
```

## Database Schema

### Question Library Table
```sql
CREATE TABLE question_library (
  questionId UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  questionText TEXT NOT NULL,
  questionType question_library_questiontype_enum NOT NULL,
  difficultyLevel question_library_difficultylevel_enum NOT NULL DEFAULT 'medium',
  category question_library_category_enum NOT NULL DEFAULT 'general',
  points INTEGER NOT NULL DEFAULT 1,
  options JSONB,
  correctAnswer JSONB,
  explanation TEXT,
  isRequired BOOLEAN NOT NULL DEFAULT false,
  isActive BOOLEAN NOT NULL DEFAULT true,
  createdBy UUID,
  createdAt TIMESTAMP NOT NULL DEFAULT now(),
  updatedAt TIMESTAMP NOT NULL DEFAULT now()
);
```

### Exam Questions Table (Pivot Table)
```sql
CREATE TABLE exam_questions (
  questionId UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  examId UUID NOT NULL,
  questionLibraryId UUID NOT NULL,
  order INTEGER NOT NULL DEFAULT 1,
  points INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (examId) REFERENCES exams(examId) ON DELETE CASCADE,
  FOREIGN KEY (questionLibraryId) REFERENCES question_library(questionId) ON DELETE CASCADE
);
```

## Security

- All endpoints require JWT authentication
- Admin and Editor roles can create, update, and delete questions
- Questions can only be deleted if not used in any exams
- User tracking for question creation

## Error Handling

Common error responses:

- `400 Bad Request`: Invalid request data
- `401 Unauthorized`: Missing or invalid JWT token
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Question not found
- `409 Conflict`: Question cannot be deleted (used in exams)
- `500 Internal Server Error`: Server error

## Testing

Use the provided test script `test-question-library.js` to verify the functionality:

```bash
node test-question-library.js
```