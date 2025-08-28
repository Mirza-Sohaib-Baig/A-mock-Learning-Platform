# SCORM Quiz Setup Guide

## Quick Setup Steps

### 1. Run Database Migration
```bash
npm run migration:run
```

This will create the `scorm_quiz_attempts` table with all necessary indexes and foreign key constraints.

### 2. Restart Application
```bash
npm run start:dev
```

The new SCORM quiz endpoints will be available at `/api/scorm-quiz-attempts/*`

### 3. Test API Endpoints

#### Start a Quiz Attempt
```bash
curl -X POST http://localhost:3000/api/scorm-quiz-attempts/start \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "courseId": "your-course-uuid",
    "lessonSlug": "lesson-1-js-overview",
    "moduleSlug": "module-1-js-basics",
    "quizTitle": "JavaScript Basics Quiz",
    "scoId": "quiz_1"
  }'
```

#### Complete a Quiz Attempt
```bash
curl -X POST http://localhost:3000/api/scorm-quiz-attempts/complete \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "attemptId": "attempt-uuid-from-start",
    "score": 85.5,
    "completionThreshold": 80.0,
    "passed": true,
    "timeSpent": 15,
    "scormData": {
      "lesson_location": "question_3",
      "suspend_data": "user_progress_data",
      "lesson_status": "completed"
    }
  }'
```

## What's New

### New Database Table
- `scorm_quiz_attempts`: Tracks all SCORM quiz attempts
- Stores scores, completion status, SCORM data, and user responses
- Links to existing `course` and `lms_user` tables

### New API Endpoints
- `POST /api/scorm-quiz-attempts/start`: Start tracking a quiz attempt
- `POST /api/scorm-quiz-attempts/complete`: Complete a quiz attempt
- `GET /api/scorm-quiz-attempts/:attemptId`: Get attempt details
- `GET /api/scorm-quiz-attempts/user/attempts`: Get user's quiz history
- `GET /api/scorm-quiz-attempts/course/:courseId/statistics`: Get quiz analytics

### Integration with Existing System
- Works with current course manifest structure
- Validates course enrollment before allowing quiz access
- Prevents multiple active attempts for same quiz
- Stores SCORM-specific data for analytics

## Key Features

### 1. Enrollment Validation
- Users must be enrolled in course to take quizzes
- Returns 403 Forbidden if not enrolled

### 2. Attempt Management
- Tracks attempt number for each user/quiz combination
- Prevents multiple active attempts
- Stores completion status and scores

### 3. SCORM Data Storage
- Captures SCORM-specific data (lesson_location, suspend_data, etc.)
- Stores user responses if available
- Maintains compatibility with existing SCORM workflow

### 4. Analytics Support
- Provides quiz statistics and performance metrics
- Tracks pass rates, average scores, and time spent
- Supports both course-wide and lesson-specific analytics

## Frontend Integration Points

### 1. Quiz Launch
- Extract quiz data from course manifest
- Call start endpoint before launching SCORM player
- Store attempt ID for completion tracking

### 2. SCORM Completion
- Capture SCORM data when quiz completes
- Call complete endpoint with score and metadata
- Handle errors and retry logic

### 3. Progress Display
- Use user attempts endpoint to show quiz history
- Display completion status in course navigation
- Show analytics in admin dashboards

## Error Handling

### Common Error Codes
- `400 Bad Request`: Invalid data or active attempt exists
- `403 Forbidden`: User not enrolled in course
- `404 Not Found`: Course or attempt not found
- `401 Unauthorized`: Invalid or missing JWT token

### Validation Rules
- Course enrollment required for all quiz operations
- Only one active attempt per user per quiz
- Attempt can only be completed once
- All required fields must be provided

## Performance Considerations

### Database Indexes
- Indexed on `courseId`, `userId`, `lessonSlug`, and `status`
- Composite index on `(userId, courseId, lessonSlug)`
- Optimized for common query patterns

### Caching Strategy
- Course manifest data should be cached
- Attempt data cached during quiz session
- Use optimistic updates for better UX

## Security Features

### Authentication
- All endpoints require JWT authentication
- User can only access their own attempts
- Course enrollment validation on all operations

### Data Validation
- Input sanitization for all fields
- SCORM data validation
- Prevention of duplicate attempts

## Monitoring and Debugging

### Logging
- Log all attempt start/completion events
- Track SCORM data for debugging
- Monitor performance metrics

### Database Monitoring
- Track table growth and performance
- Monitor query execution times
- Set up alerts for errors

## Next Steps

1. **Test with Real SCORM Content**: Verify integration with actual SCORM packages
2. **Frontend Implementation**: Follow the integration guide for frontend development
3. **Analytics Dashboard**: Build admin dashboards for quiz analytics
4. **Performance Optimization**: Monitor and optimize based on usage patterns

The system is designed to work seamlessly with your existing SCORM workflow while providing powerful analytics and progress tracking capabilities. 