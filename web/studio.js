'use strict';
// The look of NBA 2K23's pack opening, redrawn: the MyTEAM studio, supply cards as hexagons, the tray box of 10 or 20 packs,
// the back of a card and the arena screen that gives the hints before a top card.
const Studio = (() => {
  const upper = s => esc(String(s).toUpperCase());
  // A shoe, boost, badge, jersey, court, ball or logo: a plate in the level's colour, a white hexagon on it, a banner with kind and name.
  function supply({ cls = '', style = '', bg, art, kind, name, foot = '', left = '', right = '' }) {
    const n = String(name), fs = Math.max(5.4, Math.min(9.6, 128 / Math.max(1, n.length)));
    return `<div class="card supply hx ${cls}" data-pics style="${style}"><i class="plate"></i><span class="hex"><span class="hin"><i class="tint"></i>${bg ? `<img class="g2k" data-2k="gooeymyteam/image_myteam_card_background_${bg}" alt=""><img class="g2k ln" data-2k="gooeymyteam/image_myteam_card_lines_${bg}" alt="">` : ''}</span></span><span class="art-box">${art}</span>${left}${right}<span class="ban"><em>${upper(kind)}</em><strong style="--fs:${fs.toFixed(1)}cqw">${upper(n)}</strong></span><span class="kind">${esc(foot)}</span></div>`;
  }
  const hexGreen = (big, small = '') => `<svg class="hg" viewBox="0 0 100 112" aria-hidden="true"><path d="M50 3 95 29v54L50 109 5 83V29Z" fill="#06180c" stroke="#35e65a" stroke-width="7"/><path d="M50 16 84 36v40L50 96 16 76V36Z" fill="none" stroke="#35e65a" stroke-width="2.500" opacity=".75"/><text x="50" y="${small ? 62 : 70}" font-size="${small ? 36 : 44}">${esc(big)}</text>${small ? `<text x="50" y="80" font-size="${Math.min(14, Math.round(980 / small.length) / 10)}">${esc(small)}</text>` : ''}</svg>`;

  // The studio: light ring, MT sign, screen wall, the set's name on the ribbon, the player's team under it, a round stage.
  function room(p) {
    const n = upper(p.n || 'MyTEAM'), who = esc(S?.team?.name || S?.name || 'MyTEAM'), fs = Math.min(34, 330 / Math.max(5, n.length)), name = (x, y, k = 1, o = .95) => `<text class="sn" x="${x}" y="${y}" font-size="${(fs * k).toFixed(1)}" opacity="${o}">${n}</text>`;
    return `<svg class="room" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="rwall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1218"/><stop offset="1" stop-color="#17262d"/></linearGradient><linearGradient id="rscr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--scr)" stop-opacity=".55"/><stop offset="1" stop-color="var(--scr)"/></linearGradient><linearGradient id="rfl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1c16"/><stop offset="1" stop-color="#0a0709"/></linearGradient><linearGradient id="rrim" x1="0" x2="1"><stop offset="0" stop-color="#8d3b2c"/><stop offset=".25" stop-color="#cfd6da"/><stop offset=".5" stop-color="#7d8f99"/><stop offset=".75" stop-color="#cfd6da"/><stop offset="1" stop-color="#8d3b2c"/></linearGradient><filter id="rgl" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="14"/></filter></defs>
    <rect width="1600" height="900" fill="url(#rwall)"/><path d="M0 0h230l70 250v420H0ZM1600 0h-230l-70 250v420h300Z" fill="#1d1e22"/><path d="M60 0h70v690H60ZM1470 0h70v690h-70Z" fill="#2a2b30"/><path d="M130 0 300 0 380 150V690H130ZM1470 0H1300L1220 150V690h250Z" fill="#101318"/>
    <path d="M210 10 400 205H1200L1390 10" fill="none" stroke="#2c8f99" stroke-width="15" stroke-linejoin="round"/><path d="M210 10 400 205H1200L1390 10" fill="none" stroke="#7ff" stroke-width="4" opacity=".7"/>
    <g class="ring"><path d="M330 -20 435 82Q800 150 1165 82L1270 -20" fill="none" stroke="var(--lit)" stroke-width="64" filter="url(#rgl)" opacity=".7"/><path d="M330 -20 435 82Q800 150 1165 82L1270 -20" fill="none" stroke="#e9ffff" stroke-width="44"/></g>
    <rect x="330" y="215" width="940" height="420" fill="#0d2228"/><rect x="330" y="215" width="940" height="420" fill="url(#rscr)" opacity=".5"/><path d="M330 215h940M330 355h940M330 495h940M565 215v420M800 215v420M1035 215v420" stroke="#ffffff14" stroke-width="2"/><g class="far">${name(520, 330, 1.7, .2)}${name(1090, 460, 1.7, .16)}</g>
    <image class="mts" href="art/myteam.png" x="600" y="6" width="400" height="205" opacity=".62"/>
    <path d="M300 635H1300V700H300Z" fill="var(--scr)"/><path d="M300 635H1300" stroke="#fff4" stroke-width="2"/><g class="rib">${name(450, 678)}${name(800, 678)}${name(1150, 678)}</g><path d="M300 700H1300V745H300Z" fill="#0f2a31"/><text class="who" x="800" y="733" font-size="30">${who}</text>
    <path d="M0 690H300V745H1300V690H1600V900H0Z" fill="url(#rfl)"/><path d="M0 742Q800 806 1600 742" fill="none" stroke="#6a5cff" stroke-width="5" opacity=".55"/><ellipse cx="800" cy="852" rx="400" ry="62" fill="url(#rrim)"/><ellipse cx="800" cy="826" rx="400" ry="62" fill="#26343c"/><ellipse cx="800" cy="826" rx="340" ry="48" fill="#5e7a85"/><ellipse cx="800" cy="826" rx="340" ry="48" fill="var(--lit)" opacity=".28"/>${name(800, 838, 1, .5)}</svg>`;
  }

  // The box is a wedge that opens to the front: the lid with the art swings back, the packs stand in rows of ten behind a low edge.
  const flat = h => h.replace('<button', '<div').replace(/<\/button>$/, '</div>');
  // The size at which the longest line of a name fits into so many pixels, measured with the real letters.
  let pen; const fit = (t, room, most) => { pen ||= document.createElement('canvas').getContext('2d'); pen.font = `italic 800 100px ${getComputedStyle(document.documentElement).getPropertyValue('--disp') || 'sans-serif'}`; return Math.min(most, Math.floor(room * 1000 / Math.max(...t.map(x => pen.measureText(x.toUpperCase()).width))) / 10); };
  function box(p, n, cls = '', packs = false) {
    const cols = n > 10 ? 2 : 1, L = p.c.filter(x => DB.art[x.id]), C = (L.length ? L : p.c).slice(0, cols > 1 ? 3 : 1), W = p.n.split(' '), two = cols > 1, word = s => `<span class="bt"><small>${p.se ? `Season ${p.se}` : 'MyTEAM'}</small><b style="font-size:${s}px">${esc(p.n)}</b></span>`;
    const row = packs ? Array.from({ length: n }, (_, i) => { const r = Math.floor(i / cols), c = i % cols; return `<i class="pkx" style="--r:${r};--k:${c}">${r ? '' : wrapArt(p, 'tiny')}</i>`; }).reverse().join('') : '';
    return `<div class="bxa n${cols} ${cls}" style="--a:${p.w[0]};--b:${p.w[1]};--t:url(look/fx/${p.w[2]}.webp)"><div class="cube"><i class="f bk"></i><i class="f lf"></i>${row}<i class="f sd"></i><i class="f lip"><em>${n}<small>${p.unit || 'packs'}</small></em><span class="lw" style="font-size:${fit([p.n], 270, 23)}px">${esc(p.n)}</span></i><div class="lid"><i class="f tpi"></i><i class="f fri"></i><i class="f tp"><u class="ball"></u>${word(fit(W, two ? 350 : 190, two ? 40 : 32))}</i><i class="f lsl"></i><i class="f lsr"></i><i class="f fr"><span class="bc">${C.map(c => flat(card(c, { sm: 1, a: 'nop' }))).join('')}</span>${word(fit(W, two ? 160 : 84, two ? 34 : 23))}</i></div></div></div>`;
  }

  // The arena screen. The hints of a top card run on it, in the player's team colours.
  const jumbo = (c, set) => { const [a, b] = GameArt.TEAMC[Take.teamOf(c)] || ['#33409a', '#12163a'], n = upper(set); return `<div class="jum" style="--ja:${a};--jb:${b}"><div class="jtop"><span><i>FLS</i><i>TOL</i></span><b>:</b><span><i>FLS</i><i>TOL</i></span></div><div class="jscr clu"></div><div class="jrib" style="--fit:${Math.min(1, 17 / n.length).toFixed(2)}"><b>${n}</b>${n.length > 11 ? '' : `<b>${n}</b>`}</div>${[0, 1, 2].map(i => `<u style="--i:${i}"></u><u class="r" style="--i:${i}"></u>`).join('')}<s></s><s class="r"></s></div>`; };
  // The hints on that screen: each is made for the screen's size, and one that is still too big gets smaller instead of cut off.
  const POSF = ['Point guard', 'Shooting guard', 'Small forward', 'Power forward', 'Center'];
  const posHint = c => { const L = [c.p, c.q].filter(p => p !== undefined); return `<small>${L.length > 1 ? 'Positions' : 'Position'}</small><div class="jpos">${L.map(p => `<span><b>${POS[p]}</b><em>${POSF[p]}</em></span>`).join('')}</div>`; };
  const teamHint = c => {
    const t = Take.teamOf(c); if (t < 0) return `<div class="jteam none"><div><small>Special guest</small><b>${esc(TH(c))}</b></div></div>`;
    return `<div class="jteam"><img class="gh" alt="" src="art/logo${t}.png"><img alt="" src="art/logo${t}.png"><div><small>Plays for</small><i>${CITY[t]}</i><b style="--n:${Math.max(6, TEAMS[t].length)}">${TEAMS[t]}</b></div></div>`;
  };
  const setHint = c => { const n = TH(c), g = SN(c).split(' / ')[0], w = Real.word(n, g) || Real.logo(n, g); return w ? `<small>From</small><img class="jset" alt="" src="${w}">${/^(Season|S)\W?\d/.test(n) ? `<small class="jn">${esc(n)}</small>` : ''}` : `<small>From</small>${esc(n)}`; };
  const fitHint = el => { const e = el.firstElementChild; if (!e || e.className === 'hteam') return; e.style.zoom = ''; const r = Math.min(el.clientWidth * .92 / e.scrollWidth, el.clientHeight * .94 / e.scrollHeight); if (r < 1) e.style.zoom = r; };
  return { supply, hexGreen, room, box, jumbo, flat, posHint, teamHint, setHint, fitHint };
})();
const boxArt = (p, n, cls) => Studio.box(p, n, cls);
