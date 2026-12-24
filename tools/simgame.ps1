param([int]$SL = 3, [int]$SR = 13, [int]$WL = 22, [int]$WR = 13, [string]$Boot = 'film,film,film,title,notice,main', [string]$Mode = 'normal',[string]$Diff='',[string]$Qmin='',[int]$CurD=3,[int]$CurQ=4,[string]$Mem='',[string]$Mis='',[string]$MyName='',[switch]$Moved)
$Case = $Mode   # the reader keeps its own $Mode
$Root = Split-Path -Parent $PSScriptRoot; New-Item -ItemType Directory -Force -Path (Join-Path $Root "save") | Out-Null
. (Join-Path $Root "auto.ps1") -Root $Root -Lib
if(Test-Path $GsFile){Remove-Item $GsFile}; if($Mem){[IO.File]::WriteAllText($GsFile,$Mem)}
$me='Dominique Wilkins','Scottie Pippen','Zion Williamson','Paolo Banchero','Joel Embiid','David Robinson','Paul George','Karl-Anthony Towns','Stephen Curry'
$op='Jalen Green','Kevin Porter Jr.','Jabari Smith Jr.','Tari Eason','Alperen Sengun','Eric Gordon','Clint Capela'
$g=@{ boot=[Collections.ArrayList]@($Boot -split ','); i=0; scr=''; sel=0; pn=0; l=$SL; r=$SR; cat='CURRENT NBA TEAMS'; side='right'; pm=1; row=0; box='right'; t=0; ms=0; score=0; n=0; keys=@{}; d=$CurD; q=$CurQ; srow=0 }
$g.scr=$g.boot[0]
# The game's own list: the 30 teams, then two USA teams, then the 76ers again. Mode blindteam: the wanted away team has a name nobody can read.
$Ring=@($Teams)+'2016 USA Basketball'+'2012 USA Basketball'
# An owner's team name, in the same place or sorted elsewhere in the list.
$Want=$WR; if($MyName){ $Ring=@($Ring); if($Moved){ $L=[Collections.ArrayList]@($Ring); $L.RemoveAt($WR); $L.Insert(17,$MyName); $Ring=@($L); $WR=17; if($WL -gt $Want -or $WL -lt 17){}else{$WL++} } else { $Ring[$WR]=$MyName } }
function Ring-Name($i){ if($Case -eq 'blindteam' -and $i -eq $WL){'....'}else{$Ring[$i].ToUpper()} }
function W($t,$x,$y){ foreach($w in ($t -split ' ')){ @{t=$w;x=$x;y=$y;w=.02;h=.02}; $x+=.03 } }
function Wait-Ms([int]$ms){ $g.ms+=$ms; if($g.scr -eq 'film' -or $g.scr -eq 'load'){ $g.t+=$ms; if($g.scr -eq 'load' -and $g.t -gt 32000){$g.scr='play';$g.t=0} }; if($g.scr -eq 'play'){ $g.t+=$ms; if($g.t -gt 60000){$g.scr=$(if($Case -eq 'crashend'){'board'}else{'after'});$g.t=0;$g.pm=$(if($Case -eq 'far'){1}else{4})} }; if($g.scr -eq 'board'){$g.t+=$ms;if($g.t -gt 14000){$g.scr='dead'} } }
function Get-Ms { $g.ms }
function Test-Stop{$false}; function Test-Game{ $g.scr -ne 'dead' -and -not ($Case -eq 'crash' -and $g.scr -eq 'play' -and $g.t -gt 20000) }
function Save-Picture($n){}; function Save-Beat{}; function Write-Seen($t){}; function Save-Status{ $k="$($St.state) $($St.msg)"; if($k -ne $script:lk){$script:lk=$k;"   [$([int]($g.ms/1000))s] $k $($St.away)-$($St.home)"|Out-Host} }
$stat=@{right=@(@('D. Robinson',20),@('S. Pippen',18),@('P. George',11),@('K. Towns',9),@('P. Banchero',8),@('Z. Williamson',8),@('J. Embiid',6),@('D. Wilkins',4),@('S. Curry',3));left=@(@('J. Green',21),@('K. Porter Jr.',17),@('A. Sengun',12),@('J. Smith Jr.',10),@('T. Eason',7),@('E. Gordon',5),@('C. Capela',2))}
function Read-Box($W,$E){ $k=$stat[$g.box]; $f=[math]::Max(0,[math]::Min($g.row-2,$k.Count-3)); for($i=$f;$i -lt [math]::Min($f+3,$k.Count);$i++){ $b='';$n=$k[$i][0]; if($i -eq $g.row){$n='zee';$b=$(if($g.box -eq 'right'){$me}else{$op})|?{$_.EndsWith(($k[$i][0] -split ' ',2)[1])}|select -First 1;$b="$b".ToUpper()}; [ordered]@{n=$n;big=$b;min='9';pts="$($k[$i][1])";reb='1';ast='1';stl='0';blk='0';to='0';fg='1-2';tp='0-1';ft='0-0'} } }
function Read-Head($W,$E){ if($g.scr -eq 'after'){@{away='74';home='87';q='4';t='0:00'}}else{@{away='10';home='12';q='2';t='1:00'}} }
$eye=New-Object psobject; $eye|Add-Member ScriptMethod Bright { param($a,$b,$c,$d,$m) if($g.scr -eq 'features'){if($a -eq .105){return .9}else{return 0}}; if($g.scr -eq 'settings'){ if(($b -lt .2 -and $g.srow -eq 0) -or ($b -gt .2 -and $g.srow -eq 1)){return .95}else{return 0} }; if($a -gt .5){ if($g.side -eq 'right'){.2}else{0} }else{ if($g.side -eq 'left'){.2}else{0} } }
function Look { $w=@(switch($g.scr){
  'film'{W 'Visual Concepts' .4 .5} 'title'{W 'PRESS ANY BUTTON' .4 .8} 'notice'{W 'Unable to connect to the server right now please try again later you can still play offline modes in the meantime' .02 .4; W 'OK' .5 .6}
  'legal'{W 'TERMS OF SERVICE ACCEPT' .3 .5}
  'main'{ W 'MyCAREER' .15 .3; W 'MyTEAM' .15 .38; W 'PLAY NOW' .15 .54; W 'MyLEAGUE' .15 .62; W 'FEATURES' .15 .7; W 'EXIT' .15 .87; if($g.sel -eq 3){W 'Play exhibition games, Blacktop, 2KU' .08 .175}elseif($g.sel -eq 5){W 'Customize your NBA 2K23 experience.' .08 .175}else{W 'Earn, compete, and level-up' .08 .175} }
 'features'{W 'SETTINGS' .13 .28; W 'CPU / USER SLIDERS' .25 .29; W 'COACH SETTINGS' .13 .45; W 'KEY BINDING' .13 .61; W 'PLAYER DNA' .4 .61; W 'Main Menu' .13 .79}
 'settings'{W 'Game Difficulty' .275 .177; W $(if($Mis){$Mis}else{$Levels[$g.d]}) .622 .177; W 'Quarter Length' .275 .246; W "$($g.q) Minutes" .622 .246; W 'Fatigue On Injuries' .28 .31}
  'playnow'{W 'PLAY NOW' .1 .08; W 'Main Menu' .1 .875}
  'teams'{W $g.cat .2 .264; W (Ring-Name $g.l) .15 .294; W $g.cat .66 .264; W (Ring-Name $g.r) .66 .294; W 'Start Game Uniforms Random Team' .07 .956; if($Case -ne 'roster'){ W 'WILKINS' .64 .46; W 'PIPPEN' .64 .537; W 'WILLIAMSON' .66 .61}else{W 'WESTBROOK' .64 .46;W 'DAVIS' .64 .537} }
  'load'{W 'x' .5 .5} 'play'{W 'crowd' .5 .5}
  {$_ -in 'after','pause'}{W 'QTR' .31 .04; W 'TIME' .36 .04; W 'QUIT' .3 .27; if($g.pm -eq 4){W 'GAME STATS' .37 .2625}else{W 'GAME STATS' (.37+.1117*(4-$g.pm)) .277}}
  'box'{W $(if($g.box -eq 'right'){$Ring[$g.r]}else{$Ring[$g.l]}).Split(' ')[-1].ToUpper() .165 .583; W 'TOTAL GAME' .45 .583; W 'REB AST INJURY' .28 .65} }); @{W=$w;E=$eye} }
function Look-Bug { if($g.scr -eq 'board'){return Read-Bug @((W 'CLE' .838 .75),(W 'LAL' .907 .75),(W '74' .838 .79),(W '87' .907 .79),(W 'FINAL' .872 .932))}; if($g.scr -ne 'play'){return $null}; if([int]($g.t/9000)%3 -eq 1){return $null}; $s=[int]($g.t/1500); @{away=$s;home=$s+3;per='3RD';clk='1:00'} }
function Press($k){ if($k -eq "settingsback"){$k="back"}; $g.n++; $g.keys[$k]++; switch($g.scr){
  {$_ -in 'film','title','notice'}{ if($k -eq 'go'){ $g.i++; $g.scr=$g.boot[$g.i]; $g.t=0 } }
  'main'{ if($k -eq 'down'){if($g.sel -eq 5 -and -not $g.sub){$g.sub=1}else{$g.sel=($g.sel+1)%8;$g.sub=0}}; if($k -eq 'up'){if($g.sub){$g.sub=0}else{$g.sel=($g.sel+7)%8}}; if($k -eq 'go'){ if($g.sel -eq 5){$g.scr='features'}elseif($g.sel -ne 3){throw 'ENTERED WRONG MODE'}else{$g.scr='playnow'} } }
 'features'{ if($k -eq 'go'){$g.scr='settings';$g.srow=0}; if($k -eq 'back'){$g.scr='main'} }
 'settings'{ if($k -eq 'down'){$g.srow++}; if($k -eq 'up'){$g.srow=[math]::Max(0,$g.srow-1)}; if($k -eq 'back'){$g.scr='features'}; if($k -in 'left','right'){ $s=$(if($k -eq 'right'){1}else{-1}); if($g.srow -eq 0){$g.d=($g.d+$s+6)%6}elseif($g.srow -eq 1){$g.q=[math]::Max(1,[math]::Min(12,$g.q+$s))}else{throw 'WRONG SETTING'} } }
  'playnow'{ if($k -eq 'go'){$g.scr='teams'} }
  'teams'{ switch($k){ 'left'{$g.side=@{right='middle';middle='left';left='left'}[$g.side]} 'right'{$g.side=@{left='middle';middle='right';right='right'}[$g.side]} 'next'{if($g.side -eq 'left'){$g.l=($g.l+1)%32}elseif($g.side -eq 'right'){$g.r=($g.r+1)%32}} 'prev'{if($g.side -eq 'left'){$g.l=($g.l+31)%32}elseif($g.side -eq 'right'){$g.r=($g.r+31)%32}} 'prevcat'{$g.cat='CURRENT NBA TEAMS'} 'go'{ if($g.l -ne $WL -or $g.r -ne $WR -or $g.side -ne 'right'){throw "STARTED WRONG $($g.l) $($g.r) $($g.side)"}; $g.scr='load';$g.t=0 } } }
  {$_ -in 'after','pause'}{ if($k -eq 'right'){$g.pm=[math]::Min(6,$g.pm+1)}; if($k -eq 'left'){$g.pm=[math]::Max(0,$g.pm-1)}; if($k -eq 'go' -and $g.pm -ne 4){throw 'WRONG MENU ITEM'}; if($k -eq 'go'){$g.scr='box';$g.row=0} }
  'box'{ if($k -eq 'up'){$g.row=[math]::Max(0,$g.row-1)}; if($k -eq 'down'){$g.row=[math]::Min($g.row+1,$stat[$g.box].Count-1)}; if($k -eq 'next'){$g.box=$(if($g.box -eq 'right'){'left'}else{'right'})}; if($k -eq 'back'){$g.scr='after'} } } }
if($Case -eq 'cat'){$g.cat='CLASSIC NBA TEAMS'}
if($Case -eq 'read'){$g.scr='after';$g.pm=4;$g.l=$WL;$g.r=$WR}
if($Case -like 'guest*'){ $script:gt=-1; $script:Bot=0
 $eye|Add-Member -Force ScriptMethod Bright { param($a,$b,$c,$d,$m) if($g.scr -ne 'teams'){ if($g.scr -eq 'features'){if($a -eq .105){return .9}else{return 0}}; if($g.scr -eq 'settings'){ if(($b -lt .2 -and $g.srow -eq 0) -or ($b -gt .2 -and $g.srow -eq 1)){return .95}else{return 0} }; return 0 }; if($a -gt .5){ if($g.side -eq 'right'){.2}else{0} }else{ if($g.side -eq 'left' -or ($script:gt -ge 0 -and $g.ms-$script:gt -gt 40000)){.2}else{0} } }
 function Get-Clip { if($script:gt -lt 0){$script:gt=$g.ms; $script:kn=$g.n}; if($g.ms-$script:gt -gt 60000 -and $g.scr -eq 'teams'){ if($g.n -ne $script:kn){throw 'PRESSED A KEY WHILE WAITING'}; $g.scr='load'; $g.t=0 }; if($Case -eq 'guestbad'){'https://evil.example/remoteplay/1'}elseif($g.ms-$script:gt -gt 20000){if($Case -eq 'guestlong'){'https://store.steampowered.com/steamlink/connect/42?appid=1919590&a=b%3D'}else{'my link: https://s.team/remoteplay/connect/42 '}}else{'old text'} } }
$J=@{id='t';read=($Case -eq 'read');away=22;home=80;left=$WL;right=$Want;teamName=$MyName;me=$me;opp=$op}
$J|%{ if($Diff -ne ''){$_.diff=[int]$Diff}; if($Qmin -ne ''){$_.qlen=[int]$Qmin} }
if($Case -like 'guest*'){ $J.guest='player_b'; $J.foeName='Rival City Kings'; $Ring[$WL]='Rival City Kings' }
Invoke-Job ([pscustomobject]$J)
"SETTINGS now $($Levels[$g.d]) $($g.q) min, visits $($script:SetTry), warn '$($St.warn)', mem $(if(Test-Path $GsFile){[IO.File]::ReadAllText($GsFile)})"
"RESULT $($St.state) done=$($St.done) $($St.away)-$($St.home) sum=$($St.sum) rows=$(@($St.box|%{@($_).Count}) -join '/') keys=$($g.n) time=$([int]($g.ms/1000))s"
if($St.box){ ($St.box[0]|%{"$($_.n) $($_.pts)"}) -join ', '; ($St.box[1]|%{"$($_.n) $($_.pts)"}) -join ', ' }
if($Case -like 'guest*'){ "INVITE '$($St.invite)' guest=$($St.guest)" }
