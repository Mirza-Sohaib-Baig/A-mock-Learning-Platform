# Rating Question Type Examples

This document provides examples of how to create and use rating questions in the RQ Resilience system.

## Creating a Rating Question

### Basic Rating Question (0-10 scale)

```json
{
  "questionText": "How satisfied are you with this service?",
  "questionType": "rating",
  "isRequired": true,
  "settings": {
    "min": 0,
    "max": 10,
    "step": 1,
    "labels": {
      "min": "Not at all satisfied",
      "middle": "Somewhat satisfied",
      "max": "Completely satisfied"
    },
    "showNumbers": true,
    "allowDecimals": false
  }
}
```

### Custom Scale Rating Question (1-5 scale)

```json
{
  "questionText": "Rate the quality of the training material",
  "questionType": "rating",
  "isRequired": true,
  "settings": {
    "min": 1,
    "max": 5,
    "step": 1,
    "labels": {
      "min": "Poor",
      "middle": "Average",
      "max": "Excellent"
    },
    "showNumbers": true,
    "allowDecimals": false
  }
}
```

### Decimal Rating Question

```json
{
  "questionText": "How confident are you in your skills?",
  "questionType": "rating",
  "isRequired": true,
  "settings": {
    "min": 0,
    "max": 10,
    "step": 0.5,
    "labels": {
      "min": "Not confident",
      "middle": "Moderately confident",
      "max": "Very confident"
    },
    "showNumbers": true,
    "allowDecimals": true
  }
}
```

## Submitting Rating Answers

### Basic Rating Answer

```json
{
  "questionId": "550e8400-e29b-41d4-a716-446655440000",
  "answerValue": {
    "value": 8,
    "comment": "The service was excellent and met all my expectations"
  }
}
```

### Simple Rating Answer (without comment)

```json
{
  "questionId": "550e8400-e29b-41d4-a716-446655440001",
  "answerValue": {
    "value": 5
  }
}
```

### Decimal Rating Answer

```json
{
  "questionId": "550e8400-e29b-41d4-a716-446655440002",
  "answerValue": {
    "value": 7.5,
    "comment": "I'm quite confident but there's still room for improvement"
  }
}
```

## API Endpoints

### Create a Rating Question

```bash
POST /rq-resilience/sections/{sectionId}/questions
Content-Type: application/json
Authorization: Bearer {token}

{
  "questionText": "How would you rate your overall experience?",
  "questionType": "rating",
  "isRequired": true,
  "settings": {
    "min": 0,
    "max": 10,
    "step": 1,
    "labels": {
      "min": "Terrible",
      "max": "Outstanding"
    },
    "showNumbers": true,
    "allowDecimals": false
  }
}
```

### Submit Rating Answers

```bash
POST /rq-resilience/responses/{responseId}/answers
Content-Type: application/json
Authorization: Bearer {token}

[
  {
    "questionId": "550e8400-e29b-41d4-a716-446655440000",
    "answerValue": {
      "value": 9,
      "comment": "This was an amazing experience!"
    }
  }
]
```

## Settings Configuration

### Available Settings

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| `min` | number | 0 | Minimum rating value |
| `max` | number | 10 | Maximum rating value |
| `step` | number | 1 | Step size for the rating scale |
| `labels.min` | string | - | Label for minimum value |
| `labels.middle` | string | - | Label for middle value |
| `labels.max` | string | - | Label for maximum value |
| `showNumbers` | boolean | true | Whether to show numbers on the scale |
| `allowDecimals` | boolean | false | Whether to allow decimal values |

### Validation Rules

- `min` must be less than `max`
- `step` must be a positive number
- Rating scale range cannot exceed 100 points
- If `allowDecimals` is false, only integer values are allowed
- Rating values must be within the min-max range

## Frontend Implementation Examples

### React Component Example

```jsx
import React, { useState } from 'react';

const RatingQuestion = ({ question, onAnswer }) => {
  const [rating, setRating] = useState(null);
  const [comment, setComment] = useState('');

  const { settings } = question;
  const { min = 0, max = 10, step = 1, labels = {} } = settings;

  const handleSubmit = () => {
    onAnswer({
      value: rating,
      comment: comment.trim() || undefined
    });
  };

  return (
    <div className="rating-question">
      <h3>{question.questionText}</h3>
      
      <div className="rating-scale">
        <span className="min-label">{labels.min || min}</span>
        <div className="rating-buttons">
          {Array.from({ length: (max - min) / step + 1 }, (_, i) => {
            const value = min + (i * step);
            const isMiddle = value === (min + max) / 2;
            return (
              <button
                key={value}
                className={`rating-button ${rating === value ? 'selected' : ''}`}
                onClick={() => setRating(value)}
                title={isMiddle && labels.middle ? labels.middle : undefined}
              >
                {value}
              </button>
            );
          })}
        </div>
        <span className="max-label">{labels.max || max}</span>
      </div>
      
      {labels.middle && (
        <div className="middle-label">
          Middle point: {labels.middle}
        </div>
      )}

      <textarea
        placeholder="Optional comment..."
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />

      <button onClick={handleSubmit} disabled={rating === null}>
        Submit Answer
      </button>
    </div>
  );
};
```

### HTML/CSS Example

```html
<div class="rating-question">
  <h3>How satisfied are you with this service?</h3>
  
  <div class="rating-scale">
    <span class="min-label">Not at all satisfied</span>
    <div class="rating-buttons">
      <button class="rating-button" data-value="0">0</button>
      <button class="rating-button" data-value="1">1</button>
      <button class="rating-button" data-value="2">2</button>
      <button class="rating-button" data-value="3">3</button>
      <button class="rating-button" data-value="4">4</button>
      <button class="rating-button" data-value="5">5</button>
      <button class="rating-button" data-value="6">6</button>
      <button class="rating-button" data-value="7">7</button>
      <button class="rating-button" data-value="8">8</button>
      <button class="rating-button" data-value="9">9</button>
      <button class="rating-button" data-value="10">10</button>
    </div>
    <span class="max-label">Completely satisfied</span>
  </div>

  <textarea placeholder="Optional comment..."></textarea>
</div>
```

```css
.rating-question {
  margin: 20px 0;
}

.rating-scale {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 20px 0;
}

.rating-buttons {
  display: flex;
  gap: 5px;
}

.rating-button {
  width: 40px;
  height: 40px;
  border: 2px solid #ddd;
  background: white;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;
}

.rating-button:hover {
  border-color: #007bff;
}

.rating-button.selected {
  background: #007bff;
  color: white;
  border-color: #007bff;
}

.min-label, .max-label {
  font-size: 12px;
  color: #666;
}
```

## Error Handling

### Common Validation Errors

1. **Invalid rating value**: "Rating value must be between 0 and 10"
2. **Decimal not allowed**: "Rating value must be an integer"
3. **Missing settings**: "Rating question requires settings"
4. **Invalid settings**: "Rating min value must be less than max value"

### Error Response Example

```json
{
  "statusCode": 400,
  "message": "Rating value must be between 0 and 10",
  "error": "Bad Request"
}
```
