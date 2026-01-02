# Assignment Marks API Documentation

This document provides comprehensive API specifications for creating assignments with marks, submitting assignments, retrieving submissions, and grading them.

## Table of Contents

1. [Assignment Structure with Marks](#assignment-structure-with-marks)
2. [Creating/Updating Assignments](#creatingupdating-assignments)
3. [Getting Assignment Details](#getting-assignment-details)
4. [Submitting Assignments](#submitting-assignments)
5. [Getting Assignment Submissions](#getting-assignment-submissions)
6. [Grading Assignments](#grading-assignments)

---

## Assignment Structure with Marks

### Assignment JSON File Structure

When creating or updating an assignment, the assignment JSON file must follow this structure:

```json
{
  "content": {
    "type": "assignment",
    "title": "JavaScript Fundamentals Assignment",
    "description": "Complete the following requirements to demonstrate your understanding of JavaScript basics.",
    "totalMarks": 100,
    "requirements": [
      {
        "id": "req1",
        "type": "file",
        "title": "Submit Your Code",
        "description": "Upload your JavaScript solution file",
        "marks": 50,
        "fileTypes": [".js", ".jsx"],
        "maxFileSize": 5,
        "required": true
      },
      {
        "id": "req2",
        "type": "link",
        "title": "GitHub Repository",
        "description": "Provide a link to your GitHub repository",
        "marks": 30,
        "required": true
      },
      {
        "id": "req3",
        "type": "text",
        "title": "Explanation",
        "description": "Explain your approach in 200-300 words",
        "marks": 20,
        "maxLength": 1000,
        "required": true
      }
    ],
    "settings": {
      "dueDate": "2025-02-15T23:59:59Z",
      "maxAttempts": 1,
      "allowLateSubmission": false,
      "submissionInstructions": "Please ensure all requirements are completed before submitting."
    }
  }
}
```

### Key Points:

- **`totalMarks`**: Required field at the assignment level. Must be a positive number (0 is allowed).
- **`requirements[].marks`**: Required field for each requirement. Must be a positive number (0 is allowed).
- **Validation Rule**: The sum of all requirement marks must equal `totalMarks`. The backend will validate this when the course manifest is updated.

---

## Creating/Updating Assignments

### Endpoint: `PUT /api/courses/:courseId`

This endpoint updates the course manifest, which includes assignment files. Assignment JSON files are stored separately in the course bucket and referenced by path in the manifest.

#### Request

**URL**: `PUT /api/courses/{courseId}`

**Headers**:
```
Authorization: Bearer {jwt_token}
Content-Type: application/json
```

**Request Body**:
```json
{
  "manifest": {
    "title": "Introduction to JavaScript",
    "modules": [
      {
        "slug": "module-1",
        "order": 1,
        "title": "Module 1: JavaScript Basics",
        "lessons": [
          {
            "slug": "lesson-1",
            "order": 1,
            "title": "Lesson 1: Variables and Functions",
            "files": [
              {
                "path": "module-1/lesson-1/assignment-1.json",
                "type": "assignment",
                "order": 1,
                "title": "JavaScript Fundamentals Assignment"
              }
            ],
            "isLocked": false
          }
        ],
        "isLocked": false
      }
    ]
  }
}
```

#### Creating the Assignment JSON File

After updating the manifest, you need to upload the assignment JSON file to the course bucket. The assignment file should be stored at the path specified in the manifest (e.g., `module-1/lesson-1/assignment-1.json`).

**Assignment JSON File Content** (upload this file separately):
```json
{
  "content": {
    "type": "assignment",
    "title": "JavaScript Fundamentals Assignment",
    "description": "Complete the following requirements to demonstrate your understanding of JavaScript basics.",
    "totalMarks": 100,
    "requirements": [
      {
        "id": "req1756988627250",
        "type": "file",
        "title": "Submit Your Code",
        "description": "Upload your JavaScript solution file",
        "marks": 50,
        "fileTypes": [".js", ".jsx"],
        "maxFileSize": 5,
        "required": true
      },
      {
        "id": "req1756989781000",
        "type": "link",
        "title": "GitHub Repository",
        "description": "Provide a link to your GitHub repository",
        "marks": 30,
        "required": true
      },
      {
        "id": "req1756989782000",
        "type": "text",
        "title": "Explanation",
        "description": "Explain your approach in 200-300 words",
        "marks": 20,
        "maxLength": 1000,
        "required": true
      }
    ],
    "settings": {
      "dueDate": "2025-02-15T23:59:59Z",
      "maxAttempts": 1,
      "allowLateSubmission": false,
      "submissionInstructions": "Please ensure all requirements are completed before submitting."
    }
  }
}
```

#### Validation

When you update the course manifest with assignment files, the backend will:

1. Find all files with `type: "assignment"` in the manifest
2. Fetch each assignment JSON file from storage
3. Validate that:
   - `totalMarks` exists and is a positive number
   - Each requirement has a `marks` field
   - The sum of requirement marks equals `totalMarks`

#### Response

**Success (200 OK)**:
```json
{
  "courseId": "457dff19-a62a-47b5-8b80-625dceccdc86",
  "title": "Introduction to JavaScript",
  "manifest": {
    "title": "Introduction to JavaScript",
    "modules": [...]
  },
  ...
}
```

**Validation Error (400 Bad Request)**:
```json
{
  "statusCode": 400,
  "message": "Assignment validation failed for module-1/lesson-1/assignment-1: Assignment marks validation failed: Sum of requirement marks (80) does not equal totalMarks (100)",
  "error": "Bad Request"
}
```

**Other Validation Errors**:
- Missing `totalMarks`: `"Assignment is missing required 'totalMarks' field"`
- Missing requirement marks: `"Requirement 'req1' is missing required 'marks' field"`
- Invalid marks type: `"Requirement 'req1' marks must be a number"`

---

## Getting Assignment Details

### Endpoint: `GET /api/assignments/:courseId/assignments/:assignmentPath`

Retrieves assignment details including marks, requirements, and user submission history.

#### Request

**URL**: `GET /api/assignments/{courseId}/assignments/{assignmentPath}`

**Example**: `GET /api/assignments/457dff19-a62a-47b5-8b80-625dceccdc86/assignments/module-1/lesson-1/assignment-1`

**Headers**:
```
Authorization: Bearer {jwt_token}
```

#### Response

**Success (200 OK)**:
```json
{
  "courseId": "457dff19-a62a-47b5-8b80-625dceccdc86",
  "assignmentPath": "module-1/lesson-1/assignment-1",
  "assignment": {
    "type": "assignment",
    "title": "JavaScript Fundamentals Assignment",
    "description": "Complete the following requirements...",
    "totalMarks": 100,
    "requirements": [
      {
        "id": "req1756988627250",
        "type": "file",
        "title": "Submit Your Code",
        "description": "Upload your JavaScript solution file",
        "marks": 50,
        "fileTypes": [".js", ".jsx"],
        "maxFileSize": 5,
        "required": true
      },
      {
        "id": "req1756989781000",
        "type": "link",
        "title": "GitHub Repository",
        "description": "Provide a link to your GitHub repository",
        "marks": 30,
        "required": true
      },
      {
        "id": "req1756989782000",
        "type": "text",
        "title": "Explanation",
        "description": "Explain your approach in 200-300 words",
        "marks": 20,
        "maxLength": 1000,
        "required": true
      }
    ],
    "settings": {
      "dueDate": "2025-02-15T23:59:59Z",
      "maxAttempts": 1,
      "allowLateSubmission": false,
      "submissionInstructions": "Please ensure all requirements are completed before submitting."
    }
  },
  "userSubmissions": [
    {
      "assignmentInstanceId": "uuid-here",
      "courseId": "457dff19-a62a-47b5-8b80-625dceccdc86",
      "assignmentPath": "module-1/lesson-1/assignment-1",
      "status": "submitted",
      "submittedAt": "2025-01-20T10:30:00Z",
      "submissionContext": {
        "attemptNumber": 1,
        "maxAttempts": 1,
        "isLate": false,
        "timeRemaining": 0
      },
      "requirementResults": [
        {
          "requirementId": "req1756988627250",
          "type": "file",
          "result": "success",
          "message": "File uploaded successfully",
          "details": {
            "fileName": "solution.js",
            "fileSize": 1024,
            "uploadUrl": "https://storage.example.com/files/uuid.js"
          }
        },
        {
          "requirementId": "req1756989781000",
          "type": "link",
          "result": "success",
          "message": "Link submitted successfully",
          "details": {
            "url": "https://github.com/user/repo"
          }
        },
        {
          "requirementId": "req1756989782000",
          "type": "text",
          "result": "success",
          "message": "Text submitted successfully",
          "details": {
            "textContent": "My approach was to..."
          }
        }
      ],
      "grading": {
        "score": 85,
        "feedback": "Good work! Consider improving...",
        "gradedAt": "2025-01-21T14:30:00Z",
        "gradedBy": "instructor-uuid"
      }
    }
  ],
  "submissionStats": {
    "totalSubmissions": 1,
    "submittedCount": 1,
    "gradedCount": 1,
    "maxAttempts": 1,
    "remainingAttempts": 0,
    "canSubmit": false,
    "isLate": false
  }
}
```

---

## Submitting Assignments

### Endpoint: `POST /api/assignments/:courseId/assignments/:assignmentPath/submit`

Submit an assignment with files, links, text, or code submissions.

> **Important**: The endpoint is `/api/assignments/...` NOT `/api/courses/.../assignments/...`

#### Request

**URL**: `POST /api/assignments/{courseId}/assignments/{assignmentPath}/submit`

**Example**: `POST /api/assignments/457dff19-a62a-47b5-8b80-625dceccdc86/assignments/module-1/lesson-1/assignment-1/submit`

**Note**: The path structure is `/api/assignments/{courseId}/assignments/{assignmentPath}/submit` - notice it's `/assignments/` at the start, not `/courses/`.

**Headers**:
```
Authorization: Bearer {jwt_token}
Content-Type: multipart/form-data
```

**Form Data**:

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `courseId` | string (UUID) | Yes | Course ID |
| `assignmentPath` | string | Yes | Assignment path (without .json extension) |
| `requirementSubmissions` | string (JSON) | Yes | JSON string of requirement submissions |
| `metadata` | string (JSON) | No | Optional submission metadata |
| `files` | File[] | Conditional | Files for file requirements |
| `zipFiles` | File[] | Conditional | ZIP files for code/zip requirements |

**requirementSubmissions JSON Structure**:
```json
[
  {
    "requirementId": "req1756988627250",
    "type": "file",
    "fileName": "solution.js",
    "description": "My JavaScript solution"
  },
  {
    "requirementId": "req1756989781000",
    "type": "link",
    "url": "https://github.com/user/repo",
    "description": "GitHub repository link"
  },
  {
    "requirementId": "req1756989782000",
    "type": "text",
    "textContent": "My approach was to first understand the problem...",
    "description": "Explanation of my approach"
  }
]
```

**metadata JSON Structure** (optional):
```json
{
  "submissionNotes": "Additional notes about the submission",
  "timeSpent": 120
}
```

#### Example cURL Request

**Correct Endpoint** (note: `/api/assignments/` not `/api/courses/`):
```bash
curl -X POST \
  'http://localhost:4000/api/assignments/457dff19-a62a-47b5-8b80-625dceccdc86/assignments/module-1/lesson-1/assignment-1/submit' \
  -H 'Authorization: Bearer {jwt_token}' \
  -F 'courseId=457dff19-a62a-47b5-8b80-625dceccdc86' \
  -F 'assignmentPath=module-1/lesson-1/assignment-1' \
  -F 'requirementSubmissions=[{"requirementId":"req1756988627250","type":"file","fileName":"solution.js"},{"requirementId":"req1756989781000","type":"link","url":"https://github.com/user/repo"},{"requirementId":"req1756989782000","type":"text","textContent":"My explanation..."}]' \
  -F 'metadata={"submissionNotes":"Completed all requirements","timeSpent":120}' \
  -F 'files=@/path/to/solution.js'
```

#### Response

**Success (200 OK)**:
```json
{
  "assignmentInstanceId": "uuid-here",
  "courseId": "457dff19-a62a-47b5-8b80-625dceccdc86",
  "assignmentPath": "module-1/lesson-1/assignment-1",
  "status": "submitted",
  "submittedAt": "2025-01-20T10:30:00Z",
  "submissionContext": {
    "attemptNumber": 1,
    "maxAttempts": 1,
    "isLate": false,
    "timeRemaining": 0
  },
  "requirementResults": [
    {
      "requirementId": "req1756988627250",
      "type": "file",
      "result": "success",
      "message": "File uploaded successfully",
      "details": {
        "fileName": "solution.js",
        "fileSize": 1024,
        "uploadUrl": "https://storage.example.com/files/uuid.js"
      }
    },
    {
      "requirementId": "req1756989781000",
      "type": "link",
      "result": "success",
      "message": "Link submitted successfully",
      "details": {
        "url": "https://github.com/user/repo"
      }
    },
    {
      "requirementId": "req1756989782000",
      "type": "text",
      "result": "success",
      "message": "Text submitted successfully",
      "details": {
        "textContent": "My explanation..."
      }
    }
  ]
}
```

**Error Responses**:

- **400 Bad Request**: Invalid submission data, missing requirements, file size exceeded, etc.
- **404 Not Found**: Assignment not found
- **401 Unauthorized**: User not authenticated

---

## Getting Assignment Submissions

### Endpoint: `GET /api/assignments/:courseId/assignments/:assignmentPath/submissions`

Get all submissions made by the current user for a specific assignment.

#### Request

**URL**: `GET /api/assignments/{courseId}/assignments/{assignmentPath}/submissions`

**Example**: `GET /api/assignments/457dff19-a62a-47b5-8b80-625dceccdc86/assignments/module-1/lesson-1/assignment-1/submissions`

**Headers**:
```
Authorization: Bearer {jwt_token}
```

#### Response

**Success (200 OK)**:
```json
[
  {
    "assignmentInstanceId": "uuid-here",
    "courseId": "457dff19-a62a-47b5-8b80-625dceccdc86",
    "assignmentPath": "module-1/lesson-1/assignment-1",
    "status": "graded",
    "submittedAt": "2025-01-20T10:30:00Z",
    "submissionContext": {
      "attemptNumber": 1,
      "maxAttempts": 1,
      "isLate": false,
      "timeRemaining": 0
    },
    "requirementResults": [
      {
        "requirementId": "req1756988627250",
        "type": "file",
        "result": "success",
        "message": "File uploaded successfully",
        "details": {
          "fileName": "solution.js",
          "fileSize": 1024,
          "uploadUrl": "https://storage.example.com/files/uuid.js"
        }
      }
    ],
    "grading": {
      "score": 85,
      "feedback": "Good work! Consider improving...",
      "gradedAt": "2025-01-21T14:30:00Z",
      "gradedBy": "instructor-uuid"
    }
  }
]
```

---

## Viewing All Submissions (Instructors/Admins)

### Endpoint: `GET /api/assignments/submissions`

Get all assignment submissions with filtering and pagination. Instructors see submissions from courses they're assigned to, admins see all submissions.

#### Request

**URL**: `GET /api/assignments/submissions`

**Query Parameters**:

| Parameter | Type | Required | Description | Example |
|-----------|------|----------|-------------|---------|
| `page` | number | No | Page number (default: 1) | `1` |
| `limit` | number | No | Items per page (default: 10) | `10` |
| `learnerId` | string (UUID) | No | Filter by learner user ID | `123e4567-e89b-12d3-a456-426614174000` |
| `courseId` | string (UUID) | No | Filter by course ID | `123e4567-e89b-12d3-a456-426614174001` |
| `status` | string | No | Filter by status (`graded`, `pending`) | `pending` |
| `search` | string | No | Search by learner name or course name | `John Doe` |

**Headers**:
```
Authorization: Bearer {jwt_token}
```

**Permissions Required**: `assessment.assignment.view`

#### Response

**Success (200 OK)**:
```json
{
  "items": [
    {
      "instanceId": "550e8400-e29b-41d4-a716-446655440000",
      "learnerName": "John Doe",
      "learnerId": "123e4567-e89b-12d3-a456-426614174000",
      "courseName": "Introduction to JavaScript",
      "courseId": "457dff19-a62a-47b5-8b80-625dceccdc86",
      "assignmentPath": "module-1/lesson-1/assignment-1",
      "assignmentTitle": "JavaScript Fundamentals Assignment",
      "submittedAt": "2025-01-20T10:30:00Z",
      "grade": "85/100 (85.0%)",
      "status": "Graded",
      "totalMarks": 100
    }
  ],
  "total": 25,
  "page": 1,
  "limit": 10,
  "totalPages": 3
}
```

---

## Viewing Submission Details

### Endpoint: `GET /api/assignments/submissions/:instanceId`

Get detailed view of a submission including all requirement submissions. For file requirements, includes download URLs. For text requirements, includes the text content. For link requirements, includes the URL.

#### Request

**URL**: `GET /api/assignments/submissions/{instanceId}`

**Example**: `GET /api/assignments/submissions/550e8400-e29b-41d4-a716-446655440000`

**Headers**:
```
Authorization: Bearer {jwt_token}
```

**Permissions Required**: `assessment.assignment.view`

#### Response

**Success (200 OK)**:
```json
{
  "instanceId": "550e8400-e29b-41d4-a716-446655440000",
  "learner": {
    "userId": "123e4567-e89b-12d3-a456-426614174000",
    "fullName": "John Doe",
    "email": "john.doe@example.com"
  },
  "assignment": {
    "assignmentPath": "module-1/lesson-1/assignment-1",
    "title": "JavaScript Fundamentals Assignment",
    "description": "Complete the following requirements...",
    "totalMarks": 100,
    "dueDate": "2025-02-15T23:59:59Z",
    "maxAttempts": 1
  },
  "submission": {
    "attemptNumber": 1,
    "submittedAt": "2025-01-20T10:30:00Z",
    "gradedAt": "2025-01-21T14:30:00Z",
    "score": 85,
    "percentage": 85,
    "status": "graded",
    "metadata": {
      "submissionNotes": "Completed all requirements"
    }
  },
  "requirements": [
    {
      "id": "req1756988627250",
      "type": "file",
      "title": "Submit Your Code",
      "description": "Upload your JavaScript solution file",
      "maxMarks": 50,
      "awardedMarks": 45,
      "required": true,
      "userSubmission": {
        "type": "file",
        "fileName": "solution.js",
        "fileSize": 1024,
        "downloadUrl": "/api/attachments/attachment-id/download"
      },
      "feedback": "Good code structure, but missing error handling."
    },
    {
      "id": "req1756989781000",
      "type": "link",
      "title": "GitHub Repository",
      "description": "Provide a link to your GitHub repository",
      "maxMarks": 30,
      "awardedMarks": 30,
      "required": true,
      "userSubmission": {
        "type": "link",
        "url": "https://github.com/user/repo",
        "description": "GitHub repository link"
      },
      "feedback": "Repository link works correctly. Full marks."
    },
    {
      "id": "req1756989782000",
      "type": "text",
      "title": "Explanation",
      "description": "Explain your approach in 200-300 words",
      "maxMarks": 20,
      "awardedMarks": 18,
      "required": true,
      "userSubmission": {
        "type": "text",
        "textContent": "My approach was to first understand the problem..."
      },
      "feedback": "Good explanation but could be more detailed."
    }
  ],
  "overallFeedback": "Overall good submission. The code works well but could benefit from better error handling.",
  "gradedBy": "instructor-uuid"
}
```

**Note**: For file requirements, use the `downloadUrl` to provide a download button in the frontend. The URL format is `/api/attachments/{attachmentId}/download`.

---

## Grading Assignments

### Endpoint: `POST /api/assignments/submissions/:instanceId/grade`

Grade an assignment submission by providing marks for each requirement. The system automatically calculates total score and percentage.

#### Request

**URL**: `POST /api/assignments/submissions/{instanceId}/grade`

**Example**: `POST /api/assignments/submissions/550e8400-e29b-41d4-a716-446655440000/grade`

**Headers**:
```
Authorization: Bearer {jwt_token}
Content-Type: application/json
```

**Permissions Required**: `assessment.assignment.grade`

**Request Body**:
```json
{
  "requirementGrades": [
    {
      "requirementId": "req1756988627250",
      "awardedMarks": 45,
      "feedback": "Good code structure, but missing error handling. -5 marks"
    },
    {
      "requirementId": "req1756989781000",
      "awardedMarks": 30,
      "feedback": "Repository link works correctly. Full marks."
    },
    {
      "requirementId": "req1756989782000",
      "awardedMarks": 18,
      "feedback": "Good explanation but could be more detailed. -2 marks"
    }
  ],
  "overallFeedback": "Overall good submission. The code works well but could benefit from better error handling and more detailed explanations."
}
```

**Request Body Schema**:

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `requirementGrades` | Array | Yes | Array of grades for each requirement |
| `requirementGrades[].requirementId` | string | Yes | ID of the requirement |
| `requirementGrades[].awardedMarks` | number | Yes | Marks awarded (0 to requirement's max marks) |
| `requirementGrades[].feedback` | string | No | Feedback for this requirement |
| `overallFeedback` | string | No | Overall feedback for the submission |

#### Response

**Success (200 OK)**:
```json
{
  "instanceId": "550e8400-e29b-41d4-a716-446655440000",
  "score": 93,
  "percentage": 93,
  "status": "graded",
  "gradedAt": "2025-01-21T14:30:00Z",
  "overallFeedback": "Overall good submission. The code works well but could benefit from better error handling and more detailed explanations.",
  "requirementGrades": [
    {
      "requirementId": "req1756988627250",
      "maxMarks": 50,
      "awardedMarks": 45,
      "feedback": "Good code structure, but missing error handling. -5 marks"
    },
    {
      "requirementId": "req1756989781000",
      "maxMarks": 30,
      "awardedMarks": 30,
      "feedback": "Repository link works correctly. Full marks."
    },
    {
      "requirementId": "req1756989782000",
      "maxMarks": 20,
      "awardedMarks": 18,
      "feedback": "Good explanation but could be more detailed. -2 marks"
    }
  ]
}
```

**Error Responses**:

- **400 Bad Request**: Invalid grades (e.g., awardedMarks exceeds max marks for requirement, missing required requirement grades)
- **404 Not Found**: Submission not found
- **401 Unauthorized**: User not authenticated
- **403 Forbidden**: User doesn't have permission to grade this submission

---

## Summary of Marks Flow

1. **Creating Assignment**: 
   - Set `totalMarks` at assignment level
   - Set `marks` for each requirement
   - Ensure sum of requirement marks = `totalMarks`

2. **Submitting Assignment**:
   - Submit files/links/text for each requirement
   - Submission is stored with status "submitted"

3. **Grading Assignment**:
   - Award marks for each requirement (`awardedMarks`)
   - Provide feedback per requirement and overall
   - Total score is sum of `awardedMarks` from all requirements
   - Percentage = (total score / totalMarks) * 100

4. **Viewing Results**:
   - Students can see their grades, marks per requirement, and feedback
   - Instructors can see all submissions and grades

---

## Quick Reference

### Creating an Assignment with Marks

1. **Update Course Manifest** (PUT `/api/courses/:courseId`):
   ```json
   {
     "manifest": {
       "modules": [{
         "lessons": [{
           "files": [{
             "type": "assignment",
             "path": "module-1/lesson-1/assignment-1.json",
             "title": "Assignment 1"
           }]
         }]
       }]
     }
   }
   ```

2. **Upload Assignment JSON File** (separate file upload):
   ```json
   {
     "content": {
       "type": "assignment",
       "totalMarks": 100,
       "requirements": [
         {
           "id": "req1",
           "type": "file",
           "marks": 50
         },
         {
           "id": "req2",
           "type": "link",
           "marks": 50
         }
       ]
     }
   }
   ```

### Submitting an Assignment

**Endpoint**: `POST /api/assignments/:courseId/assignments/:assignmentPath/submit`

> **⚠️ Important**: The endpoint starts with `/api/assignments/` NOT `/api/courses/.../assignments/`

**Form Data**:
- `courseId`: UUID
- `assignmentPath`: string (without .json)
- `requirementSubmissions`: JSON string array
- `files`: File[] (for file requirements)
- `metadata`: JSON string (optional)

**requirementSubmissions Example**:
```json
[
  {
    "requirementId": "req1",
    "type": "file",
    "fileName": "solution.js"
  },
  {
    "requirementId": "req2",
    "type": "link",
    "url": "https://github.com/user/repo"
  }
]
```

### Getting Assignment Details

**Endpoint**: `GET /api/assignments/:courseId/assignments/:assignmentPath`

Returns assignment content with marks, requirements, and user submission history.

### Getting Submissions

**Endpoint**: `GET /api/assignments/:courseId/assignments/:assignmentPath/submissions`

Returns all submissions made by the current user for the assignment.

---

## Learner Endpoints

### Get My Assignment Submissions

**Endpoint**: `GET /api/assignments/my-submissions`

Get all assignment submissions made by the current learner with filtering and pagination.

#### Request

**URL**: `GET /api/assignments/my-submissions`

**Query Parameters**:

| Parameter | Type | Required | Description | Example |
|-----------|------|----------|-------------|---------|
| `page` | number | No | Page number (default: 1) | `1` |
| `limit` | number | No | Items per page (default: 10) | `10` |
| `courseId` | string (UUID) | No | Filter by course ID | `457dff19-a62a-47b5-8b80-625dceccdc86` |
| `status` | string | No | Filter by status (`graded`, `pending`) | `graded` |

**Headers**:
```
Authorization: Bearer {jwt_token}
```

#### Response

**Success (200 OK)**:
```json
{
  "items": [
    {
      "instanceId": "uuid-here",
      "courseName": "Introduction to JavaScript",
      "courseId": "457dff19-a62a-47b5-8b80-625dceccdc86",
      "assignmentPath": "module-1/lesson-1/assignment-1",
      "assignmentTitle": "Assignment 1",
      "submittedAt": "2025-01-20T10:30:00Z",
      "grade": "85/100 (85.0%)",
      "status": "Graded",
      "totalMarks": 100
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 10,
  "totalPages": 1
}
```

### Get My Assignment Submission Detail

**Endpoint**: `GET /api/assignments/my-submissions/:instanceId`

Get detailed information about a specific assignment submission, including requirements, submissions, marks, and feedback.

#### Request

**URL**: `GET /api/assignments/my-submissions/{instanceId}`

**Path Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `instanceId` | string (UUID) | Yes | Assignment instance ID |

**Headers**:
```
Authorization: Bearer {jwt_token}
```

#### Response

**Success (200 OK)**:
```json
{
  "instanceId": "uuid-here",
  "learner": {
    "userId": "learner-uuid",
    "fullName": "John Doe",
    "email": "learner@example.com"
  },
  "assignment": {
    "assignmentPath": "module-1/lesson-1/assignment-1",
    "title": "Assignment 1",
    "description": "Complete the following tasks",
    "totalMarks": 100,
    "dueDate": "2025-01-22T23:59:59Z",
    "maxAttempts": 1
  },
  "submission": {
    "attemptNumber": 1,
    "submittedAt": "2025-01-20T10:30:00Z",
    "gradedAt": "2025-01-21T14:30:00Z",
    "score": 85,
    "percentage": 85.0,
    "status": "graded",
    "metadata": {
      "submissionNotes": "Assignment submission"
    }
  },
  "requirements": [
    {
      "id": "req1",
      "type": "file",
      "title": "Submit your solution",
      "description": "Upload your code file",
      "maxMarks": 50,
      "awardedMarks": 45,
      "required": true,
      "userSubmission": {
        "type": "file",
        "fileName": "solution.js",
        "fileSize": 1024,
        "downloadUrl": "/attachments/attachment-uuid/download"
      },
      "feedback": "Good work! Consider improving error handling."
    },
    {
      "id": "req2",
      "type": "text",
      "title": "Explain your approach",
      "description": "Write a brief explanation",
      "maxMarks": 50,
      "awardedMarks": 40,
      "required": true,
      "userSubmission": {
        "type": "text",
        "textContent": "I used a recursive approach..."
      },
      "feedback": "Clear explanation, but could be more detailed."
    }
  ],
  "overallFeedback": "Well done! Keep up the good work.",
  "gradedBy": "instructor-uuid"
}
```

**Error Responses**:

- **403 Forbidden**: User does not own this submission
- **404 Not Found**: Submission not found
- **401 Unauthorized**: User not authenticated

---

## Notes

- **Marks Validation**: The backend validates that requirement marks sum to `totalMarks` when the course manifest is updated
- **Grading Flexibility**: `awardedMarks` can be any value from 0 to the requirement's max marks (doesn't have to be exactly the max)
- **Zero Marks**: Both `totalMarks` and requirement `marks` can be 0 (useful for practice assignments)
- **File Paths**: Assignment paths in the manifest should not include the `.json` extension (it's added automatically when fetching files)
- **File Downloads**: File requirements include a `downloadUrl` in the submission detail response. Use this URL to provide download functionality in the frontend.
- **Permissions**: 
  - Viewing submissions: Requires `assessment.assignment.view` permission
  - Grading submissions: Requires `assessment.assignment.grade` permission
  - Instructors can only view/grade submissions from courses they're assigned to
  - Admins can view/grade all submissions in their organization
  - Learners can only view their own submissions

