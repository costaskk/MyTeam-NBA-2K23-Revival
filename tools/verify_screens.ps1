# Reads saved pictures of the real game at other screen sizes and shapes, and compares with what is read at their own size. Changes nothing.
# powershell -NoProfile -ExecutionPolicy Bypass -File tools\verify_screens.ps1 -Pictures "<app>\save\auto" [-Count 14] [-Sizes 1920x1080,3440x1440]
param([Parameter(Mandatory)][string]$Pictures, [int]$Count = 14, [string]$Sizes = '1600x900,1920x1080,2560x1440,3840x2160,3440x1440,1920x1200', [int]$Seconds = 80)
$Repo = Split-Path -Parent $PSScriptRoot; $src = [IO.File]::ReadAllText((Join-Path $Repo 'auto.ps1')); $cut = $src.IndexOf("if (`$Role -eq 'stats') {")
$part = Join-Path $Repo "auto-part-$PID.ps1"; $rig = Join-Path ([IO.Path]::GetTempPath()) "mtr-screens-$PID"; [void][IO.Directory]::CreateDirectory("$rig\save"); [IO.File]::WriteAllText($part, $src.Substring(0, $cut)); $limit = [DateTime]::Now.AddSeconds($Seconds)
try {
  . $part -Root $rig
  function Get-Game { [pscustomobject]@{ Id = 1 } }; function Test-Front($g) { $true }; function Get-Pic($g) { $script:Now.Clone() }
  function Fit($b, [int]$W, [int]$H) { $o = New-Object Drawing.Bitmap $W, $H, ([Drawing.Imaging.PixelFormat]::Format32bppArgb); $g = [Drawing.Graphics]::FromImage($o); $g.Clear([Drawing.Color]::Black); $g.InterpolationMode = 'HighQualityBicubic'; $w2 = [int][math]::Min($W, $H * 16 / 9); $h2 = [int][math]::Min($H, $W * 9 / 16); $g.DrawImage($b, [int](($W - $w2) / 2), [int](($H - $h2) / 2), $w2, $h2); $g.Dispose(); $o }
  function Say-It { $script:Views = @{}; $m = ''; for ($n = 0; $n -lt 3; $n++) { $v = Look; if ($v) { $m = Find-Screen $v.W; if ($m -ne 'other') { break } }; if ($script:Views.menu.list.Count -lt 2) { break } }; $r = $null; if ($m -in 'other', '', 'notice') { for ($n = 0; $n -lt 3 -and -not $r; $n++) { $r = Look-Bug 'cl'; if ($script:Views.play.list.Count -lt 2) { break } } }; if ($r) { "board $($r.away)-$($r.home) $($r.per) $($r.clk)" } else { $m } }
  $all = @(Get-ChildItem -LiteralPath $Pictures -Filter '*.jpg' -File | Sort-Object Name); $step = [math]::Max(1, [math]::Floor($all.Count / $Count)); $use = @(for ($i = 0; $i -lt $all.Count -and $i / $step -lt $Count; $i += $step) { $all[$i] })
  $same = @{}; $tot = @{}; $kinds = @{}; $done = 0
  foreach ($f in $use) {
    if ([DateTime]::Now -gt $limit) { break }; $done++
    $b = New-Object Drawing.Bitmap $f.FullName; try { $script:Now = Fit $b 1280 720; $base = Say-It; $script:Now.Dispose(); $kinds[($base -split ' ')[0]]++
      foreach ($s in $Sizes -split ',') { $x = $s -split 'x'; $script:Now = Fit $b ([int]$x[0]) ([int]$x[1]); $r = Say-It; $script:Now.Dispose(); $tot[$s]++; if ($r -eq $base) { $same[$s]++ } else { "  $s $($f.Name): '$r' and not '$base'" } } } finally { $b.Dispose() }
  }
  "$done of $($all.Count) pictures: $(($kinds.GetEnumerator() | ForEach-Object { "$($_.Key) $($_.Value)" }) -join ', ')"; foreach ($s in $Sizes -split ',') { "$s`: $([int]$same[$s]) of $([int]$tot[$s]) the same" }
} finally { [IO.File]::Delete($part); [IO.Directory]::Delete($rig, $true) }
