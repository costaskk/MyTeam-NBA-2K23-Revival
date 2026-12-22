param([string]$Preview='')
$ErrorActionPreference='Stop'
$Root=Split-Path -Parent $PSScriptRoot
foreach($file in 'overlay.ps1','app\presentation.ps1','launcher.ps1','auto.ps1'){
  $parseErrors=$null
  [void][Management.Automation.Language.Parser]::ParseFile((Join-Path $Root $file),[ref]$null,[ref]$parseErrors)
  if($parseErrors){throw ($parseErrors|Out-String)}
}
. (Join-Path $Root 'auto.ps1') -Root $Root -Lib
$names=@(@('Chris Paul','LeBron James'),@('Kobe Bryant','LeBron James'))
function Cue($msg,$screen='other') { Get-CardCue @(@{x=.4;y=.94;t=$msg}) $screen $names }
if (Cue 'INSTANT REPLAY' 'pause') {throw 'pause'}
if (Cue 'GAMEPLAN INSTANT REPLAY') {throw 'pause menu'}
if (Get-CardCue @(@{x=.5;y=.03;t='REPLAY'},@{x=.12;y=.4;t='Kobe Bryant'}) 'other' $names) {throw 'overlay feedback'}
if (Cue 'ZOOM') {throw 'camera false positive'}
if ((Cue 'STARTING LINEUPS').kind -ne 'lineup') {throw 'lineups'}
if ((Cue 'Zoom Rotate').kind -ne 'replay') {throw 'toolbar'}
if ((Cue 'Replay Kobe Bryant').side -ne 1) {throw 'wrong team'}
if ($null -ne (Cue 'Replay LeBron James').side) {throw 'duplicate name'}
if ($null -ne (Cue 'Replay Bryant').side) {throw 'surname'}
Write-Output 'Replay and lineup recognition passed'
# Run the actual handler in isolation so no game folder or live HTTP port is required.
$handler=Get-Content (Join-Path $Root 'launcher.ps1') -Raw
$first=$handler.IndexOf("'POST /api/presentation' {")
$last=$handler.IndexOf("'POST /api/autostop'",$first)
$action=[scriptblock]::Create("switch ('POST /api/presentation') {" + $handler.Substring($first,$last-$first) + "}")
$CardFile=Join-Path ([IO.Path]::GetTempPath()) ("test-"+[guid]::NewGuid().ToString('N')+'.json')
$NoBrowser=$true
function Send-Json($context,$body) { if (-not $body.ok) {throw 'handler error'} }
function Read-Body($context) { ,$context }
try {
  foreach ($value in '{"id":"g1","teams":[[{"id":"test"}],[{"id":"two"}]]}','{"id":"m2","teams":[[{"id":"test"}],[{"id":"two"}]],"manual":true}','{"off":true}') {
    $ctx=[Text.Encoding]::UTF8.GetBytes($value)
    $q=@{ContentLength64=$ctx.Length}
    & $action
    if ($value -like '*"off"*') {
      if ([IO.File]::Exists($CardFile)) { throw 'opt-out failed' }
    } elseif ([IO.File]::ReadAllText($CardFile) -ne $value) { throw 'presentation data mismatch' }
  }
} finally { [IO.File]::Delete($CardFile) }
Write-Output 'Launcher handler, replacement and opt-out passed'

Add-Type -AssemblyName PresentationFramework,PresentationCore,WindowsBase,System.Windows.Forms
$src=Get-Content (Join-Path $Root 'overlay.ps1') -Raw
. ([scriptblock]::Create($src.Substring($src.IndexOf('Add-Type -TypeDefinition'),$src.IndexOf('$xaml =')-$src.IndexOf('Add-Type -TypeDefinition'))))
. (Join-Path $Root 'app\presentation.ps1')
$window=New-CardView
if ($script:CardLinks.Count -lt 3200) {throw 'art links'}
$script:CardLinks=@{}
$deck=@{id='g1';teams=@();names=@('MyTEAM','Nuggets');images=@{}}
foreach ($s in 0,1) {
  $line=@()
  foreach ($i in 0..12) {
    $line+=@{id="K23$s$i";n=@('Stephen Curry','Michael Jordan','Scottie Pippen','Giannis Antetokounmpo','Kareem Abdul-Jabbar','Kobe Bryant')[($s+$i)%6];team=($s*8+$i);jersey=8+$i;ovr=94+$i%6;pos='PG/SG';gem='Galaxy Opal';color='#c9a7ff';set='Season 8 / End Game'}
  }
  $deck.teams+=,$line
}
$deck.images['K2300']=[Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $Root 'app\art\myteam.png')))
Show-DeckPage $window $deck 0 $null
if ($window.FindName('HomeRail').Children.Count -ne 6 -or $window.FindName('AwayRail').Children.Count -ne 6) {throw 'starting lineup'}
if (-not $script:CardCache['K2300']) {throw 'import missing'}
if ($Preview) {
  $grid=$window.Content
  $window.FindName('Header').MaxHeight=80
  foreach ($n in 'HomeBox','AwayBox') {
    $box=$window.FindName($n)
    $box.MaxHeight=702;$box.MaxWidth=290;$box.Margin='22,0,22,238'
  }
  $size=[Windows.Size]::new(1920,1080)
  $grid.Measure($size);$grid.Arrange([Windows.Rect]::new($size));$grid.UpdateLayout()
  $bmp=[Windows.Media.Imaging.RenderTargetBitmap]::new(1280,720,64,64,[Windows.Media.PixelFormats]::Pbgra32)
  $bmp.Render($grid)
  $enc=[Windows.Media.Imaging.PngBitmapEncoder]::new()
  $enc.Frames.Add([Windows.Media.Imaging.BitmapFrame]::Create($bmp))
  $stream=[IO.File]::Create($Preview)
  try {$enc.Save($stream)}finally{$stream.Dispose()}
}
Show-DeckPage $window $deck 0 @{kind='replay';side=1;slot=12}
if ($window.FindName('AwayRail').Children.Count -ne 4 -or $window.FindName('AwayRail').Children[3].BorderBrush -ne [Windows.Media.Brushes]::Gold) {throw 'opponent spotlight'}
Show-DeckPage $window $deck 1 $null
if ($window.FindName('HomeRail').Children[1].FindName('Player').Text -ne 'Kobe Bryant') {throw 'wrong reserve'}
$window.Close()
# Exercise the real non-activating window off-screen with synthetic game bounds.
$script:DeckWindow=New-CardView
$script:CardLinks=@{}
$box=@(-12000,-12000,1280,720,123)
$state=@{id='g1';state='loading';at=100}
$deck=$deck | ConvertTo-Json -Depth 6 | ConvertFrom-Json
Update-Deck $deck $state 101 $false $box
if (-not $script:DeckWindow.IsVisible) {throw 'loading window hidden'}
Update-Deck $deck $state 102 $true $box
if ($script:DeckWindow.IsVisible) {throw 'failed to dismiss automatic page'}
$state.state='playing'
Update-Deck $deck $state 103 $false $box
$state.cue=@{kind='replay';side=1;slot=12;at=104}
Update-Deck $deck $state 105 $false $box
if (-not $script:DeckWindow.IsVisible -or $script:CardView -ne '0/replay/1/12') {throw 'replay window hidden'}
Update-Deck $deck $state 112 $false $box
if ($script:DeckWindow.IsVisible) {throw 'stale cue'}
foreach ($page in 0,1,2,-1) {
  Update-Deck $deck $state 114 $true $box
  if ($script:CardPage -ne $page) {throw 'cycle'}
}
Update-Deck $deck $state 115 $true $box
Update-Deck $deck $state 116 $false $null
if ($script:DeckWindow.IsVisible) {throw 'visible after switching apps'}
Update-Deck $deck $state 117 $false $box
$state.done=$true
Update-Deck $deck $state 118 $false $box
if ($script:DeckWindow.IsVisible) {throw 'visible after matchup'}
$script:DeckWindow.Close()
Write-Output 'Loading, dismissal, replay, page cycling, focus and cleanup passed'
Write-Output 'Two-team WPF presentation, reserve spotlight and local artwork passed'
