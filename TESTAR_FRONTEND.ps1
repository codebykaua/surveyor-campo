$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
Write-Host "O frontend usara a API local em http://localhost:8787." -ForegroundColor Yellow
Write-Host "Inicie primeiro api-cloudflare/TESTAR_LOCALMENTE.ps1." -ForegroundColor Yellow
python -m http.server 8080
