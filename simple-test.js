const https = require('https');
const http = require('http');

function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const client = urlObj.protocol === 'https:' ? https : http;
    
    const req = client.request(url, {
      method: options.method || 'GET',
      headers: options.headers || {},
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve({
            ok: res.statusCode >= 200 && res.statusCode < 300,
            status: res.statusCode,
            statusText: res.statusMessage,
            data: jsonData,
          });
        } catch (e) {
          resolve({
            ok: res.statusCode >= 200 && res.statusCode < 300,
            status: res.statusCode,
            statusText: res.statusMessage,
            data: data,
          });
        }
      });
    });
    
    req.on('error', reject);
    if (options.body) {
      req.write(options.body);
    }
    req.end();
  });
}

const TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6InNvaGFpYnphaWRpMkBnbWFpbC5jb20iLCJzdWIiOiJjYjcwNTg1ZS0xMTI2LTRmNGItODNlMy1mN2FhZTlmNDMzYmMiLCJ1c2VybmFtZSI6InNvaGFpYl9pYnJhaGltMiIsInJvbGVzIjpbImxlYXJuZXIiXSwiaWF0IjoxNzU0NjU3ODc3LCJleHAiOjE3NTQ2NjUwNzd9.BC4VdgIBhRENDd6xjayEkXOBXVend93nHV6JwcQyiZI';

const headers = {
  'Authorization': `Bearer ${TOKEN}`,
  'Content-Type': 'application/json',
};

async function testSimple() {
  console.log('🔍 Testing simple endpoints...\n');

  try {
    // Test 1: Simple resources endpoint without parameters
    console.log('1️⃣ Testing GET /api/learner/resources (simple)...');
    const response1 = await makeRequest('http://localhost:3000/api/learner/resources', {
      method: 'GET',
      headers,
    });

    console.log('Status:', response1.status);
    console.log('Response:', JSON.stringify(response1.data, null, 2));

    // Test 2: Formats endpoint
    console.log('\n2️⃣ Testing GET /api/learner/resources/formats...');
    const response2 = await makeRequest('http://localhost:3000/api/learner/resources/formats', {
      method: 'GET',
      headers,
    });

    console.log('Status:', response2.status);
    console.log('Response:', JSON.stringify(response2.data, null, 2));

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
  }
}

testSimple(); 