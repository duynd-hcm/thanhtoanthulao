@echo off
chcp 65001 >nul
title Auto Push - BM04 Remuneration Management

echo ============================================
echo   AUTO PUSH TO GITHUB
echo   BM04 - Quan ly Thu lao Giang day
echo ============================================
echo.

:: Kiểm tra Git đã cài chưa
where git >nul 2>nul
if %errorlevel% neq 0 (
    echo [LOI] Git chua duoc cai dat. Vui long cai Git truoc.
    pause
    exit /b 1
)

:: Di chuyển đến thư mục project
cd /d "%~dp0"

:: Kiểm tra đã init git chưa
if not exist ".git" (
    echo [INFO] Khoi tao Git repository moi...
    git init
    git branch -M main
    echo.
    set /p REPO_URL="Nhap URL repository GitHub (vd: https://github.com/user/repo.git): "
    git remote add origin %REPO_URL%
) else (
    echo [OK] Git repository da ton tai.
)

echo.
echo [INFO] Kiem tra trang thai...
git status --short
echo.

:: Thêm tất cả file (trừ những file trong .gitignore)
echo [INFO] Them tat ca cac thay doi...
git add .

:: Tạo commit message tự động với timestamp
for /f "tokens=1-3 delims=/ " %%a in ('date /t') do set DATESTR=%%c-%%a-%%b
for /f "tokens=1-2 delims=: " %%a in ('time /t') do set TIMESTR=%%a:%%b

set /p CUSTOM_MSG="Nhap mo ta thay doi (Enter de bo qua): "
if "%CUSTOM_MSG%"=="" (
    set COMMIT_MSG=Auto update: %DATESTR% %TIMESTR%
) else (
    set COMMIT_MSG=%CUSTOM_MSG% - %DATESTR% %TIMESTR%
)

echo.
echo [INFO] Commit: %COMMIT_MSG%
git commit -m "%COMMIT_MSG%"

echo.
echo [INFO] Dang push len GitHub...
git push -u origin main

if %errorlevel% equ 0 (
    echo.
    echo ============================================
    echo   PUSH THANH CONG!
    echo ============================================
) else (
    echo.
    echo [CANH BAO] Push that bai. Thu lai voi:
    echo   git push -u origin main --force
)

echo.
pause
