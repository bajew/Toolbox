@echo off
REM Developer Toolbox - Local Server Launcher
REM Starts a Python HTTP server for local testing

cd /d "%~dp0"
python "%~dp0server.py"
pause
