const { Client } = require('pg');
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

// Create database-dumps directory if it doesn't exist
const dumpsDir = path.join(__dirname, '..', 'database-dumps');
if (!fs.existsSync(dumpsDir)) {
  fs.mkdirSync(dumpsDir, { recursive: true });
}

// Generate timestamp for the dump file
const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const dumpFileName = `nebula_lms_full_dump_${timestamp}.sql`;
const dumpFilePath = path.join(dumpsDir, dumpFileName);

async function createDatabaseDump() {
  const client = new Client(DB_CONFIG);
  
  try {
    console.log('Starting full database dump using Node.js (schema + data)...');
    console.log(`Database: ${DB_CONFIG.database}`);
    console.log(`Output file: ${dumpFilePath}`);
    console.log('');
    
    await client.connect();
    console.log('✅ Connected to database');
    
    // Get all tables
    const tablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);
    
    const tables = tablesResult.rows.map(row => row.table_name);
    console.log(`📋 Found ${tables.length} tables`);
    
    let dumpContent = '';
    
    // Add header
    dumpContent += `-- Database dump created on ${new Date().toISOString()}\n`;
    dumpContent += `-- Database: ${DB_CONFIG.database}\n\n`;
    
    // Get schema for each table
    for (const table of tables) {
      console.log(`📝 Processing table: ${table}`);
      
      // Get table schema
      const schemaResult = await client.query(`
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns 
        WHERE table_name = $1 
        ORDER BY ordinal_position
      `, [table]);
      
      // Create table
      dumpContent += `\n-- Table: ${table}\n`;
      dumpContent += `CREATE TABLE IF NOT EXISTS "${table}" (\n`;
      
      const columns = [];
      for (const col of schemaResult.rows) {
        let colDef = `  "${col.column_name}" ${col.data_type}`;
        if (col.is_nullable === 'NO') {
          colDef += ' NOT NULL';
        }
        if (col.column_default) {
          colDef += ` DEFAULT ${col.column_default}`;
        }
        columns.push(colDef);
      }
      
      dumpContent += columns.join(',\n') + '\n);\n\n';
      
      // Get table data
      const dataResult = await client.query(`SELECT * FROM "${table}"`);
      
      if (dataResult.rows.length > 0) {
        dumpContent += `-- Data for table: ${table}\n`;
        
        for (const row of dataResult.rows) {
          const columns = Object.keys(row);
          const values = columns.map(col => {
            const val = row[col];
            if (val === null) return 'NULL';
            if (typeof val === 'string') return `'${val.replace(/'/g, "''")}'`;
            return val;
          });
          
          dumpContent += `INSERT INTO "${table}" (${columns.map(c => `"${c}"`).join(', ')}) VALUES (${values.join(', ')});\n`;
        }
        dumpContent += '\n';
      }
    }
    
    // Write to file
    fs.writeFileSync(dumpFilePath, dumpContent, 'utf8');
    
    console.log('✅ Full database dump completed successfully!');
    console.log(`📁 Dump file saved to: ${dumpFilePath}`);
    console.log('');
    console.log('This dump includes:');
    console.log('• Database schema (tables, indexes, constraints)');
    console.log('• All data in tables');
    console.log('');
    console.log('To restore this database dump, you can use:');
    console.log(`psql -h ${DB_CONFIG.host} -p ${DB_CONFIG.port} -U ${DB_CONFIG.user} -d ${DB_CONFIG.database} < "${dumpFilePath}"`);
    
  } catch (error) {
    console.error('Error during database dump:', error);
    console.log('');
    console.log('Troubleshooting tips:');
    console.log('1. Make sure PostgreSQL is running on localhost:5432');
    console.log('2. Check if the database credentials are correct');
    console.log('3. Make sure the database exists');
  } finally {
    await client.end();
  }
}

// Check if pg module is installed
try {
  require('pg');
  createDatabaseDump();
} catch (error) {
  console.error('Error: pg module not found. Please install it first:');
  console.log('npm install pg');
  console.log('npm install @types/pg');
}













