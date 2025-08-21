const { Client } = require('pg');
require('dotenv').config();

// Database configuration - use same pattern as main app
const config = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'nebula_lms',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
};

async function cleanupDuplicateTimeslots() {
  // Validate configuration
  if (!config.password) {
    console.error('❌ Error: DB_PASSWORD environment variable is not set');
    console.log('💡 Please check your .env file or set the environment variable');
    return;
  }

  console.log('🔧 Database Configuration:');
  console.log(`   Host: ${config.host}`);
  console.log(`   Port: ${config.port}`);
  console.log(`   Database: ${config.database}`);
  console.log(`   User: ${config.user}`);
  console.log(`   Password: ${config.password ? '***' : 'NOT SET'}`);
  console.log('');

  const client = new Client(config);
  
  try {
    console.log('🔌 Connecting to database...');
    await client.connect();
    console.log('✅ Connected to database');

    // Find duplicate timeslots
    console.log('🔍 Finding duplicate timeslots...');
    const duplicateQuery = `
      SELECT 
        "examId",
        date,
        "startTime",
        "endTime",
        COUNT(*) as count,
        array_agg("timeslotId") as timeslot_ids
      FROM "exam_timeslots"
      GROUP BY "examId", date, "startTime", "endTime"
      HAVING COUNT(*) > 1
      ORDER BY "examId", date, "startTime";
    `;

    const duplicateResult = await client.query(duplicateQuery);
    
    if (duplicateResult.rows.length === 0) {
      console.log('✅ No duplicate timeslots found');
      return;
    }

    console.log(`📊 Found ${duplicateResult.rows.length} groups of duplicate timeslots:`);
    
    let totalDeleted = 0;
    
    for (const duplicate of duplicateResult.rows) {
      const { examId, date, startTime, endTime, count, timeslot_ids } = duplicate;
      
      console.log(`\n📅 Exam: ${examId}`);
      console.log(`   Date: ${date}, Time: ${startTime}-${endTime}`);
      console.log(`   Duplicates: ${count} timeslots`);
      console.log(`   IDs: ${timeslot_ids.join(', ')}`);
      
      // Keep the first timeslot, delete the rest
      const timeslotsToDelete = timeslot_ids.slice(1);
      
      if (timeslotsToDelete.length > 0) {
        // Check if any of the timeslots to delete have bookings
        const bookingCheckQuery = `
          SELECT COUNT(*) as booking_count
          FROM "exam_bookings"
          WHERE "timeslotId" = ANY($1)
        `;
        
        const bookingResult = await client.query(bookingCheckQuery, [timeslotsToDelete]);
        const bookingCount = parseInt(bookingResult.rows[0].booking_count);
        
        if (bookingCount > 0) {
          console.log(`   ⚠️  WARNING: ${bookingCount} bookings found for timeslots to be deleted`);
          console.log(`   ⚠️  Skipping deletion for this group to preserve data integrity`);
          continue;
        }
        
        // Delete duplicate timeslots
        const deleteQuery = `
          DELETE FROM "exam_timeslots"
          WHERE "timeslotId" = ANY($1)
        `;
        
        const deleteResult = await client.query(deleteQuery, [timeslotsToDelete]);
        console.log(`   🗑️  Deleted ${deleteResult.rowCount} duplicate timeslots`);
        totalDeleted += deleteResult.rowCount;
      }
    }
    
    console.log(`\n🎉 Cleanup completed!`);
    console.log(`📊 Total duplicate timeslots deleted: ${totalDeleted}`);
    
    // Verify cleanup
    console.log('\n🔍 Verifying cleanup...');
    const verifyResult = await client.query(duplicateQuery);
    
    if (verifyResult.rows.length === 0) {
      console.log('✅ All duplicates have been successfully removed');
    } else {
      console.log(`⚠️  ${verifyResult.rows.length} groups of duplicates still exist`);
    }
    
  } catch (error) {
    console.error('❌ Error during cleanup:', error.message);
    console.error(error.stack);
  } finally {
    await client.end();
    console.log('🔌 Database connection closed');
  }
}

// Run the cleanup
if (require.main === module) {
  cleanupDuplicateTimeslots()
    .then(() => {
      console.log('🏁 Script execution completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Script execution failed:', error.message);
      process.exit(1);
    });
}

module.exports = { cleanupDuplicateTimeslots };
