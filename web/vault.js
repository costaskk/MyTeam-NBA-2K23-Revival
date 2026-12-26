'use strict';
// The Vault, as in NBA 2K23: after every win in Triple Threat or Unlimited you stand in front of it and press the button. Red lights,
// it stays closed. Green lights, the door swings open and one prize of the row is yours. The row of six changes every week.
// NBA 2K never published its odds. Players counted about 35 to 40 openings in 100 wins and hardly any players inside, so the chance
// to open is theirs and players come more often here.
// S.vault: wait = tries that are waiting, q = the mode of each, m = misses in a row, n = Vaults opened, sure = openings won before v1.10.0.
const Vault = (() => {
  const vS = () => { const v = vltS(); if (v.v !== 2) { v.sure = v.wait || 0; v.v = 2; v.q = []; delete v.box; } return v; };
  const LIMIT = 4, odds = () => { const v = vltS(); return (v.v === 2 ? v.sure : v.wait) > 0 || v.m >= LIMIT ? 1 : .3 + .05 * v.m; };
  const double = () => eventBy('vault'), tries = () => vltS().wait || 0;
  const now = w => modn((w === undefined ? weekNo() : w) - LS0, 5040), pct = x => Math.round(x * 100);

  // ---------- the row of prizes ----------
  // Two groups of players are only in the Vault or mostly there: its own stars, a different one per mode, and the Takeover captain of the week.
  let starC; const stars = () => starC || (starC = Object.keys(RewardCards).filter(id => RewardCards[id].kind === 'vault').sort().map(id => BY[id]).filter(Boolean)); const starsOut = () => S.career ? stars().filter(Car.out) : stars();
  const miss = c => c && !S.own[c.id], next = (L, i) => { for (let k = 0; k < L.length; k++) { const c = L[modn(i + k, L.length)]; if (miss(c)) return c; } };
  const turn = (mode, w) => now(w) + (mode === 'unl' ? 3 : 0);
  const starOf = (mode, w) => (L => L[modn(turn(mode, w), L.length)])(starsOut());
  const GEAR = ['g:shoe:3', 'g:badge:3', 'g:arena:3', 'g:shoe:2'], POOL = ['diamond', 'pink', 'amethyst', 'opal'];
  function row(mode = 'tt', w) {
    const n = now(w), t = turn(mode, w), seed = n * 7907 + (mode === 'unl' ? 17 : 5), star = next(starsOut(), t), cap = S.career && miss(Take.of(w === undefined ? weekNo() : w)) ? Take.of(w === undefined ? weekNo() : w) : next(Take.list(), n), P = pickBy(seed, poolOf(POOL[modn(t, 4)]).concat(poolOf(POOL[modn(t, 4)]).filter(miss)), 6), man = P.find(miss) || P[0];
    return [
      { w: 22, r: modn(t, 2) ? { promo: 1 } : { gear: GEAR[modn(t >> 1, 4)] } },
      { w: 6, r: star ? { c: star.id } : { pack: 3 }, tag: star && 'Vault only' },
      { w: 10, r: cap ? { c: cap.id } : { tok: 60 }, tag: cap && 'Takeover' },
      { w: 12, r: { c: man.id } },
      { w: 26, r: { mt: [1250, 2500, 4000, 6000][modn(t, 4)] } },
      { w: 24, r: { tok: [15, 9, 25, 12][modn(t, 4)] } }
    ];
  }
  const sumW = L => L.reduce((a, x) => a + x.w, 0);
  const draw = L => { let x = Math.random() * sumW(L); for (const p of L) if ((x -= p.w) < 0) return p; return L[L.length - 1]; };
  const nameOf = r => r.c ? `${GEMS[gq(BY[r.c])][0]} ${BY[r.c].n}` : r.pack !== undefined ? PACKS[r.pack].n : prizeText(r);

  // After a win: one try, two while Double Vault runs. Returns what to tell the player.
  function win(mode) { const v = vS(), n = double().on ? 2 : 1; v.wait += n; for (let i = 0; i < n; i++) v.q.push(mode); return n > 1 ? 'Double Vault: two tries at the Vault.' : 'You have a try at the Vault.'; }
  // One press of the button. The result is saved before anything moves on the screen.
  function roll() {
    const v = vS(); if (v.wait < 1) return null; const open = Math.random() < odds(), mode = v.q.shift() || 'tt'; v.wait--; let p = null;
    if (open) { if (v.sure > 0) v.sure--; v.m = 0; v.n++; num('vault'); p = draw(row(mode)); const c = p.r.c && BY[p.r.c]; p = Object.assign({ nw: c && !S.own[c.id] }, p); payPrize(c ? { c } : p.r); } else v.m++;
    save(); return { open, p, mode };
  }

  // ---------- the door ----------
  const LAMPS = 40, rad = a => a * Math.PI / 180, P = (r, a) => `${(Math.cos(rad(a)) * r).toFixed(1)} ${(Math.sin(rad(a)) * r).toFixed(1)}`;
  const blade = (a, w, r0, r1) => `M${P(r0, a - w * .8)}L${P(r1, a - w)}A${r1} ${r1} 0 0 1 ${P(r1, a + w)}L${P(r0, a + w * .8)}Z`;
  let uid = 0;
  // Everything that swings: rim with its lamps, the ring, twelve blades, eight light bars and the wheel.
  function face() {
    const k = 'v' + ++uid, all = (n, f) => Array.from({ length: n }, (_, i) => f(i, i * 360 / n)).join('');
    return `<svg class="vd-f" viewBox="-300 -300 600 600" aria-hidden="true"><defs>
      <linearGradient id="${k}a" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="#fbfffb"/><stop offset=".22" stop-color="#9aa39f"/><stop offset=".45" stop-color="#eef3ee"/><stop offset=".62" stop-color="#6d7674"/><stop offset=".82" stop-color="#cfd6d0"/><stop offset="1" stop-color="#59615f"/></linearGradient>
      <linearGradient id="${k}b" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e4e8e4"/><stop offset=".5" stop-color="#8d9592"/><stop offset="1" stop-color="#c3cac5"/></linearGradient>
      <radialGradient id="${k}c"><stop offset=".2" stop-color="#d9dedb"/><stop offset="1" stop-color="#7e8784"/></radialGradient>
      <linearGradient id="${k}g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f3dc9a"/><stop offset=".5" stop-color="#8a6a2c"/><stop offset="1" stop-color="#ecd08a"/></linearGradient></defs>
      <circle r="256" fill="url(#${k}a)"/><circle r="256" fill="none" stroke="url(#${k}g)" stroke-width="4"/><circle r="233" fill="none" stroke="#15181a" stroke-width="30"/><circle r="249" fill="none" stroke="#0007" stroke-width="2"/><circle r="217" fill="none" stroke="url(#${k}g)" stroke-width="3"/>
      <g class="vd-l">${all(LAMPS, (i, a) => `<circle cx="${P(233, a - 90).split(' ')[0]}" cy="${P(233, a - 90).split(' ')[1]}" r="7.500"/>`)}</g>
      <circle r="212" fill="url(#${k}a)"/><circle r="197" fill="none" stroke="#fff9" stroke-width="3"/><circle r="188" fill="none" stroke="#2f3536" stroke-width="7"/><circle r="185" fill="#121416"/>
      ${all(12, (i, a) => `<path d="${blade(a + 15, 9.500, 62, 183)}" fill="url(#${k}c)" stroke="#fff4"/>`)}
      <circle r="84" fill="none" stroke="#1b1e20" stroke-width="22"/><circle r="96" fill="none" stroke="#b9c0bc" stroke-width="2"/><circle r="72" fill="none" stroke="#b9c0bc" stroke-width="2"/>${all(16, (i, a) => `<circle cx="${P(84, a + 11).split(' ')[0]}" cy="${P(84, a + 11).split(' ')[1]}" r="3.500" fill="#c9d0cb"/>`)}
      <g class="vd-s">${all(8, (i, a) => `<rect x="42" y="-4.500" width="86" height="9" rx="3" transform="rotate(${a})"/>`)}</g>
      <circle r="40" fill="#16191b"/><g class="vd-w"><circle r="31" fill="none" stroke="url(#${k}a)" stroke-width="8"/>${all(6, (i, a) => `<path d="M0 0L${P(30, a)}" stroke="#d8ded9" stroke-width="5"/>`)}<circle r="8" fill="url(#${k}g)"/></g></svg>`;
  }
  // What stays on the wall: two hinges at the right, two clamps at the left. The arm of the hinges turns with the door.
  const bolt = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-27" y="-34" width="54" height="68" rx="4" fill="#858d89" stroke="#3b4140" stroke-width="2"/><rect x="-15" y="-46" width="30" height="92" rx="9" fill="#dbe1dc" stroke="#4a5150" stroke-width="2"/><rect x="-9" y="-42" width="7" height="84" rx="3" fill="#fff"/><circle cx="-21" cy="-25" r="3" fill="#33393a"/><circle cx="21" cy="-25" r="3" fill="#33393a"/><circle cx="-21" cy="25" r="3" fill="#33393a"/><circle cx="21" cy="25" r="3" fill="#33393a"/></g>`;
  const arm = '<svg class="vd-a" viewBox="-300 -300 600 600" aria-hidden="true"><path d="M150-96Q150-116 172-120L232-128Q252-132 256-150L264-204 312-204V-170Q312-132 288-120 268-110 268-90L250-62V62L268 90Q268 110 288 120 312 132 312 170V204L264 204 256 150Q252 132 232 128L172 120Q150 116 150 96Z" fill="#a9b1ac" stroke="#4d5553" stroke-width="3"/><path d="M160-92Q162-108 178-111L236-119M160-92V92" fill="none" stroke="#f4f8f4" stroke-width="4"/><path d="M244-58V58" stroke="#59615f" stroke-width="3"/><circle cx="196" cy="0" r="17" fill="#8b9490" stroke="#e9eee9" stroke-width="3"/><path d="M189-6h14M196-6v13" stroke="#fff" stroke-width="3.500"/></svg>';
  const wall = `<svg class="vd-m" viewBox="-300 -300 600 600" aria-hidden="true">${bolt(290, -212, 0)}${bolt(290, 212, 0)}</svg><svg class="vd-c" viewBox="-300 -300 600 600" aria-hidden="true"><g class="c1"><path d="M-120-226L-86-150" stroke="#cda95a" stroke-width="9"/>${bolt(-136, -262, -24)}</g><g class="c2"><path d="M-120 226L-86 150" stroke="#cda95a" stroke-width="9"/>${bolt(-136, 262, 24)}</g></svg>`;
  const door = (cls = '') => `<div class="vd ${cls}"><div class="vd-h"><i></i></div>${wall}<div class="vd-t">${face()}${arm}<div class="vd-b"></div></div></div>`;
  const arcs = '<svg class="vs-arcs" viewBox="-500 -500 1000 1000" aria-hidden="true"><circle r="488" stroke="#5a2f7e" stroke-width="20"/><circle r="452" stroke="#0a0713" stroke-width="40"/><g class="s1"><path d="M-420 196A463 463 0 0 1-90-454" stroke="#fff" stroke-width="3"/><path d="M455 84A463 463 0 0 1 60 459" stroke="#c9b6ff" stroke-width="4"/></g><g class="s2"><path d="M160-416A446 446 0 0 1 436 95" stroke="#c4fff6" stroke-width="9"/><path d="M-446 0A446 446 0 0 0-250 369" stroke="#c4fff6" stroke-width="5"/></g><g class="s3"><path d="M-434 60A438 438 0 0 0 150 411" stroke="#8d6bc4" stroke-width="7"/></g><circle r="404" stroke="#3f9a45" stroke-width="58"/><circle r="433" stroke="#78d47a" stroke-width="2"/><circle r="374" stroke="#205a28" stroke-width="3"/></svg>';
  const scene = () => `<div class="vs"><i class="vs-out"></i>${arcs}<div class="vs-dark"></div>${door()}<div class="vs-mist"><i></i><i></i><i></i></div></div>`;

  const TEAL = '#38e2cb', YEL = '#ffd94a', ORA = '#ff8a2c', RED = '#ff3340', GRN = '#54ff6e';
  const lamps = el => { const L = [...el.querySelectorAll('.vd-l circle')], V = L.map(() => ''); return f => L.forEach((e, i) => { const c = typeof f === 'string' ? f : f(i); if (V[i] !== c) { V[i] = c; e.style.setProperty('--l', c); } }); };
  // Lights chase around the rim, the ring fills up, then red and green take turns until one of them stays.
  function chase(el, open) {
    const set = lamps(el), door = el.querySelector('.vd'), bars = c => door.style.setProperty('--bar', c), FLIP = [2.45, 2.58, 2.73, 2.91, 3.13, 3.4]; let done = false, k = 0, raf = 0;
    return new Promise(ok => {
      const t0 = performance.now(), end = () => { if (done) return; done = true; cancelAnimationFrame(raf); clearInterval(iv); Show.click = Show.leave = null; set(open ? GRN : RED); bars(open ? GRN : RED); ok(); };
      const f = () => {
        if (done) return; const t = (performance.now() - t0) / 1000;
        if (t < 1.55) { const h = Math.pow(t, 1.7) * LAMPS * 1.55; set(i => { const d = modn(Math.floor(h) - i, LAMPS); return d < 4 ? RED : d < 8 ? ORA : d < 13 ? YEL : TEAL; }); }
        else if (t < 2.45) { const n = (t - 1.55) / .85 * LAMPS; set(i => i < n ? YEL : i % 2 ? ORA : TEAL); }
        else { while (k < FLIP.length && t >= FLIP[k]) { k++; const c = (k + (open ? 0 : 1)) % 2 ? RED : GRN; set(c); bars(c); Show.play('card-hover-generic', { v: .9 }); } if (t > 3.75) return end(); }
        raf = requestAnimationFrame(f);
      };
      const iv = setInterval(() => { if (document.hidden) f(); }, 300); bars(YEL); Show.click = Show.leave = end; if (calm()) return end(); f();
    });
  }
  const say = (a, b) => { const e = Show.st.querySelector('.vs-say'); if (e) e.remove(); Show.st.insertAdjacentHTML('beforeend', `<div class="vs-say"><h1>${esc(a)}</h1><p>${esc(b)}</p></div>`); };
  const ask = h => { Show.ui.innerHTML = `<span class="row">${h}</span>`; Show.ui.querySelector('.go').focus(); return new Promise(q => { Show.ui.querySelectorAll('button').forEach(b => b.onclick = () => q(b.dataset.k)); }); };
  const left = () => tries() > 1 ? `, ${tries()} tries` : '';
  // The panel of the original: the logo, the prize in its light and one line.
  const panel = (p, t) => `<div class="vw k-${t.k}" style="--c:${t.k === 'card' ? GEMS[gq(t.c)][1] : (RT[t.k][2] || ['#ffd24a'])[0]}"><img class="vw-l" alt="" src="art/myteam.png"><div class="vw-p"><i class="vw-r"></i>${Array.from({ length: 9 }, (_, i) => `<i class="vw-s" style="--i:${i}"></i>`).join('')}${rtPic(t)}</div><div class="vw-t"><h1>${esc(nameOf(p.r))}</h1><p>The Vault opened and you received...</p>${t.k === 'card' ? `<small>${esc(TH(t.c))}${p.nw ? ', new in your collection' : ', you have this one already'}</small>` : ''}</div></div>`;

  async function open() {
    if (tries() < 1 || Show.on) return; Show.on = true; let then = null;
    try {
      Show.up(); Show.rearm = null; Show.theme({ w: ['#4fae52', '#1c1330'] }); Show.el.classList.add('vault'); Snd.warm('card-grading-press-and-hold', 'box-open-large', 'ascension-card-red-x-appear', 'limited-door-reveal-prize'); Show.play('reward-market-dark-matters-show', { v: .5 });
      for (;;) {
        Show.st.innerHTML = scene(); const el = Show.st.querySelector('.vs'); lamps(el)(TEAL); const v = vltS(), q = odds();
        const go = ask(`<button class="go vbtn" data-k="open">Open Vault</button><span class="dim">${q >= 1 ? 'It opens for certain this time' : `${pct(q)}% chance`}${left()}</span><button data-k="later" data-pad="o">Later</button>`), tap = new Promise(r => { Show.click = e => { if (e.target.closest?.('.vd')) r('open'); }; });
        if (await Promise.race([go, tap]) !== 'open') return; Show.click = null; Show.ui.innerHTML = '<span class="dim">The lights decide</span>';
        const r = roll(); if (!r) return; hud(); el.classList.add('turn'); Show.play('card-grading-press-and-hold', { len: 4 }); await chase(el, r.open); el.classList.remove('turn');
        const [x, y] = mid2(el.querySelector('.vd-t'));
        if (!r.open) {
          el.classList.add('no'); Show.play('ascension-card-red-x-appear', { v: .8 }); Fx.burst(x, y, ['#ff3340', '#ff8a8a'], 34, { v: 420, s: 6 }); const n = pct(odds()); say('The Vault stays closed', odds() >= 1 ? 'The next try opens it for certain.' : `${tries() ? 'Your next try' : 'Your next win'} has a ${n}% chance.`);
          if (await ask(tries() ? `<button class="go" data-k="more">Try again${left()}</button><button data-k="ok" data-pad="o">Later</button>` : '<button class="go" data-k="ok" data-pad="o">Continue</button>') === 'more') continue; return;
        }
        const t = asTile(r.p.r); if (t.c) { t.nw = r.p.nw; wantArt([t.c]); }
        el.classList.add('open'); Show.play('box-open-large', { len: 5 }); Show.ui.innerHTML = '';
        for (let i = 0; i < 5; i++) { Fx.burst(x, y, ['#54ff6e', '#eaffea', '#b6ff9a'], 70, { v: 900 + i * 90, k: 1, s: 11, l: 1.7 }); await nap(calm() ? 0 : 380); } el.classList.add('go'); await nap(calm() ? 0 : 620); Show.flash('#d9ffd9'); await nap(calm() ? 0 : 180);
        if (t.c && isTop(t.c) && (S.cut || 'full') !== 'off') await Show.cut(t.c, t.nw, 'From the Vault');
        Show.st.innerHTML = panel(r.p, t); Show.play('limited-door-reveal-prize'); const e = Show.st.querySelector('.vw-p'), [a, b] = mid2(e); Fx.burst(a, b, RT[t.k][2] || pal(gq(t.c)), 120, { v: 950, k: 1, s: 12 });
        const k = await ask(`${tries() ? `<button class="go" data-k="more">Back to the Vault${left()}</button>` : ''}${t.k === 'pack' ? `<button class="${tries() ? '' : 'go'}" data-k="pack" data-pad="t">Open the pack</button>` : ''}<button class="${tries() || t.k === 'pack' ? '' : 'go'}" data-k="ok" data-pad="o">Continue</button>`);
        if (k === 'more') continue; if (k === 'pack') then = () => A.heldopen({ dataset: { k: String(t.p) } }); return;
      }
    } finally { Show.on = false; Show.el?.classList.remove('vault'); Show.down(); go(view); if (then) setTimeout(then, 60); }
  }

  // ---------- the panel on the pages of Triple Threat and Unlimited ----------
  const date = t => new Date(t - 1).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const stand = (x, all) => { const r = x.r, c = r.c && BY[r.c]; return `<div class="vp-i ${c ? 'pl' : ''}" style="--c:${c ? GEMS[gq(c)][1] : '#ffd24a'}"><div class="vp-a">${c ? card(c, { sm: 1 }) : rtPic(asTile(r))}</div><b>${esc(c ? c.n : r.mt ? fmt(r.mt) : r.tok ? `x${r.tok}` : nameOf(r))}</b><small>${c ? esc(x.tag || TH(c)) : r.mt ? 'MT' : r.tok ? 'Tokens' : 'Pack'}</small><em title="Share of opened Vaults">${pct(x.w / all)}%</em></div>`; };
  function box(mode) {
    const L = row(mode), all = sumW(L), D = double(), n = tries(), q = odds(), nx = [starOf(mode, weekNo() + 1), Take.of(weekNo() + 1)];
    return `<section class="vp mt ${n ? 'rdy' : ''}"><header><h2>Vault prizes</h2><p>Available until ${date(nextWeek())}. Win the game... and you could win...</p>${clock(nextWeek(), 'New prizes in')}</header>
    <div class="vp-r">${L.map(x => stand(x, all)).join('')}</div>
    <div class="vp-f"><button class="vp-d" data-a="vault" ${n ? '' : 'disabled'} aria-label="The Vault">${door('mini')}</button><div><h3>${n ? `${n} ${n > 1 ? 'tries' : 'try'} waiting` : 'Every win is a try'}</h3><p>${q >= 1 ? 'The next try opens it for certain.' : `Your next try has a ${pct(q)}% chance. Each miss adds 5, and after four misses in a row it opens.`}</p>${n ? '<button class="go vbtn" data-a="vault">Open Vault</button>' : ''}</div>
    <div class="vp-e ${D.on ? 'on' : ''}"><h3>Double Vault</h3><p>Every Wednesday and Saturday from 18:00 a win gives two tries.</p>${clock(D.end, D.on ? 'Ends in' : 'Starts in')}</div>
    <div class="vp-n"><h3>Next week</h3><div class="row">${nx.filter(Boolean).map(c => card(c, { cls: 'mini' })).join('')}</div></div></div>
    <p class="vp-s">The percentages are the share of opened Vaults. NBA 2K23 never published its own: players counted about 35 to 40 openings in 100 wins and very few players inside.</p></section>`;
  }
  A.vault = () => open();
  const has = id => { for (const m of ['tt', 'unl']) if (row(m).some(x => x.r.c === id)) return m; return ''; };
  // Weeks until a Vault star is back in one of the two rows.
  const when = id => { const i = stars().findIndex(c => c.id === id); for (let k = 0; k < 12; k++) if (['tt', 'unl'].some(m => stars().indexOf(starOf(m, weekNo() + k)) === i)) return k; return -1; };
  return { win, roll, odds, open, row, box, has, when, stars, double, door, tries, nameOf };
})();
