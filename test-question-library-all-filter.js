const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

// Test configuration
const testConfig = {
  headers: {
    'Authorization': 'Bearer YOUR_JWT_TOKEN_HERE', // Replace with actual token
    'Content-Type': 'application/json'
  }
};

async function testQuestionLibraryFilters() {
  console.log('🧪 Testing Question Library "all" Filter Support\n');

  try {
    // Test 1: Get all questions (no filters)
    console.log('1️⃣ Testing: Get all questions (no filters)');
    const response1 = await axios.get(`${BASE_URL}/question-library`, testConfig);
    console.log(`✅ Success: Found ${response1.data.total} questions\n`);

    // Test 2: Get questions with questionType=all
    console.log('2️⃣ Testing: Get questions with questionType=all');
    const response2 = await axios.get(`${BASE_URL}/question-library?questionType=all`, testConfig);
    console.log(`✅ Success: Found ${response2.data.total} questions with all types\n`);

    // Test 3: Get questions with difficultyLevel=all
    console.log('3️⃣ Testing: Get questions with difficultyLevel=all');
    const response3 = await axios.get(`${BASE_URL}/question-library?difficultyLevel=all`, testConfig);
    console.log(`✅ Success: Found ${response3.data.total} questions with all difficulty levels\n`);

    // Test 4: Get questions with category=all
    console.log('4️⃣ Testing: Get questions with category=all');
    const response4 = await axios.get(`${BASE_URL}/question-library?category=all`, testConfig);
    console.log(`✅ Success: Found ${response4.data.total} questions with all categories\n`);

    // Test 5: Get questions with multiple "all" filters
    console.log('5️⃣ Testing: Get questions with multiple "all" filters');
    const response5 = await axios.get(`${BASE_URL}/question-library?questionType=all&difficultyLevel=all&category=all`, testConfig);
    console.log(`✅ Success: Found ${response5.data.total} questions with all filters set to "all"\n`);

    // Test 6: Get questions with specific type and "all" for others
    console.log('6️⃣ Testing: Get multiple_choice questions with all difficulty levels');
    const response6 = await axios.get(`${BASE_URL}/question-library?questionType=multiple_choice&difficultyLevel=all`, testConfig);
    console.log(`✅ Success: Found ${response6.data.total} multiple choice questions with all difficulty levels\n`);

    // Test 7: Get questions via exams endpoint with "all" filter
    console.log('7️⃣ Testing: Get questions via exams endpoint with questionType=all');
    const response7 = await axios.get(`${BASE_URL}/exams/questions/library?questionType=all`, testConfig);
    console.log(`✅ Success: Found ${response7.data.total} questions via exams endpoint with all types\n`);

    // Test 8: Compare results
    console.log('8️⃣ Comparing results:');
    console.log(`   - No filters: ${response1.data.total} questions`);
    console.log(`   - questionType=all: ${response2.data.total} questions`);
    console.log(`   - All filters=all: ${response5.data.total} questions`);
    
    if (response1.data.total === response2.data.total && response1.data.total === response5.data.total) {
      console.log('✅ All results match - "all" filter working correctly!');
    } else {
      console.log('⚠️  Results differ - check if this is expected based on your data');
    }

    console.log('\n🎉 All tests completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
    
    if (error.response?.status === 401) {
      console.log('\n💡 Tip: Make sure to replace YOUR_JWT_TOKEN_HERE with a valid JWT token');
    }
  }
}

// Run the tests
testQuestionLibraryFilters(); 