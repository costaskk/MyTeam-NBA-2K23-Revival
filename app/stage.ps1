# The stage over the whole game: small banners, the sudden-death call and the closing sequence. Click-through, never takes the focus.
$script:StageWindow = $null; $script:StageUntil = [DateTime]::MinValue; $script:StageQueue = @(); $script:StageBusy = ''
$StageColor = @{ good='#5FD04F'; bad='#FF6B6B'; gold='#FFD45B'; crunch='#FF9F43' }
function New-Brush([string]$c) { $b = [Windows.Media.SolidColorBrush]::new([Windows.Media.ColorConverter]::ConvertFromString($c)); $b.Freeze(); $b }
# Moves one number of one element. The first value holds until the delay is over.
function Start-Move($e, $prop, [double]$from, [double]$to, [int]$ms, [int]$delay = 0, [string]$ease = 'out') {
  $a = [Windows.Media.Animation.DoubleAnimation]::new($from, $to, [Windows.Duration]::new([TimeSpan]::FromMilliseconds($ms)))
  if ($delay) { $a.BeginTime = [TimeSpan]::FromMilliseconds($delay) }
  if ($ease -eq 'back') { $f = [Windows.Media.Animation.BackEase]::new(); $f.Amplitude = .35 } elseif ($ease -eq 'line') { $f = $null } else { $f = [Windows.Media.Animation.CubicEase]::new() }
  if ($f) { $f.EasingMode = $(if ($ease -eq 'in') { 'EaseIn' } else { 'EaseOut' }); $a.EasingFunction = $f }
  $e.BeginAnimation($prop, $null); $e.SetValue($prop, $from); $e.BeginAnimation($prop, $a)
}
$script:Op = [Windows.UIElement]::OpacityProperty; $script:TX = [Windows.Media.TranslateTransform]::XProperty; $script:TY = [Windows.Media.TranslateTransform]::YProperty; $script:SX = [Windows.Media.ScaleTransform]::ScaleXProperty; $script:SY = [Windows.Media.ScaleTransform]::ScaleYProperty
function New-StageWindow {
  $xml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
 Title="Revival stage" AllowsTransparency="True" Background="Transparent" ShowInTaskbar="False" WindowStyle="None" ResizeMode="NoResize" ShowActivated="False" Topmost="True" IsHitTestVisible="False" Focusable="False"
 FontFamily="Bahnschrift, Segoe UI" FontStretch="Condensed" Foreground="White">
 <Grid x:Name="Root" ClipToBounds="True">
  <Grid x:Name="Scrim" Opacity="0"><Grid.Background><RadialGradientBrush Center="0.5,0.45" GradientOrigin="0.5,0.45" RadiusX="0.85" RadiusY="0.95"><GradientStop x:Name="Glow" Color="#CC1C3A24" Offset="0"/><GradientStop Color="#F2080512" Offset="0.75"/></RadialGradientBrush></Grid.Background></Grid>
  <Viewbox Stretch="Uniform"><Grid Width="1920" Height="1080" ClipToBounds="False">
   <Canvas x:Name="Bits"/>
   <Grid x:Name="Bars" Opacity="0">
    <Rectangle x:Name="BarA" Width="3000" Height="190" VerticalAlignment="Top" Margin="-540,292,-540,0" RenderTransformOrigin="0.5,0.5"><Rectangle.RenderTransform><TransformGroup><SkewTransform AngleX="-22"/><TranslateTransform x:Name="BarAX"/></TransformGroup></Rectangle.RenderTransform><Rectangle.Fill><LinearGradientBrush StartPoint="0,0" EndPoint="1,0"><GradientStop x:Name="C1" Color="#005FD04F" Offset="0.1"/><GradientStop x:Name="C2" Color="#AA5FD04F" Offset="0.5"/><GradientStop x:Name="C3" Color="#005FD04F" Offset="0.9"/></LinearGradientBrush></Rectangle.Fill></Rectangle>
    <Rectangle x:Name="LineA" Height="4" VerticalAlignment="Top" Margin="0,284,0,0" RenderTransformOrigin="0,0.5"><Rectangle.RenderTransform><ScaleTransform x:Name="LineAS"/></Rectangle.RenderTransform></Rectangle>
    <Rectangle x:Name="LineB" Height="4" VerticalAlignment="Top" Margin="0,486,0,0" RenderTransformOrigin="1,0.5"><Rectangle.RenderTransform><ScaleTransform x:Name="LineBS"/></Rectangle.RenderTransform></Rectangle>
   </Grid>
   <StackPanel x:Name="Final" Opacity="0" VerticalAlignment="Top" Margin="0,212,0,0">
    <TextBlock x:Name="Kicker" FontSize="34" FontWeight="SemiBold" TextAlignment="Center" Opacity="0"/>
    <TextBlock x:Name="Word" FontSize="250" FontWeight="Bold" TextAlignment="Center" LineHeight="236" LineStackingStrategy="BlockLineHeight" Margin="0,30,0,0" RenderTransformOrigin="0.5,0.55"><TextBlock.RenderTransform><ScaleTransform x:Name="WordS"/></TextBlock.RenderTransform></TextBlock>
    <Grid x:Name="Board" HorizontalAlignment="Center" Margin="0,44,0,0" Opacity="0"><Grid.RenderTransform><TranslateTransform x:Name="BoardY"/></Grid.RenderTransform><Grid.ColumnDefinitions><ColumnDefinition Width="560"/><ColumnDefinition Width="Auto"/><ColumnDefinition Width="560"/></Grid.ColumnDefinitions>
     <TextBlock x:Name="Me" FontSize="44" FontWeight="SemiBold" TextAlignment="Right" VerticalAlignment="Center" TextTrimming="CharacterEllipsis"/>
     <Border Grid.Column="1" Background="#E60E0B1C" BorderBrush="#553B3268" BorderThickness="2" CornerRadius="18" Padding="38,8" Margin="34,0"><StackPanel Orientation="Horizontal"><TextBlock x:Name="A" FontSize="92" FontWeight="Bold"/><TextBlock Text="–" FontSize="70" Foreground="#FFA9A0CF" Margin="24,6,24,0"/><TextBlock x:Name="B" FontSize="92" FontWeight="Bold" Foreground="#FFA9A0CF"/></StackPanel></Border>
     <TextBlock x:Name="Opp" Grid.Column="2" FontSize="44" FontWeight="SemiBold" Foreground="#FFC9C2E6" VerticalAlignment="Center" TextTrimming="CharacterEllipsis"/>
    </Grid>
    <TextBlock x:Name="Star" FontSize="36" TextAlignment="Center" Margin="0,34,0,0" Opacity="0"/>
    <TextBlock x:Name="Next" FontSize="26" TextAlignment="Center" Foreground="#FFC9C2E6" Margin="0,42,0,0" Opacity="0"/>
   </StackPanel>
   <Grid x:Name="Sudden" Opacity="0" VerticalAlignment="Top" Margin="0,230,0,0" Height="250">
    <Rectangle Margin="-600,0"><Rectangle.Fill><LinearGradientBrush StartPoint="0,0" EndPoint="1,0"><GradientStop Color="#00B3122A" Offset="0.12"/><GradientStop Color="#F2B3122A" Offset="0.36"/><GradientStop Color="#F2B3122A" Offset="0.64"/><GradientStop Color="#00B3122A" Offset="0.88"/></LinearGradientBrush></Rectangle.Fill></Rectangle>
    <StackPanel VerticalAlignment="Center"><TextBlock Text="SUDDEN DEATH" FontSize="40" FontWeight="SemiBold" TextAlignment="Center" Foreground="#FFFFD4DA"/><TextBlock Text="NEXT BUCKET WINS" FontSize="128" FontWeight="Bold" TextAlignment="Center" RenderTransformOrigin="0.5,0.5"><TextBlock.RenderTransform><ScaleTransform x:Name="SuddenS"/></TextBlock.RenderTransform></TextBlock></StackPanel>
   </Grid>
   <Grid x:Name="Four" Opacity="0" VerticalAlignment="Top" Height="420" Margin="0,54,0,0">
    <Rectangle Margin="-600,70,-600,60"><Rectangle.RenderTransform><TranslateTransform x:Name="FourBarX"/></Rectangle.RenderTransform><Rectangle.Fill><LinearGradientBrush StartPoint="0,0" EndPoint="1,0"><GradientStop Color="#0014B84B" Offset="0.16"/><GradientStop Color="#E00B5F2A" Offset="0.36"/><GradientStop Color="#E0083F1E" Offset="0.62"/><GradientStop Color="#0014B84B" Offset="0.86"/></LinearGradientBrush></Rectangle.Fill></Rectangle>
    <Rectangle Height="3" VerticalAlignment="Top" Margin="380,70,380,0" Fill="#FF35F07C"/><Rectangle Height="3" VerticalAlignment="Bottom" Margin="380,0,380,60" Fill="#FF35F07C"/>
    <Canvas x:Name="Rings"/>
    <Grid x:Name="FourCard" Width="224" Height="300" HorizontalAlignment="Left" Margin="560,0,0,0" RenderTransformOrigin="0.5,0.5"><Grid.RenderTransform><TransformGroup><ScaleTransform x:Name="FourCardS"/><RotateTransform Angle="-5"/><TranslateTransform x:Name="FourCardX"/></TransformGroup></Grid.RenderTransform><Border CornerRadius="10" Background="#FF101A14" BorderBrush="#FF35F07C" BorderThickness="3"><Border.Effect><DropShadowEffect Color="#35F07C" BlurRadius="46" ShadowDepth="0" Opacity="0.9"/></Border.Effect></Border><Image x:Name="FourPic" Stretch="UniformToFill" Margin="4" RenderOptions.BitmapScalingMode="HighQuality"/></Grid>
    <TextBlock x:Name="FourNo" Text="4" FontSize="380" FontWeight="Bold" Foreground="#FFEFFFF4" LineHeight="330" LineStackingStrategy="BlockLineHeight" VerticalAlignment="Center" HorizontalAlignment="Left" Margin="830,0,0,14" RenderTransformOrigin="0.5,0.5"><TextBlock.RenderTransform><ScaleTransform x:Name="FourNoS"/></TextBlock.RenderTransform><TextBlock.Effect><DropShadowEffect Color="#35F07C" BlurRadius="60" ShadowDepth="0" Opacity="0.95"/></TextBlock.Effect></TextBlock>
    <StackPanel x:Name="FourText" VerticalAlignment="Center" HorizontalAlignment="Left" Margin="1050,0,0,8"><StackPanel.RenderTransform><TranslateTransform x:Name="FourTextX"/></StackPanel.RenderTransform><TextBlock Text="FROM THE FOUR-POINT LINE" FontSize="27" FontWeight="SemiBold" Foreground="#FF8DFFB8"/><TextBlock x:Name="FourName" FontSize="72" FontWeight="Bold" MaxWidth="640" TextTrimming="CharacterEllipsis"/><TextBlock x:Name="FourLine" FontSize="27" Foreground="#FFD6F5E1"/></StackPanel>
   </Grid>
   <Border x:Name="Toast" Opacity="0" HorizontalAlignment="Center" VerticalAlignment="Top" Margin="0,128,0,0" Background="#F20E0B1C" BorderThickness="0,0,0,4" CornerRadius="12" Padding="34,14,34,14"><Border.RenderTransform><TranslateTransform x:Name="ToastY"/></Border.RenderTransform><StackPanel><TextBlock x:Name="ToastHead" FontSize="36" FontWeight="Bold" TextAlignment="Center"/><TextBlock x:Name="ToastText" FontSize="24" Foreground="#FFE4DFF7" TextAlignment="Center"/></StackPanel></Border>
  </Grid></Viewbox>
 </Grid>
</Window>
'@
  $w = [Windows.Markup.XamlReader]::Parse($xml)
  $w.Add_SourceInitialized({ $h = [Windows.Interop.WindowInteropHelper]::new($this).Handle; [OverlayNative]::MakePassive($h); Hide-FromCapture $h })
  $w
}
function Get-Part([string]$n) { $script:StageWindow.FindName($n) }
function Open-Stage($bounds) {
  if (-not $script:StageWindow) { $script:StageWindow = New-StageWindow }
  if (-not $script:StageWindow.IsVisible) { $script:StageWindow.Width = 1; $script:StageWindow.Height = 1; $script:StageWindow.Show() }
  [OverlayNative]::FitGame([Windows.Interop.WindowInteropHelper]::new($script:StageWindow).Handle, $bounds)
}
function Show-Toast($x) {
  $tone = New-Brush $StageColor[$x.tone]; (Get-Part 'Toast').BorderBrush = $tone; $h = Get-Part 'ToastHead'; $h.Text = $x.head; $h.Foreground = $tone; (Get-Part 'ToastText').Text = $x.text
  Start-Move (Get-Part 'ToastY') $TY -46 0 420 0 'back'; Start-Move (Get-Part 'Toast') $Op 0 1 220; 3400
}
# x: n, name, line, pic. A band across the upper part of the picture, so the court stays free.
function Show-Four($x) {
  (Get-Part 'FourName').Text = $(if ($x.name) { "$($x.name)".ToUpper() } else { 'BANG' }); (Get-Part 'FourLine').Text = "$($x.line)"; $card = Get-Part 'FourCard'; $card.Visibility = $(if ($x.pic) { 'Visible' } else { 'Hidden' }); (Get-Part 'FourPic').Source = $x.pic
  Start-Move (Get-Part 'Four') $Op 0 1 110; Start-Move (Get-Part 'FourBarX') $TX -1800 0 420; foreach ($p in $SX, $SY) { Start-Move (Get-Part 'FourNoS') $p 3.2 1 420 90 'back'; Start-Move (Get-Part 'FourCardS') $p .4 1 480 160 'back' }
  Start-Move (Get-Part 'FourNo') $Op 0 1 160 90; Start-Move $card $Op 0 1 160 160; Start-Move (Get-Part 'FourCardX') $TX -300 0 480 160; Start-Move (Get-Part 'FourTextX') $TX 260 0 460 260; Start-Move (Get-Part 'FourText') $Op 0 1 260 260
  $rings = Get-Part 'Rings'; $rings.Children.Clear(); $green = New-Brush '#FF35F07C'
  foreach ($i in 0..3) {
    $e = [Windows.Shapes.Ellipse]::new(); $e.Width = 260; $e.Height = 260; $e.Stroke = $green; $e.StrokeThickness = 7 - $i; $e.Opacity = 0; $e.RenderTransformOrigin = '0.5,0.5'; $s = [Windows.Media.ScaleTransform]::new(); $e.RenderTransform = $s; [Windows.Controls.Canvas]::SetLeft($e, 800); [Windows.Controls.Canvas]::SetTop($e, 75); [void]$rings.Children.Add($e)
    foreach ($p in $SX, $SY) { Start-Move $s $p .2 (3.4 + $i) 1100 (120 + $i * 150) }; Start-Move $e $Op .9 0 1100 (120 + $i * 150)
  }
  3200
}
function Show-Sudden { $e = Get-Part 'Sudden'; Start-Move $e $Op 0 1 180; foreach ($p in $SX, $SY) { Start-Move (Get-Part 'SuddenS') $p 1.7 1 420 0 'back' }; 4200 }
# x: win, home, away, sudden, mode, me, opp, star, next
function Show-Final($x) {
  $main = if ($x.win) { '5FD04F' } else { 'FF5468' }; $tone = New-Brush "#FF$main"; $col = { param($a) [Windows.Media.ColorConverter]::ConvertFromString("#$a$main") }
  (Get-Part 'C1').Color = & $col '00'; (Get-Part 'C2').Color = & $col 'B8'; (Get-Part 'C3').Color = & $col '00'; (Get-Part 'Glow').Color = [Windows.Media.ColorConverter]::ConvertFromString($(if ($x.win) { '#D11B4A2A' } else { '#D1471522' }))
  foreach ($n in 'LineA','LineB') { (Get-Part $n).Fill = $tone }
  $k = Get-Part 'Kicker'; $k.Foreground = $tone; $k.Text = $(if ($x.sudden) { if ($x.win) { 'SUDDEN DEATH WINNER' } else { 'SUDDEN DEATH' } } elseif ($x.mode -eq 'ct') { 'CLUTCH TIME' } elseif ($x.mode -eq 'tt') { 'TRIPLE THREAT' } else { 'FINAL' })
  (Get-Part 'Word').Text = $(if ($x.win) { 'VICTORY' } else { 'DEFEAT' }); (Get-Part 'Me').Text = $x.me; (Get-Part 'Opp').Text = $x.opp; (Get-Part 'A').Text = "$($x.home)"; (Get-Part 'B').Text = "$($x.away)"; (Get-Part 'A').Foreground = $tone; (Get-Part 'Star').Text = $x.star; (Get-Part 'Next').Text = $x.next
  Start-Move (Get-Part 'Scrim') $Op 0 1 320; Start-Move (Get-Part 'Bars') $Op 0 1 200 120; Start-Move (Get-Part 'BarAX') $TX $(if ($x.win) { -1700 } else { 1700 }) 0 620 120
  Start-Move (Get-Part 'LineAS') $SX 0 1 700 220; Start-Move (Get-Part 'LineBS') $SX 0 1 700 320; Start-Move (Get-Part 'Final') $Op 0 1 160 260
  foreach ($p in $SX, $SY) { Start-Move (Get-Part 'WordS') $p 2.5 1 460 260 }; Start-Move (Get-Part 'Kicker') $Op 0 1 300 620
  Start-Move (Get-Part 'BoardY') $TY 60 0 480 900 'back'; Start-Move (Get-Part 'Board') $Op 0 1 300 900; Start-Move (Get-Part 'Star') $Op 0 1 400 1500; Start-Move (Get-Part 'Next') $Op 0 1 400 2200
  $bits = Get-Part 'Bits'; $bits.Children.Clear()
  if ($x.win) {
    $r = [Random]::new(); $tones = @('#FF5FD04F', '#FFFFD45B', '#FFAE82FF', '#FFFFFFFF', '#FF4FD8FF') | ForEach-Object { New-Brush $_ }
    foreach ($i in 1..70) {
      $b = [Windows.Shapes.Rectangle]::new(); $b.Width = 8 + $r.Next(12); $b.Height = 14 + $r.Next(18); $b.Fill = $tones[$r.Next($tones.Count)]; $b.Opacity = .9; [Windows.Controls.Canvas]::SetLeft($b, $r.Next(1920)); [Windows.Controls.Canvas]::SetTop($b, -80)
      $t = [Windows.Media.TransformGroup]::new(); $spin = [Windows.Media.RotateTransform]::new($r.Next(360)); $move = [Windows.Media.TranslateTransform]::new(); $t.Children.Add($spin); $t.Children.Add($move); $b.RenderTransform = $t; [void]$bits.Children.Add($b)
      $ms = 2600 + $r.Next(2600); $wait = 500 + $r.Next(2200); Start-Move $move $TY 0 1260 $ms $wait 'line'; Start-Move $move $TX 0 ($r.Next(300) - 150) $ms $wait 'line'; Start-Move $spin ([Windows.Media.RotateTransform]::AngleProperty) 0 ($r.Next(1400) - 700) $ms $wait 'line'
    }
  }
  7000
}
function Close-Scene { foreach ($n in 'Toast', 'Sudden', 'Four', 'Scrim', 'Bars', 'Final') { $e = Get-Part $n; if ($e.Opacity -gt 0) { Start-Move $e $Op $e.Opacity 0 380 0 'in' } } }
function Add-Scene($x) { $x.till = [DateTime]::UtcNow.AddSeconds(12); if ($x.kind -eq 'result') { $script:StageQueue = @($x); if ($script:StageBusy -ne 'result') { $script:StageUntil = [DateTime]::MinValue } } else { $script:StageQueue = @(@($script:StageQueue) + @($x) | Select-Object -Last 4) } }
# Called many times a second. Runs one scene after the other and hides the window in between, so it costs nothing during play.
function Step-Stage($bounds) {
  $now = [DateTime]::UtcNow; if ($script:StageQueue.Count) { $script:StageQueue = @($script:StageQueue | Where-Object { $_.till -gt $now }) }
  if ($script:StageBusy -eq 'out') { if ($now -ge $script:StageUntil) { $script:StageBusy = ''; if (-not $script:StageQueue.Count) { (Get-Part 'Bits').Children.Clear(); $script:StageWindow.Hide() } }; return }
  if ($script:StageBusy -and ($now -ge $script:StageUntil -or -not $bounds)) { Close-Scene; $script:StageBusy = 'out'; $script:StageUntil = $now.AddMilliseconds(420); return }
  if ($script:StageBusy -or -not $script:StageQueue.Count -or -not $bounds) { return }
  $x = $script:StageQueue[0]; $script:StageQueue = @($script:StageQueue | Select-Object -Skip 1)
  Open-Stage $bounds; $ms = switch ($x.kind) { 'toast' { Show-Toast $x } 'sudden' { Show-Sudden } 'four' { Show-Four $x } 'result' { Show-Final $x } }
  $script:StageBusy = $x.kind; $script:StageUntil = $now.AddMilliseconds(($ms | Select-Object -Last 1))
}
