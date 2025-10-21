# 🔐 Fix SCORM Launch Authentication Issue

## 🚨 Current Problem

Your backend is rejecting the SCORM launch request:

```
statusCode: 401
message: "Unauthorized"
user: "Guest"
Error: UnauthorizedException: Unauthorized at JwtAuthGuard.handleRequest
```

**Root Cause**: Your frontend is **NOT sending the JWT token** in the request, or the token is invalid/expired.

---

## ✅ Solution: Fix Frontend to Send JWT Token

Your frontend MUST include the JWT token in the Authorization header for all API requests.

### **Step 1: Verify Token Exists**

In your browser console (F12 > Console), run:

```javascript
// Check where your token is stored
localStorage.getItem('token');
// OR
localStorage.getItem('authToken');
// OR
localStorage.getItem('jwt');
// OR check cookies
document.cookie;
```

**Expected**: You should see a long JWT token string like:

```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiIxMjM0...
```

**If token is missing**: User needs to log in first!

---

### **Step 2: Check Your HTTP Client Configuration**

Based on your console logs, you have an `http-client.ts` file. Find it in your frontend project and verify it's configured correctly:

```typescript
// Example: src/lib/http-client.ts or similar
import axios from 'axios';

const httpClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api',
});

// ✅ THIS IS CRITICAL - Add request interceptor to include auth token
httpClient.interceptors.request.use(
  (config) => {
    // Get token from storage (adjust key name to match your app)
    const token = localStorage.getItem('token'); // or 'authToken' or 'jwt'

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      console.warn('⚠️ No auth token found in localStorage');
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Handle 401 responses (expired token)
httpClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.error('🔐 Authentication failed - redirecting to login');
      // Redirect to login page
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);

export default httpClient;
```

---

### **Step 3: Verify SCORM Launch Request**

When launching SCORM content, make sure you're using your configured HTTP client:

```typescript
// ❌ WRONG - Using raw fetch without auth
const response = await fetch(
  'http://localhost:4000/api/scorm-launcher/launch',
  {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      // ❌ Missing Authorization header!
    },
    body: JSON.stringify({ courseId, scoId }),
  },
);

// ✅ CORRECT - Using configured HTTP client
import httpClient from '@/lib/http-client'; // Adjust path

const response = await httpClient.post('/scorm-launcher/launch', {
  courseId,
  scoId,
});
// httpClient automatically adds Authorization header via interceptor
```

---

### **Step 4: Debug in Browser DevTools**

1. Open DevTools (F12)
2. Go to **Network** tab
3. Click the SCORM launch button
4. Find the `scorm-launcher/launch` request
5. Click on it
6. Check **Request Headers** section

**What you should see**:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json
```

**If Authorization header is missing**: Your HTTP client isn't adding it properly.

---

### **Step 5: Common Issues & Fixes**

#### **Issue 1: Token Key Name Mismatch**

```typescript
// Your login code saves as:
localStorage.setItem('authToken', token);

// But your HTTP client reads:
localStorage.getItem('token'); // ❌ Wrong key!

// FIX: Use consistent key names
```

#### **Issue 2: Token Not Persisted**

```typescript
// Make sure token is saved after login:
const loginResponse = await axios.post('/auth/login', { email, password });
const { token } = loginResponse.data;

// Save token
localStorage.setItem('token', token);

// Verify it was saved
console.log('Token saved:', localStorage.getItem('token'));
```

#### **Issue 3: Token Expired**

```typescript
// Check token expiration
function isTokenExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.exp * 1000 < Date.now();
  } catch (e) {
    return true;
  }
}

const token = localStorage.getItem('token');
if (!token || isTokenExpired(token)) {
  // Redirect to login
  window.location.href = '/login';
}
```

#### **Issue 4: CORS Preflight Removing Headers**

If you see OPTIONS requests failing, ensure your backend CORS is configured correctly (it already is based on your logs).

---

## 🧪 Test the Fix

### **Test 1: Manual Token Test**

```bash
# Get your JWT token from browser DevTools:
# F12 > Application > Local Storage > token

# Test the API directly with curl:
curl -X POST 'http://localhost:4000/api/scorm-launcher/launch' \
  -H 'Authorization: Bearer YOUR_JWT_TOKEN_HERE' \
  -H 'Content-Type: application/json' \
  -d '{
    "courseId": "8d0d9e10-ab29-49f9-866d-01b3e8f537e8",
    "scoId": "Res01Unconscious1441370318219"
  }'
```

**Expected Response**: Status 200 with launch data  
**If 401**: Token is invalid or expired - user needs to log in again

### **Test 2: Frontend Console Test**

In browser console:

```javascript
// Get token
const token = localStorage.getItem('token');
console.log('Token:', token);

// Test API call
fetch('http://localhost:4000/api/scorm-launcher/launch', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    courseId: '8d0d9e10-ab29-49f9-866d-01b3e8f537e8',
    scoId: 'Res01Unconscious1441370318219',
  }),
})
  .then((r) => r.json())
  .then((data) => console.log('Success:', data))
  .catch((err) => console.error('Error:', err));
```

---

## 📋 Quick Checklist

Before launching SCORM content, verify:

- [ ] User is logged in
- [ ] JWT token exists in localStorage (or cookies)
- [ ] HTTP client is configured with request interceptor
- [ ] Request interceptor adds `Authorization: Bearer <token>` header
- [ ] Token is not expired
- [ ] Network tab shows Authorization header in request
- [ ] Backend is running and accessible

---

## 🎯 Summary

**The Problem**: 401 Unauthorized error  
**The Cause**: Missing or invalid JWT token in request headers  
**The Fix**: Configure your HTTP client to automatically include `Authorization: Bearer <token>` header in all requests

**Next Steps**:

1. Find your `http-client.ts` or equivalent file
2. Add request interceptor to include auth token
3. Verify token exists before making requests
4. Test with browser DevTools Network tab
5. Handle 401 responses by redirecting to login

Once authentication is working, the SCORM launch will succeed! 🚀
