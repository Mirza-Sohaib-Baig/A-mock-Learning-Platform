# Profile & Banner Image Upload API Documentation

## Overview

The Profile & Banner Image Upload API allows learners to upload, manage, and display both their profile images (avatars) and banner images. This system integrates with the existing attachments module and updates the `imageUrl` and `bannerUrl` fields in the `lms_user` table.

## 🗂️ **Database Schema**

### **User Table Fields**
```sql
-- The image_url field already exists in lms_user table
-- This field stores the file path to the uploaded profile image
"image_url" text NULL

-- The banner_url field stores the file path to the uploaded banner image
"banner_url" text NULL
```

## 🚀 **API Endpoints**

### **Base URL:** `/api/profile`

All endpoints require authentication and `learner` role.

---

## 📤 **Upload Profile Image**

### **Endpoint:** `POST /profile/image/upload`

**Description:** Upload a profile image (avatar) for the authenticated user.

**Authentication:** Required (JWT Bearer Token)

**Role Required:** Learner

**Content-Type:** `multipart/form-data`

**Request Body:**
```http
POST /api/profile/image/upload
Content-Type: multipart/form-data
Authorization: Bearer <jwt_token>

file: [binary image file]
```

**Form Fields:**
- `file` (required): Profile image file (JPG, JPEG, PNG, WebP, GIF)

**File Requirements:**
- **Max Size:** 2MB
- **Recommended Dimensions:** 400x400px (square)
- **Allowed Types:** 
  - JPG (`image/jpeg`)
  - JPEG (`image/jpeg`)
  - PNG (`image/png`)
  - WebP (`image/webp`)
  - GIF (`image/gif`)

**Response (201 Created):**
```json
{
  "imageUrl": "uploads/user/123e4567-e89b-12d3-a456-426614174000/avatar/abc123-def456.jpg",
  "fileName": "abc123-def456.jpg",
  "originalName": "profile-pic.jpg",
  "fileSize": 245760,
  "mimeType": "image/jpeg",
  "dimensions": {
    "width": 400,
    "height": 400
  },
  "uploadedAt": "2025-08-22T08:30:00.000Z",
  "displayUrl": "/api/attachments/789abc-def123-ghi456"
}
```

---

## 📤 **Upload Banner Image**

### **Endpoint:** `POST /profile/banner/upload`

**Description:** Upload a banner image for the authenticated user.

**Authentication:** Required (JWT Bearer Token)

**Role Required:** Learner

**Content-Type:** `multipart/form-data`

**Request Body:**
```http
POST /api/profile/banner/upload
Content-Type: multipart/form-data
Authorization: Bearer <jwt_token>

file: [binary image file]
```

**Form Fields:**
- `file` (required): Banner image file (JPG, JPEG, PNG, WebP, GIF)

**File Requirements:**
- **Max Size:** 5MB
- **Recommended Dimensions:** 1200x400px (wide banner)
- **Allowed Types:** 
  - JPG (`image/jpeg`)
  - JPEG (`image/jpeg`)
  - PNG (`image/png`)
  - WebP (`image/webp`)
  - GIF (`image/gif`)

**Response (201 Created):**
```json
{
  "bannerUrl": "uploads/user/123e4567-e89b-12d3-a456-426614174000/banner/xyz789-abc123.png",
  "fileName": "xyz789-abc123.png",
  "originalName": "banner-image.png",
  "fileSize": 512000,
  "mimeType": "image/png",
  "dimensions": {
    "width": 1200,
    "height": 400
  },
  "uploadedAt": "2025-08-22T08:30:00.000Z",
  "displayUrl": "/api/attachments/def456-ghi789-jkl012"
}
```

---

## 📥 **Get Profile Image**

### **Endpoint:** `GET /profile/image`

**Description:** Get the current user's profile image information.

**Authentication:** Required (JWT Bearer Token)

**Role Required:** Learner

**Request:**
```http
GET /api/profile/image
Authorization: Bearer <jwt_token>
```

**Response (200 OK):** Same structure as upload response

**Response (404 Not Found):** If no profile image exists

---

## 📥 **Get Banner Image**

### **Endpoint:** `GET /profile/banner`

**Description:** Get the current user's banner image information.

**Authentication:** Required (JWT Bearer Token)

**Role Required:** Learner

**Request:**
```http
GET /api/profile/banner
Authorization: Bearer <jwt_token>
```

**Response (200 OK):** Same structure as upload response

**Response (404 Not Found):** If no banner image exists

---

## 📥 **Get All User Images**

### **Endpoint:** `GET /profile/images`

**Description:** Get both profile and banner image information for the current user.

**Authentication:** Required (JWT Bearer Token)

**Role Required:** Learner

**Request:**
```http
GET /api/profile/images
Authorization: Bearer <jwt_token>
```

**Response (200 OK):**
```json
{
  "profileImage": {
    "imageUrl": "uploads/user/123e4567-e89b-12d3-a456-426614174000/avatar/abc123-def456.jpg",
    "fileName": "abc123-def456.jpg",
    "originalName": "profile-pic.jpg",
    "fileSize": 245760,
    "mimeType": "image/jpeg",
    "dimensions": { "width": 400, "height": 400 },
    "uploadedAt": "2025-08-22T08:30:00.000Z",
    "displayUrl": "/api/attachments/789abc-def123-ghi456"
  },
  "bannerImage": {
    "bannerUrl": "uploads/user/123e4567-e89b-12d3-a456-426614174000/banner/xyz789-abc123.png",
    "fileName": "xyz789-abc123.png",
    "originalName": "banner-image.png",
    "fileSize": 512000,
    "mimeType": "image/png",
    "dimensions": { "width": 1200, "height": 400 },
    "uploadedAt": "2025-08-22T08:30:00.000Z",
    "displayUrl": "/api/attachments/def456-ghi789-jkl012"
  }
}
```

---

## 🗑️ **Delete Profile Image**

### **Endpoint:** `DELETE /profile/image`

**Description:** Delete the current user's profile image.

**Authentication:** Required (JWT Bearer Token)

**Role Required:** Learner

**Request:**
```http
DELETE /api/profile/image
Authorization: Bearer <jwt_token>
```

**Response (204 No Content):** Successfully deleted

---

## 🗑️ **Delete Banner Image**

### **Endpoint:** `DELETE /profile/banner`

**Description:** Delete the current user's banner image.

**Authentication:** Required (JWT Bearer Token)

**Role Required:** Learner

**Request:**
```http
DELETE /api/profile/banner
Authorization: Bearer <jwt_token>
```

**Response (204 No Content):** Successfully deleted

---

## 📁 **Display Images**

### **Endpoint:** `GET /api/attachments/{attachmentId}`

**Description:** Display images using the attachment ID from the image responses.

**Authentication:** Required (JWT Bearer Token)

**Request:**
```http
GET /api/attachments/789abc-def123-ghi456
Authorization: Bearer <jwt_token>
```

**Response:** Image file with appropriate headers

---

## 🔧 **Implementation Details**

### **File Storage Structure**
```
uploads/
├── user/
│   └── {userId}/
│       ├── avatar/          # Profile images
│       │   └── {uuid}.{ext}
│       └── banner/          # Banner images
│           └── {uuid}.{ext}
```

### **File Naming Convention**
- **Generated Filename:** UUID + original extension
- **Example:** `123e4567-e89b-12d3-a456-426614174000.jpg`
- **Purpose:** Prevents filename conflicts and ensures uniqueness

### **Integration Points**
- **Attachments Module:** Handles file storage and retrieval
- **User Entity:** Updates `imageUrl` and `bannerUrl` fields directly
- **Profile Service:** Manages image lifecycle

### **Image Processing**
- **Current Implementation:** Basic dimensions (400x400 for profile, 1200x400 for banner)
- **Future Enhancement:** Use Sharp library for actual image resizing
- **Optimization:** Convert to WebP for better compression

---

## 💡 **Usage Examples**

### **1. Upload Both Images**
```javascript
// Upload profile image
const profileFormData = new FormData();
profileFormData.append('file', profileFile);

await fetch('/api/profile/image/upload', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${token}` },
  body: profileFormData
});

// Upload banner image
const bannerFormData = new FormData();
bannerFormData.append('file', bannerFile);

await fetch('/api/profile/banner/upload', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${token}` },
  body: bannerFormData
});
```

### **2. Get All Images**
```javascript
// Get both profile and banner images
const response = await fetch('/api/profile/images', {
  headers: { 'Authorization': `Bearer ${token}` }
});

const images = await response.json();

if (images.profileImage) {
  // Display profile image
  document.getElementById('profile-img').src = images.profileImage.displayUrl;
}

if (images.bannerImage) {
  // Display banner image
  document.getElementById('banner-img').src = images.bannerImage.displayUrl;
}
```

### **3. Frontend Form Example**
```html
<div class="image-upload-section">
  <!-- Profile Image Upload -->
  <div class="profile-upload">
    <h3>Profile Picture</h3>
    <form action="/api/profile/image/upload" method="post" enctype="multipart/form-data">
      <input type="file" name="file" accept="image/*" required>
      <button type="submit">Upload Profile Image</button>
    </form>
  </div>

  <!-- Banner Image Upload -->
  <div class="banner-upload">
    <h3>Banner Image</h3>
    <form action="/api/profile/banner/upload" method="post" enctype="multipart/form-data">
      <input type="file" name="file" accept="image/*" required>
      <button type="submit">Upload Banner Image</button>
    </form>
  </div>
</div>
```

---

## 🚨 **Error Handling**

### **File Validation Errors**
```json
{
  "message": "Invalid file type. Only JPG, JPEG, PNG, WebP, and GIF images are allowed.",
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

---

## 🔄 **Migration**

To add banner support to existing installations:

```bash
# Run the migration
npm run migration:run

# Or manually execute SQL
ALTER TABLE "lms_user" 
ADD COLUMN IF NOT EXISTS "banner_url" text;
```

---

## 📊 **Performance Considerations**

- **Profile Images:** 2MB maximum, optimized for 400x400px
- **Banner Images:** 5MB maximum, optimized for 1200x400px
- **File Type Validation:** Server-side validation for security
- **User Isolation:** Users can only access their own images
- **Caching:** Image metadata cached in user entity

---

## 🔮 **Future Enhancements**

- **Image Resizing:** Automatic resizing to optimal dimensions
- **Image Optimization:** WebP conversion and compression
- **Thumbnail Generation:** Multiple sizes for different UI contexts
- **Image Cropping:** Allow users to crop images before upload
- **Avatar Templates:** Provide default avatar options
- **Banner Templates:** Provide default banner designs
- **Image Analytics:** Track image views and interactions

---

## 🔒 **Security Features**

- **File Type Validation:** Only allows image files
- **File Size Limits:** Prevents abuse with large files
- **User Authentication:** All endpoints require valid JWT token
- **User Isolation:** Users can only manage their own images
- **File Content Validation:** Basic image file validation

---

## 📱 **Frontend Integration Tips**

1. **Image Preview:** Show preview before upload for both images
2. **Drag & Drop:** Implement drag and drop for better UX
3. **Progress Bar:** Show upload progress for large images
4. **Error Handling:** Display user-friendly error messages
5. **Image Cropping:** Consider adding image cropping functionality
6. **Responsive Images:** Ensure images work well on all devices
7. **Banner Aspect Ratio:** Maintain 3:1 ratio for banner images
8. **Profile Square:** Keep profile images square for consistency 