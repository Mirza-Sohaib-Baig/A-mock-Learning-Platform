# Enhanced Resume Course API

## Overview

The enhanced resume course API (`GET /learner/dashboard/resume-course`) now returns comprehensive course details for the last course the user was learning, providing all the information needed for the frontend to display a complete course overview.

## Endpoint

```
GET /learner/dashboard/resume-course
```

## Authentication

- **Required**: JWT Bearer Token
- **Roles**: learner, student, studentUpper, admin

## Enhanced Response Structure

```json
{
  "courseId": "uuid",
  "title": "JavaScript Fundamentals",
  "description": "Learn the basics of JavaScript programming language",
  "imageUrl": "https://example.com/course-images/js-fundamentals.jpg",
  "progressPercentage": 65,
  "lastAccessed": "2024-01-15T10:30:00Z",
  "instructorName": "John Doe",
  "level": "Beginner",
  "duration": 40,
  "deliveryMode": "Online",
  "language": "English",
  "githubRepoUrl": "https://github.com/example/js-fundamentals",
  "bucketUrl": "https://course-content.s3.amazonaws.com/js-fundamentals",
  "manifest": {
    "modules": [
      {
        "id": "module-1",
        "title": "Introduction",
        "lessons": [
          {
            "id": "lesson-1-1",
            "title": "What is JavaScript?",
            "type": "video",
            "duration": 15
          }
        ],
        "quizzes": [
          {
            "id": "quiz-1-1",
            "title": "JavaScript Basics Quiz"
          }
        ]
      }
    ]
  },
  "dateCreated": "2023-12-01T00:00:00Z",
  "updatedAt": "2024-01-10T15:30:00Z",
  "instructor": {
    "userId": "instructor-uuid",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@example.com",
    "profileImageUrl": "https://example.com/profiles/john-doe.jpg"
  },
  "enrollment": {
    "enrollmentId": "enrollment-uuid",
    "enrollmentDate": "2024-01-01T00:00:00Z",
    "enrollmentStatus": "enrolled",
    "completionDate": null
  },
  "progressDetails": {
    "completedLessons": 13,
    "totalLessons": 20,
    "completedQuizzes": 3,
    "totalQuizzes": 5,
    "completedAssignments": 1,
    "totalAssignments": 3,
    "lastCompletedLesson": "lesson-3-2",
    "currentModule": "module-3",
    "nextLesson": "lesson-3-3"
  },
  "recentActivity": [
    {
      "activityType": "lesson_completion",
      "description": "Completed Lesson 3-2: Functions",
      "date": "2024-01-15T10:30:00Z",
      "durationMinutes": 25
    },
    {
      "activityType": "quiz_attempt",
      "description": "Attempted Quiz 3-1: Variables and Data Types",
      "date": "2024-01-15T09:45:00Z",
      "durationMinutes": 15
    },
    {
      "activityType": "course_access",
      "description": "Accessed course",
      "date": "2024-01-15T09:30:00Z",
      "durationMinutes": 5
    }
  ]
}
```

## Response Fields

### Basic Course Information

- `courseId`: Unique course identifier
- `title`: Course title
- `description`: Course description
- `imageUrl`: Course thumbnail/banner image
- `level`: Course difficulty (Beginner, Intermediate, Advanced)
- `duration`: Course duration in hours
- `deliveryMode`: How the course is delivered (Online, Blended, etc.)
- `language`: Course language
- `dateCreated`: When the course was created
- `updatedAt`: When the course was last updated

### Progress Information

- `progressPercentage`: Overall completion percentage (0-100)
- `lastAccessed`: When the user last accessed this course
- `progressDetails`: Detailed progress breakdown
  - `completedLessons`/`totalLessons`: Lesson progress
  - `completedQuizzes`/`totalQuizzes`: Quiz progress
  - `completedAssignments`/`totalAssignments`: Assignment progress
  - `lastCompletedLesson`: ID of the last completed lesson
  - `currentModule`: Current module the user is in
  - `nextLesson`: Next lesson to take

### Instructor Information

- `instructorName`: Full instructor name (for backward compatibility)
- `instructor`: Detailed instructor object
  - `userId`: Instructor's user ID
  - `firstName`, `lastName`: Instructor's name
  - `email`: Instructor's email
  - `profileImageUrl`: Instructor's profile picture

### Enrollment Details

- `enrollment`: Enrollment information
  - `enrollmentId`: Unique enrollment ID
  - `enrollmentDate`: When the user enrolled
  - `enrollmentStatus`: Current enrollment status
  - `completionDate`: When completed (if applicable)

### Content & Resources

- `githubRepoUrl`: Link to course GitHub repository
- `bucketUrl`: Course content storage URL
- `manifest`: Complete course structure (modules, lessons, quizzes, etc.)

### Recent Activity

- `recentActivity`: Array of last 10 activities in this course
  - `activityType`: Type of activity performed
  - `description`: Human-readable description
  - `date`: When the activity occurred
  - `durationMinutes`: Time spent on the activity

## Example Usage

### Frontend Implementation

```javascript
// Fetch resume course data
const response = await fetch('/learner/dashboard/resume-course', {
  headers: {
    Authorization: `Bearer ${userToken}`,
    'Content-Type': 'application/json',
  },
});

if (response.ok) {
  const courseData = await response.json();

  // Display course information
  document.getElementById('courseTitle').textContent = courseData.title;
  document.getElementById('progressBar').style.width =
    `${courseData.progressPercentage}%`;

  // Show instructor info
  document.getElementById('instructorName').textContent =
    `${courseData.instructor.firstName} ${courseData.instructor.lastName}`;

  // Display progress details
  document.getElementById('lessonsProgress').textContent =
    `${courseData.progressDetails.completedLessons}/${courseData.progressDetails.totalLessons} lessons completed`;

  // Show recent activity
  const activityList = document.getElementById('recentActivity');
  courseData.recentActivity.forEach((activity) => {
    const activityItem = document.createElement('li');
    activityItem.textContent = `${activity.description} - ${activity.durationMinutes} min`;
    activityList.appendChild(activityItem);
  });
} else if (response.status === 204) {
  // No current course found
  console.log('No course currently being studied');
}
```

### React Component Example

```jsx
import React, { useEffect, useState } from 'react';

const ResumeCourse = () => {
  const [courseData, setCourseData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResumeCourse = async () => {
      try {
        const response = await fetch('/learner/dashboard/resume-course', {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          const data = await response.json();
          setCourseData(data);
        } else if (response.status === 204) {
          setCourseData(null); // No current course
        }
      } catch (error) {
        console.error('Error fetching resume course:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchResumeCourse();
  }, []);

  if (loading) return <div>Loading...</div>;
  if (!courseData) return <div>No course currently being studied</div>;

  return (
    <div className="resume-course-card">
      <div className="course-header">
        <img src={courseData.imageUrl} alt={courseData.title} />
        <div className="course-info">
          <h3>{courseData.title}</h3>
          <p>{courseData.description}</p>
          <div className="instructor">
            <img src={courseData.instructor.profileImageUrl} alt="Instructor" />
            <span>
              {courseData.instructor.firstName} {courseData.instructor.lastName}
            </span>
          </div>
        </div>
      </div>

      <div className="progress-section">
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ width: `${courseData.progressPercentage}%` }}
          ></div>
        </div>
        <p>{courseData.progressPercentage}% Complete</p>

        <div className="progress-details">
          <span>
            {courseData.progressDetails.completedLessons}/
            {courseData.progressDetails.totalLessons} Lessons
          </span>
          <span>
            {courseData.progressDetails.completedQuizzes}/
            {courseData.progressDetails.totalQuizzes} Quizzes
          </span>
          <span>
            {courseData.progressDetails.completedAssignments}/
            {courseData.progressDetails.totalAssignments} Assignments
          </span>
        </div>
      </div>

      <div className="recent-activity">
        <h4>Recent Activity</h4>
        <ul>
          {courseData.recentActivity.slice(0, 3).map((activity, index) => (
            <li key={index}>
              <span className="activity-type">{activity.activityType}</span>
              <span className="activity-description">
                {activity.description}
              </span>
              <span className="activity-time">
                {activity.durationMinutes} min
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="course-actions">
        <button className="continue-btn">Continue Learning</button>
        <button className="view-course-btn">View Full Course</button>
      </div>
    </div>
  );
};

export default ResumeCourse;
```

## Error Responses

### 401 Unauthorized

```json
{
  "statusCode": 401,
  "message": "Unauthorized",
  "error": "Unauthorized"
}
```

### 204 No Content

Returned when the user has no current course being studied (no enrolled courses or no progress data).

### 500 Internal Server Error

```json
{
  "statusCode": 500,
  "message": "Something went wrong. Please try again.",
  "error": "Internal Server Error"
}
```

## Implementation Notes

1. **Last Accessed Logic**: The API returns the most recently accessed course that is still in "enrolled" status (not completed).

2. **Progress Calculation**: Progress percentage is calculated based on completed lessons, quizzes, and assignments relative to the total available in the course manifest.

3. **Recent Activity**: Limited to the last 10 activities for performance. Activities are ordered by date (most recent first).

4. **Manifest Integration**: The course manifest is used to calculate total lessons, quizzes, and assignments if available.

5. **Fallback Values**: All optional fields have proper fallback values to prevent frontend errors.

6. **Performance**: The API uses efficient queries with proper joins to minimize database calls.

## Testing

```bash
# Test with your actual JWT token
curl 'http://localhost:4000/api/learner/dashboard/resume-course' \
  -H 'Authorization: Bearer YOUR_JWT_TOKEN_HERE' \
  -H 'Accept: application/json'
```

This enhanced API now provides all the comprehensive course details needed for a rich frontend experience!

