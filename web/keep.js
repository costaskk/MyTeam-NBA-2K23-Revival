'use strict';
// One of each: a player, jersey, court, ball or logo can be in the collection once. When a second one arrives, both are
// shown side by side and one has to go, by quick sale or to the auctions. Badges, shoes and boosts may repeat.
// Also locking in: a set gives its collection reward once all its cards are locked, and locked cards stay for good.
const Keep = (() => {
  const staged = id => (Array.isArray(S.auctionQueue) ? S.auctionQueue : []).filter(x => x === id).length, value = c => Math.round(price(c) * QS);
  const players = () => Object.keys(S.own).filter(id => BY[id] && S.own[id] - staged(id) > 1), looks = () => Looks.state().dup.map(k => k.split(/:(.*)/s)).map(([k, id]) => Looks.item(k, id)).filter(Boolean);
  const total = () => players().reduce((n, id) => n + S.own[id] - staged(id) - 1, 0) + looks().length, locked = id => !!S.locked?.[id];
  const online = () => !!window.MTCloud?.online?.(), applied = id => { const u = S.up?.[id]; return !!(S.gear?.worn?.[id] || u && (Object.values(u.a || {}).some(Boolean) || Object.values(u.b || {}).some(Boolean))); };
  let after = null, busy = 0, one = false;

  // What was put on a card: shoes, badge cards and rating upgrades.
  function extras(c) {
    const s = S.gear?.worn?.[c.id], u = S.up?.[c.id] || { a: {}, b: {} }, L = [];
    if (s) L.push(['Shoes', `${Shoes.full(s.brand)}, ${s.left == null ? 'permanent' : `${s.left} game${s.left === 1 ? '' : 's'} left`}`], ...Object.entries(s.mods || {}).map(([i, v]) => ['Shoe boost', `${ATT[i]} +${v}`]));
    Object.entries(u.b || {}).filter(x => x[1]).forEach(([i]) => L.push(['Badge added', `${BN[i]}, now ${['none', 'Bronze', 'Silver', 'Gold', 'Hall of Fame'][Math.min(4, +upped(c).b[i])]}`]));
    Object.entries(u.a || {}).filter(x => x[1]).forEach(([k, v]) => L.push(['Upgrade', `${UP[k] ? UP[k][0] : ATT[k]} +${v}`])); return L;
  }
  const ask = (id, m) => Math.max(500, Math.round(Mark.worth(BY[id], m) / 10) * 10);
  const side = (c, old, id, other) => {
    const x = old ? upped(BY[id]) : c, base = other, A6 = Match.cats(x), B6 = Match.cats(base), bd = v => [...(v.b || '')].filter(n => +n > 0).length, hof = v => [...(v.b || '')].filter(n => +n > 3).length, E = old ? extras(BY[id]) : [];
    const cmp = (a, b) => a > b ? 'up' : a < b ? 'dn' : '', m = Mark.at(id, old ? 0 : 1), lock = old && locked(id), trip = old && Exhib.away(id), away0 = trip || old && Grade.sent(id), noAuction = !Mark.free(id, old ? 0 : 1) || old && RewardReserve(S, id), here = !online() || Mark.special(m);
    return `<section class="kp-s ${old ? 'old' : 'new'}"><header>${old ? 'In your collection' : 'New copy'}${lock ? '<em>Locked in</em>' : away0 ? `<em>${trip ? 'On an exhibition' : 'With the graders'}</em>` : ''}</header><div class="kp-c">${card(x, { a: 'nop', mk: m })}<div><ul>${Match.ATG.map(([n], i) => `<li><span>${n}</span><b class="${cmp(A6[i], B6[i])}">${A6[i]}</b></li>`).join('')}<li><span>Badges</span><b class="${cmp(bd(x), bd(base))}">${bd(x)}${hof(x) ? `<small>${hof(x)} HOF</small>` : ''}</b></li></ul></div></div>
      <ul class="mkl kp-m">${Mark.chips(id, m)}${Mark.gradeOf(m) ? `<li class="mkc gr"><i class="seal">${Mark.gradeOf(m)}</i><span><b>Graded</b>${Grade.NAME[Mark.gradeOf(m)]}</span></li>` : ''}</ul>
      <div class="kp-x"><h3>Shoes and consumables</h3>${E.length ? E.slice(0, 7).map(([a, b]) => `<p><span>${a}</span>${esc(b)}</p>`).join('') + (E.length > 7 ? `<p><span>and</span>${E.length - 7} more</p>` : '') : '<p class="dim">Nothing applied</p>'}</div>
      <div class="kp-b"><button class="${old ? '' : 'go'}" ${old ? '' : 'data-pad="t"'} data-a="keepsell" data-k="${old ? 'old' : 'new'}" ${lock || away0 ? 'disabled' : ''}>Quick sell this one<small>${fmt(value(BY[id]))} MT</small></button><button ${old ? '' : 'data-pad="s"'} data-a="keepauction" data-k="${old ? 'old' : 'new'}" ${lock || away0 || noAuction ? 'disabled' : ''}>Send this one to auctions<small>${noAuction ? 'This copy cannot be auctioned' : here ? `Listed for ${fmt(ask(id, m))} MT` : 'My Auctions'}</small></button>${old || lock || away0 || Mark.special(m) ? '' : (x => x ? `<button class="kp-xc" data-a="keepxch">Put it into The Exchange<small>${esc(x[0].n)}</small></button>` : '')(Xch.drop(BY[id]))}</div></section>`;
  };
  function draw() {
    const P = players(), L = looks(), n = total(); if (!n) return finish(); busy = 1;
    if (n > 6 && !one) return modal(`<div class="kp many"><h2>${fmt(n)} extra copies</h2><p>Your collection holds one of each card now. Decide what happens with the copies you have more than once. The copy with your shoes and upgrades always stays.</p><div class="cards kp-l">${P.slice(0, 14).map(id => card(BY[id], { a: 'nop', n: 1 })).join('')}${L.slice(0, Math.max(0, 14 - P.length)).map(c => Looks.face(c)).join('')}</div><div class="row"><button class="go" data-pad="t" data-a="keepall" data-k="sell">Quick sell all for ${fmt(worthAll())} MT</button><button data-pad="s" data-a="keepall" data-k="auction" ${P.length ? '' : 'disabled'}>Send the players to ${online() ? 'My Auctions' : 'auction'}</button><button data-pad="r3" data-a="keepone">Go through them one by one</button></div></div>`, 1);
    const head = t => `<div class="kp-h"><div><small class="eyebrow">${n > 1 ? `${n} to decide` : 'Already in your collection'}</small><h2>${t}</h2><p>Only one can stay. Pick the one you want to give away.</p></div>${n > 1 ? `<button data-a="keepall" data-k="sell">Quick sell the new copies for ${fmt(worthAll())} MT</button>` : ''}</div>`;
    if (P.length) { const c = BY[P[0]], u = upped(c); return modal(`<div class="kp" data-id="${esc(c.id)}">${head(`${c.o} ${esc(c.n)}`)}<div class="kp-2">${side(c, true, c.id, c)}<i class="kp-v">or</i>${side(c, false, c.id, u)}</div></div>`, 1); }
    const c = L[0], half = t => `<section class="kp-s"><header>${t}</header><div class="kp-c one">${Looks.face(c)}</div></section>`;
    modal(`<div class="kp" data-look="${esc(c.key)}">${head(esc(c.n))}<div class="kp-2">${half('In your collection')}<i class="kp-v">=</i>${half('New copy')}</div><p class="dim">Both are the same ${GEMS[c.g][0]} ${Looks.KIND[c.look][0].toLowerCase()}. The auction house takes players only.</p><div class="row kp-b"><button class="go" data-pad="t" data-a="keeplook">Quick sell one for ${fmt(Looks.worth(c))} MT</button></div></div>`, 1);
  }
  // A Holo or a graded copy is never part of a sale in bulk: those are asked about one by one.
  const bulk = id => { const n = S.own[id] - staged(id); return [...Array(Math.max(0, n - 1)).keys()].map(i => i + 1).filter(i => !Mark.special(Mark.at(id, i))); };
  const worthAll = () => players().reduce((n, id) => n + bulk(id).length * value(BY[id]), 0) + looks().reduce((n, c) => n + Looks.worth(c), 0);
  // The copy with everything on it leaves: shoes, badges and upgrades go with it.
  const strip = id => { if (S.gear?.worn) delete S.gear.worn[id]; if (S.up) delete S.up[id]; };
  function away(id, how, i = 1) {
    if (how === 'sell') { Mark.lose(id, i); S.mt += value(BY[id]); return true; } if (!Mark.free(id, i)) return false;
    const m = Mark.at(id, i); if (online() && !Mark.special(m)) { Mark.last(id, i); (S.auctionQueue = Array.isArray(S.auctionQueue) ? S.auctionQueue : []).push(id); return true; } Mark.lose(id, i); S.lst.push({ id, ...(m ? { m } : {}), p: ask(id, m) }); return true;
  }
  // The new copy goes into an exchange that still needs a card like it.
  A.keepxch = () => { const id = $('#modal .kp')?.dataset.id, x = id && Xch.drop(BY[id]); if (!x || S.own[id] - staged(id) < 2 || Mark.special(Mark.at(id, 1))) return; Xch.put(x[0], x[1], [{ c: BY[id], i: 1, k: id, extra: 1 }]); save(); hud(); Snd.play('sell-card', { v: .6 }); toast(`${BY[id].n} is in the exchange “${x[0].n}”.`); draw(); };
  function settle1(which, how) {
    const id = $('#modal .kp')?.dataset.id; if (!id || S.own[id] - staged(id) < 2 || which === 'old' && (locked(id) || Grade.sent(id) || Exhib.away(id))) return; const i = which === 'old' ? 0 : 1, here = !online() || Mark.special(Mark.at(id, i));
    const done = () => { if (S.own[id] - staged(id) < 2 || !away(id, how, i)) return; if (which === 'old') strip(id); save(); hud(); Snd.play('sell-card', { v: .6 }); toast(how === 'sell' ? `${BY[id].n} sold for ${fmt(value(BY[id]))} MT.` : !here ? `${BY[id].n} is in My Auctions.` : `${BY[id].n} is listed. It sells after your next games.`); draw(); };
    if (which === 'old' && applied(id)) CourtUI.review('Give away the upgraded copy?', `${BY[id].n} · the shoes, badges and upgrades on this copy go with it.`, how === 'sell' ? value(BY[id]) : null, how === 'sell' ? 'Quick sell it' : 'Send to auctions', done); else done();
  }
  function finish() { if (!busy) return; busy = 0; one = false; $('#modal').hidden = true; const f = after; after = null; go(view); if (f) f(); }
  // Called after anything that can add a card. Waits while a pack is open, a game runs or another box needs an answer.
  function check(next) {
    if (next) after = next; if (!S?.started || busy && !$('#modal').hidden && $('#modal .kp')) return; if (!total()) { const f = after; after = null; return f && f(); }
    if (Show.on || S.pend || document.querySelector('dialog[open],#show:not([hidden])') || !$('#modal').hidden) return soon(1500); draw();
  }
  let t; const soon = (ms = 500) => { if (window.MTWeb) return; /* decided in the app */ clearTimeout(t); t = setTimeout(() => { if (S?.started && total()) check(); }, ms); };
  Object.assign(A, {
    keepsell: e => settle1(e.dataset.k, 'sell'), keepauction: e => settle1(e.dataset.k, 'auction'), keepone: () => { one = true; draw(); },
    keeplook: () => { const k = $('#modal .kp')?.dataset.look, D = Looks.state().dup, i = D.indexOf(k); if (i < 0) return; const c = looks().find(x => x.key === k); D.splice(i, 1); S.mt += Looks.worth(c); save(); hud(); Snd.play('sell-card', { v: .6 }); toast(`Sold for ${fmt(Looks.worth(c))} MT.`); draw(); },
    keepall: e => { const how = e.dataset.k, P = players(), n = P.reduce((a, id) => a + bulk(id).length, 0) + looks().length, stay = total() - n, stuck = how === 'sell' ? 0 : P.reduce((a, id) => a + bulk(id).filter(i => !Mark.free(id, i)).length, 0), v = worthAll(); if (!n) { one = true; return draw(); } CourtUI.review(how === 'sell' ? 'Quick sell all extra copies?' : 'Send all extra players to auction?', `${fmt(how === 'sell' ? n : n - looks().length)} copies leave your collection. One of each stays, with its shoes and upgrades.${stuck ? ` ${fmt(stuck)} of them cannot be auctioned and ${stuck > 1 ? 'are' : 'is'} quick sold.` : ''}${stay ? ` ${fmt(stay)} Holo or graded cop${stay > 1 ? 'ies are' : 'y is'} left for you to decide.` : ''}`, how === 'sell' ? v : null, how === 'sell' ? 'Sell them' : 'Send them', () => { for (const id of P) for (const i of bulk(id).reverse()) if (!away(id, how, i)) away(id, 'sell', i); if (stay) one = true; if (how === 'sell') { looks().forEach(c => { S.mt += Looks.worth(c); }); Looks.state().dup = []; } save(); hud(); draw(); }); }
  });
  const oldHud = hud; hud = () => { oldHud(); if (S?.started) soon(); };

  // ---------- lock-in ----------
  const oldLocked = window.RewardLocked; window.RewardLocked = (s, id) => oldLocked(s, id) || !!s?.locked?.[id] && !(s.own?.[id] > 1);
  const lockIn = L => { S.locked ||= {}; let n = 0; for (const id of L) if (S.own[id] && !S.locked[id]) { S.locked[id] = 1; n++; } if (n) S.auctionQueue = (S.auctionQueue || []).filter(id => !S.locked[id] || S.own[id] > 1); return n; };
  const lockable = L => L.filter(id => S.own[id] && !locked(id));
  A.lockin = e => {
    const L = lockable(e.dataset.id.split(',')); if (!L.length) return; const c = BY[L[0]];
    CourtUI.review(L.length > 1 ? `Lock in ${L.length} cards?` : 'Lock in this card?', `${L.length > 1 ? `${L.slice(0, 3).map(i => BY[i].n).join(', ')}${L.length > 3 ? ` and ${L.length - 3} more` : ''}` : c.n} · locked cards count for their collection reward and can no longer be sold or auctioned. You can still play with them.`, null, 'Lock in', () => { const n = lockIn(L); if (!n) return; save(); Snd.play('universal-reward', { v: .5 }); toast(`${n} card${n > 1 ? 's' : ''} locked in.`); $('#modal').hidden = true; softGo(view); });
  };
  const oldTog = A.tog; A.tog = e => locked(e.dataset.id) ? toast('This card is locked in for its collection.', 1) : oldTog(e);
  return { check, soon, total, locked, lockable, lockIn, online };
})();
