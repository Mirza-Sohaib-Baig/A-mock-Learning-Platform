# Learner Resources Module API Documentation

## Overview

The Learner Resources module provides a dedicated interface for learners to browse, interact with, and manage resources. This module is separate from the admin Resources module to maintain clear role separation and provide learner-specific functionality.

**Base URL:** `/api/learner/resources`

**Authentication:** JWT Bearer Token required
**Role Required:** `learner`

## Features

- **Resource Browsing**: View all available resources with pagination and filtering
- **User Interactions**: Like, dislike, and favorite resources
- **Favorites Management**: View and filter favorite resources
- **Search & Filtering**: Search by title/content, filter by category, format, course
- **Statistics**: View aggregated interaction statistics for each resource
- **Course Integration**: Check enrollment status for course-specific resources
- **Download Tracking**: Track resource downloads and views

## API Endpoints

### 1. Get All Resources

**Endpoint:** `GET /api/learner/resources`

**Description:** Retrieve all resources available to learners with pagination and filtering options.

**Query Parameters:**
- `page` (number, optional): Page number (default: 1)
- `limit` (number, optional): Items per page (default: 10)
- `search` (string, optional): Search term for title or content
- `categoryId` (string, optional): Filter by category ID
- `format` (string, optional): Filter by resource format
- `courseId` (string, optional): Filter by course ID
- `showFavoritesOnly` (boolean, optional): Show only favorited resources

**Example Request:**
```bash
GET /api/learner/resources?page=1&limit=20&search=javascript&categoryId=123e4567-e89b-12d3-a456-426614174000&format=video
```

**Response:**
```json
{
  "items": [
    {
      "resourceId": "123e4567-e89b-12d3-a456-426614174000",
      "title": "Introduction to JavaScript",
      "format": "article",
      "content": "JavaScript is a programming language...",
      "isActive": true,
      "downloadCount": 150,
      "viewCount": 500,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z",
      "category": {
        "categoryId": "123e4567-e89b-12d3-a456-426614174000",
        "name": "Programming",
        "description": "Programming related resources"
      },
      "course": {
        "courseId": "123e4567-e89b-12d3-a456-426614174000",
        "title": "Web Development Fundamentals",
        "publicCourseId": "WEB101"
      },
      "uploadedBy": {
        "userId": "123e4567-e89b-12d3-a456-426614174000",
        "firstName": "John",
        "lastName": "Doe",
        "email": "john.doe@example.com"
      },
      "userInteractions": {
        "isFavorited": true,
        "isLiked": true,
        "isDisliked": false
      },
      "isEnrolledInCourse": true,
      "statistics": {
        "totalLikes": 25,
        "totalDislikes": 2,
        "totalFavorites": 15
      }
    }
  ],
  "total": 100,
  "page": 1,
  "limit": 10,
  "totalPages": 10
}
```

### 2. Get Resource Formats

**Endpoint:** `GET /api/learner/resources/formats`

**Description:** Get all available resource formats for filtering.

**Response:**
```json
[
  { "key": "ARTICLE", "value": "article", "label": "Article" },
  { "key": "VIDEO", "value": "video", "label": "Video" },
  { "key": "PDF", "value": "pdf", "label": "PDF" },
  { "key": "DOCUMENT", "value": "document", "label": "Document" },
  { "key": "IMAGE", "value": "image", "label": "Image" },
  { "key": "AUDIO", "value": "audio", "label": "Audio" },
  { "key": "LINK", "value": "link", "label": "Link" },
  { "key": "OTHER", "value": "other", "label": "Other" }
]
```

### 3. Get Resource by ID

**Endpoint:** `GET /api/learner/resources/:id`

**Description:** Get a specific resource by ID. Automatically increments the view count.

**Path Parameters:**
- `id` (string): Resource ID

**Example Request:**
```bash
GET /api/learner/resources/123e4567-e89b-12d3-a456-426614174000
```

**Response:** Same as individual resource object from the list endpoint.

### 4. Like Resource

**Endpoint:** `POST /api/learner/resources/:id/like`

**Description:** Like a resource. If already liked, it will be unliked.

**Path Parameters:**
- `id` (string): Resource ID

**Example Request:**
```bash
POST /api/learner/resources/123e4567-e89b-12d3-a456-426614174000/like
```

**Response:**
```json
{
  "message": "like added successfully",
  "isActive": true
}
```

### 5. Dislike Resource

**Endpoint:** `POST /api/learner/resources/:id/dislike`

**Description:** Dislike a resource. If already disliked, it will be undisliked.

**Path Parameters:**
- `id` (string): Resource ID

**Example Request:**
```bash
POST /api/learner/resources/123e4567-e89b-12d3-a456-426614174000/dislike
```

**Response:**
```json
{
  "message": "dislike added successfully",
  "isActive": true
}
```

### 6. Favorite Resource

**Endpoint:** `POST /api/learner/resources/:id/favorite`

**Description:** Favorite a resource. If already favorited, it will be unfavorited.

**Path Parameters:**
- `id` (string): Resource ID

**Example Request:**
```bash
POST /api/learner/resources/123e4567-e89b-12d3-a456-426614174000/favorite
```

**Response:**
```json
{
  "message": "favorite added successfully",
  "isActive": true
}
```

### 7. Toggle Interaction (Generic)

**Endpoint:** `POST /api/learner/resources/:id/interactions`

**Description:** Generic endpoint to toggle any type of interaction.

**Path Parameters:**
- `id` (string): Resource ID

**Query Parameters:**
- `type` (string): Interaction type (`like`, `dislike`, `favorite`)

**Example Request:**
```bash
POST /api/learner/resources/123e4567-e89b-12d3-a456-426614174000/interactions?type=like
```

**Response:**
```json
{
  "message": "like added successfully",
  "isActive": true
}
```

### 8. Increment Download Count

**Endpoint:** `POST /api/learner/resources/:id/download`

**Description:** Increment the download count for a resource.

**Path Parameters:**
- `id` (string): Resource ID

**Example Request:**
```bash
POST /api/learner/resources/123e4567-e89b-12d3-a456-426614174000/download
```

**Response:** `200 OK` (no body)

### 9. Get Favorite Resources

**Endpoint:** `GET /api/learner/resources/favorites`

**Description:** Get all resources that the current user has favorited.

**Query Parameters:**
- `page` (number, optional): Page number (default: 1)
- `limit` (number, optional): Items per page (default: 10)

**Example Request:**
```bash
GET /api/learner/resources/favorites?page=1&limit=20
```

**Response:** Same format as "Get All Resources" but only returns favorited resources.

## Data Models

### Resource Response Object

```typescript
interface LearnerResourceResponse {
  resourceId: string;
  title: string;
  format: ResourceFormat;
  content: string | null;
  isActive: boolean;
  downloadCount: number;
  viewCount: number;
  createdAt: Date;
  updatedAt: Date;
  category: {
    categoryId: string;
    name: string;
    description: string;
  };
  course: {
    courseId: string;
    title: string;
    publicCourseId: string;
  } | null;
  uploadedBy: {
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  userInteractions: {
    isFavorited: boolean;
    isLiked: boolean;
    isDisliked: boolean;
  };
  isEnrolledInCourse: boolean | null;
  statistics: {
    totalLikes: number;
    totalDislikes: number;
    totalFavorites: number;
  };
}
```

### Resource Format Enum

```typescript
enum ResourceFormat {
  ARTICLE = 'article',
  VIDEO = 'video',
  PDF = 'pdf',
  DOCUMENT = 'document',
  IMAGE = 'image',
  AUDIO = 'audio',
  LINK = 'link',
  OTHER = 'other'
}
```

### Interaction Response

```typescript
interface InteractionResponse {
  message: string;
  isActive: boolean;
}
```

## Error Responses

### 404 Not Found
```json
{
  "statusCode": 404,
  "message": "Resource not found",
  "error": "Not Found"
}
```

### 403 Forbidden
```json
{
  "statusCode": 403,
  "message": "Forbidden resource",
  "error": "Forbidden"
}
```

### 400 Bad Request
```json
{
  "statusCode": 400,
  "message": ["Invalid input parameters"],
  "error": "Bad Request"
}
```

### 401 Unauthorized
```json
{
  "statusCode": 401,
  "message": "Unauthorized",
  "error": "Unauthorized"
}
```

## Frontend Implementation Examples

### React/TypeScript Example

```typescript
// API Service
class LearnerResourcesAPI {
  private baseURL = '/api/learner/resources';
  private token: string;

  constructor(token: string) {
    this.token = token;
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      ...options,
      headers: {
        'Authorization': `Bearer ${this.token}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  async getResources(params: {
    page?: number;
    limit?: number;
    search?: string;
    categoryId?: string;
    format?: string;
    courseId?: string;
    showFavoritesOnly?: boolean;
  }) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        searchParams.append(key, value.toString());
      }
    });

    return this.request(`?${searchParams.toString()}`);
  }

  async getResource(id: string) {
    return this.request(`/${id}`);
  }

  async likeResource(id: string) {
    return this.request(`/${id}/like`, { method: 'POST' });
  }

  async dislikeResource(id: string) {
    return this.request(`/${id}/dislike`, { method: 'POST' });
  }

  async favoriteResource(id: string) {
    return this.request(`/${id}/favorite`, { method: 'POST' });
  }

  async getFavorites(params: { page?: number; limit?: number }) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        searchParams.append(key, value.toString());
      }
    });

    return this.request(`/favorites?${searchParams.toString()}`);
  }

  async getFormats() {
    return this.request('/formats');
  }
}

// React Component Example
import React, { useState, useEffect } from 'react';

interface Resource {
  resourceId: string;
  title: string;
  format: string;
  content: string | null;
  userInteractions: {
    isFavorited: boolean;
    isLiked: boolean;
    isDisliked: boolean;
  };
  statistics: {
    totalLikes: number;
    totalDislikes: number;
    totalFavorites: number;
  };
}

const ResourcesList: React.FC = () => {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const api = new LearnerResourcesAPI(localStorage.getItem('token') || '');

  useEffect(() => {
    loadResources();
  }, [page]);

  const loadResources = async () => {
    try {
      setLoading(true);
      const response = await api.getResources({ page, limit: 10 });
      setResources(response.items);
      setTotalPages(response.totalPages);
    } catch (error) {
      console.error('Error loading resources:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async (resourceId: string) => {
    try {
      await api.likeResource(resourceId);
      // Refresh the resource or update local state
      loadResources();
    } catch (error) {
      console.error('Error liking resource:', error);
    }
  };

  const handleFavorite = async (resourceId: string) => {
    try {
      await api.favoriteResource(resourceId);
      loadResources();
    } catch (error) {
      console.error('Error favoriting resource:', error);
    }
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="resources-list">
      {resources.map((resource) => (
        <div key={resource.resourceId} className="resource-card">
          <h3>{resource.title}</h3>
          <p>Format: {resource.format}</p>
          <div className="interactions">
            <button
              onClick={() => handleLike(resource.resourceId)}
              className={resource.userInteractions.isLiked ? 'liked' : ''}
            >
              👍 {resource.statistics.totalLikes}
            </button>
            <button
              onClick={() => handleFavorite(resource.resourceId)}
              className={resource.userInteractions.isFavorited ? 'favorited' : ''}
            >
              ⭐ {resource.statistics.totalFavorites}
            </button>
          </div>
        </div>
      ))}
      
      <div className="pagination">
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
          <button
            key={pageNum}
            onClick={() => setPage(pageNum)}
            className={page === pageNum ? 'active' : ''}
          >
            {pageNum}
          </button>
        ))}
      </div>
    </div>
  );
};

export default ResourcesList;
```

### Vue.js Example

```vue
<template>
  <div class="resources-container">
    <div class="filters">
      <input v-model="search" placeholder="Search resources..." @input="loadResources" />
      <select v-model="selectedFormat" @change="loadResources">
        <option value="">All Formats</option>
        <option v-for="format in formats" :key="format.value" :value="format.value">
          {{ format.label }}
        </option>
      </select>
    </div>

    <div class="resources-grid">
      <div v-for="resource in resources" :key="resource.resourceId" class="resource-card">
        <h3>{{ resource.title }}</h3>
        <p>{{ resource.content }}</p>
        
        <div class="interactions">
          <button 
            @click="toggleLike(resource)"
            :class="{ active: resource.userInteractions.isLiked }"
          >
            👍 {{ resource.statistics.totalLikes }}
          </button>
          
          <button 
            @click="toggleFavorite(resource)"
            :class="{ active: resource.userInteractions.isFavorited }"
          >
            ⭐ {{ resource.statistics.totalFavorites }}
          </button>
        </div>
      </div>
    </div>

    <div class="pagination">
      <button @click="changePage(page - 1)" :disabled="page <= 1">Previous</button>
      <span>{{ page }} of {{ totalPages }}</span>
      <button @click="changePage(page + 1)" :disabled="page >= totalPages">Next</button>
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue';

export default {
  name: 'ResourcesList',
  setup() {
    const resources = ref([]);
    const formats = ref([]);
    const search = ref('');
    const selectedFormat = ref('');
    const page = ref(1);
    const totalPages = ref(1);
    const loading = ref(false);

    const api = {
      async getResources(params) {
        const response = await fetch(`/api/learner/resources?${new URLSearchParams(params)}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
          },
        });
        return response.json();
      },

      async likeResource(id) {
        await fetch(`/api/learner/resources/${id}/like`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
          },
        });
      },

      async favoriteResource(id) {
        await fetch(`/api/learner/resources/${id}/favorite`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
          },
        });
      },

      async getFormats() {
        const response = await fetch('/api/learner/resources/formats', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
          },
        });
        return response.json();
      },
    };

    const loadResources = async () => {
      loading.value = true;
      try {
        const params = {
          page: page.value.toString(),
          limit: '10',
        };

        if (search.value) params.search = search.value;
        if (selectedFormat.value) params.format = selectedFormat.value;

        const response = await api.getResources(params);
        resources.value = response.items;
        totalPages.value = response.totalPages;
      } catch (error) {
        console.error('Error loading resources:', error);
      } finally {
        loading.value = false;
      }
    };

    const toggleLike = async (resource) => {
      try {
        await api.likeResource(resource.resourceId);
        await loadResources();
      } catch (error) {
        console.error('Error toggling like:', error);
      }
    };

    const toggleFavorite = async (resource) => {
      try {
        await api.favoriteResource(resource.resourceId);
        await loadResources();
      } catch (error) {
        console.error('Error toggling favorite:', error);
      }
    };

    const changePage = (newPage) => {
      if (newPage >= 1 && newPage <= totalPages.value) {
        page.value = newPage;
      }
    };

    const loadFormats = async () => {
      try {
        formats.value = await api.getFormats();
      } catch (error) {
        console.error('Error loading formats:', error);
      }
    };

    onMounted(() => {
      loadFormats();
      loadResources();
    });

    return {
      resources,
      formats,
      search,
      selectedFormat,
      page,
      totalPages,
      loading,
      loadResources,
      toggleLike,
      toggleFavorite,
      changePage,
    };
  },
};
</script>
```

## Testing

### Test Cases

1. **Authentication Tests**
   - Verify that unauthenticated requests return 401
   - Verify that non-learner role requests return 403

2. **Resource Listing Tests**
   - Test pagination
   - Test search functionality
   - Test filtering by category, format, course
   - Test favorites filter

3. **Interaction Tests**
   - Test like/unlike functionality
   - Test dislike/undislike functionality
   - Test favorite/unfavorite functionality
   - Verify interaction counts update correctly

4. **Error Handling Tests**
   - Test with invalid resource ID
   - Test with invalid interaction type
   - Test with missing required parameters

### Example Test Script

```javascript
// Using fetch for testing
const testLearnerResources = async () => {
  const token = 'your-jwt-token';
  const baseURL = 'http://localhost:3000/api/learner/resources';

  // Test 1: Get resources
  const resourcesResponse = await fetch(`${baseURL}?page=1&limit=5`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  console.log('Resources:', await resourcesResponse.json());

  // Test 2: Like a resource
  const likeResponse = await fetch(`${baseURL}/resource-id/like`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  console.log('Like response:', await likeResponse.json());

  // Test 3: Get favorites
  const favoritesResponse = await fetch(`${baseURL}/favorites`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  console.log('Favorites:', await favoritesResponse.json());
};
```

## Security Considerations

1. **Authentication**: All endpoints require valid JWT token
2. **Authorization**: Only users with `learner` role can access these endpoints
3. **User Isolation**: Users can only interact with their own data
4. **Input Validation**: All inputs are validated using DTOs
5. **Rate Limiting**: Consider implementing rate limiting for interaction endpoints
6. **SQL Injection**: Using parameterized queries through TypeORM

## Performance Considerations

1. **Pagination**: All list endpoints support pagination
2. **Indexing**: Database indexes on frequently queried fields
3. **Caching**: Consider caching resource lists and formats
4. **Lazy Loading**: Load user interactions and statistics on demand
5. **Optimization**: Use efficient queries with proper joins

## Future Enhancements

1. **Real-time Updates**: WebSocket integration for live interaction updates
2. **Advanced Search**: Full-text search with Elasticsearch
3. **Recommendations**: AI-powered resource recommendations
4. **Offline Support**: Service worker for offline resource access
5. **Social Features**: Share resources and see what others are viewing
6. **Analytics**: Detailed user behavior analytics
7. **Notifications**: Push notifications for new resources in favorite categories 