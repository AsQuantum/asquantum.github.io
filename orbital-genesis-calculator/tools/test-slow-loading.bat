@echo off
cd /d "%~dp0"
python slow-server.py --delay 1.5 --kbps 128 %*
pause
