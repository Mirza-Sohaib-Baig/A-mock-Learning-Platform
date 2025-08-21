# Admin Timeslot Management - API Implementation Guide

## Overview
This guide provides the essential APIs needed for implementing timeslot management functionality in the admin section. The backend is already fully implemented and ready to use.

## Base Configuration
- **Base URL**: `/api/exams`
- **Authentication**: JWT Bearer token required
- **Authorization**: Admin/Editor roles only for create/update/delete operations

## Required API Endpoints

### 1. Get All Exams (for dropdown selection)
**GET** `/api/exams?status=published&limit=100`
- **Purpose**: Get list of published exams to select from
- **Response**: List of exams with examId, title, courseId, examType
- **Use**: Populate exam dropdown in admin timeslot creation form

### 2. Get Timeslots for Specific Exam
**GET** `/api/exams/{examId}/timeslots`
- **Purpose**: Display existing timeslots for an exam
- **Response**: Array of timeslots with all details
- **Use**: Show current timeslots in admin timeslot management table

### 3. Create Single Timeslot
**POST** `/api/exams/{examId}/timeslots`
- **Purpose**: Create one new timeslot for an exam
- **Request Body**:
  - startTime: ISO date string (required)
  - endTime: ISO date string (required)
  - maxCapacity: number 1-200 (required)
  - status: "available" (optional, defaults to available)
- **Use**: Add timeslot form in admin panel

### 4. Create Multiple Timeslots
**POST** `/api/exams/{examId}/timeslots/bulk`
- **Purpose**: Create multiple timeslots at once
- **Request Body**: Array of timeslot objects
- **Use**: Bulk timeslot creation for efficiency

### 5. Generate Timeslots Automatically
**POST** `/api/exams/{examId}/timeslots/generate`
- **Purpose**: Auto-generate timeslots based on date range and parameters
- **Request Body**:
  - startDate: date string
  - endDate: date string
  - startTime: time string (e.g., "09:00")
  - endTime: time string (e.g., "17:00")
  - slotDuration: minutes (30-480)
  - breakTime: minutes (0-60, optional)
  - maxCapacity: number
  - daysOfWeek: array of numbers (0=Sunday, 1=Monday, etc.)
- **Use**: Quick timeslot generation for regular schedules

### 6. Update Timeslot
**PATCH** `/api/exams/timeslots/{timeslotId}`
- **Purpose**: Modify existing timeslot details
- **Request Body**: Partial timeslot data (startTime, endTime, maxCapacity, status)
- **Note**: Cannot update if timeslot has existing bookings

### 7. Delete Timeslot
**DELETE** `/api/exams/timeslots/{timeslotId}`
- **Purpose**: Remove a timeslot
- **Note**: Cannot delete if timeslot has existing bookings

### 8. Get Timeslots by Course
**GET** `/api/exams/timeslots/course/{courseId}`
- **Purpose**: Get all timeslots for exams in a specific course
- **Use**: Course-level timeslot overview

## Data Models

### Timeslot Object Structure
```json
{
  "timeslotId": "uuid",
  "examId": "uuid",
  "startTime": "2024-03-15T10:00:00Z",
  "endTime": "2024-03-15T12:00:00Z",
  "maxCapacity": 30,
  "currentBookings": 5,
  "status": "available",
  "createdAt": "2024-03-01T00:00:00Z",
  "updatedAt": "2024-03-01T00:00:00Z"
}
```

### Timeslot Status Values
- `available` - Open for booking
- `booked` - Fully booked
- `cancelled` - Cancelled by admin
- `completed` - Exam finished

## Frontend Implementation Requirements

### 1. Admin Timeslot Management Page
- Exam selection dropdown
- Timeslot creation form
- Existing timeslots table
- Bulk operations section

### 2. Timeslot Creation Form
- Date/time pickers for start and end times
- Capacity input field
- Status dropdown
- Validation for overlapping times

### 3. Timeslot Management Table
- Display all timeslots for selected exam
- Edit/delete actions for each timeslot
- Status indicators
- Booking count display

### 4. Bulk Operations
- Date range selection
- Time slot parameters
- Preview generated timeslots
- Confirm creation

## Error Handling
- **400**: Invalid data, overlapping times, validation errors
- **401**: Unauthorized (missing/invalid token)
- **403**: Forbidden (insufficient permissions)
- **404**: Exam or timeslot not found
- **409**: Conflict (timeslot has bookings)

## Important Notes
1. All times must be in the future
2. Start time must be before end time
3. No overlapping timeslots allowed for same exam
4. Cannot modify/delete timeslots with existing bookings
5. Timeslots are automatically validated for conflicts
6. Use ISO date strings for all date/time fields

## Testing Recommendations
1. Test with different date ranges
2. Verify overlap prevention works
3. Test bulk generation with various parameters
4. Verify permission restrictions
5. Test with existing bookings
