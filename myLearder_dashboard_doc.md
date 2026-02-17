#Instructor My learner Documentation

## Overview
muj ko ek API chaea jis mai nau parameter mai "userid"(learer) ki Id pass kronga us say realted nechy provided data aana chaea and user/ learner k jo org ho ga wo jo active hai us hissab say aaye ga. 

Acceptance Criteria:

Data Filtering: Instructors must be able to filter these KPIs by specific courses or date ranges (e.g., Last 7 days, Current Month).

Attendance Rate: The dashboard must display the percentage of scheduled sessions attended by each learner versus the total sessions held.

Assessment Scores: * Display average scores for completed quizzes and assignments.

Include a high-level view of the class average versus individual learner performance.

Activity Tracking: The system must calculate and display "Active Hours," defined as the total cumulative time a learner spends specifically within a classroom or course module.




lesson_progress data:

{"module-1:lesson-1-1": {"timeSpent": 3, "lastAccessed": "2026-02-16T08:43:33.161Z", "contentProgress": {"module-1/lesson-1-1/quiz-1.json": {"type": "quiz", "completed": true, "timeSpent": 1, "lastAccessed": "2026-02-16T08:43:33.079Z", "progressPercentage": 100}, "module-1/lesson-1-1/assignment-1": {"type": "assignment", "completed": true, "timeSpent": 1, "lastAccessed": "2026-02-16T08:36:27.087Z", "progressPercentage": 100}, "module-1/lesson-1-1/assignment-1.json": {"type": "assignment", "completed": true, "timeSpent": 1, "lastAccessed": "2026-02-16T08:40:18.028Z", "progressPercentage": 100}, "module-1/lesson-1-1/understanding-nebula-shahwaiz.html": {"type": "reading", "completed": true, "timeSpent": 1, "lastAccessed": "2026-02-16T08:34:22.002Z", "progressPercentage": 100}}, "completionStatus": "completed", "progressPercentage": 100}}

response:
{
    "code": 200,
    "status": "success",
    "message": "Success",
    "data": {
        "userId": "efcac97c-1705-4a61-98c6-74c2620325e1",
        "dateRange": {
            "start": "1999-12-31T00:00:00.000Z",
            "end": "2026-02-16T00:00:00.000Z"
        },
        "courseIdFilter": null,
        "attendanceRate": {
            "totalScheduledSessions": 0,
            "attendedSessions": 0,
            "attendanceRatePercentage": 0
        },
        "assessmentScores": {
            "averageQuizScore": null,
            "averageAssignmentScore": null,
            "classAverageQuizScore": null,
            "classAverageAssignmentScore": null,
            "quizPerformanceVsClass": "no_data",
            "assignmentPerformanceVsClass": "no_data",
            "quizzes": [],
            "assignments": []
        },
        "activityTracking": {
            "activeHours": 0
        },
        "_timezone": "UTC"
    }
}