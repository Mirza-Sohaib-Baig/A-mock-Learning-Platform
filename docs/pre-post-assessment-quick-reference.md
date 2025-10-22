# Pre/Post Assessment Quick Reference

## 🚀 Quick Start for Frontend Developers

### Key Differences from Regular Exams

| Aspect           | Regular Exam              | Pre/Post Assessment                       |
| ---------------- | ------------------------- | ----------------------------------------- |
| `examCategory`   | `'quiz'`, `'final'`, etc. | `'pre_assessment'` or `'post_assessment'` |
| Count per course | Multiple allowed          | **Only ONE of each type**                 |
| Type field       | User selects              | **Read-only after selection**             |
| Validation       | Standard                  | Returns 409 on duplicate                  |

---

## 📡 Essential API Calls

### 1. Create Assessment (Minimal Fields)

```javascript
POST /api/exams
{
  "title": "Course Pre-Assessment",
  "courseId": "course-uuid",
  "duration": 30,
  "instructions": "...",
  "description": "...",
  "examCategory": "pre_assessment" // or "post_assessment"
}
```

**Note:** The following fields are automatically applied by the backend:

- `examType`: "proctored"
- `maxAttempts`: 1
- `passingScore`: 0 (no passing required)
- `examScore`: 100
- `examDate`: 1 year from creation

### 2. Browse Questions

```javascript
GET /api/question-library?category=programming&difficultyLevel=easy&limit=20
```

### 3. Add Questions

```javascript
POST /api/question-library/exams/:examId/add-questions
{
  "questionIds": ["q1", "q2", "q3"],
  "points": 10
}
```

### 4. Publish

```javascript
POST /api/exams/:examId/publish
{
  "publishNow": true
}
```

---

## 🎨 UI Components Needed

### 1. Type Selection Modal

```jsx
<Modal>
  <button onClick={() => create('pre_assessment')}>Pre-Assessment</button>
  <button onClick={() => create('post_assessment')}>Post-Assessment</button>
</Modal>
```

### 2. Assessment Details Form

- Assessment Title (input)
- Assessment Type (read-only showing "Pre-assessment" or "Post-assessment")
- Course (dropdown)
- Duration (number)
- Instructions (textarea)
- Description (textarea)

### 3. Question Library Browser

- Filters: Type, Difficulty, Category
- Search bar
- Checkbox selection
- "Add Selected" button

### 4. Preview Tab

- Total questions count
- Total time
- Question list
- Publish/Save buttons

---

## ⚠️ Error Handling

### Duplicate Assessment (409 Conflict)

```javascript
try {
  const response = await fetch('/api/exams', { method: 'POST', body: ... });
  if (response.status === 409) {
    const error = await response.json();
    alert(error.message); // "A Pre-assessment already exists..."
  }
} catch (err) {
  console.error(err);
}
```

---

## 🔍 Query Filters

### Question Library Filters

```javascript
// All available filters
{
  questionType: 'multiple_choice' | 'true_false' | 'short_answer' | 'all',
  difficultyLevel: 'easy' | 'medium' | 'hard' | 'all',
  category: 'programming' | 'mathematics' | 'science' | 'general' | 'all',
  search: 'search term',
  page: 1,
  limit: 20
}
```

---

## 📝 Complete Workflow

```javascript
// 1. Create assessment
const assessment = await createAssessment({
  examCategory: 'pre_assessment',
  // ... other fields
});

// 2. Fetch questions
const questions = await fetchQuestions({
  category: 'programming',
  difficultyLevel: 'easy',
});

// 3. Add selected questions
await addQuestions(assessment.examId, {
  questionIds: selectedIds,
  points: 10,
});

// 4. Publish
await publishAssessment(assessment.examId);
```

---

## 🧪 Testing Checklist

- [ ] Can create pre-assessment
- [ ] Can create post-assessment
- [ ] Type field is read-only
- [ ] Cannot create duplicate pre-assessment (shows error)
- [ ] Cannot create duplicate post-assessment (shows error)
- [ ] Can filter questions
- [ ] Can add/remove questions
- [ ] Can publish assessment
- [ ] Assessment appears in course

---

## 📚 Full Documentation

- **API Guide**: `docs/pre-post-assessment-api.md`
- **Frontend Guide**: `docs/pre-post-assessment-frontend-guide.md`
- **Question Library**: `docs/question-library-api.md`

---

## 💡 Pro Tips

1. **Reuse existing exam components** - Just change `examCategory`
2. **Make type field read-only** - After user selects pre/post
3. **Handle 409 errors gracefully** - Show user-friendly message
4. **Use question library filters** - Already implemented in backend
5. **Test with different courses** - Ensure uniqueness per course

---

## 🆘 Need Help?

- Check `test-assessment-api.http` for API examples
- Review `PRE_POST_ASSESSMENT_IMPLEMENTATION_SUMMARY.md`
- All endpoints are the same as regular exams!
