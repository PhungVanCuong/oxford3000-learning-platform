@echo off
chcp 65001 >nul
setlocal EnableExtensions

title OxVocab Mobile - Expo Go Tunnel
color 0B

set "ROOT_DIR=%~dp0"
set "MOBILE_DIR=%ROOT_DIR%mobile"

if not exist "%MOBILE_DIR%\package.json" (
    echo [LOI] Khong tim thay thu muc mobile\ tai "%MOBILE_DIR%".
    pause
    exit /b 1
)

where node >nul 2>nul
if errorlevel 1 (
    echo [LOI] May tinh chua cai Node.js. Vui long cai Node.js LTS tai https://nodejs.org
    pause
    exit /b 1
)

pushd "%MOBILE_DIR%"
if errorlevel 1 (
    echo [LOI] Khong the truy cap thu muc mobile.
    pause
    exit /b 1
)

echo ===============================================================================
echo   OXVOCAB MOBILE LAUNCHER - CHE DO EXPO TUNNEL
echo ===============================================================================

if exist "node_modules\" goto deps_ready
echo.
echo [1/3] Lan dau khoi chay: Dang cai dat thu vien mobile...
call npm install
if errorlevel 1 (
    echo [LOI] Cai dat thu vien that bai!
    popd
    pause
    exit /b 1
)
goto after_deps

:deps_ready
echo [1/3] Da san sang thu vien mobile\node_modules.

:after_deps
echo.
echo [2/3] Dang cap nhat EXPO_PUBLIC_API_URL trong mobile\.env...

set "DETECTED_IP=127.0.0.1"
set "API_PORT=8000"
set "API_URL=http://127.0.0.1:8000"

for /f "usebackq tokens=1,2,3,4 delims=|" %%A in (`powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\detect-lan.ps1"`) do (
    set "DETECTED_IP=%%A"
    set "API_PORT=%%B"
    set "API_URL=%%C"
)

echo     - API URL trong .env : %API_URL%
echo     - Luu y: Neu dung 4G/khac mang, hay dan URL HTTPS tunnel vao Ho so - Server API.

if /I "%~1"=="--prepare-only" (
    echo.
    echo [DRY-RUN] Hoan tat kiem tra Tunnel launcher thanh cong.
    popd
    exit /b 0
)

echo.
echo [3/3] Dang khoi chay Expo Metro Bundler --tunnel...
echo ===============================================================================
echo.

set "EXPO_NO_TELEMETRY=1"
call npx expo start --tunnel
set "EXIT_CODE=%errorlevel%"

popd
if not "%EXIT_CODE%"=="0" pause
exit /b %EXIT_CODE%
