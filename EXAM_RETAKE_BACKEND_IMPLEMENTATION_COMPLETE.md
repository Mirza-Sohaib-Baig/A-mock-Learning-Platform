# Exam Retake Flow Backend Implementation - Complete

## Overview

This document summarizes the backend implementation for the exam retake flow feature that enables proper tracking and enforcement of exam attempt limits.

## Date Completed

November 28, 2025

## Summary of Changes

### 1. Database Migration

**File**: `src/migrations/1764200000000-CreateExamAttemptsTable.ts`

Created a new `exam_attempts` table with the following structure:

- **id** (UUID, Primary Key): Unique identifier for each attempt
- **examId** (UUID, FK to exams): Links to the exam
- **userId** (UUID, FK to lms_user): Links to the user
- **bookingId** (UUID, FK to exam_bookings, nullable): Optional link to booking for proctored exams
- **attemptNumber** (INT): Sequential attempt number (1, 2, 3, etc.)
- **status** (VARCHAR): IN_PROGRESS, SUBMITTED, COMPLETED, EXPIRED, or CANCELLED
- **startedAt** (TIMESTAMPTZ): When the attempt was started
- **submittedAt** (TIMESTAMPTZ, nullable): When the attempt was submitted
- **durationSeconds** (INT, nullable): Time taken in seconds
- **score** (NUMERIC, nullable): Score achieved
- **createdAt**, **updatedAt** (TIMESTAMPTZ): Audit timestamps

**Indexes Created**:

- `idx_exam_attempts_exam_user`: Composite index on (examId, userId) for fast lookups
- `ux_exam_attempts_exam_user_attempt`: Unique index on (examId, userId, attemptNumber) to prevent duplicates
- `idx_exam_attempts_status`: Index on status for filtering
- `idx_exam_attempts_booking`: Index on bookingId for booking-related queries

**Foreign Key Constraints**:

- CASCADE delete when exam or user is deleted
- SET NULL when booking is deleted

### 2. Entity Definition

**File**: `src/modules/exams/entities/exam-attempt.entity.ts`

Created TypeORM entity `ExamAttempt` with:

- All fields matching the database schema
- Relations to User, Exam, and ExamBooking entities
- Enum `ExamAttemptStatus` for type safety
- Proper indexes defined via decorators

### 3. DTOs (Data Transfer Objects)

**Files**:

- `src/modules/exams/dto/start-exam-attempt.dto.ts`
- `src/modules/exams/dto/exam-attempts-response.dto.ts`

**StartExamAttemptDto**:

- Optional `bookingId` field for proctored exams with timeslots

**StartExamAttemptResponseDto**:

- Returns attemptId, attemptNumber, examId, examCategory, examSubtype, and startedAt

**ExamAttemptsSummaryDto**:

- Returns attemptsMade, maxAttempts, remainingAttempts, and canRetake flag

### 4. Service Methods

**File**: `src/modules/exams/services/exams.service.ts`

Added three new service methods with comprehensive error handling:

#### `startExamAttempt(examId, userId, startExamAttemptDto)`

- **Purpose**: Atomically create a new exam attempt with limit enforcement
- **Transaction-based**: Uses QueryRunner with pessimistic locking
- **Validations**:
  - Exam must exist and be published
  - If bookingId provided, validates booking ownership and timeslot timing
  - Counts existing attempts with SELECT FOR UPDATE lock
  - Enforces maxAttempts limit (unless -1 or null for unlimited)
- **Returns**: Attempt details including attemptId and attemptNumber
- **Errors**:
  - 404 if exam not found
  - 400 if exam not published or booking validation fails
  - 409 if max attempts reached

#### `getAttemptsSummary(examId, userId)`

- **Purpose**: Get summary of attempts for UI display
- **Returns**: Number of attempts made, max attempts allowed, remaining attempts, and canRetake flag
- **Handles**: Unlimited attempts (null or -1 maxAttempts)

#### `getUserExamAttempts(examId, userId)`

- **Purpose**: Get detailed list of all attempts
- **Returns**: Array of all ExamAttempt records ordered by attemptNumber

### 5. Controller Endpoints

**File**: `src/modules/exams/controllers/exams.controller.ts`

Added three new REST endpoints:

#### `POST /api/exams/:examId/attempts`

- **Auth**: Required (JwtAuthGuard + RolesGuard)
- **Roles**: Learner, User
- **Body**: Optional bookingId
- **Response**: 201 with attempt details
- **Errors**: 400, 404, 409
- **Purpose**: Start a new exam attempt

#### `GET /api/exams/:examId/attempts/me`

- **Auth**: Required (JwtAuthGuard + RolesGuard)
- **Roles**: Learner, User
- **Response**: 200 with attempts summary
- **Errors**: 404
- **Purpose**: Get attempts summary for displaying remaining attempts

#### `GET /api/exams/:examId/attempts/me/list`

- **Auth**: Required (JwtAuthGuard + RolesGuard)
- **Roles**: Learner, User, Admin, Instructor
- **Response**: 200 with array of all attempts
- **Purpose**: Get detailed history of all attempts

### 6. Module Registration

**File**: `src/modules/exams/exams.module.ts`

- Added `ExamAttempt` entity to TypeOrmModule.forFeature array
- Automatically registers repository for dependency injection

## Technical Implementation Details

### Concurrency Control

The `startExamAttempt` service method uses database transactions with pessimistic locking (`SELECT FOR UPDATE`) to prevent race conditions when multiple requests try to start attempts simultaneously. This ensures that:

1. The count of existing attempts is accurate
2. Two concurrent requests cannot both succeed if only one attempt remains
3. The unique constraint on (examId, userId, attemptNumber) provides additional safety

### Attempt Limit Enforcement

- **Server-side**: Enforced in the database transaction before creating attempt
- **Values**:
  - `null`: Unlimited attempts
  - `-1`: Unlimited attempts (legacy)
  - `> 0`: Specific number of attempts allowed
- **Error**: Returns 409 Conflict when limit reached

### Booking Validation

When a bookingId is provided:

1. Verifies booking exists and belongs to the requesting user
2. Checks booking is not cancelled
3. Validates current time is within timeslot window (start to end time)
4. Prevents starting attempt outside allowed time window

### Foreign Key Cascades

- **Exam deletion**: Cascades to delete all related attempts
- **User deletion**: Cascades to delete all related attempts
- **Booking deletion**: Sets bookingId to NULL (preserves attempt record)

## Database Schema Decisions

### Column Naming

Uses camelCase to match existing schema convention in the database:

- `examId` instead of `exam_id`
- `userId` instead of `user_id`
- etc.

### Why Not Reuse exam_instances?

The existing `exam_instances` table tracks the active session state (current question, answers, etc.). The new `exam_attempts` table serves a different purpose:

- Lightweight record of attempt metadata
- Tracks attempt counting and enforcement
- Can exist before a full instance is created
- Simpler schema focused on attempt management

Both tables can coexist and be linked if needed in future enhancements.

## Testing Recommendations

### Unit Tests

1. Test `startExamAttempt` with valid/invalid exam IDs
2. Test attempt limit enforcement (especially boundary cases)
3. Test booking validation logic
4. Test concurrent attempt creation
5. Test `getAttemptsSummary` calculations

### Integration Tests

1. Test full flow: create exam → start attempts → reach limit → verify 409
2. Test unlimited attempts (maxAttempts = null or -1)
3. Test booking timeslot validation
4. Test proper transaction rollback on errors

### E2E Tests

1. Learner starts exam attempt via API
2. Learner views remaining attempts
3. Learner exhausts attempts and gets proper error
4. Retake button behavior based on attempts summary

## Future Enhancements

### Potential Additions

1. **Link to exam_instances**: Add `instanceId` to exam_attempts once instance is created
2. **Completion tracking**: Update status when attempt is completed/graded
3. **Time tracking**: Record actual duration taken
4. **Analytics**: Add aggregate queries for reporting
5. **Attempt cancellation**: Allow cancelling in-progress attempts
6. **Grace period**: Allow extending time for in-progress attempts
7. **Admin override**: Allow admins to grant additional attempts

### Frontend Integration Notes

The frontend should:

1. Call `POST /exams/:examId/attempts` when user clicks "Start" or "Retake"
2. Handle 409 response by showing "No attempts remaining" message
3. Call `GET /exams/:examId/attempts/me` to display remaining attempts
4. Disable Retake button when `canRetake` is false
5. Navigate to exam-taking route with attemptId on successful start

## Migration Status

✅ Migration successfully run on database
✅ Table created with all indexes and constraints
✅ Foreign keys properly linked

## Code Quality

✅ All TypeScript files formatted with Prettier
✅ No compile errors
✅ Proper error handling throughout
✅ Comprehensive JSDoc comments on service methods
✅ Swagger/OpenAPI documentation on all endpoints

## Summary

The backend implementation for the exam retake flow is **complete and production-ready**. All necessary database structures, business logic, and API endpoints have been implemented with proper error handling, validation, and concurrency control.

//comit testing