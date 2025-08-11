// Use built-in fetch for Node.js 18+ or fallback to https module
let fetch;
try {
  fetch = globalThis.fetch;
} catch (e) {
  const https = require('https');
  const http = require('http');
  
  fetch = (url, options = {}) => {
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
          resolve({
            ok: res.statusCode >= 200 && res.statusCode < 300,
            status: res.statusCode,
            statusText: res.statusMessage,
            json: () => Promise.resolve(JSON.parse(data)),
            text: () => Promise.resolve(data),
          });
        });
      });
      
      req.on('error', reject);
      if (options.body) {
        req.write(options.body);
      }
      req.end();
    });
  };
}

const BASE_URL = 'http://localhost:3000/api/learner/resources';
const TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6InNvaGFpYnphaWRpMkBnbWFpbC5jb20iLCJzdWIiOiJjYjcwNTg1ZS0xMTI2LTRmNGItODNlMy1mN2FhZTlmNDMzYmMiLCJ1c2VybmFtZSI6InNvaGFpYl9pYnJhaGltMiIsInJvbGVzIjpbImxlYXJuZXIiXSwiaWF0IjoxNzU0NjU5MjgyLCJleHAiOjE3NTQ2NjY0ODJ9.8LwKYXpXm1h-e7jHRnjAnIlmn3CZclak3bSSIvg--3c';

const headers = {
  'Authorization': `Bearer ${TOKEN}`,
  'Content-Type': 'application/json',
};

async function testEndpoints() {
  console.log('🧪 Testing Learner Resources Endpoints...\n');

  try {
    // Test 1: Get all resources with sorting
    console.log('1️⃣ Testing GET /api/learner/resources with sorting...');
    const resourcesResponse = await fetch(`${BASE_URL}?page=1&limit=12&sortBy=createdAt&sortOrder=desc`, {
      method: 'GET',
      headers,
    });

    if (resourcesResponse.ok) {
      const data = await resourcesResponse.json();
      console.log('✅ Resources endpoint working!');
      console.log(`   Found ${data.data?.items?.length || 0} resources`);
    } else {
      console.log('❌ Resources endpoint failed:', resourcesResponse.status, resourcesResponse.statusText);
    }

    // Test 2: Get favorites
    console.log('\n2️⃣ Testing GET /api/learner/resources/favorites...');
    const favoritesResponse = await fetch(`${BASE_URL}/favorites?page=1&limit=12`, {
      method: 'GET',
      headers,
    });

    if (favoritesResponse.ok) {
      const data = await favoritesResponse.json();
      console.log('✅ Favorites endpoint working!');
      console.log(`   Found ${data.data?.items?.length || 0} favorite resources`);
    } else {
      console.log('❌ Favorites endpoint failed:', favoritesResponse.status, favoritesResponse.statusText);
    }

    // Test 3: Get formats
    console.log('\n3️⃣ Testing GET /api/learner/resources/formats...');
    const formatsResponse = await fetch(`${BASE_URL}/formats`, {
      method: 'GET',
      headers,
    });

    if (formatsResponse.ok) {
      const data = await formatsResponse.json();
      console.log('✅ Formats endpoint working!');
      console.log(`   Found ${data.data?.length || 0} formats`);
    } else {
      console.log('❌ Formats endpoint failed:', formatsResponse.status, formatsResponse.statusText);
    }

    // Test 4: Get categories
    console.log('\n4️⃣ Testing GET /api/learner/resources/categories...');
    const categoriesResponse = await fetch(`${BASE_URL}/categories`, {
      method: 'GET',
      headers,
    });

    if (categoriesResponse.ok) {
      const data = await categoriesResponse.json();
      console.log('✅ Categories endpoint working!');
      console.log(`   Found ${data.data?.length || 0} categories`);
    } else {
      console.log('❌ Categories endpoint failed:', categoriesResponse.status, categoriesResponse.statusText);
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
  }
}

// Run the tests
testEndpoints(); 