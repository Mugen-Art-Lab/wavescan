@echo off
setlocal
if "%~1"=="" (
  echo Drag the folder with the three original Wavescan PNGs onto this CMD.
  pause
  exit /b 1
)
set "WAVESCAN_WGC_FIXTURES=%~f1"
pushd "%~dp0"
".\node.exe" ".\node_modules\vitest\vitest.mjs" run --config vitest.fixtures.config.ts tests/wgcComparison.fixtures.ts
set "result=%ERRORLEVEL%"
popd
pause
exit /b %result%
