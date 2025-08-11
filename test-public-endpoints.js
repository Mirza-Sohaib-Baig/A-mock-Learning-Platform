const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function testPublicEndpoints() {
  console.log('🔍 Testing Public Endpoints...\n');

  // Test 1: App health endpoint (should be public)
  console.log('1️⃣ Testing app health endpoint...');
  try {
    const healthResponse = await axios.get(`${BASE_URL}/api/health`);
    console.log('✅ App health endpoint works:', healthResponse.status);
    console.log('Response:', healthResponse.data);
  } catch (error) {
    console.log('❌ App health endpoint failed:', error.response?.status, error.response?.data || error.message);
  }

  // Test 2: AI health endpoint (should be public)
  console.log('\n2️⃣ Testing AI health endpoint...');
  try {
    const aiHealthResponse = await axios.get(`${BASE_URL}/api/ai/health`);
    console.log('✅ AI health endpoint works:', aiHealthResponse.status);
    console.log('Response:', aiHealthResponse.data);
  } catch (error) {
    console.log('❌ AI health endpoint failed:', error.response?.status, error.response?.data || error.message);
  }

  // Test 3: Root endpoint (should be public)
  console.log('\n3️⃣ Testing root endpoint...');
  try {
    const rootResponse = await axios.get(`${BASE_URL}/api`);
    console.log('✅ Root endpoint works:', rootResponse.status);
    console.log('Response:', rootResponse.data);
  } catch (error) {
    console.log('❌ Root endpoint failed:', error.response?.status, error.response?.data || error.message);
  }

  // Test 4: Protected endpoint (should return 401)
  console.log('\n4️⃣ Testing protected endpoint (should return 401)...');
  try {
    const protectedResponse = await axios.get(`${BASE_URL}/api/users`);
    console.log('❌ Protected endpoint should have failed, but got:', protectedResponse.status);
  } catch (error) {
    if (error.response?.status === 401) {
      console.log('✅ Protected endpoint correctly returned 401');
    } else {
      console.log('❌ Unexpected response from protected endpoint:', error.response?.status, error.response?.data || error.message);
    }
  }
}

testPublicEndpoints().catch(console.error); 