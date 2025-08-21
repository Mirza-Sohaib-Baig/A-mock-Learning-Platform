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

# Database Cleanup Scripts

## Cleanup Duplicate Timeslots

This script removes duplicate timeslots from the database to maintain data integrity.

### What it does:
- Finds timeslots with identical `examId`, `date`, `startTime`, and `endTime`
- Keeps the first occurrence and deletes duplicates
- Checks for existing bookings before deletion (preserves data integrity)
- Provides detailed logging of the cleanup process

### Usage:

#### Option 1: Using npm script
```bash
npm run cleanup:duplicates
```

#### Option 2: Direct execution
```bash
node scripts/cleanup-duplicate-timeslots.js
```

#### Option 3: With custom database configuration
```bash
DB_HOST=localhost DB_PORT=5432 DB_NAME=stellar_lms DB_USER=postgres DB_PASSWORD=your_password node scripts/cleanup-duplicate-timeslots.js
```

### Environment Variables:
- `DB_HOST`: Database host (default: localhost)
- `DB_PORT`: Database port (default: 5432)
- `DB_NAME`: Database name (default: stellar_lms)
- `DB_USER`: Database user (default: postgres)
- `DB_PASSWORD`: Database password (default: password)

### Safety Features:
- ✅ Only deletes timeslots without existing bookings
- ✅ Preserves the first occurrence of each duplicate
- ✅ Provides detailed logging and verification
- ✅ Transaction-safe operations

### Example Output:
```
🔌 Connecting to database...
✅ Connected to database
🔍 Finding duplicate timeslots...
📊 Found 3 groups of duplicate timeslots:

📅 Exam: f4b72bee-8c5b-4450-a476-0bc0e5e46f19
   Date: 2025-08-22, Time: 08:00-08:30
   Duplicates: 2 timeslots
   IDs: 63041d20-8e9e-457a-a0ca-b3d2936984e0, 2b4eb597-c233-4788-b210-1c8b39e25a76
   🗑️  Deleted 1 duplicate timeslots

🎉 Cleanup completed!
📊 Total duplicate timeslots deleted: 1
🔍 Verifying cleanup...
✅ All duplicates have been successfully removed
🏁 Script execution completed
```

### When to run:
- After bulk timeslot generation operations
- When you notice duplicate timeslots in the admin panel
- As part of regular database maintenance
- Before major data migrations

### Note:
This script is safe to run multiple times. It will only delete actual duplicates and will skip any timeslots that have existing bookings.
