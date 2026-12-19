@echo off
chcp 65001 >nul
title Open-LLM-VTuber - TikTok LIVE Bridge
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo ERRO: instale Node.js 20 ou superior.
  pause
  exit /b 1
)

if not exist .env (
  copy .env.example .env >nul
  echo Arquivo .env criado. Configure TIKTOK_USERNAME e salve.
  notepad .env
  pause
  exit /b 0
)

if not exist node_modules (
  echo Instalando dependencias...
  call npm install
  if errorlevel 1 (
    echo Falha ao instalar dependencias.
    pause
    exit /b 1
  )
)

call npm start
echo.
pause
