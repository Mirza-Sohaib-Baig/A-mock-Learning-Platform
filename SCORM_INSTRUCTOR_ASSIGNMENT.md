# SCORM Import Instructor Assignment Feature

## Overview

This document describes the implementation of instructor assignment for SCORM course imports. When an instructor imports a SCORM course, the course is automatically assigned to them so they can see it in their instructor view.

## Problem Statement

Previously, when an instructor imported a SCORM course, the course was created without an instructor ID. This caused issues because:

- Admins can see all courses in their organization
- Instructors should only see courses they created
- Without instructor assignment, instructors couldn't see their imported courses

## Solution

Added a check in the SCORM import complete API to detect if the requesting user is an instructor. If they are, the authenticated instructor's ID is passed through the import chain and set as the course's instructor.

## Implementation Details

### Changes Made

#### 1. **scorm-import.controller.ts**

- Added Logger import and instance
- Modified `completeImport` method to:
  - Check if user has 'instructor' role
  - Extract instructorId if user is an instructor
  - Pass instructorId to the service layer
  - Log when an instructor is importing a course

```typescript
// Check if user is an instructor
const isInstructor = req.user.roles?.includes('instructor');
const instructorId = isInstructor ? req.user.userId : undefined;

if (isInstructor && instructorId) {
  this.logger.log(
    `Instructor ${instructorId} is importing SCORM course ${importId} - will assign course to instructor`,
  );
}
```

#### 2. **scorm-import.service.ts**

- Modified `completeImport` method signature to accept optional `instructorId` parameter
- Updated `processImportInBackground` method to accept and pass `instructorId` to `scormPackageService.processScormPackage`

#### 3. **scorm-package.service.ts**

- Modified `processScormPackage` method to accept optional `instructorId` parameter
- Modified `createCourseFromScorm` method to:
  - Accept optional `instructorId` parameter
  - Include `instructorId` in the CreateCourseDto when provided
  - Pass `instructorId` to the courses service

```typescript
const createCourseDto: CreateCourseDto = {
  // ... other fields
  // Add instructorId if provided (when user is an instructor)
  ...(instructorId && { instructorId }),
};
```

### Flow Diagram

```
1. User calls POST /scorm-import/:importId/complete
2. Controller checks if user.roles includes 'instructor'
3. If yes, extract instructorId = user.userId
4. Pass instructorId to scormImportService.completeImport()
5. Service passes instructorId to processImportInBackground()
6. Background process passes instructorId to processScormPackage()
7. Package service passes instructorId to createCourseFromScorm()
8. Course creation includes instructorId in CreateCourseDto
9. coursesService.create() assigns instructor to the course
```

### Behavior

#### When Admin Imports SCORM Course

- Admin requests complete import
- `req.user.roles` does not include 'instructor'
- `instructorId` remains `undefined`
- Course is created without instructor assignment
- Admin can see the course (admins see all organization courses)

#### When Instructor Imports SCORM Course

- Instructor requests complete import
- `req.user.roles` includes 'instructor'
- `instructorId` is set to `req.user.userId`
- Course is created with instructor assignment
- Instructor can see the course (instructors see only their assigned courses)

## Database Impact

No database schema changes were needed. The `Course` entity already has:

- `instructor` relationship field
- `instructorId` column (via @ManyToOne relationship)

The existing `coursesService.create()` method (lines 90-103 in courses.service.ts) already handles instructor assignment:

- Finds the instructor by ID
- Validates instructor exists
- Assigns instructor to the course

## Testing Recommendations

1. **Test as Admin**
   - Import SCORM course as admin
   - Verify course is created
   - Verify course does NOT have instructor assignment
   - Verify admin can see the course

2. **Test as Instructor**
   - Import SCORM course as instructor
   - Verify course is created
   - Verify course HAS instructor assignment with correct ID
   - Verify instructor can see the course in their view
   - Verify course shows up under "My Courses"

3. **Integration Test**
   - Import multiple SCORM courses as different instructors
   - Verify each instructor only sees their own courses

## API Changes

No breaking changes to the API. The endpoint signature remains the same:

```
POST /api/scorm-import/:importId/complete
Authorization: Bearer <token>
```

The behavior is enhanced to automatically assign courses to instructors when appropriate.

## Files Modified

1. `src/modules/scorm-import/controllers/scorm-import.controller.ts`
   - Added Logger
   - Added instructor check in completeImport

2. `src/modules/scorm-import/services/scorm-import.service.ts`
   - Added instructorId parameter to completeImport
   - Added instructorId parameter to processImportInBackground
   - Pass instructorId through the chain

3. `src/modules/scorm-import/services/scorm-package.service.ts`
   - Added instructorId parameter to processScormPackage
   - Added instructorId parameter to createCourseFromScorm
   - Include instructorId in CreateCourseDto when provided

## Notes

- The implementation is backward compatible
- No changes needed for existing imports
- Admins continue to work as before
- Instructors now get proper course assignment automatically
- The existing courses service already handles instructor assignment correctly
