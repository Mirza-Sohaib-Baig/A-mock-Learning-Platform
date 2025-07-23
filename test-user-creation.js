require('dotenv').config();

async function testUserCreation() {
    const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6InNvaGFpYjFAZXhhbXBsZS5jb20iLCJzdWIiOiJjMmRhMTUzZS05NWUwLTQyMzItYmU4Yy1lZjMxMTQ4MjJmOGYiLCJ1c2VybmFtZSI6InNvaGFpYjEyMzQiLCJpYXQiOjE3NTMxODc3NDUsImV4cCI6MTc1MzE5NDk0NX0.v1xqiyDHu3Vaddnq61N83aljea0RYhTMI0uh1aovquI';
    
    const userData = {
        fullName: "Test User Email",
        email: "test-email-" + Date.now() + "@example.com",
        roleId: "fecda10a-d72e-4d3a-b51f-4f1a05c31d61",
        assignedTier: "basic"
    };

    console.log('🧪 Testing user creation with email...');
    console.log('📧 Email:', userData.email);

    try {
        const response = await fetch('http://localhost:3000/api/users/admin', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userData)
        });

        const result = await response.json();
        
        console.log('📊 Response Status:', response.status);
        console.log('📊 Response:', JSON.stringify(result, null, 2));
        
        if (response.ok) {
            console.log('✅ User created successfully!');
            console.log('🔑 Generated password:', result.data.password);
            console.log('📧 Check your email for credentials');
        } else {
            console.log('❌ User creation failed');
        }
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

testUserCreation(); 