const { Client } = require('pg');

const client = new Client({
  host: 'localhost',
  port: 5432,
  database: 'stellar_lms',
  user: 'postgres',
  password: 'postgres',
});

async function debugDatabase() {
  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Check if resources table exists and has data
    console.log('\n📊 Checking resources table...');
    const resourcesResult = await client.query('SELECT COUNT(*) as count FROM resources');
    console.log(`Resources count: ${resourcesResult.rows[0].count}`);

    if (resourcesResult.rows[0].count > 0) {
      const sampleResource = await client.query('SELECT * FROM resources LIMIT 1');
      console.log('Sample resource:', sampleResource.rows[0]);
    }

    // Check if categories table exists and has data
    console.log('\n📊 Checking categories table...');
    const categoriesResult = await client.query('SELECT COUNT(*) as count FROM categories');
    console.log(`Categories count: ${categoriesResult.rows[0].count}`);

    // Check if users table exists and has data
    console.log('\n📊 Checking users table...');
    const usersResult = await client.query('SELECT COUNT(*) as count FROM lms_user');
    console.log(`Users count: ${usersResult.rows[0].count}`);

    // Check if courses table exists and has data
    console.log('\n📊 Checking courses table...');
    const coursesResult = await client.query('SELECT COUNT(*) as count FROM courses');
    console.log(`Courses count: ${coursesResult.rows[0].count}`);

    // Check if user_resource_interactions table exists
    console.log('\n📊 Checking user_resource_interactions table...');
    const interactionsResult = await client.query('SELECT COUNT(*) as count FROM user_resource_interactions');
    console.log(`User resource interactions count: ${interactionsResult.rows[0].count}`);

  } catch (error) {
    console.error('❌ Database error:', error.message);
  } finally {
    await client.end();
  }
}

debugDatabase(); 