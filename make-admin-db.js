const { Client } = require('pg');
require('dotenv').config();

// Database configuration - read from .env file
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'nebula_lms',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'your_password'
};

// Get email from command line argument
const ADMIN_EMAIL = process.argv[2];

if (!ADMIN_EMAIL) {
    console.error('❌ Error: Email parameter is required');
    console.log('Usage: node make-admin-db.js <email>');
    console.log('Example: node make-admin-db.js user@example.com');
    console.log('');
    console.log('Database configuration will be read from .env file:');
    console.log('- DB_HOST: Database host');
    console.log('- DB_PORT: Database port');
    console.log('- DB_NAME: Database name');
    console.log('- DB_USER: Database user');
    console.log('- DB_PASSWORD: Database password');
    process.exit(1);
}

// Validate database configuration
console.log('🔧 Database Configuration:');
console.log(`- Host: ${dbConfig.host}`);
console.log(`- Port: ${dbConfig.port}`);
console.log(`- Database: ${dbConfig.database}`);
console.log(`- User: ${dbConfig.user}`);
console.log(`- Password: ${dbConfig.password ? '***' : 'NOT SET'}`);
console.log('');

if (!dbConfig.password || dbConfig.password === 'your_password') {
    console.error('❌ Error: Database password not configured');
    console.log('Please set DB_PASSWORD in your .env file');
    process.exit(1);
}

async function makeUserAdminDirect(email) {
    const client = new Client(dbConfig);
    
    try {
        console.log(`👑 Making user with email "${email}" an admin (Direct Database)...\n`);
        
        await client.connect();
        console.log('✅ Connected to database');

        // Step 1: Check if user exists
        console.log('1. Checking if user exists...');
        const userCheck = await client.query(
            'SELECT user_id, email, first_name, last_name FROM lms_user WHERE email = $1',
            [email]
        );

        if (userCheck.rows.length === 0) {
            throw new Error(`User with email ${email} not found`);
        }

        const user = userCheck.rows[0];
        console.log(`✅ User found: ${user.first_name} ${user.last_name} (${user.user_id})`);

        // Step 2: Check current user roles
        console.log('\n2. Checking current user roles...');
        const currentRoles = await client.query(
            `SELECT r.name, r.description 
             FROM user_roles ur 
             JOIN role r ON ur.role_id = r.id 
             WHERE ur.user_id = $1`,
            [user.user_id]
        );

        if (currentRoles.rows.length > 0) {
            console.log('   Current roles:');
            currentRoles.rows.forEach(role => {
                console.log(`   - ${role.name}: ${role.description}`);
            });
        } else {
            console.log('   No roles assigned');
        }

        // Step 3: Check if admin role exists
        console.log('\n3. Checking if admin role exists...');
        const adminRoleCheck = await client.query(
            'SELECT id, name, description FROM role WHERE name = $1',
            ['admin']
        );

        let adminRoleId;
        if (adminRoleCheck.rows.length === 0) {
            // Create admin role
            console.log('   Admin role not found, creating it...');
            const createAdminRole = await client.query(
                `INSERT INTO role (id, name, description, status, "createdAt", "updatedAt")
                 VALUES (gen_random_uuid(), $1, $2, $3, NOW(), NOW())
                 RETURNING id, name, description`,
                ['admin', 'System Administrator', true]
            );
            adminRoleId = createAdminRole.rows[0].id;
            console.log(`   ✅ Admin role created: ${createAdminRole.rows[0].name} (${adminRoleId})`);
        } else {
            adminRoleId = adminRoleCheck.rows[0].id;
            console.log(`   ✅ Admin role found: ${adminRoleCheck.rows[0].name} (${adminRoleId})`);
        }

        // Step 4: Check if user already has admin role
        console.log('\n4. Checking if user already has admin role...');
        const existingAdminRole = await client.query(
            'SELECT * FROM user_roles WHERE user_id = $1 AND role_id = $2',
            [user.user_id, adminRoleId]
        );

        if (existingAdminRole.rows.length > 0) {
            console.log('✅ User already has admin role!');
            console.log('\n📝 Summary:');
            console.log(`- User: ${user.first_name} ${user.last_name} (${user.email})`);
            console.log(`- User ID: ${user.user_id}`);
            console.log(`- Admin role: admin (${adminRoleId})`);
            console.log(`- Status: Already an admin`);
            return;
        }

        // Step 5: Assign admin role to user
        console.log('\n5. Assigning admin role to user...');
        await client.query(
            'INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)',
            [user.user_id, adminRoleId]
        );
        console.log('✅ Admin role assigned successfully!');

        // Step 6: Verify the assignment
        console.log('\n6. Verifying role assignment...');
        const verifyRoles = await client.query(
            `SELECT r.name, r.description 
             FROM user_roles ur 
             JOIN role r ON ur.role_id = r.id 
             WHERE ur.user_id = $1`,
            [user.user_id]
        );

        console.log('   Current user roles:');
        verifyRoles.rows.forEach(role => {
            console.log(`   - ${role.name}: ${role.description}`);
        });

        const hasAdminRole = verifyRoles.rows.some(role => role.name === 'admin');
        if (hasAdminRole) {
            console.log('✅ Verification successful - user now has admin role!');
        } else {
            console.log('❌ Verification failed - user does not have admin role');
        }

        // Summary
        console.log('\n🎉 Success! User is now an admin');
        console.log('\n📝 Summary:');
        console.log(`- User: ${user.first_name} ${user.last_name} (${user.email})`);
        console.log(`- User ID: ${user.user_id}`);
        console.log(`- Admin role: admin (${adminRoleId})`);
        console.log(`- Total roles: ${verifyRoles.rows.length}`);
        
        console.log('\n⚠️  Important:');
        console.log('- The user needs to login again to get a new JWT token with updated roles');
        console.log('- The new token will include the admin role in the roles array');
        console.log('- Use the new token for admin operations');

    } catch (error) {
        console.error('\n❌ Error making user admin:', error.message);
        
        if (error.message.includes('User with email')) {
            console.log('\n💡 Possible solutions:');
            console.log('1. Check if the email address is correct');
            console.log('2. Make sure the user exists in the database');
            console.log('3. Verify the database connection settings');
        }

        if (error.message.includes('connection')) {
            console.log('\n💡 Database connection issues:');
            console.log('1. Check if PostgreSQL is running');
            console.log('2. Verify database credentials in the script');
            console.log('3. Make sure the database exists');
        }

        process.exit(1);
    } finally {
        await client.end();
        console.log('\n🔌 Database connection closed');
    }
}

// Run the script
makeUserAdminDirect(ADMIN_EMAIL); 