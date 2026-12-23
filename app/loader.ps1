# The loading screen over the whole game: both lineups, their ratings, the rules, and what the app is doing.
# It is there from the first menu until tip-off. Click-through, never takes the focus, and kept out of the pictures the reader takes.
$script:LoaderWindow = $null; $script:LoaderOn = $false; $script:LoaderOff = ''; $script:LoaderId = ''; $script:LoaderPair = -1; $script:LoaderNext = [DateTime]::MinValue; $script:LoaderOut = [DateTime]::MinValue
function Get-Tint([string]$hex, [string]$alpha = 'FF') { if ($hex -notmatch '^#[0-9a-fA-F]{6}$') { $hex = '#8b5cf6' }; "#$alpha$($hex.Substring(1))" }
function Get-Png([string]$b64) { if (-not $b64 -or $b64.Length -gt 400000) { return $null }; $m = $null; try { $m = [IO.MemoryStream]::new([Convert]::FromBase64String($b64)); $i = [Windows.Media.Imaging.BitmapImage]::new(); $i.BeginInit(); $i.CacheOption = 'OnLoad'; $i.StreamSource = $m; $i.EndInit(); $i.Freeze(); $i } catch { $null } finally { if ($m) { $m.Dispose() } } }
function New-LoaderWindow {
  $xml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
 Title="Revival loading" AllowsTransparency="True" Background="Transparent" ShowInTaskbar="False" WindowStyle="None" ResizeMode="NoResize" ShowActivated="False" Topmost="True" IsHitTestVisible="False" Focusable="False"
 FontFamily="Bahnschrift, Segoe UI" FontStretch="Condensed" Foreground="White">
 <Grid x:Name="Root" ClipToBounds="True" Opacity="0">
  <Grid.Background><LinearGradientBrush StartPoint="0,0" EndPoint="1,1"><GradientStop Color="#FF0B0817" Offset="0"/><GradientStop Color="#FF151029" Offset="0.5"/><GradientStop Color="#FF080612" Offset="1"/></LinearGradientBrush></Grid.Background>
  <Grid><Grid.Background><RadialGradientBrush Center="0.5,0.4" GradientOrigin="0.5,0.4" RadiusX="0.62" RadiusY="0.7"><GradientStop x:Name="Glow" Color="#558B5CF6" Offset="0"/><GradientStop x:Name="Glow2" Color="#008B5CF6" Offset="1"/></RadialGradientBrush></Grid.Background></Grid>
  <Viewbox Stretch="Uniform"><Grid Width="1920" Height="1080">
   <Canvas><Polygon x:Name="SlabA" Points="0,250 610,250 470,694 0,694" Opacity="0.22"/><Polygon x:Name="SlabB" Points="1450,250 1920,250 1920,694 1310,694" Fill="#FFB9B2D6" Opacity="0.10"/></Canvas>
   <Grid VerticalAlignment="Top" Margin="70,38,70,0" Height="196"><Grid.ColumnDefinitions><ColumnDefinition/><ColumnDefinition Width="520"/><ColumnDefinition/></Grid.ColumnDefinitions>
    <DockPanel LastChildFill="True"><Image x:Name="LogoA" Width="150" Height="150" Margin="0,0,26,0" DockPanel.Dock="Left" RenderOptions.BitmapScalingMode="HighQuality"/><StackPanel VerticalAlignment="Center"><TextBlock x:Name="NameA" FontSize="50" FontWeight="Bold" TextTrimming="CharacterEllipsis"/><TextBlock x:Name="OvrA" FontSize="30" Foreground="#FFC9C2E6"/></StackPanel></DockPanel>
    <StackPanel Grid.Column="1" VerticalAlignment="Center"><TextBlock x:Name="Mode" FontSize="58" FontWeight="Bold" TextAlignment="Center"/><TextBlock x:Name="Sub" FontSize="25" Foreground="#FFC9C2E6" TextAlignment="Center" TextWrapping="Wrap" MaxHeight="66" TextTrimming="CharacterEllipsis"/></StackPanel>
    <DockPanel Grid.Column="2" LastChildFill="True"><Image x:Name="LogoB" Width="150" Height="150" Margin="26,0,0,0" DockPanel.Dock="Right" RenderOptions.BitmapScalingMode="HighQuality"/><StackPanel VerticalAlignment="Center"><TextBlock x:Name="NameB" FontSize="50" FontWeight="Bold" TextAlignment="Right" TextTrimming="CharacterEllipsis"/><TextBlock x:Name="OvrB" FontSize="30" Foreground="#FFC9C2E6" TextAlignment="Right"/></StackPanel></DockPanel>
   </Grid>
   <Grid x:Name="CardA" Width="292" Height="392" HorizontalAlignment="Left" VerticalAlignment="Top" Margin="170,276,0,0"><Grid.RenderTransform><TranslateTransform x:Name="CardAX"/></Grid.RenderTransform><Border x:Name="EdgeA" CornerRadius="16" Background="#FF14102A" BorderThickness="3"><Border.Effect><DropShadowEffect x:Name="AuraA" BlurRadius="50" ShadowDepth="0" Opacity="0.8"/></Border.Effect></Border><Image x:Name="PicA" Margin="6" Stretch="Uniform" RenderOptions.BitmapScalingMode="HighQuality"/><TextBlock x:Name="NoA" FontSize="120" FontWeight="Bold" HorizontalAlignment="Center" VerticalAlignment="Center"/></Grid>
   <Grid x:Name="CardB" Width="292" Height="392" HorizontalAlignment="Right" VerticalAlignment="Top" Margin="0,276,170,0"><Grid.RenderTransform><TranslateTransform x:Name="CardBX"/></Grid.RenderTransform><Border x:Name="EdgeB" CornerRadius="16" Background="#FF14102A" BorderThickness="3"><Border.Effect><DropShadowEffect x:Name="AuraB" BlurRadius="50" ShadowDepth="0" Opacity="0.8"/></Border.Effect></Border><Image x:Name="PicB" Margin="6" Stretch="Uniform" RenderOptions.BitmapScalingMode="HighQuality"/><TextBlock x:Name="NoB" FontSize="120" FontWeight="Bold" HorizontalAlignment="Center" VerticalAlignment="Center"/></Grid>
   <Grid x:Name="Mid" VerticalAlignment="Top" HorizontalAlignment="Center" Width="880" Margin="0,268,0,0"><Grid.ColumnDefinitions><ColumnDefinition/><ColumnDefinition Width="110"/><ColumnDefinition/></Grid.ColumnDefinitions><Grid.RowDefinitions><RowDefinition Height="98"/><RowDefinition/></Grid.RowDefinitions>
    <StackPanel VerticalAlignment="Center"><TextBlock x:Name="ManA" FontSize="38" FontWeight="Bold" TextTrimming="CharacterEllipsis"/><TextBlock x:Name="LineA" FontSize="22" Foreground="#FFC9C2E6" TextTrimming="CharacterEllipsis"/></StackPanel>
    <Border Grid.Column="1" x:Name="PosBox" CornerRadius="10" Height="54" Width="84"><TextBlock x:Name="Pos" FontSize="32" FontWeight="Bold" HorizontalAlignment="Center" VerticalAlignment="Center"/></Border>
    <StackPanel Grid.Column="2" VerticalAlignment="Center"><TextBlock x:Name="ManB" FontSize="38" FontWeight="Bold" TextAlignment="Right" TextTrimming="CharacterEllipsis"/><TextBlock x:Name="LineB" FontSize="22" Foreground="#FFC9C2E6" TextAlignment="Right" TextTrimming="CharacterEllipsis"/></StackPanel>
    <StackPanel x:Name="Bars" Grid.Row="1" Grid.ColumnSpan="3" Margin="0,6,0,0"/>
   </Grid>
   <StackPanel x:Name="RailA" Orientation="Horizontal" HorizontalAlignment="Left" VerticalAlignment="Top" Margin="70,712,0,0"/>
   <StackPanel x:Name="RailB" Orientation="Horizontal" HorizontalAlignment="Right" VerticalAlignment="Top" Margin="0,712,70,0"/>
   <WrapPanel x:Name="Rules" HorizontalAlignment="Center" VerticalAlignment="Top" MaxWidth="500" Margin="0,712,0,0" MaxHeight="172"/>
   <Border VerticalAlignment="Bottom" Height="164" Background="#E60A0816" BorderThickness="0,3,0,0" x:Name="Dock"><Grid Margin="70,0"><Grid.ColumnDefinitions><ColumnDefinition Width="Auto"/><ColumnDefinition/><ColumnDefinition Width="Auto"/></Grid.ColumnDefinitions>
    <Border x:Name="HandsBox" Width="94" Height="94" CornerRadius="47" BorderThickness="4" VerticalAlignment="Center"><Grid><TextBlock Text="&#x2715;" FontFamily="Segoe UI Symbol" FontSize="46" FontWeight="Bold" HorizontalAlignment="Center" VerticalAlignment="Center"/></Grid></Border>
    <StackPanel Grid.Column="1" VerticalAlignment="Center" Margin="28,0"><TextBlock x:Name="Head" Text="Don't press anything" FontSize="46" FontWeight="Bold"/><TextBlock x:Name="Doing" FontSize="26" Foreground="#FFD9D3F2" TextTrimming="CharacterEllipsis"/></StackPanel>
    <StackPanel x:Name="Steps" Grid.Column="2" Orientation="Horizontal" VerticalAlignment="Center"/>
   </Grid></Border>
   <Rectangle x:Name="Run" Height="3" Width="420" VerticalAlignment="Bottom" HorizontalAlignment="Left" Margin="0,0,0,162"><Rectangle.RenderTransform><TranslateTransform x:Name="RunX"/></Rectangle.RenderTransform></Rectangle>
  </Grid></Viewbox>
 </Grid>
</Window>
'@
  $w = [Windows.Markup.XamlReader]::Parse($xml)
  $w.Add_SourceInitialized({ $h = [Windows.Interop.WindowInteropHelper]::new($this).Handle; [OverlayNative]::MakePassive($h); Hide-FromCapture $h })
  $w
}
function Get-LoaderPart([string]$n) { $script:LoaderWindow.FindName($n) }
$LoadSteps = @(@{ t='Rules'; s=@('start','boot','menu') }, @{ t='Teams'; s=@('teams') }, @{ t='Tip-off'; s=@('loading') })
# Everything that stays the same for one game.
function Set-Loader($deck) {
  $m = $deck.match; $tone = New-Brush (Get-Tint $m.color)
  (Get-LoaderPart 'Glow').Color = [Windows.Media.ColorConverter]::ConvertFromString((Get-Tint $m.color '66')); (Get-LoaderPart 'Glow2').Color = [Windows.Media.ColorConverter]::ConvertFromString((Get-Tint $m.color '00'))
  foreach ($n in 'SlabA','Run') { (Get-LoaderPart $n).Fill = $tone }; foreach ($n in 'Dock','HandsBox','EdgeA') { (Get-LoaderPart $n).BorderBrush = $tone }; (Get-LoaderPart 'PosBox').Background = $tone
  (Get-LoaderPart 'Mode').Text = "$($m.title)".ToUpper(); (Get-LoaderPart 'Sub').Text = "$($m.sub)"
  foreach ($i in 0, 1) { $x = 'A','B'; $x = $x[$i]; (Get-LoaderPart "Name$x").Text = "$($deck.names[$i])".ToUpper(); (Get-LoaderPart "Ovr$x").Text = "$($m.ovr[$i]) OVERALL"; (Get-LoaderPart "Logo$x").Source = Get-Png $m.logos[$i] }
  $box = Get-LoaderPart 'Rules'; $box.Children.Clear()
  foreach ($r in @(@($m.rules) + @(@($m.goals) | Where-Object { $_ } | Select-Object -First 2 | ForEach-Object { [pscustomobject]@{ t = "$([char]0x25CE)  $_"; pz = $false } }))) { $b = [Windows.Controls.Border]::new(); $b.CornerRadius = '9'; $b.Padding = '13,6,13,7'; $b.Margin = '4'; $b.Background = New-Brush $(if ($r.pz) { '#33FFD45B' } else { '#22FFFFFF' }); $t = New-Text "$($r.t)" 20 $(if ($r.pz) { New-Brush '#FFFFD45B' } else { New-Brush '#FFFFFFFF' }) $true; $t.MaxWidth = 460; $b.Child = $t; [void]$box.Children.Add($b) }
  $script:LoaderTiles = @(@(), @())
  foreach ($side in 0, 1) {
    $rail = Get-LoaderPart $(if ($side) { 'RailB' } else { 'RailA' }); $rail.Children.Clear()
    for ($i = 0; $i -lt @($m.five[$side]).Count; $i++) {
      $card = $deck.teams[$side][$i]; $e = [Windows.Controls.Border]::new(); $e.Width = 116; $e.Height = 166; $e.Margin = $(if ($side) { '10,0,0,0' } else { '0,0,10,0' }); $e.CornerRadius = '9'; $e.BorderThickness = '2'; $e.Background = New-Brush '#FF14102A'; $e.BorderBrush = New-Brush (Get-Tint $card.color '88')
      $g = [Windows.Controls.Grid]::new(); $txt = New-Text "$($card.ovr)" 40 (New-Brush '#FFFFFFFF') $true; $txt.HorizontalAlignment = 'Center'; $txt.VerticalAlignment = 'Center'; [void]$g.Children.Add($txt); $im = [Windows.Controls.Image]::new(); $im.Margin = '3'; $im.Source = Get-CardImage $card $deck; [Windows.Media.RenderOptions]::SetBitmapScalingMode($im, 'HighQuality'); [void]$g.Children.Add($im); $e.Child = $g
      [void]$rail.Children.Add($e); $script:LoaderTiles[$side] += $e
    }
  }
  $steps = Get-LoaderPart 'Steps'; $steps.Children.Clear(); $script:LoaderDots = @()
  foreach ($x in $LoadSteps) { $p = [Windows.Controls.StackPanel]::new(); $p.Width = 128; $c = [Windows.Controls.Border]::new(); $c.Width = 42; $c.Height = 42; $c.CornerRadius = '21'; $c.BorderThickness = '3'; $k = New-Text '' 22 (New-Brush '#FFFFFFFF') $true; $k.HorizontalAlignment = 'Center'; $k.VerticalAlignment = 'Center'; $c.Child = $k; $t = New-Text $x.t 20 (New-Brush '#FFC9C2E6') $true; $t.TextAlignment = 'Center'; $t.Margin = '0,6,0,0'; [void]$p.Children.Add($c); [void]$p.Children.Add($t); [void]$steps.Children.Add($p); $script:LoaderDots += @{ c=$c; k=$k; t=$t } }
  $script:LoaderPair = -1; $script:LoaderNext = [DateTime]::MinValue; $script:LoaderStep = ''
}
# One matchup after the other: both cards and what they do better.
function Show-Pair($deck, [int]$i) {
  $m = $deck.match; $a = $deck.teams[0][$i]; $b = $deck.teams[1][$i]; $x = @($m.five[0])[$i]; $y = @($m.five[1])[$i]; if (-not $a -or -not $b) { return }
  foreach ($q in @(@('A', $a, $x, -260), @('B', $b, $y, 260))) {
    $n = $q[0]; $c = $q[1]; $col = Get-Tint $c.color; (Get-LoaderPart "Edge$n").BorderBrush = New-Brush $col; (Get-LoaderPart "Aura$n").Color = [Windows.Media.ColorConverter]::ConvertFromString($col); $pic = Get-CardImage $c $deck; (Get-LoaderPart "Pic$n").Source = $pic; (Get-LoaderPart "No$n").Text = $(if ($pic) { '' } else { "$($c.ovr)" })
    (Get-LoaderPart "Man$n").Text = "$($c.n)"; (Get-LoaderPart "Line$n").Text = (@("$($c.ovr) overall", "$($c.gem)", "$($q[2].h)", $(if ($q[2].b) { "$($q[2].b) gold+ badges" })) | Where-Object { $_ }) -join '  ·  '
    Start-Move (Get-LoaderPart "Card${n}X") $TX $q[3] 0 520; Start-Move (Get-LoaderPart "Card$n") $Op 0 1 300
  }
  (Get-LoaderPart 'Pos').Text = ("$($a.pos)" -split '/')[0]
  $bars = Get-LoaderPart 'Bars'; $bars.Children.Clear(); $mine = New-Brush (Get-Tint $m.color); $soft = New-Brush '#FFA9A0CF'; $white = New-Brush '#FFFFFFFF'; $back = New-Brush '#24FFFFFF'
  for ($k = 0; $k -lt @($m.cats).Count; $k++) {
    $u = [int]$x.cats[$k]; $v = [int]$y.cats[$k]; $g = [Windows.Controls.Grid]::new(); $g.Height = 50
    foreach ($w in 60, 270, 220, 270, 60) { $d = [Windows.Controls.ColumnDefinition]::new(); $d.Width = [Windows.GridLength]::new($w); $g.ColumnDefinitions.Add($d) }
    $t1 = New-Text "$u" 30 $(if ($u -ge $v) { $white } else { $soft }) $true; $t2 = New-Text "$($m.cats[$k])" 23 (New-Brush '#FFD9D3F2'); $t2.TextAlignment = 'Center'; $t3 = New-Text "$v" 30 $(if ($v -ge $u) { $white } else { $soft }) $true; $t3.TextAlignment = 'Right'
    $col = 0; foreach ($e in $t1, $null, $t2, $null, $t3) { if ($e) { $e.VerticalAlignment = 'Center'; [Windows.Controls.Grid]::SetColumn($e, $col); [void]$g.Children.Add($e) }; $col++ }
    foreach ($s in @(@(1, $u, 'Right', $(if ($u -ge $v) { $mine } else { $soft })), @(3, $v, 'Left', $(if ($v -ge $u) { New-Brush '#FFFFFFFF' } else { $soft })))) {
      $bg = [Windows.Controls.Border]::new(); $bg.Height = 12; $bg.CornerRadius = '6'; $bg.Background = $back; $f = [Windows.Controls.Border]::new(); $f.Height = 12; $f.CornerRadius = '6'; $f.Background = $s[3]; $f.HorizontalAlignment = $s[2]; $f.Width = 0
      foreach ($e in $bg, $f) { $e.VerticalAlignment = 'Center'; [Windows.Controls.Grid]::SetColumn($e, $s[0]); [void]$g.Children.Add($e) }; Start-Move $f ([Windows.FrameworkElement]::WidthProperty) 0 (270 * [math]::Max(0.0, [math]::Min(1.0, ($s[1] - 25) / 74.0))) 620 (120 + 60 * $k)
    }
    [void]$bars.Children.Add($g)
  }
  foreach ($side in 0, 1) { $n = 0; foreach ($e in $script:LoaderTiles[$side]) { $e.Opacity = $(if ($n -eq $i) { 1 } else { .5 }); $n++ } }
}
function Set-LoaderStep($s) {
  $at = 0; for ($i = 0; $i -lt $LoadSteps.Count; $i++) { if ($s.state -in $LoadSteps[$i].s) { $at = $i } }
  $key = "$at/$($s.msg)"; if ($key -eq $script:LoaderStep) { return }; $script:LoaderStep = $key
  (Get-LoaderPart 'Doing').Text = $(if ($s.msg) { "MyTEAM Revival is at work: $($s.msg)" } else { 'MyTEAM Revival is setting up the game.' })
  for ($i = 0; $i -lt $script:LoaderDots.Count; $i++) { $d = $script:LoaderDots[$i]; $d.k.Text = $(if ($i -lt $at) { [string][char]0x2713 } else { "$($i + 1)" }); $d.c.Background = New-Brush $(if ($i -lt $at) { '#FF5FD04F' } elseif ($i -eq $at) { '#FF6A4BE0' } else { '#22FFFFFF' }); $d.c.BorderBrush = New-Brush $(if ($i -eq $at) { '#FFFFFFFF' } else { '#00FFFFFF' }); $d.t.Foreground = New-Brush $(if ($i -le $at) { '#FFFFFFFF' } else { '#FF8F86B8' }) }
}
# Is it time for the loading screen? A question the game asks the owner, or a reader that went quiet, takes it away at once.
function Test-Loader($s, $deck, [int64]$now) { [bool]($deck -and $deck.match -and $s -and $s.id -and $s.id -eq $deck.id -and -not $s.done -and $s.state -in 'start','boot','menu','teams','loading' -and ($now - [int64]$s.at) -lt 75 -and $script:LoaderOff -ne $s.id) }
function Hide-Loader { if ($script:LoaderOn) { $script:LoaderOn = $false; $script:LoaderOut = [DateTime]::UtcNow.AddMilliseconds(620); if ($script:LoaderWindow) { Start-Move (Get-LoaderPart 'Root') $Op 1 0 560 0 'in' } } }
function Step-Loader($bounds) {
  $deck = Read-Cached $script:CardSignal; $s = Read-Cached 'auto_status.json'; $now = [DateTime]::UtcNow
  $want = $bounds -and $script:Unseen -and $script:StageMode -ne 'off' -and (Test-Loader $s $deck ([DateTimeOffset]::UtcNow.ToUnixTimeSeconds()))
  if (-not $want) { Hide-Loader; if ($script:LoaderWindow -and $script:LoaderWindow.IsVisible -and $now -ge $script:LoaderOut) { $script:LoaderWindow.Hide() }; return }
  if (-not $script:LoaderWindow) { $script:LoaderWindow = New-LoaderWindow }
  if ($script:LoaderId -ne $s.id) { $script:LoaderId = $s.id; Set-Loader $deck }
  if (-not $script:LoaderOn) {
    $script:LoaderOn = $true; $script:LoaderPlace = ''; if (-not $script:LoaderWindow.IsVisible) { $script:LoaderWindow.Width = 1; $script:LoaderWindow.Height = 1; $script:LoaderWindow.Show() }; Start-Move (Get-LoaderPart 'Root') $Op 0 1 320
    $a = [Windows.Media.Animation.DoubleAnimation]::new(-420, 1920, [Windows.Duration]::new([TimeSpan]::FromMilliseconds(1900))); $a.RepeatBehavior = [Windows.Media.Animation.RepeatBehavior]::Forever; [Windows.Media.Animation.Timeline]::SetDesiredFrameRate($a, 30); (Get-LoaderPart 'RunX').BeginAnimation($TX, $a)
    $a = [Windows.Media.Animation.DoubleAnimation]::new(1, .45, [Windows.Duration]::new([TimeSpan]::FromMilliseconds(800))); $a.AutoReverse = $true; $a.RepeatBehavior = [Windows.Media.Animation.RepeatBehavior]::Forever; [Windows.Media.Animation.Timeline]::SetDesiredFrameRate($a, 20); (Get-LoaderPart 'HandsBox').BeginAnimation($Op, $a)
  }
  $place = $bounds -join ','; if ($place -ne $script:LoaderPlace) { $script:LoaderPlace = $place; [OverlayNative]::FitGame([Windows.Interop.WindowInteropHelper]::new($script:LoaderWindow).Handle, $bounds) }
  Set-LoaderStep $s
  if ($now -ge $script:LoaderNext) { $script:LoaderPair = ($script:LoaderPair + 1) % [math]::Max(1, @($deck.match.five[0]).Count); $script:LoaderNext = $now.AddMilliseconds(4600); Show-Pair $deck $script:LoaderPair }
}
