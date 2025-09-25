// Test script to verify the duplicate key constraint fix
const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
const TEST_USER_ID = 'test-user-123';
const TEST_COURSE_ID = 'eff4d998-d38e-4733-858f-f74e0db13f47';
const TEST_LESSON_SLUG = 'lesson-v7aofvlsy';

// Mock JWT token (replace with actual token for testing)
const AUTH_TOKEN = 'your-jwt-token-here';

async function testDuplicateFix() {
  console.log('Testing duplicate key constraint fix...');
  
  const testData = {
    courseId: TEST_COURSE_ID,
    scoId: 'sco_lesson-v7aofvlsy_quiz_module-j6qguou5d/lesson-v7aofvlsy/quiz-1.json',
    lessonSlug: TEST_LESSON_SLUG,
    lessonMode: 'normal',
    credit: 'credit',
    completionStatus: 'incomplete',
    progressMeasure: 0.1
  };

  try {
    // First request
    console.log('Making first request...');
    const response1 = await axios.post(
      `${BASE_URL}/api/scorm-progress/sessions/initialize`,
      testData,
      {
        headers: {
          'Authorization': `Bearer ${AUTH_TOKEN}`,
          'Content-Type': 'application/json'
        }
      }
    );
    console.log('✅ First request successful:', response1.status);

    // Second request (should not cause duplicate key error)
    console.log('Making second request...');
    const response2 = await axios.post(
      `${BASE_URL}/api/scorm-progress/sessions/initialize`,
      testData,
      {
        headers: {
          'Authorization': `Bearer ${AUTH_TOKEN}`,
          'Content-Type': 'application/json'
        }
      }
    );
    console.log('✅ Second request successful:', response2.status);

    console.log('🎉 Duplicate key constraint fix is working!');
    
  } catch (error) {
    if (error.response) {
      console.error('❌ Error:', error.response.status, error.response.data);
    } else {
      console.error('❌ Network error:', error.message);
    }
  }
}

// Run the test
testDuplicateFix();
