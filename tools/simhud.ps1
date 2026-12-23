# Checks what the tracker over the game would show for made-up games. Runs without Windows: pwsh tools/simhud.ps1
$Root = Split-Path -Parent $PSScriptRoot; . (Join-Path $Root 'app/live-hud.ps1')
$bad = 0; function Is($name, $got, $want) { if ("$got" -eq "$want") { "ok   $name" } else { $script:bad++; "FAIL $name`: got '$got', wanted '$want'" } }
function J($t) { $t | ConvertFrom-Json }
$c = J '{"name":"Night Shift","n":{"pts":1060,"win":10,"play":20,"ct":3},"per":{"d":{"id":"D1","base":{"pts":1000,"win":9,"play":19,"ct":3},"got":{"old":1}}},"cs":{"K1":{"pts":30,"w":1}},
 "track":[{"kind":"agenda","id":"ds1","period":"d","season":"D1","label":"Score 80 points","counter":"pts","target":80},{"kind":"agenda","id":"old","period":"d","season":"D1","label":"Claimed","counter":"pts","target":80},{"kind":"evo","card":"K1","label":"Klay evolution","targetOvr":88,"goals":[{"key":"pts","label":"points","start":10,"target":40},{"key":"w","label":"wins","start":1,"target":1}]}],
 "pend":{"id":"g1","name":"Lakers","m":{"k":"ct"},"goals":[{"kind":"agenda","id":"ds1","period":"d","season":"D1","label":"Score 80 points","counter":"pts","target":80},{"kind":"agenda","id":"dc1","period":"d","season":"D1","label":"Win a Clutch Time game","counter":"ct","target":1},{"kind":"agenda","id":"dw2","period":"d","season":"D1","label":"Win 3 games","counter":"win","target":3}]}}'
$s = J '{"id":"g1","state":"playing","mode":"ct","home":12,"away":9,"per":"1ST","clk":"2:31","done":false,"players":{"K1":{"name":"Klay Thompson","pts":8,"fg":"3/4"}},"ct":{"phase":"play","left":151},"feed":[{"n":1,"side":"home","pts":3,"clk":"1ST 2:35","score":"12-9"}],"run":{"side":"home","pts":3},"shots":[]}'
$m = @{}
$o = Get-LiveObjectives $s $c $true
Is 'four objectives, no doubles, nothing claimed' $o.Count 4
Is 'points count live' $o[0].note '72 / 80'
Is 'evolution counts live points' $o[1].note "28/40 points · 0/1 wins → 88 OVR"
Is 'win is shown as what it would be' $o[2].note '0 / 1 · done if you hold on'
Is 'held win fills the ghost bar' $o[2].hold 100
$v = Get-HudView $s $c; Is 'live view' "$($v.pill) $($v.home)-$($v.away) $($v.clock) | $($v.say)" 'LIVE 12-9 1ST  2:31 | +3 Night Shift  ·  1ST 2:35'
Is 'clock bar' ([math]::Round($v.bar,2)) 0.5
Is 'nothing to announce at first' (Get-HudMoments $s $c $o $m).Count 0
$s.home = 20; $s.run.pts = 11; $o = Get-LiveObjectives $s $c $true; $x = Get-HudMoments $s $c $o $m
Is 'run and objective announced' (($x | ForEach-Object { $_.head }) -join ',') '11-0 RUN,OBJECTIVE COMPLETE'
Is 'only once' (Get-HudMoments $s $c $o $m).Count 0
$s.ct = J '{"phase":"crunch","left":58}'; Is 'last minute' (Get-HudMoments $s $c $o $m)[0].head 'CRUNCH TIME'
$s.away = 20; $s.ct = J '{"phase":"sudden","left":0,"sd":true}'; Is 'sudden death' "$((Get-HudMoments $s $c $o $m)[0].kind) $((Get-HudView $s $c).say)" 'sudden NEXT BUCKET WINS'
$s.home = 22; $s | Add-Member result (J "{`"win`":true,`"home`":22,`"away`":20,`"sudden`":true,`"at`":$([DateTimeOffset]::UtcNow.ToUnixTimeSeconds())}")
Is 'result' "$((Get-HudMoments $s $c $o $m)[0].kind) $((Get-HudView $s $c).pill) $((Get-HudView $s $c).clock)" 'result FINAL Sudden death'
$o = Get-LiveObjectives $s $c $true; Is 'the win counts now' ($o | Where-Object { $_.title -like 'Win a Clutch*' }).note '1 / 1'
# Four-pointers: own counters, never among the threes, announced once and with a name.
$s = J '{"id":"g2","state":"playing","mode":"ct","home":14,"away":9,"done":false,"players":{"K1":{"name":"Klay Thompson","pts":8,"tp":1,"fp":2}},"team":{"tp":2,"fp":3,"reb":5,"ast":2,"stl":0,"blk":0},"feed":[],"fours":[]}'; $c.pend.id = 'g2'; $m = @{}; $n = (Get-LiveCounters $s $c)
Is 'threes and fours apart' "$($n.now.tp) $($n.now.fp) $($n.now.fpg) $($n.hold.fpw) $($n.now.reb)" '2 3 1 1 5'; $null = Get-HudMoments $s $c @() $m
$t = [int64](([DateTime]::UtcNow.Ticks - 621355968000000000) / 10000); $s.feed = @(@{ n=4; t=$t }); $s.fours = @(@{ n=4; who=''; name='' }); Is 'a four waits for its name' (Get-HudMoments $s $c @() $m).Count 0
$s.fours[0].who = 'K1'; $s.fours[0].name = 'Klay Thompson'; $x = Get-HudMoments $s $c @() $m; Is 'four announced' "$($x[0].kind) $($x[0].name)" 'four Klay Thompson'; Is 'four only once' (Get-HudMoments $s $c @() $m).Count 0
$s | Add-Member board (J '{"home":11,"away":9}'); Is 'the game shows another score' (Get-HudView $s $c).plate 'REAL SCORE  ·  NBA 2K23 shows 11-9'; $s.board.home = 14; Is 'the same score needs no note' (Get-HudView $s $c).plate ''
$s.fours = @(@{ n=6; side='away'; who='L1'; name='LeBron James' }); $x = Get-HudMoments $s $c @() $m; Is 'their four is a short note' "$($x.Count) $($x[0].kind) $($x[0].tone) $($x[0].text)" '1 toast bad LeBron James from behind the four-point line. It is 14-9.'; Is 'said once' (Get-HudMoments $s $c @() $m).Count 0
$s | Add-Member rivals ('{"L1":{"name":"LeBron James","pts":7,"fp":1},"L2":{"name":"Glen Rice","pts":2},"L3":{"name":"Nick Van Exel","pts":0}}' | ConvertFrom-Json); $x = Get-BothLines $s; Is 'both teams in the tracker' (($x | ForEach-Object { "$($_.name) $($_.pts) $([bool]$_.foe)" }) -join ', ') 'Klay Thompson 8 False, LeBron James 7 True, Glen Rice 2 True'; Is 'my agendas ignore their four' (Get-LiveCounters $s $c).now.fp 3
$c.pend = $null; Is 'after collecting: idle' (Get-HudView $s $c).pill 'READY'; Is 'after collecting: pins only' (Get-LiveObjectives $s $c $false).Count 2
if ($bad) { "$bad failed"; exit 1 }; 'all good'
