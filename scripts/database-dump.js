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

// Generate dump file name in the requested format
const dumpFileName = 'dump-nebula_lms.dump';
const dumpFilePath = path.join(__dirname, '..', 'database-dumps', dumpFileName);

// Create database-dumps directory if it doesn't exist
const dumpsDir = path.join(__dirname, '..', 'database-dumps');
if (!fs.existsSync(dumpsDir)) {
  fs.mkdirSync(dumpsDir, { recursive: true });
}

// Build pg_dump command for custom format dump
// Try to find PostgreSQL installation path
const possiblePaths = [
  'C:\\Program Files\\PostgreSQL\\15\\bin\\pg_dump.exe',
  'C:\\Program Files\\PostgreSQL\\14\\bin\\pg_dump.exe',
  'C:\\Program Files\\PostgreSQL\\13\\bin\\pg_dump.exe',
  'C:\\Program Files\\PostgreSQL\\12\\bin\\pg_dump.exe',
  'C:\\Program Files\\PostgreSQL\\11\\bin\\pg_dump.exe',
  'pg_dump' // fallback to PATH
];

let pgDumpPath = 'pg_dump';
for (const path of possiblePaths) {
  if (fs.existsSync(path)) {
    pgDumpPath = path;
    break;
  }
}

const pgDumpCommand = `"${pgDumpPath}" -h ${DB_CONFIG.host} -p ${DB_CONFIG.port} -U ${DB_CONFIG.user} -d ${DB_CONFIG.database} --format=custom --verbose --file="${dumpFilePath}"`;

console.log('Starting database dump...');
console.log(`Database: ${DB_CONFIG.database}`);
console.log(`Output file: ${dumpFilePath}`);
console.log(`Using pg_dump from: ${pgDumpPath}`);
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
  console.log(`pg_restore -h ${DB_CONFIG.host} -p ${DB_CONFIG.port} -U ${DB_CONFIG.user} -d ${DB_CONFIG.database} --verbose "${dumpFilePath}"`);
  console.log('');
  console.log('Or create a new database and restore:');
  console.log(`createdb -h ${DB_CONFIG.host} -p ${DB_CONFIG.port} -U ${DB_CONFIG.user} new_database_name`);
  console.log(`pg_restore -h ${DB_CONFIG.host} -p ${DB_CONFIG.port} -U ${DB_CONFIG.user} -d new_database_name --verbose "${dumpFilePath}"`);
});
