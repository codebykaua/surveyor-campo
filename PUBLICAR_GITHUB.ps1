$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

Write-Host "=== SURVEYOR CAMPO FRONTEND v3.2.0 ===" -ForegroundColor Cyan
Write-Host "Dominio: campo.surveyorr.com.br" -ForegroundColor Cyan
Write-Host "API: https://surveyor-campo-api.kaualucasfrancasantos.workers.dev" -ForegroundColor Cyan

node --check app.js
node --check config.js
node --check sw.js
if ($LASTEXITCODE -ne 0) { throw "A validacao do frontend falhou." }

$RepoUrl = Read-Host "Cole a URL do repositorio vazio (ex.: https://github.com/usuario/surveyor-campo.git)"
if ([string]::IsNullOrWhiteSpace($RepoUrl)) { throw "URL do repositorio nao informada." }

if (-not (Test-Path ".git")) {
  git init
}

git branch -M main
$RemoteExists = git remote 2>$null | Select-String -Pattern "^origin$"
if ($RemoteExists) {
  git remote set-url origin $RepoUrl
} else {
  git remote add origin $RepoUrl
}

git add .
git diff --cached --quiet
if ($LASTEXITCODE -ne 0) {
  git commit -m "Publica Surveyor Campo v3.2.0"
}

git push -u origin main
if ($LASTEXITCODE -ne 0) { throw "Falha ao enviar para o GitHub." }

Write-Host "`nArquivos enviados para o GitHub." -ForegroundColor Green
Write-Host "Agora abra Settings > Pages e escolha: Deploy from a branch / main / root." -ForegroundColor Yellow
Write-Host "Depois informe o dominio personalizado: campo.surveyorr.com.br" -ForegroundColor Yellow
Pause
