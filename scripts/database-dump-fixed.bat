@echo off
REM Database Dump Script for Windows (Fixed Version)
REM This script creates a complete database dump including schema and data
REM Uses full path to pg_dump since it's not in system PATH

REM Database configuration
set DB_HOST=localhost
set DB_PORT=5432
set DB_USER=postgres
set DB_PASSWORD=7lh7u1DR17!dMiD8
set DB_NAME=nebula_lms

REM PostgreSQL installation path (adjust version number if different)
set POSTGRES_BIN_PATH=C:\Program Files\PostgreSQL\17\bin
set PG_DUMP_PATH=%POSTGRES_BIN_PATH%\pg_dump.exe

REM Create database-dumps directory if it doesn't exist
if not exist "database-dumps" mkdir database-dumps

REM Check if pg_dump exists
if not exist "%PG_DUMP_PATH%" (
    echo ❌ pg_dump not found at: %PG_DUMP_PATH%
    echo.
    echo Please check your PostgreSQL installation path and update the POSTGRES_BIN_PATH variable in this script.
    echo Common PostgreSQL installation paths:
    echo • C:\Program Files\PostgreSQL\17\bin
    echo • C:\Program Files\PostgreSQL\16\bin
    echo • C:\Program Files\PostgreSQL\15\bin
    echo • C:\Program Files\PostgreSQL\14\bin
    pause
    exit /b 1
)

REM Generate timestamp for the dump file
for /f "tokens=2 delims==" %%a in ('wmic OS Get localdatetime /value') do set "dt=%%a"
set "YY=%dt:~2,2%" & set "YYYY=%dt:~0,4%" & set "MM=%dt:~4,2%" & set "DD=%dt:~6,2%"
set "HH=%dt:~8,2%" & set "Min=%dt:~10,2%" & set "Sec=%dt:~12,2%"
set "timestamp=%YYYY%-%MM%-%DD%_%HH%-%Min%-%Sec%"

set dumpFileName=nebula_lms_full_dump_%timestamp%.sql
set dumpFilePath=database-dumps\%dumpFileName%

echo Starting full database dump (schema + data)...
echo Database: %DB_NAME%
echo pg_dump path: %PG_DUMP_PATH%
echo Output file: %dumpFilePath%
echo.

REM Set environment variable for pg_dump
set PGPASSWORD=%DB_PASSWORD%

REM Execute pg_dump for full dump (schema + data)
"%PG_DUMP_PATH%" -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% --verbose --no-owner --no-privileges > "%dumpFilePath%"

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
    echo "%POSTGRES_BIN_PATH%\psql.exe" -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% ^< "%dumpFilePath%"
    echo.
    echo Or create a new database and restore:
    echo "%POSTGRES_BIN_PATH%\createdb.exe" -h %DB_HOST% -p %DB_PORT% -U %DB_USER% new_database_name
    echo "%POSTGRES_BIN_PATH%\psql.exe" -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d new_database_name ^< "%dumpFilePath%"
) else (
    echo ❌ Database dump failed with error level: %ERRORLEVEL%
)

REM Clear the password from environment
set PGPASSWORD=

pause
