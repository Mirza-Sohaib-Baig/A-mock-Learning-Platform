# Course Comments Like/Dislike System Update

## 🎉 **Enhanced Commenting System with Like/Dislike Functionality**

I've successfully updated the commenting system to include both **likes** and **dislikes** functionality. Users can now react to comments and replies with either a thumbs up (like) or thumbs down (dislike).

## 🔄 **What Changed**

### **Database Changes**

- **Renamed Table**: `comment_likes` → `comment_reactions`
- **Added Column**: `reaction_type` ENUM ('like', 'dislike')
- **Added Columns**: `dislikes_count` to both `course_comments` and `comment_replies` tables
- **Updated Triggers**: Enhanced database triggers to handle both like and dislike counts automatically

### **API Changes**

- **Split Endpoints**: Separate endpoints for like and dislike actions
- **Enhanced Responses**: All responses now include both like and dislike counts and status

## 🚀 **Updated API Endpoints**

### **Comment Reactions**

#### **Like a Comment**

```
POST /courses/comments/{commentId}/like
```

**Response:**

```json
{
  "isLiked": true,
  "isDisliked": false,
  "likesCount": 5,
  "dislikesCount": 1
}
```

#### **Dislike a Comment**

```
POST /courses/comments/{commentId}/dislike
```

**Response:**

```json
{
  "isLiked": false,
  "isDisliked": true,
  "likesCount": 5,
  "dislikesCount": 2
}
```

### **Reply Reactions**

#### **Like a Reply**

```
POST /courses/replies/{replyId}/like
```

**Response:**

```json
{
  "isLiked": true,
  "isDisliked": false,
  "likesCount": 3,
  "dislikesCount": 0
}
```

#### **Dislike a Reply**

```
POST /courses/replies/{replyId}/dislike
```

**Response:**

```json
{
  "isLiked": false,
  "isDisliked": true,
  "likesCount": 3,
  "dislikesCount": 1
}
```

## 🧠 **How the Reaction System Works**

### **User Reaction Logic**

1. **No Previous Reaction**: Clicking like/dislike adds that reaction
2. **Same Reaction**: Clicking the same button removes the reaction (toggle off)
3. **Different Reaction**: Clicking the opposite button switches the reaction

### **Examples**

```
User State: No reaction
Action: Click Like → Result: Liked (isLiked: true, isDisliked: false)

User State: Liked
Action: Click Like → Result: No reaction (isLiked: false, isDisliked: false)

User State: Liked
Action: Click Dislike → Result: Disliked (isLiked: false, isDisliked: true)

User State: Disliked
Action: Click Dislike → Result: No reaction (isLiked: false, isDisliked: false)
```

## 📊 **Updated Response Data**

### **Comment Response (Enhanced)**

```json
{
  "commentId": "comment-uuid",
  "content": "This is a great course!",
  "likesCount": 15, // ← New: Separate like count
  "dislikesCount": 2, // ← New: Dislike count
  "repliesCount": 8,
  "isLikedByCurrentUser": true, // ← New: User's like status
  "isDislikedByCurrentUser": false, // ← New: User's dislike status
  "userInfo": {
    "firstName": "John",
    "lastName": "Doe",
    "imageUrl": "profile.jpg"
  },
  "createdAt": "2024-01-15T10:00:00Z"
}
```

### **Reply Response (Enhanced)**

```json
{
  "replyId": "reply-uuid",
  "content": "I totally agree!",
  "likesCount": 8, // ← New: Separate like count
  "dislikesCount": 1, // ← New: Dislike count
  "nestedRepliesCount": 3,
  "isLikedByCurrentUser": false, // ← New: User's like status
  "isDislikedByCurrentUser": true, // ← New: User's dislike status
  "userInfo": {
    "firstName": "Jane",
    "lastName": "Smith",
    "imageUrl": "profile2.jpg"
  },
  "createdAt": "2024-01-15T10:30:00Z"
}
```

## 🔧 **Frontend Integration Examples**

### **React Component with Like/Dislike**

```jsx
const CommentReactions = ({ comment, onReaction }) => {
  const handleLike = async () => {
    const response = await fetch(
      `/api/courses/comments/${comment.commentId}/like`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    const result = await response.json();
    onReaction(result);
  };

  const handleDislike = async () => {
    const response = await fetch(
      `/api/courses/comments/${comment.commentId}/dislike`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    const result = await response.json();
    onReaction(result);
  };

  return (
    <div className="comment-reactions">
      <button
        onClick={handleLike}
        className={comment.isLikedByCurrentUser ? 'liked' : ''}
      >
        👍 {comment.likesCount}
      </button>

      <button
        onClick={handleDislike}
        className={comment.isDislikedByCurrentUser ? 'disliked' : ''}
      >
        👎 {comment.dislikesCount}
      </button>
    </div>
  );
};
```

### **Vue.js Component**

```vue
<template>
  <div class="comment-reactions">
    <button
      @click="handleLike"
      :class="{ active: comment.isLikedByCurrentUser }"
    >
      👍 {{ comment.likesCount }}
    </button>

    <button
      @click="handleDislike"
      :class="{ active: comment.isDislikedByCurrentUser }"
    >
      👎 {{ comment.dislikesCount }}
    </button>
  </div>
</template>

<script>
export default {
  props: ['comment'],
  methods: {
    async handleLike() {
      const response = await this.$http.post(
        `/courses/comments/${this.comment.commentId}/like`,
      );
      this.$emit('reaction-updated', response.data);
    },

    async handleDislike() {
      const response = await this.$http.post(
        `/courses/comments/${this.comment.commentId}/dislike`,
      );
      this.$emit('reaction-updated', response.data);
    },
  },
};
</script>
```

## 🎨 **UI Design Suggestions**

### **Visual States**

- **No Reaction**: Gray/neutral buttons
- **Liked**: Blue/green thumbs up, gray thumbs down
- **Disliked**: Red thumbs down, gray thumbs up
- **Hover Effects**: Show preview of action ("Click to like", "Click to unlike")

### **CSS Example**

```css
.comment-reactions {
  display: flex;
  gap: 12px;
  align-items: center;
}

.reaction-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  border: 1px solid #e1e5e9;
  background: white;
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.2s;
}

.reaction-btn:hover {
  background: #f8f9fa;
}

.reaction-btn.liked {
  background: #e3f2fd;
  border-color: #2196f3;
  color: #1976d2;
}

.reaction-btn.disliked {
  background: #ffebee;
  border-color: #f44336;
  color: #d32f2f;
}
```

## 🏗️ **Database Migration**

### **Run the New Migration**

```bash
npm run migration:run
```

### **Migration Features**

- **Backward Compatible**: Preserves existing data
- **Automatic Triggers**: Sets up database triggers for count management
- **Constraint Updates**: Updates unique constraints for new reaction system
- **Index Optimization**: Adds indexes for reaction_type queries

## 📈 **Performance Considerations**

### **Database Optimization**

- **Cached Counts**: Like and dislike counts are cached in parent tables
- **Efficient Triggers**: Database triggers automatically maintain accurate counts
- **Indexed Queries**: All reaction queries use proper indexes
- **Single Reaction Per User**: Unique constraints prevent duplicate reactions

### **API Efficiency**

- **Single Request**: Each reaction is handled in one API call
- **Optimistic Updates**: Frontend can update UI immediately
- **Batch Operations**: Multiple reactions can be processed efficiently

## 🧪 **Testing the New System**

### **Test Scenarios**

1. **Like a comment** → Verify like count increases
2. **Like again** → Verify like is removed (toggle)
3. **Like then dislike** → Verify reaction switches
4. **Dislike then like** → Verify reaction switches
5. **Multiple users** → Verify counts aggregate correctly

### **API Testing Commands**

```bash
# Like a comment
curl -X POST "http://localhost:3000/courses/comments/comment-uuid/like" \
  -H "Authorization: Bearer your-token"

# Dislike a comment
curl -X POST "http://localhost:3000/courses/comments/comment-uuid/dislike" \
  -H "Authorization: Bearer your-token"

# Like a reply
curl -X POST "http://localhost:3000/courses/replies/reply-uuid/like" \
  -H "Authorization: Bearer your-token"

# Dislike a reply
curl -X POST "http://localhost:3000/courses/replies/reply-uuid/dislike" \
  -H "Authorization: Bearer your-token"
```

## 🎯 **Summary of Changes**

### **Files Modified**

1. **Entities**: Updated comment and reply entities with dislike counts
2. **Migration**: New migration for like/dislike system
3. **Service**: Enhanced service with reaction logic
4. **Controller**: Updated controller with separate like/dislike endpoints
5. **DTOs**: Updated response DTOs with dislike information

### **New Features**

✅ **Separate Like/Dislike Actions**: Users can like OR dislike (not both)  
✅ **Toggle Functionality**: Clicking same reaction removes it  
✅ **Reaction Switching**: Clicking opposite reaction switches it  
✅ **Separate Counts**: Independent like and dislike counters  
✅ **User Status Tracking**: API shows user's current reaction state  
✅ **Database Triggers**: Automatic count updates  
✅ **Performance Optimized**: Efficient queries and caching

The system now provides a complete like/dislike experience similar to YouTube, Reddit, or other modern platforms! 🚀
