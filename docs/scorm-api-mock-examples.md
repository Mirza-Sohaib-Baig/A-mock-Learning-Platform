# SCORM Progress Tracking API - Mock Examples & System Flow

## System Flow Overview

### 1. Learning Session Flow

```
Student Opens Course → Initialize SCORM Session → Track Progress → Update Lessons → Terminate Session
                   ↓                           ↓                ↓                 ↓
              Session Created              Real-time Updates   Lesson Completed   Final Save
```

### 2. Progress Calculation Flow

```
Lesson Progress Update → Recalculate Course Progress → Update Enrollment Status → Trigger Analytics
                    ↓                              ↓                         ↓                ↓
              Individual Lesson              Course Summary            Completion Status    Reports Updated
```

### 3. Reporting Flow

```
Instructor Request → Query Progress Data → Aggregate Statistics → Generate Reports → Export Data
                 ↓                     ↓                     ↓                 ↓           ↓
            Authentication         Database Queries      Calculate Metrics   Format Data   CSV/JSON
```

---

## Progress Tracking APIs (`/api/scorm-progress/`)

### 1. Initialize SCORM Session

**Endpoint:** `POST /api/scorm-progress/sessions/initialize`

**Flow:** Student opens a lesson → System creates new SCORM session → Returns session data for tracking

**Mock Request:**

```json
{
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "scoId": "sco_javascript_basics_lesson_1",
  "lessonSlug": "lesson-1-js-variables",
  "moduleSlug": "module-1-javascript-fundamentals",
  "completionStatus": "not_attempted",
  "successStatus": "unknown",
  "progressMeasure": 0,
  "lessonLocation": "",
  "suspendData": "",
  "lessonMode": "normal",
  "credit": "credit",
  "metadata": {
    "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    "screenResolution": "1920x1080",
    "timeZone": "America/New_York",
    "language": "en-US",
    "deviceType": "desktop"
  }
}
```

**Mock Response:**

```json
{
  "success": true,
  "message": "SCORM session initialized successfully",
  "data": {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "sessionId": "scorm_session_20231201_103045_abc123",
    "courseId": "550e8400-e29b-41d4-a716-446655440000",
    "userId": "user_550e8400-e29b-41d4-a716-446655440001",
    "scoId": "sco_javascript_basics_lesson_1",
    "lessonSlug": "lesson-1-js-variables",
    "moduleSlug": "module-1-javascript-fundamentals",
    "sessionStatus": "active",
    "completionStatus": "not_attempted",
    "successStatus": "unknown",
    "progressMeasure": 0,
    "scoreScaled": null,
    "scoreRaw": null,
    "scoreMin": null,
    "scoreMax": null,
    "sessionTime": 0,
    "totalTime": 0,
    "entry": "ab-initio",
    "exit": null,
    "lessonLocation": "",
    "suspendData": "",
    "lessonMode": "normal",
    "credit": "credit",
    "interactions": [],
    "objectives": [],
    "commentsFromLearner": [],
    "createdAt": "2023-12-01T10:30:45.123Z",
    "lastAccessed": "2023-12-01T10:30:45.123Z",
    "metadata": {
      "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      "screenResolution": "1920x1080",
      "timeZone": "America/New_York",
      "language": "en-US",
      "deviceType": "desktop"
    }
  }
}
```

---

### 2. Update SCORM Progress

**Endpoint:** `PUT /api/scorm-progress/sessions/update`

**Flow:** Student interacts with content → Frontend tracks progress → Sends updates to backend → System calculates new progress

**Mock Request:**

```json
{
  "sessionId": "123e4567-e89b-12d3-a456-426614174000",
  "completionStatus": "incomplete",
  "successStatus": "unknown",
  "progressMeasure": 0.35,
  "scoreScaled": 0.75,
  "scoreRaw": 75,
  "scoreMin": 0,
  "scoreMax": 100,
  "sessionTime": 300,
  "lessonLocation": "slide_5_of_12",
  "suspendData": "{\"currentSlide\":5,\"completedSections\":[\"intro\",\"variables\"],\"bookmarks\":[{\"slide\":3,\"timestamp\":180}]}",
  "entry": "resume",
  "exit": "suspend",
  "interactions": [
    {
      "id": "interaction_001",
      "type": "choice",
      "objectives": ["obj_variables"],
      "timestamp": "2023-12-01T10:35:30.123Z",
      "correctResponses": ["a"],
      "learnerResponse": "a",
      "result": "correct",
      "latency": "PT5S",
      "description": "What is the correct way to declare a variable in JavaScript?"
    }
  ],
  "objectives": [
    {
      "id": "obj_variables",
      "scoreScaled": 1.0,
      "successStatus": "passed",
      "completionStatus": "completed",
      "description": "Understanding JavaScript Variables"
    }
  ],
  "commentsFromLearner": [
    {
      "comment": "The variable section was very clear and helpful",
      "location": "slide_4",
      "timestamp": "2023-12-01T10:34:15.123Z"
    }
  ],
  "forceCommit": false,
  "metadata": {
    "lastInteraction": "quiz_question_3",
    "studyTime": 300,
    "attentionSpan": 0.85
  }
}
```

**Mock Response:**

```json
{
  "success": true,
  "message": "SCORM progress updated successfully",
  "data": {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "sessionId": "scorm_session_20231201_103045_abc123",
    "sessionStatus": "active",
    "completionStatus": "incomplete",
    "successStatus": "unknown",
    "progressMeasure": 0.35,
    "scoreScaled": 0.75,
    "scoreRaw": 75,
    "scoreMin": 0,
    "scoreMax": 100,
    "sessionTime": 300,
    "totalTime": 300,
    "entry": "resume",
    "exit": "suspend",
    "lessonLocation": "slide_5_of_12",
    "suspendData": "{\"currentSlide\":5,\"completedSections\":[\"intro\",\"variables\"],\"bookmarks\":[{\"slide\":3,\"timestamp\":180}]}",
    "interactions": [
      {
        "id": "interaction_001",
        "type": "choice",
        "objectives": ["obj_variables"],
        "timestamp": "2023-12-01T10:35:30.123Z",
        "correctResponses": ["a"],
        "learnerResponse": "a",
        "result": "correct",
        "latency": "PT5S",
        "description": "What is the correct way to declare a variable in JavaScript?"
      }
    ],
    "objectives": [
      {
        "id": "obj_variables",
        "scoreScaled": 1.0,
        "successStatus": "passed",
        "completionStatus": "completed",
        "description": "Understanding JavaScript Variables"
      }
    ],
    "commentsFromLearner": [
      {
        "comment": "The variable section was very clear and helpful",
        "location": "slide_4",
        "timestamp": "2023-12-01T10:34:15.123Z"
      }
    ],
    "lastAccessed": "2023-12-01T10:35:30.123Z",
    "metadata": {
      "lastInteraction": "quiz_question_3",
      "studyTime": 300,
      "attentionSpan": 0.85
    },
    "progressCalculation": {
      "lessonProgressUpdated": true,
      "courseProgressRecalculated": true,
      "overallProgressPercentage": 42
    }
  }
}
```

---

### 3. Update Lesson Progress

**Endpoint:** `PUT /api/scorm-progress/lessons/update`

**Flow:** Content-specific progress (video watched, quiz completed) → Update individual lesson → Recalculate course progress

**Mock Request:**

```json
{
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "lessonSlug": "lesson-1-js-variables",
  "moduleSlug": "module-1-javascript-fundamentals",
  "lessonTitle": "JavaScript Variables and Data Types",
  "completionStatus": "completed",
  "progressPercentage": 100,
  "timeSpent": 1200,
  "score": 88,
  "passingScore": 70,
  "passed": true,
  "bookmark": "completed",
  "contentProgress": {
    "video_introduction.mp4": {
      "type": "video",
      "completed": true,
      "progressPercentage": 100,
      "timeSpent": 420,
      "lastPosition": 420,
      "watchedSegments": [{ "start": 0, "end": 420 }],
      "playbackSpeed": 1.0,
      "lastAccessed": "2023-12-01T10:32:00.123Z"
    },
    "interactive_demo": {
      "type": "interactive",
      "completed": true,
      "progressPercentage": 100,
      "timeSpent": 300,
      "interactions": 5,
      "correctAnswers": 5,
      "lastAccessed": "2023-12-01T10:35:00.123Z"
    },
    "quiz_variables": {
      "type": "quiz",
      "completed": true,
      "progressPercentage": 100,
      "timeSpent": 480,
      "score": 88,
      "maxScore": 100,
      "attempts": 1,
      "questions": [
        {
          "id": "q1",
          "correct": true,
          "timeSpent": 45,
          "attempts": 1
        },
        {
          "id": "q2",
          "correct": true,
          "timeSpent": 60,
          "attempts": 1
        }
      ],
      "lastAccessed": "2023-12-01T10:40:00.123Z"
    }
  },
  "scormData": {
    "cmi.core.lesson_status": "completed",
    "cmi.core.score.raw": "88",
    "cmi.core.score.max": "100",
    "cmi.core.score.min": "0",
    "cmi.core.session_time": "00:20:00",
    "cmi.core.total_time": "00:20:00",
    "cmi.suspend_data": "completed_all_sections"
  },
  "metadata": {
    "device": "desktop",
    "browser": "Chrome 119.0",
    "completionTrigger": "quiz_passed",
    "studyPattern": "sequential",
    "engagementScore": 0.92
  },
  "recalculateCourseProgress": true
}
```

**Mock Response:**

```json
{
  "success": true,
  "message": "Lesson progress updated successfully",
  "data": {
    "id": "lesson_progress_456e7890-e89b-12d3-a456-426614174001",
    "userId": "user_550e8400-e29b-41d4-a716-446655440001",
    "courseId": "550e8400-e29b-41d4-a716-446655440000",
    "lessonSlug": "lesson-1-js-variables",
    "moduleSlug": "module-1-javascript-fundamentals",
    "lessonTitle": "JavaScript Variables and Data Types",
    "completionStatus": "completed",
    "progressPercentage": 100,
    "timeSpent": 1200,
    "score": 88,
    "passingScore": 70,
    "passed": true,
    "bookmark": "completed",
    "contentProgress": {
      "video_introduction.mp4": {
        "type": "video",
        "completed": true,
        "progressPercentage": 100,
        "timeSpent": 420,
        "lastPosition": 420,
        "watchedSegments": [{ "start": 0, "end": 420 }],
        "playbackSpeed": 1.0,
        "lastAccessed": "2023-12-01T10:32:00.123Z"
      },
      "interactive_demo": {
        "type": "interactive",
        "completed": true,
        "progressPercentage": 100,
        "timeSpent": 300,
        "interactions": 5,
        "correctAnswers": 5,
        "lastAccessed": "2023-12-01T10:35:00.123Z"
      },
      "quiz_variables": {
        "type": "quiz",
        "completed": true,
        "progressPercentage": 100,
        "timeSpent": 480,
        "score": 88,
        "maxScore": 100,
        "attempts": 1,
        "questions": [
          { "id": "q1", "correct": true, "timeSpent": 45, "attempts": 1 },
          { "id": "q2", "correct": true, "timeSpent": 60, "attempts": 1 }
        ],
        "lastAccessed": "2023-12-01T10:40:00.123Z"
      }
    },
    "scormData": {
      "cmi.core.lesson_status": "completed",
      "cmi.core.score.raw": "88",
      "cmi.core.score.max": "100",
      "cmi.core.score.min": "0",
      "cmi.core.session_time": "00:20:00",
      "cmi.core.total_time": "00:20:00",
      "cmi.suspend_data": "completed_all_sections"
    },
    "firstAccessed": "2023-12-01T10:20:00.123Z",
    "lastAccessed": "2023-12-01T10:40:00.123Z",
    "completedAt": "2023-12-01T10:40:00.123Z",
    "metadata": {
      "device": "desktop",
      "browser": "Chrome 119.0",
      "completionTrigger": "quiz_passed",
      "studyPattern": "sequential",
      "engagementScore": 0.92
    },
    "courseProgressUpdate": {
      "overallProgressPercentage": 47,
      "completedLessons": 5,
      "totalLessons": 12,
      "recalculatedAt": "2023-12-01T10:40:01.123Z"
    }
  }
}
```

---

### 4. Terminate SCORM Session

**Endpoint:** `POST /api/scorm-progress/sessions/{sessionId}/terminate`

**Flow:** Student leaves lesson → Frontend calls terminate → System saves final progress → Session marked as terminated

**Mock Request:**

```json
{
  "suspendData": "{\"currentSlide\":12,\"completedSections\":[\"intro\",\"variables\",\"functions\",\"objects\"],\"finalBookmark\":\"lesson_completed\",\"totalInteractions\":8,\"studyNotes\":[\"Variables can be reassigned\",\"Use const for constants\"]}"
}
```

**Mock Response:**

```json
{
  "success": true,
  "message": "SCORM session terminated successfully",
  "data": {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "sessionId": "scorm_session_20231201_103045_abc123",
    "sessionStatus": "terminated",
    "completionStatus": "completed",
    "successStatus": "passed",
    "progressMeasure": 1.0,
    "scoreScaled": 0.88,
    "scoreRaw": 88,
    "totalTime": 1200,
    "exit": "normal",
    "suspendData": "{\"currentSlide\":12,\"completedSections\":[\"intro\",\"variables\",\"functions\",\"objects\"],\"finalBookmark\":\"lesson_completed\",\"totalInteractions\":8,\"studyNotes\":[\"Variables can be reassigned\",\"Use const for constants\"]}",
    "terminatedAt": "2023-12-01T10:40:00.123Z",
    "lastAccessed": "2023-12-01T10:40:00.123Z",
    "sessionSummary": {
      "totalTime": 1200,
      "interactionsCount": 8,
      "objectivesCompleted": 4,
      "finalScore": 88,
      "completionRate": 100
    },
    "lessonProgressUpdated": true,
    "courseProgressRecalculated": true
  }
}
```

---

### 5. Get Course Progress Summary

**Endpoint:** `GET /api/scorm-progress/courses/{courseId}/summary`

**Flow:** Student/Instructor requests progress → System aggregates all lesson progress → Returns comprehensive summary

**Mock Response:**

```json
{
  "success": true,
  "message": "Course progress summary retrieved successfully",
  "data": {
    "userId": "user_550e8400-e29b-41d4-a716-446655440001",
    "courseId": "550e8400-e29b-41d4-a716-446655440000",
    "course": {
      "title": "Complete JavaScript Fundamentals",
      "description": "Learn JavaScript from basics to advanced concepts",
      "estimatedDuration": 14400
    },
    "overallCompletionStatus": "incomplete",
    "overallSuccessStatus": "unknown",
    "overallProgressPercentage": 58,
    "scormProgressMeasure": 0.58,
    "totalLessons": 12,
    "completedLessons": 7,
    "inProgressLessons": 2,
    "notStartedLessons": 3,
    "totalTimeSpent": 8400,
    "averageScore": 82.5,
    "calculationMethod": "equal_weighting",
    "firstAccessed": "2023-11-28T09:00:00.123Z",
    "lastAccessed": "2023-12-01T10:40:00.123Z",
    "completedAt": null,
    "lessonCompletionSummary": {
      "lesson-1-js-variables": {
        "completionStatus": "completed",
        "progressPercentage": 100,
        "timeSpent": 1200,
        "score": 88,
        "lastAccessed": "2023-12-01T10:40:00.123Z",
        "completed": true,
        "completedAt": "2023-12-01T10:40:00.123Z"
      },
      "lesson-2-js-functions": {
        "completionStatus": "completed",
        "progressPercentage": 100,
        "timeSpent": 1500,
        "score": 92,
        "lastAccessed": "2023-11-30T14:20:00.123Z",
        "completed": true,
        "completedAt": "2023-11-30T14:20:00.123Z"
      },
      "lesson-3-js-objects": {
        "completionStatus": "in_progress",
        "progressPercentage": 65,
        "timeSpent": 800,
        "score": null,
        "lastAccessed": "2023-11-29T16:30:00.123Z",
        "completed": false,
        "completedAt": null
      },
      "lesson-4-js-arrays": {
        "completionStatus": "not_started",
        "progressPercentage": 0,
        "timeSpent": 0,
        "score": null,
        "lastAccessed": null,
        "completed": false,
        "completedAt": null
      }
    },
    "contentTypeProgress": {
      "video": {
        "completed": 15,
        "total": 24,
        "timeSpent": 4200,
        "averageCompletionRate": 87.5
      },
      "quiz": {
        "completed": 7,
        "total": 12,
        "averageScore": 85.2,
        "passRate": 100,
        "totalAttempts": 9
      },
      "interactive": {
        "completed": 12,
        "total": 18,
        "timeSpent": 2100,
        "averageEngagement": 0.89
      },
      "reading": {
        "completed": 8,
        "total": 15,
        "timeSpent": 2100,
        "averageReadingTime": 262.5
      }
    },
    "moduleProgress": {
      "module-1-javascript-fundamentals": {
        "completionStatus": "completed",
        "progressPercentage": 100,
        "lessonsCompleted": 4,
        "totalLessons": 4,
        "timeSpent": 4800
      },
      "module-2-advanced-concepts": {
        "completionStatus": "in_progress",
        "progressPercentage": 37.5,
        "lessonsCompleted": 3,
        "totalLessons": 8,
        "timeSpent": 3600
      }
    },
    "scormTrackingData": {
      "sessionCount": 15,
      "activeSessions": 0,
      "averageSessionTime": 560,
      "totalInteractions": 45,
      "suspendDataSize": 2048
    },
    "achievements": [
      {
        "type": "module_completion",
        "title": "JavaScript Fundamentals Master",
        "description": "Completed all fundamental JavaScript lessons",
        "earnedAt": "2023-11-30T14:20:00.123Z"
      },
      {
        "type": "score_achievement",
        "title": "High Achiever",
        "description": "Maintained average score above 85%",
        "earnedAt": "2023-11-30T14:20:00.123Z"
      }
    ],
    "metadata": {
      "lastCalculatedAt": "2023-12-01T10:40:01.123Z",
      "calculationVersion": "1.0",
      "dataIntegrity": "verified"
    }
  }
}
```

---

### 6. Get Lesson Progress Details

**Endpoint:** `GET /api/scorm-progress/courses/{courseId}/lessons`

**Flow:** Request detailed lesson breakdown → System retrieves all lesson progress records → Returns comprehensive lesson data

**Mock Response:**

```json
{
  "success": true,
  "message": "Lesson progress details retrieved successfully",
  "data": {
    "courseId": "550e8400-e29b-41d4-a716-446655440000",
    "userId": "user_550e8400-e29b-41d4-a716-446655440001",
    "totalLessons": 12,
    "lessons": [
      {
        "id": "lesson_progress_456e7890-e89b-12d3-a456-426614174001",
        "lessonSlug": "lesson-1-js-variables",
        "moduleSlug": "module-1-javascript-fundamentals",
        "lessonTitle": "JavaScript Variables and Data Types",
        "completionStatus": "completed",
        "progressPercentage": 100,
        "timeSpent": 1200,
        "score": 88,
        "passingScore": 70,
        "passed": true,
        "bookmark": "completed",
        "contentProgress": {
          "video_introduction.mp4": {
            "type": "video",
            "completed": true,
            "progressPercentage": 100,
            "timeSpent": 420
          },
          "quiz_variables": {
            "type": "quiz",
            "completed": true,
            "progressPercentage": 100,
            "score": 88
          }
        },
        "firstAccessed": "2023-12-01T10:20:00.123Z",
        "lastAccessed": "2023-12-01T10:40:00.123Z",
        "completedAt": "2023-12-01T10:40:00.123Z"
      },
      {
        "id": "lesson_progress_456e7890-e89b-12d3-a456-426614174002",
        "lessonSlug": "lesson-2-js-functions",
        "moduleSlug": "module-1-javascript-fundamentals",
        "lessonTitle": "JavaScript Functions",
        "completionStatus": "completed",
        "progressPercentage": 100,
        "timeSpent": 1500,
        "score": 92,
        "passingScore": 70,
        "passed": true,
        "bookmark": "completed",
        "contentProgress": {
          "video_functions.mp4": {
            "type": "video",
            "completed": true,
            "progressPercentage": 100,
            "timeSpent": 600
          },
          "interactive_function_builder": {
            "type": "interactive",
            "completed": true,
            "progressPercentage": 100,
            "interactions": 8
          },
          "quiz_functions": {
            "type": "quiz",
            "completed": true,
            "progressPercentage": 100,
            "score": 92
          }
        },
        "firstAccessed": "2023-11-30T13:00:00.123Z",
        "lastAccessed": "2023-11-30T14:20:00.123Z",
        "completedAt": "2023-11-30T14:20:00.123Z"
      },
      {
        "id": "lesson_progress_456e7890-e89b-12d3-a456-426614174003",
        "lessonSlug": "lesson-3-js-objects",
        "moduleSlug": "module-1-javascript-fundamentals",
        "lessonTitle": "JavaScript Objects and Properties",
        "completionStatus": "in_progress",
        "progressPercentage": 65,
        "timeSpent": 800,
        "score": null,
        "passingScore": 70,
        "passed": false,
        "bookmark": "slide_8_of_15",
        "contentProgress": {
          "video_objects.mp4": {
            "type": "video",
            "completed": true,
            "progressPercentage": 100,
            "timeSpent": 480
          },
          "interactive_object_explorer": {
            "type": "interactive",
            "completed": false,
            "progressPercentage": 60,
            "interactions": 4
          },
          "quiz_objects": {
            "type": "quiz",
            "completed": false,
            "progressPercentage": 0,
            "score": null
          }
        },
        "firstAccessed": "2023-11-29T15:30:00.123Z",
        "lastAccessed": "2023-11-29T16:30:00.123Z",
        "completedAt": null
      }
    ],
    "summary": {
      "completed": 7,
      "inProgress": 2,
      "notStarted": 3,
      "averageScore": 82.5,
      "totalTimeSpent": 8400,
      "overallProgress": 58
    }
  }
}
```

---

### 7. Get Active SCORM Sessions

**Endpoint:** `GET /api/scorm-progress/sessions/active?courseId={courseId}`

**Flow:** Check for active sessions → Retrieve non-terminated sessions → Return session data for resumption

**Mock Response:**

```json
{
  "success": true,
  "message": "Active SCORM sessions retrieved successfully",
  "data": {
    "activeSessions": [
      {
        "id": "123e4567-e89b-12d3-a456-426614174000",
        "sessionId": "scorm_session_20231201_103045_abc123",
        "courseId": "550e8400-e29b-41d4-a716-446655440000",
        "course": {
          "title": "Complete JavaScript Fundamentals",
          "description": "Learn JavaScript from basics to advanced concepts"
        },
        "scoId": "sco_javascript_basics_lesson_3",
        "lessonSlug": "lesson-3-js-objects",
        "moduleSlug": "module-1-javascript-fundamentals",
        "sessionStatus": "active",
        "completionStatus": "incomplete",
        "successStatus": "unknown",
        "progressMeasure": 0.65,
        "scoreScaled": null,
        "sessionTime": 800,
        "totalTime": 800,
        "lessonLocation": "slide_8_of_15",
        "suspendData": "{\"currentSlide\":8,\"completedSections\":[\"intro\",\"properties\"],\"bookmarks\":[{\"slide\":5,\"timestamp\":300}]}",
        "createdAt": "2023-11-29T15:30:00.123Z",
        "lastAccessed": "2023-11-29T16:30:00.123Z",
        "metadata": {
          "device": "desktop",
          "browser": "Chrome 119.0",
          "lastInteraction": "interactive_object_explorer"
        }
      }
    ],
    "totalActiveSessions": 1,
    "canResumeSession": true,
    "lastActiveSession": {
      "sessionId": "scorm_session_20231201_103045_abc123",
      "lessonSlug": "lesson-3-js-objects",
      "progressMeasure": 0.65,
      "lastAccessed": "2023-11-29T16:30:00.123Z"
    }
  }
}
```

---

### 8. Test API Endpoint

**Endpoint:** `GET /api/scorm-progress/debug/test`

**Flow:** Health check → Verify API connectivity → Return system status

**Mock Response:**

```json
{
  "success": true,
  "message": "SCORM Progress Tracking API is working!",
  "data": {
    "timestamp": "2023-12-01T10:45:00.123Z",
    "status": "healthy",
    "version": "1.0.0",
    "features": [
      "SCORM session management",
      "Lesson progress tracking",
      "Course progress calculation",
      "Real-time progress updates",
      "SCORM 1.2 and 2004 compliance"
    ],
    "systemInfo": {
      "uptime": 86400,
      "activeConnections": 45,
      "memoryUsage": "512MB",
      "databaseStatus": "connected"
    }
  }
}
```

---

## Reporting & Analytics APIs (`/api/scorm-reporting/`)

### 1. Get Course Analytics

**Endpoint:** `GET /api/scorm-reporting/courses/{courseId}/analytics`

**Flow:** Instructor requests analytics → System aggregates progress data → Calculate statistics → Return comprehensive analytics

**Mock Response:**

```json
{
  "success": true,
  "message": "Course analytics retrieved successfully",
  "data": {
    "course": {
      "courseId": "550e8400-e29b-41d4-a716-446655440000",
      "title": "Complete JavaScript Fundamentals",
      "description": "Learn JavaScript from basics to advanced concepts"
    },
    "enrollment": {
      "total": 150,
      "active": 142,
      "completed": 38,
      "completionRate": 25.3,
      "dropoutRate": 5.3,
      "averageEnrollmentDuration": 21
    },
    "progress": {
      "totalLearners": 142,
      "completed": 38,
      "inProgress": 89,
      "notStarted": 15,
      "averageProgress": 67.8,
      "completionRate": 26.8,
      "averageTimeToComplete": 18.5,
      "medianProgress": 72.0
    },
    "performance": {
      "averageScore": 84.2,
      "medianScore": 86.0,
      "scoreDistribution": {
        "90-100": 45,
        "80-89": 62,
        "70-79": 28,
        "60-69": 12,
        "below-60": 5
      },
      "passRate": 89.5,
      "topPerformers": 15,
      "strugglingLearners": 8
    },
    "engagement": {
      "averageSessionTime": 45.2,
      "totalStudyTime": 28440,
      "averageStudyTimePerLearner": 200.3,
      "peakStudyHours": ["14:00-16:00", "19:00-21:00"],
      "averageSessionsPerLearner": 12.8,
      "bounceRate": 8.5
    },
    "contentAnalytics": {
      "mostCompletedLessons": [
        {
          "lessonSlug": "lesson-1-js-variables",
          "title": "JavaScript Variables",
          "completionRate": 95.8,
          "averageScore": 88.2
        },
        {
          "lessonSlug": "lesson-2-js-functions",
          "title": "JavaScript Functions",
          "completionRate": 92.3,
          "averageScore": 85.7
        }
      ],
      "mostDifficultLessons": [
        {
          "lessonSlug": "lesson-8-async-programming",
          "title": "Asynchronous Programming",
          "completionRate": 62.1,
          "averageScore": 71.3,
          "averageAttempts": 2.4
        }
      ],
      "contentTypePerformance": {
        "video": {
          "averageCompletionRate": 89.5,
          "averageWatchTime": 0.87,
          "skipRate": 12.3
        },
        "quiz": {
          "averageScore": 82.1,
          "averageAttempts": 1.6,
          "passRate": 87.2
        },
        "interactive": {
          "averageCompletionRate": 78.9,
          "averageEngagementTime": 8.2
        }
      }
    },
    "trends": {
      "weeklyProgress": [
        { "week": "2023-11-20", "newCompletions": 8, "activeUsers": 45 },
        { "week": "2023-11-27", "newCompletions": 12, "activeUsers": 52 },
        { "week": "2023-12-04", "newCompletions": 15, "activeUsers": 48 }
      ],
      "monthlyGrowth": {
        "enrollments": 12.5,
        "completions": 18.7,
        "averageScore": 2.3
      }
    },
    "generatedAt": "2023-12-01T10:45:00.123Z",
    "dataRange": {
      "from": "2023-11-01T00:00:00.123Z",
      "to": "2023-12-01T10:45:00.123Z"
    }
  }
}
```

---

### 2. Get Course Learner Progress

**Endpoint:** `GET /api/scorm-reporting/courses/{courseId}/learners?completionStatus=incomplete&sortBy=progress&sortOrder=DESC`

**Flow:** Instructor views learner list → System queries progress data → Apply filters and sorting → Return learner progress list

**Mock Response:**

```json
{
  "success": true,
  "message": "Course learner progress retrieved successfully",
  "data": {
    "courseId": "550e8400-e29b-41d4-a716-446655440000",
    "totalLearners": 89,
    "learners": [
      {
        "user": {
          "userId": "user_550e8400-e29b-41d4-a716-446655440001",
          "username": "john.doe",
          "firstName": "John",
          "lastName": "Doe",
          "email": "john.doe@example.com"
        },
        "progress": {
          "overallProgress": 85,
          "completionStatus": "incomplete",
          "successStatus": "unknown",
          "completedLessons": 10,
          "totalLessons": 12,
          "totalTimeSpent": 14400,
          "averageScore": 87.5,
          "firstAccessed": "2023-11-15T09:00:00.123Z",
          "lastAccessed": "2023-12-01T08:30:00.123Z",
          "completedAt": null,
          "estimatedCompletion": "2023-12-05T00:00:00.123Z"
        }
      },
      {
        "user": {
          "userId": "user_550e8400-e29b-41d4-a716-446655440002",
          "username": "jane.smith",
          "firstName": "Jane",
          "lastName": "Smith",
          "email": "jane.smith@example.com"
        },
        "progress": {
          "overallProgress": 78,
          "completionStatus": "incomplete",
          "successStatus": "unknown",
          "completedLessons": 9,
          "totalLessons": 12,
          "totalTimeSpent": 12600,
          "averageScore": 82.1,
          "firstAccessed": "2023-11-20T14:00:00.123Z",
          "lastAccessed": "2023-11-30T16:45:00.123Z",
          "completedAt": null,
          "estimatedCompletion": "2023-12-08T00:00:00.123Z"
        }
      },
      {
        "user": {
          "userId": "user_550e8400-e29b-41d4-a716-446655440003",
          "username": "mike.johnson",
          "firstName": "Mike",
          "lastName": "Johnson",
          "email": "mike.johnson@example.com"
        },
        "progress": {
          "overallProgress": 65,
          "completionStatus": "incomplete",
          "successStatus": "unknown",
          "completedLessons": 7,
          "totalLessons": 12,
          "totalTimeSpent": 9800,
          "averageScore": 79.3,
          "firstAccessed": "2023-11-18T11:30:00.123Z",
          "lastAccessed": "2023-11-28T13:20:00.123Z",
          "completedAt": null,
          "estimatedCompletion": "2023-12-12T00:00:00.123Z"
        }
      }
    ],
    "filters": {
      "completionStatus": "incomplete",
      "sortBy": "progress",
      "sortOrder": "DESC"
    },
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 89,
      "hasNext": true,
      "hasPrev": false
    },
    "summary": {
      "averageProgress": 76.1,
      "averageScore": 82.9,
      "averageTimeSpent": 12266,
      "completionRate": 0,
      "activeInLastWeek": 67
    },
    "generatedAt": "2023-12-01T10:45:00.123Z"
  }
}
```

---

### 3. Get Lesson Analytics

**Endpoint:** `GET /api/scorm-reporting/courses/{courseId}/lessons/{lessonSlug}/analytics`

**Flow:** Request lesson-specific data → Aggregate lesson progress across all learners → Calculate lesson statistics

**Mock Response:**

```json
{
  "success": true,
  "message": "Lesson analytics retrieved successfully",
  "data": {
    "courseId": "550e8400-e29b-41d4-a716-446655440000",
    "lessonSlug": "lesson-3-js-objects",
    "lessonTitle": "JavaScript Objects and Properties",
    "analytics": {
      "completion": {
        "totalLearners": 142,
        "completed": 98,
        "inProgress": 28,
        "notStarted": 16,
        "completionRate": 69.0,
        "averageTimeToComplete": 22.5
      },
      "progress": {
        "averageProgress": 78.5,
        "medianProgress": 82.0,
        "progressDistribution": {
          "0-20": 16,
          "21-40": 8,
          "41-60": 12,
          "61-80": 24,
          "81-100": 82
        }
      },
      "performance": {
        "averageScore": 81.7,
        "medianScore": 84.0,
        "passRate": 92.8,
        "scoreDistribution": {
          "90-100": 32,
          "80-89": 38,
          "70-79": 22,
          "60-69": 6,
          "below-60": 0
        },
        "averageAttempts": 1.3
      },
      "engagement": {
        "averageTimeSpent": 18.2,
        "medianTimeSpent": 16.5,
        "totalTimeSpent": 2584,
        "averageSessionsPerCompletion": 1.8,
        "bounceRate": 11.3
      },
      "contentBreakdown": {
        "video_objects.mp4": {
          "type": "video",
          "completionRate": 94.4,
          "averageWatchTime": 0.89,
          "averageTimeSpent": 8.2,
          "skipRate": 5.6,
          "replayRate": 23.1
        },
        "interactive_object_explorer": {
          "type": "interactive",
          "completionRate": 76.8,
          "averageInteractions": 12.4,
          "averageTimeSpent": 6.8,
          "successRate": 88.2
        },
        "quiz_objects": {
          "type": "quiz",
          "completionRate": 69.0,
          "averageScore": 81.7,
          "averageAttempts": 1.3,
          "questionAnalytics": [
            {
              "questionId": "q1",
              "correctRate": 94.2,
              "averageTime": 45,
              "difficulty": "easy"
            },
            {
              "questionId": "q2",
              "correctRate": 67.3,
              "averageTime": 78,
              "difficulty": "medium"
            },
            {
              "questionId": "q3",
              "correctRate": 52.1,
              "averageTime": 95,
              "difficulty": "hard"
            }
          ]
        }
      },
      "strugglingAreas": [
        {
          "content": "quiz_objects.q3",
          "issue": "Low correct rate (52.1%)",
          "suggestion": "Consider adding more examples for object methods"
        },
        {
          "content": "interactive_object_explorer",
          "issue": "Lower completion rate (76.8%)",
          "suggestion": "Simplify interaction complexity"
        }
      ],
      "improvements": [
        {
          "type": "content",
          "priority": "high",
          "description": "Add more practice exercises for object methods"
        },
        {
          "type": "navigation",
          "priority": "medium",
          "description": "Improve interactive element user experience"
        }
      ]
    },
    "generatedAt": "2023-12-01T10:45:00.123Z"
  }
}
```

---

### 4. Get Individual Learner Progress

**Endpoint:** `GET /api/scorm-reporting/learners/{learnerId}/progress?courseId={courseId}`

**Flow:** Request specific learner data → Retrieve progress across courses → Return comprehensive learner profile

**Mock Response:**

```json
{
  "success": true,
  "message": "Learner progress retrieved successfully",
  "data": {
    "learner": {
      "userId": "user_550e8400-e29b-41d4-a716-446655440001",
      "username": "john.doe",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john.doe@example.com"
    },
    "courseProgress": [
      {
        "course": {
          "courseId": "550e8400-e29b-41d4-a716-446655440000",
          "title": "Complete JavaScript Fundamentals",
          "description": "Learn JavaScript from basics to advanced concepts"
        },
        "overallProgress": {
          "completionStatus": "incomplete",
          "successStatus": "unknown",
          "progressPercentage": 85,
          "completedLessons": 10,
          "totalLessons": 12,
          "totalTimeSpent": 14400,
          "averageScore": 87.5,
          "firstAccessed": "2023-11-15T09:00:00.123Z",
          "lastAccessed": "2023-12-01T08:30:00.123Z",
          "completedAt": null
        }
      },
      {
        "course": {
          "courseId": "550e8400-e29b-41d4-a716-446655440001",
          "title": "Advanced React Development",
          "description": "Master React hooks, context, and advanced patterns"
        },
        "overallProgress": {
          "completionStatus": "completed",
          "successStatus": "passed",
          "progressPercentage": 100,
          "completedLessons": 15,
          "totalLessons": 15,
          "totalTimeSpent": 18000,
          "averageScore": 92.3,
          "firstAccessed": "2023-10-01T10:00:00.123Z",
          "lastAccessed": "2023-10-28T16:45:00.123Z",
          "completedAt": "2023-10-28T16:45:00.123Z"
        }
      }
    ],
    "overallStats": {
      "totalCourses": 2,
      "completedCourses": 1,
      "inProgressCourses": 1,
      "totalLessons": 27,
      "completedLessons": 25,
      "overallCompletionRate": 92.6,
      "totalStudyTime": 32400,
      "averageScore": 89.9,
      "totalAchievements": 8
    },
    "learningPattern": {
      "preferredStudyTime": "morning",
      "averageSessionLength": 45.2,
      "studyFrequency": "daily",
      "strongestAreas": ["JavaScript Fundamentals", "Component Architecture"],
      "improvementAreas": ["Asynchronous Programming", "State Management"],
      "learningStyle": "visual-kinesthetic",
      "engagementScore": 0.91
    },
    "recentActivity": [
      {
        "date": "2023-12-01T08:30:00.123Z",
        "action": "completed_lesson",
        "course": "Complete JavaScript Fundamentals",
        "lesson": "lesson-10-error-handling",
        "score": 89
      },
      {
        "date": "2023-11-30T14:20:00.123Z",
        "action": "started_lesson",
        "course": "Complete JavaScript Fundamentals",
        "lesson": "lesson-11-modules",
        "progress": 45
      }
    ],
    "achievements": [
      {
        "id": "first_course_completion",
        "title": "Course Completion Champion",
        "description": "Completed first course with excellence",
        "earnedAt": "2023-10-28T16:45:00.123Z",
        "course": "Advanced React Development"
      },
      {
        "id": "high_scorer",
        "title": "High Achiever",
        "description": "Maintained average score above 85%",
        "earnedAt": "2023-11-20T10:30:00.123Z"
      }
    ],
    "generatedAt": "2023-12-01T10:45:00.123Z"
  }
}
```

---

### 5. Get Instructor Dashboard

**Endpoint:** `GET /api/scorm-reporting/dashboard/instructor?timeframe=month`

**Flow:** Instructor opens dashboard → System aggregates data for instructor's courses → Return dashboard metrics

**Mock Response:**

```json
{
  "success": true,
  "message": "Instructor dashboard data retrieved successfully",
  "data": {
    "instructor": {
      "userId": "instructor_550e8400-e29b-41d4-a716-446655440010"
    },
    "timeframe": "month",
    "courses": [
      {
        "courseId": "550e8400-e29b-41d4-a716-446655440000",
        "title": "Complete JavaScript Fundamentals"
      },
      {
        "courseId": "550e8400-e29b-41d4-a716-446655440001",
        "title": "Advanced React Development"
      },
      {
        "courseId": "550e8400-e29b-41d4-a716-446655440002",
        "title": "Node.js Backend Development"
      }
    ],
    "summary": {
      "totalCourses": 3,
      "totalStudents": 287,
      "activeStudents": 243,
      "completedCourses": 89,
      "averageCompletionRate": 31.0,
      "totalStudyHours": 4320,
      "averageScore": 84.7
    },
    "courseMetrics": [
      {
        "courseId": "550e8400-e29b-41d4-a716-446655440000",
        "title": "Complete JavaScript Fundamentals",
        "students": 142,
        "completionRate": 26.8,
        "averageScore": 84.2,
        "totalStudyTime": 2844,
        "status": "active",
        "lastActivity": "2023-12-01T08:30:00.123Z"
      },
      {
        "courseId": "550e8400-e29b-41d4-a716-446655440001",
        "title": "Advanced React Development",
        "students": 89,
        "completionRate": 42.7,
        "averageScore": 87.1,
        "totalStudyTime": 1890,
        "status": "active",
        "lastActivity": "2023-12-01T09:15:00.123Z"
      },
      {
        "courseId": "550e8400-e29b-41d4-a716-446655440002",
        "title": "Node.js Backend Development",
        "students": 56,
        "completionRate": 23.2,
        "averageScore": 82.3,
        "totalStudyTime": 1176,
        "status": "active",
        "lastActivity": "2023-11-30T16:20:00.123Z"
      }
    ],
    "recentActivity": [
      {
        "timestamp": "2023-12-01T09:15:00.123Z",
        "type": "course_completion",
        "student": "Alice Johnson",
        "course": "Advanced React Development",
        "score": 94
      },
      {
        "timestamp": "2023-12-01T08:45:00.123Z",
        "type": "lesson_completion",
        "student": "Bob Smith",
        "course": "Complete JavaScript Fundamentals",
        "lesson": "JavaScript Objects",
        "score": 87
      },
      {
        "timestamp": "2023-12-01T08:30:00.123Z",
        "type": "new_enrollment",
        "student": "Carol Davis",
        "course": "Node.js Backend Development"
      }
    ],
    "alerts": [
      {
        "type": "low_engagement",
        "priority": "medium",
        "message": "15 students haven't accessed courses in 7+ days",
        "course": "Complete JavaScript Fundamentals",
        "count": 15
      },
      {
        "type": "struggling_students",
        "priority": "high",
        "message": "8 students scoring below 60%",
        "course": "Node.js Backend Development",
        "count": 8
      }
    ],
    "trends": {
      "enrollmentTrend": "increasing",
      "completionTrend": "stable",
      "scoreTrend": "improving",
      "engagementTrend": "stable"
    },
    "generatedAt": "2023-12-01T10:45:00.123Z"
  }
}
```

---

### 6. Export Course Progress Data

**Endpoint:** `GET /api/scorm-reporting/export/course/{courseId}/progress?format=csv&includeDetails=true`

**Flow:** Request data export → Query and format progress data → Generate export file → Return download data

**Mock Response (CSV Format):**

```json
{
  "success": true,
  "message": "Course progress data exported successfully",
  "data": {
    "format": "csv",
    "filename": "course-550e8400-e29b-41d4-a716-446655440000-progress-2023-12-01.csv",
    "content": "\"User ID\",\"Username\",\"First Name\",\"Last Name\",\"Email\",\"Overall Progress (%)\",\"Completion Status\",\"Success Status\",\"Completed Lessons\",\"Total Lessons\",\"Total Time Spent (minutes)\",\"Average Score\",\"First Accessed\",\"Last Accessed\",\"Completed At\"\n\"user_550e8400-e29b-41d4-a716-446655440001\",\"john.doe\",\"John\",\"Doe\",\"john.doe@example.com\",\"85\",\"incomplete\",\"unknown\",\"10\",\"12\",\"240\",\"87.5\",\"2023-11-15T09:00:00.123Z\",\"2023-12-01T08:30:00.123Z\",\"\"\n\"user_550e8400-e29b-41d4-a716-446655440002\",\"jane.smith\",\"Jane\",\"Smith\",\"jane.smith@example.com\",\"100\",\"completed\",\"passed\",\"12\",\"12\",\"300\",\"92.3\",\"2023-11-10T14:00:00.123Z\",\"2023-11-25T16:45:00.123Z\",\"2023-11-25T16:45:00.123Z\"\n\"user_550e8400-e29b-41d4-a716-446655440003\",\"mike.johnson\",\"Mike\",\"Johnson\",\"mike.johnson@example.com\",\"65\",\"incomplete\",\"unknown\",\"7\",\"12\",\"163\",\"79.3\",\"2023-11-18T11:30:00.123Z\",\"2023-11-28T13:20:00.123Z\",\"\"",
    "exportedAt": "2023-12-01T10:45:00.123Z",
    "recordCount": 142,
    "includeDetails": true,
    "downloadUrl": "/api/downloads/course-progress-export-abc123.csv",
    "expiresAt": "2023-12-01T22:45:00.123Z"
  }
}
```

**Mock Response (JSON Format):**

```json
{
  "success": true,
  "message": "Course progress data exported successfully",
  "data": {
    "format": "json",
    "data": {
      "courseId": "550e8400-e29b-41d4-a716-446655440000",
      "totalLearners": 142,
      "learners": [
        {
          "user": {
            "userId": "user_550e8400-e29b-41d4-a716-446655440001",
            "username": "john.doe",
            "firstName": "John",
            "lastName": "Doe",
            "email": "john.doe@example.com"
          },
          "progress": {
            "overallProgress": 85,
            "completionStatus": "incomplete",
            "successStatus": "unknown",
            "completedLessons": 10,
            "totalLessons": 12,
            "totalTimeSpent": 14400,
            "averageScore": 87.5,
            "firstAccessed": "2023-11-15T09:00:00.123Z",
            "lastAccessed": "2023-12-01T08:30:00.123Z",
            "completedAt": null
          }
        }
      ]
    },
    "exportedAt": "2023-12-01T10:45:00.123Z"
  }
}
```

---

### 7. Get System Health Metrics

**Endpoint:** `GET /api/scorm-reporting/system/health`

**Flow:** Admin requests system status → Check database and service health → Return comprehensive health metrics

**Mock Response:**

```json
{
  "success": true,
  "message": "System health metrics retrieved successfully",
  "data": {
    "system": {
      "totalSessions": 15847,
      "activeSessions": 234,
      "totalProgress": 8923,
      "healthScore": 98,
      "status": "healthy"
    },
    "database": {
      "connectionStatus": "connected",
      "responseTime": 12.5,
      "activeConnections": 45,
      "maxConnections": 100,
      "queryPerformance": {
        "averageQueryTime": 8.2,
        "slowQueries": 2,
        "failedQueries": 0
      }
    },
    "performance": {
      "apiResponseTime": {
        "average": 245.7,
        "p95": 450.2,
        "p99": 890.1
      },
      "throughput": {
        "requestsPerMinute": 342,
        "peakRPM": 567,
        "averageRPM": 298
      },
      "errorRates": {
        "4xx": 0.8,
        "5xx": 0.1,
        "total": 0.9
      }
    },
    "resources": {
      "memory": {
        "used": "512MB",
        "total": "2GB",
        "usage": 25.6
      },
      "cpu": {
        "usage": 34.2,
        "load1": 1.2,
        "load5": 1.8,
        "load15": 2.1
      },
      "storage": {
        "used": "45GB",
        "total": "200GB",
        "usage": 22.5
      }
    },
    "services": {
      "scormProgressService": {
        "status": "healthy",
        "responseTime": 23.4,
        "lastCheck": "2023-12-01T10:44:30.123Z"
      },
      "scormReportingService": {
        "status": "healthy",
        "responseTime": 18.7,
        "lastCheck": "2023-12-01T10:44:30.123Z"
      },
      "databaseService": {
        "status": "healthy",
        "responseTime": 12.5,
        "lastCheck": "2023-12-01T10:44:30.123Z"
      }
    },
    "alerts": [
      {
        "level": "warning",
        "message": "CPU usage above 80% for 5+ minutes",
        "timestamp": "2023-12-01T10:30:00.123Z",
        "resolved": false
      }
    ],
    "uptime": {
      "seconds": 2592000,
      "formatted": "30 days, 0 hours, 0 minutes",
      "lastRestart": "2023-11-01T00:00:00.123Z"
    },
    "generatedAt": "2023-12-01T10:45:00.123Z"
  }
}
```

---

### 8. Debug SCORM Sessions

**Endpoint:** `GET /api/scorm-reporting/debug/sessions?userId=user_123&courseId=course_456&limit=10`

**Flow:** Admin requests debug data → Query session details → Return debug information for troubleshooting

**Mock Response:**

```json
{
  "success": true,
  "message": "Debug session data retrieved successfully",
  "data": {
    "sessions": [
      {
        "id": "123e4567-e89b-12d3-a456-426614174000",
        "sessionId": "scorm_session_20231201_103045_abc123",
        "user": {
          "userId": "user_550e8400-e29b-41d4-a716-446655440001",
          "username": "john.doe",
          "email": "john.doe@example.com"
        },
        "course": {
          "courseId": "550e8400-e29b-41d4-a716-446655440000",
          "title": "Complete JavaScript Fundamentals"
        },
        "scoId": "sco_javascript_basics_lesson_3",
        "lessonSlug": "lesson-3-js-objects",
        "sessionStatus": "active",
        "completionStatus": "incomplete",
        "progressMeasure": 0.65,
        "sessionTime": 800,
        "totalTime": 800,
        "lastAccessed": "2023-11-29T16:30:00.123Z",
        "createdAt": "2023-11-29T15:30:00.123Z",
        "metadata": {
          "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          "ipAddress": "192.168.1.100",
          "sessionDuration": 3600,
          "interactions": 12,
          "errors": []
        }
      },
      {
        "id": "123e4567-e89b-12d3-a456-426614174001",
        "sessionId": "scorm_session_20231130_143020_def456",
        "user": {
          "userId": "user_550e8400-e29b-41d4-a716-446655440002",
          "username": "jane.smith",
          "email": "jane.smith@example.com"
        },
        "course": {
          "courseId": "550e8400-e29b-41d4-a716-446655440000",
          "title": "Complete JavaScript Fundamentals"
        },
        "scoId": "sco_javascript_basics_lesson_2",
        "lessonSlug": "lesson-2-js-functions",
        "sessionStatus": "terminated",
        "completionStatus": "completed",
        "progressMeasure": 1.0,
        "sessionTime": 1500,
        "totalTime": 1500,
        "lastAccessed": "2023-11-30T14:20:00.123Z",
        "createdAt": "2023-11-30T13:00:00.123Z",
        "metadata": {
          "userAgent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
          "ipAddress": "192.168.1.101",
          "sessionDuration": 4800,
          "interactions": 18,
          "errors": []
        }
      }
    ],
    "filters": {
      "userId": "user_123",
      "courseId": "course_456",
      "limit": 10
    },
    "summary": {
      "totalSessions": 2,
      "activeSessions": 1,
      "terminatedSessions": 1,
      "averageSessionTime": 1150,
      "totalInteractions": 30
    },
    "systemInfo": {
      "databaseQueries": 3,
      "queryTime": 45.2,
      "cacheHits": 2,
      "cacheMisses": 1
    },
    "generatedAt": "2023-12-01T10:45:00.123Z"
  }
}
```

---

### 9. Test Reporting API

**Endpoint:** `GET /api/scorm-reporting/debug/test`

**Flow:** Health check for reporting system → Verify service connectivity → Return reporting API status

**Mock Response:**

```json
{
  "success": true,
  "message": "SCORM Progress Reporting API is working!",
  "data": {
    "timestamp": "2023-12-01T10:45:00.123Z",
    "status": "healthy",
    "version": "1.0.0",
    "features": [
      "Course analytics",
      "Learner progress reports",
      "Lesson analytics",
      "Instructor dashboards",
      "Data export capabilities",
      "System health monitoring"
    ],
    "systemInfo": {
      "uptime": 2592000,
      "activeReports": 15,
      "cachedQueries": 234,
      "databaseConnections": 5
    },
    "performance": {
      "averageResponseTime": 245.7,
      "requestsPerMinute": 342,
      "errorRate": 0.9
    }
  }
}
```

---

## Error Responses

### Common Error Format

All API endpoints return errors in a consistent format:

```json
{
  "success": false,
  "message": "Error description",
  "error": {
    "code": "ERROR_CODE",
    "details": "Detailed error information",
    "timestamp": "2023-12-01T10:45:00.123Z",
    "path": "/api/scorm-progress/sessions/initialize",
    "method": "POST"
  }
}
```

### Error Examples

**Authentication Error (401):**

```json
{
  "success": false,
  "message": "Authentication required",
  "error": {
    "code": "UNAUTHORIZED",
    "details": "Valid JWT token required for this endpoint",
    "timestamp": "2023-12-01T10:45:00.123Z",
    "path": "/api/scorm-progress/sessions/initialize",
    "method": "POST"
  }
}
```

**Validation Error (400):**

```json
{
  "success": false,
  "message": "Validation failed",
  "error": {
    "code": "VALIDATION_ERROR",
    "details": {
      "courseId": "Course ID is required",
      "scoId": "SCO ID must be a valid string",
      "progressMeasure": "Progress measure must be between 0 and 1"
    },
    "timestamp": "2023-12-01T10:45:00.123Z",
    "path": "/api/scorm-progress/sessions/initialize",
    "method": "POST"
  }
}
```

**Not Found Error (404):**

```json
{
  "success": false,
  "message": "Resource not found",
  "error": {
    "code": "NOT_FOUND",
    "details": "SCORM session with ID '123e4567-e89b-12d3-a456-426614174000' not found",
    "timestamp": "2023-12-01T10:45:00.123Z",
    "path": "/api/scorm-progress/sessions/update",
    "method": "PUT"
  }
}
```

**Permission Error (403):**

```json
{
  "success": false,
  "message": "Access denied",
  "error": {
    "code": "FORBIDDEN",
    "details": "User not enrolled in this course",
    "timestamp": "2023-12-01T10:45:00.123Z",
    "path": "/api/scorm-progress/lessons/update",
    "method": "PUT"
  }
}
```

**Server Error (500):**

```json
{
  "success": false,
  "message": "Internal server error",
  "error": {
    "code": "INTERNAL_ERROR",
    "details": "Database connection failed",
    "timestamp": "2023-12-01T10:45:00.123Z",
    "path": "/api/scorm-progress/sessions/initialize",
    "method": "POST",
    "requestId": "req_abc123def456"
  }
}
```

---

This comprehensive mock example document provides realistic request/response examples for all SCORM progress tracking APIs, complete with detailed system flow descriptions and error handling examples. The mock data demonstrates the full capabilities of the implemented SCORM tracking system.
