# Resume Upload API Documentation

## Overview

The Resume Upload API allows learners to upload, manage, and download their resume files. This system integrates with the existing attachments module to provide secure file storage and retrieval.

## 🗂️ **Database Schema**

### **User Profile Table Update**
```sql
-- The resume_path field already exists in user_profile table
-- This field stores the file path to the uploaded resume
ALTER TABLE "user_profile" 
ADD COLUMN IF NOT EXISTS "resume_path" varchar(500);
```

## 🚀 **API Endpoints**

### **Base URL:** `/api/profile`

All endpoints require authentication and `learner` role.

---

## 📤 **Upload Resume**

### **Endpoint:** `POST /profile/resume/upload`

**Description:** Upload a resume file for the authenticated user.

**Authentication:** Required (JWT Bearer Token)

**Role Required:** Learner

**Content-Type:** `multipart/form-data`

**Request Body:**
```http
POST /api/profile/resume/upload
Content-Type: multipart/form-data
Authorization: Bearer <jwt_token>

file: [binary file]
title: "Software Engineer Resume 2025"
description: "Updated resume with latest experience"
```

**Form Fields:**
- `file` (required): Resume file (PDF, DOC, DOCX, TXT, RTF)
- `title` (required): Resume title/name
- `description` (optional): Resume description or notes

**File Requirements:**
- **Max Size:** 5MB
- **Allowed Types:** 
  - PDF (`application/pdf`)
  - DOC (`application/msword`)
  - DOCX (`application/vnd.openxmlformats-officedocument.wordprocessingml.document`)
  - TXT (`text/plain`)
  - RTF (`application/rtf`)

**Response (201 Created):**
```json
{
  "resumePath": "uploads/user/123e4567-e89b-12d3-a456-426614174000/resume/abc123-def456.pdf",
  "title": "Software Engineer Resume 2025",
  "description": "Updated resume with latest experience",
  "fileName": "abc123-def456.pdf",
  "originalName": "My_Resume.pdf",
  "fileSize": 245760,
  "mimeType": "application/pdf",
  "uploadedAt": "2025-08-22T08:30:00.000Z",
  "downloadUrl": "/api/attachments/789abc-def123-ghi456"
}
```

**Error Responses:**
- `400 Bad Request`: Invalid file type or size
- `401 Unauthorized`: Missing or invalid authentication
- `500 Internal Server Error`: File upload failed

---

## 📥 **Get Resume**

### **Endpoint:** `GET /profile/resume`

**Description:** Get the current user's resume information.

**Authentication:** Required (JWT Bearer Token)

**Role Required:** Learner

**Request:**
```http
GET /api/profile/resume
Authorization: Bearer <jwt_token>
```

**Response (200 OK):**
```json
{
  "resumePath": "uploads/user/123e4567-e89b-12d3-a456-426614174000/resume/abc123-def456.pdf",
  "title": "Resume",
  "description": null,
  "fileName": "abc123-def456.pdf",
  "originalName": "My_Resume.pdf",
  "fileSize": 245760,
  "mimeType": "application/pdf",
  "uploadedAt": "2025-08-22T08:30:00.000Z",
  "downloadUrl": "/api/attachments/789abc-def123-ghi456"
}
```

**Response (404 Not Found):**
```json
{
  "message": "No resume found",
  "error": "Not Found",
  "statusCode": 404
}
```

---

## 🗑️ **Delete Resume**

### **Endpoint:** `DELETE /profile/resume`

**Description:** Delete the current user's resume file.

**Authentication:** Required (JWT Bearer Token)

**Role Required:** Learner

**Request:**
```http
DELETE /api/profile/resume
Authorization: Bearer <jwt_token>
```

**Response (204 No Content):** Successfully deleted

**Error Responses:**
- `401 Unauthorized`: Missing or invalid authentication
- `404 Not Found`: No resume found to delete

---

## 📁 **Download Resume**

### **Endpoint:** `GET /api/attachments/{attachmentId}`

**Description:** Download the resume file using the attachment ID from the resume response.

**Authentication:** Required (JWT Bearer Token)

**Request:**
```http
GET /api/attachments/789abc-def123-ghi456
Authorization: Bearer <jwt_token>
```

**Response:** File stream with appropriate headers

---

## 🔧 **Implementation Details**

### **File Storage Structure**
```
uploads/
├── user/
│   └── {userId}/
│       └── resume/
│           └── {uuid}.{extension}
```

### **File Naming Convention**
- **Generated Filename:** UUID + original extension
- **Example:** `123e4567-e89b-12d3-a456-426614174000.pdf`
- **Purpose:** Prevents filename conflicts and ensures uniqueness

### **Security Features**
- **File Type Validation:** Only allows resume-appropriate file types
- **File Size Limits:** Maximum 5MB per file
- **User Isolation:** Users can only access their own resumes
- **Authentication Required:** All endpoints require valid JWT token

### **Integration Points**
- **Attachments Module:** Handles file storage and retrieval
- **User Profile:** Stores resume path reference
- **Profile Service:** Manages resume lifecycle

---

## 💡 **Usage Examples**

### **1. Frontend Upload Form**
```html
<form action="/api/profile/resume/upload" method="post" enctype="multipart/form-data">
  <input type="file" name="file" accept=".pdf,.doc,.docx,.txt,.rtf" required>
  <input type="text" name="title" placeholder="Resume Title" required>
  <textarea name="description" placeholder="Description (optional)"></textarea>
  <button type="submit">Upload Resume</button>
</form>
```

### **2. JavaScript Upload**
```javascript
const formData = new FormData();
formData.append('file', fileInput.files[0]);
formData.append('title', 'My Updated Resume');
formData.append('description', 'Latest version with new skills');

fetch('/api/profile/resume/upload', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`
  },
  body: formData
})
.then(response => response.json())
.then(data => console.log('Resume uploaded:', data));
```

### **3. Get Resume Info**
```javascript
fetch('/api/profile/resume', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
})
.then(response => response.json())
.then(data => {
  if (data) {
    console.log('Resume found:', data);
    // Display resume info or download link
  } else {
    console.log('No resume uploaded yet');
  }
});
```

---

## 🚨 **Error Handling**

### **File Validation Errors**
```json
{
  "message": "Invalid file type. Only PDF, DOC, DOCX, TXT, and RTF files are allowed.",
  "error": "Bad Request",
  "statusCode": 400
}
```

### **File Size Errors**
```json
{
  "message": "File too large",
  "error": "Bad Request", 
  "statusCode": 400
}
```

### **Authentication Errors**
```json
{
  "message": "Unauthorized",
  "error": "Unauthorized",
  "statusCode": 401
}
```

---

## 🔄 **Migration**

To add resume support to existing installations:

```bash
# Run the migration
npm run migration:run

# Or manually execute SQL
ALTER TABLE "user_profile" 
ADD COLUMN IF NOT EXISTS "resume_path" varchar(500);
```

---

## 📊 **Performance Considerations**

- **File Size Limit:** 5MB maximum to prevent storage issues
- **File Type Validation:** Server-side validation for security
- **Caching:** Resume metadata cached in user profile
- **Cleanup:** Automatic file cleanup when resume is deleted

---

## 🔮 **Future Enhancements**

- **Resume Versioning:** Keep history of uploaded resumes
- **Resume Parsing:** Extract skills and experience automatically
- **Resume Templates:** Provide professional templates
- **Resume Sharing:** Allow sharing with employers/courses
- **Resume Analytics:** Track download views and interactions
- **Cloud Storage:** Option to use DigitalOcean Spaces for large files 