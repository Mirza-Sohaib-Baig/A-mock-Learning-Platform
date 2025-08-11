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

const TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6InNvaGFpYnphaWRpMkBnbWFpbC5jb20iLCJzdWIiOiJjYjcwNTg1ZS0xMTI2LTRmNGItODNlMy1mN2FhZTlmNDMzYmMiLCJ1c2VybmFtZSI6InNvaGFpYl9pYnJhaGltMiIsInJvbGVzIjpbImxlYXJuZXIiXSwiaWF0IjoxNzU0NjU5MjgyLCJleHAiOjE3NTQ2NjY0ODJ9.8LwKYXpXm1h-e7jHRnjAnIlmn3CZclak3bSSIvg--3c';

const headers = {
  'Authorization': `Bearer ${TOKEN}`,
  'Content-Type': 'application/json',
};

async function testCategories() {
  console.log('🔍 Testing Categories Endpoint...\n');

  try {
    console.log('Testing GET /api/learner/resources/categories...');
    const response = await makeRequest('http://localhost:3000/api/learner/resources/categories', {
      method: 'GET',
      headers,
    });

    console.log('Status:', response.status);
    if (response.ok) {
      console.log('✅ Categories endpoint working!');
      console.log(`   Found ${response.data.data?.length || 0} categories`);
      console.log('\nCategories:');
      response.data.data?.forEach((category, index) => {
        console.log(`   ${index + 1}. ${category.name} (${category.categoryId}) - ${category.description}`);
        console.log(`      Color: ${category.color}, Icon: ${category.icon}, Sort Order: ${category.sortOrder}`);
      });
    } else {
      console.log('❌ Categories endpoint failed:', response.status, response.statusText);
      console.log('Response:', JSON.stringify(response.data, null, 2));
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
  }
}

testCategories(); 