@echo off
title MuseTalk Bridge - Windows Builder
echo ==================================================
echo   MuseTalk Bridge for Windows (.exe) Builder
echo ==================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] Node.js tidak ditemukan. Silakan instal Node.js 20+ dari https://nodejs.org/
  pause
  exit /b 1
)

echo [1/4] Menginstal dependencies proyek...
call npm install
if %errorlevel% neq 0 goto :error

echo [2/4] Menginstal Electron dan Electron Builder...
call npm install --save-dev electron electron-builder
if %errorlevel% neq 0 goto :error

echo [3/4] Mem-build frontend produksi (Vite)...
call npm run build
if %errorlevel% neq 0 goto :error

echo [4/4] Mengemas aplikasi menjadi Windows Installer (.exe)...
call npx electron-builder --win --config electron-builder.yml
if %errorlevel% neq 0 goto :error

echo.
echo [SELESAI] Installer Windows tersedia di folder: release\
explorer release
pause
exit /b 0

:error
echo.
echo [GAGAL] Terjadi kesalahan saat proses build. Periksa log di atas.
pause
exit /b 1
