# Database Dump Scripts

This directory contains scripts to create database dumps of your PostgreSQL database `nebula_lms`.

## Available Scripts

### 1. `database-dump.js` - Node.js Script (Data Only)
Creates a dump with only the data (INSERT statements) from your tables.

**Usage:**
```bash
node scripts/database-dump.js
```

### 2. `database-dump-full.js` - Node.js Script (Schema + Data)
Creates a complete dump including database schema, tables, indexes, constraints, and all data.

**Usage:**
```bash
node scripts/database-dump-full.js
```

### 3. `database-dump.ps1` - PowerShell Script (Windows)
PowerShell version for Windows users. Creates a complete dump with schema and data.

**Usage:**
```powershell
.\scripts\database-dump.ps1
```

### 4. `database-dump.bat` - Batch File (Windows)
Simple batch file for Windows users. Double-click to run or execute from command prompt.

**Usage:**
```cmd
scripts\database-dump.bat
```

## Prerequisites

1. **PostgreSQL Client Tools**: Make sure `pg_dump` and `psql` are installed and accessible from your PATH
2. **Database Access**: Ensure your database credentials are correct
3. **Node.js**: Required for the JavaScript scripts

## What Gets Dumped

The full dump includes:
- Database schema (tables, indexes, constraints)
- All data in tables
- Sequences and other database objects
- No owner or privilege information (for portability)

## Output

All dumps are saved to the `database-dumps/` directory with timestamps:
- `nebula_lms_full_dump_YYYY-MM-DD_HH-MM-SS.sql`

## Restoring the Database

### Restore to existing database:
```bash
psql -h localhost -p 5432 -U postgres -d nebula_lms < "path/to/dump_file.sql"
```

### Restore to new database:
```bash
# Create new database
createdb -h localhost -p 5432 -U postgres new_database_name

# Restore from dump
psql -h localhost -p 5432 -U postgres -d new_database_name < "path/to/dump_file.sql"
```

## Security Note

⚠️ **Important**: The database password is hardcoded in these scripts for convenience. In production environments, consider:
- Using environment variables
- Storing credentials securely
- Using connection strings
- Implementing proper access controls

## Troubleshooting

### Common Issues:

1. **"pg_dump: command not found"**
   - Install PostgreSQL client tools
   - Add PostgreSQL bin directory to your PATH

2. **"Permission denied"**
   - Check database user permissions
   - Verify database exists and is accessible

3. **"Connection refused"**
   - Ensure PostgreSQL service is running
   - Check host and port settings
   - Verify firewall settings

### Getting Help:
- Check PostgreSQL logs for detailed error messages
- Verify database connection with `psql` command
- Ensure all environment variables are set correctly
