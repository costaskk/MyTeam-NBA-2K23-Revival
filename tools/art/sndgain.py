# Measures every sound in app/look/snd and writes app/sound-gains.js, so that all of them play equally loud.
# The game mixes its sounds itself; the files alone differ by more than 20 dB. Needs ffmpeg. Run: python3 tools/art/sndgain.py
import glob, os, re, subprocess
from concurrent.futures import ThreadPoolExecutor
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); GOAL = -16.0
def loud(f):
    # Loudest 0.4 seconds in LUFS, with silence around it so that short sounds can be measured too.
    t = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'adelay=500:all=1,apad=pad_dur=0.5,ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = [float(x) for x in re.findall(r' M:\s*(-?[\d.]+)', t)]; return max(m)
F = sorted(glob.glob(os.path.join(R, 'app', 'look', 'snd', '*.ogg')))
with ThreadPoolExecutor(8) as p: L = list(p.map(loud, F))
G = {os.path.basename(f)[:-4]: round(min(2.5, 10 ** ((GOAL - l) / 20)), 2) for f, l in zip(F, L)}
open(os.path.join(R, 'app', 'sound-gains.js'), 'w', newline='\n').write("'use strict';\n// Written by tools/art/sndgain.py: brings every game sound to the same loudness.\nwindow.SNDG=" + str(G).replace("'", '"').replace(', ', ',').replace(': ', ':') + ';\n')
print(len(F), 'sounds, loudest part from', min(L), 'to', max(L), 'LUFS')
