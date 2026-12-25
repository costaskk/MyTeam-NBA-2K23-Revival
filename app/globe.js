'use strict';
// The low-poly globe of the Exhibitions, after the one in the menus of NBA 2K23: steel blue sea, raised light continents, pins for the missions. Plain canvas, drawn in this window.
const Globe = (() => {
  const B = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', RAD = Math.PI / 180, UP = 1.034, N = 34; let M;
  function mesh() {
    if (M) return M; const D = {}; [...B].forEach((c, i) => { D[c] = i; }); const two = (s, i) => D[s[i]] << 6 | D[s[i + 1]], nv = GLOBE.v.length / 6, nf = GLOBE.f.length / 6, V = new Float32Array(nv * 3), F = new Uint16Array(nf * 3), L = new Uint8Array(nf), J = new Float32Array(nf), E = new Map(), W = [];
    for (let i = 0; i < V.length; i++) V[i] = two(GLOBE.v, i * 2) / 2047.5 - 1; for (let i = 0; i < F.length; i++) F[i] = two(GLOBE.f, i * 2);
    let sd = 7; const rand = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < nf; i++) { L[i] = D[GLOBE.l[i / 6 | 0]] >> i % 6 & 1; J[i] = (rand() - .5) * .13; for (let k = 0; k < 3; k++) { const a = F[i * 3 + k], b = F[i * 3 + (k + 1) % 3], key = a < b ? a * 4096 + b : b * 4096 + a, o = E.get(key); if (o === undefined) E.set(key, i); else if (L[o] !== L[i]) W.push(L[i] ? [a, b] : [b, a]); } }
    return M = { V, F, L, J, W, nv, nf };
  }
  const vec = (la, lo) => { const c = Math.cos(la * RAD); return [c * Math.sin(lo * RAD), Math.sin(la * RAD), c * Math.cos(lo * RAD)]; };
  const mix = (a, b, t) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join()})`, ramp = (...S) => Array.from({ length: N }, (_, i) => { const t = i / (N - 1) * (S.length - 1), k = Math.min(S.length - 2, t | 0); return mix(S[k], S[k + 1], t - k); });
  const SEA = ramp([9, 15, 30], [33, 52, 82], [66, 97, 134], [128, 166, 200]), LAND = ramp([38, 50, 74], [104, 124, 150], [170, 188, 207], [236, 242, 250]), WALL = ramp([12, 18, 34], [52, 68, 94], [102, 122, 146]);
  const sub = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
  // Great circle from a to b, lifted off the ground in the middle.
  const arc = (a, b, t) => { const w = sub(a, b) || 1e-4, s = Math.sin(w), p = Math.sin((1 - t) * w) / s, q = Math.sin(t * w) / s, h = UP + .02 + Math.sin(t * Math.PI) * (.06 + w * .13); return [(a[0] * p + b[0] * q) * h, (a[1] * p + b[1] * q) * h, (a[2] * p + b[2] * q) * h]; };

  // host: the box it fills. pins: [{ e, la, lo }] elements that ride on the globe.
  function make(host, o = {}) {
    const g = mesh(), cv = document.createElement('canvas'), c = cv.getContext('2d'), P = new Float32Array(g.nv * 3), sea = Array.from({ length: N }, () => []), land = Array.from({ length: N }, () => []), wall = Array.from({ length: N }, () => []); cv.className = 'glb'; cv.setAttribute('aria-hidden', 'true'); host.prepend(cv);
    let R = 0, X = 0, Y = 0, kk = 1, la = o.la ?? 25, lo = o.lo ?? -40, tla = la, tlo = lo, pace = o.pace || 3.2, on = true, raf = 0, last = 0, zoom = o.zoom || 1, tz = zoom, hold = 0, drag = null; const st = { pins: o.pins || [], routes: [], ring: null, drift: o.drift ?? 1 };
    const size = () => { const w = host.clientWidth, h = host.clientHeight; kk = Math.min(2, devicePixelRatio || 1); cv.width = Math.max(2, w * kk); cv.height = Math.max(2, h * kk); if (o.box) [X, Y, R] = o.box(w, h); else { X = w / 2; Y = h / 2; R = Math.min(w, h) * (o.r || .37); } };
    let sA, cA, sB, cB; const turn = v => { const x = v[0] * cA - v[2] * sA, z = v[0] * sA + v[2] * cA; return [x, v[1] * cB - z * sB, v[1] * sB + z * cB]; }, put = v => { const p = turn(v), s = R * zoom / (1 - p[2] * .13); return [X + p[0] * s, Y - p[1] * s, p[2], s]; };
    const seen = p => p[2] > .17 || Math.hypot(p[0] - X, p[1] - Y) > R * zoom * 1.045;
    function draw(now) {
      if (!cv.width) return; const T = now / 1000, sway = calm() ? 0 : st.drift * Math.sin(T * .23) * 5; sA = Math.sin((lo + sway) * RAD); cA = Math.cos((lo + sway) * RAD); sB = Math.sin(la * RAD); cB = Math.cos(la * RAD);
      c.setTransform(kk, 0, 0, kk, 0, 0); c.clearRect(0, 0, cv.width, cv.height); const r = R * zoom, V = g.V;
      let f = c.createRadialGradient(X, Y, r * .9, X, Y, r * 1.34); f.addColorStop(0, 'rgba(126,190,255,.5)'); f.addColorStop(.32, 'rgba(92,150,235,.17)'); f.addColorStop(1, 'rgba(60,110,220,0)'); c.fillStyle = f; c.beginPath(); c.arc(X, Y, r * 1.34, 0, 7); c.fill();
      for (let i = 0; i < g.nv; i++) { const a = V[i * 3], b = V[i * 3 + 1], d = V[i * 3 + 2], x = a * cA - d * sA, z = a * sA + d * cA; P[i * 3] = x; P[i * 3 + 1] = b * cB - z * sB; P[i * 3 + 2] = b * sB + z * cB; }
      // light from the upper left
      const LX = -.5, LY = .56, LZ = .66, sx = (i, u) => X + P[i] * u * r / (1 - P[i + 2] * u * .13), sy = (i, u) => Y - P[i + 1] * u * r / (1 - P[i + 2] * u * .13); for (let i = 0; i < N; i++) sea[i].length = land[i].length = wall[i].length = 0;
      for (let i = 0; i < g.nf; i++) {
        const a = g.F[i * 3] * 3, b = g.F[i * 3 + 1] * 3, d = g.F[i * 3 + 2] * 3, z = P[a + 2] + P[b + 2] + P[d + 2]; if (z < -.1) continue; const u = g.L[i] ? UP : 1, ax = sx(a, u), ay = sy(a, u), bx = sx(b, u), by = sy(b, u), dx = sx(d, u), dy = sy(d, u); if ((bx - ax) * (dy - ay) - (by - ay) * (dx - ax) >= 0) continue;
        let nx = (P[b + 1] - P[a + 1]) * (P[d + 2] - P[a + 2]) - (P[b + 2] - P[a + 2]) * (P[d + 1] - P[a + 1]), ny = (P[b + 2] - P[a + 2]) * (P[d] - P[a]) - (P[b] - P[a]) * (P[d + 2] - P[a + 2]), nz = (P[b] - P[a]) * (P[d + 1] - P[a + 1]) - (P[b + 1] - P[a + 1]) * (P[d] - P[a]); const m = Math.hypot(nx, ny, nz) || 1, lit = Math.max(0, (nx * LX + ny * LY + nz * LZ) / m), s = Math.max(0, Math.min(N - 1, ((lit * .8 + .1 + g.J[i]) * N) | 0)); (g.L[i] ? land : sea)[s].push(ax, ay, bx, by, dx, dy);
      }
      for (const [i, j] of g.W) { const a = i * 3, b = j * 3; if (P[a + 2] + P[b + 2] < -.05) continue; const x1 = sx(a, 1), y1 = sy(a, 1), x2 = sx(b, 1), y2 = sy(b, 1), x3 = sx(b, UP), y3 = sy(b, UP); if ((x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1) >= 0) continue; const e = Math.max(0, Math.min(1, .5 + (-(y2 - y1) * LX - (x2 - x1) * LY) / (Math.hypot(x2 - x1, y2 - y1) || 1) * .5)); wall[e * (N - 1) | 0].push(x1, y1, x2, y2, x3, y3, sx(a, UP), sy(a, UP)); }
      c.lineJoin = 'round'; const fill = (L, C, n) => { for (let s = 0; s < N; s++) { const q = L[s]; if (!q.length) continue; c.beginPath(); for (let i = 0; i < q.length; i += n * 2) { c.moveTo(q[i], q[i + 1]); for (let k = 1; k < n; k++) c.lineTo(q[i + k * 2], q[i + k * 2 + 1]); c.closePath(); } c.fillStyle = c.strokeStyle = C[s]; c.lineWidth = .8; c.stroke(); c.fill(); } }; fill(sea, SEA, 3); fill(wall, WALL, 4); fill(land, LAND, 3);
      f = c.createRadialGradient(X - r * .34, Y - r * .38, r * .1, X, Y, r * 1.05); f.addColorStop(0, 'rgba(255,255,255,.15)'); f.addColorStop(.45, 'rgba(255,255,255,0)'); f.addColorStop(.8, 'rgba(4,6,20,.16)'); f.addColorStop(1, 'rgba(4,6,20,.62)'); c.fillStyle = f; c.beginPath(); c.arc(X, Y, r * 1.04, 0, 7); c.fill();
      f = c.createRadialGradient(X, Y, r * .955, X, Y, r * 1.075); f.addColorStop(0, 'rgba(150,205,255,0)'); f.addColorStop(.6, 'rgba(170,215,255,.42)'); f.addColorStop(1, 'rgba(120,180,255,0)'); c.fillStyle = f; c.beginPath(); c.arc(X, Y, r * 1.08, 0, 7); c.fill();
      st.routes.forEach(q => route(q, T)); if (st.ring) rings(st.ring, T);
      for (const p of st.pins) { const q = put(vec(p.la, p.lo).map(x => x * UP)), v = q[2] > .12; p.e.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`; if (p.v !== v) { p.v = v; p.e.classList.toggle('back', !v); } }
    }
    // q: { a, b, col, t: how much of it is drawn, at: where the traveller is or null }
    function route(q, T) {
      const n = 46, w = q.t ?? 1, L = []; for (let i = 0; i <= n; i++) L.push(put(arc(q.a, q.b, i / n * w))); c.save(); c.lineCap = 'round'; const run = (wd, st0, dash, off = 0) => { c.lineWidth = wd; c.strokeStyle = st0; c.setLineDash(dash); c.lineDashOffset = off; c.beginPath(); let up = false; for (const p of L) { if (!seen(p)) { up = false; continue; } up ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); up = true; } c.stroke(); };
      c.globalAlpha = q.dim ? .4 : 1; c.shadowColor = q.col; c.shadowBlur = q.dim ? 0 : 12 * kk; run(q.dim ? 1.4 : 2.6, q.col, q.dim ? [4, 6] : [], calm() ? 0 : -T * 9); if (!q.dim) { c.shadowBlur = 0; run(1.4, '#ffffff', [3, 13], calm() ? 0 : -T * 34); }
      if (q.at !== undefined && q.at !== null) { for (let i = 9; i >= 0; i--) { const t = q.at - i * .016 * (q.dir || 1); if (t < 0 || t > 1) continue; const p = put(arc(q.a, q.b, t)); if (!seen(p)) continue; c.globalAlpha = (1 - i / 10) * (q.dim ? .55 : 1); c.fillStyle = i ? q.col : '#ffffff'; c.shadowBlur = i ? 0 : 18 * kk; c.beginPath(); c.arc(p[0], p[1], (q.dim ? 3 : 5) * (1 - i / 14), 0, 7); c.fill(); } } c.restore();
    }
    function rings(q, T) {
      const v = vec(q.la, q.lo), n = Math.abs(v[1]) > .98 ? [1, 0, 0] : [0, 1, 0], u = [n[1] * v[2] - n[2] * v[1], n[2] * v[0] - n[0] * v[2], n[0] * v[1] - n[1] * v[0]], m = Math.hypot(...u) || 1, e = u.map(x => x / m), w = [v[1] * e[2] - v[2] * e[1], v[2] * e[0] - v[0] * e[2], v[0] * e[1] - v[1] * e[0]];
      if (put(v)[2] < .05) return; for (const k of [0, .5]) { const t = calm() ? .35 + k * .6 : (T * .55 + k) % 1, s = .03 + t * .13; c.strokeStyle = q.col; c.globalAlpha = (1 - t) * .95; c.lineWidth = 2.4 * (1 - t * .5); c.beginPath(); for (let i = 0; i <= 32; i++) { const a = i / 32 * 6.2832, p = put([0, 1, 2].map(j => (v[j] + e[j] * Math.cos(a) * s + w[j] * Math.sin(a) * s) * UP * 1.004)); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.stroke(); } c.globalAlpha = 1;
    }
    const near = (a, b) => ((b - a + 540) % 360 + 360) % 360 - 180;
    function step(now) {
      if (!on) return; if (!cv.isConnected) return stop(); raf = requestAnimationFrame(step); if (host.closest('[hidden]')) return; const d = Math.min(.06, (now - (last || now)) / 1000); if (o.fps && now - last < 1000 / o.fps - 3) return; last = now; if (!drag && now > hold) { const k = 1 - Math.exp(-d * pace); la += (tla - la) * k; lo += near(lo, tlo) * k; } zoom += (tz - zoom) * (1 - Math.exp(-d * 3)); o.tick?.(now, d, st); draw(now);
    }
    const look = (a, b, p, now) => { tla = Math.max(-72, Math.min(72, a)); tlo = b; if (p) pace = p; hold = 0; if (now || calm()) { la = tla; lo = tlo; zoom = tz; draw(performance.now()); } }, stop = () => { on = false; cancelAnimationFrame(raf); removeEventListener('resize', size2); }, size2 = () => { size(); draw(performance.now()); };
    // Turning it by hand.
    if (o.grab) { cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); cv.classList.add('held'); }); cv.addEventListener('pointermove', e => { if (!drag) return; const k = 57 / (R * zoom); lo -= (e.clientX - drag[0]) * k; la = Math.max(-80, Math.min(80, la + (e.clientY - drag[1]) * k)); drag = [e.clientX, e.clientY]; if (calm()) draw(performance.now()); }); const up = () => { if (!drag) return; drag = null; hold = performance.now() + 5000; cv.classList.remove('held'); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); }
    size(); addEventListener('resize', size2); draw(performance.now()); if (!calm()) raf = requestAnimationFrame(step);
    return { cv, st, look, stop, draw: () => draw(performance.now()), zoom: (z, now) => { tz = z; if (now || calm()) zoom = z; }, at: (a, b) => { const p = put(vec(a, b).map(x => x * UP)), q = cv.getBoundingClientRect(), s = q.width / (cv.width / kk || 1); return [q.left + p[0] * s, q.top + p[1] * s, p[2]]; }, resize: size2 };
  }
  // Point between two places, to look at a whole route.
  const mid = (a, b) => { const v = vec(...a), w = vec(...b), m = v.map((x, i) => x + w[i] * 1.25), l = Math.hypot(...m) || 1; return [Math.asin(m[1] / l) / RAD, Math.atan2(m[0], m[2]) / RAD]; };
  return { make, vec, mid, sub };
})();
