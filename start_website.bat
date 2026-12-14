@echo off
setlocal
title MediCare EHR - Health Checkup Record Management System

set "MYSQL_BIN=%LOCALAPPDATA%\MySQL84\PFiles64\MySQL\MySQL Server 8.4\bin"
set "MYSQL_DATA=%LOCALAPPDATA%\MySQL84\data"
set "PHP_EXE=%LOCALAPPDATA%\Microsoft\WinGet\Packages\PHP.PHP.8.3_Microsoft.Winget.Source_8wekyb3d8bbwe\php.exe"
set "APP_DIR=%~dp0"

echo Starting MySQL 8.4 if not already running...
tasklist /FI "IMAGENAME eq mysqld.exe" 2>NUL | find /I "mysqld.exe" >NUL
if errorlevel 1 (
    start "MediCare MySQL 8.4" /MIN "%MYSQL_BIN%\mysqld.exe" --datadir="%MYSQL_DATA%" --port=3306 --bind-address=127.0.0.1
    timeout /t 3 /nobreak >NUL
)

echo Starting PHP 8.3 Web Server on http://127.0.0.1:8080 ...
start "" "http://127.0.0.1:8080"
"%PHP_EXE%" -S 127.0.0.1:8080 -t "%APP_DIR%"
