@echo off
chcp 65001 >nul
title Cabinet de psychiatrie - DEMO
cd /d "%~dp0.."
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   Node.js n'est pas installe sur cet ordinateur.
  echo   Installez-le depuis https://nodejs.org puis relancez ce fichier.
  echo.
  pause
  exit /b 1
)
set CABINET_RELANCE=1
:debut
node server\index.js
if %errorlevel%==42 goto debut
if errorlevel 1 pause
