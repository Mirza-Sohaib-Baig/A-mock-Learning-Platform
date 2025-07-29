# Question Categories Integration Guide

## Overview
This guide explains how to implement question categories in your frontend application for the exam system.

## Backend Changes Made

### 1. Database Schema
- Added `category` column to `exam_questions` table
- Created `question_category_enum` with 16 predefined categories
- Added index for better query performance

### 2. API Endpoints
- `GET /api/exams/:id/questions` - Get all questions for an exam
- `GET /api/exams/:id/questions/category/:category` - Get questions by category
- `GET /api/exams/questions/categories` - Get all available categories
- `POST /api/exams/:id/questions` - Create question with category

## Frontend Implementation Guide

### Step 1: Fetch Question Categories

```typescript
// API call to get all categories
const fetchCategories = async () => {
  try {
    const response = await fetch('/api/exams/questions/categories', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    const data = await response.json();
    return data.data; // Array of category objects
  } catch (error) {
    console.error('Failed to fetch categories:', error);
  }
};


```

### Step 2: Create Category Selector Component

```tsx
// components/CategorySelector.tsx
import React from 'react';

interface Category {
  key: string;
  value: string;
  label: string;
}

interface CategorySelectorProps {
  categories: Category[];
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  showAll?: boolean;
}

const CategorySelector: React.FC<CategorySelectorProps> = ({
  categories,
  selectedCategory,
  onCategoryChange,
  showAll = true
}) => {
  return (
    <div className="category-selector">
      <label htmlFor="category">Question Category:</label>
      <select
        id="category"
        value={selectedCategory}
        onChange={(e) => onCategoryChange(e.target.value)}
        className="form-select"
      >
        {showAll && (
          <option value="">All Categories</option>
        )}
        {categories.map((category) => (
          <option key={category.value} value={category.value}>
            {category.label}
          </option>
        ))}
      </select>
    </div>
  );
};

export default CategorySelector;
```

### Step 3: Update Question Form

```tsx
// components/QuestionForm.tsx
import React, { useState, useEffect } from 'react';
import CategorySelector from './CategorySelector';

interface QuestionFormProps {
  examId: string;
  onSubmit: (questionData: any) => void;
  initialData?: any;
}

const QuestionForm: React.FC<QuestionFormProps> = ({
  examId,
  onSubmit,
  initialData
}) => {
  const [categories, setCategories] = useState([]);
  const [formData, setFormData] = useState({
    questionText: '',
    questionType: 'multiple_choice',
    difficultyLevel: 'medium',
    category: 'general',
    order: 1,
    options: {},
    correctAnswer: {},
    explanation: '',
    isRequired: false,
    ...initialData
  });

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/exams/questions/categories', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await response.json();
      setCategories(data.data);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="question-form">
      <div className="form-group">
        <label>Question Text:</label>
        <textarea
          value={formData.questionText}
          onChange={(e) => setFormData({...formData, questionText: e.target.value})}
          required
        />
      </div>

      <div className="form-group">
        <label>Question Type:</label>
        <select
          value={formData.questionType}
          onChange={(e) => setFormData({...formData, questionType: e.target.value})}
        >
          <option value="multiple_choice">Multiple Choice</option>
          <option value="true_false">True/False</option>
          <option value="essay">Essay</option>
          <option value="short_answer">Short Answer</option>
          <option value="fill_in_the_blank">Fill in the Blank</option>
          <option value="numerical">Numerical</option>
        </select>
      </div>

      <div className="form-group">
        <label>Difficulty Level:</label>
        <select
          value={formData.difficultyLevel}
          onChange={(e) => setFormData({...formData, difficultyLevel: e.target.value})}
        >
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
      </div>

      <CategorySelector
        categories={categories}
        selectedCategory={formData.category}
        onCategoryChange={(category) => setFormData({...formData, category})}
        showAll={false}
      />

      <div className="form-group">
        <label>Order:</label>
        <input
          type="number"
          min="1"
          value={formData.order}
          onChange={(e) => setFormData({...formData, order: parseInt(e.target.value)})}
          required
        />
      </div>

      {/* Options for multiple choice */}
      {formData.questionType === 'multiple_choice' && (
        <div className="form-group">
          <label>Options:</label>
          {['A', 'B', 'C', 'D'].map((option) => (
            <div key={option} className="option-input">
              <input
                type="text"
                placeholder={`Option ${option}`}
                value={formData.options[option] || ''}
                onChange={(e) => setFormData({
                  ...formData,
                  options: {...formData.options, [option]: e.target.value}
                })}
              />
            </div>
          ))}
        </div>
      )}

      <div className="form-group">
        <label>Correct Answer:</label>
        <input
          type="text"
          value={formData.correctAnswer.answer || ''}
          onChange={(e) => setFormData({
            ...formData,
            correctAnswer: {...formData.correctAnswer, answer: e.target.value}
          })}
        />
      </div>

      <div className="form-group">
        <label>Explanation:</label>
        <textarea
          value={formData.explanation}
          onChange={(e) => setFormData({...formData, explanation: e.target.value})}
        />
      </div>

      <div className="form-group">
        <label>
          <input
            type="checkbox"
            checked={formData.isRequired}
            onChange={(e) => setFormData({...formData, isRequired: e.target.checked})}
          />
          Required Question
        </label>
      </div>

      <button type="submit" className="btn btn-primary">
        {initialData ? 'Update Question' : 'Add Question'}
      </button>
    </form>
  );
};

export default QuestionForm;
```

### Step 4: Questions List with Category Filtering

```tsx
// components/QuestionsList.tsx
import React, { useState, useEffect } from 'react';
import CategorySelector from './CategorySelector';

interface QuestionsListProps {
  examId: string;
}

const QuestionsList: React.FC<QuestionsListProps> = ({ examId }) => {
  const [questions, setQuestions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchCategories();
    fetchQuestions();
  }, [examId]);

  useEffect(() => {
    if (selectedCategory) {
      fetchQuestionsByCategory();
    } else {
      fetchQuestions();
    }
  }, [selectedCategory]);

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/exams/questions/categories', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await response.json();
      setCategories(data.data);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/exams/${examId}/questions`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await response.json();
      setQuestions(data.data);
    } catch (error) {
      console.error('Failed to fetch questions:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchQuestionsByCategory = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/exams/${examId}/questions/category/${selectedCategory}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await response.json();
      setQuestions(data.data);
    } catch (error) {
      console.error('Failed to fetch questions by category:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryLabel = (categoryValue: string) => {
    const category = categories.find(cat => cat.value === categoryValue);
    return category ? category.label : categoryValue;
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'text-success';
      case 'medium': return 'text-warning';
      case 'hard': return 'text-danger';
      default: return 'text-muted';
    }
  };

  return (
    <div className="questions-list">
      <div className="questions-header">
        <h3>Questions ({questions.length})</h3>
        <CategorySelector
          categories={categories}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          showAll={true}
        />
      </div>

      {loading ? (
        <div className="loading">Loading questions...</div>
      ) : (
        <div className="questions-grid">
          {questions.map((question, index) => (
            <div key={question.questionId} className="question-card">
              <div className="question-header">
                <span className="question-number">Q{index + 1}</span>
                <span className={`difficulty ${getDifficultyColor(question.difficultyLevel)}`}>
                  {question.difficultyLevel}
                </span>
                <span className="category">{getCategoryLabel(question.category)}</span>
              </div>
              
              <div className="question-content">
                <p className="question-text">{question.questionText}</p>
                
                {question.questionType === 'multiple_choice' && question.options && (
                  <div className="options">
                    {Object.entries(question.options).map(([key, value]) => (
                      <div key={key} className="option">
                        <strong>{key}:</strong> {value}
                      </div>
                    ))}
                  </div>
                )}
                
                <div className="question-meta">
                  <span className="type">{question.questionType}</span>
                  <span className="order">Order: {question.order}</span>
                  {question.isRequired && <span className="required">Required</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default QuestionsList;
```

## API Usage Examples

### 1. Create Question with Category

```bash
curl 'http://localhost:3000/api/exams/6dde0e16-2179-48f8-a006-9b505e1fa185/questions' \
  -X 'POST' \
  -H 'Authorization: Bearer YOUR_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "questionText": "What is the chemical formula for water?",
    "questionType": "multiple_choice",
    "difficultyLevel": "easy",
    "category": "chemistry",
    "order": 1,
    "options": {
      "A": "H2O",
      "B": "CO2", 
      "C": "O2",
      "D": "N2"
    },
    "correctAnswer": {
      "answer": "A",
      "explanation": "Water is composed of two hydrogen atoms and one oxygen atom"
    },
    "explanation": "H2O represents two hydrogen atoms bonded to one oxygen atom",
    "isRequired": true
  }'
```

### 2. Get Questions by Category

```bash
curl 'http://localhost:3000/api/exams/6dde0e16-2179-48f8-a006-9b505e1fa185/questions/category/chemistry' \
  -H 'Authorization: Bearer YOUR_TOKEN'
```

### 3. Get All Categories

```bash
curl 'http://localhost:3000/api/exams/questions/categories' \
  -H 'Authorization: Bearer YOUR_TOKEN'
```

## Available Categories

- `general` - General questions
- `science` - Science questions
- `mathematics` - Math questions
- `programming` - Programming questions
- `literature` - Literature questions
- `history` - History questions
- `geography` - Geography questions
- `physics` - Physics questions
- `chemistry` - Chemistry questions
- `biology` - Biology questions
- `computer_science` - Computer Science questions
- `business` - Business questions
- `economics` - Economics questions
- `psychology` - Psychology questions
- `sociology` - Sociology questions
- `other` - Other categories

## Migration Required

Run the migration to add the category field:

```bash
npm run typeorm -- migration:run -d data-source.ts
```

This will create the `AddCategoryToQuestions1752764032222` migration.

## Benefits

1. **Better Organization**: Questions can be categorized by subject/topic
2. **Filtering**: Users can filter questions by category
3. **Analytics**: Track performance by category
4. **Question Bank**: Build reusable question libraries by category
5. **Curriculum Alignment**: Align questions with course curriculum

## Next Steps

1. Run the migration
2. Implement the frontend components
3. Test the category functionality
4. Add category-based analytics
5. Consider adding subcategories if needed 