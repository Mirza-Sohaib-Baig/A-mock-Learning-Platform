# RQ Resilience API Integration Guide

This document provides comprehensive information for frontend developers to integrate with the RQ (Redis Queue) Resilience Assessment APIs.

## Table of Contents

1. [Overview](#overview)
2. [Authentication](#authentication)
3. [API Endpoints](#api-endpoints)
4. [Data Models](#data-models)
5. [Question Types](#question-types)
6. [Frontend Integration Examples](#frontend-integration-examples)
7. [Error Handling](#error-handling)
8. [Best Practices](#best-practices)

## Overview

The RQ Resilience module provides a comprehensive assessment system for measuring and tracking resilience-related competencies. The system supports:

- **Assessment Management**: Create, update, and manage resilience assessments
- **Section Management**: Organize questions into logical sections
- **Question Management**: Support for multiple question types
- **Response Tracking**: Track learner progress and submissions
- **Multi-tenant Support**: Organization-specific assessments

## Authentication

All API endpoints require JWT authentication. Include the Bearer token in the Authorization header:

```http
Authorization: Bearer <your-jwt-token>
```

### Role-Based Access

- **Admin Role**: Full access to all assessment management features
- **User Role**: Access to learner-specific endpoints (start assessment, submit answers)

## API Endpoints

### Base URL
```
/api/rq-resilience
```

### Assessment Management (Admin Only)

#### Create Assessment
```http
POST /api/rq-resilience/assessments
Content-Type: application/json
Authorization: Bearer <token>

{
  "title": "Resilience Assessment 2024",
  "description": "Comprehensive resilience evaluation",
  "instructions": "Please answer all questions honestly",
  "courseId": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Response:**
```json
{
  "assessmentId": "550e8400-e29b-41d4-a716-446655440001",
  "title": "Resilience Assessment 2024",
  "description": "Comprehensive resilience evaluation",
  "instructions": "Please answer all questions honestly",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "draft",
  "isActive": true,
  "createdAt": "2024-01-15T10:30:00Z",
  "updatedAt": "2024-01-15T10:30:00Z"
}
```

#### Get All Assessments
```http
GET /api/rq-resilience/assessments?page=1&limit=10&search=resilience&status=published&courseId=550e8400-e29b-41d4-a716-446655440000
Authorization: Bearer <token>
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `search` (optional): Search term for title/description
- `status` (optional): Filter by status (draft, published, archived)
- `courseId` (optional): Filter by course ID

#### Get Assessment by ID
```http
GET /api/rq-resilience/assessments/{assessmentId}
Authorization: Bearer <token>
```

#### Update Assessment
```http
PATCH /api/rq-resilience/assessments/{assessmentId}
Content-Type: application/json
Authorization: Bearer <token>

{
  "title": "Updated Assessment Title",
  "description": "Updated description",
  "isActive": true
}
```

#### Delete Assessment
```http
DELETE /api/rq-resilience/assessments/{assessmentId}
Authorization: Bearer <token>
```

#### Publish Assessment
```http
POST /api/rq-resilience/assessments/{assessmentId}/publish
Authorization: Bearer <token>
```

#### Preview Assessment
```http
GET /api/rq-resilience/assessments/{assessmentId}/preview
Authorization: Bearer <token>
```

### Section Management (Admin Only)

#### Create Section
```http
POST /api/rq-resilience/assessments/{assessmentId}/sections
Content-Type: application/json
Authorization: Bearer <token>

{
  "title": "Personal Resilience",
  "description": "Questions about personal resilience factors",
  "order": 1
}
```

#### Update Section
```http
PATCH /api/rq-resilience/sections/{sectionId}
Content-Type: application/json
Authorization: Bearer <token>

{
  "title": "Updated Section Title",
  "description": "Updated section description",
  "order": 2
}
```

#### Delete Section
```http
DELETE /api/rq-resilience/sections/{sectionId}
Authorization: Bearer <token>
```

### Question Management (Admin Only)

#### Create Question
```http
POST /api/rq-resilience/sections/{sectionId}/questions
Content-Type: application/json
Authorization: Bearer <token>

{
  "questionText": "How do you typically handle stressful situations?",
  "questionType": "single_choice",
  "order": 1,
  "isRequired": true,
  "options": {
    "choices": [
      { "id": "opt1", "text": "I avoid them" },
      { "id": "opt2", "text": "I face them head-on" },
      { "id": "opt3", "text": "I seek help from others" }
    ]
  }
}
```

#### Update Question
```http
PATCH /api/rq-resilience/questions/{questionId}
Content-Type: application/json
Authorization: Bearer <token>

{
  "questionText": "Updated question text",
  "isRequired": false,
  "order": 2
}
```

#### Delete Question
```http
DELETE /api/rq-resilience/questions/{questionId}
Authorization: Bearer <token>
```

#### Reorder Questions
```http
PATCH /api/rq-resilience/sections/{sectionId}/questions/reorder
Content-Type: application/json
Authorization: Bearer <token>

{
  "questionIds": [
    "550e8400-e29b-41d4-a716-446655440001",
    "550e8400-e29b-41d4-a716-446655440002",
    "550e8400-e29b-41d4-a716-446655440003"
  ]
}
```

### Learner Response Endpoints

#### Start Assessment
```http
POST /api/rq-resilience/assessments/{assessmentId}/start
Authorization: Bearer <token>
```

**Response:**
```json
{
  "responseId": "550e8400-e29b-41d4-a716-446655440004",
  "assessmentId": "550e8400-e29b-41d4-a716-446655440001",
  "userId": "550e8400-e29b-41d4-a716-446655440005",
  "status": "in_progress",
  "startedAt": "2024-01-15T10:30:00Z"
}
```

#### Save Answers
```http
POST /api/rq-resilience/responses/{responseId}/answers
Content-Type: application/json
Authorization: Bearer <token>

[
  {
    "questionId": "550e8400-e29b-41d4-a716-446655440001",
    "answerValue": { "selectedChoice": "opt2" }
  },
  {
    "questionId": "550e8400-e29b-41d4-a716-446655440002",
    "answerValue": { "text": "I usually take a step back and analyze the situation" }
  }
]
```

#### Submit Assessment
```http
POST /api/rq-resilience/responses/{responseId}/submit
Authorization: Bearer <token>
```

#### Get Response
```http
GET /api/rq-resilience/responses/{responseId}
Authorization: Bearer <token>
```

## Data Models

### Assessment
```typescript
interface RQResilienceAssessment {
  assessmentId: string;
  title: string;
  description?: string;
  instructions?: string;
  courseId: string;
  organizationId?: string;
  createdBy?: string;
  status: 'draft' | 'published' | 'archived';
  publishedAt?: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  sections?: RQAssessmentSection[];
  responses?: RQAssessmentResponse[];
}
```

### Section
```typescript
interface RQAssessmentSection {
  sectionId: string;
  assessmentId: string;
  title: string;
  description?: string;
  order: number;
  createdAt: Date;
  updatedAt: Date;
  questions?: RQAssessmentQuestion[];
}
```

### Question
```typescript
interface RQAssessmentQuestion {
  questionId: string;
  sectionId: string;
  questionText: string;
  questionType: RQQuestionType;
  order: number;
  isRequired: boolean;
  options?: any;
  settings?: any;
  createdAt: Date;
  updatedAt: Date;
}
```

### Response
```typescript
interface RQAssessmentResponse {
  responseId: string;
  assessmentId: string;
  userId: string;
  startedAt: Date;
  submittedAt?: Date;
  status: 'in_progress' | 'completed';
  createdAt: Date;
  updatedAt: Date;
  answers?: RQAssessmentAnswer[];
}
```

### Answer
```typescript
interface RQAssessmentAnswer {
  answerId: string;
  responseId: string;
  questionId: string;
  answerValue: any;
  createdAt: Date;
  updatedAt: Date;
}
```

## Question Types

The system supports the following question types:

### 1. Short Text
```json
{
  "questionType": "short_text",
  "questionText": "What is your name?",
  "isRequired": true
}
```

### 2. Long Text
```json
{
  "questionType": "long_text",
  "questionText": "Describe your experience with resilience training.",
  "isRequired": true
}
```

### 3. Single Choice
```json
{
  "questionType": "single_choice",
  "questionText": "How do you handle stress?",
  "options": {
    "choices": [
      { "id": "opt1", "text": "Avoid it" },
      { "id": "opt2", "text": "Face it directly" },
      { "id": "opt3", "text": "Seek help" }
    ]
  }
}
```

### 4. Multiple Choice
```json
{
  "questionType": "multiple_choice",
  "questionText": "Which strategies do you use for resilience?",
  "options": {
    "choices": [
      { "id": "opt1", "text": "Meditation" },
      { "id": "opt2", "text": "Exercise" },
      { "id": "opt3", "text": "Social support" },
      { "id": "opt4", "text": "Professional help" }
    ]
  }
}
```

### 5. Likert Scale
```json
{
  "questionType": "likert_scale",
  "questionText": "I feel confident in my ability to bounce back from setbacks.",
  "options": {
    "scale": {
      "min": 1,
      "max": 5,
      "labels": {
        "1": "Strongly Disagree",
        "2": "Disagree",
        "3": "Neutral",
        "4": "Agree",
        "5": "Strongly Agree"
      }
    }
  }
}
```

### 6. Ranking
```json
{
  "questionType": "ranking",
  "questionText": "Rank these resilience factors by importance:",
  "options": {
    "items": [
      { "id": "item1", "text": "Social support" },
      { "id": "item2", "text": "Self-care" },
      { "id": "item3", "text": "Problem-solving" },
      { "id": "item4", "text": "Optimism" }
    ]
  }
}
```

### 7. True/False
```json
{
  "questionType": "true_false",
  "questionText": "I believe I can learn from my mistakes.",
  "isRequired": true
}
```

### 8. Rating
```json
{
  "questionType": "rating",
  "questionText": "Rate your current resilience level:",
  "settings": {
    "min": 1,
    "max": 10,
    "step": 1
  }
}
```

## Frontend Integration Examples

### React/TypeScript Example

#### Assessment List Component
```typescript
import React, { useState, useEffect } from 'react';

interface Assessment {
  assessmentId: string;
  title: string;
  description?: string;
  status: string;
  createdAt: string;
}

const AssessmentList: React.FC = () => {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAssessments();
  }, []);

  const fetchAssessments = async () => {
    try {
      const response = await fetch('/api/rq-resilience/assessments', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setAssessments(data.assessments || []);
      }
    } catch (error) {
      console.error('Error fetching assessments:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <h2>Resilience Assessments</h2>
      {assessments.map(assessment => (
        <div key={assessment.assessmentId} className="assessment-card">
          <h3>{assessment.title}</h3>
          <p>{assessment.description}</p>
          <span className={`status ${assessment.status}`}>
            {assessment.status}
          </span>
        </div>
      ))}
    </div>
  );
};
```

#### Question Component
```typescript
import React, { useState } from 'react';

interface QuestionProps {
  question: {
    questionId: string;
    questionText: string;
    questionType: string;
    isRequired: boolean;
    options?: any;
  };
  onAnswer: (questionId: string, answer: any) => void;
}

const QuestionComponent: React.FC<QuestionProps> = ({ question, onAnswer }) => {
  const [answer, setAnswer] = useState<any>(null);

  const handleAnswer = (value: any) => {
    setAnswer(value);
    onAnswer(question.questionId, value);
  };

  const renderQuestion = () => {
    switch (question.questionType) {
      case 'single_choice':
        return (
          <div>
            <p>{question.questionText}</p>
            {question.options?.choices?.map((choice: any) => (
              <label key={choice.id}>
                <input
                  type="radio"
                  name={question.questionId}
                  value={choice.id}
                  onChange={() => handleAnswer({ selectedChoice: choice.id })}
                />
                {choice.text}
              </label>
            ))}
          </div>
        );

      case 'multiple_choice':
        return (
          <div>
            <p>{question.questionText}</p>
            {question.options?.choices?.map((choice: any) => (
              <label key={choice.id}>
                <input
                  type="checkbox"
                  value={choice.id}
                  onChange={(e) => {
                    const currentAnswers = answer?.selectedChoices || [];
                    const newAnswers = e.target.checked
                      ? [...currentAnswers, choice.id]
                      : currentAnswers.filter((id: string) => id !== choice.id);
                    handleAnswer({ selectedChoices: newAnswers });
                  }}
                />
                {choice.text}
              </label>
            ))}
          </div>
        );

      case 'likert_scale':
        return (
          <div>
            <p>{question.questionText}</p>
            <div className="likert-scale">
              {Array.from({ length: 5 }, (_, i) => i + 1).map(value => (
                <label key={value}>
                  <input
                    type="radio"
                    name={question.questionId}
                    value={value}
                    onChange={() => handleAnswer({ scaleValue: value })}
                  />
                  {value}
                </label>
              ))}
            </div>
          </div>
        );

      case 'short_text':
        return (
          <div>
            <p>{question.questionText}</p>
            <input
              type="text"
              onChange={(e) => handleAnswer({ text: e.target.value })}
              placeholder="Enter your answer"
            />
          </div>
        );

      case 'long_text':
        return (
          <div>
            <p>{question.questionText}</p>
            <textarea
              onChange={(e) => handleAnswer({ text: e.target.value })}
              placeholder="Enter your answer"
              rows={4}
            />
          </div>
        );

      default:
        return <p>Unsupported question type</p>;
    }
  };

  return (
    <div className="question">
      {renderQuestion()}
      {question.isRequired && <span className="required">* Required</span>}
    </div>
  );
};
```

#### Assessment Taking Component
```typescript
import React, { useState, useEffect } from 'react';

const AssessmentTaking: React.FC<{ assessmentId: string }> = ({ assessmentId }) => {
  const [response, setResponse] = useState<any>(null);
  const [answers, setAnswers] = useState<Map<string, any>>(new Map());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    startAssessment();
  }, [assessmentId]);

  const startAssessment = async () => {
    try {
      const response = await fetch(`/api/rq-resilience/assessments/${assessmentId}/start`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setResponse(data);
      }
    } catch (error) {
      console.error('Error starting assessment:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveAnswers = async () => {
    if (!response?.responseId) return;

    const answersArray = Array.from(answers.entries()).map(([questionId, answer]) => ({
      questionId,
      answerValue: answer
    }));

    try {
      await fetch(`/api/rq-resilience/responses/${response.responseId}/answers`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(answersArray)
      });
    } catch (error) {
      console.error('Error saving answers:', error);
    }
  };

  const submitAssessment = async () => {
    if (!response?.responseId) return;

    try {
      await fetch(`/api/rq-resilience/responses/${response.responseId}/submit`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });
      alert('Assessment submitted successfully!');
    } catch (error) {
      console.error('Error submitting assessment:', error);
    }
  };

  const handleAnswer = (questionId: string, answer: any) => {
    setAnswers(prev => new Map(prev.set(questionId, answer)));
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <h2>Taking Assessment</h2>
      <button onClick={saveAnswers}>Save Progress</button>
      <button onClick={submitAssessment}>Submit Assessment</button>
    </div>
  );
};
```

## Error Handling

### Common HTTP Status Codes

- **200 OK**: Request successful
- **201 Created**: Resource created successfully
- **204 No Content**: Resource deleted successfully
- **400 Bad Request**: Invalid request data
- **401 Unauthorized**: Authentication required
- **403 Forbidden**: Insufficient permissions
- **404 Not Found**: Resource not found
- **500 Internal Server Error**: Server error

### Error Response Format

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "error": "Bad Request",
  "details": [
    {
      "field": "title",
      "message": "Title is required"
    }
  ]
}
```

### Frontend Error Handling Example

```typescript
const handleApiCall = async (apiCall: () => Promise<Response>) => {
  try {
    const response = await apiCall();
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'An error occurred');
    }
    
    return await response.json();
  } catch (error) {
    console.error('API Error:', error);
    // Handle error in UI
    throw error;
  }
};
```

## Best Practices

### 1. Authentication
- Always include the JWT token in API requests
- Handle token expiration gracefully
- Implement automatic token refresh if needed

### 2. Data Management
- Cache assessment data when appropriate
- Implement optimistic updates for better UX
- Save progress automatically to prevent data loss

### 3. User Experience
- Show loading states during API calls
- Provide clear error messages to users
- Implement progress indicators for long assessments
- Allow users to save and resume assessments

### 4. Performance
- Implement pagination for large lists
- Use debouncing for search functionality
- Lazy load assessment content when possible

### 5. Security
- Never expose sensitive data in client-side code
- Validate all user inputs
- Use HTTPS for all API communications

### 6. Accessibility
- Ensure all form elements are properly labeled
- Provide keyboard navigation support
- Use semantic HTML elements
- Include proper ARIA attributes

## Conclusion

This API provides a comprehensive solution for managing and taking resilience assessments. By following the patterns and examples provided, frontend developers can create rich, interactive experiences for both assessment creators and learners.

For additional support or questions, please refer to the main API documentation or contact the development team.
