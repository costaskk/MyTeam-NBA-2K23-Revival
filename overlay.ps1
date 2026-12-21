param([string]$Root = '')
$ErrorActionPreference = 'Stop'
if (-not $Root) { $Root = Split-Path -Parent $MyInvocation.MyCommand.Path }
$Save = Join-Path $Root 'save'
trap { try { Add-Content -LiteralPath (Join-Path $Save 'overlay-error.log') -Value ("[{0:u}] {1}" -f [DateTime]::UtcNow, ($_ | Out-String)) -Encoding UTF8 } catch {}; break }
Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase, System.Windows.Forms
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class OverlayNative {
  [StructLayout(LayoutKind.Sequential)] public struct MSG { public IntPtr h; public uint m; public UIntPtr w; public IntPtr l; public uint t; public int x; public int y; }
  [StructLayout(LayoutKind.Sequential)] public struct Pad { public ushort buttons; public byte lt; public byte rt; public short lx; public short ly; public short rx; public short ry; }
  [StructLayout(LayoutKind.Sequential)] public struct State { public uint packet; public Pad pad; }
  [DllImport("user32.dll")] public static extern bool RegisterHotKey(IntPtr h, int id, uint mod, uint key);
  [DllImport("user32.dll")] public static extern bool UnregisterHotKey(IntPtr h, int id);
  [DllImport("user32.dll")] public static extern bool PeekMessage(out MSG m, IntPtr h, uint min, uint max, uint remove);
  [DllImport("xinput1_4.dll", EntryPoint="XInputGetState")] public static extern uint GetPad(uint index, out State state);
}
'@
$xaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml" Title="MyTEAM Game Tracker" Width="360" SizeToContent="Height" WindowStyle="None" ResizeMode="NoResize" AllowsTransparency="True" Background="Transparent" Topmost="True" ShowInTaskbar="False" Opacity="0.96">
  <Border x:Name="Frame" Background="#F20D0B18" BorderBrush="#FF8B5CF6" BorderThickness="1" CornerRadius="14" Padding="18">
    <StackPanel>
      <Grid Margin="0,0,0,10"><Grid.ColumnDefinitions><ColumnDefinition/><ColumnDefinition Width="Auto"/></Grid.ColumnDefinitions><StackPanel><TextBlock Text="MYTEAM REVIVAL" Foreground="#FFB5A7FF" FontSize="10" FontWeight="Bold"/><TextBlock Text="GAME TRACKER" Foreground="#FFF7F4FF" FontSize="22" FontWeight="Bold"/></StackPanel><Button x:Name="Hide" Grid.Column="1" Content="×" Width="32" Height="30" Background="#FF211A39" Foreground="White" BorderBrush="#FF403463" FontSize="18"/></Grid>
      <Border Background="#FF19142B" BorderBrush="#FF332950" BorderThickness="1" CornerRadius="10" Padding="12" Margin="0,0,0,10"><StackPanel><TextBlock x:Name="GameState" Text="Waiting for a game" Foreground="#FFB6ACD1" FontSize="11"/><TextBlock x:Name="Score" Text="—  :  —" Foreground="White" FontSize="27" FontWeight="Bold"/><TextBlock x:Name="Clock" Text="Launch from MyTEAM Revival" Foreground="#FFB6ACD1" FontSize="12"/></StackPanel></Border>
      <TextBlock Text="PINNED OBJECTIVES" Foreground="#FFFFD45B" FontSize="11" FontWeight="Bold" Margin="0,2,0,5"/>
      <StackPanel x:Name="Objectives"/>
      <TextBlock x:Name="Foot" Text="Live score and clock · player stats update from the box score" TextWrapping="Wrap" Foreground="#FFAAA0C7" FontSize="10" Margin="0,8,0,0"/>
      <TextBlock Text="Ctrl + Shift + O  ·  Hold L3 + R3  ·  hide / show" Foreground="#FFAAA0C7" FontSize="10" Margin="0,4,0,0"/>
    </StackPanel>
  </Border>
</Window>
'@
$reader = New-Object System.Xml.XmlNodeReader ([xml]$xaml); $win = [Windows.Markup.XamlReader]::Load($reader)
$state = $win.FindName('GameState'); $score = $win.FindName('Score'); $clock = $win.FindName('Clock'); $items = $win.FindName('Objectives'); $foot = $win.FindName('Foot')
$script:Hit = @{}
$script:ChordSince = $null; $script:ChordLatched = $false
$win.FindName('Hide').Add_Click({ $win.Hide() })
$win.Add_MouseLeftButtonDown({ if ($_.ChangedButton -eq [Windows.Input.MouseButton]::Left) { $win.DragMove() } })
$win.Add_SourceInitialized({
  $handle = (New-Object System.Windows.Interop.WindowInteropHelper($win)).Handle
  [void][OverlayNative]::RegisterHotKey($handle, 7742, 0x0002 -bor 0x0004, 0x4F)
})
$win.Add_Closed({ try { [void][OverlayNative]::UnregisterHotKey((New-Object System.Windows.Interop.WindowInteropHelper($win)).Handle, 7742) } catch {} })
function Read-Json($path) { try { if (Test-Path $path) { Get-Content -LiteralPath $path -Raw -Encoding UTF8 | ConvertFrom-Json } } catch { $null } }
function Add-Objective([string]$title, [string]$detail, [double]$pct, [bool]$done) {
  $box = New-Object Windows.Controls.Border; $box.CornerRadius = '8'; $box.Padding = '10,8'; $box.Margin = '0,3'; $box.Background = [Windows.Media.BrushConverter]::new().ConvertFromString($(if ($done) { '#FF14291D' } else { '#FF19142B' })); $box.BorderBrush = [Windows.Media.BrushConverter]::new().ConvertFromString($(if ($done) { '#FF54CC78' } else { '#FF332950' })); $box.BorderThickness = '1'
  $panel = New-Object Windows.Controls.StackPanel; $head = New-Object Windows.Controls.TextBlock; $head.Text = $(if ($done) { "✓  $title" } else { $title }); $head.Foreground = [Windows.Media.Brushes]::White; $head.FontWeight = 'SemiBold'; $head.TextWrapping = 'Wrap'; $sub = New-Object Windows.Controls.TextBlock; $sub.Text = $detail; $sub.Foreground = [Windows.Media.BrushConverter]::new().ConvertFromString('#FFB6ACD1'); $sub.FontSize = 11; $sub.Margin = '0,3,0,0'; $panel.Children.Add($head) | Out-Null; $panel.Children.Add($sub) | Out-Null
  $bar = New-Object Windows.Controls.ProgressBar; $bar.Minimum = 0; $bar.Maximum = 100; $bar.Value = [math]::Max(0, [math]::Min(100, $pct)); $bar.Height = 5; $bar.Margin = '0,7,0,0'; $bar.Foreground = [Windows.Media.BrushConverter]::new().ConvertFromString($(if ($done) { '#FF54CC78' } else { '#FFAE82FF' })); $panel.Children.Add($bar) | Out-Null; $box.Child = $panel; $items.Children.Add($box) | Out-Null
}
$tick = New-Object Windows.Threading.DispatcherTimer; $tick.Interval = [TimeSpan]::FromMilliseconds(900)
$tick.Add_Tick({
  $msg = New-Object OverlayNative+MSG
  while ([OverlayNative]::PeekMessage([ref]$msg, [IntPtr]::Zero, 0x0312, 0x0312, 1)) { if ($win.IsVisible) { $win.Hide() } else { $win.Show(); $win.Activate() } }
  $chord = $false
  for ($padIndex = 0; $padIndex -lt 4; $padIndex++) { try { $padState = New-Object OverlayNative+State; if ([OverlayNative]::GetPad([uint32]$padIndex, [ref]$padState) -eq 0 -and ($padState.pad.buttons -band 0x00C0) -eq 0x00C0) { $chord = $true; break } } catch {} }
  if ($chord) { if (-not $script:ChordSince) { $script:ChordSince = [DateTime]::UtcNow }; if (-not $script:ChordLatched -and ([DateTime]::UtcNow - $script:ChordSince).TotalMilliseconds -ge 700) { if ($win.IsVisible) { $win.Hide() } else { $win.Show(); $win.Activate() }; $script:ChordLatched = $true } } else { $script:ChordSince = $null; $script:ChordLatched = $false }
  $s = Read-Json (Join-Path $Save 'auto_status.json'); $c = Read-Json (Join-Path $Save 'collection.json'); if (-not $c) { return }
  $state.Text = $(if ($s.state -eq 'playing') { 'LIVE GAME' } elseif ($s.done -and $s.state -eq 'final') { 'FINAL · BOX SCORE READ' } elseif ($s.state) { ([string]$s.state).ToUpperInvariant() } else { 'READY' })
  if ($null -ne $s.away -and $null -ne $s.home) { $score.Text = "$($s.home)  :  $($s.away)"; $clock.Text = ((@($s.per, $s.clk) | Where-Object { $_ }) -join ' · '); if (-not $clock.Text) { $clock.Text = 'Score from NBA 2K23' } } else { $score.Text = '—  :  —'; $clock.Text = 'Waiting for NBA 2K23 game status' }
  $items.Children.Clear(); $track = @($c.track)
  foreach ($t in $track) {
    if ($t.kind -eq 'agenda') { $now = 0; try { $counter = $c.n.PSObject.Properties[[string]$t.counter].Value; $period = $c.per.PSObject.Properties[[string]$t.period].Value; $base = $period.base.PSObject.Properties[[string]$t.counter].Value; $now = [double]$counter - [double]$base } catch { $now = [double]$t.value }; $goal = [math]::Max(1, [double]$t.target); $now = [math]::Max(0, [math]::Min($goal, $now)); $done = $now -ge $goal; Add-Objective ([string]$t.label) ("{0} / {1}" -f [int]$now, [int]$goal) ($now / $goal * 100) $done; $key = "agenda:$($t.id):$($t.period)"; if ($done -and -not $script:Hit[$key]) { $script:Hit[$key] = $true; [System.Media.SystemSounds]::Asterisk.Play(); $state.Text = 'OBJECTIVE COMPLETE' } }
    elseif ($t.kind -eq 'evo') { $parts = @(); $sum = 0.0; $max = 0.0; foreach ($g in @($t.goals)) { $v = 0.0; try { $stats = $c.cs.PSObject.Properties[[string]$t.card].Value; $v = [double]$stats.PSObject.Properties[[string]$g.key].Value - [double]$g.start } catch {}; $v = [math]::Max(0, [math]::Min([double]$g.target, $v)); $parts += ("{0} {1}/{2}" -f $g.label, [int]$v, [int]$g.target); $sum += $v; $max += [double]$g.target }; $done = $max -gt 0 -and $sum -ge $max; Add-Objective ([string]$t.label) (($parts -join ' · ') + " · next OVR $($t.targetOvr)") $(if ($max) { $sum / $max * 100 } else { 0 }) $done; $key = "evo:$($t.card)"; if ($done -and -not $script:Hit[$key]) { $script:Hit[$key] = $true; [System.Media.SystemSounds]::Asterisk.Play(); $state.Text = 'EVOLUTION TARGET HIT' } }
  }
  if (-not $track.Count) { Add-Objective 'No objectives pinned' 'Pin agendas or evolutions in the local app.' 0 $false }
  $foot.Text = if ($s.state -eq 'playing') { 'Score / clock refresh live · player stats refresh when the box score is read' } else { 'Live score and clock · player stats update from the box score' }
})
$win.Add_SourceInitialized({ $tick.Start() })
$null = $win.ShowDialog()
