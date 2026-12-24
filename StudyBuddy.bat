@echo off
title StudyBuddy Launcher

echo Starting StudyBuddy Backend...
start "StudyBuddy Backend" cmd /k "cd /d D:\studybuddy\backend && node server.js"

timeout /t 3 /nobreak >nul

echo Starting StudyBuddy Frontend...
start "StudyBuddy Frontend" cmd /k "cd /d D:\studybuddy\frontend && npm run dev"

timeout /t 5 /nobreak >nul

echo Opening StudyBuddy...
start http://localhost:5173

exit