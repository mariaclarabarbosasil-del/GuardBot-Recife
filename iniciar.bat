@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ======================================================
echo  GuardBot Recife 3D — Servidor HTTP Local (Porta 8080)
echo ======================================================
echo Abrindo http://127.0.0.1:8080 no navegador...
echo Pressione Ctrl+C para encerrar o servidor.
echo.
start "" "http://127.0.0.1:8080"
jwebserver -p 8080
