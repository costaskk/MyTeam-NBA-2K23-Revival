'use strict';
// Limited, Unlimited, and the rules every mode takes into NBA 2K23 (difficulty, quarter length, what a win pays).
// Pictures: look/fx/ring, ring0, limbg, limfloor (tools/art/fx2.py). Weekly rules marked with "from" were used by NBA 2K23 itself.

// ---------- difficulty and quarter length per mode ----------
const QLEN = { archive: 5, dom: 5, leg: 5, ct: 5, unl: 5, boss: 5, spot: 5, wk: 5, on: 5, lim: 4, flash: 3 }, qlOf = m => More[m.k] ? More[m.k].ql(m) : QLEN[m.k], hasPerf = m => More[m.k]?.perf || isDom(m) || m.k === 'unl' || m.k === 'boss';
const stepLv = (w, ...at) => 2 + at.filter(n => w >= n).length;
function modeLv(m) {
  if (m.k === 'lim') return stepLv(limS().w, 2, 4, 6); if (m.k === 'unl') return UT[unlT()][3]; if (m.k === 'boss') return m.t < 2 ? 3 : m.t < 4 ? 4 : 5;
  const e = eventBy(m.k); return m.k === 'spot' ? 3 + Math.min(2, e.w) : m.k === 'flash' ? 3 : m.k === 'wk' ? stepLv(e.w, 3, 6, 9) : undefined;
}

// ---------- prizes that the other modes do not have ----------
const promoNow = () => onSale().find(x => !x.p.theme && !x.flash).p, heldP = k => /^\d+$/.test(k) ? PACKS[k] : /^g:/.test(k) ? Gear.held(k) : pk(k), heldArt = p => p.se || p.gear ? p : coreP(p), heldName = p => p.se ? `${p.n} Pack` : p.n;
const TAKE = ['Season 5 / Bracket Busters Takeover Rewards', 'Season 4 / S4 Takeover Rewards III', 'Season 4 / S4 Takeover Rewards II', 'Season 4 / S4 Takeover Rewards', 'Season 3 / S3 Takeover Rewards', 'Season 2 / S2 Takeover Rewards', 'Season 1 / Takeover Rewards'];
const takeSet = (s = limWk().s) => ALL.filter(c => SN(c) === TAKE[modn(s, TAKE.length)] && !['collect','bracket'].includes(RewardCards[c.id]?.kind)).sort(better).slice(0, 12);
const optS = () => S.opts = S.opts || [], cupS = () => S.cups = S.cups || { ring: 0, six: 0, unl: 0 };
function payMore(r) {
  if (r.pk) { S.held = S.held || {}; S.held[r.pk] = (S.held[r.pk] || 0) + 1; } if (r.promo) { const p = promoNow(); S.held = S.held || {}; S.held[p.id] = (S.held[p.id] || 0) + r.promo; }
  if (r.ball) { const L = poolOf(r.ball); add(L[rnd(L.length)], 'n'); } if (r.gear) { S.held = S.held || {}; S.held[r.gear] = (S.held[r.gear] || 0) + 1; }
  if (r.take) { const c = Take.spare(); if (c) add(c, 'n'); else S.tok += 60; }
  if (r.item) Gear.collect(Gear.item(r.item)); (r.items || []).forEach(i => Gear.collect(Gear.item(i))); if (r.dt) S.dt = (S.dt || 0) + r.dt; if (r.spin) Wheel.add('ct', r.spin);
  if (r.opt) optS().push({ t: 'Limited Option Pack', ids: takeSet().map(c => c.id) });
}
const moreText = r => [r.pk && heldName(pk(r.pk)), r.spin && `${r.spin} wheel spin${r.spin > 1 ? 's' : ''}`, r.item && `${rtName({ k: 'gear', it: Gear.item(r.item) })} ${r.item.startsWith('badge') ? 'badge' : 'boost'}`, r.items && r.text, r.dt && `${r.dt > 1 ? r.dt + ' ' : ''}Draft ticket${r.dt > 1 ? 's' : ''}`, r.gear && Gear.held(r.gear).n, r.promo && `${r.promo > 1 ? r.promo + ' ' : ''}${promoNow().n} Pack${r.promo > 1 ? 's' : ''}`, r.ball && `${GEMS[r.ball][0]} Prize Ball`, r.opt && 'Limited Option Pack', r.take && 'a Takeover captain'];
const prizeIcon = r => r.c || r.card ? card(r.c ? BY[r.c.id || r.c] : setCard(...r.card), { sm: 1 }) : r.opt ? `<div class="opf">${takeSet().slice(0, 3).map(c => card(c, { sm: 1, a: 'nop' })).join('')}</div>` : r.ball ? ballB(r.ball) : r.pk || r.promo ? wrapArt(r.pk ? pk(r.pk) : promoNow(), 'xs') : rtPic(asTile(r));

// Choose one of up to twelve cards. The pack waits until a card is chosen.
const Opt = {
  async open() {
    const o = optS()[0]; if (!o || Show.on) return; Show.on = true; let pickd = null;
    try {
      Show.up(); Show.rearm = null; Show.theme({ w: ['#ffd24a', '#2a1a6a'] }); const L = o.ids.map(i => BY[i]).filter(Boolean);
      Show.st.innerHTML = `<div class="opg"><h1>${esc(o.t)}</h1><p>Choose one card. It is yours for good.</p><div class="opl">${L.map((c, i) => `<div class="fc opc" data-i="${i}" tabindex="0" role="button" aria-label="${esc(c.o + ' ' + c.n)}" style="--c:${GEMS[gq(c)][1]};--d:${i * 60}ms"><div class="in"><div class="bk"></div><div class="ft">${card(c, { a: 'nop' })}${S.own[c.id] ? '' : '<em class="nw">New</em>'}</div></div></div>`).join('')}</div></div>`; wantArt(L); Show.play('option-pack-open-show', { len: 4 }); await nap(calm() ? 0 : 900);
      for (const e of Show.st.querySelectorAll('.opc')) { e.classList.add('on'); Show.play('generic-card-flip', { v: .4 }); await nap(calm() ? 0 : 110); }
      const bar = c => { Show.ui.innerHTML = c ? `<button class="go" data-k="ok" data-pad="t">Keep ${c.o} ${esc(c.n)}</button><button data-k="later" data-pad="o">Decide later</button>` : '<span class="dim">Select a card first.</span><button data-k="later" data-pad="o">Decide later</button>'; };
      const c = await new Promise(r => { const wire = () => Show.ui.querySelectorAll('button').forEach(b => b.onclick = () => r(b.dataset.k === 'ok' ? pickd : null)); bar(); wire(); Show.click = e => { const f = e.target.closest('.opc'); if (!f) return; pickd = L[+f.dataset.i]; Show.st.querySelectorAll('.opc').forEach(x => x.classList.toggle('sel', x === f)); Show.play('option-pack-select-card', { v: .7 }); bar(pickd); wire(); }; });
      if (c) { optS().shift(); const nw = !S.own[c.id]; add(c, 'n'); save(); Show.click = null; Show.ui.innerHTML = ''; Show.play('option-pack-card-redemption'); const e = Show.st.querySelector('.sel'); if (e) { const [x, y] = mid2(e); Fx.burst(x, y, pal(gq(c)), 120, { v: 1000, k: 1, s: 12 }); } await nap(calm() ? 0 : 700); if (isTop(c) && (S.cut || 'full') !== 'off') await Show.cut(c, nw, o.t); toast(`${c.o} ${c.n} added to your collection.`); }
    } finally { Show.on = false; Show.down(); go(view); }
  }
};
A.opt = () => Opt.open();

// ---------- Limited: weekly rules ----------
const isFA = c => c.g === 'fa' || SN(c) === 'Rewards / Free Agent', inches = c => { const m = /(\d)'(\d+)/.exec(c.h || ''); return m ? +m[1] * 12 + +m[2] : 0; }, S1 = c => SN(c).startsWith("'23 NBA: Series 1"), gi = g => GO.indexOf(g);
// top: best tier everyone may have. caps: how many cards above it. need: at least n cards of a kind. all: every card. same: one franchise. ovr: lineup overall.
const LRULE = [
  // Draft years, picks and countries come from app/history.js.
  { n: 'Starter show', from: 'Season 1, week 2', top: 'ruby', caps: { amethyst: 2 }, need: [1, 'Starter card', c => SN(c) === 'Rewards / Starter'] },
  { n: 'Sapphire city', from: 'Season 1, week 4', top: 'sapphire', caps: { ruby: 3 } },
  { n: 'Nineties night', from: 'March 2023', top: 'sapphire', caps: { pink: 1, ruby: 5 }, all: ['drafted in the 90s', c => decade(c, 1990)] },
  { n: "Class of '23", from: 'Season 1, week 5', top: 'sapphire', caps: { amethyst: 1, ruby: 5 }, need: [5, "'23 NBA: Series 1 cards", S1] },
  { n: 'World tour', top: 'amethyst', caps: { pink: 1, diamond: 2 }, need: [8, 'players from outside the USA', abroad] },
  { n: 'Today’s game', from: 'Season 2, week 1', top: 'ruby', caps: { amethyst: 2 }, need: [10, "'23 NBA: Series 1 cards", S1] },
  { n: 'Pacific time', from: 'NBA 2K22, December 2021', top: 'ruby', caps: { pink: 1, diamond: 1, amethyst: 1 }, need: [[3, 'Pacific Division players', c => Dom.div(c.t) === 'Pacific'], [2, 'players from other divisions', c => c.t < 30 && Dom.div(c.t) !== 'Pacific']] },
  { n: 'Every colour', from: 'Season 3, week 2', exact: { pink: 1, diamond: 1, amethyst: 2, ruby: 2, sapphire: 2, emerald: 2, gold: 3 } },
  { n: 'Balanced budget', from: 'Season 4, week 1', top: 'ruby', caps: { amethyst: 1 }, ovr: 84 },
  { n: 'Second chance', top: 'ruby', caps: { pink: 1, amethyst: 2 }, all: ['picked after 30th or undrafted', lateOne] },
  { n: 'One franchise', from: 'March 2023', top: 'amethyst', caps: { opal: 1, pink: 1, diamond: 1 }, same: 1 },
  { n: 'History class', top: 'diamond', caps: { opal: 1, pink: 2 }, all: ['All-Time cards', c => SN(c).startsWith('All-Time')] },
  { n: 'Eighties classics', top: 'ruby', caps: { opal: 1, diamond: 2 }, all: ['drafted in the 80s', c => decade(c, 1980)] },
  { n: 'Small ball', top: 'pink', caps: { dark: 1, opal: 2 }, all: ['6\'7" or shorter', c => inches(c) && inches(c) <= 79] },
  { n: 'Land of giants', top: 'diamond', caps: { opal: 1, pink: 2 }, all: ['6\'8" or taller', c => inches(c) >= 80] },
  { n: 'Top of the board', top: 'amethyst', caps: { opal: 1, diamond: 3 }, all: ['one of the first five picks of a draft', c => drafted(c, 1, 5)] },
  { n: 'Deep range', top: 'amethyst', caps: { pink: 1, diamond: 3 }, all: ['80 or better from three', c => c.a[7] >= 80] },
  { n: 'Star and friends', top: 'ruby', caps: { dark: 1, opal: 1 } },
  { n: 'Millennium class', top: 'amethyst', caps: { pink: 2, diamond: 2 }, all: ['drafted from 2000 to 2009', c => decade(c, 2000)] },
  { n: 'Authentic', from: 'Season 1, week 3', top: 'ruby', caps: { diamond: 1, amethyst: 1 }, need: [5, 'graded cards', c => Grade.of(c.id) > 0, 1] },
  { n: 'Amethyst night', from: 'Season 2, week 2', top: 'amethyst' },
  { n: 'Pink slip', from: 'Season 2, week 5', top: 'diamond', caps: { pink: 1 }, ovr: 84 },
  { n: 'Two and two', from: 'Season 3, week 1', top: 'ruby', caps: { diamond: 2, amethyst: 2 } },
  { n: 'The whole ladder', from: 'Season 7, week 6', exact: { dark: 1, opal: 1, pink: 1, diamond: 1, amethyst: 1, ruby: 1, sapphire: 1, emerald: 1, gold: 5 } }
];   // new rules go to the end, so the running week keeps its rule
const LS0 = Math.floor(Date.UTC(2026, 11, 14) / 6048e5), limWk = (w = weekNo()) => ({ s: Math.floor((w - LS0) / 6), w: modn(w - LS0, 6) }), limRule = (w = weekNo()) => LRULE[modn(w - LS0, LRULE.length)];
const needsOf = r => !r.need ? [] : Array.isArray(r.need[0]) ? r.need : [r.need];   // [how many, what, test, only for my own lineup]
const gemPl = (g, n) => n === 1 ? GEMS[g][0] : g === 'ruby' ? 'Rubies' : GEMS[g][0] + 's';
const ruleLines = r => [...needsOf(r).map(n => `Use at least ${n[0]} ${n[1]}`), r.all && `Every card: ${r.all[0]}`, r.same && 'All 13 players from the same franchise', r.ovr && `Lineup of ${r.ovr} overall or lower`, ...Object.entries(r.exact || {}).map(([g, n]) => `${n} ${gemPl(g, n)}`), ...Object.entries(r.caps || {}).sort((a, b) => gi(b[0]) - gi(a[0])).map(([g, n]) => `Up to ${n} ${gemPl(g, n)}`), r.top && `${r.caps ? 'The rest' : 'Everyone'} ${GEMS[r.top][0]} or lower`, 'No Free Agent cards'].filter(Boolean);
const capOf = (r, g) => r.exact ? r.exact[g] || 0 : r.caps && r.caps[g] !== undefined ? r.caps[g] : gi(g) <= gi(r.top) ? 13 : 0;
// Every requirement with its state, for the lineup helper.
function limCheck(r, ids) {
  const L = ids.map(i => BY[i]).filter(Boolean), cnt = g => L.filter(c => c.g === g).length, o = [{ t: '13 cards in the lineup', v: `${L.length} of 13`, ok: L.length === 13 }];
  needsOf(r).forEach(q => { const n = L.filter(q[2]).length; o.push({ t: `At least ${q[0]} ${q[1]}`, v: n, ok: n >= q[0] }); });
  if (r.all) { const n = L.filter(c => !r.all[1](c)).length; o.push({ t: `Every card: ${r.all[0]}`, v: n ? `${n} too many` : 'Yes', ok: !n }); }
  if (r.same) { const t = {}; L.forEach(c => t[c.t] = (t[c.t] || 0) + 1); const n = Math.max(0, ...Object.values(t)); o.push({ t: 'All from the same franchise', v: `${n} of 13`, ok: L.length > 0 && n === L.length }); }
  if (r.ovr) { const n = lineOvr(L); o.push({ t: `${r.ovr} overall or lower`, v: n, ok: n <= r.ovr }); }
  Object.entries(r.exact || {}).forEach(([g, n]) => o.push({ t: `${n} ${gemPl(g, n)}`, v: cnt(g), ok: cnt(g) === n, g }));
  Object.entries(r.caps || {}).sort((a, b) => gi(b[0]) - gi(a[0])).forEach(([g, n]) => o.push({ t: `Up to ${n} ${gemPl(g, n)}`, v: cnt(g), ok: cnt(g) <= n, g }));
  if (r.top) { const n = L.filter(c => !isFA(c) && !capOf(r, c.g)).length; o.push({ t: `The rest ${GEMS[r.top][0]} or lower`, v: n ? `${n} too high` : 'Yes', ok: !n }); }
  const f = L.filter(isFA).length; o.push({ t: 'No Free Agent cards', v: f ? f : 'None', ok: !f }); return o;
}
const limOk = (r, ids) => limCheck(r, ids).every(x => x.ok);
// May this card take slot i, with the other twelve as they are?
const limFits = (r, c, ids, i) => { if (isFA(c) || r.all && !r.all[1](c)) return false; const L = ids.filter((_, k) => k !== i).map(x => BY[x]).filter(Boolean); if (L.filter(x => x.g === c.g).length >= capOf(r, c.g)) return false; return !(r.same && L.length && L.some(x => x.t !== c.t)); };
function limBuild(r, pool, mine) {
  if (r.same) { let b = null; for (let t = 0; t < 30; t++) { const L = limBuild(Object.assign({}, r, { same: 0 }), pool.filter(c => c.t === t), mine); if (L && (!b || lineOvr(L) > lineOvr(b) || lineOvr(L) === lineOvr(b) && Math.random() < .4)) b = L; } return b; }
  const P = pool.filter(c => !isFA(c) && (!r.all || r.all[1](c)) && capOf(r, c.g)).sort(better);
  const Q = needsOf(r).filter(q => mine || !q[3]), make = hi => {
    const L = [], n = {}, seen = new Set(), take = (f, k) => { for (const strict of [1, 0]) for (const c of P) { if (k <= 0) return; if (seen.has(c.n) || (n[c.g] || 0) >= capOf(r, c.g) || !f(c) || strict && L.filter(x => x.p === c.p).length > 2) continue; if (hi && c.o > hi && !(r.caps && r.caps[c.g])) continue; L.push(c); seen.add(c.n); n[c.g] = (n[c.g] || 0) + 1; k--; } };
    Q.forEach(q => take(q[2], q[0])); take(() => true, 13 - L.length); return L.length === 13 && Q.every(q => L.filter(q[2]).length >= q[0]) ? bestFive(L, 13) : null;
  };
  if (!r.ovr) return make(0); for (let hi = 90; hi > 69; hi--) { const L = make(hi); if (L && lineOvr(L) <= r.ovr) return L; } return null;
}
const limPool = k => ALL.filter(() => Math.random() < k), limLine = () => S.ll || (S.ll = Array(13).fill(null));

// ---------- Limited: the weekend, the doors, the rings ----------
const LRING = () => Rot.rings();   // new prizes every Limited season
function limS() {
  const w = week(), o = S.lim || {}; if (o.wk !== w || o.v !== 2) S.lim = { v: 2, wk: w, w: o.wk === w ? o.w || 0 : 0, l: 0, ring: 0, m: 0, doors: o.doors || 0, box: o.box || null };
  const q = limWk(); if (!S.rings || S.rings.s !== q.s) S.rings = { s: q.s, n: 0, at: {} }; return S.lim;
}
// Since Season 4 Limited was open all week in NBA 2K23, with new rules and one ring a week. Weeks start on Monday here.
const limT = () => ({ open: true, end: nextWeek() }), ringOdds = () => { const s = limS(); return s.ring ? 0 : s.m >= 7 ? 1 : [.5, .65, .8, 1][Math.min(3, s.m)] / 3; };
const LIMN = ['Weekend Warriors', 'Ring Chasers', 'Rulebook Regulars', 'Cap Space Kings', 'The Specialists', 'Short List', 'House Money'];
const limRivals = () => { const r = limRule(); return { name: LIMN[(limS().w + limS().l) % LIMN.length], cards: limBuild(r, limPool(.3)) || limBuild(r, limPool(.7)) || limBuild(r, ALL) }; };
function limEnd(win) {
  const s = limS(); num(win ? 'limw' : 'liml'); if (!win) { s.l++; Missions.xp(40); return `Limited: ${wl(s)} this week.`; } s.w++; s.doors++; Missions.xp(150); return `Limited: ${wl(s)} this week. ${s.ring ? 'Choose a door for your prize.' : 'Choose a door, this week\'s ring may be behind it.'}`;
}
function doorBoxes() {
  const s = limS(), any = L => L[rnd(L.length)], P = [{ mt: any([2500, 3500, 5000]) }, any([{ tok: 12 }, { pick: 1 }, { pack: 1 }]), any([{ tok: 25 }, { promo: 1 }, { mt: 8000 }, { pick: 2 }])], at = s.ring ? -1 : s.m >= 7 ? 3 : Math.random() < [.5, .65, .8, 1][Math.min(3, s.m)] ? rnd(3) : -1; for (let i = 2; i; i--) { const j = rnd(i + 1); [P[i], P[j]] = [P[j], P[i]]; } return P.map((p, i) => at === i || at === 3 ? { ring: 1 } : p);
}
const ringRow = (n, pop) => `<div class="rgr">${LRING().map((_, i) => `<img alt="" src="look/fx/ring${i < n ? '' : '0'}.webp" class="${i < n ? 'on' : ''} ${pop === i ? 'pop' : ''}">`).join('')}</div>`;
const Doors = {
  async open() {
    const s = limS(); if (s.doors < 1 || Show.on) return; Show.on = true; s.box = s.box || doorBoxes(); save(); const B = s.box; let then = null;
    const inside = r => r.ring ? '<div class="rt vis k-ring" style="--c:#ffd24a"><div class="rti"><i class="rth"></i><img alt="" src="look/fx/ring.webp"></div><span>Championship ring</span></div>' : still(asTile(r));
    try {
      Show.up(); Show.rearm = null; Show.theme({ w: ['#5fd04f', '#141022'] }); Show.el.classList.add('limm');
      Show.st.innerHTML = `<div class="drs"><img class="drl" src="look/fx/m_limited.webp" alt="Limited"><h1>Choose a door</h1><p>${s.ring ? 'You have this week\'s ring. Every door still pays a prize.' : 'The championship ring may be behind one of them.'}</p><div class="drw">${B.map((r, i) => `<div class="dr" data-i="${i}" tabindex="0" role="button" aria-label="Door ${i + 1}" style="--d:${i * 130}ms"><div class="drp">${inside(r)}</div><i class="dl"></i><i class="drr"></i><b>${i + 1}</b></div>`).join('')}</div></div>`; Show.play('ascension-right-side-card-panel-show');
      Show.ui.innerHTML = '<button data-pad="o">Choose later</button>'; const e = await new Promise(r => { Show.click = x => { const d = x.target.closest('.dr'); if (d) { Show.click = null; r(d); } }; Show.ui.firstChild.onclick = () => r(null); }); if (!e) return; Show.ui.innerHTML = ''; const x = B[+e.dataset.i], before = snap(); let n = 0;
      // Pay first, then show it.
      s.doors--; s.box = null; if (x.ring) { s.ring = 1; s.m = 0; S.rings.n++; S.rings.at[limWk().w] = 1; n = S.rings.n; cupS().ring++; payPrize(LRING()[Math.min(5, n - 1)]); if (n === 6) cupS().six++; } else { payPrize(x.c ? { c: BY[x.c] } : x); if (!s.ring) s.m++; } save();
      e.classList.add('pick'); Show.play('limited-door-select-other-prize'); await nap(calm() ? 0 : 650); e.classList.add('open'); Show.play('limited-door-reveal-prize'); const [a, b] = mid2(e); Show.flash(x.ring ? '#ffe9a0' : '#d8ffd0'); Fx.burst(a, b, x.ring ? ['#ffd24a', '#fff3c0', '#ffffff'] : RT[asTile(x).k][2] || RT.pack[2], x.ring ? 170 : 70, { v: x.ring ? 1200 : 750, k: 1, s: x.ring ? 14 : 9 }); await nap(calm() ? 0 : 1250);
      for (const o of Show.st.querySelectorAll('.dr:not(.pick)')) { o.classList.add('open', 'lost'); Show.play('limited-door-select-other-prize', { v: .35 }); await nap(calm() ? 0 : 220); } await nap(calm() ? 0 : 700);
      if (x.ring) {
        Show.st.innerHTML = `<div class="rgc"><div class="lite"></div><img class="rgb" src="look/fx/ring.webp" alt="Championship ring"><h1>Championship ring</h1><p>${n} of 6 this Limited season</p>${ringRow(n, n - 1)}<div class="rgp">${prizeIcon(LRING()[n - 1])}<b>${esc(prizeText(LRING()[n - 1]))}</b></div></div>`; Show.play('pachinko-spwin-reward-medal-appear'); if (n === 6) Show.play('pachinko-spwin', { v: .7 });
        for (let i = 0; i < (n === 6 ? 9 : 4); i++) setTimeout(() => Show.on && Fx.burst(innerWidth * (.15 + Math.random() * .7), innerHeight * (.15 + Math.random() * .35), ['#ffd24a', '#fff3c0', '#ff9ad8', '#8fe4ff'], 60, { v: 620, g: 200, s: 8, l: 1.6 }), 350 + i * 300); await nap(calm() ? 0 : 1900);
      } else { Show.st.querySelector('.drs h1').textContent = prizeText(x); Show.st.querySelector('.drs p').textContent = s.ring ? 'Added to your account.' : B.some(r => r.ring) ? 'So close. The ring was behind another door.' : `No ring this time. ${s.m >= 7 ? 'Your next win brings it for certain.' : 'Your chance grows with every win.'}`; }
      const g = gained(before).filter(y => y.k === 'card'); Show.ui.innerHTML = `<span class="row">${optS().length ? '<button class="go" data-k="opt" data-pad="t">Open the Option Pack</button>' : s.doors ? '<button class="go" data-k="more" data-pad="t">Open the next door</button>' : ''}<button class="${optS().length || s.doors ? '' : 'go'}" data-k="ok" data-pad="o">Done</button></span>`;
      const k = await new Promise(q => { Show.ui.querySelectorAll('button').forEach(y => y.onclick = () => q(y.dataset.k)); Show.ui.querySelector('.go').focus(); }); then = g.length ? () => Rw.show(g, { title: 'Diamond Prize Ball', ct: 'Diamond Prize Ball' }).then(() => k === 'opt' && Opt.open()) : k === 'opt' ? () => Opt.open() : k === 'more' ? () => Doors.open() : null;
    } finally { Show.on = false; Show.down(); go(view); } if (then) setTimeout(then, 60);
  }
};
A.doors = () => Doors.open();
Object.assign(A, {
  limbuild: () => { const L = limBuild(limRule(), atHome(), 1); if (!L) return limRule().need?.[3] && owned().filter(limRule().need[2]).length < 5 ? (toast('This week asks for five graded cards. Send some to be graded first.', 1), go('grade')) : toast('You do not own 13 cards that fit this week\'s rules.', 1); S.ll = L.map(c => c.id); save(); lnTab = 'lim'; go(view === 'lim' ? 'lim' : 'lineup'); toast('Limited lineup built. It follows every rule.'); },
  limclear: () => { S.ll = Array(13).fill(null); save(); go('lineup'); }, limedit: () => { lnTab = 'lim'; go('lineup'); }
});
const checkBox = (r, ids) => { const L = limCheck(r, ids), ok = L.every(x => x.ok); return `<div class="lch ${ok ? 'ok' : ''}"><h3>${ok ? 'Your lineup follows every rule' : 'What your lineup still needs'}</h3><ul>${L.map(x => `<li class="${x.ok ? 'ok' : ''}" ${x.g ? `style="--c:${GEMS[x.g][1]}"` : ''}><span>${x.g ? '<i></i>' : ''}${esc(x.t)}</span><b>${esc(String(x.v))}</b></li>`).join('')}</ul></div>`; };
const ruleCard = r => `<div class="lrl"><small>This week's rules${r.from ? `, used in NBA 2K23 (${r.from})` : ''}</small><h2>${esc(r.n)}</h2><ul>${ruleLines(r).map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`;
V.lim = () => {
  const s = limS(), q = limWk(), r = limRule(), t = limT(), L = limLine(), ok = limOk(r, L), R = S.rings, lv = modeLv({ k: 'lim' }), left = 6 - q.w;
  return `<section class="limh"><div><img class="ml" src="look/fx/m_limited.webp" alt="Limited"><p>Every week has its own lineup rules and one championship ring. Each win opens a door, and the ring may be behind it.</p><div class="row">${s.doors ? `<button class="go" data-a="doors">Choose a door${s.doors > 1 ? `, ${s.doors} waiting` : ''}</button>` : ''}${t.open ? `<button class="${s.doors ? '' : 'go'}" data-a="mode" data-k="lim" ${ok ? '' : 'disabled'}>Play Limited</button>` : ''}<button class="${ok || s.doors ? '' : 'go'}" data-a="limbuild">Build a lineup that fits</button><button data-a="limedit">Edit lineup</button></div>
  <p class="rule yes">Open all week, until Sunday midnight. ${clock(t.end, 'New rules in')}</p></div><div class="rgs">${s.ring ? '<img src="look/fx/ring.webp" alt="Ring won">' : '<img src="look/fx/ring0.webp" alt="Ring not won yet">'}<b>${s.ring ? 'This week\'s ring is yours' : 'This week\'s ring'}</b><span>${s.ring ? 'Doors still pay prizes' : `${Math.round(ringOdds() * 100)}% chance with the next win`}</span></div></section>
  <div class="row sp mt"><h2>Limited season ${q.s + 1}, week ${q.w + 1} of 6</h2><span class="dim">${R.n} ring${R.n === 1 ? '' : 's'}, ${left} week${left === 1 ? '' : 's'} left</span></div>
  <div class="ladr">${LRING().map((p, i) => `<div class="ld ${i < R.n ? 'got' : i === R.n ? 'nx' : ''}"><small><img alt="" src="look/fx/ring${i < R.n ? '' : '0'}.webp">${i + 1} ring${i ? 's' : ''}</small><div class="ldi">${prizeIcon(p)}</div><b>${esc(prizeText(p))}</b></div>`).join('')}</div><p>One ring per week, so the big prize takes all six. The Option Pack lets you choose one of ${takeSet().length} Takeover players, up to ${takeSet()[0].o} overall.</p>
  <div class="grid g2 mt">${ruleCard(r)}${checkBox(r, L)}</div>
  <div class="grid g3 mt"><div class="box"><h3>This week</h3><p>${wl(s)}.</p></div><div class="box"><h3>The game</h3><p>Four-minute quarters, ${TTD[lv][0]} difficulty. It rises after 2, 4 and 6 wins. Opponents follow the same rules.</p></div><div class="box"><h3>Next week</h3><p>${esc(limRule(weekNo() + 1).n)}: ${esc(ruleLines(limRule(weekNo() + 1)).slice(0, 3).join(', '))}.</p></div></div>`;
};
const limLineup = top => {
  const r = limRule(), L = limLine(), C = L.map(i => BY[i]), F = C.filter(Boolean), bad = i => C[i] && !limFits(r, C[i], L, i), g = (a, b, t) => `<h3 class="mt">${t}</h3><div class="row" style="margin-top:10px">${C.slice(a, b).map((c, k) => c ? card(c, { sm: a > 0, a: 'pick', cls: bad(a + k) ? 'bad' : '', x: `data-l="ll" data-i="${a + k}"` }) : `<button class="slot" data-a="pick" data-l="ll" data-i="${a + k}">${a ? 'Add' : POS[k]}</button>`).join('')}</div>`;
  return `${top}<div class="row sp"><h1>Limited${F.length ? `, ${lineOvr(F)} overall` : ''}</h1><span class="row"><button class="go" data-a="limbuild">Build a lineup that fits</button><button data-a="go" data-k="lim">Limited page</button><button data-a="limclear">Clear</button></span></div><div class="grid g2 mt">${ruleCard(r)}${checkBox(r, L)}</div>${g(0, 5, 'Starters')}${g(5, 10, 'Bench')}${g(10, 13, 'Reserves')}`;
};

// ---------- Unlimited: Season Points, tiers, prestige ----------
// name, Season Points, gem, difficulty, prize on arrival. 6,000 points finish the Dark Matter tier, as in NBA 2K23.
const UT = [['Gold', 0, 'gold', 1], ['Emerald', 400, 'emerald', 1, { mt: 3000, tok: 5 }], ['Sapphire', 900, 'sapphire', 2, { pack: 1 }], ['Ruby', 1500, 'ruby', 2, { tok: 20, pick: 1 }], ['Amethyst', 2200, 'amethyst', 3, { promo: 1 }], ['Diamond', 3000, 'diamond', 3, { ball: 'diamond' }], ['Pink Diamond', 3900, 'pink', 4, { tok: 40, pick: 3 }], ['Galaxy Opal', 4900, 'opal', 4, { pack: 3 }], ['Dark Matter', 6000, 'dark', 5, { star: 0, mt: 25000 }], ['Prestige 1', 7500, 'dark', 5, { mt: 10000, tok: 30 }], ['Prestige 2', 9000, 'dark', 5, { promo: 1, pick: 3 }], ['Prestige 3', 10500, 'dark', 5, { pack: 3 }], ['Prestige 4', 12000, 'dark', 5, { mt: 20000, tok: 60 }], ['Prestige 5', 13500, 'dark', 5, { star: 1, tok: 150 }]];
const GEMF = { gold: 'gold', emerald: 'emerald', sapphire: 'sapphire', ruby: 'ruby', amethyst: 'amethyst', diamond: 'diamond', pink: 'pink_diamond', opal: 'galaxy_opal', dark: 'darkmatter' };
const unlS = () => { const id = monthKey(); if (!S.unl || S.unl.id !== id) S.unl = { id, p: 0, w: 0, l: 0, st: 0, best: 0, h: [], m: 0 }; return S.unl; }, unlT = () => { const p = unlS().p; let t = 0; UT.forEach((x, i) => { if (p >= x[1]) t = i; }); return t; };
const unlStar = k => { const L = [setCard('Alex English','Season 5 Rewards'),setCard('Shaun Livingston','Season 6 Rewards')]; return L[modn(MON()+k,L.length)]; }, utPrize = r => r && (r.star !== undefined ? Object.assign({}, r, { c: unlStar(r.star) }) : r);
const UNLN = ['Rim Runners', 'Paint Patrol', 'Full Court Press', 'Midnight Run', 'Iso Kings', 'Baseline Bandits', 'Heat Check', 'Downtown Dozen', 'Glass Cleaners', 'Fast Break Five', 'Ankle Breakers', 'Sixth Men', 'Pick and Roll Society', 'Backdoor Cuts'];
function unlRivals() { const t = unlT(), o = Math.max(70, Math.min(99, Math.round(lineOvr(mine(13)) - 5 + Math.min(8, t) * .7))), P = rivals(o - 1, o + 1, 13); if (t > 5) { const b = rivals(o - 1, 99, 40).sort(better); return { name: UNLN[(unlS().w + unlS().l) % UNLN.length], cards: bestFive(b, 13) }; } return { name: UNLN[(unlS().w + unlS().l) % UNLN.length], cards: P }; }
function unlEnd(win, d, pf) {
  const u = unlS(), t0 = unlT(), g = pf ? { S: 60, A: 40, B: 20 }[pf.grade] || 0 : 0, pts = win ? 200 + Math.min(60, 3 * d) + g : 80 + Math.max(0, 40 + 2 * d); u.p += pts; win ? u.w++ : u.l++; u.st = win ? u.st + 1 : 0; u.best = Math.max(u.best, u.st); u.h = [win ? 1 : 0].concat(u.h).slice(0, 10); if (win) num('unlw');
  Rw.extra.push({ k: 'sp', n: pts, t: 'Season Points' }); const say = [`${pts} Season Points, ${fmt(u.p)} in all.`], t1 = unlT();
  for (let i = t0 + 1; i <= t1; i++) { const r = utPrize(Rot.unl(i)); payPrize(r); say.push(`${UT[i][0]} tier reached: ${prizeText(r)}.`); Rw.extra.push({ k: 'gem', n: 1, g: UT[i][2], pr: prst(UT[i][0]), t: `${UT[i][0]} tier` }); if (i === 8) cupS().unl++; }
  if (win) say.push(Vault.win('unl')); return say.join(' ');
}
const gemPic = g => `look/fx/gem_${GEMF[g]}.webp`, gemB = (g, n = '') => `<i class="gmb" style="--c:${GEMS[g][1]};--t:url(${gemPic(g)})"><img alt="" src="art/myteam.png">${n ? `<b>${n}</b>` : ''}</i>`, ballB = g => Real.ball(g) ? `<img class="pball" alt="${GEMS[g][0]} Prize Ball" src="${Real.ball(g)}">` : `<i class="pbl" style="--t:url(${gemPic(g)})"><img alt="" src="art/myteam.png"></i>`, prst = n => /Prestige (\d)/.test(n) ? RegExp.$1 : '';
V.unl = () => {
  const u = unlS(), t = unlT(), c = UT[t], n = UT[t + 1], v = vltS().wait;
  return `<section class="unh" style="--c:${GEMS[c[2]][1]}"><div><img class="ml" src="look/fx/m_unlimited.webp" alt="Unlimited"><p>Five on five with your best lineup and no card limits. Every game pays Season Points, win or lose. The better you play, the more you get.</p><div class="row"><button class="go" data-a="mode" data-k="unl">Play Unlimited</button>${v ? '<button data-a="vault">Go to the Vault</button>' : ''}<button data-a="lnt" data-k="main">Change lineup</button></div></div>
  <div class="unt">${gemB(c[2], prst(c[0]))}<b>${c[0]}</b><span>${fmt(u.p)} Season Points</span></div></section>
  <div class="row sp mt"><h2>${n ? `${fmt(n[1] - u.p)} points to ${n[0]}` : 'Every tier finished'}</h2>${clock(nextMonth(), 'Season ends in')}</div><div class="bar big"><i style="width:${n ? (u.p - c[1]) / (n[1] - c[1]) * 100 : 100}%"></i></div>
  <div class="lad">${UT.slice(1).map((x, i) => { const r = utPrize(Rot.unl(i + 1)); return `<div class="ld ${i + 1 <= t ? 'got' : i === t ? 'nx' : ''}"><small>${gemB(x[2])}${x[0]}</small><div class="ldi">${prizeIcon(r)}</div><b>${esc(prizeText(r))}</b><span class="dim">${fmt(x[1])} points</span></div>`; }).join('')}</div>
  <div class="grid g3 mt"><div class="box"><h3>Your season</h3><p>${wl(u)}. Best streak ${u.best}.</p><div class="frm" role="img" aria-label="Last games">${u.h.map(x => `<i class="${x ? 'w' : 'l'}">${x ? 'W' : 'L'}</i>`).join('') || '<span class="dim">No games yet</span>'}</div></div><div class="box"><h3>Season Points</h3><p>A win pays 200, plus 3 per point of margin and up to 60 for your performance grade. A loss pays 80, and up to 120 if it was close.</p></div><div class="box"><h3>The game</h3><p>${TTD[c[3]][0]} difficulty, five-minute quarters. Opponents get stronger with every tier.</p></div></div>
  ${Vault.box('unl')}`;
};
After.unl = After.tt;

// ---------- the rules of a matchup, shown before every game ----------
function ruleStrip(G) {
  const m = G.m, k = m.k, o = [], e = eventBy(k), ql = G.ql, put = (t, c = '') => t && o.push(`<span class="${c}">${t}</span>`);
  put(`<b>${TTD[G.lv][0]}</b> difficulty`); put(G.size === 3 ? '<b>First to 21</b>' : k === 'ct' ? '<b>One quarter</b> of five minutes' : `<b>${ql}-minute</b> quarters`);
  if (k === 'ct') { put('<b>Four-point line</b>'); put('Overtime: <b>first bucket wins</b>'); put('Win: <b>a spin of the wheel</b>'); const p = CTP().find(x => x[0] > (S.ct.run || 0)); if (p) put(`${p[0]} wins in tier ${ctTier() + 1}: <b>${esc(prizeText(p[1]))}</b>`, 'pz'); }
  if (k === 'lim') { const s = limS(); put(`Win: <b>choose a door</b>${s.ring ? '' : `, ${Math.round(ringOdds() * 100)}% for the ring`}`, 'pz'); put(`Rules: <b>${esc(limRule().n)}</b>`); }
  if (k === 'unl') { const n = UT[unlT() + 1]; put('Win: <b>200 or more</b> Season Points', 'pz'); put('Loss: <b>80 or more</b>'); put(`Win: <b>${Vault.double().on ? 'two tries' : 'a try'} at the Vault</b>`); if (n) put(`Next: <b>${n[0]}</b>, ${fmt(n[1] - unlS().p)} points`); }
  if (k === 'boss') { put(`Entry: <b>${BOSS[m.t][1]} tokens</b>, taken after the game`); put(`Win: <b>${fmt(G.base)} MT</b> and performance points${(S.boss || {})[m.t] ? '' : ', <b>trophy and End Game Pack</b>'}`, 'pz'); }
  if (k === 'spot') put(`Win ${e.w + 1} of 3: <b>${esc(e.steps[Math.min(2, e.w)])}</b>`, 'pz'); if (k === 'flash') { put(`Rule: <b>${esc(e.rule[0])}</b>`); put(`Win: <b>${esc(e.steps[0])}</b>`, 'pz'); }
  if (k === 'wk') { const i = e.at.findIndex(n => e.w < n); if (i >= 0) put(`<b>${esc(e.steps[i])}</b>`, 'pz'); put(`Game <b>${e.w + e.l + 1} of 10</b>`); }
  if (k === 'on') { put('Cards play <b>as printed</b>'); put(`Win: <b>${fmt(G.base)} MT</b> and more for the margin`, 'pz'); }
  if (k === 'tt') { const n = TTL().find(([x]) => x > ttW()); if (n) put(`${n[0]} wins: <b>${esc(prizeText(n[1]))}</b>`, 'pz'); put(`Win: <b>${Vault.double().on ? 'two tries' : 'a try'} at the Vault</b>`); }
  if (More[k]) More[k].strip(G, put);
  return `<div class="rst">${o.join('')}</div>`;
}
const cupRow = () => { const c = cupS(); return [c.ring && `<span class="rw tk"><img alt="" src="look/fx/ring.webp"><b>${c.ring} championship ring${c.ring > 1 ? 's' : ''}</b></span>`, c.six && `<span class="rw tk"><b>\u2605 Six-ring season${c.six > 1 ? `, ${c.six} times` : ''}</b></span>`, c.ct && `<span class="rw tk"><img alt="" src="look/fx/trophy.webp"><b>Clutch Time, all ten tiers</b></span>`, c.unl && `<span class="rw tk"><img alt="" src="look/fx/trophy.webp"><b>Unlimited Dark Matter${c.unl > 1 ? `, ${c.unl} seasons` : ''}</b></span>`].filter(Boolean).join(''); };
SUB.lim = 'play'; SUB.unl = 'play';
