@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title KhoaHoc3D THCS - May chu noi bo (LAN / Local)

where node >nul 2>nul
if errorlevel 1 (
  echo [LOI] Khong tim thay Node.js tren PATH. Vui long cai Node.js 22.5+ / 24 LTS.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/3] Dang cai dat thu vien npm lan dau...
  call npm install
  if errorlevel 1 (
    echo [LOI] npm install that bai.
    pause
    exit /b 1
  )
)

if not exist "dist\index.html" (
  echo [2/3] Dang build giao dien production (dist)...
  call npm run build
  if errorlevel 1 (
    echo [LOI] npm run build that bai.
    pause
    exit /b 1
  )
)

echo [3/3] Dang khoi dong may chu KhoaHoc3D THCS (Node.js + SQLite)...
echo       Nhan Ctrl+C de dung may chu an toan.
echo.
node server/index.mjs
if errorlevel 1 (
  echo.
  echo [LOI] May chu dung dot ngot. Kiem tra thong bao loi o tren.
  pause
)
