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
Copy-Item -LiteralPath (Join-Path (Split-Path -Parent $Installer) 'Install MyTEAM Revival.cmd') -Destination $Release -Force
Copy-Item -LiteralPath (Join-Path (Split-Path -Parent $Installer) 'VERSION') -Destination $Payload -Force
@'
MyTEAM Revival 2K23 setup

1. Extract this whole ZIP to a folder.
2. Double-click "Install MyTEAM Revival.cmd". If Windows shows a blue window, choose More info, then Run anyway.
3. The installer finds NBA 2K23 through Steam. If it does not, choose the folder that contains manifest and 0A.
4. Choose where to install the app. An earlier install is found and updated.

Needs: Windows 10 or 11, NBA 2K23 on Steam set to English, and English text recognition in Windows.
In the app, Settings > This PC checks all of that.

This package does not include NBA 2K23 game files or an original roster backup. The launcher creates a private roster backup from the selected game folder on first use. Your save and backup folders remain on that PC.
'@ | Set-Content -LiteralPath (Join-Path $Release 'README.txt') -Encoding utf8
if (Test-Path $Zip) { Remove-Item -LiteralPath $Zip -Force }
Compress-Archive -Path (Join-Path $Release '*') -DestinationPath $Zip -CompressionLevel Optimal
Write-Output "Built $Zip"
