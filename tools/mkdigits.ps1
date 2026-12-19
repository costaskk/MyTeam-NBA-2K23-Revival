. /home/claude/rev/auto.ps1 -Root /home/claude/rev -Lib
[Eye]::Shapes.Clear(); $out=@()
function Teach($file,$y,$map){ $E=[Eye]::new([IO.File]::ReadAllBytes("/home/claude/shots/$file.raw"),1456,819)
  foreach($k in $map.Keys){ $x=[double]$k; $s=[string]$map[$k]; $lo=0;$hi=0; $g=$E.Glyphs($x-.02,$y-.0215,$x+.02,$y+.0215,[ref]$lo,[ref]$hi); if($g.Count -ne $s.Length){Write-Host "MISS $file $y $x '$s' got $($g.Count)";continue}
    for($i=0;$i -lt $s.Length;$i++){ if($s[$i] -eq '-'){continue}; $f=$E.Shape($g[$i],$lo,$hi); $h=-join($f|%{([int]([math]::Min(255,$_*255))).ToString('x2')}); $script:out+="$($s[$i]) $h" } } }
$c=.1967,.2380,.2795,.3209,.3625,.4040,.4453,.4869,.5282,.5698,.6113,.6528,.6944,.7358,.7774
function M($l){$h=[ordered]@{};$v=$l -split ' ';for($i=0;$i -lt $v.Count;$i++){if($v[$i] -ne '.'){$h[$c[$i]]=$v[$i]}};$h}
Teach box1 .7155 (M '5 9 3 2 2 1 0 4-5 0-0 1-1 1 1 18 13 2')
Teach box1 .7778 (M '6 7 0 3 0 1 0 3-5 1-1 0-0 0 0 10 13 1')
Teach box1 .8404 (M '4 4 0 2 0 0 0 2-2 0-0 0-1 0 0 12 9 0')
$out | Sort-Object -Unique | Set-Content /home/claude/rev/app/digits.txt; "shapes: $($out.Count)"; $out | % {$_[0]} | group | % { "$($_.Name)x$($_.Count)" }
