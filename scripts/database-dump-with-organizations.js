const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'nebula_lms',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
};

async function generateDatabaseDump() {
  const client = new Client(dbConfig);
  
  try {
    console.log('🔌 Connecting to database...');
    await client.connect();
    console.log('✅ Connected to database');

    // Get current timestamp for filename
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `nebula_lms_with_organizations_${timestamp}.sql`;
    const filepath = path.join(__dirname, '..', 'database-dumps', filename);

    console.log('📝 Generating database dump...');
    
    let dump = `-- Database dump created on ${new Date().toISOString()}\n`;
    dump += `-- Database: ${dbConfig.database}\n`;
    dump += `-- Includes B2B Organization tables\n\n`;

    // Get all tables
    const tablesQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
      ORDER BY table_name;
    `;
    
    const tablesResult = await client.query(tablesQuery);
    const tables = tablesResult.rows.map(row => row.table_name);

    console.log(`📋 Found ${tables.length} tables to dump`);

    // Dump each table
    for (const tableName of tables) {
      console.log(`📄 Dumping table: ${tableName}`);
      
      // Get table structure
      const structureQuery = `
        SELECT 
          column_name,
          data_type,
          character_maximum_length,
          is_nullable,
          column_default,
          character_set_name
        FROM information_schema.columns 
        WHERE table_name = $1 
        AND table_schema = 'public'
        ORDER BY ordinal_position;
      `;
      
      const structureResult = await client.query(structureQuery, [tableName]);
      
      if (structureResult.rows.length === 0) {
        console.log(`⚠️  No columns found for table: ${tableName}`);
        continue;
      }

      // Create table statement
      dump += `\n-- Table: ${tableName}\n`;
      dump += `CREATE TABLE IF NOT EXISTS "${tableName}" (\n`;
      
      const columns = structureResult.rows.map(col => {
        let columnDef = `  "${col.column_name}" ${col.data_type}`;
        
        if (col.character_maximum_length) {
          columnDef += `(${col.character_maximum_length})`;
        }
        
        if (col.is_nullable === 'NO') {
          columnDef += ' NOT NULL';
        }
        
        if (col.column_default) {
          columnDef += ` DEFAULT ${col.column_default}`;
        }
        
        return columnDef;
      });
      
      dump += columns.join(',\n');
      dump += '\n);\n';

      // Get primary key constraints
      const pkQuery = `
        SELECT kcu.column_name
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu 
          ON tc.constraint_name = kcu.constraint_name
        WHERE tc.table_name = $1 
        AND tc.constraint_type = 'PRIMARY KEY'
        ORDER BY kcu.ordinal_position;
      `;
      
      const pkResult = await client.query(pkQuery, [tableName]);
      if (pkResult.rows.length > 0) {
        const pkColumns = pkResult.rows.map(row => `"${row.column_name}"`).join(', ');
        dump += `\nALTER TABLE "${tableName}" ADD PRIMARY KEY (${pkColumns});\n`;
      }

      // Get foreign key constraints
      const fkQuery = `
        SELECT 
          tc.constraint_name,
          kcu.column_name,
          ccu.table_name AS foreign_table_name,
          ccu.column_name AS foreign_column_name
        FROM information_schema.table_constraints AS tc 
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
        WHERE tc.constraint_type = 'FOREIGN KEY' 
        AND tc.table_name = $1;
      `;
      
      const fkResult = await client.query(fkQuery, [tableName]);
      for (const fk of fkResult.rows) {
        dump += `\nALTER TABLE "${tableName}" ADD CONSTRAINT "${fk.constraint_name}" FOREIGN KEY ("${fk.column_name}") REFERENCES "${fk.foreign_table_name}" ("${fk.foreign_column_name}");\n`;
      }

      // Get unique constraints
      const uniqueQuery = `
        SELECT 
          tc.constraint_name,
          kcu.column_name
        FROM information_schema.table_constraints AS tc 
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
        WHERE tc.constraint_type = 'UNIQUE' 
        AND tc.table_name = $1;
      `;
      
      const uniqueResult = await client.query(uniqueQuery, [tableName]);
      for (const unique of uniqueResult.rows) {
        dump += `\nALTER TABLE "${tableName}" ADD CONSTRAINT "${unique.constraint_name}" UNIQUE ("${unique.column_name}");\n`;
      }

      // Get indexes
      const indexQuery = `
        SELECT 
          indexname,
          indexdef
        FROM pg_indexes 
        WHERE tablename = $1 
        AND schemaname = 'public';
      `;
      
      const indexResult = await client.query(indexQuery, [tableName]);
      for (const index of indexResult.rows) {
        if (!index.indexdef.includes('PRIMARY KEY') && !index.indexdef.includes('UNIQUE')) {
          dump += `\n${index.indexdef};\n`;
        }
      }

      // Get table data
      const dataQuery = `SELECT * FROM "${tableName}" ORDER BY 1;`;
      const dataResult = await client.query(dataQuery);
      
      if (dataResult.rows.length > 0) {
        dump += `\n-- Data for table: ${tableName}\n`;
        
        for (const row of dataResult.rows) {
          const columns = Object.keys(row);
          const values = columns.map(col => {
            const value = row[col];
            if (value === null) return 'NULL';
            if (typeof value === 'string') return `'${value.replace(/'/g, "''")}'`;
            if (value instanceof Date) return `'${value.toISOString()}'`;
            return value;
          });
          
          const columnsStr = columns.map(col => `"${col}"`).join(', ');
          const valuesStr = values.join(', ');
          
          dump += `INSERT INTO "${tableName}" (${columnsStr}) VALUES (${valuesStr});\n`;
        }
      } else {
        dump += `\n-- No data for table: ${tableName}\n`;
      }
      
      dump += '\n';
    }

    // Write dump to file
    fs.writeFileSync(filepath, dump, 'utf8');
    
    console.log(`✅ Database dump created successfully!`);
    console.log(`📁 File: ${filepath}`);
    console.log(`📊 Tables dumped: ${tables.length}`);
    
    // Show file size
    const stats = fs.statSync(filepath);
    const fileSizeInMB = (stats.size / (1024 * 1024)).toFixed(2);
    console.log(`📏 File size: ${fileSizeInMB} MB`);

  } catch (error) {
    console.error('❌ Error generating database dump:', error);
    throw error;
  } finally {
    await client.end();
    console.log('🔌 Database connection closed');
  }
}

// Run the script
if (require.main === module) {
  generateDatabaseDump()
    .then(() => {
      console.log('🎉 Database dump generation completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Database dump generation failed:', error);
      process.exit(1);
    });
}

module.exports = { generateDatabaseDump };

