# Checks the live stats reader on drawn pictures and made-up readings. Runs without Windows: pwsh tools/simstats.ps1
$Root = Split-Path -Parent $PSScriptRoot; . (Join-Path $Root 'auto.ps1') -Root $Root -Lib; . (Join-Path $Root 'app/live-stats.ps1')
$bad = 0; function Is($name, $got, $want) { if ("$got" -eq "$want") { "ok   $name" } else { $script:bad++; "FAIL $name`: got '$got', wanted '$want'" } }
Add-Type -TypeDefinition @'
using System;
public class Sketch {
  public byte[] P; public int W, H; public Sketch(int w, int h, int r, int g, int b) { W = w; H = h; P = new byte[w * h * 4]; for (int i = 0; i < w * h; i++) { P[i * 4] = (byte)b; P[i * 4 + 1] = (byte)g; P[i * 4 + 2] = (byte)r; } }
  public void Dot(double x, double y, int r, int g, int b) { int a = (int)x, c = (int)y; if (a < 0 || c < 0 || a >= W || c >= H) return; int i = (c * W + a) * 4; P[i] = (byte)b; P[i + 1] = (byte)g; P[i + 2] = (byte)r; }
  public void Box(double x0, double y0, double x1, double y1, int r, int g, int b) { for (double y = y0; y < y1; y++) for (double x = x0; x < x1; x++) Dot(x, y, r, g, b); }
  // Text the way the arena screen shows it: 14 pixels high at 1440 lines.
  public double Text(double[,] d, double x, double y, double h, double f) { double u = h / 7, w = d.GetLength(1) * u * f; for (int a = 0; a < h; a++) for (int b = 0; b < w; b++) { double v = d[(int)(a / u), (int)(b / (u * f))]; if (v > 0) { int q = (int)(255 * v); Dot(x + b, y + a, q, q, q); } } return w; }
  // The court from behind the ball: basket at the top, the four-point line as a thin green arc, wide green side lines.
  public void Court() { for (double a = 0; a < Math.PI; a += .0004) { double x = 600 + Math.Cos(a) * 560, y = 170 + Math.Sin(a) * 300; for (int k = 0; k < 2; k++) Dot(x, y + k, 140, 184, 95); } for (double t = 0; t < 720; t += .5) for (int k = 0; k < 16; k++) { Dot(20 - t * .1 + k, t, 25, 192, 45); Dot(1190 + t * .1 + k, t, 25, 192, 45); } }
  public void Player(double x, double y, double w) { for (double a = 0; a < 6.283; a += .002) for (int k = 0; k < 4; k++) Dot(x + Math.Cos(a) * (w / 2 - k), y + Math.Sin(a) * (w * .3 - k), 214, 24, 28); Box(x - 18, y - w * 1.7, x + 18, y - 3, 40, 30, 30); Box(x - w / 2 - 2, y + w * .29 - 3, x + w / 2 + 2, y + w * .29 + 7, 20, 18, 0); Box(x - w / 2, y + w * .29, x + w / 2, y + w * .29 + 4, 190, 170, 20); }
  public void Release(int seed) { Box(508, 37, 772, 80, 235, 235, 235); Box(510, 40, 770, 78, 30, 30, 30); Box(550 + seed, 62, 600 + seed, 73, 40, 220, 60); }
}
'@

# ---- the screen on the arena wall ----
$mine = New-WallList @(@{ n = 'Klay Thompson'; id = 'K1' }, @{ n = 'Stephen Curry'; id = 'S1' }, @{ n = "Shaquille O'Neal"; id = 'O1' }, @{ n = 'Yao Ming'; id = 'Y1' }, @{ n = 'Larry Nance Jr.'; id = 'N1' }); $opp = New-WallList @(@{ n = 'Stephen Curry' }, @{ n = 'LeBron James' }, @{ n = 'Glen Rice' })
Is 'names for the wall' (($mine.n) -join ',') "THOMPSON,CURRY,O'NEAL,YAO,NANCE"
$s = [Sketch]::new(1250, 187, 42, 42, 44); $y = 20; $want = @(@('11', 'THOMPSON', '12 1 0 2 1'), @('30', 'CURRY', '7 11 3 0 0'), @('34', "O'NEAL", '4 0 9 5 6'), @('11', 'YAO', '2 0 10 1 3'))
foreach ($r in $want) { $null = $s.Text([Wall]::Draw($r[0]), 620, $y, 14, .84); $null = $s.Text([Wall]::Draw($r[1]), 652, $y, 14, .84); $i = 0; foreach ($v in $r[2] -split ' ') { $w = [Wall]::Draw($v).GetLength(1) * 2.7; $null = $s.Text([Wall]::Draw($v), 806 + 29 * $i - $w / 2, $y, 14, 1.35); $i++ }; $y += 26 }
$rows = [Wall]::Read($s.P, 1250, 187, 1440, $mine.n, $opp.n); Is 'four rows found' $rows.Count 4
for ($i = 0; $i -lt $rows.Count; $i++) { Is "row of $($want[$i][1])" "$($rows[$i].Mine) $($mine.n[$rows[$i].Name]) $($rows[$i].Cell -join ' ')" "True $($want[$i][1]) $($want[$i][2])" }

# ---- totals only climb, and only after several equal looks ----
$t = [Tally]::new(); foreach ($ms in 0, 400) { $null = $t.See('a/reb', 1, 1, $ms, 1) }; Is 'two looks are not enough' $t.Get('a/reb') 0
$null = $t.See('a/reb', 1, 1, 800, 1); Is 'three are' $t.Get('a/reb') 1; $null = $t.See('a/reb', 0, 1, 900, 1); Is 'never back' $t.Get('a/reb') 1
1..9 | ForEach-Object { $null = $t.See('a/reb', 9, 1, 1000 + $_ * 300, 1) }; Is 'no wild jump' $t.Get('a/reb') 1
1..9 | ForEach-Object { $null = $t.See('a/ast', 8, 1, 1000 + $_ * 300, 1) }; Is 'an 8 at the start is a 0' $t.Get('a/ast') 0

# ---- where the shooter stands ----
function Shot($x, $y, $w = 84) { $c = [Sketch]::new(1280, 720, 205, 170, 135); $c.Court(); $c.Player($x, $y, $w); [Spot]::Look($c.P, 1280, 720, 0) }
foreach ($q in @(600, 560, 1), @(300, 560, 1), @(930, 540, 1), @(150, 480, 1), @(600, 400, 0), @(420, 330, 0), @(800, 340, 0), @(600, 260, 0)) { $r = Shot $q[0] $q[1]; Is "player at $($q[0]),$($q[1])" "$([math]::Abs($r.X - $q[0]) -lt 6 -and [math]::Abs($r.Y - $q[1]) -lt 6) $($r.Side)" "True $($q[2])" }
$c = [Sketch]::new(1280, 720, 205, 170, 135); Is 'empty court' ([Spot]::Look($c.P, 1280, 720, 0).Seen) 'False'; Is 'no release panel' ([Spot]::Look($c.P, 1280, 720, 0).Panel) 0
$c.Release(0); $a = [Spot]::Look($c.P, 1280, 720, 0).Panel; $c.Release(20); $b = [Spot]::Look($c.P, 1280, 720, 0).Panel; Is 'release panel, new text' "$($a -ne 0) $($a -ne $b)" 'True True'

# ---- the verdict: only the moment of the release counts ----
function Trail1($plan) { $l = [Trail]::new(); foreach ($q in $plan) { $z = [Spot]::new(); $z.T = $q[0]; $z.Side = $q[1]; $z.Seen = $true; $z.Panel = $q[2]; $l.Add($z) }; $l }
$why = ''; $l = Trail1 @(@(0, 1, 0), @(200, 1, 0), @(400, 1, 0), @(600, 1, 0), @(800, 1, 7), @(1000, 0, 7), @(1200, 0, 7), @(1400, 0, 7), @(1600, 0, 7), @(1800, 0, 7)); Is 'four, then running back' $l.Judge(2600, 0, [ref]$why) 'four'
$l = Trail1 @(@(0, 1, 0), @(200, 1, 0), @(400, 0, 0), @(1000, 0, 0), @(1200, 0, 0), @(1400, 0, 0), @(1600, 0, 7), @(1800, 1, 7)); Is 'stepped in: a three' $l.Judge(3000, 0, [ref]$why) 'three'
Is 'nothing seen' ([Trail]::new().Judge(3000, 0, [ref]$why)) ''
$l = Trail1 @(@(0, 1, 0), @(200, 1, 0), @(400, 1, 0), @(600, 1, 0), @(800, 1, 0)); Is 'board away for long, no release seen: no guess' $l.Judge(2600, 6000, [ref]$why) ''

# ---- the scoring strip, with the junk the logo leaves in front ----
$job = '{"mode":"ct","lineup":[{"n":"Klay Thompson","id":"K1"},{"n":"Stephen Curry","id":"S1"}],"opp":["Stephen Curry","LeBron James"]}' | ConvertFrom-Json
Start-LiveRead $job; $script:Mode = 'ct'; $script:St.id = 'g'; $script:St.home = 8; function W($t, $x, $y) { @{ t = $t; x = $x / 1280; y = $y / 720 } }
$strip = @((W '_3' 531 626), (W 'K.' 552 625), (W 'THOMPSON' 571 625), (W '8' 695 625), (W '3/4' 735 624), (W 'WARRIORS' 552 644), (W '6' 695 644), (W '2/3' 734 643))
$null = Read-ScoreStrip $strip; $h = Read-ScoreStrip $strip; Is 'strip read' "$($h.id) $($h.pts) $($script:St.players.K1.fg)" 'K1 8 3/4'
$both = @((W 'S.' 552 625), (W 'CURRY' 571 625), (W '3' 695 625), (W '1/1' 735 624), (W 'LAKERS' 552 644)); $script:Plays = @(@{ n = 1; side = 'away' }); $null = Read-ScoreStrip $both; Is 'a name both teams have, their basket' ([bool](Read-ScoreStrip $both)) 'False'
$script:Plays = @(@{ n = 1; side = 'home' }); $null = Read-ScoreStrip $both; Is 'a name both teams have, my basket' (Read-ScoreStrip $both).id 'S1'

# ---- names for baskets, and fours apart from threes ----
$script:PlayBook = @{}; $script:Src = @{}; Update-Plays @(@{ n = 1; side = 'home'; pts = 3; t = 1000 }, @{ n = 2; side = 'away'; pts = 2; t = 2000 }, @{ n = 3; side = 'home'; pts = 3; t = 9000 })
$null = Set-Scorer 'K1' 3 3000; $script:Judged[1] = 'three'; $null = Set-Scorer 'K1' 6 10000; $script:Judged[3] = 'four'; Is 'both baskets have their name' "$($script:ByPlay[1]) $($script:ByPlay[3])" 'K1 K1'
# My board: 3, 6 (a four), 8 (a two), 11 (first taken for a three). Theirs: 3.
function Get-Ms { 0 }
function Play($h, $a) { $script:NewAt = 1000; Add-ScoreSample @{ home = $h; away = $a; per = '1ST'; clk = '3:00' }; $script:St.home = $h; $script:St.away = $a }
function Verdict($plays, $pts = 8, $tp = 0) { Join-Stats ("{`"id`":`"g`",`"players`":{`"K1`":{`"name`":`"Klay Thompson`",`"pts`":$pts,`"tp`":$tp,`"reb`":2,`"ast`":1}},`"plays`":[$plays],`"hot`":`"K1`"}" | ConvertFrom-Json); Update-Team; $script:Out = Get-Out }
Start-LiveRead $job; $script:Mode = 'ct'; $script:St.id = 'g'; Play 0 0; Play 3 0; Play 6 0; Play 6 3; Play 8 3; Play 11 3
$one = '{"n":1,"what":"three","who":"K1"},{"n":2,"what":"four","who":"K1"}'; Verdict $one
Is 'real score and board' "$($Out.home)-$($Out.away) / $($Out.board.home)-$($Out.board.away)" '12-3 / 11-3'
Is 'team totals' "$($Out.team.tp) $($Out.team.fp) $($Out.team.reb) $($Out.team.ast)" '2 1 2 1'; Is 'his points, threes and fours' "$($Out.players.K1.pts) $($Out.players.K1.tp) $($Out.players.K1.fp)" '9 1 1'
Is 'the shots of my side' (($Out.shots | Where-Object { $_.side -eq 'home' } | ForEach-Object { "$($_.n):$($_.four):$($_.score)" }) -join ' ') '1:three:3-0 2:four:7-0 5::12-3'
Is 'play by play' (($Out.feed | ForEach-Object { "+$($_.pts) $($_.score)" }) -join ' ') '+3 3-0 +4 7-0 +3 7-3 +2 9-3 +3 12-3'; Is 'the run counts it too' $Out.run.pts 5
Verdict "$one,{`"n`":5,`"what`":`"four`",`"who`":`"K1`"}" 11 3; Is 'a late verdict takes the three back' "$($Out.home) $($Out.team.tp) $($Out.team.fp) $($Out.players.K1.tp) $($Out.players.K1.pts)" '13 1 2 1 13'
$script:St.players.K1.box3 = 3; Update-Team; Is 'the box score counts fours as threes' "$($script:St.players.K1.tp) $($script:St.team.tp) $($script:St.team.fp)" '1 1 2'
Switch-Four 5; Update-Team; $Out = Get-Out; Is 'taken back by the owner' "$($Out.home) $($Out.team.tp) $($Out.team.fp)" '12 2 1'; Switch-Four 3; Is 'a four of theirs, marked by the owner' "$((Get-True).away) $((Get-Plus).away)" '4 1'
$n = $Out.shots; Start-LiveRead ([pscustomobject]@{ lineup = $job.lineup; opp = $job.opp; plays = 5; shots = ($n | ConvertTo-Json -Depth 4 | ConvertFrom-Json) }); $script:St.id = 'g'; $script:Mode = 'ct'; $script:St.home = 11; $script:St.away = 3; Update-Team; Is 'kept by a restarted reader' "$((Get-True).home) $($script:St.team.fp) $($script:St.team.tp) $($script:PlayNo)" '12 1 2 5'
$script:Mode = ''; Is 'no fours outside Clutch Time' "$((Get-True).home)" '11'; $script:Mode = 'ct'
if ($bad) { "$bad failed"; exit 1 }; 'all good'
