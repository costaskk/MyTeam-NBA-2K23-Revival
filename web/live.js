'use strict';
// Domination tiers, timed events, agendas, season track and everything tokens buy. Uses the helpers in app.js.

// ---------- Domination: every opponent is a full squad of real cards ----------
const TIERS = [["'23 NBA", 'Current stars on their \'23 NBA cards', c => SN(c).startsWith("'23 NBA")], ['All-Time', 'The franchise greats', c => SN(c).startsWith('All-Time')], ['Franchise Best', 'The strongest card of every player the team ever had', () => true]];
const squadC = {}, squad = (t, k) => squadC[t + '/' + k] || (squadC[t + '/' + k] = { name: TEAMS[t] + (k ? ', ' + TIERS[k][0] : ''), logo: t, cards: bestFive(ALL.filter(c => c.t === t && TIERS[k][2](c)), 13) });
const domKey = (t, k) => k * 100 + t, domWon = k => TEAMS.filter((_, t) => S.dom[domKey(t, k)]).length, domStars = () => Object.values(S.dom).reduce((a, b) => a + b, 0);
const tierOpen = (t, k) => !k || !!S.dom[domKey(t, k - 1)];
// Opponents always bring 13 players, so nobody from the default roster is left on their bench.
function full13(cards) { const L = cards.filter((c,i,a)=>a.findIndex(x=>x.n===c.n)===i).slice(0,13), o = L.length?Math.min(...L.map(c => c.o)):75; if (L.length >= 13) return L; const pool = ALL.filter(c => c.o <= o && c.o >= o - 4); while (L.length < 13 && pool.length) { const c = pool.splice(rnd(pool.length), 1)[0]; if (!L.some(x => x.n === c.n)) L.push(c); }
  if(L.length<13) for(const c of ALL.slice().sort((a,b)=>Math.abs(a.o-o)-Math.abs(b.o-o))) {
    if(!L.some(x=>x.n===c.n))L.push(c);
    if(L.length===13)break;
  }
  return L;
}

// ---------- time ----------
const DAY = 864e5, HOUR = 36e5, mid = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const nextDay = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime(); };
const nextWeek = () => { const d = new Date(mid()); d.setDate(d.getDate() + 7 - (d.getDay() + 6) % 7); return d.getTime(); };
const monthKey = () => today().slice(0, 7), nextMonth = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime(); };
const left = t => { const s = Math.max(0, Math.floor((t - Date.now()) / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m ${s % 60}s`; };
const clock = (t, w = 'Ends in') => `<span class="clk" data-end="${t}" data-w="${w}">${w} ${left(t)}</span>`;
setInterval(() => { let over = false; document.querySelectorAll('.clk').forEach(e => { if (+e.dataset.end <= Date.now()) over = true; e.textContent = `${e.dataset.w} ${left(+e.dataset.end)}`; }); if (over && $('#modal').hidden && ['events', 'agenda', 'tokens', 'home', 'fest'].includes(view)) { const y = Shell.y(); go(view); Shell.to(y); } }, 1000);
const pickBy = (seed, L, n) => { const a = L.slice(), r = []; let s = seed >>> 0; while (r.length < n && a.length) { s = (Math.imul(s ^ s >>> 15, 2246822519) + 2654435769) >>> 0; r.push(a.splice(s % a.length, 1)[0]); } return r; };
const dayNo = () => Math.round((mid() - new Date(2026, 0, 1).getTime()) / DAY), weekNo = () => Math.floor(Date.parse(week()) / 6048e5);

// ---------- progress: lifetime counters, and what they were when the day, week or season began ----------
function tick0() {
  S.n = S.n || {}; S.per = S.per || {}; S.evt = S.evt || {}; S.got = S.got || {}; S.up = S.up || {}; S.boost = S.boost || {};
  const roll = (k, id) => { if (!S.per[k] || S.per[k].id !== id) { S.per[k] = { id, base: Object.assign({}, S.n), got: {} }; return true; } };
  const a = roll('d', today()), b = roll('w', week()), c = roll('s', monthKey()); if (c) S.per.s.xp = 0;
  if (a) { const y = new Date(); y.setDate(y.getDate() - 1); S.log = S.log && S.log.last === y.toLocaleDateString('sv') ? { last: today(), n: S.log.n + 1 } : { last: today(), n: 1 }; S.log.got = false; }
  if (typeof Fest === 'object') Fest.tick();
  const pins = S.track?.length || 0;
  if (pins) S.track = S.track.filter(t => t.kind !== 'agenda' ||
    (S.per[t.period]?.id === t.season && !S.per[t.period].got[t.id]));
  if (a || b || c || pins !== (S.track?.length || 0)) save();
}
const num = (k, n = 1) => { S.n = S.n || {}; S.n[k] = (S.n[k] || 0) + n; };
const since = (p, k) => (S.n[k] || 0) - (S.per[p].base[k] || 0);

// [id, text, counter, target, MT, tokens, season XP, where to go]
const DAILY = [['dp1', 'Play 2 games', 'play', 2, 800, 4, 100, 'play'], ['dw1', 'Win a game', 'win', 1, 800, 4, 100, 'play'], ['dw2', 'Win 3 games', 'win', 3, 1800, 8, 200, 'play'], ['dd1', 'Win a Domination game', 'dom', 1, 1200, 6, 150, 'play'], ['dt1', 'Win a Triple Threat game', 'tt', 1, 900, 5, 100, 'play'], ['dc1', 'Win a Clutch Time game', 'ct', 1, 900, 5, 100, 'play'], ['db1', 'Win by 15 or more', 'by15', 1, 1200, 6, 150, 'play'], ['ds1', 'Score 80 points across your games', 'pts', 80, 1000, 5, 120, 'play'], ['dr1', 'Collect 20 rebounds', 'reb', 20, 900, 5, 100, 'play'], ['da1', 'Dish out 15 assists', 'ast', 15, 900, 5, 100, 'play'], ['dtp1', 'Make 8 three-pointers', 'tp', 8, 1000, 5, 120, 'play'], ['dp25', 'Score 25 with one player in a game', 'p25', 1, 1200, 6, 150, 'play'], ['dk1', 'Open 2 packs', 'pack', 2, 600, 3, 80, 'packs'], ['de1', 'Play an event game', 'ev', 1, 1200, 6, 150, 'events'], ['dm1', 'Buy a card from the market', 'buy', 1, 500, 3, 80, 'market'], ['du1', 'Win a game in NBA 2K23 itself', 'real', 1, 2000, 10, 250, 'play']];
const WEEKLY = [['ww1', 'Win 12 games', 'win', 12, 7000, 25, 600, 'play'], ['wd1', 'Beat 6 Domination teams', 'dom', 6, 6000, 25, 500, 'play'], ['wr1', 'Win 5 games in NBA 2K23', 'real', 5, 9000, 35, 800, 'play'], ['ws1', 'Earn 12 Domination stars', 'star', 12, 6000, 20, 500, 'play'], ['wt1', 'Win 5 Triple Threat games', 'tt', 5, 5000, 20, 400, 'play'], ['wb1', 'Win 4 games by 15 or more', 'by15', 4, 6000, 20, 450, 'play'], ['we1', 'Win 4 event games', 'evw', 4, 8000, 30, 600, 'events'], ['wp1', 'Score 450 points', 'pts', 450, 6000, 20, 450, 'play'], ['wrb1', 'Grab 100 rebounds', 'reb', 100, 5500, 18, 400, 'play'], ['was1', 'Record 75 assists', 'ast', 75, 5500, 18, 400, 'play'], ['w3p1', 'Make 35 three-pointers', 'tp', 35, 6000, 20, 450, 'play'], ['wdd1', 'Record 3 double-doubles', 'dd', 3, 6500, 22, 500, 'play'], ['wk1', 'Open 10 packs', 'pack', 10, 4000, 15, 300, 'packs'], ['wc1', 'Win 3 games by 5 or less', 'close', 3, 6000, 25, 450, 'play'], ['wg1', 'Win a game with no starter above Ruby', 'humble', 1, 6000, 25, 500, 'lineup'], ['wa1', 'Win a game with five All-Time starters', 'alltime', 1, 6000, 25, 500, 'lineup']];
const CAREER = [['c_win', 'Games won', s => s.w, [1, 10, 25, 50, 100, 200], [1500, 5]], ['c_dom', "'23 NBA teams beaten", () => domWon(0), [5, 10, 20, 30], [4000, 15]], ['c_at', 'All-Time teams beaten', () => domWon(1), [5, 15, 30], [6000, 25]], ['c_fb', 'Franchise Best teams beaten', () => domWon(2), [5, 15, 30], [9000, 40]], ['c_star', 'Domination stars', domStars, [15, 60, 150, 270], [5000, 20]], ['c_real', 'Wins in NBA 2K23', s => s.n.real || 0, [1, 10, 25, 50], [4000, 15]], ['c_evt', 'Event games won', s => s.n.evw || 0, [3, 15, 40], [5000, 20]], ['c_tt', 'Triple Threat wins', s => s.ttw, [5, 20, 50], [3000, 12]], ['c_ring', 'Championship rings', () => cupS().ring, [1, 6, 12], [6000, 25]], ['c_unl', 'Unlimited wins', s => s.n.unlw || 0, [5, 25, 75], [4000, 15]], ['c_pack', 'Packs opened', s => s.n.pack || 0, [10, 50, 150], [3000, 10]], ['c_evo', 'Evolutions completed', s => s.n.evolve || 0, [1, 10, 30], [4000, 15]], ['c_up', 'Card upgrades bought', s => s.n.up || 0, [1, 10, 40], [2500, 10]], ['c_own', 'Different cards owned', () => owned().length, [100, 500, 1500, 3284], [6000, 20]], ['c_sets', 'Sets completed', s => Object.keys(s.sets).length, [1, 10, 50, 150], [5000, 20]], ['c_reb', 'Career rebounds', s => s.n.reb || 0, [100, 500, 1500, 5000], [4000, 15]], ['c_ast', 'Career assists', s => s.n.ast || 0, [100, 500, 1500, 5000], [4000, 15]], ['c_3p', 'Career three-pointers', s => s.n.tp || 0, [50, 250, 750, 2500], [4000, 15]], ['c_4p', 'Career four-pointers', s => s.n.fp || 0, [1, 10, 40, 100, 250], [4000, 20]], ['c_4g', 'Clutch Time games with three four-pointers', s => s.n.fpg || 0, [1, 5, 20], [5000, 25]], ['c_4w', 'Clutch Time wins with a four-pointer', s => s.n.fpw || 0, [1, 10, 30], [4500, 20]]];
// Shots from behind the four-point line of Clutch Time have goals of their own, every day and every week. They never count as threes.
const FOURD = [['df1', 'Make 2 four-pointers in Clutch Time', 'fp', 2, 1500, 8, 150, 'play']], FOURW = [['wf1', 'Make 10 four-pointers', 'fp', 10, 7000, 30, 600, 'play'], ['wf2', 'Make 3 four-pointers in one game', 'fpg', 1, 6000, 25, 500, 'play'], ['wf3', 'Win 3 Clutch Time games with a four-pointer', 'fpw', 3, 6500, 25, 500, 'play']];
const daily = () => pickBy(dayNo() * 7919 + 13, DAILY, 6).concat(FOURD), weekly = () => pickBy(weekNo() * 104729 + 7, WEEKLY, 6).concat(FOURW);
const careerStep = a => { const n = a[3].findIndex((_, i) => !S.got[a[0] + i]); return n < 0 ? null : { i: n, goal: a[3][n], mt: a[4][0] * (n + 1), tok: a[4][1] * (n + 1), xp: 200 * (n + 1) }; };
const perItem = (p, a) => ({ id: a[0], t: a[1], v: Math.min(a[3], since(p, a[2])), m: a[3], mt: a[4], tok: a[5], xp: a[6], go: a[7], got: !!S.per[p].got[a[0]], counter: a[2], period: p });
const careerItem = a => { const s = careerStep(a), v = a[2](S); return s ? { id: a[0], t: a[1], v: Math.min(v, s.goal), m: s.goal, mt: s.mt, tok: s.tok, xp: s.xp, step: s.i, steps: a[3].length } : { id: a[0], t: a[1], v: 1, m: 1, got: true, step: a[3].length, steps: a[3].length }; };
function pay(x) { S.mt += x.mt || 0; S.tok += x.tok || 0; Missions.xp(x.xp || 0); S.xp += x.xp || 0; }
const claimable = () => [...daily().map(a => ['d', perItem('d', a)]), ...weekly().map(a => ['w', perItem('w', a)]), ...CAREER.map(a => ['c', careerItem(a)])].filter(([, x]) => !x.got && x.v >= x.m);
function take1(p, x) { if (x.got || x.v < x.m) return false; if (p === 'c') S.got[x.id + x.step] = 1; else S.per[p].got[x.id] = 1; pay(x); Snd.play('universal-reward', { v: .5 }); return true; }

// ---------- season: one a month, 30 levels ----------
const LVX = 400, season = () => { const x = S.per.s.xp, l = Math.min(30, Math.floor(x / LVX)); return { x, l, p: l >= 30 ? 100 : x % LVX / LVX * 100 }; };
const reward = n => n % 10 === 0 ? { n: n === 30 ? 'End Game Pack' : 'Diamond Pack', pack: n === 30 ? 3 : 2, tok: n * 4, pick: 3, big: 1 } : n % 5 === 0 ? { n: 'Deluxe Pack', pack: 1, tok: 15, pick: 2 } : n % 2 ? { n: fmt(800 + n * 150) + ' MT', mt: 800 + n * 150 } : { n: 4 + n + ' tokens', tok: 4 + n, pick: n % 4 ? 0 : 1 };
const seasonDue = () => { const s = season(), r = []; for (let i = 1; i <= s.l; i++) if (!S.per.s.got['l' + i]) r.push(i); return r; };
const LOGIN = [{ n: '500 MT', mt: 500 }, { n: '5 tokens', tok: 5 }, { n: '1,500 MT and 1 pick', mt: 1500, pick: 1 }, { n: '10 tokens', tok: 10 }, { n: '3,000 MT', mt: 3000 }, { n: '15 tokens and 1 pick', tok: 15, pick: 1 }, { n: 'Diamond Pack', pack: 2, big: 1 }];

// ---------- events ----------
const spotSets = () => spotSets.c || (spotSets.c = SETN.map((n, i) => ({ i, n, c: ALL.filter(c => c.s === i && !RewardCards[c.id]) })).filter(x => /^Season/.test(x.n) && !/Rewards?|Select/.test(x.n) && new Set(x.c.map(c => c.n)).size >= 10));
const FRULE = [['Every starter Ruby or lower', L => L.every(c => GO.indexOf(c.g) <= 5)], ['Five All-Time starters', L => L.every(c => SN(c).startsWith('All-Time'))], ["Five '23 NBA starters", L => L.every(c => SN(c).startsWith("'23 NBA"))], ['Every starter 6\'7" or shorter', L => L.every(c => { const m = /(\d)'(\d+)/.exec(c.h || ''); return m && +m[1] * 12 + +m[2] <= 79; })], ['Every starter 6\'8" or taller', L => L.every(c => { const m = /(\d)'(\d+)/.exec(c.h || ''); return m && +m[1] * 12 + +m[2] >= 80; })], ['An active dynamic duo in your five', L => L.some(c => paired(c, L))], ['Starters from five different teams', L => new Set(L.map(c => c.t)).size === 5], ['Every starter Pink Diamond or lower', L => L.every(c => GO.indexOf(c.g) <= 8)]];
function events() {
  const now = new Date(), h = now.getHours(), dw = now.getDay(), E = [];
  const sp = Math.floor(dayNo() / 3), set = pickBy(sp * 31337 + 5, spotSets(), 1)[0], sk = 'sp' + sp, sw = (S.evt.spot || {}).k === sk ? S.evt.spot.w : 0;
  E.push({ k: 'spot', id: sk, n: TH(set.c[0]) + ' Spotlight', d: 'Beat this set\'s own squad three times before it rotates out.', on: true, end: mid() + (3 - ((dayNo() % 3) + 3) % 3) * DAY, w: sw, m: 3, set, cards: full13(bestFive(set.c, 13)), steps: ['2,500 MT', '20 tokens', 'A card from the set and 2 picks'], done: sw >= 3 });
  const slot = Math.floor(h / 6), fk = today() + '/' + slot, rule2 = pickBy(dayNo() * 4 + slot + 977, FRULE, 1)[0], fw = (S.evt.flash || {}).k === fk; const fe = new Date(now); fe.setHours((slot + 1) * 6, 0, 0, 0);
  E.push({ k: 'flash', id: fk, n: 'Flash Challenge', d: 'One win, one lineup rule. A new rule every six hours.', rule: rule2, on: true, end: fe.getTime(), w: fw ? 1 : 0, m: 1, steps: ['3,000 MT, 15 tokens and a pick'], done: fw });
  const fri = new Date(mid()); fri.setDate(fri.getDate() - (dw + 2) % 7); fri.setHours(17); const open = now >= fri && (dw === 5 || dw === 6 || dw === 0), end = new Date(fri); end.setDate(fri.getDate() + 3); end.setHours(0); const nx = new Date(fri); if (now >= fri) nx.setDate(nx.getDate() + 7);
  const we = 'we' + fri.toLocaleDateString('sv'), W = (S.evt.wk || {}).k === we ? S.evt.wk : { w: 0, l: 0 };
  E.push({ k: 'wk', id: we, n: 'Weekend League', d: 'Ten games from Friday 17:00 to Sunday midnight. Each win brings a tougher opponent.', on: open && W.w + W.l < 10, open, end: (open ? end : nx).getTime(), w: W.w, l: W.l, m: 10, steps: ['3 wins: Deluxe Pack', '6 wins: Diamond Pack', '9 wins: End Game Pack and 60 tokens'], at: [3, 6, 9], done: open && W.w + W.l >= 10 });
  const hs = new Date(now); hs.setHours(21, 0, 0, 0); const he = new Date(hs); he.setHours(23); const on = now >= hs && now < he; if (now >= he) hs.setDate(hs.getDate() + 1);
  E.push({ k: 'prime', n: 'Prime Time', d: 'Every game pays double MT and double tokens from 21:00 to 23:00.', on, open: on, end: (on ? he : hs).getTime(), pass: 1 });
  const vs = new Date(mid()); while (![3, 6].includes(vs.getDay())) vs.setDate(vs.getDate() + 1); vs.setHours(18); const ve = new Date(vs); ve.setHours(24, 0, 0, 0); const von = now >= vs && now < ve;
  E.push({ k: 'vault', n: 'Vault Rush', d: 'The Triple Threat Vault opens about every second win, until midnight.', on: von, open: von, end: (von ? ve : vs).getTime(), pass: 1 });
  return E;
}
const wl = x => `${x.w} win${x.w === 1 ? '' : 's'}, ${x.l} loss${x.l === 1 ? '' : 'es'}`;
const eventBy = k => events().find(e => e.k === k);
function eventGame(k, t) {
  const e = eventBy(k);
  if (k === 'boss') return { opp: { name: bossN(t), cards: bossSquad(t) }, poss: 50, per: 4, base: BOSS[t][2], tok: 0 };
  if (k === 'spot') return { opp: { name: TH(e.set.c[0]), cards: e.cards }, poss: 50, per: 4, base: 1500, tok: 6 };
  if (k === 'flash') return { opp: { name: 'Flash Rivals', cards: rivals(Math.min(94, mine(5).reduce((a, c) => a + c.o, 0) / 5 - 2), Math.min(99, mine(5).reduce((a, c) => a + c.o, 0) / 5 + 1), 13) }, poss: 44, per: 2, base: 900, tok: 3 };
  const o = Math.min(98, 88 + e.w + Math.floor(e.w / 3)); return { opp: { name: `Weekend League, game ${e.w + e.l + 1}`, cards: rivals(o - 1, o + 1, 13) }, poss: 50, per: 4, base: 1600, tok: 5 };
}
const eventBlock = (k, t) => { if (k === 'boss') return !bossOpen(t) ? 'Beat the boss before this one first.' : S.tok < BOSS[t][1] ? `The entry costs ${BOSS[t][1]} tokens. You have ${S.tok}.` : ''; const e = eventBy(k); if (!e) return ''; if (e.done) return 'You have finished this event.'; if (!e.on) return 'This event is not open right now.'; if (e.rule && !e.rule[1](mine(5))) return e.rule[0] + '. Change your starters to enter.'; return ''; };

// Called once per finished game, before rewards are paid. Returns the pay multiplier and what to tell the player.
function scored(G, win, d, a, real) {
  tick0(); const k = G.m.k, say = [], packs = []; let mul = 1, tmul = 1; num('play'); num('pts', a); if (real) num('realplay');
  if (win) { num('win'); if (real) num('real'); if (d >= 15) num('by15'); if (d <= 5) num('close'); const five = G.me.cards.slice(0, 5); if (G.size === 5 && five.every(c => GO.indexOf(c.g) <= 5)) num('humble'); if (G.size === 5 && five.every(c => SN(c).startsWith('All-Time'))) num('alltime'); if (k === 'dom' || k === 'leg') num('dom'); if (k === 'tt' || k === 'ct') num(k); }
  if (k === 'boss') { const t = G.m.t; S.tok = Math.max(0, S.tok - BOSS[t][1]); num('ev'); if (win) { num('evw'); S.boss = S.boss || {}; if (!S.boss[t]) { packs.push(3); say.push('First time you beat this boss: the trophy is yours.'); } S.boss[t] = (S.boss[t] || 0) + 1; } say.push(`Entry paid: ${BOSS[t][1]} tokens.`); }
  if (['spot', 'flash', 'wk'].includes(k)) {
    num('ev'); if (win) num('evw'); const e = eventBy(k);
    if (k === 'spot' && win && e.id === G.eid) { const w = e.w + 1; S.evt.spot = { k: e.id, w }; if (w === 1) { S.mt += 2500; say.push('Spotlight step 1: 2,500 MT.'); } if (w === 2) { S.tok += 20; say.push('Spotlight step 2: 20 tokens.'); } if (w === 3) { packs.push({ spot: e.set }); ascS().p += 2; } }
    if (k === 'flash' && win && e.id === G.eid && !e.done) { S.evt.flash = { k: e.id }; S.mt += 3000; S.tok += 15; ascS().p++; say.push('Flash Challenge beaten: 3,000 MT, 15 tokens and an Ascension pick.'); }
    if (k === 'wk') { const W = S.evt.wk && S.evt.wk.k === G.eid ? S.evt.wk : { k: G.eid, w: 0, l: 0 }; win ? W.w++ : W.l++; S.evt.wk = W; if (win && W.w === 3) packs.push(1); if (win && W.w === 6) packs.push(2); if (win && W.w === 9) { packs.push(3); S.tok += 60; say.push('60 bonus tokens.'); } say.push(`Weekend League: ${wl(W)}.`); }
  }
  if (win && ascS().d !== today()) { ascS().d = today(); ascS().p += 3; say.push('First win of the day: 3 Ascension picks.'); }
  if (eventBy('prime').on) { mul *= 2; tmul *= 2; say.push('Prime Time doubled your pay.'); }
  if ((S.boost.mt || 0) > 0) { S.boost.mt--; mul *= 2; say.push(`Double MT used, ${S.boost.mt} left.`); }
  if (S.boost.coach && --S.boost.coach.n <= 0) { say.push(`The ${COACH[S.boost.coach.k][0].toLowerCase()} is over.`); S.boost.coach = null; }
  const xp = win ? 120 : 50; Missions.xp(xp);
  packs.forEach(p => { if (p.spot) { const L = p.spot.c, c = L[rnd(L.length)]; add(c); say.push(`Spotlight complete: ${c.o} ${c.n} joins your collection.`); } else { S.held = S.held || {}; S.held[p] = (S.held[p] || 0) + 1; say.push(`${PACKS[p].n} added, open it in Packs.`); } });
  return { mul, tmul, say: say.join(' ') };
}

// ---------- tokens: upgrades that follow the card into NBA 2K23 ----------
const UP = { shoot: ['Shooting', [5, 6, 7, 8]], finish: ['Finishing', [0, 22, 23, 4]], play: ['Playmaking', [9, 10, 11, 25]], def: ['Defense', [14, 15, 18, 19, 16]], reb: ['Rebounding', [12, 13]], ath: ['Athleticism', [24, 26, 27, 28, 29]] };
const COACH = { shoot: ['Shooting camp', '+3 to shot close, mid, three and free throw', [5, 6, 7, 8]], def: ['Defense camp', '+3 to interior, perimeter, block and steal', [14, 15, 18, 19]], speed: ['Conditioning camp', '+3 to speed, acceleration, strength and stamina', [24, 25, 26, 28, 29]] };
const UPMAX = 5, upOf = c => (S.up && S.up[c.id]) || { a: {}, b: {} }, upCost = n => 6 + n * 3, bCost = l => [10, 15, 20, 30][l] || 30;
const upped = c => lift(c, false), tuned = c => lift(c, true);   // upped: token upgrades only. tuned: with the training camp and the head coach
function lift(c, all) {
  const u = S.up && S.up[c.id], h = all && S.boost && S.boost.coach, k = all && headCoach(); if (!u && !h && !k && !(all&&S.gear?.worn?.[c.id])) return c;
  const a = c.a.slice(), b = [...(c.b || '')]; if (u) { for (const k in u.a) UP[k][1].forEach(i => a[i] = Math.min(99, a[i] + u.a[k])); for (const i in u.b) if (b.length) b[i] = Math.min(4, +b[i] + u.b[i]); }
  if (h) COACH[h.k][2].forEach(i => a[i] = Math.min(99, a[i] + 3)); if (k) coachUp(c, a); if(all) Gear.addShoe(c,a); return Object.assign({}, c, { a, b: b.join(''), k: 0 });
}
function lab(id) {
  const c = BY[id], u = upOf(c), t = upped(Object.assign({}, c)); const rows = Object.entries(UP).map(([k, [n, L]]) => { const v = u.a[k] || 0, cap = L.every(i => c.a[i] + v >= 99), cost = upCost(v); return `<div class="up"><div><b>${n}</b><span>${L.map(i => ATT[i]).join(', ')}</span></div><span class="pips" aria-label="${v} of ${UPMAX} upgrades">${Array.from({ length: UPMAX }, (_, i) => `<i class="${i < v ? 'on' : ''}"></i>`).join('')}</span><button data-a="upg" data-id="${esc(id)}" data-k="${k}" ${v >= UPMAX || cap || S.tok < cost ? 'disabled' : ''}>${cap ? 'All at 99' : v >= UPMAX ? 'Full' : `+1 for ${cost} tokens`}</button></div>`; }).join('');
  const bl = ['None', 'Bronze', 'Silver', 'Gold', 'Hall of Fame'], bs = BADGES.map((n, i) => [n, i, +(c.b || '')[i] || 0, u.b[i] || 0]).filter(x => x[0]).map(([n, i, l, x]) => ({ n: BN[i] || n, i, l: Math.min(4, l + x), x })).sort((p, q) => (p.l >= 4) - (q.l >= 4) || q.l - p.l || p.n.localeCompare(q.n));
  modal(`<div class="row sp"><h2>Upgrade ${c.o} ${esc(c.n)}</h2><span class="row"><b class="tokn">${fmt(S.tok)} tokens</b><button class="go" data-a="labdone">Done</button></span></div><p>Upgrades are permanent for this card. They count in the launcher and go with the card into NBA 2K23.</p><div class="detail mt" style="grid-template-columns:200px 1fr"><div>${card(c, { a: 'nop' })}</div><div><h3>Ratings</h3>${rows}${c.b ? `<h3 class="mt">Badges</h3><p>${BADGES.length ? 'One level per purchase, up to Hall of Fame.' : ''}</p><div class="bgrid">${bs.map(b => `<button data-a="upb" data-id="${esc(id)}" data-i="${b.i}" ${!Gear.can(c,b.i) || b.l >= 4 || S.tok < bCost(b.l) ? 'disabled' : ''}><b>${esc(b.n)}</b><span>${bl[b.l]}${!Gear.can(c,b.i) && b.l<4 ? " · Locked" : b.l >= 4 ? '' : ` to ${bl[b.l + 1]}, ${bCost(b.l)} tokens`}</span></button>`).join('')}</div>` : ''}</div></div>`);
}
const spend = n => { if (S.tok < n) { toast(`You need ${n - S.tok} more tokens.`, 1); return false; } S.tok -= n; return true; };
const maxed = c => c.a.every((v, i) => i === 34 || v >= 99) && (!c.b || [...c.b].every((x,i) => +x >= 4 || !Gear.can(BY[c.id],i)));
// Boss games: tokens buy the entry, squads are the strongest sets of NBA 2K23. Tickets are taken when the game is over, so a cancelled game costs nothing.
const BOSS = [['Season 6 / Hero', 12, 9000], ['Season 5 / New Edition', 15, 11000], ['Season 7 / Rush', 20, 15000], ['Season 7 / All-Time Reward', 25, 20000], ['Season 8 / Invincible', 30, 26000], ['Season 8 / End Game', 40, 36000]];
const bossSquad = i => bossSquad[i] || (bossSquad[i] = bestFive(ALL.filter(c => SN(c) === BOSS[i][0]), 13)), bossOpen = i => !i || !!(S.boss || {})[i - 1], bossN = i => BOSS[i][0].split(' / ')[1] + ' Boss';
// Token shop: six chosen cards a day, player picks, coaches and boosters.
const shop = () => { const L = ALL.filter(c => c.o >= 90 && c.g !== 'fa'); return pickBy(dayNo() * 15485863 + 11, L, 6).map(c => ({ c, p: Math.round(({ amethyst: 60, diamond: 100, pink: 170, opal: 270, dark: 400 }[c.g] || 60) * .75) })); };
const PICKS = [['amethyst', 70, 'Amethyst'], ['pink', 190, 'Pink Diamond'], ['dark', 480, 'Dark Matter']];

// ---------- views ----------
const coin = { mt: n => `<span class="rw mt"><b>${fmt(n)}</b> MT</span>`, tok: n => `<span class="rw tk"><b>${fmt(n)}</b> tokens</span>`, xp: n => `<span class="rw xp"><b>${fmt(n)}</b> XP</span>` };
// What an agenda is about, as one of the drawn icons of the side bar or one of its own.
const AGI = { play: 'play', realplay: 'play', win: 'cup', real: 'cup', by15: 'cup', close: 'cup', dom: 'star', star: 'star', tt: 'three', ct: 'clock', pts: 'ball', tp: 'ball', fp: 'four', fpg: 'four', fpw: 'four', p25: 'ball', reb: 'hand', ast: 'pass', dd: 'pass', pack: 'packs', ev: 'events', evw: 'events' };
const AGP = { cup: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4.500 3.500 4.500M17 6h3c0 3-1 4.500-3.500 4.500M12 14v4M8 20h8', star: 'M12 3.500l2.600 5.300 5.900.9-4.300 4.100 1 5.800-5.200-2.700-5.200 2.700 1-5.800L3.500 9.700l5.900-.9z', three: 'M6 8a2.500 2.500 0 1 0 0-.01M18 8a2.500 2.500 0 1 0 0-.01M12 13a2.500 2.500 0 1 0 0-.01M2.500 18c.3-3 1.500-4.500 3.500-4.500M21.500 18c-.3-3-1.500-4.500-3.500-4.500M8 21c.2-2.600 1.500-4 4-4s3.800 1.400 4 4', clock: 'M12 5a8 8 0 1 0 .01 0M12 9v4l3 2M10 2h4', ball: 'M12 3a9 9 0 1 0 .01 0M3 12h18M12 3v18M5.600 5.600c3.600 3.600 3.600 9.200 0 12.800M18.400 5.600c-3.600 3.600-3.600 9.200 0 12.800', four: 'M3 7a11 11 0 0 0 18 0M13 21v-9l-5 6h8',  hand: 'M12 3a4 4 0 1 0 .01 0M4 13c2 5 4 7 8 7s6-2 8-7M7 13v3M17 13v3', pass: 'M3 12h14M12 6l6 6-6 6M21 5v14' };
const agIcon = c => AGP[AGI[c]] ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${AGP[AGI[c]]}"/></svg>` : Shell.icon(AGI[c] || 'agenda');
function tile(p, x) {
  const full = x.v >= x.m, pct = Math.min(100, x.v / x.m * 100);
  const tracking = (S.track || []).some(t => t.kind === 'agenda' && t.id === x.id && t.period === p), pct2 = x.got ? 100 : pct;
  return `<article class="tile agenda-tile p-${p} ${tracking ? 'tracked' : ''} ${x.got ? 'done' : full ? 'due' : ''}"><div class="ring" style="--p:${pct2}" role="img" aria-label="${fmt(x.v)} of ${fmt(x.m)}">${x.got ? '<b>✓</b>' : agIcon(x.counter)}</div>
  <div class="tx"><h3>${esc(x.t)}${tracking ? '<span class="pin">Tracked</span>' : ''}</h3><div class="agenda-count"><b>${x.got ? (p === 'c' ? 'Every step complete' : 'Claimed') : `${fmt(x.v)} <i>/ ${fmt(x.m)}</i>`}</b>${x.steps && !x.got ? `<span class="pips" aria-label="Step ${x.step + 1} of ${x.steps}">${Array.from({ length: x.steps }, (_, i) => `<i class="${i < x.step ? 'on' : ''}"></i>`).join('')}</span>` : ''}</div><div class="bar agenda-bar"><i style="width:${pct2}%"></i></div></div>
  ${x.got ? '' : `<div class="agenda-foot"><div class="rws">${coin.mt(x.mt)}${coin.tok(x.tok)}${coin.xp(x.xp)}</div><div class="agenda-actions">${p !== 'c' ? `<button class="track-btn ${tracking ? 'active' : ''}" data-a="trackAgenda" data-p="${p}" data-k="${x.id}" data-t="${esc(x.t)}" data-counter="${esc(x.counter || '')}" data-v="${x.v}" data-m="${x.m}" title="${tracking ? 'Take it off the tracker' : 'Keep it on top of the tracker over the game'}">${tracking ? 'Untrack' : 'Track'}</button>` : ''}${full ? `<button class="go" data-a="agc" data-p="${p}" data-k="${x.id}">Claim</button>` : x.go ? `<button data-a="go" data-k="${x.go}">Go</button>` : ''}</div></div>`}</article>`;
}
// A reward as a picture: pack, tokens, picks or MT, the best thing first.
const PACKC = ['#6a45d2', '#3f7df0', '#8fdcff', '#8a3df5'];
const gift = r => `<span class="gift">${r.pack !== undefined ? `<span class="gift-pack" style="--a:${PACKC[r.pack] || PACKC[0]}"><img alt="" src="art/myteam.png"></span>` : `<img alt="" src="look/fx/${r.mt ? 'coins_m' : 'token'}.webp" class="${r.mt ? 'coin' : ''}">`}${r.pick ? `<em>+${r.pick} pick${r.pick > 1 ? 's' : ''}</em>` : ''}</span>`;
let agTab = 'd', tokTab = 'series';
const trophies = () => { const n = BOSS.map((_, i) => i).filter(i => (S.boss || {})[i]); return n.length || cupRow() ? `<div class="box mt"><h3>Trophies</h3><div class="row" style="margin-top:10px">${n.map(i => `<span class="rw tk"><b>\u2605 ${esc(bossN(i))}</b></span>`).join('')}${cupRow()}</div></div>` : ''; };
Object.assign(V, {
  agenda() {
    tick0(); const s = season(), due = claimable(), sd = seasonDue(), L = agTab === 'd' ? daily().map(a => ['d', perItem('d', a)]) : agTab === 'w' ? weekly().map(a => ['w', perItem('w', a)]) : agTab === 'f' ? FOURD.map(a => ['d', perItem('d', a)]).concat(FOURW.map(a => ['w', perItem('w', a)]), CAREER.filter(a => /^c_4/.test(a[0])).map(a => ['c', careerItem(a)])) : CAREER.map(a => ['c', careerItem(a)]), isFour = x => /^(df|wf|c_4)/.test(x.id), n = p => due.filter(x => p === 'f' ? isFour(x[1]) : x[0] === p).length, log = S.log, ld = (log.n - 1) % 7;
    L.sort((a, b) => (a[1].got - b[1].got) || (b[1].v / b[1].m - a[1].v / a[1].m));
    const tracked = (S.track || []).length;
    const all = due.length + sd.length, month = new Date().toLocaleDateString('en-US', { month: 'long' }), next = Array.from({ length: 30 - s.l }, (_, i) => s.l + 1 + i).find(i => reward(i).pack !== undefined);
    const streak = `<section class="ag-login"><div class="row sp"><h2>Day ${log.n} in a row</h2>${log.got ? `<span class="dim">${clock(nextDay(), 'Next reward in')}</span>` : '<button class="go" data-a="login">Claim today</button>'}</div><div class="week">${LOGIN.map((r, i) => `<div class="dy ${i < ld || i === ld && log.got ? 'got' : i === ld ? 'due' : ''} ${r.big ? 'big' : ''}"><small>Day ${i + 1}</small>${gift(Object.assign({}, r, { pick: 0 }))}<b>${r.n}</b></div>`).join('')}</div></section>`;
    return `<section class="ag-hero"><div class="ag-top"><div class="ag-level" style="--p:${s.p}"><span><small>Level</small><b>${s.l}</b></span></div>
    <div class="ag-head"><h1>${month} season</h1><p>${s.l >= 30 ? 'Every level reached. Agendas still pay MT and tokens.' : `<b>${fmt(LVX - s.x % LVX)} XP</b> to level ${s.l + 1}${next ? `, and the ${reward(next).n} at level ${next} is ${next - s.l === 1 ? 'next' : `${next - s.l} levels away`}` : ''}.`}</p><div class="bar big"><i style="width:${s.p}%"></i></div><div class="ag-meta">${clock(nextMonth(), 'Season ends in')}<span>Games, agendas and missions all pay XP</span></div></div>
    <div class="ag-side">${all ? `<button class="go big" data-a="agall">Claim ${all} reward${all > 1 ? 's' : ''}</button>` : ''}${Missions.link()}<button class="overlay-launch" data-a="openTracker" title="Ctrl + Shift + O"><span class="overlay-orb">◎</span><span><b>Game tracker ${PadIcon('s')}</b><small>${tracked ? `${tracked} objective${tracked === 1 ? '' : 's'} pinned` : 'Shows your goals while you play'}</small></span></button></div></div>
    <div class="track" id="ag-track">${Array.from({ length: 30 }, (_, i) => i + 1).map(i => { const r = reward(i), g = S.per.s.got['l' + i], on = i <= s.l; return `<button class="lv ${g ? 'got' : on ? 'due' : i === s.l + 1 ? 'next' : ''} ${r.big ? 'big' : ''}" data-a="lvl" data-i="${i}" ${on && !g ? '' : 'disabled'} aria-label="Level ${i}: ${r.n}${g ? ', claimed' : on ? ', ready to claim' : ''}"><small>${i}</small>${gift(r)}<b>${r.n}</b><i>${g ? 'Claimed' : on ? 'Claim' : r.pack !== undefined && r.tok ? `+${r.tok} tokens` : ''}</i></button>`; }).join('')}</div></section>
    <div class="agenda-switcher"><div class="row tabs" role="tablist" style="margin:0">${[['d', 'Today'], ['w', 'This week'], ['c', 'Career'], ['f', 'Four-pointers'], ['l', 'Login streak']].map(([k, t]) => `<button role="tab" aria-selected="${agTab === k}" data-a="agt" data-k="${k}">${t}${(k === 'l' ? +!log.got : n(k)) ? `<em class="dot">${k === 'l' ? 1 : n(k)}</em>` : ''}</button>`).join('')}</div><span class="agenda-refresh">${agTab === 'd' ? `<span class="pulse-dot"></span>${clock(nextDay(), 'Resets in')}` : agTab === 'w' ? `<span class="pulse-dot"></span>${clock(nextWeek(), 'Resets in')}` : agTab === 'f' ? 'Shots from behind the four-point line in Clutch Time' : agTab === 'l' ? '' : 'Career milestones never expire'}</span></div>
    ${agTab === 'l' ? streak : `<div class="tiles">${L.map(([p, x]) => tile(p, x)).join('')}</div>`}<div class="tracker-note"><span class="tracker-note-icon">◎</span><div><b>Take your goals to the game</b><p>The tracker opens with every automatic matchup and shows the open goals that game can move. Pin up to five to keep them on top. During a game hold ${PadIcon('l3')} ${PadIcon('r3')} or press Ctrl + Shift + O for a smaller view, off and back. It reads the score live. Pause and open Box Score for every player's totals. Rewards settle at the end.</p></div></div>`;
  },
  events() {
    tick0(); const E = events(), P = E.find(e => e.k === 'prime'), Q = E.find(e => e.k === 'vault'), hero = E.find(e => e.k === 'spot'), rest = E.filter(e => e.k === 'flash' || e.k === 'wk'), st = e => `<ol class="steps">${e.steps.map((t, i) => { const at = e.at ? e.at[i] : i + 1; return `<li class="${e.w >= at ? 'ok' : ''}">${t}</li>`; }).join('')}</ol>`;
    return `<div data-pane="Seasonal">${(L => (L.length ? L : [Fest.next()]).map(e => Fest.banner(e)).join(''))(Fest.live())}<div class="row sp mt"><h2>The year</h2>${Missions.link()}</div>${Fest.year()}</div><div data-pane="Every week"><div class="prime ${P.on ? 'on' : ''} mt"><div><h2>${P.n}${P.on ? ' is on' : ''}</h2><p>${P.d}</p></div>${clock(P.end, P.on ? 'Ends in' : 'Starts in')}</div><div class="prime vr ${Q.on ? 'on' : ''} mt"><div><h2>${Q.n}${Q.on ? ' is on' : ''}</h2><p>Every Wednesday and Saturday from 18:00. ${Q.d}</p></div><span class="row">${clock(Q.end, Q.on ? 'Ends in' : 'Starts in')}<button data-a="go" data-k="tt">Triple Threat</button></span></div>
    <section class="hero2 mt"><div><div class="row"><span class="live">Live</span>${clock(hero.end)}</div>${(u => u ? `<span class="fsign">${Real.pic(u)}</span>` : '')(Real.logo(hero.n.replace(/ Spotlight$/, '')))}<h2 class="xl">${esc(hero.n)}</h2><p>${hero.d} ${lineOvr(hero.cards)} overall squad.</p>${st(hero)}<button class="go" data-a="mode" data-k="spot" ${hero.done ? 'disabled' : ''}>${hero.done ? 'Completed' : `Play, ${hero.w} of 3 wins`}</button></div><div class="fan">${hero.cards.slice(0, 5).map(c => card(c, { sm: 1 })).join('')}</div></section>
    <div class="grid g2 mt">${rest.map(e => { const bad = e.on && e.rule && !e.rule[1](mine(5)); return `<section class="evt"><div class="row">${e.on || e.done ? '<span class="live">Live</span>' : ''}${clock(e.end, e.on || e.done ? 'Ends in' : 'Opens in')}</div><h2>${e.n}</h2><p>${e.d}</p>${e.rule ? `<p class="rule ${bad ? 'no' : 'yes'}">${e.rule[0]}${bad ? '' : ', your five qualifies'}</p>` : `<p>${wl(e)}, ${10 - e.w - e.l} left to play.</p>`}${st(e)}<div class="row"><button class="go" data-a="mode" data-k="${e.k}" ${e.on && !e.done && !bad ? '' : 'disabled'}>${e.done ? 'Completed' : e.on ? 'Play' : 'Not open yet'}</button>${bad ? '<button data-a="qual" data-k="flash">Build a lineup that fits</button>' : ''}</div></section>`; }).join('')}</div></div>`;
  },
  tokens() {
    tick0(); const B = S.boost, b = { boss: () => `<p>Tokens buy a game against the strongest squads in NBA 2K23. The entry is taken when the game is over. Beat one to open the next, and your first win adds its trophy and an End Game Pack.</p><div class="grid mt" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,640px),1fr))">${BOSS.map(([, c, mt], i) => { const o = bossOpen(i), w = (S.boss || {})[i] || 0; return `<section class="evt ${w ? 'won' : ''}"><div class="row sp" style="width:100%"><h2>${esc(bossN(i))}</h2>${w ? `<span class="tokn">\u2605 Beaten${w > 1 ? ` ${w} times` : ''}</span>` : ''}</div><div class="bsq">${bossSquad(i).slice(0, 5).map(x => card(x, { sm: 1 })).join('')}</div><div class="row"><button class="go" data-a="mode" data-k="boss" data-t="${i}" ${o && S.tok >= c ? '' : 'disabled'}>${o ? `Play for ${c} tokens` : 'Locked'}</button><span class="dim">${TTD[modeLv({ k: 'boss', t: i })][0]}, five-minute quarters. A win pays ${fmt(mt)} MT and performance points</span></div></section>`; }).join('')}</div>`,
      up: () => { const L = mine(13), cell = c => { const u = upOf(c), n = Object.values(u.a).concat(Object.values(u.b)).reduce((a, x) => a + x, 0), m = maxed(upped(c)); return `<div>${card(c, { a: 'lab' })}<p style="text-align:center;margin:6px 0 0">${m ? 'Already at the maximum' : n ? `${n} upgrade${n > 1 ? 's' : ''}` : 'Can be upgraded'}</p></div>`; }, can = L.filter(c => !maxed(upped(c))), more = owned().filter(c => !L.includes(c) && !maxed(c)).sort((a, b) => !!S.up[b.id] - !!S.up[a.id] || better(a, b)).slice(0, 16); return `<p>Raise a card's ratings or badges for good. The upgrades go into NBA 2K23 with it.${L.length - can.length ? ` ${L.length - can.length} of your 13 lineup cards are at the maximum already.` : ''} Upgraded cards from the '23 NBA, All-Time and lower tiers help most in Limited and the Flash Challenge.</p>${can.length ? `<h3 class="mt">In your lineup</h3><div class="cards mt">${can.map(cell).join('')}</div>` : ''}<h3 class="mt">Best cards with room to grow</h3><div class="cards mt">${more.map(cell).join('')}</div><p class="mt">Any other card: open it in your collection and choose Upgrade with tokens.</p>`; },
      boost: () => `<h3>Training camps</h3><p>A camp lifts your whole lineup for five games, here and in NBA 2K23, on top of your head coach. One at a time. Ratings already at 99 stay at 99.</p><div class="grid g3 mt">${Object.entries(COACH).map(([k, [n, d]]) => `<div class="box"><h3>${n}</h3><p>${d}.</p><button data-a="coach" data-k="${k}" ${S.tok < 25 || B.coach ? 'disabled' : ''}>${B.coach && B.coach.k === k ? `${B.coach.n} game${B.coach.n > 1 ? 's' : ''} left` : 'Book for 25 tokens'}</button></div>`).join('')}</div><h3 class="mt">Boosters</h3><div class="grid g3 mt"><div class="box"><h3>Double MT</h3><p>Your next five games pay twice the MT.${B.mt ? ` ${B.mt} left.` : ''}</p><button data-a="dbl" ${S.tok < 20 ? 'disabled' : ''}>20 tokens</button></div><div class="box"><h3>Season boost</h3><p>1,000 season XP at once, two and a half levels.</p><button data-a="xpb" ${S.tok < 40 || season().l >= 30 ? 'disabled' : ''}>40 tokens</button></div><div class="box"><h3>Extra weekend games</h3><p>Takes your last two Weekend League losses off the record.</p><button data-a="wkx" ${S.tok < 30 || !((eventBy('wk') || {}).open && eventBy('wk').l) ? 'disabled' : ''}>30 tokens</button></div></div>`,
      series: () => Prizes.series(),
      cards: () => `<div class="row sp"><h3>Today's cards</h3>${clock(nextDay(), 'New cards in')}</div><div class="cards mt">${shop().map(({ c, p }) => `<div>${card(c)}<button class="price tok" data-a="tshop" data-id="${c.id}" ${S.tok < p ? 'disabled' : ''}>${S.own[c.id] ? 'Another for ' : ''}${p} tokens</button></div>`).join('')}</div><h3 class="mt">Player picks</h3><p>See five cards, keep one.</p><div class="row mt">${PICKS.map(([g, n, t]) => `<button data-a="ppick" data-k="${g}" ${S.tok < n ? 'disabled' : ''} style="border-color:${GEMS[g][1]}">${t} pick, ${n} tokens</button>`).join('')}</div><h3 class="mt">One random card</h3><div class="row mt">${Object.entries(TOK).map(([g, n]) => `<button data-a="tok" data-k="${g}" ${S.tok < n ? 'disabled' : ''} style="border-color:${GEMS[g][1]}">${GEMS[g][0]}, ${n} tokens</button>`).join('')}</div>` };
    return `<div class="row sp"><div class="row tabs" role="tablist">${[['series', 'Series 1'], ['cards', 'Cards and picks'], ['boss', 'Boss games'], ['up', 'Upgrade cards'], ['boost', 'Camps and boosters']].map(([k, t]) => `<button role="tab" aria-selected="${tokTab === k}" data-a="tkt" data-k="${k}">${t}</button>`).join('')}</div><span class="tok-n"><img alt="" src="look/fx/token.webp"><b>${fmt(S.tok)}</b> tokens</span></div>${b[tokTab]()}`;
  }
});
const eventStrip = () => { const L = events().filter(e => e.on && !e.done); return `<div class="row sp mt"><h2>Happening now</h2><button data-a="go" data-k="events">All events</button></div><div class="grid g3 mt">${L.map(e => `<div class="evt"><div class="row"><span class="live">Live</span>${clock(e.end)}</div><h3 style="margin-top:6px">${esc(e.n)}</h3><p>${e.rule ? esc(e.rule[0]) : e.d}</p></div>`).join('')}</div>`; };
const domView = () => Dom.page();

// ---------- actions ----------
After.events = () => Fest.hang();
After.agenda = () => { const t = $('#ag-track'), e = t && (t.querySelector('.lv.due') || t.querySelector('.lv.next')); if (e) t.scrollLeft = e.offsetLeft - t.offsetLeft - t.clientWidth / 2 + e.offsetWidth / 2; };
const again = () => { const y = Shell.y(); save(); go(view); Shell.to(y); };
const unpinClaimedAgendas = () => { S.track = (S.track || []).filter(t => t.kind !== 'agenda' || !S.per[t.period]?.got?.[t.id]); };
function give(r, silent) { if (r.mt) S.mt += r.mt; if (r.tok) S.tok += r.tok; if (r.pick) ascS().p += r.pick; if (r.pack !== undefined) { S.held = S.held || {}; S.held[r.pack] = (S.held[r.pack] || 0) + 1; } return r.pack !== undefined ? `${PACKS[r.pack].n}, waiting in Packs` : r.n; }
Object.assign(A, {
  agt: e => { agTab = e.dataset.k; again(); }, tkt: e => { tokTab = e.dataset.k; again(); },
  agc: e => { const p = e.dataset.p, x = p === 'c' ? careerItem(CAREER.find(a => a[0] === e.dataset.k)) : perItem(p, (p === 'd' ? daily() : weekly()).find(a => a[0] === e.dataset.k)); if (!take1(p, x)) return; unpinClaimedAgendas(); toast(`${fmt(x.mt)} MT, ${x.tok} tokens and ${x.xp} XP claimed.`); again(); },
  agall: () => { const m = S.mt, t = S.tok; let n = 0, k = 0, p; while ((p = claimable()).length && k++ < 60) p.forEach(([q, x]) => n += take1(q, x)); seasonDue().forEach(i => { give(reward(i)); S.per.s.got['l' + i] = 1; n++; }); unpinClaimedAgendas(); toast(`${n} rewards claimed: ${fmt(S.mt - m)} MT and ${fmt(S.tok - t)} tokens${Object.keys(S.held || {}).length ? '. Packs are waiting in Packs' : ''}.`); again(); },
  lvl: e => { const i = +e.dataset.i; if (!seasonDue().includes(i)) return; S.per.s.got['l' + i] = 1; toast(`Level ${i}: ${give(reward(i))}.`); again(); },
  login: () => { if (S.log.got) return; S.log.got = true; toast(`Day ${S.log.n}: ${give(LOGIN[(S.log.n - 1) % 7])}.`); again(); },
  lab: e => lab(e.dataset.id), labdone: () => { go(view); },
  upg: e => { const c = BY[e.dataset.id], k = e.dataset.k, u = S.up[c.id] = S.up[c.id] || { a: {}, b: {} }, v = u.a[k] || 0; if (v >= UPMAX || !spend(upCost(v))) return; u.a[k] = v + 1; num('up'); save(); hud(); lab(c.id); toast(`${c.n}: ${UP[k][0]} +1.`); },
  upb: e => { const c = BY[e.dataset.id], i = e.dataset.i, u = S.up[c.id] = S.up[c.id] || { a: {}, b: {} }, l = Math.min(4, +c.b[i] + (u.b[i] || 0)); if (!Gear.can(c,i) || l >= 4 || !spend(bCost(l))) return; u.b[i] = (u.b[i] || 0) + 1; num('up'); save(); hud(); const y = $('#modal').scrollTop; lab(c.id); $('#modal').scrollTop = y; toast(`${BN[i]} upgraded.`); },
  coach: e => { if (S.boost.coach || !spend(25)) return; S.boost.coach = { k: e.dataset.k, n: 5 }; toast(`${COACH[e.dataset.k][0]} booked for five games.`); again(); },
  dbl: () => { if (!spend(20)) return; S.boost.mt = (S.boost.mt || 0) + 5; toast('Double MT is on for your next five games.'); again(); },
  xpb: () => { if (!spend(40)) return; Missions.xp(1000); toast('1,000 season XP added.'); again(); },
  wkx: () => { const e = eventBy('wk'); if (!e.open || !e.l || !spend(30)) return; S.evt.wk.l = Math.max(0, S.evt.wk.l - 2); toast('Losses removed, you can play on.'); again(); },
  tshop: e => { const x = shop().find(y => y.c.id === e.dataset.id); if (!x || !spend(x.p)) return; openPack({ n: 'Token market' }, [x.c]); },
  ppick: e => { const p = PICKS.find(x => x[0] === e.dataset.k); if (!spend(p[1])) return; const L = pickBy(rnd(1e9), poolOf(p[0]), 5); save(); hud(); modal(`<h2>${p[2]} pick</h2><p>Choose the card you want to keep.</p><div class="row mt" style="justify-content:center;gap:18px">${L.map(c => card(c, { a: 'ppgo', n: 1 })).join('')}</div>`, true); A.ppgo = x => { const c = BY[x.dataset.id], nw = !S.own[c.id]; add(c); save(); go(view); toast(`${c.o} ${c.n} added to your collection.`); Show.solo(c); }; },
  qual: e => { const r = eventBy('flash').rule, pool = owned(); let b = null; const ok = L => L.length === 5 && r[1](L); for (let t = 0; t < 600 && !b; t++) { const P = t ? pool.filter(() => Math.random() < .25) : pool, f = P.filter(c => r[0].startsWith('Every') || r[0].startsWith('Five') ? r[1](Array(5).fill(c)) : true), L = bestFive(f, 5); if (ok(L)) b = L; } if (!b && r[0].includes('duo')) { const d = DUOS.filter(x => x.every(i => S.own[i])).sort((p, q) => BY[q[0]].o + BY[q[1]].o - BY[p[0]].o - BY[p[1]].o)[0]; if (d) { startDuo(d); again(); return toast('Your best duo is in the starting five.'); } } if (!b) return toast('You own no five cards that fit this rule.', 1); const rest = bestFive(pool.filter(c => !b.some(x => x.n === c.n)), 8); S.prev = S.line.slice(); S.line = Array.from({ length: 13 }, (_, i) => i < 5 ? b[i].id : rest[i - 5] ? rest[i - 5].id : null); again(); toast('Lineup built. Your old one is one click away on the Lineup page.'); },
  oldline: () => { if (!S.prev) return; S.line = S.prev; S.prev = null; again(); toast('Your previous lineup is back.'); },
  heldopen: e => { const k = e.dataset.k; if (!S.held || !S.held[k]) return; if (--S.held[k] < 1) delete S.held[k]; const h = heldP(k); if (e.closest && e.closest('#modal')) A.close(); openPack(h, h.se ? ripReal(h) : h.gear ? h.roll() : undefined, h.se || h.gear ? { pack: 1 } : undefined); }
});

// ---------- evolution cards: stats earned with a card lift it to better versions of itself ----------
// Start and end levels follow NBA 2K23. Goals follow it where they are known (a starter's first 6 points, the rookies' 25 points and 5 steals), the rest are set to match.
const PEVO = { "James Harden": [98,99], "Tyrese Maxey": [97,99], "Tobias Harris": [98], "Paul Reed": [93,97], "De'Anthony Melton": [97], "Brook Lopez": [98,99], "Pat Connaughton": [97], "Joe Ingles": [94], "Darius Garland": [98], "Caris LeVert": [96], "Jayson Tatum": [99], "Marcus Smart": [97,99], "Derrick White": [97,99], "Malcolm Brogdon": [98], "Robert Williams III": [97], "Russell Westbrook": [99], "Norman Powell": [97], "Mason Plumlee": [96], "Nah'Shon Hyland": [95], "Desmond Bane": [97,99], "Xavier Tillman": [97], "Trae Young": [99], "De'Andre Hunter": [97], "Dejounte Murray": [96], "John Collins": [96], "Saddiq Bey": [96], "Bogdan Bogdanovic": [95], "Bam Adebayo": [99], "Caleb Martin": [93,97,99], "Gabe Vincent": [94,96,97,99], "Kyle Lowry": [95,98], "Duncan Robinson": [96,98], "Max Strus": [98], "Kevin Love": [97], "De'Aaron Fox": [99], "Malik Monk": [98], "Davion Mitchell": [97], "Keegan Murray": [97], "Jalen Brunson": [97,99], "Mitchell Robinson": [98,99], "R.J. Barrett": [97], "Josh Hart": [95,97], "Immanuel Quickley": [96], "Lonnie Walker IV": [98], "D'Angelo Russell": [97], "Rui Hachimura": [97], "Austin Reaves": [97], "Dennis Schroder": [94,97], "Jarred Vanderbilt": [94], "Cameron Johnson": [97], "Spencer Dinwiddie": [97], "Nicolas Claxton": [97], "Deandre Ayton": [96], "Cameron Payne": [96], "Landry Shamet": [95], "Anthony Edwards": [99], "Mike Conley": [96], "Kyle Anderson": [95], "Nickeil Alexander-Walker": [94], "Stephen Curry": [99], "Draymond Green": [99], "Kevon Looney": [98,99], "Moses Moody": [94], "Nikola Jokic": [99], "Jamal Murray": [97,99], "Aaron Gordon": [99], "Michael Porter Jr.": [99], "Kentavious Caldwell-Pope": [97,99], "Bruce Brown": [93,96,98,99], "Christian Braun": [97,99], "Jeff Green": [99], "DeAndre Jordan": [99], "Reggie Jackson": [99], "Ish Smith": [99], "Vlatko Cancar": [99], "Zeke Nnaji": [99] };   // Playoffs cards: final levels as released after each player's big games. "name": [next overall, next overall]
const PO2 = [['ast', 15], ['tp', 12], ['reb', 25], ['reb', 35], ['blk', 8]], STN = { pts: 'points', reb: 'rebounds', ast: 'assists', stl: 'steals', blk: 'blocks', tp: 'threes', w: 'wins' };
const goal = (c, pts, f, w) => { const q = { pts }, [k, n] = PO2[c.p]; q[k] = Math.max(1, Math.round(n * f)); if (w) q.w = w; return q; };
const evoC = {}; function evoSteps(c) {
  if (c.id in evoC) return evoC[c.id]; const n = typeof c.s === 'number' ? SETN[c.s] : '', o = c.base ? c.base.o : c.o; let s = null;
  if (n === 'Rewards / Starter') s = [[84, { pts: 6 }], [87, goal(c, 40, .7, 2)]];
  else if (n === 'Season 1 / Shades Of' && o === 85) s = [[88, { pts: 25, stl: 5 }], [90, goal(c, 50, 1)], [92, goal(c, 80, 1.5, 3)]];
  else if (n === 'Season 2 / Glitched' && o === 88) s = [[90, goal(c, 40, 1)], [92, goal(c, 70, 1.5, 3)]];
  else if (n === 'Rewards / Domination Rewards' && o <= 76) s = [[80, goal(c, 20, .5)], [84, goal(c, 45, 1, 2)]];
  else if (/^Playoffs/.test(n) && PEVO[c.n]) s = PEVO[c.n].filter(x => x > o).map((x, i) => [x, goal(c, 50 + i * 40, 1 + i * .5, 2 + i)]);
  return evoC[c.id] = s && s.length ? s : null;
}
const ZERO = { g: 0, w: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, tp: 0 }, csOf = id => (S.cs || {})[id] || ZERO;
const evoOf = c => { const s = evoSteps(c); if (!s) return null; const e = (S.evo || {})[c.id] || { l: 0, at: ZERO }; return { l: e.l, s, at: e.at }; };
const evoProg = c => { const e = evoOf(c); if (!e || e.l >= e.s.length) return null; const now = csOf(c.id), q = e.s[e.l][1], L = Object.entries(q).map(([k, n]) => ({ k, n, v: Math.max(0, Math.min(n, now[k] - (e.at[k] || 0))) })); return { L, to: e.s[e.l][0], p: L.reduce((a, x) => a + x.v / x.n, 0) / L.length, full: L.every(x => x.v >= x.n) }; };
const evoAll = () => evoAll.c || (evoAll.c = ALL.filter(evoSteps)), evoReady = () => Object.keys(S.cs || {}).filter(i => S.own[i] && BY[i] && (evoProg(BY[i]) || {}).full).map(i => BY[i]);
// Puts the card at its current level. The original stays in c.base, opponents always use that one.
function evolved(c) {
  const e = evoOf(c); if (!e || !e.l) return; if (!c.base) c.base = { o: c.o, g: c.g, a: c.a.slice(), b: c.b }; const t = e.s[e.l - 1][0], d = t - c.base.o;
  c.a = c.base.a.map((v, i) => i === 34 ? v : Math.min(99, Math.max(v, Math.round(v + OS[c.p][i] * d))));
  if (c.base.b) { const b = [...c.base.b].map(Number); let n = Math.round(OB[c.p] * d); for (let k = 0; n > 0 && k < 5; k++) b.map((v, i) => [v, i]).filter(x => x[0] < 4).sort((x, y) => y[0] - x[0] || OR[c.p].indexOf(x[1]) - OR[c.p].indexOf(y[1])).forEach(([, i]) => { if (n > 0 && b[i] < 4) { b[i]++; n--; } }); c.b = b.join(''); }
  c.o = t; c.g = c.base.g === 'fa' ? 'fa' : gemOf(t); c.k = 0;
}
const asBase = c => c.base ? Object.assign({}, c, c.base, { base: null, k: 0 }) : c;
// Adds a finished game to every card's own record. real[0] is my team as read from the box score.
function record(G, win, g, real) {
  S.cs = S.cs || {}; const was = new Set(evoReady().map(c => c.id)), totals = { reb: 0, ast: 0, tp: 0, fp: 0 }, game = [], put = (id, x) => { const t = S.cs[id] = S.cs[id] || Object.assign({}, ZERO); t.g++; if (win) t.w++; ['pts', 'reb', 'ast', 'stl', 'blk', 'tp'].forEach(k => t[k] += x[k] || 0); totals.reb += x.reb || 0; totals.ast += x.ast || 0; totals.tp += x.tp || 0; totals.fp += x.fpm || 0; game.push({...x,id}); };
  const F = G.fours || { n: 0, by: {} };   // four-pointers of my team as reviewed after the game. The box score of NBA 2K23 counts them as threes.
  if (g) G.me.cards.forEach(c => { const x = g.teams[0].box[c.id]; if (x && (x.fga || x.pts || x.reb || x.ast || x.stl || x.blk)) put(c.id, { pts: x.pts, reb: x.reb, ast: x.ast, stl: x.stl, blk: x.blk, tp: x.tpm - (x.fpm || 0), fgm:x.fgm,fpm:x.fpm||0 }); });
  else if (real) (real[0] || []).forEach(x => { const c = Missions.matchPlayer(G.me.cards,x);
    if (c && (parseFloat(x.min)>0 || ['pts','ast','reb','blk','stl','fg','tp'].some(k=>parseInt(x[k])>0))) put(c.id, { pts: +x.pts || 0, reb: +x.reb || 0, ast: +x.ast || 0, stl: +x.stl || 0, blk: +x.blk || 0, tp: parseInt(x.tp) || 0, fgm:parseInt(x.fg)||0, fpm: x.fp || 0 }); });   // withFours has split threes and fours and added the points
  else if (F.by.K2361156) Missions.box([{ id: 'K2361156', fpm: F.by.K2361156 }], G);   // no box score, but his four-pointers are known
  const loose = Math.max(0, F.n - totals.fp); totals.fp += loose; totals.tp = Math.max(0, totals.tp - loose);   // fours without a name
  Missions.box(game,G); Fest.box(game); num('reb', totals.reb); num('ast', totals.ast); num('tp', totals.tp); if (totals.fp) { num('fp', totals.fp); if (totals.fp >= 3) num('fpg'); if (win && G.ct) num('fpw'); } if (game.some(x => (x.pts || 0) >= 25)) num('p25'); if (game.filter(x => [['pts', 'reb'], ['pts', 'ast'], ['pts', 'stl'], ['pts', 'blk'], ['reb', 'ast']].some(pair => pair.every(k => (x[k] || 0) >= 10))).length) num('dd');
  return evoReady().filter(c => !was.has(c.id)).map(c => c.n);
}
const evoBars = c => { const p = evoProg(c); return p ? p.L.map(x => `<div class="evg"><span>${x.v} of ${x.n} ${STN[x.k]}</span><div class="bar"><i style="width:${x.v / x.n * 100}%"></i></div></div>`).join('') : ''; };
function evoBox(c) {
  const e = evoOf(c); if (!e) return ''; const p = evoProg(c), inl = S.line.includes(c.id);
  const tracking = (S.track || []).some(t => t.kind === 'evo' && t.card === c.id);
  return `<div class="box evo"><div class="row sp"><h3>Evolution, level ${e.l} of ${e.s.length}</h3>${p ? `<span class="dim">Next: ${p.to} ${GEMS[gemOf(p.to)][0]}</span>` : '<b class="ok">Fully evolved</b>'}</div>${evoBars(c)}${p && S.own[c.id] ? `<div class="row" style="margin-top:12px"><button class="go" data-a="evolve" data-id="${c.id}" ${p.full ? '' : 'disabled'}>Evolve to ${p.to}</button>${inl ? '<span class="dim">In your lineup, every game counts.</span>' : `<button data-a="evoline" data-id="${c.id}">Put in my lineup</button>`}<button class="track-btn ${tracking ? 'active' : ''}" data-a="trackEvo" data-id="${c.id}">${tracking ? 'Untrack evolution' : 'Track in game'}</button></div>` : ''}</div>`;
}
let evF = '';
V.evo = () => {
  const kinds = [['', 'All'], ['Rewards / Starter', 'Starters'], ['Season 1 / Shades Of', 'Rookies'], ['Season 2 / Glitched', 'Glitched'], ['Playoffs', 'Playoffs'], ['Rewards / Domination Rewards', 'Domination rewards']].filter(([k]) => !k || evoAll().some(c => SN(c).startsWith(k)));
  const L = evoAll().filter(c => SN(c).startsWith(evF)).sort((a, b) => !!S.own[b.id] - !!S.own[a.id] || ((evoProg(b) || { p: -1 }).full === true) - ((evoProg(a) || { p: -1 }).full === true) || (evoProg(b) || { p: -1 }).p - (evoProg(a) || { p: -1 }).p || b.o - a.o), rk = evoAll().filter(c => SN(c) === 'Season 1 / Shades Of'), done = rk.filter(c => !evoProg(c)).length;
  return `${CP()}<h1>Evolutions</h1><p>Play with these cards and they turn into better versions of themselves. Stats count from games you coach here and from NBA 2K23 games the launcher reads. Pin an evolution to the game tracker to keep its next milestone close.</p>
  <div class="box row sp mt"><div><h3>Rookie class</h3><p>Fully evolve all ${rk.length} Shades Of rookies for a 95 Pink Diamond Cade Cunningham and 60 tokens. ${done} of ${rk.length} done.</p></div><button class="go" data-a="rookies" ${done === rk.length && !S.got.rookies ? '' : 'disabled'}>${S.got.rookies ? 'Claimed' : 'Claim'}</button></div>
  <div class="row tabs mt" role="tablist">${kinds.map(([k, n]) => `<button role="tab" aria-selected="${evF === k}" data-a="evf" data-k="${esc(k)}">${n}</button>`).join('')}</div><div class="evos">${L.map(c => { const e = evoOf(c), p = evoProg(c), tracking = (S.track || []).some(t => t.kind === 'evo' && t.card === c.id); return `<article class="tile evc ${p && p.full && S.own[c.id] ? 'due' : ''}">${card(c, { sm: 1, cls: S.own[c.id] ? '' : 'no' })}<div class="tx"><h3>${esc(c.n)}</h3><p>${[c.base ? c.base.o : c.o].concat(e.s.map(x => x[0])).map((o, i) => i === e.l ? `<b class="ok">${o}</b>` : o).join(' → ')}</p>${evoBars(c) || '<p class="ok">Fully evolved</p>'}${p && S.own[c.id] ? `<div class="row mt" style="gap:7px">${p.full ? `<button class="go" data-a="evolve" data-id="${c.id}">Evolve to ${p.to}</button>` : S.line.includes(c.id) ? '<span class="dim">In your lineup</span>' : `<button data-a="evoline" data-id="${c.id}">Put in my lineup</button>`}<button class="track-btn ${tracking ? 'active' : ''}" data-a="trackEvo" data-id="${c.id}">${tracking ? 'Tracked' : 'Track'}</button></div>` : S.own[c.id] ? '' : '<span class="dim">Not in your collection</span>'}</div></article>`; }).join('')}</div>`;
};
// ---------- leaving NBA 2K23 ----------
const exitBox = () => S.exit === 'stay' ? '' : `<div class="gst row sp" id="exitb"><div><b>NBA 2K23 is still open.</b><p style="margin:2px 0 0">It has saved this game. It has to close before your next matchup.</p></div><span class="row"><button class="go" data-a="exitgame">Close NBA 2K23</button><button data-a="exitstay">Keep it open</button></span></div>`;
Object.assign(A, {
  trackAgenda: e => {
    const p = e.dataset.p, id = e.dataset.k, L = (S.track = S.track || []), at = L.findIndex(t => t.kind === 'agenda' && t.id === id && t.period === p);
    if (at >= 0) L.splice(at, 1);
    else { if (L.length >= 5) return toast('The game tracker holds five objectives. Untrack one first.', 1); L.push({ kind: 'agenda', id, period: p, label: e.dataset.t, counter: e.dataset.counter, value: +e.dataset.v || 0, target: +e.dataset.m || 1, season: S.per[p].id }); }
    save(); again();
  },
  trackEvo: e => {
    const c = BY[e.dataset.id], p = c && evoProg(c), L = (S.track = S.track || []), at = L.findIndex(t => t.kind === 'evo' && t.card === c.id);
    if (at >= 0) L.splice(at, 1);
    else {
      if (L.length >= 5) return toast('The game tracker holds five objectives. Untrack one first.', 1);
      if (!p) return;
      L.push({ kind: 'evo', card: c.id, label: `${c.n} evolution`, targetOvr: p.to, goals: p.L.map(x => ({ key: x.k, label: STN[x.k], start: (csOf(c.id)[x.k] || 0) - x.v, target: x.n })) });
    }
    save(); again();
  },
  cardStyle: e => GameArt.setStyle(e.dataset.k),
  openTracker: async () => {
    if (A.openTracker.busy) return; A.openTracker.busy = true;
    try { await api('state', S); const r = await api('overlay', { toggle: true }); if (!r.ok) throw new Error(r.error || 'Could not open the game tracker.'); toast(r.open === false ? 'Game tracker closed.' : 'Game tracker opened. The same button closes it.'); }
    catch (x) { toast(x.message, 1); } finally { A.openTracker.busy = false; }
  },
  evf: e => { evF = e.dataset.k; again(); },
  evolve: e => {
    const c = BY[e.dataset.id], p = evoProg(c); if (!p || !p.full || !S.own[c.id]) return; const was = c.o, e0 = evoOf(c); S.evo = S.evo || {}; S.evo[c.id] = { l: e0.l + 1, at: Object.assign({}, csOf(c.id)) }; evolved(c); num('evolve'); S.tok += 3; Missions.xp(150); save(); hud();
    const q = evoProg(c); Show.solo(c, `Evolved, ${was} to ${c.o}`).then(() => modal(`<div style="text-align:center"><h1>${esc(c.n)} evolved</h1><div class="row mt" style="justify-content:center">${card(c, { a: 'nop', cls: 'flip glow' })}</div><p style="margin:18px auto 0">${was} is now <b class="ok">${c.o} ${GEMS[c.g][0]}</b>, with better ratings and badges. You also get 3 tokens and 150 season XP.${q ? ` Next level: ${q.to}.` : ' This is the final version.'}</p><button class="go mt" data-a="close">Continue</button></div>`));
  },
  evoline: e => { const c = BY[e.dataset.id]; S.line = S.line.map(i => i && BY[i].n === c.n ? null : i); let k = [c.p, c.q].find(p => p !== undefined && !S.line[p]); if (k === undefined) k = c.p; const out = S.line[k]; S.prev = S.prev || S.line.slice(); S.line[k] = c.id; if (out) { const b = [5, 6, 7, 8, 9, 10, 11, 12].find(i => !S.line[i]); const low = b !== undefined ? b : [5, 6, 7, 8, 9, 10, 11, 12].sort((x, y) => BY[S.line[x]].o - BY[S.line[y]].o)[0]; S.line[low] = out; } save(); go(view); toast(`${c.n} starts at ${POS[k]}. Your old lineup is one click away on the Lineup page.`); },
  rookies: () => { if (S.got.rookies) return; S.got.rookies = 1; S.tok += 60; const c = ALL.find(x => SN(x) === 'Rewards / Shades Of Reward'); openPack({ n: 'Rookie class complete' }, [c]); },
  exitgame: async e => { const b = $('#exitb'), say = (h, x) => { if (b) b.innerHTML = `<div><b>${h}</b></div>${x || ''}`; else toast(h); }; say('Closing NBA 2K23.'); try { const r = await api('closegame', e && e.dataset && e.dataset.force ? { force: true } : {}); if (r.ok) { say('NBA 2K23 is closed.'); toast('NBA 2K23 is closed.'); } else say('NBA 2K23 does not answer. It saved this game already, so it can be forced to close.', '<button class="bad" data-a="exitgame" data-force="1">Force it to close</button>'); } catch (x) { say(esc(x.message)); } },
  exitstay: () => { const b = $('#exitb'); if (b) b.remove(); }
});
