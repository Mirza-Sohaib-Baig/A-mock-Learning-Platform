# RQ Resilience - Questions with Answers API

## Overview
This API endpoint returns the complete resilience assessment with all questions and their answers, grouped by sections (domains) with calculated scores.

## Endpoint

```
GET /rq-resilience/learner/responses/:responseId/questions-with-answers
```

## Authentication
- Requires JWT Bearer token
- Available to roles: `User`, `Admin`, `Learner`, `Student`

## Parameters

| Parameter | Type | Location | Required | Description |
|-----------|------|----------|----------|-------------|
| responseId | string (UUID) | Path | Yes | The unique ID of the assessment response |

## Response Format

```json
{
  "responseId": "uuid",
  "assessmentId": "uuid",
  "assessmentTitle": "Resilience Assessment 2024",
  "status": "completed",
  "careerStage": "Individual Contributor",
  "submittedAt": "2024-11-18T10:30:00.000Z",
  "overallResilienceIndex": 7.1,
  "sections": [
    {
      "sectionId": "uuid",
      "sectionName": "Voice & Contribution",
      "sectionDescription": "Measures ability to communicate and contribute effectively",
      "sectionOrder": 1,
      "score": 7.1,
      "questions": [
        {
          "questionId": "uuid",
          "questionText": "I understand my role on projects.",
          "questionOrder": 1,
          "response": 6
        },
        {
          "questionId": "uuid",
          "questionText": "I take initiative to offer suggestions",
          "questionOrder": 2,
          "response": 8
        },
        {
          "questionId": "uuid",
          "questionText": "I speak up even when I'm unsure of the outcome.",
          "questionOrder": 3,
          "response": 5
        },
        {
          "questionId": "uuid",
          "questionText": "I feel heard when I share my perspective.",
          "questionOrder": 4,
          "response": 7
        }
      ]
    },
    {
      "sectionId": "uuid",
      "sectionName": "Clarity & Expectations",
      "sectionDescription": "Measures understanding of goals and expectations",
      "sectionOrder": 2,
      "score": 6.8,
      "questions": [
        // ... more questions
      ]
    }
    // ... more sections
  ]
}
```

## Response Fields

### Root Level
- `responseId`: Unique identifier for the response
- `assessmentId`: Unique identifier for the assessment
- `assessmentTitle`: Title of the assessment
- `status`: Current status (`in_progress` or `completed`)
- `careerStage`: Selected career stage (e.g., "Individual Contributor", "Manager", etc.)
- `submittedAt`: Timestamp when the assessment was submitted (null if in progress)
- `overallResilienceIndex`: Overall resilience score (0-10 scale, null if not completed)
- `sections`: Array of section objects

### Section Object
- `sectionId`: Unique identifier for the section
- `sectionName`: Name of the section/domain (e.g., "Voice & Contribution")
- `sectionDescription`: Description of what this section measures
- `sectionOrder`: Order position of the section
- `score`: Calculated score for this section (0-10 scale, null if assessment not completed)
- `questions`: Array of question objects within this section

### Question Object
- `questionId`: Unique identifier for the question
- `questionText`: The question text
- `questionOrder`: Order position within the section
- `response`: User's response value (typically 1-10 for rating scale, null if not answered)

## Usage Examples

### Using cURL

```bash
curl -X GET \
  'https://your-api-domain.com/rq-resilience/learner/responses/abc-123-def-456/questions-with-answers' \
  -H 'Authorization: Bearer YOUR_JWT_TOKEN'
```

### Using JavaScript/Fetch

```javascript
const responseId = 'abc-123-def-456';

fetch(`/rq-resilience/learner/responses/${responseId}/questions-with-answers`, {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${yourJwtToken}`,
    'Content-Type': 'application/json'
  }
})
  .then(response => response.json())
  .then(data => {
    console.log('Assessment Title:', data.assessmentTitle);
    console.log('Overall Score:', data.overallResilienceIndex);
    
    data.sections.forEach(section => {
      console.log(`\n${section.sectionName} (Score: ${section.score})`);
      section.questions.forEach(q => {
        console.log(`  ${q.questionOrder}. ${q.questionText} - Response: ${q.response}`);
      });
    });
  });
```

### Using Axios

```javascript
import axios from 'axios';

const getQuestionsWithAnswers = async (responseId) => {
  try {
    const response = await axios.get(
      `/rq-resilience/learner/responses/${responseId}/questions-with-answers`,
      {
        headers: {
          Authorization: `Bearer ${yourJwtToken}`
        }
      }
    );
    
    return response.data;
  } catch (error) {
    console.error('Error fetching questions with answers:', error);
    throw error;
  }
};
```

## Error Responses

### 404 Not Found
Response not found or user doesn't have access to it.

```json
{
  "statusCode": 404,
  "message": "Response not found",
  "error": "Not Found"
}
```

### 401 Unauthorized
Missing or invalid authentication token.

```json
{
  "statusCode": 401,
  "message": "Unauthorized"
}
```

### 500 Internal Server Error
Server error while processing the request.

```json
{
  "statusCode": 500,
  "message": "Failed to get questions with answers",
  "error": "Internal Server Error"
}
```

## Notes

1. **Score Calculation**: 
   - Section scores are only available after the assessment is submitted
   - Scores are calculated on a 0-10 scale based on the average of responses in that section
   - The `overallResilienceIndex` is the average of all section scores

2. **Access Control**:
   - Users can only access their own responses
   - Organization admins can access responses from users in their organization
   - Superadmins can access all responses

3. **Response Values**:
   - For rating scale questions (1-10), the response will be a number
   - The API normalizes different answer formats to provide consistent response values
   - If a question hasn't been answered, the response will be `null`

4. **Work with In-Progress Assessments**:
   - This endpoint works for both completed and in-progress assessments
   - For in-progress assessments, section scores and overallResilienceIndex will be `null`
   - Questions that haven't been answered yet will have `response: null`

## Related Endpoints

- `GET /rq-resilience/learner/responses/:responseId/questions` - Get questions with progress (different format)
- `GET /rq-resilience/learner/responses/:responseId/results` - Get detailed results with domain breakdown
- `GET /rq-resilience/learner/responses/:responseId/scores` - Get only the scores without questions
- `POST /rq-resilience/responses/:responseId/submit` - Submit a completed assessment

