# AI Course Generation API Documentation

## Overview

The AI Course Generation API provides endpoints for generating and modifying course content using OpenAI's language models. This feature allows instructors to create comprehensive course outlines, learning objectives, and content structures through an interactive chat interface.

## Base URL

All endpoints are prefixed with `/api/courses`

## Authentication

All endpoints require JWT authentication. Include the JWT token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## Required Roles

- `admin`: Full access to all features
- `editor`: Can generate and modify course content

## Endpoints

### 1. Generate Course Content

**Endpoint**: `POST /api/courses/generate-content`

**Description**: Generate initial course outline and content structure based on user prompt.

**Request Body**:

```json
{
  "courseId": "string (UUID)",
  "title": "string",
  "description": "string",
  "userPrompt": "string",
  "context": "string (optional)"
}
```

**Response**:

```json
{
  "success": true,
  "data": {
    "generatedContent": {
      "outline": [
        {
          "section": "string",
          "topics": ["string"],
          "description": "string"
        }
      ],
      "learningObjectives": ["string"],
      "prerequisites": ["string"],
      "estimatedDuration": "string",
      "difficultyLevel": "beginner|intermediate|advanced"
    },
    "conversationId": "string",
    "message": "string"
  }
}
```

**Example Request**:

```json
{
  "courseId": "97c23885-731c-4357-8324-7c6070f77c9b",
  "title": "JavaScript Fundamentals",
  "description": "Learn the basics of JavaScript programming",
  "userPrompt": "Create a comprehensive course that covers variables, functions, objects, and DOM manipulation. Include practical exercises and real-world examples."
}
```

**Example Response**:

```json
{
  "success": true,
  "data": {
    "generatedContent": {
      "outline": [
        {
          "section": "Introduction to JavaScript",
          "topics": [
            "What is JavaScript",
            "Setting up your environment",
            "Basic syntax"
          ],
          "description": "Get started with JavaScript fundamentals and set up your development environment"
        },
        {
          "section": "Variables and Data Types",
          "topics": ["Declaring variables", "Primitive types", "Type coercion"],
          "description": "Learn about variables, data types, and how JavaScript handles different values"
        }
      ],
      "learningObjectives": [
        "Understand JavaScript fundamentals and syntax",
        "Master variables, data types, and operators",
        "Create and use functions effectively",
        "Work with objects and arrays",
        "Manipulate the DOM to create interactive web pages"
      ],
      "prerequisites": [
        "Basic HTML and CSS knowledge",
        "Familiarity with web browsers",
        "A code editor (VS Code recommended)"
      ],
      "estimatedDuration": "8-10 hours",
      "difficultyLevel": "beginner"
    },
    "conversationId": "conv_1234567890abcdef",
    "message": "Course content generated successfully! You can now modify it or save it to your course."
  }
}
```

### 2. Modify Course Content

**Endpoint**: `POST /api/courses/modify-content`

**Description**: Modify existing course content based on user feedback and conversation context.

**Request Body**:

```json
{
  "courseId": "string (UUID)",
  "conversationId": "string",
  "userPrompt": "string",
  "currentContent": {
    "outline": [...],
    "learningObjectives": [...],
    "prerequisites": [...],
    "estimatedDuration": "string",
    "difficultyLevel": "string"
  },
  "modificationType": "add_section|remove_section|modify_section|change_difficulty|update_objectives"
}
```

**Response**:

```json
{
  "success": true,
  "data": {
    "modifiedContent": {
      "outline": [...],
      "learningObjectives": [...],
      "prerequisites": [...],
      "estimatedDuration": "string",
      "difficultyLevel": "string"
    },
    "changes": [
      {
        "type": "string",
        "description": "string",
        "section": "string (optional)"
      }
    ],
    "message": "string"
  }
}
```

**Example Request**:

```json
{
  "courseId": "97c23885-731c-4357-8324-7c6070f77c9b",
  "conversationId": "conv_1234567890abcdef",
  "userPrompt": "Add a section about error handling and debugging",
  "currentContent": {
    "outline": [...],
    "learningObjectives": [...],
    "prerequisites": [...],
    "estimatedDuration": "8-10 hours",
    "difficultyLevel": "beginner"
  },
  "modificationType": "add_section"
}
```

**Example Response**:

```json
{
  "success": true,
  "data": {
    "modifiedContent": {
      "outline": [
        {
          "section": "Introduction to JavaScript",
          "topics": [
            "What is JavaScript",
            "Setting up your environment",
            "Basic syntax"
          ],
          "description": "Get started with JavaScript fundamentals and set up your development environment"
        },
        {
          "section": "Error Handling and Debugging",
          "topics": [
            "Try-catch blocks",
            "Console debugging",
            "Common errors",
            "Best practices"
          ],
          "description": "Learn how to handle errors gracefully and debug your JavaScript code effectively"
        }
      ],
      "learningObjectives": [
        "Understand JavaScript fundamentals and syntax",
        "Master variables, data types, and operators",
        "Create and use functions effectively",
        "Work with objects and arrays",
        "Manipulate the DOM to create interactive web pages",
        "Handle errors and debug JavaScript code"
      ],
      "prerequisites": [
        "Basic HTML and CSS knowledge",
        "Familiarity with web browsers",
        "A code editor (VS Code recommended)"
      ],
      "estimatedDuration": "10-12 hours",
      "difficultyLevel": "beginner"
    },
    "changes": [
      {
        "type": "add_section",
        "description": "Added new section 'Error Handling and Debugging' with 4 topics",
        "section": "Error Handling and Debugging"
      },
      {
        "type": "update_objectives",
        "description": "Updated learning objectives to include error handling skills"
      },
      {
        "type": "modify_section",
        "description": "Updated estimated duration from 8-10 hours to 10-12 hours"
      }
    ],
    "message": "Course content modified successfully! 3 changes were made."
  }
}
```

### 3. Get Conversation

**Endpoint**: `GET /api/courses/conversation/{conversationId}`

**Description**: Retrieve conversation history and current content for a specific conversation.

### 4. Get User Course Conversations

**Endpoint**: `GET /api/courses/{courseId}/conversations`

**Description**: Retrieve all chat conversations between a user and AI for a specific course. This endpoint returns all conversation history for the authenticated user in the specified course.

**Response**:

```json
{
  "success": true,
  "data": {
    "conversationId": "string",
    "courseId": "string",
    "messages": [
      {
        "role": "user|assistant",
        "content": "string",
        "timestamp": "string (ISO 8601)",
        "contentSnapshot": "object (optional)"
      }
    ],
    "currentContent": {
      "outline": [...],
      "learningObjectives": [...],
      "prerequisites": [...],
      "estimatedDuration": "string",
      "difficultyLevel": "string"
    }
  }
}
```

**Example Response**:

```json
{
  "success": true,
  "data": {
    "conversationId": "conv_1234567890abcdef",
    "courseId": "97c23885-731c-4357-8324-7c6070f77c9b",
    "messages": [
      {
        "role": "user",
        "content": "Create a comprehensive course that covers variables, functions, objects, and DOM manipulation",
        "timestamp": "2024-01-15T10:30:00Z"
      },
      {
        "role": "assistant",
        "content": "I've created a comprehensive JavaScript course outline...",
        "timestamp": "2024-01-15T10:31:15Z",
        "contentSnapshot": {
          "outline": [...],
          "learningObjectives": [...],
          "prerequisites": [...],
          "estimatedDuration": "8-10 hours",
          "difficultyLevel": "beginner"
        }
      },
      {
        "role": "user",
        "content": "Add a section about error handling and debugging",
        "timestamp": "2024-01-15T10:35:00Z"
      },
      {
        "role": "assistant",
        "content": "I've added a comprehensive section on error handling...",
        "timestamp": "2024-01-15T10:36:20Z",
        "contentSnapshot": {
          "outline": [...],
          "learningObjectives": [...],
          "prerequisites": [...],
          "estimatedDuration": "10-12 hours",
          "difficultyLevel": "beginner"
        }
      }
    ],
    "currentContent": {
      "outline": [...],
      "learningObjectives": [...],
      "prerequisites": [...],
      "estimatedDuration": "10-12 hours",
      "difficultyLevel": "beginner"
    }
  }
}
```

**Response**:

```json
{
  "success": true,
  "data": {
    "courseId": "string",
    "conversations": [
      {
        "conversationId": "string",
        "isActive": true,
        "createdAt": "2024-01-15T10:30:00Z",
        "updatedAt": "2024-01-15T10:45:00Z",
        "messageCount": 6,
        "lastMessage": {
          "role": "assistant",
          "content": "I've successfully updated the course content...",
          "timestamp": "2024-01-15T10:45:00Z"
        },
        "messages": [
          {
            "role": "user",
            "content": "Create a JavaScript course",
            "timestamp": "2024-01-15T10:30:00Z"
          },
          {
            "role": "assistant",
            "content": "I've created a comprehensive JavaScript course...",
            "timestamp": "2024-01-15T10:31:15Z",
            "contentSnapshot": {
              "outline": [...],
              "learningObjectives": [...],
              "prerequisites": [...],
              "estimatedDuration": "8-10 hours",
              "difficultyLevel": "beginner"
            }
          }
        ]
      }
    ],
    "totalConversations": 1
  }
}
```

**Example Usage**:

```bash
curl -X GET "https://your-api.com/api/courses/97c23885-731c-4357-8324-7c6070f77c9b/conversations" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json"
```

**Features**:

- Returns all conversations for the authenticated user in the specified course
- Includes complete message history for each conversation
- Shows conversation metadata (creation date, update date, message count)
- Provides last message preview for quick overview
- Orders conversations by most recently updated first
- Requires Admin or Editor role

### 5. Save Course Content

**Endpoint**: `POST /api/courses/{courseId}/save-content`

**Description**: Save the final generated/modified course content to the course.

**Request Body**:

```json
{
  "content": {
    "outline": [...],
    "learningObjectives": [...],
    "prerequisites": [...],
    "estimatedDuration": "string",
    "difficultyLevel": "string"
  },
  "conversationId": "string"
}
```

**Response**:

```json
{
  "success": true,
  "data": {
    "courseId": "string",
    "message": "string",
    "savedAt": "string (ISO 8601)"
  }
}
```

**Example Request**:

```json
{
  "content": {
    "outline": [...],
    "learningObjectives": [...],
    "prerequisites": [...],
    "estimatedDuration": "10-12 hours",
    "difficultyLevel": "beginner"
  },
  "conversationId": "conv_1234567890abcdef"
}
```

**Example Response**:

```json
{
  "success": true,
  "data": {
    "courseId": "97c23885-731c-4357-8324-7c6070f77c9b",
    "message": "Course content saved successfully!",
    "savedAt": "2024-01-15T10:45:00Z"
  }
}
```

## Error Responses

### Common Error Codes

**400 Bad Request**:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": {
      "field": "error description"
    }
  }
}
```

**401 Unauthorized**:

```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  }
}
```

**403 Forbidden**:

```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "You do not have permission to modify this course"
  }
}
```

**404 Not Found**:

```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Course or conversation not found"
  }
}
```

**429 Too Many Requests**:

```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Rate limit exceeded. Please try again later."
  }
}
```

**500 Internal Server Error**:

```json
{
  "success": false,
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "Failed to generate course content. Please try again later."
  }
}
```

## Rate Limiting

- **Generate Content**: 10 requests per minute per user
- **Modify Content**: 20 requests per minute per user
- **Get Conversation**: 60 requests per minute per user
- **Save Content**: 5 requests per minute per user

## Usage Guidelines

### Best Practices

1. **Clear Prompts**: Provide specific, detailed prompts for better results
2. **Iterative Refinement**: Use the modify endpoint to refine content step by step
3. **Context Preservation**: The system maintains conversation context automatically
4. **Content Validation**: Always review generated content before saving

### Prompt Examples

**Good Prompts**:

- "Create a beginner-friendly course on React hooks with practical examples"
- "Add a section about state management using Redux Toolkit"
- "Make the course more advanced and include TypeScript"

**Poor Prompts**:

- "Make it better" (too vague)
- "Fix everything" (not specific)
- "Add more content" (unclear what to add)

### Content Structure

The generated content follows this structure:

```json
{
  "outline": [
    {
      "section": "Section Title",
      "topics": ["Topic 1", "Topic 2", "Topic 3"],
      "description": "Brief description of what this section covers"
    }
  ],
  "learningObjectives": [
    "Specific, measurable learning objective 1",
    "Specific, measurable learning objective 2"
  ],
  "prerequisites": [
    "Required knowledge or skills",
    "Required tools or software"
  ],
  "estimatedDuration": "X hours or X-Y hours",
  "difficultyLevel": "beginner|intermediate|advanced"
}
```

## Integration Examples

### Frontend Implementation

```javascript
// Generate initial content
const generateContent = async (courseData) => {
  const response = await fetch('/api/courses/generate-content', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(courseData),
  });

  const result = await response.json();
  return result.data;
};

// Modify content
const modifyContent = async (modificationData) => {
  const response = await fetch('/api/courses/modify-content', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(modificationData),
  });

  const result = await response.json();
  return result.data;
};

// Save content
const saveContent = async (courseId, content, conversationId) => {
  const response = await fetch(`/api/courses/${courseId}/save-content`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      content,
      conversationId,
    }),
  });

  const result = await response.json();
  return result.data;
};
```

### React Hook Example

```javascript
import { useState, useCallback } from 'react';

const useAiCourseGeneration = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const [content, setContent] = useState(null);

  const generateContent = useCallback(async (courseData) => {
    setLoading(true);
    setError(null);

    try {
      const result = await generateContent(courseData);
      setConversationId(result.conversationId);
      setContent(result.generatedContent);
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const modifyContent = useCallback(
    async (userPrompt, modificationType) => {
      if (!conversationId || !content) {
        throw new Error('No active conversation or content');
      }

      setLoading(true);
      setError(null);

      try {
        const result = await modifyContent({
          courseId: courseData.courseId,
          conversationId,
          userPrompt,
          currentContent: content,
          modificationType,
        });

        setContent(result.modifiedContent);
        return result;
      } catch (err) {
        setError(err.message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [conversationId, content],
  );

  return {
    loading,
    error,
    content,
    conversationId,
    generateContent,
    modifyContent,
  };
};
```

## Monitoring and Analytics

The system tracks the following metrics:

- **API Usage**: Number of requests per user/organization
- **Token Consumption**: OpenAI API token usage
- **Generation Quality**: User satisfaction metrics
- **Modification Patterns**: Common modification types and frequencies
- **Save Rates**: Percentage of generated content that gets saved

## Support

For technical support or questions about the AI Course Generation API:

1. Check the error responses for specific error codes
2. Review the rate limiting guidelines
3. Ensure your prompts are clear and specific
4. Contact the development team for additional assistance

## Changelog

### Version 1.0.0 (Current)

- Initial release of AI Course Generation API
- Support for content generation and modification
- Conversation history management
- Content saving functionality
- Rate limiting and error handling
