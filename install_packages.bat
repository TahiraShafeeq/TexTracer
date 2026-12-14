@echo off
title TexTracer Package Installer
echo ========================================================
echo Installing backend and frontend dependencies...
echo ========================================================
echo [1/2] Installing backend packages...
cd backend
call npm install
cd ..
echo [2/2] Installing frontend packages...
cd frontend
call npm install
cd ..
echo ========================================================
echo All packages installed successfully!
echo ========================================================
pause
