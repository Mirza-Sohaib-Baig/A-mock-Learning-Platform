# Events API Documentation

Complete documentation for the Events API endpoints in the Stellar LMS backend.

## Table of Contents

1. [Overview](#overview)
2. [Base URL](#base-url)
3. [Authentication](#authentication)
4. [Enums and Types](#enums-and-types)
5. [Endpoints](#endpoints)
   - [List Events](#1-list-events)
   - [Get Event by ID](#2-get-event-by-id)
   - [Create Event](#3-create-event)
   - [Update Event](#4-update-event)
   - [Delete Event](#5-delete-event)
6. [Request/Response Examples](#requestresponse-examples)
7. [Error Responses](#error-responses)

---

## Overview

The Events API allows you to manage events in the system. Events can be of different types (coach, webinar, group_coaching) and support various meeting platforms (Zoom, Microsoft Teams, Custom). The API includes automatic meeting creation when a meeting platform is specified.

**Key Features:**

- Full CRUD operations for events
- Advanced filtering and search capabilities
- Automatic meeting link generation (Zoom, Microsoft Teams)
- Registration status tracking for authenticated users
- Seat capacity management
- Support for online, in-person, and hybrid events

---

## Base URL

```
http://localhost:4000/api/events
```

For production, replace `localhost:4000` with your production domain.

---

## Authentication

Most endpoints support optional authentication. When authenticated:

- User's registration status is included in responses
- Additional user-specific data is provided

**Authentication Header:**

```
Authorization: Bearer <jwt_token>
```

**Required Roles for Write Operations:**

- `Admin`
- `SuperAdmin`
- `Instructor`
- `Editor`

---

## Enums and Types

### EventType

```typescript
enum EventType {
  COACH = 'coach',
  WEBINAR = 'webinar',
  GROUP_COACHING = 'group_coaching',
}
```

### HostRole

```typescript
enum HostRole {
  LEARNER = 'learner',
  INSTRUCTOR = 'instructor',
  COMPANY_ADMIN = 'company_admin',
}
```

### EventStatus

```typescript
enum EventStatus {
  PUBLISHED = 'published',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}
```

### EventVisibility

```typescript
enum EventVisibility {
  PUBLIC = 'public',
  ORG = 'org',
  PRIVATE = 'private',
}
```

### EventFormat

```typescript
enum EventFormat {
  ONLINE = 'online',
  IN_PERSON = 'in_person',
  HYBRID = 'hybrid',
}
```

### MeetingPlatform

```typescript
enum MeetingPlatform {
  ZOOM = 'zoom',
  MICROSOFT_TEAMS = 'microsoft_teams',
  CUSTOM = 'custom',
}
```

### RegistrationStatus

```typescript
type RegistrationStatus =
  | 'registered'
  | 'waitlisted'
  | 'cancelled'
  | 'attended'
  | 'no_show'
  | null;
```

---

## Endpoints

### 1. List Events

Retrieve a list of events with optional filtering, pagination, and search capabilities.

**Endpoint:** `GET /api/events`

**Authentication:** Optional (JWT Bearer token)

**Query Parameters:**

| Parameter  | Type   | Required | Description                                    | Example                                  |
| ---------- | ------ | -------- | ---------------------------------------------- | ---------------------------------------- |
| `type`     | string | No       | Filter by event type                           | `coach`, `webinar`, `group_coaching`     |
| `hostRole` | string | No       | Filter by host role                            | `learner`, `instructor`, `company_admin` |
| `status`   | string | No       | Filter by event status                         | `published`, `completed`, `cancelled`    |
| `q`        | string | No       | Search query (searches title and description)  | `javascript workshop`                    |
| `limit`    | number | No       | Number of results per page (default: 20)       | `10`, `50`                               |
| `offset`   | number | No       | Number of results to skip (default: 0)         | `0`, `20`, `40`                          |
| `upcoming` | string | No       | Filter upcoming events only (must be `"true"`) | `true`                                   |

**Request Example:**

```bash
curl 'http://localhost:4000/api/events?upcoming=true&type=webinar&limit=10' \
  -H 'Accept: application/json' \
  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
```

**Response Structure:**

```typescript
Array<EventResponseDto>;
```

**EventResponseDto:**

```typescript
{
  id: string;                          // UUID
  title: string;                       // 1-200 characters
  description: string | null;          // Optional description
  type: EventType;                     // 'coach' | 'webinar' | 'group_coaching'
  hostId: string | null;               // UUID of host user (optional)
  hostName: string;                    // 1-120 characters
  hostRole: HostRole;                  // 'learner' | 'instructor' | 'company_admin'
  meetingLink: string | null;          // Meeting URL
  meetingId: string | null;            // Meeting ID from platform
  meetingPasscode: string | null;      // Meeting passcode
  meetingPlatform: MeetingPlatform | null; // 'zoom' | 'microsoft_teams' | 'custom'
  imageUrl: string | null;             // Event image URL (max 500 chars)
  startTime: string;                   // ISO 8601 datetime
  endTime: string;                     // ISO 8601 datetime
  capacity: number | null;             // Maximum attendees
  seatsRemaining: number | null;       // Calculated: capacity - registeredCount
  isFull: boolean;                     // true if seatsRemaining === 0
  priceCents: number | null;           // Price in cents
  currency: string;                    // 3-letter currency code (default: 'USD')
  registrationRequired: boolean;       // Whether registration is required
  visibility: EventVisibility;         // 'public' | 'org' | 'private'
  status: EventStatus;                 // 'published' | 'completed' | 'cancelled'
  format: EventFormat;                 // 'online' | 'in_person' | 'hybrid'
  registrationStatus?: RegistrationStatus; // Only if authenticated
  isRegistered?: boolean;              // Only if authenticated
  createdAt: string;                   // ISO 8601 datetime
  updatedAt: string;                   // ISO 8601 datetime
}
```

**Response Example (200 OK):**

```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "JavaScript Fundamentals Workshop",
    "description": "Learn the basics of JavaScript programming",
    "type": "webinar",
    "hostId": "ac15d791-d78d-4e8a-adc7-5138001ec86a",
    "hostName": "John Doe",
    "hostRole": "instructor",
    "meetingLink": "https://meet.google.com/abc-defg-hij",
    "meetingId": "abc-defg-hij",
    "meetingPasscode": null,
    "meetingPlatform": "zoom",
    "imageUrl": "https://example.com/images/js-workshop.jpg",
    "startTime": "2024-12-20T10:00:00.000Z",
    "endTime": "2024-12-20T12:00:00.000Z",
    "capacity": 50,
    "seatsRemaining": 35,
    "isFull": false,
    "priceCents": 0,
    "currency": "USD",
    "registrationRequired": true,
    "visibility": "public",
    "status": "published",
    "format": "online",
    "registrationStatus": "registered",
    "isRegistered": true,
    "createdAt": "2024-12-15T08:00:00.000Z",
    "updatedAt": "2024-12-15T08:00:00.000Z"
  }
]
```

**Response Example (Unauthenticated - 200 OK):**

```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "JavaScript Fundamentals Workshop",
    "description": "Learn the basics of JavaScript programming",
    "type": "webinar",
    "hostId": "ac15d791-d78d-4e8a-adc7-5138001ec86a",
    "hostName": "John Doe",
    "hostRole": "instructor",
    "meetingLink": "https://meet.google.com/abc-defg-hij",
    "meetingId": "abc-defg-hij",
    "meetingPasscode": null,
    "meetingPlatform": "zoom",
    "imageUrl": "https://example.com/images/js-workshop.jpg",
    "startTime": "2024-12-20T10:00:00.000Z",
    "endTime": "2024-12-20T12:00:00.000Z",
    "capacity": 50,
    "seatsRemaining": 35,
    "isFull": false,
    "priceCents": 0,
    "currency": "USD",
    "registrationRequired": true,
    "visibility": "public",
    "status": "published",
    "format": "online",
    "createdAt": "2024-12-15T08:00:00.000Z",
    "updatedAt": "2024-12-15T08:00:00.000Z"
  }
]
```

**Status Codes:**

- `200 OK` - Success
- `400 Bad Request` - Invalid query parameters
- `401 Unauthorized` - Invalid or missing token (if provided)

---

### 2. Get Event by ID

Retrieve detailed information about a specific event.

**Endpoint:** `GET /api/events/:id`

**Authentication:** Optional (JWT Bearer token)

**Path Parameters:**

| Parameter | Type          | Required | Description |
| --------- | ------------- | -------- | ----------- |
| `id`      | string (UUID) | Yes      | Event ID    |

**Request Example:**

```bash
curl 'http://localhost:4000/api/events/550e8400-e29b-41d4-a716-446655440000' \
  -H 'Accept: application/json' \
  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
```

**Response Structure:**

```typescript
EventResponseDto;
```

**Response Example (200 OK):**

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "JavaScript Fundamentals Workshop",
  "description": "Learn the basics of JavaScript programming",
  "type": "webinar",
  "hostId": "ac15d791-d78d-4e8a-adc7-5138001ec86a",
  "hostName": "John Doe",
  "hostRole": "instructor",
  "meetingLink": "https://zoom.us/j/123456789",
  "meetingId": "123456789",
  "meetingPasscode": "123456",
  "meetingPlatform": "zoom",
  "imageUrl": "https://example.com/images/js-workshop.jpg",
  "startTime": "2024-12-20T10:00:00.000Z",
  "endTime": "2024-12-20T12:00:00.000Z",
  "capacity": 50,
  "seatsRemaining": 35,
  "isFull": false,
  "priceCents": 0,
  "currency": "USD",
  "registrationRequired": true,
  "visibility": "public",
  "status": "published",
  "format": "online",
  "registrationStatus": "registered",
  "isRegistered": true,
  "createdAt": "2024-12-15T08:00:00.000Z",
  "updatedAt": "2024-12-15T08:00:00.000Z"
}
```

**Status Codes:**

- `200 OK` - Success
- `404 Not Found` - Event not found
- `401 Unauthorized` - Invalid or missing token (if provided)

---

### 3. Create Event

Create a new event. Supports automatic meeting creation for Zoom and Microsoft Teams.

**Endpoint:** `POST /api/events`

**Authentication:** Required (JWT Bearer token)

**Required Roles:** `Admin`, `SuperAdmin`, `Instructor`, or `Editor`

**Request Body Structure:**

```typescript
CreateEventDto {
  title: string;                       // Required, 1-200 characters
  description?: string;                // Optional
  type: EventType;                     // Required: 'coach' | 'webinar' | 'group_coaching'
  hostId?: string;                     // Optional UUID
  hostName: string;                    // Required, 1-120 characters
  hostRole: HostRole;                  // Required: 'learner' | 'instructor' | 'company_admin'
  meetingPlatform?: MeetingPlatform;   // Optional: 'zoom' | 'microsoft_teams' | 'custom'
  meetingLink?: string;                // Optional, max 255 characters
  imageUrl?: string;                   // Optional, max 500 characters
  startTime: string;                   // Required, ISO 8601 datetime
  endTime: string;                     // Required, ISO 8601 datetime
  capacity?: number;                   // Optional, positive integer
  priceCents?: number;                 // Optional integer
  currency?: string;                   // Optional, 3 characters (default: 'USD')
  registrationRequired?: boolean;      // Optional (default: true)
  visibility?: EventVisibility;        // Optional (default: 'public')
  status?: EventStatus;                // Optional (default: 'published')
  format?: EventFormat;                // Optional (default: 'online')
}
```

**Request Example (With Zoom):**

```bash
curl -X POST 'http://localhost:4000/api/events' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' \
  -d '{
    "title": "JavaScript Fundamentals Workshop",
    "description": "Learn the basics of JavaScript programming",
    "type": "webinar",
    "hostName": "John Doe",
    "hostRole": "instructor",
    "startTime": "2024-12-20T10:00:00.000Z",
    "endTime": "2024-12-20T12:00:00.000Z",
    "format": "online",
    "meetingPlatform": "zoom",
    "capacity": 50,
    "registrationRequired": true,
    "visibility": "public"
  }'
```

**Request Example (With Custom Meeting Link):**

```bash
curl -X POST 'http://localhost:4000/api/events' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' \
  -d '{
    "title": "Team Meeting",
    "description": "Weekly team sync",
    "type": "coach",
    "hostName": "Jane Smith",
    "hostRole": "instructor",
    "startTime": "2024-12-20T14:00:00.000Z",
    "endTime": "2024-12-20T15:00:00.000Z",
    "format": "online",
    "meetingLink": "https://zoom.us/j/123456789",
    "meetingPlatform": "custom",
    "capacity": 30
  }'
```

**Request Example (In-Person Event):**

```bash
curl -X POST 'http://localhost:4000/api/events' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' \
  -d '{
    "title": "Networking Event",
    "description": "Meet and greet with industry professionals",
    "type": "group_coaching",
    "hostName": "Sarah Johnson",
    "hostRole": "company_admin",
    "startTime": "2024-12-25T18:00:00.000Z",
    "endTime": "2024-12-25T20:00:00.000Z",
    "format": "in_person",
    "capacity": 100,
    "priceCents": 5000,
    "currency": "USD",
    "registrationRequired": true,
    "visibility": "public"
  }'
```

**Response Structure:**

```typescript
EventResponseDto;
```

**Response Example (201 Created):**

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "JavaScript Fundamentals Workshop",
  "description": "Learn the basics of JavaScript programming",
  "type": "webinar",
  "hostId": null,
  "hostName": "John Doe",
  "hostRole": "instructor",
  "meetingLink": "https://zoom.us/j/123456789",
  "meetingId": "123456789",
  "meetingPasscode": "123456",
  "meetingPlatform": "zoom",
  "imageUrl": null,
  "startTime": "2024-12-20T10:00:00.000Z",
  "endTime": "2024-12-20T12:00:00.000Z",
  "capacity": 50,
  "seatsRemaining": 50,
  "isFull": false,
  "priceCents": 0,
  "currency": "USD",
  "registrationRequired": true,
  "visibility": "public",
  "status": "published",
  "format": "online",
  "createdAt": "2024-12-15T08:00:00.000Z",
  "updatedAt": "2024-12-15T08:00:00.000Z"
}
```

**Status Codes:**

- `201 Created` - Event created successfully
- `400 Bad Request` - Validation error (invalid data)
- `401 Unauthorized` - Missing or invalid token
- `403 Forbidden` - Insufficient permissions

**Validation Rules:**

- `title`: Required, 1-200 characters
- `hostName`: Required, 1-120 characters
- `startTime`: Required, valid ISO 8601 datetime
- `endTime`: Required, valid ISO 8601 datetime, must be after startTime
- `type`: Required, must be one of: `coach`, `webinar`, `group_coaching`
- `hostRole`: Required, must be one of: `learner`, `instructor`, `company_admin`
- `capacity`: If provided, must be a positive integer
- `currency`: If provided, must be exactly 3 characters
- `meetingLink`: If provided, max 255 characters
- `imageUrl`: If provided, max 500 characters

**Meeting Platform Integration:**

- If `meetingPlatform` is set to `zoom` or `microsoft_teams` and `format` is `online`, the system will automatically create a meeting and populate `meetingLink`, `meetingId`, and `meetingPasscode`
- If `meetingLink` is provided, `meetingPlatform` will be set to `custom` if not specified
- Meeting creation failures are logged but don't prevent event creation

---

### 4. Update Event

Update an existing event. All fields are optional - only provided fields will be updated.

**Endpoint:** `PATCH /api/events/:id`

**Authentication:** Required (JWT Bearer token)

**Content Types Supported:**

- `application/json` - For updating event fields without images
- `multipart/form-data` - For updating event fields with image uploads

**Path Parameters:**

| Parameter | Type          | Required | Description |
| --------- | ------------- | -------- | ----------- |
| `id`      | string (UUID) | Yes      | Event ID    |

**Request Body Structure:**

For JSON requests:

```typescript
UpdateEventDto {
  // All fields from CreateEventDto are optional
  title?: string;
  description?: string;
  type?: EventType;
  hostId?: string;
  hostName?: string;
  hostRole?: HostRole;
  meetingPlatform?: MeetingPlatform;
  meetingLink?: string;
  imageUrl?: string;
  startTime?: string;
  endTime?: string;
  capacity?: number;
  priceCents?: number;
  currency?: string;
  registrationRequired?: boolean;
  visibility?: EventVisibility;
  status?: EventStatus;
  format?: EventFormat;
}
```

For multipart/form-data requests:

- All fields above can be sent as form fields
- `image` - Image file (field name must be `image`)
  - Supported formats: JPG, JPEG, PNG, WebP, GIF
  - Maximum file size: 5MB
  - When a new image is uploaded, the old image is automatically deleted from S3

**Request Example (JSON):**

```bash
curl -X PATCH 'http://localhost:4000/api/events/550e8400-e29b-41d4-a716-446655440000' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' \
  -d '{
    "title": "Advanced JavaScript Workshop",
    "capacity": 75,
    "status": "published"
  }'
```

**Request Example (With Image Upload):**

```bash
curl -X PATCH 'http://localhost:4000/api/events/550e8400-e29b-41d4-a716-446655440000' \
  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' \
  -F 'title=Advanced JavaScript Workshop' \
  -F 'capacity=75' \
  -F 'status=published' \
  -F 'image=@/path/to/new-banner-image.png'
```

**Image Upload Behavior:**

- When you upload a new image via the `image` field, the system will:
  1. Upload the new image to S3 storage
  2. Automatically delete the old image from S3 (if one exists)
  3. Update the event's `imageUrl` with the new image URL
- If image upload fails and no `imageUrl` is provided in the request, the update will fail with a 400 error
- If you want to remove an image, you can set `imageUrl` to `null` in a JSON request

**Response Structure:**

```typescript
EventResponseDto;
```

**Response Example (200 OK):**

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "Advanced JavaScript Workshop",
  "description": "Learn the basics of JavaScript programming",
  "type": "webinar",
  "hostId": null,
  "hostName": "John Doe",
  "hostRole": "instructor",
  "meetingLink": "https://zoom.us/j/123456789",
  "meetingId": "123456789",
  "meetingPasscode": "123456",
  "meetingPlatform": "zoom",
  "imageUrl": null,
  "startTime": "2024-12-20T10:00:00.000Z",
  "endTime": "2024-12-20T12:00:00.000Z",
  "capacity": 75,
  "seatsRemaining": 35,
  "isFull": false,
  "priceCents": 0,
  "currency": "USD",
  "registrationRequired": true,
  "visibility": "public",
  "status": "published",
  "format": "online",
  "createdAt": "2024-12-15T08:00:00.000Z",
  "updatedAt": "2024-12-15T09:30:00.000Z"
}
```

**Status Codes:**

- `200 OK` - Event updated successfully
- `400 Bad Request` - Validation error or image upload failure
- `401 Unauthorized` - Missing or invalid token
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Event not found

**Notes:**

- When updating with an image file, the old image is automatically deleted from S3 storage
- Image uploads require `SPACES_BUCKET_NAME` or `EVENTS_BUCKET_NAME` environment variable to be configured
- The endpoint supports both JSON and multipart/form-data content types
- If updating without an image, you can use either JSON or multipart/form-data

---

### 5. Delete Event

Delete an event. This operation is permanent and will also delete all associated registrations (cascade delete).

**Endpoint:** `DELETE /api/events/:id`

**Authentication:** Required (JWT Bearer token)

**Path Parameters:**

| Parameter | Type          | Required | Description |
| --------- | ------------- | -------- | ----------- |
| `id`      | string (UUID) | Yes      | Event ID    |

**Request Example:**

```bash
curl -X DELETE 'http://localhost:4000/api/events/550e8400-e29b-41d4-a716-446655440000' \
  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
```

**Response:**

- No response body on success

**Status Codes:**

- `200 OK` - Event deleted successfully (or event didn't exist)
- `401 Unauthorized` - Missing or invalid token

**Note:** The endpoint returns `200 OK` even if the event doesn't exist (idempotent operation).

---

## Request/Response Examples

### Complete Workflow Example

#### 1. List Upcoming Events

```bash
GET /api/events?upcoming=true&limit=10
Authorization: Bearer <token>
```

#### 2. Get Event Details

```bash
GET /api/events/550e8400-e29b-41d4-a716-446655440000
Authorization: Bearer <token>
```

#### 3. Create Event with Zoom

```bash
POST /api/events
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "React Workshop",
  "description": "Learn React fundamentals",
  "type": "webinar",
  "hostName": "Jane Doe",
  "hostRole": "instructor",
  "startTime": "2024-12-25T10:00:00.000Z",
  "endTime": "2024-12-25T12:00:00.000Z",
  "format": "online",
  "meetingPlatform": "zoom",
  "capacity": 50,
  "registrationRequired": true
}
```

#### 4. Update Event

```bash
PATCH /api/events/550e8400-e29b-41d4-a716-446655440000
Authorization: Bearer <token>
Content-Type: application/json

{
  "capacity": 75,
  "status": "published"
}
```

#### 5. Delete Event

```bash
DELETE /api/events/550e8400-e29b-41d4-a716-446655440000
Authorization: Bearer <token>
```

---

## Error Responses

### 400 Bad Request

```json
{
  "statusCode": 400,
  "message": [
    "title must be longer than or equal to 1 characters",
    "startTime must be a valid ISO 8601 date string"
  ],
  "error": "Bad Request"
}
```

### 401 Unauthorized

```json
{
  "statusCode": 401,
  "message": "Unauthorized"
}
```

### 403 Forbidden

```json
{
  "statusCode": 403,
  "message": "Forbidden - Insufficient permissions"
}
```

### 404 Not Found

```json
{
  "statusCode": 404,
  "message": "Event not found",
  "error": "Not Found"
}
```

---

## Additional Notes

### Registration Status

When a user is authenticated, the response includes:

- `registrationStatus`: The user's registration status for the event
  - `null` - Not registered
  - `'registered'` - Registered
  - `'waitlisted'` - On waitlist
  - `'cancelled'` - Registration cancelled
  - `'attended'` - Attended the event
  - `'no_show'` - Registered but didn't attend
- `isRegistered`: Boolean indicating if the user is registered

### Seat Management

- `seatsRemaining` is calculated as: `capacity - registeredCount`
- `isFull` is `true` when `seatsRemaining === 0`
- If `capacity` is `null`, `seatsRemaining` is also `null` and `isFull` is `false`

### Meeting Platform Integration

**Automatic Meeting Creation:**

- When `meetingPlatform` is `zoom` or `microsoft_teams` and `format` is `online`, the system automatically creates a meeting
- The meeting link, ID, and passcode are populated automatically
- If meeting creation fails, the error is logged but the event is still created

**Custom Meeting Links:**

- You can provide a `meetingLink` directly
- If `meetingLink` is provided without `meetingPlatform`, `meetingPlatform` is set to `custom`

### Default Values

- `currency`: `'USD'` (if not provided)
- `registrationRequired`: `true` (if not provided)
- `visibility`: `'public'` (if not provided)
- `status`: `'published'` (if not provided)
- `format`: `'online'` (if not provided)

### Pagination

- Default `limit`: 20
- Default `offset`: 0
- Results are ordered by `startTime` in ascending order

### Search

The `q` parameter searches in both `title` and `description` fields (case-insensitive, partial match).

---

## Support

For issues or questions about the Events API, please contact the development team or refer to the main API documentation.
