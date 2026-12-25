'use strict';
// The prize wheel of NBA 2K23: one spin after every Clutch Time win and one with the daily login. The Takeover player of the week is on it.
// Also the prize screen the wheel shares with the ball drop of the Rooftop.
const prizeArt = r => r.take ? (c => c ? card(c, { sm: 1, a: 'nop' }) : rtPic({ k: 'tok', n: 60 }))(Take.spare()) : r.item || r.dt ? rtPic(asTile(r)) : prizeIcon(r);
const prizeWord = r => r.take ? (c => c ? c.n : '60 tokens')(Take.spare()) : prizeText(r);
// The prize in its light, over the wheel or the board. Resolves with the button that was pressed.
const epic = r => !!(r.take || r.ball && r.ball !== 'diamond' || r.pack === 3 || r.promo > 1 || /^badge:4/.test(r.item || '') || r.tok >= 40 || r.mt >= 9000);
// Numbers run up to what was won.
function prizeCount(box) { if (calm()) return; box.querySelectorAll('.rtn').forEach(e => { const n = +e.textContent.replace(/\D/g, ''), sign = e.textContent.startsWith('+') ? '+' : ''; if (n < 5) return; const t0 = performance.now(), T = 850, f = t => { if (!e.isConnected) return; const q = Math.min(1, (t - t0) / T); e.textContent = sign + fmt(Math.round(n * (1 - Math.pow(1 - q, 3)))); if (q < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }); }
async function prizeStage(r, before, head, more) {
  const L = gained(before), c = L.find(x => x.k === 'card'), big = epic(r); if (c && isTop(c.c) && (S.cut || 'full') !== 'off') await Show.cut(c.c, c.nw, head);
  Show.st.insertAdjacentHTML('beforeend', `<div class="prw ${big ? 'epic' : ''}"><i class="rays"></i><i class="prf"></i><i class="prr"></i><i class="prr b"></i><h2>${[...head].map((x, i) => `<span style="--i:${i}">${x === ' ' ? '&nbsp;' : esc(x)}</span>`).join('')}</h2><div class="rwl">${L.map(still).join('') || still(asTile(r))}</div></div>`); if (c) wantArt([c.c]); const P = Show.st.querySelector('.prw:last-child'); prizeCount(P);
  Show.play('pachinko-spwin-reward-medal-appear'); if (big) Show.play('level-up-overlay', { v: .5, len: 3 }); const [x, y] = mid2(P.querySelector('.rwl')); Show.flash('#fff3c0'); Fx.burst(x, y, ['#ffd24a', '#fff3c0', '#5fff4f'], big ? 190 : 110, { v: big ? 1250 : 900, k: 1, s: 11 });
  if (big && !calm()) for (let i = 0; i < 5; i++) setTimeout(() => P.isConnected && Fx.burst(innerWidth * (.12 + .19 * i), innerHeight * (.2 + Math.random() * .25), ['#ffd24a', '#ffffff', '#ff9ad8', '#8fe4ff'], 46, { v: 560, g: 210, s: 8, l: 1.5 }), 260 + i * 210);
  const pack = L.find(q => q.k === 'pack'); Show.ui.innerHTML = `<span class="row">${more ? `<button class="go" data-k="more">${more}</button>` : ''}${pack ? '<button data-k="pack" data-pad="t">Open the pack</button>' : ''}<button class="${more ? '' : 'go'}" data-k="ok" data-pad="o">Done</button></span>`; Show.ui.querySelector('.go').focus();
  const k = await new Promise(q => Show.ui.querySelectorAll('button').forEach(b => b.onclick = () => q(b.dataset.k))); return k === 'pack' ? () => A.heldopen({ dataset: { k: String(pack.p) } }) : k;
}
// Lights and floor behind the wheel and the board.
const stageBg = c => `<div class="wsb" style="--sc:${c}" aria-hidden="true"><i class="bm"></i><i class="bm r"></i><i class="fl"></i></div>`;
const Wheel = (() => {
  const N = 12, SEG = 360 / N, wS = () => S.wheel = S.wheel || { ct: 0, day: 0, n: 0 };
  const n = () => S.wheel ? S.wheel.ct + S.wheel.day : 0, add = (k, x = 1) => { wS()[k] += x; };
  // Weight out of 100 and prize, clockwise from the top. The weights are ours, NBA 2K23 never showed its own.
  const TABLE = () => Rot.wheel();
  // The badge and the boost on the wheel are real ones, new every day.
  const row = () => TABLE().map(([w, r], i) => ({ w, r: r.item ? { item: r.item === 'badge' ? `badge:${1 + modn(dayNo(), 3)}:${pickBy(dayNo() * 31 + 7, [...Array(64).keys()], 1)[0]}` : `boost:${1 + modn(dayNo() + 1, 3)}:${pickBy(dayNo() * 17 + 3, [0, 5, 6, 7, 9, 12, 14, 15, 18, 19, 24, 26, 28], 1)[0]}` } : r }));
  function spin() { if (n() < 1) return null; const s = wS(), L = row(); let x = Math.random() * 100, i = 0; while (i < N - 1 && (x -= L[i].w) >= 0) i++; s.day ? s.day-- : s.ct--; s.n++; num('spin'); payPrize(L[i].r); save(); return { i, r: L[i].r }; }

  const P = (r, a) => { const t = (a - 90) * Math.PI / 180; return `${(Math.cos(t) * r).toFixed(2)} ${(Math.sin(t) * r).toFixed(2)}`; };
  const KC = r => r.take ? ['#ffe58a', '#c97f0c'] : r.mt ? ['#2f9b52', '#0b3a22'] : r.tok ? ['#d0702a', '#4d200a'] : r.item ? ['#7a4cf0', '#26105e'] : r.pick ? ['#17a2b8', '#08384a'] : r.dt ? ['#3f8df5', '#10265e'] : ['#4460ea', '#141a5a'];
  const word = r => r.take ? 'Takeover' : r.item ? r.item.startsWith('badge') ? 'Badge' : 'Boost' : r.mt ? fmt(r.mt) + ' MT' : r.tok ? r.tok + ' tokens' : r.pick ? r.pick > 1 ? r.pick + ' picks' : 'Pick' : r.dt ? 'Draft ticket' : 'Pack';
  const at2 = a => P(188, a).split(' '), BULBS = 28;
  const face = () => { const L = row(); return `<div class="wh"><i class="wh-glow"></i><div class="wh-rim">${Array.from({ length: BULBS }, (_, i) => `<i style="--b:${i * 360 / BULBS}deg;--i:${i}"></i>`).join('')}</div><div class="wh-disc"><svg viewBox="-200 -200 400 400" aria-hidden="true"><defs>${L.map((x, i) => `<radialGradient id="whg${i}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="190"><stop offset=".28" stop-color="${KC(x.r)[1]}"/><stop offset="1" stop-color="${KC(x.r)[0]}"/></radialGradient>`).join('')}<radialGradient id="whp"><stop stop-color="#fff"/><stop offset="1" stop-color="#d8a63a"/></radialGradient></defs><circle r="199" fill="#07060f"/>${L.map((x, i) => `<path data-i="${i}" d="M0 0L${P(188, i * SEG - SEG / 2)}A188 188 0 0 1 ${P(188, i * SEG + SEG / 2)}Z" fill="url(#whg${i})" stroke="#f6d98a" stroke-width="1.6"/>`).join('')}<circle r="188" fill="none" stroke="#f0c95c" stroke-width="4"/><circle r="150" fill="none" stroke="#ffffff1f"/>${L.map((_, i) => { const [x, y] = at2(i * SEG + SEG / 2); return `<circle cx="${x}" cy="${y}" r="5.500" fill="url(#whp)" stroke="#5a3b08"/>`; }).join('')}</svg>${L.map((x, i) => `<div class="wh-p ${x.r.take ? 'top' : ''}" style="--a:${i * SEG}deg"><span>${prizeArt(x.r)}</span><b>${esc(word(x.r))}</b></div>`).join('')}</div><i class="wh-fast"></i><i class="wh-gloss"></i><div class="wh-hub"><i></i><img alt="" src="art/myteam.png"></div><i class="wh-ray"></i><i class="wh-pin"></i></div>`; };
  const turn = (d, a) => d.style.transform = `rotate(${a}deg)`;
  // It swings back, then runs and slows down. The pegs bend the pin; close to a peg at the end it may roll back a little.
  function run(wh, from, to) {
    const disc = wh.querySelector('.wh-disc'), pin = wh.querySelector('.wh-pin'), fast = wh.querySelector('.wh-fast');
    return new Promise(ok => {
      const WIND = 460, T = 6400, BACK = 620, t0 = performance.now(), ph = a => modn(a + SEG / 2, SEG) / SEG, over = Math.max(0, ph(to) - .7) * SEG, stop = to - over; let last = Math.floor((from + SEG / 2) / SEG), a0 = from, tp = t0, done = false, raf = 0;
      const bend = d => pin.style.transform = `rotate(${d}deg)`, cam = z => wh.style.transform = z ? `scale(${(1 + z * .22).toFixed(3)})` : '';
      const end = () => { if (done) return; done = true; cancelAnimationFrame(raf); clearInterval(iv); Show.click = Show.leave = null; turn(disc, stop); bend(0); fast.style.opacity = 0; ok(modn(stop, 360)); };
      const f = () => {
        if (done) return; const now = performance.now(), t = now - t0; let a;
        if (t < WIND) { const q = t / WIND; a = from - 15 * Math.sin(q * Math.PI / 2); }
        else if (t < WIND + T) { const q = (t - WIND) / T; a = from - 15 + (to - from + 15) * (1 - Math.pow(1 - q, 3.7)); cam(q > .5 ? Math.pow((q - .5) / .5, 1.6) : 0); }
        else if (over > .2 && t < WIND + T + BACK) { const q = (t - WIND - T) / BACK; a = to - over * (1 - Math.pow(1 - q, 2)); } else return end();
        const v = Math.abs(a - a0) / Math.max(1, now - tp) * 1000, k = Math.floor((a + SEG / 2) / SEG), p = ph(a); a0 = a; tp = now; turn(disc, a); fast.style.opacity = Math.min(.75, v / 1500).toFixed(2);
        bend(t < WIND ? 6 : v > 420 ? -17 - Math.random() * 8 : p > .7 ? -(p - .7) / .3 * 25 : 8 * Math.exp(-p * 9) * Math.cos(p * 34));
        if (k !== last) { last = k; if (t > WIND) { Show.play('card-hover-generic', { v: v > 500 ? .4 : .75, len: .12, rate: Math.max(.75, Math.min(1.5, .8 + v / 900)) }); if (v < 160) Hub.rumble(40, .1, .35); } }
        raf = requestAnimationFrame(f);
      };
      if (calm()) { turn(disc, stop); return end2(); } const iv = setInterval(() => { if (document.hidden) f(); }, 300); Show.click = Show.leave = end; f();
      function end2() { done = true; ok(modn(stop, 360)); }
    });
  }
  async function open() {
    if (n() < 1 || Show.on) return; Show.on = true; let then = null;
    try {
      Show.up(); Show.rearm = null; Show.theme({ w: ['#5fd04f', '#1c1330'] }); Show.el.classList.add('wheel'); Snd.warm('pachinko-spwin', 'pachinko-spwin-reward-medal-appear', 'card-hover-generic'); let at = 0;
      for (;;) {
        const s = wS(); Show.st.innerHTML = `${stageBg('#5fd04f')}<div class="whs">${face()}<div class="wh-t"><h1>${s.day ? 'Daily spin' : 'Clutch Time wheel'}</h1><p>${n()} spin${n() > 1 ? 's' : ''} waiting. ${(c => c ? `${esc(c.n)}, the Takeover player of this week, is the golden field.` : 'You own every Takeover player, the golden field pays 60 tokens.')(Take.spare())}</p><ul>${row().slice().sort((a, b) => a.w - b.w).map(x => `<li><span>${esc(prizeWord(x.r))}</span><b>${x.w}%</b></li>`).join('')}</ul></div></div>`;
        const wh = Show.st.querySelector('.wh'); turn(wh.querySelector('.wh-disc'), at); wantArt([Take.spare()].filter(Boolean)); Show.play('reward-market-dark-matters-show', { v: .4 });
        Show.ui.innerHTML = '<button class="go big" data-k="go">Spin</button><button data-k="no" data-pad="o">Later</button>'; Show.ui.firstChild.focus();
        const k = await new Promise(q => { Show.ui.querySelectorAll('button').forEach(b => b.onclick = () => q(b.dataset.k)); Show.click = e => { if (e.target.closest?.('.wh')) q('go'); }; }); Show.click = null; if (k !== 'go') return;
        const b4 = snap(), r = spin(); if (!r) return; hud(); Show.ui.innerHTML = ''; wh.classList.add('go'); wh.parentElement.classList.add('go'); Show.play('pachinko-spwin', { v: .6, len: 6.500 });
        const base = Math.floor(at / 360) * 360, to = base + 360 * 5 - r.i * SEG + (Math.random() - .5) * SEG * .7; at = await run(wh, at, to); wh.classList.replace('go', 'hit'); wh.querySelectorAll('.wh-p')[r.i].classList.add('win'); wh.querySelector(`path[data-i="${r.i}"]`).classList.add('win'); Show.play(r.r.take ? 'pack-player-reveal-dark-matter-show' : 'pachinko-tokens-awarded', { v: .6, len: 2.500 }); const [px, py] = mid2(wh.querySelector('.wh-pin')); Fx.burst(px, py + 60, ['#ffd24a', '#fff3c0', ...KC(r.r)], r.r.take ? 150 : 60, { v: r.r.take ? 1100 : 620, k: 1, s: 9 }); if (r.r.take) Show.flash('#ffd24a'); await nap(calm() ? 0 : r.r.take ? 1500 : 1050);
        const x = await prizeStage(r.r, b4, r.r.take ? 'The golden field' : 'You won', n() ? `Spin again, ${n()} left` : ''); if (x === 'more') continue; if (typeof x === 'function') then = x; return;
      }
    } finally { Show.on = false; Show.el?.classList.remove('wheel'); Show.down(); hud(); go(view); if (then) setTimeout(then, 60); }
  }
  A.wheel = () => n() ? open() : toast('A Clutch Time win or tomorrow\'s login brings your next spin.', 1);
  return { n, add, open, spin, row };
})();
