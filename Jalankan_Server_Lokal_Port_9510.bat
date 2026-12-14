@echo off
chcp 65001 >nul
title AHA MATH LAB - Server Lokal Port 9510
cls
echo ===============================================================
echo   AHA MATH LAB - Launcher Server Lokal Port 9510
echo   Pembuat & Pengembang: Dominicus Ponco Wibowo, S.Pd
echo                         Antonius Seno Pratomo, S.Kom
echo ===============================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js belum terpasang di komputer ini.
    echo Silakan install Node.js versi LTS terlebih dahulu dari https://nodejs.org
    echo.
    pause
    exit /b
)

if not exist "dist\index.html" (
    echo [INFO] Membangun berkas aplikasi untuk pertama kali (npm run build)...
    call npm run build
)

echo [INFO] Menjalankan AHA MATH LAB di Port 9510...
echo.
echo Tautan Akses Browser:
echo   - http://localhost:9510
echo   - http://127.0.0.1:9510
echo.
echo (Tekan Ctrl + C di jendela ini untuk mematikan server)
echo.

timeout /t 2 >nul
start "" http://localhost:9510
call npm run start:local

if %errorlevel% neq 0 (
    echo.
    echo [INFO] Mode start:local dialihkan ke dev:local...
    start "" http://127.0.0.1:9510
    call npm run dev:local
)
pause
