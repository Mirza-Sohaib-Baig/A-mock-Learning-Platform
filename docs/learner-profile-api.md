# Learner Profile Management API

This module provides comprehensive profile management functionality for learners in the STELLAR LMS system.

## 🏗️ **Database Structure**

### **Core Tables:**
- **`user_profile`** - Basic profile information (bio, contact details, skills & interests)
- **`profile_questions`** - Dynamic profile completion questions
- **`profile_question_answers`** - User responses to profile questions
- **`career_objectives`** - Career path objectives with progress tracking
- **`learning_goals`** - Learning objectives with target dates
- **`employment_history`** - Work experience and job details
- **`certificates`** - Achievement badges and certifications

## 🚀 **API Endpoints**

### **Base URL:** `/profile`

All endpoints require authentication and `learner` role.

---

### **📋 Profile Questions & Answers**

#### **Get Profile Questions**
```http
GET /profile/questions
```
Returns all active profile questions for learners.

#### **Get User's Answers**
```http
GET /profile/questions/answers
```
Returns the current user's answers to profile questions.

#### **Answer a Question**
```http
POST /profile/questions/answer
```
```json
{
  "questionId": "uuid",
  "answerValue": "Beginner (0-2 years)",
  "answerMetadata": {}
}
```

#### **Update an Answer**
```http
PUT /profile/questions/answer/:answerId
```

---

### **👤 Basic Profile**

#### **Get Profile**
```http
GET /profile
```
Returns the current user's basic profile.

#### **Update Profile**
```http
PUT /profile
```
```json
{
  "bio": "A dedicated digital creator...",
  "linkedinUrl": "https://linkedin.com/in/username",
  "websiteUrl": "https://portfolio.com",
  "portfolioUrl": "https://portfolio.com",
  "phone": "(111) 1223-4567",
  "skillsAndInterests": ["Design System", "User-centered design"],
  "careerStage": "Interns"
}
```

---

### **🎯 Career Objectives**

#### **Get Career Objectives**
```http
GET /profile/career-objectives
```

#### **Create Career Objective**
```http
POST /profile/career-objectives
```
```json
{
  "title": "Learn Linux",
  "description": "Master Linux command line",
  "progressPercentage": 25,
  "sortOrder": 1
}
```

#### **Update Career Objective**
```http
PUT /profile/career-objectives/:objectiveId
```

#### **Delete Career Objective**
```http
DELETE /profile/career-objectives/:objectiveId
```

---

### **📚 Learning Goals**

#### **Get Learning Goals**
```http
GET /profile/learning-goals
```

#### **Create Learning Goal**
```http
POST /profile/learning-goals
```
```json
{
  "title": "Master Git & GitHub",
  "description": "Learn version control",
  "progressPercentage": 50,
  "targetDate": "2024-06-01",
  "sortOrder": 1
}
```

#### **Update Learning Goal**
```http
PUT /profile/learning-goals/:goalId
```

#### **Delete Learning Goal**
```http
DELETE /profile/learning-goals/:goalId
```

---

### **💼 Employment History**

#### **Get Employment History**
```http
GET /profile/employment-history
```

#### **Create Employment Entry**
```http
POST /profile/employment-history
```
```json
{
  "jobTitle": "UI/UX Designer",
  "companyName": "Product Hub",
  "employmentType": "Full Time",
  "workMode": "Remote",
  "startDate": "2023-01-01",
  "isCurrent": true,
  "location": "San Francisco, USA",
  "salary": 6500,
  "salaryCurrency": "USD"
}
```

#### **Update Employment Entry**
```http
PUT /profile/employment-history/:employmentId
```

#### **Delete Employment Entry**
```http
DELETE /profile/employment-history/:employmentId
```

---

### **🏆 Certificates**

#### **Get Certificates**
```http
GET /profile/certificates
```

#### **Create Certificate**
```http
POST /profile/certificates
```
```json
{
  "title": "Completion - Software Engineering",
  "description": "Software Engineering Certification",
  "issuer": "Nebula",
  "status": "verified",
  "issueDate": "2024-01-01",
  "metadata": "Powered by Nebula"
}
```

#### **Update Certificate**
```http
PUT /profile/certificates/:certificateId
```

#### **Delete Certificate**
```http
DELETE /profile/certificates/:certificateId
```

---

### **📊 Profile Completion**

#### **Get Completion Data**
```http
GET /profile/completion
```
Returns profile completion percentage and missing questions.

#### **Get Complete Profile**
```http
GET /profile/complete
```
Returns comprehensive profile summary including all sections.

---

## 🔐 **Authentication & Authorization**

- **JWT Authentication** required for all endpoints
- **Learner Role** required (`@Roles(Role.Learner)`)
- User ID extracted from JWT token (`req.user.userId`)

## 📝 **Profile Completion Questions**

The system automatically seeds these default questions:

1. **Experience Level** - Beginner, Intermediate, Advanced, Expert
2. **Education Level** - High School, Associate's, Bachelor's, Master's  
3. **Learning Preferences** - Visual, Auditory, Kinesthetic, Text-based

## 🎨 **Skills & Interests**

Stored as a single JSONB array in `skillsAndInterests` field:
```json
[
  "Design System",
  "User-centered design", 
  "Portfolio development",
  "Project management",
  "Communication",
  "Management",
  "Teamwork"
]
```

## 📈 **Career Stage Progression**

Available stages:
- Learner
- Interns  
- Junior Developer
- DevOps Engineer

## 🚀 **Getting Started**

1. **Run Migrations:**
   ```bash
   npm run migration:run
   ```

2. **Import ProfileModule** in your app.module.ts

3. **Use the API endpoints** with proper authentication

## 🔧 **Configuration**

The module automatically:
- Creates default profile questions
- Handles profile completion calculations
- Manages user data isolation
- Provides comprehensive error handling 