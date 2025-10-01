# Course Recommendations Implementation

## Overview

This document describes the implementation of the "You May Also Like" course recommendation system for the Stellar LMS backend. The system provides personalized course recommendations based on user enrollment history and course content similarity.

## User Story Implementation

**As a learner I want to view the following on my courses screen:**

✅ **All available courses** - Implemented via existing `/learner/courses?tab=all-available`
✅ **Popular courses (based on courses that have the most student enrollment)** - Enhanced with actual enrollment counts
✅ **Favourites (The courses I have marked as favourites)** - Implemented via existing `/learner/courses?tab=favorites`  
✅ **You may also like (Based on my course enrollment activity and type of courses I have enrolled in the past an algorithm should work to suggest me courses that I may like)** - **NEW: Implemented via `/learner/courses/recommendations`**

## Architecture

### Database Schema

The recommendation system leverages existing database tables:

- **`course`** - Course information (title, level, language, deliveryMode, duration, instructor)
- **`course_enrollments`** - User enrollment history with status and progress
- **`user_course_interactions`** - User favorites, likes, and other interactions
- **`lms_user`** - User information

### Recommendation Algorithm

The system uses a **hybrid recommendation approach** combining:

#### 1. Collaborative Filtering

- Finds users with similar enrollment patterns
- Recommends courses that similar users have enrolled in
- Weights recommendations based on enrollment overlap

#### 2. Content-Based Filtering

- Analyzes user preferences from enrollment history:
  - **Course levels** (Beginner, Intermediate, Advanced)
  - **Languages** (English, Spanish, etc.)
  - **Delivery modes** (Online, Offline, Hybrid)
  - **Instructors** (courses from same instructors)
  - **Duration preferences** (similar course lengths)
- Recommends courses matching user's historical preferences

#### 3. Hybrid Scoring

- Combines collaborative and content-based recommendations
- Prioritizes courses appearing in both recommendation types
- Weights completed courses higher than enrolled courses
- Falls back to popular courses for new users

## API Endpoints

### 1. Enhanced Popular Courses

```http
GET /learner/courses?tab=popular
```

**Enhancements:**

- Now uses actual enrollment counts from `course_enrollments` table
- Orders courses by enrollment count (descending)
- Includes enrollment count in response under `popularity.enrollmentCount`

### 2. Course Recommendations (NEW)

```http
GET /learner/courses/recommendations
```

**Query Parameters:**

- `limit` (optional): Number of recommendations (1-50, default: 10)
- `excludeCourseId` (optional): Course ID to exclude from recommendations

**Response:**

```json
[
  {
    "courseId": "uuid",
    "title": "Advanced JavaScript",
    "description": "Deep dive into JavaScript concepts",
    "imageUrl": "https://example.com/image.jpg",
    "duration": 180,
    "level": "Advanced",
    "language": "English",
    "deliveryMode": "Online",
    "instructor": {
      "userId": "uuid",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@example.com"
    },
    "isFavorited": false,
    "dateCreated": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:00Z"
  }
]
```

### 3. All Existing Endpoints Remain Unchanged

- `/learner/courses?tab=all-available` - All courses
- `/learner/courses?tab=favorites` - User favorites
- `/learner/courses?tab=enrolled` - User enrolled courses

## Implementation Details

### Service Methods

#### `getRecommendedCourses(userId, limit, excludeCourseId)`

Main recommendation method that:

1. Analyzes user enrollment history
2. Gets collaborative filtering recommendations
3. Gets content-based recommendations
4. Combines and scores recommendations
5. Returns top N recommendations

#### `analyzeUserPreferences(enrollments)`

Analyzes user's historical preferences:

- Counts frequency of course attributes
- Weights completed courses 2x more than enrolled
- Calculates average course duration preference

#### `getCollaborativeRecommendations(userId, userEnrollments, limit)`

Finds similar users and their course preferences:

1. Identifies users with overlapping course enrollments
2. Finds courses these users enrolled in but current user hasn't
3. Scores courses by frequency among similar users

#### `getContentBasedRecommendations(userPreferences, limit, excludeCourseId)`

Recommends courses based on content similarity:

1. Filters courses matching user's preferred levels, languages, delivery modes
2. Includes courses from instructors user has taken before
3. Matches duration preferences (within 50% range)

#### `combineRecommendations(collaborative, contentBased, userPreferences, limit)`

Hybrid scoring algorithm:

- Collaborative recommendations get 2x weight
- Content-based recommendations get 1x weight
- Courses in both lists get bonus points
- Returns top-scored recommendations

### Enhanced Popular Courses Algorithm

The popular courses algorithm now:

1. Joins with `course_enrollments` table
2. Counts active enrollments (`ENROLLED` status)
3. Groups by course and orders by enrollment count
4. Includes enrollment count in response

## Error Handling

- **New users with no enrollments**: Falls back to popular courses
- **Database errors**: Falls back to popular courses
- **Invalid parameters**: Uses sensible defaults
- **Authentication required**: Returns 401 for unauthenticated requests

## Performance Considerations

- **Collaborative filtering limited to 50 similar users** for performance
- **Recommendation queries use database indexes** on user_id, course_id, enrollment_status
- **Fallback mechanisms** prevent empty responses
- **Caching opportunities** exist for user preferences and popular courses

## Testing Strategy

### Unit Tests

- Test preference analysis logic
- Test recommendation scoring algorithm
- Test error handling and fallbacks

### Integration Tests

- Test full recommendation flow
- Test database query performance
- Test API endpoint responses

### Manual Testing Scenarios

1. **New user** - Should get popular courses
2. **User with 1-2 enrollments** - Should get content-based recommendations
3. **User with many enrollments** - Should get hybrid recommendations
4. **User with completed courses** - Should weight completed courses higher

## Future Enhancements

### Short Term

- **Course ratings integration** - Use user ratings in recommendations
- **Course categories/tags** - Add subject-based filtering
- **Recency weighting** - Prefer recent enrollments in analysis

### Long Term

- **Machine learning models** - Train ML models on user behavior
- **A/B testing framework** - Test different recommendation strategies
- **Real-time updates** - Update recommendations as user enrolls
- **Cross-domain recommendations** - Recommend across different subjects

## Usage Examples

### Frontend Integration

```javascript
// Get recommendations for course detail page
const recommendations = await fetch(
  '/learner/courses/recommendations?limit=6&excludeCourseId=' + currentCourseId,
  {
    headers: { Authorization: 'Bearer ' + token },
  },
);

// Get recommendations for dashboard
const dashboardRecs = await fetch('/learner/courses/recommendations?limit=12', {
  headers: { Authorization: 'Bearer ' + token },
});
```

### Course Screen Implementation

```javascript
// Main courses screen with tabs
const coursesData = {
  allAvailable: await fetch('/learner/courses?tab=all-available'),
  popular: await fetch('/learner/courses?tab=popular'), // Now with real enrollment counts
  favorites: await fetch('/learner/courses?tab=favorites'),
  recommendations: await fetch('/learner/courses/recommendations?limit=10'),
};
```

## Monitoring and Analytics

### Metrics to Track

- **Recommendation click-through rate** - How often users click recommendations
- **Recommendation conversion rate** - How often users enroll from recommendations
- **Algorithm performance** - Response times and error rates
- **User engagement** - Time spent viewing recommended courses

### Logging

- Log recommendation generation for debugging
- Track which algorithm components contribute to final recommendations
- Monitor fallback usage rates

## Conclusion

The course recommendation system provides a robust foundation for personalized course discovery. The hybrid approach ensures relevant recommendations for users at all stages of their learning journey, from new users getting popular courses to experienced learners getting sophisticated personalized recommendations based on their learning patterns.
