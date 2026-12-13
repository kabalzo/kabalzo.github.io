@echo off
rem Local test server for the site. Usage: http-server.bat [port]
rem Always serves the repo root (where movieboys.db lives), wherever it's launched from,
rem with browser caching off so edits show up on a normal refresh.
rem Defaults to 8000 because Docker/WSL already hold 8080 on this machine.
cd /d "%~dp0"
set PORT=%~1
if "%PORT%"=="" set PORT=8000
python dev_server.py %PORT%
if errorlevel 1 pause
