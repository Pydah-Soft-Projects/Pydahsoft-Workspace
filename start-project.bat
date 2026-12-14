@echo off
echo Starting PydahSoft Backend...
start "Backend" cmd /c "cd /d C:\PYDAHSOFT\Pydahsoft-Workspace\backend && npm start"
timeout /t 3 >nul
echo Starting PydahSoft Frontend...
start "Frontend" cmd /c "cd /d C:\PYDAHSOFT\Pydahsoft-Workspace\frontend && npm run dev"
echo.
echo Both servers are starting in separate windows.
echo Backend:  http://localhost:5000
echo Frontend: http://localhost:5173
pause