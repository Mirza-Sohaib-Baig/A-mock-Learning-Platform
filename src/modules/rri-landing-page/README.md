# RRI Landing Page API Documentation

## Overview

The RRI Landing Page module provides public APIs for accessing active RQ Resilience Assessments that are marked as active on the website. These endpoints do not require authentication and are designed for public-facing landing pages.

## Base URL

```
/rri-landing
```
-----------------------------------------------------------------------------------
## Endpoints

### Request Access Code

Request a 6-digit access code via email.

**Endpoint:** `POST /rri-landing/request-code`

**Authentication:** Not required (Public endpoint)

**Description:** User email submit karega, 6-digit access code email mein send hoga. Code 2 minutes ke liye valid rahega (configurable via env).

**Request Body:**
```json
{
  "email": "user@example.com",
  "assessmentId": "uuid-here" // optional
}
```

**Request Example:**
```bash
curl -X POST http://localhost:3000/rri-landing/request-code \
  -H 'Content-Type: application/json' \
  -d '{
    "email": "user@example.com",
    "assessmentId": "uuid-here"
  }'
```

**Response Status:** `200 OK`

**Response Body:**
```json
{
  "success": true,
  "message": "Access code has been sent to your email"
}
```

**Response Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | Success status |
| `message` | string | Success message |

**Error Responses:**

| Status Code | Description |
|-------------|-------------|
| `400 Bad Request` | Invalid email format or missing required fields |
| `404 Not Found` | Assessment not found or not available (if assessmentId provided) |
| `429 Too Many Requests` | Rate limit exceeded (1 request per minute per email) |
| `500 Internal Server Error` | Server error occurred while sending email |

**Error Response Example:**
```json
{
  "statusCode": 429,
  "message": "Please wait before requesting another code. You can request a new code after 1 minute.",
  "error": "Too Many Requests"
}
```

### Verify Access Code

Verify the 6-digit access code and get access token.

**Endpoint:** `POST /rri-landing/verify-code`

**Authentication:** Not required (Public endpoint)

**Description:** User 6-digit code submit karega, verify hone ke baad access token aur redirect URL milega. Code verify hone ke baad use nahi ho sakta (one-time use).

**Request Body:**
```json
{
  "email": "user@example.com",
  "code": "123456",
  "assessmentId": "uuid-here" // optional
}
```

**Request Example:**
```bash
curl -X POST http://localhost:3000/rri-landing/verify-code \
  -H 'Content-Type: application/json' \
  -d '{
    "email": "user@example.com",
    "code": "123456",
    "assessmentId": "uuid-here"
  }'
```

**Response Status:** `200 OK`

**Response Body:**
```json
{
  "success": true,
  "accessToken": "jwt-token-here",
  "assessmentId": "uuid-here",
  "title": "RRI Resilience Assessment",
  "description": "A comprehensive assessment of your resilience across 8 key domains...",
  "redirectUrl": "/assessment/uuid-here"
}
```

**Response Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | Success status |
| `accessToken` | string | JWT access token (valid for 24 hours) |
| `assessmentId` | string \| null | Assessment ID (if provided) |
| `title` | string \| null | Assessment title (if assessmentId provided) |
| `description` | string \| null | Assessment description (if assessmentId provided) |
| `redirectUrl` | string | Redirect URL for assessment page |

**Error Responses:**

| Status Code | Description |
|-------------|-------------|
| `400 Bad Request` | Invalid code format, missing required fields, or code doesn't match assessment |
| `401 Unauthorized` | Invalid, expired, or already used code |
| `500 Internal Server Error` | Server error occurred while verifying code |

**Error Response Example:**
```json
{
  "statusCode": 401,
  "message": "Invalid or expired access code",
  "error": "Unauthorized"
}
```

### Get Active Assessments

Retrieve all assessments that are active on the website.

**Endpoint:** `GET /rri-landing/assessments`

**Authentication:** Not required (Public endpoint)

**Description:** Returns a list of all RQ Resilience Assessments that have:
- `active_on_website = 1` (active on website)
- `is_active = true` (assessment is active)
- `status = 'published'` (assessment is published)

**Request Example:**
```bash
curl -X GET http://localhost:3000/rri-landing/assessments
```

**Response Status:** `200 OK`

**Response Body:**
```json
{
  "assessments": [
    {
      "assessmentId": "uuid-here",
      "title": "RRI Resilience Assessment",
      "description": "A comprehensive assessment of your resilience across 8 key domains...",
      "instructions": "Please read each statement carefully and rate how well it describes you...",
      "overview": "The RRI (Resilience Readiness Index) model describes 8 key domains...",
      "status": "published",
      "publishedAt": "2024-01-15T10:30:00.000Z",
      "createdAt": "2024-01-15T10:30:00.000Z",
      "updatedAt": "2024-01-15T10:30:00.000Z"
    }
  ],
  "total": 1
}
```

**Response Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `assessments` | Array | List of active assessments |
| `assessments[].assessmentId` | string (UUID) | Unique identifier for the assessment |
| `assessments[].title` | string | Assessment title |
| `assessments[].description` | string \| null | Assessment description |
| `assessments[].instructions` | string \| null | Instructions for taking the assessment |
| `assessments[].overview` | string \| null | Overview of the RRI model |
| `assessments[].status` | string | Assessment status (always "published" for active assessments) |
| `assessments[].publishedAt` | string (ISO 8601) \| null | Date when assessment was published |
| `assessments[].createdAt` | string (ISO 8601) | Date when assessment was created |
| `assessments[].updatedAt` | string (ISO 8601) | Date when assessment was last updated |
| `total` | number | Total count of active assessments |

**Error Responses:**

| Status Code | Description |
|-------------|-------------|
| `500 Internal Server Error` | Server error occurred while fetching assessments |

**Error Response Example:**
```json
{
  "statusCode": 500,
  "message": "Failed to retrieve active assessments",
  "error": "Internal Server Error"
}
```

## Filtering Logic

The API automatically filters assessments based on the following criteria:

1. **active_on_website = 1**: Assessment is marked as active on the website
2. **is_active = true**: Assessment is active in the system
3. **status = 'published'**: Assessment has been published

Only assessments meeting all three criteria are returned.

## Sorting

Assessments are sorted by:
1. `publishedAt` (descending) - Most recently published first
2. `createdAt` (descending) - Most recently created first (if publishedAt is null)

## Usage Examples

### Request Access Code

#### JavaScript/TypeScript (Fetch API)

```javascript
async function requestAccessCode(email, assessmentId) {
  try {
    const response = await fetch('http://localhost:3000/rri-landing/request-code', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: email,
        assessmentId: assessmentId, // optional
      }),
    });
    const data = await response.json();
    console.log('Response:', data);
    return data;
  } catch (error) {
    console.error('Error requesting access code:', error);
  }
}
```

#### JavaScript/TypeScript (Axios)

```javascript
import axios from 'axios';

async function requestAccessCode(email, assessmentId) {
  try {
    const response = await axios.post('http://localhost:3000/rri-landing/request-code', {
      email: email,
      assessmentId: assessmentId, // optional
    });
    console.log('Response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error requesting access code:', error.response?.data || error.message);
  }
}
```

### Verify Access Code

#### JavaScript/TypeScript (Fetch API)

```javascript
async function verifyAccessCode(email, code, assessmentId) {
  try {
    const response = await fetch('http://localhost:3000/rri-landing/verify-code', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: email,
        code: code,
        assessmentId: assessmentId, // optional
      }),
    });
    const data = await response.json();
    console.log('Access token:', data.accessToken);
    console.log('Redirect URL:', data.redirectUrl);
    return data;
  } catch (error) {
    console.error('Error verifying access code:', error);
  }
}
```

#### JavaScript/TypeScript (Axios)

```javascript
import axios from 'axios';

async function verifyAccessCode(email, code, assessmentId) {
  try {
    const response = await axios.post('http://localhost:3000/rri-landing/verify-code', {
      email: email,
      code: code,
      assessmentId: assessmentId, // optional
    });
    console.log('Access token:', response.data.accessToken);
    console.log('Redirect URL:', response.data.redirectUrl);
    return response.data;
  } catch (error) {
    console.error('Error verifying access code:', error.response?.data || error.message);
  }
}
```

### Get Active Assessments

#### JavaScript/TypeScript (Fetch API)

```javascript
async function getActiveAssessments() {
  try {
    const response = await fetch('http://localhost:3000/rri-landing/assessments');
    const data = await response.json();
    console.log('Active assessments:', data.assessments);
    console.log('Total:', data.total);
    return data;
  } catch (error) {
    console.error('Error fetching assessments:', error);
  }
}
```

#### JavaScript/TypeScript (Axios)

```javascript
import axios from 'axios';

async function getActiveAssessments() {
  try {
    const response = await axios.get('http://localhost:3000/rri-landing/assessments');
    console.log('Active assessments:', response.data.assessments);
    return response.data;
  } catch (error) {
    console.error('Error fetching assessments:', error);
  }
}
```

### cURL Examples

#### Request Access Code

```bash
curl -X POST http://localhost:3000/rri-landing/request-code \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json' \
  -d '{
    "email": "user@example.com",
    "assessmentId": "uuid-here"
  }'
```

#### Verify Access Code

```bash
curl -X POST http://localhost:3000/rri-landing/verify-code \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json' \
  -d '{
    "email": "user@example.com",
    "code": "123456",
    "assessmentId": "uuid-here"
  }'
```

#### Get Active Assessments

```bash
curl -X GET \
  http://localhost:3000/rri-landing/assessments \
  -H 'Accept: application/json'
```

### Postman

1. **Request Access Code:**
   - Create a new POST request
   - URL: `http://localhost:3000/rri-landing/request-code`
   - Body (raw JSON):
     ```json
     {
       "email": "user@example.com",
       "assessmentId": "uuid-here"
     }
     ```
   - No authentication headers required
   - Send request

2. **Verify Access Code:**
   - Create a new POST request
   - URL: `http://localhost:3000/rri-landing/verify-code`
   - Body (raw JSON):
     ```json
     {
       "email": "user@example.com",
       "code": "123456",
       "assessmentId": "uuid-here"
     }
     ```
   - No authentication headers required
   - Send request

3. **Get Active Assessments:**
   - Create a new GET request
   - URL: `http://localhost:3000/rri-landing/assessments`
   - No authentication headers required
   - Send request

## Module Structure

```
src/modules/rri-landing-page/
├── controllers/
│   └── rri-landing-page.controller.ts    # Controller with public endpoints
├── services/
│   └── rri-landing-page.service.ts      # Service with business logic
├── dto/
│   └── landing-page-assessment.dto.ts   # Data Transfer Objects
├── rri-landing-page.module.ts           # Module definition
└── README.md                             # This file
```

## Security Features

### Access Code System

- **Code Expiry:** Access codes expire after 2 minutes (configurable via `EMAIL_ACCESS_CODE_EXPIRY_MINUTES` env variable)
- **One-Time Use:** Each code can only be used once. After verification, the code is marked as used and cannot be reused
- **Rate Limiting:** Same email se 1 minute mein maximum 1 code request allowed (prevents spam/abuse)
- **Secure Responses:** Response messages don't reveal if email exists (security best practice)
- **JWT Tokens:** Access tokens are valid for 24 hours after code verification

### General Security

- This is a **public API** - no authentication is required for these endpoints
- The endpoints are designed for public-facing landing pages
- Only published and active assessments are returned
- The API does not expose sensitive information like user responses or internal assessment data
- All dates are returned in ISO 8601 format

## Related Modules

- **RQ Resilience Module** (`src/modules/rq-resilience/`): Main module for managing RQ Resilience Assessments
- **Assessment Entity**: `src/modules/rq-resilience/entities/rq-resilience-assessment.entity.ts`

## Database Schema

### rq_resilience_assessment Table

The API queries the `rq_resilience_assessment` table with the following relevant columns:

- `assessment_id` (UUID, Primary Key)
- `title` (VARCHAR)
- `description` (TEXT, nullable)
- `instructions` (TEXT, nullable)
- `overview` (TEXT, nullable)
- `status` (VARCHAR) - Must be 'published'
- `is_active` (BOOLEAN) - Must be true
- `active_on_website` (BIT) - Must be 1
- `published_at` (TIMESTAMP, nullable)
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)

### email_access_code Table

The access code system uses the `email_access_code` table with the following columns:

- `id` (UUID, Primary Key)
- `email` (VARCHAR, indexed) - User email address
- `code` (VARCHAR(6), indexed) - 6-digit access code
- `assessment_id` (UUID, nullable, indexed) - Optional assessment ID
- `is_used` (BOOLEAN, default false) - Whether code has been used
- `expires_at` (TIMESTAMP, indexed) - Code expiration time
- `created_at` (TIMESTAMP) - When code was created
- `used_at` (TIMESTAMP, nullable) - When code was used

## Environment Variables

- `EMAIL_ACCESS_CODE_EXPIRY_MINUTES=2` (default: 2 minutes, configurable)
  - Code expiry time in minutes
  - Can be changed in .env file without code changes

