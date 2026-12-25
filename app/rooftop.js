'use strict';
// The Rooftop: the run of Triple Threat Online, played offline. Ten wins or three losses end it, and every win drops a ball for a prize.
// From NBA 2K23: three on three to 21, ten wins or three losses, three prize boards. The boards change every week (app/rotation.js). Their prizes and chances are ours.
const Roof = (() => {
  const CREW = ['Rooftop Regulars', 'Skyline Three', 'Night Court', 'Corner Store Crew', 'Chain Net Kings', 'Next Up', 'Winners Stay', 'Water Tower Trio', 'Sunset Shooters', 'Fire Escape Five', 'The Penthouse', 'City Lights'];
  const rS = () => S.roof = S.roof || { w: 0, l: 0, balls: [], runs: 0, full: 0, best: 0, all: 0 }, balls = () => S.roof?.balls.length || 0, tier = w => w < 3 ? 0 : w < 6 ? 1 : 2, TN = ['Street board', 'Skyline board', 'Penthouse board'];
  // Nine pockets a board, the best ones at the edges, where few balls end up.
  const B = () => Rot.boards();
  // A ball meets eight pegs and goes left or right at each: the odds of the pockets follow from that.
  const ODDS = [1, 8, 28, 56, 70, 56, 28, 8, 1].map(n => n / 256);
  const lv = () => Math.min(5, 2 + Math.floor(rS().w / 3));
  function setup() { const T = S.tt.map(i => BY[i]), a = Math.round(T.reduce((x, c) => x + (c?.o || 80), 0) / 3), o = Math.max(74, Math.min(99, a - 1 + Math.floor(rS().w / 3))), mn = T.map(c => c?.n), P = rivals(o - 1, Math.min(99, o + 1), 40).filter((c, i, L) => !mn.includes(c.n) && L.findIndex(x => x.n === c.n) === i), p = TTD[lv()][4]; return { opp: { name: CREW[(rS().all) % CREW.length], cards: P.slice(0, 3), up: Math.max(0, lv() - 3) }, size: 3, base: Math.round(650 * p), tok: Math.round(3 * p) }; }
  function finish(G, { win }) {
    const r = rS(); r.all++; win ? r.w++ : r.l++; let s = `Rooftop run: ${wl(r)}.`; if (win) { num('roofw'); r.balls.push(tier(r.w - 1)); s += ` A ball for the ${TN[tier(r.w - 1)]}.`; }
    r.best = Math.max(r.best, r.w); if (r.w >= 10) { r.full++; const p = { pack: 3, tok: 60, dt: 1 }; payPrize(p); s += ` Ten wins, the run is complete: ${prizeText(p)}.`; }
    if (r.w >= 10 || r.l >= 3) { r.runs++; s += r.w >= 10 ? ' A new run starts.' : ` Three losses end the run at ${r.w} win${r.w === 1 ? '' : 's'}. A new one starts.`; r.last = r.w; r.w = r.l = 0; } return s;
  }
  // ---------- the board ----------
  const W = 640, HB = 580, X = i => 80 + i * 60, rowY = k => 112 + k * 42, FLOOR = 520, C8 = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; };
  const pegs = () => Array.from({ length: 8 }, (_, k) => Array.from({ length: k + 1 }, (_, j) => [320 + (j - k / 2) * 60, rowY(k)])).flat(), RIM = Array.from({ length: 13 }, (_, i) => [30, 60 + i * 40, i]).concat(Array.from({ length: 13 }, (_, i) => [610, 60 + i * 40, 13 - i])), CUP = ['#ffd24a', '#c77dff', '#4fa8ff', '#4fd07a', '#9aa3c0', '#4fd07a', '#4fa8ff', '#c77dff', '#ffd24a'];
  const cupWord = r => r.mt ? fmt(r.mt) : r.tok ? r.tok + ' tok' : r.pick ? r.pick + ' pick' + (r.pick > 1 ? 's' : '') : r.ball ? GEMS[r.ball][0].split(' ').pop() : r.take ? 'Takeover' : r.dt ? 'Ticket' : r.spin ? 'Spin' : r.item ? 'Badge' : 'Pack', chance = x => x >= .1 ? Math.round(x * 100) + '%' : x > 0 ? (x * 100).toFixed(1) + '%' : '';
  const board = t => `<div class="rfb t${t}"><svg viewBox="0 0 ${W} ${HB}" aria-hidden="true"><defs><linearGradient id="rfg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffd24a"/><stop offset=".5" stop-color="#ff7a3c"/><stop offset="1" stop-color="#c23bd8"/></linearGradient><linearGradient id="rfd" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#120d2ab8"/><stop offset=".6" stop-color="#0c0a1c70"/><stop offset="1" stop-color="#07060fd9"/></linearGradient><radialGradient id="rfk" cx=".35" cy=".3"><stop stop-color="#fff"/><stop offset=".45" stop-color="#ffc58f"/><stop offset="1" stop-color="#9a3d12"/></radialGradient><clipPath id="rfc"><rect x="16" y="16" width="608" height="548" rx="30"/></clipPath></defs><g clip-path="url(#rfc)"><image href="look/fx/court_night.webp" x="-120" y="0" width="880" height="580" preserveAspectRatio="xMidYMid slice"/><rect width="640" height="580" fill="url(#rfd)"/></g><rect x="16" y="16" width="608" height="548" rx="30" fill="none" stroke="#07060f" stroke-width="18"/><rect x="16" y="16" width="608" height="548" rx="30" fill="none" stroke="url(#rfg)" stroke-width="5"/>${RIM.map(([x, y, i]) => `<circle class="lb" style="--i:${i}" cx="${x < 100 ? 16 : 624}" cy="${y}" r="4.500"/>`).join('')}<path d="M110 96L320 74L530 96" fill="none" stroke="#ffffff14" stroke-width="2"/>${pegs().map(([x, y], i) => `<ellipse cx="${x + 3}" cy="${y + 9}" rx="7" ry="3" fill="#0007"/><circle class="pg" data-i="${i}" cx="${x}" cy="${y}" r="7.500" fill="url(#rfk)"/>`).join('')}</svg><div class="rfn"><span>${TN[t]}</span></div><i class="rf-ch"></i><i class="rf-ball"></i><div class="rfp">${B()[t].map((r, i) => `<div data-i="${i}" title="${esc(prizeWord(r))}" style="--c:${CUP[i]}"><small>${chance(ODDS[i])}</small><span>${prizeArt(r)}</span><b>${esc(cupWord(r))}</b></div>`).join('')}</div></div>`;
  function drop() { const r = rS(); if (!r.balls.length) return null; const t = r.balls.shift(), path = Array.from({ length: 8 }, () => +(Math.random() < .5)), i = path.reduce((a, b) => a + b, 0), p = B()[t][i]; num('drop'); payPrize(p); save(); return { t, path, i, r: p }; }
  // Puts the ball at a point of the board. sq: how flat it is, rot: its turn.
  const put = (el, x, y, rot = 0, sq = 0) => { const k = el.offsetWidth / W; el.querySelector('.rf-ball').style.transform = `translate(${x * k}px,${y * k}px) translate(-50%,-50%) scale(${1 + sq * .2},${1 - sq * .22}) rotate(${rot}deg)`; };
  // The chute swings until the ball is let go.
  function sway(el) { const ch = el.querySelector('.rf-ch'), t0 = performance.now(); let raf = 0, x = 320; const f = () => { x = 320 + (calm() ? 0 : Math.sin((performance.now() - t0) / 620) * 74); const k = el.offsetWidth / W; ch.style.transform = `translate(${x * k}px,${58 * k}px) translate(-50%,-50%) rotate(${(320 - x) / 9}deg)`; put(el, x, 66, (x - 320) * 2); if (!calm()) raf = requestAnimationFrame(f); }; f(); return () => { cancelAnimationFrame(raf); return x; }; }
  // Falls from peg to peg. After each one the cups that are out of reach go dark and the chances of the others are shown. Near an edge everything slows down.
  function fall(el, path, x0) {
    const G = [...el.querySelectorAll('.pg')], cups = [...el.querySelectorAll('.rfp>div')], svg = el.querySelector('svg'), seg = []; let j = 0, p = [x0, 66];
    const reach = (r, k) => cups.forEach((c, i) => { const n = 8 - r, v = i < k || i > k + n ? 0 : C8(n, i - k) / Math.pow(2, n); c.classList.toggle('off', !v); c.firstChild.textContent = chance(v); });
    path.forEach((d, r) => { const q = [320 + (j - r / 2) * 60 + (Math.random() - .5) * 5, rowY(r) - 19], edge = r > 4 && (j < 2 || j > r - 2); seg.push({ a: p, b: q, h: r ? 20 + Math.random() * 7 : 4, d: (r ? 300 + Math.random() * 60 : 380) * (edge ? 1.35 + (r - 4) * .22 : 1), z: edge ? (r - 4) / 3 : 0, peg: r * (r + 1) / 2 + j, r, k: j }); p = q; j += d; });
    const last = seg[7].z, x = X(j); seg.push({ a: p, b: [x, FLOOR], h: 17, d: last ? 640 : 430, z: last, cup: 1 }, { a: [x, FLOOR], b: [x + 4, FLOOR], h: 30, d: 260, z: last, cup: 1 }, { a: [x + 4, FLOOR], b: [x, FLOOR], h: 10, d: 170, z: last, cup: 1 });
    const at = [0]; seg.forEach(s => at.push(at[at.length - 1] + s.d)); const T = at[at.length - 1];
    const ripple = q => { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('class', 'rp'); c.setAttribute('cx', q[0]); c.setAttribute('cy', q[1]); c.setAttribute('r', 9); svg.append(c); setTimeout(() => c.remove(), 520); };
    return new Promise(ok => {
      let done = false, raf = 0, cur = -1, z = 0, rot = 0, px = x0; const t0 = performance.now();
      const land = i => { const s = seg[i - 1]; if (!s) return; const box = el.getBoundingClientRect(), k = box.width / W, sx = box.left + s.b[0] * k, sy = box.top + s.b[1] * k; if (s.cup) { if (i === 9) { cups[j].classList.add('in'); Show.play('blacktop-loading-cardhit-last', { v: .6, len: 1 }); Fx.burst(sx, sy, [CUP[j], '#ffffff'], 26, { v: 380, up: 1, w: 1.600, s: 7 }); Hub.rumble(120, .5, .6); } return; } const g = G[s.peg]; g?.classList.add('hit'); ripple([+g.getAttribute('cx'), +g.getAttribute('cy')]); Show.play('card-hover-generic', { v: .75, len: .15, rate: 1 + s.r * .075 }); Fx.burst(sx, sy + 12 * k, ['#ffb36b', '#fff3c0'], 7, { v: 210, s: 5, l: .5 }); Hub.rumble(35, .15, .4); reach(s.r + 1, s.k + path[s.r]); };
      const end = () => { if (done) return; done = true; cancelAnimationFrame(raf); clearInterval(iv); Show.click = Show.leave = null; el.style.transform = ''; put(el, x, FLOOR, 0, 0); reach(8, j); cups[j].classList.add('in'); ok(); };
      const f = () => {
        if (done) return; const t = performance.now() - t0; if (t >= T) return end(); let i = Math.max(0, cur); while (t >= at[i + 1]) i++; while (cur < i) land(++cur);
        const s = seg[i], q = (t - at[i]) / s.d, up = i ? s.h : 0, bx = s.a[0] + (s.b[0] - s.a[0]) * q, by = s.a[1] + (s.b[1] - s.a[1]) * q * q - Math.sin(q * Math.PI) * up * (1 - q * .3); rot += (bx - px) * 3.200; px = bx; put(el, bx, by, rot, i && q < .22 ? 1 - q / .22 : 0);
        z += (s.z - z) * .07; const k = el.offsetWidth / W; if (z > .01) { el.style.transformOrigin = `${bx * k}px ${by * k}px`; el.style.transform = `scale(${(1 + z * .32).toFixed(3)})`; }
        if (!calm()) { const r = el.getBoundingClientRect(), m = r.width / W; Fx.L.push({ x: r.left + bx * m, y: r.top + by * m, vx: 0, vy: 0, dr: 0, gr: 0, l: .34, m: .7, s: 13 * m, c: '#ff8a3c', k: 0, r: 0, w: 0 }); Fx.go(); }
        raf = requestAnimationFrame(f);
      };
      if (calm()) { done = true; put(el, x, FLOOR); reach(8, j); return ok(); } const iv = setInterval(() => { if (document.hidden) f(); }, 300); Show.click = Show.leave = end; f();
    });
  }
  async function open() {
    if (!balls() || Show.on) return; Show.on = true; let then = null, halt = null;
    try {
      Show.up(); Show.rearm = null; Show.theme({ w: ['#ff8a4a', '#1a1030'] }); Show.el.classList.add('roof'); Snd.warm('pachinko-spwin-coinflip', 'pachinko-tokens-awarded', 'pachinko-spwin-reward-medal-appear', 'blacktop-loading-cardhit-last');
      for (;;) {
        const q = rS().balls, t = q[0], n = q.length; Show.st.innerHTML = `${stageBg('#ff8a4a')}<div class="rfs"><aside><small>Ball drop</small><h1>${TN[t]}</h1><p>Eight rows of pegs, nine cups. The best prizes are at the edges, where few balls end up.</p></aside>${board(t)}<aside class="r"><small>${n} ball${n > 1 ? 's' : ''} to drop</small><div class="rfq">${q.slice(0, 9).map((b, i) => `<i class="rf-ball t${b}" style="--i:${i}"></i>`).join('')}</div><p>${(L => L ? `Next win: a ball for the ${L}.` : '')(TN[tier(rS().w)])}</p></aside></div>`; const el = Show.st.querySelector('.rfb'); halt = sway(el); Show.play('ascension-right-side-card-panel-show', { v: .5 });
        Show.ui.innerHTML = '<button class="go big" data-k="go">Drop the ball</button><button data-k="no" data-pad="o">Later</button>'; Show.ui.firstChild.focus();
        const k = await new Promise(q => { Show.ui.querySelectorAll('button').forEach(b => b.onclick = () => q(b.dataset.k)); Show.click = e => { if (e.target.closest?.('.rfb')) q('go'); }; }); Show.click = null; const x0 = halt(); if (k !== 'go') return;
        const b4 = snap(), r = drop(); if (!r) return; hud(); Show.ui.innerHTML = ''; el.classList.add('go'); Show.play('pachinko-spwin-coinflip', { v: .7 }); await fall(el, r.path, x0); const p = el.querySelectorAll('.rfp>div')[r.i]; el.classList.add('done'); p.classList.add('win'); Show.play('pachinko-tokens-awarded', { v: .6 }); const [x, y] = mid2(p), top = epic(r.r); Fx.burst(x, y, [CUP[r.i], '#ffd24a', '#ffffff'], top ? 150 : 70, { v: top ? 1100 : 700, k: 1 }); if (top) Show.flash(CUP[r.i]); await nap(calm() ? 0 : top ? 1300 : 950);
        const w = await prizeStage(r.r, b4, r.r.take ? 'Straight to the edge' : 'Ball drop', balls() ? `Drop the next ball, ${balls()} left` : ''); if (w === 'more') continue; if (typeof w === 'function') then = w; return;
      }
    } finally { halt?.(); Show.on = false; Show.el?.classList.remove('roof'); Show.down(); hud(); go(view); if (then) setTimeout(then, 60); }
  }
  A.drop = () => open();
  const dots = () => { const r = rS(); return `<div class="run" role="img" aria-label="${r.w} of 10 wins">${Array.from({ length: 10 }, (_, i) => `<i class="${i < r.w ? 'on' : ''} t${tier(i)}"></i>`).join('')}</div><div class="rune"><span>${r.w} of 10 wins</span><span>${[0, 1, 2].map(i => `<i class="${i < r.l ? 'lost' : ''}"></i>`).join('')} losses</span></div>`; };
  More.roof = {
    n: 'The Rooftop', color: '#ff8a4a', page: 'roof', size: () => 3, ql: () => undefined, lv, setup, finish, block: () => balls() > 9 ? 'Drop your balls first.' : '',
    fin: () => { const r = rS(); return { kind: 'pips', label: 'Rooftop run', size: 10, from: r.w, marks: [3, 6, 10], reset: r.l >= 2, note: `A win drops a ball on the ${TN[tier(r.w)]}`, bad: r.l >= 2 ? 'Third loss. The run is over.' : `${2 - r.l} more loss${r.l === 1 ? '' : 'es'} end${r.l === 1 ? 's' : ''} the run.` }; },
    sub: () => `${rS().w} of 10 wins, ${rS().l} of 3 losses`, after: () => `Rooftop, ${rS().w} win${rS().w === 1 ? '' : 's'} and ${rS().l} loss${rS().l === 1 ? '' : 'es'} in this run`,
    strip: (G, put) => { const r = rS(); put(`Win ${r.w + 1} of 10: <b>a ball for the ${TN[tier(r.w)]}</b>`, 'pz'); put(`Losses: <b>${r.l} of 3</b>`); }
  };
  SUB.roof = 'play';
  V.roof = () => {
    const r = rS(), T = S.tt.map(i => BY[i]), full = T.every(Boolean), t = tier(r.w);
    return `<section class="mhero roof" style="--bg:url(look/fx/mural_d.webp)"><div><small>Triple Threat</small><h1 class="mword">The Rooftop</h1><p>Three on three, first to 21, on one run. Ten wins finish it, three losses end it. Every win drops a ball, and later wins drop it on a better board.</p>${dots()}<div class="row">${balls() ? `<button class="go" data-a="drop">Drop ${balls() > 1 ? balls() + ' balls' : 'the ball'}</button>` : ''}<button class="${balls() ? '' : 'go'}" data-a="mode" data-k="roof">Play the Rooftop</button><button data-a="lnt" data-k="tt">${full ? 'Change lineup' : 'Pick your three players'}</button></div><p class="mfacts"><b>${TTD[lv()][0]}</b> now, harder every three wins. Best run: ${r.best} wins, ${r.full} complete.</p></div><div class="fan">${T.filter(Boolean).map(c => card(c)).join('')}</div></section>
    <div class="row sp mt"><h2>Prize boards<small class="lsn">New on Monday</small></h2><span class="dim">Chance of a pocket, from the edge to the middle: ${ODDS.slice(0, 5).map(x => (x * 100).toFixed(x < .01 ? 1 : 0) + '%').join(', ')}</span></div><div class="rf-rows">${B().map((L, i) => `<section class="${i === t ? 'on' : ''}"><h3>${TN[i]}<span>Wins ${['1 to 3', '4 to 6', '7 to 10'][i]}</span></h3><div>${L.map(p => `<div class="ld">${`<div class="ldi">${prizeArt(p)}</div>`}<b>${esc(prizeWord(p))}</b></div>`).join('')}</div></section>`).join('')}</div><p>A complete run adds an End Game Pack, 60 tokens and a Draft ticket.</p>`;
  };
  return { balls, open, drop, tier, dots, state: rS };
})();
