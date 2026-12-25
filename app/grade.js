'use strict';
// The MyTEAM Authentic Card Grading Service of NBA 2K23: cards go in for MT and come back in a box, sealed in green sleeves; the grade is scratched free (see unbox.js).
// On record: orders of 1, 3 or 10 cards (10% and 15% off, and quicker per card), better cards cost more and take longer, any card but Free Agents, reward cards too,
// the seven grades, the MT bonus by grade and tier, and that a grade is final. One card of 70 cost 150 MT and took half an hour.
// The words Good for a 7.0 and Excellent for an 8.0 are on film. Nobody published the rest: the other words, prices and times, the chances and which effect goes with which grade are ours.
const Grade = (() => {
  const GR = [7, 8, 9, 9.25, 9.5, 9.75, 10], ODDS = [20, 24, 24, 13, 9, 6, 4], NAME = { 7: 'Good', 8: 'Excellent', 9: 'Mint', 9.25: 'Mint Plus', 9.5: 'Gem Mint', 9.75: 'Flawless', 10: 'Perfect' }, COL = { 7: '#b8c2d6', 8: '#7fd0ff', 9: '#6fe08a', 9.25: '#ffd24a', 9.5: '#ffb02e', 9.75: '#ff7ad0', 10: '#ffffff' };
  const BONUS = { gold: [.001, .002, .003, .004, .006, .008, .01], emerald: [.002, .003, .004, .005, .007, .009, .02], sapphire: [.003, .004, .005, .007, .008, .02, .03], ruby: [.004, .005, .007, .008, .02, .03, .04], amethyst: [.006, .008, .009, .02, .03, .04, .05], diamond: [.008, .009, .03, .04, .06, .07, .08], pink: [.01, .02, .04, .06, .07, .08, .09], opal: [.02, .04, .06, .07, .08, .09, .1], dark: [.03, .05, .07, .08, .09, .1, .13] };
  // [overall, MT, minutes], in between it goes up evenly.
  const PRICE = [[70, 150, 30], [75, 300, 35], [80, 500, 45], [84, 800, 60], [87, 1200, 75], [90, 2000, 85], [92, 3500, 95], [95, 5000, 110], [97, 8000, 130], [99, 12000, 160]], GAME = 20, MINUTE = 6e4;
  const scale = (o, k) => { const i = PRICE.findIndex(p => p[0] >= o); if (i < 1) return PRICE[i < 0 ? PRICE.length - 1 : 0][k]; const a = PRICE[i - 1], b = PRICE[i]; return a[k] + (b[k] - a[k]) * (o - a[0]) / (b[0] - a[0]); };
  const fee = c => Math.round(scale(c.o, 1) / 10) * 10, OFF = { 1: 1, 3: .9, 10: .85 }, SLOW = { 1: 1, 3: 1.3, 10: 1.8 };
  const of = id => S.own[id] > 0 && S.grade?.[id] || 0, bonusFor = (c, g) => { const L = BONUS[c.g]; return g && L ? L[GR.indexOf(g)] : 0; }, bonusOf = c => bonusFor(c, of(c.id)), bonus = L => L.reduce((a, c) => a + bonusOf(c), 0), pct = v => (v * 100).toFixed(v < .01 ? 1 : 0).replace(/\.0$/, '') + '%';
  // Orders: { ids, at, end }. Up to v1.11 they counted games ("left").
  const Q = () => { const L = S.gradeq || []; for (const o of L) if (o.end === undefined) { o.at = Date.now(); o.end = o.at + Math.max(0, o.left || 0) * GAME * MINUTE; delete o.left; } return L; };
  const sent = id => Q().some(o => o.ids.includes(id)), ready = () => Q().filter(o => o.end <= Date.now()), can = c => !isFA(c) && c.g !== 'fa' && !of(c.id) && !sent(c.id) && S.own[c.id] > 0;
  let size = 1, sel = [], show = 24; const cost = L => Math.round(L.reduce((a, i) => a + fee(BY[i]), 0) * (OFF[L.length] || 1) / 10) * 10, time = L => Math.round(Math.max(0, ...L.map(i => scale(BY[i].o, 2))) * (SLOW[L.length] || 1) / 5) * 5;
  const span = m => m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`;
  // Every finished game takes some of the wait off. Returns what to say.
  function played() { let n = 0; Q().forEach(o => { if (o.end > Date.now()) o.end -= GAME * MINUTE; if (o.end <= Date.now() && !o.told) { o.told = 1; n += o.ids.length; } }); return n ? ` ${n} graded card${n > 1 ? 's are' : ' is'} back.` : ''; }
  const roll = () => { let x = Math.random() * 100, i = 0; while (i < ODDS.length - 1 && (x -= ODDS[i]) >= 0) i++; return GR[i]; };

  // ---------- the look: logo, sleeve, order boxes. With the game installed its own pictures lie on top ----------
  const leaf = [...Array(7)].map((_, i) => { const a = (200 - i * 24) * Math.PI / 180, x = 100 + Math.cos(a) * 82, y = 88 - Math.sin(a) * 82, r = -(200 - i * 24) + 90; return `<path d="M0 0C-11-7-13-19-4-27 7-19 8-7 0 0Z" transform="translate(${x.toFixed(1)} ${(y + 8).toFixed(1)}) rotate(${(r - 26).toFixed(0)})"/><path d="M0 0C-10-6-12-16-4-23 6-16 7-6 0 0Z" transform="translate(${(x + 4).toFixed(1)} ${(y + 10).toFixed(1)}) rotate(${(r + 42).toFixed(0)})"/>`; }).join('');
  const logo = (cls = '') => `<span class="gl ${cls}" data-pics><svg viewBox="0 0 200 200" aria-hidden="true"><g fill="#6abf4b" stroke="#fff" stroke-width="2.4"><g>${leaf}</g><g transform="matrix(-1 0 0 1 200 0)">${leaf}</g></g><circle cx="100" cy="86" r="61" fill="#23085a" stroke="#fff" stroke-width="4"/><path d="M100 42 143 55v62l-43 13-43-13V55Z" fill="#6abf4b"/><text x="100" y="105" text-anchor="middle" font-size="50">MT</text><path d="M8 146 34 142V170L6 178 18 162ZM192 146 166 142V170L194 178 182 162Z" fill="#fff" stroke="#6abf4b" stroke-width="3"/><path d="M26 134H174V166H26Z" fill="#fff" stroke="#6abf4b" stroke-width="3.5"/><text class="r" x="100" y="157" text-anchor="middle" font-size="22" textLength="132">AUTHENTIC</text></svg><img data-2k="gooeymyteam/logo_myteam_authentic" alt=""></span>`;
  const sleeve = (cls = '') => `<span class="gv ${cls}" data-pics><i class="gv-f"></i><i class="gv-b"></i><i class="gv-h"></i>${logo()}<i class="gv-s"></i><i class="gv-c"></i><img class="gv-g" data-2k="gooeymyteam/t_myteam_card_grading_card_sleeve" alt=""></span>`;
  const box = n => `<span class="gb n${n}" aria-hidden="true"><i class="t"></i><i class="s"></i>${Unbox.face(n)}</span>`;
  const slab = (c, g, o = {}) => card(c, { a: 'view', ...o, mk: Mark.letters(Mark.at(c.id)) + g });

  // ---------- an order comes back ----------
  // What the grade sets off: fire for a 9, lightning from 9.25, fireworks for the 10.
  function blaze(e, g) {
    const w = document.createElement('div'), kind = g === 10 ? 'works' : g > 9 ? 'bolt' : g === 9 ? 'flame' : 'plain'; w.className = `gx ${kind}`; w.style.setProperty('--g', COL[g]); w.innerHTML = '<i class="wave"></i><i class="flare"></i>' + (kind === 'flame' ? [1, 2, 1, 2, 1].map((n, i) => `<i class="fl" style="--i:${i};background-image:url(look/fx/flame${n}.webp)"></i>`).join('') : kind === 'bolt' ? [0, 1, 2, 3].map(i => `<i class="lt" style="--i:${i}"></i>`).join('') : kind === 'works' ? [0, 1, 2, 3, 4, 5].map(i => `<i class="fw" style="--i:${i}"></i>`).join('') : ''); e.prepend(w); setTimeout(() => w.remove(), 2600);
    const r = (e.querySelector('.card') || e).getBoundingClientRect(), X = r.left + r.width / 2, Y = r.top + r.height / 2; Show.flash(COL[g]); Fx.burst(X, r.top + r.height * .06, [COL[g], '#ffffff', '#ff5fd0'], g > 9 ? 120 : 60, { v: g > 9 ? 900 : 560, k: 1, s: 10 });
    if (kind === 'flame') for (let i = 0; i < 6; i++) setTimeout(() => Fx.burst(X, r.bottom, ['#ffb02e', '#ff6a1f', '#fff0a0'], 26, { up: 1, w: .9, v: 900, sx: r.width, g: -160, s: 8 }), i * 150);
    if (kind === 'bolt') for (let i = 0; i < 4; i++) setTimeout(() => Fx.burst(X + (i % 2 ? 1 : -1) * r.width * .6, r.top + r.height * Math.random(), ['#7fdaff', '#ffffff', '#b8f0ff'], 34, { v: 760, s: 6, l: .8 }), i * 170);
    if (kind === 'works') [[-.62, .1], [.62, .06], [-.7, .9], [.7, .86], [0, -.06], [-.5, .5], [.5, .46]].forEach(([a, b], i) => setTimeout(() => Fx.burst(X + a * r.width * 1.2, r.top + b * r.height, ['#ffd24a', '#fff3b8', '#ffffff', '#ff9ad8'], 95, { v: 720, s: 8, l: 1.7, g: 300 }), i * 210));
  }
  async function open() {
    const o = ready()[0]; if (!o || Show.on) return; Show.on = true; let more;
    try {
      Show.up(); Show.rearm = null; Show.theme({ w: ['#58c747', '#140a38'] }); Show.el.classList.add('grading'); const L = o.ids.map(i => BY[i]).filter(c => c && S.own[c.id] && !of(c.id)), res = L.map(() => roll()), was = L.map(c => Mark.at(c.id));
      // The grades are saved before the box opens.
      S.gradeq = Q().filter(x => x !== o); S.grade = S.grade || {}; L.forEach((c, i) => { S.grade[c.id] = res[i]; if (res[i] === 10) { num('tens'); if (Mark.first(c.id)) num('minted'); } }); if (L.length) num('graded', L.length); save(); wantArt(L);
      if (L.length) more = await Unbox.run(L, res, was, { blaze, first: Mark.first, next: ready().length > 0 });
    } finally { Show.on = false; Show.el?.classList.remove('grading'); Show.down(); hud(); go(view); } if (more) setTimeout(open, 60);
  }

  // ---------- the page ----------
  SUB.grade = 'sets';
  const best = () => owned().filter(can).sort((a, b) => S.line.includes(b.id) - S.line.includes(a.id) || better(a, b));
  const orders = () => { const L = Q().slice().sort((a, b) => a.end - b.end); return L.length ? `<section class="gr-w"><h2>At the service</h2><div>${L.map(o => { const k = o.end <= Date.now(), p = Math.min(100, (Date.now() - o.at) / Math.max(1, o.end - o.at) * 100); return `<article class="${k ? 'due' : ''}">${box(o.ids.length)}<div><b>${o.ids.length > 1 ? `${o.ids.length} cards` : esc(BY[o.ids[0]]?.n || 'Card')}</b><span class="gr-m">${o.ids.slice(0, 10).map(i => mini(BY[i])).join('')}</span>${k ? `<button class="go" data-a="gropen">Open the box</button>` : `${clock(o.end, 'Back in')}<div class="bar"><i style="width:${p.toFixed(0)}%"></i></div>`}</div></article>`; }).join('')}</div></section>` : ''; };
  V.grade = () => {
    Unbox.wantBox();
    const L = best(), G = owned().filter(c => of(c.id)).sort((a, b) => of(b.id) - of(a.id) || better(a, b)), R = ready().reduce((n, o) => n + o.ids.length, 0), five = mine(13), b = bonus(five), tens = G.filter(c => of(c.id) === 10).length; sel = sel.filter(i => can(BY[i])).slice(0, size);
    const full = sel.length === size, price = cost(sel);
    return `${CP()}<section class="mhero grade"><div>${logo('big')}<div class="gr-ti"><small>MyTEAM Authentic</small><h1 class="mword">Card grading service</h1></div><p>Send cards in. They come back in a box, each in a slab with a grade from 7 to 10, and for good: a card is graded once. Graded cards in your lineup raise the MT of every game, and some lineups ask for them.</p><div class="row">${R ? `<button class="go" data-a="gropen">Open the box${ready().length > 1 ? 'es' : ''}, ${R} card${R > 1 ? 's' : ''}</button>` : ''}</div><p class="mfacts">${b ? `<b>+${pct(b)} MT</b> from your lineup now.` : 'No graded card in your lineup yet.'}${G.length ? ` <b>${fmt(G.length)}</b> in slabs${tens ? `, <b>${tens}</b> with a 10` : ''}.` : ''}</p></div><div class="fan">${G.slice(0, 3).map(c => card(c)).join('') || five.slice(0, 3).map((c, i) => slab(c, [9.5, 10, 9][i], { a: 'nop' })).join('')}</div></section>${orders()}
    <section class="gr-n"><h2>New order</h2><div class="gr-x" role="radiogroup" aria-label="Order size">${[[1, 'One card', ''], [3, 'Three cards', '10% off'], [10, 'Ten cards', '15% off']].map(([n, t, d]) => `<button role="radio" aria-checked="${size === n}" data-a="grsize" data-k="${n}">${box(n)}<span><b>${t}</b>${d || 'Full price'}${n > 1 ? ', quicker per card' : ''}</span></button>`).join('')}</div>
    <div class="gr-b"><div class="gr-tr n${size}">${Array.from({ length: size }, (_, i) => sel[i] ? card(BY[sel[i]], { a: 'grpick' }) : '<i></i>').join('')}</div><div class="gr-p2"><p>${sel.length} of ${size} chosen</p><dl><div><dt>Price</dt><dd>${fmt(price)} MT</dd></div><div><dt>Back in</dt><dd>${sel.length ? span(time(sel)) : '–'}</dd></div></dl><p class="dim">Every finished game takes ${GAME} minutes off, and you can play with the cards meanwhile.</p><div class="row"><button data-a="grfill">Choose the best for me</button><button class="go" data-a="grsend" ${full && S.mt >= price ? '' : 'disabled'}>${full && S.mt < price ? 'Not enough MT' : `Send for ${fmt(price)} MT`}</button></div></div></div>
    ${L.length ? `<div class="cards mt gr-pick">${L.slice(0, show).map(c => `<div class="gr-p ${sel.includes(c.id) ? 'on' : ''}">${card(c, { sm: 1, a: 'grpick' })}<small>${fmt(fee(c))} MT, ${span(Math.round(scale(c.o, 2) / 5) * 5)}</small></div>`).join('')}</div>${L.length > show ? '<button class="mt" data-a="grmore">Show more cards</button>' : ''}` : '<p>All your cards are graded.</p>'}</section>
    ${G.length ? `<h2 class="mt">Your slabs<span class="dim"> ${G.length}</span></h2><div class="cards gr-g mt">${G.slice(0, 60).map(c => `<div style="--g:${COL[of(c.id)]}">${card(c)}<small><b>${NAME[of(c.id)]}</b>${bonusOf(c) ? `+${pct(bonusOf(c))} MT` : 'No bonus'}</small></div>`).join('')}</div>` : ''}
    <h2 class="mt">Grades</h2><div class="gr-t">${GR.map((g, i) => `<div style="--g:${COL[g]}"><strong>${Unbox.word(g)}</strong><b>${NAME[g]}</b><span>${ODDS[i]}% of cards</span><span>Gold +${pct(BONUS.gold[i])}, Dark Matter +${pct(BONUS.dark[i])} MT</span></div>`).join('')}</div><p>The grades and the bonus per tier are the ones players recorded in NBA 2K23, and so are the words for 7.0 and 8.0. The chances were never published, so they are Revival settings, as are the other words and most prices and times.</p>`;
  };
  // The page turns over when an order comes back while it is open.
  setInterval(() => { if (view === 'grade' && $('#modal').hidden && ready().some(o => !o.seen)) { ready().forEach(o => { o.seen = 1; }); softGo('grade'); } }, 1500);
  const bump = f => { if (calm()) return f(); const L = [...document.querySelectorAll('.gr-tr .card')], B = document.querySelector('.gr-x [aria-checked=true] .gb'); if (!L.length || !B) return f(); const [X, Y] = mid2(B); L.forEach((e, i) => { const [x, y] = mid2(e); e.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${(X - x) * .5}px,${(Y - y) * .5 - 70}px) scale(.7) rotate(${i % 2 ? 8 : -8}deg)`, opacity: 1, offset: .55 }, { transform: `translate(${X - x}px,${Y - y}px) scale(.12)`, opacity: .2 }], { duration: 560, delay: i * 45, easing: 'cubic-bezier(.4,.1,.3,1)', fill: 'both' }); }); setTimeout(() => B.animate([{ transform: 'none' }, { transform: 'scale(1.13)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' }), 480 + L.length * 45); setTimeout(f, 820 + L.length * 45); };
  let sending = 0;
  Object.assign(A, {
    gropen: () => open(), grsize: e => { size = +e.dataset.k; sel = sel.slice(0, size); again(); }, grmore: () => { show += 48; again(); },
    grpick: e => { const id = e.dataset.id; sel = sel.includes(id) ? sel.filter(i => i !== id) : [...sel, id].slice(-size); Snd.play('option-pack-select-card', { v: .5 }); again(); },
    grone: e => { size = 1; sel = [e.dataset.id]; A.close(); go('grade'); setTimeout(() => $('.gr-n')?.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }), 80); },
    grfill: () => { sel = []; for (const c of best()) if (sel.length < size && cost([...sel, c.id]) <= S.mt) sel.push(c.id); if (sel.length < size) toast('Not enough MT for a full order of your best cards.', 1); again(); },
    grsend: () => { const c = cost(sel); if (sending || sel.length !== size || S.mt < c || !sel.every(i => can(BY[i]))) return; sending = 1; const m = time(sel), at = Date.now(); S.mt -= c; S.gradeq = [...Q(), { ids: sel, at, end: at + m * MINUTE }]; sel = []; save(); hud(); Snd.play('sell-card', { v: .5 }); bump(() => { sending = 0; toast(`Order sent. Back in ${span(m)}, sooner if you play.`); if (view === 'grade') again(); }); }
  });
  return { of, bonus, bonusOf, bonusFor, pct, played, ready, can, sent, open, cost, time, fee, roll, slab, logo, sleeve, NAME, COL, BONUS, GR, ODDS, GAME };
})();
