# Course Comments Database Architecture Diagram

## Visual Database Schema

```mermaid
erDiagram
    %% Core Tables
    lms_user {
        uuid user_id PK
        varchar first_name
        varchar last_name
        text image_url
        varchar email
        timestamp date_created
    }

    course {
        uuid course_id PK
        varchar title
        text description
        text image_url
        timestamp date_created
    }

    course_comments {
        uuid comment_id PK
        uuid course_id FK
        uuid user_id FK
        text content
        boolean is_active
        boolean is_edited
        timestamp edited_at
        integer likes_count
        integer replies_count
        jsonb metadata
        timestamp created_at
        timestamp updated_at
    }

    comment_replies {
        uuid reply_id PK
        uuid comment_id FK
        uuid user_id FK
        uuid parent_reply_id FK
        uuid reply_to_user_id FK
        text content
        boolean is_active
        boolean is_edited
        timestamp edited_at
        integer likes_count
        integer nested_replies_count
        jsonb metadata
        timestamp created_at
        timestamp updated_at
    }

    comment_likes {
        uuid like_id PK
        uuid user_id FK
        enum likeable_type
        uuid comment_id FK
        uuid reply_id FK
        timestamp created_at
    }

    %% Relationships
    lms_user ||--o{ course_comments : "creates"
    lms_user ||--o{ comment_replies : "creates"
    lms_user ||--o{ comment_likes : "makes"

    course ||--o{ course_comments : "has"

    course_comments ||--o{ comment_replies : "has"
    course_comments ||--o{ comment_likes : "receives"

    comment_replies ||--o{ comment_replies : "nested_under"
    comment_replies ||--o{ comment_likes : "receives"

    lms_user ||--o{ comment_replies : "replied_to"
```

## Detailed Table Structure

### 🏛️ **course_comments** (Main Comments Table)

```
┌─────────────────────┬──────────────┬─────────────────────────────────┐
│ Column              │ Type         │ Description                     │
├─────────────────────┼──────────────┼─────────────────────────────────┤
│ comment_id          │ UUID (PK)    │ Primary key                     │
│ course_id           │ UUID (FK)    │ Links to course table           │
│ user_id             │ UUID (FK)    │ Links to lms_user table         │
│ content             │ TEXT         │ Comment content (1-2000 chars)  │
│ is_active           │ BOOLEAN      │ Soft delete flag                │
│ is_edited           │ BOOLEAN      │ Shows if comment was edited     │
│ edited_at           │ TIMESTAMP    │ When last edited                │
│ likes_count         │ INTEGER      │ Cached like count               │
│ replies_count       │ INTEGER      │ Cached reply count              │
│ metadata            │ JSONB        │ Additional data                 │
│ created_at          │ TIMESTAMP    │ Creation timestamp              │
│ updated_at          │ TIMESTAMP    │ Last update timestamp           │
└─────────────────────┴──────────────┴─────────────────────────────────┘

Indexes:
• IDX_course_comments_course_id (course_id)
• IDX_course_comments_user_id (user_id)
• IDX_course_comments_created_at (created_at)
• IDX_course_comments_is_active (is_active)
```

### 💬 **comment_replies** (Replies Table)

```
┌─────────────────────┬──────────────┬─────────────────────────────────┐
│ Column              │ Type         │ Description                     │
├─────────────────────┼──────────────┼─────────────────────────────────┤
│ reply_id            │ UUID (PK)    │ Primary key                     │
│ comment_id          │ UUID (FK)    │ Links to course_comments        │
│ user_id             │ UUID (FK)    │ Links to lms_user (author)      │
│ parent_reply_id     │ UUID (FK)    │ Self-reference for nesting     │
│ reply_to_user_id    │ UUID (FK)    │ Links to lms_user (replied to)  │
│ content             │ TEXT         │ Reply content (1-2000 chars)    │
│ is_active           │ BOOLEAN      │ Soft delete flag                │
│ is_edited           │ BOOLEAN      │ Shows if reply was edited       │
│ edited_at           │ TIMESTAMP    │ When last edited                │
│ likes_count         │ INTEGER      │ Cached like count               │
│ nested_replies_count│ INTEGER      │ Count of nested replies         │
│ metadata            │ JSONB        │ Additional data                 │
│ created_at          │ TIMESTAMP    │ Creation timestamp              │
│ updated_at          │ TIMESTAMP    │ Last update timestamp           │
└─────────────────────┴──────────────┴─────────────────────────────────┘

Indexes:
• IDX_comment_replies_comment_id (comment_id)
• IDX_comment_replies_user_id (user_id)
• IDX_comment_replies_parent_reply_id (parent_reply_id)
• IDX_comment_replies_created_at (created_at)
• IDX_comment_replies_is_active (is_active)
```

### ❤️ **comment_likes** (Likes Table)

```
┌─────────────────────┬──────────────┬─────────────────────────────────┐
│ Column              │ Type         │ Description                     │
├─────────────────────┼──────────────┼─────────────────────────────────┤
│ like_id             │ UUID (PK)    │ Primary key                     │
│ user_id             │ UUID (FK)    │ Links to lms_user               │
│ likeable_type       │ ENUM         │ 'comment' or 'reply'            │
│ comment_id          │ UUID (FK)    │ Links to course_comments        │
│ reply_id            │ UUID (FK)    │ Links to comment_replies        │
│ created_at          │ TIMESTAMP    │ Creation timestamp              │
└─────────────────────┴──────────────┴─────────────────────────────────┘

Indexes:
• IDX_comment_likes_user_id (user_id)
• IDX_comment_likes_likeable_type (likeable_type)
• IDX_comment_likes_comment_id (comment_id)
• IDX_comment_likes_reply_id (reply_id)
• UQ_user_comment_like (user_id, comment_id) - Unique
• UQ_user_reply_like (user_id, reply_id) - Unique
```

## Relationship Flow Diagram

```mermaid
flowchart TD
    A[👤 User] -->|creates| B[💬 Comment]
    B -->|belongs to| C[📚 Course]
    B -->|can have| D[💭 Reply]
    D -->|can have| E[💭 Nested Reply]

    A -->|creates| D
    A -->|creates| E
    A -->|can reply to| F[👤 Another User]

    A -->|likes| B
    A -->|likes| D
    A -->|likes| E

    B -->|triggers count update| G[🔢 Likes Count]
    D -->|triggers count update| H[🔢 Likes Count]
    B -->|triggers count update| I[🔢 Replies Count]
    D -->|triggers count update| J[🔢 Nested Replies Count]

    style A fill:#e1f5fe
    style B fill:#f3e5f5
    style C fill:#e8f5e8
    style D fill:#fff3e0
    style E fill:#fff3e0
    style F fill:#e1f5fe
    style G fill:#ffebee
    style H fill:#ffebee
    style I fill:#ffebee
    style J fill:#ffebee
```

## Data Flow Architecture

```mermaid
sequenceDiagram
    participant U as User
    participant API as Comment API
    participant DB as Database
    participant T as Triggers

    Note over U,T: Comment Creation Flow
    U->>API: POST /courses/{id}/comments
    API->>DB: Insert into course_comments
    DB->>T: Auto-generate comment_id
    DB-->>API: Return created comment
    API-->>U: Return comment with user info

    Note over U,T: Reply Creation Flow
    U->>API: POST /comments/{id}/replies
    API->>DB: Insert into comment_replies
    DB->>T: Trigger: Update replies_count
    T->>DB: UPDATE course_comments SET replies_count++
    DB-->>API: Return created reply
    API-->>U: Return reply with user info

    Note over U,T: Like Toggle Flow
    U->>API: POST /comments/{id}/like
    API->>DB: Check existing like
    alt Like exists
        API->>DB: DELETE from comment_likes
        DB->>T: Trigger: Update likes_count--
    else Like doesn't exist
        API->>DB: INSERT into comment_likes
        DB->>T: Trigger: Update likes_count++
    end
    T->>DB: UPDATE likes_count
    DB-->>API: Return new like status
    API-->>U: Return {isLiked, likesCount}
```

## Key Features Visualization

### 🔄 **Automatic Count Updates**

```
┌─────────────────────┐    ┌─────────────────────┐    ┌─────────────────────┐
│   comment_likes     │    │     TRIGGERS        │    │  course_comments    │
│                     │    │                     │    │                     │
│ INSERT/DELETE       │───▶│ Auto Update Counts  │───▶│ likes_count++/--    │
│                     │    │                     │    │                     │
└─────────────────────┘    └─────────────────────┘    └─────────────────────┘

┌─────────────────────┐    ┌─────────────────────┐    ┌─────────────────────┐
│  comment_replies    │    │     TRIGGERS        │    │  course_comments    │
│                     │    │                     │    │                     │
│ INSERT/DELETE       │───▶│ Auto Update Counts  │───▶│ replies_count++/--  │
│                     │    │                     │    │                     │
└─────────────────────┘    └─────────────────────┘    └─────────────────────┘
```

### 🌳 **Nested Reply Structure**

```
Comment (ID: A)
├── Reply 1 (parent_reply_id: NULL)
│   ├── Nested Reply 1.1 (parent_reply_id: Reply1_ID)
│   └── Nested Reply 1.2 (parent_reply_id: Reply1_ID)
├── Reply 2 (parent_reply_id: NULL)
│   └── Nested Reply 2.1 (parent_reply_id: Reply2_ID)
│       └── Nested Reply 2.1.1 (parent_reply_id: Reply2.1_ID)
└── Reply 3 (parent_reply_id: NULL)
```

### 🔒 **Security Constraints**

```
┌─────────────────────┐
│   UNIQUE CONSTRAINTS │
├─────────────────────┤
│ • One like per user  │
│   per comment        │
│ • One like per user  │
│   per reply          │
└─────────────────────┘

┌─────────────────────┐
│  FOREIGN KEY CASCADE │
├─────────────────────┤
│ • Delete user →      │
│   Delete all comments│
│ • Delete comment →   │
│   Delete all replies │
│ • Delete reply →     │
│   Delete nested      │
└─────────────────────┘
```

## Performance Optimization

### 📊 **Index Strategy**

```
High-Frequency Queries:
├── course_comments.course_id (Get comments for course)
├── course_comments.user_id (Get user's comments)
├── course_comments.created_at (Sort by date)
├── comment_replies.comment_id (Get replies for comment)
├── comment_likes.user_id + comment_id (Check if user liked)
└── comment_likes.user_id + reply_id (Check if user liked)
```

### 🚀 **Query Optimization**

```
Efficient Queries:
├── Pagination: LIMIT/OFFSET with proper indexes
├── Count Caching: Pre-calculated counts via triggers
├── Selective Loading: Only load needed relations
└── Soft Deletes: Filter by is_active flag
```

This database architecture provides a robust, scalable foundation for the commenting system with proper relationships, constraints, and performance optimizations!
