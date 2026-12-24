# Opens the chosen matchup in NBA 2K23 and reads the result from the screen.
# It only looks at the game's window and presses keys a player would press. It never touches the game's files, memory or code.
# Started by launcher.ps1 as its own hidden process. Job: save\auto_job.json. Progress: save\auto_status.json. Pictures of unknown screens: save\auto\.
param([string]$Root, [string]$Game = '', [switch]$Lib, [string]$Role = '', [int]$Parent = 0)
$ErrorActionPreference = 'Stop'
$Save = Join-Path $Root 'save'; $Pics = Join-Path $Save 'auto'
Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;
// One picture of the game, with every position given as a fraction of its width and height.
public class Eye {
  public byte[] P; public int W, H, Full;                // 4 bytes per pixel: blue, green, red, alpha. Full: height of the whole picture when this is a part of it
  public Eye(byte[] p, int w, int h) { P = p; W = w; H = h; Full = h; }
  public int G(int x, int y) { int i = (y * W + x) * 4; return (P[i] + P[i + 1] * 2 + P[i + 2]) >> 2; }
  public double Bright(double x0, double y0, double x1, double y1, int min) {
    int n = 0, k = 0; for (int y = (int)(y0 * H); y < (int)(y1 * H); y += 2) for (int x = (int)(x0 * W); x < (int)(x1 * W); x += 2) { n++; if (G(x, y) >= min) k++; }
    return n == 0 ? 0 : (double)k / n;
  }
  public static int Edit(string a, string b) {
    int[] p = new int[b.Length + 1], c = new int[b.Length + 1]; for (int j = 0; j <= b.Length; j++) p[j] = j;
    for (int i = 1; i <= a.Length; i++) { c[0] = i; for (int j = 1; j <= b.Length; j++) c[j] = Math.Min(Math.Min(p[j] + 1, c[j - 1] + 1), p[j - 1] + (a[i - 1] == b[j - 1] ? 0 : 1)); int[] t = p; p = c; c = t; }
    return p[b.Length];
  }
  public double Mean() { long s = 0; int n = 0; for (int y = 0; y < H; y += 16) for (int x = 0; x < W; x += 16) { s += G(x, y); n++; } return (double)s / n; }
  // Middles of the text lines in a column, leaving out lines that are cut off by the edge of the list.
  public double[] Lines(double x0, double x1, double y0, double y1, int min) {
    List<int[]> r = new List<int[]>(); int X0 = (int)(x0 * W), X1 = (int)(x1 * W), start = -1, Y1 = (int)(y1 * H), tall = 0;
    for (int y = (int)(y0 * H); y <= Y1; y++) { bool ink = false; if (y < Y1) for (int x = X0; x < X1 && !ink; x++) ink = G(x, y) >= min; if (ink && start < 0) start = y; if (!ink && start >= 0) { if (r.Count > 0 && start - r[r.Count - 1][1] < H * .004) { start = r[r.Count - 1][0]; r.RemoveAt(r.Count - 1); } r.Add(new int[] { start, y }); tall = Math.Max(tall, y - start); start = -1; } }
    List<double> o = new List<double>(); foreach (int[] b in r) if (b[1] - b[0] >= tall * .85 && b[1] - b[0] > H * .011 && b[1] - b[0] < H * .03) o.Add((b[0] + b[1]) / 2.0 / H); return o.ToArray();
  }
  // Reads light digits (and - / +) in a box. Every glyph is compared with shapes from the game's own font.
  public const int GW = 8, GH = 12; public static Dictionary<char, List<float[]>> Shapes = new Dictionary<char, List<float[]>>();
  public static void Learn(char c, string hex) { float[] f = new float[GW * GH + 1]; for (int i = 0; i < f.Length; i++) f[i] = Convert.ToInt32(hex.Substring(i * 2, 2), 16) / 255f; if (!Shapes.ContainsKey(c)) Shapes[c] = new List<float[]>(); Shapes[c].Add(f); }
  public List<int[]> Glyphs(double x0, double y0, double x1, double y1, out int lo, out int hi) {
    int X0 = (int)(x0 * W), X1 = Math.Min(W, (int)(x1 * W)), Y0 = (int)(y0 * H), Y1 = Math.Min(H, (int)(y1 * H)); int[] hist = new int[256]; int tot = 0; hi = 0;
    for (int y = Y0; y < Y1; y++) for (int x = X0; x < X1; x++) { int g = G(x, y); hist[g]++; tot++; if (g > hi) hi = g; }
    int c = 0; lo = 0; while (c < tot / 2 && lo < 255) c += hist[lo++]; List<int[]> r = new List<int[]>(); if (hi - lo < 60) return r;
    int t = (lo + hi) / 2, start = -1;
    for (int x = X0; x <= X1; x++) {
      bool ink = false; if (x < X1) for (int y = Y0; y < Y1 && !ink; y++) ink = G(x, y) > t;
      if (ink && start < 0) start = x;
      if (!ink && start >= 0) { int a = Y1, b = Y0; for (int y = Y0; y < Y1; y++) for (int q = start; q < x; q++) if (G(q, y) > t) { if (y < a) a = y; if (y > b) b = y; } r.Add(new int[] { start, a, x, b + 1 }); start = -1; }
    }
    return r;
  }
  public float[] Shape(int[] b, int lo, int hi) {
    float[] f = new float[GW * GH + 1]; double w = b[2] - b[0], h = b[3] - b[1];
    for (int j = 0; j < GH; j++) for (int i = 0; i < GW; i++) { double s = 0; for (int v = 0; v < 4; v++) for (int u = 0; u < 4; u++) { int x = b[0] + (int)((i + (u + .5) / 4) / GW * w), y = b[1] + (int)((j + (v + .5) / 4) / GH * h); s += Math.Max(0, Math.Min(1, (G(x, y) - lo) / (double)Math.Max(1, hi - lo))); } f[j * GW + i] = (float)(s / 16); }
    f[GW * GH] = (float)Math.Min(1, w / h / 2); return f;
  }
  public string Number(double x0, double y0, double x1, double y1) {
    int lo, hi; List<int[]> L = Glyphs(x0, y0, x1, y1, out lo, out hi); StringBuilder o = new StringBuilder(); int tall = 0; foreach (int[] b in L) tall = Math.Max(tall, b[3] - b[1]);
    if (tall < H * .010 || tall > H * .055) return "";
    foreach (int[] b in L) {
      int h = b[3] - b[1], w = b[2] - b[0]; if (h < tall * .35) { if (w > h) o.Append('-'); continue; }
      float[] f = Shape(b, lo, hi); char best = '?'; double bd = 1e9;
      foreach (KeyValuePair<char, List<float[]>> k in Shapes) foreach (float[] s in k.Value) { double d = 0; for (int i = 0; i < GW * GH; i++) { double e = f[i] - s[i]; d += e * e; } double a = f[GW * GH] - s[GW * GH]; d = d / (GW * GH) + a * a * 2; if (d < bd) { bd = d; best = k.Key; } }
      o.Append(bd < .12 ? best : '?');
    }
    return o.ToString();
  }
  // Reads the scoreboard in the corner or the head of the pause menu, clock included ("8", "2:49", "27.1").
  // Windows' own text recognition leaves out numbers that stand alone, so an "8" on the board never arrived. Every glyph has to match well, or nothing is read.
  public static Dictionary<char, List<float[]>> Board = new Dictionary<char, List<float[]>>(), Head = new Dictionary<char, List<float[]>>();
  public static void LearnTo(char set, char c, string hex) { Dictionary<char, List<float[]>> k = Shapes; Shapes = set == 'b' ? Board : Head; Learn(c, hex); Shapes = k; }
  static void Near(Dictionary<char, List<float[]>> set, float[] f, double[] d) {
    foreach (KeyValuePair<char, List<float[]>> k in set) { if (k.Key < '0' || k.Key > '9') continue; foreach (float[] s in k.Value) { double m = 0; for (int i = 0; i < GW * GH; i++) { double e = f[i] - s[i]; m += e * e; } double a = f[GW * GH] - s[GW * GH]; m = m / (GW * GH) + a * a * 2; if (m < d[k.Key - '0']) d[k.Key - '0'] = m; } }
  }
  public string Read(double x0, double y0, double x1, double y1, bool board) {
    int lo, hi; List<int[]> L = Glyphs(x0, y0, x1, y1, out lo, out hi); StringBuilder o = new StringBuilder(); int tall = 0, top = H, foot = 0;
    foreach (int[] b in L) if (b[3] - b[1] > tall) { tall = b[3] - b[1]; top = b[1]; foot = b[3]; }
    if (tall < Full * .010 || tall > Full * .055) return "";
    foreach (int[] b in L) {
      int h = b[3] - b[1], w = b[2] - b[0]; if (h < tall * .15 && w < tall * .15) continue;
      if (h < tall * .35) { if (b[1] > top + tall * .6 && w < tall * .4) o.Append('.'); else return ""; continue; }
      if (h < tall * .85) { if (w < tall * .35 && b[1] > top + tall * .1) { o.Append(':'); continue; } return ""; }
      float[] f = Shape(b, lo, hi); double[] d = new double[10]; for (int i = 0; i < 10; i++) d[i] = 1e9;
      if (board) Near(Board, f, d); else { Near(Head, f, d); Near(Shapes, f, d); }
      int best = 0; double next = 1e9; for (int i = 1; i < 10; i++) if (d[i] < d[best]) best = i; for (int i = 0; i < 10; i++) if (i != best && d[i] < next) next = d[i];
      if (d[best] > (board ? .08 : .12) || next < d[best] * (board ? 1.4 : 1.2)) return ""; o.Append(best);
    }
    return o.ToString();
  }
}
'@

# ---------- reading: plain functions over words, each word is @{ t; x; y; w; h } with the middle of the word in x and y ----------
$Teams = @('Philadelphia 76ers','Milwaukee Bucks','Chicago Bulls','Cleveland Cavaliers','Boston Celtics','Los Angeles Clippers','Memphis Grizzlies','Atlanta Hawks','Miami Heat','Charlotte Hornets','Utah Jazz','Sacramento Kings','New York Knicks','Los Angeles Lakers','Orlando Magic','Dallas Mavericks','Brooklyn Nets','Denver Nuggets','Indiana Pacers','New Orleans Pelicans','Detroit Pistons','Toronto Raptors','Houston Rockets','San Antonio Spurs','Phoenix Suns','Oklahoma City Thunder','Minnesota Timberwolves','Portland Trail Blazers','Golden State Warriors','Washington Wizards')
function Get-Plain([string]$s) { ($s.ToUpperInvariant() -replace '[^A-Z0-9]', '') }
function Get-Text($W, $x0, $y0, $x1, $y1) { $k = @($W | Where-Object { $_.x -ge $x0 -and $_.x -le $x1 -and $_.y -ge $y0 -and $_.y -le $y1 } | Sort-Object { [math]::Round($_.y / 0.02) }, { $_.x }); (($k | ForEach-Object { $_.t }) -join ' ').ToUpperInvariant() }
function Get-Edit([string]$a, [string]$b) { [Eye]::Edit($a, $b) }
# $want: the team this side should show. It counts first, so an owner's own team name is found even when it is short.
function Find-Team([string]$s, [int]$want = -1) { $q = Get-Plain $s; if ($want -ge 0 -and $q) { $n = Get-Plain $Teams[$want]; if ((Get-Edit $q $n) / [math]::Max(1, $n.Length) -le .2) { return $want } }; if ($q.Length -lt 6) { return -1 }; $best = -1; $bd = 99; for ($i = 0; $i -lt 30; $i++) { $n = Get-Plain $Teams[$i]; $d = (Get-Edit $q $n) / $n.Length; if ($d -lt $bd) { $bd = $d; $best = $i } }; if ($bd -le .34) { $best } else { -1 } }
function Find-Screen($W) {
  $all = Get-Text $W 0 0 1 1; $left = Get-Text $W 0 .2 .32 1
  if ($all -match 'RANDOM ?TEAM|START ?GAME' -and (Get-Text $W 0 .9 .5 1) -match 'RANDOM|START') { return 'teams' }
  if ($all -match 'GAME ?DIFFIC' -and $all -match 'QUARTER ?LEN') { return 'settings' }
  if ($all -match 'KEY ?BIND' -and $all -match 'SLIDERS|PLAYER ?DNA|COACH ?SETT') { return 'features' }
  if ($all -match 'ARE YOU SURE|WILL BE LOST|CONTINUE\?' -or ($all -match '\bNO\b' -and $all -match '\bYES\b')) { return 'ask' }
  if ($all -match 'CHOOSE ?SIDES' -and $all -match 'AWAY' -and $all -match 'HOME') { return 'sides' }
  if ($all -match 'TOTAL ?GAME|VIEW ?PLAYER ?CARD' -and $all -match 'INJURY|REB|AST') { return 'box' }
  $bar = Get-Text $W 0 .245 1 .295   # the row of menu items
  if ($bar -match 'QUIT|GAME ?STATS|GAMEPLAN|REPLAY|TIMEOUT|CAMERA|CHOOSE' -and ((Get-Text $W .28 0 .45 .12) -match 'QTR|TIME' -or $bar -match 'STATS|REPLAY')) { return 'pause' }
  if ($left -match 'MYCAREER|MYTEAM|MYLEAGUE' -and $left -match 'FEATURES|CONNECT|EXIT') { return 'main' }
  if ((Get-Text $W 0 .8 .3 1) -match 'MAIN ?MENU' -or ($all -match 'QUICK' -and $all -match 'WNBA|BLACKTOP|2KU')) { return 'playnow' }
  if ($all -match 'TERMS|LICENSE|AGREE|PRIVACY|PURCHASE|\bVC\b') { return 'legal' }
  if ($all -match 'PRESS ANY|PRESS START|PRESS .{0,12}TO (START|CONTINUE|BEGIN)|ANY (KEY|BUTTON)') { return 'title' }
  if ($all -match '\bOK\b|CONTINUE') { return 'notice' }
  'other'
}
function Get-Fix([string]$s) { $s -creplace '[OQD]', '0' -creplace '[IL|]', '1' -creplace 'S', '5' -creplace 'B', '8' -creplace 'Z', '2' -replace '[^0-9]', '' }
# The scoreboard in the corner: two lines "CLE 5" and "LAL 11" (away on top), then "1st 27.1 09".
# $E is the picture of x .80-.97, y .72-.96. Scores and clock come from the digit shapes first, what those leave open from text recognition.
function Read-Cell($E, $x0, $y0, $x1, $y1) { $E.Read(($x0 - .80) / .17, ($y0 - .72) / .24, ($x1 - .80) / .17, ($y1 - .72) / .24, $true) }
function Read-Bug($W, $E) {
  # After the buzzer a board shows both scores side by side over the word FINAL.
  if ((Get-Text $W .80 .90 .97 .96) -match 'F.?NAL|FIN') { $two = @($W | Where-Object { $_.x -gt .80 -and $_.x -lt .95 -and $_.y -gt .765 -and $_.y -lt .815 } | Sort-Object { $_.x } | ForEach-Object { Get-Fix $_.t } | Where-Object { $_ }); if ($two.Count -eq 2) { return @{ away = [int]$two[0]; home = [int]$two[1]; per = 'FINAL'; clk = '' } } }
  $k = @($W | Where-Object { $_.x -gt .8 -and $_.y -gt .78 -and $_.y -lt .96 } | Sort-Object { $_.y }); if ($k.Count -lt 3 -and -not $E) { return $null }
  $rows = @(); foreach ($q in $k) { if ($rows.Count -and [math]::Abs($rows[-1].y - $q.y) -lt .016) { $rows[-1].w += $q } else { $rows += @{ y = $q.y; w = @($q) } } }
  $sc = @(); $per = ''; $clk = ''
  foreach ($r in $rows) {
    $l = (($r.w | Sort-Object { $_.x } | ForEach-Object { $_.t }) -join ' ').ToUpperInvariant().Trim()
    if ($l -match '(1ST|2ND|3RD|4TH|\dOT|\bOT\b|FINAL|HALF)') { $per = $Matches[1]; if ($l -match '(\d{1,2}[:.]\d{1,2})') { $clk = $Matches[1] -replace '\.(\d\d)$', ':$1' }; continue }
    if ($l -match '(?:^|\s)([A-Z0-9]{2,4})\s+([0-9OQIL|SBZ]{1,3})$') { $n = Get-Fix $Matches[2]; if ($n) { $sc += [int]$n } }
  }
  if ($E) {
    $a = Read-Cell $E .912 .818 .951 .853; $h = Read-Cell $E .912 .868 .951 .905; $t = Read-Cell $E .853 .911 .912 .943
    if ($t -match '^(\d{1,2}:\d\d|\d{1,2}\.\d)$') { $clk = $t } else { $t = '' }
    if (-not $per) { $n = Read-Cell $E .820 .911 .8315 .943; if ($n -match '^[1-4]$') { $per = ('','1ST','2ND','3RD','4TH')[[int]$n] } }
    if ($a -notmatch '^\d{1,3}$') { $a = Get-Fix (Get-Text $W .912 .818 .951 .853) }; if ($h -notmatch '^\d{1,3}$') { $h = Get-Fix (Get-Text $W .912 .868 .951 .905) }
    if ($a -match '^\d{1,3}$' -and $h -match '^\d{1,3}$' -and ($t -or $per)) { return @{ away = [int]$a; home = [int]$h; per = $per; clk = $clk } }
  }
  if ($sc.Count -eq 2) { @{ away = $sc[0]; home = $sc[1]; per = $per; clk = $clk } } else { $null }
}
# The box score shows four rows at a time. Names come from text recognition, numbers from the digit shapes.
$Cols = [ordered]@{ min = .1967; pts = .2380; reb = .2795; ast = .3209; stl = .3625; blk = .4040; to = .4453; fg = .4869; tp = .5282; ft = .5698 }
function Read-Box($W, $E) {
  foreach ($y in $E.Lines(.222, .256, .686, .900, 158)) {
    $c = [ordered]@{ n = (@($W | Where-Object { $_.x -lt .178 -and [math]::Abs($_.y - $y) -lt .02 } | Sort-Object { $_.x } | ForEach-Object { $_.t }) -join ' '); big = '' }
    if ($E.Bright(.900, $y - .02, .935, $y - .012, 90) -gt .8) { $c.big = Get-Text $W .07 .14 .30 .24 }
    foreach ($k in $Cols.Keys) { $c[$k] = $E.Number($Cols[$k] - .0200, $y - .0215, $Cols[$k] + .0200, $y + .0215) }; if ($c.pts -match '^\d+$') { $c }
  }
}
# The game lists a few players surname first (Yao Ming is "Ming Yao", "M. Yao"), so every name is also tried the other way round.
function Get-Swap([string]$n) { $i = $n.IndexOf(' '); if ($i -gt 0) { $n.Substring($i + 1) + ' ' + $n.Substring(0, $i) } else { $n } }
function Find-Name([string]$s, $Names) { $q = Get-Plain $s; $best = ''; $bd = 9; foreach ($turn in 0, 1) { foreach ($n in $Names) { $f = $n; if ($turn) { $f = Get-Swap $n }; $i = $f.IndexOf(' '); $a = $f; if ($i -gt 0) { $a = $f.Substring(0, 1) + $f.Substring($i) }; $a = Get-Plain $a; $d = (Get-Edit $q $a) / [math]::Max(1, $a.Length); if ($d -lt $bd) { $bd = $d; $best = $n } } }; if ($bd -le .4) { $best } else { '' } }
$Shapes = Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) 'app\digits.txt'; if (-not (Test-Path -LiteralPath $Shapes)) { $Shapes = $Shapes -replace '\\', '/' }
if (Test-Path -LiteralPath $Shapes) { foreach ($l in [IO.File]::ReadAllLines($Shapes)) { if ($l.Length -gt 4) { [Eye]::Learn($l[0], $l.Substring(2)) } } }
$Shapes = $Shapes -replace 'digits\.txt$', 'board.txt'
if (Test-Path -LiteralPath $Shapes) { foreach ($l in [IO.File]::ReadAllLines($Shapes)) { if ($l.Length -gt 5) { [Eye]::LearnTo($l[0], $l[1], $l.Substring(3)) } } }

function Save-Beat {}
function Start-StatsReader {}
function Show-Launcher {}
function Wait-Show {}
function Write-Seen([string]$t) {}
function Write-Log2([string]$t) {}
function Test-Stats { $false }
function Write-Log([string]$t) {}
# ---------- other screens: every position here was measured on a 16:9 picture. On a wider or taller window the 16:9 part can sit in the
# middle or at an edge, or the menus fill the window. The reader goes through these views until it knows a screen, and stays there. ----------
$script:Views = @{}
function Get-Views([int]$W, [int]$H) {
  $q = $W / [math]::Max(1, $H); $n = 16 / 9; $all = @(0.0, 0.0, 1.0, 1.0); if ([math]::Abs($q - $n) -lt .02) { return ,@(,$all) }
  if ($q -gt $n) { $f = $n / $q; return ,@(@(((1 - $f) / 2), 0.0, $f, 1.0), $all, @((1 - $f), 0.0, $f, 1.0)) }
  $f = $q / $n; ,@(@(0.0, ((1 - $f) / 2), 1.0, $f), $all, @(0.0, (1 - $f), 1.0, $f))
}
# $k: 'menu' or 'play', because a game can draw its menus and its scoreboard differently.
function Get-View([string]$k, [int]$W, [int]$H) {
  $o = $script:Views[$k]; if (-not $o -or $o.size -ne "$W/$H") { $o = @{ size = "$W/$H"; list = (Get-Views $W $H); i = 0; hits = 0; miss = 0 }; $script:Views[$k] = $o }; ,$o.list[$o.i]
}
function Step-View([string]$k, [bool]$hit) {
  $o = $script:Views[$k]; if (-not $o -or $o.list.Count -lt 2) { return }
  if ($hit) { $o.miss = 0; $o.hits++; if ($o.hits -eq 3) { Write-Log "$k on a $($o.size) picture: view $($o.i + 1) of $($o.list.Count)" }; return }
  $o.miss++; if ($o.miss -ge $(if ($o.hits -ge 3) { 40 } elseif ($k -eq 'play') { 3 } else { 1 })) { $o.i = ($o.i + 1) % $o.list.Count; $o.miss = 0; $o.hits = 0 }
}
# ---------- steps: they only use Look, Press, Wait-Ms and Say, so they can be tested without the game ----------
$script:Over = $false
$script:St = [ordered]@{ id = ''; state = 'start'; msg = ''; away = $null; home = $null; per = ''; clk = ''; box = $null; done = $false; warn = ''; mode = ''; guest = $false; invite = ''; ct = $null; feed = @(); run = $null; result = $null }
function Say([string]$state, [string]$msg) { $script:St.state = $state; $script:St.msg = $msg; Save-Status }
function Get-Side($E) { if ($E.Bright(.56, .824, .73, .857, 215) -gt .03) { 'right' } elseif ($E.Bright(.27, .824, .43, .857, 215) -gt .03) { 'left' } else { 'middle' } }
# The host team carries the owner's team name in the game.
function Set-Names($Job) { if ($Job.teamName -and $null -ne $Job.right -and $Job.mode -ne 'tt') { $Teams[[int]$Job.right] = [string]$Job.teamName }; if ($Job.foeName -and $null -ne $Job.left -and $Job.mode -ne 'tt') { $Teams[[int]$Job.left] = [string]$Job.foeName } }
function Set-Matchup($Job) {
  $blind = 0; $bad = 0; $step = @{ left = 0; right = 0 }   # step: how far the last move on that side went
  $jump = @{ left = 0; right = 0 }   # jumps made on that side. A renamed team can sit elsewhere in the list: after three misses go one by one.
  for ($n = 0; $n -lt 110; $n++) {
    $v = Look; if (-not $v) { Wait-Ms 500; continue }
    if ((Find-Screen $v.W) -ne 'teams') { if ($n -gt 3 -and $bad -gt 4) { return 'lost' }; $bad++; Wait-Ms 500; continue }; $bad = 0
    $side = Get-Side $v.E; $todo = $null
    foreach ($s in 'left', 'right') {
      if ($s -eq 'left') { $x0 = .10; $x1 = .37; $want = $Job.left } else { $x0 = .63; $x1 = .90; $want = $Job.right }
      $cat = Get-Text $v.W $x0 .25 $x1 .2785; $name = Get-Text $v.W $x0 .2785 $x1 .312; $t = Find-Team $name $want
      # A name that cannot be read counts as the right one when its neighbour was read and the last move was that single step.
      if ($t -lt 0 -and $step[$s] -eq 1 -and $blind -gt 1) { $t = $want }
      if ($t -ne $want -or ($cat -and $cat -notmatch 'CURRENT|NBA TEAMS')) { $todo = @{ s = $s; t = $t; want = $want; cat = $cat; name = $name }; break }
    }
    if (-not $todo) { if ($side -eq 'right') { return 'ok' }; Press 'right'; Wait-Ms 700; continue }
    if ($side -ne $todo.s) { if ($todo.s -eq 'left') { Press 'left' } else { Press 'right' }; Wait-Ms 700; continue }
    if ($todo.cat -and $todo.cat -notmatch 'CURRENT') { Press 'prevcat'; Wait-Ms 900; continue }
    # After the Wizards come the 2016 and 2012 USA teams, then the 76ers again. So the way never leads across the end of the list,
    # and from a team this script does not know it goes towards the nearer end.
    if ($jump[$todo.s] -ge 3) { Press 'next'; $jump[$todo.s]++; $step[$todo.s] = 0; $blind = 0; Wait-Ms 700; continue }
    if ($todo.t -lt 0) { $blind++; $usa = $todo.name -match 'USA|TEAM ?US|\b(20)?1[26]\b'; if ($usa -or $blind -gt 3) { Press $(if ($usa -and $todo.want -gt 15) { 'prev' } else { 'next' }); $step[$todo.s] = 0 }; Wait-Ms 900; continue }; $blind = 0
    $d = $todo.want - $todo.t; $k = 'next'; if ($d -lt 0) { $d = -$d; $k = 'prev' }
    for ($i = 0; $i -lt $d; $i++) { Press $k; Wait-Ms 260 }; $step[$todo.s] = $d; $jump[$todo.s]++; Wait-Ms 900
  }
  Write-Log2 "team not found: want $($todo.want), read '$($todo.name)' in '$($todo.cat)'"; Save-Picture 'teams'; 'lost'
}
# ---------- Features, Settings: game difficulty and quarter length are the first two lines, shared by every Play Now mode ----------
$Levels = 'Rookie', 'Semi-Pro', 'Pro', 'All-Star', 'Superstar', 'Hall of Fame'
$script:SetDone = $false; $script:SetTry = 0; $script:SetMem = $null
$GsFile = Join-Path $Save 'game_settings.json'
# own: what the owner had chosen in the game. last: what this script set. A value that differs from last was changed by the owner.
function Get-SetMem { if (-not $script:SetMem) { $m = $null; try { if (Test-Path -LiteralPath $GsFile) { $m = [IO.File]::ReadAllText($GsFile) | ConvertFrom-Json } } catch {}; $script:SetMem = @{ od = $null; oq = $null; ld = $null; lq = $null }; if ($m) { foreach ($k in 'od', 'oq', 'ld', 'lq') { $script:SetMem[$k] = $m.$k } } }; $script:SetMem }
function Save-SetMem { try { [IO.File]::WriteAllText($GsFile, ($script:SetMem | ConvertTo-Json -Compress)) } catch {} }
function Get-Want($Job) { $m = Get-SetMem; $d = $Job.diff; $q = $Job.qlen; if ($null -eq $d -and $null -ne $m.od -and $m.od -ne $m.ld) { $d = $m.od }; if ($null -eq $q -and $null -ne $m.oq -and $m.oq -ne $m.lq) { $q = $m.oq }; @{ d = $d; q = $q; need = ($null -ne $d -or $null -ne $q) } }
function Find-Level([string]$s) { $p = Get-Plain $s; if ($p.Length -lt 2) { return -1 }; $b = -1; $bd = .36; for ($i = 0; $i -lt 6; $i++) { $n = Get-Plain $Levels[$i]; $x = (Get-Edit $p $n) / [math]::Max($p.Length, $n.Length); if ($x -lt $bd) { $bd = $x; $b = $i } }; $b }
function Set-Values($Job) {
  $m = Get-SetMem; $w = Get-Want $Job; $first = $true; $blind = 0
  for ($n = 0; $n -lt 40; $n++) {
    if (Test-Stop) { return $false }; $v = Look; if (-not $v -or (Find-Screen $v.W) -ne 'settings') { $blind++; if ($blind -gt 8) { return $false }; Wait-Ms 600; continue }
    $d = Find-Level (Get-Text $v.W .58 .150 .72 .205); $q = 0; $t = Get-Text $v.W .58 .222 .72 .275; if ($t -match '^(.{1,3}?) ?M') { $f = Get-Fix $Matches[1]; if ($f) { $q = [int]$f } }
    if ($d -lt 0 -or $q -lt 1 -or $q -gt 12) { $blind++; if ($blind -gt 8) { Write-Seen "settings not readable: $(Get-Text $v.W .58 .150 .72 .205) / $t"; return $false }; Wait-Ms 600; continue }; $blind = 0
    if ($first) { $first = $false; if ($null -eq $m.od -or $d -ne $m.ld) { $m.od = $d }; if ($null -eq $m.oq -or $q -ne $m.lq) { $m.oq = $q }; $m.ld = $d; $m.lq = $q; Save-SetMem; $w = @{ d = $Job.diff; q = $Job.qlen }; if ($null -eq $w.d) { $w.d = $m.od }; if ($null -eq $w.q) { $w.q = $m.oq } }
    if ($m.ld -ne $d -or $m.lq -ne $q) { $m.ld = $d; $m.lq = $q; Save-SetMem }
    $row = -1; if ($d -ne $w.d) { $row = 0 } elseif ($q -ne $w.q) { $row = 1 } else { Write-Log2 "settings: $($Levels[$d]), $q minutes, the owner's own: $($Levels[$m.od]), $($m.oq) minutes"; return $true }
    $sel = -1; if ($v.E.Bright(.40, .160, .50, .195, 200) -gt .6) { $sel = 0 } elseif ($v.E.Bright(.40, .229, .50, .264, 200) -gt .6) { $sel = 1 }
    if ($sel -ne $row) { if ($sel -lt $row) { Press 'down' } else { Press 'up' }; Wait-Ms 800; continue }
    if ($row -eq 0) { $c = ($w.d - $d + 6) % 6; $k = 'right'; if ($c -gt 3) { $c = 6 - $c; $k = 'left' } } else { $c = $w.q - $q; $k = 'right'; if ($c -lt 0) { $c = -$c; $k = 'left' } }
    for ($i = 0; $i -lt $c; $i++) { Press $k; Wait-Ms 450 }; Wait-Ms 900
  }
  $false
}
# One step on the way to Settings and back. Returns $true while it is at work.
function Step-Settings($Job, $s, $v) {
  if ($s -notin 'main', 'features', 'settings') { return $false }
  if ($script:SetDone) { if ($s -eq 'main') { if ($script:SetDone -eq 'back') { $script:SetDone = 'yes'; Press 'up'; Wait-Ms 800; Press 'up'; Wait-Ms 900; return $true }; return $false }; Press 'settingsback'; Wait-Ms 3000; return $true }
  if ($s -eq 'main' -and -not (Get-Want $Job).need) { $script:SetDone = 'yes'; return $false }
  $script:SetTry++; if ($script:SetTry -gt 45) { $script:St.warn = 'I could not open the settings page, so NBA 2K23 keeps its own difficulty.'; $script:SetDone = 'yes'; return $true }
  Say 'menu' 'Setting the difficulty.'
  if ($s -eq 'settings') { if (-not (Set-Values $Job)) { $script:St.warn = 'I could not set the difficulty. Check it in NBA 2K23 under Features, Settings.' }; $script:SetDone = 'back'; Press 'settingsback'; Wait-Ms 2500; return $true }
  if ($s -eq 'features') { if ($v.E.Bright(.105, .30, .215, .38, 185) -gt .5) { Press 'go'; Wait-Ms 3000 } else { if ($script:SetTry % 2) { Press 'left' } else { Press 'up' }; Wait-Ms 800 }; return $true }
  if ((Get-Text $v.W .05 .14 .36 .215) -match 'CUSTOMI|2K23 EXPERIENCE') { Press 'down'; Wait-Ms 700; Press 'go'; Wait-Ms 3800 } else { Press 'down'; Wait-Ms 700 }; $true
}

function Test-Lineup($W, $Names, $x0=.60, $x1=.78) { $hit = 0; $seen = @($W | Where-Object { $_.x -gt $x0 -and $_.x -lt $x1 -and $_.y -gt .41 -and $_.y -lt .80 } | ForEach-Object { Get-Plain $_.t }); foreach ($n in @($Names)[0..4]) { $l = Get-Plain ($n -split ' ', 2)[-1]; $f = Get-Plain ($n -split ' ', 2)[0]; foreach ($q in $seen) { if ($q.Length -gt 2 -and ((Get-Edit $q $l) -le [math]::Floor($l.Length * .34) -or $q -eq $f)) { $hit++; break } } }; $hit }
# Head to Head: both teams are set, now a second person joins over Steam. No key is pressed from here on, because only the
# owner can see whether the other controller has arrived and sits on the away side. The game starts when the owner presses start.
$InviteForm = 'https://(?:(?:s\.team|store\.steampowered\.com|steamcommunity\.com)/(?:[a-z]+/){0,2}remoteplay[/?]|store\.steampowered\.com/(?:[a-z]+/)?steamlink/connect/)[A-Za-z0-9/?=&%._~:+-]+'
function Wait-Guest($Job) {
  $t0 = Get-Ms; $old = Get-Clip; $here = 0; $script:St.guest = $true
  try {
    while ((Get-Ms) - $t0 -lt 2400000) {
      if (Test-Stop) { return 'stopped' }; if (-not (Test-Game)) { return 'closed' }
      # The invitation link the owner copies in the Steam overlay goes to the app, and from there to the other player. Nothing else in the clipboard is looked at further.
      $c = Get-Clip; if ($c -and $c -ne $old -and $c -match $InviteForm -and $Matches[0].Length -le 400) { $script:St.invite = $Matches[0] }; $old = $c
      $v = Look; $s = ''; if ($v) { $s = Find-Screen $v.W }
      if ($s -eq 'teams') { if ($v.E.Bright(.27, .824, .43, .857, 215) -gt .03) { $here++ } else { $here = 0 } }
      elseif ($s -in 'pause', 'box') { return 'ingame' }
      elseif (Look-Bug $Job.mode) { return 'ingame' }
      $m = "Invite $($Job.guest) in the Steam overlay (Shift + Tab). The other controller goes to the left side, yours stays on the right. Then press start."
      if ($here -ge 2) { $m = "$($Job.guest) is on the left side. Press start in NBA 2K23 when you are both ready." } elseif ($script:St.invite) { $m = "The invitation is on its way to $($Job.guest). When the other controller is on the left side, press start." }
      Say 'you' $m; Save-Beat; Wait-Ms 1500
    }
    'lost'
  } finally { $script:St.guest = $false }
}
function Open-Match($Job) {
  $other = 0; $down = 0; $tell = 0; $t0 = Get-Ms; $same = 0; $last = ''
  while ((Get-Ms) - $t0 -lt 420000) {
    if (Test-Stop) { return 'stopped' }; if (-not (Test-Game)) { return 'closed' }
    $v = Look; if (-not $v) { Say 'boot' 'Waiting for the NBA 2K23 window.'; Wait-Ms 1000; continue }
    $s = Find-Screen $v.W; if ($s -eq $last) { $same++ } else { $same = 0; $last = $s }
    if (Step-Settings $Job $s $v) { $other = 0; continue }
    switch ($s) {
      'main' { Say 'menu' 'Opening Play Now.'; $other = 0; if ((Get-Text $v.W .05 .14 .36 .215) -match 'EXHIBITION|BLACKTOP|TUTORIAL') { Press 'go'; Wait-Ms 3000 } elseif ($down -lt 24) { Press 'down'; $down++; Wait-Ms 700 } else { return 'lost' } }
      'playnow' { Say 'menu' 'Opening Quick Play.'; $other = 0; if ($same -ge 3) { Press 'left'; Wait-Ms 500; Press 'left'; Wait-Ms 500; Press 'left'; Wait-Ms 500 }; Press 'go'; Wait-Ms 3500 }
      'teams' {
        Say 'teams' 'Choosing the teams.'; if ((Set-Matchup $Job) -ne 'ok') { return 'lost' }
        $hit = 0; $opponentHit = 0
        for ($i = 0; $i -lt 4 -and $hit -lt 2; $i++) {
          $v = Look
          if ($v) {
            $hit = [math]::Max($hit, (Test-Lineup $v.W $Job.me))
            $opponentHit = [math]::Max($opponentHit, (Test-Lineup $v.W $Job.opp .22 .40))
          }
          if ($hit -lt 2) { Wait-Ms 700 }
        }
        # The away panel can be obscured. Log its OCR result without changing the menu sequence.
        $script:St.opponentNamesSeen = $opponentHit
        Write-Log "Starting lineup name matches: home $hit/5, away $opponentHit/5"
        if ($hit -lt 2) { return 'roster' }
        if ($Job.guest) { return Wait-Guest $Job }
        Say 'loading' 'Both teams are set. Starting the game.'; Press 'go'; return 'ok'
      }
      'legal' { Say 'you' 'NBA 2K23 is showing a notice only you can answer. I carry on afterwards.'; Wait-Ms 2500 }
      'ask' { Say 'you' 'NBA 2K23 is asking a question. Answer it and I carry on.'; Wait-Ms 2500 }
      'pause' { return 'ingame' }
      'box' { return 'ingame' }
      'title' { Press 'go'; Wait-Ms 2500 }
      'notice' { $other++; if ($same -ge 2) { Press 'go'; $same = 0; Wait-Ms 2500 } else { Wait-Ms 900 } }
      default {
        $other++; Say 'boot' 'NBA 2K23 is starting.'; if ($other % 5 -eq 0) { Save-Picture 'start' }
        # Intro films show next to no text. Only then is a key pressed, so nothing in a menu is chosen by accident.
        if ($same -ge 4 -and (Get-Plain (Get-Text $v.W 0 0 1 1)).Length -lt 60) { Press 'go'; $same = 0 }; Wait-Ms 1200
      }
    }
  }
  'lost'
}
function Skip-Intro($mode) { $t0 = Get-Ms; Wait-Ms 15000; while ((Get-Ms) - $t0 -lt 150000) { if (-not (Test-Game)) { return }; Save-Status; $b = Look-Bug $mode; if ($b) { return }; $v = Look; if ($v -and (Find-Screen $v.W) -in 'other', 'teams') { Press 'go' }; Wait-Ms 4000 } }
function Read-Head($W, $E) { $a = $E.Number(.135, .030, .200, .085); $h = $E.Number(.236, .030, .294, .085); $q = Get-Text $W .30 .045 .345 .09; $t = $E.Read(.345, .054, .405, .080, $false); if ($t -notmatch '^\d{1,2}(:\d\d|\.\d)$') { $t = Get-Text $W .345 .045 .42 .09 }; @{ away = $a; home = $h; q = $q; t = $t; qn = $E.Read(.308, .054, .336, .080, $false) } }
$script:Votes = @()   # final score as read from the FINAL board, the menu header and the box score
function Set-Score($b, [string]$from = '') { $script:St.away = $b.away; $script:St.home = $b.home; if ($b.per) { $script:St.per = $b.per }; if ($b.clk) { $script:St.clk = $b.clk }; if ($from) { $script:Votes += @{ from = $from; k = "$($b.away)-$($b.home)" } } }
# Two sources that agree win. Otherwise the menu header, then the board, then the box score.
function Get-Verdict { $c = @($script:Votes | Where-Object { $_.from -eq 'clutch' }); if ($c.Count) { return $c[-1].k }; $g = @($script:Votes | Group-Object { $_.k } | Where-Object { @($_.Group | ForEach-Object { $_.from } | Sort-Object -Unique).Count -ge 2 }); if ($g.Count) { return $g[0].Name }; $ord = 'head', 'board', 'box'; if ($script:Mode -eq 'tt') { $ord = 'box', 'board' }; foreach ($f in $ord) { $v = @($script:Votes | Where-Object { $_.from -eq $f }); if ($v.Count) { return $v[-1].k } }; '' }

# From the pause or after-game menu: find Game Stats, open the box score and read both teams. Returns @{ left = rows; right = rows } or $null.
function Open-Box {
  for ($i = 0; $i -lt 26; $i++) {
    $v = Look; if (-not $v) { Wait-Ms 500; continue }; $s = Find-Screen $v.W
    if ($s -eq 'box') { return $true }
    if ($s -notin 'pause', 'final', 'other') { return $false }
    # The highlighted item is always in the same place. Under Game Stats, Box Score is the first choice and already selected.
    if ((Get-Text $v.W .345 .245 .445 .288) -match 'STATS|GAME ?ST') { Press 'go'; Wait-Ms 2500; continue }
    if ($i -lt 9) { Press 'right' } else { Press 'left' }; Wait-Ms 700
  }
  $false
}
function Read-Side($Names) {
  $got = [ordered]@{}; $idle = 0
  for ($k = 0; $k -lt 15; $k++) { Press 'up'; Wait-Ms 120 }; Wait-Ms 700   # the list keeps its place when the team changes
  for ($p = 0; $p -lt 9 -and $idle -lt 2; $p++) {
    Save-Beat; $v = Look; if (-not $v) { Wait-Ms 500; continue }; $new = 0
    foreach ($r in @(Read-Box $v.W $v.E)) {
      $n = Find-Name $r.n $Names; if (-not $n -and $r.big) { $q = Get-Plain $r.big; foreach ($x in $Names) { $l = Get-Plain $x; if ($l -eq $q -or ($q.Length -gt 3 -and $l.EndsWith($q)) -or (Get-Edit $l $q) -le 2) { $n = $x; break } } }
      if (-not $n) { $n = $r.n; if (-not $n) { continue } }
      if (-not $got.Contains($n)) { $r.Remove('big'); $r.n = $n; $got[$n] = $r; $new++ }
    }
    if ($new) { $idle = 0 } else { $idle++ }
    if ($idle -lt 2) { for ($k = 0; $k -lt 3; $k++) { Press 'down'; Wait-Ms 220 }; Wait-Ms 700 }
  }
  @($got.Values)
}
function Read-Game($Job) {
  if (-not (Open-Box)) { return $null }; Say 'reading' 'Reading the box score.'; $o = @{ left = @(); right = @() }
  for ($side = 0; $side -lt 2; $side++) {
    $v = $null; for ($i = 0; $i -lt 6 -and -not $v; $i++) { $v = Look; Wait-Ms 300 }; if (-not $v) { break }
    $nick = Get-Plain (Get-Text $v.W .13 .565 .32 .60); $at = @{ left = 9; right = 9 }
    foreach ($k in 'left', 'right') { $full = Get-Plain $(if ($Job.mode -eq 'tt') { @{ left = 'Ringers'; right = 'Ballerz' }[$k] } else { $Teams[$Job.$k] }); if ($nick.Length -gt 2) { $tail = $full.Substring([math]::Max(0, $full.Length - $nick.Length)); $at[$k] = (Get-Edit $tail $nick) / $nick.Length } }
    $who = 'right'; if ($at.left -lt $at.right) { $who = 'left' }; if ($o[$who].Count) { if ($who -eq 'left') { $who = 'right' } else { $who = 'left' } }
    $names = $Job.me; if ($who -eq 'left') { $names = $Job.opp }; $o[$who] = @(Read-Side $names); if ($side -eq 0) { Press 'next'; Wait-Ms 1800 }
  }
  Press 'back'; Wait-Ms 800; $o
}
function Get-Points($rows) { $t = 0; foreach ($r in @($rows)) { $t += [int]$r.pts }; $t }
# Live readings are provisional. Only Read-Game and the final result award stats.
function Add-ScoreSample($b, [switch]$Late) {
  $last = $script:LastBoard
  $script:LastBoard = @{ home=[int]$b.home; away=[int]$b.away; ms=(Get-Ms) }
  if (-not $last -or $b.per -eq 'FINAL') { return }
  Add-Play $b $last $(if ($Late) { 0 } else { [int]($script:LastBoard.ms - $last.ms) })
}
function Get-Utc { [int64](([DateTime]::UtcNow.Ticks - 621355968000000000) / 10000) }
# Every change of the score, newest last, plus the current scoring run. The tracker over the game draws both.
# gap: how long the board was out of sight before the change. After a long one a jump of three can be a basket and a free throw.
function Add-Play($b, $last, [int]$gap = 0) {
  $dh = [int]$b.home - $last.home; $da = [int]$b.away - $last.away
  if ($dh -lt 0 -or $da -lt 0 -or $dh + $da -eq 0 -or $dh -gt 9 -or $da -gt 9) { if ($dh -lt 0 -or $da -lt 0) { $script:St.run = $null }; return }
  # A score that was there before comes back after a misread digit. It is no new basket.
  $key = "$($b.home)/$($b.away)"; if ($script:SeenShots[$key]) { return }; $script:SeenShots[$key] = $true; $first = $script:PlayNo + 1
  foreach ($side in 'home','away') {
    $n = if ($side -eq 'home') { $dh } else { $da }; if ($n -lt 1) { continue }
    $script:PlayNo++; $t = $(if ($script:NewAt) { $script:NewAt } else { Get-Utc }); $clk = "$($b.per) $($b.clk)".Trim(); $score = "$($b.home)-$($b.away)"
    $script:Book[$script:PlayNo] = @{ side=$side; pts=$n; sure=($gap -le 5500 -and -not ($dh -and $da)); what=''; who=''; t=$t; ms=(Get-Ms); clk=$clk; home=[int]$b.home; away=[int]$b.away }
    $script:St.feed = @(@($script:St.feed) + @(@{ n=$script:PlayNo; t=$t; gap=$gap; side=$side; pts=$n; clk=$clk; score=$score }) | Select-Object -Last 8)
  }
  if ($dh -and $da) { $script:St.run = $null; return }
  $side = if ($dh) { 'home' } else { 'away' }
  if ($script:St.run -and $script:St.run.side -eq $side) { $script:St.run = @{ side=$side; pts=$script:St.run.pts + $dh + $da; from=$script:St.run.from } } else { $script:St.run = @{ side=$side; pts=$dh + $da; from=$first } }
}
# ---------- the real score ----------
# NBA 2K23 puts three points on its board for a shot from behind the four-point line. St.home and St.away stay what the game shows,
# because every check compares them with the game's own pictures. What decides the game, and what everybody sees, is Get-True.
$script:Book = @{}    # every basket by number. what: four, three (not from behind the line) or unsure
$script:Fix = @{}     # baskets the owner corrected: $true is a four, $false is not
function Test-Four([int]$n) { if ($script:Mode -ne 'ct' -or -not $script:Book.ContainsKey($n)) { return $false }; if ($script:Fix.ContainsKey($n)) { return [bool]$script:Fix[$n] }; $script:Book[$n].what -eq 'four' }
function Get-Plus([int]$from = 0, [int]$to = [int]::MaxValue) { $p = @{ home=0; away=0 }; foreach ($n in @($script:Book.Keys)) { if ($n -ge $from -and $n -le $to -and (Test-Four $n)) { $p[$script:Book[$n].side]++ } }; $p }
function Get-True { $p = Get-Plus; @{ home=[int]$script:St.home + $p.home; away=[int]$script:St.away + $p.away } }
# Corrects one basket. Without a number the newest basket worth three.
function Switch-Four([int]$n = 0) {
  if ($n -lt 1) { $q = @($script:Book.Keys | Where-Object { $script:Book[$_].pts -eq 3 -or (Test-Four $_) } | Sort-Object); if (-not $q.Count) { return }; $n = $q[-1] }
  if (-not $script:Book.ContainsKey($n) -or $script:Book[$n].pts -lt 3) { return }; $script:Fix[$n] = -not (Test-Four $n); $t = Get-True; Write-Log2 "corrected by the owner: basket $n $(if ($script:Fix[$n]) { 'is a four' } else { 'is not a four' }), real score $($t.away)-$($t.home)"
}
# The last long shots may still be looked at by the second process. Nothing is decided before that.
function Test-Unjudged { if ($script:Mode -ne 'ct' -or -not (Test-Stats)) { return $false }; foreach ($n in @($script:Book.Keys)) { $p = $script:Book[$n]; if ($p.pts -in 3,4 -and -not $p.what -and -not $script:Fix.ContainsKey($n) -and (Get-Ms) - $p.ms -lt 5000) { return $true } }; $false }
function Wait-Shots { for ($i = 0; $i -lt 14 -and (Test-Unjudged); $i++) { Save-Status; Wait-Ms 350 } }
# What the launcher and the tracker get: the real score, with the game's own beside it.
function Get-Out {
  $o = [ordered]@{}; foreach ($k in $script:St.Keys) { $o[$k] = $script:St[$k] }; if ($script:Mode -ne 'ct' -or $null -eq $script:St.home -or $null -eq $script:St.away) { return $o }
  $t = Get-True; $o.home = $t.home; $o.away = $t.away; $o.board = @{ home=[int]$script:St.home; away=[int]$script:St.away }
  foreach ($side in 'players','rivals') { if (-not $script:St[$side]) { continue }; $o[$side] = @{}; foreach ($id in @($script:St[$side].Keys)) { $q = @{}; foreach ($k in @($script:St[$side][$id].Keys)) { $q[$k] = $script:St[$side][$id][$k] }; if ($null -ne $q.pts) { $q.pts = [int]$q.pts + [int]$q.fp }; $o[$side][$id] = $q } }
  if ($script:St.run) { $o.run = @{ side=$script:St.run.side; pts=[int]$script:St.run.pts + (Get-Plus ([int]$script:St.run.from))[$script:St.run.side] } }
  $o.feed = @(foreach ($f in @($script:St.feed)) { if (-not $f) { continue }; $p = Get-Plus 0 ([int]$f.n); $b = $script:Book[[int]$f.n]; $x = @{}; foreach ($k in @($f.Keys)) { $x[$k] = $f[$k] }; if ($b) { $x.score = "$($b.home + $p.home)-$($b.away + $p.away)" }; if (Test-Four $f.n) { $x.pts = [int]$f.pts + 1; $x.four = $true }; $x })
  $o.shots = @(foreach ($n in @($script:Book.Keys | Sort-Object)) { $b = $script:Book[$n]; $four = Test-Four $n; if ($b.pts -ne 3 -and -not $four) { continue }; $p = Get-Plus 0 $n; @{ n=$n; side=$b.side; points=[int]$b.pts; sure=[bool]$b.sure; four=$(if ($four) { 'four' } elseif ($b.what -eq 'four') { 'three' } else { [string]$b.what }); who=[string]$b.who; clock=$b.clk; score="$($b.home + $p.home)-$($b.away + $p.away)"; h=$b.home; a=$b.away } })
  $o
}

# My players are in St.players, the other team's in St.rivals, both by the id of their card.
function Update-LivePlayer($name,$values,$id='',[switch]$Foe) {
  $plain = Get-Plain $name
  if ($plain.Length -lt 4) { return }
  if (-not $id) { $id = $script:PlayerKeys[$plain] }
  if (-not $id -and -not $script:HomeKeys.ContainsKey($plain)) { $id = Get-FoeId $plain; $Foe = [bool]$id }
  if (-not $id) { return }
  $list = $(if ($Foe) { $script:St.rivals } else { $script:St.players }); $most = $(if ($Foe) { $script:St.away } else { $script:St.home }); $look = $(if ($Foe) { "o:$id" } else { "$id" })
  if (-not $script:Samples[$look]) { $script:Samples[$look] = @{} }
  foreach ($key in 'pts','reb','ast','stl','blk','tp') {
    $v = [string]$values[$key]
    if ($key -eq 'tp') { $v = ($v -split '[-/]')[0] }
    if ($v -notmatch '^\d{1,2}$' -or ($key -ne 'pts' -and [int]$v -gt 40)) { continue }
    if ($key -eq 'pts' -and $null -ne $most -and [int]$v -gt $most) { continue }
    $prior = $script:Samples[$look][$key]
    $script:Samples[$look][$key] = [int]$v
    if ($null -eq $prior -or $prior -ne [int]$v) { continue }
    if (-not $list[$id]) { $list[$id] = @{ name=$(if ($Foe) { $script:FoeNames[$id] } else { $script:PlayerNames[$id] }) } }
    # The game's own count of threes holds the four-point shots as well.
    if ($key -eq 'tp') { $list[$id].tpBox = [int]$v; continue }
    $list[$id][$key] = [int]$v
  }
}
function Get-FoeId([string]$plain) { $q = @($script:FoeKeys[$plain] | Where-Object { $_ }); if ($q.Count -eq 1) { $q[0] } else { '' } }

function Read-LiveBanner($bmp) {
  # Only accept a single unambiguous player with explicitly labeled totals.
  $p = [Win]::Part($bmp,.62,0,1,.20,2)
  try {
    $words = @(Read-Words $p 0 0 1 1)
    $text = ($words.t -join ' ').ToUpperInvariant()
    if ($text -notmatch '\b(PTS|REB|AST|BLK|STL)\b') { return }
    $plain = Get-Plain $text
    $names = @($script:PlayerKeys.Keys | Where-Object { $script:PlayerKeys[$_] -and $plain.Contains($_) })
    if (-not $names.Count -or @($names | ForEach-Object { $script:PlayerKeys[$_] } | Select-Object -Unique).Count -ne 1) { return }
    $values = @{}
    $pairs = [regex]::Matches($text,'\b(\d{1,2})\s+(PTS|REB|AST|BLK|STL)\b')
    if ($pairs.Count -ge 2) {
      foreach ($pair in $pairs) { $values[$pair.Groups[2].Value] = $pair.Groups[1].Value }
    } else {
      foreach ($label in $words) {
        if ($label.t -notmatch '^(PTS|REB|AST|BLK|STL)$') { continue }
        $below = @($words | Where-Object { $_.t -match '^\d{1,2}$' -and $_.y -gt $label.y -and $_.y - $label.y -lt .3 -and [Math]::Abs($_.x-$label.x) -lt .05 })
        if ($below.Count -eq 1) { $values[$label.t] = $below[0].t }
      }
    }
    if ($values.Count -ge 2) { Update-LivePlayer $names[0] $values }
  } finally { $p.Dispose() }
}

# After a basket the game shows a strip in the lower middle: "K. THOMPSON 8 3/4" over "WARRIORS 6 2/3".
# The first number is points, the fraction is field goals. Only names from my own lineup count.
function Read-ScoreStrip($W) {
  $k = @($W | Where-Object { $_.x -gt .34 -and $_.x -lt .66 -and $_.y -gt .82 -and $_.y -lt .94 } | Sort-Object { $_.y }); if ($k.Count -lt 2) { return }
  $rows = @(); foreach ($q in $k) { if ($rows.Count -and [math]::Abs($rows[-1].y - $q.y) -lt .014) { $rows[-1].w += $q } else { $rows += @{ y = $q.y; w = @($q) } } }
  foreach ($r in $rows) {
    # The team's logo in front of the name is read as a stray sign or two ("_3 K. THOMPSON 8 3/4").
    $l = (($r.w | Sort-Object { $_.x } | ForEach-Object { $_.t }) -join ' ').ToUpperInvariant().Trim() -replace '^(?:[^A-Z ]\S{0,2} |\S{1,2} (?=[A-Z]\.? ?[A-Z]{2}))+', ''
    if ($l -notmatch "([A-Z][A-Z .'\-]{3,}?)\s+([0-9OQIL|SBZ]{1,2})\s+([0-9OQIL|SBZ]{1,2})\s*[/1I|]\s*([0-9OQIL|SBZ]{1,2})$") { continue }
    $who = Get-Plain $Matches[1]; $pts = Get-Fix $Matches[2]; $m = Get-Fix $Matches[3]; $n = Get-Fix $Matches[4]
    if (-not $pts -or -not $m -or -not $n -or [int]$m -gt [int]$n -or [int]$pts -gt [int]$m * 4 + 40) { continue }
    $id = Find-Scorer $who; $foe = $false; if (-not $id) { $id = Find-FoeScorer $who; $foe = [bool]$id }; if (-not $id) { continue }
    Update-LivePlayer $who @{ pts=[string][int]$pts } $id -Foe:$foe; $q = $(if ($foe) { $script:St.rivals[$id] } else { $script:St.players[$id] })
    if ($q -and $q.pts -eq [int]$pts) { $q.fg = "$([int]$m)/$([int]$n)"; if (-not $foe) { $script:St.hot = $id }; return @{ id=$id; pts=[int]$pts; side=$(if ($foe) { 'away' } else { 'home' }) } }
    return
  }
}
# A name both teams have (each side can own a Curry) belongs to my player when my side scored last.
function Find-Scorer([string]$who) {
  $id = $script:PlayerKeys[$who]; if ($id) { return $id }
  if ($null -eq $id) { $near = @($script:PlayerKeys.Keys | Where-Object { $_.Length -ge 6 -and (Get-Edit $_ $who) -le 1 } | Select-Object -First 2); if ($near.Count -ne 1) { return '' }; $who = $near[0]; $id = $script:PlayerKeys[$who]; if ($id) { return $id } }
  $home1 = @($script:HomeKeys[$who]); $last = @($script:Plays)[-1]; if ($home1.Count -eq 1 -and $home1[0] -and $last -and $last.side -eq 'home') { return $home1[0] }
  ''
}

# The same for the other team. A name my team has as well is theirs only when they scored last.
function Find-FoeScorer([string]$who) {
  $id = Get-FoeId $who; if (-not $id) { $near = @($script:FoeKeys.Keys | Where-Object { $_.Length -ge 6 -and (Get-Edit $_ $who) -le 1 } | Select-Object -First 2); if ($near.Count -ne 1) { return '' }; $who = $near[0]; $id = Get-FoeId $who }
  if ($id -and $script:HomeKeys.ContainsKey($who)) { $last = @($script:Plays)[-1]; if (-not $last -or $last.side -ne 'away') { return '' } }; $id
}

function Start-LiveRead($Job) {
  $script:St.rivals = @{}; $script:FoeKeys = @{}; $script:FoeNames = @{}
  foreach ($x in @($Job.foes)) { if (-not $x -or -not $x.id) { continue }; $script:FoeNames[[string]$x.id] = [string]$x.n; foreach ($n in $x.n,(Get-Swap $x.n)) { foreach ($a in $n,($n -replace '^(\S)\S*\s+', '$1 ')) { $k = Get-Plain $a; if (-not $script:FoeKeys.ContainsKey($k)) { $script:FoeKeys[$k] = @([string]$x.id) } elseif ([string]$x.id -notin $script:FoeKeys[$k]) { $script:FoeKeys[$k] += [string]$x.id } } } }
  $script:St.players = @{}; $script:St.feed = @(); $script:St.run = $null; $script:PlayNo = 0
  $script:LastBoard = $null; $script:SeenShots = @{}; $script:Samples = @{}
  $script:Book = @{}; $script:Fix = @{}; $script:PlayerKeys = @{}; $script:PlayerNames = @{}; $script:HomeKeys = @{}; $script:Plays = @(); $script:NewKey = ''; $script:NewAt = 0; $script:StatsStamp = ''
  $script:St.fours = @(); $script:St.team = @{}; $script:St.foe = @{}
  # A fresh reader for a game that is already running gets the long shots its predecessor knew.
  foreach ($x in @($Job.shots)) { if (-not $x -or -not $x.n) { continue }; $script:Book[[int]$x.n] = @{ side=[string]$x.side; pts=[int]$x.points; sure=[bool]$x.sure; what=$(if ($x.four) { [string]$x.four } else { 'unsure' }); who=[string]$x.who; t=0; ms=-99999; clk=[string]$x.clock; home=[int]$x.h; away=[int]$x.a }; $script:SeenShots["$($x.h)/$($x.a)"] = $true; $script:PlayNo = [math]::Max($script:PlayNo, [int]$x.n) }
  if ($Job.plays -as [int]) { $script:PlayNo = [math]::Max($script:PlayNo, [int]$Job.plays) }
  foreach ($entry in @($Job.lineup) + @($Job.opp | ForEach-Object { @{ n=$_; id='' } })) {
    if (-not $entry.n) { continue }
    $id = [string]$entry.id
    if ($id) { $script:PlayerNames[$id] = $entry.n }
    foreach ($n in $entry.n,(Get-Swap $entry.n)) {
      $short = $n -replace '^(\S)\S*\s+', '$1 '
      foreach ($aliasName in $n,$short) {
        $key = Get-Plain $aliasName
        if ($id) { if (-not $script:HomeKeys.ContainsKey($key)) { $script:HomeKeys[$key] = @($id) } elseif ($id -notin $script:HomeKeys[$key]) { $script:HomeKeys[$key] += $id } }
        if ($script:PlayerKeys.ContainsKey($key) -and $script:PlayerKeys[$key] -ne $id) { $script:PlayerKeys[$key] = '' }
        else { $script:PlayerKeys[$key] = $id }
      }
    }
  }
}

# The second process (app\live-stats.ps1) reads players and shots. This adds its findings to the status, always the higher number.
function Join-Stats($o) {
  if (-not $o -or $o.id -ne $script:St.id -or $null -eq $script:St.players) { return }
  foreach ($p in @($o.plays)) { if (-not $p -or -not $script:Book.ContainsKey([int]$p.n)) { continue }; $b = $script:Book[[int]$p.n]; if ($p.who) { $b.who = [string]$p.who }; if ($p.what -and $b.what -ne [string]$p.what) { $b.what = [string]$p.what; if ($b.what -eq 'four') { $t = Get-True; Write-Log2 "four-pointer: basket $($p.n) at $($b.clk), board $($script:St.away)-$($script:St.home), real score $($t.away)-$($t.home)" } } }
  foreach ($side in 'players','rivals') { if (-not $o.$side) { continue }; $list = $script:St[$side]; foreach ($q in $o.$side.PSObject.Properties) { $id = $q.Name; if (-not $list[$id]) { $list[$id] = @{ name = $q.Value.name } }; $have = $list[$id]
    foreach ($k in 'pts','reb','ast','stl','blk') { $v = $q.Value.$k; if ($null -ne $v -and ($null -eq $have[$k] -or [int]$v -gt [int]$have[$k])) { $have[$k] = [int]$v } }; if ($q.Value.fg) { $have.fg = $q.Value.fg } } }
  if ($o.hot) { $script:St.hot = $o.hot }
  $script:StatsSrc = $o.src
}
# Team totals. Every long shot is either a three or a four, never both. The game's box score counts fours as threes, so they come off there.
function Update-Team {
  if ($null -eq $script:St.players) { return }; $script:St.team = Get-SideTotals 'home' $script:St.players $script:PlayerNames; $script:St.foe = Get-SideTotals 'away' $script:St.rivals $script:FoeNames
  $script:St.fours = @(foreach ($n in @($script:Book.Keys | Sort-Object)) { if (Test-Four $n) { $b = $script:Book[$n]; $names = $(if ($b.side -eq 'home') { $script:PlayerNames } else { $script:FoeNames }); @{ n = $n; side = $b.side; who = [string]$b.who; name = [string]$names[[string]$b.who] } } })
}
function Get-SideTotals([string]$side, $list, $names) {
  $t = [ordered]@{ tp = 0; fp = 0; reb = 0; ast = 0; stl = 0; blk = 0 }; $three = @{}; $four = @{}; $pt = 0; $pf = 0
  foreach ($n in @($script:Book.Keys)) { $b = $script:Book[$n]; if ($b.side -ne $side) { continue }; if (Test-Four $n) { $t.fp++; if ($b.who) { $four[$b.who] = 1 + [int]$four[$b.who] } } elseif ($b.pts -eq 3 -and $b.sure -and $script:Mode -ne 'tt') { $t.tp++; if ($b.who) { $three[$b.who] = 1 + [int]$three[$b.who] } } }
  foreach ($id in @($three.Keys) + @($four.Keys)) { if (-not $list[$id]) { $list[$id] = @{ name = $names[$id] } } }
  foreach ($id in @($list.Keys)) { $p = $list[$id]; $p.fp = [int]$four[$id]; $p.tp = [math]::Max([int]$three[$id], [int]$p.box3 - $p.fp); foreach ($k in 'reb','ast','stl','blk') { $t[$k] += [int]$p[$k] }; $pt += $p.tp; $pf += $p.fp }
  # Fours nobody could be named for are still among the threes of somebody's box score line.
  $t.tp = [math]::Max($t.tp, $pt - ($t.fp - $pf)); $t
}

# Reuse the full-screen OCR already taken when the score bug disappears.
# The pause menu contains "Instant Replay" even during normal play.
function Get-CardCue($words,$screen,$names) {
  if (-not $names -or $screen -in 'pause','box','final','main','teams','playnow','settings','ask') { return }
  # Ignore our own header and player labels, including on systems that
  # capture transparent windows. Keep the replay toolbar at the bottom.
  $visible = @($words | Where-Object { $_.y -ge .72 -or
      ($_.y -gt .078 -and $_.x -gt .17 -and $_.x -lt .83) })
  $all = Get-Text $visible 0 0 1 1
  $foot = Get-Text $visible 0 .74 1 1
  if ($all -match '\b(STARTING (FIVE|LINE[ -]?UPS?)|TEAM LINE[ -]?UPS?)\b') { return @{ kind='lineup' } }
  $tools = @('ZOOM','ROTATE|ORBIT','CAMERA','REWIND|FAST FORWARD|PLAY.?PAUSE|SCRUB','HIDE (UI|CONTROLS|PANEL)|KEYFRAME|DEPTH OF FIELD') |
    Where-Object { $foot -match $_ }
  if (@($tools).Count -lt 2 -and ($all -notmatch '\b(REPLAY|HIGHLIGHTS?|PLAY OF THE GAME)\b' -or
      $all -match 'GAME ?PLAN|GAME ?STATS|TIMEOUT|QUIT|REPLAY (FREQUENCY|LENGTH)')) { return }
  $cue = @{kind='replay'}
  # Never credit a replay to a player by surname, score change or team order.
  $plain = Get-Plain ($all.Normalize([Text.NormalizationForm]::FormD))
  $hits = @()
  for ($side=0;$side -lt 2;$side++) {
    for ($i=0;$i -lt $names[$side].Count;$i++) {
      $key=Get-Plain (([string]$names[$side][$i]).Normalize([Text.NormalizationForm]::FormD))
      if ($key.Length -ge 5 -and $plain.Contains($key)) { $hits += @{side=$side;slot=$i} }
    }
  }
  if ($hits.Count -eq 1) { $cue.side=$hits[0].side; $cue.slot=$hits[0].slot }
  return $cue
}
function Update-CardCue($cue) {
  if (-not $cue -and -not $script:St.cue) { return }
  if ($cue) { $cue.at=[DateTimeOffset]::UtcNow.ToUnixTimeSeconds() }
  $script:St.cue=$cue
  Save-Status
}

# Follows the score until the final buzzer, then reads the box score. Pausing or leaving the window does not disturb it.
function Watch-Match($Job) {
  Start-LiveRead $Job; Start-StatsReader; if ($Job.mode -eq 'ct') { Reset-Clutch $Job }
  $miss = 0; $prev = ''; $gone = 0; $endSeen = 0
  while ($true) {
    if (Test-Stop) { return 'stopped' }; if (-not (Test-Game)) { return 'closed' }
    $b = Look-Bug $Job.mode
    if ($b -and "$($b.away)-$($b.home)" -ne $script:NewKey) { $script:NewKey = "$($b.away)-$($b.home)"; $script:NewAt = Get-Utc }
    if (-not $b -or "$($b.away)-$($b.home)" -ne $prev) { Save-Beat }
    if ($b) { Update-CardCue $null; $miss = 0; $gone = 0; $k = "$($b.away)-$($b.home)"; if ($k -eq $prev) { if ($b.per -ne $script:SeenPer) { $script:SeenPer = $b.per; Write-Log2 "board $k $($b.per) $($b.clk)" }; Add-ScoreSample $b; if ($b.per -eq 'FINAL' -and $b.away -ne $b.home) { $script:Over = $true; Set-Score $b 'board' } else { Set-Score $b }; $say = ''
      if ($Job.mode -eq 'ct' -and -not $script:Over) { $c = Step-Clutch $b; if ($c -eq 'sudden') { $say = 'Sudden death. The next bucket wins.' } elseif ($c -eq 'buzzer') { $say = 'Time is up.' } elseif ($c -eq 'over') { if (Close-Clutch) { return 'clutch' }; $prev = ''; continue } }
      if ($Job.mode -eq 'tt' -and [math]::Max($b.away, $b.home) -ge 21 -and $b.away -ne $b.home) { $script:Over = $true; Set-Score $b 'board' }
      Say 'playing' $say }; $prev = $k; Wait-Ms 520; continue }
    if ($Job.mode -eq 'ct' -and -not $script:Over -and (Test-Horn)) {
      # The horn went while the board was already gone. A level score needs no check: the board of the next quarter opens sudden death.
      Wait-Shots; $now = Get-True
      if ($now.away -eq $now.home) { if ($script:St.ct.phase -ne 'sudden' -and (Test-Playing)) { $script:St.ct.phase = 'sudden'; Say 'playing' 'Level at the horn. The next bucket wins.' } }
      elseif (Test-Playing) { if (Close-Clutch) { return 'clutch' } }
    }
    $prev = ''; $miss++; if ($miss -eq 9) { Save-Picture 'board' }; if ($miss % 2) { Wait-Ms 480; continue }
    $v = Look; if (-not $v) { Write-Seen 'window not in front'; Wait-Ms 2000; continue }; $s = Find-Screen $v.W; Write-Seen "screen $s"
    if ($Job.cardNames) { Update-CardCue (Get-CardCue $v.W $s $Job.cardNames) }
    if ($s -eq 'box') {
      if ($script:Over -or $Job.read) { $script:Over = $true; return 'final' }
      foreach ($row in @(Read-Box $v.W $v.E)) { Update-LivePlayer $row.n $row }; foreach ($p in @($script:St.players.Values) + @($script:St.rivals.Values)) { if ($null -ne $p.tpBox) { $p.box3 = $p.tpBox } }
      Say 'playing' 'Reading visible player totals. Resume play whenever ready.'
      Wait-Ms 500; continue
    }
    if ($s -in 'main', 'playnow', 'teams') { $gone++; if ($gone -ge 2) { return 'left' }; Wait-Ms 1500; continue }; $gone = 0
    if ($s -in 'pause', 'final') {
      $h = Read-Head $v.W $v.E; if ($Job.mode -eq 'tt') { $h = @{ away = ''; home = ''; q = ''; qn = ''; t = '' } }   # Blacktop menus show no score
      Write-Seen "menu away=$($h.away) home=$($h.home) quarter=$($h.q)/$($h.qn) clock=$($h.t) items=$(Get-Text $v.W 0 .245 1 .295)"; if ($h.away -match '^\d+$' -and $h.home -match '^\d+$') { Set-Score @{ away = [int]$h.away; home = [int]$h.home; per = ''; clk = '' } }
      if (Test-Final $v.W $h) { $script:Over = $true; $endSeen++; if ($h.away -match '^\d+$' -and $h.home -match '^\d+$') { Set-Score @{ away = [int]$h.away; home = [int]$h.home } 'head' }; if ($endSeen -ge 2) { return 'final' }; Wait-Ms 1200; continue }
    }
    $endSeen = 0; if ($script:St.cue) { Wait-Ms 450 } else { Wait-Ms 1500 }
  }
}
# The game is in front and shows no menu of its own.
function Test-Playing { $v = Look; $v -and (Find-Screen $v.W) -in 'other', 'notice' }
# The menu that opens by itself after the buzzer: no more clock, a decided score.
function Test-Final($W, $h) {
  if ($h.away -and "$($h.away)" -eq "$($h.home)") { return $false }; $all = Get-Text $W 0 0 1 1; if ($all -match '\bFINAL\b|SCORE ?SUMMARY') { return $true }
  $q = 0; if ("$($h.q) $($h.qn)" -match '([1-9])') { $q = [int]$Matches[1] }; if ($h.q -match 'OT') { $q = 5 }; $t = Get-Fix "$($h.t)"; if ($q -ge 4 -and $t -match '^0+$') { return $true }
  # After a finished game the menu holds only Quit and Game Stats. During a game there is always more to the right.
  ((Get-Text $W .345 .245 .445 .288) -match 'STATS' -and (Get-Text $W .24 .262 .33 .295) -match 'QUIT' -and -not (Get-Text $W .455 .262 1 .292))
}

# ---------- Triple Threat: Play Now, Blacktop, three on three. All six players stand on the first team of the list. ----------
$BtRow0 = .136; $BtStep = .0375
function Find-Blacktop($W, $E) {
  $all = Get-Text $W 0 0 1 1
  if ($all -match 'ONE ?VS|FIVE ?VS|VS ?THREE') { return 'btmenu' }
  if ($all -match 'COURT ?SIZE|GAME ?COND') { return 'btrules' }
  if ($all -match 'RINGERS' -and $all -match 'BALLERZ' -and $all -match 'ADVANCE|ROSTER') { return 'btsides' }
  if ((Get-Text $W .02 .07 .10 .13) -match 'OVR|0VR' -and (Get-Text $W .02 .02 .2 .13).Length -gt 5) { return 'btpick' }
  $foot = Get-Text $W 0 .85 .4 1
  if ($foot -match 'REMOVE' -and $foot -match 'START') { return 'btstart' }
  if ($foot -match 'ADVANCE') { return 'btadv' }
  ''
}
# The chosen tile has a light plate. Returns its place from the left, or -1.
function Get-Tile($E, $xs, $w, $y0, $y1) { $b = -1; $bv = .45; for ($i = 0; $i -lt $xs.Count; $i++) { $v = $E.Bright($xs[$i], $y0, $xs[$i] + $w, $y1, 185); if ($v -gt $bv) { $bv = $v; $b = $i } }; $b }
function Get-BtRows($W, $E) {
  for ($i = 0; $i -lt 14; $i++) {
    $y = $BtRow0 + $i * $BtStep; $n = (@($W | Where-Object { $_.x -gt .056 -and $_.x -lt .186 -and [math]::Abs($_.y - $y) -lt .015 } | Sort-Object { $_.x } | ForEach-Object { $_.t }) -join ' ')
    @{ i = $i; n = $n; on = ($E.Bright(.150, $y - .010, .180, $y + .010, 200) -gt .6); free = ($E.Bright(.034, $y - .012, .053, $y + .012, 190) -gt .12) }
  }
}
function Find-Row([string]$Name, $Rows) { foreach ($try in $Name, (Get-Swap $Name)) { $q = Get-Plain $try; $b = $null; $bd = .34; foreach ($r in $Rows) { if (-not $r.n) { continue }; $a = Get-Plain $r.n; $d = (Get-Edit $q $a) / [math]::Max(1, [math]::Max($q.Length, $a.Length)); if ($d -lt $bd) { $bd = $d; $b = $r } }; if ($b) { return $b } } }
$script:Stuck = ''; $script:Placed = 0
function Set-Trios($Job) {
  $order = @(0..2 | ForEach-Object { $Job.opp[$_]; $Job.me[$_] }); $script:Placed = 0
  foreach ($name in $order) {
    $done = $false; $lost = 0; $miss = 0; $script:Stuck = $name
    for ($n = 0; $n -lt 34 -and -not $done; $n++) {
      if (Test-Stop) { return 'stopped' }; if (-not (Test-Game)) { return 'closed' }
      $v = Look; if (-not $v) { Wait-Ms 500; continue }; $s = Find-Blacktop $v.W $v.E
      if ($s -in 'btstart', 'btadv') { return 'ok' }   # all six are standing, whoever picked them
      if ($s -ne 'btpick') { $lost++; if ($lost -gt 8) { return 'lost' }; Wait-Ms 700; continue }
      $tm = Find-Team (Get-Text $v.W .03 .015 .145 .095); if ($tm -ge 0 -and $tm -ne $Job.left) { $d = ($Job.left - $tm + 30) % 30; $k = 'next'; if ($d -gt 15) { $d = 30 - $d; $k = 'prev' }; for ($i = 0; $i -lt $d; $i++) { Press $k; Wait-Ms 320 }; Wait-Ms 900; continue }
      $rows = @(Get-BtRows $v.W $v.E); $r = Find-Row $name $rows; $on = $rows | Where-Object { $_.on } | Select-Object -First 1
      if (-not $r) {
        $miss++; if ($miss -lt 4) { Wait-Ms 600; continue }
        # The six chosen cards lead the list. The only free one among them that fits nobody else must be this player.
        $rest = @($order | Select-Object -Skip ($script:Placed + 1) | ForEach-Object { $q = Find-Row $_ $rows; if ($q) { $q.i } }); $open = @($rows[0..5] | Where-Object { $_.free -and $_.i -notin $rest }); Write-Seen "no row for $name, rows: $(@($rows | ForEach-Object { $_.n }) -join ' | ')"
        if ($open.Count -eq 1) { $r = $open[0] } elseif ($miss -gt 8) { Save-Picture 'pick'; return 'roster' } else { Wait-Ms 600; continue }
      }
      if (-not $r.free) { $done = $true; break }   # already standing on the court
      if (-not $on) { Press 'down'; Wait-Ms 700; continue }
      if ($on.i -eq $r.i) { $at = $r.i; Press 'go'; Wait-Ms 2600; $v = Look; if ($v) { $s = Find-Blacktop $v.W $v.E; if ($s -in 'btstart', 'btadv') { $done = $true } elseif ($s -eq 'btpick') { $q = @(Get-BtRows $v.W $v.E)[$at]; if (-not $q.free) { $done = $true } } }; continue }
      $k = 'down'; $d = $r.i - $on.i; if ($d -lt 0) { $d = -$d; $k = 'up' }; for ($i = 0; $i -lt $d; $i++) { Press $k; Wait-Ms 330 }; Wait-Ms 900
    }
    if (-not $done) { Save-Picture 'pick'; return 'lost' }; $script:Placed++
  }
  'ok'
}
# When a step in the menus fails, the owner finishes it by hand and the launcher goes on watching the game.
function Wait-Owner($Job, [string]$msg) {
  $t0 = Get-Ms; while ((Get-Ms) - $t0 -lt 1200000) {
    if (Test-Stop) { return 'stopped' }; if (-not (Test-Game)) { return 'closed' }; Say 'you' $msg; Save-Beat
    if (Look-Bug $Job.mode) { return 'ingame' }; $v = Look; if ($v) { $s = ''; if ($Job.mode -eq 'tt') { $s = Find-Blacktop $v.W $v.E }; if (-not $s -and (Find-Screen $v.W) -in 'pause', 'box', 'final') { return 'ingame' } }; Wait-Ms 2500
  }; 'lost'
}
function Open-Blacktop($Job) {
  $down = 0; $t0 = Get-Ms; $same = 0; $last = ''; $picked = $false; $other = 0; $tries = 0
  while ((Get-Ms) - $t0 -lt 480000) {
    if (Test-Stop) { return 'stopped' }; if (-not (Test-Game)) { return 'closed' }
    $v = Look; if (-not $v) { if ($picked -and $same -gt 400) { return 'lost' }; Say 'boot' 'Waiting for the NBA 2K23 window.'; Wait-Ms 1000; continue }
    $s = Find-Blacktop $v.W $v.E; if (-not $s) { $s = Find-Screen $v.W }; if ($s -eq $last) { $same++ } else { $same = 0; $last = $s }
    if (Step-Settings $Job $s $v) { continue }
    switch ($s) {
      'main' { Say 'menu' 'Opening Play Now.'; if ((Get-Text $v.W .05 .14 .36 .215) -match 'EXHIBITION|BLACKTOP|TUTORIAL') { Press 'go'; Wait-Ms 3000 } elseif ($down -lt 24) { Press 'down'; $down++; Wait-Ms 700 } else { return 'lost' } }
      'playnow' { Say 'menu' 'Opening Blacktop.'; $k = Get-Tile $v.E @(.085, .235, .387, .540) .125 .28 .32; if ($k -eq 3) { Press 'go'; Wait-Ms 3200 } elseif ($same -gt 20) { return 'lost' } else { Press 'right'; Wait-Ms 900 } }
      'btmenu' { Say 'menu' 'Choosing three on three.'; $k = Get-Tile $v.E @(.095, .270, .435, .625, .785) .145 .722 .748; if ($k -eq 2) { Press 'go'; Wait-Ms 3000 } elseif ($same -gt 20) { return 'lost' } elseif ($k -gt 2) { Press 'left'; Wait-Ms 900 } else { Press 'right'; Wait-Ms 900 } }
      'btsides' { Say 'teams' 'Taking the Ballerz, on the right.'; $p = @($v.W | Where-Object { $_.t -match 'PLAYER|PLAYE' -and $_.y -gt .2 -and $_.y -lt .8 })[0]; if ($p -and $p.x -gt .62) { Press 'start'; Wait-Ms 2600 } elseif ($same -gt 14) { return 'lost' } else { Press 'right'; Wait-Ms 1100 } }
      'btrules' {
        Say 'teams' 'First to 21.'; $n = 0; if ((Get-Text $v.W .58 .625 .70 .675) -match '(\d{1,2})') { $n = [int]$Matches[1] }
        if ($n -eq 21 -or $tries -gt 45 -or $n -eq 0 -and $same -gt 5) { Press 'start'; Wait-Ms 4000 }
        elseif ($v.E.Bright(.30, .63, .50, .67, 200) -lt .5) { Press 'down'; Wait-Ms 700 }
        elseif ($n -gt 0) { $tries++; $k = 'right'; $d = 21 - $n; if ($d -lt 0) { $k = 'left'; $d = -$d }; for ($i = 0; $i -lt $d; $i++) { Press $k; Wait-Ms 260 }; Wait-Ms 700 } else { Wait-Ms 800 }
      }
      'btpick' { Say 'teams' 'Picking both trios.'; $r = Set-Trios $Job; if ($r -ne 'ok') { return $r }; $picked = $true; Wait-Ms 1500 }
      'btstart' { $picked = $true; Say 'teams' 'Both trios are set.'; Press 'start'; Wait-Ms 3500 }
      'btadv' { if ($picked) { Say 'loading' 'Starting the game.'; Press 'start'; Wait-Ms 5000; $v = Look; if (-not $v -or (Find-Blacktop $v.W $v.E) -ne 'btadv') { return 'ok' } } else { Wait-Ms 900 } }
      'teams' { Press 'back'; Wait-Ms 2500 }
      'legal' { Say 'you' 'NBA 2K23 is showing a notice only you can answer. I carry on afterwards.'; Wait-Ms 2500 }
      'ask' { Say 'you' 'NBA 2K23 is asking a question. Answer it and I carry on.'; Wait-Ms 2500 }
      'pause' { return 'ingame' }
      'box' { return 'ingame' }
      'title' { Press 'go'; Wait-Ms 2500 }
      'notice' { if ($same -ge 2) { Press 'go'; $same = 0; Wait-Ms 2500 } else { Wait-Ms 900 } }
      default { $other++; Say 'boot' 'NBA 2K23 is starting.'; if ($other % 5 -eq 0) { Save-Picture 'start' }; if ($same -ge 4 -and (Get-Plain (Get-Text $v.W 0 0 1 1)).Length -lt 60) { Press 'go'; $same = 0 }; Wait-Ms 1200 }
    }
  }
  'lost'
}
# The Blacktop board: "Ringers 02 | shot clock | 00 Ballerz". The user is always the Ballerz.
function Read-BtBug($W) {
  if ((Get-Text $W .70 .78 .98 .87) -notmatch 'RINGER|BALLER') { return $null }
  $a = Get-Fix (Get-Text $W .722 .855 .792 .94); $h = Get-Fix (Get-Text $W .836 .855 .905 .94)
  if ($a -match '^\d{1,2}$' -and $h -match '^\d{1,2}$') { @{ away = [int]$a; home = [int]$h; per = ''; clk = '' } } else { $null }
}

# ---------- Clutch Time: five minutes of play, then the first bucket if it is level ----------
$CtPlay = 300      # seconds of play
$CtSettle = 2600   # a shot in the air at the horn still counts, so the score has to rest this long at 0.0
function Reset-Clutch($Job) {
  $len = 300; if ($Job.qlen -as [int]) { $len = [int]$Job.qlen * 60 }
  $script:Ct = @{ len = $len; over = 0; last = -1; lastMs = 0; zero = 0; key = ''; keyMs = 0; sd = $false; base = $null; hold = $null; tries = 0; checked = -1; sdKey = '' }
  $script:St.ct = [ordered]@{ phase = 'play'; left = $CtPlay; sd = $false }
  if ($Job.sd) { $script:Ct.sd = $true; $script:St.ct.phase = 'sudden'; $script:St.ct.left = 0; $script:St.ct.sd = $true }
}
function Get-Secs([string]$c) { if ($c -match '^(\d{1,2}):(\d\d)$' -and [int]$Matches[2] -lt 60) { [int]$Matches[1] * 60 + [int]$Matches[2] } elseif ($c -match '^(\d{1,2})[.,](\d)$') { [int]$Matches[1] + [int]$Matches[2] / 10 } else { -1 } }
function Get-Quarter([string]$p) { if ($p -match '^([1-4])') { [int]$Matches[1] } elseif ($p -match 'HALF') { 3 } elseif ($p -match 'OT|FINAL') { 5 } else { 0 } }
# Seconds of play left before the horn that ends Clutch Time, or -1 when the board does not say.
function Get-ClutchLeft([int]$q, [double]$s) { if (-not $q) { return -1 }; if ($s -lt 0) { if (($q - 1) * $script:Ct.len -ge $CtPlay) { return 0 }; return -1 }; [math]::Max(0, $CtPlay - (($q - 1) * $script:Ct.len + [math]::Max(0, $script:Ct.len - $s))) }
function Set-Sudden { $script:Ct.sd = $true; $script:Ct.sdKey = "$($script:St.away)-$($script:St.home)"; $script:St.ct.phase = 'sudden'; $script:St.ct.left = 0; $script:St.ct.sd = $true; 'sudden' }
# One reading of the board. Returns 'on', 'buzzer' (time is up, the last shot may still drop), 'sudden' or 'over'.
function Step-Clutch($b) {
  $c = $script:Ct; $now = Get-Ms; $q = Get-Quarter $b.per; $s = Get-Secs $b.clk; $k = "$($b.away)-$($b.home)"; $p = Get-Plus; $ta = [int]$b.away + $p.away; $th = [int]$b.home + $p.home   # ta, th: the real score
  if ($k -ne $c.key) { $c.key = $k; $c.keyMs = $now }
  if ($c.sd) {
    # The level score that opened sudden death. After a restart of this reader the first level board sets it.
    if ($ta -eq $th) { $c.base = $th; return 'sudden' }
    if ($null -ne $c.base -and ($th -lt $c.base -or $ta -lt $c.base)) { return 'sudden' }
    # Nobody scored since the horn, but the last shot turned out to be a four or was corrected: it was decided at the horn.
    if ($c.sdKey -eq $k) { $c.sd = $false; $script:St.ct.sd = $false }
    return 'over'
  }
  # The owner's own quarter length is only believed when several clocks in a row are above the one this launcher asked for.
  if ($q -eq 1 -and $s -gt $c.len -and $s -le 720) { $c.over++; if ($c.over -ge 4) { $c.len = [int][math]::Ceiling($s / 60) * 60 }; return 'on' } elseif ($s -ge 0) { $c.over = 0 }
  $left = Get-ClutchLeft $q $s; if ($left -lt 0) { return 'on' }
  # A clock that jumps ahead by more than the time that really passed was misread.
  if ($c.last -ge 0 -and $left -lt $c.last - 8 - ($now - $c.lastMs) / 1000 * 1.5 -and $c.tries -lt 3) { $c.tries++; return 'on' }; $c.tries = 0
  $c.last = $left; $c.lastMs = $now; $script:St.ct.left = [int][math]::Ceiling($left)
  if ($left -gt 0) { $c.zero = 0; $script:St.ct.phase = $(if ($left -le 60) { 'crunch' } else { 'play' }); return 'on' }
  if (-not $c.zero) { $c.zero = $now }
  # The next quarter is on the board: nothing is in the air any more.
  $late = $q -gt 1 -and $s -ge 0 -and $s -lt $c.len
  if (-not $late -and ($now - $c.zero -lt $CtSettle -or $now - $c.keyMs -lt $CtSettle)) { $script:St.ct.phase = 'buzzer'; return 'buzzer' }
  if (Test-Unjudged) { $script:St.ct.phase = 'buzzer'; return 'buzzer' }
  if ($ta -ne $th) { return 'over' }
  Set-Sudden
}
# The board is gone. It goes away for good at the horn, so with next to nothing left on the last clock the quarter is over.
function Test-Horn { $c = $script:Ct; if (-not $c -or $c.sd -or $c.last -lt 0 -or $c.checked -eq $c.last) { return $false }; $gone = ((Get-Ms) - $c.lastMs) / 1000; $c.last -le 2 -and $gone -ge 3 + $c.last }
# Pauses the game and compares with the menu header, which always shows score, quarter and time. Returns 'over', 'level' or 'early'.
function Confirm-Clutch {
  $t0 = Get-Utc; $ago = (Get-Ms) - $script:Ct.lastMs - $script:Ct.last * 1000; if (-not (Enter-Pause)) { Wait-Shots; return 'over' }
  # Two equal readings of the header beat the board. A single one only counts when it does not lose points against it.
  $h = $null; $was = ''; $sure = $false
  for ($i = 0; $i -lt 5 -and -not $sure; $i++) { $v = Look; if ($v -and (Find-Screen $v.W) -eq 'pause') { $n = Read-Head $v.W $v.E; if ($n.away -match '^\d+$' -and $n.home -match '^\d+$') { $h = $n; $sure = "$($n.away)-$($n.home)" -eq $was; $was = "$($n.away)-$($n.home)" } }; Wait-Ms 250 }
  if (-not $h) { Wait-Shots; return 'over' }
  $a = [int]$h.away; $o = [int]$h.home; $q = 0; if ("$($h.qn) $($h.q)" -match '([1-9])') { $q = [int]$Matches[1] } elseif ($h.q -match 'OT') { $q = 5 }
  $t = $h.t; if ($t -match '(\d{1,2}[:.]\d{1,2})') { $t = $Matches[1] -replace '\.(\d\d)$', ':$1' }; $left = Get-ClutchLeft $q (Get-Secs $t)
  Save-Picture 'horn'; Write-Log2 "clutch check: menu says $a-$o, quarter $q, $t, left $left"
  if (-not $sure -and ($a -lt [int]$script:St.away -or $o -lt [int]$script:St.home)) { Wait-Shots; return 'over' }
  # A shot at the horn the board never showed. It fell at most a moment after the clock ran out.
  if ($sure -and $script:LastBoard -and "$a-$o" -ne "$($script:LastBoard.away)-$($script:LastBoard.home)") { $script:NewAt = $(if ($script:Ct.sd) { $t0 } else { [math]::Min($t0, $t0 - $ago + 1500) }); Add-ScoreSample @{ away = $a; home = $o; per = $script:St.per; clk = '0:00' } -Late; $script:NewKey = "$a-$o" }
  Set-Score @{ away = $a; home = $o; per = ''; clk = '' }; Wait-Shots
  if (-not $script:Ct.sd -and $left -gt 0) { return 'early' }
  $now = Get-True; if ($now.away -eq $now.home) { return 'level' }
  Set-Score @{ away = $a; home = $o; per = ''; clk = '' } 'clutch'; 'over'
}
# Closes the pause menu this script opened, so play goes on.
function Exit-Pause { for ($i = 0; $i -lt 3; $i++) { $v = Look; if ($v -and (Find-Screen $v.W) -ne 'pause') { return }; Press 'back'; Wait-Ms 1300 } }
# Time is up. Returns $true when the game is decided. Otherwise play goes on.
function Close-Clutch {
  $sd = $script:Ct.sd; $script:St.ct.phase = 'buzzer'; Say 'playing' 'Checking the final score.'
  $r = Confirm-Clutch; $now = Get-True
  if ($r -eq 'over' -and $now.away -ne $now.home) { $script:St.ct.phase = 'over'; $script:St.ct.sd = $sd; $script:Over = $true; if (-not @($script:Votes | Where-Object { $_.from -eq 'clutch' }).Count) { Set-Score @{ away = $script:St.away; home = $script:St.home; per = ''; clk = '' } 'clutch' }; return $true }
  if ($r -eq 'early') { $script:Ct.checked = $script:Ct.last; $script:Ct.zero = 0; $script:St.ct.phase = 'crunch'; Say 'playing' 'There is still time on the clock.' }
  else { $null = Set-Sudden; $script:Ct.base = $now.home; Say 'playing' 'Level at the horn. The next bucket wins.'; Wait-Ms 1500 }
  Exit-Pause; $false
}
# Who won, for the closing sequence over the game and for the launcher.
function Set-Result { if ($null -eq $script:St.home -or $null -eq $script:St.away -or $script:St.result) { return }; $t = Get-True; if ($t.home -eq $t.away) { return }; $script:St.result = [ordered]@{ win = ($t.home -gt $t.away); home = $t.home; away = $t.away; sudden = [bool]($script:St.ct -and $script:St.ct.sd); mode = $script:Mode; at = [int64]([DateTime]::UtcNow - [DateTime]'1970-01-01').TotalSeconds } }
# Pauses the running game so its box score can be opened.
function Enter-Pause { for ($i = 0; $i -lt 10; $i++) { $v = Look; if ($v) { $s = Find-Screen $v.W; if ($s -in 'pause', 'box') { return $true } }; Press 'back'; Wait-Ms 2200 }; $false }

function Invoke-Job($Job) {
  Set-Names $Job; $script:St.id = $Job.id; $script:Mode = $Job.mode; $script:St.mode = [string]$Job.mode; $r = 'ingame'; if (-not $Job.read) { if ($Job.mode -eq 'tt') { $r = Open-Blacktop $Job } else { $r = Open-Match $Job } } elseif ($null -ne $Job.away) { $script:St.away = $Job.away; $script:St.home = $Job.home }
  if ($r -eq 'lost' -or ($r -eq 'roster' -and $Job.mode -eq 'tt' -and $script:Placed)) {
    $who = ''; if ($Job.mode -eq 'tt' -and $script:Stuck -and $script:Placed -lt 6) { $who = "Pick $($script:Stuck) yourself, then start the game." } elseif ($Job.mode -eq 'tt') { $who = 'Start the three on three yourself: Play Now, Blacktop.' } else { $who = 'Start the game yourself: Play Now, Quick Play.' }
    $r = Wait-Owner $Job "I got stuck in the menus. $who I keep watching and read the result."
  }
  if ($r -eq 'ok' -or $r -eq 'ingame') { if ($r -eq 'ok') { Skip-Intro $Job.mode }; Say 'playing' ''; $r = Watch-Match $Job; if ($r -eq 'clutch') { $r = 'final' }; if ($r -eq 'final') { $q = Get-Verdict; if ($q) { $script:St.away = [int]($q -split '-')[0]; $script:St.home = [int]($q -split '-')[1] }; Set-Result; Say 'reading' 'Final score in.'; Wait-Show; if ($Job.mode -eq 'ct') { $null = Enter-Pause }; $x = Read-Game $Job; if ($x) { $script:St.box = @(@($x.right), @($x.left)); $ph = Get-Points $x.right; $pa = Get-Points $x.left; $script:St.sum = "$pa-$ph"; if ($ph + $pa) { $script:Votes += @{ from = 'box'; k = "$pa-$ph" } } } } }
  # The score is kept even if the game closes or crashes before the box score is open.
  if ($script:Over -and $r -in 'closed', 'left') { $r = 'final' }
  if ($r -eq 'final') { $q = Get-Verdict; if ($q) { $script:St.away = [int]($q -split '-')[0]; $script:St.home = [int]($q -split '-')[1] }; $t = Get-True; if ($script:St.result -and ($script:St.result.home -ne $t.home -or $script:St.result.away -ne $t.away)) { $script:St.result = $null }; Set-Result }
  $script:St.done = $true
  $m = @{ final = 'Final score read.'; left = 'You left the game before the end.'; closed = 'NBA 2K23 was closed.'; stopped = 'Stopped.'; roster = 'The game is not using the roster this launcher wrote. In NBA 2K23 open Features, Roster and load the default roster, then try again.'; lost = 'I could not find my way in the menus. Start the game yourself: Play Now, Quick Play.' }
  Say $r $m[$r]; if ($r -eq 'final') { Show-Launcher }
}
if ($Lib) { return }

# ---------- the real game: its window, Windows' own text recognition, and key presses ----------
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
public static class Win {
  [StructLayout(LayoutKind.Sequential)] public struct RC { public int L, T, R, B; }
  [StructLayout(LayoutKind.Sequential)] public struct PT { public int X, Y; }
  [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr c);
  // Real pixels on every monitor, whatever its scaling. The older call knows only the main monitor's.
  public static void Sharp() { try { if (SetProcessDpiAwarenessContext(new IntPtr(-4))) return; } catch (EntryPointNotFoundException) { } SetProcessDPIAware(); }
  // The 16:9 part of the window for the live reader, as x, y, width and height from 0 to 1.
  public static double[] View = { 0, 0, 1, 1 };
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  public static IntPtr Front(int pid) { IntPtr h = GetForegroundWindow(); uint p; GetWindowThreadProcessId(h, out p); return p == (uint)pid ? h : IntPtr.Zero; }
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out RC r);
  [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref PT p);
  [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
  delegate bool EP(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(EP f, IntPtr l);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, System.Text.StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, System.Text.StringBuilder s, int n);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int n);
  // The launcher's own window: a browser window with its title. A folder window of the same name does not count.
  public static IntPtr Launcher() { IntPtr r = IntPtr.Zero; EnumWindows(delegate(IntPtr h, IntPtr l) { if (!IsWindowVisible(h)) return true; System.Text.StringBuilder t = new System.Text.StringBuilder(200), c = new System.Text.StringBuilder(100); GetWindowText(h, t, 200); GetClassName(h, c, 100); if (t.ToString().StartsWith("MyTEAM Revival") && c.ToString().StartsWith("Chrome_WidgetWin")) { r = h; return false; } return true; }, IntPtr.Zero); return r; }
  public static bool Raise(IntPtr h, IntPtr game) { if (game != IntPtr.Zero) ShowWindow(game, 6); if (IsIconic(h)) ShowWindow(h, 9); keybd_event(0x12, 0x38, 0, UIntPtr.Zero); bool ok = SetForegroundWindow(h); keybd_event(0x12, 0x38, 2, UIntPtr.Zero); return ok; }
  public static Bitmap Shot(IntPtr h) {
    RC r; PT p = new PT(); if (IsIconic(h) || !GetClientRect(h, out r) || !ClientToScreen(h, ref p)) return null; int w = r.R - r.L, t = r.B - r.T; if (w < 640 || t < 360) return null;
    Bitmap b = new Bitmap(w, t, PixelFormat.Format32bppArgb); using (Graphics g = Graphics.FromImage(b)) g.CopyFromScreen(p.X, p.Y, 0, 0, new Size(w, t)); return b;
  }
  public static Bitmap Part(Bitmap b, double x0, double y0, double x1, double y1, int zoom) {
    Rectangle s = new Rectangle((int)(x0 * b.Width), (int)(y0 * b.Height), (int)((x1 - x0) * b.Width), (int)((y1 - y0) * b.Height)); Bitmap o = new Bitmap(s.Width * zoom, s.Height * zoom, PixelFormat.Format32bppArgb);
    using (Graphics g = Graphics.FromImage(o)) { g.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic; g.DrawImage(b, new Rectangle(0, 0, o.Width, o.Height), s, GraphicsUnit.Pixel); } return o;
  }
  public static Bitmap Area(IntPtr h, double x0, double y0, double x1, double y1) {
    RC r; PT p = new PT(); if (IsIconic(h) || !GetClientRect(h, out r) || !ClientToScreen(h, ref p)) return null; int w = r.R - r.L, t = r.B - r.T; if (w < 640 || t < 360) return null; p.X += (int)(View[0] * w); p.Y += (int)(View[1] * t); w = (int)(View[2] * w); t = (int)(View[3] * t); int aw = (int)((x1 - x0) * w), ah = (int)((y1 - y0) * t);
    Bitmap b = new Bitmap(aw, ah, PixelFormat.Format32bppArgb); using (Graphics g = Graphics.FromImage(b)) g.CopyFromScreen(p.X + (int)(x0 * w), p.Y + (int)(y0 * t), 0, 0, new Size(aw, ah)); return b;
  }
  public static byte[] Raw(Bitmap b) { BitmapData d = b.LockBits(new Rectangle(0, 0, b.Width, b.Height), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb); byte[] o = new byte[b.Width * b.Height * 4]; for (int y = 0; y < b.Height; y++) Marshal.Copy(new IntPtr(d.Scan0.ToInt64() + (long)y * d.Stride), o, y * b.Width * 4, b.Width * 4); b.UnlockBits(d); return o; }
  public static void Key(byte vk, byte scan, bool ext, int ms) { uint f = ext ? 1u : 0u; keybd_event(vk, scan, f, UIntPtr.Zero); System.Threading.Thread.Sleep(ms); keybd_event(vk, scan, f | 2u, UIntPtr.Zero); }
}
"@
[Win]::Sharp()
$Keys = @{ go = @(0x20, 0x39, $false); back = @(0x1B, 0x01, $false); settingsback = @(0x1B, 0x01, $false); up = @(0x26, 0x48, $true); down = @(0x28, 0x50, $true); left = @(0x25, 0x4B, $true); right = @(0x27, 0x4D, $true); prev = @(0xDB, 0x1A, $false); next = @(0xDD, 0x1B, $false); prevcat = @(0xBC, 0x33, $false); start = @(0x0D, 0x1C, $false) }
$StFile = Join-Path $Save 'auto_status.json'; $StopFile = Join-Path $Save 'auto_stop'; $LogFile = Join-Path $Save $(if ($Role) { 'auto_stats_log.txt' } else { 'auto_log.txt' }); $Watch = [Diagnostics.Stopwatch]::StartNew()
function Write-Log([string]$t) { try { Add-Content -LiteralPath $LogFile -Value "$(Get-Date -Format s) $t" } catch {} }
function Read-Stats { try { $f = Join-Path $Save 'auto_stats.json'; $i = Get-Item -LiteralPath $f -ErrorAction Stop; $s = "$($i.LastWriteTimeUtc.Ticks)/$($i.Length)"; if ($s -ne $script:StatsStamp) { $o = [IO.File]::ReadAllText($f) | ConvertFrom-Json; $script:StatsStamp = $s; Join-Stats $o } } catch {} }
# The players are read by a second hidden process, so the score never waits for them. It ends by itself with this one.
function Start-StatsReader { if ($script:Mode -eq 'tt') { return }; try { $f = Join-Path $Save 'auto_stats.json'; if (Test-Path -LiteralPath $f) { Remove-Item -LiteralPath $f -Force }; $script:StatsProc = Start-Process powershell.exe -WindowStyle Hidden -PassThru -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ('"' + (Join-Path $Root 'auto.ps1') + '"'), '-Root', ('"' + $Root + '"'), '-Role', 'stats', '-Parent', $PID } catch { Write-Log "stats reader: $($_.Exception.Message)" } }
function Test-Stats { $script:StatsProc -and -not $script:StatsProc.HasExited }
# Corrections the owner makes during the game, from the tracker's shortcut or the launcher's page.
function Read-Fix { try { $f = Join-Path $Save 'auto_fix.json'; if (-not [IO.File]::Exists($f)) { return }; $o = [IO.File]::ReadAllText($f) | ConvertFrom-Json; [IO.File]::Delete($f); if ($script:Mode -eq 'ct' -and $o.id -eq $script:St.id -and $script:St.state -eq 'playing') { Switch-Four ([int]$o.n) } } catch {} }
function Save-Status { if ($script:St.state -in 'playing', 'reading') { Read-Stats; Read-Fix; Update-Team }; $k = "$($script:St.state) $($script:St.msg)"; if ($k -ne $script:LastSay) { $script:LastSay = $k; Write-Log "$k $($script:St.away)-$($script:St.home)" }; $script:St.at = [int64]([DateTime]::UtcNow - [DateTime]'1970-01-01').TotalSeconds; try { $t = "$StFile.tmp"; [IO.File]::WriteAllText($t, (Get-Out | ConvertTo-Json -Depth 6 -Compress)); if ([IO.File]::Exists($StFile)) { try { [IO.File]::Replace($t,$StFile,"$StFile.previous") } catch { if ([IO.File]::Exists($t)) { [IO.File]::Copy($t,$StFile,$true) } } } else { [IO.File]::Move($t,$StFile) } } catch {} }
# A sign of life for the launcher: it starts a fresh reader when this stops.
$script:Beat = 0; function Save-Beat { $script:Beat++; Save-Status; if ($script:Beat % 20 -eq 0) { [GC]::Collect(); [GC]::WaitForPendingFinalizers() }; if ($script:Beat % 150 -eq 0) { Write-Log "alive, $([int]((Get-Process -Id $PID).PrivateMemorySize64 / 1MB)) MB" } }
# When the result is in, the launcher comes to the front with it and asks whether to close the game.
function Test-Held { try { $f = Join-Path $Save 'overlay_state.json'; if (-not (Test-Path -LiteralPath $f)) { return $false }; $o = [IO.File]::ReadAllText($f) | ConvertFrom-Json; [bool]($o.hidden -and $o.hold -and $o.hold -eq $script:St.id -and (Get-Process -Id $o.pid -ErrorAction SilentlyContinue)) } catch { $false } }
# The result screen over the game leads back by itself when the owner leaves it.
function Show-Launcher { try { if (Test-Held) { Write-Log 'the result screen is up'; return }; $g = Get-Game; $w = [Win]::Launcher(); if ($w -eq [IntPtr]::Zero) { Write-Log 'launcher window not found'; return }; $h = [IntPtr]::Zero; if ($g) { $h = $g.MainWindowHandle }; Write-Log "back to the launcher: $([Win]::Raise($w, $h))" } catch { Write-Log "could not switch: $($_.Exception.Message)" } }
function Write-Seen([string]$t) { if ($t -ne $script:LastSeen) { $script:LastSeen = $t; Write-Log $t; if ($t -like 'menu *' -or $t -eq 'screen other') { Save-Picture ($t -split ' ')[0] } } }
function Write-Log2([string]$t) { Write-Log $t }
# The closing sequence covers the game. The tracker says whether Windows keeps its windows out of screen pictures. If not, reading waits for the end of it.
function Wait-Show { try { $f = Join-Path $Save 'overlay_state.json'; if (-not $script:St.result -or -not (Test-Path -LiteralPath $f)) { return }; $o = [IO.File]::ReadAllText($f) | ConvertFrom-Json; if ($o.hidden -or -not (Get-Process -Id $o.pid -ErrorAction SilentlyContinue)) { return }; Wait-Ms 7500 } catch {} }
function Clear-Item2($o) { if ($null -eq $o) { return }; try { ([IDisposable]$o).Dispose() } catch { try { [void][Runtime.InteropServices.Marshal]::ReleaseComObject($o) } catch {} } }
function Wait-Ms([int]$ms) { Start-Sleep -Milliseconds $ms }
function Get-Ms { $Watch.ElapsedMilliseconds }
function Test-Stop { Test-Path -LiteralPath $StopFile }
function Get-Clip { try { [string](Get-Clipboard -Raw -ErrorAction Stop) } catch { '' } }
function Get-Game { Get-Process -Name 'NBA2K23' -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne [IntPtr]::Zero } | Select-Object -First 1 }
function Test-Game { $null -ne (Get-Process -Name 'NBA2K23' -ErrorAction SilentlyContinue | Select-Object -First 1) }
function Test-Front($g) { [Win]::Front($g.Id) -ne [IntPtr]::Zero }
function Press([string]$k) { $g = Get-Game; if (-not $g -or -not (Test-Front $g)) { return }; $q = $Keys[$k]; $ms = 110; if ($k -in 'go', 'back', 'left', 'right', 'next', 'start') { $ms = 180 }; [Win]::Key($q[0], $q[1], $q[2], $ms); if ($script:St.state -ne 'playing') { Write-Log "key $k" } }
function Save-Picture([string]$n) { try { if (-not $script:Bmp) { return }; New-Item -ItemType Directory -Force -Path $Pics | Out-Null; $old = @(Get-ChildItem -LiteralPath $Pics -Filter '??????_*.jpg' | Sort-Object LastWriteTime); if ($old.Count -ge 60) { $old | Select-Object -First ($old.Count - 59) | Remove-Item -Force }; $s = [Win]::Part($script:Bmp, 0, 0, 1, 1, 1); $q = New-Object Drawing.Bitmap $s, 1280, ([int](1280 * $s.Height / $s.Width)); $q.Save((Join-Path $Pics "$(Get-Date -Format HHmmss)_$n.jpg"), [Drawing.Imaging.ImageFormat]::Jpeg); $q.Dispose(); $s.Dispose() } catch {} }
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]; [void][Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics, ContentType = WindowsRuntime]; [void][Windows.Globalization.Language, Windows.Globalization, ContentType = WindowsRuntime]; [void][Windows.Graphics.Imaging.SoftwareBitmap, Windows.Graphics, ContentType = WindowsRuntime]
$AsTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($op, $type) { $t = $AsTask.MakeGenericMethod($type).Invoke($null, @($op)); if (-not $t.Wait(15000)) { throw 'Text recognition did not answer.' }; $t.Result }
function Get-Engine {
  $e = $null; foreach ($l in 'en-US', 'en-GB', 'en') { try { $e = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new($l)) } catch {}; if ($e) { return $e } }
  foreach ($l in [Windows.Media.Ocr.OcrEngine]::AvailableRecognizerLanguages) { $e = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($l); if ($e) { return $e } }
  [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
}
$Ocr = Get-Engine
function Read-Words($bmp, $x0, $y0, $fx, $fy) {
  # Some builds of Windows read pictures of up to 2600 pixels only. A 4K screen is larger.
  $max = [int][Windows.Media.Ocr.OcrEngine]::MaxImageDimension; $big = [math]::Max($bmp.Width, $bmp.Height); if ($big -gt $max) { $s = New-Object Drawing.Bitmap $bmp, ([int]($bmp.Width * $max / $big)), ([int]($bmp.Height * $max / $big)); try { return Read-Words $s $x0 $y0 $fx $fy } finally { $s.Dispose() } }
  $sb = $null; $ras = $null; $ms = New-Object IO.MemoryStream ([int]($bmp.Width * $bmp.Height * 4 + 200)); $bmp.Save($ms, [Drawing.Imaging.ImageFormat]::Bmp); $ms.Position = 0
  try {
    $ras = [System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($ms); $dec = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($ras)) ([Windows.Graphics.Imaging.BitmapDecoder])
    $sb = Await ($dec.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap]); $res = Await ($Ocr.RecognizeAsync($sb)) ([Windows.Media.Ocr.OcrResult])
    foreach ($l in $res.Lines) { foreach ($w in $l.Words) { $b = $w.BoundingRect; @{ t = $w.Text; x = $x0 + ($b.X + $b.Width / 2) / $bmp.Width * $fx; y = $y0 + ($b.Y + $b.Height / 2) / $bmp.Height * $fy; w = $b.Width / $bmp.Width * $fx; h = $b.Height / $bmp.Height * $fy } } }
  } finally { Clear-Item2 $sb; Clear-Item2 $ras; $ms.Dispose() }
}
$script:Bmp = $null; $script:Nudge = 0
function Get-Pic($g) { [Win]::Shot([Win]::Front($g.Id)) }
function Get-Shot([string]$k = 'menu') { $g = Get-Game; if (-not $g) { return $null }; if (-not (Test-Front $g)) { if ($script:St.state -in 'boot', 'start' -and $script:Nudge++ -in 6, 14, 24) { [void][Win]::SetForegroundWindow($g.MainWindowHandle) }; return $null }; try { $b = Get-Pic $g; if (-not $b) { return $null }; $v = Get-View $k $b.Width $b.Height; if ($v[2] -ge 1 -and $v[3] -ge 1) { return $b }; try { [Win]::Part($b, $v[0], $v[1], ($v[0] + $v[2]), ($v[1] + $v[3]), 1) } finally { $b.Dispose() } } catch { $null } }
function Look { $b = Get-Shot; if (-not $b) { return $null }; if ($script:Bmp) { $script:Bmp.Dispose() }; $script:Bmp = $b; $e = [Eye]::new([Win]::Raw($b), $b.Width, $b.Height); if ($e.Mean() -lt 2) { $script:Dark++; if ($script:Dark -eq 40) { Write-Log 'only black pictures'; Say $script:St.state 'I only get black pictures of the game. In the video settings of NBA 2K23 set Window Mode to Borderless.' }; return $null }; $script:Dark = 0; try { $w = @(Read-Words $b 0 0 1 1) } catch { Write-Log "reading failed: $($_.Exception.GetBaseException().Message)"; return $null }; if ($script:Views.menu.list.Count -gt 1) { Step-View 'menu' ((Find-Screen $w) -ne 'other' -or [bool](Find-Blacktop $w $e)) }; @{ W = $w; E = $e } }
function Look-Bug($mode) { $r = Look-Bug2 $mode; if ($script:Views.play.list.Count -gt 1 -and $script:Shot) { Step-View 'play' ($null -ne $r); $script:St.view = Get-View 'play' ([int]($script:Views.play.size -split '/')[0]) ([int]($script:Views.play.size -split '/')[1]) }; $r }
# Windows can skip a short number that stands alone, depending on its size. When the board is there but a score is not, each row is read by itself, larger and smaller.
function Read-Rows($b) {
  $out = @(); foreach ($y in .812, .862) { $n = ''
    foreach ($tall in 64, 96, 44) {
      $z = $null; $c = $null; try {
        $z = [Win]::Part($b, .842, $y, .955, ($y + .046), 1); $w = [int]($z.Width * $tall / $z.Height); $c = New-Object Drawing.Bitmap ($w * 2 + 90), ($tall + 60), ([Drawing.Imaging.PixelFormat]::Format32bppArgb)
        $g = [Drawing.Graphics]::FromImage($c); $g.Clear($z.GetPixel(1, 1)); $g.InterpolationMode = 'HighQualityBicubic'; $g.DrawImage($z, 30, 30, $w, $tall); $g.DrawImage($z, ($w + 60), 30, $w, $tall); $g.Dispose()
        $l = (@(Read-Words $c 0 0 1 1 | Sort-Object { $_.x } | ForEach-Object { $_.t }) -join ' ').ToUpperInvariant(); if ($l -match '^\s*([A-Z0-9]{2,4})\s+([0-9OQIL|SBZ]{1,3})\s+\S{2,4}\s+(\S{1,3})\s*$' -and (Get-Fix $Matches[2]) -and (Get-Fix $Matches[2]) -eq (Get-Fix $Matches[3])) { $n = Get-Fix $Matches[2] }
      } catch {} finally { if ($z) { $z.Dispose() }; if ($c) { $c.Dispose() } }
      if ($n) { break }
    }
    if (-not $n) { return $null }; $out += [int]$n }
  ,$out
}
function Look-Bug2($mode) { $b = Get-Shot 'play'; $script:Shot = [bool]$b; if (-not $b) { return $null }; if ($mode -eq 'tt') { $p = [Win]::Part($b, .70, .78, .98, .96, 3); try { return Read-BtBug @(Read-Words $p .70 .78 .28 .18) } catch { return $null } finally { $p.Dispose(); $b.Dispose() } };
  $p = [Win]::Part($b, .80, .72, .97, .96, 2); $o = $null
  try { $o = [Win]::Part($b, .80, .72, .97, .96, 1); $e = [Eye]::new([Win]::Raw($o), $o.Width, $o.Height); $e.Full = $b.Height; $w = @(Read-Words $p .80 .72 .17 .24); $r = Read-Bug $w $e; if (-not $r -and (Get-Text $w .81 .90 .92 .96) -match '(1ST|2ND|3RD|4TH|\dOT|\bOT\b)\s+(\d{1,2}[:.]\d{1,2})') { $per = $Matches[1]; $clk = $Matches[2] -replace '\.(\d\d)$', ':$1'; $two = Read-Rows $b; if ($two) { $r = @{ away = $two[0]; home = $two[1]; per = $per; clk = $clk } } }; $r } catch { $null } finally { $p.Dispose(); if ($o) { $o.Dispose() }; $b.Dispose() } }

if ($Role -eq 'stats') {
  try { . (Join-Path $Root 'app\live-stats.ps1'); if ((Test-Path -LiteralPath $LogFile) -and (Get-Item -LiteralPath $LogFile).Length -gt 300KB) { Remove-Item -LiteralPath $LogFile -Force }; function Save-Status {}; if ($Ocr) { Start-StatsLoop (Get-Content -LiteralPath (Join-Path $Save 'auto_job.json') -Raw -Encoding UTF8 | ConvertFrom-Json) $Parent } } catch { Write-Log "stopped: $($_.Exception.GetBaseException().Message) at line $($_.InvocationInfo.ScriptLineNumber)" }
  return
}
try {
  if (Test-Path -LiteralPath $StopFile) { Remove-Item -LiteralPath $StopFile -Force }; if ((Test-Path -LiteralPath $LogFile) -and (Get-Item -LiteralPath $LogFile).Length -gt 400KB) { Remove-Item -LiteralPath $LogFile -Force }
  $Job = Get-Content -LiteralPath (Join-Path $Save 'auto_job.json') -Raw -Encoding UTF8 | ConvertFrom-Json; $script:St.id = $Job.id
  if (-not $Ocr) { $script:St.done = $true; Say 'lost' 'Windows text recognition is missing. In Windows Settings, under Time and language, add English with its optional features.'; return }
  Write-Log "job $($Job.id), reading with $($Ocr.RecognizerLanguage.LanguageTag)"; Say 'boot' 'Starting NBA 2K23.'
  $t0 = Get-Ms; while (-not (Test-Game) -and (Get-Ms) - $t0 -lt 180000) { if (Test-Stop) { break }; Wait-Ms 1000 }
  if ($Job.read) { Write-Log 'reading only' }
  Invoke-Job $Job; if ($script:St.state -ne 'final') { Save-Picture $script:St.state }
} catch { Write-Log "error $($_.Exception.GetBaseException().Message) at line $($_.InvocationInfo.ScriptLineNumber)"; Save-Picture 'error'; $script:St.done = $true; Say 'lost' "Reading the game stopped: $($_.Exception.GetBaseException().Message)" }
