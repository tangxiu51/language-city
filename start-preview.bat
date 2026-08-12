@echo off
setlocal
powershell.exe -NoLogo -NoExit -ExecutionPolicy Bypass -File "%~dp0start-preview.ps1"
endlocal
