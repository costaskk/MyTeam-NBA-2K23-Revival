# Installs or updates MyTEAM Revival. Double-click "Install MyTEAM Revival.cmd", which starts this file.
# Without windows: -Game <NBA 2K23 folder> -To <folder for the app> -Quiet
param([string]$Game = '', [string]$To = '', [switch]$Quiet)
Add-Type -AssemblyName System.Windows.Forms
$ErrorActionPreference = 'Stop'
$Package = Split-Path -Parent $MyInvocation.MyCommand.Path
$Payload = Join-Path $Package 'Payload'
$Name = 'MyTEAM Revival 2K23'
function Show-Text([string]$Text, [string]$Title = 'MyTEAM Revival setup', [string]$Buttons = 'OK', [string]$Icon = 'Information') {
  if ($Quiet) { Write-Host $Text; return 'None' }
  $top = New-Object System.Windows.Forms.Form -Property @{ TopMost = $true }; try { [string][System.Windows.Forms.MessageBox]::Show($top, $Text, $Title, $Buttons, $Icon) } finally { $top.Dispose() }
}
function Select-Folder([string]$Description, [string]$InitialPath) {
  $dialog = New-Object System.Windows.Forms.FolderBrowserDialog
  $dialog.Description = $Description
  $dialog.ShowNewFolderButton = $true
  if ($InitialPath -and (Test-Path -LiteralPath $InitialPath)) { $dialog.SelectedPath = $InitialPath }
  $top = New-Object System.Windows.Forms.Form -Property @{ TopMost = $true }
  try { if ($dialog.ShowDialog($top) -ne [System.Windows.Forms.DialogResult]::OK) { return $null } } finally { $top.Dispose() }
  return $dialog.SelectedPath
}
# The folder of an earlier install, from its entry in the Start menu.
function Find-Install {
  $lnk = Join-Path (Join-Path ([Environment]::GetFolderPath('Programs')) $Name) "$Name.lnk"
  if (-not (Test-Path -LiteralPath $lnk)) { return '' }
  try { $dir = [string](New-Object -ComObject WScript.Shell).CreateShortcut($lnk).WorkingDirectory; if ($dir -and (Test-Path -LiteralPath (Join-Path $dir 'launcher.ps1'))) { return $dir } } catch {}
  ''
}
function Add-Link([string]$Path, [string]$Dir) {
  $exe = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
  $link = (New-Object -ComObject WScript.Shell).CreateShortcut($Path)
  $link.TargetPath = $exe
  $link.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$(Join-Path $Dir 'launcher.ps1')`""
  $link.WorkingDirectory = $Dir
  $link.Description = 'MyTEAM Revival for NBA 2K23'
  $link.Save()
}
try {
  foreach ($Required in @('launcher.ps1', 'auto.ps1', 'overlay.ps1', 'MyTEAM Revival.cmd', 'app\index.html', 'app\pc.ps1')) {
    if (-not (Test-Path -LiteralPath (Join-Path $Payload $Required))) { throw "The package is missing $Required. Extract the whole ZIP first, then start the installer from the extracted folder." }
  }
  . (Join-Path $Payload 'app\pc.ps1')

  # 1. The game: what was given, else what Steam says, else the owner picks it.
  $Found = if ($Game) { Get-GameDir $Game } else { Find-Game }
  if ($Quiet) { if (-not (Test-GameDir $Found)) { throw 'NBA 2K23 was not found. Give its folder with -Game.' } }
  elseif (Test-GameDir $Found) {
    $a = Show-Text "NBA 2K23 was found here:`n`n$Found`n`nUse this folder?" 'NBA 2K23 found' 'YesNoCancel' 'Question'
    if ($a -eq 'Cancel') { exit 0 }; if ($a -ne 'Yes') { $Found = '' }
  }
  while (-not (Test-GameDir $Found)) {
    $p = Select-Folder 'Select the NBA 2K23 folder. It must contain manifest and 0A.' ''
    if (-not $p) { exit 0 }
    $Found = Get-GameDir $p
    if (-not (Test-GameDir $Found)) { [void](Show-Text 'That folder does not look like the NBA 2K23 install folder. Choose the folder containing manifest and 0A. In Steam: right-click NBA 2K23, Manage, Browse local files.' 'Choose the game folder' 'OK' 'Warning') }
  }

  # 2. The place for the app: an earlier install, else the owner's choice.
  $InstallPath = ''
  if ($To) { $InstallPath = Join-Path ([IO.Path]::GetFullPath($To)) $Name }
  elseif (-not $Quiet) {
    $before = Find-Install
    if ($before) {
      $a = Show-Text "Update this MyTEAM Revival? Your save and backup folders are kept.`n`n$before`n`nChoose No to install it somewhere else." 'Update' 'YesNoCancel' 'Question'
      if ($a -eq 'Cancel') { exit 0 }; if ($a -eq 'Yes') { $InstallPath = $before }
    }
  }
  if (-not $InstallPath) {
    if ($Quiet) { throw 'Give the folder for the app with -To.' }
    # The user's own folder: OneDrive and the protected folders of Windows both get in the way of saving inside Documents.
    $p = Select-Folder "Choose where to install MyTEAM Revival. A $Name folder will be created here." ([Environment]::GetFolderPath('UserProfile'))
    if (-not $p) { exit 0 }
    $InstallPath = if ((Split-Path -Leaf $p) -eq $Name) { $p } else { Join-Path $p $Name }
    if ((Test-Path -LiteralPath $InstallPath) -and @(Get-ChildItem -LiteralPath $InstallPath -Force).Count -gt 0) {
      if ((Show-Text "Update this MyTEAM Revival? Your save and backup folders are kept.`n`n$InstallPath" 'Update' 'YesNo' 'Question') -ne 'Yes') { exit 0 }
    }
  }
  try {
    [void][IO.Directory]::CreateDirectory($InstallPath); $probe = Join-Path $InstallPath "write_$PID.tmp"; [IO.File]::WriteAllText($probe, 'x'); [IO.File]::Delete($probe)
  } catch { throw "Windows does not let the installer write to $InstallPath. Choose another folder, for example your user folder." }

  # 3. The files. save and backup are not part of the package, so they stay as they are.
  Copy-Item -LiteralPath (Join-Path $Payload 'app') -Destination $InstallPath -Recurse -Force
  foreach ($f in 'launcher.ps1', 'auto.ps1', 'overlay.ps1', 'MyTEAM Revival.cmd', 'VERSION') { $s = Join-Path $Payload $f; if (Test-Path -LiteralPath $s) { Copy-Item -LiteralPath $s -Destination $InstallPath -Force } }
  # Files out of a downloaded ZIP carry a mark that can make Windows refuse them.
  try { Get-ChildItem -LiteralPath $InstallPath -Filter '*.ps1' -File | Unblock-File; Get-ChildItem -LiteralPath (Join-Path $InstallPath 'app') -Filter '*.ps1' -File | Unblock-File; Unblock-File -LiteralPath (Join-Path $InstallPath 'MyTEAM Revival.cmd') } catch {}
  [IO.File]::WriteAllText((Join-Path $InstallPath 'settings.json'), (@{ game = $Found } | ConvertTo-Json), (New-Object Text.UTF8Encoding $false))
  if ($Quiet) { Write-Host "Installed to $InstallPath"; exit 0 }

  # 4. Shortcuts.
  $StartFolder = Join-Path ([Environment]::GetFolderPath('Programs')) $Name
  [void][IO.Directory]::CreateDirectory($StartFolder)
  Add-Link (Join-Path $StartFolder "$Name.lnk") $InstallPath
  $desk = Join-Path ([Environment]::GetFolderPath('Desktop')) "$Name.lnk"
  if (Test-Path -LiteralPath $desk) { Add-Link $desk $InstallPath }
  elseif ((Show-Text 'Create a desktop shortcut too?' 'MyTEAM Revival setup' 'YesNo' 'Question') -eq 'Yes') { Add-Link $desk $InstallPath }

  # 5. What this PC still needs, in plain words.
  $need = ''
  try { $l = @(Get-ReaderLanguages); if (-not @($l | Where-Object { $_ -like 'en*' }).Count) { $need += "`n- Add English (United States) in Windows Settings under Time and language, so the app can read the game." }; $g = (Get-GameFacts $Found).language; if ($g -and $g -ne 'english') { $need += "`n- Set NBA 2K23 to English in Steam (Properties, Language). It is set to $g now." } } catch {}
  $text = "Installed.`n`nNBA 2K23: $Found`nMyTEAM Revival: $InstallPath"; if ($need) { $text += "`n`nStill to do:$need`n`nSettings, This PC in the app shows the whole list." }
  if ((Show-Text "$text`n`nStart MyTEAM Revival now?" 'MyTEAM Revival setup' 'YesNo' 'Information') -eq 'Yes') {
    Start-Process (Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe') -WindowStyle Hidden -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', ('"' + (Join-Path $InstallPath 'launcher.ps1') + '"'))
  }
} catch {
  [void](Show-Text $_.Exception.Message 'MyTEAM Revival setup' 'OK' 'Error'); exit 1
}
