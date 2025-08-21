# Database Dump Script for Windows PowerShell
# This script creates a complete database dump including schema and data

# Database configuration
$DB_HOST = "localhost"
$DB_PORT = "5432"
$DB_USER = "postgres"
$DB_PASSWORD = "7lh7u1DR17!dMiD8"
$DB_NAME = "nebula_lms"

# Create database-dumps directory if it doesn't exist
$dumpsDir = Join-Path $PSScriptRoot "..\database-dumps"
if (!(Test-Path $dumpsDir)) {
    New-Item -ItemType Directory -Path $dumpsDir -Force
}

# Generate dump file name in the requested format
$dumpFileName = "dump-nebula_lms.dump"
$dumpFilePath = Join-Path $dumpsDir $dumpFileName

Write-Host "Starting custom format database dump (schema + data)..." -ForegroundColor Green
Write-Host "Database: $DB_NAME" -ForegroundColor Yellow
Write-Host "Output file: $dumpFilePath" -ForegroundColor Yellow
Write-Host ""

# Set environment variable for pg_dump
$env:PGPASSWORD = $DB_PASSWORD

# Try to find PostgreSQL installation path
$possiblePaths = @(
    "C:\Program Files\PostgreSQL\15\bin\pg_dump.exe",
    "C:\Program Files\PostgreSQL\14\bin\pg_dump.exe",
    "C:\Program Files\PostgreSQL\13\bin\pg_dump.exe",
    "C:\Program Files\PostgreSQL\12\bin\pg_dump.exe",
    "C:\Program Files\PostgreSQL\11\bin\pg_dump.exe"
)

$pgDumpPath = "pg_dump" # fallback to PATH
foreach ($path in $possiblePaths) {
    if (Test-Path $path) {
        $pgDumpPath = $path
        break
    }
}

Write-Host "Using pg_dump from: $pgDumpPath" -ForegroundColor Cyan

# Build pg_dump command for custom format dump
$pgDumpCommand = "`"$pgDumpPath`" -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME --format=custom --verbose --file=`"$dumpFilePath`""

try {
    # Execute pg_dump command
    & cmd /c "$pgDumpCommand"
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Custom format database dump completed successfully!" -ForegroundColor Green
        Write-Host "📁 Dump file saved to: $dumpFilePath" -ForegroundColor Green
        Write-Host ""
        Write-Host "This custom format dump includes:" -ForegroundColor Cyan
        Write-Host "• Database schema (tables, indexes, constraints)" -ForegroundColor White
        Write-Host "• All data in tables" -ForegroundColor White
        Write-Host "• Sequences and other database objects" -ForegroundColor White
        Write-Host "• Compressed format for smaller file size" -ForegroundColor White
        Write-Host ""
        Write-Host "To restore this database dump, you can use:" -ForegroundColor Yellow
        Write-Host "pg_restore -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME --verbose `"$dumpFilePath`"" -ForegroundColor White
        Write-Host ""
        Write-Host "Or create a new database and restore:" -ForegroundColor Yellow
        Write-Host "createdb -h $DB_HOST -p $DB_PORT -U $DB_USER new_database_name" -ForegroundColor White
        Write-Host "pg_restore -h $DB_HOST -p $DB_PORT -U $DB_USER -d new_database_name --verbose `"$dumpFilePath`"" -ForegroundColor White
    } else {
        Write-Host "❌ Database dump failed with exit code: $LASTEXITCODE" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ Error during database dump: $_" -ForegroundColor Red
} finally {
    # Clear the password from environment
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}
