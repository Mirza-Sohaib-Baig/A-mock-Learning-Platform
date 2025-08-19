# Exam Timeslot System

This system allows administrators to create multiple time slots for exams, and learners to select appropriate time slots that align with their schedules.

## Overview

The exam timeslot system consists of:
- **ExamTimeslot Entity**: Manages individual time slots for exams
- **Database Table**: `exam_timeslots` with foreign key to `exams`
- **Frontend Integration**: Dropdown selection for learners choosing exam times

## Database Schema

### exam_timeslots Table

```sql
CREATE TABLE "exam_timeslots" (
    "timeslotId" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "examId" uuid NOT NULL,
    "startTime" TIMESTAMP NOT NULL,
    "endTime" TIMESTAMP NOT NULL,
    "maxCapacity" integer NOT NULL DEFAULT 1,
    "currentBookings" integer NOT NULL DEFAULT 0,
    "status" enum('available', 'booked', 'cancelled', 'completed') DEFAULT 'available',
    "location" text,
    "additionalInfo" jsonb,
    "createdAt" TIMESTAMP DEFAULT now(),
    "updatedAt" TIMESTAMP DEFAULT now(),
    CONSTRAINT "FK_exam_timeslots_examId" FOREIGN KEY ("examId") REFERENCES "exams"("examId") ON DELETE CASCADE
);
```

### Indexes
- `IDX_exam_timeslots_examId` - Fast lookup by exam
- `IDX_exam_timeslots_startTime` - Chronological ordering
- `IDX_exam_timeslots_status` - Filter by availability
- `IDX_exam_timeslots_exam_start` - Unique constraint (examId, startTime)

## Entity Properties

### ExamTimeslot Entity

```typescript
export class ExamTimeslot {
  timeslotId: string;           // Primary key
  examId: string;               // Foreign key to exams table
  startTime: Date;              // When the timeslot begins
  endTime: Date;                // When the timeslot ends
  maxCapacity: number;          // Maximum students allowed
  currentBookings: number;      // Current number of bookings
  status: TimeslotStatus;       // Current status
  location: string;             // Physical location (optional)
  additionalInfo: Record<string, any>; // JSON metadata
  createdAt: Date;
  updatedAt: Date;
  
  // Relations
  exam: Exam;                   // Related exam entity
  
  // Computed properties
  get isAvailable(): boolean;   // Can be booked
  get availableSlots(): number; // Remaining capacity
}
```

### TimeslotStatus Enum

```typescript
export enum TimeslotStatus {
  AVAILABLE = 'available',     // Open for booking
  BOOKED = 'booked',          // Fully booked
  CANCELLED = 'cancelled',     // Cancelled by admin
  COMPLETED = 'completed'      // Exam has finished
}
```

## Frontend Integration Guide

### Learner Course and Exam Selection Flow

#### 1. Get Enrolled Courses
```javascript
// First, learner selects from their enrolled courses
const enrolledCourses = await fetch('/api/learner/resources/courses', {
  headers: { 'Authorization': `Bearer ${token}` }
});

// Example response:
[
  {
    "courseId": "11111111-1111-1111-1111-111111111111",
    "title": "Introduction to JavaScript",
    "imageUrl": "https://example.com/js-intro.jpg"
  }
]
```

#### 2. Get Exams for Selected Course
```javascript
// After course selection, get available exams
const courseExams = await fetch(`/api/exams?courseId=${selectedCourseId}&status=published`, {
  headers: { 'Authorization': `Bearer ${token}` }
});

// Example response:
[
  {
    "examId": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    "title": "JavaScript Fundamentals Quiz",
    "description": "Test your understanding of JavaScript basics",
    "examType": "proctored",
    "examCategory": "quiz",
    "duration": 60,
    "passingScore": 70.0
  }
]
```

#### 3. Get Available Timeslots for Selected Exam
```javascript
// Get available timeslots for the selected exam
const examTimeslots = await fetch(`/api/exams/${selectedExamId}/timeslots`, {
  headers: { 'Authorization': `Bearer ${token}` }
});

// Example response:
[
  {
    "timeslotId": "ts-uuid-1",
    "examId": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    "startTime": "2025-08-20T09:00:00Z",
    "endTime": "2025-08-20T10:00:00Z",
    "maxCapacity": 30,
    "currentBookings": 5,
    "availableSlots": 25,
    "status": "available",
    "location": "Computer Lab A",
    "additionalInfo": {
      "proctor": "Dr. Smith",
      "room": "A101",
      "requirements": ["student ID", "calculator allowed"]
    }
  }
]
```

### Complete React Component Example

```jsx
import React, { useState, useEffect } from 'react';

const ExamScheduler = () => {
  const [courses, setCourses] = useState([]);
  const [exams, setExams] = useState([]);
  const [timeslots, setTimeslots] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedExam, setSelectedExam] = useState('');
  const [selectedTimeslot, setSelectedTimeslot] = useState('');

  // Load enrolled courses on component mount
  useEffect(() => {
    fetchEnrolledCourses();
  }, []);

  // Load exams when course is selected
  useEffect(() => {
    if (selectedCourse) {
      fetchCourseExams(selectedCourse);
    }
  }, [selectedCourse]);

  // Load timeslots when exam is selected
  useEffect(() => {
    if (selectedExam) {
      fetchExamTimeslots(selectedExam);
    }
  }, [selectedExam]);

  const fetchEnrolledCourses = async () => {
    try {
      const response = await fetch('/api/learner/resources/courses', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await response.json();
      setCourses(data);
    } catch (error) {
      console.error('Error fetching courses:', error);
    }
  };

  const fetchCourseExams = async (courseId) => {
    try {
      const response = await fetch(`/api/exams?courseId=${courseId}&status=published`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await response.json();
      setExams(data.items || data);
      setSelectedExam(''); // Reset exam selection
      setTimeslots([]); // Clear timeslots
    } catch (error) {
      console.error('Error fetching exams:', error);
    }
  };

  const fetchExamTimeslots = async (examId) => {
    try {
      const response = await fetch(`/api/exams/${examId}/timeslots`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await response.json();
      setTimeslots(data);
      setSelectedTimeslot(''); // Reset timeslot selection
    } catch (error) {
      console.error('Error fetching timeslots:', error);
    }
  };

  const handleScheduleExam = async () => {
    if (!selectedTimeslot) {
      alert('Please select a timeslot');
      return;
    }

    try {
      const response = await fetch(`/api/exam-bookings`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          timeslotId: selectedTimeslot,
          examId: selectedExam
        })
      });

      if (response.ok) {
        alert('Exam scheduled successfully!');
        // Refresh timeslots to show updated availability
        fetchExamTimeslots(selectedExam);
      } else {
        alert('Failed to schedule exam');
      }
    } catch (error) {
      console.error('Error scheduling exam:', error);
    }
  };

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="exam-scheduler">
      <h2>Schedule Your Exam</h2>
      
      {/* Course Selection */}
      <div className="form-group">
        <label htmlFor="course-select">Select Course:</label>
        <select
          id="course-select"
          value={selectedCourse}
          onChange={(e) => setSelectedCourse(e.target.value)}
          className="form-control"
        >
          <option value="">Choose a course...</option>
          {courses.map(course => (
            <option key={course.courseId} value={course.courseId}>
              {course.title}
            </option>
          ))}
        </select>
      </div>

      {/* Exam Selection */}
      {selectedCourse && (
        <div className="form-group">
          <label htmlFor="exam-select">Select Exam:</label>
          <select
            id="exam-select"
            value={selectedExam}
            onChange={(e) => setSelectedExam(e.target.value)}
            className="form-control"
          >
            <option value="">Choose an exam...</option>
            {exams.map(exam => (
              <option key={exam.examId} value={exam.examId}>
                {exam.title} ({exam.examCategory} - {exam.duration} minutes)
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Timeslot Selection */}
      {selectedExam && (
        <div className="form-group">
          <label htmlFor="timeslot-select">Select Time Slot:</label>
          <select
            id="timeslot-select"
            value={selectedTimeslot}
            onChange={(e) => setSelectedTimeslot(e.target.value)}
            className="form-control"
          >
            <option value="">Choose a time slot...</option>
            {timeslots.map(timeslot => (
              <option 
                key={timeslot.timeslotId} 
                value={timeslot.timeslotId}
                disabled={!timeslot.isAvailable}
              >
                {formatDateTime(timeslot.startTime)} - {timeslot.location} 
                ({timeslot.availableSlots} spots available)
              </option>
            ))}
          </select>
          
          {/* Timeslot Details */}
          {selectedTimeslot && (
            <div className="timeslot-details">
              {(() => {
                const slot = timeslots.find(t => t.timeslotId === selectedTimeslot);
                return slot && (
                  <div className="alert alert-info">
                    <h5>Exam Details:</h5>
                    <p><strong>Date & Time:</strong> {formatDateTime(slot.startTime)} - {formatDateTime(slot.endTime)}</p>
                    <p><strong>Location:</strong> {slot.location}</p>
                    <p><strong>Available Spots:</strong> {slot.availableSlots} / {slot.maxCapacity}</p>
                    {slot.additionalInfo && (
                      <div>
                        <strong>Additional Information:</strong>
                        <ul>
                          {slot.additionalInfo.requirements?.map((req, idx) => (
                            <li key={idx}>{req}</li>
                          ))}
                        </ul>
                        {slot.additionalInfo.proctor && (
                          <p><strong>Proctor:</strong> {slot.additionalInfo.proctor}</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* Schedule Button */}
      {selectedTimeslot && (
        <button 
          onClick={handleScheduleExam}
          className="btn btn-primary"
        >
          Schedule Exam
        </button>
      )}
    </div>
  );
};

export default ExamScheduler;
```

## Data Flow Summary

1. **Learner Course Selection**: Uses existing `/api/learner/resources/courses` endpoint
2. **Exam Selection**: Fetches exams for the selected course using `/api/exams?courseId=X`
3. **Timeslot Selection**: Displays available time slots for the selected exam
4. **Booking**: Creates a booking record linking user, exam, and timeslot

## Sample Data Structure

### Complete Sample Data

```json
{
  "course": {
    "courseId": "11111111-1111-1111-1111-111111111111",
    "title": "Introduction to JavaScript"
  },
  "exam": {
    "examId": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    "title": "JavaScript Fundamentals Quiz",
    "courseId": "11111111-1111-1111-1111-111111111111",
    "duration": 60,
    "examType": "proctored"
  },
  "timeslots": [
    {
      "timeslotId": "ts-001",
      "examId": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
      "startTime": "2025-08-20T09:00:00Z",
      "endTime": "2025-08-20T10:00:00Z",
      "maxCapacity": 30,
      "currentBookings": 5,
      "availableSlots": 25,
      "status": "available",
      "location": "Computer Lab A",
      "additionalInfo": {
        "proctor": "Dr. Smith",
        "room": "A101",
        "requirements": ["student ID", "calculator allowed"]
      }
    }
  ]
}
```

## Notes for Implementation

1. **Enrollment Verification**: The system uses existing course enrollment data from `course_progress` table
2. **Real-time Updates**: Consider implementing WebSocket updates for timeslot availability
3. **Conflict Prevention**: The unique index on (examId, startTime) prevents duplicate timeslots
4. **Capacity Management**: The `currentBookings` field should be updated when users book/cancel
5. **Flexible Metadata**: The `additionalInfo` JSONB field allows storing custom requirements per timeslot

This system provides a complete flow from course selection to exam scheduling, leveraging the existing course enrollment system while adding flexible timeslot management.

