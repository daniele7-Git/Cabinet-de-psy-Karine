@echo off
chcp 65001 >nul
title Cabinet de psychiatrie - DEMO
cd /d "%~dp0..\app"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   Node.js n'est pas installe sur cet ordinateur.
  echo   Installez-le depuis https://nodejs.org puis relancez ce fichier.
  echo.
  pause
  exit /b 1
)
node server\index.js --demo
if errorlevel 1 pause
