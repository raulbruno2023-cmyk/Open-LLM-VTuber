@echo off
chcp 65001 >nul
title Teste TikTok Bridge - Open-LLM-VTuber
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo ERRO: instale Node.js 20 ou superior.
  pause
  exit /b 1
)

if not exist node_modules call npm install
if errorlevel 1 (
  echo Falha ao instalar dependencias.
  pause
  exit /b 1
)

call npm test
echo.
pause
