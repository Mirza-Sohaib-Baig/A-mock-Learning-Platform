# File-Level Progress Tracking Implementation Guide

## Overview

The enhanced progress tracking system now supports granular file-level progress tracking within lessons. This allows the frontend to track individual file completion (videos, quizzes, documents, etc.) and the backend automatically calculates lesson progress based on file completion status.

## Key Features

- **File-Level Tracking**: Track progress for individual files within lessons
- **Automatic Aggregation**: Lesson progress is automatically calculated from file progress
- **Type-Specific Completion**: Different completion criteria for different file types
- **Backward Compatibility**: Existing APIs continue to work unchanged
- **Real-Time Updates**: Progress updates in real-time as users interact with content

## API Usage

### Base Endpoint
```
PUT /api/unified-progress/lessons/update
```

### Request Format

```json
{
  "courseId": "course-uuid",
  "lessonSlug": "lesson-slug",
  "moduleSlug": "module-slug",
  "contentProgress": {
    "file-key": {
      "type": "video|quiz|lecture|document|assignment|interactive",
      "completed": boolean,
      "progressPercentage": number,
      "timeSpent": number,
      "lastAccessed": "ISO-date-string",
      "metadata": {
        // File-specific metadata
      }
    }
  }
}
```

## File Types and Completion Criteria

### 1. Video Files
```json
{
  "type": "video",
  "completed": false,
  "progressPercentage": 75,
  "timeSpent": 450,
  "lastAccessed": "2025-10-15T21:20:32.034Z",
  "metadata": {
    "playbackId": "vD12345",
    "currentTime": 450,
    "duration": 600,
    "eventType": "progress"
  }
}
```
**Completion Criteria**: `progressPercentage >= 95%`

### 2. Quiz Files
```json
{
  "type": "quiz",
  "completed": true,
  "progressPercentage": 100,
  "timeSpent": 180,
  "lastAccessed": "2025-10-15T21:20:32.034Z",
  "metadata": {
    "score": 85,
    "passed": true,
    "attempts": 1
  }
}
```
**Completion Criteria**: `completed === true && passed === true`

### 3. Lecture/Document Files
```json
{
  "type": "lecture",
  "completed": true,
  "progressPercentage": 100,
  "timeSpent": 300,
  "lastAccessed": "2025-10-15T21:20:32.034Z",
  "metadata": {
    "scrollProgress": 100,
    "timeSpent": 300
  }
}
```
**Completion Criteria**: `progressPercentage >= 95%`

### 4. Assignment Files
```json
{
  "type": "assignment",
  "completed": true,
  "progressPercentage": 100,
  "timeSpent": 1200,
  "lastAccessed": "2025-10-15T21:20:32.034Z",
  "metadata": {
    "submitted": true,
    "grade": 92
  }
}
```
**Completion Criteria**: `completed === true`

### 5. Interactive Content
```json
{
  "type": "interactive",
  "completed": false,
  "progressPercentage": 90,
  "timeSpent": 240,
  "lastAccessed": "2025-10-15T21:20:32.034Z",
  "metadata": {
    "interactions": 15,
    "completedSteps": 9
  }
}
```
**Completion Criteria**: `progressPercentage >= 90%`

## Frontend Implementation Examples

### Video Progress Tracking

```javascript
// Track video progress
const trackVideoProgress = async (courseId, lessonSlug, moduleSlug, playbackId, currentTime, duration) => {
  const progressPercentage = (currentTime / duration) * 100;
  
  await fetch('/api/unified-progress/lessons/update', {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      courseId,
      lessonSlug,
      moduleSlug,
      contentProgress: {
        [`video_${playbackId}`]: {
          type: 'video',
          completed: progressPercentage >= 95,
          progressPercentage,
          timeSpent: Math.floor(currentTime),
          lastAccessed: new Date().toISOString(),
          metadata: {
            playbackId,
            currentTime,
            duration,
            eventType: 'progress'
          }
        }
      }
    })
  });
};

// Video completion
const trackVideoCompletion = async (courseId, lessonSlug, moduleSlug, playbackId, duration) => {
  await fetch('/api/unified-progress/lessons/update', {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      courseId,
      lessonSlug,
      moduleSlug,
      contentProgress: {
        [`video_${playbackId}`]: {
          type: 'video',
          completed: true,
          progressPercentage: 100,
          timeSpent: duration,
          lastAccessed: new Date().toISOString(),
          metadata: {
            playbackId,
            currentTime: duration,
            duration,
            eventType: 'complete'
          }
        }
      }
    })
  });
};
```

### Quiz Progress Tracking

```javascript
// Track quiz completion
const trackQuizCompletion = async (courseId, lessonSlug, moduleSlug, quizData) => {
  await fetch('/api/unified-progress/lessons/update', {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      courseId,
      lessonSlug,
      moduleSlug,
      contentProgress: {
        [`quiz_${quizData.id}`]: {
          type: 'quiz',
          completed: true,
          progressPercentage: 100,
          timeSpent: quizData.timeSpent,
          lastAccessed: new Date().toISOString(),
          metadata: {
            score: quizData.score,
            passed: quizData.passed,
            attempts: quizData.attempts,
            totalQuestions: quizData.totalQuestions
          }
        }
      }
    })
  });
};
```

### Document/Lecture Progress Tracking

```javascript
// Track reading progress
const trackReadingProgress = async (courseId, lessonSlug, moduleSlug, filePath, scrollProgress, timeSpent) => {
  await fetch('/api/unified-progress/lessons/update', {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      courseId,
      lessonSlug,
      moduleSlug,
      contentProgress: {
        [filePath]: {
          type: 'lecture',
          completed: scrollProgress >= 95,
          progressPercentage: scrollProgress,
          timeSpent,
          lastAccessed: new Date().toISOString(),
          metadata: {
            scrollProgress,
            timeSpent
          }
        }
      }
    })
  });
};
```

## Progress Calculation Logic

### Lesson Progress Calculation

The system calculates lesson progress using the following logic:

1. **File Progress Aggregation**: Average progress of all started files
2. **Completion Status**: 
   - `COMPLETED`: All files in lesson are completed
   - `IN_PROGRESS`: Some files started but not all completed
   - `NOT_STARTED`: No files started
3. **Time Spent**: Sum of time spent on all files

### File Key Generation

Files are identified using the following priority:
1. **File Path**: If `file.path` exists, use it as the key
2. **Type + Order**: Fallback to `${type}_${order}` format

### Completion Criteria by File Type

| File Type | Completion Criteria |
|-----------|-------------------|
| `video` | `progressPercentage >= 95%` |
| `quiz` | `completed === true && passed === true` |
| `lecture` | `progressPercentage >= 95%` |
| `document` | `progressPercentage >= 95%` |
| `assignment` | `completed === true` |
| `interactive` | `progressPercentage >= 90%` |
| `other` | `progressPercentage >= 95%` |

## Response Format

### Success Response
```json
{
  "courseId": "course-uuid",
  "overallProgress": 75,
  "lessonProgress": {
    "lessonSlug": "lesson-1",
    "completionStatus": "in_progress",
    "progressPercentage": 75,
    "timeSpent": 930,
    "contentProgress": {
      "video_vD12345": {
        "type": "video",
        "completed": true,
        "progressPercentage": 100,
        "timeSpent": 600,
        "lastAccessed": "2025-10-15T21:20:32.034Z"
      },
      "quiz_1": {
        "type": "quiz",
        "completed": true,
        "progressPercentage": 100,
        "timeSpent": 180,
        "lastAccessed": "2025-10-15T21:20:32.034Z"
      }
    }
  }
}
```

## Testing

Use the provided test script to verify the implementation:

```bash
node test-file-progress-api.js
```

The test script demonstrates:
- Video progress tracking
- Quiz completion tracking
- Lecture progress tracking
- File completion aggregation
- Lesson progress calculation
- Course progress updates

## Migration Notes

### Backward Compatibility

- Existing lesson progress API calls continue to work unchanged
- Old progress data is preserved and migrated automatically
- No breaking changes to existing frontend implementations

### Gradual Migration

1. **Phase 1**: Update frontend to send `contentProgress` data
2. **Phase 2**: Backend automatically calculates lesson progress from files
3. **Phase 3**: Enhanced progress tracking and analytics

## Benefits

1. **Granular Tracking**: Track progress at the file level, not just lesson level
2. **Accurate Progress**: Lesson completion based on actual file completion
3. **Better Analytics**: Detailed insights into learning patterns
4. **Flexible Completion**: Different completion criteria per file type
5. **Resume Functionality**: Resume from specific files within lessons
6. **Real-Time Updates**: Progress updates as users interact with content

## Error Handling

The API handles various error scenarios:

- **Invalid Course**: Returns 404 if course not found
- **Invalid Lesson**: Returns 404 if lesson not found in module
- **Invalid Module**: Returns 404 if module not found in course
- **Authentication**: Returns 401 if user not authenticated
- **Validation**: Returns 400 for invalid request data

## Performance Considerations

- **Efficient Updates**: Only updates changed file progress
- **Batch Operations**: Multiple file updates in single API call
- **Caching**: Progress data cached for quick retrieval
- **Indexing**: Database indexes optimized for progress queries
