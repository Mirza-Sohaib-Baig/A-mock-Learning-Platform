# Exam Review API

## Overview

The Exam Review API allows learners to view detailed review of their completed exams, including:

- Questions with correct/incorrect status
- User's submitted answers
- Correct answers
- Explanations for each question
- Points earned vs possible points
- Overall exam statistics

## API Endpoint

### Get Exam Review

**Endpoint:** `GET /exams/attempt/:instanceId/review`

**Authentication:** Required (JWT Bearer Token)

**Roles:** Learner, Student, StudentUpper

**Description:** Retrieves detailed review of a completed and graded exam attempt.

### Parameters

| Parameter  | Type | Location | Required | Description                    |
| ---------- | ---- | -------- | -------- | ------------------------------ |
| instanceId | UUID | URL Path | Yes      | The exam instance ID to review |

### Response

#### Success Response (200 OK)

```json
{
  "instanceId": "aa196599-9b32-421d-9560-0cd45d885b2f",
  "exam": {
    "examId": "d8b7f828-20cb-4370-8a45-18a28d1e89d1",
    "title": "Python Fundamentals Quiz",
    "description": "Test your knowledge of Python basics",
    "passingScore": 70,
    "examType": "proctored",
    "examCategory": "quiz"
  },
  "course": {
    "courseId": "course-uuid-here",
    "title": "Introduction to Python Programming"
  },
  "attempt": {
    "attemptNumber": 1,
    "startedAt": "2025-08-15T10:30:00Z",
    "submittedAt": "2025-08-15T11:15:00Z",
    "gradedAt": "2025-08-15T11:15:01Z",
    "timeSpent": 45,
    "status": "graded"
  },
  "results": {
    "score": 85,
    "maxScore": 100,
    "percentage": 85,
    "passed": true,
    "totalQuestions": 10,
    "correctAnswers": 8,
    "incorrectAnswers": 1,
    "unansweredQuestions": 1,
    "feedback": "Great job! You passed the exam."
  },
  "questions": [
    {
      "questionId": "550e8400-e29b-41d4-a716-446655440000",
      "order": 1,
      "questionText": "What is the correct way to create a list in Python?",
      "questionType": "multiple_choice",
      "options": [
        { "id": "a", "text": "list = {1, 2, 3}" },
        { "id": "b", "text": "list = [1, 2, 3]" },
        { "id": "c", "text": "list = (1, 2, 3)" },
        { "id": "d", "text": "list = <1, 2, 3>" }
      ],
      "maxPoints": 10,
      "pointsEarned": 10,
      "userAnswer": "b",
      "correctAnswer": "b",
      "isCorrect": true,
      "explanation": "In Python, lists are created using square brackets []. Curly braces {} create sets or dictionaries, and parentheses () create tuples.",
      "timeSpent": 45
    },
    {
      "questionId": "660e8400-e29b-41d4-a716-446655440001",
      "order": 2,
      "questionText": "Python is an interpreted language.",
      "questionType": "true_false",
      "options": [
        { "id": "true", "text": "True" },
        { "id": "false", "text": "False" }
      ],
      "maxPoints": 10,
      "pointsEarned": 0,
      "userAnswer": "false",
      "correctAnswer": "true",
      "isCorrect": false,
      "explanation": "Python is indeed an interpreted language, meaning it executes code line by line at runtime rather than compiling it beforehand.",
      "timeSpent": 30
    }
  ],
  "nextActions": {
    "canRetake": false,
    "remainingAttempts": 0,
    "canPrint": true,
    "certificateAvailable": true
  }
}
```

#### Error Responses

**400 Bad Request**

- Exam not yet graded
- Review not available for this exam type

```json
{
  "statusCode": 400,
  "message": "Exam review is only available for graded exams",
  "error": "Bad Request"
}
```

**404 Not Found**

- Exam instance not found
- User doesn't have access to this exam

```json
{
  "statusCode": 404,
  "message": "Exam instance not found",
  "error": "Not Found"
}
```

## Implementation Details

### Data Sources

The exam review data is compiled from multiple entities:

1. **ExamInstance** - Contains user answers, grading info, and overall scores
2. **Exam** - Provides exam metadata like title, passing score
3. **ExamQuestion** - Links questions to the exam with order and points
4. **QuestionLibrary** - Contains question text, options, correct answers, and explanations
5. **Course** - Provides course context

### Security

- Only the learner who took the exam can view their review
- Exam must be in "graded" status to be reviewable
- User authentication via JWT is required

### Features

1. **Complete Question Details**
   - Full question text and options
   - User's submitted answer
   - Correct answer
   - Explanation for learning

2. **Grading Information**
   - Points earned per question
   - Maximum possible points
   - Correct/incorrect status

3. **Statistics**
   - Overall score and percentage
   - Pass/fail status
   - Number of correct, incorrect, and unanswered questions

4. **Time Tracking**
   - Time spent on each question
   - Total exam duration

5. **Next Actions**
   - Whether retake is allowed
   - Remaining attempts
   - Certificate availability (if passed)

## Frontend Integration Example

```javascript
// Fetch exam review
async function getExamReview(instanceId) {
  try {
    const response = await fetch(`/api/exams/attempt/${instanceId}/review`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Error: ${response.status}`);
    }

    const reviewData = await response.json();
    return reviewData;
  } catch (error) {
    console.error('Failed to fetch exam review:', error);
    throw error;
  }
}

// Display review
function displayExamReview(reviewData) {
  // Show overall results
  console.log(
    `Score: ${reviewData.results.score}/${reviewData.results.maxScore}`,
  );
  console.log(`Percentage: ${reviewData.results.percentage}%`);
  console.log(`Status: ${reviewData.results.passed ? 'PASSED' : 'FAILED'}`);

  // Display each question
  reviewData.questions.forEach((question, index) => {
    console.log(`Question ${index + 1}: ${question.questionText}`);
    console.log(`Your Answer: ${question.userAnswer}`);
    console.log(`Correct Answer: ${question.correctAnswer}`);
    console.log(`Status: ${question.isCorrect ? '✓' : '✗'}`);
    console.log(`Points: ${question.pointsEarned}/${question.maxPoints}`);

    if (question.explanation) {
      console.log(`Explanation: ${question.explanation}`);
    }
  });
}
```

## UI/UX Recommendations

1. **Color Coding**
   - Green for correct answers
   - Red for incorrect answers
   - Gray for unanswered questions

2. **Question Navigation**
   - Quick jump to specific questions
   - Filter by correct/incorrect/unanswered

3. **Explanations**
   - Show explanations prominently for learning
   - Expandable/collapsible sections for long explanations

4. **Progress Visualization**
   - Progress bar showing score percentage
   - Pie chart for correct/incorrect/unanswered breakdown

5. **Actions**
   - "Retake Exam" button if allowed
   - "Download Results" for PDF generation
   - "View Certificate" if passed

## Testing

### Manual Testing Steps

1. Complete an exam as a learner
2. Wait for the exam to be graded
3. Call the review endpoint with the instance ID
4. Verify all question data is returned correctly
5. Check that explanations are included
6. Verify correct/incorrect status matches grading

### Automated Test Cases

```typescript
describe('Exam Review API', () => {
  it('should return detailed review for graded exam', async () => {
    // Create and complete an exam
    // Call review endpoint
    // Assert response structure
  });

  it('should reject review for non-graded exam', async () => {
    // Create exam in progress
    // Call review endpoint
    // Assert 400 error
  });

  it('should reject review for unauthorized user', async () => {
    // Try to access another user's exam
    // Assert 404 error
  });
});
```
