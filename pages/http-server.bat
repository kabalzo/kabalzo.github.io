@echo off
rem The site and movieboys.db must be served from the repo root, not pages\, so defer to the root script.
call "%~dp0..\http-server.bat" %*
