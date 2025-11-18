# RQ Classification Details Implementation

## Summary
Added classification-based feedback fields (`your_result`, `how_others_may_see_you`, `quick_tip`) to the submit and scores APIs based on the classification level (Low/Medium/High) for each section.

## Implementation Date
November 18, 2024

## Changes Made

### 1. Added Classification Details Constant
**File**: `src/modules/rq-resilience/services/rq-resilience.service.ts`

Added a comprehensive `CLASSIFICATION_DETAILS` constant that maps:
- Section names (e.g., "Voice & Contribution", "Clarity & Expectations")
- Classification levels (Low, Medium, High)
- Feedback fields:
  - `definition`: What the section measures
  - `your_result`: Personalized result description
  - `how_others_may_see_you`: How others perceive you
  - `quick_tip`: Actionable advice

**Sections Covered**:
- Voice & Contribution
- Clarity & Expectations
- Respect & Inclusion / Support & Belonging
- Feedback & Growth / Growth Mindset & Learning
- Trust & Accountability
- Adaptability & Support
- Meaning & Motivation
- Problem Solving & Confidence / Problem-Solving & Initiative

### 2. Added Helper Methods
**File**: `src/modules/rq-resilience/services/rq-resilience.service.ts`

- `mapClassificationToUserFacing()`: Maps internal classification (Low/Developing/Strong) to user-facing (Low/Medium/High)
  - Low → Low
  - Developing → Medium
  - Strong → High

- `getClassificationDetails()`: Retrieves classification details for a section based on its classification level

### 3. Updated `calculateScores()` Method
**File**: `src/modules/rq-resilience/services/rq-resilience.service.ts`

- Updated return type to include optional fields: `your_result`, `how_others_may_see_you`, `quick_tip`
- Added logic to fetch and include classification details when calculating scores
- Uses classification details definition if available, otherwise falls back to section definition

### 4. Updated `submitAssessment()` Method
**File**: `src/modules/rq-resilience/services/rq-resilience.service.ts`

- Updated return type to include the new optional fields
- Now returns classification details along with scores when assessment is submitted
- Details are stored in the database for future retrieval

### 5. Updated `getAssessmentScores()` Method
**File**: `src/modules/rq-resilience/services/rq-resilience.service.ts`

- Updated return type to include the new optional fields
- Enhanced logic to:
  - Use stored classification details if available (for new submissions)
  - Dynamically fetch classification details for older submissions that don't have them stored
  - Ensures backward compatibility with existing data

### 6. Updated Entity Type
**File**: `src/modules/rq-resilience/entities/rq-assessment-response.entity.ts`

- Updated `domainScores` type definition to include optional fields:
  - `your_result?: string`
  - `how_others_may_see_you?: string`
  - `quick_tip?: string`

## API Response Format

### Before
```json
{
  "domainScores": {
    "Voice & Contribution": {
      "rawScore": 7.1,
      "percentage": 71.0,
      "classification": "Strong",
      "definition": "The confidence to speak up and share ideas"
    }
  }
}
```

### After
```json
{
  "domainScores": {
    "Voice & Contribution": {
      "rawScore": 7.1,
      "percentage": 71.0,
      "classification": "Strong",
      "definition": "The confidence to speak up and share ideas.",
      "your_result": "You confidently voice your ideas and encourage others to do the same.",
      "how_others_may_see_you": "Proactive, engaged, and a positive contributor.",
      "quick_tip": "Use your confidence to draw quieter voices into the conversation."
    }
  }
}
```

## Classification Mapping

The system uses internal classifications (Low/Developing/Strong) based on percentage scores:
- **0-40%**: Low
- **41-70%**: Developing
- **71-100%**: Strong

These are mapped to user-facing classifications:
- **Low** → Low
- **Developing** → Medium
- **Strong** → High

## Affected Endpoints

### 1. `POST /rq-resilience/responses/:responseId/submit`
- **Before**: Returned scores with basic classification
- **After**: Returns scores with full classification details including personalized feedback

### 2. `GET /rq-resilience/learner/responses/:responseId/scores`
- **Before**: Returned scores with basic classification
- **After**: Returns scores with full classification details
- **Backward Compatible**: Dynamically adds details for older submissions that don't have them stored

## Backward Compatibility

✅ **Fully Backward Compatible**

- Older submissions without classification details will have them dynamically added when retrieved
- The new fields are optional, so existing code will continue to work
- Database schema doesn't require migration (JSONB field can store additional properties)

## Example Usage

### Submitting an Assessment
```bash
POST /rq-resilience/responses/abc-123/submit
Authorization: Bearer YOUR_TOKEN

# Response includes:
{
  "domainScores": {
    "Voice & Contribution": {
      "rawScore": 7.1,
      "percentage": 71.0,
      "classification": "Strong",
      "definition": "The confidence to speak up and share ideas.",
      "your_result": "You confidently voice your ideas and encourage others to do the same.",
      "how_others_may_see_you": "Proactive, engaged, and a positive contributor.",
      "quick_tip": "Use your confidence to draw quieter voices into the conversation."
    },
    "Clarity & Expectations": {
      "rawScore": 6.8,
      "percentage": 68.0,
      "classification": "Developing",
      "definition": "Understanding roles, goals, and direction.",
      "your_result": "You do well with clear expectations but may feel uneasy in ambiguity.",
      "how_others_may_see_you": "Reliable when things are structured, occasionally uncertain in change.",
      "quick_tip": "Break unclear goals into smaller, actionable steps."
    }
  },
  "overallResilienceIndex": 69.5
}
```

### Getting Scores
```bash
GET /rq-resilience/learner/responses/abc-123/scores
Authorization: Bearer YOUR_TOKEN

# Returns same format as submit endpoint
```

## Testing

### Test Cases to Verify

1. **New Submission**: Submit a new assessment and verify all classification details are included
2. **Old Submission**: Retrieve scores for an old submission and verify details are dynamically added
3. **Different Classifications**: Test with Low, Developing, and Strong classifications
4. **All Sections**: Verify all sections have appropriate classification details

### Example Test Script

```javascript
// Test submitting assessment
const submitResponse = await fetch('/rq-resilience/responses/abc-123/submit', {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}` }
});
const submitData = await submitResponse.json();

// Verify new fields exist
console.assert(submitData.domainScores['Voice & Contribution'].your_result !== undefined);
console.assert(submitData.domainScores['Voice & Contribution'].how_others_may_see_you !== undefined);
console.assert(submitData.domainScores['Voice & Contribution'].quick_tip !== undefined);

// Test getting scores
const scoresResponse = await fetch('/rq-resilience/learner/responses/abc-123/scores', {
  headers: { Authorization: `Bearer ${token}` }
});
const scoresData = await scoresResponse.json();

// Verify same fields exist
console.assert(scoresData.domainScores['Voice & Contribution'].your_result !== undefined);
```

## Files Modified

1. ✅ `src/modules/rq-resilience/services/rq-resilience.service.ts`
   - Added `CLASSIFICATION_DETAILS` constant
   - Added helper methods
   - Updated `calculateScores()`, `submitAssessment()`, and `getAssessmentScores()`

2. ✅ `src/modules/rq-resilience/entities/rq-assessment-response.entity.ts`
   - Updated `domainScores` type definition

## Files Created

1. ✅ `RQ_CLASSIFICATION_DETAILS_IMPLEMENTATION.md` (this file)

## Status

✅ **Implementation Complete**
✅ **Build Successful**
✅ **No Linting Errors**
✅ **Backward Compatible**
✅ **Ready for Testing**

## Next Steps

1. Test the API with real assessment submissions
2. Verify classification details appear correctly for all sections
3. Test backward compatibility with existing submissions
4. Update frontend to display the new classification details

