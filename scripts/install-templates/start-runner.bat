@echo off
title Workflow Runner Agent
cd /d "%~dp0"
echo =========================================================
echo    🚀 Starting Workflow Runner Agent
echo =========================================================
echo.

if not exist "workflow-runner.exe" (
    echo [X] Error: workflow-runner.exe not found in current directory!
    pause
    exit /b 1
)

:RUN_LOOP
workflow-runner.exe
echo.
echo [!] Runner process exited. Restarting in 5 seconds (Press Ctrl+C to stop)...
timeout /t 5 >nul
goto RUN_LOOP
