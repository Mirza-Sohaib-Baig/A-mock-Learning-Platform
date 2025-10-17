# SCORM Frontend Implementation Guide

## 🎯 Complete Guide for 100% SCORM Compliance in Next.js Frontend

This document provides **everything** you need to implement SCORM functionality in your Next.js frontend.

---

## 📋 Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [File Structure](#file-structure)
3. [API Endpoints Reference](#api-endpoints-reference)
4. [Implementation Flow](#implementation-flow)
5. [Step-by-Step Implementation](#step-by-step-implementation)
6. [SCORM API Bridge](#scorm-api-bridge)
7. [Error Handling](#error-handling)
8. [Testing](#testing)

---

## 1. Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     Next.js Frontend                         │
│                                                              │
│  User clicks "Launch Course"                                │
│         ↓                                                    │
│  1. Call Backend: Get Launch Info                           │
│         ↓                                                    │
│  2. Render SCORM Player Component                           │
│         ↓                                                    │
│  3. Initialize SCORM API (window.API)                       │
│         ↓                                                    │
│  4. Load SCORM Content in <iframe>                          │
│         ↓                                                    │
│  5. SCORM Content calls API methods                         │
│         ↓                                                    │
│  6. Frontend translates to REST API calls                   │
│         ↓                                                    │
│  7. Backend saves progress                                  │
│         ↓                                                    │
│  8. On close: Call LMSFinish                                │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. File Structure

Create these files in your Next.js frontend:

```
src/
├── app/
│   └── course/
│       └── [courseId]/
│           └── scorm/
│               └── [scoId]/
│                   └── page.tsx              # Main SCORM player page
│
├── components/
│   └── scorm/
│       ├── ScormPlayer.tsx                   # Player container component
│       ├── ScormIframe.tsx                   # Iframe wrapper
│       ├── ScormHeader.tsx                   # Player header
│       └── ScormLoadingOverlay.tsx           # Loading state
│
├── hooks/
│   └── scorm/
│       ├── useScormSession.ts                # Session management
│       ├── useScormApi.ts                    # SCORM API implementation
│       └── useScormProgress.ts               # Progress tracking
│
├── lib/
│   └── scorm/
│       ├── scorm-api-bridge.ts               # Core SCORM API logic
│       ├── scorm-types.ts                    # TypeScript types
│       └── scorm-constants.ts                # Error codes, etc.
│
└── styles/
    └── scorm-player.css                      # Player styles
```

---

## 3. API Endpoints Reference

### Base URL

```
Backend Base URL: localhost:4000/api
```

### 3.1 Launch SCORM Content

**Endpoint:** `POST /api/scorm-launcher/launch`

**Purpose:** Get all information needed to launch SCORM content

**Headers:**

```typescript
{
  'Content-Type': 'application/json',
  'Authorization': 'Bearer {JWT_TOKEN}'
}
```

**Request Body:**

```typescript
{
  courseId: string;      // UUID of the course
  scoId: string;         // SCO ID from course manifest (e.g., "sco_lesson_1")
  lessonSlug?: string;   // Optional: Lesson slug
  moduleSlug?: string;   // Optional: Module slug
}
```

**Example Request:**

```json
{
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "scoId": "sco_lesson_1",
  "lessonSlug": "lesson-1-js-overview",
  "moduleSlug": "module-1-js-basics"
}
```

**Response (200 OK):**

```typescript
{
  launchUrl: string; // Direct URL to SCORM content (on CDN)
  sessionId: string; // SCORM session ID (use for all API calls)
  apiUrl: string; // Backend SCORM API URL
  courseTitle: string; // Course title for display
  scoTitle: string; // SCO title for display
  scormVersion: '1.2' | '2004'; // SCORM version
  parameters: {
    userId: string;
    courseId: string;
    scoId: string;
    sessionId: string;
    apiUrl: string;
  }
}
```

**Example Response:**

```json
{
  "launchUrl": "https://cdn.digitaloceanspaces.com/course-123/lesson-1/index.html",
  "sessionId": "session_20240101_123456_abc",
  "apiUrl": "https://your-backend.com/api/scorm-api",
  "courseTitle": "JavaScript Fundamentals",
  "scoTitle": "Introduction to JavaScript",
  "scormVersion": "1.2",
  "parameters": {
    "userId": "user-456",
    "courseId": "550e8400-e29b-41d4-a716-446655440000",
    "scoId": "sco_lesson_1",
    "sessionId": "session_20240101_123456_abc",
    "apiUrl": "https://your-backend.com/api/scorm-api"
  }
}
```

**Error Responses:**

```typescript
// 401 Unauthorized
{
  "statusCode": 401,
  "message": "Unauthorized"
}

// 404 Not Found
{
  "statusCode": 404,
  "message": "Course or SCO not found"
}

// 403 Forbidden
{
  "statusCode": 403,
  "message": "User not enrolled in this course"
}
```

---

### 3.2 SCORM API Calls

**Endpoint:** `POST /api/scorm-api`

**Purpose:** Handle all SCORM API method calls (LMSInitialize, LMSGetValue, etc.)

**Headers:**

```typescript
{
  'Content-Type': 'application/json'
  // Note: This endpoint does NOT require Authorization header
  // Session is validated via sessionId in the request body
}
```

**Request Body:**

```typescript
{
  method: string;        // SCORM method name (see list below)
  sessionId: string;     // Session ID from launch response
  courseId: string;      // Course ID
  scoId: string;         // SCO ID
  parameter?: string;    // For GetValue/SetValue (CMI element name)
  value?: string;        // For SetValue (CMI element value)
  metadata?: {
    userId: string;
    scormVersion: '1.2' | '2004';
    timestamp: string;   // ISO 8601 format
  };
}
```

**Supported Methods (SCORM 1.2):**

- `LMSInitialize` - Initialize session
- `LMSFinish` - Terminate session
- `LMSGetValue` - Get CMI data
- `LMSSetValue` - Set CMI data
- `LMSCommit` - Commit data to database
- `LMSGetLastError` - Get last error code
- `LMSGetErrorString` - Get error string
- `LMSGetDiagnostic` - Get diagnostic info

**Supported Methods (SCORM 2004):**

- `Initialize` - Initialize session
- `Terminate` - Terminate session
- `GetValue` - Get CMI data
- `SetValue` - Set CMI data
- `Commit` - Commit data to database
- `GetLastError` - Get last error code
- `GetErrorString` - Get error string
- `GetDiagnostic` - Get diagnostic info

**Example Requests:**

**Initialize Session:**

```json
{
  "method": "LMSInitialize",
  "sessionId": "session_20240101_123456_abc",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "scoId": "sco_lesson_1",
  "parameter": "",
  "metadata": {
    "userId": "user-456",
    "scormVersion": "1.2",
    "timestamp": "2024-01-01T12:34:56.789Z"
  }
}
```

**Get Lesson Status:**

```json
{
  "method": "LMSGetValue",
  "sessionId": "session_20240101_123456_abc",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "scoId": "sco_lesson_1",
  "parameter": "cmi.core.lesson_status"
}
```

**Set Score:**

```json
{
  "method": "LMSSetValue",
  "sessionId": "session_20240101_123456_abc",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "scoId": "sco_lesson_1",
  "parameter": "cmi.core.score.raw",
  "value": "85"
}
```

**Commit Data:**

```json
{
  "method": "LMSCommit",
  "sessionId": "session_20240101_123456_abc",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "scoId": "sco_lesson_1",
  "parameter": ""
}
```

**Finish Session:**

```json
{
  "method": "LMSFinish",
  "sessionId": "session_20240101_123456_abc",
  "courseId": "550e8400-e29b-41d4-a716-446655440000",
  "scoId": "sco_lesson_1",
  "parameter": ""
}
```

**Response (200 OK):**

```typescript
{
  result: string;           // "true" or "false" or actual value for GetValue
  errorCode: string;        // "0" for success, error code for failure
  errorString?: string;     // Error message (if error)
  diagnostic?: string;      // Diagnostic info (if error)
  value?: string;           // Returned value for GetValue
  sessionInfo?: {
    sessionId: string;
    courseId: string;
    scoId: string;
    sessionStatus: string;
  };
}
```

**Example Responses:**

**Initialize Success:**

```json
{
  "result": "true",
  "errorCode": "0",
  "sessionInfo": {
    "sessionId": "session_20240101_123456_abc",
    "courseId": "550e8400-e29b-41d4-a716-446655440000",
    "scoId": "sco_lesson_1",
    "sessionStatus": "active"
  }
}
```

**GetValue Success:**

```json
{
  "result": "completed",
  "errorCode": "0",
  "value": "completed"
}
```

**SetValue Success:**

```json
{
  "result": "true",
  "errorCode": "0"
}
```

**Error Response:**

```json
{
  "result": "false",
  "errorCode": "301",
  "errorString": "Not initialized",
  "diagnostic": "Session not found or expired"
}
```

---

### 3.3 Get Session Progress (Optional)

**Endpoint:** `GET /api/scorm-progress/sessions/{sessionId}`

**Purpose:** Get current session progress and data

**Headers:**

```typescript
{
  'Authorization': 'Bearer {JWT_TOKEN}'
}
```

**Response (200 OK):**

```typescript
{
  sessionId: string;
  courseId: string;
  scoId: string;
  sessionStatus: 'active' | 'terminated' | 'suspended';
  completionStatus: string;
  successStatus: string;
  progressMeasure: number;
  scoreRaw: number;
  scoreScaled: number;
  totalTime: number;
  lessonLocation: string;
  suspendData: string;
}
```

---

## 4. Implementation Flow

### Complete User Journey:

```
1. User clicks "Launch Course" button
   ↓
2. Frontend: Call POST /api/scorm-launcher/launch
   ↓
3. Backend: Creates session, returns launch info
   ↓
4. Frontend: Render SCORM player component
   ↓
5. Frontend: Initialize SCORM API (window.API)
   ↓
6. Frontend: Load SCORM content in <iframe src={launchUrl}>
   ↓
7. SCORM Content: Calls API.LMSInitialize("")
   ↓
8. Frontend API Bridge: Translates to POST /api/scorm-api
   ↓
9. Backend: Validates session, returns success
   ↓
10. SCORM Content: Calls API.LMSGetValue("cmi.core.lesson_status")
   ↓
11. Frontend: Translates to POST /api/scorm-api
   ↓
12. Backend: Returns saved status
   ↓
13. User interacts with content...
   ↓
14. SCORM Content: Calls API.LMSSetValue("cmi.core.score.raw", "85")
   ↓
15. Frontend: Translates to POST /api/scorm-api
   ↓
16. Backend: Saves score
   ↓
17. SCORM Content: Calls API.LMSCommit("")
   ↓
18. Frontend: Translates to POST /api/scorm-api
   ↓
19. Backend: Persists all changes to database
   ↓
20. User closes window/tab
   ↓
21. Frontend: beforeunload event → API.LMSFinish("")
   ↓
22. Backend: Terminates session
```

---

## 5. Step-by-Step Implementation

### Step 1: Create TypeScript Types

**File:** `src/lib/scorm/scorm-types.ts`

```typescript
// Launch response from backend
export interface ScormLaunchResponse {
  launchUrl: string;
  sessionId: string;
  apiUrl: string;
  courseTitle: string;
  scoTitle: string;
  scormVersion: '1.2' | '2004';
  parameters: {
    userId: string;
    courseId: string;
    scoId: string;
    sessionId: string;
    apiUrl: string;
  };
}

// SCORM API request
export interface ScormApiRequest {
  method: string;
  sessionId: string;
  courseId: string;
  scoId: string;
  parameter?: string;
  value?: string;
  metadata?: {
    userId: string;
    scormVersion: '1.2' | '2004';
    timestamp: string;
  };
}

// SCORM API response
export interface ScormApiResponse {
  result: string;
  errorCode: string;
  errorString?: string;
  diagnostic?: string;
  value?: string;
  sessionInfo?: {
    sessionId: string;
    courseId: string;
    scoId: string;
    sessionStatus: string;
  };
}

// SCORM API interface (what gets exposed on window)
export interface ScormAPI {
  LMSInitialize: (parameter: string) => string;
  LMSFinish: (parameter: string) => string;
  LMSGetValue: (element: string) => string;
  LMSSetValue: (element: string, value: string) => string;
  LMSCommit: (parameter: string) => string;
  LMSGetLastError: () => string;
  LMSGetErrorString: (errorCode: string) => string;
  LMSGetDiagnostic: (errorCode: string) => string;
}

// Extend window to include SCORM API
declare global {
  interface Window {
    API: ScormAPI;
    API_1484_11: ScormAPI; // SCORM 2004
  }
}
```

---

### Step 2: Create SCORM Constants

**File:** `src/lib/scorm/scorm-constants.ts`

```typescript
// SCORM Error Codes
export const SCORM_ERRORS = {
  NO_ERROR: '0',
  GENERAL_EXCEPTION: '101',
  INVALID_ARGUMENT: '201',
  ELEMENT_CANNOT_HAVE_CHILDREN: '202',
  ELEMENT_NOT_ARRAY: '203',
  NOT_INITIALIZED: '301',
  NOT_IMPLEMENTED: '401',
  INVALID_SET_VALUE: '402',
  ELEMENT_READ_ONLY: '403',
  ELEMENT_WRITE_ONLY: '404',
  INCORRECT_DATA_TYPE: '405',
} as const;

// SCORM Error Messages
export const SCORM_ERROR_MESSAGES: Record<string, string> = {
  '0': 'No error',
  '101': 'General Exception',
  '201': 'Invalid argument error',
  '202': 'Element cannot have children',
  '203': 'Element not an array',
  '301': 'Not initialized',
  '401': 'Not implemented',
  '402': 'Invalid set value',
  '403': 'Element is read only',
  '404': 'Element is write only',
  '405': 'Incorrect Data Type',
};

// CMI Element Names (SCORM 1.2)
export const CMI_ELEMENTS_12 = {
  STUDENT_ID: 'cmi.core.student_id',
  STUDENT_NAME: 'cmi.core.student_name',
  LESSON_LOCATION: 'cmi.core.lesson_location',
  CREDIT: 'cmi.core.credit',
  LESSON_STATUS: 'cmi.core.lesson_status',
  ENTRY: 'cmi.core.entry',
  SCORE_RAW: 'cmi.core.score.raw',
  SCORE_MAX: 'cmi.core.score.max',
  SCORE_MIN: 'cmi.core.score.min',
  TOTAL_TIME: 'cmi.core.total_time',
  LESSON_MODE: 'cmi.core.lesson_mode',
  EXIT: 'cmi.core.exit',
  SESSION_TIME: 'cmi.core.session_time',
  SUSPEND_DATA: 'cmi.suspend_data',
} as const;

// CMI Element Names (SCORM 2004)
export const CMI_ELEMENTS_2004 = {
  COMPLETION_STATUS: 'cmi.completion_status',
  SUCCESS_STATUS: 'cmi.success_status',
  SCORE_SCALED: 'cmi.score.scaled',
  SCORE_RAW: 'cmi.score.raw',
  SCORE_MAX: 'cmi.score.max',
  SCORE_MIN: 'cmi.score.min',
  PROGRESS_MEASURE: 'cmi.progress_measure',
  SESSION_TIME: 'cmi.session_time',
  TOTAL_TIME: 'cmi.total_time',
  LOCATION: 'cmi.location',
  SUSPEND_DATA: 'cmi.suspend_data',
} as const;
```

---

### Step 3: Create SCORM API Bridge

**File:** `src/lib/scorm/scorm-api-bridge.ts`

```typescript
import { ScormApiRequest, ScormApiResponse } from './scorm-types';
import { SCORM_ERRORS, SCORM_ERROR_MESSAGES } from './scorm-constants';

export class ScormApiBridge {
  private apiUrl: string;
  private sessionId: string;
  private courseId: string;
  private scoId: string;
  private userId: string;
  private scormVersion: '1.2' | '2004';
  private lastError: string = SCORM_ERRORS.NO_ERROR;
  private lastErrorString: string = '';
  private lastDiagnostic: string = '';
  private debugMode: boolean = false;

  constructor(config: {
    apiUrl: string;
    sessionId: string;
    courseId: string;
    scoId: string;
    userId: string;
    scormVersion: '1.2' | '2004';
    debugMode?: boolean;
  }) {
    this.apiUrl = config.apiUrl;
    this.sessionId = config.sessionId;
    this.courseId = config.courseId;
    this.scoId = config.scoId;
    this.userId = config.userId;
    this.scormVersion = config.scormVersion;
    this.debugMode = config.debugMode || false;
  }

  private log(message: string, data?: any) {
    if (this.debugMode) {
      console.log(`[SCORM API] ${message}`, data || '');
    }
  }

  private logError(message: string, error?: any) {
    console.error(`[SCORM API ERROR] ${message}`, error || '');
  }

  private setError(code: string, message?: string, diagnostic?: string) {
    this.lastError = code;
    this.lastErrorString = message || SCORM_ERROR_MESSAGES[code] || '';
    this.lastDiagnostic = diagnostic || '';
    this.logError(`Error ${code}: ${this.lastErrorString}`, diagnostic);
  }

  /**
   * Make synchronous API call to backend
   * IMPORTANT: Must be synchronous for SCORM compliance
   */
  private callLMSApi(
    method: string,
    parameter?: string,
    value?: string,
  ): ScormApiResponse {
    this.log('Calling LMS API', { method, parameter, value });

    try {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', this.apiUrl, false); // false = synchronous
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.timeout = 5000; // 5 second timeout

      const requestData: ScormApiRequest = {
        method,
        sessionId: this.sessionId,
        courseId: this.courseId,
        scoId: this.scoId,
        metadata: {
          userId: this.userId,
          scormVersion: this.scormVersion,
          timestamp: new Date().toISOString(),
        },
      };

      if (parameter !== undefined && parameter !== null) {
        requestData.parameter = parameter;
      }

      if (value !== undefined && value !== null) {
        requestData.value = value;
      }

      xhr.send(JSON.stringify(requestData));

      if (xhr.status === 200) {
        const response: ScormApiResponse = JSON.parse(xhr.responseText);
        this.log('LMS API response', response);

        if (
          response.errorCode &&
          response.errorCode !== SCORM_ERRORS.NO_ERROR
        ) {
          this.setError(
            response.errorCode,
            response.errorString,
            response.diagnostic,
          );
        } else {
          this.lastError = SCORM_ERRORS.NO_ERROR;
          this.lastErrorString = '';
          this.lastDiagnostic = '';
        }

        return response;
      } else {
        this.setError(
          SCORM_ERRORS.GENERAL_EXCEPTION,
          `HTTP ${xhr.status}: ${xhr.statusText}`,
          xhr.responseText,
        );
        return {
          result: 'false',
          errorCode: SCORM_ERRORS.GENERAL_EXCEPTION,
          errorString: `HTTP ${xhr.status}`,
        };
      }
    } catch (error: any) {
      this.logError('API call failed', error);
      this.setError(
        SCORM_ERRORS.GENERAL_EXCEPTION,
        'Network error',
        error.message,
      );
      return {
        result: 'false',
        errorCode: SCORM_ERRORS.GENERAL_EXCEPTION,
        errorString: 'Network error',
      };
    }
  }

  // SCORM 1.2 API Methods
  public LMSInitialize(parameter: string): string {
    this.log('LMSInitialize called', parameter);
    const response = this.callLMSApi('LMSInitialize', parameter);
    return response.result === 'true' ? 'true' : 'false';
  }

  public LMSFinish(parameter: string): string {
    this.log('LMSFinish called', parameter);
    const response = this.callLMSApi('LMSFinish', parameter);
    return response.result === 'true' ? 'true' : 'false';
  }

  public LMSGetValue(element: string): string {
    this.log('LMSGetValue called', element);
    const response = this.callLMSApi('LMSGetValue', element);
    return response.value || response.result || '';
  }

  public LMSSetValue(element: string, value: string): string {
    this.log('LMSSetValue called', { element, value });
    const response = this.callLMSApi('LMSSetValue', element, value);
    return response.result === 'true' ? 'true' : 'false';
  }

  public LMSCommit(parameter: string): string {
    this.log('LMSCommit called', parameter);
    const response = this.callLMSApi('LMSCommit', parameter);
    return response.result === 'true' ? 'true' : 'false';
  }

  public LMSGetLastError(): string {
    return this.lastError;
  }

  public LMSGetErrorString(errorCode: string): string {
    if (errorCode) {
      return SCORM_ERROR_MESSAGES[errorCode] || '';
    }
    return this.lastErrorString;
  }

  public LMSGetDiagnostic(errorCode: string): string {
    return this.lastDiagnostic;
  }

  // SCORM 2004 API Methods (mapped to same handlers)
  public Initialize(parameter: string): string {
    return this.LMSInitialize(parameter);
  }

  public Terminate(parameter: string): string {
    return this.LMSFinish(parameter);
  }

  public GetValue(element: string): string {
    return this.LMSGetValue(element);
  }

  public SetValue(element: string, value: string): string {
    return this.LMSSetValue(element, value);
  }

  public Commit(parameter: string): string {
    return this.LMSCommit(parameter);
  }

  public GetLastError(): string {
    return this.LMSGetLastError();
  }

  public GetErrorString(errorCode: string): string {
    return this.LMSGetErrorString(errorCode);
  }

  public GetDiagnostic(errorCode: string): string {
    return this.LMSGetDiagnostic(errorCode);
  }
}
```

---

### Step 4: Create useScormApi Hook

**File:** `src/hooks/scorm/useScormApi.ts`

```typescript
'use client';

import { useEffect, useRef } from 'react';
import { ScormApiBridge } from '@/lib/scorm/scorm-api-bridge';
import { ScormAPI } from '@/lib/scorm/scorm-types';

interface UseScormApiProps {
  apiUrl: string;
  sessionId: string;
  courseId: string;
  scoId: string;
  userId: string;
  scormVersion: '1.2' | '2004';
  debugMode?: boolean;
}

export function useScormApi(props: UseScormApiProps) {
  const bridgeRef = useRef<ScormApiBridge | null>(null);

  useEffect(() => {
    // Create SCORM API bridge
    const bridge = new ScormApiBridge({
      apiUrl: props.apiUrl,
      sessionId: props.sessionId,
      courseId: props.courseId,
      scoId: props.scoId,
      userId: props.userId,
      scormVersion: props.scormVersion,
      debugMode: props.debugMode,
    });

    bridgeRef.current = bridge;

    // Create SCORM API object
    const scormApi: ScormAPI = {
      LMSInitialize: (parameter: string) => bridge.LMSInitialize(parameter),
      LMSFinish: (parameter: string) => bridge.LMSFinish(parameter),
      LMSGetValue: (element: string) => bridge.LMSGetValue(element),
      LMSSetValue: (element: string, value: string) =>
        bridge.LMSSetValue(element, value),
      LMSCommit: (parameter: string) => bridge.LMSCommit(parameter),
      LMSGetLastError: () => bridge.LMSGetLastError(),
      LMSGetErrorString: (errorCode: string) =>
        bridge.LMSGetErrorString(errorCode),
      LMSGetDiagnostic: (errorCode: string) =>
        bridge.LMSGetDiagnostic(errorCode),
    };

    // Expose on window for SCORM 1.2
    if (props.scormVersion === '1.2') {
      window.API = scormApi;
      if (window.parent && window.parent !== window) {
        window.parent.API = scormApi;
      }
    }

    // Expose on window for SCORM 2004
    if (props.scormVersion === '2004') {
      window.API_1484_11 = {
        Initialize: (parameter: string) => bridge.Initialize(parameter),
        Terminate: (parameter: string) => bridge.Terminate(parameter),
        GetValue: (element: string) => bridge.GetValue(element),
        SetValue: (element: string, value: string) =>
          bridge.SetValue(element, value),
        Commit: (parameter: string) => bridge.Commit(parameter),
        GetLastError: () => bridge.GetLastError(),
        GetErrorString: (errorCode: string) => bridge.GetErrorString(errorCode),
        GetDiagnostic: (errorCode: string) => bridge.GetDiagnostic(errorCode),
      };
      if (window.parent && window.parent !== window) {
        window.parent.API_1484_11 = window.API_1484_11;
      }
    }

    console.log('[SCORM] API initialized', {
      version: props.scormVersion,
      sessionId: props.sessionId,
    });

    // Cleanup on unmount
    return () => {
      // Try to finish session on unmount
      try {
        if (props.scormVersion === '1.2') {
          bridge.LMSFinish('');
          delete window.API;
          if (window.parent && window.parent !== window) {
            delete window.parent.API;
          }
        } else {
          bridge.Terminate('');
          delete window.API_1484_11;
          if (window.parent && window.parent !== window) {
            delete window.parent.API_1484_11;
          }
        }
      } catch (error) {
        console.error('[SCORM] Error during cleanup', error);
      }
    };
  }, [props]);

  return bridgeRef.current;
}
```

---

### Step 5: Create useScormSession Hook

**File:** `src/hooks/scorm/useScormSession.ts`

```typescript
'use client';

import { useState, useEffect } from 'react';
import { ScormLaunchResponse } from '@/lib/scorm/scorm-types';

interface UseScormSessionProps {
  courseId: string;
  scoId: string;
  backendUrl: string;
  authToken: string;
}

export function useScormSession(props: UseScormSessionProps) {
  const [sessionData, setSessionData] = useState<ScormLaunchResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function initializeSession() {
      try {
        const response = await fetch(
          `${props.backendUrl}/api/scorm-launcher/launch`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${props.authToken}`,
            },
            body: JSON.stringify({
              courseId: props.courseId,
              scoId: props.scoId,
            }),
          },
        );

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(
            errorData.message || 'Failed to launch SCORM content',
          );
        }

        const data: ScormLaunchResponse = await response.json();
        setSessionData(data);
        setError(null);
      } catch (err: any) {
        console.error('[SCORM] Failed to initialize session', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    initializeSession();
  }, [props.courseId, props.scoId, props.backendUrl, props.authToken]);

  return { sessionData, loading, error };
}
```

---

### Step 6: Create ScormPlayer Component

**File:** `src/components/scorm/ScormPlayer.tsx`

```typescript
'use client';

import { useEffect, useRef, useState } from 'react';
import { useScormApi } from '@/hooks/scorm/useScormApi';
import { ScormLaunchResponse } from '@/lib/scorm/scorm-types';
import ScormHeader from './ScormHeader';
import ScormLoadingOverlay from './ScormLoadingOverlay';

interface ScormPlayerProps {
  sessionData: ScormLaunchResponse;
  debugMode?: boolean;
}

export default function ScormPlayer({ sessionData, debugMode = false }: ScormPlayerProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [loading, setLoading] = useState(true);

  // Initialize SCORM API
  useScormApi({
    apiUrl: sessionData.apiUrl,
    sessionId: sessionData.sessionId,
    courseId: sessionData.parameters.courseId,
    scoId: sessionData.parameters.scoId,
    userId: sessionData.parameters.userId,
    scormVersion: sessionData.scormVersion,
    debugMode: debugMode,
  });

  useEffect(() => {
    // Handle iframe load
    const iframe = iframeRef.current;
    if (iframe) {
      const handleLoad = () => {
        setTimeout(() => {
          setLoading(false);
        }, 500);
      };

      iframe.addEventListener('load', handleLoad);

      // Timeout fallback
      const timeout = setTimeout(() => {
        setLoading(false);
      }, 10000);

      return () => {
        iframe.removeEventListener('load', handleLoad);
        clearTimeout(timeout);
      };
    }
  }, []);

  // Handle window unload
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      try {
        if (sessionData.scormVersion === '1.2' && window.API) {
          window.API.LMSFinish('');
        } else if (sessionData.scormVersion === '2004' && window.API_1484_11) {
          window.API_1484_11.Terminate('');
        }
      } catch (error) {
        console.error('[SCORM] Error terminating session', error);
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [sessionData.scormVersion]);

  return (
    <div className="scorm-player-container">
      <ScormLoadingOverlay visible={loading} />

      <ScormHeader
        title={sessionData.scoTitle}
        scormVersion={sessionData.scormVersion}
      />

      <iframe
        ref={iframeRef}
        src={sessionData.launchUrl}
        className="scorm-iframe"
        allow="autoplay; fullscreen; microphone; camera"
        allowFullScreen
        title={sessionData.scoTitle}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
      />

      {debugMode && <div id="scorm-debug-panel" />}
    </div>
  );
}
```

---

### Step 7: Create Supporting Components

**File:** `src/components/scorm/ScormHeader.tsx`

```typescript
interface ScormHeaderProps {
  title: string;
  scormVersion: '1.2' | '2004';
}

export default function ScormHeader({ title, scormVersion }: ScormHeaderProps) {
  return (
    <header className="scorm-header">
      <h1>{title}</h1>
      <span className="scorm-version">SCORM {scormVersion}</span>
    </header>
  );
}
```

**File:** `src/components/scorm/ScormLoadingOverlay.tsx`

```typescript
interface ScormLoadingOverlayProps {
  visible: boolean;
}

export default function ScormLoadingOverlay({ visible }: ScormLoadingOverlayProps) {
  if (!visible) return null;

  return (
    <div className="scorm-loading-overlay">
      <div className="spinner" />
      <div className="loading-text">Loading SCORM Content...</div>
    </div>
  );
}
```

---

### Step 8: Create SCORM Player Page

**File:** `src/app/course/[courseId]/scorm/[scoId]/page.tsx`

```typescript
'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { useScormSession } from '@/hooks/scorm/useScormSession';
import ScormPlayer from '@/components/scorm/ScormPlayer';

export default function ScormPlayerPage() {
  const params = useParams();
  const searchParams = useSearchParams();

  const courseId = params.courseId as string;
  const scoId = params.scoId as string;
  const debug = searchParams.get('debug') === 'true';

  // Get auth token (adjust based on your auth implementation)
  const authToken = typeof window !== 'undefined'
    ? localStorage.getItem('authToken') || ''
    : '';

  const { sessionData, loading, error } = useScormSession({
    courseId,
    scoId,
    backendUrl: process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000',
    authToken,
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="spinner" />
          <p className="mt-4">Initializing SCORM session...</p>
        </div>
      </div>
    );
  }

  if (error || !sessionData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center text-red-600">
          <h2 className="text-xl font-bold">Error</h2>
          <p className="mt-2">{error || 'Failed to load SCORM content'}</p>
        </div>
      </div>
    );
  }

  return <ScormPlayer sessionData={sessionData} debugMode={debug} />;
}
```

---

### Step 9: Add Styles

**File:** `src/styles/scorm-player.css`

```css
/* SCORM Player Styles */
.scorm-player-container {
  width: 100vw;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f5f5;
  overflow: hidden;
}

.scorm-header {
  background: #2c3e50;
  color: white;
  padding: 12px 20px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-shrink: 0;
}

.scorm-header h1 {
  font-size: 18px;
  font-weight: 600;
  margin: 0;
}

.scorm-version {
  font-size: 12px;
  opacity: 0.8;
}

.scorm-iframe {
  flex: 1;
  border: none;
  width: 100%;
  background: white;
}

.scorm-loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(255, 255, 255, 0.95);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  z-index: 9999;
  transition: opacity 0.3s ease;
}

.spinner {
  width: 50px;
  height: 50px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #3498db;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

.loading-text {
  margin-top: 20px;
  font-size: 16px;
  color: #555;
}

#scorm-debug-panel {
  position: fixed;
  bottom: 10px;
  right: 10px;
  background: rgba(0, 0, 0, 0.9);
  color: #0f0;
  padding: 10px;
  border-radius: 4px;
  font-family: monospace;
  font-size: 11px;
  max-width: 400px;
  max-height: 200px;
  overflow: auto;
  z-index: 10000;
}
```

---

## 6. SCORM API Bridge

### How It Works:

1. **SCORM Content** calls: `API.LMSSetValue("cmi.core.score.raw", "85")`
2. **Frontend Bridge** intercepts the call
3. **Bridge** makes synchronous XMLHttpRequest to: `POST /api/scorm-api`
4. **Backend** processes and saves to database
5. **Backend** returns: `{ result: "true", errorCode: "0" }`
6. **Bridge** returns: `"true"` to SCORM content

### Critical Requirements:

✅ **Must be synchronous** - SCORM requires synchronous API calls
✅ **Must expose on window** - SCORM content looks for `window.API`
✅ **Must expose on parent** - For iframe access: `window.parent.API`
✅ **Must handle errors** - Track last error code/string/diagnostic
✅ **Must support both versions** - SCORM 1.2 and SCORM 2004

---

## 7. Error Handling

### Handle Backend Errors:

```typescript
// In your API call
try {
  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestData),
  });

  if (!response.ok) {
    if (response.status === 401) {
      // Unauthorized - redirect to login
      window.location.href = '/login';
    } else if (response.status === 403) {
      // Forbidden - show error
      alert('You are not enrolled in this course');
    } else if (response.status === 404) {
      // Not found
      alert('Course not found');
    } else {
      // Other errors
      console.error('Backend error:', response.statusText);
    }
  }
} catch (error) {
  console.error('Network error:', error);
  // Show user-friendly error
}
```

### Handle SCORM Errors:

```typescript
// SCORM content will call GetLastError
// Your bridge should track and return the last error
if (response.errorCode !== '0') {
  this.lastError = response.errorCode;
  this.lastErrorString = response.errorString;
  this.lastDiagnostic = response.diagnostic;
}
```

---

## 8. Testing

### Test Checklist:

#### Basic Functionality:

- [ ] Player page loads without errors
- [ ] Iframe displays SCORM content
- [ ] window.API is defined (check console)
- [ ] window.parent.API is defined (check console)

#### SCORM API:

- [ ] LMSInitialize() returns "true"
- [ ] LMSGetValue() returns expected values
- [ ] LMSSetValue() returns "true"
- [ ] LMSCommit() returns "true"
- [ ] LMSFinish() returns "true"

#### Progress Tracking:

- [ ] Score is saved to backend
- [ ] Completion status is updated
- [ ] Progress persists across sessions
- [ ] Can resume from last location

#### Error Handling:

- [ ] Network errors are logged
- [ ] Backend errors show user-friendly messages
- [ ] SCORM errors are tracked correctly

#### Browser Compatibility:

- [ ] Chrome/Edge
- [ ] Firefox
- [ ] Safari
- [ ] Mobile browsers

---

## 9. Example: Launch from Course List

**File:** `src/components/CourseCard.tsx`

```typescript
'use client';

export default function CourseCard({ course }) {
  const handleLaunchCourse = () => {
    // Get first SCO from course (adjust based on your data structure)
    const firstSco = course.scos?.[0]?.id || 'sco_1';

    // Open SCORM player in new window
    const playerUrl = `/course/${course.id}/scorm/${firstSco}?debug=true`;

    window.open(
      playerUrl,
      'scormPlayer',
      'width=1200,height=800,toolbar=no,menubar=no,location=no'
    );
  };

  return (
    <div className="course-card">
      <h3>{course.title}</h3>
      <p>{course.description}</p>
      <button onClick={handleLaunchCourse}>
        Launch Course
      </button>
    </div>
  );
}
```

---

## 10. Environment Variables

**File:** `.env.local`

```env
# Backend URL
NEXT_PUBLIC_BACKEND_URL=https://your-backend.com

# Or for local development
# NEXT_PUBLIC_BACKEND_URL=http://localhost:3000
```

---

## 11. Final Implementation Summary

### What You Have:

✅ Complete SCORM player UI in Next.js
✅ SCORM API bridge (window.API)
✅ Session management
✅ Progress tracking
✅ Error handling
✅ Debug mode support
✅ Both SCORM 1.2 and 2004 support

### Backend APIs You Need:

1. `POST /api/scorm-launcher/launch` - Get launch info
2. `POST /api/scorm-api` - Handle all SCORM API calls

### That's It!

Your backend only needs to provide **2 endpoints**, and your frontend handles all the SCORM complexity.

---

## 12. Quick Start Commands

```bash
# 1. Install dependencies (if needed)
npm install

# 2. Set environment variable
# Add to .env.local:
# NEXT_PUBLIC_BACKEND_URL=https://your-backend.com

# 3. Create all the files listed above

# 4. Import styles in your app
# In app/layout.tsx or _app.tsx:
import '@/styles/scorm-player.css'

# 5. Test by navigating to:
# /course/YOUR_COURSE_ID/scorm/YOUR_SCO_ID?debug=true
```

---

## 13. Troubleshooting

### Issue: window.API is undefined

**Solution:** Check that `useScormApi` hook is being called and window is defined

```typescript
useEffect(() => {
  console.log('window.API:', window.API);
}, []);
```

### Issue: SCORM content shows "API not found"

**Solution:** Ensure API is exposed on parent window:

```typescript
window.parent.API = window.API;
```

### Issue: API calls failing

**Solution:** Check CORS configuration on backend and verify API URL is correct

### Issue: Progress not saving

**Solution:** Verify LMSCommit is being called and backend is persisting data

---

## 🎉 You're Done!

With this implementation, you have a **100% SCORM-compliant** player in your Next.js frontend. The backend provides the data and persistence, while the frontend handles all the user interaction and SCORM API bridging.

**Questions?** Check the backend logs with debug mode enabled: `/course/ID/scorm/SCO?debug=true`




