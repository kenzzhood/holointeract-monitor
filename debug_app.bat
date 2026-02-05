@echo off
echo ===================================================
echo   HOLOINTERACT DEBUG MODE (WITH VISUAL EDITOR)
echo ===================================================
echo.
echo This mode includes a Unity-like GUI panel for
echo adjusting lighting, colors, and settings in real-time.
echo.

echo 1. Starting Python Hand Tracker...
start "PYTHON TRACKER (Do not close)" cmd /k "python main.py"
echo.
echo 2. Starting Electron Viewer with Debug GUI...
set DEBUG_MODE=1
start "ELECTRON VIEWER (Do not close)" cmd /k "set DEBUG_MODE=1 && npm start"
echo.
echo ===================================================
echo GUI CONTROLS:
echo   - Adjust light intensities with sliders
echo   - Change colors with color pickers
echo   - Select 3D models and videos from dropdowns
echo   - Click "Save to File" to save your settings
echo ===================================================
echo.
echo Close the windows when done.
pause
