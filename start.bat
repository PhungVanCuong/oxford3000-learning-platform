@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Oxford 3000 - Khoi Dong He Thong Hoc Tieng Anh Toan Dien
color 0B

echo ===============================================================================
echo            HE THONG HOC TIENG ANH TOAN DIEN OXFORD 3000 VA NGU PHAP
echo            Full-Stack: Vue 3 (Vite + Pinia) + Laravel API + MySQL
echo ===============================================================================
echo.

:: 0. Giai phong Frontend cong 5173 cu; rieng Backend cong 8000 chi reset neu khong phan hoi hoac dung localhost-only
echo [0/4] Kiem tra trang thai Backend (8000) va lam moi Frontend (5173)...
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 5173 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }" >nul 2>nul

:: 1. Kiem tra moi truong PHP
where php >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [LOI] Khong tim thay PHP tren may tinh cua ban!
    echo Vui long cai dat PHP 8.2+ va them vao bien moi truong PATH.
    pause
    exit /b 1
)

:: 2. Kiem tra moi truong Node.js
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [LOI] Khong tim thay Node.js tren may tinh cua ban!
    echo Vui long cai dat Node.js va them vao bien moi truong PATH.
    pause
    exit /b 1
)

echo [1/4] Kiem tra Database MySQL va Migration...
cd /d "%~dp0backend"
php -r "try { $pdo = new PDO('mysql:host=127.0.0.1;port=3306', 'root', ''); $pdo->exec('CREATE DATABASE IF NOT EXISTS oxford_english CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;'); echo 'MySQL Database oxford_english: OK' . PHP_EOL; } catch (Exception $e) { echo 'Canh bao ket noi MySQL: ' . $e->getMessage() . PHP_EOL; }"
php artisan migrate --force >nul 2>nul
php artisan db:seed --class=PhrasalVerbSeeder --force >nul 2>nul
php artisan db:seed --class=CurriculumRoadmapSeeder --force >nul 2>nul
cd /d "%~dp0"

echo.
echo [2/4] Khoi chay / Ket noi Backend Laravel API tren cong 8000 (LAN + Localhost)...
set "API_ALIVE=0"
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:8000/api/health' -TimeoutSec 2 -UseBasicParsing; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>nul
if %ERRORLEVEL% EQU 0 set "API_ALIVE=1"

if "%API_ALIVE%"=="1" (
    echo     [OK] Backend API dang chay san tren cong 8000.
) else (
    start "OxVocab Backend API (Laravel)" /min cmd /k ""cd /d "%~dp0backend" && php artisan serve --host=0.0.0.0 --port=8000""
)

echo.
echo [3/4] Khoi chay Frontend Vue 3 tren cong 5173...
start "OxVocab Frontend (Vue 3 + Vite)" /min cmd /k ""cd /d "%~dp0frontend" && npm run dev""

echo.
echo [4/4] Dang mo trinh duyet Web...
timeout /t 3 /nobreak >nul 2>nul || ping 127.0.0.1 -n 4 >nul
start http://localhost:5173

:menu_loop
echo.
echo ===============================================================================
echo   CHUC MUNG! HE THONG WEB VA BACKEND DA SAN SANG!
echo.
echo   - Giao dien Web hoc tap : http://localhost:5173
echo   - Backend RESTful API   : http://localhost:8000/api (LAN + Localhost)
echo.
echo   [LUA CHON NHANH]:
echo   - Nhan [M] de mo them Mobile App Expo Go (QR Code LAN) trong cua so moi!
echo   - Nhan [W] de mo lai trinh duyet Web http://localhost:5173
echo   - Nhan [Q] de DUNG toan bo Web + Backend va dong het terminal!
echo   (Ban cung co the nhan dup truc tiep file start-mobile.bat bat ky luc nao)
echo ===============================================================================
choice /c MWQ /n /m "Chon phim [M / W / Q]: "
if errorlevel 3 goto stop_all
if errorlevel 2 (
    start http://localhost:5173
    goto menu_loop
)
if errorlevel 1 (
    start "OxVocab Mobile (Expo Go LAN)" cmd /k ""%~dp0start-mobile.bat""
    goto menu_loop
)

:stop_all
echo.
echo ===============================================================================
echo   Dang tat cac terminal Web/Backend va giai phong cong 8000, 5173...
echo ===============================================================================
taskkill /F /FI "WINDOWTITLE eq OxVocab Backend API*" /T >nul 2>nul
taskkill /F /FI "WINDOWTITLE eq OxVocab Frontend*" /T >nul 2>nul
taskkill /F /FI "WINDOWTITLE eq Backend API*" /T >nul 2>nul
taskkill /F /FI "WINDOWTITLE eq Frontend (Vue 3 + Vite)*" /T >nul 2>nul
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 8000, 5173 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }" >nul 2>nul
echo   [OK] Da giai phong xong Web & Backend!
timeout /t 2 /nobreak >nul 2>nul || ping 127.0.0.1 -n 3 >nul
exit /b 0
