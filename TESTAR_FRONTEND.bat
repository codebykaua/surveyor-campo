@echo off
cd /d "%~dp0"
echo O frontend usara a API local em http://localhost:8787.
echo Inicie primeiro api-cloudflare\TESTAR_LOCALMENTE.bat.
python -m http.server 8080
