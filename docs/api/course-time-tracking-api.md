# Course Time Tracking API

## Overview

This API endpoint allows the frontend to track time spent on course content for activity hours calculation. The endpoint is designed to be called every 30 seconds by the frontend to record learning time.

## Endpoint

### Track Course Time

**Endpoint:** `POST /learner/dashboard/track-time`

**Description:** Track time spent on course content for activity hours calculation.

**Authentication:** Required (Bearer Token)

**Request Body:**

```json
{
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "timeSpent": 30,
  "timestamp": "2024-01-15T10:30:00Z"
}
```

**Request Body Fields:**

- `courseId` (string, required): UUID of the course being accessed
- `timeSpent` (number, required): Time spent in seconds (minimum: 1)
- `timestamp` (string, required): ISO 8601 timestamp when the time was tracked

**Response:** `200 OK`

```json
{
  "success": true,
  "message": "Time tracked successfully",
  "data": {
    "courseId": "550e8400-e29b-41d4-a716-446655440000",
    "timeSpent": 30,
    "totalTimeSpent": 150
  }
}
```

**Response Fields:**

- `success` (boolean): Operation success status
- `message` (string): Success message
- `data` (object): Tracking result data
  - `courseId` (string): Course ID that was tracked
  - `timeSpent` (number): Time spent in this request (seconds)
  - `totalTimeSpent` (number): Total cumulative time spent on the course (seconds)

## Error Responses

### 400 Bad Request

```json
{
  "statusCode": 400,
  "message": [
    "courseId must be a string",
    "timeSpent must be a positive number"
  ],
  "error": "Bad Request"
}
```

### 401 Unauthorized

```json
{
  "statusCode": 401,
  "message": "User ID not found in request",
  "error": "Unauthorized"
}
```

### 404 Not Found

```json
{
  "statusCode": 404,
  "message": "User not found",
  "error": "Not Found"
}
```

## Implementation Details

### Data Storage

The endpoint creates records in two places:

1. **Learner Activities Table** (`learner_activities`):
   - Creates a `COURSE_ACCESS` activity record
   - Stores duration in minutes
   - Includes metadata about tracking method and timestamp

2. **Course Progress Table** (`course_progress`):
   - Updates or creates course progress record
   - Stores total time spent in `progressDetails.totalTimeSpent`
   - Updates `lastAccessed` timestamp

### Integration with Activity Hours

The tracked time automatically appears in the activity hours data via the existing `/learner/dashboard/activity-hours` endpoint, which aggregates data from the `learner_activities` table.

## Frontend Integration

### Recommended Usage

```typescript
// Frontend hook example
const trackTime = async (courseId: string, timeSpent: number) => {
  try {
    const response = await fetch('/api/learner/dashboard/track-time', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        courseId,
        timeSpent,
        timestamp: new Date().toISOString(),
      }),
    });

    const result = await response.json();
    console.log('Time tracked:', result.data);
  } catch (error) {
    console.error('Failed to track time:', error);
  }
};

// Call every 30 seconds
setInterval(() => {
  trackTime(courseId, 30);
}, 30000);
```

### Best Practices

1. **Interval Timing**: Call the endpoint every 30 seconds while user is actively viewing course content
2. **Error Handling**: Implement retry logic for failed requests
3. **User Experience**: Don't show errors to users for time tracking failures
4. **Performance**: Use background requests that don't block the UI

## Rate Limiting

The endpoint is designed to handle frequent calls (every 30 seconds) and includes appropriate database indexing for performance.

## Security

- Requires JWT authentication
- Validates user exists and has access to the course
- Prevents tracking time for non-existent courses
- Validates input data types and ranges
