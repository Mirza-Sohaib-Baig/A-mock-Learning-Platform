const axios = require('axios');

// Configuration
const BASE_URL = 'http://localhost:3000/api';
const ADMIN_EMAIL = process.argv[2]; // Get email from command line argument

if (!ADMIN_EMAIL) {
    console.error('❌ Error: Email parameter is required');
    console.log('Usage: node make-admin.js <email>');
    console.log('Example: node make-admin.js user@example.com');
    process.exit(1);
}

async function makeUserAdmin(email) {
    console.log(`👑 Making user with email "${email}" an admin...\n`);

    try {
        // Step 1: Find the user by email
        console.log('1. Finding user by email...');
        const userResponse = await axios.get(`${BASE_URL}/users/by-email/${encodeURIComponent(email)}`);
        const user = userResponse.data;
        console.log(`✅ User found: ${user.firstName} ${user.lastName} (${user.userId})`);
        console.log(`   Current roles: ${user.roles?.map(r => r.name).join(', ') || 'None'}`);

        // Step 2: Get all available roles to find admin role
        console.log('\n2. Getting available roles...');
        const rolesResponse = await axios.get(`${BASE_URL}/roles`);
        const roles = rolesResponse.data.items || rolesResponse.data;
        
        // Find admin role
        let adminRole = roles.find(role => role.name.toLowerCase() === 'admin');
        
        if (!adminRole) {
            console.log('   Admin role not found, creating it...');
            
            // Create admin role
            const createAdminRoleResponse = await axios.post(`${BASE_URL}/roles`, {
                name: 'admin',
                description: 'System Administrator',
                permissionIds: [] // You can add specific permission IDs here if needed
            });
            adminRole = createAdminRoleResponse.data;
            console.log(`   ✅ Admin role created with ID: ${adminRole.id}`);
        } else {
            console.log(`   ✅ Admin role found with ID: ${adminRole.id}`);
        }

        // Step 3: Check if user already has admin role
        const hasAdminRole = user.roles?.some(role => role.name.toLowerCase() === 'admin');
        if (hasAdminRole) {
            console.log('\n✅ User already has admin role!');
            console.log('\n📝 Summary:');
            console.log(`- User: ${user.firstName} ${user.lastName} (${user.email})`);
            console.log(`- User ID: ${user.userId}`);
            console.log(`- Admin role: ${adminRole.name} (${adminRole.id})`);
            console.log(`- Status: Already an admin`);
            return;
        }

        // Step 4: Assign admin role to user
        console.log('\n3. Assigning admin role to user...');
        const assignRoleResponse = await axios.post(`${BASE_URL}/users/${user.userId}/roles`, {
            roleIds: [adminRole.id]
        });
        
        const updatedUser = assignRoleResponse.data;
        console.log('✅ Admin role assigned successfully!');

        // Step 5: Verify the assignment
        console.log('\n4. Verifying role assignment...');
        const verifyResponse = await axios.get(`${BASE_URL}/users/by-email/${encodeURIComponent(email)}`);
        const verifiedUser = verifyResponse.data;
        
        const hasAdminRoleNow = verifiedUser.roles?.some(role => role.name.toLowerCase() === 'admin');
        if (hasAdminRoleNow) {
            console.log('✅ Verification successful - user now has admin role!');
        } else {
            console.log('❌ Verification failed - user does not have admin role');
        }

        // Summary
        console.log('\n🎉 Success! User is now an admin');
        console.log('\n📝 Summary:');
        console.log(`- User: ${user.firstName} ${user.lastName} (${user.email})`);
        console.log(`- User ID: ${user.userId}`);
        console.log(`- Admin role: ${adminRole.name} (${adminRole.id})`);
        console.log(`- Previous roles: ${user.roles?.map(r => r.name).join(', ') || 'None'}`);
        console.log(`- Current roles: ${verifiedUser.roles?.map(r => r.name).join(', ')}`);
        
        console.log('\n⚠️  Important:');
        console.log('- The user needs to login again to get a new JWT token with updated roles');
        console.log('- The new token will include the admin role in the roles array');
        console.log('- Use the new token for admin operations');

    } catch (error) {
        console.error('\n❌ Error making user admin:', {
            status: error.response?.status,
            statusText: error.response?.statusText,
            data: error.response?.data,
            message: error.message
        });

        if (error.response?.status === 404) {
            console.log('\n💡 Possible solutions:');
            console.log('1. Check if the email address is correct');
            console.log('2. Make sure the user exists in the database');
            console.log('3. Verify the API endpoints are accessible');
        }

        if (error.response?.status === 403) {
            console.log('\n💡 Possible solutions:');
            console.log('1. The API guards might be enabled - they need to be temporarily disabled');
            console.log('2. Check if you have the required permissions');
            console.log('3. Try using the direct database script instead');
        }

        process.exit(1);
    }
}

// Run the script
makeUserAdmin(ADMIN_EMAIL); 