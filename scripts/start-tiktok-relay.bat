@echo off
title TikTok Live WebSocket Relay - MuseTalk Bridge
echo ==================================================
echo   TikTok Live Relay Server (ws://localhost:8765)
echo ==================================================
echo.

set /p TT_USER="Masukkan @username TikTok yang sedang LIVE (contoh: @tokokita): "
if "%TT_USER%"=="" (
  echo Username tidak boleh kosong.
  pause
  exit /b 1
)

python -m pip install --quiet TikTokLive websockets
python "%~dp0tiktok_relay.py" "%TT_USER%"
pause
