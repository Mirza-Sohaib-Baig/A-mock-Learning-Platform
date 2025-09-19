# Multi-Select Quiz Response Enhancement

## Overview

The SCORM quiz review API now provides detailed choice-level feedback for multi-select questions. This allows the frontend to render each selected choice with appropriate colors (green for correct, red for incorrect).

## Enhanced Response Format

### Example: Multi-Select Question with Mixed Results

**Question**: "Which of the following are programming languages?" (Correct answers: A, B)
**User Selected**: B, C (One correct, one incorrect)

```json
{
  "questionId": "q1758282628599",
  "questionText": "Which of the following are programming languages?",
  "options": {
    "A": "Python",
    "B": "JavaScript",
    "C": "HTML",
    "D": "CSS"
  },
  "userAnswer": {
    "answer": "B,C",
    "correct": true
  },
  "answerBreakdown": {
    "selectedChoices": ["B", "C"],
    "choiceResults": {
      "A": {
        "selected": false,
        "correct": true
      },
      "B": {
        "selected": true,
        "correct": true
      },
      "C": {
        "selected": true,
        "correct": false
      },
      "D": {
        "selected": false,
        "correct": false
      }
    }
  },
  "isCorrect": false,
  "explanation": "Python and JavaScript are programming languages, while HTML and CSS are markup/styling languages.",
  "points": 1
}
```

## Frontend Implementation Guide

### React Component Example

```jsx
const QuizChoiceRenderer = ({ question }) => {
  const { answerBreakdown, options } = question;

  if (!answerBreakdown) {
    // Single-select question - render normally
    return <SingleSelectChoice question={question} />;
  }

  // Multi-select question with choice breakdown
  return (
    <div className="multi-select-choices">
      {Object.entries(options).map(([choiceKey, choiceText]) => {
        const choiceResult = answerBreakdown.choiceResults[choiceKey];
        const isSelected = choiceResult.selected;
        const isCorrect = choiceResult.correct;

        // Determine styling based on selection and correctness
        let className = 'choice-option';
        let icon = '';

        if (isSelected && isCorrect) {
          className += ' selected-correct'; // Green background
          icon = '✓';
        } else if (isSelected && !isCorrect) {
          className += ' selected-incorrect'; // Red background
          icon = '✗';
        } else if (!isSelected && isCorrect) {
          className += ' unselected-correct'; // Light green border (missed correct answer)
          icon = '○';
        } else {
          className += ' unselected-incorrect'; // Normal styling
          icon = '';
        }

        return (
          <div key={choiceKey} className={className}>
            <span className="choice-letter">{choiceKey}</span>
            <span className="choice-text">{choiceText}</span>
            <span className="choice-icon">{icon}</span>
          </div>
        );
      })}
    </div>
  );
};
```

### CSS Styling

```css
.choice-option {
  padding: 12px;
  margin: 8px 0;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

/* User selected and it was correct */
.selected-correct {
  background-color: #d4edda;
  border-color: #28a745;
  color: #155724;
}

/* User selected but it was incorrect */
.selected-incorrect {
  background-color: #f8d7da;
  border-color: #dc3545;
  color: #721c24;
}

/* User didn't select but it was a correct answer */
.unselected-correct {
  border-color: #28a745;
  border-style: dashed;
  background-color: #f8fff9;
}

/* User didn't select and it wasn't correct (normal) */
.unselected-incorrect {
  /* Default styling */
}

.choice-icon {
  font-weight: bold;
  font-size: 16px;
}
```

## Response Structure Details

### `answerBreakdown` Object

- **`selectedChoices`**: Array of choice keys that the user selected (e.g., `["B", "C"]`)
- **`choiceResults`**: Object mapping each choice key to its selection and correctness status

### `choiceResults` for Each Option

- **`selected`**: Boolean indicating if the user selected this choice
- **`correct`**: Boolean indicating if this choice is a correct answer

### Visual Rendering Logic

| User Action  | Is Correct Answer | Background Color | Icon | Border       |
| ------------ | ----------------- | ---------------- | ---- | ------------ |
| Selected     | Yes               | Green            | ✓    | Green solid  |
| Selected     | No                | Red              | ✗    | Red solid    |
| Not Selected | Yes               | Light green      | ○    | Green dashed |
| Not Selected | No                | Default          | -    | Default      |

## Benefits

1. **Granular Feedback**: Shows exactly which choices were right/wrong
2. **Educational Value**: Highlights missed correct answers
3. **Visual Clarity**: Clear color coding for immediate understanding
4. **Flexible Rendering**: Frontend can customize styling as needed

## Backward Compatibility

- Single-select questions don't include `answerBreakdown`
- Existing functionality remains unchanged
- New field is optional and only present for multi-select questions
