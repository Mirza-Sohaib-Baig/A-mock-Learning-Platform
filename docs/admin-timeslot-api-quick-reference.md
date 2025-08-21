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

