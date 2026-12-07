@echo off
chcp 65001 >nul
setlocal EnableExtensions

title OxVocab Mobile - Expo Go LAN
color 0A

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
echo   OXVOCAB MOBILE LAUNCHER - CHE DO WIFI LAN
echo ===============================================================================

if exist "node_modules\" goto deps_ready
echo.
echo [1/4] Lan dau khoi chay: Dang cai dat thu vien mobile...
call npm install
if errorlevel 1 (
    echo [LOI] Cai dat thu vien that bai!
    popd
    pause
    exit /b 1
)
goto after_deps

:deps_ready
echo [1/4] Da san sang thu vien mobile\node_modules.

:after_deps
echo.
echo [2/4] Dang tu dong do IP LAN that va cap nhat mobile\.env...

set "DETECTED_IP=127.0.0.1"
set "API_PORT=8000"
set "API_URL=http://127.0.0.1:8000"
set "BACKEND_STATUS=DOWN"

for /f "usebackq tokens=1,2,3,4 delims=|" %%A in (`powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\detect-lan.ps1"`) do (
    set "DETECTED_IP=%%A"
    set "API_PORT=%%B"
    set "API_URL=%%C"
    set "BACKEND_STATUS=%%D"
)

echo     - IP Wi-Fi LAN phat hien : %DETECTED_IP%
echo     - Dia chi Backend API    : %API_URL%
echo     - Da cap nhat file       : mobile\.env

echo.
echo [3/4] Kiem tra trang thai Backend Laravel...
if "%BACKEND_STATUS%"=="OK" echo     [OK] Backend API dang phan hoi tot qua mang LAN (%API_URL%/api/health)!
if "%BACKEND_STATUS%"=="LOCAL_ONLY" echo     [CANH BAO] Backend dang chi nghe 127.0.0.1! Hay chay lai start.bat de dung --host=0.0.0.0.
if "%BACKEND_STATUS%"=="DOWN" echo     [CANH BAO] Chua thay Backend chay tren cong %API_PORT%. Hay chay start.bat truoc khi quet QR.

if /I "%~1"=="--prepare-only" (
    echo.
    echo [DRY-RUN] Hoan tat kiem tra moi truong va sinh .env thanh cong.
    popd
    exit /b 0
)

echo.
echo [4/4] Dang khoi chay Expo Metro Bundler LAN...
echo     - Mo ung dung Expo Go v58.0.5 tren Android hoac Camera tren iPhone de quet QR!
echo ===============================================================================
echo.

set "EXPO_NO_TELEMETRY=1"
if not "%DETECTED_IP%"=="127.0.0.1" set "REACT_NATIVE_PACKAGER_HOSTNAME=%DETECTED_IP%"

call npx expo start --lan
set "EXIT_CODE=%errorlevel%"

popd
if not "%EXIT_CODE%"=="0" pause
exit /b %EXIT_CODE%
