# Course Quiz Review API Documentation

This document describes the APIs for retrieving detailed quiz results, answers, explanations, and feedback for course quizzes.

## Overview

The Course Quiz Review API provides comprehensive information about completed quiz attempts, including:

- User's submitted answers vs. correct answers
- Question explanations and feedback
- Detailed scoring breakdown
- Overall quiz statistics
- Next available actions (retake, review, etc.)

## Base URL

```
/api/course-quiz-attempts
```

## Authentication

All endpoints require JWT authentication via the `Authorization: Bearer <token>` header.

---

## Endpoints

### 1. Get Quiz Attempt Details

**Endpoint:** `GET /course-quiz-attempts/:attemptId`

**Description:** Get detailed information about a specific quiz attempt including question responses. Enhanced to include complete quiz and question information.

**Path Parameters:**

- `attemptId` (string, required): The unique identifier of the quiz attempt

**Response:** `200 OK`

```typescript
{
  attemptId: string;
  quizId: string;
  userId: string;
  attemptNumber: number;
  status: string; // 'started' | 'submitted' | 'cancelled' | 'expired'
  startedAt: Date;
  submittedAt?: Date;
  gradedAt?: Date;
  score?: number;
  percentage?: number;
  passed?: boolean;
  timeSpent?: number; // in minutes
  isLate: boolean;
  metadata?: any;

  quiz: {
    quizId: string;
    title: string;
    description?: string;
    timeLimit: number; // in minutes
    passingScore: number;
    totalPoints: number;
    maxAttempts: number;
    course: {
      courseId: string;
      title: string;
    };
    questions: [
      {
        quizQuestionId: string;
        order: number;
        points: number;
        questionLibrary: {
          questionId: string;
          questionText: string;
          questionType: string;
          options?: any;
          correctAnswer?: any;
          explanation?: string;
          points: number;
        };
      }
    ];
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
      timeSpent?: number; // in seconds
      question: {
        questionId: string;
        questionText: string;
        questionType: string;
        options?: any;
        correctAnswer?: any;
        explanation?: string;
      };
    }
  ];
}
```

### 2. Get Quiz Review with Detailed Results

**Endpoint:** `GET /course-quiz-attempts/:attemptId/review`

**Description:** Get comprehensive review of a submitted quiz attempt with detailed breakdown of each question, including user answers, correct answers, explanations, and scoring. Questions are returned in their original quiz order, including unanswered questions.

**Path Parameters:**

- `attemptId` (string, required): The unique identifier of the quiz attempt

**Requirements:**

- Quiz attempt must be in "submitted" status
- User must be the owner of the attempt

**Response:** `200 OK`

```typescript
{
  attemptId: string;

  quiz: {
    quizId: string;
    title: string;
    description?: string;
    passingScore: number;
    timeLimit: number; // in minutes
    totalPoints: number;
  };

  course: {
    courseId: string;
    title: string;
  };

  attempt: {
    attemptNumber: number;
    startedAt: Date;
    submittedAt: Date;
    timeSpent: number; // in minutes
    status: string;
    isLate: boolean;
  };

  results: {
    score: number;
    maxScore: number;
    percentage: number;
    passed: boolean;
    totalQuestions: number;
    correctAnswers: number;
    incorrectAnswers: number;
    unansweredQuestions: number;
  };

  questions: [
    {
      questionId: string;
      questionText: string;
      questionType?: string; // 'multiple_choice', 'true_false', 'essay', etc.
      options?: any; // For multiple choice, matching, etc.
      points: number;
      userAnswer?: any; // User's submitted answer (null for unanswered questions)
      answerBreakdown?: { // Available for multiselect questions
        selectedChoices: string[];
        choiceResults: Record<string, { selected: boolean; correct: boolean }>;
      };
      isCorrect: boolean;
      explanation?: string; // Explanation of the correct answer
    }
  ];

  nextActions: {
    canRetake: boolean;
    remainingAttempts: number;
    canViewAnswers: boolean;
  };
}
```

**Error Responses:**

- `400 Bad Request`: Quiz attempt is not submitted yet
- `404 Not Found`: Quiz attempt not found
- `401 Unauthorized`: User not authenticated or not authorized to view this attempt

---

## Key Features

### Question Ordering

- Questions are returned in their **original quiz order**, not in the order they were answered
- This ensures the frontend can display questions in the same sequence as they appeared in the quiz
- Both answered and unanswered questions maintain their original positions

### Unanswered Questions

- **All questions** from the quiz are included in the response, even if not answered
- Unanswered questions have:
  - `userAnswer: null`
  - `isCorrect: false`
  - `answerBreakdown: undefined`
- This allows the frontend to show which questions were skipped

### Multiselect Question Support

- Questions with comma-separated answers (e.g., `"A,C"`) or array answers automatically get `answerBreakdown`
- The breakdown provides detailed information for each option:
  - `selected`: Whether the user selected this option
  - `correct`: Whether this option is actually correct
- Enables sophisticated UI highlighting:
  - **Green background**: Correct selection
  - **Red background**: Incorrect selection
  - **Light green border**: Missed correct answer
  - **Normal**: Not selected, not correct

---

## Usage Examples

### Example 1: Get Basic Quiz Attempt Information

```javascript
// GET /api/course-quiz-attempts/550e8400-e29b-41d4-a716-446655440000

const response = await fetch(
  '/api/course-quiz-attempts/550e8400-e29b-41d4-a716-446655440000',
  {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  },
);

const attemptData = await response.json();
console.log('Quiz attempt:', attemptData);
```

### Example 2: Get Detailed Quiz Review

```javascript
// GET /api/course-quiz-attempts/550e8400-e29b-41d4-a716-446655440000/review

const response = await fetch(
  '/api/course-quiz-attempts/550e8400-e29b-41d4-a716-446655440000/review',
  {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  },
);

const reviewData = await response.json();

// Display results summary
console.log(
  `Score: ${reviewData.results.score}/${reviewData.results.maxScore}`,
);
console.log(`Percentage: ${reviewData.results.percentage}%`);
console.log(`Passed: ${reviewData.results.passed}`);

// Display question-by-question breakdown
reviewData.questions.forEach((question, index) => {
  console.log(`\nQuestion ${index + 1}: ${question.questionText}`);
  console.log(`Your Answer: ${JSON.stringify(question.userAnswer)}`);
  console.log(`Correct Answer: ${JSON.stringify(question.correctAnswer)}`);
  console.log(`Correct: ${question.isCorrect}`);
  console.log(`Points: ${question.pointsEarned}/${question.maxPoints}`);

  if (question.explanation) {
    console.log(`Explanation: ${question.explanation}`);
  }

  if (question.feedback) {
    console.log(`Feedback: ${question.feedback}`);
  }
});
```

---

## Frontend Implementation Guide

### Display Quiz Results Interface

The quiz review API provides all the data needed to create a comprehensive results interface similar to the image you showed. Here's how to structure the frontend:

#### 1. Results Header

```javascript
// Display overall results
const { results, quiz, attempt } = reviewData;

// Show score and grade
<div className="results-header">
  <h2>Your Grade: {results.percentage.toFixed(1)}%</h2>
  <p>
    To pass you need to score {quiz.passingScore}% or higher. You have scored{' '}
    {results.percentage.toFixed(1)}%.
  </p>
  <div className="score-breakdown">
    <span>
      Final Score: {results.score} out of {results.maxScore}
    </span>
    <span>Status: {results.passed ? 'PASSED' : 'FAILED'}</span>
  </div>
</div>;
```

#### 2. Question-by-Question Review

```javascript
// Display each question with answers (questions are already in correct order)
reviewData.questions.map((question, index) => (
  <div key={question.questionId} className="question-review">
    <h3>Question {index + 1}</h3>
    <p className="question-text">{question.questionText}</p>

    {/* Handle unanswered questions */}
    {question.userAnswer === null ? (
      <div className="unanswered-question">
        <p className="unanswered-notice">This question was not answered</p>
        {question.options && (
          <div className="options">
            {Object.entries(question.options).map(([optionId, optionText]) => (
              <div key={optionId} className="option unanswered">
                <span className="option-label">{optionId.toUpperCase()}.</span>
                <span className="option-text">{optionText}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    ) : (
      <>
        {/* Show options for answered questions */}
        {question.options && (
          <div className="options">
            {Object.entries(question.options).map(([optionId, optionText]) => {
              let optionClass = 'option';
              let indicator = null;

              if (question.answerBreakdown) {
                // Multiselect question with detailed breakdown
                const choiceResult =
                  question.answerBreakdown.choiceResults[optionId];
                if (choiceResult?.selected && choiceResult?.correct) {
                  optionClass += ' correct-selection'; // Green background
                  indicator = <span className="correct-indicator">✓</span>;
                } else if (choiceResult?.selected && !choiceResult?.correct) {
                  optionClass += ' incorrect-selection'; // Red background
                  indicator = <span className="incorrect-indicator">✗</span>;
                } else if (!choiceResult?.selected && choiceResult?.correct) {
                  optionClass += ' missed-correct'; // Light green border
                  indicator = <span className="missed-indicator">✓</span>;
                }
              } else {
                // Single-select question
                const isSelected = question.userAnswer?.answer === optionId;
                if (isSelected) {
                  optionClass += question.isCorrect
                    ? ' correct-selection'
                    : ' incorrect-selection';
                  indicator = question.isCorrect ? (
                    <span className="correct-indicator">✓</span>
                  ) : (
                    <span className="incorrect-indicator">✗</span>
                  );
                }
              }

              return (
                <div key={optionId} className={optionClass}>
                  <span className="option-label">
                    {optionId.toUpperCase()}.
                  </span>
                  <span className="option-text">{optionText}</span>
                  {indicator}
                </div>
              );
            })}
          </div>
        )}
      </>
    )}

    {/* Show explanation */}
    {question.explanation && (
      <div className="explanation">
        <h4>Explanation</h4>
        <p>{question.explanation}</p>
      </div>
    )}

    {/* Show scoring */}
    <div className="question-score">
      <span>
        Points: {question.isCorrect ? question.points : 0}/{question.points}
      </span>
      <span
        className={
          question.userAnswer === null
            ? 'unanswered'
            : question.isCorrect
              ? 'correct'
              : 'incorrect'
        }
      >
        {question.userAnswer === null
          ? 'Unanswered'
          : question.isCorrect
            ? 'Correct'
            : 'Incorrect'}
      </span>
    </div>
  </div>
));
```

#### 3. Next Actions

```javascript
// Show available actions
const { nextActions } = reviewData;

<div className="next-actions">
  {nextActions.canRetake && (
    <button onClick={() => retakeQuiz()}>
      Retake Quiz ({nextActions.remainingAttempts} attempts remaining)
    </button>
  )}

  <button onClick={() => window.print()}>Print Results</button>

  <button onClick={() => navigateBack()}>Back to Course</button>
</div>;
```

---

## Question Types and Answer Formats

### Multiple Choice

```typescript
// User Answer Format
{
  answer: 'b'; // Selected option ID
}

// Correct Answer Format
{
  answer: 'b'; // Correct option ID
}

// Options Format
[
  { id: 'a', text: 'Option A text' },
  { id: 'b', text: 'Option B text' },
  { id: 'c', text: 'Option C text' },
  { id: 'd', text: 'Option D text' },
];
```

### True/False

```typescript
// User Answer Format
{
  answer: true; // or false
}

// Correct Answer Format
{
  answer: true; // or false
}
```

### Fill in the Blank

```typescript
// User Answer Format
{
  answer: 'user typed answer';
}

// Correct Answer Format
{
  answer: 'expected answer';
}
```

### Essay/Short Answer

```typescript
// User Answer Format
{
  answer: "User's essay response...";
}

// Correct Answer Format
{
  answer: 'Sample answer or grading rubric';
}
```

---

## Error Handling

```javascript
try {
  const response = await fetch(
    `/api/course-quiz-attempts/${attemptId}/review`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    },
  );

  if (!response.ok) {
    const error = await response.json();

    switch (response.status) {
      case 400:
        console.error('Quiz not yet submitted:', error.message);
        break;
      case 404:
        console.error('Quiz attempt not found:', error.message);
        break;
      case 401:
        console.error('Unauthorized access:', error.message);
        // Redirect to login
        break;
      default:
        console.error('Unexpected error:', error.message);
    }

    return;
  }

  const reviewData = await response.json();
  // Process the review data...
} catch (error) {
  console.error('Network error:', error);
  // Handle network errors
}
```

---

## Notes

1. **Security**: Users can only access their own quiz attempts
2. **Status Requirements**: Review is only available for submitted quizzes
3. **Data Consistency**: All scoring and statistics are calculated server-side
4. **Performance**: The API includes all necessary data in a single request to minimize round trips
5. **Extensibility**: The metadata fields allow for future enhancements without breaking changes

This API provides all the information needed to create a comprehensive quiz results interface that matches the design shown in your image, including user answers, correct answers, explanations, and detailed scoring breakdowns.
