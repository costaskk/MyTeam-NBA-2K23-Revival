'use strict';
// The prize wheel of NBA 2K23: one spin after every Clutch Time win and one with the daily login. The Takeover player of the week is on it.
// Also the prize screen the wheel shares with the ball drop of the Rooftop.
const prizeArt = r => r.take ? (c => c ? card(c, { sm: 1, a: 'nop' }) : rtPic({ k: 'tok', n: 60 }))(Take.spare()) : r.item || r.dt ? rtPic(asTile(r)) : prizeIcon(r);
const prizeWord = r => r.take ? (c => c ? c.n : '60 tokens')(Take.spare()) : prizeText(r);
// The prize in its light, over the wheel or the board. Resolves with the button that was pressed.
async function prizeStage(r, before, head, more) {
  const L = gained(before), c = L.find(x => x.k === 'card'); if (c && isTop(c.c) && (S.cut || 'full') !== 'off') await Show.cut(c.c, c.nw, head);
  Show.st.insertAdjacentHTML('beforeend', `<div class="prw"><i class="rays"></i><h2>${esc(head)}</h2><div class="rwl">${L.map(still).join('') || still(asTile(r))}</div></div>`); if (c) wantArt([c.c]);
  Show.play('pachinko-spwin-reward-medal-appear'); const [x, y] = mid2(Show.st.querySelector('.prw .rwl')); Show.flash('#fff3c0'); Fx.burst(x, y, ['#ffd24a', '#fff3c0', '#5fff4f'], 130, { v: 950, k: 1, s: 11 });
  const pack = L.find(q => q.k === 'pack'); Show.ui.innerHTML = `<span class="row">${more ? `<button class="go" data-k="more">${more}</button>` : ''}${pack ? '<button data-k="pack" data-pad="t">Open the pack</button>' : ''}<button class="${more ? '' : 'go'}" data-k="ok" data-pad="o">Done</button></span>`; Show.ui.querySelector('.go').focus();
  const k = await new Promise(q => Show.ui.querySelectorAll('button').forEach(b => b.onclick = () => q(b.dataset.k))); return k === 'pack' ? () => A.heldopen({ dataset: { k: String(pack.p) } }) : k;
}
const Wheel = (() => {
  const N = 12, SEG = 360 / N, wS = () => S.wheel = S.wheel || { ct: 0, day: 0, n: 0 };
  const n = () => S.wheel ? S.wheel.ct + S.wheel.day : 0, add = (k, x = 1) => { wS()[k] += x; };
  // Weight out of 100 and prize, clockwise from the top. The weights are ours, NBA 2K23 never showed its own.
  const TABLE = [[2, { take: 1 }], [16, { mt: 1000 }], [9, { tok: 5 }], [6, { item: 'boost' }], [12, { mt: 2000 }], [6, { pick: 1 }], [5, { pack: 1 }], [15, { mt: 1500 }], [8, { tok: 10 }], [7, { item: 'badge' }], [10, { mt: 3000 }], [4, { tok: 25 }]];
  // The badge and the boost on the wheel are real ones, new every day.
  const row = () => TABLE.map(([w, r], i) => ({ w, r: r.item ? { item: r.item === 'badge' ? `badge:${1 + modn(dayNo(), 3)}:${pickBy(dayNo() * 31 + 7, [...Array(64).keys()], 1)[0]}` : `boost:${1 + modn(dayNo() + 1, 3)}:${pickBy(dayNo() * 17 + 3, [0, 5, 6, 7, 9, 12, 14, 15, 18, 19, 24, 26, 28], 1)[0]}` } : r }));
  function spin() { if (n() < 1) return null; const s = wS(), L = row(); let x = Math.random() * 100, i = 0; while (i < N - 1 && (x -= L[i].w) >= 0) i++; s.day ? s.day-- : s.ct--; s.n++; num('spin'); payPrize(L[i].r); save(); return { i, r: L[i].r }; }

  const P = (r, a) => { const t = (a - 90) * Math.PI / 180; return `${(Math.cos(t) * r).toFixed(2)} ${(Math.sin(t) * r).toFixed(2)}`; };
  const COL = ['#6b2fd6', '#141231', '#2a6f35', '#141231', '#3b2a86', '#141231'];
  const face = () => { const L = row(); return `<div class="wh"><i class="wh-glow"></i><div class="wh-disc"><svg viewBox="-200 -200 400 400" aria-hidden="true"><circle r="198" fill="#0b0a18"/>${L.map((_, i) => `<path d="M0 0L${P(188, i * SEG - SEG / 2)}A188 188 0 0 1 ${P(188, i * SEG + SEG / 2)}Z" fill="${i ? COL[i % 6] : '#e9a92b'}" stroke="#ffffff22"/>`).join('')}<circle r="188" fill="none" stroke="#5fff4f" stroke-width="3" opacity=".8"/>${L.map((_, i) => `<circle cx="${P(188, i * SEG + SEG / 2).split(' ')[0]}" cy="${P(188, i * SEG + SEG / 2).split(' ')[1]}" r="5" fill="#eaffd8"/>`).join('')}</svg>${L.map((x, i) => `<div class="wh-p ${x.r.take ? 'top' : ''}" style="--a:${i * SEG}deg"><span>${prizeArt(x.r)}</span><b>${esc(x.r.take ? 'Takeover' : x.r.item ? x.r.item.startsWith('badge') ? 'Badge' : 'Boost' : x.r.mt ? fmt(x.r.mt) + ' MT' : x.r.tok ? x.r.tok + ' tokens' : x.r.pick ? 'Pick' : 'Pack')}</b></div>`).join('')}</div><div class="wh-hub"><img alt="" src="art/myteam.png"></div><i class="wh-pin"></i></div>`; };
  const turn = (d, a) => d.style.transform = `rotate(${a}deg)`;
  // Four quick turns, then slower and slower. The pin clicks at every peg.
  function run(disc, pin, from, to) {
    return new Promise(ok => {
      const T = calm() ? 1 : 5200, t0 = performance.now(); let last = Math.floor((from + SEG / 2) / SEG), done = false, raf = 0;
      const end = () => { if (done) return; done = true; cancelAnimationFrame(raf); clearInterval(iv); Show.click = Show.leave = null; turn(disc, to); ok(); };
      const f = () => { if (done) return; const q = Math.min(1, (performance.now() - t0) / T), a = from + (to - from) * (1 - Math.pow(1 - q, 3.6)); turn(disc, a); const k = Math.floor((a + SEG / 2) / SEG); if (k !== last) { last = k; pin.classList.remove('tick'); void pin.offsetWidth; pin.classList.add('tick'); Show.play('card-hover-generic', { v: .55, len: .12 }); } if (q >= 1) return end(); raf = requestAnimationFrame(f); };
      const iv = setInterval(() => { if (document.hidden) f(); }, 300); Show.click = Show.leave = end; f();
    });
  }
  async function open() {
    if (n() < 1 || Show.on) return; Show.on = true; let then = null;
    try {
      Show.up(); Show.rearm = null; Show.theme({ w: ['#5fd04f', '#1c1330'] }); Show.el.classList.add('wheel'); Snd.warm('pachinko-spwin', 'pachinko-spwin-reward-medal-appear', 'card-hover-generic'); let at = 0;
      for (;;) {
        const s = wS(); Show.st.innerHTML = `<div class="whs">${face()}<div class="wh-t"><h1>${s.day ? 'Daily spin' : 'Clutch Time wheel'}</h1><p>${n()} spin${n() > 1 ? 's' : ''} waiting. ${(c => c ? `${esc(c.n)}, the Takeover player of this week, is the golden field.` : 'You own every Takeover player, the golden field pays 60 tokens.')(Take.spare())}</p><ul>${row().slice().sort((a, b) => a.w - b.w).map(x => `<li><span>${esc(prizeWord(x.r))}</span><b>${x.w}%</b></li>`).join('')}</ul></div></div>`;
        const d = Show.st.querySelector('.wh-disc'), pin = Show.st.querySelector('.wh-pin'); turn(d, at); wantArt([Take.spare()].filter(Boolean)); Show.play('reward-market-dark-matters-show', { v: .4 });
        Show.ui.innerHTML = '<button class="go big" data-k="go">Spin</button><button data-k="no" data-pad="o">Later</button>'; Show.ui.firstChild.focus();
        const k = await new Promise(q => { Show.ui.querySelectorAll('button').forEach(b => b.onclick = () => q(b.dataset.k)); Show.click = e => { if (e.target.closest?.('.wh')) q('go'); }; }); Show.click = null; if (k !== 'go') return;
        const b4 = snap(), r = spin(); if (!r) return; hud(); Show.ui.innerHTML = ''; Show.st.querySelector('.wh').classList.add('go'); Show.play('pachinko-spwin', { v: .7, len: 5 });
        const base = Math.floor(at / 360) * 360, to = base + 360 * 5 - r.i * SEG + (Math.random() - .5) * SEG * .7; await run(d, pin, at, to); at = modn(to, 360); Show.st.querySelector('.wh').classList.replace('go', 'hit'); Show.st.querySelectorAll('.wh-p')[r.i].classList.add('win'); await nap(calm() ? 0 : 650);
        const x = await prizeStage(r.r, b4, r.r.take ? 'The golden field' : 'You won', n() ? `Spin again, ${n()} left` : ''); if (x === 'more') continue; if (typeof x === 'function') then = x; return;
      }
    } finally { Show.on = false; Show.el?.classList.remove('wheel'); Show.down(); hud(); go(view); if (then) setTimeout(then, 60); }
  }
  A.wheel = () => n() ? open() : toast('A Clutch Time win or tomorrow\'s login brings your next spin.', 1);
  return { n, add, open, spin, row };
})();
