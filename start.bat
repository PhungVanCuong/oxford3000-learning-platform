@echo off
chcp 65001 >nul
setlocal EnableExtensions DisableDelayedExpansion

pushd "%~dp0"
if errorlevel 1 (
    echo [LOI] Khong the truy cap thu muc goc du an.
    exit /b 1
)

title Oxford 3000 - Khoi Dong He Thong Hoc Tieng Anh Toan Dien
color 0B

:: Kiem tra cau truc Monorepo truoc khi chay (Fail-Fast Guard)
if not exist "backend\artisan" goto err_no_backend
if not exist "frontend\package.json" goto err_no_frontend

where php >nul 2>nul
if errorlevel 1 goto err_no_php

where node >nul 2>nul
if errorlevel 1 goto err_no_node

echo ===============================================================================
echo            HE THONG HOC TIENG ANH TOAN DIEN OXFORD 3000 VA NGU PHAP
echo            Full-Stack: Vue 3 (Vite + Pinia) + Laravel API + MySQL
echo ===============================================================================
echo.

:: [0/4] Giai phong cong Frontend 5173 cu de lam moi Vite dev server
echo [0/4] Kiem tra trang thai Backend (8000) va lam moi cong Frontend (5173)...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-NetTCPConnection -LocalPort 5173 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }" >nul 2>nul

:: [1/4] Kiem tra Database MySQL va Migration ben trong thu muc backend\
echo [1/4] Kiem tra Database MySQL va Migration trong thu muc backend\...
pushd "backend"
php -r "try { $pdo = new PDO('mysql:host=127.0.0.1;port=3306', 'root', ''); $pdo->exec('CREATE DATABASE IF NOT EXISTS oxford_english CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;'); echo 'MySQL Database oxford_english: OK' . PHP_EOL; } catch (Exception $e) { echo 'Canh bao ket noi MySQL: ' . $e->getMessage() . PHP_EOL; }"
php artisan migrate --force >nul 2>nul
php artisan db:seed --class=PhrasalVerbSeeder --force >nul 2>nul
php artisan db:seed --class=CurriculumRoadmapSeeder --force >nul 2>nul
popd

:: [2/4] Khoi chay Backend Laravel API tren 0.0.0.0:8000 (hoac tai su dung neu da san sang 0.0.0.0:8000)
echo.
echo [2/4] Khoi chay / Ket noi Backend Laravel API tren cong 8000 (LAN + Localhost)...
set "API_READY=0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='SilentlyContinue'; try { $r=Invoke-WebRequest -Uri 'http://127.0.0.1:8000/api/health' -TimeoutSec 2 -UseBasicParsing; $listenAll=Get-NetTCPConnection -LocalPort 8000 -State Listen | Where-Object { $_.LocalAddress -eq '0.0.0.0' -or $_.LocalAddress -eq '::' }; if ($r.StatusCode -eq 200 -and $listenAll) { exit 0 }; if ($r.StatusCode -eq 200) { Get-NetTCPConnection -LocalPort 8000 | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force } }; exit 1 } catch { exit 1 }" >nul 2>nul
if not errorlevel 1 (
    echo     [OK] Backend Laravel 8000 da san sang va dung lai phien hien tai.
    set "API_READY=1"
    goto start_frontend
)

powershell -NoProfile -ExecutionPolicy Bypass -Command "$bDir = Join-Path (Get-Location).Path 'backend'; Start-Process -FilePath 'cmd.exe' -WorkingDirectory $bDir -ArgumentList '/k', 'title OxVocab Backend API && php artisan serve --host=0.0.0.0 --port=8000' -WindowStyle Minimized; for ($i=0; $i -lt 20; $i++) { Start-Sleep -Milliseconds 500; try { $r=Invoke-WebRequest -Uri 'http://127.0.0.1:8000/api/health' -TimeoutSec 1 -UseBasicParsing; if ($r.StatusCode -eq 200) { exit 0 } } catch {} }; exit 1" >nul 2>nul
if not errorlevel 1 (
    echo     [OK] Backend Laravel 8000 ready: http://127.0.0.1:8000/api/health
    set "API_READY=1"
    goto start_frontend
)
echo     [CANH BAO] Backend dang khoi dong cham, vui long kiem tra cua so OxVocab Backend API.

:start_frontend
:: [3/4] Khoi chay Frontend Vue 3 tren cong 5173 ben trong thu muc frontend\
echo.
echo [3/4] Khoi chay Frontend Vue 3 (Vite) tren cong 5173 trong thu muc frontend\...
if exist "frontend\node_modules\" goto fe_deps_ok
echo     [!] Lan dau khoi chay: Dang cai dat frontend\node_modules...
pushd "frontend"
call npm install
popd

:fe_deps_ok
powershell -NoProfile -ExecutionPolicy Bypass -Command "$fDir = Join-Path (Get-Location).Path 'frontend'; Start-Process -FilePath 'cmd.exe' -WorkingDirectory $fDir -ArgumentList '/k', 'title OxVocab Frontend (Vue 3 + Vite) && npm run dev -- --host --port 5173' -WindowStyle Minimized; for ($i=0; $i -lt 24; $i++) { Start-Sleep -Milliseconds 500; try { $r=Invoke-WebRequest -Uri 'http://127.0.0.1:5173' -TimeoutSec 1 -UseBasicParsing; if ($r.StatusCode -eq 200) { exit 0 } } catch {} }; exit 1" >nul 2>nul
if not errorlevel 1 (
    echo     [OK] Frontend Vite 5173 ready: http://localhost:5173
    goto after_frontend
)
echo     [CANH BAO] Frontend Vite dang khoi dong, vui long kiem tra cua so OxVocab Frontend.

:after_frontend
if /I "%~1"=="--no-menu" goto non_interactive_done
if /I "%~1"=="--prepare-only" goto non_interactive_done

:: [4/4] Mo trinh duyet Web va kiem tra interactive hay non-interactive (VS Code Output tab)
echo.
echo [4/4] Dang mo trinh duyet Web http://localhost:5173...
start "" "http://localhost:5173"

set "IS_REDIRECTED=0"
powershell -NoProfile -Command "if ([Console]::IsInputRedirected) { exit 1 } else { exit 0 }" >nul 2>nul
if errorlevel 1 set "IS_REDIRECTED=1"
if "%IS_REDIRECTED%"=="1" goto output_tab_done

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
if errorlevel 2 goto reopen_web
if errorlevel 1 goto launch_mobile
goto menu_loop

:reopen_web
start "" "http://localhost:5173"
goto menu_loop

:launch_mobile
powershell -NoProfile -ExecutionPolicy Bypass -Command "$root = (Get-Location).Path; Start-Process -FilePath 'cmd.exe' -WorkingDirectory $root -ArgumentList '/k', 'call start-mobile.bat'"
goto menu_loop

:output_tab_done
echo.
echo ===============================================================================
echo   [OK] Backend (8000) va Frontend (5173) da duoc mo trong cua so rieng!
echo   - Giao dien Web hoc tap : http://localhost:5173
echo   - Backend RESTful API   : http://localhost:8000/api
echo   - Hay chay start-mobile.bat de mo Mobile App Expo Go + ma QR!
echo ===============================================================================
popd
exit /b 0

:non_interactive_done
echo.
echo [OK] Backend (8000) va Frontend (5173) da san sang trong cua so rieng.
popd
exit /b 0

:stop_all
echo.
echo ===============================================================================
echo   Dang tat cac terminal Web/Backend va giai phong cong 8000, 5173...
echo ===============================================================================
taskkill /F /FI "WINDOWTITLE eq OxVocab Backend API*" /T >nul 2>nul
taskkill /F /FI "WINDOWTITLE eq OxVocab Frontend*" /T >nul 2>nul
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 8000, 5173 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }" >nul 2>nul
echo   [OK] Da giai phong xong Web va Backend!
timeout /t 2 /nobreak >nul 2>nul || ping 127.0.0.1 -n 3 >nul
popd
exit /b 0

:err_no_backend
echo [LOI] Khong tim thay file backend\artisan tai "%CD%\backend".
popd
exit /b 1

:err_no_frontend
echo [LOI] Khong tim thay file frontend\package.json tai "%CD%\frontend".
popd
exit /b 1

:err_no_php
echo [LOI] Khong tim thay PHP trong PATH. Vui long cai PHP 8.2+.
popd
exit /b 1

:err_no_node
echo [LOI] Khong tim thay Node.js trong PATH.
popd
exit /b 1
