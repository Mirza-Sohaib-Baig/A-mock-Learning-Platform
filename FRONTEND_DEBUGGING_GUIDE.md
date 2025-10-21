# 🔧 SCORM Frontend Debugging Guide

## 🚨 Issues Identified from Your Console Logs

Based on the console output you provided, here are the critical issues:

### 1. **SCORM Content Loading from Wrong Location** ❌

```
GET http://localhost:3000/course-content/js/bundle.css net::ERR_ABORTED 404 (Not Found)
```

**Problem**: Your frontend is trying to load SCORM content from `localhost:3000` instead of from DigitalOcean Spaces CDN.

**Why This is Wrong**:

- SCORM content is stored on DigitalOcean Spaces (S3-compatible storage)
- Your Next.js server at `localhost:3000` doesn't have these files
- The backend provides a `contentUrl` that points to the CDN

**How to Fix**:

- You MUST call the backend launch API first
- Use the `contentUrl` from the response to load content in iframe
- Do NOT try to serve SCORM files from Next.js

### 2. **Empty Course Content** ❌

```javascript
All content items: []
activeFileIndex: -1
totalItems: 0
activeFile: undefined
```

**Problem**: Your course has no content loaded.

**Possible Causes**:

1. Course is not set up correctly in database
2. SCORM package wasn't imported properly
3. Frontend isn't fetching course structure correctly

**How to Check**:

```bash
# Check if course has SCORM resources in database
# Connect to your PostgreSQL database and run:
SELECT
  c.id,
  c.title,
  COUNT(r.id) as resource_count
FROM courses c
LEFT JOIN resources r ON r.course_id = c.id
WHERE c.id = 'be5f10ca-920d-4293-828e-41521a76f51e'
GROUP BY c.id, c.title;
```

### 3. **Button Click Error** ❌

```json
{
  "frames": [
    {
      "file": "http://localhost:3000/course-content/be5f10ca-920d-4293-828e-41521a76f51e",
      "line1": 1,
      "column1": 1,
      "methodName": "HTMLButtonElement.onclick"
    }
  ]
}
```

**Problem**: A button's click handler is throwing an error.

**Likely Cause**: Trying to launch SCORM content when there is none, or incorrect implementation.

---

## ✅ Step-by-Step Fix Process

### Step 1: Test Backend API

First, verify your backend is working correctly.

#### On Windows (PowerShell):

```powershell
# 1. Edit the script and add your JWT token
notepad test-scorm-launch.ps1

# 2. Run the test
.\test-scorm-launch.ps1
```

#### On Linux/Mac (Bash):

```bash
# 1. Make executable
chmod +x test-scorm-launch.sh

# 2. Edit and add your JWT token
nano test-scorm-launch.sh

# 3. Run the test
./test-scorm-launch.sh
```

**What to Look For**:

- ✅ Status 200 response
- ✅ `contentUrl` pointing to DigitalOcean Spaces (e.g., `https://your-space.sfo3.digitaloceanspaces.com/...`)
- ✅ Valid `sessionId`
- ✅ `apiEndpoint` present

**Expected Response**:

```json
{
  "success": true,
  "sessionId": "550e8400-e29b-41d4-a716-446655440000",
  "contentUrl": "https://stellar-lms.sfo3.digitaloceanspaces.com/scorm-courses/be5f10ca.../index.html",
  "apiEndpoint": "http://localhost:4000/api/scorm-api",
  "courseId": "be5f10ca-920d-4293-828e-41521a76f51e",
  "scoId": "sco_item_1",
  "userId": "your-user-id"
}
```

### Step 2: Review Your Frontend Implementation

Open `docs/SCORM_FRONTEND_IMPLEMENTATION_GUIDE.md` and verify you've implemented:

#### Required Components:

1. **ScormPlayer Component** ✓
   - Creates iframe for SCORM content
   - Injects SCORM API adapter
   - Handles window resizing

2. **ScormApiAdapter** ✓
   - Intercepts SCORM API calls
   - Makes REST API requests to backend
   - Uses synchronous XMLHttpRequest

3. **Launch Flow** ✓
   ```typescript
   // 1. User clicks "Launch" or "Start Lesson"
   const handleLaunch = async () => {
     // 2. Call backend launch API
     const response = await fetch(
       'http://localhost:4000/api/scorm-launcher/launch',
       {
         method: 'POST',
         headers: {
           Authorization: `Bearer ${token}`,
           'Content-Type': 'application/json',
         },
         body: JSON.stringify({
           courseId: 'be5f10ca-920d-4293-828e-41521a76f51e',
           scoId: 'sco_item_1', // Get this from course info
         }),
       },
     );

     const data = await response.json();

     // 3. Use contentUrl to load in ScormPlayer
     setScormData({
       contentUrl: data.contentUrl,
       sessionId: data.sessionId,
       apiEndpoint: data.apiEndpoint,
     });
   };
   ```

### Step 3: Check SCORM Content in Database

Verify the course has SCORM resources:

```sql
-- Check SCORM imports for this course
SELECT
  si.id,
  si.course_id,
  si.manifest_url,
  si.status,
  si.error_message,
  si.created_at
FROM scorm_imports si
WHERE si.course_id = 'be5f10ca-920d-4293-828e-41521a76f51e'
ORDER BY si.created_at DESC;

-- Check resources
SELECT
  r.id,
  r.title,
  r.type,
  r.file_url,
  r.scorm_identifier,
  r.scorm_type
FROM resources r
WHERE r.course_id = 'be5f10ca-920d-4293-828e-41521a76f51e'
  AND r.type = 'scorm';
```

**Expected Results**:

- At least one `scorm_imports` record with `status = 'completed'`
- One or more `resources` with `type = 'scorm'`
- Each resource should have a valid `file_url` pointing to DigitalOcean Spaces

### Step 4: Check Environment Variables

Verify your frontend environment variables:

```env
# Frontend (.env.local)
NEXT_PUBLIC_API_URL=http://localhost:4000/api
NEXT_PUBLIC_CDN_URL=https://stellar-lms.sfo3.digitaloceanspaces.com

# Backend (.env)
DO_SPACES_ENDPOINT=sfo3.digitaloceanspaces.com
DO_SPACES_BUCKET=stellar-lms
DO_SPACES_KEY=your-key
DO_SPACES_SECRET=your-secret
DO_SPACES_REGION=sfo3
```

### Step 5: Common Frontend Mistakes

#### ❌ WRONG - Trying to serve SCORM from Next.js:

```typescript
// DON'T DO THIS
const contentUrl = `/course-content/${courseId}/${scoId}`;
```

#### ✅ CORRECT - Using backend-provided URL:

```typescript
// DO THIS
const response = await fetch(`${API_URL}/scorm-launcher/launch`, {
  method: 'POST',
  body: JSON.stringify({ courseId, scoId }),
});
const { contentUrl } = await response.json();
// contentUrl is now something like: https://stellar-lms.sfo3.digitaloceanspaces.com/...
```

#### ❌ WRONG - Hardcoding SCORM content paths:

```typescript
// DON'T DO THIS
<iframe src="/scorm/content.html" />
```

#### ✅ CORRECT - Using dynamic URL from launch response:

```typescript
// DO THIS
<iframe src={launchData.contentUrl} />
```

### Step 6: Verify CORS Configuration

The backend has CORS configured for SCORM routes. Verify in browser console:

1. Open DevTools > Network tab
2. Launch SCORM content
3. Check the preflight OPTIONS request
4. Look for these headers in response:
   ```
   Access-Control-Allow-Origin: *
   Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS
   Access-Control-Allow-Headers: Content-Type, Authorization, ...
   ```

---

## 🔍 Quick Diagnostic Checklist

Run through this checklist:

- [ ] Backend API test successful (Step 1)
- [ ] `contentUrl` points to DigitalOcean Spaces, not localhost
- [ ] Course has SCORM resources in database (Step 3)
- [ ] Frontend calls `/scorm-launcher/launch` endpoint
- [ ] Frontend uses `contentUrl` from response in iframe
- [ ] SCORM API adapter is injected into iframe
- [ ] Environment variables are set correctly
- [ ] CORS headers are present in API responses
- [ ] JWT token is valid and included in requests
- [ ] ScormPlayer component matches the guide implementation

---

## 🐛 Still Having Issues?

If you're still experiencing problems, provide:

1. **Backend API Test Results**:
   - Output from `test-scorm-launch.ps1` or `test-scorm-launch.sh`
   - What does `contentUrl` look like?

2. **Database Query Results**:
   - Output from the SQL queries in Step 3
   - How many SCORM resources exist?

3. **Frontend Code**:
   - Your launch handler implementation
   - Your ScormPlayer component code
   - How you're passing data to the player

4. **Browser Console Errors**:
   - Full JavaScript errors (not just Next.js error handler)
   - Network tab showing failed requests
   - What URLs are being called?

5. **Environment Check**:
   - Are environment variables set?
   - What's the value of `NEXT_PUBLIC_API_URL`?

---

## 📚 Reference

- **Complete Implementation Guide**: `docs/SCORM_FRONTEND_IMPLEMENTATION_GUIDE.md`
- **Backend Documentation**: `docs/SCORM_COMPLETE_IMPLEMENTATION_GUIDE.md`
- **API Endpoints**: Section 3 of Frontend Guide
- **ScormPlayer Component**: Section 5 of Frontend Guide
- **SCORM API Adapter**: Section 6 of Frontend Guide

---

## 🎯 Quick Fix Summary

**The main issue**: Your frontend is trying to serve SCORM content from `localhost:3000`.

**The solution**:

1. Call backend API: `POST /scorm-launcher/launch`
2. Get `contentUrl` from response
3. Load `contentUrl` in iframe (it will be a DigitalOcean Spaces URL)
4. Inject SCORM API adapter into iframe
5. Let SCORM content communicate with backend via adapter

**What NOT to do**:

- ❌ Don't try to serve SCORM files from Next.js
- ❌ Don't hardcode SCORM content paths
- ❌ Don't use local URLs for SCORM content
- ❌ Don't skip the launch API call

**What to do**:

- ✅ Always call launch API first
- ✅ Use backend-provided `contentUrl`
- ✅ Inject SCORM API adapter
- ✅ Handle SCORM API calls via REST API




