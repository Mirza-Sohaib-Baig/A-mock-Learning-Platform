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

// PostgreSQL installation path (adjust version number if different)
const POSTGRES_BIN_PATH = 'C:\\Program Files\\PostgreSQL\\17\\bin';
const PG_DUMP_PATH = path.join(POSTGRES_BIN_PATH, 'pg_dump.exe');

// Create database-dumps directory if it doesn't exist
const dumpsDir = path.join(__dirname, '..', 'database-dumps');
if (!fs.existsSync(dumpsDir)) {
  fs.mkdirSync(dumpsDir, { recursive: true });
}

// Generate timestamp for the dump file
const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const dumpFileName = `nebula_lms_full_dump_${timestamp}.sql`;
const dumpFilePath = path.join(dumpsDir, dumpFileName);

// Check if pg_dump exists
if (!fs.existsSync(PG_DUMP_PATH)) {
  console.error(`❌ pg_dump not found at: ${PG_DUMP_PATH}`);
  console.log('');
  console.log('Please check your PostgreSQL installation path and update the POSTGRES_BIN_PATH variable in this script.');
  console.log('Common PostgreSQL installation paths:');
  console.log('• C:\\Program Files\\PostgreSQL\\17\\bin');
  console.log('• C:\\Program Files\\PostgreSQL\\16\\bin');
  console.log('• C:\\Program Files\\PostgreSQL\\15\\bin');
  console.log('• C:\\Program Files\\PostgreSQL\\14\\bin');
  process.exit(1);
}

// Build pg_dump command for full dump (schema + data)
const pgDumpCommand = `"${PG_DUMP_PATH}" -h ${DB_CONFIG.host} -p ${DB_CONFIG.port} -U ${DB_CONFIG.user} -d ${DB_CONFIG.database} --verbose --no-owner --no-privileges > "${dumpFilePath}"`;

console.log('Starting full database dump (schema + data)...');
console.log(`Database: ${DB_CONFIG.database}`);
console.log(`pg_dump path: ${PG_DUMP_PATH}`);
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
  
  console.log('✅ Full database dump completed successfully!');
  console.log(`📁 Dump file saved to: ${dumpFilePath}`);
  console.log('');
  console.log('This dump includes:');
  console.log('• Database schema (tables, indexes, constraints)');
  console.log('• All data in tables');
  console.log('• Sequences and other database objects');
  console.log('');
  console.log('To restore this database dump, you can use:');
  console.log(`"${path.join(POSTGRES_BIN_PATH, 'psql.exe')}" -h ${DB_CONFIG.host} -p ${DB_CONFIG.port} -U ${DB_CONFIG.user} -d ${DB_CONFIG.database} < "${dumpFilePath}"`);
  console.log('');
  console.log('Or create a new database and restore:');
  console.log(`"${path.join(POSTGRES_BIN_PATH, 'createdb.exe')}" -h ${DB_CONFIG.host} -p ${DB_CONFIG.port} -U ${DB_CONFIG.user} new_database_name`);
  console.log(`"${path.join(POSTGRES_BIN_PATH, 'psql.exe')}" -h ${DB_CONFIG.host} -p ${DB_CONFIG.port} -U ${DB_CONFIG.user} -d new_database_name < "${dumpFilePath}"`);
});
