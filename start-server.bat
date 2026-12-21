@echo off
REM Simple HTTP Server Launcher for Developer Toolbox
REM This starts a local server for testing PWA features

echo ============================================
echo Developer Toolbox - Local Server
echo ============================================
echo.
echo Starting HTTP server on http://localhost:8080
echo Press Ctrl+C to stop the server
echo.

cd /d "%~dp0"

REM Try Python first
python -m http.server 8080
