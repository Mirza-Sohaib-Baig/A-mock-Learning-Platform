const axios = require('axios');

// Test configuration
const BASE_URL = 'http://localhost:3000';
const TEST_TOKEN = 'your_test_jwt_token_here'; // Replace with actual token

// Test data
const testRequest = {
  courseName: 'CS101 - Introduction to Computer Science',
  courseId: '550e8400-e29b-41d4-a716-446655440000',
  questionType: 'multiple_choice',
  difficulty: 'medium',
  category: 'programming',
  numberOfQuestions: 2
};

async function testAIHealth() {
  try {
    console.log('🔍 Testing AI Health Check...');
    
    const response = await axios.get(`${BASE_URL}/ai/health`, {
      headers: {
        'Authorization': `Bearer ${TEST_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Health Check Response:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ Health Check Failed:', error.response?.data || error.message);
    return null;
  }
}

async function testQuestionGeneration() {
  try {
    console.log('🔍 Testing Question Generation...');
    
    const response = await axios.post(`${BASE_URL}/ai/generate-questions`, testRequest, {
      headers: {
        'Authorization': `Bearer ${TEST_TOKEN}`,
        'Content-Type': 'application/json'
      },
      timeout: 35000 // 35 second timeout
    });
    
    console.log('✅ Question Generation Response:');
    console.log('Total Generated:', response.data.totalGenerated);
    console.log('Questions:', JSON.stringify(response.data.suggestions, null, 2));
    
    return response.data;
  } catch (error) {
    console.error('❌ Question Generation Failed:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Error:', error.message);
    }
    return null;
  }
}

async function testRateLimiting() {
  try {
    console.log('🔍 Testing Rate Limiting...');
    
    const promises = [];
    for (let i = 0; i < 12; i++) {
      promises.push(
        axios.post(`${BASE_URL}/ai/generate-questions`, testRequest, {
          headers: {
            'Authorization': `Bearer ${TEST_TOKEN}`,
            'Content-Type': 'application/json'
          }
        }).catch(error => ({ error: true, status: error.response?.status, data: error.response?.data }))
      );
    }
    
    const results = await Promise.all(promises);
    const successful = results.filter(r => !r.error).length;
    const rateLimited = results.filter(r => r.status === 429).length;
    
    console.log(`✅ Rate Limiting Test Results:`);
    console.log(`- Successful requests: ${successful}`);
    console.log(`- Rate limited requests: ${rateLimited}`);
    
    return { successful, rateLimited };
  } catch (error) {
    console.error('❌ Rate Limiting Test Failed:', error.message);
    return null;
  }
}

async function runTests() {
  console.log('🚀 Starting AI Module Tests...\n');
  
  // Test 1: Health Check
  const health = await testAIHealth();
  if (!health) {
    console.log('❌ Health check failed. Please check your server and token.\n');
    return;
  }
  
  console.log('\n' + '='.repeat(50) + '\n');
  
  // Test 2: Question Generation
  const questions = await testQuestionGeneration();
  if (!questions) {
    console.log('❌ Question generation failed. Please check your OpenAI API key.\n');
    return;
  }
  
  console.log('\n' + '='.repeat(50) + '\n');
  
  // Test 3: Rate Limiting (only if OpenAI is configured)
  if (health.openaiConfigured) {
    await testRateLimiting();
  }
  
  console.log('\n🎉 AI Module Tests Completed!');
}

// Run tests if this file is executed directly
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = {
  testAIHealth,
  testQuestionGeneration,
  testRateLimiting,
  runTests
}; 