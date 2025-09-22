# SCORM Progress Tracking API

## Overview

This comprehensive SCORM Progress Tracking API provides full implementation of SCORM (Sharable Content Object Reference Model) compliant progress tracking for the Stellar LMS. The system tracks student progress through courses, lessons, and individual content items while maintaining SCORM 1.2 and 2004 compliance.

## Features

### Core SCORM Tracking

- **Session Management**: Initialize, update, and terminate SCORM sessions
- **Progress Tracking**: Track completion status, success status, and progress measures
- **Suspend Data**: Store and retrieve learner bookmarks and session data
- **Score Tracking**: Record raw scores, scaled scores, and passing thresholds
- **Time Tracking**: Monitor session time and total time spent

### Lesson Progress Management

- **Individual Lesson Tracking**: Detailed progress for each lesson
- **Content Type Support**: Video, quiz, lecture, document, assignment tracking
- **Completion Detection**: Automatic completion based on various triggers
- **Bookmark Management**: Resume functionality with precise positioning

### Course Progress Calculation

- **Multiple Calculation Methods**: Equal weighting, time-based, content-type weighted
- **Real-time Updates**: Automatic recalculation when lessons are completed
- **Comprehensive Summaries**: Overall progress, completion rates, time analytics

### Reporting & Analytics

- **Instructor Dashboard**: Course analytics and learner performance
- **Individual Reports**: Detailed learner progress across all courses
- **Export Capabilities**: CSV and JSON export for external analysis
- **System Health Monitoring**: Performance metrics and debugging tools

## Database Schema

### SCORM Sessions (`scorm_sessions`)

Tracks individual SCORM sessions with full CMI data model support:

```sql
CREATE TABLE scorm_sessions (
  id uuid PRIMARY KEY,
  session_id varchar(255) NOT NULL,
  course_id uuid NOT NULL,
  user_id uuid NOT NULL,
  sco_id varchar(255) NOT NULL,
  lesson_slug varchar(255),
  module_slug varchar(255),
  session_status varchar(20) DEFAULT 'active',
  completion_status varchar(20) DEFAULT 'not attempted',
  success_status varchar(20) DEFAULT 'unknown',
  progress_measure decimal(5,4),
  score_scaled decimal(5,2),
  score_raw decimal(5,2),
  session_time integer,
  total_time integer,
  lesson_location text,
  suspend_data text,
  interactions jsonb,
  objectives jsonb,
  -- Additional SCORM fields...
);
```

### Lesson Progress (`lesson_progress`)

Tracks detailed progress for individual lessons:

```sql
CREATE TABLE lesson_progress (
  id uuid PRIMARY KEY,
  course_id uuid NOT NULL,
  user_id uuid NOT NULL,
  lesson_slug varchar(255) NOT NULL,
  completion_status varchar(20) DEFAULT 'not_started',
  progress_percentage decimal(5,2) DEFAULT 0,
  time_spent integer DEFAULT 0,
  content_progress jsonb,
  scorm_data jsonb,
  -- Additional tracking fields...
);
```

### Course Progress Summary (`course_progress_summary`)

Aggregated progress data for entire courses:

```sql
CREATE TABLE course_progress_summary (
  id uuid PRIMARY KEY,
  course_id uuid NOT NULL,
  user_id uuid NOT NULL,
  overall_completion_status varchar(20) DEFAULT 'not attempted',
  overall_progress_percentage decimal(5,2) DEFAULT 0,
  total_lessons integer DEFAULT 0,
  completed_lessons integer DEFAULT 0,
  total_time_spent integer DEFAULT 0,
  lesson_completion_summary jsonb,
  content_type_progress jsonb,
  -- Additional summary fields...
);
```

## API Endpoints

### SCORM Progress Tracking

#### Initialize SCORM Session

```http
POST /api/scorm-progress/sessions/initialize
Authorization: Bearer {token}
Content-Type: application/json

{
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "scoId": "sco_lesson_1_video",
  "lessonSlug": "lesson-1-js-overview",
  "moduleSlug": "module-1-js-basics",
  "lessonMode": "normal",
  "credit": "credit",
  "completionStatus": "not attempted",
  "progressMeasure": 0.0,
  "suspendData": "{\"currentPage\": 1}"
}
```

**Response:**

```json
{
  "id": "session-uuid",
  "sessionId": "generated-session-id",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "scoId": "sco_lesson_1_video",
  "sessionStatus": "active",
  "completionStatus": "not attempted",
  "progressMeasure": 0.0,
  "createdAt": "2023-12-01T10:00:00Z",
  "lastAccessed": "2023-12-01T10:00:00Z"
}
```

#### Update SCORM Progress

```http
PUT /api/scorm-progress/sessions/update
Authorization: Bearer {token}
Content-Type: application/json

{
  "sessionId": "session-uuid",
  "completionStatus": "incomplete",
  "progressMeasure": 0.75,
  "scoreScaled": 0.85,
  "scoreRaw": 85,
  "sessionTime": 1800,
  "lessonLocation": "page_10",
  "suspendData": "{\"currentPage\": 10, \"completedSections\": [\"intro\", \"section1\"]}",
  "interactions": [
    {
      "id": "interaction_1",
      "type": "choice",
      "learnerResponse": "A",
      "result": "correct",
      "timestamp": "2023-12-01T10:30:00Z"
    }
  ]
}
```

#### Terminate SCORM Session

```http
POST /api/scorm-progress/sessions/{sessionId}/terminate
Authorization: Bearer {token}
Content-Type: application/json

{
  "suspendData": "{\"finalPage\": 15, \"completed\": true}"
}
```

### Lesson Progress Management

#### Update Lesson Progress

```http
PUT /api/scorm-progress/lessons/update
Authorization: Bearer {token}
Content-Type: application/json

{
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "lessonSlug": "lesson-1-js-overview",
  "completionStatus": "completed",
  "progressPercentage": 100,
  "timeSpent": 1800,
  "score": 85,
  "passed": true,
  "contentProgress": {
    "video.mp4": {
      "type": "video",
      "completed": true,
      "progressPercentage": 100,
      "timeSpent": 600,
      "lastAccessed": "2023-12-01T10:00:00Z"
    },
    "quiz.json": {
      "type": "quiz",
      "completed": true,
      "progressPercentage": 100,
      "timeSpent": 300,
      "lastAccessed": "2023-12-01T10:15:00Z"
    }
  }
}
```

### Progress Retrieval

#### Get Course Progress Summary

```http
GET /api/scorm-progress/courses/{courseId}/summary
Authorization: Bearer {token}
```

**Response:**

```json
{
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "overallCompletionStatus": "incomplete",
  "overallProgressPercentage": 75,
  "totalLessons": 10,
  "completedLessons": 7,
  "inProgressLessons": 2,
  "notStartedLessons": 1,
  "totalTimeSpent": 18000,
  "lessonCompletionSummary": {
    "lesson-1-js-overview": {
      "completionStatus": "completed",
      "progressPercentage": 100,
      "timeSpent": 1800,
      "lastAccessed": "2023-12-01T10:30:00Z",
      "completed": true
    }
  },
  "contentTypeProgress": {
    "video": {
      "completed": 5,
      "total": 8,
      "timeSpent": 7200
    },
    "quiz": {
      "completed": 7,
      "total": 10,
      "averageScore": 87.5
    }
  }
}
```

#### Get Lesson Progress Details

```http
GET /api/scorm-progress/courses/{courseId}/lessons
Authorization: Bearer {token}
```

#### Get Active SCORM Sessions

```http
GET /api/scorm-progress/sessions/active?courseId={courseId}
Authorization: Bearer {token}
```

## Reporting & Analytics

### Course Analytics (Instructor/Admin)

```http
GET /api/scorm-reporting/courses/{courseId}/analytics
Authorization: Bearer {token}
```

**Response:**

```json
{
  "course": {
    "courseId": "550e8400-e29b-41d4-a716-446655440000",
    "title": "Introduction to JavaScript"
  },
  "enrollment": {
    "total": 50,
    "active": 45,
    "completed": 15,
    "completionRate": 33.3
  },
  "progress": {
    "totalLearners": 45,
    "completed": 15,
    "inProgress": 25,
    "notStarted": 5,
    "averageProgress": 68.7,
    "completionRate": 33.3
  },
  "lessons": [
    {
      "lessonSlug": "lesson-1-js-overview",
      "totalLearners": 45,
      "completedLearners": 42,
      "completionRate": 93.3,
      "averageProgress": 95.2,
      "averageTimeSpent": 1650
    }
  ],
  "time": {
    "totalTimeSpent": 810000,
    "averageTimeSpent": 18000
  }
}
```

### Learner Progress Report

```http
GET /api/scorm-reporting/courses/{courseId}/learners
Authorization: Bearer {token}
```

### Individual Learner Progress

```http
GET /api/scorm-reporting/learners/{learnerId}/progress
Authorization: Bearer {token}
```

### Instructor Dashboard

```http
GET /api/scorm-reporting/dashboard/instructor?timeframe=month
Authorization: Bearer {token}
```

### Export Progress Data

```http
GET /api/scorm-reporting/export/course/{courseId}/progress?format=csv&includeDetails=true
Authorization: Bearer {token}
```

## Progress Calculation Methods

### 1. Equal Weighting (Default)

Each lesson contributes equally to overall progress:

```
Progress = (completed lessons / total lessons) × 100
```

### 2. Time-Based Weighting

Lessons weighted by estimated completion time:

```
Progress = (Σ(completed lesson time) / Σ(total estimated time)) × 100
```

### 3. Content Type Weighted

Different content types have different weights:

```
Progress = Σ(content_weight × completion_status) / Σ(content_weights) × 100
```

## SCORM Data Model Compliance

### CMI Data Elements Supported

#### Core Elements

- `cmi.completion_status`: completed, incomplete, not attempted, unknown
- `cmi.success_status`: passed, failed, unknown
- `cmi.progress_measure`: 0.0 to 1.0
- `cmi.score.scaled`: -1.0 to 1.0
- `cmi.score.raw`: Raw score value
- `cmi.score.min`: Minimum possible score
- `cmi.score.max`: Maximum possible score

#### Session Management

- `cmi.session_time`: Time spent in current session
- `cmi.total_time`: Cumulative time spent
- `cmi.location`: Learner's current location
- `cmi.suspend_data`: Suspend data (up to 4096KB)
- `cmi.entry`: Entry mode (ab-initio, resume)
- `cmi.exit`: Exit mode (timeout, suspend, logout, normal)

#### Interactions

- `cmi.interactions.n.id`: Interaction identifier
- `cmi.interactions.n.type`: Interaction type
- `cmi.interactions.n.learner_response`: Learner's response
- `cmi.interactions.n.result`: Interaction result
- `cmi.interactions.n.timestamp`: Interaction timestamp

#### Learning Objectives

- `cmi.objectives.n.id`: Objective identifier
- `cmi.objectives.n.completion_status`: Objective completion
- `cmi.objectives.n.success_status`: Objective success
- `cmi.objectives.n.progress_measure`: Objective progress

## Implementation Guidelines

### Frontend Integration

#### 1. Initialize SCORM Session

```javascript
// Initialize session when learner starts content
const initializeSession = async (courseId, scoId, lessonSlug) => {
  const response = await fetch('/api/scorm-progress/sessions/initialize', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      courseId,
      scoId,
      lessonSlug,
      lessonMode: 'normal',
      credit: 'credit',
    }),
  });

  const session = await response.json();
  return session.id; // Store session ID for updates
};
```

#### 2. Track Progress Updates

```javascript
// Update progress regularly during content consumption
const updateProgress = async (sessionId, progressData) => {
  await fetch('/api/scorm-progress/sessions/update', {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      sessionId,
      ...progressData,
      forceCommit: false, // Set to true for important milestones
    }),
  });
};

// Example: Video progress tracking
const trackVideoProgress = (sessionId, currentTime, duration) => {
  const progressMeasure = Math.min(currentTime / duration, 1.0);
  const completionStatus = progressMeasure >= 0.95 ? 'completed' : 'incomplete';

  updateProgress(sessionId, {
    progressMeasure,
    completionStatus,
    sessionTime: Math.floor(currentTime),
    lessonLocation: `video_${Math.floor(currentTime)}`,
  });
};
```

#### 3. Handle Session Termination

```javascript
// Terminate session when learner leaves content
const terminateSession = async (sessionId, suspendData) => {
  await fetch(`/api/scorm-progress/sessions/${sessionId}/terminate`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ suspendData }),
  });
};

// Handle page unload
window.addEventListener('beforeunload', () => {
  if (currentSessionId) {
    terminateSession(
      currentSessionId,
      JSON.stringify({
        lastPage: getCurrentPage(),
        timestamp: Date.now(),
      }),
    );
  }
});
```

### Content-Specific Tracking

#### Video Content

```javascript
const trackVideoCompletion = (sessionId, videoElement) => {
  let lastUpdate = 0;

  videoElement.addEventListener('timeupdate', () => {
    const currentTime = videoElement.currentTime;
    const duration = videoElement.duration;

    // Update every 30 seconds
    if (currentTime - lastUpdate >= 30) {
      const progressMeasure = currentTime / duration;

      updateProgress(sessionId, {
        progressMeasure,
        sessionTime: Math.floor(currentTime),
        lessonLocation: `video_${Math.floor(currentTime)}`,
        completionStatus: progressMeasure >= 0.95 ? 'completed' : 'incomplete',
      });

      lastUpdate = currentTime;
    }
  });

  videoElement.addEventListener('ended', () => {
    updateProgress(sessionId, {
      progressMeasure: 1.0,
      completionStatus: 'completed',
      sessionTime: Math.floor(videoElement.duration),
    });
  });
};
```

#### Quiz/Assessment Tracking

```javascript
const trackQuizCompletion = async (sessionId, quizData, userResponses) => {
  const { score, passed, totalQuestions, correctAnswers } =
    calculateQuizResults(quizData, userResponses);

  await updateProgress(sessionId, {
    completionStatus: 'completed',
    successStatus: passed ? 'passed' : 'failed',
    progressMeasure: 1.0,
    scoreRaw: score,
    scoreScaled: score / 100,
    scoreMax: 100,
    scoreMin: 0,
    interactions: createInteractionData(quizData, userResponses),
    forceCommit: true,
  });
};
```

#### Reading Material Tracking

```javascript
const trackReadingProgress = (sessionId) => {
  let timeSpent = 0;
  let scrollProgress = 0;

  // Track time spent
  const timeTracker = setInterval(() => {
    timeSpent += 10; // 10 second intervals

    updateProgress(sessionId, {
      sessionTime: timeSpent,
      progressMeasure: Math.min(scrollProgress / 100, 1.0),
    });
  }, 10000);

  // Track scroll progress
  window.addEventListener('scroll', () => {
    const scrollTop = window.pageYOffset;
    const docHeight = document.body.scrollHeight - window.innerHeight;
    scrollProgress = Math.min((scrollTop / docHeight) * 100, 100);

    if (scrollProgress >= 95) {
      updateProgress(sessionId, {
        completionStatus: 'completed',
        progressMeasure: 1.0,
      });
    }
  });

  return () => clearInterval(timeTracker);
};
```

## Error Handling & Best Practices

### Error Handling

```javascript
const safeUpdateProgress = async (sessionId, progressData) => {
  try {
    await updateProgress(sessionId, progressData);
  } catch (error) {
    console.error('Progress update failed:', error);

    // Store locally for retry
    const failedUpdate = {
      sessionId,
      progressData,
      timestamp: Date.now(),
    };

    localStorage.setItem('pendingProgressUpdate', JSON.stringify(failedUpdate));
  }
};

// Retry failed updates
const retryFailedUpdates = async () => {
  const pendingUpdate = localStorage.getItem('pendingProgressUpdate');
  if (pendingUpdate) {
    try {
      const { sessionId, progressData } = JSON.parse(pendingUpdate);
      await updateProgress(sessionId, progressData);
      localStorage.removeItem('pendingProgressUpdate');
    } catch (error) {
      console.error('Retry failed:', error);
    }
  }
};
```

### Performance Considerations

- **Batch Updates**: Group multiple progress updates when possible
- **Throttling**: Limit update frequency to prevent server overload
- **Local Storage**: Cache progress data locally as backup
- **Lazy Loading**: Load progress data only when needed

### Data Validation

- Validate progress measures (0-1 range)
- Validate scores against min/max values
- Sanitize suspend data before storage
- Verify session ownership before updates

## Testing

### Unit Tests

```javascript
// Example test for progress calculation
describe('Progress Calculation', () => {
  it('should calculate correct progress percentage', () => {
    const lessons = [
      { completionStatus: 'completed' },
      { completionStatus: 'completed' },
      { completionStatus: 'in_progress' },
      { completionStatus: 'not_started' },
    ];

    const progress = calculateProgress(lessons);
    expect(progress).toBe(50); // 2 out of 4 completed
  });
});
```

### Integration Tests

```javascript
describe('SCORM Progress API', () => {
  it('should initialize and update session', async () => {
    const session = await initializeSession(courseId, scoId, lessonSlug);
    expect(session.sessionStatus).toBe('active');

    const updated = await updateProgress(session.id, {
      progressMeasure: 0.5,
      completionStatus: 'incomplete',
    });

    expect(updated.progressMeasure).toBe(0.5);
  });
});
```

## Migration from Existing Systems

### Data Migration

If migrating from an existing progress tracking system:

1. **Map Existing Data**: Map current progress data to SCORM format
2. **Create Migration Scripts**: Batch import existing progress records
3. **Validate Data**: Ensure all constraints and relationships are maintained
4. **Test Thoroughly**: Verify progress calculations match expectations

### Gradual Implementation

1. **Phase 1**: Implement basic session tracking
2. **Phase 2**: Add lesson progress tracking
3. **Phase 3**: Implement course-level aggregation
4. **Phase 4**: Add reporting and analytics
5. **Phase 5**: Optimize and add advanced features

## Security Considerations

### Authentication & Authorization

- All endpoints require valid JWT tokens
- Users can only access their own progress data
- Instructors/admins have additional reporting access
- Role-based access control for sensitive operations

### Data Protection

- Suspend data is encrypted if containing sensitive information
- Progress data is associated with user sessions
- Audit logging for all progress modifications
- Regular data backup and retention policies

## Monitoring & Maintenance

### Performance Monitoring

- Track API response times
- Monitor database query performance
- Alert on failed progress updates
- Regular health checks on SCORM sessions

### Data Cleanup

- Archive old completed sessions
- Clean up orphaned progress records
- Optimize database indexes regularly
- Monitor storage usage for suspend data

## Support & Troubleshooting

### Common Issues

1. **Session Not Found**: Check session ID and user ownership
2. **Progress Not Updating**: Verify user enrollment and permissions
3. **Calculation Errors**: Review lesson manifest structure
4. **Performance Issues**: Check database indexes and query optimization

### Debug Endpoints

- `GET /api/scorm-reporting/debug/sessions`: Debug session data
- `GET /api/scorm-reporting/system/health`: System health metrics
- `GET /api/scorm-progress/debug/test`: API connectivity test

### Logging

All progress operations are logged with:

- User ID and session information
- Progress changes and calculations
- Error details and stack traces
- Performance metrics and timing

This comprehensive SCORM Progress Tracking API provides a robust foundation for tracking learner progress in compliance with SCORM standards while offering extensive reporting and analytics capabilities for instructors and administrators.
