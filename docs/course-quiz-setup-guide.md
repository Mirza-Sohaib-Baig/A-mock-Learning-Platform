# Course Quiz System Setup Guide

## Quick Setup

### 1. Run Database Migration

First, run the migration to create the new database tables:

```bash
npm run migration:run
```

This will create:
- `course_quizzes` table
- `course_quiz_attempts` table  
- `course_quiz_question_attempts` table
- All necessary indexes and foreign key constraints

### 2. Restart Your Application

The new module has been added to `app.module.ts`, so restart your application:

```bash
npm run start:dev
```

### 3. Test the API Endpoints

The following endpoints should now be available:

#### Course Quiz Management
- `POST /api/course-quizzes` - Create a new course quiz
- `GET /api/course-quizzes` - Get all course quizzes
- `GET /api/course-quizzes/:quizId` - Get specific quiz
- `PUT /api/course-quizzes/:quizId` - Update quiz
- `POST /api/course-quizzes/:quizId/publish` - Publish quiz
- `DELETE /api/course-quizzes/:quizId` - Delete quiz

#### Quiz Attempts
- `POST /api/course-quiz-attempts/start` - Start a quiz attempt
- `POST /api/course-quiz-attempts/submit` - Submit quiz answers
- `GET /api/course-quiz-attempts/:attemptId` - Get attempt details
- `GET /api/course-quiz-attempts/user/attempts` - Get user attempts
- `GET /api/course-quiz-attempts/course/:courseId/attempts` - Get course attempts

### 4. Create Your First Quiz

#### Step 1: Create a Course Quiz

```bash
curl -X POST http://localhost:3000/api/course-quizzes \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "title": "JavaScript Fundamentals Quiz",
    "description": "Test your knowledge of JavaScript basics",
    "courseId": "YOUR_COURSE_ID",
    "lessonSlug": "lesson-1-js-overview",
    "moduleSlug": "module-1-js-basics",
    "timeLimit": 30,
    "maxAttempts": 3,
    "passingScore": 70.0,
    "totalPoints": 100,
    "scormData": {
      "sco_id": "quiz_1",
      "completion_threshold": 0.8
    }
  }'
```

#### Step 2: Publish the Quiz

```bash
curl -X POST http://localhost:3000/api/course-quizzes/QUIZ_ID/publish \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Step 3: Start a Quiz Attempt

```bash
curl -X POST http://localhost:3000/api/course-quiz-attempts/start \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "quizId": "QUIZ_ID",
    "metadata": {
      "browser": "Chrome",
      "version": "120.0.0.0"
    }
  }'
```

#### Step 4: Submit Quiz Answers

```bash
curl -X POST http://localhost:3000/api/course-quiz-attempts/submit \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "attemptId": "ATTEMPT_ID",
    "answers": [
      {
        "questionLibraryId": "QUESTION_ID_1",
        "order": 1,
        "userAnswer": { "answer": "A" },
        "timeSpent": 30
      },
      {
        "questionLibraryId": "QUESTION_ID_2", 
        "order": 2,
        "userAnswer": { "answer": true },
        "timeSpent": 15
      }
    ]
  }'
```

### 5. Integration with Existing Systems

#### Course Manifest Integration

The quiz system integrates with your existing course manifest structure. Quizzes are linked via `moduleSlug` and `lessonSlug`:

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

#### Question Library Integration

The system uses your existing Question Library for questions. Make sure you have questions in your question library before creating quizzes.

### 6. Testing Checklist

- [ ] Database migration runs successfully
- [ ] Application starts without errors
- [ ] Course quiz creation works
- [ ] Quiz publishing works
- [ ] Quiz attempt starting works
- [ ] Quiz submission and grading works
- [ ] Attempt retrieval works
- [ ] Enrollment validation works

### 7. Common Issues and Solutions

#### Issue: 404 Error on API endpoints
**Solution**: Make sure the CourseQuizzesModule is properly imported in app.module.ts

#### Issue: Database foreign key errors
**Solution**: Ensure the migration ran successfully and all referenced tables exist

#### Issue: "Quiz not found" error
**Solution**: Make sure the quiz exists and is published

#### Issue: "User not enrolled" error
**Solution**: Ensure the user is enrolled in the course before attempting quizzes

### 8. Next Steps

1. **Create sample quizzes** for your existing courses
2. **Test with enrolled users** to ensure the flow works
3. **Integrate with your frontend** to use the new APIs
4. **Add analytics and reporting** features
5. **Implement advanced features** like question randomization

### 9. API Documentation

For complete API documentation, see:
- [Course Quiz Attempts API Documentation](course-quiz-attempts-api.md)
- Swagger documentation at `/api` when running the application

### 10. Support

If you encounter any issues:
1. Check the application logs for error messages
2. Verify database tables were created correctly
3. Ensure all dependencies are properly imported
4. Test with the provided curl examples above 