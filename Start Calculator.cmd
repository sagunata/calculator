@echo off
setlocal
cd /d "%~dp0"

if not exist "frontend\dist\index.html" (
    call npm.cmd --prefix frontend ci
    if errorlevel 1 goto failed
    call npm.cmd --prefix frontend run build
    if errorlevel 1 goto failed
)

if not exist "bin\calculator.exe" (
    pushd backend
    go build -trimpath -o ..\bin\calculator.exe ./cmd/server
    if errorlevel 1 goto failed
    popd
)

echo Open http://127.0.0.1:8080 in your browser. Press Ctrl+C here to stop.
"bin\calculator.exe" -addr 127.0.0.1:8080 -static frontend/dist
if errorlevel 1 goto failed
exit /b 0

:failed
echo.
echo Check the error above. Source builds require Node.js, npm, and Go on PATH.
pause
exit /b 1
