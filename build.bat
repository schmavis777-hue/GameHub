@echo off
setlocal
chcp 65001 >nul
title GameHub - Build
cd /d "%~dp0"

echo.
echo  =====================================
echo   GameHub - Installer bauen
echo  =====================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo  [FEHLER] Node.js wurde nicht gefunden.
  echo  Bitte Node.js LTS von https://nodejs.org installieren und dieses Fenster neu starten.
  start "" https://nodejs.org
  goto :fail
)
for /f "delims=" %%v in ('node -v') do echo  Node.js %%v gefunden.
echo.

echo  [1/4] Abhaengigkeiten installieren (npm install) ...
call npm install
if errorlevel 1 goto :fail
echo.

echo  [2/4] Sicherheitsluecken beheben (npm audit fix --force) ...
call npm audit fix --force
if errorlevel 1 echo  [HINWEIS] npm audit meldet noch offene Punkte - der Build laeuft trotzdem weiter.
echo.

echo  [3/4] Tests ausfuehren (npm test) ...
call npm test
if errorlevel 1 goto :fail
echo.

echo  [4/4] Windows-Installer bauen (electron-builder) ...
set CSC_IDENTITY_AUTO_DISCOVERY=false
call npm run dist
if errorlevel 1 (
  echo.
  echo  [TIPP] Steht oben "Cannot create symbolic link"? Dann diese Datei per
  echo         Rechtsklick "Als Administrator ausfuehren" starten oder in Windows
  echo         Einstellungen - System - Fuer Entwickler den Entwicklermodus einschalten.
  goto :fail
)

echo.
echo  =====================================
echo   Fertig! Die Dateien liegen in "dist":
echo    - GameHub-Setup-*.exe     (Installer)
echo    - GameHub-Portable-*.exe  (ohne Installation)
echo  =====================================
start "" "%~dp0dist"
echo.
pause
exit /b 0

:fail
echo.
echo  Build abgebrochen. Die Fehlermeldung steht weiter oben.
echo.
pause
exit /b 1
