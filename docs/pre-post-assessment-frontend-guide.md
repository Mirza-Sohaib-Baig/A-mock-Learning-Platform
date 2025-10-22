# Pre/Post Assessment Frontend Implementation Guide

## Overview

This guide provides comprehensive information for implementing the Pre-Assessment and Post-Assessment feature on the frontend. The feature leverages the existing exam module infrastructure, so **you can reuse most of your existing exam components**.

## Quick Summary

✅ **What's Built:**

- Backend support for `pre_assessment` and `post_assessment` exam categories
- **Advanced question types** for assessments (Likert scales, ranking, rating, etc.)
- Validation to ensure only one of each per course
- Full CRUD API endpoints (same as existing exams)
- Question library integration with filtering
- Publish/draft workflow

🎯 **What You Need to Build:**

- Assessment creation flow (3 tabs)
- Question library browser with filters
- Preview and publish interface
- Assessment list view in courses

## Advanced Question Types for Assessments

Assessments support both traditional and advanced question types:

### Traditional Question Types

- `multiple_choice` - Multiple choice questions
- `true_false` - True/False questions
- `short_answer` - Short text answers
- `fill_in_the_blank` - Fill in the blank questions
- `numerical` - Numerical input questions

### Advanced Question Types (Assessment-Specific)

- `likert_scale` - Likert scale questions (e.g., "Strongly Disagree" to "Strongly Agree")
- `ranking` - Ranking/ordering questions
- `rating` - Rating scale questions (e.g., 1-5 stars, 1-10 scale)
- `single_choice` - Single choice from multiple options
- `text` - Long text responses
- `long_text` - Extended text responses

**Important**: Advanced question types are only available for assessments (`pre_assessment` and `post_assessment`). Regular exams continue to use only traditional question types.

## User Story Implementation

Based on the provided user story, here's how to implement each acceptance criterion:

### 1. Navigate to Assessments Module

**Location**: Side menu navigation

**Implementation**:

```jsx
// Add to your sidebar navigation
<NavItem>
  <NavLink to="/admin/assessments">
    <AssessmentIcon />
    Assessments
  </NavLink>
</NavItem>
```

### 2. Create Button with Assessment Type Selection

**Location**: Top corner of assessments page

**Implementation**:

```jsx
// AssessmentsPage.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function AssessmentsPage() {
  const [showTypeModal, setShowTypeModal] = useState(false);
  const navigate = useNavigate();

  const handleCreateAssessment = (type: 'pre_assessment' | 'post_assessment') => {
    navigate(`/admin/assessments/create?type=${type}`);
    setShowTypeModal(false);
  };

  return (
    <div className="assessments-page">
      <div className="header">
        <h1>Assessments</h1>
        <button
          className="create-btn"
          onClick={() => setShowTypeModal(true)}
        >
          Create Assessment
        </button>
      </div>

      {/* Type Selection Modal */}
      {showTypeModal && (
        <Modal onClose={() => setShowTypeModal(false)}>
          <h2>Select Assessment Type</h2>
          <div className="type-options">
            <button
              onClick={() => handleCreateAssessment('pre_assessment')}
              className="type-option"
            >
              <h3>Pre-Assessment</h3>
              <p>Evaluate learner knowledge before course starts</p>
            </button>
            <button
              onClick={() => handleCreateAssessment('post_assessment')}
              className="type-option"
            >
              <h3>Post-Assessment</h3>
              <p>Measure learning progress after course completion</p>
            </button>
          </div>
        </Modal>
      )}

      {/* Assessment list */}
      <AssessmentList />
    </div>
  );
}
```

### 3. Three-Tab Creation Interface

**Tabs**: Assessment Details → Questions → Preview & Publish

**Implementation**:

```jsx
// CreateAssessmentPage.tsx
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';

type Tab = 'details' | 'questions' | 'preview';

interface AssessmentFormData {
  title: string;
  examType: 'proctored'; // Fixed for assessments
  examCategory: 'pre_assessment' | 'post_assessment';
  courseId: string;
  duration: number;
  instructions: string;
  description: string;
  passingScore: number;
  maxAttempts: number;
  examScore: number;
  examDate: string;
}

function CreateAssessmentPage() {
  const [searchParams] = useSearchParams();
  const assessmentType = searchParams.get('type') as 'pre_assessment' | 'post_assessment';

  const [currentTab, setCurrentTab] = useState<Tab>('details');
  const [assessmentId, setAssessmentId] = useState<string | null>(null);
  const [formData, setFormData] = useState<AssessmentFormData>({
    title: '',
    examType: 'proctored',
    examCategory: assessmentType,
    courseId: '',
    duration: 30,
    instructions: '',
    description: '',
    passingScore: 60,
    maxAttempts: 1,
    examScore: 100,
    examDate: new Date().toISOString(),
  });

  return (
    <div className="create-assessment-page">
      {/* Back button */}
      <button className="back-btn" onClick={() => window.history.back()}>
        ← Back
      </button>

      {/* Header */}
      <h1>
        {assessmentType === 'pre_assessment' ? 'Pre-Assessment' : 'Post-Assessment'}
      </h1>

      {/* Tab Navigation */}
      <div className="tabs">
        <button
          className={currentTab === 'details' ? 'active' : ''}
          onClick={() => setCurrentTab('details')}
        >
          Assessment Details
        </button>
        <button
          className={currentTab === 'questions' ? 'active' : ''}
          onClick={() => setCurrentTab('questions')}
          disabled={!assessmentId}
        >
          Questions
        </button>
        <button
          className={currentTab === 'preview' ? 'active' : ''}
          onClick={() => setCurrentTab('preview')}
          disabled={!assessmentId}
        >
          Preview & Publish
        </button>
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {currentTab === 'details' && (
          <AssessmentDetailsTab
            formData={formData}
            setFormData={setFormData}
            onNext={(id) => {
              setAssessmentId(id);
              setCurrentTab('questions');
            }}
          />
        )}
        {currentTab === 'questions' && assessmentId && (
          <QuestionsTab
            assessmentId={assessmentId}
            onNext={() => setCurrentTab('preview')}
            onBack={() => setCurrentTab('details')}
          />
        )}
        {currentTab === 'preview' && assessmentId && (
          <PreviewPublishTab
            assessmentId={assessmentId}
            onBack={() => setCurrentTab('questions')}
          />
        )}
      </div>
    </div>
  );
}
```

### 4. Assessment Details Tab

**Fields**:

- Assessment Title (input)
- Assessment Type (read-only, pre-filled)
- Course (dropdown)
- Estimated time to complete (number input)
- Assessment Instructions (textarea)
- Assessment Description (textarea)

**Implementation**:

```jsx
// AssessmentDetailsTab.tsx
import { useState } from 'react';

interface AssessmentDetailsTabProps {
  formData: AssessmentFormData;
  setFormData: (data: AssessmentFormData) => void;
  onNext: (assessmentId: string) => void;
}

function AssessmentDetailsTab({ formData, setFormData, onNext }: AssessmentDetailsTabProps) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch courses on mount
  useEffect(() => {
    fetch('/api/courses')
      .then(r => r.json())
      .then(data => setCourses(data.items || data))
      .catch(err => console.error('Failed to fetch courses:', err));
  }, []);

  const handleNext = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create assessment');
      }

      const assessment = await response.json();
      onNext(assessment.examId);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="assessment-details-tab">
      {error && (
        <div className="error-banner">{error}</div>
      )}

      {/* Assessment Title */}
      <div className="form-group">
        <label>Assessment Title *</label>
        <input
          type="text"
          placeholder="Enter Title"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          required
        />
      </div>

      {/* Assessment Type (read-only) */}
      <div className="form-group">
        <label>Assessment Type</label>
        <input
          type="text"
          value={formData.examCategory === 'pre_assessment' ? 'Pre-assessment' : 'Post-assessment'}
          readOnly
          disabled
          className="read-only"
        />
        <small>Not editable</small>
      </div>

      {/* Course Selection */}
      <div className="form-group">
        <label>Course *</label>
        <select
          value={formData.courseId}
          onChange={(e) => setFormData({ ...formData, courseId: e.target.value })}
          required
        >
          <option value="">Select Course</option>
          {courses.map((course: any) => (
            <option key={course.courseId} value={course.courseId}>
              {course.title}
            </option>
          ))}
        </select>
      </div>

      {/* Estimated Time to Complete */}
      <div className="form-group">
        <label>Estimated Time to Complete (minutes) *</label>
        <input
          type="number"
          placeholder="Enter time"
          value={formData.duration}
          onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) })}
          min="1"
          required
        />
      </div>

      {/* Assessment Instructions */}
      <div className="form-group">
        <label>Assessment Instructions</label>
        <textarea
          placeholder="Enter Assessment Instructions"
          value={formData.instructions}
          onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
          rows={4}
        />
      </div>

      {/* Assessment Description */}
      <div className="form-group">
        <label>Assessment Description</label>
        <textarea
          placeholder="Enter Description"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          rows={4}
        />
      </div>

      {/* Additional Fields (Optional) */}
      <div className="form-row">
        <div className="form-group">
          <label>Passing Score (%)</label>
          <input
            type="number"
            value={formData.passingScore}
            onChange={(e) => setFormData({ ...formData, passingScore: parseFloat(e.target.value) })}
            min="0"
            max="100"
          />
        </div>
        <div className="form-group">
          <label>Max Attempts</label>
          <input
            type="number"
            value={formData.maxAttempts}
            onChange={(e) => setFormData({ ...formData, maxAttempts: parseInt(e.target.value) })}
            min="1"
          />
        </div>
      </div>

      {/* Next Button */}
      <div className="actions">
        <button
          className="next-btn"
          onClick={handleNext}
          disabled={loading || !formData.title || !formData.courseId}
        >
          {loading ? 'Creating...' : 'Next'}
        </button>
      </div>
    </div>
  );
}
```

### 5. Questions Tab

**Features**:

- Display current question library
- Filter by type, difficulty, and category
- Add questions to assessment
- "Create Question" button

**Implementation**:

```jsx
// QuestionsTab.tsx
import { useState, useEffect } from 'react';

interface Question {
  questionId: string;
  questionText: string;
  questionType: string;
  difficultyLevel: string;
  category: string;
  points: number;
}

interface QuestionsTabProps {
  assessmentId: string;
  onNext: () => void;
  onBack: () => void;
}

function QuestionsTab({ assessmentId, onNext, onBack }: QuestionsTabProps) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedQuestions, setSelectedQuestions] = useState<string[]>([]);
  const [addedQuestions, setAddedQuestions] = useState<any[]>([]);
  const [filters, setFilters] = useState({
    questionType: 'all',
    difficultyLevel: 'all',
    category: 'all',
    search: '',
  });
  const [loading, setLoading] = useState(false);

  // Fetch question library
  useEffect(() => {
    fetchQuestions();
  }, [filters]);

  // Fetch added questions
  useEffect(() => {
    fetchAddedQuestions();
  }, [assessmentId]);

  const fetchQuestions = async () => {
    const params = new URLSearchParams({
      page: '1',
      limit: '50',
      ...(filters.questionType !== 'all' && { questionType: filters.questionType }),
      ...(filters.difficultyLevel !== 'all' && { difficultyLevel: filters.difficultyLevel }),
      ...(filters.category !== 'all' && { category: filters.category }),
      ...(filters.search && { search: filters.search }),
    });

    const response = await fetch(`/api/question-library?${params}`);
    const data = await response.json();
    setQuestions(data.items || []);
  };

  const fetchAddedQuestions = async () => {
    const response = await fetch(`/api/exams/${assessmentId}`);
    const data = await response.json();
    setAddedQuestions(data.questions || []);
  };

  const handleAddQuestions = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `/api/question-library/exams/${assessmentId}/add-questions`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            questionIds: selectedQuestions,
            points: 10,
          }),
        }
      );

      if (response.ok) {
        setSelectedQuestions([]);
        await fetchAddedQuestions();
      }
    } catch (err) {
      console.error('Failed to add questions:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveQuestion = async (questionId: string) => {
    try {
      await fetch(`/api/exams/questions/${questionId}`, {
        method: 'DELETE',
      });
      await fetchAddedQuestions();
    } catch (err) {
      console.error('Failed to remove question:', err);
    }
  };

  return (
    <div className="questions-tab">
      <div className="content-layout">
        {/* Left Side: Question Library */}
        <div className="question-library">
          <div className="library-header">
            <h3>Current Question Library</h3>
            <button
              className="create-question-btn"
              onClick={() => window.open('/admin/question-library/create', '_blank')}
            >
              Create Question
            </button>
          </div>

          {/* Filters */}
          <div className="filters">
            <select
              value={filters.questionType}
              onChange={(e) => setFilters({ ...filters, questionType: e.target.value })}
            >
              <option value="all">All Types</option>
              <option value="multiple_choice">Multiple Choice</option>
              <option value="true_false">True/False</option>
              <option value="short_answer">Short Answer</option>
              <option value="likert_scale">Likert Scale</option>
              <option value="ranking">Ranking</option>
              <option value="rating">Rating</option>
              <option value="single_choice">Single Choice</option>
              <option value="text">Text</option>
              <option value="long_text">Long Text</option>
              <option value="fill_in_the_blank">Fill in the Blank</option>
            </select>

            <select
              value={filters.difficultyLevel}
              onChange={(e) => setFilters({ ...filters, difficultyLevel: e.target.value })}
            >
              <option value="all">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>

            <select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            >
              <option value="all">All Categories</option>
              <option value="programming">Programming</option>
              <option value="mathematics">Mathematics</option>
              <option value="science">Science</option>
              <option value="general">General</option>
            </select>

            <input
              type="text"
              placeholder="Search questions..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
          </div>

          {/* Question List */}
          <div className="question-list">
            {questions.map((question) => (
              <div key={question.questionId} className="question-item">
                <input
                  type="checkbox"
                  checked={selectedQuestions.includes(question.questionId)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedQuestions([...selectedQuestions, question.questionId]);
                    } else {
                      setSelectedQuestions(
                        selectedQuestions.filter((id) => id !== question.questionId)
                      );
                    }
                  }}
                />
                <div className="question-content">
                  <p className="question-text">{question.questionText}</p>
                  <div className="question-meta">
                    <span className="type">{question.questionType}</span>
                    <span className="difficulty">{question.difficultyLevel}</span>
                    <span className="category">{question.category}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Add Button */}
          <button
            className="add-selected-btn"
            onClick={handleAddQuestions}
            disabled={selectedQuestions.length === 0 || loading}
          >
            Add Selected Questions ({selectedQuestions.length})
          </button>
        </div>

        {/* Right Side: Added Questions */}
        <div className="added-questions">
          <h3>Added Questions ({addedQuestions.length})</h3>
          <div className="added-list">
            {addedQuestions.map((q, index) => (
              <div key={q.questionId} className="added-question">
                <span className="order">{index + 1}.</span>
                <span className="text">
                  {q.questionLibrary?.questionText || 'Question'}
                </span>
                <button
                  className="remove-btn"
                  onClick={() => handleRemoveQuestion(q.questionId)}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="actions">
        <button className="back-btn" onClick={onBack}>
          Back
        </button>
        <button
          className="next-btn"
          onClick={onNext}
          disabled={addedQuestions.length === 0}
        >
          Next
        </button>
      </div>
    </div>
  );
}
```

### 6. Preview & Publish Tab

**Features**:

- Display created questions
- Show total questions
- Show total estimated time
- Save and Back buttons

**Implementation**:

```jsx
// PreviewPublishTab.tsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

interface PreviewPublishTabProps {
  assessmentId: string;
  onBack: () => void;
}

function PreviewPublishTab({ assessmentId, onBack }: PreviewPublishTabProps) {
  const navigate = useNavigate();
  const [assessment, setAssessment] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchAssessment();
  }, [assessmentId]);

  const fetchAssessment = async () => {
    const response = await fetch(`/api/exams/${assessmentId}`);
    const data = await response.json();
    setAssessment(data);
  };

  const handlePublish = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/exams/${assessmentId}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ publishNow: true }),
      });

      if (response.ok) {
        alert('Assessment published successfully!');
        navigate('/admin/assessments');
      }
    } catch (err) {
      console.error('Failed to publish:', err);
      alert('Failed to publish assessment');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveDraft = () => {
    // Assessment is already saved as draft
    navigate('/admin/assessments');
  };

  if (!assessment) return <div>Loading...</div>;

  const totalQuestions = assessment.questions?.length || 0;
  const totalTime = assessment.duration;
  const totalPoints = assessment.questions?.reduce(
    (sum: number, q: any) => sum + (q.points || 0),
    0
  ) || 0;

  return (
    <div className="preview-publish-tab">
      {/* Assessment Summary */}
      <div className="summary-cards">
        <div className="summary-card">
          <h4>Total Questions</h4>
          <p className="value">{totalQuestions}</p>
        </div>
        <div className="summary-card">
          <h4>Total Estimated Time</h4>
          <p className="value">{totalTime} minutes</p>
        </div>
        <div className="summary-card">
          <h4>Total Points</h4>
          <p className="value">{totalPoints}</p>
        </div>
      </div>

      {/* Assessment Details Preview */}
      <div className="details-preview">
        <h3>{assessment.title}</h3>
        <p className="description">{assessment.description}</p>
        <div className="meta">
          <span>Type: {assessment.examCategory.replace('_', ' ')}</span>
          <span>Passing Score: {assessment.passingScore}%</span>
          <span>Max Attempts: {assessment.maxAttempts}</span>
        </div>
        {assessment.instructions && (
          <div className="instructions">
            <h4>Instructions:</h4>
            <p>{assessment.instructions}</p>
          </div>
        )}
      </div>

      {/* Questions Preview */}
      <div className="questions-preview">
        <h3>Questions</h3>
        <div className="question-list">
          {assessment.questions?.map((q: any, index: number) => (
            <div key={q.questionId} className="question-preview">
              <div className="question-header">
                <span className="number">Question {index + 1}</span>
                <span className="points">{q.points} points</span>
              </div>
              <p className="question-text">
                {q.questionLibrary?.questionText || 'Question text'}
              </p>
              <div className="question-meta">
                <span>{q.questionLibrary?.questionType}</span>
                <span>{q.questionLibrary?.difficultyLevel}</span>
                <span>{q.questionLibrary?.category}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="actions">
        <button className="back-btn" onClick={onBack}>
          Back
        </button>
        <button className="save-draft-btn" onClick={handleSaveDraft}>
          Save as Draft
        </button>
        <button
          className="publish-btn"
          onClick={handlePublish}
          disabled={loading || totalQuestions === 0}
        >
          {loading ? 'Publishing...' : 'Publish'}
        </button>
      </div>
    </div>
  );
}
```

## Simplified API Usage

### Minimal Request Format

With the new safe defaults implementation, the frontend only needs to send essential fields:

```typescript
// Pre-Assessment Request
const preAssessmentData = {
  title: 'JavaScript Pre-Assessment',
  courseId: 'course-uuid',
  duration: 30,
  description: 'Test your knowledge',
  instructions: 'Take your time',
  examCategory: 'pre_assessment',
};

// Post-Assessment Request
const postAssessmentData = {
  title: 'JavaScript Post-Assessment',
  courseId: 'course-uuid',
  duration: 45,
  description: 'Measure your progress',
  instructions: 'Apply what you learned',
  examCategory: 'post_assessment',
};
```

### Automatic Defaults Applied

The backend automatically applies these safe defaults:

- `examType`: "proctored"
- `maxAttempts`: 1
- `passingScore`: 0 (no passing required)
- `examScore`: 100
- `examDate`: 1 year from creation

## API Endpoints Reference

### Base URL

All endpoints are relative to your API base URL (e.g., `/api`)

### Key Endpoints

| Method   | Endpoint                                        | Description                     |
| -------- | ----------------------------------------------- | ------------------------------- |
| `POST`   | `/exams`                                        | Create assessment               |
| `GET`    | `/exams`                                        | Get all assessments             |
| `GET`    | `/exams/:id`                                    | Get assessment details          |
| `PATCH`  | `/exams/:id`                                    | Update assessment               |
| `DELETE` | `/exams/:id`                                    | Delete assessment               |
| `POST`   | `/exams/:id/publish`                            | Publish assessment              |
| `GET`    | `/question-library`                             | Get question library            |
| `POST`   | `/question-library`                             | Create new question             |
| `POST`   | `/question-library/exams/:examId/add-questions` | Add questions to assessment     |
| `DELETE` | `/exams/questions/:questionId`                  | Remove question from assessment |

## Request/Response Examples

### Create Assessment

```typescript
// Request
POST /api/exams
{
  "title": "JavaScript Pre-Assessment",
  "description": "Test your knowledge",
  "examType": "proctored",
  "examCategory": "pre_assessment", // or "post_assessment"
  "courseId": "course-uuid",
  "duration": 30,
  "instructions": "Take your time",
  "passingScore": 60,
  "maxAttempts": 1,
  "examScore": 100,
  "examDate": "2025-02-15T10:00:00Z"
}

// Response
{
  "examId": "assessment-uuid",
  "title": "JavaScript Pre-Assessment",
  "examCategory": "pre_assessment",
  "status": "draft",
  // ... other fields
}
```

### Get Question Library

```typescript
// Request
GET /api/question-library?category=programming&difficultyLevel=easy&limit=20

// Response
{
  "items": [
    {
      "questionId": "question-uuid",
      "questionText": "What is JavaScript?",
      "questionType": "multiple_choice",
      "difficultyLevel": "easy",
      "category": "programming",
      "points": 5,
      "options": { "choices": ["A", "B", "C", "D"] },
      "correctAnswer": { "answer": "A" },
      "isActive": true
    }
  ],
  "total": 45
}
```

### Add Questions to Assessment

```typescript
// Request
POST /api/question-library/exams/:examId/add-questions
{
  "questionIds": ["q1-uuid", "q2-uuid", "q3-uuid"],
  "points": 10
}

// Response
{
  "message": "Questions added successfully",
  "addedCount": 3,
  "questions": [
    {
      "questionId": "exam-question-uuid",
      "examId": "assessment-uuid",
      "questionLibraryId": "q1-uuid",
      "order": 1,
      "points": 10
    }
  ]
}
```

## Error Handling

### Duplicate Assessment Error

```typescript
// Response when trying to create duplicate pre/post assessment
{
  "statusCode": 409,
  "message": "A Pre-assessment already exists for this course. Only one pre-assessment is allowed per course.",
  "error": "Conflict"
}
```

Handle this error in your UI:

```jsx
try {
  const response = await fetch('/api/exams', {
    method: 'POST',
    body: JSON.stringify(formData),
  });

  if (!response.ok) {
    const error = await response.json();
    if (response.status === 409) {
      alert(error.message); // Show user-friendly error
      // Optionally redirect to edit existing assessment
    }
  }
} catch (err) {
  console.error(err);
}
```

## Styling Recommendations

Based on the Figma design you provided, use these key styles:

```css
/* Tab Navigation */
.tabs {
  display: flex;
  gap: 2rem;
  border-bottom: 2px solid #e5e7eb;
  margin-bottom: 2rem;
}

.tabs button {
  padding: 1rem 0;
  border: none;
  background: none;
  color: #6b7280;
  font-weight: 500;
  cursor: pointer;
  position: relative;
}

.tabs button.active {
  color: #3b82f6;
}

.tabs button.active::after {
  content: '';
  position: absolute;
  bottom: -2px;
  left: 0;
  right: 0;
  height: 2px;
  background: #3b82f6;
}

/* Form Groups */
.form-group {
  margin-bottom: 1.5rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
  color: #374151;
}

.form-group input[readonly],
.form-group input[disabled] {
  background: #f3f4f6;
  cursor: not-allowed;
  color: #6b7280;
}

/* Question Cards */
.question-item {
  display: flex;
  gap: 1rem;
  padding: 1rem;
  border: 1px solid #e5e7eb;
  border-radius: 0.5rem;
  margin-bottom: 0.75rem;
  cursor: pointer;
}

.question-item:hover {
  background: #f9fafb;
}

/* Action Buttons */
.actions {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
  margin-top: 2rem;
  padding-top: 2rem;
  border-top: 1px solid #e5e7eb;
}

.next-btn,
.publish-btn {
  background: #3b82f6;
  color: white;
  padding: 0.75rem 2rem;
  border: none;
  border-radius: 0.5rem;
  font-weight: 500;
  cursor: pointer;
}

.next-btn:hover,
.publish-btn:hover {
  background: #2563eb;
}

.next-btn:disabled {
  background: #9ca3af;
  cursor: not-allowed;
}
```

## Testing Checklist

- [ ] Can create pre-assessment
- [ ] Can create post-assessment
- [ ] Assessment type is read-only after selection
- [ ] Can select course from dropdown
- [ ] Can navigate between tabs
- [ ] Question library displays correctly
- [ ] Can filter questions by type, difficulty, category
- [ ] Can select and add questions
- [ ] Can remove added questions
- [ ] Preview shows correct summary
- [ ] Can save as draft
- [ ] Can publish assessment
- [ ] Error handling for duplicate assessments
- [ ] Cannot create duplicate pre-assessment for same course
- [ ] Cannot create duplicate post-assessment for same course

## Additional Notes

1. **Reuse Components**: You likely already have exam components that can be adapted for assessments
2. **Question Library**: The question library module exists and is fully functional
3. **Validation**: The backend handles uniqueness validation automatically
4. **Assessment Type**: Keep it read-only on the frontend after initial selection
5. **Course Association**: Assessments are automatically mapped to courses via the `courseId` field

## Support Documentation

For more details, refer to:

- [Pre/Post Assessment API Documentation](./pre-post-assessment-api.md)
- [Question Library API](./question-library-api.md)
- [Exam Module API](./exam-module-api.md)

---

**Questions?** If you encounter any issues or need clarification on the API, please refer to the API documentation or contact the backend team.
