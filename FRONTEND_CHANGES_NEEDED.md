# Frontend Changes Needed for Pre-Assessment Booking

## Summary

The backend now supports pre-assessments **without timeslots**. The frontend needs to be updated to:

1. Remove the check that requires timeslots for pre-assessments
2. Allow booking pre-assessments with empty/null `timeslotId`
3. Remove the error message "Pre-assessment requires timeslots to be configured"

## Required Frontend Changes

### 1. Remove Timeslot Requirement Check for Pre-Assessments

**Location:** Likely in the exam booking component/page (e.g., `page.tsx`, `use-exam-booking.ts`)

**Current Issue:** The frontend is checking if timeslots exist before allowing pre-assessment booking and showing the error: "Pre-assessment requires timeslots to be configured. Please contact your instructor."

**Fix:** Remove or update the validation logic to:

- **Allow** pre-assessments to be booked **without** timeslots
- **Only require** timeslots for regular exams (not pre-assessments)

**Example Fix:**

```typescript
// ❌ REMOVE THIS CHECK:
if (
  (exam.examCategory === 'pre_assessment' && !timeslots) ||
  timeslots.length === 0
) {
  throw new Error(
    'Pre-assessment requires timeslots to be configured. Please contact your instructor.',
  );
}

// ✅ REPLACE WITH:
// Pre-assessments don't require timeslots - allow booking without them
if (
  exam.examCategory !== 'pre_assessment' &&
  (!timeslots || timeslots.length === 0)
) {
  throw new Error('Please select a timeslot for this exam.');
}
```

### 2. Update Booking Request for Pre-Assessments

**Location:** Booking API call (e.g., `use-exam-booking.ts`)

**Current Issue:** The frontend might be sending `timeslotId: ""` (empty string) which should work, but it's better to send `null` or omit the field.

**Fix:** For pre-assessments, send:

- `timeslotId: null` OR
- Omit the `timeslotId` field entirely

**Example Fix:**

```typescript
const bookExam = async (
  examId: string,
  courseId: string,
  timeslotId?: string,
) => {
  const isPreAssessment = exam.examCategory === 'pre_assessment';

  const bookingData = {
    examId,
    courseId,
    // For pre-assessments, don't send timeslotId (or send null)
    // For regular exams, timeslotId is required
    ...(isPreAssessment ? {} : { timeslotId }),
  };

  // Or explicitly:
  // ...(isPreAssessment ? { timeslotId: null } : { timeslotId }),

  await api.post('/exams/bookings', bookingData);
};
```

### 3. Update UI to Show Pre-Assessments Differently

**Location:** Exam booking UI component

**Fix:** Update the UI to:

- **Don't show** timeslot selection for pre-assessments
- **Show** a message like "Pre-assessment - Available anytime" or similar
- **Only show** timeslot selection for regular exams

**Example:**

```typescript
{exam.examCategory === 'pre_assessment' ? (
  <div className="info-message">
    Pre-assessment - You can start this assessment anytime after booking.
  </div>
) : (
  <TimeslotSelector
    timeslots={timeslots}
    onSelect={setSelectedTimeslot}
  />
)}
```

### 4. Handle Backend Error Messages

**Location:** Error handling in booking logic

**Fix:** The backend will return specific error messages. Make sure the frontend displays them correctly:

- `"User is not enrolled in this course or enrollment is not active"` - User needs to enroll first
- `"timeslotId is required for regular exams"` - User forgot to select a timeslot for a regular exam
- `"Exam is not available for booking"` - Exam is not published or inactive

## Testing Checklist

- [ ] Pre-assessment can be booked without selecting a timeslot
- [ ] Regular exams still require timeslot selection
- [ ] No "Pre-assessment requires timeslots" error appears
- [ ] Booking succeeds for pre-assessments with null/empty timeslotId
- [ ] UI doesn't show timeslot selector for pre-assessments
- [ ] Error messages from backend are displayed correctly

## Backend API Behavior

The backend now:

- ✅ Accepts `timeslotId: null` for pre-assessments
- ✅ Accepts `timeslotId: ""` (empty string) for pre-assessments
- ✅ Accepts `timeslotId` omitted for pre-assessments
- ✅ Still requires `timeslotId` for regular exams
- ✅ Returns proper error messages for validation failures

## Notes

- The backend migration has been run successfully
- The backend code is ready and tested
- The only remaining issue is the frontend validation logic that needs to be updated
