# Course Quiz Attempts API Documentation

## Overview

The Course Quiz Attempts API provides comprehensive functionality for managing quiz attempts within courses. This system integrates with the existing course enrollment system and question library to provide a complete quiz experience for enrolled learners.

## Key Features

- **Enrollment Validation**: Only enrolled users can attempt quizzes
- **Attempt Management**: Track multiple attempts with limits
- **Automatic Grading**: Instant grading for objective questions
- **Time Tracking**: Monitor time spent on quizzes and individual questions
- **SCORM Integration**: Maintains compatibility with existing SCORM-based quizzes
- **Detailed Analytics**: Comprehensive attempt tracking and reporting

## Database Schema

### Core Entities

#### 1. CourseQuiz
Links quizzes to specific courses and lessons within the course manifest.

```typescript
interface CourseQuiz {
  quizId: string;
  courseId: string;
  title: string;
  description?: string;
  quizType: 'quiz' | 'assignment' | 'practice';
  status: 'draft' | 'published' | 'archived';
  lessonSlug: string; // Links to lesson in course manifest
  moduleSlug: string; // Links to module in course manifest
  order: number;
  timeLimit: number; // minutes
  maxAttempts: number;
  passingScore: number; // percentage
  totalPoints: number;
  scormData?: any; // SCORM-specific data
  settings?: any; // Additional quiz settings
  createdBy: string; // Instructor ID
}
```

#### 2. CourseQuizAttempt
Tracks individual user attempts at course quizzes.

```typescript
interface CourseQuizAttempt {
  attemptId: string;
  quizId: string;
  userId: string;
  attemptNumber: number;
  status: 'started' | 'in_progress' | 'submitted' | 'graded' | 'cancelled' | 'expired';
  startedAt: Date;
  submittedAt?: Date;
  gradedAt?: Date;
  score?: number;
  percentage?: number;
  passed?: boolean;
  timeSpent?: number; // minutes
  isLate: boolean;
  metadata?: any;
}
```

#### 3. CourseQuizQuestionAttempt
Tracks individual question responses within an attempt.

```typescript
interface CourseQuizQuestionAttempt {
  questionAttemptId: string;
  attemptId: string;
  questionLibraryId: string;
  order: number;
  userAnswer: any;
  isCorrect?: boolean;
  pointsEarned: number;
  pointsPossible: number;
  feedback?: string;
  timeSpent?: number; // seconds
  metadata?: any;
}
```

## API Endpoints

### Base URL
```
/api/course-quiz-attempts
```

### Authentication
All endpoints require JWT authentication with the `learner` role.

### 1. Start Quiz Attempt

**Endpoint:** `POST /api/course-quiz-attempts/start`

**Description:** Start a new quiz attempt for an enrolled user.

**Request Body:**
```typescript
{
  quizId: string;           // Required: Course quiz ID
  metadata?: {              // Optional: Additional attempt metadata
    browser?: string;
    version?: string;
    platform?: string;
  };
}
```

**Response:** `201 Created`
```typescript
{
  attemptId: string;
  quizId: string;
  userId: string;
  attemptNumber: number;
  status: 'started';
  startedAt: Date;
  metadata?: any;
  quiz: {
    quizId: string;
    title: string;
    timeLimit: number;
    totalPoints: number;
  };
}
```

**Validation Rules:**
- User must be enrolled in the course
- Quiz must be published
- User must not exceed max attempts
- User must not have an active attempt

**Example Request:**
```javascript
const response = await fetch('/api/course-quiz-attempts/start', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + token
  },
  body: JSON.stringify({
    quizId: 'uuid-here',
    metadata: {
      browser: 'Chrome',
      version: '120.0.0.0',
      platform: 'Windows'
    }
  })
});
```

### 2. Submit Quiz Attempt

**Endpoint:** `POST /api/course-quiz-attempts/submit`

**Description:** Submit a quiz attempt with user answers. Automatically grades and calculates scores.

**Request Body:**
```typescript
{
  attemptId: string;        // Required: Quiz attempt ID
  answers: [                // Required: Array of question answers
    {
      questionLibraryId: string;
      order: number;
      userAnswer: any;      // Question-specific answer format
      timeSpent?: number;   // Time spent on question in seconds
    }
  ];
  metadata?: {              // Optional: Additional attempt metadata
    totalTimeSpent?: number;
    completionReason?: string;
  };
}
```

**Answer Formats by Question Type:**

#### Multiple Choice
```typescript
{
  questionLibraryId: "uuid",
  order: 1,
  userAnswer: { answer: "A" }
}
```

#### True/False
```typescript
{
  questionLibraryId: "uuid",
  order: 2,
  userAnswer: { answer: true }
}
```

#### Fill in the Blank
```typescript
{
  questionLibraryId: "uuid",
  order: 3,
  userAnswer: { answer: "JavaScript" }
}
```

#### Numerical
```typescript
{
  questionLibraryId: "uuid",
  order: 4,
  userAnswer: { answer: 42 }
}
```

#### Matching
```typescript
{
  questionLibraryId: "uuid",
  order: 5,
  userAnswer: {
    matches: [
      { left: "A", right: "1" },
      { left: "B", right: "2" }
    ]
  }
}
```

**Response:** `200 OK`
```typescript
{
  attemptId: string;
  quizId: string;
  userId: string;
  attemptNumber: number;
  status: 'submitted';
  startedAt: Date;
  submittedAt: Date;
  score: number;
  percentage: number;
  passed: boolean;
  timeSpent: number;
  metadata?: any;
  quiz: {
    quizId: string;
    title: string;
    passingScore: number;
  };
}
```

**Example Request:**
```javascript
const response = await fetch('/api/course-quiz-attempts/submit', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + token
  },
  body: JSON.stringify({
    attemptId: 'uuid-here',
    answers: [
      {
        questionLibraryId: 'question-uuid-1',
        order: 1,
        userAnswer: { answer: 'A' },
        timeSpent: 30
      },
      {
        questionLibraryId: 'question-uuid-2',
        order: 2,
        userAnswer: { answer: true },
        timeSpent: 15
      }
    ],
    metadata: {
      totalTimeSpent: 1800,
      completionReason: 'user_submitted'
    }
  })
});
```

### 3. Get Quiz Attempt Details

**Endpoint:** `GET /api/course-quiz-attempts/:attemptId`

**Description:** Get detailed information about a specific quiz attempt including question responses.

**Response:** `200 OK`
```typescript
{
  attemptId: string;
  quizId: string;
  userId: string;
  attemptNumber: number;
  status: string;
  startedAt: Date;
  submittedAt?: Date;
  score?: number;
  percentage?: number;
  passed?: boolean;
  timeSpent?: number;
  metadata?: any;
  quiz: {
    quizId: string;
    title: string;
    description?: string;
    timeLimit: number;
    passingScore: number;
    totalPoints: number;
  };
  questionAttempts: [
    {
      questionAttemptId: string;
      questionLibraryId: string;
      order: number;
      userAnswer: any;
      isCorrect: boolean;
      pointsEarned: number;
      pointsPossible: number;
      feedback?: string;
      timeSpent?: number;
      question: {
        questionId: string;
        questionText: string;
        questionType: string;
        points: number;
        options?: any;
        correctAnswer?: any;
        explanation?: string;
      };
    }
  ];
}
```

### 4. Get User Quiz Attempts

**Endpoint:** `GET /api/course-quiz-attempts/user/attempts`

**Description:** Get all quiz attempts for the authenticated user, optionally filtered by quiz.

**Query Parameters:**
- `quizId` (optional): Filter attempts by specific quiz ID

**Response:** `200 OK`
```typescript
[
  {
    attemptId: string;
    quizId: string;
    attemptNumber: number;
    status: string;
    startedAt: Date;
    submittedAt?: Date;
    score?: number;
    percentage?: number;
    passed?: boolean;
    timeSpent?: number;
    quiz: {
      quizId: string;
      title: string;
      course: {
        courseId: string;
        title: string;
      };
    };
  }
]
```

### 5. Get Course Quiz Attempts

**Endpoint:** `GET /api/course-quiz-attempts/course/:courseId/attempts`

**Description:** Get all quiz attempts for a specific course, optionally filtered by user.

**Path Parameters:**
- `courseId`: Course ID

**Query Parameters:**
- `userId` (optional): Filter attempts by specific user ID

**Response:** `200 OK`
```typescript
[
  {
    attemptId: string;
    quizId: string;
    userId: string;
    attemptNumber: number;
    status: string;
    startedAt: Date;
    submittedAt?: Date;
    score?: number;
    percentage?: number;
    passed?: boolean;
    timeSpent?: number;
    quiz: {
      quizId: string;
      title: string;
    };
    user: {
      userId: string;
      firstName: string;
      lastName: string;
      email: string;
    };
  }
]
```

## Integration with Existing Systems

### Course Manifest Integration

Quizzes are defined in the course manifest and linked to the database:

```json
{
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
              "order": 4,
              "title": "JS Quiz",
              "type": "quiz",
              "path": "module-1/lesson-1/quiz",
              "scorm": {
                "completion_threshold": 0.8,
                "sco_id": "quiz_1"
              }
            }
          ]
        }
      ]
    }
  ]
}
```

### Question Library Integration

The system leverages the existing Question Library for question management:

- **Question Types**: Multiple choice, true/false, fill-in-the-blank, numerical, matching, essay, short answer
- **Difficulty Levels**: Easy, medium, hard
- **Categories**: Subject-based categorization
- **Points System**: Configurable points per question
- **Explanations**: Optional explanations for correct answers

### Enrollment System Integration

Quiz attempts are tightly integrated with the course enrollment system:

- **Enrollment Validation**: Only enrolled users can attempt quizzes
- **Progress Tracking**: Quiz attempts contribute to course progress
- **Status Management**: Respects enrollment status (enrolled, dropped, completed, suspended)

## Frontend Integration Guide

### 1. Quiz Attempt Flow

```typescript
class QuizAttemptManager {
  async startQuiz(quizId: string): Promise<QuizAttempt> {
    const response = await fetch('/api/course-quiz-attempts/start', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.token}`
      },
      body: JSON.stringify({ quizId })
    });
    
    return response.json();
  }

  async submitQuiz(attemptId: string, answers: QuizAnswer[]): Promise<QuizAttempt> {
    const response = await fetch('/api/course-quiz-attempts/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.token}`
      },
      body: JSON.stringify({ attemptId, answers })
    });
    
    return response.json();
  }

  async getAttempt(attemptId: string): Promise<QuizAttempt> {
    const response = await fetch(`/api/course-quiz-attempts/${attemptId}`, {
      headers: { 'Authorization': `Bearer ${this.token}` }
    });
    
    return response.json();
  }
}
```

### 2. Quiz Component Example

```typescript
const QuizComponent: React.FC<{ quizId: string }> = ({ quizId }) => {
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [loading, setLoading] = useState(false);

  const startQuiz = async () => {
    setLoading(true);
    try {
      const newAttempt = await quizManager.startQuiz(quizId);
      setAttempt(newAttempt);
    } catch (error) {
      console.error('Failed to start quiz:', error);
    } finally {
      setLoading(false);
    }
  };

  const submitQuiz = async () => {
    if (!attempt) return;
    
    setLoading(true);
    try {
      const result = await quizManager.submitQuiz(attempt.attemptId, answers);
      setAttempt(result);
      // Show results
    } catch (error) {
      console.error('Failed to submit quiz:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="quiz-container">
      {!attempt ? (
        <button onClick={startQuiz} disabled={loading}>
          {loading ? 'Starting...' : 'Start Quiz'}
        </button>
      ) : (
        <div className="quiz-content">
          {/* Quiz questions */}
          <button onClick={submitQuiz} disabled={loading}>
            {loading ? 'Submitting...' : 'Submit Quiz'}
          </button>
        </div>
      )}
    </div>
  );
};
```

## Error Handling

### Common Error Responses

#### 400 Bad Request
```json
{
  "statusCode": 400,
  "message": "Quiz not published",
  "error": "Bad Request"
}
```

#### 403 Forbidden
```json
{
  "statusCode": 403,
  "message": "You must be enrolled in this course to take the quiz",
  "error": "Forbidden"
}
```

#### 404 Not Found
```json
{
  "statusCode": 404,
  "message": "Quiz not found",
  "error": "Not Found"
}
```

### Error Scenarios

1. **Quiz Not Published**: Attempting to start a draft quiz
2. **Not Enrolled**: User not enrolled in the course
3. **Max Attempts Exceeded**: User has reached the maximum allowed attempts
4. **Active Attempt Exists**: User already has an active attempt
5. **Attempt Expired**: Time limit exceeded for the attempt
6. **Invalid Question**: Question not found in the question library

## Performance Considerations

### Database Optimization

1. **Indexes**: Proper indexing on frequently queried fields
2. **Pagination**: Implement pagination for large result sets
3. **Caching**: Cache quiz metadata and question data
4. **Connection Pooling**: Efficient database connection management

### API Optimization

1. **Response Caching**: Cache quiz attempts and results
2. **Batch Operations**: Batch question attempt saves
3. **Lazy Loading**: Load question details on demand
4. **Compression**: Enable response compression

## Security Considerations

### Authentication & Authorization

1. **JWT Validation**: All endpoints require valid JWT tokens
2. **Role-Based Access**: Only learners can attempt quizzes
3. **User Isolation**: Users can only access their own attempts
4. **Enrollment Validation**: Strict enrollment verification

### Data Validation

1. **Input Sanitization**: Validate and sanitize all user inputs
2. **Answer Validation**: Validate answer formats against question types
3. **Time Validation**: Prevent time manipulation attacks
4. **Rate Limiting**: Prevent abuse through excessive attempts

## Testing

### Unit Tests

```typescript
describe('CourseQuizAttemptsService', () => {
  it('should start a quiz attempt for enrolled user', async () => {
    // Test implementation
  });

  it('should reject attempt for non-enrolled user', async () => {
    // Test implementation
  });

  it('should calculate correct scores', async () => {
    // Test implementation
  });
});
```

### Integration Tests

```typescript
describe('CourseQuizAttemptsController', () => {
  it('should start quiz attempt via API', async () => {
    // Test implementation
  });

  it('should submit quiz attempt with answers', async () => {
    // Test implementation
  });
});
```

## Migration Strategy

### Phase 1: Database Setup
1. Create new entities and migrations
2. Set up proper indexes and constraints
3. Test database performance

### Phase 2: API Development
1. Implement core quiz attempt functionality
2. Add validation and error handling
3. Create comprehensive tests

### Phase 3: Integration
1. Integrate with existing course system
2. Update course manifest structure
3. Migrate existing SCORM quizzes

### Phase 4: Frontend Integration
1. Update frontend to use new APIs
2. Implement quiz attempt UI
3. Add progress tracking

## Conclusion

The Course Quiz Attempts API provides a robust, scalable solution for managing quiz attempts within the LMS. It maintains compatibility with existing SCORM-based quizzes while providing enhanced functionality for detailed tracking and analytics.

The system is designed to be:
- **Scalable**: Handles multiple concurrent attempts
- **Secure**: Proper authentication and authorization
- **Flexible**: Supports various question types and quiz formats
- **Integrable**: Works seamlessly with existing systems
- **Analytics-Ready**: Provides comprehensive data for reporting

This implementation addresses all the requirements you specified:
- ✅ Course association
- ✅ Quiz identification and timing
- ✅ Detailed answer tracking
- ✅ Correctness validation
- ✅ Points calculation
- ✅ Overall result computation
- ✅ Integration with existing question library
- ✅ SCORM compatibility maintenance 