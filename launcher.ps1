# MyTEAM Revival 2K23 - local launcher. Serves the app on localhost only.
param([int]$Port = 2323, [string]$Game = '', [switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$App  = Join-Path $Root 'app'
$Save = Join-Path $Root 'save'
$Bak  = Join-Path $Root 'backup'
$CardFile = Join-Path $Save "presentation-$PID.json"
. (Join-Path $App 'pc.ps1')
New-Item -ItemType Directory -Force -Path $Save, $Bak | Out-Null
$Url = "http://localhost:$Port/"

$windowId = [Guid]::NewGuid().ToString('N')
$windowHandle = [IntPtr]::Zero
$windowProcess = 0
$windowDeadline = $null
if (-not $NoBrowser) {
  Add-Type -AssemblyName System.Windows.Forms
  Add-Type -ReferencedAssemblies System.Windows.Forms, System.Drawing -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class RevivalDesktop {
  private delegate bool Visit(IntPtr w,IntPtr p);
  [DllImport("user32.dll")] static extern bool EnumWindows(Visit cb,IntPtr p);
  [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr w,StringBuilder text,int n);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr w);
  [DllImport("user32.dll")] static extern int GetWindowThreadProcessId(IntPtr w,out int pid);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr w,IntPtr after,int x,int y,int width,int height,int flags);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr w,int mode);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr w);
  [StructLayout(LayoutKind.Sequential)] struct Box { public int L,T,R,B; }
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr w,out Box r);
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern void keybd_event(byte vk,byte scan,uint flags,UIntPtr extra);
  // Does the window cover its whole screen, task bar included?
  public static bool IsFull(IntPtr w) { Box r; if(!GetWindowRect(w,out r)) return false; System.Drawing.Rectangle s=System.Windows.Forms.Screen.FromHandle(w).Bounds; return r.L<=s.Left&&r.T<=s.Top&&r.R>=s.Right&&r.B>=s.Bottom; }
  // The browser's own fullscreen, the one F11 gives. Unlike a page's fullscreen it has no hint, and Esc stays free for the app.
  public static bool Full(IntPtr w,bool on) {
    if(IsFull(w)==on) return true;
    keybd_event(0x12,0x38,0,UIntPtr.Zero); SetForegroundWindow(w); keybd_event(0x12,0x38,2,UIntPtr.Zero);
    for(int i=0;i<20&&GetForegroundWindow()!=w;i++) System.Threading.Thread.Sleep(50);
    if(GetForegroundWindow()!=w) return false;
    System.Threading.Thread.Sleep(80);
    keybd_event(0x7A,0x57,0,UIntPtr.Zero); System.Threading.Thread.Sleep(30); keybd_event(0x7A,0x57,2,UIntPtr.Zero);
    for(int i=0;i<30;i++) { if(IsFull(w)==on) return true; System.Threading.Thread.Sleep(50); }
    return false;
  }
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr w,int msg,IntPtr a,IntPtr b);
  public static int Owner(IntPtr w) { int pid; GetWindowThreadProcessId(w,out pid);return pid; }
  public static IntPtr Find(string token) {
    IntPtr result=IntPtr.Zero;
    EnumWindows(delegate(IntPtr w,IntPtr p) {
      if(!IsWindowVisible(w)) return true;
      StringBuilder s=new StringBuilder(512); GetWindowText(w,s,512);
      if(!s.ToString().Contains("MyTEAM Revival 2K23 "+token)) return true;
      result=w;return false;
    },IntPtr.Zero);
    return result;
  }
}
'@
}
function Test-AppWindow {
  return ($windowHandle -ne [IntPtr]::Zero -and [RevivalDesktop]::Owner($windowHandle) -eq $windowProcess)
}
function Open-App {
  if ($NoBrowser) { return }
  $edge = Find-AppBrowser
  if (!$edge) { Start-Process $Url; return }
  $screen = [Windows.Forms.Screen]::PrimaryScreen.WorkingArea
  $w = [Math]::Min(1440,$screen.Width)
  $h = [Math]::Min(900,$screen.Height)
  $x = [int](($screen.Width-$w)/2)+$screen.X
  $y = [int](($screen.Height-$h)/2)+$screen.Y
  $script:windowDeadline = (Get-Date).AddSeconds(90)
  Start-Process $edge -ArgumentList "--app=$($Url)?desktop=$windowId", "--window-size=$w,$h", "--window-position=$x,$y", "--autoplay-policy=no-user-gesture-required"
}

# ---- Finds and swaps one file (roster.iff) inside the game's archives, never changing any size ----
Add-Type -TypeDefinition @'
using System;
using System.IO;
using System.Text;
public class RosterSlot {
  public string Archive; public long Offset; public int Length;
  public static RosterSlot Find(string game) {
    RosterSlot r = Locate(game, "roster.iff"); Check(r.Read(), r.Length); return r;
  }
  public static RosterSlot Locate(string game, string file) {
    string line = null;
    using (StreamReader r = new StreamReader(Path.Combine(game, "manifest"), Encoding.ASCII)) {
      string l;
      while ((l = r.ReadLine()) != null) {
        if (l.IndexOf(file, StringComparison.Ordinal) < 0) continue;
        string[] p = l.Split(new char[] {' ', '\t'}, StringSplitOptions.RemoveEmptyEntries);
        if (p.Length >= 4 && p[1] == file) { line = l; break; }
      }
    }
    if (line == null) throw new Exception(file + " is not listed in the game manifest");
    string[] f = line.Split(new char[] {' ', '\t'}, StringSplitOptions.RemoveEmptyEntries);
    long global = long.Parse(f[2]); long size = long.Parse(f[3]);
    byte[] h = new byte[65536];
    using (FileStream s = new FileStream(Path.Combine(game, "0A"), FileMode.Open, FileAccess.Read, FileShare.ReadWrite)) {
      int got = 0, k; while (got < h.Length && (k = s.Read(h, got, h.Length - got)) > 0) got += k;
    }
    int n = BitConverter.ToInt32(h, 0x10); long start = 0;
    for (int i = 0; i < n; i++) {
      int b = 0x30 + i * 0x30; long sz = BitConverter.ToInt64(h, b);
      string name = Encoding.ASCII.GetString(h, b + 16, 2);
      if (name == f[0]) {
        RosterSlot r = new RosterSlot();
        r.Archive = Path.Combine(game, name); r.Offset = (global - start) * 8; r.Length = (int)(size * 8);
        return r;
      }
      start += sz;
    }
    throw new Exception("archive " + f[0] + " not found");
  }
  // Every player picture of the game: g = head, r = the shot from a game. One pass over the list, keys like "r7589".
  public static System.Collections.Generic.Dictionary<string, RosterSlot> Portraits(string game) {
    System.Collections.Generic.Dictionary<string, RosterSlot> all = new System.Collections.Generic.Dictionary<string, RosterSlot>();
    System.Collections.Generic.Dictionary<string, long> starts = new System.Collections.Generic.Dictionary<string, long>();
    byte[] h = new byte[65536];
    using (FileStream s = new FileStream(Path.Combine(game, "0A"), FileMode.Open, FileAccess.Read, FileShare.ReadWrite)) {
      int got = 0, k; while (got < h.Length && (k = s.Read(h, got, h.Length - got)) > 0) got += k;
    }
    int n = BitConverter.ToInt32(h, 0x10); long start = 0;
    for (int i = 0; i < n; i++) { int b = 0x30 + i * 0x30; starts[Encoding.ASCII.GetString(h, b + 16, 2)] = start; start += BitConverter.ToInt64(h, b); }
    using (StreamReader r = new StreamReader(Path.Combine(game, "manifest"), Encoding.ASCII)) {
      string l; int id;
      while ((l = r.ReadLine()) != null) {
        if (l.IndexOf("chr_", StringComparison.Ordinal) < 0) continue;
        string[] f = l.Split(new char[] {' ', '\t'}, StringSplitOptions.RemoveEmptyEntries);
        if (f.Length < 4 || !starts.ContainsKey(f[0]) || f[1].Length < 10) continue;
        string kind = f[1].Substring(4, 1), tail = kind == "g" ? ".iff" : kind == "r" ? "_a1.iff" : null;
        if (tail == null || !f[1].StartsWith("chr_", StringComparison.Ordinal) || !f[1].EndsWith(tail, StringComparison.Ordinal)) continue;
        if (!int.TryParse(f[1].Substring(5, f[1].Length - 5 - tail.Length), System.Globalization.NumberStyles.None, null, out id)) continue;
        RosterSlot x = new RosterSlot(); x.Archive = Path.Combine(game, f[0]); x.Offset = (long.Parse(f[2]) - starts[f[0]]) * 8; x.Length = (int)(long.Parse(f[3]) * 8);
        all[kind + id] = x;
      }
    }
    return all;
  }
  // Every file of the game whose name starts like that.
  public static System.Collections.Generic.Dictionary<string, RosterSlot> Folder(string game, string prefix) {
    System.Collections.Generic.Dictionary<string, RosterSlot> all = new System.Collections.Generic.Dictionary<string, RosterSlot>();
    System.Collections.Generic.Dictionary<string, long> starts = new System.Collections.Generic.Dictionary<string, long>();
    byte[] h = new byte[65536];
    using (FileStream s = new FileStream(Path.Combine(game, "0A"), FileMode.Open, FileAccess.Read, FileShare.ReadWrite)) {
      int got = 0, k; while (got < h.Length && (k = s.Read(h, got, h.Length - got)) > 0) got += k;
    }
    int n = BitConverter.ToInt32(h, 0x10); long start = 0;
    for (int i = 0; i < n; i++) { int b = 0x30 + i * 0x30; starts[Encoding.ASCII.GetString(h, b + 16, 2)] = start; start += BitConverter.ToInt64(h, b); }
    using (StreamReader r = new StreamReader(Path.Combine(game, "manifest"), Encoding.ASCII)) {
      string l;
      while ((l = r.ReadLine()) != null) {
        if (l.IndexOf(prefix, StringComparison.Ordinal) < 0) continue;
        string[] f = l.Split(new char[] {' ', '\t'}, StringSplitOptions.RemoveEmptyEntries);
        if (f.Length < 4 || !starts.ContainsKey(f[0]) || !f[1].StartsWith(prefix, StringComparison.Ordinal)) continue;
        RosterSlot x = new RosterSlot(); x.Archive = Path.Combine(game, f[0]); x.Offset = (long.Parse(f[2]) - starts[f[0]]) * 8; x.Length = (int)(long.Parse(f[3]) * 8); all[f[1]] = x;
      }
    }
    return all;
  }
  public static void Check(byte[] d, int len) {
    if (d.Length != len) throw new Exception("size mismatch: " + d.Length + " instead of " + len);
    if (d[0] != 0x50 || d[1] != 0x4B || d[2] != 3 || d[3] != 4) throw new Exception("not a roster container");
    if (Encoding.ASCII.GetString(d, 30, 11) != "roster.RDAT") throw new Exception("not a roster container");
  }
  public byte[] Read() {
    byte[] d = new byte[Length];
    using (FileStream s = new FileStream(Archive, FileMode.Open, FileAccess.Read, FileShare.ReadWrite)) {
      s.Seek(Offset, SeekOrigin.Begin);
      int got = 0, k; while (got < Length && (k = s.Read(d, got, Length - got)) > 0) got += k;
      if (got != Length) throw new Exception("archive is shorter than expected");
    }
    return d;
  }
  public void Write(byte[] d) { Check(d, Length); Put(d); }
  // Any other file: the size has to match exactly and it has to be a zip, like every .iff
  public void Put(byte[] d) {
    if (d.Length != Length) throw new Exception("size mismatch: " + d.Length + " instead of " + Length);
    if (d[0] != 0x50 || d[1] != 0x4B || d[2] != 3 || d[3] != 4) throw new Exception("not an iff file");
    using (FileStream s = new FileStream(Archive, FileMode.Open, FileAccess.Write, FileShare.Read)) {
      s.Seek(Offset, SeekOrigin.Begin); s.Write(d, 0, d.Length); s.Flush();
    }
    byte[] b = Read();
    for (int i = 0; i < d.Length; i++) if (b[i] != d[i]) throw new Exception("verification failed after writing");
  }
  public static bool Same(byte[] a, byte[] b) {
    if (a.Length != b.Length) return false;
    for (int i = 0; i < a.Length; i++) if (a[i] != b[i]) return false;
    return true;
  }
}
'@

# ---- Settings ----
$CfgFile = Join-Path $Root 'settings.json'
$Cfg = @{ game = '' }
# UTF-8 by name: Windows PowerShell would read a folder with accents in the PC's own code page and miss it.
if (Test-Path -LiteralPath $CfgFile) { try { $Cfg.game = [string]([IO.File]::ReadAllText($CfgFile) | ConvertFrom-Json).game } catch {} }
if ($Game) { $Cfg.game = $Game }
# First start, or the game moved to another drive: look where Steam keeps it.
elseif (-not (Test-GameDir $Cfg.game)) { $seen = Find-Game; if ($seen) { $Cfg.game = $seen; try { [IO.File]::WriteAllText($CfgFile, ($Cfg | ConvertTo-Json)) } catch {} } }
$script:Slot = $null; $script:SlotError = ''; $script:LastWeb = [DateTime]::MinValue
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
function Get-Slot {
  if (-not $script:Slot) {
    try { $script:Slot = [RosterSlot]::Find($Cfg.game); $script:SlotError = '' } catch { $script:SlotError = $_.Exception.GetBaseException().Message }
  }
  $script:Slot
}
$Orig = Join-Path $Bak 'roster_original.iff'   # captured from this PC's game on first use; never shipped
function Get-OriginalRoster {
  if (Test-Path -LiteralPath $Orig) { return [IO.File]::ReadAllBytes($Orig) }
  $s = Get-Slot; if (-not $s) { throw $script:SlotError }
  $b = $s.Read(); [RosterSlot]::Check($b, $s.Length)
  [IO.File]::WriteAllBytes($Orig, $b)
  [IO.File]::ReadAllBytes($Orig)
}
# ---- Extra faces: app\faces\*.iff go into face slots that no roster, coach or card uses. Originals are kept in backup\faces ----
$FaceDir = Join-Path $App 'faces'; $FaceBak = Join-Path $Bak 'faces'; $script:FaceSlots = @{}
function Get-Faces { if (Test-Path -LiteralPath $FaceDir) { @(Get-ChildItem -LiteralPath $FaceDir -Filter '*.iff') } else { @() } }
function Get-FaceSlot($name) { if (-not $script:FaceSlots[$name]) { $script:FaceSlots[$name] = [RosterSlot]::Locate($Cfg.game, $name) }; $script:FaceSlots[$name] }
function Test-Faces { $n = 0; $l = Get-Faces; foreach ($f in $l) { if ([RosterSlot]::Same((Get-FaceSlot $f.Name).Read(), [IO.File]::ReadAllBytes($f.FullName))) { $n++ } }; @{ installed = $n; total = @($l).Count } }
function Set-Faces([bool]$on) {
  if (Test-Running) { throw 'Close NBA 2K23 first.' }
  if (-not (Test-Path -LiteralPath $FaceBak)) { New-Item -ItemType Directory $FaceBak | Out-Null }
  foreach ($f in Get-Faces) {
    $s = Get-FaceSlot $f.Name; $b = Join-Path $FaceBak $f.Name; $new = [IO.File]::ReadAllBytes($f.FullName); $now = $s.Read()
    if ($on) {
      if ([RosterSlot]::Same($now, $new)) { continue }
      if ($new.Length -ne $s.Length) { throw "$($f.Name) does not match this version of the game." }
      if (-not (Test-Path -LiteralPath $b)) { [IO.File]::WriteAllBytes($b, $now); if (-not [RosterSlot]::Same($now, [IO.File]::ReadAllBytes($b))) { throw 'The backup could not be written.' } }
      elseif (-not [RosterSlot]::Same($now, [IO.File]::ReadAllBytes($b))) { throw "$($f.Name) was changed by something else, so it was left alone. Use Remove extra faces in Settings first." }
      $s.Put($new)
    } elseif (Test-Path -LiteralPath $b) { $old = [IO.File]::ReadAllBytes($b); if (-not [RosterSlot]::Same($now, $old)) { $s.Put($old) } }
  }
}
# ---- Game ball: another ball of the game is put into the slot of the official one. The original is kept in backup\ball ----
$BallBak = Join-Path $Bak 'ball'
# A slot is rounded up to 8 bytes, the game reads only up to the end of the zip in the original file.
function Get-ZipEnd([byte[]]$b) { for ($i = $b.Length - 22; $i -ge 0 -and $i -gt $b.Length - 70000; $i--) { if ($b[$i] -eq 0x50 -and $b[$i + 1] -eq 0x4B -and $b[$i + 2] -eq 5 -and $b[$i + 3] -eq 6) { return $i + 22 + $b[$i + 20] + 256 * $b[$i + 21] } }; 0 }
# Official basketball variants in Quick Play use separate files. The first
# target retains the legacy backup names so existing installs can restore it.
$BallTargets = @('nba_official','nba_official_spalding','default','nba_playoffs')
function Get-BallTarget([string]$key) {
  if (-not $key) { $key = 'nba_official' }
  if ($key -notin $BallTargets) { throw 'Unknown ball target.' }
  $file = "ball_gameplay_official_$key.iff"
  $dir = if ($key -eq 'nba_official') { $BallBak } else { Join-Path $BallBak $key }
  @{ key=$key; what='game ball'; slot=(Get-FaceSlot $file); dir=$dir; orig=(Join-Path $dir $file); last=(Join-Path $dir 'last_written.iff'); name=(Join-Path $dir 'current.txt') }
}
# The owner's own team logo goes into a logo file the game ships but no team uses. The original is kept in backup\logo.
function Get-LogoTarget {
  $file = 'logo004cle1971.iff'; $dir = Join-Path $Bak 'logo'
  @{ key='original'; what='spare logo'; slot=(Get-FaceSlot $file); dir=$dir; orig=(Join-Path $dir $file); last=(Join-Path $dir 'last_written.iff'); name=(Join-Path $dir 'current.txt') }
}
function Get-Ball($target) {
  $now = $target.slot.Read()
  $cur = $target.key
  $len = Get-ZipEnd $now
  if (Test-Path -LiteralPath $target.orig) {
    $original = [IO.File]::ReadAllBytes($target.orig)
    $len = Get-ZipEnd $original
    if (-not [RosterSlot]::Same($now,$original)) {
      $cur = ''
      if ((Test-Path -LiteralPath $target.last) -and (Test-Path -LiteralPath $target.name) -and [RosterSlot]::Same($now,[IO.File]::ReadAllBytes($target.last))) {
        $cur = [IO.File]::ReadAllText($target.name).Trim()
      }
    }
  }
  if ($len -le 0 -or $len -gt $target.slot.Length) { throw "Invalid original $($target.what)." }
  @{ key=$target.key; cur=$cur; size=$target.slot.Length; len=$len; ok=((Get-ZipEnd $now) -eq $len) }
}
function Set-Ball($target, $name, [byte[]]$b) {
  if (Test-Running) { throw 'Close NBA 2K23 first.' }
  $info = Get-Ball $target
  if (-not $info.cur) { throw "Another mod changed the $($target.what). That file was left alone." }
  $slot = $target.slot
  if ($b.Length -ne $slot.Length -or (Get-ZipEnd $b) -ne $info.len) { throw "Unexpected $($target.what) length." }
  $before = $slot.Read()
  if (-not (Test-Path -LiteralPath $target.orig)) {
    New-Item -ItemType Directory -Force -Path $target.dir | Out-Null
    [IO.File]::WriteAllBytes($target.orig,$before)
    if (-not [RosterSlot]::Same($before,[IO.File]::ReadAllBytes($target.orig))) { throw "Backup of the $($target.what) failed." }
  }
  try {
    $slot.Put($b)
    [IO.File]::WriteAllBytes($target.last,$b)
    [IO.File]::WriteAllText($target.name,$name)
  } catch { $slot.Put($before); throw }
}
function Reset-Ball {
  if (Test-Running) { throw 'Close NBA 2K23 first.' }
  foreach ($key in $BallTargets) {
    $target = Get-BallTarget $key
    if (-not (Test-Path -LiteralPath $target.orig)) { continue }
    $info = Get-Ball $target
    if (-not $info.cur) { throw "Another mod changed $key. That file was left alone." }
    $original = [IO.File]::ReadAllBytes($target.orig)
    if (-not [RosterSlot]::Same($target.slot.Read(),$original)) { $target.slot.Put($original) }
  }
}
function Start-Tracker([bool]$standby, [bool]$toggle = $false) {
  $scriptPath = Join-Path $Root 'overlay.ps1'
  if (-not (Test-Path -LiteralPath $scriptPath)) { throw 'The game tracker overlay file is missing.' }
  if ($script:Overlay -and -not $script:Overlay.HasExited) {
    if (-not $standby) { [IO.File]::WriteAllText((Join-Path $Save 'overlay-show'), $(if ($toggle) { 'toggle' } else { 'show' })) }
    return
  }
  $params = @('-NoProfile','-STA','-ExecutionPolicy','Bypass','-File',('"' + $scriptPath + '"'),'-Root',('"' + $Root + '"'),'-LauncherId',$PID)
  if ($standby) { $params += '-Standby' }
  $script:Overlay = Start-Process powershell.exe -WindowStyle Hidden -PassThru -ArgumentList $params
}
function Stop-Auto { if ($script:Auto -and -not $script:Auto.HasExited) { $f = Join-Path $Save 'auto_stop'; [IO.File]::WriteAllText($f, 'stop'); if (-not $script:Auto.WaitForExit(6000)) { try { $script:Auto.Kill() } catch {} } ; if (Test-Path -LiteralPath $f) { Remove-Item -LiteralPath $f -Force } } }
function Test-Running { [bool](Get-Process -Name 'NBA2K23' -ErrorAction SilentlyContinue) }

$types = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.png'='image/png'; '.jpg'='image/jpeg'; '.webp'='image/webp'; '.ogg'='audio/ogg'; '.json'='application/json' }
# Optional public-page reader. Choose a client before the request, never retry a refusal.
$readerPath = Join-Path $App 'read-card.py'
$readerPython = (Get-Command python.exe -CommandType Application -ErrorAction SilentlyContinue | Where-Object { $_.Source -notmatch '\\WindowsApps\\' } | Select-Object -First 1).Source
function Read-PublicCard([string]$number) {
  if ($number -notmatch '^23[0-9]{3,7}$') { throw 'Invalid NBA 2K23 ID.' }
  $proc = New-Object Diagnostics.Process
  $proc.StartInfo.FileName = $readerPython
  $proc.StartInfo.Arguments = '-I "' + $readerPath + '" ' + $number
  $proc.StartInfo.UseShellExecute = $false
  $proc.StartInfo.CreateNoWindow = $true
  $proc.StartInfo.RedirectStandardOutput = $true
  $buf = New-Object IO.MemoryStream
  try {
    [void]$proc.Start()
    $copy = $proc.StandardOutput.BaseStream.CopyToAsync($buf)
    if (-not $proc.WaitForExit(22000)) { $proc.Kill(); throw '2KDB request timed out.' }
    $copy.Wait()
    if ($proc.ExitCode -eq 12) { $script:readerPython = $null; return }
    if ($proc.ExitCode -ge 300) { throw "2KDB HTTP $($proc.ExitCode)" }
    if ($proc.ExitCode -ne 0) { throw 'Public player page unavailable.' }
    return ,$buf.ToArray()
  } finally { $proc.Dispose(); $buf.Dispose() }
}
function Send-Bytes($ctx, [byte[]]$b, $type, $code = 200) {
  $r = $ctx.Response; $r.StatusCode = $code; $r.ContentType = $type; $r.Headers['Cache-Control'] = $(if ($type -in 'image/webp', 'audio/ogg', 'application/x-bc3') { 'max-age=604800' } else { 'no-store' })
  $r.ContentLength64 = $b.Length; $r.OutputStream.Write($b, 0, $b.Length); $r.Close()
}
# The page's own files. The browser asks each time and gets an empty 304 while the file has not changed, so an update shows at once.
function Send-File($ctx, [string]$file, $type) {
  if ($type -in 'image/webp', 'audio/ogg') { Send-Bytes $ctx ([IO.File]::ReadAllBytes($file)) $type; return }
  $i = New-Object IO.FileInfo $file; $tag = '"{0:x}-{1:x}"' -f $i.LastWriteTimeUtc.Ticks, $i.Length; $r = $ctx.Response
  $r.Headers['ETag'] = $tag; $r.Headers['Cache-Control'] = 'no-cache'
  if ($ctx.Request.Headers['If-None-Match'] -eq $tag) { $r.StatusCode = 304; $r.Close(); return }
  $b = [IO.File]::ReadAllBytes($file); $r.ContentType = $type; $r.ContentLength64 = $b.Length; $r.OutputStream.Write($b, 0, $b.Length); $r.Close()
}
function Send-Json($ctx, $o, $code = 200) { Send-Bytes $ctx ([Text.Encoding]::UTF8.GetBytes((ConvertTo-Json $o -Depth 5 -Compress))) 'application/json' $code }
# ---- Player pictures: read from the game for the cards here, and cards written as portraits for the game ----
$script:Pics = $null; $script:PicsOf = ''
function Get-Pics {
  if (-not $Cfg.game) { return $null }
  if (-not $script:Pics -or $script:PicsOf -ne $Cfg.game) { $script:Pics = [RosterSlot]::Portraits($Cfg.game); $script:PicsOf = $Cfg.game }
  $script:Pics
}
# One picture as plain BC3 blocks, in the asked size or the nearest smaller one. The archives are opened read-only.
function Read-Pic([string]$kind, [int]$id, [int]$size) {
  $slot = $null; $all = Get-Pics; if (-not $all -or -not $all.TryGetValue("$kind$id", [ref]$slot) -or $slot.Length -gt 8388608) { throw 'No such picture.' }
  Add-Type -AssemblyName System.IO.Compression
  $zip = [IO.Compression.ZipArchive]::new([IO.MemoryStream]::new($slot.Read(), $false), [IO.Compression.ZipArchiveMode]::Read)
  try {
    $entry = @($zip.Entries | Where-Object { $_.Name -like '*.dds' })[0]; if (-not $entry -or $entry.Length -gt 6000000) { throw 'Unknown picture format.' }
    $m = [IO.MemoryStream]::new(); $in = $entry.Open(); try { $in.CopyTo($m) } finally { $in.Dispose() }; $d = $m.ToArray()
  } finally { $zip.Dispose() }
  $w = [BitConverter]::ToInt32($d, 16)
  if ([BitConverter]::ToInt32($d, 0) -ne 0x20534444 -or [BitConverter]::ToInt32($d, 84) -ne 0x35545844 -or $w -ne [BitConverter]::ToInt32($d, 12) -or $w -notin 128, 256, 512, 1024, 2048) { throw 'Unknown picture format.' }
  $at = 128; while ($w -gt $size) { $at += $w * $w; $w = $w / 2 }
  if ($at + $w * $w -gt $d.Length) { throw 'Unknown picture format.' }
  $o = New-Object byte[] ($w * $w); [Array]::Copy($d, $at, $o, 0, $o.Length); , $o
}
function Get-Sha([byte[]]$b) { $h = [Security.Cryptography.SHA256]::Create(); try { [BitConverter]::ToString($h.ComputeHash($b)).Replace('-', '').ToLowerInvariant() } finally { $h.Dispose() } }
# NBA2K Hook shows files from the game's Mods folder in place of the game's own. The ledger lists the ones written here
# with their SHA-256. Only those are ever replaced or deleted, and only while they are unchanged. Anybody else's file stays.
$LedgerFile = Join-Path $Save 'card_portraits.json'
function Get-Mods { if (-not $Cfg.game) { return '' }; $m = Join-Path $Cfg.game 'Mods'; if ((Test-Path -LiteralPath (Join-Path $Cfg.game 'NBA2K_Hook.dll') -PathType Leaf) -and (Test-Path -LiteralPath $m -PathType Container)) { $m } else { '' } }
function Get-Ledger { $L = @{}; if (Test-Path -LiteralPath $LedgerFile) { try { foreach ($p in ([IO.File]::ReadAllText($LedgerFile) | ConvertFrom-Json).PSObject.Properties) { $L[$p.Name] = @{ sha = [string]$p.Value.sha; sig = [string]$p.Value.sig; id = [int]$p.Value.id } } } catch {} }; $L }
function Set-Ledger($L) { [IO.File]::WriteAllText($LedgerFile, (ConvertTo-Json $L -Depth 4 -Compress)) }
function Test-Own($L, [string]$file) { $k = [IO.Path]::GetFileName($file); $L.ContainsKey($k) -and (Test-Path -LiteralPath $file -PathType Leaf) -and (Get-Sha ([IO.File]::ReadAllBytes($file))) -eq $L[$k].sha }
function Install-RevivalPortrait([string]$mods, [int]$id, [byte[]]$texture, [string]$sig) {
  if ($id -lt 1 -or $id -gt 65535) { throw 'Invalid portrait number.' }
  if (-not $mods) { throw 'NBA2K Hook is required.' }
  if ($texture.Length -ne 349680) { throw 'Unexpected texture size.' }
  $expected = @{0=0x20534444;4=124;8=0xa1007;12=512;16=512;20=262144;28=10;76=32;80=4;84=0x35545844;108=0x401008}
  for ($i=0; $i -lt 128; $i+=4) {
    if ([BitConverter]::ToUInt32($texture,$i) -ne [uint32]$expected[$i]) { throw 'Unexpected DDS header.' }
  }
  Add-Type -AssemblyName System.IO.Compression
  $tag = (Get-Sha $texture).Substring(0,16); $L = Get-Ledger; $files = [ordered]@{}; $n = $id.ToString('0000')
  foreach ($stem in @("chr_g$n", "chr_r$($n)_a1")) {
    $file = Join-Path $mods "$stem.iff"
    if ((Test-Path -LiteralPath $file) -and -not (Test-Own $L $file)) { throw "Another mod already has a portrait for number $id." }
    $binary = "$stem.$tag.dds"
    $desc = [ordered]@{Width=512;Height=512;Mips=10;Format='BC3_UNORM';Min=@(0,0,0,0);Max=@(1,1,1,1);Mask=4294967295;HeaderSize=128;Binary=$binary}
    $meta = '"' + $stem + '": ' + ($desc | ConvertTo-Json -Compress)
    $mem = [IO.MemoryStream]::new()
    try {
      $zip = [IO.Compression.ZipArchive]::new($mem,[IO.Compression.ZipArchiveMode]::Create,$true)
      try {
        foreach ($name in @("$stem.TXTR",$binary)) {
          if ($name -eq $binary) { $data=$texture } else { $data=[Text.Encoding]::ASCII.GetBytes($meta) }
          $part=$zip.CreateEntry($name).Open()
          try { $part.Write($data,0,$data.Length) } finally { $part.Dispose() }
        }
      } finally { $zip.Dispose() }
      $files[$file]=$mem.ToArray()
    } finally { $mem.Dispose() }
  }
  # In the ledger first: a write cut short leaves a file that is not ours by its hash, so it is reported, never deleted blindly.
  foreach ($file in $files.Keys) {
    if (Test-Path -LiteralPath $file) { [IO.File]::Delete($file) }
    $L[[IO.Path]::GetFileName($file)] = @{ sha = Get-Sha $files[$file]; sig = $sig; id = $id }; Set-Ledger $L
    $out=[IO.File]::Open($file,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write)
    try { $out.Write($files[$file],0,$files[$file].Length) } finally { $out.Dispose() }
  }
}
# Takes the written portraits out again, all but the numbers in $keep. A file somebody changed since is left alone.
function Clear-Portraits([int[]]$keep) {
  $mods = Get-Mods; $L = Get-Ledger; $gone = 0; $left = 0; if (-not $mods -or -not $L.Count) { return @{ removed = 0; left = 0 } }
  foreach ($k in @($L.Keys)) {
    if ($keep -contains $L[$k].id) { continue }
    if ($k -notmatch '^chr_(g\d{4,5}|r\d{4,5}_a1)\.iff$') { $L.Remove($k); continue }
    $file = Join-Path $mods $k
    if (Test-Own $L $file) { [IO.File]::Delete($file); $gone++ } elseif (Test-Path -LiteralPath $file) { $left++ }
    $L.Remove($k)
  }
  Set-Ledger $L; @{ removed = $gone; left = $left }
}
# ---- Pictures of the installed game: card frames, pack boxes, shoes. Read when a page shows them, never written anywhere. ----
$script:ArtFiles = @{}
function Initialize-Art {
  if ('IffArt' -as [type]) { return }
  Add-Type -AssemblyName System.IO.Compression
  Add-Type -ReferencedAssemblies System.IO.Compression -TypeDefinition @'
using System;
using System.IO;
using System.IO.Compression;
public static class IffArt {
  // One file inside a game archive, seen as a file of its own.
  class Part : Stream {
    FileStream f; long from, len, at;
    public Part(string path,long o,long n) { f=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.ReadWrite); from=o; len=n; }
    public override bool CanRead { get { return true; } } public override bool CanSeek { get { return true; } } public override bool CanWrite { get { return false; } }
    public override long Length { get { return len; } } public override long Position { get { return at; } set { at=value; } }
    public override int Read(byte[] b,int o,int n) { if(at>=len) return 0; if(n>len-at) n=(int)(len-at); f.Position=from+at; int k=f.Read(b,o,n); at+=k; return k; }
    public override long Seek(long o,SeekOrigin w) { at=w==SeekOrigin.Begin?o:w==SeekOrigin.Current?at+o:len+o; return at; }
    public override void Flush() {} public override void SetLength(long v) { throw new NotSupportedException(); } public override void Write(byte[] b,int o,int n) { throw new NotSupportedException(); }
    protected override void Dispose(bool d) { if(d) f.Dispose(); base.Dispose(d); }
  }
  // The picture with that name: "name.<id>.dds" or "name.dds". Empty when the file has none.
  public static byte[] Read(string path,long offset,long length,string name) {
    using(Part p=new Part(path,offset,length)) using(ZipArchive z=new ZipArchive(p,ZipArchiveMode.Read)) foreach(ZipArchiveEntry e in z.Entries) {
      string n=e.Name; if(!n.EndsWith(".dds",StringComparison.OrdinalIgnoreCase)||!n.StartsWith(name+".",StringComparison.Ordinal)) continue;
      if(e.Length>24000000) return new byte[0];
      using(Stream s=e.Open()) using(MemoryStream m=new MemoryStream()) { s.CopyTo(m); return m.ToArray(); }
    }
    return new byte[0];
  }
  // A sound of the menus: "myteam-name_01.RESA", some start with "sfx-".
  public static byte[] Sound(string path,long offset,long length,string name) {
    using(Part p=new Part(path,offset,length)) using(ZipArchive z=new ZipArchive(p,ZipArchiveMode.Read)) foreach(ZipArchiveEntry e in z.Entries) {
      if(e.Name!="myteam-"+name+"_01.RESA"&&e.Name!="sfx-myteam-"+name+"_01.RESA") continue; if(e.Length>4000000) return new byte[0];
      using(Stream s=e.Open()) using(MemoryStream m=new MemoryStream()) { s.CopyTo(m); return m.ToArray(); }
    }
    return new byte[0];
  }
}
'@
}
# One pass over the game's list for all shoe pictures. The other files are looked up one by one.
function Get-ArtSlot([string]$file) {
  if (-not $Cfg.game) { return $null }
  if ($file.StartsWith('shoes/')) {
    if (-not $script:ArtFiles['shoes']) { $script:ArtFiles['shoes'] = [RosterSlot]::Folder($Cfg.game, 'shoes/shoe_fe_') }
    return $script:ArtFiles['shoes'][$file]
  }
  if (-not $script:ArtFiles.ContainsKey($file)) { try { $script:ArtFiles[$file] = [RosterSlot]::Locate($Cfg.game, $file) } catch { $script:ArtFiles[$file] = $null } }
  $script:ArtFiles[$file]
}
function Read-Art([string]$file, [string]$name) { $s = Get-ArtSlot $file; if (-not $s) { return ,([byte[]]@()) }; Initialize-Art; ,([IffArt]::Read($s.Archive, $s.Offset, $s.Length, $name)) }
function Read-Body($ctx) { $m = New-Object IO.MemoryStream; $ctx.Request.InputStream.CopyTo($m); ,$m.ToArray() }

$listener = $null
foreach ($try in 0..12) {
  $l = New-Object System.Net.HttpListener; $l.Prefixes.Add($Url)
  try { $l.Start(); $listener = $l; break } catch { try { $l.Close() } catch {} }
  if ($NoBrowser) { exit }
  # Another start of this app answers here. Anything else on this port is a different program, or a range Windows keeps for itself: take the next one.
  $ours = $false
  try {
    $reply = Invoke-RestMethod -Uri "$($Url)api/activate" -Headers @{'X-MT'='1'} -Method Post -TimeoutSec 6
    if ($reply.ok -eq $true) { exit }
  } catch {}
  try { $ours = $null -ne (Invoke-RestMethod -Uri "$($Url)api/info" -Headers @{'X-MT'='1'} -TimeoutSec 8).found } catch {}
  if ($ours) { Open-App; exit }
  $Port++; $Url = "http://localhost:$Port/"
}
if (-not $listener) { [void][Windows.Forms.MessageBox]::Show('MyTEAM Revival found no free port between 2323 and 2335. Close programs that use them, or restart Windows, and try again.', 'MyTEAM Revival 2K23'); exit }
Open-App
$last = Get-Date
$pending = $listener.GetContextAsync()
try {
while ($true) {
  if ($windowHandle -ne [IntPtr]::Zero -and -not (Test-AppWindow)) { break }
  if ($windowDeadline -and (Get-Date) -gt $windowDeadline) { break }
  if (-not $pending.Wait(1000)) {
    if (-not (Test-AppWindow) -and ((Get-Date) - $last).TotalMinutes -gt 10 -and -not (Test-Running)) { break }
    continue
  }
  $ctx = $pending.Result; $pending = $listener.GetContextAsync(); $last = Get-Date
  $stop = $false
  try {
    $q = $ctx.Request; $path = $q.Url.AbsolutePath; $m = $q.HttpMethod
    if ($q.UserHostName -ne "localhost:$Port") { Send-Json $ctx @{ error = 'bad host' } 403; continue }
    # Other web pages cannot send this header, so they cannot drive the launcher.
    if ($path.StartsWith('/api/') -and $q.Headers['X-MT'] -ne '1') { Send-Json $ctx @{ error = 'forbidden' } 403; continue }
    switch ("$m $path") {
      'POST /api/activate' {
        if (Test-AppWindow) {
          [void][RevivalDesktop]::ShowWindow($windowHandle,9)
          [void][RevivalDesktop]::SetForegroundWindow($windowHandle)
        } elseif (-not $windowDeadline) { Open-App }
        Send-Json $ctx @{ ok = (-not $NoBrowser) }
      }
      'POST /api/window' {
        $id = [Text.Encoding]::UTF8.GetString((Read-Body $ctx)) | ConvertFrom-Json
        if ($NoBrowser -or $id -ne $windowId) { Send-Json $ctx @{ok=$false} 403; break }
        if (-not (Test-AppWindow)) {
          $hwnd = [RevivalDesktop]::Find($windowId)
          if ($hwnd -ne [IntPtr]::Zero) {
            $owner = [RevivalDesktop]::Owner($hwnd)
            if ((Get-Process -Id $owner -ErrorAction SilentlyContinue).ProcessName -in 'msedge', 'chrome', 'brave', 'vivaldi') {
              $windowProcess = $owner
              $windowHandle = $hwnd
              $screen = [Windows.Forms.Screen]::PrimaryScreen.WorkingArea
              $w = [Math]::Min(1440,$screen.Width)
              $h = [Math]::Min(900,$screen.Height)
              $x = [int](($screen.Width-$w)/2)+$screen.X
              $y = [int](($screen.Height-$h)/2)+$screen.Y
              [void][RevivalDesktop]::ShowWindow($hwnd,9)
              [void][RevivalDesktop]::SetWindowPos($hwnd,[IntPtr]::Zero,$x,$y,$w,$h,4)
            }
          }
        }
        $windowDeadline = $null
        Send-Json $ctx @{ok=(Test-AppWindow)}
      }
      'POST /api/fullscreen' {
        $on = [Text.Encoding]::UTF8.GetString((Read-Body $ctx)) -match '"on"\s*:\s*true'
        Send-Json $ctx @{ ok = [bool]((Test-AppWindow) -and [RevivalDesktop]::Full($windowHandle,$on)) }
      }
      'GET /api/state' {
        $f = Join-Path $Save 'collection.json'
        if (Test-Path -LiteralPath $f) { Send-Bytes $ctx ([IO.File]::ReadAllBytes($f)) 'application/json' } else { Send-Json $ctx @{ empty = $true } }
      }
      'POST /api/state' {
        $b = Read-Body $ctx; $f = Join-Path $Save 'collection.json'
        if ($b.Length -lt 10) { throw 'empty save refused' }
        $t = "$f.tmp"; [IO.File]::WriteAllBytes($t, $b)
        $day = Join-Path $Save ('backup_' + (Get-Date -Format 'yyyy-MM-dd') + '.json')
        if ((Test-Path -LiteralPath $f) -and -not (Test-Path -LiteralPath $day)) { Copy-Item -LiteralPath $f -Destination $day }
        Move-Item -Force -LiteralPath $t -Destination $f
        Send-Json $ctx @{ ok = $true }
      }
      # The club that is not playing: the main one while a career runs, the career while the main one plays.
      'GET /api/club' {
        $k = [string]$q.QueryString['k']; if ($k -notmatch '^(main|career)$') { throw 'unknown club' }
        $f = Join-Path $Save "club_$k.json"
        if (Test-Path -LiteralPath $f) { Send-Bytes $ctx ([IO.File]::ReadAllBytes($f)) 'application/json' } else { Send-Json $ctx @{ empty = $true } }
      }
      'POST /api/club' {
        $k = [string]$q.QueryString['k']; if ($k -notmatch '^(main|career)$') { throw 'unknown club' }
        $b = Read-Body $ctx; $f = Join-Path $Save "club_$k.json"
        if ($b.Length -lt 10) { throw 'empty save refused' }
        $t = "$f.tmp"; [IO.File]::WriteAllBytes($t, $b)
        if (Test-Path -LiteralPath $f) { Copy-Item -Force -LiteralPath $f -Destination (Join-Path $Save "club_$k.old.json") }
        Move-Item -Force -LiteralPath $t -Destination $f
        Send-Json $ctx @{ ok = $true }
      }
      'GET /api/cache' {
        $f = Join-Path $Save '2kdb_cache.json'
        if (Test-Path -LiteralPath $f) { Send-Bytes $ctx ([IO.File]::ReadAllBytes($f)) 'application/json' } else { Send-Json $ctx @{ empty = $true } }
      }
      'POST /api/cache' {
        $b = Read-Body $ctx; if ($b.Length -lt 10) { throw 'empty cache refused' }
        $cachePath = Join-Path $Save '2kdb_cache.json'
        $tmp = "$cachePath.tmp"
        [IO.File]::WriteAllBytes($tmp,$b)
        if ([IO.File]::Exists($cachePath)) {
          $old = Join-Path $Save 'pre-v4-card-cache.json'
          if (-not [IO.File]::Exists($old)) { [IO.File]::Copy($cachePath,$old) }
          [IO.File]::Replace($tmp,$cachePath,"$cachePath.previous")
        } else { [IO.File]::Move($tmp,$cachePath) }
        Send-Json $ctx @{ ok = $true }
      }
      'GET /api/2kdb' {
        # Reads one public set or card page at a time, never the site's /api/ (its robots.txt asks for that).
        $p = [string]$q.QueryString['p']
        if ($p -notmatch "^/(player/\d{5,9}|collections/23/[A-Za-z0-9_%'.()!*~-]+/[A-Za-z0-9_%'.()!*~-]+)$") { throw 'page not allowed' }
        $wait = 1200 - ((Get-Date) - $script:LastWeb).TotalMilliseconds
        if ($wait -gt 0) { Start-Sleep -Milliseconds ([int]$wait) }
        if ($readerPython -and (Test-Path -LiteralPath $readerPath) -and $p -match '^/player/(23[0-9]{3,7})$') {
          $script:LastWeb = Get-Date
          $page = Read-PublicCard $Matches[1]
          if ($page) { Send-Bytes $ctx $page 'text/plain; charset=utf-8'; continue }
        }
        $w = [Net.WebRequest]::Create("https://2kdb.net$p"); $w.UserAgent = 'MyTEAM-Revival/1.0 (personal offline launcher)'; $w.Timeout = 15000; $w.AutomaticDecompression = 'GZip, Deflate'
        $w.Accept = 'text/html,application/xhtml+xml'; $w.Headers.Add('Accept-Language', 'en')
        $ms = New-Object IO.MemoryStream; $why = ''
        try { $res = $w.GetResponse(); $res.GetResponseStream().CopyTo($ms); $res.Close() }
        catch {
          $x = $_.Exception; while ($x.InnerException) { $x = $x.InnerException; if ($x -is [Net.WebException]) { break } }
          $why = $x.Message
          if ($x -is [Net.WebException]) {
            $why = "$($x.Status): $($x.Message)"
            if ($x.Response) { $why = "HTTP $([int]$x.Response.StatusCode), server $($x.Response.Headers['Server']), check $($x.Response.Headers['cf-mitigated'])" }
          }
        } finally { $script:LastWeb = Get-Date }
        if ($why) {
          try { Add-Content -LiteralPath (Join-Path $Save '2kdb_log.txt') -Value "$(Get-Date -Format s) $p $why" } catch {}
          Send-Json $ctx @{ error = $why } 502; continue
        }
        Send-Bytes $ctx $ms.ToArray() 'text/plain; charset=utf-8'
      }
      'GET /api/badge-view' {
        # Read the 256 and 128 pixel pictures of each installed badge for the local viewer.
        # No game file, save, shared card catalog or browser cache is written.
        if (-not $Cfg.game) { Send-Bytes $ctx @() 'application/octet-stream'; break }
        Add-Type -AssemblyName System.IO.Compression
        $slot = [RosterSlot]::Locate($Cfg.game,'badgeicons.iff')
        if ($slot.Length -gt 33554432) { throw 'Unsupported badge library' }
        $inputStream = [IO.MemoryStream]::new($slot.Read(),$false)
        $icons = [IO.Compression.ZipArchive]::new($inputStream,[IO.Compression.ZipArchiveMode]::Read)
        try {
          $names = 'acrobat aerial_wizard breakdownpunisher_alt bully dreamshake dropstepper fasttwitch fearless_finisher giantslayer limitlesstakeoff masher postspintechnician posterizer protouch rise_up slithery agent3 amped blinders mobilecatchandfire claymore clutchshooter comeback_kid cornerspecialist deadeye_alt greenmachine handdown_mandown limitless_range middy_magician slipperyoffball innatespaceinvader volumeshooter anklebreaker bail_out breakstarter clamp_breaker killer_combo dimer floorgeneral handlesfordays hyperdrive mismatch_expert needlethreader postplaymaker quickfirststep special_delivery unpluckable vice_grip anchor ankle_braces challenger chasedownartist clamp glove interceptor menace offballpest screencrusher postlockdown pogostick work_horse boxout_beast mobileglasseater brickwall'.Split(' ')
          $pixels = New-Object byte[] (81920 * $names.Count)
          foreach ($entry in $icons.Entries) {
            if ($entry.Name -notmatch '^icon_mycareer_badge_([a-z0-9_]+)\.[a-f0-9]+\.dds$') { continue }
            $i = [Array]::IndexOf($names,$Matches[1])
            if ($i -lt 0 -or $entry.Length -gt 131072 -or $entry.Length -lt 82068) { continue }
            $stream = $entry.Open()
            $reader = [IO.BinaryReader]::new($stream)
            try {
              $header = $reader.ReadBytes(148)
              if ([BitConverter]::ToInt32($header,12) -ne 256 -or [BitConverter]::ToInt32($header,16) -ne 256 -or [BitConverter]::ToInt32($header,128) -ne 98) { continue }
              $mip = $reader.ReadBytes(81920)
              if ($mip.Length -eq 81920) { [Array]::Copy($mip,0,$pixels,81920*$i,81920) }
            } finally { $reader.Dispose() }
          }
        } finally { $icons.Dispose(); $inputStream.Dispose() }
        Send-Bytes $ctx $pixels 'application/octet-stream'
      }
      'GET /api/gameart' {
        $n = [string]$q.QueryString['n']; $f = [string]$q.QueryString['f']
        if ($n -notmatch '^[a-z0-9_]{3,60}$' -or $f -notmatch '^(gooeymyteam|gooeymyteamstore|gooeymyteamstoreloading|shoe_frontend_ui)$') { throw 'Unknown picture.' }
        Send-Bytes $ctx (Read-Art "$f.iff" $n) 'application/x-dds'
      }
      'GET /api/gamesound' {
        $n = [string]$q.QueryString['n']; if ($n -notmatch '^[a-z0-9-]{3,60}$') { throw 'Unknown sound.' }
        $s = Get-ArtSlot 'myteam_audio.iff'; if (-not $s) { Send-Bytes $ctx ([byte[]]@()) 'application/octet-stream' } else { Initialize-Art; Send-Bytes $ctx ([IffArt]::Sound($s.Archive, $s.Offset, $s.Length, $n)) 'application/octet-stream' }
      }
      'GET /api/shoepic' {
        # c: the colourway's own picture. m: the model in grey, for colourways without one.
        $c = [string]$q.QueryString['c']; $m = [string]$q.QueryString['m']; if ($c -notmatch '^[0-9a-f]{8}$' -or $m -notmatch '^\d{4}$') { throw 'Unknown shoe.' }
        $b = Read-Art "shoes/shoe_fe_$c.iff" 'photo'; if (-not $b.Length) { $b = Read-Art "shoes/shoe_fe_$m.iff" 'photo_grey' }; Send-Bytes $ctx $b 'application/x-dds'
      }
      'GET /api/info' {
        $s = Get-Slot; $patched = $false
        if ($s -and (Test-Path -LiteralPath $Orig)) { $patched = -not [RosterSlot]::Same($s.Read(), [IO.File]::ReadAllBytes($Orig)) }
        Send-Json $ctx @{ game = $Cfg.game; found = [bool]$s; error = $script:SlotError; patched = $patched; running = (Test-Running) }
      }
      'GET /api/check' { $s = Get-Slot; Send-Json $ctx @{ port = $Port; checks = (Get-PcCheck $Cfg.game $Root $s $script:SlotError) } }
      'POST /api/game' {
        $p = [Text.Encoding]::UTF8.GetString((Read-Body $ctx)); $p = [string]($p | ConvertFrom-Json).game; $Cfg.game = $(if ($p.Trim()) { Get-GameDir $p } else { Find-Game }); $script:Slot = $null; $script:SlotError = ''; $script:ArtFiles = @{}; $script:FaceSlots = @{}
        $Cfg | ConvertTo-Json | Set-Content -LiteralPath $CfgFile -Encoding UTF8
        $ok = [bool](Get-Slot); Send-Json $ctx @{ ok = $ok; error = $(if ($ok) { '' } elseif ($Cfg.game) { $script:SlotError } else { 'Steam has no NBA 2K23 on this PC. Choose the folder that contains manifest and 0A.' }); game = $Cfg.game }
      }
      'GET /api/roster' { Send-Bytes $ctx (Get-OriginalRoster) 'application/octet-stream' }
      'GET /api/portraits' {
        # Which pictures the game has, and which card portraits are in the Mods folder now.
        $g = @(); $r = @(); $sig = ''
        try { $all = Get-Pics; if ($all) { foreach ($k in $all.Keys) { if ($k[0] -eq 'g') { $g += [int]$k.Substring(1) } else { $r += [int]$k.Substring(1) } }; $sig = "$((Get-Item -LiteralPath $Orig -ErrorAction SilentlyContinue).Length)-$((Get-Item -LiteralPath $Orig -ErrorAction SilentlyContinue).LastWriteTimeUtc.Ticks)" } } catch {}
        $L = Get-Ledger; $mods = Get-Mods; $have = @{}; foreach ($k in $L.Keys) { if ($k -like 'chr_g*' -and $mods -and (Test-Path -LiteralPath (Join-Path $mods $k))) { $have["$($L[$k].id)"] = $L[$k].sig } }
        Send-Json $ctx @{ g = $g; r = $r; sig = $sig; hook = [bool]$mods; have = $have }
      }
      'GET /api/player-art' {
        if ($q.QueryString['id'] -notmatch '^\d{1,6}$' -or $q.QueryString['k'] -notmatch '^[gr]$' -or $q.QueryString['s'] -notmatch '^(128|256|512)$') { throw 'Invalid picture request.' }
        Send-Bytes $ctx (Read-Pic $q.QueryString['k'] ([int]$q.QueryString['id']) ([int]$q.QueryString['s'])) 'application/x-bc3'
      }
      'POST /api/portrait' {
        if (Test-Running) { throw 'Close NBA 2K23 first.' }
        if ($q.ContentLength64 -ne 349680 -or $q.QueryString['id'] -notmatch '^\d{1,5}$' -or $q.QueryString['sig'] -notmatch '^[0-9a-z]{1,40}$') { throw 'Invalid portrait request.' }
        $portraitId=[int]$q.QueryString['id']
        Install-RevivalPortrait (Get-Mods) $portraitId (Read-Body $ctx) $q.QueryString['sig']
        Send-Json $ctx @{ id=$portraitId }
      }
      'POST /api/portraits-keep' {
        if (Test-Running) { throw 'Close NBA 2K23 first.' }
        $keep = @(([Text.Encoding]::UTF8.GetString((Read-Body $ctx)) | ConvertFrom-Json).keep | Where-Object { $_ -ne $null } | ForEach-Object { [int]$_ })
        Send-Json $ctx (Clear-Portraits $keep)
      }
      'POST /api/apply' {
        $b = Read-Body $ctx
        if (Test-Running) { throw 'Close NBA 2K23 first, then send your lineup again.' }
        $s = Get-Slot; if (-not $s) { throw $script:SlotError }
        # Only ever replace the untouched roster, or one this launcher wrote before.
        $now = $s.Read(); $mine = Join-Path $Bak 'last_written.iff'
        $original = Get-OriginalRoster
        $known = [RosterSlot]::Same($now, $original)
        if (-not $known -and (Test-Path -LiteralPath $mine)) { $known = [RosterSlot]::Same($now, [IO.File]::ReadAllBytes($mine)) }
        if (-not $known) { throw 'The game roster was changed by something else, so it was left alone. Use Restore in Settings first.' }
        [RosterSlot]::Check($b, $s.Length)
        [IO.File]::WriteAllBytes($mine, $b); $s.Write($b)
        Send-Json $ctx @{ ok = $true }
      }
      'POST /api/restore' {
        if (Test-Running) { throw 'Close NBA 2K23 first.' }
        $s = Get-Slot; if (-not $s) { throw $script:SlotError }
        $s.Write((Get-OriginalRoster)); try { $null = Clear-Portraits @() } catch {}; Send-Json $ctx @{ ok = $true }
      }
      'GET /api/auto' { $f = Join-Path $Save 'auto_status.json'; if (Test-Path -LiteralPath $f) { Send-Bytes $ctx ([IO.File]::ReadAllBytes($f)) 'application/json; charset=utf-8' } else { Send-Json $ctx @{ id = ''; state = 'none'; done = $true } } }
      'POST /api/auto' {
        # Opens the matchup in the game and reads the result. Runs beside the launcher so this window stays quick.
        $b = Read-Body $ctx; Stop-Auto; [IO.File]::WriteAllBytes((Join-Path $Save 'auto_job.json'), $b); [IO.File]::Delete((Join-Path $Save 'overlay_exit.json'))
        $f = Join-Path $Save 'auto_status.json'; if (Test-Path -LiteralPath $f) { Remove-Item -LiteralPath $f -Force }
        if (-not $NoBrowser) {
          try { Start-Tracker $true } catch { Write-Warning $_ }
          $script:Auto = Start-Process powershell.exe -WindowStyle Hidden -PassThru -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ('"' + (Join-Path $Root 'auto.ps1') + '"'), '-Root', ('"' + $Root + '"') }
        Send-Json $ctx @{ ok = $true }
      }
      'POST /api/presentation' {
        if ($q.ContentLength64 -lt 1 -or $q.ContentLength64 -gt 1500000) { throw 'Invalid presentation size.' }
        $b = Read-Body $ctx
        $deck = [Text.Encoding]::UTF8.GetString($b) | ConvertFrom-Json
        if ($deck.off) { [IO.File]::Delete($CardFile) }
        else {
          if ($deck.id -notmatch '^[gm][0-9]+$' -or $deck.teams.Count -ne 2) { throw 'Invalid presentation.' }
          [IO.File]::WriteAllBytes("$CardFile.tmp",$b)
          if ([IO.File]::Exists($CardFile)) { [IO.File]::Replace("$CardFile.tmp",$CardFile,"$CardFile.old"); [IO.File]::Delete("$CardFile.old") }
          else { [IO.File]::Move("$CardFile.tmp",$CardFile) }
          if ($deck.manual -and -not $NoBrowser) { Start-Tracker $true }
        }
        Send-Json $ctx @{ok=$true}
      }
      'GET /api/exit' {
        # How the owner left the result screen over the game. Told once.
        $f = Join-Path $Save 'overlay_exit.json'; $o = @{}; if ([IO.File]::Exists($f)) { try { $o = [IO.File]::ReadAllText($f) | ConvertFrom-Json } catch {}; [IO.File]::Delete($f) }; Send-Json $ctx $o
      }
      'POST /api/four' {
        # The owner says that a basket of the running game was a four-pointer, or was not. The reader picks it up.
        $b = [Text.Encoding]::UTF8.GetString((Read-Body $ctx)) | ConvertFrom-Json; if ("$($b.id)" -notmatch '^[gm][0-9]+$') { throw 'Invalid game.' }
        [IO.File]::WriteAllText((Join-Path $Save 'auto_fix.json'), (@{ id = [string]$b.id; n = [int]$b.n } | ConvertTo-Json -Compress)); Send-Json $ctx @{ ok = $true }
      }
      'POST /api/autostop' { $null = Read-Body $ctx; Stop-Auto; [IO.File]::Delete($CardFile); Send-Json $ctx @{ ok = $true } }
      'POST /api/overlay' {
        # The button of the app opens the tracker and closes it again. The tracker answers in its state file.
        $toggle = [Text.Encoding]::UTF8.GetString((Read-Body $ctx)) -match '"toggle"\s*:\s*true'; $runs = $script:Overlay -and -not $script:Overlay.HasExited; $open = $true
        Start-Tracker $false $toggle
        if ($toggle -and $runs) { $n = 0; while ([IO.File]::Exists((Join-Path $Save 'overlay-show')) -and $n++ -lt 30) { Start-Sleep -Milliseconds 50 }; Start-Sleep -Milliseconds 60; try { $open = (Get-Content -LiteralPath (Join-Path $Save 'overlay_state.json') -Raw | ConvertFrom-Json).shown -ne $false } catch {} }
        Send-Json $ctx @{ ok = $true; open = $open }
      }
      'POST /api/closegame' {
        # Asks the game to close the normal way, like its own window button. Forced only when the owner presses that button.
        $force = [Text.Encoding]::UTF8.GetString((Read-Body $ctx)) -match '"force"\s*:\s*true'; foreach ($g in @(Get-Process -Name 'NBA2K23' -ErrorAction SilentlyContinue)) { if ($force) { $g.Kill() } else { [void]$g.CloseMainWindow() } }
        $n = 0; while ((Test-Running) -and $n++ -lt 40) { Start-Sleep -Milliseconds 500 }; Send-Json $ctx @{ ok = (-not (Test-Running)) }
      }
      'GET /api/faces' { Send-Json $ctx (Test-Faces) }
      'POST /api/faces' { $null = Read-Body $ctx; Set-Faces $true; Send-Json $ctx (Test-Faces) }
      'POST /api/nofaces' { $null = Read-Body $ctx; Set-Faces $false; Send-Json $ctx (Test-Faces) }
      'GET /api/ball' {
        $targets = if ($q.QueryString['mode'] -eq 'five') { $BallTargets } else { 'nba_official' }
        $info = @(foreach ($key in $targets) { Get-Ball (Get-BallTarget $key) })
        Send-Json $ctx @{ slots=$info }
      }
      'GET /api/ballsrc' {
        $n = [string]$q.QueryString['name']
        if ($n -notmatch '^[a-z0-9_]{3,60}$') { throw 'Unknown ball.' }
        $source = Join-Path $BallBak "ball_gameplay_official_$n.iff"
        if ($n -in $BallTargets) { $source = (Get-BallTarget $n).orig }
        if (Test-Path -LiteralPath $source) { $bytes = [IO.File]::ReadAllBytes($source) }
        else { $bytes = [RosterSlot]::Locate($Cfg.game, "ball_gameplay_official_$n.iff").Read() }
        Send-Bytes $ctx $bytes 'application/octet-stream'
      }
      'POST /api/ball' {
        $b = Read-Body $ctx; $n = [string]$q.QueryString['name']
        if ($n -notmatch '^[a-z0-9_]{3,60}$') { throw 'Unknown ball.' }
        $target = Get-BallTarget $q.QueryString['target']
        Set-Ball $target $n $b
        Send-Json $ctx (Get-Ball $target)
      }
      'GET /api/logo' { Send-Json $ctx (Get-Ball (Get-LogoTarget)) }
      'GET /api/logosrc' { $target = Get-LogoTarget; $null = Get-Ball $target; if (Test-Path -LiteralPath $target.orig) { $bytes = [IO.File]::ReadAllBytes($target.orig) } else { $bytes = $target.slot.Read() }; Send-Bytes $ctx $bytes 'application/octet-stream' }
      'POST /api/logo' {
        $b = Read-Body $ctx; $n = [string]$q.QueryString['name']
        if ($n -notmatch '^c[0-9a-f]{6,16}$') { throw 'Unknown logo.' }
        $target = Get-LogoTarget; Set-Ball $target $n $b; Send-Json $ctx (Get-Ball $target)
      }
      'POST /api/nologo' {
        $null = Read-Body $ctx; $target = Get-LogoTarget
        if (Test-Path -LiteralPath $target.orig) {
          if (Test-Running) { throw 'Close NBA 2K23 first.' }
          if (-not (Get-Ball $target).cur) { throw 'Another mod changed the spare logo. That file was left alone.' }
          $target.slot.Put([IO.File]::ReadAllBytes($target.orig))
        }
        Send-Json $ctx @{ ok=$true }
      }
      'POST /api/noball' { $null = Read-Body $ctx; Reset-Ball; Send-Json $ctx @{ ok=$true } }
      'POST /api/launch' { if (-not $NoBrowser) { Start-Process 'steam://rungameid/1919590' }; Send-Json $ctx @{ ok = $true } }
      'POST /api/quit' {
        $stop = $true
        Send-Json $ctx @{ ok = $true }
        if (Test-AppWindow) { [void][RevivalDesktop]::PostMessage($windowHandle,16,[IntPtr]::Zero,[IntPtr]::Zero) }
      }
      default {
        if ($m -ne 'GET') { Send-Json $ctx @{ error = 'not found' } 404; break }
        if ($path -eq '/') { $path = '/index.html' }
        $f = [IO.Path]::GetFullPath((Join-Path $App ([Uri]::UnescapeDataString($path).TrimStart('/'))))
        $base = [IO.Path]::GetFullPath($App) + [IO.Path]::DirectorySeparatorChar
        if ($f.StartsWith($base) -and (Test-Path -LiteralPath $f -PathType Leaf)) {
          $ty = $types[[IO.Path]::GetExtension($f).ToLower()]; if (-not $ty) { $ty = 'application/octet-stream' }
          Send-File $ctx $f $ty
        } else { Send-Json $ctx @{ error = 'not found' } 404 }
      }
    }
  } catch { try { Send-Json $ctx @{ error = $_.Exception.GetBaseException().Message } 500 } catch {} }
  if ($stop) { break }
}
} finally {
  $listener.Stop()
  $listener.Close()
  [IO.File]::Delete($CardFile)
  Stop-Auto
}
