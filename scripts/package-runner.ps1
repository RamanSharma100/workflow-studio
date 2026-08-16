<#
.SYNOPSIS
    Builds and packages Workflow Runner into a standalone executable package for Windows.
.PARAMETER ApiUrl
    Default target API URL to bake into the package (default: http://localhost:4000)
.PARAMETER StudioUrl
    Default target Studio URL to bake into the package (default: http://localhost:5173)
.PARAMETER OutDir
    Output directory for packaged release (default: dist/workflow-runner-windows-x64)
.EXAMPLE
    .\scripts\package-runner.ps1 -ApiUrl "https://api.myworkflow.com" -StudioUrl "https://app.myworkflow.com"
#>

param (
    [string]$ApiUrl = "http://localhost:4000",
    [string]$StudioUrl = "http://localhost:5173",
    [string]$OutDir = "dist\workflow-runner-windows-x64",
    [switch]$Zip = $true
)

$ErrorActionPreference = "Stop"
$WorkspaceRoot = (Get-Item $PSScriptRoot).Parent.FullName
$RunnerDir = Join-Path $WorkspaceRoot "apps\runner"
$DistPath = Join-Path $WorkspaceRoot $OutDir

Write-Host "=========================================================" -ForegroundColor Cyan
Write-Host "  📦 Packaging Workflow Runner for Windows (x64)" -ForegroundColor Cyan
Write-Host "  📡 Target API:    $ApiUrl" -ForegroundColor Yellow
Write-Host "  🌐 Target Studio: $StudioUrl" -ForegroundColor Yellow
Write-Host "=========================================================" -ForegroundColor Cyan

# 1. Compile Release Binary
Write-Host "`n[*] Compiling optimized release binary with Cargo..." -ForegroundColor Green
Push-Location $RunnerDir
try {
    cargo build --release
} finally {
    Pop-Location
}

$ExeSource = Join-Path $RunnerDir "target\release\workflow-runner.exe"
if (-not (Test-Path $ExeSource)) {
    Write-Error "Release executable not found at $ExeSource!"
}

# 2. Create Distribution Directory
Write-Host "[*] Creating distribution directory: $DistPath" -ForegroundColor Green
if (Test-Path $DistPath) {
    Remove-Item $DistPath -Recurse -Force
}
New-Item -ItemType Directory -Path $DistPath -Force | Out-Null

# 3. Copy Executable
Copy-Item $ExeSource (Join-Path $DistPath "workflow-runner.exe") -Force

# 4. Copy Scripts & Templates
$TemplatesDir = Join-Path $WorkspaceRoot "scripts\install-templates"
Copy-Item (Join-Path $TemplatesDir "install.bat") $DistPath -Force
Copy-Item (Join-Path $TemplatesDir "start-runner.bat") $DistPath -Force

# 5. Create Pre-configured .env
$EnvContent = @"
# Workflow Runner Agent Environment Configuration
# Automatically connected to target environment on startup
WORKFLOW_API_URL=$ApiUrl
STUDIO_URL=$StudioUrl
"@
Set-Content -Path (Join-Path $DistPath ".env") -Value $EnvContent -Encoding utf8

# 6. Create README
$ReadmeContent = @"
=========================================================
  Workflow Studio Runner Agent - Standalone Package
=========================================================

QUICK START:
1. Double-click 'install.bat' to verify or adjust server URL.
2. Run 'start-runner.bat' or 'workflow-runner.exe' to connect.

CONFIGURATION:
- Edit '.env' file directly to switch environments:
    WORKFLOW_API_URL=$ApiUrl
    STUDIO_URL=$StudioUrl

- Or run via command line with flags:
    workflow-runner.exe --api-url=https://your-api.com
"@
Set-Content -Path (Join-Path $DistPath "README.txt") -Value $ReadmeContent -Encoding utf8

# 7. Zip Archive
if ($Zip) {
    $ZipPath = "$DistPath.zip"
    Write-Host "[*] Creating zip archive: $ZipPath" -ForegroundColor Green
    if (Test-Path $ZipPath) { Remove-Item $ZipPath -Force }
    Compress-Archive -Path "$DistPath\*" -DestinationPath $ZipPath -Force
    Write-Host "`n✅ Standalone zip created: $ZipPath" -ForegroundColor Cyan
}

Write-Host "`n🎉 Package successfully generated at: $DistPath" -ForegroundColor Green
Write-Host "   You can distribute this folder or zip to any remote Windows machine!" -ForegroundColor Green
