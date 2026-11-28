@echo off
title FlowCare Hospital OPD System
echo ========================================================
echo  Starting FlowCare Live Development Server...
echo ========================================================
cd /d "%~dp0"
call npm.cmd run dev -- --open
pause
