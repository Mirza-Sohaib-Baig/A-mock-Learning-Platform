# Course Comments API Documentation

## Overview

The Course Comments API provides a comprehensive commenting system for courses, allowing learners to:

- Comment on courses
- Reply to comments (including nested replies)
- Like/unlike comments and replies
- Edit and delete their own comments and replies
- View comments with pagination and sorting options

## Features

### Core Features

- ✅ **Comments on Courses**: Learners can add comments to any course
- ✅ **Threaded Replies**: Support for replies and nested replies
- ✅ **Like System**: Like/unlike comments and replies
- ✅ **Edit/Delete**: Users can edit and delete their own content
- ✅ **Pagination**: Efficient pagination for comments and replies
- ✅ **Sorting Options**: Multiple sorting options (newest, oldest, most liked, most recent)
- ✅ **Search**: Search through comments content
- ✅ **Soft Delete**: Soft deletion preserves data integrity
- ✅ **Real-time Counts**: Automatic like and reply count updates

### Security Features

- ✅ **Authentication Required**: All endpoints require JWT authentication
- ✅ **Authorization**: Users can only edit/delete their own content
- ✅ **Input Validation**: Comprehensive validation for all inputs
- ✅ **SQL Injection Prevention**: Using TypeORM query builder
- ✅ **Content Length Limits**: Comments limited to 2000 characters

## Database Schema

### Tables Created

1. **course_comments** - Main comments table
2. **comment_replies** - Replies to comments (supports nesting)
3. **comment_likes** - Likes for both comments and replies

### Key Features

- **Automatic Count Updates**: Database triggers maintain accurate like and reply counts
- **Referential Integrity**: Proper foreign key constraints
- **Indexes**: Optimized indexes for performance
- **Unique Constraints**: Prevents duplicate likes from same user

## API Endpoints

### Base URL

All endpoints are prefixed with `/courses`

### Authentication

All endpoints require Bearer token authentication:

```
Authorization: Bearer <your-jwt-token>
```

## Comments Endpoints

### 1. Get Comments for Course

```
GET /courses/{courseId}/comments
```

**Description**: Retrieve paginated comments for a specific course.

**Parameters**:

- `courseId` (path, required): UUID of the course
- `page` (query, optional): Page number (default: 1)
- `limit` (query, optional): Items per page (default: 10, max: 50)
- `sortBy` (query, optional): Sort order
  - `newest` - Newest first
  - `oldest` - Oldest first
  - `most_liked` - Most liked first
  - `most_recent` - Most recently updated (default)
- `search` (query, optional): Search term to filter comments

**Response**:

```json
{
  "comments": [
    {
      "commentId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
      "courseId": "course-uuid",
      "userId": "user-uuid",
      "content": "This career guide gave me a clearer idea of what roles suit my personality. Super helpful!",
      "isActive": true,
      "isEdited": false,
      "editedAt": null,
      "likesCount": 2,
      "repliesCount": 10,
      "isLikedByCurrentUser": true,
      "createdAt": "2024-01-15T10:00:00Z",
      "updatedAt": "2024-01-15T10:00:00Z",
      "userInfo": {
        "firstName": "John",
        "lastName": "Doe",
        "imageUrl": "https://example.com/profile.jpg"
      }
    }
  ],
  "total": 25,
  "page": 1,
  "limit": 10,
  "totalPages": 3
}
```

### 2. Create Comment

```
POST /courses/{courseId}/comments
```

**Description**: Create a new comment on a course.

**Request Body**:

```json
{
  "content": "This career guide gave me a clearer idea of what roles suit my personality. Super helpful!",
  "metadata": {
    "source": "web",
    "device": "desktop"
  }
}
```

**Response**:

```json
{
  "commentId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "courseId": "course-uuid",
  "userId": "user-uuid",
  "content": "This career guide gave me a clearer idea of what roles suit my personality. Super helpful!",
  "isActive": true,
  "isEdited": false,
  "editedAt": null,
  "likesCount": 0,
  "repliesCount": 0,
  "isLikedByCurrentUser": false,
  "createdAt": "2024-01-15T10:00:00Z",
  "updatedAt": "2024-01-15T10:00:00Z",
  "userInfo": {
    "firstName": "John",
    "lastName": "Doe",
    "imageUrl": "https://example.com/profile.jpg"
  }
}
```

### 3. Update Comment

```
PUT /courses/comments/{commentId}
```

**Description**: Update a comment (only by the comment author).

**Request Body**:

```json
{
  "content": "Updated comment content",
  "metadata": {
    "edited": true
  }
}
```

### 4. Delete Comment

```
DELETE /courses/comments/{commentId}
```

**Description**: Soft delete a comment (only by the comment author).

**Response**: 204 No Content

### 5. Like/Unlike Comment

```
POST /courses/comments/{commentId}/like
```

**Description**: Toggle like status for a comment.

**Response**:

```json
{
  "isLiked": true,
  "likesCount": 5
}
```

## Replies Endpoints

### 1. Get Replies for Comment

```
GET /courses/comments/{commentId}/replies
```

**Description**: Get paginated replies for a specific comment.

**Parameters**:

- `commentId` (path, required): UUID of the comment
- `page` (query, optional): Page number (default: 1)
- `limit` (query, optional): Items per page (default: 10)

**Response**:

```json
{
  "replies": [
    {
      "replyId": "reply-uuid",
      "commentId": "comment-uuid",
      "userId": "user-uuid",
      "parentReplyId": null,
      "replyToUserId": null,
      "content": "Loved the personality test! It was a great way to understand my strengths and weaknesses.",
      "isActive": true,
      "isEdited": false,
      "editedAt": null,
      "likesCount": 5,
      "nestedRepliesCount": 2,
      "isLikedByCurrentUser": false,
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-15T10:30:00Z",
      "userInfo": {
        "firstName": "Jane",
        "lastName": "Doe",
        "imageUrl": "https://example.com/profile2.jpg"
      },
      "replyToUserInfo": null,
      "nestedReplies": [
        {
          "replyId": "nested-reply-uuid",
          "parentReplyId": "reply-uuid",
          "replyToUserId": "user-uuid",
          "content": "I agree with Jane!",
          "userInfo": {
            "firstName": "Bob",
            "lastName": "Smith",
            "imageUrl": null
          },
          "replyToUserInfo": {
            "firstName": "Jane",
            "lastName": "Doe"
          }
        }
      ]
    }
  ],
  "total": 25,
  "page": 1,
  "limit": 10,
  "totalPages": 3
}
```

### 2. Create Reply

```
POST /courses/comments/{commentId}/replies
```

**Description**: Create a reply to a comment.

**Request Body**:

```json
{
  "content": "Great point! I had a similar experience.",
  "parentReplyId": "parent-reply-uuid", // Optional: for nested replies
  "replyToUserId": "user-uuid", // Optional: user being replied to
  "metadata": {
    "source": "web"
  }
}
```

### 3. Update Reply

```
PUT /courses/replies/{replyId}
```

**Description**: Update a reply (only by the reply author).

### 4. Delete Reply

```
DELETE /courses/replies/{replyId}
```

**Description**: Soft delete a reply (only by the reply author).

### 5. Like/Unlike Reply

```
POST /courses/replies/{replyId}/like
```

**Description**: Toggle like status for a reply.

## Error Responses

### Common Error Codes

- **400 Bad Request**: Invalid input data
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: Not authorized to perform this action
- **404 Not Found**: Resource not found
- **500 Internal Server Error**: Server error

### Error Response Format

```json
{
  "statusCode": 400,
  "message": "Comment content is required",
  "error": "Bad Request"
}
```

## Usage Examples

### Frontend Integration

#### Display Comments Section

```javascript
// Fetch comments for a course
const fetchComments = async (courseId, page = 1) => {
  const response = await fetch(
    `/api/courses/${courseId}/comments?page=${page}&sortBy=most_recent`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    },
  );
  return response.json();
};

// Create a new comment
const createComment = async (courseId, content) => {
  const response = await fetch(`/api/courses/${courseId}/comments`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ content }),
  });
  return response.json();
};

// Like a comment
const toggleCommentLike = async (commentId) => {
  const response = await fetch(`/api/courses/comments/${commentId}/like`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });
  return response.json();
};
```

#### React Component Example

```jsx
const CommentsSection = ({ courseId }) => {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');

  const handleSubmitComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    const comment = await createComment(courseId, newComment);
    setComments([comment, ...comments]);
    setNewComment('');
  };

  const handleLike = async (commentId) => {
    const result = await toggleCommentLike(commentId);
    setComments(
      comments.map((comment) =>
        comment.commentId === commentId ? { ...comment, ...result } : comment,
      ),
    );
  };

  return (
    <div className="comments-section">
      <form onSubmit={handleSubmitComment}>
        <textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Add comment..."
          maxLength={2000}
        />
        <button type="submit">Submit</button>
      </form>

      {comments.map((comment) => (
        <div key={comment.commentId} className="comment">
          <div className="comment-header">
            <img src={comment.userInfo.imageUrl} alt="Profile" />
            <span>
              {comment.userInfo.firstName} {comment.userInfo.lastName}
            </span>
            <span>{new Date(comment.createdAt).toLocaleDateString()}</span>
          </div>
          <p>{comment.content}</p>
          <div className="comment-actions">
            <button onClick={() => handleLike(comment.commentId)}>
              {comment.isLikedByCurrentUser ? '❤️' : '🤍'} {comment.likesCount}
            </button>
            <button>Reply ({comment.repliesCount})</button>
          </div>
        </div>
      ))}
    </div>
  );
};
```

## Performance Considerations

### Database Optimization

- **Indexes**: All frequently queried columns are indexed
- **Pagination**: Always use pagination for large datasets
- **Selective Loading**: Only load necessary relations
- **Count Optimization**: Use database triggers for real-time counts

### Caching Strategies

- Cache comment counts at the course level
- Cache user info for frequently commenting users
- Consider Redis for high-traffic courses

### Rate Limiting

Consider implementing rate limiting for:

- Comment creation (e.g., 10 comments per minute per user)
- Like actions (e.g., 100 likes per minute per user)

## Migration Instructions

### Running the Migration

```bash
# Run the migration
npm run migration:run

# Or using yarn
yarn migration:run
```

### Rollback (if needed)

```bash
# Rollback the migration
npm run migration:revert

# Or using yarn
yarn migration:revert
```

## Testing

### API Testing with curl

#### Create a comment

```bash
curl -X POST "http://localhost:3000/courses/course-uuid/comments" \
  -H "Authorization: Bearer your-jwt-token" \
  -H "Content-Type: application/json" \
  -d '{"content": "This is a test comment"}'
```

#### Get comments

```bash
curl -X GET "http://localhost:3000/courses/course-uuid/comments?page=1&limit=10" \
  -H "Authorization: Bearer your-jwt-token"
```

#### Like a comment

```bash
curl -X POST "http://localhost:3000/courses/comments/comment-uuid/like" \
  -H "Authorization: Bearer your-jwt-token"
```

## Troubleshooting

### Common Issues

1. **Comments not appearing**: Check if the course exists and user is authenticated
2. **Cannot edit comment**: Ensure user is the comment author
3. **Like not working**: Verify comment exists and is active
4. **Migration fails**: Check database permissions and existing table conflicts

### Debug SQL Queries

Enable TypeORM logging in development:

```typescript
// In database config
logging: true;
```

This will show all SQL queries being executed, helping debug issues.
