@echo off
chcp 65001 >nul
setlocal EnableExtensions

title OxVocab Mobile - Expo Go LAN
color 0A
mode con: cols=112 lines=50 >nul 2>nul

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
echo   OXVOCAB MOBILE LAUNCHER - TU DONG KHOI DONG BACKEND + EXPO GO LAN + QR CODE
echo ===============================================================================

if exist "node_modules\" goto deps_ready
echo.
echo [1/5] Lan dau khoi chay: Dang cai dat thu vien mobile...
call npm install
if errorlevel 1 (
    echo [LOI] Cai dat thu vien that bai!
    popd
    pause
    exit /b 1
)
goto after_deps

:deps_ready
echo [1/5] Da san sang thu vien mobile\node_modules.

:after_deps
echo.
echo [2/5] Dang giai phong cong Expo 8081 cu neu bi chiem...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }" >nul 2>nul

echo [3/5] Dang do IP LAN that, cap nhat mobile\.env va dam bao Backend API dang chay...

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
echo     - IP Wi-Fi LAN phat hien : %DETECTED_IP%
echo     - Dia chi Backend API    : %API_URL%
echo     - Da cap nhat file       : mobile\.env

echo.
echo [4/5] Trang thai Backend Laravel API:
if "%BACKEND_STATUS%"=="OK" echo     [OK] Backend API dang chay san va phan hoi tot qua LAN (%API_URL%/api/health)
if "%BACKEND_STATUS%"=="AUTO_STARTED" echo     [OK] Da tu dong khoi dong Backend Laravel API + MySQL tren LAN (%API_URL%/api/health)
if "%BACKEND_STATUS%"=="LOCAL_ONLY" echo     [CANH BAO] Backend dang chi nghe 127.0.0.1!
if "%BACKEND_STATUS%"=="DOWN" echo     [CANH BAO] Khong khoi dong duoc Backend tren cong %API_PORT% (kiem tra PHP/MySQL).

if /I "%~1"=="--prepare-only" (
    echo.
    node "scripts\print-qr.js" "exp://%DETECTED_IP%:8081"
    echo [DRY-RUN] Hoan tat kiem tra moi truong, QR preview va .env thanh cong.
    popd
    exit /b 0
)

echo.
echo [5/5] Dang khoi chay Expo Metro Bundler (che do Expo Go LAN - cong 8081)...
echo ===============================================================================

:: In san ma QR du phong cuc net de luon quet duoc ngay ca khi terminal an UI cua Expo
node "scripts\print-qr.js" "exp://%DETECTED_IP%:8081"

set "CI="
set "EXPO_NO_QR_CODE="
set "EXPO_NO_TELEMETRY=1"
if not "%DETECTED_IP%"=="127.0.0.1" set "REACT_NATIVE_PACKAGER_HOSTNAME=%DETECTED_IP%"

call npx expo start --go --lan --port 8081
set "EXIT_CODE=%errorlevel%"

popd
if not "%EXIT_CODE%"=="0" pause
exit /b %EXIT_CODE%
