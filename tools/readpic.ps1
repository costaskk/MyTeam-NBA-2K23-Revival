# Runs the screen reader over saved pictures of the game (save\auto\*.jpg) and prints what it sees. Needs Windows, not the game.
# powershell -File tools\readpic.ps1 -Pic a.jpg,b.jpg [-Width 1920,2560]
param([string]$Pic, [string]$Width = '1920', [switch]$Words)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
. (Join-Path $Root 'auto.ps1') -Root $Root -Lib
# The part of auto.ps1 between the library and the start of a job: window pictures and Windows' text recognition.
$all = [IO.File]::ReadAllText((Join-Path $Root 'auto.ps1')); $a = $all.IndexOf('if ($Lib) { return }'); $z = $all.IndexOf("`ntry {", $all.IndexOf('function Look-Bug'))
. ([scriptblock]::Create($all.Substring($a + 20, $z - $a - 20)))
function Write-Log([string]$t) { "    log: $t" | Out-Host }
$script:Shot = $null
function Get-Shot { New-Object Drawing.Bitmap $script:Shot }
foreach ($f in $Pic -split ',') { foreach ($w in $Width -split ',') {
  $src = [Drawing.Image]::FromFile($f); $h = [int]([int]$w * $src.Height / $src.Width); $script:Shot = New-Object Drawing.Bitmap ([int]$w), $h, ([Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [Drawing.Graphics]::FromImage($script:Shot); $g.InterpolationMode = 'HighQualityBicubic'; $g.DrawImage($src, 0, 0, [int]$w, $h); $g.Dispose(); $src.Dispose()
  $sw = [Diagnostics.Stopwatch]::StartNew(); $b = Look-Bug 'nba'; $ms = $sw.ElapsedMilliseconds
  "$([IO.Path]::GetFileName($f)) at $w`: board $(if ($b) { "$($b.away)-$($b.home) '$($b.per)' '$($b.clk)'" } else { 'NOT READ' }) in $ms ms"
  if ($Words) {
    $o = [Win]::Part($script:Shot, .80, .72, .97, .96, 1); $eye = [Eye]::new([Win]::Raw($o), $o.Width, $o.Height); $eye.Full = $script:Shot.Height
    "    shapes: $([Eye]::Board.Count) digits known, away '$(Read-Cell $eye .912 .818 .951 .853)' home '$(Read-Cell $eye .912 .868 .951 .905)' clock '$(Read-Cell $eye .853 .911 .912 .943)'"
    try { $r = Read-Bug @(Read-Words $o .80 .72 .17 .24) $eye; "    direct: $($r.away)-$($r.home)" } catch { "    error: $($_.Exception.Message) at $($_.InvocationInfo.Line.Trim())" }; $o.Dispose()
    foreach ($zoom in 1, 2, 3, 4) { $p = [Win]::Part($script:Shot, .80, .72, .97, .96, $zoom); "    x$zoom " + ((Read-Words $p .80 .72 .17 .24 | ForEach-Object { "$($_.t)@$([math]::Round($_.x,3)),$([math]::Round($_.y,3))" }) -join '  '); $p.Dispose() }
    $v = Look; "    screen $(Find-Screen $v.W)"; if ((Find-Screen $v.W) -eq 'pause') { $n = Read-Head $v.W $v.E; "    menu away=$($n.away) home=$($n.home) quarter=$($n.q)/$($n.qn) clock=$($n.t)" }
  }
  $script:Shot.Dispose()
} }
