@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title KhoaHoc3D THCS - Cloudflare Named Tunnel (Ten mien co dinh)

where node >nul 2>nul
if errorlevel 1 (
  echo [LOI] Khong tim thay Node.js tren PATH.
  pause
  exit /b 1
)

where cloudflared >nul 2>nul
if errorlevel 1 (
  echo [LOI] Khong tim thay cloudflared tren PATH.
  echo Cai nhanh: winget install --id Cloudflare.cloudflared
  pause
  exit /b 1
)

set "APP_PORT=3800"
set "TUNNEL_NAME=khoahoc3d"
if exist ".env" (
  for /f "usebackq tokens=1,* delims==" %%A in (".env") do (
    if /i "%%A"=="PORT" set "APP_PORT=%%B"
    if /i "%%A"=="CLOUDFLARE_TUNNEL_NAME" set "TUNNEL_NAME=%%B"
  )
)

if not exist "%USERPROFILE%\.cloudflared\config.yml" (
  echo [CHUA CAU HINH] Khong tim thay "%USERPROFILE%\.cloudflared\config.yml".
  echo Hay lam theo 4 buoc gan ten mien co dinh trong SELF_HOSTING.md truoc khi chay file nay.
  pause
  exit /b 1
)

if not exist "dist\index.html" (
  echo [1/3] Dang build giao dien production (dist)...
  call npm run build
  if errorlevel 1 (
    pause
    exit /b 1
  )
)

powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 -Uri ('http://127.0.0.1:' + $env:APP_PORT + '/api/health'); if ($r.StatusCode -eq 200 -and $r.Content -match 'khoahoc3d-thcs') { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>nul
if errorlevel 1 (
  echo [2/3] Dang mo may chu KhoaHoc3D THCS o cong %APP_PORT%...
  start "KhoaHoc3D THCS Server" cmd /k "cd /d ""%~dp0"" && node server/index.mjs"
  timeout /t 3 /nobreak >nul
) else (
  echo [2/3] Phat hien may chu KhoaHoc3D THCS dang chay san o cong %APP_PORT%.
)

echo [3/3] Dang ket noi Cloudflare Named Tunnel "%TUNNEL_NAME%" toi http://127.0.0.1:%APP_PORT% ...
echo       Nhan Ctrl+C de ngat ket noi ten mien.
echo.
cloudflared tunnel run %TUNNEL_NAME%
pause
