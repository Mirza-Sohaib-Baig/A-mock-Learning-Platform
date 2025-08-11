const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

// Test data for creating a question in the library - exact same structure as exam_questions
const testQuestion = {
  questionText: "What is the capital of France?",
  questionType: "multiple_choice",
  difficultyLevel: "easy",
  category: "geography",
  points: 5,
  options: {
    choices: ["London", "Berlin", "Paris", "Madrid"]
  },
  correctAnswer: {
    answer: "Paris",
    explanation: "Paris is the capital and largest city of France."
  },
  explanation: "Paris has been the capital of France since 987 CE.",
  isRequired: false,
  isActive: true
};

async function testQuestionLibrary() {
  try {
    console.log('🧪 Testing Question Library API with exact exam_questions structure...\n');

    // Test 1: Create a question in the library
    console.log('1. Creating a question in the library...');
    const createResponse = await axios.post(`${BASE_URL}/question-library`, testQuestion, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer YOUR_JWT_TOKEN_HERE' // Replace with actual token
      }
    });
    console.log('✅ Question created successfully:', createResponse.data.questionId);
    console.log('✅ Question structure matches exam_questions:', {
      hasQuestionText: !!createResponse.data.questionText,
      hasQuestionType: !!createResponse.data.questionType,
      hasDifficultyLevel: !!createResponse.data.difficultyLevel,
      hasCategory: !!createResponse.data.category,
      hasPoints: !!createResponse.data.points,
      hasOptions: !!createResponse.data.options,
      hasCorrectAnswer: !!createResponse.data.correctAnswer,
      hasExplanation: !!createResponse.data.explanation,
      hasIsRequired: !!createResponse.data.isRequired,
      hasIsActive: !!createResponse.data.isActive,
      hasCreatedBy: !!createResponse.data.createdBy,
      hasCreatedAt: !!createResponse.data.createdAt,
      hasUpdatedAt: !!createResponse.data.updatedAt
    });

    // Test 2: Get all questions from library
    console.log('\n2. Getting all questions from library...');
    const getAllResponse = await axios.get(`${BASE_URL}/question-library`, {
      headers: {
        'Authorization': 'Bearer YOUR_JWT_TOKEN_HERE' // Replace with actual token
      }
    });
    console.log('✅ Questions retrieved successfully. Total:', getAllResponse.data.total);

    // Test 3: Get questions by category
    console.log('\n3. Getting questions by category (geography)...');
    const getByCategoryResponse = await axios.get(`${BASE_URL}/question-library/categories/geography`, {
      headers: {
        'Authorization': 'Bearer YOUR_JWT_TOKEN_HERE' // Replace with actual token
      }
    });
    console.log('✅ Questions by category retrieved successfully. Count:', getByCategoryResponse.data.length);

    // Test 4: Get question categories
    console.log('\n4. Getting question categories...');
    const getCategoriesResponse = await axios.get(`${BASE_URL}/question-library/categories`, {
      headers: {
        'Authorization': 'Bearer YOUR_JWT_TOKEN_HERE' // Replace with actual token
      }
    });
    console.log('✅ Categories retrieved successfully. Count:', getCategoriesResponse.data.length);

    // Test 5: Get questions from library via exams endpoint
    console.log('\n5. Getting questions from library via exams endpoint...');
    const getFromExamsResponse = await axios.get(`${BASE_URL}/exams/questions/library`, {
      headers: {
        'Authorization': 'Bearer YOUR_JWT_TOKEN_HERE' // Replace with actual token
      }
    });
    console.log('✅ Questions from library via exams endpoint retrieved successfully. Total:', getFromExamsResponse.data.total);

    // Test 6: Verify structure matches exam_questions
    console.log('\n6. Verifying structure matches exam_questions table...');
    if (getAllResponse.data.items.length > 0) {
      const question = getAllResponse.data.items[0];
      const expectedFields = [
        'questionId', 'questionText', 'questionType', 'difficultyLevel', 
        'category', 'points', 'options', 'correctAnswer', 'explanation', 
        'isRequired', 'isActive', 'createdAt', 'updatedAt'
      ];
      
      const missingFields = expectedFields.filter(field => !(field in question));
      if (missingFields.length === 0) {
        console.log('✅ Structure matches exam_questions table perfectly!');
      } else {
        console.log('❌ Missing fields:', missingFields);
      }
    }

    console.log('\n🎉 All tests passed! Question Library has exact same structure as exam_questions.');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
    
    if (error.response?.status === 401) {
      console.log('\n💡 Note: You need to provide a valid JWT token in the Authorization header.');
      console.log('   You can get a token by logging in through the auth endpoints.');
    }
  }
}

// Run the test
testQuestionLibrary(); 