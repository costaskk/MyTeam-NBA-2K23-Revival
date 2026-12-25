'use strict';
// The Rooftop: the run of Triple Threat Online, played offline. Ten wins or three losses end it, and every win drops a ball for a prize.
// From NBA 2K23: three on three to 21, ten wins or three losses, three prize boards. Prizes and chances on the boards are ours.
const Roof = (() => {
  const CREW = ['Rooftop Regulars', 'Skyline Three', 'Night Court', 'Corner Store Crew', 'Chain Net Kings', 'Next Up', 'Winners Stay', 'Water Tower Trio', 'Sunset Shooters', 'Fire Escape Five', 'The Penthouse', 'City Lights'];
  const rS = () => S.roof = S.roof || { w: 0, l: 0, balls: [], runs: 0, full: 0, best: 0, all: 0 }, balls = () => S.roof?.balls.length || 0, tier = w => w < 3 ? 0 : w < 6 ? 1 : 2, TN = ['Street board', 'Skyline board', 'Penthouse board'];
  // Nine pockets a board, the best ones at the edges, where few balls end up.
  const B = [
    [{ pack: 2 }, { tok: 10 }, { mt: 2500 }, { tok: 3 }, { mt: 1000 }, { tok: 3 }, { mt: 2500 }, { pick: 1 }, { dt: 1 }],
    [{ pack: 3 }, { tok: 25 }, { mt: 5000 }, { tok: 6 }, { mt: 2000 }, { pick: 1 }, { mt: 5000 }, { pack: 1 }, { ball: 'diamond' }],
    [{ take: 1 }, { ball: 'pink' }, { tok: 40 }, { mt: 9000 }, { pack: 2 }, { mt: 6000 }, { pick: 4 }, { pack: 3 }, { ball: 'opal' }]
  ];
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
  const X = i => 80 + i * 60, W = 640, rowY = k => 70 + k * 46, pegs = () => Array.from({ length: 8 }, (_, k) => Array.from({ length: k + 1 }, (_, j) => [320 + (j - k / 2) * 60, rowY(k)])).flat();
  const board = t => `<div class="rfb t${t}"><svg viewBox="0 0 ${W} 520" aria-hidden="true"><defs><linearGradient id="rfg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffb347"/><stop offset="1" stop-color="#ff5e62"/></linearGradient></defs><rect x="20" y="10" width="600" height="500" rx="26" fill="#0c0a1ce8" stroke="url(#rfg)" stroke-width="4"/>${pegs().map(([x, y], i) => `<circle class="pg" data-i="${i}" cx="${x}" cy="${y}" r="7"/>`).join('')}${Array.from({ length: 10 }, (_, i) => `<path d="M${50 + i * 60} 442V504" stroke="#ffffff30" stroke-width="3"/>`).join('')}</svg><i class="rf-ball"></i><div class="rfp">${B[t].map((r, i) => `<div data-i="${i}" title="${esc(prizeWord(r))}"><span>${prizeArt(r)}</span><b>${esc(r.mt ? fmt(r.mt) : r.tok ? r.tok + ' tok' : r.pick ? r.pick + ' pick' + (r.pick > 1 ? 's' : '') : r.ball ? GEMS[r.ball][0].split(' ').pop() : r.take ? 'Takeover' : r.dt ? 'Ticket' : 'Pack')}</b></div>`).join('')}</div></div>`;
  function drop() { const r = rS(); if (!r.balls.length) return null; const t = r.balls.shift(), path = Array.from({ length: 8 }, () => +(Math.random() < .5)), i = path.reduce((a, b) => a + b, 0), p = B[t][i]; num('drop'); payPrize(p); save(); return { t, path, i, r: p }; }
  function fall(el, path) {
    const ball = el.querySelector('.rf-ball'), k = el.offsetWidth / W, G = [...el.querySelectorAll('.pg')], pts = [[320, 22]]; let j = 0; path.forEach((d, r) => { pts.push([320 + (j - r / 2) * 60, rowY(r) - 14, r * (r + 1) / 2 + j]); j += d; }); pts.push([X(j), 470]);
    const place = (x, y) => ball.style.transform = `translate(${x * k}px,${y * k}px) translate(-50%,-50%) rotate(${x * 3}deg)`, DUR = calm() ? 1 : 300;
    return new Promise(ok => { let done = false, raf = 0, seg = -1; const t0 = performance.now(), end = () => { if (done) return; done = true; cancelAnimationFrame(raf); clearInterval(iv); Show.click = Show.leave = null; place(...pts[pts.length - 1]); ok(); }; const f = () => { if (done) return; const t = (performance.now() - t0) / DUR, i = Math.floor(t); if (i >= pts.length - 1) return end(); if (i !== seg) { seg = i; if (i) { const e = G[pts[i][2]]; e?.classList.add('hit'); Show.play('card-hover-generic', { v: .7, len: .15 }); } } const a = pts[i], b = pts[i + 1], q = t - i, h = i ? 17 : 0; place(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q * q - Math.sin(q * Math.PI) * h * (1 - q * .4)); raf = requestAnimationFrame(f); }; const iv = setInterval(() => { if (document.hidden) f(); }, 300); Show.click = Show.leave = end; f(); });
  }
  async function open() {
    if (!balls() || Show.on) return; Show.on = true; let then = null;
    try {
      Show.up(); Show.rearm = null; Show.theme({ w: ['#ff8a4a', '#1a1030'] }); Show.el.classList.add('roof'); Snd.warm('pachinko-spwin-coinflip', 'pachinko-tokens-awarded', 'pachinko-spwin-reward-medal-appear');
      for (;;) {
        const t = rS().balls[0]; Show.st.innerHTML = `<div class="rfs"><h1>${TN[t]}</h1><p>${balls()} ball${balls() > 1 ? 's' : ''} to drop. More wins in a run open better boards.</p>${board(t)}</div>`; const el = Show.st.querySelector('.rfb'), b0 = el.querySelector('.rf-ball'), k0 = el.offsetWidth / W; b0.style.transform = `translate(${320 * k0}px,${22 * k0}px) translate(-50%,-50%)`;
        Show.ui.innerHTML = '<button class="go big" data-k="go">Drop the ball</button><button data-k="no" data-pad="o">Later</button>'; Show.ui.firstChild.focus();
        const k = await new Promise(q => { Show.ui.querySelectorAll('button').forEach(b => b.onclick = () => q(b.dataset.k)); Show.click = e => { if (e.target.closest?.('.rfb')) q('go'); }; }); Show.click = null; if (k !== 'go') return;
        const b4 = snap(), r = drop(); if (!r) return; hud(); Show.ui.innerHTML = ''; Show.play('pachinko-spwin-coinflip', { v: .7 }); await fall(el, r.path); const p = el.querySelectorAll('.rfp>div')[r.i]; p.classList.add('win'); Show.play('pachinko-tokens-awarded', { v: .6 }); const [x, y] = mid2(p); Fx.burst(x, y, ['#ff9a4a', '#ffd24a', '#ffffff'], 70, { v: 700, k: 1 }); await nap(calm() ? 0 : 700);
        const q = await prizeStage(r.r, b4, 'Ball drop', balls() ? `Drop the next ball, ${balls()} left` : ''); if (q === 'more') continue; if (typeof q === 'function') then = q; return;
      }
    } finally { Show.on = false; Show.el?.classList.remove('roof'); Show.down(); hud(); go(view); if (then) setTimeout(then, 60); }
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
    <div class="row sp mt"><h2>Prize boards</h2><span class="dim">Chance of a pocket, from the edge to the middle: ${ODDS.slice(0, 5).map(x => (x * 100).toFixed(x < .01 ? 1 : 0) + '%').join(', ')}</span></div><div class="rf-rows">${B.map((L, i) => `<section class="${i === t ? 'on' : ''}"><h3>${TN[i]}<span>Wins ${['1 to 3', '4 to 6', '7 to 10'][i]}</span></h3><div>${L.map(p => `<div class="ld">${`<div class="ldi">${prizeArt(p)}</div>`}<b>${esc(prizeWord(p))}</b></div>`).join('')}</div></section>`).join('')}</div><p>A complete run adds an End Game Pack, 60 tokens and a Draft ticket.</p>`;
  };
  return { balls, open, drop, tier, dots, state: rS };
})();
