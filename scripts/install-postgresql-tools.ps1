# PostgreSQL Command Line Tools Installer for Windows
# This script helps install pg_dump and other PostgreSQL CLI tools

Write-Host "PostgreSQL Command Line Tools Installer" -ForegroundColor Green
Write-Host "=====================================" -ForegroundColor Green
Write-Host ""

# Check if Chocolatey is installed
$chocoInstalled = Get-Command choco -ErrorAction SilentlyContinue

if ($chocoInstalled) {
    Write-Host "Chocolatey detected! Installing PostgreSQL tools..." -ForegroundColor Yellow
    choco install postgresql --params '/Password:postgres' -y
    Write-Host "✅ PostgreSQL tools installed via Chocolatey" -ForegroundColor Green
} else {
    Write-Host "Chocolatey not found. Here are your options:" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Option 1: Install Chocolatey first (recommended)" -ForegroundColor Cyan
    Write-Host "   Run this command in PowerShell as Administrator:" -ForegroundColor White
    Write-Host "   Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Option 2: Manual download from PostgreSQL website" -ForegroundColor Cyan
    Write-Host "   1. Go to: https://www.postgresql.org/download/windows/" -ForegroundColor White
    Write-Host "   2. Download the 'Command Line Tools' package" -ForegroundColor White
    Write-Host "   3. Extract to C:\Program Files\PostgreSQL\bin" -ForegroundColor White
    Write-Host "   4. Add C:\Program Files\PostgreSQL\bin to your PATH environment variable" -ForegroundColor White
    Write-Host ""
    Write-Host "Option 3: Use Docker (if you have Docker installed)" -ForegroundColor Cyan
    Write-Host "   This will be handled by the database-dump-docker.js script" -ForegroundColor White
}

Write-Host ""
Write-Host "After installation, restart your terminal and try running:" -ForegroundColor Green
Write-Host "   node scripts/database-dump-full.js" -ForegroundColor White
Write-Host ""
Write-Host "To verify installation, run:" -ForegroundColor Green
Write-Host "   pg_dump --version" -ForegroundColor White

