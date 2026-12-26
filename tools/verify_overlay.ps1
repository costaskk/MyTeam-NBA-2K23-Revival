# Windows only. Draws the tracker and the stage for made-up games into PNG files and checks that Windows keeps them out of screen pictures.
# powershell -NoProfile -STA -ExecutionPolicy Bypass -File tools\verify_overlay.ps1 -Out C:\some\folder
param([Parameter(Mandatory=$true)][string]$Out, [switch]$Live, [string]$Deck = '')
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
# The tracker button of the app opens it and closes it again, and the state file tells the launcher which it was.
$win.Hide(); foreach ($want in $true, $false, $true) {
  [IO.File]::WriteAllText($signal, 'toggle'); Draw-Tracker; $said = (Get-Content (Join-Path $Save 'overlay_state.json') -Raw | ConvertFrom-Json).shown
  "tracker button: shown $($win.IsVisible) $(if ($win.IsVisible -eq $want -and $said -eq $want -and -not [IO.File]::Exists($signal)) { 'ok' } else { 'WRONG' })"
}
[IO.File]::WriteAllText($signal, 'show'); Draw-Tracker; "opened by a game: shown $($win.IsVisible) $(if ($win.IsVisible) { 'ok' } else { 'WRONG' })"
$win.Hide(); $script:StageWindow = New-StageWindow; $st = $script:StageWindow; $st.Left = -4000; $st.Top = 0; $st.Width = 1920; $st.Height = 1080; $st.Show(); $rootEl = $st.FindName('Root')
$me = @{ me='Night Shift'; opp='Lakers All-Time'; star='Klay Thompson   11 PTS   4/6 FG  3 3PM'; next='Reading the box score. MyTEAM Revival opens next with your rewards and closes NBA 2K23 if you like.' }
foreach ($k in 'toast','theirs','sudden','four','win','loss') {
  switch ($k) { 'toast' { [void](Show-Toast @{ tone='gold'; head='OBJECTIVE COMPLETE'; text='Score 80 points across your games' }); Wait-Ui 700 } 'theirs' { [void](Show-Toast @{ tone='bad'; head='THEY HIT A FOUR'; text='LeBron James from behind the four-point line. It is 14-12.' }); Wait-Ui 700 } 'sudden' { [void](Show-Sudden); Wait-Ui 700 } 'four' { [void](Show-Four @{ kind='four'; name='Klay Thompson'; n=2; line='2 four-pointers this game' }); Wait-Ui 900 } 'win' { [void](Show-Final (@{ win=$true; home=20; away=18; sudden=$true; mode='ct' } + $me)); Wait-Ui 3200 } 'loss' { [void](Show-Final (@{ win=$false; home=15; away=21; sudden=$false; mode='ct' } + $me)); Wait-Ui 3200 } }
  Save-View $rootEl 1920 1080 "stage-$k"; Close-Scene; Wait-Ui 500; "stage $k"
}
# One result for every kind of mode, then the loading screen with the lineups of -Deck (a saved presentation file).
$fins = [ordered]@{
  star3 = '{"kind":"stars","need":[1,6,12],"max":3,"had":1,"note":"Playing for 3 stars on Superstar"}'; star1 = '{"kind":"stars","need":[1,6,12],"max":3,"had":0,"note":"Playing for 3 stars on Superstar"}'; starless = '{"kind":"stars","need":[1,6,12],"max":2,"had":1,"note":"Playing for 2 stars on All-Star"}'
  one = '{"kind":"stars","need":[8],"max":1,"had":0,"one":"97 Shawn Kemp is yours","note":"Win by 8 for the card"}'; oneless = '{"kind":"stars","need":[8],"max":1,"had":0,"one":"97 Shawn Kemp is yours","note":"Win by 8 for the card"}'
  bar = '{"kind":"bar","label":"Season Points","from":620,"floor":400,"goal":900,"goalText":"Sapphire tier","win":{"base":200,"per":3,"cap":60},"loss":{"base":80,"plus":40,"per":-2,"cap":40},"note":"Up to 60 more for your grade"}'
  pips = '{"kind":"pips","label":"Clutch Time run","size":10,"from":4,"marks":[2,3,5,6,8,10],"note":"5 wins: 1 Ascension pick","bad":"1 more loss in a row ends the run."}'; reset = '{"kind":"pips","label":"Clutch Time run","size":10,"from":4,"marks":[2,3,5,6,8,10],"reset":true,"note":"","bad":"Three losses in a row. The run starts over."}' }
$ends = @{ star3=@(101,88); star1=@(94,91); starless=@(80,97); one=@(101,88); oneless=@(90,87); bar=@(110,99); pips=@(21,17); reset=@(12,18) }
$act = [Windows.Threading.DispatcherTimer]::new(); $act.Interval = [TimeSpan]::FromMilliseconds(60); $act.Add_Tick({ Step-Acts }); $act.Start()
foreach ($k in $fins.Keys) {
  $e = $ends[$k]; [void](Show-Final (@{ win=$e[0] -gt $e[1]; home=$e[0]; away=$e[1]; title='Domination'; fin=(J $fins[$k]) } + $me)); Wait-Ui 4600; (Get-Part 'KeyA').Text = 'Exit and collect my rewards  (Enter)'; Start-Move (Get-Part 'Keys') $Op 0 1 200; Wait-Ui 500
  Save-View $rootEl 1920 1080 "end-$k"; Close-Scene; Wait-Ui 500; "end $k"
}
$act.Stop()
# The result stays until the reader is done, then offers the way back, and leaves when the game is over for good.
$put = { param($state, $done) [IO.File]::WriteAllText((Join-Path $Save 'auto_status.json'), (@{ id='g9'; state=$state; done=$done; at=0 } | ConvertTo-Json)); $script:Files = @{} }; $box = @(0, 0, 1920, 1080, 1)
& $put 'reading' $false; [void](Show-Final (@{ win=$true; home=9; away=2; hold='g9' } + $me)); $script:StageBusy = 'result'; $script:HoldSince = [DateTime]::UtcNow.AddSeconds(-9)
Step-Stage $box; "while reading: held $($script:Hold), way back offered $([bool]$script:HoldReady) $(if ($script:Hold -eq 'g9' -and -not $script:HoldReady) { 'ok' } else { 'WRONG' })"; (Get-Content (Join-Path $Save 'overlay_state.json') -Raw)
& $put 'final' $true; Step-Stage $box; "when done: way back offered $([bool]$script:HoldReady) $(if ($script:HoldReady) { 'ok' } else { 'WRONG' })"
& $put 'left' $true; Step-Stage $box; "game left: held '$($script:Hold)' $(if (-not $script:Hold) { 'ok' } else { 'WRONG' })"; [IO.File]::Delete((Join-Path $Save 'auto_status.json')); $script:Files = @{}; $script:StageBusy = ''
if ($Deck) {
  $dk = J ([IO.File]::ReadAllText($Deck)); $dk.match.logos = @('myteam', 'logo4' | ForEach-Object { [Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $Root "app\art\$_.png"))) }); $script:MatchDeck = $dk.id; $script:LoaderWindow = New-LoaderWindow; $lw = $script:LoaderWindow; $lw.Left = -4000; $lw.Top = 0; $lw.Width = 1920; $lw.Height = 1080; $lw.Show(); Set-Loader $dk; Start-Move (Get-LoaderPart 'Root') $Op 0 1 200
  foreach ($q in @(@(0, 'menu', 'Setting the difficulty.'), @(3, 'loading', 'Both teams are set. Starting the game.'))) { Set-LoaderStep ([pscustomobject]@{ state=$q[1]; msg=$q[2] }); Show-Pair $dk $q[0]; Wait-Ui 2600; Save-View $lw.FindName('Root') 1920 1080 "load-$($q[1])"; "load $($q[1])" }
  $now = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds(); foreach ($q in @(@('menu', 0, $true), @('loading', 40, $true), @('loading', 200, $false), @('you', 0, $false), @('playing', 0, $false))) { $r = Test-Loader ([pscustomobject]@{ id=$dk.id; state=$q[0]; at=$now - $q[1]; done=$false }) $dk $now; "loader in $($q[0]), $($q[1]) s old: $r $(if ($r -eq $q[2]) { 'ok' } else { 'WRONG' })" }
  $lw.Close()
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
