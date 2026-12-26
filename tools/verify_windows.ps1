# Tries the packaged app on a Windows PC that has never seen it, with a stand-in for the game (no game files needed).
# powershell -NoProfile -ExecutionPolicy Bypass -File tools\verify_windows.ps1   (Windows PowerShell 5.1, after packaging\Build-Release.ps1)
# -Part app: installer, launcher and tracker. -Part screens: the reader. Both by default.
param([ValidateSet('all', 'app', 'screens')][string]$Part = 'all', [string]$Temp = (Join-Path ([IO.Path]::GetTempPath()) "mtr-verify-$PID"))
$ErrorActionPreference = 'Stop'; $Repo = Split-Path -Parent $PSScriptRoot; $script:Bad = 0; $script:Mine = @()
function Ok([string]$n, $c, [string]$x = '') { if ($c) { Write-Host "ok   $n $x" } else { $script:Bad++; Write-Host "FAIL $n $x" } }
$ps = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
# Letters outside every single code page, a space and brackets, all of which are allowed in folder names. Built from numbers so this file stays ASCII.
$odd = 'Spiele ' + [char]0xF6 + [char]0x3B1 + [char]0x17C + [char]0x6F22 + ' [2]'
$lib = [IO.Path]::Combine($Temp, "Library $odd"); $game = [IO.Path]::Combine($lib, 'steamapps\common\NBA 2K23'); $steam = [IO.Path]::Combine($Temp, 'Steam')
foreach ($d in $game, [IO.Path]::Combine($steam, 'steamapps')) { [void][IO.Directory]::CreateDirectory($d) }

# ---------- a stand-in for the game: the list of files and one archive with an empty roster of the right size ----------
function New-Archive([string]$Dir, [int]$Length) {
  $at = 65536; $b = New-Object byte[] ($at + $Length + 4096)
  [BitConverter]::GetBytes([int]1).CopyTo($b, 0x10); [BitConverter]::GetBytes([long]($b.Length / 8)).CopyTo($b, 0x30); [Text.Encoding]::ASCII.GetBytes('0A').CopyTo($b, 0x40)
  [byte[]](0x50, 0x4B, 3, 4) | ForEach-Object -Begin { $i = $at } -Process { $b[$i++] = $_ }; [Text.Encoding]::ASCII.GetBytes('roster.RDAT').CopyTo($b, $at + 30)
  [IO.File]::WriteAllBytes([IO.Path]::Combine($Dir, '0A'), $b); [IO.File]::WriteAllText([IO.Path]::Combine($Dir, 'manifest'), "0A roster.iff $($at / 8) $($Length / 8)`r`n")
}
New-Archive $game 3843920
[IO.File]::WriteAllText([IO.Path]::Combine($lib, 'steamapps\appmanifest_1919590.acf'), "`"AppState`"`n{`n`t`"installdir`"`t`t`"NBA 2K23`"`n`t`"buildid`"`t`t`"12944099`"`n`t`"UserConfig`"`n`t{`n`t`t`"language`"`t`t`"english`"`n`t}`n}")
[IO.File]::WriteAllText([IO.Path]::Combine($steam, 'steamapps\libraryfolders.vdf'), "`"libraryfolders`"`n{`n`t`"0`"`n`t{`n`t`t`"path`"`t`t`"$($steam.Replace('\', '\\'))`"`n`t}`n`t`"1`"`n`t{`n`t`t`"path`"`t`t`"$($lib.Replace('\', '\\'))`"`n`t`t`"apps`"`n`t`t{`n`t`t`t`"1919590`"`t`t`"99`"`n`t`t}`n`t}`n}")

try {
  # ---------- 1. finding the game ----------
  . (Join-Path $Repo 'app\pc.ps1')
  Ok 'finds the game in a second Steam library' ((Find-Game @($steam)) -eq $game)
  Ok 'accepts a file inside the game folder' ((Get-GameDir "`"$game\manifest`"") -eq $game)
  Ok 'accepts the Steam library' ((Get-GameDir $lib) -eq $game)
  Ok 'reads the language of the game' ((Get-GameFacts $game).language -eq 'english')
  Ok 'does not make up a game' (-not (Get-GameDir '') -and -not (Test-GameDir $Temp))

  # ---------- 2. the package and its installer ----------
  $zip = Join-Path $Repo 'dist\MyTEAM-Revival-2K23-Setup.zip'; if (-not (Test-Path $zip)) { & (Join-Path $Repo 'packaging\Build-Release.ps1') | Out-Null }
  $out = [IO.Path]::Combine($Temp, 'Download'); Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::ExtractToDirectory($zip, $out)
  $cmd = @(Get-ChildItem -LiteralPath $out -Recurse -Filter 'Install MyTEAM Revival.cmd')[0]; Ok 'the package has a double-click installer' $cmd
  $to = [IO.Path]::Combine($Temp, "Apps $odd"); $app = [IO.Path]::Combine($to, 'MyTEAM Revival 2K23')
  # Marks every file the way a browser marks a download.
  Get-ChildItem -LiteralPath $out -Recurse -File | Where-Object { $_.Extension -in '.ps1', '.cmd' } | ForEach-Object { Set-Content -LiteralPath $_.FullName -Stream Zone.Identifier -Value "[ZoneTransfer]`r`nZoneId=3" }
  function Install { $p = Start-Process $ps -PassThru -Wait -WindowStyle Hidden -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$($cmd.DirectoryName)\Install-MyTEAM-Revival.ps1`"", '-Quiet', '-Game', "`"$game`"", '-To', "`"$to`""; $p.ExitCode }
  Ok 'installs' ((Install) -eq 0); Ok 'the files are there' ((Test-Path -LiteralPath "$app\launcher.ps1") -and (Test-Path -LiteralPath "$app\app\index.html") -and (Test-Path -LiteralPath "$app\VERSION"))
  Ok 'the download marks are gone' (-not @(Get-ChildItem -LiteralPath "$app\app" -Filter '*.ps1' | Where-Object { Get-Item -LiteralPath $_.FullName -Stream Zone.Identifier -ErrorAction SilentlyContinue }).Count)
  [void][IO.Directory]::CreateDirectory("$app\save"); [IO.File]::WriteAllText("$app\save\collection.json", '{"v":2,"mt":777}')
  Ok 'updates over itself and keeps the save' ((Install) -eq 0 -and [IO.File]::ReadAllText("$app\save\collection.json") -eq '{"v":2,"mt":777}' -and -not (Test-Path -LiteralPath "$app\app\app"))
  foreach ($f in @(Get-ChildItem -LiteralPath $app -Filter '*.ps1') + @(Get-ChildItem -LiteralPath "$app\app" -Filter '*.ps1')) { $e = $null; [void][Management.Automation.Language.Parser]::ParseFile($f.FullName, [ref]$null, [ref]$e); Ok "Windows PowerShell reads $($f.Name)" (-not $e.Count) "$($e | Select-Object -First 1)" }

  if ($Part -ne 'screens') {
  # ---------- 3. the launcher, also under other regional settings and with its port taken ----------
  function Ask([int]$Port, [string]$Path, $Body) { $q = @{ Uri = "http://localhost:$Port/$Path"; Headers = @{ 'X-MT' = '1' }; UseBasicParsing = $true; TimeoutSec = 30 }; if ($null -ne $Body) { $q.Method = 'Post'; $q.Body = [Text.Encoding]::UTF8.GetBytes($Body) }; $r = Invoke-WebRequest @q; $m = New-Object IO.MemoryStream; $r.RawContentStream.Position = 0; $r.RawContentStream.CopyTo($m); [Text.Encoding]::UTF8.GetString($m.ToArray()) }
  function Start-App([string]$Culture, [int]$Port, [switch]$Window) {
    $boot = [IO.Path]::Combine($Temp, "boot-$Culture.ps1"); $more = if ($Window) { '' } else { ' -NoBrowser' }
    [IO.File]::WriteAllText($boot, "[Threading.Thread]::CurrentThread.CurrentCulture = '$Culture'; [Threading.Thread]::CurrentThread.CurrentUICulture = '$Culture'`r`n& '$($app.Replace("'", "''"))\launcher.ps1' -Port $Port$more", (New-Object Text.UTF8Encoding $true))
    $p = Start-Process $ps -PassThru -WindowStyle Hidden -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$boot`""; $script:Mine += $p; $p
  }
  function Wait-App([int]$Port) { $t = [DateTime]::Now.AddSeconds(60); while ([DateTime]::Now -lt $t) { try { return (Ask $Port 'api/info' | ConvertFrom-Json) } catch { Start-Sleep -Milliseconds 500 } }; $null }
  $port = 2399
  foreach ($c in 'en-US', 'tr-TR', 'de-DE', 'ar-SA', 'ja-JP') {
    $port++; $p = Start-App $c $port; $i = Wait-App $port
    Ok "$c`: starts and finds the game" ($i -and $i.found -and $i.game -eq $game) "$($i.error)"
    if (-not $i) { continue }
    try { Ok "$c`: shows the page" ((Ask $port '') -match '<title>') } catch { Ok "$c`: shows the page" $false $_.Exception.Message }
    $k = Ask $port 'api/check' | ConvertFrom-Json; $h = @{}; foreach ($x in $k.checks) { $h[$x.k] = $x }
    Ok "$c`: checks this PC" (@($k.checks).Count -ge 9 -and $h.game.ok -eq 1 -and $h.version.ok -eq 1 -and $h.write.ok -eq 1 -and $h.language.ok -eq 1 -and $h.save.ok -eq 1) (($k.checks | ForEach-Object { "$($_.k)=$($_.ok)" }) -join ' ')
    Ok "$c`: keeps the save" ((Ask $port 'api/state' | ConvertFrom-Json).mt -eq 777)
    # The two clubs of a career: a file each, the one before is kept, no other name is taken.
    [void](Ask $port 'api/club?k=career' '{"mt":1,"career":{"s":3}}'); [void](Ask $port 'api/club?k=career' '{"mt":2,"career":{"s":9}}'); $o = Ask $port 'api/club?k=career' | ConvertFrom-Json
    Ok "$c`: keeps a second club" ($o.mt -eq 2 -and $o.career.s -eq 9 -and (Ask $port 'api/club?k=main' | ConvertFrom-Json).empty -and (Ask $port 'api/state' | ConvertFrom-Json).mt -eq 777)
    $no = $false; try { [void](Ask $port 'api/club?k=..%5Cstate' '{"mt":3,"x":"yyyy"}') } catch { $no = $true }; Ok "$c`: refuses another name for it" $no
    if ($c -eq 'tr-TR') {
      $r = Ask $port 'api/game' (@{ game = "$game\0A" } | ConvertTo-Json) | ConvertFrom-Json; Ok 'a picked file becomes its folder' ($r.ok -and $r.game -eq $game)
      $r = Ask $port 'api/game' (@{ game = $Temp } | ConvertTo-Json) | ConvertFrom-Json; Ok 'a wrong folder is refused in words' (-not $r.ok -and $r.error)
      $r = Ask $port 'api/game' (@{ game = $lib } | ConvertTo-Json) | ConvertFrom-Json; Ok 'and the right one accepted again' $r.ok
    }
    if ($c -eq 'de-DE') {
      try { [void](Ask $port 'api/overlay' '{}') } catch { Ok 'the tracker is asked for' $false $_.Exception.Message }
      $t = [DateTime]::Now.AddSeconds(40); $o = $null; $f = "$app\save\overlay_state.json"; while (-not (Test-Path -LiteralPath $f) -and [DateTime]::Now -lt $t) { Start-Sleep -Milliseconds 500 }
      Start-Sleep 2; $o = Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.CommandLine -like '*overlay.ps1*' }; $e = "$app\save\overlay-error.log"
      Ok 'the tracker opens without errors' ($o -and (Test-Path -LiteralPath $f) -and -not (Test-Path -LiteralPath $e)) "process $([bool]$o) state $(Test-Path -LiteralPath $f) $(if (Test-Path -LiteralPath $e) { [IO.File]::ReadAllText($e) })"
    }
    try { [void](Ask $port 'api/quit' '{}') } catch {}; Ok "$c`: closes" ($p.WaitForExit(20000))
  }
  # Another program on the port: the app has to take the next one and not hand the owner a stranger's page.
  $l = New-Object Net.HttpListener; $l.Prefixes.Add('http://localhost:2410/'); $l.Start()
  $p = Start-App 'en-US' 2410 -Window; $t = [DateTime]::Now.AddSeconds(60); $i = $null; $wait = $l.BeginGetContext($null, $null)
  while (-not $i -and [DateTime]::Now -lt $t) { if ($wait.AsyncWaitHandle.WaitOne(200)) { $x = $l.EndGetContext($wait); $x.Response.StatusCode = 404; $x.Response.Close(); $wait = $l.BeginGetContext($null, $null) }; try { $i = Ask 2411 'api/info' | ConvertFrom-Json } catch {} }
  Ok 'moves on when its port is taken' ($i -and $i.found); try { [void](Ask 2411 'api/quit' '{}') } catch {}; [void]$p.WaitForExit(20000); $l.Close()

  }
  if ($Part -ne 'app') {
  # ---------- 4. reading the screen: a drawn menu, a pause screen and a scoreboard on many screen shapes ----------
  $src = [IO.File]::ReadAllText("$app\auto.ps1"); $cut = $src.IndexOf("if (`$Role -eq 'stats') {"); if ($cut -lt 0) { throw 'auto.ps1 has changed' }
  $rig = [IO.Path]::Combine($Temp, 'rig'); [void][IO.Directory]::CreateDirectory("$rig\save"); [IO.File]::WriteAllText("$app\auto-part.ps1", $src.Substring(0, $cut)); . "$app\auto-part.ps1" -Root $rig
  Ok 'Windows reads text here' $Ocr "$(if ($Ocr) { $Ocr.RecognizerLanguage.LanguageTag })"
  function Get-Game { [pscustomobject]@{ Id = 1 } }; function Test-Front($g) { $true }; function Get-Pic($g) { $script:Now.Clone() }
  function New-Pic([int]$W, [int]$H, [string]$What, [string]$Place) {
    $b = New-Object Drawing.Bitmap $W, $H, ([Drawing.Imaging.PixelFormat]::Format32bppArgb); $g = [Drawing.Graphics]::FromImage($b); $g.Clear([Drawing.Color]::Black); $g.TextRenderingHint = 'AntiAlias'
    $q = $W / $H; $w2 = $W; $h2 = $H; if ($Place -ne 'fill') { if ($q -gt 16 / 9) { $w2 = $H * 16 / 9 } else { $h2 = $W * 9 / 16 } }; $x0 = ($W - $w2) / 2; $y0 = ($H - $h2) / 2; if ($Place -eq 'end') { $x0 *= 2; $y0 *= 2 }
    $br = New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(24, 28, 52)); $g.FillRectangle($br, [single]$x0, [single]$y0, [single]$w2, [single]$h2); $br.Dispose()
    $L = @{ main = @(@('MyCAREER', .06, .34, .04), @('MyTEAM', .06, .42, .04), @('MyNBA', .06, .50, .04), @('PLAY NOW', .06, .58, .04), @('FEATURES', .06, .66, .04), @('EXIT', .06, .74, .04))
      pause = @(@('QTR 2 TIME 1:00', .31, .05, .03), @('RESUME', .08, .255, .026), @('GAME STATS', .24, .255, .026), @('REPLAY', .42, .255, .026), @('TIMEOUT', .55, .255, .026), @('CAMERA', .68, .255, .026), @('QUIT', .85, .255, .026))
      board = @(@('CLE', .848, .815, .03), @('54', .915, .815, .03), @('LAL', .848, .866, .03), @('61', .915, .866, .03), @('3rd', .822, .914, .024), @('2:41', .862, .914, .024)) }[$What]
    foreach ($t in $L) { $f = New-Object Drawing.Font 'Arial', ([single]($t[3] * $h2)), ([Drawing.FontStyle]::Bold), ([Drawing.GraphicsUnit]::Pixel); $g.DrawString($t[0], $f, [Drawing.Brushes]::White, [single]($x0 + $t[1] * $w2), [single]($y0 + $t[2] * $h2)); $f.Dispose() }
    $g.Dispose(); $b
  }
  if ($Ocr) {
    foreach ($s in @(1280, 720, 'mid'), @(1600, 900, 'mid'), @(1920, 1080, 'mid'), @(2560, 1440, 'mid'), @(3840, 2160, 'mid'), @(2560, 1080, 'mid'), @(3440, 1440, 'mid'), @(3440, 1440, 'fill'), @(5120, 1440, 'mid'), @(1920, 1200, 'mid'), @(1920, 1200, 'fill'), @(1280, 1024, 'mid')) {
      $script:Views = @{}; $got = @()
      foreach ($k in 'main', 'pause') { $script:Now = New-Pic $s[0] $s[1] $k $s[2]; $r = ''; for ($n = 0; $n -lt 4; $n++) { $v = Look; if ($v) { $r = Find-Screen $v.W; if ($r -eq $k) { break } } }; $got += $r; $script:Now.Dispose() }
      $script:Now = New-Pic $s[0] $s[1] 'board' $(if ($s[2] -eq 'mid') { 'mid' } else { 'end' }); $r = $null; for ($n = 0; $n -lt 9 -and -not $r; $n++) { $r = Look-Bug 'cl' }; if (-not $r) { foreach ($z in 1, 2, 3, 4) { $v = @(Get-Views $s[0] $s[1])[0]; $p = $null; foreach ($q in $v) { $c = [Win]::Part($script:Now, ($q[0] + .80 * $q[2]), ($q[1] + .72 * $q[3]), ($q[0] + .97 * $q[2]), ($q[1] + .96 * $q[3]), $z); Write-Host "     zoom $z view $($q -join ' '): $((@(Read-Words $c .80 .72 .17 .24) | ForEach-Object { '{0}@{1:0.000},{2:0.000}' -f $_.t, $_.x, $_.y }) -join ' ')"; $c.Dispose() } } }; $script:Now.Dispose()
      Ok "$($s[0])x$($s[1]) ($($s[2]))" ($got[0] -eq 'main' -and $got[1] -eq 'pause' -and $r -and [int]$r.away -eq 54 -and [int]$r.home -eq 61) "menu=$($got -join ',') score=$($r.away)-$($r.home) $($r.per) $($r.clk)"
    }
  }
  # The live reader's own code and the tracker's window compile here too.
  try { . "$app\app\live-stats.ps1"; Ok 'the live reader compiles' ([bool]('Cam' -as [type]) -and [bool]('Lookout' -as [type])) } catch { Ok 'the live reader compiles' $false $_.Exception.Message }
  }
} catch { Ok 'the whole run' $false "$($_.Exception.Message) at line $($_.InvocationInfo.ScriptLineNumber)" }
finally {
  foreach ($p in $script:Mine) { if ($p -and -not $p.HasExited) { try { $p.Kill() } catch {} } }
  try { if ([IO.Directory]::Exists($Temp)) { [IO.Directory]::Delete($Temp, $true) } } catch { Write-Host "left behind: $Temp" }
}
Write-Host $(if ($script:Bad) { "$($script:Bad) FAILED" } else { 'ALL GOOD' }); exit $(if ($script:Bad) { 1 } else { 0 })
