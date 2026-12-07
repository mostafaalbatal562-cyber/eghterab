@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title Eghterab
where node >nul 2>nul
if errorlevel 1 goto nonode
set OPEN_PATH=/app/
echo.
echo   Eghterab is starting. Leave this window open; closing it stops the app.
echo   بشغّل Eghterab... سيب الشباك ده مفتوح، واقفل البرنامج بقفل الشباك.
echo.
node server.mjs
echo.
echo   The app stopped. If there is an error above, take a photo of it and send it.
echo   البرنامج وقف. لو فيه رسالة خطأ فوق، ابعتلي صورة منها.
pause
exit /b 0
:nonode
echo.
echo   Node.js is not installed yet. Install the LTS version from the link below, then open this file again.
echo   محتاج تنزّل Node.js الأول، وبعدين تفتح الملف ده تاني.
echo.
echo   افتح الرابط ده ونزّل النسخة LTS وثبّتها زي أي برنامج: https://nodejs.org/ar
echo.
echo   بعد التثبيت اقفل الشباك ده وافتح START.bat تاني.
echo.
pause
exit /b 1
