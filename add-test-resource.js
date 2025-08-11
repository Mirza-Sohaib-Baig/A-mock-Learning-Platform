const { Client } = require('pg');

const client = new Client({
  host: 'localhost',
  port: 5432,
  database: 'stellar_lms',
  user: 'postgres',
  password: 'your_password', // Update this with your actual password
});

async function addTestResource() {
  try {
    await client.connect();
    console.log('✅ Connected to database');

    // First, let's check if we have any categories
    const categoriesResult = await client.query('SELECT * FROM categories LIMIT 1');
    let categoryId = null;
    
    if (categoriesResult.rows.length > 0) {
      categoryId = categoriesResult.rows[0].category_id;
      console.log('Using existing category:', categoryId);
    } else {
      // Create a test category
      const newCategory = await client.query(`
        INSERT INTO categories (category_id, name, description, type, is_active, created_at, updated_at)
        VALUES (uuid_generate_v4(), 'Test Category', 'Test category for resources', 'resource', true, NOW(), NOW())
        RETURNING category_id
      `);
      categoryId = newCategory.rows[0].category_id;
      console.log('Created new category:', categoryId);
    }

    // Check if we have any users
    const usersResult = await client.query('SELECT user_id FROM lms_user LIMIT 1');
    let userId = null;
    
    if (usersResult.rows.length > 0) {
      userId = usersResult.rows[0].user_id;
      console.log('Using existing user:', userId);
    } else {
      console.log('❌ No users found in database');
      return;
    }

    // Add a test resource
    const testResource = await client.query(`
      INSERT INTO resources (
        resource_id, title, content, format, category_id, uploaded_by, 
        is_active, download_count, view_count, created_at, updated_at
      )
      VALUES (
        uuid_generate_v4(), 
        'Test Resource for Learners', 
        'This is a test resource content for the learner resources module.',
        'article',
        $1,
        $2,
        true,
        0,
        0,
        NOW(),
        NOW()
      )
      RETURNING resource_id, title
    `, [categoryId, userId]);

    console.log('✅ Added test resource:', testResource.rows[0]);

    // Verify the resource was added
    const verifyResult = await client.query('SELECT COUNT(*) as count FROM resources');
    console.log(`Total resources in database: ${verifyResult.rows[0].count}`);

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.end();
  }
}

addTestResource(); 