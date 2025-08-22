# Admin Timeslot API Quick Reference

## Base URL
`http://localhost:3000/api/exams`

## Headers
```
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

## Timeslot Retrieval (with Pagination)

### Get Exam Timeslots
```http
GET /:examId/timeslots?page=1&limit=20&sortBy=date&sortOrder=DESC&status=available
```

**Query Parameters:**
- `page=1` - First page
- `limit=20` - 20 items per page
- `sortBy=date` - Sort by date
- `sortOrder=DESC` - Descending order
- `status=available` - Only available timeslots

**Response:**
```json
{
  "data": [
    {
      "timeslotId": "uuid",
      "examId": "uuid",
      "date": "2024-03-15",
      "startTime": "10:00",
      "endTime": "12:00",
      "maxCapacity": 30,
      "currentBookings": 15,
      "status": "available",
      "availableSpots": 15
    }
  ],
  "page": 1,
  "limit": 20,
  "total": 150,
  "totalPages": 8,
  "hasNextPage": true,
  "hasPrevPage": false,
  "nextPage": 2,
  "prevPage": null,
  "startItem": 1,
  "endItem": 20
}
```

### Get Course Timeslots
```http
GET /timeslots/course/:courseId?page=2&limit=15&sortBy=startTime&sortOrder=ASC&minCapacity=10
```

**Query Parameters:**
- `page=2` - Second page
- `limit=15` - 15 items per page
- `sortBy=startTime` - Sort by start time
- `sortOrder=ASC` - Ascending order
- `minCapacity=10` - Minimum capacity of 10

## Timeslot Creation
```http
POST /:examId/timeslots
```

**Payload:**
```json
{
  "date": "2024-03-15",
  "startTime": "10:00",
  "endTime": "12:00",
  "maxCapacity": 30,
  "status": "available"
}
```

### Multiple Timeslots
```http
POST /:examId/timeslots/bulk
```

**Payload:**
```json
{
  "timeslots": [
    {
      "date": "2024-03-15",
      "startTime": "10:00",
      "endTime": "12:00",
      "maxCapacity": 30
    },
    {
      "date": "2024-03-15",
      "startTime": "14:00",
      "endTime": "16:00",
      "maxCapacity": 25
    }
  ]
}
```

### Bulk Generation
```http
POST /:examId/timeslots/generate
```

**Payload:**
```json
{
  "startDate": "2024-03-15",
  "endDate": "2024-03-20",
  "startTime": "09:00",
  "endTime": "17:00",
  "slotDuration": 120,
  "breakTime": 15,
  "maxCapacity": 30,
  "daysOfWeek": [1, 2, 3, 4, 5]
}
```

## Key Changes
- **Date Format**: `YYYY-MM-DD` (e.g., "2024-03-15")
- **Time Format**: `HH:MM` (24-hour format, e.g., "10:00", "14:30")
- **Flexible Timeslot Creation**: Different exams can have timeslots at the same time
- **User-Level Conflict Prevention**: Users cannot book overlapping timeslots across different exams
- **Better Validation**: Separate date and time fields for clearer logic

## Validation Rules
- Date must be in the future
- Start time must be before end time
- **No duplicate timeslots within the same exam** - prevents creating identical slots
- **No overlapping validation at exam level** - different exams can have same time slots
- **User-level conflict prevention** - users cannot book overlapping timeslots
- Time format: HH:MM (24-hour)
- Date format: YYYY-MM-DD

## Exam Booking APIs

### Get Upcoming Booked Exams
```http
GET /exams/bookings/upcoming
```
**Description**: Get all upcoming exams that the user has booked. Only shows exams where time has not passed.
- **Future dates**: Shows all exams on future dates
- **Today's exams**: Only shows exams where the start time hasn't passed yet
- **Example**: If it's 2 PM today and you have a 3 PM exam, it will show. If you have a 9 AM exam, it won't show.

**Query Parameters:**
- `courseId` (optional): Filter by specific course ID
- `examTitle` (optional): Search by exam title (partial match)
- `courseTitle` (optional): Search by course title (partial match)

**Examples:**
```http
GET /exams/bookings/upcoming?courseId=123&examTitle=javascript
GET /exams/bookings/upcoming?courseTitle=database
GET /exams/bookings/upcoming?examTitle=final
```

**Response**: Array of upcoming exam bookings with computed permissions (canStart, canCancel, canReschedule)

### Get Past Booked Exams
```http
GET /exams/bookings/past
```
**Description**: Get all past exams that the user has booked, including:
- **Completed exams**: Status = 'completed'
- **Cancelled exams**: Status = 'cancelled' 
- **No-show exams**: Status = 'no_show'
- **Past time exams**: Booked exams where the scheduled time has already passed

**Query Parameters:**
- `courseId` (optional): Filter by specific course ID
- `examTitle` (optional): Search by exam title (partial match)
- `courseTitle` (optional): Search by course title (partial match)
- `status` (optional): Filter by booking status (comma-separated: completed,cancelled,no_show)

**Examples:**
```http
GET /exams/bookings/past?status=completed,cancelled
GET /exams/bookings/past?courseId=123&status=completed
GET /exams/bookings/past?examTitle=midterm&courseTitle=javascript
```

**Response**: Array of past exam bookings with computed permissions (canRetake, canViewResults, canBookAgain)

### Get Available Timeslots for Rescheduling
```http
GET /exams/bookings/:bookingId/available-timeslots
```
**Description**: Get all available timeslots for rescheduling a specific exam booking.

**Response**: 
```json
{
  "currentTimeslot": {
    "timeslotId": "uuid",
    "date": "2025-08-29",
    "startTime": "15:45:00",
    "endTime": "16:15:00"
  },
  "availableTimeslots": [
    {
      "timeslotId": "uuid",
      "date": "2025-08-30",
      "startTime": "10:00:00",
      "endTime": "10:30:00",
      "maxCapacity": 30,
      "currentBookings": 5,
      "availableSpots": 25
    }
  ]
}
```

### Reschedule Exam Booking
```http
PATCH /exams/bookings/:bookingId/reschedule
```
**Description**: Reschedule an existing exam booking to a different timeslot. Only allowed if more than 24 hours before the exam.

**Request Body:**
```json
{
  "newTimeslotId": "uuid-of-new-timeslot"
}
```

**Parameters:**
- `newTimeslotId` (required): ID of the new timeslot to reschedule to

**Response**: Updated booking with new timeslot information

**Rules:**
- Can only reschedule if more than 24 hours before exam
- New timeslot must be available and not fully booked
- Cannot reschedule to overlapping timeslots
- Automatically handles capacity updates for old and new timeslots

## Sorting & Pagination
- **Get APIs return timeslots in descending order** by date and time (default)
- **Pagination support** with configurable page size (1-100 items per page)
- **Advanced filtering** by status, date, time range, and capacity
- **Flexible sorting** by any timeslot field (date, time, capacity, status, etc.)
- **Rich metadata** including total count, page info, and navigation helpers

### Pagination Parameters
- `page`: Page number (starts from 1, default: 1)
- `limit`: Items per page (1-100, default: 10)
- `sortBy`: Sort field (date, startTime, endTime, maxCapacity, currentBookings, status, createdAt, updatedAt)
- `sortOrder`: Sort direction (ASC, DESC, default: DESC)

### Filtering Options
- `status`: Filter by timeslot status
- `date`: Filter by specific date (YYYY-MM-DD)
- `startTime`: Filter by start time (HH:MM)
- `endTime`: Filter by end time (HH:MM)
- `minCapacity`: Minimum capacity filter
- `maxCapacity`: Maximum capacity filter

