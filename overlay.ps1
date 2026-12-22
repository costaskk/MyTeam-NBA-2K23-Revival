param([string]$Root = '', [int]$LauncherId = 0, [switch]$Standby)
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
  public static bool ToggleRequested;
  public static IntPtr Handle(IntPtr h, int message, IntPtr w, IntPtr l, ref bool handled) {
    if (message == 0x0312 && w.ToInt32() == 7742) { ToggleRequested = true; handled = true; }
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
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml" Title="MyTEAM Game Tracker" Width="360" SizeToContent="Height" WindowStyle="None" ResizeMode="NoResize" AllowsTransparency="True" Background="Transparent" Topmost="True" ShowInTaskbar="False" ShowActivated="False" Opacity="0.96">
  <Border x:Name="Frame" Background="#F20D0B18" BorderBrush="#FF8B5CF6" BorderThickness="1" CornerRadius="14" Padding="18">
    <StackPanel>
      <Grid Margin="0,0,0,10"><Grid.ColumnDefinitions><ColumnDefinition/><ColumnDefinition Width="Auto"/></Grid.ColumnDefinitions><StackPanel><TextBlock Text="MYTEAM REVIVAL" Foreground="#FFB5A7FF" FontSize="10" FontWeight="Bold"/><TextBlock Text="GAME TRACKER" Foreground="#FFF7F4FF" FontSize="22" FontWeight="Bold"/></StackPanel><Button x:Name="Hide" Grid.Column="1" Content="×" Width="32" Height="30" Background="#FF211A39" Foreground="White" BorderBrush="#FF403463" FontSize="18"/></Grid>
      <Border Background="#FF19142B" BorderBrush="#FF332950" BorderThickness="1" CornerRadius="10" Padding="12" Margin="0,0,0,10"><StackPanel><TextBlock x:Name="GameState" Text="Waiting for a game" Foreground="#FFB6ACD1" FontSize="11"/><TextBlock x:Name="Score" Text="—  :  —" Foreground="White" FontSize="27" FontWeight="Bold"/><TextBlock x:Name="Clock" Text="Launch from MyTEAM Revival" Foreground="#FFB6ACD1" FontSize="12"/></StackPanel></Border>
      <TextBlock Text="PINNED OBJECTIVES" Foreground="#FFFFD45B" FontSize="11" FontWeight="Bold" Margin="0,2,0,5"/>
      <TextBlock x:Name="Recent" Foreground="#FF97FBD4" TextWrapping="Wrap" FontSize="12"/>
      <ScrollViewer x:Name="List" VerticalScrollBarVisibility="Auto"><StackPanel x:Name="Objectives"/></ScrollViewer>
      <TextBlock x:Name="Foot" Text="Live score and clock · player stats update from the box score" TextWrapping="Wrap" Foreground="#FFAAA0C7" FontSize="10" Margin="0,8,0,0"/>
      <TextBlock Text="Ctrl + Shift + O  ·  Hold L3 + R3  ·  hide / show" Foreground="#FFAAA0C7" FontSize="10" Margin="0,4,0,0"/>
    </StackPanel>
  </Border>
</Window>
'@
$reader = New-Object System.Xml.XmlNodeReader ([xml]$xaml); $win = [Windows.Markup.XamlReader]::Load($reader)
$state = $win.FindName('GameState'); $score = $win.FindName('Score'); $clock = $win.FindName('Clock'); $items = $win.FindName('Objectives'); $foot = $win.FindName('Foot')
$script:Hit = @{}
$win.FindName('List').MaxHeight = [math]::Max(100, [Windows.SystemParameters]::WorkArea.Height - 325)
$win.Left = [Windows.SystemParameters]::WorkArea.Left + 18
$win.Top = [Windows.SystemParameters]::WorkArea.Top + 18
$recent = $win.FindName('Recent')
$script:ChordSince = $null; $script:ChordLatched = $false
$win.FindName('Hide').Add_Click({ $win.Hide() })
$win.Add_MouseLeftButtonDown({ if ($_.ChangedButton -eq [Windows.Input.MouseButton]::Left) { $win.DragMove() } })
$win.Add_SourceInitialized({
  $handle = (New-Object System.Windows.Interop.WindowInteropHelper($win)).Handle
  $script:source = [Windows.Interop.HwndSource]::FromHwnd($handle)
  $script:hook = [Delegate]::CreateDelegate([Windows.Interop.HwndSourceHook],[OverlayNative].GetMethod('Handle'))
  $script:source.AddHook($script:hook)
  $script:registered = [OverlayNative]::RegisterHotKey($handle, 7742, 0x4006, 0x4F)
})
$win.Add_Closed({ try { [void][OverlayNative]::UnregisterHotKey((New-Object System.Windows.Interop.WindowInteropHelper($win)).Handle, 7742) } catch {} })
function Read-Json($path) { try { if (Test-Path $path) { Get-Content -LiteralPath $path -Raw -Encoding UTF8 | ConvertFrom-Json } } catch { $null } }
function Add-Objective([string]$title, [string]$detail, [double]$pct, [bool]$done) {
  $box = New-Object Windows.Controls.Border; $box.CornerRadius = '8'; $box.Padding = '10,8'; $box.Margin = '0,3'; $box.Background = [Windows.Media.BrushConverter]::new().ConvertFromString($(if ($done) { '#FF14291D' } else { '#FF19142B' })); $box.BorderBrush = [Windows.Media.BrushConverter]::new().ConvertFromString($(if ($done) { '#FF54CC78' } else { '#FF332950' })); $box.BorderThickness = '1'
  $panel = New-Object Windows.Controls.StackPanel; $head = New-Object Windows.Controls.TextBlock; $head.Text = $(if ($done) { "✓  $title" } else { $title }); $head.Foreground = [Windows.Media.Brushes]::White; $head.FontWeight = 'SemiBold'; $head.TextWrapping = 'Wrap'; $sub = New-Object Windows.Controls.TextBlock; $sub.Text = $detail; $sub.Foreground = [Windows.Media.BrushConverter]::new().ConvertFromString('#FFB6ACD1'); $sub.FontSize = 11; $sub.Margin = '0,3,0,0'; $panel.Children.Add($head) | Out-Null; $panel.Children.Add($sub) | Out-Null
  $bar = New-Object Windows.Controls.ProgressBar; $bar.Minimum = 0; $bar.Maximum = 100; $bar.Value = [math]::Max(0, [math]::Min(100, $pct)); $bar.Height = 5; $bar.Margin = '0,7,0,0'; $bar.Foreground = [Windows.Media.BrushConverter]::new().ConvertFromString($(if ($done) { '#FF54CC78' } else { '#FFAE82FF' })); $panel.Children.Add($bar) | Out-Null; $box.Child = $panel; $items.Children.Add($box) | Out-Null
}
# A modeless window keeps its dispatcher and hotkey alive while hidden.
function Toggle-Tracker { if ($win.IsVisible) { $win.Hide() } else { $win.Show() } }
$padTimer = New-Object Windows.Threading.DispatcherTimer
$padTimer.Interval = [TimeSpan]::FromMilliseconds(90)
$padTimer.Add_Tick({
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
function Draw-Tracker {
  if ($launcher -and $launcher.HasExited) { $win.Close(); return }
  if ([IO.File]::Exists($signal)) { [IO.File]::Delete($signal); $win.Show() }
  $s = Read-Cached 'auto_status.json'
  $c = Read-Cached 'collection.json'
  if (-not $c) { return }
  $active = $s.id -and $c.pend.id -eq $s.id -and -not $s.done -and $s.state -in 'playing','reading'
  $pending = $s.id -and $c.pend.id -eq $s.id -and $s.state -eq 'final'
  $totals = @{ pts=0; reb=0; ast=0; tp=0; p25=0; dd=0 }
  $rows = @{}
  $recent.Text = ''
  if ($active -or $pending) {
    $totals.pts = [int]$s.home
    foreach ($entry in $s.players.PSObject.Properties) {
      if (-not $entry.Name) { continue }
      $r = $entry.Value
      $rows[$entry.Name] = $r
      foreach ($k in 'reb','ast','tp') { $totals[$k] += [int]$r.$k }
      if ($r.pts -ge 25) { $totals.p25 = 1 }
      if (($r.pts -ge 10 -and ($r.reb -ge 10 -or $r.ast -ge 10 -or $r.stl -ge 10 -or $r.blk -ge 10)) -or
          ($r.reb -ge 10 -and $r.ast -ge 10)) { $totals.dd = 1 }
    }
    $state.Text = if ($pending) { 'FINAL' } elseif ($s.state -eq 'reading') { 'READING BOX SCORE' } else { 'LIVE GAME' }
    $score.Text = if ($null -ne $s.home) { "$($s.home)  :  $($s.away)" } else { 'Tip-off' }
    $clock.Text = (@($s.per,$s.clk) -join ' ').Trim()
    if ($s.shots.Count) {
      $shot = $s.shots[-1]
      $note = if ($shot.points -eq 4) { '+4 on scoreboard' } else { '+3 · review after game' }
      $recent.Text = "$($shot.clock) · $($shot.side) $note"
    }
  } else {
    $state.Text = 'GAME TRACKER'; $score.Text = 'Ready'; $clock.Text = 'Launch a matchup from Revival'
  }
  $track = @($c.track | Where-Object { $_ })
  $sig = "$($script:Files['collection.json'].stamp):$($active):$($pending):$($totals.pts):" + ($s.players | ConvertTo-Json -Compress)
  if ($script:Signature -ne $sig) {
    $items.Children.Clear()
    foreach ($t in $track) {
      if ($t.kind -eq 'agenda') {
        $p = $c.per.($t.period)
        if ($p.got.($t.id) -or $p.id -ne $t.season) { continue }
        $goal = [Math]::Max(1,[int]$t.target)
        $now = [int]$c.n.($t.counter) - [int]$p.base.($t.counter) + [int]$totals[$t.counter]
        $now = [Math]::Max(0,[Math]::Min($goal,$now))
        $pct = 100.0*$now/$goal
        $text = "$now / $goal"
        $key = "a/$($t.id)/$($t.season)"
      } elseif ($t.kind -eq 'evo' -and $t.goals.Count) {
        $parts = @(); $pct = 0.0
        foreach ($g in $t.goals) {
          $v = [int]$c.cs.($t.card).($g.key) - [int]$g.start + [int]$rows[$t.card].($g.key)
          $v = [Math]::Max(0,[Math]::Min([int]$g.target,$v))
          $pct += 100.0*$v/[Math]::Max(1,[int]$g.target)/$t.goals.Count
          $parts += "$($g.label) $v/$($g.target)"
        }
        $text = ($parts -join ' · ') + " · OVR $($t.targetOvr)"
        $key = "e/$($t.card)/$($t.targetOvr)"
      } else { continue }
      $done = $pct -ge 99.999
      Add-Objective $t.label $text $pct $done
      if ($done -and -not $script:Hit[$key]) {
        [System.Media.SystemSounds]::Asterisk.Play()
        $script:Notice = "Target hit · $($t.label)"
        $script:Until = [DateTime]::UtcNow.AddSeconds(5)
      }
      $script:Hit[$key] = $done
    }
    if (-not $items.Children.Count) { Add-Objective 'No objectives pinned' 'Pin an agenda or evolution in Revival.' 0 $false }
    $script:Signature = $sig
  }
  if ($script:Until -gt [DateTime]::UtcNow) { $state.Text = $script:Notice }
  $foot.Text = if (-not $script:registered) { 'Ctrl+Shift+O in NBA 2K23 · hold L3 + R3' }
    elseif ($active) { 'Live estimates · open Box Score for player totals. Confirmed at the end.' }
    else { 'Progress saves when you collect the result.' }
}
$tick = New-Object Windows.Threading.DispatcherTimer
$tick.Interval = [TimeSpan]::FromMilliseconds(520)
$tick.Add_Tick({ try { Draw-Tracker } catch {
  $foot.Text = 'Waiting for the next update'
  if (-not $script:Reported) {
    $script:Reported = $true
    Add-Content -LiteralPath (Join-Path $Save 'overlay-error.log') -Value "$($_.Exception.Message) at $($_.InvocationInfo.ScriptLineNumber)"
  }
} })
$win.Add_Closed({ $tick.Stop(); $padTimer.Stop(); if ($script:DeckWindow) { $script:DeckWindow.Close() }; $win.Dispatcher.BeginInvokeShutdown([Windows.Threading.DispatcherPriority]::Background) })
if ($Standby) { [void]([Windows.Interop.WindowInteropHelper]::new($win)).EnsureHandle() }
else { $win.Show() }
$padTimer.Start()
$tick.Start()
[Windows.Threading.Dispatcher]::Run()
