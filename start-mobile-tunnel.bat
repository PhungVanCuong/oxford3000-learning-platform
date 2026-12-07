@echo off
chcp 65001 >nul
setlocal EnableExtensions DisableDelayedExpansion

pushd "%~dp0"
if errorlevel 1 (
    echo [LOI] Khong the truy cap thu muc goc du an.
    exit /b 1
)

title OxVocab Mobile - Expo Go Tunnel
color 0B
mode con: cols=112 lines=50 >nul 2>nul

if not exist "mobile\package.json" (
    echo [LOI] Khong tim thay file mobile\package.json tai "%CD%\mobile".
    popd
    exit /b 1
)

where node >nul 2>nul
if errorlevel 1 (
    echo [LOI] May tinh chua cai Node.js. Vui long cai Node.js LTS tai https://nodejs.org
    popd
    exit /b 1
)

pushd "mobile"
if errorlevel 1 (
    echo [LOI] Khong the truy cap thu muc mobile.
    popd
    exit /b 1
)

echo ===============================================================================
echo   OXVOCAB MOBILE LAUNCHER - CHE DO EXPO TUNNEL + TU DONG CHAY BACKEND
echo ===============================================================================

if exist "node_modules\" goto deps_ready
echo.
echo [1/4] Lan dau khoi chay: Dang cai dat thu vien mobile...
call npm install
if errorlevel 1 (
    echo [LOI] Cai dat thu vien that bai!
    popd
    popd
    exit /b 1
)
goto after_deps

:deps_ready
echo [1/4] Da san sang thu vien mobile\node_modules.

:after_deps
echo.
echo [2/4] Dang giai phong cong Expo 8081 cu neu bi chiem...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }" >nul 2>nul

echo [3/4] Dang cap nhat mobile\.env va dam bao Backend API dang chay...

set "DETECTED_IP=127.0.0.1"
set "API_PORT=8000"
set "API_URL=http://127.0.0.1:8000"
set "BACKEND_STATUS=DOWN"

if /I "%~1"=="--prepare-only" goto run_dry_probe

for /f "usebackq tokens=1,2,3,4 delims=|" %%A in (`powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\detect-lan.ps1" -EnsureBackend`) do (
    set "DETECTED_IP=%%A"
    set "API_PORT=%%B"
    set "API_URL=%%C"
    set "BACKEND_STATUS=%%D"
)
goto show_probe_result

:run_dry_probe
for /f "usebackq tokens=1,2,3,4 delims=|" %%A in (`powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\detect-lan.ps1" -DryRun`) do (
    set "DETECTED_IP=%%A"
    set "API_PORT=%%B"
    set "API_URL=%%C"
    set "BACKEND_STATUS=%%D"
)

:show_probe_result
echo     - API URL trong .env : %API_URL%
echo     - Trang thai Backend : %BACKEND_STATUS%
echo     - Luu y: Neu dung 4G/khac mang Wi-Fi, hay dan URL HTTPS ngrok/cloudflared vao Ho so - Server API.

if /I "%~1"=="--prepare-only" (
    echo.
    echo [DRY-RUN] Hoan tat kiem tra Tunnel launcher thanh cong.
    popd
    popd
    exit /b 0
)

echo.
echo [4/4] Dang khoi chay Expo Metro Bundler --go --tunnel --port 8081...
echo ===============================================================================
echo.

powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\launch-watchdog.ps1" -SessionFile "%TEMP%\oxvocab_active_terminals.pids" -Ports 8081,8000 >nul 2>nul

set "CI="
set "EXPO_NO_QR_CODE="
set "EXPO_NO_TELEMETRY=1"
call npx expo start --go --tunnel --port 8081
set "EXIT_CODE=%errorlevel%"

popd
popd
exit /b %EXIT_CODE%
