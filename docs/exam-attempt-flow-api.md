# Exam Attempt Flow API Documentation

## Overview

This document describes the complete exam attempt flow that allows learners to take exams through a step-by-step process. The flow includes starting an exam, navigating questions, submitting answers, and getting results.

## Architecture

### Entities

#### ExamInstance
The central entity that tracks an individual exam attempt:
- `instanceId`: Unique identifier for the exam attempt
- `examId`: Reference to the exam being taken
- `userId`: User taking the exam
- `attemptNumber`: Which attempt this is (1st, 2nd, etc.)
- `status`: Current status (started, in_progress, submitted, graded, cancelled)
- `startedAt`: When the exam was started
- `submittedAt`: When the exam was submitted
- `answers`: JSON object storing all user answers
- `score`, `percentage`, `passed`: Grading results
- `currentQuestionIndex`: Current question being viewed
- `timeSpent`: Total time spent on exam
- `isLate`: Whether exam was submitted after time expired

### Flow States

```
STARTED → IN_PROGRESS → SUBMITTED → GRADED
    ↓                                    ↑
CANCELLED ←─────────────────────────────┘
```

## API Endpoints

### 1. Start Exam Attempt

```http
POST /api/exams/attempt/start
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "examId": "d8b7f828-20cb-4370-8a45-18a28d1e89d1",
  "bookingId": "f49baf78-3831-4632-a09e-e5914673a652"
}
```

**Requirements:**
- User must have a valid booking for the exam
- Exam must be within the allowed time window (15 minutes before start time)
- User must not have exceeded maximum attempts

**Response (201):**
```json
{
  "instanceId": "aa196599-9b32-421d-9560-0cd45d885b2f",
  "exam": {
    "examId": "d8b7f828-20cb-4370-8a45-18a28d1e89d1",
    "title": "Python Fundamentals Quiz",
    "description": "Test your Python knowledge",
    "duration": 120,
    "totalQuestions": 5,
    "passingScore": 70,
    "instructions": "Answer all questions to the best of your ability."
  },
  "currentQuestion": {
    "questionId": "550e8400-e29b-41d4-a716-446655440000",
    "questionText": "What is the correct way to create a list in Python?",
    "questionType": "multiple_choice",
    "options": [
      {"id": "a", "text": "list = {1, 2, 3}"},
      {"id": "b", "text": "list = [1, 2, 3]"},
      {"id": "c", "text": "list = (1, 2, 3)"},
      {"id": "d", "text": "list = <1, 2, 3>"}
    ],
    "points": 2,
    "order": 1,
    "isRequired": true,
    "userAnswer": null
  },
  "session": {
    "startedAt": "2025-08-15T10:30:00Z",
    "remainingTimeMinutes": 120,
    "currentQuestionIndex": 1,
    "totalQuestions": 5,
    "answeredQuestions": 0,
    "canGoBack": false,
    "canGoForward": true
  },
  "navigation": {
    "hasPrevious": false,
    "hasNext": true,
    "canSubmit": false
  }
}
```

### 2. Get Current Exam Session

```http
GET /api/exams/attempt/{instanceId}/session
Authorization: Bearer <jwt_token>
```

**Response (200):** Same structure as start exam response with current state.

### 3. Submit Answer

```http
POST /api/exams/attempt/{instanceId}/answer
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "questionId": "550e8400-e29b-41d4-a716-446655440000",
  "answer": "b",
  "questionIndex": 1,
  "timeSpent": 45
}
```

**Response (200):** Updated exam session with the answer recorded.

### 4. Navigate Between Questions

```http
POST /api/exams/attempt/{instanceId}/navigate
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "direction": "next"
}
```

**Options:**
- `direction`: "previous" | "next" | "specific"
- `questionNumber`: Required when direction is "specific"

**Response (200):** Exam session with the new current question.

### 5. Submit Final Exam

```http
POST /api/exams/attempt/{instanceId}/submit
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "confirmed": true,
  "isForceSubmit": false
}
```

**Response (200):**
```json
{
  "instanceId": "aa196599-9b32-421d-9560-0cd45d885b2f",
  "exam": {
    "examId": "d8b7f828-20cb-4370-8a45-18a28d1e89d1",
    "title": "Python Fundamentals Quiz"
  },
  "result": {
    "score": 8,
    "percentage": 80.0,
    "passed": true,
    "totalQuestions": 5,
    "correctAnswers": 4,
    "timeSpent": 45,
    "submittedAt": "2025-08-15T11:15:00Z",
    "feedback": "Good job! You have a solid grasp of the concepts."
  },
  "nextActions": {
    "canRetake": false,
    "remainingAttempts": 0,
    "canViewAnswers": true
  }
}
```

### 6. Get Exam Results

```http
GET /api/exams/attempt/{instanceId}/results
Authorization: Bearer <jwt_token>
```

**Response (200):** Same structure as submit exam response.

## Complete Flow Example

### Frontend Flow Steps

1. **Start Exam:**
   - User clicks "Start Exam" from upcoming exams
   - Frontend calls `POST /api/exams/attempt/start`
   - Navigate to exam taking interface

2. **Take Exam:**
   - Display current question from session response
   - User selects answer and clicks "Next" or "Previous"
   - Frontend calls `POST /api/exams/attempt/{instanceId}/answer` to save answer
   - Frontend calls `POST /api/exams/attempt/{instanceId}/navigate` to move to next question
   - Repeat until all questions answered

3. **Submit Exam:**
   - User clicks "Submit Exam"
   - Show confirmation dialog
   - Frontend calls `POST /api/exams/attempt/{instanceId}/submit`
   - Navigate to results page

4. **View Results:**
   - Display score, percentage, pass/fail status
   - Show feedback and next actions

### Key Features

#### Automatic Time Management
- Exams automatically expire based on duration
- Expired exams are auto-submitted
- Real-time countdown displayed to user

#### Robust Navigation
- Users can navigate backward and forward through questions
- Current answers are preserved
- Question status tracking (answered/unanswered)

#### Smart Grading
- Automatic grading for multiple choice, true/false, numerical questions
- Support for manual grading of essay questions (future enhancement)
- Detailed feedback generation

#### Attempt Management
- Tracks attempt numbers
- Enforces maximum attempt limits
- Allows retakes for failed exams (if attempts remaining)

#### Security Features
- User can only access their own exam instances
- Booking validation ensures only enrolled users can take exams
- Time window enforcement prevents early/late exam attempts

## Error Handling

Common error responses:

- **400 Bad Request:** Invalid data, exam expired, already submitted
- **401 Unauthorized:** Invalid/expired JWT token
- **403 Forbidden:** User not enrolled or insufficient permissions
- **404 Not Found:** Exam instance not found
- **500 Internal Server Error:** Server-side processing error

## Database Schema

The exam attempt flow uses these key relationships:

```
User ─┐
      ├─ ExamBooking ─ Exam ─ ExamQuestion ─ QuestionLibrary
      └─ ExamInstance ─┘
```

ExamInstance stores:
- User's answers in JSONB format
- Grading details and scores
- Timing information
- Current progress state

This design ensures data consistency and supports complex exam scenarios while maintaining performance.

