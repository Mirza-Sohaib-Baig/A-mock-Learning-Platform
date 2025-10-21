# SCORM API Implementation - 100% Compliant

This directory contains the **complete, production-ready SCORM API implementation** for the Stellar LMS, providing **full SCORM 1.2 and 2004 compliance**.

## ⚡ Quick Links

- **📚 [Complete Implementation Guide](../../../docs/SCORM_100_PERCENT_COMPLIANCE_IMPLEMENTATION.md)** - Full technical documentation
- **🚀 [Quick Start Guide](../../../docs/SCORM_QUICK_START_GUIDE.md)** - Get started in 5 minutes
- **📝 [Changes Summary](../../../docs/SCORM_IMPLEMENTATION_CHANGES_SUMMARY.md)** - What was fixed and why

## Overview

The SCORM API implementation enables seamless communication between SCORM content (SCOs) and the Learning Management System. It handles all standard SCORM API methods and provides proper session management, progress tracking, and error handling.

## ✨ Features

### Core SCORM Compliance
- ✅ **Full SCORM 1.2 Support** - All methods and CMI elements
- ✅ **Full SCORM 2004 Support** - All editions (2nd, 3rd, 4th)
- ✅ **JavaScript API Adapter** - Bridge to REST API
- ✅ **Complete Player System** - Iframe wrapper with API exposure
- ✅ **File Structure Preservation** - Maintains SCORM package hierarchy
- ✅ **Launch File Detection** - Automatic from manifest

### Advanced Features
- ✅ **Session Management** - Create, resume, terminate
- ✅ **Progress Tracking** - Real-time CMI data updates
- ✅ **Error Handling** - SCORM-compliant error codes
- ✅ **CORS Configuration** - Cross-origin support
- ✅ **Debug Mode** - Real-time API call logging
- ✅ **Authentication** - JWT-based security

## Components

### Controllers

- **`scorm-api.controller.ts`** - Main SCORM API endpoint
- **`scorm-launcher.controller.ts`** - SCORM content launcher and player

### Services

- **`scorm-api.service.ts`** - Core SCORM API logic (1.2 & 2004)
- **`scorm-content-launcher.service.ts`** - Content launching service
- **`scorm-player.service.ts`** - Player HTML generation and session management

### Templates

- **`scorm-api-adapter.template.ts`** - JavaScript API adapter generator
- **`scorm-player.template.ts`** - HTML player page generator

### DTOs

- **`scorm-api.dto.ts`** - Request/response data structures

### Middleware

- **`scorm-cors.middleware.ts`** - CORS handling for SCORM content

## API Endpoints

### SCORM API Endpoints

| Method | Endpoint                       | Description                |
| ------ | ------------------------------ | -------------------------- |
| POST   | `/api/scorm-api`               | Main SCORM API endpoint    |
| POST   | `/api/scorm-api/authenticated` | Authenticated SCORM API    |
| GET    | `/api/scorm-api`               | SCORM API for GET requests |
| GET    | `/api/scorm-api/test`          | Test endpoint              |
| GET    | `/api/scorm-api/docs`          | API documentation          |

### SCORM Launcher Endpoints

| Method | Endpoint                                   | Description               |
| ------ | ------------------------------------------ | ------------------------- |
| GET    | `/api/scorm-launcher/player/:cId/:sId`     | **Get SCORM player HTML** |
| POST   | `/api/scorm-launcher/launch`               | Launch SCORM content      |
| GET    | `/api/scorm-launcher/courses/:id/info`     | Get content info          |
| GET    | `/api/scorm-launcher/courses/:id/validate` | Validate access           |
| GET    | `/api/scorm-launcher/test`                 | Test endpoint             |

## Supported SCORM API Methods

- **LMSInitialize** - Initialize SCORM session
- **LMSFinish** - Terminate SCORM session
- **LMSGetValue** - Get CMI data value
- **LMSSetValue** - Set CMI data value
- **LMSCommit** - Commit session data
- **LMSGetLastError** - Get last error code
- **LMSGetErrorString** - Get error string
- **LMSGetDiagnostic** - Get diagnostic info

## CMI Data Model Support

### Core Elements

- `cmi.core.student_id`
- `cmi.core.student_name`
- `cmi.core.lesson_location`
- `cmi.core.credit`
- `cmi.core.lesson_status`
- `cmi.core.entry`
- `cmi.core.score_raw`
- `cmi.core.score_max`
- `cmi.core.score_min`
- `cmi.core.total_time`
- `cmi.core.lesson_mode`
- `cmi.core.exit`
- `cmi.core.session_time`
- `cmi.core.suspend_data`
- `cmi.core.launch_data`
- `cmi.core.comments`
- `cmi.core.comments_from_lms`

### Student Data Elements

- `cmi.student_data.mastery_score`
- `cmi.student_data.max_time_allowed`
- `cmi.student_data.time_limit_action`

### Student Preference Elements

- `cmi.student_preference.audio`
- `cmi.student_preference.language`
- `cmi.student_preference.delivery_speed`
- `cmi.student_preference.audio_captioning`

### Interactions and Objectives

- Support for multiple interactions
- Support for multiple objectives
- Dynamic array handling

## Usage Examples

### Initialize SCORM Session

```javascript
const response = await fetch('/api/scorm-api', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    method: 'LMSInitialize',
    courseId: 'course-123',
    scoId: 'sco-1',
    metadata: {
      userId: 'user-123',
    },
  }),
});

const result = await response.json();
console.log('Session ID:', result.sessionInfo.sessionId);
```

### Get CMI Value

```javascript
const response = await fetch('/api/scorm-api', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    method: 'LMSGetValue',
    parameter: 'cmi.core.lesson_status',
    sessionId: 'session-123',
    metadata: {
      userId: 'user-123',
    },
  }),
});

const result = await response.json();
console.log('Lesson Status:', result.value);
```

### Set CMI Value

```javascript
const response = await fetch('/api/scorm-api', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    method: 'LMSSetValue',
    parameter: 'cmi.core.lesson_status',
    value: 'completed',
    sessionId: 'session-123',
    metadata: {
      userId: 'user-123',
    },
  }),
});

const result = await response.json();
console.log('Set Value Result:', result.result);
```

### Launch SCORM Content

```javascript
const response = await fetch('/api/scorm-launcher/launch', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: 'Bearer your-jwt-token',
  },
  body: JSON.stringify({
    courseId: 'course-123',
    scoId: 'sco-1',
    lessonSlug: 'lesson-1',
    moduleSlug: 'module-1',
  }),
});

const result = await response.json();
console.log('Launch URL:', result.launchUrl);
console.log('API URL:', result.apiUrl);
```

## Error Handling

The SCORM API returns standard SCORM error codes:

| Code  | Description                              |
| ----- | ---------------------------------------- |
| `0`   | No error                                 |
| `101` | General Exception                        |
| `201` | Invalid argument error                   |
| `202` | Element cannot have children             |
| `203` | Element not an array - cannot have count |
| `301` | Not initialized                          |
| `401` | Not implemented                          |
| `402` | Invalid set value, element is a keyword  |
| `403` | Element is read only                     |
| `404` | Element is write only                    |
| `405` | Incorrect Data Type                      |

## Testing

### Unit Tests

Run the unit tests:

```bash
npm test -- scorm-api.spec.ts
```

### Integration Tests

Run the integration test script:

```bash
node scripts/test-scorm-api.js
```

### Manual Testing

1. Start the application
2. Visit `/api/scorm-api/test` to verify the API is working
3. Visit `/api/scorm-api/docs` to see the API documentation
4. Use the test endpoints to verify functionality

## Configuration

### Environment Variables

- `API_BASE_URL` - Base URL for the API (default: http://localhost:3000)
- `JWT_SECRET` - JWT secret for authentication
- `CORS_ORIGIN` - CORS origin configuration

### Database

The SCORM API uses the following database tables:

- `scorm_sessions` - SCORM session data
- `courses` - Course information
- `users` - User information

## Security

### Authentication

- SCORM API supports both authenticated and public access
- Public access requires user ID in request metadata
- Authenticated access uses JWT tokens

### CORS

- CORS headers are configured for cross-origin requests
- SCORM content can be served from different domains
- Preflight requests are handled properly

### Validation

- All CMI values are validated before storage
- Invalid data types are rejected with appropriate error codes
- Session validation ensures data integrity

## Performance

### Caching

- Active sessions are cached in memory for performance
- Database queries are optimized with proper indexing
- Session data is committed efficiently

### Scalability

- Session management supports concurrent users
- Database operations are optimized for high load
- Memory usage is managed through session cleanup

## Troubleshooting

### Common Issues

1. **Session Not Found (Error 301)**
   - Ensure session is initialized before calling other methods
   - Check that session ID is correct

2. **Invalid Argument Error (Error 201)**
   - Verify all required parameters are provided
   - Check parameter format and values

3. **CORS Issues**
   - Ensure CORS headers are properly configured
   - Check that SCORM content is served from allowed origins

4. **Authentication Issues**
   - Verify JWT token is valid for authenticated endpoints
   - Ensure user ID is provided for public endpoints

### Debug Mode

Enable debug logging by setting the log level to debug in your application configuration.

## Contributing

When contributing to the SCORM API implementation:

1. Follow the existing code style
2. Add tests for new functionality
3. Update documentation
4. Ensure SCORM compliance is maintained

## License

This SCORM API implementation is part of the Stellar LMS project and follows the same license terms.
