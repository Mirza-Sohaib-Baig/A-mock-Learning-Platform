# SCORM Quiz Integration Guide

## Overview

This guide explains how to integrate SCORM-based quizzes with the existing course system. The system tracks quiz attempts while keeping SCORM packages on DigitalOcean Spaces, providing analytics and progress tracking without disrupting the current SCORM workflow.

## How It Works

### Current Setup
- **SCORM Packages**: Stored on DigitalOcean Spaces
- **Course Manifest**: Contains quiz structure with `sco_id` and `completion_threshold`
- **Quiz Access**: Via course manifest paths (e.g., `module-1/lesson-1/quiz-1`)

### New Integration
- **Attempt Tracking**: Database tracks when users start/complete quizzes
- **SCORM Data Storage**: Stores SCORM-specific data (scores, completion status, user responses)
- **Analytics**: Provides detailed quiz performance analytics
- **Progress Integration**: Works with existing course enrollment system

## API Endpoints

### 1. Start Quiz Attempt
**Endpoint**: `POST /api/scorm-quiz-attempts/start`

**When to Use**: When user clicks "Start Quiz" in your SCORM player

**Required Data**:
- `courseId`: UUID of the course
- `lessonSlug`: Lesson identifier from course manifest (e.g., "lesson-1-js-overview")
- `moduleSlug`: Module identifier from course manifest (e.g., "module-1-js-basics")
- `quizTitle`: Quiz title from manifest
- `scoId`: SCORM SCO ID from manifest (e.g., "quiz_1")

**Response**: Returns attempt ID and metadata for tracking

### 2. Complete Quiz Attempt
**Endpoint**: `POST /api/scorm-quiz-attempts/complete`

**When to Use**: When SCORM reports quiz completion (via SCORM API calls)

**Required Data**:
- `attemptId`: UUID returned from start attempt
- `score`: SCORM score (0-100)
- `completionThreshold`: Pass threshold from manifest
- `passed`: Boolean indicating if user passed
- `timeSpent`: Time spent in minutes
- `scormData`: SCORM-specific data (lesson_location, suspend_data, etc.)
- `userResponses`: User's quiz responses (if captured)

### 3. Get Attempt Details
**Endpoint**: `GET /api/scorm-quiz-attempts/:attemptId`

**When to Use**: To display attempt results or resume incomplete attempts

### 4. Get User Attempts
**Endpoint**: `GET /api/scorm-quiz-attempts/user/attempts?courseId=:courseId`

**When to Use**: To show user's quiz history and progress

### 5. Get Course Statistics
**Endpoint**: `GET /api/scorm-quiz-attempts/course/:courseId/statistics?lessonSlug=:lessonSlug`

**When to Use**: For admin dashboards and analytics

## Frontend Implementation Flow

### Step 1: Quiz Launch
1. User navigates to quiz in course
2. Frontend extracts quiz data from course manifest:
   ```json
   {
     "type": "quiz",
     "title": "JavaScript Basics Quiz",
     "sco_id": "quiz_1",
     "scorm": {
       "completion_threshold": 0.8
     }
   }
   ```
3. Call `POST /api/scorm-quiz-attempts/start` with manifest data
4. Store returned `attemptId` in session/localStorage
5. Launch SCORM player with quiz URL

### Step 2: SCORM Integration
1. In your SCORM player, listen for SCORM API calls
2. When quiz completes, capture:
   - Final score
   - Completion status
   - Time spent
   - User responses (if available)
   - SCORM data (lesson_location, suspend_data, etc.)
3. Call `POST /api/scorm-quiz-attempts/complete` with captured data

### Step 3: Progress Tracking
1. Use `GET /api/scorm-quiz-attempts/user/attempts` to show quiz history
2. Display attempt status, scores, and completion dates
3. Show progress indicators in course navigation

## Data Structure

### Course Manifest Quiz Entry
```json
{
  "type": "quiz",
  "title": "JavaScript Basics Quiz",
  "description": "Test your JavaScript knowledge",
  "sco_id": "quiz_1",
  "scorm": {
    "completion_threshold": 0.8,
    "max_attempts": 3,
    "time_limit": 30
  }
}
```

### Attempt Response Structure
```json
{
  "attemptId": "uuid-here",
  "courseId": "course-uuid",
  "userId": "user-uuid",
  "lessonSlug": "lesson-1-js-overview",
  "moduleSlug": "module-1-js-basics",
  "quizTitle": "JavaScript Basics Quiz",
  "scoId": "quiz_1",
  "attemptNumber": 1,
  "status": "completed",
  "startedAt": "2024-01-15T10:30:00Z",
  "completedAt": "2024-01-15T10:45:00Z",
  "score": 85.5,
  "completionThreshold": 80.0,
  "passed": true,
  "timeSpent": 15,
  "scormData": {
    "lesson_location": "question_3",
    "suspend_data": "user_progress_data",
    "lesson_status": "completed"
  },
  "userResponses": {
    "question_1": { "answer": "A", "correct": true },
    "question_2": { "answer": "B", "correct": false }
  }
}
```

## Integration Points

### 1. Course Navigation
- Show quiz completion status (not started, in progress, completed, passed/failed)
- Display attempt count and best score
- Enable/disable quiz access based on prerequisites

### 2. SCORM Player
- Capture attempt start when quiz loads
- Track time spent during quiz
- Capture completion data when quiz finishes
- Handle quiz resumption for incomplete attempts

### 3. Progress Dashboard
- Show overall course progress including quiz completion
- Display quiz scores and pass/fail status
- Provide detailed attempt history

### 4. Admin Analytics
- View quiz performance across all users
- Analyze pass rates and average scores
- Track time spent on quizzes
- Identify problematic questions or topics

## Error Handling

### Common Scenarios
1. **User not enrolled**: Return 403 Forbidden
2. **Active attempt exists**: Return 400 Bad Request
3. **Attempt already completed**: Return 400 Bad Request
4. **Course not found**: Return 404 Not Found

### Frontend Handling
- Show appropriate error messages to users
- Redirect to course enrollment if not enrolled
- Allow retry for network errors
- Cache attempt data locally for offline scenarios

## Security Considerations

### Authentication
- All endpoints require JWT authentication
- Users can only access their own attempts
- Course enrollment validation on all quiz operations

### Data Validation
- Validate course enrollment before allowing quiz access
- Prevent multiple active attempts for same quiz
- Sanitize SCORM data before storage

## Performance Optimization

### Caching Strategy
- Cache course manifest data
- Store attempt data locally during quiz session
- Use optimistic updates for better UX

### Batch Operations
- Send completion data in single request
- Batch multiple quiz responses if needed
- Use background sync for offline scenarios

## Testing Scenarios

### User Flows to Test
1. **First-time quiz attempt**: Start → Complete → View results
2. **Retry failed quiz**: View previous attempts → Start new attempt
3. **Resume incomplete quiz**: Load saved progress → Continue
4. **Multiple course quizzes**: Navigate between different quizzes
5. **Offline scenarios**: Handle network disconnection during quiz

### Edge Cases
- User closes browser during quiz
- Network timeout during completion
- Invalid SCORM data
- Duplicate completion attempts
- Time limit exceeded

## Migration Strategy

### Phase 1: Basic Integration
1. Implement attempt tracking for new quizzes
2. Add completion data capture
3. Display basic progress indicators

### Phase 2: Enhanced Analytics
1. Add detailed response tracking
2. Implement quiz statistics
3. Create admin dashboards

### Phase 3: Advanced Features
1. Add quiz prerequisites
2. Implement adaptive difficulty
3. Add peer comparison features

## Support and Troubleshooting

### Common Issues
1. **404 errors**: Check if course-quizzes module is imported in app.module.ts
2. **Database errors**: Ensure migrations are run
3. **SCORM data not saving**: Verify all required fields are provided
4. **Progress not updating**: Check enrollment status

### Debug Information
- Log attempt start/completion events
- Track SCORM API calls
- Monitor database performance
- Validate data integrity

This integration maintains your existing SCORM workflow while adding powerful analytics and progress tracking capabilities. 