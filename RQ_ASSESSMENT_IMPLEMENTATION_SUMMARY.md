# RQ Assessment Implementation Summary

## Overview
This document summarizes the implementation of the RQ (Resilience Quotient) Assessment feature based on the provided ticket requirements.

## Implementation Status: ✅ Complete

## Features Implemented

### 1. Database Schema Updates
- **Migration**: `1763000000000-AddCareerStageAndScoringToRQAssessment.ts`
  - Added `career_stage` field to `rq_assessment_response` table
  - Added `domain_scores` (JSONB) field for storing domain-level scores
  - Added `overall_resilience_index` (decimal) field
  - Added `current_question_index` (integer) for progress tracking
  - Added `overview` field to `rq_resilience_assessment` table for RQ model description

### 2. Career Stage Selection
- **Entity Update**: `rq-assessment-response.entity.ts`
  - Added `careerStage` field with validation
- **DTO**: `set-career-stage.dto.ts`
  - Validates career stage selection (New to Workforce, Individual Contributor, Manager, Executive)
- **Service Method**: `setCareerStage()`
  - Allows setting career stage before assessment submission
  - Prevents changes after submission
- **Endpoint**: `POST /rq-resilience/responses/:responseId/career-stage`

### 3. Scoring Logic
- **Service Method**: `calculateScores()`
  - Calculates domain-level raw scores (average of 10 responses per domain)
  - Converts to percentage: `(Raw Score ÷ 5) × 100`
  - Classifies domains:
    - **0-40%**: Low (growth opportunity)
    - **41-70%**: Developing
    - **71-100%**: Strong
  - Calculates Overall Resilience Index (mean of all 8 domain percentages)
- **Integration**: Automatically called during `submitAssessment()`

### 4. Assessment Flow
- **Start Assessment**: `POST /rq-resilience/assessments/:assessmentId/start`
  - Creates or returns existing in-progress response
- **Save Answers**: `POST /rq-resilience/responses/:responseId/answers`
  - Accepts array of answers with optional `currentQuestionIndex`
  - Tracks progress through 80 questions
- **Submit Assessment**: `POST /rq-resilience/responses/:responseId/submit`
  - Validates career stage is set
  - Validates all required questions are answered
  - Calculates and stores scores
  - Marks response as completed

### 5. Learner Endpoints

#### Get Available Assessments
- **Endpoint**: `GET /rq-resilience/learner/assessments`
- **Returns**: List of published assessments with user's response status
- **Use Case**: Display assessments in "Evaluations" tab

#### Get Assessment Overview
- **Endpoint**: `GET /rq-resilience/learner/assessments/:assessmentId/overview`
- **Returns**: Assessment title, overview (RQ model description), description, instructions, total questions, total domains
- **Use Case**: Display "Begin" screen with RQ model overview

#### Get Questions with Progress
- **Endpoint**: `GET /rq-resilience/learner/responses/:responseId/questions`
- **Returns**: 
  - All questions organized by sections (domains)
  - Answer status for each question
  - Current question index
  - Total questions count
  - Career stage selection status
- **Use Case**: Display questions sequentially with progress indicator

#### Get Assessment Results
- **Endpoint**: `GET /rq-resilience/learner/responses/:responseId/results`
- **Returns**: 
  - Overall Resilience Index
  - Domain scores with:
    - Domain name
    - Raw score
    - Percentage
    - Classification (Low/Developing/Strong)
    - Definition
    - "Your Result" narrative
    - "How Others May See You" narrative
    - "Quick Tip"
  - Summary narrative
- **Use Case**: Display results screen with domain chart and detailed breakdown

### 6. Data Transfer Objects (DTOs)

#### `SetCareerStageDto`
- Validates career stage selection
- Enum values: New to Workforce, Individual Contributor, Manager, Executive

#### `AssessmentResultsDto`
- Complete results structure with domain breakdown
- Includes all metadata for results display

#### `DomainScoreDto`
- Individual domain score structure
- Includes classification and narratives

## API Endpoints Summary

### Admin Endpoints (Existing)
- `POST /rq-resilience/assessments` - Create assessment
- `GET /rq-resilience/assessments` - List assessments
- `GET /rq-resilience/assessments/:id` - Get assessment
- `PATCH /rq-resilience/assessments/:id` - Update assessment
- `DELETE /rq-resilience/assessments/:id` - Delete assessment
- `POST /rq-resilience/assessments/:id/publish` - Publish assessment
- Section and Question management endpoints

### Learner Endpoints (New)
- `GET /rq-resilience/learner/assessments` - Get available assessments
- `GET /rq-resilience/learner/assessments/:assessmentId/overview` - Get overview
- `POST /rq-resilience/assessments/:assessmentId/start` - Start assessment
- `POST /rq-resilience/responses/:responseId/career-stage` - Set career stage
- `POST /rq-resilience/responses/:responseId/answers` - Save answers
- `GET /rq-resilience/learner/responses/:responseId/questions` - Get questions with progress
- `POST /rq-resilience/responses/:responseId/submit` - Submit assessment
- `GET /rq-resilience/learner/responses/:responseId/results` - Get results

## Assessment Flow

1. **Navigation**: Learner navigates to Assessments module → Evaluations tab
2. **View Available**: `GET /learner/assessments` returns available RQ Assessment cards
3. **Start Assessment**: Click "Start" → `POST /assessments/:id/start` creates response
4. **View Overview**: `GET /learner/assessments/:id/overview` shows RQ model description
5. **Select Career Stage**: `POST /responses/:id/career-stage` sets career stage
6. **Answer Questions**: 
   - `GET /learner/responses/:id/questions` gets questions with progress
   - `POST /responses/:id/answers` saves answers (80 questions, 10 per domain)
   - Progress indicator shows current position
7. **Submit**: `POST /responses/:id/submit` validates and calculates scores
8. **View Results**: `GET /learner/responses/:id/results` displays:
   - Growth Point title with summary narrative
   - Domain chart (8 domains)
   - Each domain shows: name, % score, raw score, definition, narratives, quick tip
   - Overall Resilience Index

## Scoring Details

### Domain Score Calculation
1. Collect all answers for questions in a domain (section)
2. Extract numeric values (Likert scale 1-5)
3. Calculate average: `rawScore = sum(values) / count(values)`
4. Convert to percentage: `percentage = (rawScore / 5) * 100`
5. Classify based on percentage:
   - 0-40%: Low
   - 41-70%: Developing
   - 71-100%: Strong

### Overall Resilience Index
- Mean of all domain percentages
- Formula: `sum(domainPercentages) / domainCount`

## Database Changes

### New Migration
- File: `src/migrations/1763000000000-AddCareerStageAndScoringToRQAssessment.ts`
- Adds fields to `rq_assessment_response` table
- Adds `overview` field to `rq_resilience_assessment` table

### Entity Updates
- `rq-assessment-response.entity.ts`: Added career stage, scoring fields, progress tracking
- `rq-resilience-assessment.entity.ts`: Added overview field

## Next Steps for Frontend

1. **Navigation**: Add "Assessments" module to left menu with "Evaluations" tab
2. **Assessment Cards**: Display available assessments from `/learner/assessments`
3. **Overview Screen**: Show RQ model description from `/learner/assessments/:id/overview`
4. **Career Stage Selection**: Radio buttons or dropdown for 4 options
5. **Question Flow**: 
   - Sequential display of 80 questions
   - Progress indicator (current/total)
   - Previous/Next navigation
   - Likert scale (1-5) for each question
6. **Results Display**:
   - Summary section with narrative
   - Domain chart (donut or radar visualization)
   - Expandable domain details
   - Toggle between Summary and Report views

## Testing Checklist

- [ ] Create and publish an RQ assessment with 8 sections (domains), 10 questions each
- [ ] Test career stage selection
- [ ] Test answer saving with progress tracking
- [ ] Test submission validation (career stage required, all questions answered)
- [ ] Verify scoring calculations (domain scores, classifications, overall index)
- [ ] Test results endpoint returns correct structure
- [ ] Test learner endpoints return appropriate data
- [ ] Verify progress tracking works correctly

## Notes

- The scoring logic assumes each section represents a domain with 10 questions
- Likert scale values should be 1-5 (Rarely to Consistently)
- Results narratives are currently placeholder text - can be enhanced with content management
- The system supports multiple attempts (users can start new assessments)
- All learner endpoints require authentication and appropriate role (Learner, Student, User, or Admin)

