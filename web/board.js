'use strict';
// The ball drop board of NBA 2K23: pegs, bars, turning wheels with lamps, light crosses, the cup and four pockets.
// Laid out after the Season 1 board as players filmed it, and after the three board sizes in the game's files: the small one, one row more, and the full one.
// A ball is worked out from start to end the moment it is let go, with real collisions, and then shown: the prize is safe even if the app closes on the way.
// Units: the inside of a board is 384 wide, as in the game's own model of it.
const Pach = (() => {
  const W = 384, BR = 6.2, PR = 3.4, u = x => (x - 55) * .3765, TOP = [115, 330], ROWS = { s1: [330, 800], s2: [800, 1180], s3: [1180, 2060] }, SIZE = [['s3'], ['s2', 's3'], ['s1', 's2', 's3']], MIR = 1126;
  // Left half in the pixels of the picture it was measured in, the right half is its mirror image.
  const PEG = { top: [[75, 292]], s1: [[347, 350], [293, 402], [401, 402], [347, 455], [75, 508], [293, 508], [130, 563], [75, 616], [184, 616], [130, 670], [238, 670], [184, 725]], s2: [[75, 832], [130, 887], [75, 940], [510, 940], [75, 1050], [75, 1160]], s3: [[128, 1214], [128, 1322], [237, 1322], [237, 1540], [291, 1595], [400, 1595], [347, 1650], [454, 1650], [182, 1812], [291, 1812], [400, 1812], [128, 1867], [237, 1867], [347, 1867], [470, 1862]] };
  // The parts of a row in the three boards that take turns by season. The first is the one from the video.
  const PART = {
    s1: [[['a', 563, 622, 1], ['x', 184, 455, 1], ['x', 942, 455, -1]], [['b', 295, 610, 1], ['b', 832, 610, -1], ['x', 563, 470, 1], ['t', 563, 690]], [['a', 563, 600, -1], ['t', 184, 470], ['t', 942, 470]]],
    s2: [[['b', 295, 998, 1], ['b', 832, 998, -1], ['c', 563, 1060]], [['b', 563, 1000, 1], ['c', 270, 1050], ['x', 856, 1000, -1]], [['b', 295, 998, -1], ['b', 832, 998, 1], ['c', 563, 1060]]],
    s3: [[['a', 563, 1378, -1], ['x', 181, 1435, -1], ['x', 945, 1435, 1]], [['a', 563, 1378, 1], ['t', 181, 1430], ['t', 945, 1430]], [['a', 563, 1378, 1], ['x', 181, 1435, 1], ['x', 945, 1435, -1]]]
  };
  const WHEEL = { a: { r1: 55, r2: 69, n: 6, h: .27, I: 5200 }, b: { r1: 45, r2: 57, n: 4, h: .42, I: 3600 } }, memo = {};
  function build(size, v = 0) {
    const key = size + '/' + v; if (memo[key]) return memo[key]; const o = { size, v, W, pegs: [], bars: [], cross: [], tri: [], wheels: [], cups: [], cuts: [] }; let y0 = (TOP[1] - TOP[0]) * .3765; const add = (x, y, off) => o.pegs.push([u(x), (y - off) * .3765]);
    const bar = (x1, y1, x2, y2, off, r = 6) => o.bars.push([u(x1), (y1 - off) * .3765, u(x2), (y2 - off) * .3765, r]), both = (...a) => { bar(...a); bar(MIR - a[0], a[1], MIR - a[2], a[3], a[4], a[5]); };
    PEG.top.forEach(([x, y]) => { add(x, y, TOP[0]); add(MIR - x, y, TOP[0]); }); both(150, 238, 268, 274, TOP[0]); both(404, 284, 563, 238, TOP[0]);
    for (const k of SIZE[size]) {
      const off = ROWS[k][0] - y0 / .3765, own = PART[k][v]; o.cuts.push(y0);
      for (const [t, x, y, d] of own) { const X = u(x), Y = (y - off) * .3765; if (t === 'a' || t === 'b') o.wheels.push({ k: t, x: X, y: Y, d, ...WHEEL[t] }); else if (t === 'x') o.cross.push({ x: X, y: Y, d, l: 21, r: 3 }); else if (t === 't') o.tri.push({ x: X, y: Y, r: 17 }); else o.cups.push({ x: X, y: Y, w: 27, h: 15 }); }
      const far = (x, y) => { const X = u(x), Y = (y - off) * .3765, clear = (L, d) => L.every(q => Math.hypot(q.x - X, q.y - Y) > d(q)); return clear(o.wheels, q => q.r2 + 17) && clear(o.cross, q => q.l + 17) && clear(o.tri, q => q.r + 18) && clear(o.cups, q => q.w + 16); };
      PEG[k].forEach(([x, y]) => { if (far(x, y)) add(x, y, off); if (far(MIR - x, y)) add(MIR - x, y, off); });
      y0 += (ROWS[k][1] - ROWS[k][0]) * .3765;
      if (k === 's3') { both(60, 1565, 208, 1718, off); both(505, 1752, 563, 1698, off); o.H = y0; o.div = [290, 563, 835].map(u); o.divTop = (1955 - off) * .3765; }
    }
    return memo[key] = o;
  }

  // ---------- the ball ----------
  // Returns 120 pictures a second (ball, wheels, crosses) and what happened when: { F, n, step, ev, pocket, T }.
  function sim(b, x0, rnd = Math.random, a0 = {}) {
    const dt = 1 / 240, G = 540, F = [], ev = [], wa = b.wheels.map((_, i) => a0.w ? a0.w[i] : i * .4), ww = b.wheels.map(q => q.d * .5), ca = b.cross.map((_, i) => a0.c ? a0.c[i] : i * .6), cw = b.cross.map(q => q.d * 1.7), last = {}; let x = x0, y = 10, vx = (rnd() - .5) * 26, vy = 30, rot = 0, t = 0, slow = 0, hold = 0, used = b.cups.map(() => 0), cupAt = -1, pocket = -1, end = 0;
    const say = (k, i, s, gap = .06, x1) => { const id = k + '/' + i; if (t - (last[id] ?? -9) < gap) return false; last[id] = t; ev.push({ t, k, i, s, x, y, ...x1 }); return true; };
    // Pushes the ball out along (nx, ny) and turns its speed around. sx, sy: speed of the surface. Returns how hard it was.
    const bounce = (nx, ny, deep, e, sx = 0, sy = 0) => { x += nx * deep; y += ny * deep; const rx = vx - sx, ry = vy - sy, vn = rx * nx + ry * ny; if (vn >= 0) return 0; const j = -(1 + (vn < -40 ? e : .1)) * vn, tx = -ny, ty = nx, vt = rx * tx + ry * ty, f = Math.max(-.09 * j, Math.min(.09 * j, -vt * .3)); vx += nx * j + tx * f; vy += ny * j + ty * f; return -vn; };
    const round = (cx, cy, r, e, sx, sy) => { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy); return d < r + BR ? bounce(d ? dx / d : 0, d ? dy / d : -1, r + BR - d, e, sx, sy) || .01 : 0; };
    const line = (x1, y1, x2, y2, r, e, w, ox, oy) => { const ex = x2 - x1, ey = y2 - y1, q = Math.max(0, Math.min(1, ((x - x1) * ex + (y - y1) * ey) / (ex * ex + ey * ey))), px = x1 + ex * q, py = y1 + ey * q; return round(px, py, r, e, w ? -(py - oy) * w : 0, w ? (px - ox) * w : 0); };
    for (let n = 0; n < 240 * 26; n++) {
      t = n * dt;
      b.wheels.forEach((q, i) => { ww[i] += (q.d * .5 - ww[i]) * dt * .9; wa[i] += ww[i] * dt; }); b.cross.forEach((q, i) => { cw[i] += (q.d * 1.7 - cw[i]) * dt * 1.2; ca[i] += cw[i] * dt; });
      if (hold > 0) { hold -= dt; if (hold <= 0) { const c = b.cups[cupAt]; cupAt = -1; x = Math.max(40, Math.min(W - 40, W - c.x + (rnd() - .5) * 170)); y = 10; vx = (rnd() - .5) * 60; vy = 60; ev.push({ t, k: 'back', i: 0, s: 1, x, y }); } }
      else if (pocket < 0 || t < end) {
        vy += G * dt; const drag = 1 - .12 * dt; vx *= drag; vy *= drag; x += vx * dt; y += vy * dt; rot += vx * dt / BR * .7;
        if (x < BR) { x = BR; if (vx < 0) vx = -vx * .55; say('wall', 0, Math.abs(vx), .2); } else if (x > W - BR) { x = W - BR; if (vx > 0) vx = -vx * .55; say('wall', 1, Math.abs(vx), .2); }
        b.pegs.forEach(([px, py], i) => { if (Math.abs(px - x) < 12 && Math.abs(py - y) < 12) { if (Math.abs(px - x) < .3) vx += (rnd() - .5) * 20; const s = round(px, py, PR, .56); if (s > 18) say('peg', i, s); } });
        b.bars.forEach((q, i) => { const s = line(q[0], q[1], q[2], q[3], q[4], .42); if (s > 26) say('bar', i, s, .1); });
        b.div.forEach((dx, i) => { const s = line(dx, b.divTop, dx, b.H, 5, .4); if (s > 26) say('bar', 20 + i, s, .1); });
        b.tri.forEach((q, i) => { let s = 0; for (let k = 0; k < 3; k++) { const a = Math.PI / 2 + k * 2.0944, c = a + 2.0944; s = Math.max(s, line(q.x + Math.cos(a) * q.r, q.y + Math.sin(a) * q.r, q.x + Math.cos(c) * q.r, q.y + Math.sin(c) * q.r, 3, 1.05)); } if (s > 10) say('tri', i, s, .1); });
        b.cross.forEach((q, i) => { if (Math.hypot(x - q.x, y - q.y) > q.l + 12) return; for (let k = 0; k < 2; k++) { const a = ca[i] + k * Math.PI / 2, ex = Math.cos(a) * q.l, ey = Math.sin(a) * q.l, ox = vx, oy = vy, s = line(q.x - ex, q.y - ey, q.x + ex, q.y + ey, q.r, .62, cw[i], q.x, q.y); if (s > 8) { cw[i] = Math.max(-9, Math.min(9, cw[i] - ((x - q.x) * (vy - oy) - (y - q.y) * (vx - ox)) / 900)); say('arm', i, s, .12); } } });
        b.wheels.forEach((q, i) => {
          const dx = x - q.x, dy = y - q.y, d = Math.hypot(dx, dy); if (d > q.r2 + BR) return; const seg = 2 * Math.PI / q.n, a = Math.atan2(dy, dx) - wa[i], near = Math.round(a / seg), off = a - near * seg, ox = vx, oy = vy; let s = 0, gap = false;
          if (Math.abs(off) < q.h) s = round(q.x, q.y, q.r2, .5, -dy * ww[i], dx * ww[i]);
          else { for (const k of [near, near + Math.sign(off)]) for (const side of [-1, 1]) { const c = wa[i] + k * seg + side * q.h; s = Math.max(s, line(q.x + Math.cos(c) * q.r1, q.y + Math.sin(c) * q.r1, q.x + Math.cos(c) * q.r2, q.y + Math.sin(c) * q.r2, .3, .35, ww[i], q.x, q.y)); } const g = round(q.x, q.y, q.r1, .4, -dy * ww[i], dx * ww[i]); if (g) { gap = true; s = Math.max(s, g); } }
          if (s) { ww[i] = Math.max(-4.5, Math.min(4.5, ww[i] - ((x - q.x) * (vy - oy) - (y - q.y) * (vx - ox)) / q.I)); if (s > 34 || gap && s > 8) say(gap ? 'gap' : 'tooth', i, s, gap ? .7 : .16, { j: ((gap ? Math.floor(a / seg) : near) % q.n + q.n) % q.n }); }
        });
        b.cups.forEach((c, i) => {
          if (Math.abs(x - c.x) > c.w + 12 || Math.abs(y - c.y) > c.h + 14) return; if (used[i]) { const s = line(c.x - c.w, c.y - c.h, c.x + c.w, c.y - c.h, 2.5, .6); if (s > 20) say('bar', 40 + i, s, .1); return; }
          const a = line(c.x - c.w, c.y - c.h, c.x - c.w + 6, c.y + c.h, 2.5, .4), d = line(c.x + c.w, c.y - c.h, c.x + c.w - 6, c.y + c.h, 2.5, .4); if (Math.max(a, d) > 20) say('bar', 50 + i, Math.max(a, d), .1);
          if (Math.abs(x - c.x) < c.w - 8 && y > c.y - 2 && y < c.y + c.h) { used[i] = 1; cupAt = i; hold = 1.05; vx = vy = 0; x = c.x; y = c.y + 2; say('cup', i, 200); }
        });
        if (y > b.H - BR) { y = b.H - BR; const s = vy; if (vy > 0) vy = vy > 60 ? -vy * .34 : 0; vx *= .8; if (pocket < 0) { pocket = b.div.filter(d => d < x).length; end = t + .9; say('land', pocket, s); } }
        // A ball that lies still gets a nudge.
        if (Math.abs(vx) + Math.abs(vy) < 24 && pocket < 0) { slow += dt; if (slow > .35) { slow = 0; vx += (rnd() < .5 ? -1 : 1) * (50 + rnd() * 60); vy -= 70; } } else slow = 0;
      }
      if (n % 2 === 0) F.push(x, y, rot, hold > 0 ? 0 : 1, ...wa, ...ca);
      if (pocket >= 0 && t > end + .1) break;
    }
    if (pocket < 0) { pocket = b.div.filter(d => d < x).length; ev.push({ t, k: 'land', i: pocket, s: 200, x, y: b.H - BR }); }
    const step = 4 + b.wheels.length + b.cross.length; return { F, step, n: F.length / step, ev, pocket, T: F.length / step / 120 };
  }

  // A ball that dances about for more than fifteen seconds is dropped again, unseen. The chances below were measured the same way.
  function drop(b, x0, a0) { let r; for (let i = 0; i < 8; i++) { r = sim(b, x0, Math.random, a0); if (r.T < 15) break; } return r; }
  // Which windows of the wheels a drop lights: one at every touch, at most one a second and wheel. lit: what shone before, is changed.
  function lamps(b, r, lit) { const last = b.wheels.map(() => -9), L = []; for (const e of r.ev) if ((e.k === 'tooth' || e.k === 'gap') && e.t - last[e.i] >= 1 && lit[e.i].includes(0)) { const n = b.wheels[e.i].n; let j = e.j % n; while (lit[e.i][j]) j = (j + 1) % n; lit[e.i][j] = 1; last[e.i] = e.t; const won = !lit[e.i].includes(0); L.push({ t: e.t, i: e.i, j, won }); } return L; }
  // Out of 100 balls let go anywhere: the four pockets, then how many go into the cup. By board and layout, from tools/pachinko.js.
  const ODDS = [[[15.2,33.8,33.4,17.6,0],[13.3,36.9,36.3,13.5,0],[15.1,33.4,34.8,16.7,0]],[[12.5,36.2,35.7,15.6,35.3],[7.1,21.3,49.1,22.5,31.3],[14.1,35.3,36.7,13.9,26.6]],[[12.6,35,38.5,13.9,15.8],[9,27.1,44.1,19.8,21.8],[13.6,38.7,33.6,14.1,14.7]]];

  // ---------- how it looks ----------
  const M = 17, cap = (c, x1, y1, x2, y2, r) => { c.beginPath(); c.lineCap = 'round'; c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineWidth = r * 2; c.stroke(); };
  const chrome = (c, x1, y1, x2, y2) => { const g = c.createLinearGradient(x1, y1, x2, y2);[[0, '#fbfbff'], [.2, '#8d8fa6'], [.42, '#3b3a4c'], [.55, '#e9ebf6'], [.74, '#6d6f86'], [1, '#f4f5ff']].forEach(([p, k]) => g.addColorStop(p, k)); return g; };
  const plate = (c, w, h, r) => { c.beginPath(); c.moveTo(r, 0); c.lineTo(w - r, 0); c.lineTo(w, r); c.lineTo(w, h - r); c.lineTo(w - r, h); c.lineTo(r, h); c.lineTo(0, h - r); c.lineTo(0, r); c.closePath(); };
  // Everything that stands still. art: the season's picture, col: its two colours.
  function still(b, k, art, col) {
    const cv = document.createElement('canvas'); cv.width = Math.round((W + 2 * M) * k); cv.height = Math.round((b.H + 2 * M) * k); const c = cv.getContext('2d'); c.scale(k, k);
    // cabinet
    let g = c.createLinearGradient(0, 0, W, b.H); g.addColorStop(0, '#2a1650'); g.addColorStop(.5, '#130726'); g.addColorStop(1, '#241046'); c.fillStyle = g; c.beginPath(); c.roundRect(0, 0, W + 2 * M, b.H + 2 * M, 7); c.fill(); c.strokeStyle = '#ffffff2e'; c.lineWidth = 1; c.stroke(); c.translate(M, M);
    c.save(); plate(c, W, b.H, 11); c.clip(); c.fillStyle = col[1]; c.fillRect(0, 0, W, b.H); if (art) { const s = Math.max(W / art.width, b.H / art.height); c.globalAlpha = .8; c.drawImage(art, (W - art.width * s) / 2, (b.H - art.height * s) / 2, art.width * s, art.height * s); c.globalAlpha = 1; }
    c.globalCompositeOperation = 'color'; c.fillStyle = col[0]; c.globalAlpha = .55; c.fillRect(0, 0, W, b.H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; g = c.createLinearGradient(0, 0, 0, b.H); g.addColorStop(0, '#ffffff4d'); g.addColorStop(.2, '#ffffff10'); g.addColorStop(1, '#0a041a70'); c.fillStyle = g; c.fillRect(0, 0, W, b.H);
    // stepped plates, one per row
    b.cuts.concat(b.H).forEach((y, i, A) => { if (i === A.length - 1) return; const h = A[i + 1] - y, d = i % 2 ? 1 : 0; c.beginPath(); c.moveTo(0, y); c.lineTo(62, y); c.lineTo(80, y + 17); c.lineTo(W - 80, y + 17); c.lineTo(W - 62, y); c.lineTo(W, y); c.lineTo(W, y + h); c.lineTo(W - 62, y + h); c.lineTo(W - 80, y + h + 17); c.lineTo(80, y + h + 17); c.lineTo(62, y + h); c.lineTo(0, y + h); c.closePath(); c.fillStyle = d ? '#0b041e4d' : '#0b041e80'; c.shadowColor = '#000c'; c.shadowBlur = 9 * k; c.shadowOffsetY = -2 * k; c.fill(); c.shadowColor = 'transparent'; c.shadowOffsetY = 0; c.strokeStyle = '#ffffff24'; c.lineWidth = .8; c.stroke(); });
    c.save(); c.globalAlpha = .06; c.fillStyle = '#fff'; for (let y = 5; y < b.H; y += 7) for (let x = 5; x < W; x += 7) c.fillRect(x, y, 1, 1); c.restore();
    g = c.createLinearGradient(0, b.divTop - 10, 0, b.H); g.addColorStop(0, '#05021000'); g.addColorStop(1, '#050210d9'); c.fillStyle = g; c.fillRect(0, b.divTop - 10, W, b.H);
    // round recesses behind the wheels
    b.wheels.forEach(q => { const f = c.createRadialGradient(q.x, q.y, q.r1 * .5, q.x, q.y, q.r2 + 9); f.addColorStop(0, '#0008'); f.addColorStop(.9, '#0006'); f.addColorStop(1, '#0000'); c.fillStyle = f; c.beginPath(); c.arc(q.x + 1, q.y + 4, q.r2 + 9, 0, 7); c.fill(); c.strokeStyle = '#ffffff30'; c.lineWidth = .8; c.beginPath(); c.arc(q.x, q.y, q.r2 + 5, 0, 7); c.stroke(); });
    c.restore(); c.save(); c.shadowColor = '#000'; c.shadowBlur = 10 * k; plate(c, W, b.H, 11); c.strokeStyle = chrome(c, 0, 0, W, b.H); c.lineWidth = 3.2; c.stroke(); c.restore();
    const rod = (x1, y1, x2, y2, r) => { c.save(); c.shadowColor = '#000b'; c.shadowBlur = 5 * k; c.shadowOffsetY = 3 * k; c.strokeStyle = chrome(c, x1, y1 - r, x1 + 14, y1 + r + 8); cap(c, x1, y1, x2, y2, r); c.restore(); c.strokeStyle = '#190a34'; cap(c, x1, y1 - .4, x2, y2 - .4, r - 1.5); c.strokeStyle = '#4a2b86'; c.globalAlpha = .7; cap(c, x1, y1 - r * .42, x2, y2 - r * .42, .5); c.globalAlpha = 1; };
    b.bars.forEach(q => rod(...q)); b.div.forEach(x => rod(x, b.divTop, x, b.H + 2, 5));
    b.tri.forEach(q => { const p = r => { c.beginPath(); for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * 2.0944; c.lineTo(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r); } c.closePath(); c.lineJoin = 'round'; }; c.save(); c.shadowColor = '#000b'; c.shadowBlur = 6 * k; c.shadowOffsetY = 3 * k; p(q.r); c.lineWidth = 6; c.strokeStyle = chrome(c, q.x - 20, q.y - 20, q.x + 20, q.y + 20); c.stroke(); c.restore(); p(q.r); c.lineWidth = 3.4; c.strokeStyle = '#190a34'; c.stroke(); c.fillStyle = '#190a34'; c.fill(); p(q.r * .55); c.lineWidth = 1.4; c.strokeStyle = col[0]; c.stroke(); });
    b.pegs.forEach(([x, y]) => { c.fillStyle = '#0009'; c.beginPath(); c.ellipse(x + 1.6, y + 3.4, PR * 1.05, PR * .8, 0, 0, 7); c.fill(); const f = c.createRadialGradient(x - 1.2, y - 1.4, .2, x, y, PR + .4); f.addColorStop(0, '#fff'); f.addColorStop(.3, '#d5d8e6'); f.addColorStop(.62, '#6d7088'); f.addColorStop(.86, '#23212f'); f.addColorStop(1, '#8b8fa8'); c.fillStyle = f; c.beginPath(); c.arc(x, y, PR + .3, 0, 7); c.fill(); });
    return cv;
  }
  const at = (a, r) => [Math.cos(a) * r, Math.sin(a) * r], ring = (c, a0, a1, r0, r1) => { c.beginPath(); c.arc(0, 0, r1, a0, a1); c.arc(0, 0, r0, a1, a0, true); c.closePath(); };
  // One wheel, tooth 0 to the right. lit: which windows shine, off: it has paid out.
  function wheel(q, k, lit, off) {
    const R = q.r2 + 4, cv = document.createElement('canvas'); cv.width = cv.height = Math.ceil(R * 2 * k); const c = cv.getContext('2d'), seg = 2 * Math.PI / q.n, big = q.k === 'a'; c.scale(k, k); c.translate(R, R);
    for (let i = 0; i < q.n; i++) {
      const a = i * seg; ring(c, a - q.h, a + q.h, q.r1 - 6, q.r2); let g = c.createRadialGradient(0, 0, q.r1 - 6, 0, 0, q.r2); g.addColorStop(0, big ? '#3a3a48' : '#77809a'); g.addColorStop(.72, big ? '#1d1c26' : '#4a5168'); g.addColorStop(.9, big ? '#0c0b12' : '#23283a'); g.addColorStop(1, '#d9dcec'); c.fillStyle = g; c.fill(); c.strokeStyle = '#e6e9f7a6'; c.lineWidth = .7; c.stroke();
      for (let j = -2; j <= 2; j++) { const [x, y] = at(a + j * q.h * .38, q.r2 - 4.6); c.fillStyle = off ? '#4b4740' : '#ffe9a8'; c.beginPath(); c.arc(x, y, 1.15, 0, 7); c.fill(); }
    }
    let g = c.createRadialGradient(-12, -16, 4, 0, 0, q.r1); g.addColorStop(0, big ? '#565264' : '#a9b1c8'); g.addColorStop(.7, big ? '#25232f' : '#5a627c'); g.addColorStop(1, big ? '#14131b' : '#2c3246'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, q.r1, 0, 7); c.fill(); c.strokeStyle = '#c9cde0'; c.lineWidth = .9; c.stroke();
    for (let i = 0; i < q.n; i++) {
      const a = i * seg, m = a + seg / 2, w = seg / 2 - q.h, on = lit[i] && !off; ring(c, a - q.h * .82, a + q.h * .82, q.r1 * .62, q.r1 - 1.5); g = c.createLinearGradient(...at(a, q.r1 * .6), ...at(a, q.r1)); g.addColorStop(0, off ? '#2a2834' : big ? '#241a52' : '#14456b'); g.addColorStop(.6, off ? '#393644' : big ? '#6a4fb0' : '#3f9ccc'); g.addColorStop(1, off ? '#2a2834' : big ? '#2b2160' : '#c4efff'); c.fillStyle = g; c.fill(); c.strokeStyle = '#0a0812'; c.lineWidth = 1.1; c.stroke();
      ring(c, m - w * .84, m + w * .84, q.r1 * .62, q.r1 - 1.5); c.save(); if (on) { c.shadowColor = '#ffa51f'; c.shadowBlur = 9 * k; } c.fillStyle = on ? '#ffb02e' : off ? '#1b1922' : big ? '#0d3f52' : '#23202e'; c.fill(); c.restore(); if (on) { ring(c, m - w * .5, m + w * .5, q.r1 * .7, q.r1 - 6); c.fillStyle = '#fff3c4'; c.fill(); } ring(c, m - w * .84, m + w * .84, q.r1 * .62, q.r1 - 1.5); c.strokeStyle = off ? '#55515f' : '#ffa51f'; c.lineWidth = on ? 1.5 : .9; c.stroke();
    }
    c.fillStyle = '#17141f'; c.beginPath(); c.arc(0, 0, q.r1 * .56, 0, 7); c.fill(); c.strokeStyle = off ? '#5b5766' : '#ffa51f'; c.lineWidth = 1.4; c.stroke(); for (let i = 0; i < 16; i++) { c.strokeStyle = '#ffffff30'; c.lineWidth = .7; c.beginPath(); c.moveTo(...at(i * Math.PI / 8, q.r1 * .5)); c.lineTo(...at(i * Math.PI / 8, q.r1 * .56)); c.stroke(); } return cv;
  }
  function cross(k, l, hot) { const R = l + 7, cv = document.createElement('canvas'); cv.width = cv.height = Math.ceil(R * 2 * k); const c = cv.getContext('2d'); c.scale(k, k); c.translate(R, R); for (const [x, y] of [[l, 0], [0, l]]) { c.save(); c.shadowColor = '#ff2fc4'; c.shadowBlur = (hot ? 11 : 6) * k; c.strokeStyle = '#ff5fd2'; cap(c, -x, -y, x, y, 3.2); c.restore(); } for (const [x, y] of [[l, 0], [0, l]]) { c.strokeStyle = '#3a0a33'; cap(c, -x, -y, x, y, 2.3); for (let i = -4; i <= 4; i++) { c.fillStyle = hot ? '#fff' : '#ff8fe0'; c.beginPath(); c.arc(x * i / 4.2, y * i / 4.2, 1.15, 0, 7); c.fill(); } } const g = c.createRadialGradient(-1, -1, 0, 0, 0, 4.4); g.addColorStop(0, '#fff'); g.addColorStop(1, '#565a72'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 4.2, 0, 7); c.fill(); return cv; }
  function ball(k) { const R = BR + 1, cv = document.createElement('canvas'); cv.width = cv.height = Math.ceil(R * 2 * k); const c = cv.getContext('2d'); c.scale(k, k); c.translate(R, R); c.fillStyle = '#e8772b'; c.beginPath(); c.arc(0, 0, BR + .5, 0, 7); c.fill(); c.save(); c.clip(); c.strokeStyle = '#3b1503'; c.lineWidth = .85; c.beginPath(); c.moveTo(-9, 0); c.lineTo(9, 0); c.moveTo(0, -9); c.lineTo(0, 9); c.moveTo(-6.2, -6); c.quadraticCurveTo(-1.6, 0, -6.2, 6); c.moveTo(6.2, -6); c.quadraticCurveTo(1.6, 0, 6.2, 6); c.stroke(); c.restore(); return cv; }
  function cupBack(c, q, off) { c.fillStyle = off ? '#1c1a24' : '#5a4304'; c.beginPath(); c.moveTo(q.x - q.w - 3, q.y - q.h); c.lineTo(q.x + q.w + 3, q.y - q.h); c.lineTo(q.x + q.w - 6, q.y + q.h + 4); c.lineTo(q.x - q.w + 6, q.y + q.h + 4); c.closePath(); c.fill(); c.strokeStyle = '#ffffff50'; c.lineWidth = .9; c.stroke(); }
  function cupFront(c, q, glow, off) {
    c.save(); if (glow) { c.shadowColor = '#fff36b'; c.shadowBlur = 40 * glow; } const g = c.createLinearGradient(0, q.y - q.h, 0, q.y + q.h); g.addColorStop(0, off ? '#6b6776' : '#fff9a0'); g.addColorStop(.5, off ? '#3c3948' : '#e8d30e'); g.addColorStop(1, off ? '#262431' : '#8f7a00'); c.fillStyle = g; c.beginPath(); c.moveTo(q.x - q.w - 2.5, q.y - q.h - 2); c.lineTo(q.x - q.w * .52, q.y - 1); c.quadraticCurveTo(q.x, q.y + 4, q.x + q.w * .52, q.y - 1); c.lineTo(q.x + q.w + 2.5, q.y - q.h - 2); c.lineTo(q.x + q.w - 5, q.y + q.h + 3); c.lineTo(q.x - q.w + 5, q.y + q.h + 3); c.closePath(); c.fill(); c.restore(); c.strokeStyle = '#241d00'; c.lineWidth = 1; c.stroke();
    if (off) { c.strokeStyle = '#8b8798'; cap(c, q.x - q.w, q.y - q.h, q.x + q.w, q.y - q.h, 2.4); }
  }
  return { W, M, BR, ODDS, build, sim, drop, lamps, still, wheel, cross, ball, cupBack, cupFront, plate };
})();
if (typeof module !== 'undefined') module.exports = Pach;
