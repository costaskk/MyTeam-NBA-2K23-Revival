param([string]$Boot='film,title,main',[int]$Target=21,[string]$Mode='tt',[int]$Qlen=300,[string]$Tie='no',[int]$Lag=0,[string]$Who='',[int]$Dead=0,[string]$Diff='',[string]$Qmin='',[int]$CurD=3,[int]$CurQ=4,[string]$Mem='',[string]$Mis='')
$Case = $Mode   # the reader keeps its own $Mode
$Root = Split-Path -Parent $PSScriptRoot; New-Item -ItemType Directory -Force -Path (Join-Path $Root "save") | Out-Null
. (Join-Path $Root "auto.ps1") -Root $Root -Lib
if(Test-Path $GsFile){Remove-Item $GsFile}; if($Mem){[IO.File]::WriteAllText($GsFile,$Mem)}
$me='Dominique Wilkins','Scottie Pippen','Zion Williamson'; $op='Chris Paul','Luke Walton','Brandon Miller'
$list='Scottie Pippen','Chris Paul','Brandon Miller','Dominique Wilkins','Zion Williamson','Luke Walton','Ish Smith','Grayson Allen','Brent Barry','Christian Braun','Chimezie Metu','Jaden Hardy','Thomas Bryant'
if($Who){ $me[2]=$Who; $list[4]=$(if($Who -eq 'Yao Ming'){'Ming Yao'}else{'Xqzw Vvkj'}) }
if($Case -eq 'ct'){ $me='Stephen Curry','Klay Thompson','Michael Jordan','Scottie Pippen','Shaquille Oneal'; $op='LaMelo Ball','Manu Ginobili','Paul George','Lauri Markkanen','Dwight Howard' }
$g=@{boot=[Collections.ArrayList]@($Boot -split ',');i=0;scr='';sel=0;tile=0;bt=0;side='middle';cond=$Target;crow=0;row=0;team=0;picks=@();ms=0;t=0;pm=1;box='right';brow=0;n=0;busy=0;home=0;away=0;d=$CurD;q=$CurQ;srow=0}
$g.scr=$g.boot[0]
function W($t,$x,$y){ foreach($w in ($t -split ' ')){ @{t=$w;x=$x;y=$y;w=.02;h=.02}; $x+=.03 } }
function Wait-Ms([int]$ms){ $g.ms+=$ms; $g.t+=$ms; if($Dead -and $g.scr -eq 'btpick' -and $g.ms -gt 260000){$g.scr='load';$g.t=0}; if($g.scr -eq 'load' -and $g.t -gt 30000){$g.scr='play';$g.t=0}; if($Case -eq 'tt' -and $g.scr -eq 'play' -and $g.t -gt 70000){$g.scr='after';$g.pm=2;$g.home=22;$g.away=20} }
function Get-Ms{$g.ms}; function Test-Stop{$false}; function Test-Game{$true}; function Save-Picture($n){}; function Save-Beat{}; function Write-Seen($t){}
function Save-Status{ $k="$($St.state) $($St.msg)"; if($k -ne $script:lk){$script:lk=$k;"   [$([int]($g.ms/1000))s] $k $($St.away)-$($St.home)"|Out-Host} }
function Show-Launcher{ '   launcher to front'|Out-Host }
$eye=New-Object psobject; $eye|Add-Member ScriptMethod Bright { param($a,$b,$c,$d,$m) if($g.scr -eq 'features'){if($a -eq .105){return .9}else{return 0}}; if($g.scr -eq 'settings'){ if(($b -lt .2 -and $g.srow -eq 0) -or ($b -gt .2 -and $g.srow -eq 1)){return .95}else{return 0} };
 switch($g.scr){ 'playnow'{ $i=[array]::IndexOf(@(.085,.235,.387,.540),$a); if($i -eq $g.tile){.9}else{.05} } 'btmenu'{ $i=[array]::IndexOf(@(.095,.270,.435,.625,.785),$a); if($i -eq $g.bt){.9}else{.05} } 'btrules'{ if($g.crow -eq 1){.9}else{0} }
 'btpick'{ $r=[math]::Round((($b+$d)/2-.136)/.0375); if($a -gt .1){ if($r -eq $g.row){.95}else{.02} } else { if($g.picks -contains $r){.0}else{.3} } } 'teams'{ if($a -gt .5){.2}else{0} } default{0} } }
function Read-Box($W,$E){ $k=$(if($g.box -eq 'right'){$me}else{$op}); for($i=0;$i -lt $k.Count;$i++){ $p=$k[$i].Split(' ',2); [ordered]@{n="$($p[0][0]). $($p[1])";big='';min='9';pts="$(@(10,8,4,3,2)[$i])";reb='1';ast='1';stl='0';blk='0';to='0';fg='1-2';tp='0-1';ft='0-0'} } }
function Read-Head($W,$E){ @{away="$($g.away)";home="$($g.home)";q='2';t='3:00'} }
$PN='VISUAL'
function Look { if($g.scr -eq 'load'){return @{W=@();E=$eye}}; $w=@(switch($g.scr){
 'film'{W 'Visual Concepts' .4 .5} 'title'{W 'PRESS ANY BUTTON' .4 .8}
 'main'{ W 'MyCAREER' .15 .3; W 'MyTEAM' .15 .38; W 'FEATURES' .15 .7; W 'EXIT' .15 .87; if($g.sel -eq 3){W 'Play exhibition games, Blacktop, 2KU' .08 .175}elseif($g.sel -eq 5){W 'Customize your NBA 2K23 experience.' .08 .175}else{W 'Earn, compete' .08 .175} }
 'features'{W 'SETTINGS' .13 .28; W 'CPU / USER SLIDERS' .25 .29; W 'COACH SETTINGS' .13 .45; W 'KEY BINDING' .13 .61; W 'PLAYER DNA' .4 .61; W 'Main Menu' .13 .79}
 'settings'{W 'Game Difficulty' .275 .177; W $(if($Mis){$Mis}else{$Levels[$g.d]}) .622 .177; W 'Quarter Length' .275 .246; W "$($g.q) Minutes" .622 .246; W 'Fatigue On Injuries' .28 .31}
 'playnow'{W 'PLAY NOW' .1 .08; W 'QUICK PLAY' .12 .6; W 'WNBA' .27 .67; W '2KU' .42 .64; W 'BLACKTOP' .6 .63; W 'Main Menu' .1 .875}
 'btmenu'{W 'PLAY NOW BLACKTOP' .1 .08; W 'ONE VS ONE' .1 .68; W 'TWO VS TWO' .27 .68; W 'THREE VS THREE' .44 .68; W 'FIVE VS FIVE' .79 .68; W 'Advance BACK' .1 .82}
 'btsides'{W 'RINGERS' .19 .3; W 'BALLERZ' .8 .3; W 'PLAYER 1' $(@{left=.2;middle=.5;right=.85}[$g.side]) .49; W 'Advance Change Roster BACK' .08 .87}
 'btrules'{W 'Court Size' .3 .58; W 'Half Court' .62 .58; W 'Game Conditions' .3 .651; W "$($g.cond)" .635 .651; W 'Advance' .29 .71}
 'btpick'{ W $(@('PHILADELPHIA','MILWAUKEE')[$g.team]) .07 .045; W $(@('76ERS','BUCKS')[$g.team]) .055 .068; W 'OVR' .048 .099; for($i=0;$i -lt 13;$i++){ W $list[$i] .075 (.136+$i*.0375) }; W 'JOEL' .9 .1; W 'NBA' .07 .945 }
 'btstart'{W 'Start Remove Player' .05 .945} 'btadv'{W 'J. EMBIID' .2 .3; W 'Advance' .05 .945}
 'teams'{W 'CURRENT NBA TEAMS' .2 .264; W 'GOLDEN STATE WARRIORS' .15 .294; W 'CURRENT NBA TEAMS' .66 .264; W 'LOS ANGELES LAKERS' .66 .294; W 'Start Game Uniforms Random Team' .07 .956; W 'CURRY' .64 .46; W 'THOMPSON' .64 .537; W 'JORDAN' .66 .61}
 'play'{W 'crowd' .5 .5} {$_ -in 'after','pause'}{W 'QTR' .31 .04; W 'TIME' .36 .04; W 'QUIT' .3 .27; if($g.pm -eq 2){W 'GAME STATS' .37 .2625}else{W 'GAME STATS' (.37+.1117*(2-$g.pm)) .277}}
 'box'{W $(if($Case -eq 'tt'){@{right='BALLERZ';left='RINGERS'}[$g.box]}else{@{right='LAKERS';left='WARRIORS'}[$g.box]}) .165 .583; W 'TOTAL GAME' .45 .583; W 'REB AST INJURY' .28 .65} }); @{W=$w;E=$eye} }
function Look-Bug($m){ if($g.scr -ne 'play'){return $null}; if($Case -eq 'tt'){ $s=[int]($g.t/4000); return Read-BtBug @((W 'Ringers' .76 .83),(W 'Ballerz' .87 .83),(W ('{0:00}' -f $s) .755 .9),(W '33' .81 .91),(W ('{0:00}' -f ($s+2)) .87 .9)) }
 $el=[int]($g.t/400); $q=1+[math]::Floor($el/$Qlen); $c=$Qlen-($el%$Qlen); $a=[int]($el/25); $h=$a+$(if($Tie -eq 'yes'){0}else{3}); if($Tie -eq 'yes' -and $el -gt 340){$h+=2}; if($q -gt 4){throw 'TOO LATE'}; $g.away=$a;$g.home=$h; @{away=$a;home=$h;per=@('1ST','2ND','3RD','4TH')[$q-1];clk=('{0}:{1:00}' -f [math]::Floor($c/60),($c%60))} }
function Press($k){ if($k -eq "settingsback"){$k="back"}; $g.n++; if($g.busy -gt $g.ms){return}; switch($g.scr){
 {$_ -in 'film','title'}{ if($k -eq 'go'){$g.i++;$g.scr=$g.boot[$g.i];$g.t=0} }
 'main'{ if($k -eq 'down'){if($g.sel -eq 5 -and -not $g.sub){$g.sub=1}else{$g.sel=($g.sel+1)%8;$g.sub=0}}; if($k -eq 'up'){if($g.sub){$g.sub=0}else{$g.sel=($g.sel+7)%8}}; if($k -eq 'go'){ if($g.sel -eq 5){$g.scr='features'}elseif($g.sel -ne 3){throw 'WRONG MODE'}else{$g.scr='playnow'} } }
 'features'{ if($k -eq 'go'){$g.scr='settings';$g.srow=0}; if($k -eq 'back'){$g.scr='main'} }
 'settings'{ if($k -eq 'down'){$g.srow++}; if($k -eq 'up'){$g.srow=[math]::Max(0,$g.srow-1)}; if($k -eq 'back'){$g.scr='features'}; if($k -in 'left','right'){ $s=$(if($k -eq 'right'){1}else{-1}); if($g.srow -eq 0){$g.d=($g.d+$s+6)%6}elseif($g.srow -eq 1){$g.q=[math]::Max(1,[math]::Min(12,$g.q+$s))}else{throw 'WRONG SETTING'} } }
 'playnow'{ if($k -eq 'right'){$g.tile=($g.tile+1)%4}; if($k -eq 'go'){ if($Case -eq 'ct'){$g.scr='teams'}elseif($g.tile -ne 3){throw 'WRONG TILE'}else{$g.scr='btmenu'} } }
 'btmenu'{ if($k -eq 'right'){$g.bt=[math]::Min(4,$g.bt+1)}; if($k -eq 'left'){$g.bt=[math]::Max(0,$g.bt-1)}; if($k -eq 'go'){ if($g.bt -ne 2){throw 'WRONG SIZE'}; $g.scr='btsides' } }
 'btsides'{ if($k -eq 'right'){$g.side=@{left='middle';middle='right';right='right'}[$g.side]}; if($k -eq 'start'){ if($g.side -ne 'right'){throw 'WRONG SIDE'}; $g.scr='btrules' } }
 'btrules'{ if($k -eq 'down'){$g.crow=1}; if($g.crow -eq 1){ if($k -eq 'right'){$g.cond++}; if($k -eq 'left'){$g.cond--} }; if($k -eq 'start'){ if($g.cond -ne 21){throw "COND $($g.cond)"}; $g.scr='btpick' } }
 'btpick'{ if($k -eq 'next'){$g.team=1}; if($k -eq 'prev'){$g.team=0}; if($k -eq 'down'){$g.row=[math]::Min(12,$g.row+1)}; if($k -eq 'up'){$g.row=[math]::Max(0,$g.row-1)}; if($k -eq 'go' -and $g.picks -notcontains $g.row -and -not($Dead -and $g.picks.Count -eq $Dead)){ $g.picks+=$g.row; $g.busy=$g.ms+$Lag; if($g.picks.Count -eq 6){ $nm=$list.Clone(); if($Who){$nm[4]=$Who}; $want=@($op[0],$me[0],$op[1],$me[1],$op[2],$me[2]) -join '|'; $got=@($g.picks|%{$nm[$_]}) -join '|'; if($want -ne $got){throw "PICKED $got"}; $g.scr='btstart' } } }
 'btstart'{ if($k -eq 'start'){$g.scr='btadv'} } 'btadv'{ if($k -eq 'start'){$g.scr='load';$g.t=0} }
 'teams'{ if($k -eq 'go'){$g.scr='load';$g.t=0} }
 'play'{ if($k -eq 'back'){$g.scr='pause';$g.pm=1} }
 {$_ -in 'after','pause'}{ if($k -eq 'right'){$g.pm=[math]::Min(6,$g.pm+1)}; if($k -eq 'left'){$g.pm=[math]::Max(0,$g.pm-1)}; if($k -eq 'go' -and $g.pm -ne 2){throw 'WRONG ITEM'}; if($k -eq 'go'){$g.scr='box'}; if($k -eq 'back' -and $g.scr -eq 'pause'){ throw 'RESUMED' } }
 'box'{ if($k -eq 'next'){$g.box=$(if($g.box -eq 'right'){'left'}else{'right'})}; if($k -eq 'back'){$g.scr='pause'} } } }

$J=if($Case -eq 'tt'){@{id='t';mode='tt';left=0;right=0;me=$me;opp=$op}}else{@{id='t';mode='ct';left=28;right=13;me=$me;opp=$op}}
$J|%{ if($Diff -ne ''){$_.diff=[int]$Diff}; if($Qmin -ne ''){$_.qlen=[int]$Qmin} }
Invoke-Job ([pscustomobject]$J)
"SETTINGS now $($Levels[$g.d]) $($g.q) min, visits $($script:SetTry), warn '$($St.warn)', mem $(if(Test-Path $GsFile){[IO.File]::ReadAllText($GsFile)})"
"RESULT $($St.state) $($St.away)-$($St.home) sum=$($St.sum) rows=$(@($St.box|%{@($_).Count}) -join '/') keys=$($g.n) time=$([int]($g.ms/1000))s clutch=$($script:CtLen)/$($script:CtSd)"
