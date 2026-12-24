@echo off
rem Starts the installer. Extract the whole ZIP first.
if not exist "%~dp0Install-MyTEAM-Revival.ps1" (
  echo Extract the whole ZIP first, then start this file from the extracted folder.
  pause
  exit /b 1
)
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -STA -ExecutionPolicy Bypass -File "%~dp0Install-MyTEAM-Revival.ps1" %*
if errorlevel 1 pause
