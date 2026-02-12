# Course Images

This document describes how course cover/thumbnail images work: upload during create or edit, storage in Azure Blob Storage, and SAS URLs in API responses for the frontend.

## Overview

- **Storage:** Course images are stored in a dedicated Azure Blob Storage container (default: `course-images`).
- **Path:** Each course image is stored as `{courseId}/course-cover.{ext}` (e.g. `abc-123/course-cover.png`).
- **API:** Create and update course endpoints accept an optional `image` file (multipart). All course GET responses return a resolved **SAS URL** in `imageUrl` when the image is stored in our blob storage, so the frontend can use it directly in `<img src="...">`.

## Configuration

### Environment variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `AZURE_STORAGE_COURSE_IMAGES_CONTAINER` | No | `course-images` | Azure Blob Storage container name for course cover images. |

Other Azure storage settings (connection string or account name/key) are the same as for the rest of the app.

### Example (.env)

```env
# Course cover/thumbnail images (optional; default: course-images)
AZURE_STORAGE_COURSE_IMAGES_CONTAINER=course-images
```

## API

### Create course with image

**Endpoint:** `POST /courses`  
**Content-Type:** `multipart/form-data` or `application/json`  
**Auth:** Bearer token, permission: `COURSE_CREATE`

- **Form fields:** Same as the create-course JSON body (e.g. `title`, `description`, `duration`, `level`, `language`, `instructorId`, `organizationId`, `coachIds`, `isInstructorLed`, `manifest`, etc.).
- **Optional file field:** `image` — course cover image (JPG, JPEG, PNG, WebP, GIF; max 5 MB).

If `image` is sent:

1. The image is uploaded to the course-images container at `{courseId}/course-cover.{ext}`.
2. The course record is updated with the blob path.
3. The response includes the course with `imageUrl` set to a **SAS URL** (valid 1 year) so the frontend can display it immediately.

**Example (multipart):**

```http
POST /courses
Authorization: Bearer <token>
Content-Type: multipart/form-data; boundary=----WebKitFormBoundary

------WebKitFormBoundary
Content-Disposition: form-data; name="title"

Introduction to TypeScript
------WebKitFormBoundary
Content-Disposition: form-data; name="description"

Learn TypeScript basics.
------WebKitFormBoundary
Content-Disposition: form-data; name="image"; filename="cover.png"
Content-Type: image/png

<binary data>
------WebKitFormBoundary--
```

**Example (JSON, no image):**

```json
POST /courses
Content-Type: application/json

{
  "title": "Introduction to TypeScript",
  "description": "Learn TypeScript basics.",
  "imageUrl": "https://example.com/external-cover.jpg"
}
```

- If you send **only** JSON with `imageUrl`, that URL is stored and returned as-is (no upload, no SAS).
- If you send **multipart** with `image`, the uploaded file is stored and the response `imageUrl` is a SAS URL.

### Update course with image

**Endpoints:** `PUT /courses/:id` or `PATCH /courses/:id`  
**Content-Type:** `multipart/form-data` or `application/json`  
**Auth:** Bearer token, permission: `COURSE_EDIT`

- **Form fields:** Same as the update-course JSON body (only fields you want to change).
- **Optional file field:** `image` — new course cover image (same rules as create).

If `image` is sent:

1. The new image is uploaded to the course-images container at `{courseId}/course-cover.{ext}` (overwriting the previous one if present).
2. The course’s `imageUrl` is updated to the new blob path.
3. The response includes the course with `imageUrl` as a **SAS URL**.

**Example (multipart, only image change):**

```http
PUT /courses/abc-123-def-456
Authorization: Bearer <token>
Content-Type: multipart/form-data

image: <file>
```

### Get course(s) — imageUrl in response

All endpoints that return course data resolve `imageUrl` before sending the response:

- **Stored in our blob (path like `{courseId}/course-cover.png`):** Replaced with a **SAS URL** (read, 1 year).
- **External URL (starts with `http://` or `https://`):** Returned unchanged.

**Endpoints:**

- `GET /courses` — list; each item has `imageUrl` resolved.
- `GET /courses/:id` — single course; `imageUrl` resolved.
- `GET /courses/instructor/:instructorId` — list by instructor; each item has `imageUrl` resolved.
- `GET /courses/my` — current user’s courses; each item has `imageUrl` resolved.

**Example response (single course):**

```json
{
  "courseId": "abc-123-def-456",
  "title": "Introduction to TypeScript",
  "description": "Learn TypeScript basics.",
  "imageUrl": "https://stellarlmsstorageaccount.blob.core.windows.net/course-images/abc-123-def-456/course-cover.png?sv=...&se=...&sr=b&sp=r&sig=...",
  "bucketUrl": "https://...",
  "manifest": { ... },
  "enrolledStudents": [ ... ],
  "coaches": [ ... ],
  ...
}
```

The frontend can use `imageUrl` directly as `<img src="{imageUrl}">`.

## Frontend integration

### Create course with image

```javascript
const formData = new FormData();
formData.append('title', 'Introduction to TypeScript');
formData.append('description', 'Learn TypeScript basics.');
// Optional: manifest as JSON string if using multipart
// formData.append('manifest', JSON.stringify(manifest));

if (imageFile) {
  formData.append('image', imageFile); // File from <input type="file" accept="image/*" />
}

const response = await fetch('/courses', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    // Do not set Content-Type; browser sets multipart boundary
  },
  body: formData,
});
const course = await response.json();
// course.imageUrl is a SAS URL — use for <img src={course.imageUrl} />
```

### Update course image

```javascript
const formData = new FormData();
// Only append fields you want to update
if (imageFile) {
  formData.append('image', imageFile);
}

const response = await fetch(`/courses/${courseId}`, {
  method: 'PUT',
  headers: { Authorization: `Bearer ${token}` },
  body: formData,
});
const course = await response.json();
// course.imageUrl is the new SAS URL
```

### Display course image

```jsx
// After GET /courses or GET /courses/:id
<img
  src={course.imageUrl || '/placeholder-course.png'}
  alt={course.title}
/>
```

- If the course has an uploaded image, `imageUrl` is a SAS URL.
- If the course has an external `imageUrl`, it’s returned as-is.
- If there is no image, `imageUrl` may be `null`; use a placeholder as above.

## Allowed image types and size

- **Types:** JPG, JPEG, PNG, WebP, GIF (by MIME type and extension).
- **Max size:** 5 MB per file.
- Invalid type or oversized file returns `400 Bad Request` with a message.

## Manifest in multipart requests

When sending `multipart/form-data`, complex fields like `manifest` must be sent as a **JSON string**:

```javascript
formData.append('manifest', JSON.stringify(manifestObject));
```

The API parses the string and treats it as the course manifest. Invalid JSON returns `400 Bad Request` with "Invalid manifest JSON".

## Storage and SAS URLs

- **Container:** One Azure container (configurable via `AZURE_STORAGE_COURSE_IMAGES_CONTAINER`).
- **Blob path:** `{courseId}/course-cover.{ext}`. Updating the image overwrites this blob.
- **Database:** `course.imageUrl` stores either:
  - A **blob path** (e.g. `abc-123/course-cover.png`) when the image was uploaded via our API, or
  - An **external URL** when set via JSON (e.g. `https://example.com/cover.jpg`).
- **Response:** For blob paths, the API generates a read-only SAS URL (1 year) and returns it in `imageUrl`. External URLs are returned unchanged.

## Related files

- **Controller:** `src/modules/courses/controllers/courses.controller.ts` — create/update/patch with `FileInterceptor('image')`.
- **Service:** `src/modules/courses/services/courses.service.ts` — `resolveCourseImageUrl`, create/update with image upload, and resolving `imageUrl` in findOne/findAll/findByInstructor.
- **Storage:** `src/modules/courses/services/spaces.service.ts` — `getCourseImagesContainerName`, `ensureCourseImagesContainerExists`, `uploadCourseImage`, `getDownloadUrl`.
- **Entity:** `src/modules/courses/entities/course.entity.ts` — `imageUrl` column.
