# AI Course Generation API - Updated

## Overview

The AI Course Generation API has been updated to use internal course outline fetching instead of requiring the frontend to send the entire course structure. This improves performance and security by keeping course structure data on the backend.

## Updated Endpoints

### 1. Generate Course Content

**Endpoint**: `POST /api/courses/generate-content`

#### Updated Request Format

**Before** (Old):
```json
{
  "courseId": "string",
  "title": "string",
  "description": "string", 
  "userPrompt": "string",
  "context": "string" // This field has been removed
}
```

**After** (New):
```json
{
  "courseId": "string",
  "userPrompt": "string"
}
```

#### Changes Made

1. **Removed Fields**:
   - `title` - Now fetched from course outline
   - `description` - Now fetched from course outline  
   - `context` - Now built internally from course structure

2. **Simplified Request**: Only requires `courseId` and `userPrompt`

3. **Internal Processing**: 
   - Backend fetches course outline using `GET /api/courses/{courseId}/outline`
   - Builds course context internally from the fetched data
   - Uses this context for AI processing

### 2. Modify Course Content

**Endpoint**: `POST /api/courses/modify-content`

#### Updated Request Format

The request format remains the same, but the backend now:
- Fetches course outline internally using the `courseId`
- Uses the course structure context for better AI modifications
- No longer relies on external context data

## Backend Implementation

### New Internal Process

1. **Course Outline Fetching**:
   ```typescript
   const courseOutline = await this.coursesService.getCourseOutline(courseId, user);
   ```

2. **Context Building**:
   ```typescript
   const courseContext = this.buildCourseContext(courseOutline.data);
   ```

3. **AI Prompt Enhancement**:
   - Course title and description from fetched data
   - Complete course structure context
   - User prompt for specific requirements

### Benefits

1. **Performance**:
   - Reduced request payload size
   - Faster API calls
   - Less data transfer

2. **Security**:
   - Course structure not exposed to frontend
   - Internal data handling
   - Better access control

3. **Maintainability**:
   - Single source of truth for course data
   - Consistent data format
   - Easier to update course structure handling

## Migration Guide

### Frontend Changes Required

1. **Update API Calls**:
   ```typescript
   // Before
   const response = await fetch('/api/courses/generate-content', {
     method: 'POST',
     body: JSON.stringify({
       courseId: 'course-123',
       title: 'Course Title',
       description: 'Course Description',
       userPrompt: 'Create content about...',
       context: 'Large course structure string...'
     })
   });

   // After
   const response = await fetch('/api/courses/generate-content', {
     method: 'POST',
     body: JSON.stringify({
       courseId: 'course-123',
       userPrompt: 'Create content about...'
     })
   });
   ```

2. **Remove Context Building**:
   - No need to build course context on frontend
   - No need to send course structure data
   - Simplified request preparation

3. **Error Handling**:
   - Handle cases where course outline is not available
   - Handle course access permission errors

### Backend Changes Made

1. **Updated DTOs**:
   - Removed `title`, `description`, and `context` from `GenerateCourseContentDto`
   - Simplified request validation

2. **Enhanced Service**:
   - Added `CoursesService` dependency injection
   - Updated `generateCourseContent()` method
   - Updated `modifyCourseContent()` method
   - Added `buildCourseContext()` helper method

3. **Improved AI Prompts**:
   - More comprehensive course context
   - Better structured data for AI processing
   - Enhanced prompt engineering

## API Response Format

The response format remains unchanged:

```json
{
  "success": true,
  "data": {
    "generatedContent": {
      "outline": [...],
      "learningObjectives": [...],
      "prerequisites": [...],
      "estimatedDuration": "X hours",
      "difficultyLevel": "beginner|intermediate|advanced"
    },
    "conversationId": "string",
    "message": "string"
  }
}
```

## Error Handling

### New Error Scenarios

1. **Course Not Found**:
   ```json
   {
     "statusCode": 404,
     "message": "Course not found",
     "error": "Not Found"
   }
   ```

2. **Course Manifest Not Available**:
   ```json
   {
     "statusCode": 404,
     "message": "Course manifest not found",
     "error": "Not Found"
   }
   ```

3. **Access Denied**:
   ```json
   {
     "statusCode": 403,
     "message": "Access denied to course",
     "error": "Forbidden"
   }
   ```

## Testing

### Updated Test Cases

1. **Service Tests**:
   - Mock `CoursesService.getCourseOutline()`
   - Test with simplified DTO
   - Verify internal course outline fetching

2. **Integration Tests**:
   - Test complete flow with course outline API
   - Verify AI prompt generation
   - Test error scenarios

### Test Example

```typescript
describe('generateCourseContent', () => {
  it('should generate content with internal course outline', async () => {
    // Mock course outline service
    mockCoursesService.getCourseOutline.mockResolvedValue(mockCourseOutline);
    
    const dto = {
      courseId: 'course-123',
      userPrompt: 'Create content about JavaScript'
    };
    
    const result = await service.generateCourseContent(dto, 'user-123');
    
    expect(mockCoursesService.getCourseOutline).toHaveBeenCalledWith('course-123');
    expect(result).toHaveProperty('generatedContent');
  });
});
```

## Performance Impact

### Before vs After

| Metric | Before | After | Improvement |
|--------|--------|-------|-------------|
| Request Size | ~50KB+ | ~200B | 99.6% reduction |
| Frontend Processing | High | Minimal | Significant |
| Backend Processing | Low | Medium | Acceptable |
| Data Consistency | Variable | High | Improved |

## Security Improvements

1. **Data Exposure**: Course structure no longer exposed to frontend
2. **Access Control**: Centralized course access validation
3. **Data Integrity**: Single source of truth for course data
4. **Audit Trail**: Better tracking of course data access

## Conclusion

The updated AI Course Generation API provides a more secure, performant, and maintainable solution for course content generation. The frontend integration is simplified while the backend provides more robust course data handling.

For questions or issues with the migration, please refer to the course outline API documentation or contact the development team.
