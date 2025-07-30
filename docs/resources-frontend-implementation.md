# Resources Module - Frontend Implementation Guide

## Overview

This guide provides the essential API information needed for frontend implementation of the Resources module. It includes all endpoints with their parameters, expected responses, and brief descriptions of functionality.


## Base Configuration

```javascript
const API_BASE_URL = 'http://localhost:3000/api';  // Note: single /api/
const AUTH_TOKEN = 'your-jwt-token'; // Get from login/authentication

const headers = {
  'Authorization': `Bearer ${AUTH_TOKEN}`,
  'Content-Type': 'application/json'
};
```

## Resources Management APIs

### 1. Create Resource
**Purpose:** Create a new educational resource with rich text content

**Endpoint:** `POST /api/resources`  // Note: single /api/

**Parameters:**
```javascript
{
  title: string,           // Required: Resource title (2-255 characters)
  categoryId: string,      // Required: UUID of the category
  format: string,          // Required: 'article' | 'video' | 'pdf' | 'document' | 'image' | 'audio' | 'link' | 'other'
  courseId?: string,       // Optional: UUID of related course
  content?: string         // Optional: Rich text content (markdown/HTML)
}
```

**Expected Response:**
```javascript
{
  resourceId: string,
  title: string,
  categoryId: string,
  format: string,
  courseId: string | null,
  uploadedById: string,
  content: string | null,
  isActive: boolean,
  downloadCount: number,
  viewCount: number,
  createdAt: string,
  updatedAt: string,
  category: {
    categoryId: string,
    name: string,
    description: string | null,
    type: string,
    color: string | null,
    icon: string | null
  },
  course?: {
    courseId: string,
    title: string
  },
  uploadedBy: {
    userId: string,
    firstName: string,
    lastName: string,
    email: string
  }
}
```

### 2. Get All Resources (with filtering)
**Purpose:** Retrieve paginated list of resources with optional filtering

**Endpoint:** `GET /api/resources`

**Query Parameters:**
```javascript
{
  page?: number,           // Optional: Page number (default: 1)
  limit?: number,          // Optional: Items per page (default: 10)
  search?: string,         // Optional: Search in title and content
  categoryId?: string,     // Optional: Filter by category UUID
  format?: string,         // Optional: Filter by format
  courseId?: string,       // Optional: Filter by course UUID
  uploadedById?: string    // Optional: Filter by uploader UUID
}
```

**Expected Response:**
```javascript
{
  items: [
    // Array of resource objects (same structure as create response)
  ],
  total: number           // Total number of resources
}
```

### 3. Get Single Resource
**Purpose:** Get detailed information about a specific resource (auto-increments view count)

**Endpoint:** `GET /api/resources/:id`

**Parameters:**
```javascript
id: string  // Required: Resource UUID
```

**Expected Response:** Single resource object (same structure as create response)

### 4. Update Resource
**Purpose:** Modify an existing resource

**Endpoint:** `PATCH /api/resources/:id`

**Parameters:**
```javascript
id: string,               // Required: Resource UUID
{
  title?: string,         // Optional: New title
  categoryId?: string,    // Optional: New category UUID
  format?: string,        // Optional: New format
  courseId?: string,      // Optional: New course UUID
  content?: string,       // Optional: New content
  isActive?: boolean      // Optional: Active status
}
```

**Expected Response:** Updated resource object

### 5. Delete Resource
**Purpose:** Soft delete a resource (sets isActive to false)

**Endpoint:** `DELETE /api/resources/:id`

**Parameters:**
```javascript
id: string  // Required: Resource UUID
```

**Expected Response:** `200 OK` (no content)

### 6. Increment Download Count
**Purpose:** Track resource downloads

**Endpoint:** `POST /api/resources/:id/download`

**Parameters:**
```javascript
id: string  // Required: Resource UUID
```

**Expected Response:** `200 OK` (no content)

### 7. Get Resource Formats
**Purpose:** Get available format options for resources

**Endpoint:** `GET /api/resources/formats`

**Expected Response:**
```javascript
[
  {
    key: string,    // Format key (e.g., 'ARTICLE')
    value: string,  // Format value (e.g., 'article')
    label: string   // Display label (e.g., 'Article')
  }
]
```

## Categories Management APIs

### 1. Get All Categories
**Purpose:** Retrieve all categories with optional filtering

**Endpoint:** `GET /api/categories`

**Query Parameters:**
```javascript
{
  type?: string,      // Optional: 'resource' | 'exam' | 'course' | 'general'
  isActive?: boolean  // Optional: Filter by active status
}
```

**Expected Response:**
```javascript
[
  {
    categoryId: string,
    name: string,
    description: string | null,
    type: string,
    color: string | null,
    icon: string | null,
    sortOrder: number,
    isActive: boolean,
    createdAt: string,
    updatedAt: string
  }
]
```

### 2. Get Resource Categories
**Purpose:** Get only resource-specific categories

**Endpoint:** `GET /api/categories/resource`

**Expected Response:** Array of resource categories

### 3. Get Exam Categories
**Purpose:** Get only exam-specific categories

**Endpoint:** `GET /api/categories/exam`

**Expected Response:** Array of exam categories

### 4. Get Course Categories
**Purpose:** Get only course-specific categories

**Endpoint:** `GET /api/categories/course`

**Expected Response:** Array of course categories

### 5. Get Category by ID
**Purpose:** Get detailed information about a specific category

**Endpoint:** `GET /api/categories/:id`

**Parameters:**
```javascript
id: string  // Required: Category UUID
```

**Expected Response:** Single category object

### 6. Create Category (Admin Only)
**Purpose:** Create a new category

**Endpoint:** `POST /api/categories`

**Parameters:**
```javascript
{
  name: string,           // Required: Category name
  description?: string,   // Optional: Category description
  type: string,           // Required: 'resource' | 'exam' | 'course' | 'general'
  color?: string,         // Optional: Hex color code
  icon?: string,          // Optional: Icon name
  sortOrder?: number      // Optional: Sort order (default: 0)
}
```

**Expected Response:** Created category object

### 7. Update Category (Admin Only)
**Purpose:** Modify an existing category

**Endpoint:** `PATCH /api/categories/:id`

**Parameters:**
```javascript
id: string,               // Required: Category UUID
{
  name?: string,          // Optional: New name
  description?: string,   // Optional: New description
  type?: string,          // Optional: New type
  color?: string,         // Optional: New color
  icon?: string,          // Optional: New icon
  sortOrder?: number,     // Optional: New sort order
  isActive?: boolean      // Optional: Active status
}
```

**Expected Response:** Updated category object

### 8. Delete Category (Admin Only)
**Purpose:** Soft delete a category (cannot delete if used by resources)

**Endpoint:** `DELETE /api/categories/:id`

**Parameters:**
```javascript
id: string  // Required: Category UUID
```

**Expected Response:** `200 OK` (no content)

## Common Error Responses

### 400 Bad Request
```javascript
{
  statusCode: 400,
  message: string[],  // Array of validation errors
  error: "Bad Request"
}
```

### 401 Unauthorized
```javascript
{
  statusCode: 401,
  message: "Unauthorized",
  error: "Unauthorized"
}
```

### 403 Forbidden
```javascript
{
  statusCode: 403,
  message: "Forbidden resource",
  error: "Forbidden"
}
```

### 404 Not Found
```javascript
{
  statusCode: 404,
  message: "Resource not found",
  error: "Not Found"
}
```

### 409 Conflict
```javascript
{
  statusCode: 409,
  message: "Resource with this title already exists",
  error: "Conflict"
}
```

## Implementation Notes

### Authentication
- All endpoints require JWT authentication
- Include token in Authorization header: `Bearer <token>`
- Check for 401/403 responses and redirect to login if needed

### Permissions
- **Admin/Editor**: Can create, update, delete resources
- **Admin Only**: Can manage categories
- **All Users**: Can view resources and categories

### Content Formatting
- Use Markdown for rich text content
- Support for headings, lists, code blocks, links, images
- Content is stored as text and rendered on frontend

### Search and Filtering
- Search works on title and content fields
- Multiple filters can be combined
- Always use pagination for large datasets

### Error Handling
- Check response status codes
- Display user-friendly error messages
- Handle network errors gracefully
- Validate input before sending requests

### Performance Considerations
- Use pagination for resource lists
- Cache categories (they don't change frequently)
- Implement debounced search
- Lazy load resource content when needed 