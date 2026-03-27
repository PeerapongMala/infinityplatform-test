@echo off
echo.
echo ============================================
echo    ConnextFX Task - Docker Deployment
echo ============================================
echo.

REM Get Git commit hash
for /f %%i in ('git rev-parse --short^=7 HEAD') do set GIT_HASH=%%i

echo Current Git Hash: %GIT_HASH%
echo.

REM Registry and image configuration
set REGISTRY=sgccr.ccs.tencentyun.com
set IMAGE_NAME=connextfx-website/cnx-revam
set FULL_IMAGE=%REGISTRY%/%IMAGE_NAME%

echo Building Docker image for Linux/AMD64...
echo.

REM Build for Linux/AMD64 (no cache to ensure fresh build)
docker buildx build --no-cache --platform linux/amd64 ^
  --build-arg BUILD_DATE="%date% %time%" ^
  --build-arg GIT_COMMIT_SHA=%GIT_HASH% ^
  -t %FULL_IMAGE%:%GIT_HASH% --load .

IF %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Docker build failed!
    pause
    exit /b 1
)

echo.
echo Tagging image as latest...
docker tag %FULL_IMAGE%:%GIT_HASH% %FULL_IMAGE%:latest

echo.
echo Pushing to Tencent Container Registry...
echo.

REM Push commit hash version
echo Pushing %FULL_IMAGE%:%GIT_HASH%...
docker push %FULL_IMAGE%:%GIT_HASH%

IF %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Failed to push commit hash version!
    echo Please check if you're logged in: docker login %REGISTRY%
    pause
    exit /b 1
)

REM Push latest version
echo.
echo Pushing %FULL_IMAGE%:latest...
docker push %FULL_IMAGE%:latest

IF %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Failed to push latest version!
    pause
    exit /b 1
)

echo.
echo ============================================
echo    Deployment Successful!
echo ============================================
echo.
echo Deployed: %FULL_IMAGE%:%GIT_HASH%
echo Tagged as: %FULL_IMAGE%:latest
echo.
echo You can now update your server to use this new version.
echo.
pause
