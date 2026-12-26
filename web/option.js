'use strict';
// Option packs: every card in the pack lies open, you keep as many as the pack says and the rest goes back.
// On record for NBA 2K23: 2K's own words "gives you the option to choose one of the following players", and "unauctionable" on the ones it sold in the pack market. The End Game wrapper
// reads OPTION PACK, 5 CARDS and wears the crossed-out gavel. Hall of Fame Badge Option Packs near the end of the season levels: one badge in Seasons 1 to 4, "Pick 2" in 5 and 7,
// "Pick 5" twice in Season 8, and "pick 10 from 15" for the LeBron James record challenge. Unlimited gave them at 75 and 200 wins (three badges), Limited for the third ring.
// How many badges lie in the smaller ones is not on record: that is ours. So are the prices.
const Opt = (() => {
  const BADGES = { 1: 8, 2: 10, 3: 12, 5: 15, 10: 15 }, item = i => BY[i] || (/^(uni|arena|ball|logo):/.test(i) ? Looks.item(...i.split(/:(.*)/s)) : Gear.item(i)), items = o => o.ids.map(item).filter(Boolean), need = o => Math.min(o.n || 1, items(o).length);
  // Which badges lie in a pack goes by the season and by how many of these packs you have had.
  function badges(n) {
    const k = S.n.hofp || 0, all = [...Array(64).keys()].filter(i => Gear.item('badge:4:' + i)); num('hofp');
    return { t: `Season ${Rot.sn()} Hall of Fame Badge Option Pack`, ids: pickBy(Rot.se() * 131 + k * 17 + n, all, BADGES[n] || 15).map(i => 'badge:4:' + i), n };
  }
  const trophy = () => { const L = AV().filter(c => RewardCards[c.id]?.group === 'Trophy Case' && c.o === 96), F = L.filter(c => !S.own[c.id]); return { t: 'Trophy Case Option Pack', ids: pickBy(weekNo() * 7 + 3, F.length > 4 ? F : L, 5).map(c => c.id) }; };
  const add1 = o => { optS().push(o); return o; };

  // ---------- the wrapper ----------
  function wrap(o) {
    const L = items(o), c = L.filter(x => !x.item).sort((a, b) => b.o - a.o), hof = !c.length, end = /^End Game/.test(o.t), n = need(o);
    return { id: 'opt', n: o.t.replace(/^Season \d /, '').replace(/^Hall of Fame/, 'HOF'), k: L.length, se: 0, opt: 1, na: hof ? 0 : 1, top: hof ? `Pick ${n}` : 'Choose ' + (n > 1 ? n : 'one'), w: end ? ['#8f6bff', '#12083a', 'tx_nerve'] : hof ? ['#c47aff', '#2a0f5c', 'tx_diamond'] : /Invincible/.test(o.t) ? ['#ff4d5e', '#2a0410', 'tx_nerve'] : ['#ffd24a', '#2a1a6a', 'tx_holo'], c: hof ? null : c, art: hof ? `<span class="em">${CardView.emblem(+L[0].i, 4)}</span>` : '', pic: end && L.length === 5 ? 'endgame' : '' };
  }
  const art = (o, cls = 'xs') => wrapArt(wrap(o), cls);

  // ---------- the choice ----------
  const face = c => c.item ? Gear.face(c) : card(c, { a: 'nop', mk: 'n', trip: 0 }), name = c => c.item ? `${rtName({ k: 'gear', it: c })}` : `${c.o} ${c.n}`, has = c => c.look ? Looks.has(c.look, c.id) : c.item ? (Gear.bag().stock[c.key] || 0) : S.own[c.id] || 0;
  // What the card under the cursor is good for: ratings and badges of a player, for a badge the players of the lineup that can take it.
  function about(c) {
    if (!c) return '<p class="dim">Look at a card to see what it brings.</p>'; const n = has(c);
    if (c.item) { const M = c.type === 'badge' ? mine(13).filter(x => Gear.can(x, c.i)) : []; return `<small>${c.type === 'badge' ? 'Hall of Fame badge' : 'Card for your locker'}</small><h2>${esc(c.n)}</h2><p>${n ? `You have ${n} in your locker.` : 'You do not have this one.'}</p>${c.type === 'badge' ? M.length ? `<h3>In your lineup it fits</h3><div class="op-m">${M.slice(0, 6).map(x => mini(x)).join('')}${M.length > 6 ? `<b>+${M.length - 6}</b>` : ''}</div>` : '<p class="dim">Nobody in your lineup can take it right now.</p>' : ''}`; }
    const top = SHOW.map(i => [c.a[i], ATT[i]]).sort((a, b) => b[0] - a[0]).slice(0, 6), B = [...(c.b || '')].map(Number), q = [4, 3, 2].map(l => B.filter(x => x === l).length), L = mine(13), me = L.filter(x => x.p === c.p).sort((a, b) => b.o - a.o)[0];
    return `<small>${POS[c.p]}${c.h ? `, ${esc(c.h)}` : ''}</small><h2>${esc(c.n)}</h2><p>${n ? 'Already in your collection: you would have two.' : `New for your collection. ${esc(TH(c))}.`}</p><ul>${top.map(([v, t]) => `<li><span>${esc(t)}</span><i style="--v:${v}%"></i><b>${v}</b></li>`).join('')}</ul><p class="op-b"><b>${q[0]}</b> Hall of Fame <b>${q[1]}</b> Gold <b>${q[2]}</b> Silver</p>${me && me.id !== c.id ? `<p class="dim">Your best ${POS[c.p]} now: ${me.o} ${esc(me.n)}</p>` : ''}`;
  }
  async function open(i = 0) {
    const Q = optS(), o = Q[i]; if (!o || Show.on) return; const L = items(o), n = need(o); if (!L.length) { Q.splice(i, 1); save(); return; }
    Show.on = true; let done = false; const p = wrap(o);
    try {
      Show.up(); Show.rearm = null; Show.quick = false; if (!o.seen) { await Show.pack(p); o.seen = 1; save(); } Show.click = Show.leave = null; Show.theme(p); Show.ui.innerHTML = '';
      const cols = L.length <= 5 ? L.length : L.length <= 8 ? 4 : L.length <= 12 ? Math.ceil(L.length / 2) > 5 ? 6 : 5 : 5, key = c => c.item ? c.key : c.id;
      Show.st.innerHTML = `<div class="opt rows${Math.ceil(L.length / cols)} ${L[0].item ? 'gears' : ''}" style="--n:${cols};--a:${p.w[0]}"><header><h1>${esc(o.t)}</h1><p>${n > 1 ? `Keep ${n} of these ${L.length} cards.` : `Keep one of these ${L.length} cards.`}${L[0].item ? '' : ' Yours for good, not for the auction house.'}</p><div class="op-s" aria-hidden="true">${'<i></i>'.repeat(n)}</div></header><div class="opl">${L.map((c, k) => `<div class="fc opc" data-i="${k}" tabindex="0" role="button" aria-pressed="false" aria-label="${esc(name(c))}" style="--c:${GEMS[c.item ? c.g : gq(c)][1]};--d:${k * 60}ms"><div class="in"><div class="bk"></div><div class="ft">${face(c)}${has(c) ? '' : '<em class="nw">New</em>'}</div></div><u></u></div>`).join('')}</div><aside class="op-i">${about(null)}</aside></div>`;
      wantArt(L.filter(c => !c.item)); Show.play('option-pack-open-show', { len: 4 }); await nap(calm() || Show.quick ? 0 : 750); const F = [...Show.st.querySelectorAll('.opc')], pick = new Set();
      for (const e of F) { e.classList.add('on'); Show.play('generic-card-flip', { v: .35 }); await nap(calm() || Show.quick ? 0 : L.length > 6 ? 65 : 120); }
      const info = Show.st.querySelector('.op-i'), look = e => { const f = e.target.closest?.('.opc'); if (f && info.dataset.i !== f.dataset.i) { info.dataset.i = f.dataset.i; info.innerHTML = about(L[+f.dataset.i]); } }; Show.st.firstElementChild.addEventListener('pointerover', look); Show.st.firstElementChild.addEventListener('focusin', look); info.innerHTML = about(L[0]);
      const got = await new Promise(r => {
        const bar = () => { const c = pick.size === 1 && n === 1 ? L[[...pick][0]] : null, left = n - pick.size; Show.ui.innerHTML = `${left ? `<span class="dim">Choose ${left}${pick.size ? ' more' : n > 1 ? '' : ' card'}</span>` : `<button class="go" data-k="ok" data-pad="t">Keep ${c ? esc(name(c)) : `these ${n}`}</button>`}<button data-k="later" data-pad="o">Decide later</button>`; Show.ui.querySelectorAll('button').forEach(b => b.onclick = () => r(b.dataset.k === 'ok' ? [...pick] : null)); Show.st.querySelectorAll('.op-s i').forEach((x, k) => x.classList.toggle('on', k < pick.size)); F.forEach((x, k) => { x.classList.toggle('sel', pick.has(k)); x.setAttribute('aria-pressed', pick.has(k)); }); Show.st.firstElementChild.classList.toggle('full', !left && n > 1); };
        bar(); Show.click = e => { const f = e.target.closest?.('.opc'); if (!f) return; const k = +f.dataset.i; if (pick.has(k)) pick.delete(k); else { if (pick.size >= n) { if (n > 1) { Show.play('universal-error', { v: .4 }); return; } pick.clear(); } pick.add(k); } look({ target: f }); Show.play('option-pack-select-card', { v: .7 }); bar(); };
      });
      if (got) {
        done = true; const G = got.map(k => L[k]), was = G.map(c => !has(c)); Q.splice(Q.indexOf(o), 1); G.forEach(c => c.item ? Gear.collect(c) : add(c, 'n')); num('optk', G.length); save(); hud(); Show.click = null; Show.ui.innerHTML = ''; Show.st.firstElementChild.classList.add('end'); Show.play('option-pack-card-redemption');
        for (const k of got) { const [x, y] = mid2(F[k]); Fx.burst(x, y, pal(L[k].item ? 'dark' : gq(L[k])), G.length > 2 ? 45 : 120, { v: 1000, k: 1, s: 12 }); if (G.length > 1) await nap(calm() ? 0 : 90); } await nap(calm() ? 0 : 900);
        const c = G.length === 1 && G[0]; if (c && !c.item && isTop(c) && (S.cut || 'full') !== 'off') await Show.cut(c, was[0], o.t); toast(G.length > 1 ? `${G.length} cards added to your locker.` : `${name(G[0])} added to your ${G[0].item ? 'locker' : 'collection'}.`);
      }
    } finally { Show.on = false; Show.down(); go(view); }
    if (done) Keep.check?.(() => { }); return done;
  }
  // The packs that wait, for the pack market.
  const waiting = () => optS().map((o, i) => `<button class="wtb" data-a="opt" data-i="${i}">${art(o)}<span><b>${esc(o.t)}</b>${need(o) > 1 ? `Keep ${need(o)} of ${items(o).length}` : `Choose one of ${items(o).length}`}</span></button>`);

  // ---------- on sale ----------
  // What is inside is on the wrapper, so you know what you choose from before you pay. One from a promo every six hours, a big one from Friday to Sunday.
  const cost = L => Math.ceil(L.reduce((a, c) => a + sellV(c), 0) / L.length * 1.5 / 250) * 250, one = L => L.filter((c, i) => L.findIndex(y => y.n === c.n) === i), five = (seed, L) => pickBy(seed, one(L), 5).sort((a, b) => b.o - a.o || sum(b) - sum(a));
  const inv = () => AV().filter(c => / \/ Invincible$/.test(SN(c)) && !RewardCards[c.id]), BIG = [
    ['Glorious Invincible Option Pack', () => ['Kobe Bryant', 'Michael Jordan', 'Kareem Abdul-Jabbar', 'Larry Bird'].map(n => inv().find(c => c.n === n)).filter(Boolean)],
    ['Invincible Option Pack', w => five(w * 53 + 1, inv())], ['End Game Option Pack', w => five(w * 59 + 5, AV().filter(c => / \/ End Game$/.test(SN(c)) && !RewardCards[c.id]))]];
  function sale() {
    const fl = onSale().find(x => x.f.includes('opt')), slot = Math.floor(nowD().getHours() / 6), out = [], dw = nowD().getDay(), top = L => L.slice(0, Math.max(5, Math.ceil(L.length * .7)));
    if (fl) out.push({ k: 'flash', t: `${fl.p.n} Option Pack`, L: five(dayNo() * 4 + slot + 99, one(top(fl.p.c)).length < 5 ? fl.p.c : top(fl.p.c)), end: fl.end, tag: 'Flash option pack', p: fl.p });
    if (dw === 5 || dw === 6 || !dw) { const [t, f] = BIG[modn(weekNo(), 3)]; if (f(weekNo()).length > 1) out.push({ k: 'week', t, L: f(weekNo()), end: weekEnd(), tag: 'Only until Sunday' }); }
    return out.filter(x => x.L.length > 1).map(x => ({ ...x, c: cost(x.L) }));
  }
  const shelf = x => { const o = { t: x.t, ids: x.L.map(c => c.id) }, w = wrap(o); return `<article class="pk ops" style="--a:${w.w[0]};--b:${w.w[1]}"><div class="pkw">${x.p && Real.has(x.p.n, 'Season ' + x.p.se) ? `<img class="pkbg" loading="lazy" alt="" src="${Real.shots(x.p.n, 'Season ' + x.p.se)[0] || Real.scene(x.p.n, 'Season ' + x.p.se)}">` : /End Game/.test(x.t) ? `<img class="pkbg" loading="lazy" alt="" src="${Real.shot('endgame')}">` : ''}${wrapArt(w)}</div><div class="pkt"><div class="row"><span class="live">${x.tag}</span>${clock(x.end)}</div><h2>${esc(x.t)}</h2><p>All ${x.L.length} cards lie open. Keep one, it cannot be auctioned.</p><div class="op-v">${x.L.map(c => card(c, { sm: 1, n: 1, a: 'view', cls: S.own[c.id] ? '' : 'no' })).join('')}</div><div class="pkb"><button class="go" data-a="optbuy" data-k="${x.k}" ${S.mt < x.c ? 'disabled' : ''}><b>Option pack</b><span>${fmt(x.c)} MT</span></button></div></div></article>`; };
  A.opt = e => open(+(e?.dataset?.i || 0));
  A.optbuy = e => { const x = sale().find(y => y.k === e.dataset.k); if (!x) { toast('That pack has just rotated out.', 1); return go('packs'); } if (S.mt < x.c || Show.on) return; S.mt -= x.c; num('pack'); optS().push({ t: x.t, ids: x.L.map(c => c.id) }); save(); hud(); return open(optS().length - 1); };
  return { open, badges, trophy, add: add1, art, wrap, items, need, waiting, sale, shelf, last: () => optS()[optS().length - 1] };
})();
