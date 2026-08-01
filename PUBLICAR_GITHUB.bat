@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
color 0B

echo === SURVEYOR CAMPO FRONTEND v3.0.0 ===
node --check app.js || goto :erro
node --check config.js || goto :erro
node --check sw.js || goto :erro

echo.
set /p REPO=URL do repositorio vazio (ex.: https://github.com/usuario/surveyor-campo.git): 
if "%REPO%"=="" goto :erro

if not exist .git git init || goto :erro
git branch -M main || goto :erro
git remote get-url origin >nul 2>&1
if errorlevel 1 (
  git remote add origin "%REPO%" || goto :erro
) else (
  git remote set-url origin "%REPO%" || goto :erro
)

git add . || goto :erro
git diff --cached --quiet
if errorlevel 1 git commit -m "Publica Surveyor Campo v3.0.0" || goto :erro
git push -u origin main || goto :erro

echo.
echo Arquivos enviados.
echo No GitHub: Settings ^> Pages ^> Deploy from a branch ^> main ^> root.
echo Dominio personalizado: cotacao.surveyorr.com.br
pause
exit /b 0

:erro
echo.
echo O processo falhou. Leia a mensagem acima.
pause
exit /b 1
