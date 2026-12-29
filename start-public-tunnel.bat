@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title KhoaHoc3D THCS - Public HTTPS (Cloudflare Tunnel)

where node >nul 2>nul
if errorlevel 1 (
  echo [LOI] Khong tim thay Node.js tren PATH.
  pause
  exit /b 1
)

where cloudflared >nul 2>nul
if errorlevel 1 (
  echo [LOI] Khong tim thay cloudflared tren PATH.
  echo Cai nhanh bang lenh: winget install --id Cloudflare.cloudflared
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/4] Dang cai dat thu vien npm lan dau...
  call npm install
  if errorlevel 1 (
    pause
    exit /b 1
  )
)

if not exist "dist\index.html" (
  echo [2/4] Dang build giao dien production (dist)...
  call npm run build
  if errorlevel 1 (
    pause
    exit /b 1
  )
)

set "APP_PORT=3800"
if exist ".env" (
  for /f "usebackq tokens=1,* delims==" %%A in (".env") do (
    if /i "%%A"=="PORT" set "APP_PORT=%%B"
  )
)

powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 -Uri ('http://127.0.0.1:' + $env:APP_PORT + '/api/health'); if ($r.StatusCode -eq 200 -and $r.Content -match 'khoahoc3d-thcs') { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>nul
if errorlevel 1 (
  echo [3/4] Dang mo may chu KhoaHoc3D THCS o cua so rieng (cong %APP_PORT%)...
  start "KhoaHoc3D THCS Server" cmd /k "cd /d ""%~dp0"" && node server/index.mjs"
  timeout /t 3 /nobreak >nul
) else (
  echo [3/4] Phat hien may chu KhoaHoc3D THCS dang chay san o cong %APP_PORT%.
)

echo.
echo ========================================================================
echo   CANH BAO BAO MAT TRUOC KHI CHIA SE LINK CONG KHAI:
echo   - Hay tao file .env va doi TEACHER_INVITE_CODE khac mac dinh.
echo   - Doi mat khau tai khoan mau (giaovien / hocsinh) trong phan quan tri
echo     hoac xoa/doi tai khoan demo truoc khi mo cho nguoi ngoai.
echo ========================================================================
echo.
echo [4/4] Dang tao duong ham HTTPS Cloudflare Tunnel toi http://127.0.0.1:%APP_PORT% ...
echo       Cho vai giay de nhan link https://xxxx.trycloudflare.com
echo       Nhan Ctrl+C de dong duong ham cong khai.
echo.
cloudflared tunnel --url http://127.0.0.1:%APP_PORT%
pause
