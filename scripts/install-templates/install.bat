@echo off
setlocal enabledelayedexpansion
title Workflow Runner Agent Installer

echo =========================================================
echo    🚀 Workflow Studio Runner Agent - Setup & Install
echo =========================================================
echo.

cd /d "%~dp0"

:: Check if .env exists
if exist ".env" (
    echo [i] Found existing .env configuration.
    for /f "tokens=1,2 delims==" %%a in (.env) do (
        if "%%a"=="WORKFLOW_API_URL" set DEFAULT_API_URL=%%b
        if "%%a"=="STUDIO_URL" set DEFAULT_STUDIO_URL=%%b
    )
)

if "%DEFAULT_API_URL%"=="" set DEFAULT_API_URL=http://localhost:4000
if "%DEFAULT_STUDIO_URL%"=="" set DEFAULT_STUDIO_URL=http://localhost:5173

echo Please configure your target Workflow Studio server:
echo.
set /p API_URL="API Server URL [%DEFAULT_API_URL%]: "
if "%API_URL%"=="" set API_URL=%DEFAULT_API_URL%

set /p STUDIO_URL="Studio Web URL [%DEFAULT_STUDIO_URL%]: "
if "%STUDIO_URL%"=="" set STUDIO_URL=%DEFAULT_STUDIO_URL%

echo.
echo [*] Saving environment configuration to .env ...
(
    echo # Workflow Runner Agent Environment Configuration
    echo WORKFLOW_API_URL=%API_URL%
    echo STUDIO_URL=%STUDIO_URL%
) > .env

echo [*] Saving global user config...
if not exist "%APPDATA%\workflow-studio" mkdir "%APPDATA%\workflow-studio"
(
    echo WORKFLOW_API_URL=%API_URL%
    echo STUDIO_URL=%STUDIO_URL%
) > "%APPDATA%\workflow-studio\runner.env"

echo.
echo =========================================================
echo  ✅ Configuration Complete!
echo  📡 API URL:    %API_URL%
echo  🌐 Studio URL: %STUDIO_URL%
echo =========================================================
echo.
set /p START_NOW="Do you want to start the Runner Agent now? (Y/n): "
if /i "%START_NOW%"=="n" goto END

echo.
echo [*] Launching Workflow Runner Agent...
start "" "workflow-runner.exe"

:END
echo.
echo [i] You can start the agent anytime by running 'start-runner.bat' or 'workflow-runner.exe'
echo.
pause
