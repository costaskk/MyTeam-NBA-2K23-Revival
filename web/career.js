'use strict';
// A career: a new club that starts on 9 September 2022, the day Season 1 began, and lives through the nine seasons of NBA 2K23 MyTEAM.
// On record: nine seasons of exactly 42 days, each from a Friday on, new packs every Tuesday and Friday, and the days most of the sets came out. A set without a day on record
// stands on the next free Friday or Tuesday of its season. Season 9 had no sets of its own that we know of: End Game and Invincible keep coming.
// S.career = { s: day of the career at the last change, r: the real day of that, pace: club days for one real day, seen: last season shown }. app.js turns that into the clock.
const Car = (() => {
  const LEN = 42, END = 378, on = () => !!S?.career, D = () => carD(), over = () => D() >= END, per = () => Math.floor(D() / LEN), season = (d = D()) => modn(Math.floor(d / LEN), 9) + 1, day = () => modn(D(), LEN) + 1, week = () => Math.floor(D() / 7);
  const date = d => new Date(2022, 8, 9 + d), ms = d => date(d).getTime(), say = (d, o = { day: 'numeric', month: 'long' }) => date(d).toLocaleDateString('en-GB', o), short = d => say(d, { weekday: 'short', day: 'numeric', month: 'short' });
  // Days after 9 September 2022. A list means the set came out in parts.
  const REL = {
    'Season 1': { 'Season 1 Vol. 1': 0, 'Season 1 Select': 0, Limitless: 0, Intensity: 7, Silencer: 14, 'Season 1 Vol. 2': 14, 'Season 1 Select 2': 14, Timeless: 21, Destroyer: 28, 'Season 1 Vol. 3': 28, 'Shades Of': [32, 39], Unstoppable: 35 },
    'Season 2': { 'S2: Eerie': 42, 'Season 2 Select': 42, Ferocious: 42, Nightmare: 46, Glitched: [53, 60, 67], 'New Frontier': 56, Pioneers: 56, 'Season 2 Select 2': 56, DREAMER: 63, 'Main Event': 70, 'World Showcase': 70, Transcendent: 77, 'Special Edition': 77 },
    'Season 3': { Fire: 84, 'Fire and Ice': 84, 'Season 3 Select': 84, Ice: 91, Zen: 98, 'Deck the Hall': 98, 'Season 3 Select 2': 98, 'Tis the Season': 105, Fireworks: 112, "New Year's Resolution": 112, 'Flash Forward': 119 },
    'Season 4': { 'Flight School': 126, 'Lunar New Year': 126, 'Season 4 Select': 126, Eclipse: 133, Cosmic: 140, 'Out of Orbit': 140, 'Season 4 Select 2': 140, Stellar: 147, 'Alternate Reality': 154, 'All-Star Showcase': 154, 'All-Star 2023': 161, 'All-Star Saturday 2023': 162 },
    'Season 5': { Radiant: 168, '16-Bit': 175, 'Highlight Reel': 182, 'Bracket Busters': 186, 'New Edition': 189, Phenoms: 193, 'Out Of Position': 196, 'High-Res': 203 },
    'Season 6': { 'Super-Sonic': 210, Hero: 210, Elemental: 217, 'Out Of Position 2': 224, Heroic: 228, Interdimensional: 231, Titans: 238, Generational: 245, Invincible: 249 },
    'Season 7': { 'En Fuego': 252, Rush: 256, 'Splash Zone': 259, Invincible: 263, Heatwave: 266, Glorious: 273, Encore: 280, 'End Game': 280, NEXT: 286, 'Pioneers of the Game': 252 },
    'Season 8': { 'End Game': [294, 301, 308, 315, 322, 329, 336, 343, 350], Invincible: [298, 305, 312, 319, 326, 333, 340, 347, 354], 'Season 8': 301 }
  }, PO = [221, 228];
  // The Super Packs that are on record, and the two base packs that grew the pool.
  const EXTRA = [[77, 'super:2'], [168, 'base:s2'], [236, 'super:playoffs'], [249, 'super:6'], [252, 'base:at'], [280, 'super:promo']];
  // Reward cards outside the season sets came with the season their number belongs to. All-Time players come up with the level of the seasons.
  const EDGE = [2361405, 2361642, 2361866, 2362197, 2362489, 2362827, 2362988], ATS = [[89, 0], [91, 42], [94, 84], [96, 126], [97, 168], [99, 252]];
  let relC; function rel() {
    if (relC) return relC; relC = {}; const by = {}; ALL.forEach(c => typeof c.s === 'number' ? (by[c.s] ||= []).push(c) : relC[c.id] = 0);
    const spread = (L, days) => L.slice().sort((a, b) => a.id < b.id ? -1 : 1).forEach((c, i) => relC[c.id] = days[Math.floor(i * days.length / L.length)]);
    for (const [s, L] of Object.entries(by)) {
      const [g, n] = SETN[s].split(' / '), se = +(/^Season (\d)/.exec(g) || [])[1], r = se && REL[g][n];
      if (r !== undefined) spread(L, [].concat(r)); else if (g === 'Playoffs') L.forEach(c => relC[c.id] = PO[s % 2]); else if (se) L.forEach(c => relC[c.id] = (se - 1) * LEN);
      else if (g.endsWith('Series 2')) L.forEach(c => relC[c.id] = 168); else if (g === 'All-Time') L.forEach(c => relC[c.id] = ATS.find(([o]) => c.o <= o)[1]);
      else L.forEach(c => { const n = +c.id.slice(1); relC[c.id] = g === 'Rewards' && n >= 2361000 ? EDGE.filter(e => n >= e).length * LEN : 0; });
    }
    for (const [id, r] of Object.entries(RewardCards)) if (r.season && BY[id]) relC[id] = Math.max(relC[id] || 0, (r.season - 1) * LEN); return relC;
  }
  const relDay = c => rel()[c.id] || 0, out = c => !on() || over() || relDay(c) <= D();
  let avC; const avail = () => { if (over()) return ALL; const d = D(); if (avC?.d !== d) { const R = rel(); avC = { d, L: ALL.filter(c => (R[c.id] || 0) <= d) }; } return avC.L; };
  // Why a reward card cannot be earned yet.
  const shut = id => { const c = BY[id]; if (!c || out(c)) return ''; return `Arrives in Season ${season(relDay(c))}, ${say(relDay(c))}`; };

  // ---------- what comes out when ----------
  // [{ d, L: [packs] }], every pack with the day of its first cards; a later part of a set says so.
  let tlC; const timeline = () => tlC || (tlC = (() => { const T = {}, put = (d, x) => (T[d] ||= []).push(x); everyPack().forEach(p => [...new Set(p.c.map(relDay))].sort((a, b) => a - b).forEach((d, i, A) => put(d, { p, part: A.length > 1 ? i + 1 : 0, of: A.length }))); EXTRA.forEach(([d, id]) => put(d, { p: anyPack(id), part: 0, of: 1 })); return Object.entries(T).map(([d, L]) => ({ d: +d, L: L.sort((a, b) => a.p.theme - b.p.theme) })).sort((a, b) => a.d - b.d); })());
  const next = (d = D()) => timeline().find(x => x.d > d), first = p => Math.min(...p.c.map(relDay)), latest = p => Math.max(...p.c.map(relDay).filter(d => d <= D()));
  // The season so far in one pack, for the Tuesdays without a new set.
  const superOf = s => { const c = everyPack().filter(p => p.se === s && !p.theme).flatMap(p => p.c).concat(s === 2 ? ALL.filter(c => SN(c) === 'Season 2 / Special Edition') : []).filter(out).sort((a, b) => b.o - a.o || sum(b) - sum(a)); return c.length > 2 ? { id: 'super:s' + s, n: `Season ${s} Super Pack`, se: s, sup: 1, theme: false, w: (Binder.look('Season ' + s) || ['#8f6bff', '#12083a']).slice(0, 2).concat('lightning'), c } : null; };

  // ---------- the shelf ----------
  // New sets stay two weeks, base packs until the next one takes over, Super Packs from Tuesday to Thursday, older seasons on weekends.
  function shelf() {
    const d = D(), ALLF = ['one', 'dlx', 'b10', 'b20'], L = [], live = new Set(), put = (p, end, tag, f, x = {}) => { if (!p || live.has(p.id)) return; live.add(p.id); L.push({ p, end: ms(end), tag, f, ...x }); }, age = p => d - latest(p), when = p => (a => a < 1 ? 'New today' : a < 7 ? `New since ${say(latest(p), { weekday: 'long' })}` : `Out since ${say(latest(p))}`)(age(p));
    const P = promos().slice().sort((a, b) => latest(b) - latest(a) || first(b) - first(a) || b.c[0].o - a.c[0].o), T = themes().slice().sort((a, b) => latest(b) - latest(a)), dw = nowD().getDay(), nth = timeline().filter(x => x.d > d && x.L.some(q => q.p.theme))[0];
    P.filter((p, i) => i < 2 || age(p) < 14).slice(0, 5).forEach((p, i) => put(p, Math.max(d + 1, latest(p) + (i < 2 && age(p) >= 7 ? Math.ceil((age(p) + 1) / 7) * 7 : 14)), when(p), ALLF, { fresh: age(p) < 2 }));
    T.slice(0, 3).forEach((p, i) => { if (i < 2 || age(p) < 14) put(p, nth ? nth.d : d + 7, i ? 'Base pack' : when(p) === 'New today' ? 'New base pack' : 'Base pack of the season', ['one', 'dlx', 'b10'], { fresh: age(p) < 2 }); });
    if (d >= 252) put(pk('base:at'), 378, 'Always here now', ['one', 'dlx', 'b10']); else if (d >= 168) put(pk('base:s2'), 252, 'Always here now', ['one', 'dlx', 'b10']);
    const tue = d - modn(d - 4, 7), real = EXTRA.filter(([x, id]) => id.startsWith('super') && x <= d && d < x + 7)[0];   // the last Tuesday
    if (real) put(pk(real[1]), real[0] + 7, 'Super Pack', ALLF, { flash: 1 }); else if (d - tue < 3 && !timeline().some(x => x.d === tue)) put(superOf(season()), tue + 3, 'Super Pack until Thursday', ALLF, { flash: 1 });
    if (d >= 236 && d < 240) [1, 2, 3, 4].forEach(s => put(superOf(s), 240, 'Super Pack sale, Seasons 1 to 4', ALLF, { flash: 1 }));
    if (dw === 5 || dw === 6 || !dw) put(pickBy(week() * 77 + 9, P.filter(p => p.se < season() && !live.has(p.id)), 1)[0], d + (dw ? 8 - dw : 1), 'Weekend throwback', ALLF, { flash: 1 });
    const vote = Comm.won(); if (vote) put(vote, d + 1, 'You voted for it', ALLF, { flash: 1 });
    const slot = Math.floor(nowD().getHours() / 6), fe = nowD(), q = pickBy(dayNo() * 4 + slot + 4242, P.filter(p => p.c.length > 4), 1)[0]; fe.setHours((slot + 1) * 6, 0, 0, 0); if (q) L.push({ p: q, end: fe.getTime(), tag: 'Flash option pack', f: ['opt'], flash: 1 });
    return L.concat(Fest.sale().filter(x => out(x.p.c[x.p.c.length - 1]) && !L.some(y => y.p.id === x.p.id && !y.flash)));
  }

  // ---------- two clubs on one PC ----------
  // The club that plays is the save the launcher always had. The other one waits in a file of its own, and nothing of it is lost.
  const kind = (s = S) => s?.career ? 'career' : 'main', park = async (s = S) => { if (s?.started) await api('club?k=' + kind(s), s); };
  async function swap(to) { clearTimeout(sv); sv = 0; S = to; await api('state', S); try { sessionStorage.removeItem(VIEW_KEY); } catch { } location.reload(); }
  const fresh0 = (pace = 1) => ({ ...fresh(), career: { s: 0, r: realDay(), pace, seen: -1 } });
  async function start(pace = 1) { if (S.pend) return toast('Finish or leave the open game first.', 1); try { await park(); await swap(fresh0(pace)); } catch (e) { toast('Could not start: ' + e.message, 1); } }
  async function turn(to) { if (S.pend) return toast('Finish or leave the open game first.', 1); try { await park(); const o = await api('club?k=' + to); if (o.empty && to === 'career') return A.newgame(); await swap(o.empty ? fresh() : o); } catch (e) { toast('Could not switch: ' + e.message, 1); } }

  // ---------- time ----------
  const PACE = [[1, 'As in real life', 'One day here is one day. A season lasts six weeks.'], [2, 'Double', 'Two club days a day. A season lasts three weeks.'], [3, 'Fast', 'Three club days a day. A season lasts two weeks.'], [7, 'A week a day', 'A new week every day. A season lasts six days.']];
  const setDay = d => { const c = S.career; c.s = d; c.r = realDay(); };
  // Runs with every look at the clock: the season the rewards count for is the one that is on.
  function tick() { if (!on()) return; const a = S.archive ||= { season: 1, xp: {}, won: {}, progress: {}, claimed: {} }; a.season = Math.min(9, season()); }
  async function jump(to) {
    if (Show.on || to <= D()) return; const from = D(), was = per(); tick0(); if (Math.floor(to / LEN) !== was) Lv.settle(1); setDay(to); tick0(); save(); const N = timeline().filter(x => x.d > from && x.d <= to).flatMap(x => x.L.map(q => ({ ...q, d: x.d })));
    if (per() !== was || !N.length) { if (per() !== was) await intro(); else toast(`It is ${say(D(), { weekday: 'long', day: 'numeric', month: 'long' })} now.`); } else await arrivals(N);
    go('career'); const t = Lv.said(); if (t) toast(t);
  }
  const stageOf = (h, a, b, ui, snd) => new Promise(r => { Show.on = true; Show.up(); Show.bg.style.setProperty('--a', a); Show.bg.style.setProperty('--b', b); Show.st.innerHTML = h; Show.ui.innerHTML = ui; const done = v => { Show.on = false; Show.down(); r(v); }; Show.leave = Show.click = null; Show.ui.querySelectorAll('button').forEach(e => e.onclick = () => done(e.dataset.k)); Show.ui.querySelector('button')?.focus(); Show.play(snd, { v: .8, len: 4 }); });
  const cal = d => `<div class="yr-leaf" aria-hidden="true"><small>${say(d, { month: 'long' })}</small><b>${date(d).getDate()}</b><span>${say(d, { weekday: 'long' })}</span></div>`;
  async function arrivals(N) {
    const P = N.slice(-4); wantArt(P.flatMap(q => q.p.c.slice(0, 1)));
    await stageOf(`<div class="yr-new">${cal(D())}<h1>${N.length > 1 ? 'New in the store' : `${esc(N[0].p.n)} ${/s$/.test(N[0].p.n) ? 'are' : 'is'} out`}</h1><div class="yr-packs">${P.map((q, i) => `<div style="--i:${i}">${wrapArt(q.p)}<b>${esc(q.p.n)}</b><span>${q.part > 1 ? `Part ${q.part} of ${q.of}` : short(q.d)}</span></div>`).join('')}</div></div>`, P[P.length - 1].p.w[0], P[P.length - 1].p.w[1], '<button class="go" data-pad="o">Continue</button>', 'level-up-overlay');
  }
  // The first look at a season: its launch picture, its first packs and what its last level holds.
  async function intro() {
    if (!on() || Show.on || !S.started) return; S.career.seen = per(); save(); const n = season(), k = Binder.look('Season ' + Math.min(8, n)) || ['#8f6bff', '#12083a'], T = timeline().filter(x => x.d >= per() * LEN && x.d <= per() * LEN + 4 && !over()).flatMap(x => x.L).slice(0, 4), top = Lv.reward(40), c = top.c && BY[top.c];
    await stageOf(`<div class="yr-se"><img class="yr-bg" alt="" src="${Real.shot('season' + n) || Real.shot('season8')}"><div class="yr-in"><small>${say(per() * LEN)} to ${say((per() + 1) * LEN - 1)}</small><h1>Season ${n}</h1><p>${NOTE[n - 1]}</p><div class="yr-packs sm">${T.map((q, i) => `<div style="--i:${i}">${wrapArt(q.p, 'sm')}<b>${esc(q.p.n)}</b></div>`).join('')}</div></div><aside>${c ? card(c, { a: 'nop' }).replace('<button', '<div').replace(/<\/button>$/, '</div>') : prizeIcon(top)}<b>Level 40</b><span>${esc(c ? `${c.o} ${c.n}` : top.n)}</span></aside></div>`, k[0], k[1], '<button class="go" data-pad="o">Begin the season</button>', 'game/new-season');
  }
  const NOTE = ['Everything starts here: the first volumes, Limitless Stephen Curry and Scottie Pippen at level 40.', 'Eerie nights, Glitched players and Devin Booker at the end of the road.', 'Fire against Ice, a holiday card a day and the first Galaxy Opal at level 40.', 'Lunar New Year, a trip through space and the All-Star weekend.', 'The first Dark Matter waits at level 40, and Series 2 joins the packs.', 'Heroes, Titans and sixteen Playoffs teams that grow with you.', 'Summer packs and the first Invincible players.', 'End Game: the best cards of the year come out week by week.', 'One last ride. Every level brings badges, tokens and an End Game player of your choice.'];

  // ---------- the page ----------
  const dot = (x, d, s0) => `<button class="yr-dot ${x.d <= d ? 'on' : ''} ${x.d === d ? 'now' : ''}" style="--x:${(x.d - s0) / LEN * 100}%;--c:${x.L[0].p.w[0]}" data-a="crday" data-k="${x.d}" aria-label="${esc(short(x.d))}: ${esc(x.L.map(q => q.p.n).join(', '))}" title="${esc(short(x.d))}: ${esc(x.L.map(q => q.p.n).join(', '))}"></button>`;
  let open = 0;
  const row = x => { const d = D(), o = x.d <= d || over(); return `<li class="${o ? 'out' : ''} ${x.d === d ? 'now' : ''}"><time>${short(x.d)}</time><div>${x.L.map(q => `<button data-a="${o ? 'pkset' : 'crpeek'}" data-k="${esc(q.p.id)}">${wrapArt(q.p, 'xs')}<span><b>${esc(q.p.n)}</b>${q.part ? `Part ${q.part} of ${q.of}` : `${q.p.c.length} cards`}</span></button>`).join('')}</div><em>${o ? 'Out' : `in ${x.d - d} day${x.d - d > 1 ? 's' : ''}`}</em></li>`; };
  function page() {
    const d = D(), n = season(), s0 = per() * LEN, nx = next(), N = Array.from({ length: 9 }, (_, i) => i + 1), sel = open || n, a0 = (sel - 1) * LEN, T = timeline().filter(x => x.d >= a0 && x.d < a0 + LEN), se = Lv.season(), look = Binder.look('Season ' + Math.min(8, n)) || ['#8f6bff', '#12083a'];
    return `<section class="yr-hero" style="--a:${look[0]};--b:${look[1]}"><img alt="" src="${Real.shot('season' + n) || Real.shot('season8')}"><div class="yr-h">${cal(d)}<div><h1>Season ${n}${over() ? ', again' : ''}</h1><p>Day ${day()} of ${LEN}. ${over() ? 'Every card of the year is out.' : `Season level ${se.l} of ${Lv.MAX}.`} ${clock(nextMonth(), 'Season ends in')}</p></div></div>
      <div class="yr-line"><i style="width:${day() / LEN * 100}%"></i>${over() ? '' : timeline().filter(x => x.d >= s0 && x.d < s0 + LEN).map(x => dot(x, d, s0)).join('')}</div>
      <div class="row yr-go">${nx && !over() ? `<button class="go big" data-a="crjump" data-k="${nx.d}">Go to the next release<small>${esc(nx.L[0].p.n)}, ${short(nx.d)}</small></button>` : ''}<button data-a="crjump" data-k="${d + 1}">Next day</button><button data-a="crjump" data-k="${d + 7}">A week on</button><button data-a="crjump" data-k="${s0 + LEN}">Go to Season ${modn(per() + 1, 9) + 1}</button></div></section>
    <div class="yr-g"><section class="box"><h2>How fast time goes</h2><p>Days pass on their own, also while the app is closed. Change this whenever you like.</p><div class="yr-pace" role="radiogroup" aria-label="Pace">${PACE.map(([p, t, x]) => `<button role="radio" aria-checked="${(S.career.pace || 1) === p}" data-a="crpace" data-k="${p}"><b>${t}</b><span>${x}</span></button>`).join('')}</div></section>
    <section class="box"><h2>Release calendar</h2><div class="seg" role="tablist" aria-label="Season">${N.map(i => `<button role="tab" aria-selected="${i === sel}" data-a="crsea" data-k="${i}" aria-label="Season ${i}">${i}</button>`).join('')}</div><p>${say(a0)} to ${say(a0 + LEN - 1)}.${sel > 8 ? ' No new sets are known of Season 9, so the last End Game and Invincible players come out here.' : ''}</p><ol class="yr-t">${T.map(row).join('')}</ol></section></div>
    <section class="box yr-other"><div><h2>Your other club</h2><p>${esc('This career is kept on this PC. Your first club waits exactly as you left it, and only that one is kept in the online profile.')}</p></div><div class="row"><button data-a="crturn" data-k="main">Switch to the other club</button><button data-a="newgame">Start a new career</button></div></section>`;
  }
  const off = () => `<section class="yr-hero off"><img alt="" src="${Real.shot('season1')}"><div class="yr-h">${cal(0)}<div><h1>Start from Season 1</h1><p>A new club on 9 September 2022, when all of it began. Packs, reward cards and events arrive on the days they did, season after season. Your club of today stays as it is.</p></div></div><div class="row yr-go"><button class="go big" data-a="newgame">Start a new career</button><button data-a="crturn" data-k="career">Continue a career</button></div></section>
    <div class="yr-nine">${NOTE.map((t, i) => `<article style="--a:${(Binder.look('Season ' + Math.min(8, i + 1)) || ['#8f6bff'])[0]}"><img loading="lazy" alt="" src="${Real.shot('season' + (i + 1)) || Real.shot('season8')}"><div><small>${say(i * LEN)} to ${say(i * LEN + LEN - 1)}</small><b>Season ${i + 1}</b><p>${t}</p></div></article>`).join('')}</div>`;
  V.career = () => window.MTWeb ? '<section class="box"><h2>Careers are played on the PC</h2><p>Open MyTEAM Revival on your PC to start one. This page shows the club of your online profile.</p></section>' : on() ? page() : off();
  Object.assign(A, {
    newgame: async () => {
      if (window.MTWeb) return; const had = on() || !(await api('club?k=career').catch(() => ({ empty: true }))).empty; let pace = 1;
      modal(`<section class="yr-dlg"><h2>Start a new career?</h2><p>You begin with nothing but a starter, on the first day of Season 1. ${S.started && !on() ? 'Your club of today is kept, and you can switch back at any time.' : ''}</p>${had ? '<p class="bad">The career you have now ends and makes room for this one. A copy of it stays in the save folder.</p>' : ''}<h3>How fast should time go?</h3><div class="yr-pace" role="radiogroup" aria-label="Pace">${PACE.map(([p, t, x], i) => `<button role="radio" aria-checked="${!i}" data-k="${p}"><b>${t}</b><span>${x}</span></button>`).join('')}</div><p class="dim">You can also jump to the next release or the next season with a button, whichever you choose.</p><div class="row mt"><button class="go big" data-a="crstart">Start Season 1</button><button data-a="close">Not now</button></div></section>`);
      document.querySelectorAll('#modal .yr-pace button').forEach(b => b.onclick = () => { pace = +b.dataset.k; document.querySelectorAll('#modal .yr-pace button').forEach(x => x.setAttribute('aria-checked', x === b)); Snd.play('option-pack-select-card', { v: .5 }); }); A.crstart = () => start(pace);
    },
    crturn: e => turn(e.dataset.k), crsea: e => { open = +e.dataset.k; softGo('career'); }, crday: e => { const x = timeline().find(q => q.d === +e.dataset.k); if (x) A[x.d <= D() ? 'pkset' : 'crpeek']({ dataset: { k: x.L[0].p.id } }); },
    crpace: e => { const d = D(); S.career.pace = +e.dataset.k; setDay(d); save(); softGo('career'); toast('Saved. It counts from midnight on.'); },
    crjump: e => {
      const to = +e.dataset.k, w = Lv.due().length + claimable().length + Life.count(), out0 = Math.floor(to / LEN) > per(); if (S.pend) return toast('Finish or leave the open game first.', 1); if (to - D() < 2 && !out0) return jump(to);
      modal(`<h2>${out0 ? `Leave Season ${season()} behind?` : `Go to ${say(to)}?`}</h2><p>${to - D()} days pass at once. ${out0 ? `Its levels and season agendas close${w ? '. Level rewards you have reached are paid out first' : ''}. ` : ''}Daily and weekly agendas in between are skipped, packs that leave the store in that time come back later.</p><div class="row mt"><button class="go" data-a="crgo">Go</button><button data-a="close">Stay</button></div>`); A.crgo = () => { $('#modal').hidden = true; jump(to); };
    },
    // A pack that is not out yet: what is known about it.
    crpeek: e => { const p = anyPack(e.dataset.k), d = Math.min(...p.c.map(relDay)); if (!p) return; modal(`<div class="yr-peek" style="--a:${p.w[0]};--b:${p.w[1]}">${wrapArt(p)}<div><small>${short(EXTRA.find(x => x[1] === p.id)?.[0] ?? d)}</small><h2>${esc(p.n)}</h2><p>Season ${p.se}. ${p.c.length} cards, the best one ${p.c[0].o} overall: ${esc(p.c[0].n)}.</p><div class="row mt"><button class="go" data-a="close">Close</button></div></div></div>`); }
  });
  // The day of the career stands in the bar on every page.
  const chip = () => on() ? `<button class="yr-chip" data-a="go" data-k="career" title="Career: ${esc(say(D(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}"><b>S${season()}</b><span>${short(D())}<small>Day ${day()} of ${LEN}</small></span></button>` : '';
  const hudWas = hud; hud = (...a) => { const r = hudWas(...a), w = on() && S.started && $('#top .wal'); if (w && !$('#top .yr-chip')) w.insertAdjacentHTML('beforebegin', chip()); return r; };
  // The first visit of a season opens with its picture.
  // Home: what comes next, with the button to go there.
  const strip = () => { if (!on() || over()) return ''; const n = next(), q = n?.L[n.L.length - 1]; return n ? `<section class="yr-strip" style="--a:${q.p.w[0]};--b:${q.p.w[1]}">${wrapArt(q.p, 'xs')}<div><small>${short(n.d)}, in ${n.d - D()} day${n.d - D() > 1 ? 's' : ''}</small><b>${esc(n.L.map(x => x.p.n).slice(0, 3).join(', '))}</b></div><button data-a="crjump" data-k="${n.d}">Go there now</button><button data-a="go" data-k="career">Calendar</button></section>` : ''; };
  A.bgcareer = () => A.newgame();
  const greet = () => { if (on() && S.started && !S.pend && (!S.begin || S.begin.step === undefined || S.begin.done || S.begin.step > 2) && S.career.seen !== per() && !Show.on && $('#modal').hidden) intro().then(() => go(view)); };
  const homeWas = After.home; After.home = (...a) => { homeWas?.(...a); setTimeout(greet, 250); };
  return { on, D, over, per, season, day, week, date, ms, say, short, relDay, out, avail, shut, timeline, next, shelf, superOf, tick, jump, intro, start, turn, fresh0, setDay, LEN, END, EXTRA, chip, strip, NOTE };
})();
