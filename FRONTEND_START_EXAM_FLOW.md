# Frontend: Starting Exam After Booking

## Issue
After successfully booking a pre-assessment, clicking "Begin" doesn't take the user to answer questions.

## Backend Flow

The backend has two separate steps:

### Step 1: Book the Exam
**Endpoint:** `POST /api/exams/bookings`
**Request:**
```json
{
  "courseId": "c4e9884a-5ffd-4450-b644-b39d97874a01",
  "examId": "80b32969-e202-4e01-b8d4-0889c8030078",
  "timeslotId": null  // null for pre-assessments
}
```

**Response (201 Created):**
```json
{
  "bookingId": "abc-123-def-456",
  "userId": "...",
  "examId": "80b32969-e202-4e01-b8d4-0889c8030078",
  "courseId": "c4e9884a-5ffd-4450-b644-b39d97874a01",
  "timeslotId": null,
  "status": "booked",
  "bookingDate": "2025-11-07T05:32:54.163Z",
  "exam": { ... },
  "course": { ... },
  "timeslot": null
}
```

### Step 2: Start the Exam (REQUIRED)
**Endpoint:** `POST /api/exams/attempt/start`
**Request:**
```json
{
  "examId": "80b32969-e202-4e01-b8d4-0889c8030078",
  "bookingId": "abc-123-def-456"  // From Step 1 response
}
```

**Response (201 Created):**
```json
{
  "instanceId": "instance-123",
  "examId": "80b32969-e202-4e01-b8d4-0889c8030078",
  "currentQuestion": { ... },
  "questionNumber": 1,
  "totalQuestions": 10,
  "timeRemaining": 1800,
  "status": "started",
  ...
}
```

## Frontend Implementation

After booking succeeds, the frontend MUST:

1. **Extract `bookingId` from the booking response**
2. **Call the start exam endpoint** with `examId` and `bookingId`
3. **Navigate to the exam questions page** using the `instanceId` from the start response

### Example Code

```typescript
const handleBeginExam = async () => {
  try {
    // Step 1: Book the exam (or get existing booking)
    const bookingResponse = await bookExam({
      courseId,
      examId,
      timeslotId: null, // For pre-assessments
    });

    const bookingId = bookingResponse.bookingId;

    // Step 2: Start the exam (REQUIRED - this is what's missing!)
    const startResponse = await startExam({
      examId,
      bookingId,
    });

    // Step 3: Navigate to exam questions page
    const instanceId = startResponse.instanceId;
    router.push(`/exam/${examId}/attempt/${instanceId}`);
    
    // Or navigate to the first question
    router.push(`/exam/${examId}/attempt/${instanceId}/question/1`);
    
  } catch (error) {
    console.error('Error starting exam:', error);
    // Show error message
  }
};
```

## API Client Functions Needed

```typescript
// In your API client (e.g., exam-booking-api.ts)
export const startExam = async (data: {
  examId: string;
  bookingId: string;
}) => {
  const response = await api.post('/exams/attempt/start', data);
  return response.data;
};
```

## Why This Is Needed

- **Booking** = Reserving a spot to take the exam
- **Starting** = Actually beginning the exam attempt and creating an exam instance
- The exam instance is what tracks:
  - Current question
  - Answers
  - Time remaining
  - Progress

Without calling the start endpoint, there's no exam instance, so there's nothing to navigate to!

## Current Issue

The frontend is likely:
1. ✅ Booking the exam successfully
2. ❌ NOT calling the start exam endpoint
3. ❌ NOT navigating to the exam questions page

## Fix

Add the start exam call after booking succeeds, then navigate using the returned `instanceId`.



