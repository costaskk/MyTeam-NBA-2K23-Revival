'use strict';
// Badge Lab: every badge of a player with the arrows NBA 2K23 puts on the ones that can be raised, and the upgrade itself.
// The rules are the original ones: Bronze fills an empty badge, Silver and Gold go one step up, Hall of Fame works from any level.
const BadgeLab = (() => {
  const CAT = ['Finishing', 'Shooting', 'Playmaking', 'Defense'], L = ['None', 'Bronze', 'Silver', 'Gold', 'Hall of Fame'], COL5 = ['#8b8fb0', '#d08a50', '#cfd6e2', '#ffc93c', '#b46bff'], SPARK = [['#8b8fb0', '#fff'], ['#d08a50', '#ffd9b0'], ['#cfd6e2', '#ffffff'], ['#ffc93c', '#fff3c0'], ['#b46bff', '#ff7ae0', '#ffffff']];
  let who = '', cat = 0;
  const lvl = (c, i) => +upped(c).b[i] || 0, can = (c, i) => Gear.can(c, i), cards = (c, i) => Gear.stock('badge').filter(b => b.i === i && Gear.allowed(c, b)).sort((a, b) => a.r - b.r);
  const room = c => BN.map((_, i) => i).filter(i => can(c, i)), usable = c => { const B = Gear.stock('badge'); return room(c).filter(i => B.some(b => b.i === i && Gear.allowed(c, b))).length; };
  const has = c => c && c.b && S.own[c.id];
  // The lineup first, then the best cards that still have arrows.
  function list() { const A = mine(13).filter(has), O = owned().filter(c => has(c) && !A.includes(c)).sort((a, b) => !!(S.up || {})[b.id] - !!(S.up || {})[a.id] || better(a, b)); return A.concat(O).filter(c => room(c).length || (S.up || {})[c.id]); }
  // How many badge cards of the locker fit somebody in the lineup.
  const ready = () => { const T = mine(13).filter(has); return Gear.stock('badge').filter(b => T.some(c => Gear.allowed(c, b))).length; };
  const pips = (l, max = 4) => `<span class="blp" aria-hidden="true">${[1, 2, 3, 4].map(n => `<i class="${n <= l ? 'on' : ''}" style="--c:${COL5[n]}"></i>`).join('')}</span>`;
  const ARROW = '<svg class="up-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12L12 4L20 12M4 20L12 12L20 20"/></svg>';
  const tile = (c, i) => { const l = lvl(c, i), u = can(c, i), n = cards(c, i).length; return `<button class="blt l${l} ${u ? 'can' : ''} ${n ? 'rdy' : ''}" data-a="badge" data-id="${esc(c.id)}" data-badge="${i}" style="--c:${COL5[l]}" ${u ? '' : 'aria-disabled="true"'} title="${esc(BN[i])}, ${L[l]}${u ? ', can be raised' : ''}"><span class="blt-e">${CardView.emblem(i, l)}${u ? ARROW : ''}</span><span class="blt-t"><b>${esc(BN[i])}</b><small>${l ? L[l] : u ? 'Empty' : 'Locked'}</small>${pips(l)}</span>${n ? `<em>${n} card${n > 1 ? 's' : ''} ready</em>` : ''}</button>`; };
  V.badges = () => {
    const P = list(); if (!P.some(c => c.id === who)) who = (P.find(c => usable(c)) || P[0] || {}).id || ''; const c = BY[who], B = Gear.stock('badge').sort((a, b) => b.r - a.r || a.n.localeCompare(b.n)); if (!c) return `${CP()}<div class="none"><i class="badge"></i><span><b>No player with open badges yet</b>Cards from Emerald up can have badges raised. Open a few packs first.</span></div>`;
    const at = P.indexOf(c), n = [4, 3, 2, 1].map(l => BN.filter((_, i) => lvl(c, i) === l).length), ids = BN.map((_, i) => i).filter(i => i >> 4 === cat).sort((a, b) => cards(c, b).length - cards(c, a).length || can(c, b) - can(c, a) || lvl(c, b) - lvl(c, a) || BN[a].localeCompare(BN[b]));
    return `${CP()}<div class="bll"><aside class="blw" style="--c:${GEMS[c.g][1]}"><div class="blw-c"><button class="blw-n" data-a="blwho" data-i="${at - 1}" ${at ? '' : 'disabled'} aria-label="Player before">\u2039</button>${card(c, { a: 'view' })}<button class="blw-n" data-a="blwho" data-i="${at + 1}" ${at < P.length - 1 ? '' : 'disabled'} aria-label="Next player">\u203a</button></div><h2>${esc(c.n)}</h2><div class="blw-l">${n.map((x, k) => `<span style="--c:${COL5[4 - k]}"><b>${x}</b>${['HOF', 'Gold', 'Silver', 'Bronze'][k]}</span>`).join('')}</div><p>${room(c).length ? `<b class="ok">${room(c).length}</b> can be raised, <b>${usable(c)}</b> with cards you have.` : 'Every badge is as high as it goes.'}</p><button data-a="blpick">Choose player</button></aside>
      <section class="blm"><div class="row sp"><div class="row tabs" role="tablist">${CAT.map((t, k) => { const m = BN.filter((_, i) => i >> 4 === k && cards(c, i).length).length; return `<button role="tab" aria-selected="${k === cat}" data-a="blcat" data-k="${k}">${t}${BN.filter((_, i) => i >> 4 === k && cards(c, i).length).length ? `<em class="dot">${m}</em>` : ''}</button>`; }).join('')}</div><span class="tok-n"><img alt="" src="look/fx/token.webp"><b>${fmt(S.tok)}</b> tokens</span></div><div class="blg">${ids.map(i => tile(c, i)).join('')}</div></section></div>
      <div class="row sp mt"><h2>Badge cards</h2><span class="row"><span class="dim">${B.reduce((a, b) => a + Gear.bag().stock[b.key], 0)} in your locker</span><button data-a="go" data-k="packs">Open packs</button></span></div>${B.length ? Gear.rack(B, b => { const f = Gear.allowed(c, b); return `<button class="${f ? 'go' : ''}" data-a="${f ? 'badge' : 'gearPlayers'}" data-k="${b.key}" data-id="${esc(c.id)}" data-badge="${b.i}">${f ? 'Use it' : 'Find players'}</button>`; }) : '<div class="none"><i class="badge"></i><span><b>No badge cards yet</b>They come in badge packs, on the wheel and from challenges. Tokens raise a badge too.</span></div>'}`;
  };
  A.blwho = e => { const P = list(), c = P[+e.dataset.i]; if (!c) return; who = c.id; const i = +e.dataset.i > P.length - 1; go('badges'); wantStats([c]); };
  A.blcat = e => { cat = +e.dataset.k; const y = Shell.y(); go('badges'); Shell.to(y); };
  A.blpick = () => {
    modal('<div class="row sp"><h2>Choose a player</h2><button data-a="close">Close</button></div><input id="bl-q" placeholder="Search your cards" aria-label="Search your cards"><div class="cards mt" id="bl-l"></div>'); const P = list().map(c => [c, usable(c)]).sort((a, b) => b[1] - a[1]), i = $('#bl-q');
    const draw = () => { const q = norm(i.value), X = P.filter(([c]) => !q || norm(c.n).includes(q)).slice(0, 48); $('#bl-l').innerHTML = X.map(([c, n]) => `<div>${card(c, { a: 'blset' })}<p class="chl-m">${n ? `<b class="ok">${n} ready</b>` : `${room(c).length} open`}</p></div>`).join(''); wantArt(X.map(x => x[0])); }; i.oninput = draw; draw();
  };
  A.blset = e => { who = e.dataset.id; $('#modal').hidden = true; go('badges'); };
  // One badge: what it is now, what it can become and what that takes.
  function pick(id, i) {
    const c = BY[id]; if (!c || !S.own[id]) return; i = +i; const l = lvl(c, i), C = cards(c, i), cost = bCost(l), up = can(c, i); who = id; cat = i >> 4;
    const way = (r, act, t, dis = '') => `<div class="blo" style="--c:${COL5[r]}"><span class="badge-hero">${CardView.emblem(i, r)}</span><b>${L[r]}</b><button class="go" ${act} ${dis}>${t}</button></div>`;
    modal(`<div class="blq"><div class="row sp"><div><small>${CAT[i >> 4]} badge</small><h2>${esc(BN[i])}</h2></div><button data-a="close">Close</button></div><div class="blq-b"><div class="blo now" style="--c:${COL5[l]}"><span class="badge-hero">${CardView.emblem(i, l)}</span><b>${L[l]}</b><small>${esc(c.n)} now</small></div>${ARROW}<div class="blq-w">${up ? C.map(b => way(b.r, `data-a="badgeup" data-id="${esc(id)}" data-badge="${i}" data-k="${b.key}"`, `Use a ${L[b.r]} card`)).join('') + way(l + 1, `data-a="badgeup" data-id="${esc(id)}" data-badge="${i}"`, `${cost} tokens`, S.tok < cost ? 'disabled' : '') : `<p>${l > 3 ? 'This badge is at the top.' : 'NBA 2K23 does not let this card raise this badge.'}</p>`}</div></div>${up && !C.length ? `<p>No fitting badge card in your locker. ${l ? `It takes a ${L[l + 1]} or a Hall of Fame card.` : 'It takes a Bronze or a Hall of Fame card.'}</p>` : ''}<p class="dim">An upgrade stays with the card for good and goes into NBA 2K23 with it.</p></div>`);
  }
  // Pays, raises the badge and saves first. The scene only shows what has happened already.
  function apply(id, i, to, how) {
    const c = BY[id], from = lvl(c, i); if (how.card ? !(Gear.bag().stock[how.card] > 0) : !spend(bCost(from))) return false; if (how.card) Gear.use(how.card);
    const up = (S.up ??= {})[id] ??= { a: {}, b: {} }; up.b[i] = to - Number(c.b[i]); num('up'); num('badge'); if (to > 3) num('hof'); save(); hud(); scene(c, +i, from, to, how.card && Gear.item(how.card)); return true;
  }
  A.badge = e => pick(e.dataset.id, e.dataset.badge);
  A.badgeup = e => { const { id, badge, k } = e.dataset, c = BY[id], b = k && Gear.item(k); if (!c || !Gear.can(c, +badge) || b && !Gear.allowed(c, b)) return; $('#modal').hidden = true; apply(id, +badge, b ? b.r : lvl(c, +badge) + 1, k ? { card: k } : {}); };
  // From the player sheet, an arrow leads straight to its badge.
  const equipWas = A.equip; A.equip = e => e.dataset.badge ? pick(e.dataset.id, e.dataset.badge) : equipWas(e);
  const upbWas = A.upb; A.upb = e => { const c = BY[e.dataset.id], i = +e.dataset.i, l = lvl(c, i); upbWas(e); if (lvl(c, i) > l) scene(c, i, l, l + 1, null, () => A.lab?.({ dataset: { id: c.id } })); };

  // ---------- the scene ----------
  // The badge card (or the tokens) flies into the socket, the ring closes, the old metal breaks and the new one stands there.
  async function scene(c, i, from, to, used, then) {
    if (Show.on) return; Show.on = true; const q = calm() ? 0 : 1, top = to === 4, hex = 'M0-100L86.600-50V50L0 100L-86.600 50V-50Z';
    try {
      $('#modal').hidden = true; Show.up(); Show.rearm = null; Show.theme({ w: [COL5[to], '#0d0a20'] }); Show.el.classList.add('badge'); Snd.warm('menu-card-combine-playsfirst', 'menu-slot-combine-plays-second', 'level-up-overlay', 'card-grading-reveal-basic');
      Show.st.innerHTML = `<div class="bup l${to}" style="--c:${COL5[to]};--o:${COL5[from]}"><div class="bup-c">${card(c, { a: 'nop' })}</div><div class="bup-s"><i class="rays"></i><svg class="bup-r" viewBox="-130 -130 260 260" aria-hidden="true"><path class="r1" d="${hex}" transform="scale(1.24)"/><path class="r2" d="${hex}" transform="scale(1.12)"/><path class="r3" pathLength="100" d="${hex}" transform="scale(1.18)"/></svg><div class="bup-e badge-hero old">${CardView.emblem(i, from)}</div><div class="bup-e badge-hero new">${CardView.emblem(i, to)}</div><i class="bup-w"></i></div><div class="bup-t"><small>${esc(c.n)}</small><h1>${esc(BN[i])}</h1><h2>${[...L[to]].map((x, k) => `<i style="--i:${k}">${x === ' ' ? '&nbsp;' : x}</i>`).join('')}</h2><ol>${L.slice(1).map((t, k) => `<li class="${k + 1 <= from ? 'on' : ''}" style="--c:${COL5[k + 1]}" data-l="${k + 1}"><span>${CardView.emblem(i, k + 1)}</span>${t}</li>`).join('')}</ol></div><div class="bup-u">${used ? Gear.face(used) : Array.from({ length: 7 }, (_, k) => `<img alt="" src="look/fx/token.webp" style="--i:${k}">`).join('')}</div></div>`;
      wantArt([c]); const el = Show.st.querySelector('.bup'), s = el.querySelector('.bup-s'); let fast = false; Show.click = Show.leave = () => { fast = true; }; const rest = ms => nap(fast || !q ? 0 : ms), [x, y] = mid2(s);
      await rest(420); el.classList.add('s1'); Show.play('menu-card-combine-playsfirst', { v: .9 }); await rest(780);
      el.classList.add('s2'); Show.play('menu-slot-combine-plays-second', { v: .9 }); for (let k = 0; k < 5; k++) { if (!fast && q) for (let a = 0; a < 16; a++) { const t = Math.random() * 6.283, d = 240 + Math.random() * 160; Fx.L.push({ x: x + Math.cos(t) * d, y: y + Math.sin(t) * d, vx: -Math.cos(t) * d * 1.9, vy: -Math.sin(t) * d * 1.9, dr: 0, gr: 0, l: .5, m: .5, s: 8, c: SPARK[to][a % SPARK[to].length], k: 0, r: 0, w: 0 }); } Fx.go(); await rest(top ? 230 : 160); }
      el.classList.add('s3'); Show.flash(COL5[to]); Show.play(top ? 'pack-player-reveal-amethyst-hide' : 'card-grading-reveal-basic', { v: .8 }); Show.play('level-up-overlay', { v: .5, len: 3 }); Fx.burst(x, y, SPARK[from], 50, { v: 700, k: 3, s: 12, g: 900 }); Fx.burst(x, y, SPARK[to], top ? 190 : 110, { v: top ? 1200 : 850, k: 1, s: 12, l: 1.6 }); el.querySelectorAll('li').forEach(e => { if (+e.dataset.l <= to) setTimeout(() => e.classList.add('on'), (+e.dataset.l - from) * 170 * q); });
      if (top) for (let k = 1; k < 5; k++) setTimeout(() => Show.on && Fx.burst(innerWidth * (.15 + Math.random() * .7), innerHeight * (.15 + Math.random() * .4), SPARK[4], 60, { v: 650, k: 1 }), k * 330);
      await rest(top ? 1500 : 950); Show.click = Show.leave = null; const more = usable(c), again = to < 4 && can(c, i) && (cards(c, i).length || S.tok >= bCost(to));
      Show.ui.innerHTML = `<span class="row">${again ? `<button data-k="again" data-pad="t">Raise it to ${L[to + 1]}</button>` : ''}<button class="go" data-k="ok" data-pad="o">${more ? `Continue, ${more} more ready` : 'Done'}</button></span>`; Show.ui.querySelector('.go').focus(); const k = await new Promise(r => Show.ui.querySelectorAll('button').forEach(b => b.onclick = () => r(b.dataset.k))); if (k === 'again') then = () => pick(c.id, i);
    } finally { Show.on = false; Show.el?.classList.remove('badge'); Show.down(); who = c.id; cat = i >> 4; if (then) { go(view); setTimeout(then, 50); } else go(view === 'gear' || view === 'badges' ? 'badges' : view); }
  }
  return { ready, usable, room, pick, apply, scene, open: id => { who = id; $('#modal').hidden = true; go('badges'); } };
})();
A.badgelab = e => BadgeLab.open(e.dataset.id);
