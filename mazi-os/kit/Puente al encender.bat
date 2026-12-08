@echo off
title Puente al encender
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Herramientas\puente.ps1" -Activar
pause
