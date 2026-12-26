# What the tracker over the game shows, worked out from the reader's status and the save. No windows here, so it can be tested anywhere.
$HudWord = @{ pts='PTS'; reb='REB'; ast='AST'; stl='STL'; blk='BLK'; tp='3PM'; fp='4PM' }
# What this game adds to the counters of the agendas. now: already happened on screen. hold: counts too if the game ended like this.
function Get-LiveCounters($s, $c) {
  $now = @{ pts=0; reb=0; ast=0; tp=0; fp=0; fpg=0; p25=0; dd=0 }; $hold = @{}
  if ($null -eq $s.home) { return @{ now=$now; hold=$hold } }
  $now.pts = [int]$s.home
  if ($s.players) { foreach ($entry in $s.players.PSObject.Properties) {
    $r = $entry.Value; if (-not $entry.Name) { continue }
    foreach ($k in 'reb','ast','tp','fp') { $now[$k] += [int]$r.$k }
    if ([int]$r.pts -ge 25) { $now.p25 = 1 }
    if (([int]$r.pts -ge 10 -and ([int]$r.reb -ge 10 -or [int]$r.ast -ge 10 -or [int]$r.stl -ge 10 -or [int]$r.blk -ge 10)) -or
        ([int]$r.reb -ge 10 -and [int]$r.ast -ge 10)) { $now.dd = 1 }
  } }
  # The scoreboard knows threes and fours nobody could be named for yet.
  if ($s.team) { foreach ($k in 'reb','ast','tp','fp') { $now[$k] = [Math]::Max([int]$now[$k],[int]$s.team.$k) } }
  if ($now.fp -ge 3) { $now.fpg = 1 }
  $kind = [string]$c.pend.m.k; $event = $kind -in 'spot','flash','wk','boss'
  $hold.play = 1; $hold.realplay = 1; if ($event) { $hold.ev = 1 }
  $d = [int]$s.home - [int]$s.away
  if ($d -gt 0) {
    $hold.win = 1; $hold.real = 1
    if ($d -ge 15) { $hold.by15 = 1 }
    if ($d -le 5) { $hold.close = 1 }
    if ($kind -in 'dom','leg','dom2') { $hold.dom = 1 }
    if ($kind -in 'tt','ct') { $hold[$kind] = 1 }
    if ($event) { $hold.evw = 1 }
    if ($kind -eq 'ct' -and $now.fp -gt 0) { $hold.fpw = 1 }
  }
  if ($s.result) { foreach ($k in @($hold.Keys)) { $now[$k] = $hold[$k] }; $hold = @{} }
  @{ now=$now; hold=$hold }
}
# Pinned objectives first, then the open agendas and evolutions of this game that are closest to done.
function Get-LiveObjectives($s, $c, [bool]$game, [int]$most = 5) {
  $live = if ($game) { Get-LiveCounters $s $c } else { @{ now=@{}; hold=@{} } }
  $seen = @{}; $pins = @(); $rest = @()
  $list = @($c.track | Where-Object { $_ } | ForEach-Object { @{ t=$_; pin=$true } })
  if ($game) { $list += @($c.pend.goals | Where-Object { $_ } | ForEach-Object { @{ t=$_; pin=$false } }) }
  foreach ($item in $list) {
    $t = $item.t; $o = $null
    if ($t.kind -eq 'agenda') {
      $key = "a/$($t.period)/$($t.id)"; if ($seen[$key]) { continue }
      $p = $c.per.($t.period); if (-not $p -or $p.id -ne $t.season -or $p.got.($t.id)) { continue }
      $goal = [Math]::Max(1,[int]$t.target); $base = [int]$c.n.($t.counter) - [int]$p.base.($t.counter)
      $gain = [int]$live.now[$t.counter]; $hold = [int]$live.hold[$t.counter]
      $v = [Math]::Max(0,[Math]::Min($goal,$base + $gain)); $w = [Math]::Max($v,[Math]::Min($goal,$base + $gain + $hold))
      $o = @{ key="$key/$($t.season)"; title=[string]$t.label; pct=100.0*$v/$goal; hold=100.0*$w/$goal; gain=[Math]::Max(0,[Math]::Min($goal,$base + $gain) - [Math]::Max(0,[Math]::Min($goal,$base))); note="$v / $goal" }
      if ($w -gt $v -and $w -ge $goal) { $o.note += if ($t.counter -in 'play','realplay','ev') { ' · done at the final buzzer' } else { ' · done if you hold on' } }
      $o.fits = $o.gain -gt 0 -or $hold -gt 0
    } elseif ($t.kind -eq 'evo' -and @($t.goals).Count) {
      $key = "e/$($t.card)"; if ($seen[$key]) { continue }
      $parts = @(); $pct = 0.0; $won = 0.0; $gain = 0; $row = if ($game -and $s.players) { $s.players.($t.card) }
      foreach ($g in $t.goals) {
        $goal = [Math]::Max(1,[int]$g.target); $base = [int]$c.cs.($t.card).($g.key) - [int]$g.start
        $add = if ($g.key -eq 'w') { [int]$live.now['win'] } else { [int]$row.($g.key) }; if ($g.key -ne 'w') { $gain += $add }
        $v = [Math]::Max(0,[Math]::Min($goal,$base + $add)); $pct += 100.0*$v/$goal; $won += 100.0*[Math]::Min($goal,$v + $(if ($g.key -eq 'w') { [int]$live.hold['win'] } else { 0 }))/$goal
        $parts += "$v/$goal $($g.label)"
      }
      $n = @($t.goals).Count; $o = @{ key="$key/$($t.targetOvr)"; title=[string]$t.label; pct=$pct/$n; hold=$won/$n; gain=$gain; note=($parts -join ' · ') + " → $($t.targetOvr) OVR"; fits=$gain -gt 0 }
    }
    if (-not $o) { continue }; $seen[$key] = $true; $o.done = $o.pct -ge 99.999; $o.pin = $item.pin
    if ($item.pin) { $pins += $o } else { $rest += $o }
  }
  $rest = @($rest | Sort-Object @{ e={ if ($_.done) { 0 } elseif ($_.fits) { 1 } else { 2 } } }, @{ e={ -$_.hold } })
  $all = @($pins + $rest); if ($all.Count -gt $most) { $all = $all[0..($most-1)] }
  ,$all
}
# The best lines of both teams for the tracker: the opponent's top two under mine.
function Get-BothLines($s) {
  $foes = Get-LiveLines $s 2 'rivals'; foreach ($r in $foes) { $r.foe = $true; $r.hot = $false }
  $mine = Get-LiveLines $s $(if ($foes.Count) { 3 } else { 4 }); ,@(@($mine) + @($foes))
}
# The best lines of my own players, at most four, or of the other team ('rivals').
function Get-LiveLines($s, [int]$most = 4, [string]$from = 'players') {
  if (-not $s.$from) { return ,@() }
  $rows = @($s.$from.PSObject.Properties | Where-Object { $_.Name -and $_.Value.name } | ForEach-Object {
    $r = $_.Value; $bits = @(); foreach ($k in 'reb','ast','stl','blk','tp','fp') { if ([int]$r.$k -gt 0) { $bits += "$($r.$k) $($HudWord[$k])" } }
    if ($r.fg) { $bits = @("$($r.fg) FG") + $bits }
    @{ id=$_.Name; name=[string]$r.name; pts=[int]$r.pts; line=($bits -join '  '); hot=($s.hot -eq $_.Name); score=[int]$r.pts + .6*[int]$r.reb + .8*[int]$r.ast + ([int]$r.stl + [int]$r.blk) }
  } | Sort-Object @{ e={ -$_.score } })
  if ($rows.Count -gt $most) { $rows = $rows[0..($most-1)] }; ,$rows
}
# One look at everything: which face the tracker wears, its texts and the moments worth a banner.
function Get-HudView($s, $c) {
  $mine = $s.id -and $c.pend.id -eq $s.id
  $game = $mine -and $null -ne $s.home -and $s.state -in 'playing','reading','final' -and -not ($s.done -and $s.state -ne 'final')
  $v = @{ game=[bool]$game; mood='idle'; pill='READY'; me=$(if ($c.name) { [string]$c.name } else { 'MyTEAM' }); opp=$(if ($mine -and $c.pend.name) { [string]$c.pend.name } else { 'Opponent' }); home=$null; away=$null; clock='Start a matchup in MyTEAM Revival'; bar=-1; say=''; plate='' }
  if ($mine -and -not $game -and -not $s.done) { $v.mood = 'wait'; $v.pill = 'LOADING'; $v.clock = if ($s.guest) { 'Waiting for your opponent to join' } elseif ($s.state -eq 'you') { 'NBA 2K23 needs an answer from you' } else { 'Waiting for tip-off' } }
  if ($game) {
    # Four-pointers count here. The game puts three points on its own board for them, so from the first one on the two differ.
    if ($s.board -and ([int]$s.board.home -ne [int]$s.home -or [int]$s.board.away -ne [int]$s.away)) { $v.plate = "REAL SCORE  ·  NBA 2K23 shows $($s.board.home)-$($s.board.away)" }
    $v.home = [int]$s.home; $v.away = [int]$s.away; $v.clock = (@($s.per,$s.clk) | Where-Object { $_ }) -join '  '; $v.mood = 'live'; $v.pill = 'LIVE'
    if ($s.mode -eq 'tt') { $v.clock = 'First to 21' }
    if ($s.ct) {
      if ($s.ct.phase -in 'play','crunch') { $v.bar = [Math]::Max(0.0,[Math]::Min(1.0,[double]$s.ct.left/300.0)) }
      if ($s.ct.phase -eq 'crunch') { $v.mood='crunch'; $v.pill='CRUNCH TIME'; $v.say = if ($v.home -eq $v.away) { 'All square. The next stop matters.' } elseif ($v.home -gt $v.away) { "Up $($v.home-$v.away). Run the clock." } else { "Down $($v.away-$v.home). Push it." } }
      if ($s.ct.phase -eq 'buzzer') { $v.mood='crunch'; $v.pill='TIME IS UP'; $v.say='Checking the final score' }
      if ($s.ct.phase -eq 'sudden') { $v.mood='sudden'; $v.pill='SUDDEN DEATH'; $v.say='NEXT BUCKET WINS'; $v.bar = 0 }
    }
    if ($s.state -eq 'reading') { $v.pill='BOX SCORE'; $v.mood='read'; $v.say='Reading every stat line. Leave the controller for a moment.' }
    if ($s.result) { $v.mood = if ($s.result.win) { 'won' } else { 'lost' }; $v.pill = 'FINAL'; $v.home=[int]$s.result.home; $v.away=[int]$s.result.away; $v.clock = if ($s.result.sudden) { 'Sudden death' } else { 'Final' }; $v.bar = -1 }
    elseif (-not $v.say -and $s.run -and [int]$s.run.pts -ge 7) { $v.say = if ($s.run.side -eq 'home') { "You are on a $($s.run.pts)-0 run" } else { "$($v.opp) on a $($s.run.pts)-0 run" } }
    elseif (-not $v.say -and @($s.feed).Count) { $f = @($s.feed)[-1]; $v.say = "+$($f.pts) $(if ($f.side -eq 'home') { $v.me } else { $v.opp })  ·  $($f.clk)" }
  }
  $v
}
# Moments since the last look, in the order they happened. $m keeps what was announced already.
function Get-HudMoments($s, $c, $goals, $m) {
  $out = @(); if (-not $s.id -or $c.pend.id -ne $s.id) { return ,$out }
  if ($m.id -ne $s.id) { $m.Clear(); $m.id = $s.id; $m.fresh = $true }
  $say = { param($k, $v) if (-not $m[$k]) { $m[$k] = $true; if (-not $m.fresh) { $v } } }
  if ($s.ct.phase -eq 'crunch' -and [int]$s.ct.left -le 60) { $out += & $say 'crunch' @{ kind='toast'; tone='crunch'; head='CRUNCH TIME'; text='Last minute. A level score means sudden death.' } }
  if ($s.ct.phase -eq 'sudden') { $x = & $say 'sudden' @{ kind='sudden' }; if ($m.fresh) { $x = @{ kind='sudden' } }; $out += $x }
  # A shot from behind the four-point line. The stage plays it with the shooter's card, so the name gets a moment to show up.
  $ms = ([DateTime]::UtcNow.Ticks - 621355968000000000) / 10000
  foreach ($f in @($s.fours)) { if (-not $f) { continue }; $at = [double](@($s.feed) | Where-Object { $_.n -eq $f.n } | Select-Object -Last 1).t; if ($f.who -or $m.fresh -or $ms - $at -gt 3500) { if ($f.side -eq 'away') { $out += & $say "four/$($f.n)" @{ kind='toast'; tone='bad'; head='THEY HIT A FOUR'; text="$(if ($f.name) { [string]$f.name } else { 'The shot' }) from behind the four-point line. It is $($s.home)-$($s.away)." }; continue }; $out += & $say "four/$($f.n)" @{ kind='four'; n=[int]$f.n; who=[string]$f.who; name=[string]$f.name } } }
  if ($s.run -and [int]$s.run.pts -ge 8) {
    $mine = $s.run.side -eq 'home'
    $out += & $say "run/$($s.run.side)/$([math]::Floor([int]$s.run.pts/8))" @{ kind='toast'; tone=$(if ($mine) { 'good' } else { 'bad' }); head="$($s.run.pts)-0 RUN"; text=$(if ($mine) { 'You are rolling.' } else { 'Time for a stop.' }) }
  } else { foreach ($k in @($m.Keys | Where-Object { $_ -like 'run/*' })) { $m.Remove($k) } }
  foreach ($o in @($goals)) { if ($o -and $o.done) { $out += & $say "g/$($o.key)" @{ kind='toast'; tone='gold'; head='OBJECTIVE COMPLETE'; text=$o.title } } }
  if ($s.result) { $x = & $say 'result' @{ kind='result' }; if ($m.fresh -and ([DateTimeOffset]::UtcNow.ToUnixTimeSeconds() - [int64]$s.result.at) -lt 12) { $x = @{ kind='result' } }; $out += $x }
  $m.fresh = $false
  ,@($out | Where-Object { $_ })
}
