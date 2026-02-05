$ErrorActionPreference = "SilentlyContinue"

$scriptDir = $PSScriptRoot
$handTrackingScript = Join-Path $scriptDir "main.py"

if (-not (Test-Path $handTrackingScript)) {
    Write-Host "Error: main.py not found at $handTrackingScript" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit
}

Write-Host "==================================================="
Write-Host "  HOLOINTERACT LAUNCHER"
Write-Host "==================================================="
Write-Host ""

# Start Python hand tracking in a separate visible window (like debug_app.bat does)
Write-Host "Starting Hand Tracking (main.py)..."
$pythonProcess = Start-Process -FilePath "cmd.exe" -ArgumentList "/c", "python", "`"$handTrackingScript`"" -WorkingDirectory $scriptDir -PassThru

# Wait for Python to initialize
Start-Sleep -Seconds 3

# Start Electron app in the same window
Write-Host "Starting 3D Viewer (Electron)..."
Set-Location $scriptDir
npm start

# When Electron closes, kill Python process
Write-Host "Viewer closed. Cleaning up..."
if ($pythonProcess -and -not $pythonProcess.HasExited) {
    Stop-Process -Id $pythonProcess.Id -Force -ErrorAction SilentlyContinue
}
Write-Host "Done."
