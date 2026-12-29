@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title KhoaHoc3D THCS - Sao luu CSDL SQLite

where node >nul 2>nul
if errorlevel 1 (
  echo [LOI] Khong tim thay Node.js tren PATH.
  pause
  exit /b 1
)

node server/backup.mjs
echo.
pause
