# RQ Assessment - Questions with Answers API Implementation

## Summary
Implemented a new API endpoint that returns the complete resilience assessment with all questions and their answers, grouped by sections (domains) with calculated scores. This matches the format shown in your screenshot.

## Implementation Date
November 18, 2024

## Changes Made

### 1. Service Layer (`rq-resilience.service.ts`)
Added new method `getQuestionsWithAnswers()` that:
- Retrieves a user's assessment response with all questions and answers
- Validates user access based on organization/enrollment
- Normalizes answer values from different storage formats
- Groups questions by sections (domains)
- Includes calculated section scores (0-10 scale) when assessment is completed
- Returns overall resilience index

**Location**: `/src/modules/rq-resilience/services/rq-resilience.service.ts` (lines 1786-1918)

### 2. Controller Layer (`rq-resilience.controller.ts`)
Added new endpoint: `GET /rq-resilience/learner/responses/:responseId/questions-with-answers`
- Protected by JWT authentication
- Available to roles: User, Admin, Learner, Student
- Passes user context for authorization

**Location**: `/src/modules/rq-resilience/controllers/rq-resilience.controller.ts` (lines 395-403)

### 3. Documentation
Created comprehensive API documentation:
- **File**: `/docs/rq-resilience-questions-with-answers-api.md`
- Includes endpoint details, request/response formats, usage examples, and error handling

## API Endpoint

```
GET /rq-resilience/learner/responses/:responseId/questions-with-answers
```

## Response Format

The API returns data structured like this:

```json
{
  "responseId": "uuid",
  "assessmentId": "uuid",
  "assessmentTitle": "Resilience Assessment",
  "status": "completed",
  "careerStage": "Individual Contributor",
  "submittedAt": "2024-11-18T10:30:00.000Z",
  "overallResilienceIndex": 7.1,
  "sections": [
    {
      "sectionId": "uuid",
      "sectionName": "Voice & Contribution",
      "sectionDescription": "...",
      "sectionOrder": 1,
      "score": 7.1,
      "questions": [
        {
          "questionId": "uuid",
          "questionText": "I understand my role on projects.",
          "questionOrder": 1,
          "response": 6
        }
        // ... more questions
      ]
    }
    // ... more sections
  ]
}
```

## Key Features

1. **Grouped by Sections**: Questions are organized by their respective domains (Voice & Contribution, Clarity & Expectations, etc.)

2. **Section Scores**: Each section includes its calculated score (matching your screenshot format)

3. **Question Responses**: Each question shows the user's response value (1-10 scale)

4. **Overall Score**: Includes the overall resilience index at the top level

5. **Status Aware**: Works for both completed and in-progress assessments
   - For in-progress: scores will be `null`
   - For completed: all scores are calculated and displayed

6. **Answer Normalization**: The API intelligently extracts numeric values from different answer formats stored in the database

## Testing the API

### Step 1: Get a Response ID
First, you need a response ID. You can get this by:

1. Checking available assessments:
```bash
GET /rq-resilience/learner/assessments
```

2. Starting an assessment:
```bash
POST /rq-resilience/assessments/:assessmentId/start
```

3. Or checking if you have an existing response:
```bash
GET /rq-resilience/learner/assessments/:assessmentId/response
```

### Step 2: Call the New Endpoint
```bash
curl -X GET \
  'http://localhost:3000/rq-resilience/learner/responses/YOUR_RESPONSE_ID/questions-with-answers' \
  -H 'Authorization: Bearer YOUR_JWT_TOKEN' \
  -H 'Content-Type: application/json'
```

### Step 3: Verify Response Format
The response should match the structure shown in your screenshot with:
- Section names (e.g., "Voice & Contribution")
- Section scores (e.g., "Score 7.1")
- Questions with their text
- Response values (1-10)

## Example Use Cases

### Frontend Display
Use this API to display the assessment results page similar to your screenshot:

```javascript
const displayResults = async (responseId) => {
  const data = await fetch(`/api/rq-resilience/learner/responses/${responseId}/questions-with-answers`, {
    headers: { Authorization: `Bearer ${token}` }
  }).then(r => r.json());

  // Display overall score
  console.log(`Overall: ${data.overallResilienceIndex}`);

  // Display each section
  data.sections.forEach(section => {
    console.log(`\n${section.sectionName} (Score ${section.score})\n`);
    
    section.questions.forEach((q, i) => {
      console.log(`${i + 1}. ${q.questionText}`);
      console.log(`   Response (1-10): ${q.response}`);
    });
  });
};
```

### PDF Report Generation
Use the structured data to generate PDF reports showing all questions and answers.

### Data Export
Export assessment results to CSV or Excel format for analysis.

## Security & Authorization

- ✅ JWT authentication required
- ✅ Users can only access their own responses
- ✅ Organization admins can access responses from their organization members
- ✅ Superadmins can access all responses
- ✅ Validates user has access to the assessment based on organization/course enrollment

## Comparison with Existing Endpoints

| Endpoint | Purpose | When to Use |
|----------|---------|-------------|
| `/questions-with-answers` (NEW) | Get all questions and answers grouped by sections with scores | Display results page like your screenshot, export data, generate reports |
| `/questions` | Get questions with progress tracking | During assessment taking, showing answered/unanswered questions |
| `/results` | Get detailed results with domain breakdown and narratives | Results dashboard with recommendations and insights |
| `/scores` | Get only the domain scores | Quick score lookup without question details |

## Next Steps

1. **Test the API** with a completed assessment response
2. **Integrate with frontend** to display results matching your screenshot format
3. **Optional enhancements**:
   - Add filtering options (e.g., only show specific sections)
   - Add pagination if assessments become very large
   - Add export formats (CSV, PDF)

## Files Modified

1. `/src/modules/rq-resilience/services/rq-resilience.service.ts`
2. `/src/modules/rq-resilience/controllers/rq-resilience.controller.ts`

## Files Created

1. `/docs/rq-resilience-questions-with-answers-api.md`
2. `/RQ_QUESTIONS_WITH_ANSWERS_API_IMPLEMENTATION.md` (this file)

## No Breaking Changes

✅ This is a new endpoint that doesn't modify any existing functionality
✅ All existing endpoints continue to work as before
✅ No database migrations required
✅ No configuration changes needed

## Status

✅ **Implementation Complete**
✅ **No Linting Errors**
✅ **Documentation Complete**
✅ **Ready for Testing**

