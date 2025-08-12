@echo off
REM Database Dump Script for Windows
REM This script creates a complete database dump including schema and data

REM Database configuration
set DB_HOST=localhost
set DB_PORT=5432
set DB_USER=postgres
set DB_PASSWORD=7lh7u1DR17!dMiD8
set DB_NAME=nebula_lms

REM Create database-dumps directory if it doesn't exist
if not exist "database-dumps" mkdir database-dumps

REM Generate timestamp for the dump file
for /f "tokens=2 delims==" %%a in ('wmic OS Get localdatetime /value') do set "dt=%%a"
set "YY=%dt:~2,2%" & set "YYYY=%dt:~0,4%" & set "MM=%dt:~4,2%" & set "DD=%dt:~6,2%"
set "HH=%dt:~8,2%" & set "Min=%dt:~10,2%" & set "Sec=%dt:~12,2%"
set "timestamp=%YYYY%-%MM%-%DD%_%HH%-%Min%-%Sec%"

set dumpFileName=nebula_lms_full_dump_%timestamp%.sql
set dumpFilePath=database-dumps\%dumpFileName%

echo Starting full database dump (schema + data)...
echo Database: %DB_NAME%
echo Output file: %dumpFilePath%
echo.

REM Set environment variable for pg_dump
set PGPASSWORD=%DB_PASSWORD%

REM Execute pg_dump for full dump (schema + data)
pg_dump -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% --verbose --no-owner --no-privileges > "%dumpFilePath%"

if %ERRORLEVEL% EQU 0 (
    echo ✅ Full database dump completed successfully!
    echo 📁 Dump file saved to: %dumpFilePath%
    echo.
    echo This dump includes:
    echo • Database schema (tables, indexes, constraints)
    echo • All data in tables
    echo • Sequences and other database objects
    echo.
    echo To restore this database dump, you can use:
    echo psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% ^< "%dumpFilePath%"
    echo.
    echo Or create a new database and restore:
    echo createdb -h %DB_HOST% -p %DB_PORT% -U %DB_USER% new_database_name
    echo psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d new_database_name ^< "%dumpFilePath%"
) else (
    echo ❌ Database dump failed with error level: %ERRORLEVEL%
)

REM Clear the password from environment
set PGPASSWORD=

pause
