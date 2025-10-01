# Exams API - Valid Timeslots Filtering

## Overview
The Exams API now supports filtering to show only exams that have valid (available and not expired) timeslots. This prevents assignment failures due to expired or full timeslots.

## Updated Endpoint
```
GET /api/exams
```

## New Query Parameter

### `hasValidTimeslots`
- **Type**: Boolean
- **Required**: No
- **Default**: false
- **Description**: Filter exams that have available timeslots (not expired or full)

## Usage Examples

### Get All Exams (Default Behavior)
```bash
GET /api/exams?page=1&limit=10
```
Returns all exams regardless of timeslot availability.

### Get Only Exams with Valid Timeslots
```bash
GET /api/exams?hasValidTimeslots=true&page=1&limit=10
```
Returns only exams that have:
- At least one timeslot
- Timeslot status is "available"
- Timeslot is not full (currentBookings < maxCapacity)
- Timeslot date is in the future

### Combined Filtering
```bash
GET /api/exams?hasValidTimeslots=true&status=published&examType=proctored&page=1&limit=10
```
Returns published proctored exams that have valid timeslots.

## What Makes a Timeslot "Valid"

A timeslot is considered valid if it meets ALL of these criteria:

1. **Exists**: The exam has at least one timeslot
2. **Available Status**: `timeslot.status = 'available'`
3. **Not Full**: `timeslot.currentBookings < timeslot.maxCapacity`
4. **Not Expired**: `timeslot.date > current_date`

## Database Query Logic

When `hasValidTimeslots=true`, the API uses this SQL logic:

```sql
SELECT exam.*
FROM exam
LEFT JOIN exam_timeslots timeslot ON exam.examId = timeslot.examId
WHERE timeslot.examId IS NOT NULL
  AND timeslot.status = 'available'
  AND timeslot.currentBookings < timeslot.maxCapacity
  AND timeslot.date > CURRENT_DATE
GROUP BY exam.examId
```

## Benefits

### ✅ Prevents Assignment Failures
- Only shows exams that can actually be assigned
- Eliminates "timeslot not available" errors
- Reduces failed bulk assignments

### ✅ Better User Experience
- Admins see only actionable exams
- No confusion about why assignments fail
- Clear indication of exam availability

### ✅ Efficient Filtering
- Database-level filtering for performance
- Reduces unnecessary API calls
- Optimized queries with proper indexing

## Integration with Bulk Assignment

### Recommended Workflow

1. **Get Exams with Valid Timeslots**:
```bash
GET /api/exams?hasValidTimeslots=true&status=published
```

2. **Get Eligible Students**:
```bash
POST /api/exams/eligible-students
{
  "examIds": ["exam1", "exam2", "exam3"]
}
```

3. **Bulk Assign with Confidence**:
```bash
POST /api/exams/bulk-assign
{
  "studentIds": ["student1", "student2"],
  "exams": [{"examId": "exam1"}, {"examId": "exam2"}]
}
```

This workflow ensures:
- ✅ All exams have valid timeslots
- ✅ All students are enrolled in relevant courses
- ✅ 100% success rate for bulk assignments

## Updated Eligible Students API

The `POST /api/exams/eligible-students` endpoint now automatically filters out exams without valid timeslots. If you provide exam IDs that don't have valid timeslots, you'll get an error:

```json
{
  "statusCode": 400,
  "message": "Exams not found or have no valid timeslots: exam-id-1, exam-id-2",
  "error": "Bad Request"
}
```

## Frontend Integration

### Exam Selection Dropdown
```javascript
// Get only exams with valid timeslots for selection
const examsResponse = await fetch('/api/exams?hasValidTimeslots=true&status=published');
const exams = examsResponse.data.items;

// Populate dropdown with exams that can actually be assigned
populateExamDropdown(exams);
```

### Admin Interface
```javascript
// Show exams with availability indicator
const exams = await getExams({ hasValidTimeslots: true });

exams.forEach(exam => {
  console.log(`${exam.title} - Available for assignment`);
});
```

## Migration Notes

### Existing Code
Existing API calls without `hasValidTimeslots` parameter will continue to work as before, returning all exams.

### New Implementations
For new implementations, especially bulk assignment features, use `hasValidTimeslots=true` to ensure only assignable exams are shown.

## Performance Considerations

### Database Impact
- Uses efficient LEFT JOIN with GROUP BY
- Proper indexing on exam_timeslots table recommended
- Minimal performance impact when parameter is false

### Caching
Consider caching exam lists with valid timeslots since timeslot availability changes less frequently than exam content.

## Related Endpoints
- `POST /api/exams/eligible-students` - Get students for exams (now filters valid timeslots)
- `POST /api/exams/bulk-assign` - Assign exams to students
- `GET /api/exams/{examId}/timeslots` - Get timeslots for specific exam
