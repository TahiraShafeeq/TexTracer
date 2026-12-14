@echo off
title TexTracer Database Initializer
echo ========================================================
echo Initializing Local PostgreSQL Database for TexTracer
echo (Run this ONCE if PostgreSQL is freshly installed)
echo ========================================================
cd backend
npm run db:init
pause
