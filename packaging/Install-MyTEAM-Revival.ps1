Add-Type -AssemblyName System.Windows.Forms
$ErrorActionPreference = 'Stop'
$Package = Split-Path -Parent $MyInvocation.MyCommand.Path
$Payload = Join-Path $Package 'Payload'
foreach ($Required in @('launcher.ps1', 'auto.ps1', 'overlay.ps1', 'MyTEAM Revival.cmd', 'app\index.html')) {
  if (-not (Test-Path (Join-Path $Payload $Required))) { [System.Windows.Forms.MessageBox]::Show("The installer package is missing $Required.", 'MyTEAM Revival setup', 'OK', 'Error') | Out-Null; exit 1 }
}

function Select-Folder([string]$Description, [string]$InitialPath) {
  $dialog = New-Object System.Windows.Forms.FolderBrowserDialog
  $dialog.Description = $Description
  $dialog.ShowNewFolderButton = $true
  if ($InitialPath -and (Test-Path $InitialPath)) { $dialog.SelectedPath = $InitialPath }
  if ($dialog.ShowDialog() -ne [System.Windows.Forms.DialogResult]::OK) { return $null }
  return $dialog.SelectedPath
}

$SteamGuess = 'C:\Program Files (x86)\Steam\steamapps\common\NBA 2K23'
$ValidGame = $null
while (-not $ValidGame) {
  $GamePath = Select-Folder 'Select the NBA 2K23 folder. It must contain manifest and 0A.' $SteamGuess
  if (-not $GamePath) { exit 0 }
  if ((Test-Path (Join-Path $GamePath 'manifest')) -and (Test-Path (Join-Path $GamePath '0A'))) { $ValidGame = (Resolve-Path $GamePath).Path }
  else { [System.Windows.Forms.MessageBox]::Show('That folder does not look like the NBA 2K23 install folder. Choose the folder containing manifest and 0A.', 'Choose the game folder', 'OK', 'Warning') | Out-Null }
}

$UserDocs = [Environment]::GetFolderPath('MyDocuments')
$InstallParent = Select-Folder 'Choose where to install MyTEAM Revival. A MyTEAM Revival 2K23 folder will be created here.' $UserDocs
if (-not $InstallParent) { exit 0 }
$InstallPath = Join-Path $InstallParent 'MyTEAM Revival 2K23'
if ((Test-Path $InstallPath) -and (Get-ChildItem -LiteralPath $InstallPath -Force | Measure-Object).Count -gt 0) {
  $answer = [System.Windows.Forms.MessageBox]::Show("Update this MyTEAM Revival install? Existing save and backup folders will be kept.`n`n$InstallPath", 'Update installation', 'YesNo', 'Question')
  if ($answer -ne [System.Windows.Forms.DialogResult]::Yes) { exit 0 }
}
New-Item -ItemType Directory -Force -Path $InstallPath | Out-Null
Copy-Item -LiteralPath (Join-Path $Payload 'app') -Destination $InstallPath -Recurse -Force
Copy-Item -LiteralPath (Join-Path $Payload 'launcher.ps1') -Destination $InstallPath -Force
Copy-Item -LiteralPath (Join-Path $Payload 'auto.ps1') -Destination $InstallPath -Force
Copy-Item -LiteralPath (Join-Path $Payload 'overlay.ps1') -Destination $InstallPath -Force
Copy-Item -LiteralPath (Join-Path $Payload 'MyTEAM Revival.cmd') -Destination $InstallPath -Force
$Settings = @{ game = $ValidGame } | ConvertTo-Json
[IO.File]::WriteAllText((Join-Path $InstallPath 'settings.json'), $Settings, [Text.UTF8Encoding]::new($false))

$Programs = [Environment]::GetFolderPath('Programs')
$StartFolder = Join-Path $Programs 'MyTEAM Revival 2K23'
New-Item -ItemType Directory -Force -Path $StartFolder | Out-Null
$PowerShell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$Shell = New-Object -ComObject WScript.Shell
foreach ($LinkPath in @((Join-Path $StartFolder 'MyTEAM Revival 2K23.lnk'))) {
  $Link = $Shell.CreateShortcut($LinkPath)
  $Link.TargetPath = $PowerShell
  $Link.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$(Join-Path $InstallPath 'launcher.ps1')`""
  $Link.WorkingDirectory = $InstallPath
  $Link.Description = 'MyTEAM Revival for NBA 2K23'
  $Link.Save()
}
$MakeDesktop = [System.Windows.Forms.MessageBox]::Show('Create a desktop shortcut too?', 'MyTEAM Revival setup', 'YesNo', 'Question')
if ($MakeDesktop -eq [System.Windows.Forms.DialogResult]::Yes) {
  $DesktopLink = $Shell.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'MyTEAM Revival 2K23.lnk'))
  $DesktopLink.TargetPath = $PowerShell
  $DesktopLink.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$(Join-Path $InstallPath 'launcher.ps1')`""
  $DesktopLink.WorkingDirectory = $InstallPath
  $DesktopLink.Description = 'MyTEAM Revival for NBA 2K23'
  $DesktopLink.Save()
}
$launch = [System.Windows.Forms.MessageBox]::Show("Installed successfully.`n`nThe NBA 2K23 folder was saved as:`n$ValidGame`n`nLaunch MyTEAM Revival now?", 'MyTEAM Revival setup', 'YesNo', 'Information')
if ($launch -eq [System.Windows.Forms.DialogResult]::Yes) { Start-Process $PowerShell -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-WindowStyle','Hidden','-File',('"' + (Join-Path $InstallPath 'launcher.ps1') + '"')) }
