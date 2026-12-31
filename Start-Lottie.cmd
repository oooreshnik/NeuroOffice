@echo off
cd /d "%~dp0"
setlocal
set "PORT=8809"
start "Lottie Studio" /min node tools\lottie-studio\server.mjs
start "NeuroOffice Center" /min python tools\neurooffice-center\web\server.py --port 8808
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8808/#lottie"
endlocal
