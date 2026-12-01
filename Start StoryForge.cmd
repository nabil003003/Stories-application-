@echo off
setlocal
cd /d "%~dp0"

if not exist "apps\backend\.venv\Scripts\python.exe" (
    echo Install the StoryForge backend and local voices first. See README.md.
    pause
    exit /b 1
)
if not exist "apps\desktop\dist-hosted\index.html" (
    pushd "apps\desktop"
    call node_modules\.bin\vite.cmd build --mode hosted --outDir dist-hosted
    popd
)
if not exist "apps\desktop\dist-hosted\index.html" (
    echo The web build failed. Install the project dependencies and try again.
    pause
    exit /b 1
)

cd "apps\backend"
set "STORYFORGE_HOSTED=1"
set "STORYFORGE_PUBLIC_ORIGIN=http://127.0.0.1:8873"
set "STORYFORGE_DATA_DIR=storage/hosted-preview"
set "STORYFORGE_EXPORTS_DIR=storage/hosted-preview/exports"
set "STORYFORGE_WEB_DIST=../desktop/dist-hosted"
for /f %%I in ('.venv\Scripts\python.exe -c "import secrets; print(secrets.token_urlsafe(18))"') do set "STORYFORGE_INVITE_CODE=%%I"
echo.
echo StoryForge Studio: %STORYFORGE_PUBLIC_ORIGIN%
echo Invite code for new local accounts: %STORYFORGE_INVITE_CODE%
echo Keep this window open while using StoryForge.
echo.
.venv\Scripts\python.exe -m uvicorn app.hosted:app_factory --factory --host 127.0.0.1 --port 8873
if errorlevel 1 pause
