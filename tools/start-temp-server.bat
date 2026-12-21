@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Starting CPU temperature service on http://127.0.0.1:8790/temp
echo Keep this window open while browsing the blog.
python "%~dp0temp-server.py"
pause
