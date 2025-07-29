const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';
let authToken = null;

async function testAuthFlow() {
    console.log('🔍 Testing Authentication Flow...\n');

    try {
        // Step 1: Login
        console.log('1. Attempting login...');
        const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
            email: 'admin@example.com', // Replace with actual test user
            password: 'password123'     // Replace with actual test password
        });

        authToken = loginResponse.data.access_token;
        console.log('✅ Login successful');
        console.log('Token:', authToken.substring(0, 50) + '...\n');

        // Step 2: Test whoami endpoint
        console.log('2. Testing /auth/whoami endpoint...');
        const whoamiResponse = await axios.get(`${BASE_URL}/auth/whoami`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        console.log('✅ Whoami successful:', whoamiResponse.data);

        // Step 3: Test token debug endpoint
        console.log('\n3. Testing /auth/debug/token endpoint...');
        const debugResponse = await axios.get(`${BASE_URL}/auth/debug/token`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        console.log('✅ Token debug successful:', debugResponse.data);

        // Step 4: Test exam publishing (simulate the problematic flow)
        console.log('\n4. Testing exam publishing flow...');
        
        // First, get available exams
        const examsResponse = await axios.get(`${BASE_URL}/exams`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            },
            params: {
                page: 1,
                limit: 5
            }
        });
        console.log('✅ Exams list successful');

        // Step 5: Test whoami again after exam operations
        console.log('\n5. Testing /auth/whoami after exam operations...');
        const whoamiAfterResponse = await axios.get(`${BASE_URL}/auth/whoami`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        console.log('✅ Whoami after exam operations successful:', whoamiAfterResponse.data);

        console.log('\n🎉 All authentication tests passed!');

    } catch (error) {
        console.error('❌ Authentication test failed:', {
            status: error.response?.status,
            statusText: error.response?.statusText,
            data: error.response?.data,
            message: error.message
        });

        if (error.response?.status === 401) {
            console.log('\n🔍 401 Unauthorized detected - this might be the logout issue!');
            console.log('Check the following:');
            console.log('1. JWT token expiration configuration');
            console.log('2. Token validation in JWT strategy');
            console.log('3. Database connection during exam publishing');
        }
    }
}

// Run the test
testAuthFlow(); 