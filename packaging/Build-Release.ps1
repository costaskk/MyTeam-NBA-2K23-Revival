$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$Dist = Join-Path $Root 'dist'
$Release = Join-Path $Dist 'MyTEAM Revival 2K23 Setup'
$Payload = Join-Path $Release 'Payload'
$Zip = Join-Path $Dist 'MyTEAM-Revival-2K23-Setup.zip'
New-Item -ItemType Directory -Force -Path $Payload | Out-Null
Copy-Item -LiteralPath (Join-Path $Root 'app') -Destination $Payload -Recurse -Force
foreach ($Name in @('launcher.ps1', 'auto.ps1', 'overlay.ps1', 'MyTEAM Revival.cmd')) { Copy-Item -LiteralPath (Join-Path $Root $Name) -Destination $Payload -Force }
$Installer = Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) 'Install-MyTEAM-Revival.ps1'
Copy-Item -LiteralPath $Installer -Destination $Release -Force
@'
MyTEAM Revival 2K23 setup

1. Extract this ZIP on the Windows PC.
2. Open Windows PowerShell in the extracted folder and run: `powershell -NoProfile -ExecutionPolicy Bypass -File .\Install-MyTEAM-Revival.ps1`
3. Select the NBA 2K23 folder that contains manifest and 0A.
4. Choose an install location and optional desktop shortcut.

This package does not include NBA 2K23 game files or an original roster backup. The launcher creates a private roster backup from the selected game folder on first use. Your save and backup folders remain on that PC.
'@ | Set-Content -LiteralPath (Join-Path $Release 'README.txt') -Encoding utf8
if (Test-Path $Zip) { Remove-Item -LiteralPath $Zip -Force }
Compress-Archive -Path (Join-Path $Release '*') -DestinationPath $Zip -CompressionLevel Optimal
Write-Output "Built $Zip"
