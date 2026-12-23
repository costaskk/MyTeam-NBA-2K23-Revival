# A separate, non-activating window keeps the game's camera controls usable.
$script:CardPage = -1
$script:CardSignal = "presentation-$LauncherId.json"
$script:CardCache = @{}
$script:CardLinks = @{}
$script:CardView = $null
$script:DeckWindow = $null
$script:CardKey = $false
$script:CardCue = ''
$script:CardMuted = $false
function New-CardView {
  $xml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
 Title="Revival lineups" AllowsTransparency="True" Background="Transparent" ShowInTaskbar="False" WindowStyle="None" ResizeMode="NoResize" ShowActivated="False" Topmost="True" IsHitTestVisible="False" Focusable="False">
 <Grid>
  <Viewbox x:Name="Header" HorizontalAlignment="Center" VerticalAlignment="Top">
   <Border Background="#F4100E22" CornerRadius="0,0,14,14" BorderBrush="#9B83FF" BorderThickness="0,0,0,3" Padding="30,9,30,12">
    <StackPanel>
     <TextBlock x:Name="Caption" Foreground="White" FontWeight="Bold" FontSize="20" TextAlignment="Center"/>
     <TextBlock Text="F8   /   LB + RB + R3     •     CYCLE CARDS" Foreground="#C5BAF4" FontSize="12" TextAlignment="Center" Margin="0,3,0,0"/>
    </StackPanel>
   </Border>
  </Viewbox>
  <Viewbox x:Name="AwayBox" HorizontalAlignment="Left" VerticalAlignment="Center"><StackPanel x:Name="AwayRail" Width="244"/></Viewbox>
  <Viewbox x:Name="HomeBox" HorizontalAlignment="Right" VerticalAlignment="Center"><StackPanel x:Name="HomeRail" Width="244"/></Viewbox>
 </Grid>
</Window>
'@
  $window=[Windows.Markup.XamlReader]::Parse($xml)
  $window.Add_SourceInitialized({
    $hwnd=[Windows.Interop.WindowInteropHelper]::new($script:DeckWindow).Handle
    [OverlayNative]::MakePassive($hwnd)
    if (Get-Command Hide-FromCapture -ErrorAction SilentlyContinue) { Hide-FromCapture $hwnd }
  })
  # Resolve online images only through the same packaged per-edition links
  # as the collection. Never interpret a save value as a path or a URL.
  $catalog=Join-Path $Root 'app\art-links.js'
  if ([IO.File]::Exists($catalog)) {
    foreach ($line in [IO.File]::ReadLines($catalog)) {
      if ($line -match '^\s*"(K23[0-9]+)":\s*"(https://img\.2kdb\.net/[^"]+)"') {
        $script:CardLinks[$Matches[1]]=$Matches[2]
      }
    }
  }
  return $window
}
function Get-CardImage($card,$deck) {
  $id=[string]$card.id
  if ($id -notmatch '^K23[0-9]+$') { return }
  if ($script:CardCache.ContainsKey($id)) { return $script:CardCache[$id] }
  $script:CardCache[$id]=$null
  $jpg=$deck.images.$id; if (-not $jpg -and $deck.made) { $jpg=$deck.made.$id }   # an imported picture first, then the card drawn by the app
  if ($jpg -and $jpg.Length -le 48000) {
    $stream=$null
    try {
      $stream=[IO.MemoryStream]::new([Convert]::FromBase64String($jpg))
      $img=[Windows.Media.Imaging.BitmapImage]::new()
      $img.BeginInit()
      $img.CacheOption='OnLoad'
      $img.DecodePixelWidth=224
      $img.StreamSource=$stream
      $img.EndInit()
      $img.Freeze()
      $script:CardCache[$id]=$img
      return $img
    } catch {} finally { if ($stream) { $stream.Dispose() } }
  }
  if ($script:CardLinks[$id]) {
    try {
      $img=[Windows.Media.Imaging.BitmapImage]::new()
      $img.BeginInit()
      $img.DecodePixelWidth=224
      $img.UriSource=[Uri]$script:CardLinks[$id]
      $img.EndInit()
      $script:CardCache[$id]=$img
      return $img
    } catch {} # Offline or no compatible Windows decoder. Keep the edition tile.
  }
}
function New-PlayerTile($card,$deck,$focus) {
  $xml=@'
<Border xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
 Width="244" Height="155" Background="#F20E0C1C" BorderThickness="2" CornerRadius="10" Margin="0,3">
 <Grid Margin="6">
  <Grid.ColumnDefinitions><ColumnDefinition Width="100"/><ColumnDefinition Width="*"/></Grid.ColumnDefinitions>
  <Border CornerRadius="5" ClipToBounds="True">
   <Grid>
    <Grid.Background><LinearGradientBrush StartPoint="0,0" EndPoint="0.5,1"><GradientStop x:Name="Tint" Offset="0"/><GradientStop Color="#1C1834" Offset="1"/></LinearGradientBrush></Grid.Background>
    <Image x:Name="Texture" Stretch="UniformToFill" Opacity=".45"/>
    <Image x:Name="Logo" Margin="7,5,7,36" Stretch="Uniform" RenderOptions.BitmapScalingMode="HighQuality"/>
    <Border VerticalAlignment="Bottom" Background="#CC100D22" Height="33">
     <TextBlock x:Name="Jersey" FontFamily="Impact" FontSize="23" Foreground="White" HorizontalAlignment="Center"/>
    </Border>
    <Image x:Name="Picture" Stretch="UniformToFill" RenderOptions.BitmapScalingMode="HighQuality"/>
   </Grid>
  </Border>
  <StackPanel Grid.Column="1" VerticalAlignment="Center" Margin="8,0,0,0">
   <TextBlock x:Name="Rating" FontSize="18" FontWeight="Bold" Foreground="White"/>
   <TextBlock x:Name="Player" Foreground="White" FontWeight="Bold" FontSize="17" TextWrapping="Wrap" MaxHeight="46" TextTrimming="CharacterEllipsis" Margin="0,4"/>
   <TextBlock x:Name="Gem" FontSize="12" FontWeight="SemiBold"/>
   <TextBlock x:Name="Edition" FontSize="13" Foreground="#CBC6E5" TextWrapping="Wrap" MaxHeight="34" TextTrimming="CharacterEllipsis"/>
  </StackPanel>
 </Grid>
</Border>
'@
  $tile=[Windows.Markup.XamlReader]::Parse($xml)
  $accent=if ($card.color -match '^#[a-f0-9]{6}$') { [Windows.Media.ColorConverter]::ConvertFromString($card.color) } else { [Windows.Media.Colors]::SlateBlue }
  $brush=[Windows.Media.SolidColorBrush]::new($accent)
  $tile.BorderBrush=if ($focus) { [Windows.Media.Brushes]::Gold } else { $brush }
  $tile.FindName('Tint').Color=$accent
  $tile.FindName('Jersey').Text=if ("$($card.jersey)" -match '^[0-9]{1,2}$') { "#$($card.jersey)" } else { 'MT' }
  $logo=if ([string]$card.team -match '^([0-9]|[12][0-9])$') { "logo$($card.team)" } else { 'myteam' }
  $tex=if ($card.texture -in 'dark','diamond','opal','holo','gem') { $card.texture } else { 'gem' }
  $assets=@{Logo="$logo.png";Texture="tex_$tex.jpg"}
  foreach ($part in $assets.Keys) {
    $file=Join-Path $Root ('app\art\'+$assets[$part])
    if ([IO.File]::Exists($file)) {
      try { $tile.FindName($part).Source=[Windows.Media.Imaging.BitmapImage]::new([Uri]::new($file)) } catch {}
    }
  }
  $tile.FindName('Player').Text=$card.n
  $tile.FindName('Rating').Text="$($card.ovr)  $($card.pos)"
  $tile.FindName('Gem').Text=$card.gem
  $tile.FindName('Gem').Foreground=[Windows.Media.SolidColorBrush]::new([Windows.Media.Color]::FromRgb(
    (90+.64*$accent.R),(90+.64*$accent.G),(90+.64*$accent.B)))
  $tile.FindName('Edition').Text=$card.set
  $tile.FindName('Picture').Source=Get-CardImage $card $deck
  return $tile
}
function Show-DeckPage($window,$deck,$page,$cue) {
  $spot=$cue.kind -eq 'replay' -and $null -ne $cue.side -and $null -ne $cue.slot
  $caption=if ($spot) { 'REPLAY  /  '+$deck.teams[$cue.side][$cue.slot].n } elseif ($cue.kind -eq 'replay') { 'REPLAY  /  STARTERS' } elseif ($page -gt 0) { "RESERVES  /  $page" } elseif ($deck.teams[0].Count -eq 3) { 'TRIPLE THREAT' } else { 'STARTING FIVE' }
  $window.FindName('Caption').Text=$caption
  foreach ($side in 0,1) {
    $prefix=if ($side) { 'Away' } else { 'Home' }
    $rail=$window.FindName($prefix+'Rail')
    $rail.Children.Clear()
    $title=[Windows.Controls.TextBlock]::new()
    $title.Text=$(if ($side) { 'RIVAL   /   ' } else { 'YOU   /   ' })+$deck.names[$side]
    $title.TextTrimming='CharacterEllipsis'
    $title.FontWeight='Bold'; $title.FontSize=16; $title.Padding='12,7'
    $title.Foreground=if ($side) { [Windows.Media.Brushes]::Gold } else { [Windows.Media.Brushes]::Aquamarine }
    $title.Background=[Windows.Media.BrushConverter]::new().ConvertFromString('#F2100E22')
    [void]$rail.Children.Add($title)
    $line=$deck.teams[$side]
    $start=$page*5
    if ($spot -and $side -eq $cue.side) { $start=5*[math]::Floor($cue.slot/5) }
    for ($i=[int]$start;$i -lt [math]::Min([int]$line.Count,[int]$start+5);$i++) {
      $focus=$spot -and $side -eq $cue.side -and $i -eq $cue.slot
      $tile=New-PlayerTile $line[$i] $deck $focus
      if ($spot -and -not $focus) { $tile.Opacity=.73 }
      [void]$rail.Children.Add($tile)
    }
  }
}
function Hide-Deck {
  if ($script:DeckWindow -and $script:DeckWindow.IsVisible) { $script:DeckWindow.Hide() }
}
function Update-Deck($deck,$status,$now,$pressed,$bounds) {
  if (-not $deck -or (-not $deck.manual -and ($deck.id -ne $status.id -or $status.done))) {
    Hide-Deck
    $script:MatchDeck=$null
    return
  }
  if ($script:MatchDeck -ne $deck.id) {
    $script:MatchDeck=$deck.id
    $script:CardPage=-1; $script:CardCue=''; $script:CardMuted=$false
    $script:CardView=$null; $script:CardCache=@{}; $script:GamePid=0; $script:LastBounds=$null
  }
  if (-not $bounds) { Hide-Deck; return }
  if ($script:GamePid -and $script:GamePid -ne $bounds[4]) { Hide-Deck; return }
  $script:GamePid=$bounds[4]
  $cue=$null
  if ($script:LoaderOn -or $script:StageBusy -eq 'result') { Hide-Deck; return }
  if (-not $deck.manual -and $deck.cards -ne $false) {
    if ($status.state -eq 'loading' -and ($now-$status.at) -lt 30) { $cue=@{kind='lineup'} }
    if ($status.state -eq 'playing' -and $status.cue -and ($now-$status.cue.at) -lt 6) { $cue=$status.cue }
  }
  $kind=[string]$cue.kind
  if ($kind -ne $script:CardCue) {
    $script:CardMuted=$false
    $script:CardCue=$kind
  }
  if ($pressed -and $deck.cards -ne $false) {
    if ($kind -and -not $script:CardMuted -and $script:CardPage -lt 0) {
      $script:CardMuted=$true
      Hide-Deck
      return
    }
    $script:CardMuted=$true
    $script:CardPage++
    if (5*$script:CardPage -ge [math]::Max([int]$deck.teams[0].Count,[int]$deck.teams[1].Count)) { $script:CardPage=-1 }
    $script:ManualUntil=$now+20
  }
  if ($script:CardPage -ge 0 -and $now -ge $script:ManualUntil) { $script:CardPage=-1 }
  if ($script:CardPage -ge 0 -or $script:CardMuted) { $cue=$null }
  if ($script:CardPage -lt 0 -and -not $cue) { Hide-Deck; return }
  if (-not $script:DeckWindow) { $script:DeckWindow=New-CardView }
  $window=$script:DeckWindow
  $page=[math]::Max(0,[int]$script:CardPage)
  $view="$page/$($cue.kind)/$($cue.side)/$($cue.slot)"
  if ($script:CardView -ne $view) {
    Show-DeckPage $window $deck $page $cue
    $script:CardView=$view
  }
  if (-not $window.IsVisible) {
    $window.Width=1; $window.Height=1; $script:LastBounds=$null
    $window.Show()
  }
  $location=$bounds -join ','
  if ($location -eq $script:LastBounds) { return }
  $script:LastBounds=$location
  $hwnd=[Windows.Interop.WindowInteropHelper]::new($window).Handle
  [OverlayNative]::FitGame($hwnd,$bounds)
  $scale=[Windows.Interop.HwndSource]::FromHwnd($hwnd).CompositionTarget.TransformFromDevice
  $height=$bounds[3]*$scale.M22
  $width=$bounds[2]*$scale.M11
  foreach ($box in 'HomeBox','AwayBox') {
    $rail=$window.FindName($box)
    $rail.MaxHeight=$height*.65
    $rail.MaxWidth=$width*.155
    $rail.Margin=[Windows.Thickness]::new($width*.012,0,$width*.012,$height*.22)
  }
  $window.FindName('Header').MaxHeight=$height*.075
  $window.FindName('Header').MaxWidth=$width*.52
}
function Step-Deck($chord) {
  $pressed=$chord -or [OverlayNative]::CardKey()
  $tap=$pressed -and -not $script:CardKey
  $script:CardKey=$pressed
  $now=[DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
  if (-not $tap -and -not $script:DeckWindow.IsVisible -and $script:LastCheck -eq $now) { return }
  $script:LastCheck=$now
  $deck=Read-Cached $script:CardSignal
  $bounds=if ($deck) { [OverlayNative]::GameBounds() }
  Update-Deck $deck (Read-Cached 'auto_status.json') $now $tap $bounds
}
