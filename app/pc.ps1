# What differs from PC to PC: where Steam keeps the game, which browser is there, what Windows can read.
# Loaded by launcher.ps1 and by the installer. Only looks, never changes anything.
$PcAppId = '1919590'; $PcRoster = 3843920; $PcBuild = '12944099'   # the last version of the game: size of its roster file and Steam's build number

function Test-GameDir([string]$Path) {
  if (-not $Path) { return $false }
  try { [IO.File]::Exists([IO.Path]::Combine($Path, 'manifest')) -and [IO.File]::Exists([IO.Path]::Combine($Path, '0A')) } catch { $false }
}
# What somebody typed or picked: quotes around it, a file inside it, the folder above it.
function Get-GameDir([string]$Path) {
  $p = "$Path".Trim().Trim('"').Trim(); if (-not $p) { return '' }
  try {
    if ([IO.File]::Exists($p)) { $p = [IO.Path]::GetDirectoryName($p) }
    foreach ($x in $p, [IO.Path]::Combine($p, 'NBA 2K23'), [IO.Path]::Combine($p, 'steamapps\common\NBA 2K23'), [IO.Path]::Combine($p, 'common\NBA 2K23')) { if (Test-GameDir $x) { return [IO.Path]::GetFullPath($x).TrimEnd('\', '/') } }
  } catch {}
  $p
}
function Get-SteamRoots {
  $r = @()
  foreach ($k in @(@('HKCU:\Software\Valve\Steam', 'SteamPath'), @('HKLM:\SOFTWARE\WOW6432Node\Valve\Steam', 'InstallPath'), @('HKLM:\SOFTWARE\Valve\Steam', 'InstallPath'))) {
    try { $v = (Get-ItemProperty -LiteralPath $k[0] -ErrorAction Stop).($k[1]); if ($v) { $r += [string]$v } } catch {}
  }
  foreach ($b in ${env:ProgramFiles(x86)}, $env:ProgramFiles) { if ($b) { $r += [IO.Path]::Combine($b, 'Steam') } }
  $r | ForEach-Object { $_.Replace('/', '\').TrimEnd('\') } | Select-Object -Unique
}
# Steam lists its libraries, on every drive, in one small text file.
function Get-SteamLibraries([string[]]$Roots) {
  $l = @()
  foreach ($r in $Roots) {
    $l += $r
    foreach ($f in 'steamapps\libraryfolders.vdf', 'config\libraryfolders.vdf') {
      $p = [IO.Path]::Combine($r, $f.Replace('\', [string][IO.Path]::DirectorySeparatorChar)); if (-not [IO.File]::Exists($p)) { continue }
      try { foreach ($m in [regex]::Matches([IO.File]::ReadAllText($p), '(?m)^\s*"(?:path|\d+)"\s+"([^"]*[\\/][^"]*)"')) { $l += $m.Groups[1].Value.Replace('\\', '\') } } catch {}
    }
  }
  $l | Where-Object { $_ } | Select-Object -Unique
}
function Find-Game([string[]]$Roots) {
  if (-not $Roots) { $Roots = @(Get-SteamRoots) }
  foreach ($l in @(Get-SteamLibraries $Roots)) {
    try {
      $apps = [IO.Path]::Combine($l, 'steamapps'); $names = @('NBA 2K23'); $acf = [IO.Path]::Combine($apps, "appmanifest_$PcAppId.acf")
      if ([IO.File]::Exists($acf) -and [IO.File]::ReadAllText($acf) -match '"installdir"\s+"([^"]+)"') { $names = @($Matches[1]) + $names }
      foreach ($n in $names) { $p = [IO.Path]::Combine([IO.Path]::Combine($apps, 'common'), $n); if (Test-GameDir $p) { return $p } }
    } catch {}
  }
  foreach ($k in 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall', 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall') {
    try { $p = [string](Get-ItemProperty -LiteralPath "$k\Steam App $PcAppId" -ErrorAction Stop).InstallLocation; if (Test-GameDir $p) { return $p } } catch {}
  }
  ''
}
# What Steam wrote down about the installed game: its language and its version.
function Get-GameFacts([string]$Game) {
  $o = @{ language = ''; build = '' }
  try {
    $f = [IO.Path]::Combine([IO.Path]::GetDirectoryName([IO.Path]::GetDirectoryName($Game)), "appmanifest_$PcAppId.acf"); if (-not [IO.File]::Exists($f)) { return $o }
    $t = [IO.File]::ReadAllText($f); if ($t -match '"language"\s+"([^"]+)"') { $o.language = $Matches[1].ToLowerInvariant() }; if ($t -match '"buildid"\s+"(\d+)"') { $o.build = $Matches[1] }
  } catch {}
  $o
}
# A browser that can show the app in a window of its own. Edge first, it comes with Windows.
function Find-AppBrowser {
  foreach ($n in 'msedge', 'chrome', 'brave', 'vivaldi') {
    foreach ($h in 'HKCU:', 'HKLM:') { try { $p = [string](Get-ItemProperty -LiteralPath "$h\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\$n.exe" -ErrorAction Stop).'(default)'; $p = $p.Trim('"'); if ($p -and [IO.File]::Exists($p)) { return $p } } catch {} }
    $sub = @{ msedge = 'Microsoft\Edge\Application'; chrome = 'Google\Chrome\Application'; brave = 'BraveSoftware\Brave-Browser\Application'; vivaldi = 'Vivaldi\Application' }[$n]
    foreach ($b in ${env:ProgramFiles(x86)}, $env:ProgramFiles, $env:LOCALAPPDATA) { if ($b) { $p = [IO.Path]::Combine([IO.Path]::Combine($b, $sub), "$n.exe"); if ([IO.File]::Exists($p)) { return $p } } }
  }
  ''
}
function Get-ReaderLanguages {
  try { [void][Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]; @([Windows.Media.Ocr.OcrEngine]::AvailableRecognizerLanguages | ForEach-Object { $_.LanguageTag }) } catch { @() }
}
# 'no': Windows refuses. 'busy': another program has the file open right now.
function Test-Writable([string]$File) {
  try { $s = [IO.File]::Open($File, [IO.FileMode]::Open, [IO.FileAccess]::ReadWrite, [IO.FileShare]::ReadWrite); $s.Dispose(); 'yes' } catch [UnauthorizedAccessException] { 'no' } catch { if ($_.Exception.GetBaseException() -is [UnauthorizedAccessException]) { 'no' } else { 'busy' } }
}
# The list for Settings. ok: 1 good, 0 needs a look, -1 stops a part of the app.
function Get-PcCheck([string]$Game, [string]$Root, $Slot, [string]$SlotError) {
  $out = New-Object Collections.ArrayList
  $add = { param($k, [int]$ok, $title, $text) [void]$out.Add([ordered]@{ k = $k; ok = $ok; title = $title; text = $text }) }
  $v = [Environment]::OSVersion.Version
  if ($v.Build -ge 19041) { & $add 'windows' 1 'Windows' "Build $($v.Build)." }
  elseif ($v.Build -ge 10240) { & $add 'windows' 0 'Windows' "Build $($v.Build). Everything works, but the tracker over the game shows up in the pictures the app takes. Windows 10 version 2004 or later avoids that." }
  else { & $add 'windows' -1 'Windows' 'NBA 2K23 games are read with a part of Windows that Windows 10 and 11 have. Scores have to be entered by hand here.' }
  if ($Slot) {
    & $add 'game' 1 'NBA 2K23' $Game
    if ($Slot.Length -eq $PcRoster) { & $add 'version' 1 'Game version' 'The last version of the game, the one this app was made for.' }
    else { & $add 'version' -1 'Game version' 'This is not the last version of NBA 2K23. In Steam, open its properties, then Installed Files, and verify the files.' }
    $w = Test-Writable $Slot.Archive
    if ($w -eq 'yes') { & $add 'write' 1 'Lineups into the game' 'The game folder can be written to.' }
    elseif ($w -eq 'busy') { & $add 'write' 0 'Lineups into the game' 'The game files are in use right now. Close NBA 2K23 and check again.' }
    else { & $add 'write' -1 'Lineups into the game' 'Windows does not let this app write to the game folder. Move the game to another Steam library, or give your Windows account full control of the NBA 2K23 folder.' }
    $f = Get-GameFacts $Game
    if ($f.language -eq 'english') { & $add 'language' 1 'Game language' 'English.' }
    elseif ($f.language) { & $add 'language' -1 'Game language' "The game is set to $($f.language). The app reads English menus. In Steam, open the properties of NBA 2K23, then Language, and choose English." }
    else { & $add 'language' 0 'Game language' 'Steam does not say which language the game uses. The app reads English menus.' }
  } else { & $add 'game' -1 'NBA 2K23' $(if ($Game) { "Not usable: $SlotError" } else { 'Not found on this PC. Choose its folder below.' }) }
  $l = @(Get-ReaderLanguages); $en = @($l | Where-Object { $_ -like 'en*' })
  if ($en.Count) { & $add 'reader' 1 'Text recognition' "Windows reads English ($($en[0]))." }
  elseif ($l.Count) { & $add 'reader' 0 'Text recognition' "Windows reads $($l -join ', ') but not English. Names and scores can be misread. In Windows Settings, under Time and language, add English (United States)." }
  else { & $add 'reader' -1 'Text recognition' 'Windows has no text recognition installed, so games cannot be set up and read. In Windows Settings, under Time and language, add English (United States).' }
  $b = Find-AppBrowser
  if ($b) { & $add 'browser' 1 'App window' ([IO.Path]::GetFileNameWithoutExtension($b)) } else { & $add 'browser' 0 'App window' 'Edge and Chrome are not here, so the app opens as a page of your browser.' }
  $st = Get-Process -Name 'steam' -ErrorAction SilentlyContinue | Select-Object -First 1; $path = ''; if ($st) { try { $path = [string]$st.Path } catch {} }
  $me = $false; try { $me = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator) } catch {}
  if ($st -and -not $path -and -not $me) { & $add 'steam' -1 'Steam' 'Steam runs as administrator, so Windows blocks the key presses of this app. Close Steam and start it the normal way.' }
  elseif ($st) { & $add 'steam' 1 'Steam' 'Running.' } else { & $add 'steam' 1 'Steam' 'Not running. It starts together with the game.' }
  try {
    Add-Type -AssemblyName System.Windows.Forms; $s = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $q = $s.Width / [math]::Max(1, $s.Height)
    if ([math]::Abs($q - 16 / 9) -lt .02) { & $add 'screen' 1 'Screen' 'Widescreen (16:9), the shape the reader was made with.' }
    else { & $add 'screen' 0 'Screen' 'Not 16:9. The reader looks for the menus by itself. If it gets lost, set NBA 2K23 to 1920x1080 or 1280x720 in its video settings.' }
  } catch {}
  try { $t = [IO.Path]::Combine([IO.Path]::Combine($Root, 'save'), "check_$PID.tmp"); [IO.File]::WriteAllText($t, 'x'); [IO.File]::Delete($t); & $add 'save' 1 'Saving' 'Your progress can be saved.' }
  catch { & $add 'save' -1 'Saving' 'Windows does not let the app write to its own folder. Install it somewhere else, for example in your user folder.' }
  try { $d = New-Object IO.DriveInfo ([IO.Path]::GetPathRoot($Root)); $gb = [math]::Floor($d.AvailableFreeSpace / 1GB); if ($gb -lt 1) { & $add 'space' -1 'Disk space' 'Less than 1 GB is free on the drive of the app.' } } catch {}
  ,@($out)
}
