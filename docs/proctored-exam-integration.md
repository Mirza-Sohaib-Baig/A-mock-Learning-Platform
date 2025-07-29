# Proctored Exam Integration Guide

## Overview

This document outlines the integration requirements for Proctored Exams in the Stellar LMS platform. Proctored exams follow a 3-tab workflow similar to Practicum exams but with different content requirements.

## Exam Workflow (3 Tabs)

### 1. Exam Details Tab
- Basic exam configuration (title, category, date, instructions, etc.)
- Same structure as practicum exams but with different validation rules

### 2. Questions Tab  
- Question library management
- Create, edit, delete questions
- Question types: MCQ, True/False, Short Answer, etc.
- Difficulty levels: Easy, Medium, Hard
- Categories and answer options

### 3. Preview & Publish Tab
- Review exam summary
- Validate completeness
- Publish or schedule exam

## Required APIs for Frontend Integration

### 1. Exam Creation & Management

#### Create Proctored Exam
```
POST /api/exams/proctored
```
**Purpose**: Create a new proctored exam with basic details (Tab 1)

**Request Body**:
```json
{
  "title": "CS101 Final Exam",
  "description": "Final examination for Computer Science 101",
  "examType": "proctored",
  "examCategory": "final",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "duration": 120,
  "examDate": "2025-07-30T19:00:00.000Z",
  "maxAttempts": 1,
  "passingScore": 70,
  "instructions": "Read all questions carefully before answering"
}
```

**Response**:
```json
{
  "code": 201,
  "status": "success", 
  "message": "Exam created successfully",
  "data": {
    "examId": "uuid",
    "title": "CS101 Final Exam",
    "examType": "proctored",
    "examCategory": "final",
    "status": "draft",
    // ... other fields
  }
}
```

#### Get Proctored Exam Details
```
GET /api/exams/proctored/{examId}
```
**Purpose**: Get complete exam data for editing

#### Update Exam Details
```
PATCH /api/exams/proctored/{examId}/details
```
**Purpose**: Update basic exam information (Tab 1)

### 2. Question Management

#### Get Questions for Exam
```
GET /api/exams/{examId}/questions
```
**Purpose**: Load question library for the exam (Tab 2)

**Response**:
```json
{
  "code": 200,
  "status": "success",
  "message": "Questions retrieved successfully", 
  "data": [
    {
      "questionId": "uuid",
      "questionText": "Define polymorphism in programming.",
      "questionType": "MCQ",
      "difficultyLevel": "medium",
      "category": "Programming Concepts",
      "options": [
        { "id": "a", "text": "Option A", "isCorrect": true },
        { "id": "b", "text": "Option B", "isCorrect": false }
      ],
      "points": 10
    }
  ]
}
```

#### Create Question
```
POST /api/exams/{examId}/questions
```
**Purpose**: Add new question to exam (Tab 2)

**Request Body**:
```json
{
  "questionText": "What is the time complexity of binary search?",
  "questionType": "MCQ",
  "difficultyLevel": "medium",
  "category": "Algorithms",
  "options": [
    { "text": "O(1)", "isCorrect": false },
    { "text": "O(log n)", "isCorrect": true },
    { "text": "O(n)", "isCorrect": false },
    { "text": "O(n²)", "isCorrect": false }
  ],
  "points": 10
}
```

#### Update Question
```
PATCH /api/exams/questions/{questionId}
```
**Purpose**: Edit existing question

#### Delete Question
```
DELETE /api/exams/questions/{questionId}
```
**Purpose**: Remove question from exam

### 3. Preview & Publishing

#### Get Exam Preview
```
GET /api/exams/proctored/{examId}/preview
```
**Purpose**: Get exam summary for review (Tab 3)

**Response**:
```json
{
  "code": 200,
  "status": "success",
  "message": "Exam preview retrieved successfully",
  "data": {
    "examId": "uuid",
    "summary": {
      "duration": 120,
      "questions": 15,
      "maxMarks": 100,
      "passingScore": 70,
      "attempts": "1"
    },
    "validation": {
      "hasQuestions": true,
      "allQuestionsHaveDifficulty": true,
      "isComplete": true,
      "missingFields": []
    }
  }
}
```

#### Publish Exam
```
POST /api/exams/proctored/{examId}/publish
```
**Purpose**: Publish the exam (Tab 3)

**Request Body**:
```json
{
  "status": "published",
  "isActive": true
}
```

### 4. Student-Facing APIs

#### Get Available Proctored Exams
```
GET /api/exams/proctored/available
```
**Purpose**: List published proctored exams for students

#### Start Proctored Exam
```
POST /api/exams/proctored/{examId}/start
```
**Purpose**: Begin taking a proctored exam

#### Submit Proctored Exam
```
POST /api/exams/proctored/instances/{instanceId}/submit
```
**Purpose**: Submit exam answers

## Frontend Integration Requirements

### 1. Exam Details Tab
- Form fields: title, category, date, instructions, course, duration, passing score, etc.
- Validation: All required fields must be filled
- API calls: Create/Update exam details

### 2. Questions Tab
- Question library display with type and difficulty tags
- Create question modal with:
  - Question type dropdown (MCQ, True/False, Short Answer, etc.)
  - Difficulty level dropdown (Easy, Medium, Hard)
  - Category selection
  - Question text input
  - Answer options (for MCQ)
  - Points assignment
- Question management: Edit, delete individual questions
- API calls: CRUD operations for questions

### 3. Preview & Publish Tab
- Summary cards showing: Duration, Questions count, Max marks, Passing score, Attempts
- Validation status showing completeness
- Publish/Schedule buttons
- API calls: Get preview, publish exam

## Validation Rules

### Proctored Exam Requirements
1. **Questions Required**: Must have at least one question before publishing
2. **Difficulty Levels**: All questions must have difficulty levels set
3. **Question Types**: Support for MCQ, True/False, Short Answer, Fill in the Blank, Numerical
4. **Points**: All questions must have positive point values
5. **Options**: MCQ questions must have at least 2 options with one correct answer

### Publishing Validation
- Exam must have questions
- All questions must have difficulty levels
- Basic exam details must be complete
- Passing score must be valid percentage

## Error Handling

### Common Error Responses
```json
{
  "code": 400,
  "status": "error",
  "message": "Cannot publish exam without questions",
  "data": null
}
```

```json
{
  "code": 400,
  "status": "error", 
  "message": "All questions must have difficulty levels for Proctored exams",
  "data": null
}
```

## Integration Checklist

- [ ] Exam creation with proper examType: "proctored"
- [ ] Question library management (CRUD operations)
- [ ] Difficulty level assignment for all questions
- [ ] Question type validation
- [ ] Preview functionality with validation
- [ ] Publishing with proper validation
- [ ] Student-facing exam access
- [ ] Error handling for all scenarios

---