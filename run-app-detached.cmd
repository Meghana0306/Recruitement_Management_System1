@echo off
set ROOT=C:\Users\hp\Downloads\Recuritment_Management_System\Recuritment_Management_System
set LOG=%ROOT%\run-app.log

cd /d "%ROOT%\Frontend"
echo ==== %DATE% %TIME% Building frontend ====>> "%LOG%"
call npm.cmd run build >> "%LOG%" 2>&1

echo ==== %DATE% %TIME% Launching backend session ====>> "%LOG%"
start "RMS Backend" powershell -NoExit -Command "Set-Location '%ROOT%\Backend'; & 'C:\Program Files\nodejs\node.exe' 'server.js'"
