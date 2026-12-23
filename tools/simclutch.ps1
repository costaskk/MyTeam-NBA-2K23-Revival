# Plays Clutch Time against a fake scoreboard and checks when and how the reader ends it. Runs without the game: pwsh tools/simclutch.ps1
$Root = Split-Path -Parent $PSScriptRoot
. (Join-Path $Root 'auto.ps1') -Root $Root -Lib
$me = 'Klay Thompson', 'Scottie Pippen', 'Bol Bol'; $line = @(@{ id = 'K1'; n = 'Klay Thompson' }, @{ id = 'K2'; n = 'Scottie Pippen' }, @{ id = 'K3'; n = 'Bol Bol' })
$g = @{}
function Get-Ms { $g.ms }
function Wait-Ms([int]$n) { $g.ms += $n; if (-not $g.paused) { $g.t += $n / 1000 } }
function Test-Stop { $g.ms -gt 3600000 }
function Test-Game { $true }
# j: which baskets are fours, by the score they made. wait: how long the second process needs for its verdict.
function Test-Stats { [bool]$g.j }
function Save-Status { if ($g.j) { foreach ($n in @($Book.Keys)) { $x = $Book[$n]; if (-not $x.what -and (Get-Ms) - $x.ms -ge $g.wait) { $x.what = $(if ("$($x.home)-$($x.away)" -in $g.j) { 'four' } else { 'three' }) } }; Update-Team }; if ($g.fixAt -and $g.t -ge $g.fixAt) { $g.fixAt = 0; Switch-Four }; $p = $St.ct.phase; if ($p -and $p -ne $g.phase) { $g.phase = $p; $g.trail += "$p@$([math]::Round($g.t,1))" } }
function Save-Picture($n) {}
# t = seconds since tip-off as wall clock. The scenario turns it into score, quarter and clock.
function Now { & $g.script $g.t }
function Look-Bug($m) { $g.ms += 180; if (-not $g.paused) { $g.t += .18 }; if ($g.paused) { return $null }; $n = Now; if ($n.hide) { return $null }; @{ away = $n.a; home = $n.h; per = $n.per; clk = $n.clk } }
function W($t, $x, $y) { foreach ($w in ($t -split ' ')) { @{ t = $w; x = $x; y = $y; w = .02; h = .02 }; $x += .03 } }
function Look { $g.ms += 300; if (-not $g.paused) { $g.t += .3 }; $w = @(); if ($g.paused) { $w = @((W 'QTR' .31 .04), (W 'TIME' .36 .04), (W 'GAME STATS' .37 .277), (W 'OPTIONS' .55 .277), (W 'CAMERA' .66 .277)) } else { $w = @(W 'crowd' .5 .5) }; @{ W = @($w | ForEach-Object { $_ }); E = $null } }
function Read-Head($W, $E) { $n = Now; $q = $n.per.Substring(0, 1); @{ away = "$($n.a)"; home = "$($n.h)"; q = $q; qn = $q; t = $n.clk } }
function Press($k) { if ($k -eq 'back') { $g.paused = -not $g.paused; $g.pauses++ } }
function Read-Game($Job) { $g.read = $g.paused; $null }
function Clk([double]$s) { if ($s -ge 60) { '{0}:{1:00}' -f [math]::Floor($s / 60), [math]::Floor($s % 60) } else { '{0:0.0}' -f $s } }
$bad = 0
function Test-Case([string]$name, [scriptblock]$script, $want, $job = @{}) {
  $script:g = @{ ms = 0; t = 0.0; paused = $false; script = $script; trail = @(); phase = ''; pauses = 0; read = $null; j = $job.j; wait = $(if ($job.wait) { $job.wait } else { 700 }); fixAt = $job.fixAt }
  $script:Votes = @(); $script:Over = $false; $script:Ct = $null
  $script:St = [ordered]@{ id = ''; state = 'start'; msg = ''; away = $null; home = $null; per = ''; clk = ''; box = $null; done = $false; warn = ''; mode = ''; ct = $null; feed = @(); run = $null; result = $null }
  $J = @{ id = 't'; mode = 'ct'; read = $true; qlen = 5; left = 28; right = 13; me = $me; opp = @(); lineup = $line }; foreach ($k in $job.Keys) { $J[$k] = $job[$k] }
  Invoke-Job ([pscustomobject]$J)
  $r = $St.result; $o = Get-Out; $got = "$($St.state) $($o.home)-$($o.away) win=$($r.win) sudden=$($r.sudden)"
  if ($want.more) { $got += ' ' + (& $want.more $o) }; $late = $g.t -gt $want.by; $ok = $got -eq $want.is -and -not $late; if (-not $ok) { $script:bad++ }
  "$(if ($ok) { 'ok  ' } else { 'FAIL' }) $name`n       $got at $([math]::Round($g.t,1))s, menu key pressed $($g.pauses) times, box read while paused: $($g.read)`n       $($g.trail -join '  ')$(if (-not $ok) { "`n       expected $($want.is) before $($want.by)s" })"
}
# Quarter one runs from 0 to 300 s, then a break without a board until 325 s, then quarter two.
function Q([double]$t, $a, $h, $a2 = $a, $h2 = $h) { if ($t -lt 300) { @{ a = $a; h = $h; per = '1ST'; clk = (Clk (300 - $t)) } } elseif ($t -lt 325) { @{ a = $a2; h = $h2; per = $(if ($t -lt 303) { '1ST' } else { '2ND' }); clk = $(if ($t -lt 303) { '0.0' } else { '5:00' }); hide = $true } } else { @{ a = $a2; h = $h2; per = '2ND'; clk = (Clk ([math]::Max(0, 625 - $t))) } } }
Test-Case 'Win at the horn, the board goes away at once' { param($t) Q $t 8 21 } @{ is = 'final 21-8 win=True sudden=False'; by = 312 }
Test-Case 'Loss at the horn, the board stays at 0.0' { param($t) $n = Q $t 21 8; if ($t -ge 300 -and $t -lt 320) { $n.hide = $false }; $n } @{ is = 'final 8-21 win=False sudden=False'; by = 312 }
Test-Case 'Shot in the air at the horn turns the game' { param($t) $n = Q $t 20 19 20 22; if ($t -ge 300 -and $t -lt 310) { $n.hide = $false; if ($t -lt 301.4) { $n.h = 19 } }; $n } @{ is = 'final 22-20 win=True sudden=False'; by = 314 }
Test-Case 'Buzzer beater the board never showed, the menu header has it' { param($t) Q $t 20 19 20 22 } @{ is = 'final 22-20 win=True sudden=False'; by = 314 }
Test-Case 'Level, next bucket is mine' { param($t) $n = Q $t 18 18; if ($t -gt 352) { $n.h = 20 }; $n } @{ is = 'final 20-18 win=True sudden=True'; by = 358 }
Test-Case 'Level, next point is a free throw of theirs' { param($t) $n = Q $t 18 18; if ($t -gt 341) { $n.a = 19 }; $n } @{ is = 'final 18-19 win=False sudden=True'; by = 347 }
Test-Case 'Level through a whole quarter' { param($t) $n = Q $t 18 18; if ($t -gt 700) { $n.per = '3RD'; $n.clk = '4:10'; $n.h = 21 }; $n } @{ is = 'final 21-18 win=True sudden=True'; by = 706 }
Test-Case 'Timeout with 1.5 s left hides the board, play goes on' { param($t) if ($t -lt 298.5) { Q $t 10 12 } elseif ($t -lt 312) { @{ a = 10; h = 12; per = '1ST'; clk = '1.5'; hide = $true } } elseif ($t -lt 313.5) { @{ a = 13; h = 12; per = '1ST'; clk = (Clk (313.5 - $t)) } } else { @{ a = 13; h = 12; per = '1ST'; clk = '0.0'; hide = $true } } } @{ is = 'final 12-13 win=False sudden=False'; by = 326 }
Test-Case 'Replay at 0:40 hides the board' { param($t) $n = Q $t 9 12; if ($t -gt 260 -and $t -lt 272) { $n.hide = $true }; $n } @{ is = 'final 12-9 win=True sudden=False'; by = 312 }
Test-Case 'Misread clocks (8:24, 0:01) do not end or lengthen it' { param($t) $n = Q $t 9 12; if ($t -gt 60 -and $t -lt 60.9) { $n.clk = '8:24' }; if ($t -gt 120 -and $t -lt 120.9) { $n.clk = '0:01' }; $n } @{ is = 'final 12-9 win=True sudden=False'; by = 312 }
Test-Case 'Sudden death misread: 8 becomes 3 for a moment' { param($t) $n = Q $t 18 18; if ($t -gt 340 -and $t -lt 342) { $n.h = 13 }; if ($t -gt 360) { $n.a = 21 }; $n } @{ is = 'final 18-21 win=False sudden=True'; by = 366 }
Test-Case 'Sudden death misread upwards: the menu header says level, play goes on' { param($t) $n = Q $t 18 18; if (-not $g.paused -and $t -gt 340 -and $t -lt 341.6) { $n.h = 19 }; if ($t -gt 372) { $n.h = 20 }; $n } @{ is = 'final 20-18 win=True sudden=True'; by = 378 }
Test-Case 'Quarter length of the owner is three minutes' { param($t) if ($t -lt 180) { @{ a = 5; h = 7; per = '1ST'; clk = (Clk (180 - $t)) } } elseif ($t -lt 200) { @{ a = 5; h = 7; per = '1ST'; clk = '0.0'; hide = $true } } elseif ($t -lt 320) { @{ a = 11; h = 15; per = '2ND'; clk = (Clk (380 - $t)) } } else { @{ a = 11; h = 15; per = '2ND'; clk = '1:00' } } } @{ is = 'final 15-11 win=True sudden=False'; by = 330 } @{ qlen = 3 }
Test-Case 'Reader restarted during sudden death' { param($t) $n = @{ a = 18; h = 18; per = '2ND'; clk = '4:20' }; if ($t -gt 20) { $n.h = 21 }; $n } @{ is = 'final 21-18 win=True sudden=True'; by = 26 } @{ sd = $true }
# Four-pointers: the board of NBA 2K23 shows three points for them, the real score decides.
$note = { param($o) "board $($o.board.home)-$($o.board.away) fours $($o.team.fp) threes $($o.team.tp)" }
function F([double]$t, $a, $h, $at, $h2) { $n = Q $t $a $h; if ($t -gt $at) { $n.h = $h2 }; $n }
Test-Case 'Level on the board, a four makes it a win at the horn' { param($t) F $t 18 15 200 18 } @{ is = 'final 19-18 win=True sudden=False board 18-18 fours 1 threes 0'; by = 312; more = $note } @{ j = @('18-18') }
Test-Case 'One behind on the board, a four makes it level: sudden death, then a normal two' { param($t) if ($t -lt 350) { F $t 19 15 200 18 } else { $n = Q $t 19 20; $n } } @{ is = 'final 21-19 win=True sudden=True board 20-19 fours 1 threes 0'; by = 358; more = $note } @{ j = @('18-19') }
Test-Case 'Two behind on the board, two fours and a three: level, their basket ends it' { param($t) if ($t -lt 350) { if ($t -lt 100) { Q $t 20 9 } elseif ($t -lt 150) { Q $t 20 12 } elseif ($t -lt 200) { Q $t 20 15 } else { Q $t 20 18 } } else { Q $t 22 18 } } @{ is = 'final 20-22 win=False sudden=True board 18-22 fours 2 threes 1'; by = 358; more = $note } @{ j = @('12-20', '18-20') }
Test-Case 'The four falls at the horn and is judged late: nothing is decided before' { param($t) $n = F $t 18 15 299.5 18; if ($t -ge 300 -and $t -lt 312) { $n.hide = $false }; $n } @{ is = 'final 19-18 win=True sudden=False board 18-18 fours 1 threes 0'; by = 316; more = $note } @{ j = @('18-18'); wait = 4200 }
Test-Case 'A four at the horn the board never showed, the menu header has it' { param($t) if ($t -lt 300) { Q $t 20 17 } else { Q $t 20 20 } } @{ is = 'final 21-20 win=True sudden=False board 20-20 fours 1 threes 0'; by = 318; more = $note } @{ j = @('20-20'); wait = 1500 }
Test-Case 'A four wins sudden death' { param($t) $n = Q $t 18 18; if ($t -gt 352) { $n.h = 21 }; $n } @{ is = 'final 22-18 win=True sudden=True board 21-18 fours 1 threes 0'; by = 360; more = $note } @{ j = @('21-18') }
Test-Case 'The owner corrects a three to a four with the shortcut' { param($t) F $t 18 15 200 18 } @{ is = 'final 19-18 win=True sudden=False board 18-18 fours 1 threes 0'; by = 312; more = $note } @{ j = @('none'); fixAt = 220 }
Test-Case 'The owner takes back a four that was none' { param($t) F $t 17 15 200 18 } @{ is = 'final 18-17 win=True sudden=False board 18-17 fours 0 threes 1'; by = 312; more = $note } @{ j = @('18-17'); fixAt = 220 }
Test-Case 'Reader restarted after a four: the point is kept' { param($t) Q ($t + 220) 18 18 } @{ is = 'final 19-18 win=True sudden=False board 18-18 fours 1 threes 0'; by = 92; more = $note } @{ j = @('none'); away = 18; home = 18; plays = 6; shots = @([pscustomobject]@{ n = 5; side = 'home'; points = 3; sure = $true; four = 'four'; who = 'K1'; clock = '1ST 1:40'; h = 18; a = 18 }) }
# Fours of the other team decide just the same
Test-Case 'Ahead on the board, their four makes it level: sudden death, then my two' { param($t) if ($t -lt 350) { $n = Q $t 15 19; if ($t -gt 200) { $n.a = 18 }; $n } else { Q $t 18 21 } } @{ is = 'final 21-19 win=True sudden=True board 21-18 fours 0 threes 0'; by = 358; more = $note } @{ j = @('19-18') }
Test-Case 'Level on the board, their four at 100 seconds loses it at the horn' { param($t) $n = Q $t 15 18; if ($t -gt 200) { $n.a = 18 }; $n } @{ is = 'final 18-19 win=False sudden=False board 18-18 fours 0 threes 0'; by = 312; more = $note } @{ j = @('18-18') }
Test-Case 'One four each: level again, sudden death, their four wins it' { param($t) if ($t -lt 100) { Q $t 15 15 } elseif ($t -lt 200) { Q $t 15 18 } elseif ($t -lt 350) { Q $t 18 18 } else { Q $t 21 18 } } @{ is = 'final 19-23 win=False sudden=True board 18-21 fours 1 threes 0'; by = 358; more = $note } @{ j = @('18-15', '18-18', '18-21') }
Test-Case 'Their four at the horn is judged late: nothing is decided before' { param($t) $n = Q $t 15 18; if ($t -gt 299.5) { $n.a = 18 }; if ($t -ge 300 -and $t -lt 312) { $n.hide = $false }; $n } @{ is = 'final 18-19 win=False sudden=False board 18-18 fours 0 threes 0'; by = 316; more = $note } @{ j = @('18-18'); wait = 4200 }
# The strip under the players
Start-LiveRead ([pscustomobject]@{ lineup = $line; opp = @('Stephen Curry') }); $St.home = 8
$strip = @((W 'K. THOMPSON' .45 .877), (W '8' .546 .877), (W '3/4' .583 .877), (W 'WARRIORS' .47 .903), (W '6' .546 .903), (W '2/3' .583 .903)) | ForEach-Object { $_ }
Read-ScoreStrip $strip; Read-ScoreStrip $strip; $p = $St.players['K1']; if ($p.pts -ne 8 -or $p.fg -ne '3/4' -or $St.players.Count -ne 1) { $bad++; "FAIL strip: $($St.players | ConvertTo-Json -Compress)" } else { 'ok   Scoring strip: K. Thompson 8 points, 3/4' }
if ($bad) { "$bad failed"; exit 1 }; 'all good'
