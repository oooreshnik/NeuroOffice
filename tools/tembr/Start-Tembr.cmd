@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js LTS first. & pause & exit /b 1)
where python >nul 2>nul || (echo Install Python 3.10+ first. & pause & exit /b 1)
python scripts\setup.py || (pause & exit /b 1)
if not exist node_modules\ (
  call npm ci || (pause & exit /b 1)
)
if not exist .venv\Scripts\python.exe (
  python -m venv .venv || (pause & exit /b 1)
)
.venv\Scripts\python.exe -c "import imageio_ffmpeg" >nul 2>nul || .venv\Scripts\python.exe -m pip install -r requirements.txt || (pause & exit /b 1)
echo Open http://127.0.0.1:3000 in your browser when the server is ready.
call npm run dev
pause
