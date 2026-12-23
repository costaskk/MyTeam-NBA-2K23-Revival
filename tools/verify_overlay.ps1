# Windows only. Draws the tracker and the stage for made-up games into PNG files and checks that Windows keeps them out of screen pictures.
# powershell -NoProfile -STA -ExecutionPolicy Bypass -File tools\verify_overlay.ps1 -Out C:\some\folder
param([Parameter(Mandatory=$true)][string]$Out, [switch]$Live)
$ErrorActionPreference = 'Stop'; $Root = Split-Path -Parent $PSScriptRoot; New-Item -ItemType Directory -Force -Path $Out, (Join-Path $Root 'save') | Out-Null
. (Join-Path $Root 'overlay.ps1') -Root $Root -Standby -Lib
Add-Type -AssemblyName System.Drawing
function Wait-Ui([int]$ms) { $f = [Windows.Threading.DispatcherFrame]::new(); $t = [Windows.Threading.DispatcherTimer]::new(); $t.Interval = [TimeSpan]::FromMilliseconds($ms); $t.Add_Tick({ $f.Continue = $false; $t.Stop() }.GetNewClosure()); $t.Start(); [Windows.Threading.Dispatcher]::PushFrame($f) }
function Save-View($e, [int]$w, [int]$h, [string]$name, [double]$zoom = 1) {
  $v = [Windows.Media.DrawingVisual]::new(); $d = $v.RenderOpen(); $r = [Windows.Rect]::new(0, 0, $w, $h); $d.DrawRectangle([Windows.Media.SolidColorBrush]::new([Windows.Media.Color]::FromRgb(58, 74, 66)), $null, $r); $d.DrawRectangle([Windows.Media.VisualBrush]::new($e), $null, $r); $d.Close()
  $b = [Windows.Media.Imaging.RenderTargetBitmap]::new([int]($w * $zoom), [int]($h * $zoom), 96 * $zoom, 96 * $zoom, [Windows.Media.PixelFormats]::Pbgra32); $b.Render($v); $p = [Windows.Media.Imaging.PngBitmapEncoder]::new(); $p.Frames.Add([Windows.Media.Imaging.BitmapFrame]::Create($b)); $f = [IO.File]::Create((Join-Path $Out "$name.png")); $p.Save($f); $f.Dispose()
}
function J($t) { $t | ConvertFrom-Json }
$c = J '{"name":"Night Shift","n":{"pts":1062,"win":10,"ct":3,"tp":4},"per":{"d":{"id":"D1","base":{"pts":1000,"win":9,"ct":3,"tp":0},"got":{}}},"cs":{"K1":{"pts":30,"w":1}},"track":[{"kind":"agenda","id":"ds1","period":"d","season":"D1","label":"Score 80 points across your games","counter":"pts","target":80},{"kind":"evo","card":"K1","label":"Klay Thompson evolution","targetOvr":88,"goals":[{"key":"pts","label":"points","start":10,"target":40},{"key":"w","label":"wins","start":0,"target":2}]}],"pend":{"id":"g1","name":"Lakers All-Time","m":{"k":"ct"},"goals":[{"kind":"agenda","id":"dc1","period":"d","season":"D1","label":"Win a Clutch Time game","counter":"ct","target":1},{"kind":"agenda","id":"dw2","period":"d","season":"D1","label":"Win 3 games","counter":"win","target":3}]}}'
$base = '{"id":"g1","state":"playing","mode":"ct","home":14,"away":11,"per":"1ST","clk":"1:52","done":false,"hot":"K1","players":{"K1":{"name":"Klay Thompson","pts":8,"fg":"3/4","tp":2},"K2":{"name":"Scottie Pippen","pts":4,"reb":3,"ast":2},"K3":{"name":"Bol Bol","pts":2,"blk":1}},"rivals":{"L1":{"name":"LeBron James","pts":7,"reb":2,"ast":1,"fp":1},"L2":{"name":"Glen Rice","pts":4,"tp":0}},"ct":{"phase":"play","left":112},"feed":[{"n":1,"side":"home","pts":3,"clk":"1ST 1:58","score":"14-11"}],"run":{"side":"home","pts":3},"shots":[]}'
$win.Left = -4000; $win.Top = 0; $win.Show(); $frame = $win.FindName('Frame'); $img = @{}
foreach ($k in 'live','four','smallfour','crunch','sudden','read','won','idle','small') {
  $s = J $base; $script:Compact = $false; $script:FixGame = ''
  switch ($k) { { $_ -in 'four','smallfour' } { $s.home = 19; $s.away = 18; $s | Add-Member board (J '{"home":17,"away":18}'); $s.players.K1.pts = 13; $s.players.K1 | Add-Member fp 2; $s.feed[0].pts = 4; $script:FixGame = 'g1'; $script:Compact = $k -eq 'smallfour' } 'crunch' { $s.ct = J '{"phase":"crunch","left":31}'; $s.clk = '31.4'; $s.home = 14; $s.away = 15 } 'sudden' { $s.ct = J '{"phase":"sudden","left":0,"sd":true}'; $s.home = 18; $s.away = 18; $s.per = '2ND'; $s.clk = '4:51' } 'read' { $s.state = 'reading'; $s.home = 20; $s.away = 18 } 'won' { $s.home = 20; $s.away = 18; $s | Add-Member result (J '{"win":true,"home":20,"away":18,"sudden":true,"at":0}') } 'idle' { $s = J '{"id":""}' } 'small' { $script:Compact = $true } }
  $v = Get-HudView $s $c; Set-Hud $v (Get-LiveObjectives $s $c $v.game) (Get-BothLines $s); Wait-Ui 750; Save-View $frame ([int]$frame.ActualWidth) ([int]$frame.ActualHeight) "hud-$k" 2; "hud $k $([int]$frame.ActualWidth)x$([int]$frame.ActualHeight)"
}
$win.Hide(); $script:StageWindow = New-StageWindow; $st = $script:StageWindow; $st.Left = -4000; $st.Top = 0; $st.Width = 1920; $st.Height = 1080; $st.Show(); $rootEl = $st.FindName('Root')
$me = @{ me='Night Shift'; opp='Lakers All-Time'; star='Klay Thompson   11 PTS   4/6 FG  3 3PM'; next='Reading the box score. MyTEAM Revival opens next with your rewards and closes NBA 2K23 if you like.' }
foreach ($k in 'toast','theirs','sudden','four','win','loss') {
  switch ($k) { 'toast' { [void](Show-Toast @{ tone='gold'; head='OBJECTIVE COMPLETE'; text='Score 80 points across your games' }); Wait-Ui 700 } 'theirs' { [void](Show-Toast @{ tone='bad'; head='THEY HIT A FOUR'; text='LeBron James from behind the four-point line. It is 14-12.' }); Wait-Ui 700 } 'sudden' { [void](Show-Sudden); Wait-Ui 700 } 'four' { [void](Show-Four @{ kind='four'; name='Klay Thompson'; n=2; line='2 four-pointers this game' }); Wait-Ui 900 } 'win' { [void](Show-Final (@{ win=$true; home=20; away=18; sudden=$true; mode='ct' } + $me)); Wait-Ui 3200 } 'loss' { [void](Show-Final (@{ win=$false; home=15; away=21; sudden=$false; mode='ct' } + $me)); Wait-Ui 3200 } }
  Save-View $rootEl 1920 1080 "stage-$k"; Close-Scene; Wait-Ui 500; "stage $k"
}
$st.Hide()
if ($Live) {
  # For two seconds a small window appears in the corner of the main screen. A screen picture must not contain it.
  $script:Compact = $false; $s = J $base; $v = Get-HudView $s $c; Set-Hud $v (Get-LiveObjectives $s $c $true) (Get-LiveLines $s); $r = [Windows.SystemParameters]::WorkArea; $win.Left = $r.Left + 40; $win.Top = $r.Top + 40; $win.Opacity = 1
  $shot = { $m = $script:source.CompositionTarget.TransformToDevice; $w = [int](352 * $m.M11); $b = New-Object Drawing.Bitmap $w, 200; $g = [Drawing.Graphics]::FromImage($b); $g.CopyFromScreen([int](($r.Left + 40) * $m.M11), [int](($r.Top + 40) * $m.M22), 0, 0, $b.Size); $g.Dispose(); $b }
  $count = { param($p, $q) $n = 0; for ($x = 0; $x -lt $p.Width; $x += 8) { for ($y = 0; $y -lt 200; $y += 8) { if ($p.GetPixel($x, $y).ToArgb() -ne $q.GetPixel($x, $y).ToArgb()) { $n++ } } }; $n }
  $first = & $shot; Wait-Ui 1000; $before = & $shot; "screen's own movement: $(& $count $first $before)"
  $before = & $shot; $win.Show(); Wait-Ui 1000; $after = & $shot; "kept out: $($script:Unseen), points that changed in the picture: $(& $count $before $after)"
  $h = [Windows.Interop.WindowInteropHelper]::new($win).Handle; [void][OverlayNative]::LetIn($h); Wait-Ui 500; "control without it: $(& $count $before (& $shot)) of $([math]::Ceiling($before.Width / 8) * 25)"; [void][OverlayNative]::KeepOut($h); $win.Hide()
}
$st.Close(); $win.Close(); 'done'
