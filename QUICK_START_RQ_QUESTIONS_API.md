# Quick Start: RQ Questions with Answers API

## ✅ Implementation Complete!

I've successfully created a new API endpoint that returns resilience assessment questions along with answers, exactly as shown in your screenshot.

## 🚀 The New Endpoint

```
GET /rq-resilience/learner/responses/:responseId/questions-with-answers
```

## 📊 What It Returns

The API returns data structured like your screenshot:

```json
{
  "responseId": "...",
  "assessmentTitle": "Resilience Quotient Assessment",
  "overallResilienceIndex": 7.1,
  "sections": [
    {
      "sectionName": "Voice & Contribution",
      "score": 7.1,
      "questions": [
        {
          "questionText": "I understand my role on projects.",
          "response": 6
        },
        {
          "questionText": "I take initiative to offer suggestions",
          "response": 8
        },
        {
          "questionText": "I speak up even when I'm unsure of the outcome.",
          "response": 5
        },
        {
          "questionText": "I feel heard when I share my perspective.",
          "response": 7
        }
      ]
    },
    // ... more sections with their scores and questions
  ]
}
```

## 🔧 How to Test

### 1. Quick Test with cURL

```bash
curl -X GET \
  'http://localhost:3000/rq-resilience/learner/responses/YOUR_RESPONSE_ID/questions-with-answers' \
  -H 'Authorization: Bearer YOUR_JWT_TOKEN'
```

### 2. Using the HTTP Test File

Open `test-rq-questions-with-answers.http` in VS Code with the REST Client extension:

1. Update the variables at the top:
   - `@token` - Your JWT token
   - `@responseId` - Your response ID

2. Click "Send Request" on any test case

### 3. Get a Response ID

If you don't have a response ID yet:

```bash
# Step 1: Login
POST /auth/login
{
  "email": "your@email.com",
  "password": "yourpassword"
}

# Step 2: Get available assessments
GET /rq-resilience/learner/assessments

# Step 3: Start an assessment (use assessment ID from step 2)
POST /rq-resilience/assessments/{assessmentId}/start

# This returns a response ID that you can use!
```

## 📁 Files Created/Modified

### Modified Files:
1. ✅ `src/modules/rq-resilience/services/rq-resilience.service.ts`
   - Added `getQuestionsWithAnswers()` method

2. ✅ `src/modules/rq-resilience/controllers/rq-resilience.controller.ts`
   - Added new endpoint route

### New Documentation Files:
3. ✅ `docs/rq-resilience-questions-with-answers-api.md`
   - Complete API documentation

4. ✅ `RQ_QUESTIONS_WITH_ANSWERS_API_IMPLEMENTATION.md`
   - Implementation summary

5. ✅ `test-rq-questions-with-answers.http`
   - Test cases for the API

6. ✅ `example-rq-questions-with-answers-response.json`
   - Example response format

7. ✅ `QUICK_START_RQ_QUESTIONS_API.md`
   - This file!

## 🎯 Key Features

✅ **Section Grouping** - Questions organized by domains (Voice & Contribution, etc.)
✅ **Section Scores** - Each section shows its calculated score (0-10 scale)
✅ **Question Details** - Full question text with response values
✅ **Overall Score** - Total resilience index included
✅ **Works In-Progress** - Returns data even for incomplete assessments
✅ **Secure** - JWT authentication with organization-based access control
✅ **Answer Normalization** - Handles different answer storage formats

## 💡 Usage Examples

### JavaScript/Fetch
```javascript
const getAssessmentData = async (responseId) => {
  const response = await fetch(
    `/rq-resilience/learner/responses/${responseId}/questions-with-answers`,
    {
      headers: {
        'Authorization': `Bearer ${yourToken}`,
        'Content-Type': 'application/json'
      }
    }
  );
  return await response.json();
};

// Use the data
const data = await getAssessmentData('your-response-id');
console.log(`Overall Score: ${data.overallResilienceIndex}`);

data.sections.forEach(section => {
  console.log(`\n${section.sectionName} - Score: ${section.score}`);
  section.questions.forEach((q, i) => {
    console.log(`  ${i + 1}. ${q.questionText} → ${q.response}/10`);
  });
});
```

### React Component Example
```javascript
import React, { useEffect, useState } from 'react';

function AssessmentResults({ responseId }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetch(`/api/rq-resilience/learner/responses/${responseId}/questions-with-answers`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(setData);
  }, [responseId]);

  if (!data) return <div>Loading...</div>;

  return (
    <div>
      <h1>{data.assessmentTitle}</h1>
      <h2>Overall Score: {data.overallResilienceIndex}</h2>
      
      {data.sections.map(section => (
        <div key={section.sectionId}>
          <h3>{section.sectionName} (Score: {section.score})</h3>
          
          {section.questions.map((q, i) => (
            <div key={q.questionId}>
              <p>{i + 1}. {q.questionText}</p>
              <p>Response: {q.response}/10</p>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
```

## 🔐 Authentication & Authorization

- **Required**: JWT Bearer token
- **Roles**: User, Admin, Learner, Student
- **Access Control**: 
  - Users see only their own responses
  - Org admins see responses from their organization
  - Superadmins see all responses

## ⚠️ Error Responses

| Code | Meaning | Solution |
|------|---------|----------|
| 401 | Unauthorized | Check your JWT token |
| 404 | Response not found | Verify response ID and user access |
| 500 | Server error | Check server logs |

## 📝 Comparison with Other Endpoints

| This Endpoint | vs | Other Endpoints |
|--------------|-----|-----------------|
| `/questions-with-answers` | **Best for:** Display results page like your screenshot | Provides clean structure with scores |
| `/questions` | **Best for:** During assessment taking | Shows progress, what's answered |
| `/results` | **Best for:** Detailed analytics dashboard | Includes narratives & recommendations |
| `/scores` | **Best for:** Quick score lookup | Just numbers, no questions |

## ✨ What Makes This Different?

This new endpoint specifically addresses your requirement by:

1. **Matching Your Screenshot Format**
   - Section names with scores (e.g., "Voice & Contribution (Score 7.1)")
   - Questions with their response values
   - Clean, hierarchical structure

2. **Optimized for Display**
   - All data in one request
   - No need for multiple API calls
   - Ready to render directly

3. **Flexible**
   - Works for completed assessments (with scores)
   - Works for in-progress assessments (scores are null)
   - Normalizes different answer formats

## 🚦 Next Steps

1. **Start your server** (if not running):
   ```bash
   npm run start:dev
   ```

2. **Get a JWT token** by logging in

3. **Get a response ID** by starting or checking an assessment

4. **Call the API**:
   ```bash
   GET /rq-resilience/learner/responses/{responseId}/questions-with-answers
   ```

5. **Integrate with your frontend** to display the results!

## 📞 Need Help?

- **API Documentation**: `docs/rq-resilience-questions-with-answers-api.md`
- **Test Cases**: `test-rq-questions-with-answers.http`
- **Example Response**: `example-rq-questions-with-answers-response.json`
- **Implementation Details**: `RQ_QUESTIONS_WITH_ANSWERS_API_IMPLEMENTATION.md`

## ✅ Status

- [x] Implementation complete
- [x] Build successful (no errors)
- [x] Linting passed
- [x] Documentation created
- [x] Test cases provided
- [x] Example response included
- [ ] Ready for testing!

---

**That's it! Your API is ready to use! 🎉**

