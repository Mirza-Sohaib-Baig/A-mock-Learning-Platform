# Pre-Assessment Course Progression Enforcement - Frontend Implementation Guide

## Overview

This guide provides comprehensive instructions for implementing pre-assessment enforcement in the frontend. The backend now enforces that learners must complete the pre-assessment before accessing any course content (lessons, files). This guide covers all API endpoints, data structures, and UI/UX patterns needed for implementation.

## Table of Contents

1. [API Endpoints](#api-endpoints)
2. [Data Structures](#data-structures)
3. [Implementation Flow](#implementation-flow)
4. [UI/UX Patterns](#uiux-patterns)
5. [Error Handling](#error-handling)
6. [Example Code](#example-code)
7. [Testing Checklist](#testing-checklist)

---

## API Endpoints

### 1. Check Pre-Assessment Status

**Endpoint:** `GET /api/exams/courses/:courseId/pre-assessment/status`

**Authentication:** Required (JWT Bearer Token)

**Response:**

```json
{
  "hasPreAssessment": true,
  "isCompleted": false,
  "examId": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Response Fields:**

- `hasPreAssessment` (boolean): Whether the course has a pre-assessment
- `isCompleted` (boolean): Whether the current user has completed the pre-assessment
- `examId` (string, optional): The exam ID of the pre-assessment (only present if `hasPreAssessment` is true)

**Example Usage:**

```typescript
const checkPreAssessmentStatus = async (courseId: string) => {
  const response = await fetch(
    `/api/exams/courses/${courseId}/pre-assessment/status`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );
  return await response.json();
};
```

### 2. Get Course Outline (with Lock Status)

**Endpoint:** `GET /api/courses/:courseId/outline`

**Authentication:** Required (JWT Bearer Token)

**Response:**

```json
{
  "success": true,
  "data": {
    "courseId": "550e8400-e29b-41d4-a716-446655440000",
    "title": "Introduction to Python",
    "description": "Learn Python basics",
    "manifest": {
      "title": "Introduction to Python",
      "modules": [
        {
          "title": "Module 1: Python Basics",
          "description": "Introduction to Python",
          "isLocked": true,
          "lessons": [
            {
              "title": "Lesson 1: Variables",
              "description": "Learn about variables",
              "isLocked": true,
              "files": [
                {
                  "title": "Lecture: Variables",
                  "type": "lecture",
                  "path": "module-1/lesson-1/lecture.html",
                  "isLocked": true
                }
              ]
            }
          ]
        }
      ]
    }
  }
}
```

**Key Fields:**

- `isLocked` (boolean, optional): Present on modules, lessons, and files
  - `true`: Content is locked (pre-assessment not completed)
  - `false` or `undefined`: Content is unlocked (pre-assessment completed or no pre-assessment exists)

### 3. Get Course Progress Summary (with Pre-Assessment Status)

**Endpoint:** `GET /api/courses/:courseId/progress/:userId`

**Authentication:** Required (JWT Bearer Token)

**Response:**

```json
{
  "success": true,
  "data": {
    "courseId": "550e8400-e29b-41d4-a716-446655440000",
    "userId": "user-uuid",
    "courseTitle": "Introduction to Python",
    "preAssessmentRequired": true,
    "preAssessmentCompleted": false,
    "preAssessmentExamId": "exam-uuid",
    "overallProgressPercentage": 0,
    "modules": [...]
  }
}
```

**Pre-Assessment Fields:**

- `preAssessmentRequired` (boolean, optional): Whether course requires pre-assessment
- `preAssessmentCompleted` (boolean, optional): Whether user has completed pre-assessment
- `preAssessmentExamId` (string, optional): Exam ID of pre-assessment

### 4. Access Course Files

**Endpoint:** `GET /api/learner/courses/:courseId/files/*filePath`

**Authentication:** Required (JWT Bearer Token)

**Error Response (403 Forbidden):**

```json
{
  "statusCode": 403,
  "message": "Please complete the pre-assessment before accessing course content. The pre-assessment must be completed first.",
  "error": "Forbidden"
}
```

**Note:** This endpoint will return a 403 Forbidden error if the user tries to access course files before completing the pre-assessment.

---

## Data Structures

### Pre-Assessment Status Object

```typescript
interface PreAssessmentStatus {
  hasPreAssessment: boolean;
  isCompleted: boolean;
  examId?: string;
}
```

### Course Content with Lock Status

```typescript
interface FileDto {
  title: string;
  type: string;
  path: string;
  isLocked?: boolean;
}

interface LessonDto {
  title: string;
  description: string;
  files: FileDto[];
  isLocked?: boolean;
}

interface ModuleDto {
  title: string;
  description: string;
  lessons: LessonDto[];
  isLocked?: boolean;
}
```

### Course Progress with Pre-Assessment

```typescript
interface CourseProgressSummary {
  courseId: string;
  userId: string;
  courseTitle: string;
  preAssessmentRequired?: boolean;
  preAssessmentCompleted?: boolean;
  preAssessmentExamId?: string;
  overallProgressPercentage: number;
  modules: ModuleProgressDto[];
  // ... other fields
}
```

---

## Implementation Flow

### 1. On Course Page Load

```typescript
// 1. Check pre-assessment status
const preAssessmentStatus = await checkPreAssessmentStatus(courseId);

// 2. If pre-assessment exists and not completed, show lock UI
if (preAssessmentStatus.hasPreAssessment && !preAssessmentStatus.isCompleted) {
  // Show pre-assessment prompt/lock screen
  // Disable access to course content
}

// 3. Load course outline (includes lock status)
const courseOutline = await getCourseOutline(courseId);

// 4. Render course content with lock indicators
renderCourseContent(courseOutline.data.manifest, preAssessmentStatus);
```

### 2. When User Clicks on Locked Content

```typescript
const handleContentClick = (item: FileDto | LessonDto | ModuleDto) => {
  if (item.isLocked) {
    // Show modal/popup explaining pre-assessment requirement
    showPreAssessmentRequiredModal();
    return;
  }

  // Proceed with normal content access
  navigateToContent(item);
};
```

### 3. After Pre-Assessment Submission

```typescript
const handlePreAssessmentSubmit = async () => {
  // Submit pre-assessment (existing exam submission flow)
  await submitExam(examId);

  // Refresh pre-assessment status
  const newStatus = await checkPreAssessmentStatus(courseId);

  if (newStatus.isCompleted) {
    // Unlock all course content
    // Refresh course outline to get updated lock status
    const updatedOutline = await getCourseOutline(courseId);
    updateCourseContent(updatedOutline.data.manifest);

    // Show success message
    showSuccessMessage(
      'Pre-assessment completed! Course content is now unlocked.',
    );
  }
};
```

### 4. File Access Error Handling

```typescript
const fetchCourseFile = async (courseId: string, filePath: string) => {
  try {
    const response = await fetch(
      `/api/learner/courses/${courseId}/files/${filePath}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    if (response.status === 403) {
      const error = await response.json();
      // Show pre-assessment required message
      showPreAssessmentRequiredModal(error.message);
      return null;
    }

    if (!response.ok) {
      throw new Error('Failed to fetch file');
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching file:', error);
    throw error;
  }
};
```

---

## UI/UX Patterns

### 1. Pre-Assessment Lock Screen

When a user tries to access a course with an incomplete pre-assessment, show:

```
┌─────────────────────────────────────────┐
│  🔒 Course Content Locked               │
├─────────────────────────────────────────┤
│                                         │
│  Please complete the pre-assessment    │
│  before accessing course content.       │
│                                         │
│  The pre-assessment helps us            │
│  understand your baseline knowledge.    │
│                                         │
│  [Take Pre-Assessment]                  │
│                                         │
└─────────────────────────────────────────┘
```

### 2. Locked Content Indicators

Show lock icons on:

- Locked modules (in sidebar/navigation)
- Locked lessons (in sidebar/navigation)
- Locked files (in file list)

**Visual Indicators:**

- 🔒 Lock icon next to locked items
- Grayed out text for locked items
- Disabled click handlers for locked items
- Tooltip on hover: "Complete pre-assessment to unlock"

### 3. Pre-Assessment Navigation

Ensure the pre-assessment appears first in the course navigation:

```
Course Content
├── 📝 Pre-Assessment (unlocked, highlighted)
├── 🔒 Module 1: Introduction (locked)
│   ├── 🔒 Lesson 1: Overview (locked)
│   └── 🔒 Lesson 2: Basics (locked)
└── 🔒 Module 2: Advanced (locked)
```

### 4. Progress Indicator

Show pre-assessment status in course progress:

```
Course Progress: 0%
Pre-Assessment: ⏳ Not Completed

[Take Pre-Assessment] button
```

After completion:

```
Course Progress: 0%
Pre-Assessment: ✅ Completed

Course content unlocked!
```

---

## Error Handling

### 1. Pre-Assessment Status Check Errors

```typescript
try {
  const status = await checkPreAssessmentStatus(courseId);
} catch (error) {
  // Handle network errors
  if (error instanceof NetworkError) {
    showErrorMessage(
      'Unable to check pre-assessment status. Please try again.',
    );
  }
  // Default: assume no pre-assessment (unlock content)
  // This is safe because backend returns unlocked if no pre-assessment exists
}
```

### 2. File Access Errors

```typescript
try {
  const file = await fetchCourseFile(courseId, filePath);
} catch (error) {
  if (error.status === 403) {
    // Pre-assessment not completed
    showPreAssessmentRequiredModal();
  } else if (error.status === 404) {
    showErrorMessage('File not found');
  } else {
    showErrorMessage('Unable to load file. Please try again.');
  }
}
```

### 3. Course Outline Errors

```typescript
try {
  const outline = await getCourseOutline(courseId);
} catch (error) {
  // If outline fails, still try to show course
  // Lock status will be determined by pre-assessment status check
  console.error('Failed to load course outline:', error);
}
```

---

## Example Code

### React Component Example

```typescript
import React, { useEffect, useState } from 'react';

interface PreAssessmentStatus {
  hasPreAssessment: boolean;
  isCompleted: boolean;
  examId?: string;
}

const CourseContentPage: React.FC<{ courseId: string }> = ({ courseId }) => {
  const [preAssessmentStatus, setPreAssessmentStatus] = useState<PreAssessmentStatus | null>(null);
  const [courseOutline, setCourseOutline] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCourseData();
  }, [courseId]);

  const loadCourseData = async () => {
    try {
      // Check pre-assessment status
      const status = await checkPreAssessmentStatus(courseId);
      setPreAssessmentStatus(status);

      // Load course outline
      const outline = await getCourseOutline(courseId);
      setCourseOutline(outline.data);
    } catch (error) {
      console.error('Failed to load course data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleContentClick = (item: any) => {
    if (item.isLocked) {
      showPreAssessmentRequiredModal();
      return;
    }
    // Navigate to content
  };

  const handlePreAssessmentComplete = async () => {
    // Refresh status after completion
    await loadCourseData();
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  // Show lock screen if pre-assessment not completed
  if (preAssessmentStatus?.hasPreAssessment && !preAssessmentStatus.isCompleted) {
    return (
      <PreAssessmentLockScreen
        examId={preAssessmentStatus.examId}
        onComplete={handlePreAssessmentComplete}
      />
    );
  }

  return (
    <div>
      <CourseNavigation
        modules={courseOutline.manifest.modules}
        onItemClick={handleContentClick}
      />
      <CourseContentArea />
    </div>
  );
};
```

### Pre-Assessment Lock Screen Component

```typescript
const PreAssessmentLockScreen: React.FC<{
  examId?: string;
  onComplete: () => void;
}> = ({ examId, onComplete }) => {
  const handleTakeAssessment = () => {
    if (examId) {
      // Navigate to exam page
      window.location.href = `/exams/${examId}/take`;
    }
  };

  return (
    <div className="pre-assessment-lock-screen">
      <div className="lock-icon">🔒</div>
      <h2>Course Content Locked</h2>
      <p>
        Please complete the pre-assessment before accessing course content.
      </p>
      <p className="subtitle">
        The pre-assessment helps us understand your baseline knowledge and
        personalize your learning experience.
      </p>
      <button onClick={handleTakeAssessment} className="primary-button">
        Take Pre-Assessment
      </button>
    </div>
  );
};
```

### Locked Content Indicator Component

```typescript
const LockedContentIndicator: React.FC<{ isLocked?: boolean }> = ({ isLocked }) => {
  if (!isLocked) return null;

  return (
    <span className="locked-indicator" title="Complete pre-assessment to unlock">
      🔒
    </span>
  );
};

// Usage in content list
const ContentItem: React.FC<{ item: FileDto | LessonDto }> = ({ item }) => {
  return (
    <div className={`content-item ${item.isLocked ? 'locked' : ''}`}>
      <span>{item.title}</span>
      <LockedContentIndicator isLocked={item.isLocked} />
    </div>
  );
};
```

---

## Testing Checklist

### Functional Testing

- [ ] Course with pre-assessment shows lock screen when not completed
- [ ] Course without pre-assessment shows content immediately
- [ ] Locked content shows lock icons and is not clickable
- [ ] Pre-assessment appears first in course navigation
- [ ] After completing pre-assessment, all content unlocks
- [ ] File access returns 403 error before pre-assessment completion
- [ ] File access works after pre-assessment completion
- [ ] Course outline includes `isLocked` status for all items
- [ ] Course progress includes pre-assessment status fields

### Edge Cases

- [ ] User with no pre-assessment can access all content
- [ ] User who completed pre-assessment can access all content
- [ ] Error handling when pre-assessment status check fails
- [ ] Error handling when file access fails
- [ ] Multiple rapid clicks on locked content
- [ ] Navigation between locked and unlocked content

### UI/UX Testing

- [ ] Lock screen is clear and actionable
- [ ] Lock icons are visible and intuitive
- [ ] Tooltips explain why content is locked
- [ ] Pre-assessment completion shows success message
- [ ] Content unlocks smoothly after completion
- [ ] Loading states are shown during status checks

---

## Integration Points

### Existing Components to Update

1. **Course Navigation Sidebar**
   - Add lock indicators to modules, lessons, files
   - Disable click handlers for locked items
   - Highlight pre-assessment as first item

2. **Course Content Viewer**
   - Check pre-assessment status on load
   - Show lock screen if needed
   - Handle file access errors

3. **Course Progress Component**
   - Display pre-assessment status
   - Show completion indicator
   - Link to pre-assessment if not completed

4. **File Access Handlers**
   - Wrap file requests with error handling
   - Show lock modal on 403 errors
   - Refresh status after pre-assessment completion

### New Components to Create

1. **PreAssessmentLockScreen**
   - Full-screen lock message
   - "Take Pre-Assessment" button
   - Links to exam taking interface

2. **LockedContentIndicator**
   - Reusable lock icon component
   - Tooltip with explanation
   - Styling for locked state

3. **PreAssessmentStatusBadge**
   - Status indicator (completed/pending)
   - Progress integration
   - Quick access to pre-assessment

---

## Best Practices

1. **Always Check Status on Load**: Check pre-assessment status when course page loads
2. **Cache Status**: Cache pre-assessment status to avoid repeated API calls
3. **Refresh After Completion**: Always refresh status after pre-assessment submission
4. **Graceful Degradation**: If status check fails, assume unlocked (safe default)
5. **Clear Messaging**: Always explain why content is locked
6. **Easy Access**: Make it easy to access the pre-assessment from anywhere
7. **Visual Feedback**: Provide clear visual indicators for locked/unlocked states

---

## API Response Examples

### Pre-Assessment Status (Has Pre-Assessment, Not Completed)

```json
{
  "hasPreAssessment": true,
  "isCompleted": false,
  "examId": "550e8400-e29b-41d4-a716-446655440000"
}
```

### Pre-Assessment Status (No Pre-Assessment)

```json
{
  "hasPreAssessment": false,
  "isCompleted": true
}
```

### Pre-Assessment Status (Completed)

```json
{
  "hasPreAssessment": true,
  "isCompleted": true,
  "examId": "550e8400-e29b-41d4-a716-446655440000"
}
```

### Course Outline with Locks

```json
{
  "success": true,
  "data": {
    "courseId": "course-uuid",
    "title": "Introduction to Python",
    "manifest": {
      "modules": [
        {
          "title": "Module 1",
          "isLocked": true,
          "lessons": [
            {
              "title": "Lesson 1",
              "isLocked": true,
              "files": [
                {
                  "title": "File 1",
                  "path": "path/to/file",
                  "isLocked": true
                }
              ]
            }
          ]
        }
      ]
    }
  }
}
```

---

## Support

For questions or issues with this implementation:

1. Check the backend API documentation: `docs/pre-post-assessment-api.md`
2. Review the backend implementation summary: `PRE_POST_ASSESSMENT_IMPLEMENTATION_SUMMARY.md`
3. Test API endpoints using Postman/Insomnia
4. Contact the backend team for clarification

---

**Last Updated:** [Current Date]
**Backend Implementation Status:** ✅ Complete
**Frontend Implementation Status:** ⏳ Pending
