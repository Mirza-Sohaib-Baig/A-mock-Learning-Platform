# AI Module API Documentation

## Overview

The AI Module provides OpenAI-powered question generation capabilities for the Stellar LMS backend. This module allows educators to automatically generate high-quality assessment questions based on course content, difficulty level, and question type.

## Features

- **AI-Powered Question Generation**: Generate questions using OpenAI's GPT models
- **Multiple Question Types**: Support for multiple choice, true/false, essay, short answer, matching, fill-in-the-blank, and numerical questions
- **Configurable Parameters**: Customizable difficulty levels, categories, and number of questions
- **Rate Limiting**: Built-in rate limiting to prevent API abuse
- **Health Monitoring**: Health check endpoint to verify service status
- **Comprehensive Error Handling**: Detailed error responses and logging
- **Usage Tracking**: Monitor AI usage and token consumption

## API Endpoints

### 1. Generate Questions

**Endpoint:** `POST /api/ai/generate-questions`

**Description:** Generate AI-powered question suggestions for a course.

**Authentication:** Required (JWT Token)

**Rate Limiting:** 10 requests per minute

**Request Body:**
```json
{
  "courseName": "CS101 - Introduction to Computer Science",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "questionType": "multiple_choice",
  "difficulty": "medium",
  "category": "programming",
  "numberOfQuestions": 3
}
```

**Request Parameters:**
- `courseName` (string, required): Name of the course
- `courseId` (string, required): Unique identifier for the course
- `questionType` (string, required): Type of questions to generate
  - `multiple_choice`
  - `true_false`
  - `essay`
  - `short_answer`
  - `matching`
  - `fill_in_the_blank`
  - `numerical`
- `difficulty` (string, required): Difficulty level
  - `easy`
  - `medium`
  - `hard`
- `category` (string, required): Question category
  - `general`, `science`, `mathematics`, `programming`, `literature`
  - `history`, `geography`, `physics`, `chemistry`, `biology`
  - `computer_science`, `business`, `economics`, `psychology`
  - `sociology`, `other`
- `numberOfQuestions` (number, required): Number of questions to generate (1-10)

**Response:**
```json
{
  "code": 200,
  "status": "success",
  "message": "Questions generated successfully",
  "data": {
    "suggestions": [
      {
        "question": "What is the primary purpose of CS101 - Introduction to Computer Science?",
        "options": {
          "A": "To teach basic concepts",
          "B": "To provide advanced knowledge",
          "C": "To prepare for exams",
          "D": "To develop practical skills"
        },
        "correctAnswer": "A",
        "explanation": "This course focuses on fundamental concepts and principles.",
        "difficulty": "medium",
        "category": "programming"
      }
    ],
    "totalGenerated": 1
  }
}
```

**Error Responses:**
- `400 Bad Request`: Invalid request parameters
- `401 Unauthorized`: Missing or invalid JWT token
- `429 Too Many Requests`: Rate limit exceeded
- `500 Internal Server Error`: OpenAI API error or processing failure

### 2. Health Check

**Endpoint:** `GET /api/ai/health`

**Description:** Check if the AI service is properly configured and healthy.

**Authentication:** Not required (Public endpoint)

**Response:**
```json
{
  "code": 200,
  "status": "success",
  "message": "Request successful",
  "data": {
    "status": "healthy",
    "openaiConfigured": true
  }
}
```

## Environment Variables

The AI module requires the following environment variables:

```env
# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4
OPENAI_MAX_TOKENS=2000
OPENAI_TEMPERATURE=0.7
AI_REQUEST_TIMEOUT_MS=30000
```

## Frontend Integration Guide

### 1. Authentication Setup

Ensure your frontend includes the JWT token in the Authorization header:

```javascript
const headers = {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${jwtToken}`
};
```

### 2. Generate Questions Example

```javascript
// React/JavaScript example
const generateQuestions = async (courseData) => {
  try {
    const response = await fetch('/api/ai/generate-questions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${jwtToken}`
      },
      body: JSON.stringify({
        courseName: courseData.name,
        courseId: courseData.id,
        questionType: 'multiple_choice',
        difficulty: 'medium',
        category: 'programming',
        numberOfQuestions: 3
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return result.data.suggestions;
  } catch (error) {
    console.error('Error generating questions:', error);
    throw error;
  }
};
```

### 3. Health Check Example

```javascript
const checkAIHealth = async () => {
  try {
    const response = await fetch('/api/ai/health');
    const result = await response.json();
    
    if (result.data.openaiConfigured) {
      console.log('AI service is ready');
    } else {
      console.log('AI service is not configured');
    }
  } catch (error) {
    console.error('Error checking AI health:', error);
  }
};
```

### 4. Error Handling

```javascript
const handleAIError = (error) => {
  if (error.status === 401) {
    // Handle authentication error
    redirectToLogin();
  } else if (error.status === 429) {
    // Handle rate limiting
    showRateLimitMessage();
  } else if (error.status === 500) {
    // Handle server error
    showErrorMessage('AI service is temporarily unavailable');
  }
};
```

### 5. Rate Limiting UI

```javascript
const [isRateLimited, setIsRateLimited] = useState(false);
const [rateLimitCountdown, setRateLimitCountdown] = useState(0);

const handleRateLimit = () => {
  setIsRateLimited(true);
  setRateLimitCountdown(60); // 60 seconds
  
  const timer = setInterval(() => {
    setRateLimitCountdown(prev => {
      if (prev <= 1) {
        setIsRateLimited(false);
        clearInterval(timer);
        return 0;
      }
      return prev - 1;
    });
  }, 1000);
};
```

## Question Types and Formats

### Multiple Choice
```json
{
  "question": "What is the primary purpose of object-oriented programming?",
  "options": {
    "A": "To organize code into objects",
    "B": "To make code faster",
    "C": "To reduce file size",
    "D": "To improve security"
  },
  "correctAnswer": "A",
  "explanation": "Object-oriented programming organizes code into objects that contain data and code."
}
```

### True/False
```json
{
  "question": "JavaScript is a compiled programming language.",
  "options": null,
  "correctAnswer": "False",
  "explanation": "JavaScript is an interpreted language, not compiled."
}
```

### Essay
```json
{
  "question": "Explain the concept of recursion in programming and provide an example.",
  "options": null,
  "correctAnswer": "Recursion is when a function calls itself...",
  "explanation": "Recursion allows functions to solve problems by breaking them into smaller sub-problems."
}
```

## Security Considerations

1. **Authentication**: All AI endpoints (except health check) require valid JWT authentication
2. **Rate Limiting**: Implemented to prevent API abuse (10 requests per minute)
3. **Input Validation**: All request parameters are validated using class-validator
4. **Error Handling**: Sensitive information is not exposed in error messages
5. **API Key Security**: OpenAI API key is stored securely in environment variables

## Performance Optimization

1. **Request Timeout**: 30-second timeout for OpenAI API calls
2. **Token Management**: Configurable max tokens to control response size
3. **Caching**: Consider implementing response caching for similar requests
4. **Batch Processing**: Generate multiple questions in a single request

## Monitoring and Logging

The AI module includes comprehensive logging:

- **Request Logging**: All AI requests are logged with user and course information
- **Usage Tracking**: Token consumption is tracked for cost monitoring
- **Error Logging**: Detailed error logs for debugging
- **Performance Metrics**: Response times and success rates

## Troubleshooting

### Common Issues

1. **401 Unauthorized**: Check JWT token validity and expiration
2. **429 Too Many Requests**: Wait for rate limit reset (60 seconds)
3. **500 Internal Server Error**: Check OpenAI API key and configuration
4. **Timeout Errors**: Increase `AI_REQUEST_TIMEOUT_MS` if needed

### Debug Steps

1. Check AI health endpoint: `GET /api/ai/health`
2. Verify environment variables are set correctly
3. Check server logs for detailed error messages
4. Test with a simple request first

## Future Enhancements

1. **Question Templates**: Pre-defined question templates for common subjects
2. **Bulk Generation**: Generate questions for multiple courses at once
3. **Question Quality Scoring**: AI-powered quality assessment of generated questions
4. **Custom Prompts**: Allow educators to provide custom prompts
5. **Question Bank Integration**: Save generated questions to question library
6. **Analytics Dashboard**: Usage analytics and cost tracking
7. **Multi-language Support**: Generate questions in different languages

## API Versioning

Current version: v1

All endpoints are prefixed with `/api/ai/` and follow RESTful conventions.

## Support

For technical support or questions about the AI module:

1. Check the server logs for detailed error information
2. Verify your OpenAI API key and configuration
3. Test the health endpoint to ensure service is running
4. Review the rate limiting and authentication requirements

---

**Last Updated:** August 7, 2025
**Version:** 1.0.0 