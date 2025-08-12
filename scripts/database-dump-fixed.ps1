# Database Dump Script for Windows PowerShell (Fixed Version)
# This script creates a complete database dump including schema and data
# Uses full path to pg_dump since it's not in system PATH

# Database configuration
$DB_HOST = "localhost"
$DB_PORT = "5432"
$DB_USER = "postgres"
$DB_PASSWORD = "7lh7u1DR17!dMiD8"
$DB_NAME = "nebula_lms"

# PostgreSQL installation path (adjust version number if different)
$POSTGRES_BIN_PATH = "C:\Program Files\PostgreSQL\17\bin"
$PG_DUMP_PATH = Join-Path $POSTGRES_BIN_PATH "pg_dump.exe"

# Create database-dumps directory if it doesn't exist
$dumpsDir = Join-Path $PSScriptRoot "..\database-dumps"
if (!(Test-Path $dumpsDir)) {
    New-Item -ItemType Directory -Path $dumpsDir -Force
}

# Check if pg_dump exists
if (!(Test-Path $PG_DUMP_PATH)) {
    Write-Host "❌ pg_dump not found at: $PG_DUMP_PATH" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please check your PostgreSQL installation path and update the POSTGRES_BIN_PATH variable in this script." -ForegroundColor Yellow
    Write-Host "Common PostgreSQL installation paths:" -ForegroundColor Cyan
    Write-Host "• C:\Program Files\PostgreSQL\17\bin" -ForegroundColor White
    Write-Host "• C:\Program Files\PostgreSQL\16\bin" -ForegroundColor White
    Write-Host "• C:\Program Files\PostgreSQL\15\bin" -ForegroundColor White
    Write-Host "• C:\Program Files\PostgreSQL\14\bin" -ForegroundColor White
    exit 1
}

# Generate timestamp for the dump file
$timestamp = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"
$dumpFileName = "nebula_lms_full_dump_$timestamp.sql"
$dumpFilePath = Join-Path $dumpsDir $dumpFileName

Write-Host "Starting full database dump (schema + data)..." -ForegroundColor Green
Write-Host "Database: $DB_NAME" -ForegroundColor Yellow
Write-Host "pg_dump path: $PG_DUMP_PATH" -ForegroundColor Yellow
Write-Host "Output file: $dumpFilePath" -ForegroundColor Yellow
Write-Host ""

# Set environment variable for pg_dump
$env:PGPASSWORD = $DB_PASSWORD

# Build pg_dump command for full dump (schema + data)
$pgDumpCommand = "& `"$PG_DUMP_PATH`" -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME --verbose --no-owner --no-privileges"

try {
    # Execute pg_dump and redirect output to file
    Invoke-Expression "$pgDumpCommand > `"$dumpFilePath`" 2>&1"
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Full database dump completed successfully!" -ForegroundColor Green
        Write-Host "📁 Dump file saved to: $dumpFilePath" -ForegroundColor Green
        Write-Host ""
        Write-Host "This dump includes:" -ForegroundColor Cyan
        Write-Host "• Database schema (tables, indexes, constraints)" -ForegroundColor White
        Write-Host "• All data in tables" -ForegroundColor White
        Write-Host "• Sequences and other database objects" -ForegroundColor White
        Write-Host ""
        Write-Host "To restore this database dump, you can use:" -ForegroundColor Yellow
        $psqlPath = Join-Path $POSTGRES_BIN_PATH "psql.exe"
        Write-Host "& `"$psqlPath`" -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME < `"$dumpFilePath`"" -ForegroundColor White
        Write-Host ""
        Write-Host "Or create a new database and restore:" -ForegroundColor Yellow
        $createdbPath = Join-Path $POSTGRES_BIN_PATH "createdb.exe"
        Write-Host "& `"$createdbPath`" -h $DB_HOST -p $DB_PORT -U $DB_USER new_database_name" -ForegroundColor White
        Write-Host "& `"$psqlPath`" -h $DB_HOST -p $DB_PORT -U $DB_USER -d new_database_name < `"$dumpFilePath`"" -ForegroundColor White
    } else {
        Write-Host "❌ Database dump failed with exit code: $LASTEXITCODE" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ Error during database dump: $_" -ForegroundColor Red
} finally {
    # Clear the password from environment
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}
