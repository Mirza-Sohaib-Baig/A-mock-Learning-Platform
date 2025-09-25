# Video Progress Tracking - Frontend Implementation Guide

## Overview

This guide provides comprehensive instructions for implementing video progress tracking in the frontend application. The system integrates with the existing SCORM infrastructure to provide real-time video progress tracking, bookmarking, and analytics.

## Backend API Endpoints

### Base URL
All video progress tracking endpoints are available at: `/api/video-progress/`

### Authentication
All endpoints require JWT authentication via Bearer token in the Authorization header.

## API Endpoints Details

### 1. Track Video Progress
**Endpoint:** `POST /api/video-progress/track`

**Purpose:** Track video viewing progress and update SCORM session data in real-time.

**Required Headers:**
- Authorization: Bearer {jwt_token}
- Content-Type: application/json

**Request Body Fields:**
- courseId (string, required): UUID of the course
- lessonSlug (string, required): Lesson identifier from course manifest
- moduleSlug (string, required): Module identifier from course manifest
- playbackId (string, required): Mux video playback ID
- currentTime (number, required): Current playback time in seconds
- duration (number, required): Total video duration in seconds
- progressPercentage (number, required): Progress percentage (0-100)
- eventType (string, required): Type of event - 'play', 'pause', 'seek', 'complete', 'progress'

**Response Format:**
- success (boolean): Operation success status
- message (string): Success/error message
- data (object): Contains progressPercentage, completionStatus, engagementScore

**Usage Scenarios:**
- When video starts playing (eventType: 'play')
- During video playback every 30 seconds (eventType: 'progress')
- When user seeks to different position (eventType: 'seek')
- When video is paused (eventType: 'pause')
- When video completes (eventType: 'complete')

### 2. Get Video Analytics
**Endpoint:** `GET /api/video-progress/analytics/{playbackId}`

**Purpose:** Retrieve analytics data for a specific video.

**Required Query Parameters:**
- courseId (string): Course UUID
- lessonSlug (string): Lesson identifier

**Response Data:**
- playbackId (string): Video playback ID
- totalViews (number): Total number of views
- averageWatchTime (number): Average watch time in seconds
- completionRate (number): Completion rate percentage
- engagementScore (number): Engagement score (0-100)
- dropOffPoints (array): Array of time points where users typically stop watching

### 3. Get Video Bookmark
**Endpoint:** `GET /api/video-progress/bookmark/{playbackId}`

**Purpose:** Retrieve the last watched position for video resume functionality.

**Required Query Parameters:**
- courseId (string): Course UUID
- lessonSlug (string): Lesson identifier

**Response Data:**
- currentTime (number): Last watched position in seconds
- duration (number): Total video duration
- progressPercentage (number): Progress percentage at bookmark position

**Returns null if no bookmark exists.**

### 4. Set Video Bookmark
**Endpoint:** `PUT /api/video-progress/bookmark`

**Purpose:** Set a bookmark/resume position for a video.

**Request Body Fields:**
- courseId (string, required): Course UUID
- lessonSlug (string, required): Lesson identifier
- moduleSlug (string, required): Module identifier
- playbackId (string, required): Mux video playback ID
- currentTime (number, required): Current playback time
- duration (number, required): Total video duration

## Frontend Implementation Requirements

### 1. Video Player Integration

**Mux Video Player Setup:**
- Use Mux Video React component or vanilla JavaScript player
- Initialize player with playback ID from course manifest
- Configure player for progress tracking events

**Event Handling Requirements:**
- Implement timeupdate event listener for progress tracking
- Handle play, pause, seeked, ended events
- Track user interactions for engagement scoring

### 2. Progress Tracking Implementation

**Tracking Frequency:**
- Send progress updates every 30 seconds during playback
- Send immediate updates for play, pause, seek, and complete events
- Implement throttling to prevent excessive API calls

**Data Collection:**
- Extract currentTime and duration from video player
- Calculate progressPercentage as (currentTime / duration) * 100
- Determine appropriate eventType based on user action

**Error Handling:**
- Implement retry logic for failed API calls
- Handle network connectivity issues gracefully
- Provide user feedback for tracking status

### 3. Bookmark and Resume Functionality

**Resume on Load:**
- Check for existing bookmark when video loads
- Seek to bookmark position if available
- Display resume prompt to user

**Bookmark Management:**
- Set bookmark when user seeks to new position
- Update bookmark on significant progress milestones
- Clear bookmark when video is completed

### 4. User Experience Enhancements

**Progress Indicators:**
- Display overall lesson progress
- Show video completion percentage
- Indicate SCORM session status

**Visual Feedback:**
- Show tracking status (tracking, synced, error)
- Display engagement score if available
- Provide completion notifications

**Offline Support:**
- Store progress locally when offline
- Sync progress when connection restored
- Handle sync conflicts appropriately

## Integration with Existing Systems

### 1. SCORM Integration
- Video progress automatically updates SCORM sessions
- Lesson completion status updates based on video progress
- Course progress summary reflects video completion

### 2. Course Manifest Integration
- Extract video metadata from course manifest
- Use playback IDs from manifest for tracking
- Maintain lesson and module context

### 3. User Authentication
- Use existing JWT authentication system
- Pass user context to all tracking calls
- Handle authentication errors appropriately

## Performance Considerations

### 1. API Call Optimization
- Implement request batching for multiple videos
- Use debouncing for rapid progress updates
- Cache analytics data to reduce API calls

### 2. Memory Management
- Clean up event listeners when component unmounts
- Clear tracking intervals and timeouts
- Manage video player instances efficiently

### 3. Network Efficiency
- Compress tracking data payloads
- Use appropriate HTTP methods for different operations
- Implement request queuing for offline scenarios

## Error Handling and Edge Cases

### 1. Network Issues
- Handle API timeouts gracefully
- Implement exponential backoff for retries
- Provide offline mode with local storage

### 2. Video Player Errors
- Handle video loading failures
- Manage playback errors and recovery
- Provide fallback for unsupported formats

### 3. Data Validation
- Validate video duration and current time
- Handle malformed progress data
- Ensure progress percentage is within valid range

## Testing Requirements

### 1. Unit Testing
- Test progress tracking logic
- Verify API integration
- Test error handling scenarios

### 2. Integration Testing
- Test with real video content
- Verify SCORM session updates
- Test bookmark functionality

### 3. User Experience Testing
- Test on different devices and browsers
- Verify performance with long videos
- Test offline/online scenarios

## Security Considerations

### 1. Data Validation
- Validate all input data on frontend
- Sanitize user inputs before API calls
- Implement rate limiting for tracking calls

### 2. Authentication
- Secure JWT token storage
- Handle token expiration gracefully
- Implement proper logout functionality

### 3. Privacy
- Respect user privacy settings
- Provide opt-out for progress tracking
- Comply with data protection regulations

## Monitoring and Analytics

### 1. Frontend Analytics
- Track video engagement metrics
- Monitor API call success rates
- Measure user experience metrics

### 2. Error Monitoring
- Log tracking errors and failures
- Monitor API response times
- Track user interaction patterns

### 3. Performance Monitoring
- Monitor video loading times
- Track progress update frequency
- Measure overall system performance

## Deployment Considerations

### 1. Environment Configuration
- Configure API endpoints for different environments
- Set up proper error reporting
- Configure analytics and monitoring

### 2. Feature Flags
- Implement feature toggles for video tracking
- Allow gradual rollout of new features
- Enable/disable tracking per user or course

### 3. Backward Compatibility
- Ensure compatibility with existing video players
- Maintain support for non-SCORM content
- Provide fallback for unsupported browsers

## Maintenance and Updates

### 1. API Versioning
- Handle API version changes gracefully
- Implement backward compatibility
- Plan for future API enhancements

### 2. Content Updates
- Handle course manifest changes
- Update video metadata as needed
- Manage content versioning

### 3. Performance Optimization
- Monitor and optimize tracking performance
- Update tracking algorithms as needed
- Implement new features based on user feedback

This implementation guide provides all necessary information for the frontend AI agent to implement comprehensive video progress tracking functionality while maintaining integration with the existing SCORM infrastructure and ensuring optimal user experience.
