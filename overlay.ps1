param([string]$Root = '', [int]$LauncherId = 0, [switch]$Standby, [switch]$Lib)
$ErrorActionPreference = 'Stop'
if (-not $Root) { $Root = Split-Path -Parent $MyInvocation.MyCommand.Path }
$Save = Join-Path $Root 'save'
trap { try { Add-Content -LiteralPath (Join-Path $Save 'overlay-error.log') -Value ("[{0:u}] {1}" -f [DateTime]::UtcNow, ($_ | Out-String)) -Encoding UTF8 } catch {}; break }
Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase, System.Windows.Forms
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class OverlayNative {
  [StructLayout(LayoutKind.Sequential)] struct Rect { public int x,y,r,b; }
  [StructLayout(LayoutKind.Sequential)] struct Point { public int x,y; }
  [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h,int index);
  [DllImport("user32.dll")] static extern int SetWindowLong(IntPtr h,int index,int value);
  [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr h,out Rect r);
  [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr h,ref Point p);
  [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h,IntPtr order,int x,int y,int w,int height,uint flags);
  public static void MakePassive(IntPtr h) {
    // Layered WPF window, click-through and no activation.
    SetWindowLong(h,-20,GetWindowLong(h,-20)|0x08000020);
  }
  public static void FitGame(IntPtr h,int[] box) {
    SetWindowPos(h,new IntPtr(-1),box[0],box[1],box[2],box[3],0x0010);
  }
  // Keeps a window out of screen pictures, so the reader sees only the game (Windows 10 version 2004 and later).
  [DllImport("user32.dll",SetLastError=true)] static extern bool SetWindowDisplayAffinity(IntPtr h,uint mode);
  public static bool KeepOut(IntPtr h) { return SetWindowDisplayAffinity(h,0x11); }
  public static bool LetIn(IntPtr h) { return SetWindowDisplayAffinity(h,0); }
  public static bool CardKey() { return GetAsyncKeyState(0x77)<0; }
  static uint gamePid;
  public static int[] GameBounds() {
    var h=GetForegroundWindow(); uint pid; Rect r; Point p=new Point();
    GetWindowThreadProcessId(h,out pid);
    if(pid==0)return null;
    if(pid!=gamePid) {
      try { using(var g=System.Diagnostics.Process.GetProcessById((int)pid)) {
        if(!g.ProcessName.Equals("NBA2K23",StringComparison.OrdinalIgnoreCase))return null;
        gamePid=pid;
      }} catch(Exception){return null;}
    }
    if(!GetClientRect(h,out r)||!ClientToScreen(h,ref p)||r.r<320||r.b<200)return null;
    return new int[]{p.x,p.y,r.r,r.b,(int)pid};
  }
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h,int n);
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] static extern void keybd_event(byte vk,byte scan,uint flags,UIntPtr extra);
  delegate bool EachWindow(IntPtr h,IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(EachWindow f,IntPtr l);
  [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr h,System.Text.StringBuilder s,int n);
  [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr h,System.Text.StringBuilder s,int n);
  // Puts the app's own window in front of the running game, which steps down to the task bar. Same way as auto.ps1.
  public static bool ToLauncher() {
    IntPtr found=IntPtr.Zero, game=GetForegroundWindow();
    EnumWindows(delegate(IntPtr h,IntPtr l){ if(!IsWindowVisible(h))return true; var t=new System.Text.StringBuilder(200); var c=new System.Text.StringBuilder(100); GetWindowText(h,t,200); GetClassName(h,c,100); if(t.ToString().StartsWith("MyTEAM Revival")&&c.ToString().StartsWith("Chrome_WidgetWin")){found=h;return false;} return true; },IntPtr.Zero);
    if(found==IntPtr.Zero)return false;
    if(GameBounds()!=null)ShowWindow(game,6);
    if(IsIconic(found))ShowWindow(found,9);
    keybd_event(0x12,0x38,0,UIntPtr.Zero); bool ok=SetForegroundWindow(found); keybd_event(0x12,0x38,2,UIntPtr.Zero); return ok;
  }
  // A button of any controller, or a key.
  public static bool Pressed(int button,int key) {
    if(GetAsyncKeyState(key)<0)return true;
    for(uint i=0;i<4;i++){ State s; if(GetPad(i,out s)==0&&(s.pad.buttons&button)!=0)return true; }
    return false;
  }
  public static bool ToggleRequested, FixRequested;
  public static IntPtr Handle(IntPtr h, int message, IntPtr w, IntPtr l, ref bool handled) {
    if (message == 0x0312 && w.ToInt32() == 7742) { ToggleRequested = true; handled = true; }
    if (message == 0x0312 && w.ToInt32() == 7743) { FixRequested = true; handled = true; }
    return IntPtr.Zero;
  }
  [StructLayout(LayoutKind.Sequential)] public struct Pad { public ushort buttons; public byte lt; public byte rt; public short lx; public short ly; public short rx; public short ry; }
  [StructLayout(LayoutKind.Sequential)] public struct State { public uint packet; public Pad pad; }
  [DllImport("user32.dll")] private static extern short GetAsyncKeyState(int key);
  [DllImport("user32.dll")] private static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr window, out uint pid);
  public static bool GameShortcut() {
    uint pid;
    GetWindowThreadProcessId(GetForegroundWindow(), out pid);
    if (pid == 0) return false;
    try {
      using (var p = System.Diagnostics.Process.GetProcessById((int)pid)) {
        if (!p.ProcessName.Equals("NBA2K23", StringComparison.OrdinalIgnoreCase)) return false;
      }
    } catch (System.ArgumentException) { return false; }
      catch (System.ComponentModel.Win32Exception) { return false; }
      catch (InvalidOperationException) { return false; }
    return GetAsyncKeyState(0x11) < 0 && GetAsyncKeyState(0x10) < 0 && GetAsyncKeyState(0x4F) < 0;
  }
  [DllImport("user32.dll")] public static extern bool RegisterHotKey(IntPtr h, int id, uint mod, uint key);
  [DllImport("user32.dll")] public static extern bool UnregisterHotKey(IntPtr h, int id);

  [DllImport("xinput1_4.dll", EntryPoint="XInputGetState")] public static extern uint GetPad(uint index, out State state);
}
'@
$xaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml" Title="MyTEAM Game Tracker" Width="352" SizeToContent="Height" WindowStyle="None" ResizeMode="NoResize" AllowsTransparency="True" Background="Transparent" Topmost="True" ShowInTaskbar="False" ShowActivated="False" FontFamily="Bahnschrift, Segoe UI" FontStretch="SemiCondensed" UseLayoutRounding="True">
  <Border x:Name="Frame" BorderBrush="#66B5A7FF" BorderThickness="1" CornerRadius="16" ClipToBounds="True">
    <Border.Background><LinearGradientBrush StartPoint="0,0" EndPoint="0.6,1"><GradientStop Color="#F01B1536" Offset="0"/><GradientStop Color="#F00B0817" Offset="0.7"/></LinearGradientBrush></Border.Background>
    <StackPanel Margin="0,0,0,13">
      <Border x:Name="Edge" Height="3" CornerRadius="16,16,0,0" Background="#FF8B5CF6"/>
      <Grid Margin="16,11,12,0"><Grid.ColumnDefinitions><ColumnDefinition/><ColumnDefinition Width="Auto"/><ColumnDefinition Width="Auto"/></Grid.ColumnDefinitions>
        <StackPanel Orientation="Horizontal"><Image x:Name="Mark" Height="20" Margin="0,0,8,0"/><TextBlock Text="MyTEAM REVIVAL" Foreground="#FFB5A7FF" FontSize="12" FontWeight="SemiBold" VerticalAlignment="Center"/></StackPanel>
        <Border x:Name="PillBox" Grid.Column="1" CornerRadius="9" Padding="9,2,9,3" Background="#33B5A7FF"><StackPanel Orientation="Horizontal"><Ellipse x:Name="Dot" Width="7" Height="7" Margin="0,1,6,0" Fill="#FFB5A7FF"/><TextBlock x:Name="GameState" Text="READY" FontSize="12" FontWeight="Bold" Foreground="#FFF1EEFC"/></StackPanel></Border>
        <Button x:Name="Hide" Grid.Column="2" Content="&#x2715;" Width="26" Height="22" Margin="6,0,0,0" Background="Transparent" Foreground="#FFA9A0CF" BorderThickness="0" FontSize="12" Focusable="False"/>
      </Grid>
      <Grid x:Name="Board" Margin="16,8,16,0"><Grid.ColumnDefinitions><ColumnDefinition/><ColumnDefinition Width="Auto"/><ColumnDefinition/></Grid.ColumnDefinitions>
        <StackPanel><TextBlock x:Name="Me" FontSize="12" Foreground="#FFC9C2E6" TextTrimming="CharacterEllipsis"/><TextBlock x:Name="Home" FontSize="50" FontWeight="Bold" Foreground="White" LineHeight="50" LineStackingStrategy="BlockLineHeight" RenderTransformOrigin="0.1,0.6"><TextBlock.RenderTransform><ScaleTransform x:Name="HomeS"/></TextBlock.RenderTransform></TextBlock></StackPanel>
        <StackPanel Grid.Column="1" VerticalAlignment="Center" Margin="8,10,8,0"><TextBlock x:Name="Clock" FontSize="17" FontWeight="SemiBold" Foreground="White" TextAlignment="Center"/><TextBlock x:Name="Lead" FontSize="12" Foreground="#FFA9A0CF" TextAlignment="Center"/></StackPanel>
        <StackPanel Grid.Column="2"><TextBlock x:Name="Opp" FontSize="12" Foreground="#FFC9C2E6" TextAlignment="Right" TextTrimming="CharacterEllipsis"/><TextBlock x:Name="Away" FontSize="50" FontWeight="Bold" Foreground="#FFA9A0CF" LineHeight="50" LineStackingStrategy="BlockLineHeight" TextAlignment="Right" RenderTransformOrigin="0.9,0.6"><TextBlock.RenderTransform><ScaleTransform x:Name="AwayS"/></TextBlock.RenderTransform></TextBlock></StackPanel>
      </Grid>
      <Border x:Name="PlateBox" Margin="16,4,16,2" CornerRadius="6" Padding="8,3,8,4" Background="#33FF9A2E" BorderBrush="#88FF9A2E" BorderThickness="1"><TextBlock x:Name="Plate" FontSize="12" FontWeight="SemiBold" Foreground="#FFFFC46B" TextAlignment="Center" TextTrimming="CharacterEllipsis"/></Border>
      <TextBlock x:Name="Idle" Margin="16,10,16,4" FontSize="14" Foreground="#FFC9C2E6" TextWrapping="Wrap"/>
      <Grid x:Name="TimeBar" Height="4" Margin="16,5,16,0"><Border Background="#33B5A7FF" CornerRadius="2"/><Border x:Name="TimeFill" HorizontalAlignment="Left" CornerRadius="2" Background="#FF8B5CF6"/></Grid>
      <Border x:Name="SayBox" Margin="16,9,16,0" CornerRadius="8" Padding="10,5,10,6" Background="#22B5A7FF"><TextBlock x:Name="Recent" FontSize="13" Foreground="#FFF1EEFC" TextWrapping="Wrap" TextAlignment="Center"/></Border>
      <StackPanel x:Name="Lines" Margin="16,8,16,0"/>
      <StackPanel x:Name="Goals">
        <TextBlock Text="OBJECTIVES" Foreground="#FFFFD45B" FontSize="12" FontWeight="Bold" Margin="16,12,16,2"/>
        <StackPanel x:Name="Objectives" Margin="16,0,16,0"/>
      </StackPanel>
      <TextBlock x:Name="Foot" TextWrapping="Wrap" Foreground="#FF8F86B8" FontSize="11" Margin="16,9,16,0"/>
    </StackPanel>
  </Border>
</Window>
'@
. (Join-Path $Root 'app\live-hud.ps1')
. (Join-Path $Root 'app\stage.ps1')
. (Join-Path $Root 'app\loader.ps1')
$reader = New-Object System.Xml.XmlNodeReader ([xml]$xaml); $win = [Windows.Markup.XamlReader]::Load($reader)
$ui = @{}; foreach ($n in 'Frame','Edge','Mark','PillBox','Dot','GameState','Board','Me','Home','HomeS','Clock','Lead','Opp','Away','AwayS','PlateBox','Plate','Idle','TimeBar','TimeFill','SayBox','Recent','Lines','Goals','Objectives','Foot') { $ui[$n] = $win.FindName($n) }
try { $ui.Mark.Source = [Windows.Media.Imaging.BitmapImage]::new([Uri]::new((Join-Path $Root 'app\art\myteam.png'))) } catch {}
$Mood = @{ idle='#FF8B5CF6'; wait='#FF8B5CF6'; live='#FF5FD04F'; read='#FF4FC3FF'; crunch='#FFFF9F43'; sudden='#FFFF3B57'; won='#FF5FD04F'; lost='#FFFF6B6B' }
$script:Tone = @{}; foreach ($k in $Mood.Keys) { $script:Tone[$k] = New-Brush $Mood[$k] }
$White = New-Brush '#FFFFFFFF'; $Soft = New-Brush '#FFA9A0CF'; $Gold = New-Brush '#FFFFD45B'; $FoeTone = New-Brush '#FFFF8F9D'; $Green = New-Brush '#FF5FD04F'; $Violet = New-Brush '#FFAE82FF'
$StateFile = Join-Path $Save 'overlay_state.json'; $PlaceFile = Join-Path $Save 'overlay_place.json'
# Windows of this tracker stay out of the pictures the reader takes. The reader is told whether that works on this PC.
$script:Unseen = $true
function Hide-FromCapture($h) { if (-not [OverlayNative]::KeepOut($h)) { $script:Unseen = $false }; Save-OverlayState }
# hold: the game whose result is on screen until the owner leaves it. The reader then does not switch to the app itself.
function Save-OverlayState { try { [IO.File]::WriteAllText($StateFile, (@{ pid=$PID; hidden=$script:Unseen; hold=[string]$script:Hold; shown=[bool]($win -and $win.IsVisible) } | ConvertTo-Json -Compress)) } catch {} }
$script:Place = $null; try { if ([IO.File]::Exists($PlaceFile)) { $script:Place = [IO.File]::ReadAllText($PlaceFile) | ConvertFrom-Json } } catch {}
$script:ChordSince = $null; $script:ChordLatched = $false
$script:Away = $false      # hidden by the owner until the next game or the shortcut
$script:Pinned = -not $Standby   # opened from the launcher: shows without a game too
$script:Compact = [bool]$script:Place.compact
$win.FindName('Hide').Add_Click({ $script:Away = $true; $script:Pinned = $false; $win.Hide() })
$win.Add_MouseLeftButtonDown({ if ($_.ChangedButton -eq [Windows.Input.MouseButton]::Left) { try { $win.DragMove() } catch {}; Save-Place } })
$win.Add_SourceInitialized({
  $handle = (New-Object System.Windows.Interop.WindowInteropHelper($win)).Handle
  $script:source = [Windows.Interop.HwndSource]::FromHwnd($handle)
  $script:hook = [Delegate]::CreateDelegate([Windows.Interop.HwndSourceHook],[OverlayNative].GetMethod('Handle'))
  $script:source.AddHook($script:hook)
  $script:registered = [OverlayNative]::RegisterHotKey($handle, 7742, 0x4006, 0x4F)
  $script:fixKey = [OverlayNative]::RegisterHotKey($handle, 7743, 0x4006, 0x34)
  Hide-FromCapture $handle
})
$win.Add_Closed({ try { $own = (New-Object System.Windows.Interop.WindowInteropHelper($win)).Handle; [void][OverlayNative]::UnregisterHotKey($own, 7742); [void][OverlayNative]::UnregisterHotKey($own, 7743); [IO.File]::Delete($StateFile) } catch {} })
function Read-Json($path) { try { if (Test-Path -LiteralPath $path) { Get-Content -LiteralPath $path -Raw -Encoding UTF8 | ConvertFrom-Json } } catch { $null } }
# The place is kept as a share of the game window, so it fits after a change of resolution.
function Get-GameArea {
  $b = [OverlayNative]::GameBounds(); if (-not $b) { return $null }
  $m = if ($script:source -and $script:source.CompositionTarget) { $script:source.CompositionTarget.TransformFromDevice } else { return $null }
  @{ x=$b[0]*$m.M11; y=$b[1]*$m.M22; w=$b[2]*$m.M11; h=$b[3]*$m.M22; raw=$b }
}
function Set-Place($area) {
  $a = $area; if (-not $a) { $r = [Windows.SystemParameters]::WorkArea; $a = @{ x=$r.Left; y=$r.Top; w=$r.Width; h=$r.Height } }
  $x = .012; $y = .135; if ($null -ne $script:Place.x) { $x = [double]$script:Place.x; $y = [double]$script:Place.y }
  $win.Left = $a.x + [math]::Max(0.0, [math]::Min([double]($a.w - $win.Width), [double]($x * $a.w))); $win.Top = $a.y + [math]::Max(0.0, [math]::Min([double]($a.h - 120), [double]($y * $a.h))); $script:Area = $a
}
function Save-Place { $a = $script:Area; if (-not $a) { return }; $script:Place = @{ x=[math]::Round(($win.Left - $a.x) / $a.w, 4); y=[math]::Round(($win.Top - $a.y) / $a.h, 4); compact=$script:Compact }; try { [IO.File]::WriteAllText($PlaceFile, ($script:Place | ConvertTo-Json -Compress)) } catch {} }
function Show-Tracker { if (-not $win.IsVisible) { Set-Place (Get-GameArea); $win.Show(); Start-Move $win ([Windows.UIElement]::OpacityProperty) 0 .97 220 } }
# Tells the reader that the newest basket worth three was a four-pointer after all, or was not one.
$script:FixGame = ''
function Send-Fix { if (-not $script:FixGame) { return }; try { [IO.File]::WriteAllText((Join-Path $Save 'auto_fix.json'), (@{ id=$script:FixGame; n=0 } | ConvertTo-Json -Compress)) } catch {} }
# The shortcut goes from the full tracker to the small scoreboard to nothing.
function Toggle-Tracker {
  if ($script:LoaderOn) { $script:LoaderOff = $script:LoaderId; Hide-Loader; return }   # the loading screen goes away for this game
  if (-not $win.IsVisible) { $script:Away = $false; $script:Pinned = $true; $script:Compact = $false; $script:Face = ''; Show-Tracker }
  elseif (-not $script:Compact) { $script:Compact = $true; $script:Face = '' }
  else { $script:Away = $true; $script:Pinned = $false; $win.Hide() }
  Save-Place
}
function New-Text([string]$t, [double]$size, $brush, [bool]$bold = $false) { $e = [Windows.Controls.TextBlock]::new(); $e.Text = $t; $e.FontSize = $size; $e.Foreground = $brush; $e.TextTrimming = 'CharacterEllipsis'; if ($bold) { $e.FontWeight = 'SemiBold' }; $e }
# One row per objective. Rows stay while the game runs, so their bars can grow instead of jumping.
$script:Rows = @{}
function New-Row {
  $p = [Windows.Controls.StackPanel]::new(); $p.Margin = '0,7,0,0'
  $top = [Windows.Controls.DockPanel]::new(); $gain = New-Text '' 12 $Green $true; [Windows.Controls.DockPanel]::SetDock($gain, 'Right'); $name = New-Text '' 13.5 $White $true; [void]$top.Children.Add($gain); [void]$top.Children.Add($name)
  $bar = [Windows.Controls.Grid]::new(); $bar.Height = 6; $bar.Margin = '0,4,0,3'
  $back = [Windows.Controls.Border]::new(); $back.CornerRadius = '3'; $back.Background = New-Brush '#2EB5A7FF'; $ghost = [Windows.Controls.Border]::new(); $ghost.CornerRadius = '3'; $ghost.HorizontalAlignment = 'Left'; $ghost.Background = New-Brush '#665FD04F'; $ghost.Width = 0; $fill = [Windows.Controls.Border]::new(); $fill.CornerRadius = '3'; $fill.HorizontalAlignment = 'Left'; $fill.Width = 0; $fill.Background = New-Brush '#FFAE82FF'
  foreach ($e in $back, $ghost, $fill) { [void]$bar.Children.Add($e) }; $note = New-Text '' 11.5 $Soft
  foreach ($e in $top, $bar, $note) { [void]$p.Children.Add($e) }
  @{ box=$p; name=$name; gain=$gain; fill=$fill; ghost=$ghost; note=$note; pct=0.0; hold=0.0 }
}
$BarWidth = 318.0; $WidthProp = [Windows.FrameworkElement]::WidthProperty
function Set-Row($r, $o) {
  $r.name.Text = $(if ($o.done) { "$([char]0x2713)  $($o.title)" } else { $o.title }); $r.name.Foreground = $(if ($o.done) { $Green } else { $White }); $r.note.Text = $o.note; $r.gain.Text = $(if ($o.gain -gt 0 -and -not $o.done) { "+$($o.gain)" } else { '' })
  $r.fill.Background = $(if ($o.done) { $Green } else { $Violet })
  if ($r.pct -ne $o.pct) { Start-Move $r.fill $WidthProp ($BarWidth * $r.pct / 100) ($BarWidth * $o.pct / 100) 520; $r.pct = $o.pct }
  if ($r.hold -ne $o.hold) { Start-Move $r.ghost $WidthProp ($BarWidth * $r.hold / 100) ($BarWidth * $o.hold / 100) 520; $r.hold = $o.hold }
}
function Set-Goals($list) {
  $keys = @($list | ForEach-Object { $_.key }); $order = $keys -join '|'
  if ($order -ne $script:Order) {
    $script:Order = $order; $ui.Objectives.Children.Clear()
    foreach ($k in $keys) { if (-not $script:Rows[$k]) { $script:Rows[$k] = New-Row }; [void]$ui.Objectives.Children.Add($script:Rows[$k].box) }
    foreach ($k in @($script:Rows.Keys)) { if ($k -notin $keys) { $script:Rows.Remove($k) } }
  }
  foreach ($o in $list) { Set-Row $script:Rows[$o.key] $o }
}
function Set-Lines($list) {
  $ui.Lines.Children.Clear(); $first = $true
  foreach ($r in $list) {
    $d = [Windows.Controls.DockPanel]::new(); $d.Margin = $(if ($r.foe -and $first) { '0,9,0,0' } else { '0,3,0,0' }); if ($r.foe) { $first = $false }; $tint = $(if ($r.hot) { $Gold } elseif ($r.foe) { $FoeTone } else { $White })
    $n = New-Text "$($r.pts)" 17 $tint $true; $n.Width = 28; $n.TextAlignment = 'Right'; [Windows.Controls.DockPanel]::SetDock($n, 'Right'); [void]$d.Children.Add($n)
    if ($r.line) { $x = New-Text $r.line 11.5 $Soft; $x.VerticalAlignment = 'Center'; [Windows.Controls.DockPanel]::SetDock($x, 'Right'); [void]$d.Children.Add($x) }
    $w = New-Text $r.name 13.5 $tint $true; $w.VerticalAlignment = 'Center'; [void]$d.Children.Add($w); [void]$ui.Lines.Children.Add($d)
  }
}
function Show-If($e, [bool]$on) { $want = if ($on) { 'Visible' } else { 'Collapsed' }; if ("$($e.Visibility)" -ne $want) { $e.Visibility = $want } }
function Set-Number($e, $scale, $v) { if ($e.Text -eq "$v") { return }; $old = $e.Text; $e.Text = "$v"; if ($old) { foreach ($p in $SX, $SY) { Start-Move $scale $p 1.35 1 420 0 'back' } } }
function Set-Hud($v, $goals, $lines) {
  if ($script:Face -ne "$($v.mood)/$($script:Compact)") {
    $script:Face = "$($v.mood)/$($script:Compact)"; $b = $script:Tone[$v.mood]; $ui.Edge.Background = $b; $ui.Dot.Fill = $b; $ui.TimeFill.Background = $b; $ui.Frame.BorderBrush = $(if ($v.mood -in 'sudden','crunch','won','lost') { $b } else { New-Brush '#66B5A7FF' })
    $ui.Dot.BeginAnimation([Windows.UIElement]::OpacityProperty, $null); $ui.SayBox.Background = $(if ($v.mood -eq 'sudden') { New-Brush '#E6B3122A' } else { New-Brush '#22B5A7FF' }); $ui.Recent.FontSize = $(if ($v.mood -eq 'sudden') { 20 } else { 13 }); $ui.Recent.FontWeight = $(if ($v.mood -eq 'sudden') { 'Bold' } else { 'Normal' })
    if ($v.mood -in 'live','crunch','sudden','read') { $a = [Windows.Media.Animation.DoubleAnimation]::new(1, .2, [Windows.Duration]::new([TimeSpan]::FromMilliseconds($(if ($v.mood -eq 'live') { 900 } else { 380 })))); $a.AutoReverse = $true; $a.RepeatBehavior = [Windows.Media.Animation.RepeatBehavior]::Forever; [Windows.Media.Animation.Timeline]::SetDesiredFrameRate($a, 15); $ui.Dot.BeginAnimation([Windows.UIElement]::OpacityProperty, $a) }
  }
  $ui.GameState.Text = $v.pill; $ui.Plate.Text = $v.plate; Show-If $ui.PlateBox ([bool]$v.plate); Show-If $ui.Board $v.game; Show-If $ui.Idle (-not $v.game); Show-If $ui.TimeBar ($v.bar -ge 0); Show-If $ui.SayBox ([bool]$v.say -and (-not $script:Compact -or $v.mood -in 'sudden','read')); Show-If $ui.Lines (@($lines).Count -gt 0 -and -not $script:Compact); Show-If $ui.Goals (@($goals).Count -gt 0 -and -not $script:Compact); Show-If $ui.Foot (-not $script:Compact)
  if ($v.game) {
    $ui.Me.Text = $v.me; $ui.Opp.Text = $v.opp; Set-Number $ui.Home $ui.HomeS $v.home; Set-Number $ui.Away $ui.AwayS $v.away; $ui.Clock.Text = $v.clock
    $d = $v.home - $v.away; $ui.Lead.Text = $(if ($d -gt 0) { "Up $d" } elseif ($d) { "Down $(-$d)" } else { 'Level' }); $ui.Home.Foreground = $(if ($d -ge 0) { $White } else { $Soft }); $ui.Away.Foreground = $(if ($d -le 0) { $White } else { $Soft })
    if ($v.bar -ge 0 -and $script:Bar -ne $v.bar) { Start-Move $ui.TimeFill $WidthProp ($BarWidth * [math]::Max(0.0, [double]$script:Bar)) ($BarWidth * $v.bar) 480 0 'line'; $script:Bar = $v.bar }
  } else { $ui.Idle.Text = $v.clock }
  $ui.Recent.Text = $v.say; Set-Lines $lines; Set-Goals $goals
  $ui.Foot.Text = $(if ($v.mood -in 'won','lost') { 'Your rewards are next in MyTEAM Revival.' } elseif ($v.game -and $script:FixGame) { 'Ctrl+Shift+4: the last three was a four-pointer, or was not one.' } elseif ($v.game) { 'Read live from the screen. The box score settles it at the end.' } else { 'Progress is saved with each result.' }) + "`nCtrl+Shift+O or hold L3+R3: smaller, off, back. Drag to move."
}
$padTimer = New-Object Windows.Threading.DispatcherTimer
$padTimer.Interval = [TimeSpan]::FromMilliseconds(90)
$padTimer.Add_Tick({
  if ([OverlayNative]::FixRequested) { [OverlayNative]::FixRequested = $false; Send-Fix }
  if ([OverlayNative]::ToggleRequested) { [OverlayNative]::ToggleRequested = $false; Toggle-Tracker }
  if (-not $script:registered) {
    $down = [OverlayNative]::GameShortcut()
    if ($down -and -not $script:KeyDown) { Toggle-Tracker }
    $script:KeyDown = $down
  }
  $chord = $false; $cardsPressed=$false
  for ($i=0; $i -lt 4; $i++) {
    try {
      $pad = New-Object OverlayNative+State
      if ([OverlayNative]::GetPad([uint32]$i,[ref]$pad) -eq 0) {
        if (($pad.pad.buttons -band 0xC0) -eq 0xC0) { $chord=$true }
        if (($pad.pad.buttons -band 0x380) -eq 0x380) { $cardsPressed=$true }
      }
    } catch { break }
  }
  try { $area = [OverlayNative]::GameBounds(); Step-Loader $area; Step-Stage $area } catch { if (-not $script:StageError) { $script:StageError=$true; Add-Content -LiteralPath (Join-Path $Save 'overlay-error.log') -Value ($_ | Out-String) } }
  try { Step-Deck $cardsPressed } catch {
    Hide-Deck
    if (-not $script:CardError) {
      $script:CardError=$true
      Add-Content -LiteralPath (Join-Path $Save 'overlay-error.log') -Value ($_ | Out-String)
    }
  }
  if (-not $chord) { $script:ChordSince = $null; $script:ChordLatched = $false; return }
  if (-not $script:ChordSince) { $script:ChordSince = [DateTime]::UtcNow }
  if (-not $script:ChordLatched -and ([DateTime]::UtcNow - $script:ChordSince).TotalMilliseconds -ge 700) {
    $script:ChordLatched = $true; Toggle-Tracker
  }
})
function Read-Cached($name) {
  $path = Join-Path $Save $name
  $stamp = [IO.File]::GetLastWriteTimeUtc($path).Ticks
  if ($script:Files[$name].stamp -ne $stamp) {
    $obj = Read-Json $path
    if ($obj) { $script:Files[$name] = @{ stamp=$stamp; data=$obj } }
    elseif (-not [IO.File]::Exists($path)) { $script:Files.Remove($name) }
  }
  $script:Files[$name].data
}
$script:Files = @{}
. (Join-Path $Root 'app\presentation.ps1')
$signal = Join-Path $Save 'overlay-show'
$launcher = if ($LauncherId) { [Diagnostics.Process]::GetProcessById($LauncherId) }
$script:Moments = @{}
function Draw-Tracker {
  if ($launcher -and $launcher.HasExited) { $win.Close(); return }
  if ([IO.File]::Exists($signal)) {
    # "toggle" comes from the tracker button of the app: the same button opens and closes it.
    $want = ''; try { $want = [IO.File]::ReadAllText($signal) } catch {}
    if ($want -eq 'toggle' -and $win.IsVisible) { $script:Away = $true; $script:Pinned = $false; $win.Hide() } else { $script:Away = $false; $script:Pinned = $true; Show-Tracker }
    Save-OverlayState; [IO.File]::Delete($signal)
  }
  $s = Read-Cached 'auto_status.json'
  $c = Read-Cached 'collection.json'
  if (-not $c) { return }
  # Nothing new on disk: nothing to draw.
  $sig = "$($script:Files['collection.json'].stamp)/$($script:Files['auto_status.json'].stamp)/$($script:Compact)/$($script:Pinned)"
  $area = $null
  if ($script:Signature -ne $sig) {
    $script:Signature = $sig
    if (-not $s) { $s = [pscustomobject]@{ id='' } }
    $v = Get-HudView $s $c
    $goals = Get-LiveObjectives $s $c $v.game
    if ($v.game -and $script:GameId -ne $s.id) { $script:GameId = $s.id; if ($c.hud -ne 'key') { $script:Away = $false } }
    $script:FixGame = $(if ($v.game -and $s.mode -eq 'ct' -and $s.state -eq 'playing' -and -not $s.result -and $script:fixKey) { [string]$s.id } else { '' })
    # Once the game's own board is wrong this one is needed. If it was put away it comes back a single time, as the small scoreboard.
    $script:InGame = $v.game -and ($c.hud -ne 'key' -or $v.plate)
    if ($v.plate -and $script:PlateId -ne $s.id) { $script:PlateId = $s.id; if (-not $win.IsVisible) { $script:Away = $false; $script:Compact = $true; $script:Face = '' } }
    # Where Windows cannot keep the tracker out of pictures, it steps aside while the menus are read.
    $script:Aside = -not $script:Unseen -and ($s.state -eq 'reading' -or $s.ct.phase -eq 'buzzer' -or ($s.result -and -not $s.done))
    Set-Hud $v $goals (Get-BothLines $s)
    $script:StageMode = [string]$c.stage
    if ($c.stage -ne 'off') {
      foreach ($x in (Get-HudMoments $s $c $goals $script:Moments)) {
        if ($x.kind -eq 'result') {
          $x.win = [bool]$s.result.win; $x.home = $s.result.home; $x.away = $s.result.away; $x.sudden = [bool]$s.result.sudden; $x.mode = $s.mode; $x.me = $v.me; $x.opp = $v.opp
          $top = Get-LiveLines $s; $top = $top[0]; $x.star = $(if ($top -and $top.pts) { "$($top.name)   $($top.pts) PTS   $($top.line)" } else { '' })
          $deck = Read-Cached $script:CardSignal; if ($deck.match -and $deck.id -eq $s.id) { $x.fin = $deck.match.fin; $x.title = $deck.match.title; $script:HoldExit = [string]$deck.match.exit; if ($script:Unseen -and -not $s.done) { $x.hold = [string]$s.id } }
          $x.next = $(if ($v.plate) { "Four-pointers counted. NBA 2K23 shows $($s.board.home)-$($s.board.away). " } else { '' }) + 'Reading the box score. Leave the controller for a moment.'
        }
        if ($x.kind -eq 'four') {
          $row = if ($x.who) { $s.players.($x.who) }; $x.line = @($(if ($row.pts) { "$($row.pts) PTS" }), $(if ([int]$row.fp -gt 1) { "$($row.fp) FOURS" }), "SCORE $($s.home)-$($s.away)" | Where-Object { $_ }) -join '   '
          $deck = Read-Cached $script:CardSignal; if ($x.who -and $deck -and $deck.id -eq $s.id) { $x.pic = Get-CardImage @{ id=$x.who } $deck }
        }
        Add-Scene $x
      }
    }
  }
  if ($script:Aside -or $script:LoaderOn -or $script:StageBusy -eq 'result') { if ($win.IsVisible) { $win.Hide() }; return }
  if ($script:InGame -and -not $script:Away -and -not $win.IsVisible) { if ([OverlayNative]::GameBounds()) { Show-Tracker } }
  elseif (-not $script:InGame -and -not $script:Pinned -and $win.IsVisible) { $win.Hide() }
  # Over other programs the tracker of a running game steps back.
  elseif ($win.IsVisible -and $script:InGame -and -not $script:Pinned -and -not [OverlayNative]::GameBounds() -and -not $win.IsMouseOver) { $win.Hide() }
}
$tick = New-Object Windows.Threading.DispatcherTimer
$tick.Interval = [TimeSpan]::FromMilliseconds(260)
$tick.Add_Tick({ try { Draw-Tracker } catch {
  if (-not $script:Reported) {
    $script:Reported = $true
    Add-Content -LiteralPath (Join-Path $Save 'overlay-error.log') -Value "$($_.Exception.Message) at $($_.InvocationInfo.ScriptLineNumber)"
  }
} })
if ($Lib) { return }
$win.Add_Closed({ $tick.Stop(); $padTimer.Stop(); if ($script:DeckWindow) { $script:DeckWindow.Close() }; if ($script:StageWindow) { $script:StageWindow.Close() }; if ($script:LoaderWindow) { $script:LoaderWindow.Close() }; $win.Dispatcher.BeginInvokeShutdown([Windows.Threading.DispatcherPriority]::Background) })
if ($Standby) { [void]([Windows.Interop.WindowInteropHelper]::new($win)).EnsureHandle() }
else { Show-Tracker }
$padTimer.Start()
$tick.Start()
[Windows.Threading.Dispatcher]::Run()
