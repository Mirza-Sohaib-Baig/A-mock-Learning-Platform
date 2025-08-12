const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');

// Database configuration
const DB_CONFIG = {
  host: 'localhost',
  port: 5432,
  user: 'postgres',
  password: '7lh7u1DR17!dMiD8',
  database: 'nebula_lms'
};

// Create scripts directory if it doesn't exist
const scriptsDir = path.join(__dirname);
if (!fs.existsSync(scriptsDir)) {
  fs.mkdirSync(scriptsDir, { recursive: true });
}

// Generate timestamp for the dump file
const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const dumpFileName = `nebula_lms_dump_${timestamp}.sql`;
const dumpFilePath = path.join(__dirname, '..', 'database-dumps', dumpFileName);

// Create database-dumps directory if it doesn't exist
const dumpsDir = path.join(__dirname, '..', 'database-dumps');
if (!fs.existsSync(dumpsDir)) {
  fs.mkdirSync(dumpsDir, { recursive: true });
}

// Build pg_dump command
const pgDumpCommand = `pg_dump -h ${DB_CONFIG.host} -p ${DB_CONFIG.port} -U ${DB_CONFIG.user} -d ${DB_CONFIG.database} --data-only --column-inserts --verbose > "${dumpFilePath}"`;

console.log('Starting database dump...');
console.log(`Database: ${DB_CONFIG.database}`);
console.log(`Output file: ${dumpFilePath}`);
console.log('');

// Set PGPASSWORD environment variable for the command
const env = { ...process.env, PGPASSWORD: DB_CONFIG.password };

exec(pgDumpCommand, { env }, (error, stdout, stderr) => {
  if (error) {
    console.error('Error during database dump:', error);
    return;
  }
  
  if (stderr) {
    console.log('pg_dump output:', stderr);
  }
  
  console.log('✅ Database dump completed successfully!');
  console.log(`📁 Dump file saved to: ${dumpFilePath}`);
  console.log('');
  console.log('To restore this database dump, you can use:');
  console.log(`psql -h ${DB_CONFIG.host} -p ${DB_CONFIG.port} -U ${DB_CONFIG.user} -d ${DB_CONFIG.database} < "${dumpFilePath}"`);
  console.log('');
  console.log('Or create a new database and restore:');
  console.log(`createdb -h ${DB_CONFIG.host} -p ${DB_CONFIG.port} -U ${DB_CONFIG.user} new_database_name`);
  console.log(`psql -h ${DB_CONFIG.host} -p ${DB_CONFIG.port} -U ${DB_CONFIG.user} -d new_database_name < "${dumpFilePath}"`);
});
