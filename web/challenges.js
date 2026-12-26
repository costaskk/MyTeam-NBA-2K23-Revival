'use strict';
// The single player challenges of NBA 2K23. "from" names where a challenge comes from in the original; without it the challenge is the app's own.
// Dunks and post baskets are not in the box score, so those goals count two-point baskets here ("near").
const Chal = (() => {
  // One goal: [who, stat, number]. who: 'one' any single player, 'team', 'foe' (the opponent stays under), or the name of a player.
  const ST = { pts: 'points', reb: 'rebounds', ast: 'assists', stl: 'steals', blk: 'blocks', tp: 'threes', two: 'two-point baskets', to: 'turnovers', fgm: 'baskets' }, one = (s, n) => n === 1 ? s.replace(/ies$/, 'y').replace(/s$/, '') : s;
  const say = ([w, k, n]) => w === 'foe' ? `Hold them under ${n} points` : k === 'to' ? n ? `No more than ${n} ${one('turnovers', n)}` : 'No turnovers' : w === 'one' ? `${n} ${one(ST[k], n)} with one player` : w === 'team' ? `${n} ${one(ST[k], n)} as a team` : `${n} ${one(ST[k], n)} with ${w}`;
  const box = n => ({ text: 'a pack of 3 badge cards', gear: `g:badge:${n}` }), boost = n => ({ text: 'a pack of 5 shoe boosts', gear: `g:boost:${n}` });
  const SK = [
    ['s1', 'Opening night', [], 1, 3, box(1)], ['s2', 'Floor general', [['one', 'ast', 5]], 1, 5, boost(1), 1], ['s3', 'Quick hands', [['team', 'stl', 2]], 1, 5, box(1), 1], ['s4', 'Take care of the ball', [['team', 'to', 0]], 1, 1, boost(1), 1],
    ['s5', 'In the paint', [['one', 'two', 5]], 1, 5, box(1), 1, 'five post baskets'], ['s6', 'Glass work', [['one', 'reb', 8]], 2, 5, boost(1)], ['s7', 'From downtown', [['one', 'tp', 3]], 2, 5, box(2)], ['s8', 'No easy layups', [['team', 'blk', 3]], 2, 5, boost(2)],
    ['s9', 'Share it', [['team', 'ast', 12]], 2, 5, box(2)], ['s10', 'Lockdown', [['foe', 'pts', 35]], 2, 3, boost(2)]
  ].map(([id, n, goals, lv, ql, prize, from, near]) => ({ id, set: 'skill', n, goals, lv, ql, prize, from: from && 'Fundamentals, Season 1', near, foe: { o: 72 + (+id.slice(1)) } }));
  const LL = [
    { id: 'l1', n: 'Three Amethysts', size: 3, lv: 2, goals: [], foe: { g: 'amethyst' } }, { id: 'l2', n: 'Diamond range', size: 3, lv: 3, goals: [['team', 'tp', 5]], foe: { g: 'diamond' } }, { id: 'l3', n: 'Diamond wall', lv: 3, ql: 4, goals: [['team', 'pts', 30]], foe: { g: 'diamond' } }
  ].map(x => ({ ...x, set: 'skill', from: 'Limitless challenges, Season 1', prize: { pack: 1, gear: 'g:badge:3' } }));
  const J = [
    ['j1', 'The arrival', "'85 Bulls", [['team', 'pts', 50]], 'bulls'], ['j2', 'Above the rim', "'88 East All-Stars", [['team', 'two', 10]], 'east', '10 dunks'], ['j3', 'Defensive Player of the Year', "'88 rivals", [['team', 'blk', 5]], 'east'], ['j4', 'Ten times over', "'91 Lakers", [['team', 'ast', 10]], 'lakers'],
    ['j5', 'Rain from the arc', "'92 Bulls", [['team', 'tp', 5]], 'bulls96'], ['j6', 'Three in a row', "'93 rivals", [['one', 'two', 10]], 'suns', '10 dunks'], ['j7', 'Seventy-two', "The 72-win Bulls", [['team', 'pts', 72]], 'bulls96'], ['j8', 'Long distance', "'97 Jazz", [['team', 'tp', 10]], 'jazz'], ['j9', 'The last shot', "'98 Jazz", [['one', 'pts', 45]], 'jazz']
  ].map(([id, n, who, goals, foe, near], i) => ({ id, set: 'jordan', n, who, goals, near, lv: 2 + Math.floor(i / 3), ql: i === 6 || i === 8 ? 8 : 6, foe: { squad: foe, name: who }, need: i ? 'j' + i : '', from: `Jordan challenge, Season ${i + 1}`, prize: { text: 'a Diamond shoe, 5 shoe boosts and a Gold badge', jordan: i } }));
  const SQ = {
    bulls: [2, ['Michael Jordan', 'Charles Oakley', 'Horace Grant', 'John Paxson', 'Bill Cartwright']], bulls96: [2, ['Michael Jordan', 'Scottie Pippen', 'Dennis Rodman', 'Ron Harper', 'Toni Kukoc', 'Luc Longley', 'Steve Kerr', 'Horace Grant', 'Bill Cartwright']], east: [4, ['Larry Bird', 'Isiah Thomas', 'Dominique Wilkins', 'Patrick Ewing', 'Moses Malone', 'Maurice Cheeks', 'Kevin McHale']],
    celtics: [4, ['Jayson Tatum', 'Jaylen Brown', 'Marcus Smart', 'Robert Williams III', 'Al Horford', 'Derrick White', 'Malcolm Brogdon']], lakers: [13, ['Magic Johnson', 'James Worthy', 'Kareem Abdul-Jabbar']], suns: [24, ['Dennis Johnson']], jazz: [10, ['Karl Malone', 'John Stockton']], mcgrady: [21, ['Tracy McGrady', 'Vince Carter', 'Yao Ming', 'Dikembe Mutombo']], jordan: [2, ['Michael Jordan', 'Scottie Pippen', 'Dennis Rodman', 'Toni Kukoc', 'Horace Grant', 'Steve Kerr']], kobe: [13, ["Kobe Bryant", "Shaquille O'Neal", 'Pau Gasol']], shaq: [13, ["Shaquille O'Neal", 'Magic Johnson', 'Kareem Abdul-Jabbar']],
    lavine: [2, ['Zach LaVine', 'Derrick Rose', 'Joakim Noah', 'Scottie Pippen', 'Michael Jordan']], bird: [2, ['Stephen Curry', 'Michael Jordan', 'Dwyane Wade', 'LeBron James', "Shaquille O'Neal"]]
  };
  // Featured players: the lists of Season 1 and Season 8, and two of the app's own. They change with the season: the lists on record come in their own one.
  const SPOT = [
    { n: 'Season 1 spotlight', from: 'Spotlight challenges, Season 1', L: [['Giannis Antetokounmpo', 'pts', 14], ['Steve Kerr', 'tp', 2], ['Bill Cartwright', 'reb', 6], ['Toni Kukoc', 'ast', 4], ['Horace Grant', 'reb', 8]] },
    { n: 'Season 8 spotlight', from: 'Spotlight challenges, Season 8', L: [['Stephen Curry', 'tp', 5], ['Keith Van Horn', 'pts', 10], ['Tony Allen', 'stl', 2], ['Carlos Boozer', 'reb', 8], ['Walter Davis', 'pts', 14], ['Joe Dumars', 'ast', 5], ['Ben Wallace', 'reb', 10]] },
    { n: 'Off the bench', L: [['Manu Ginobili', 'pts', 14], ['Jamal Crawford', 'tp', 3], ['Jason Terry', 'tp', 3], ['Jordan Clarkson', 'pts', 12], ['Malcolm Brogdon', 'ast', 5]] },
    { n: 'Stoppers', L: [['Dikembe Mutombo', 'blk', 3], ['Gary Payton', 'stl', 2], ['Rudy Gobert', 'reb', 9], ['Marcus Smart', 'stl', 2], ['Jrue Holiday', 'ast', 5]] }
  ];
  const SIG = [['jordan', 'Michael Jordan', 96, 'Signature challenge, Season 1'], ['mcgrady', 'Tracy McGrady', 98, 'Signature challenge, Season 8'], ['kobe', 'Kobe Bryant', 98], ['shaq', "Shaquille O'Neal", 98], ['lavine', 'Zach LaVine', 97, 'Signature challenge, Season 4'], ['bird', 'Sue Bird', 98, 'Signature challenge, Season 6']];
  // One for each of the nine seasons. Jordan, LaVine, Sue Bird and McGrady are in the season NBA 2K23 had them.
  const SIGOF = [0, 2, 3, 4, 0, 5, 2, 1, 3], SPOTOF = [0, 2, 3, 2, 3, 2, 3, 1, 1];
  const mon = () => modn(MON(), 12000), spotSet = () => SPOT[SPOTOF[Rot.sn() - 1]], spots = () => spotSet().L.map(([who, k, n], i) => ({ id: `p${monthKey()}-${i}`, set: 'spot', n: who, who, goals: [[who, k, n]], lv: 2, ql: 4, prize: { tok: 5, gear: i % 2 ? 'g:boost:2' : 'g:badge:2' }, from: spotSet().from, foe: { o: 86 + i, name: `${who.split(' ').pop()} spotlight` } }));
  const sig = () => { const [k, who, o, from] = SIG[SIGOF[Rot.sn() - 1]]; return { id: `g${monthKey()}`, set: 'sig', n: `${who} Signature`, who, goals: [], lv: 4, ql: 5, foe: { squad: k, cap: o, name: `${who.split(' ').pop()} and company` }, from, prize: { text: 'a Diamond shoe, 3 Gold boosts and a Hall of Fame badge', sig: 1 } }; };
  const PICK = [{ mt: 2500 }, { gear: 'g:badge:1' }, { tok: 12 }, { gear: 'g:boost:2' }, { pick: 2 }, { gear: 'g:arena:2' }, { pack: 1 }];
  const pickup = (day = today()) => { const d = Math.round((new Date(day + 'T00:00').getTime() - new Date(2026, 0, 1).getTime()) / DAY), t = modn(d * 7 + 3, 30); return { id: `d${day}`, set: 'pick', n: `Pick-Up vs ${TEAMS[t]}`, goals: [], lv: 1, ql: 5, prize: PICK[modn(d, 7)], from: 'Pick-Up challenge, a new one every day', foe: { team: t } }; };
  // Lineups made of one kind of card. The first two are the app's own, small enough to begin with; the others are the ones of NBA 2K22, where Holo and Original Owner cards had their own games.
  const FN = [
    { id: 'c1', n: 'First foil', line: ['h', 1], lv: 1, ql: 4, foe: { o: 84, name: 'The collectors' }, prize: box(2) }, { id: 'c2', n: 'Sealed five', line: ['g', 5], lv: 2, ql: 4, foe: { o: 88, name: 'The graders' }, prize: { tok: 15, gear: 'g:boost:2' } },
    { id: 'c3', n: 'Original Owners', line: ['o', 13], lv: 4, ql: 5, foe: { o: 92, name: 'The second owners' }, prize: { tok: 25 }, from: 'Original Owners challenge, NBA 2K22' }, { id: 'c4', n: 'Holo challenge', line: ['h', 13], lv: 3, ql: 5, foe: { squad: 'celtics', name: 'Tatum and Boston' }, prize: { tok: 75 }, from: 'Holo challenge, NBA 2K22' }
  ].map(x => ({ ...x, set: 'coll', goals: [] })), WORD = { h: ['a Holo card', 'Holo cards'], g: ['a graded card', 'graded cards'], o: ['an Original Owner card', 'Original Owner cards'] };
  const inLine = x => mine(13).filter(c => Mark.IS[x.line[0]][1](c.id)).length, rule = x => x.line[1] === 1 ? `${WORD[x.line[0]][0]} in your lineup` : x.line[1] === 13 ? `13 ${WORD[x.line[0]][1]}, the whole lineup` : `${x.line[1]} ${WORD[x.line[0]][1]} in your lineup`;
  const all = () => [pickup(), sig(), ...spots(), ...SK, ...LL, ...FN, ...J], get = id => all().find(x => x.id === id) || (/^d\d{4}-\d\d-\d\d$/.test(id || '') ? pickup(id.slice(1)) : undefined);   // a Pick-Up that ends after midnight still counts
  const cS = () => S.chal = S.chal || { done: {}, sets: {} }, isDone = id => !!cS().done[id];
  // The day's and the month's challenges of the past do not have to stay in the save.
  function tidy() { const D = cS().done, now = new Set(all().map(x => x.id)); for (const id in D) if (/^[dpg]\d/.test(id) && !now.has(id)) delete D[id]; }

  function foe(x) {
    const f = x.foe, own = new Set(mine(5).map(c => c.n));
    if (f.squad) { const [t, names] = SQ[f.squad], cap = f.cap || 99, L = names.map(n => AV().filter(c => c.n === n && c.o <= cap && !RewardCards[c.id]).sort(better)[0] || ALL.filter(c => c.n === n && c.o <= cap).sort(better)[0]).filter(Boolean), more = AV().filter(c => c.t === t && c.s < 90 && c.o >= 78 && c.o <= Math.min(cap, 90) && !L.some(y => y.n === c.n)).sort(better); return { name: f.name, logo: t, cards: full13(bestFive(L.concat(more.slice(0, 13)), 13)) }; }
    if (f.team !== undefined) return squad(f.team, 0);
    if (f.g) { const L = pickBy(+x.id.slice(1) * 991 + dayNo(), poolOf(f.g).filter(c => !RewardCards[c.id] && !own.has(c.n)), 60); return { name: `${GEMS[f.g][0]} ${x.size === 3 ? 'trio' : 'squad'}`, cards: x.size === 3 ? L.filter((c, i, A) => A.findIndex(y => y.n === c.n) === i).slice(0, 3) : full13(bestFive(L, 13)) }; }
    return { name: f.name || x.n, cards: rivals(f.o - 2, f.o + 2, 13) };
  }
  // A featured player has to be in the starting five. Whoever does not own one gets a card lent for the game.
  const lent = who => AV().filter(c => c.n === who && c.g !== 'fa' && !RewardCards[c.id]).sort((a, b) => Math.abs(a.o - 90) - Math.abs(b.o - 90))[0] || ALL.find(c => c.n === who);
  const star = who => owned().filter(c => c.n === who).sort(better)[0];
  function team(m) {
    const x = get(m.c), L = mine(13).slice(); if (!x || x.set !== 'spot') return L.map(tuned); const at = L.findIndex(c => c.n === x.who); if (at >= 0 && at < 5) return L.map(tuned);
    const c = at >= 0 ? L.splice(at, 1)[0] : star(x.who) || lent(x.who); if (at < 0 && L.length > 12) L.pop(); const i = Math.max(0, [0, 1, 2, 3, 4].find(p => plays(c, p)) ?? 0), out = L[i]; L[i] = c; if (out) L.push(out); return L.map(tuned);
  }
  // Rows of my team: from a game coached here, or as NBA 2K23 wrote them.
  function rowsOf(G, g, real) {
    if (g) return G.me.cards.map(c => { const b = g.teams[0].box[c.id]; return b && { n: c.n, pts: b.pts, reb: b.reb, ast: b.ast, stl: b.stl, blk: b.blk, to: b.to || 0, tp: b.tpm - (b.fpm || 0), fgm: b.fgm, fpm: b.fpm || 0 }; }).filter(Boolean);
    return (real?.[0] || []).map(r => { const c = Missions.matchPlayer(G.me.cards, r); return { n: c ? c.n : r.n, pts: +r.pts || 0, reb: +r.reb || 0, ast: +r.ast || 0, stl: +r.stl || 0, blk: +r.blk || 0, to: +r.to || 0, tp: parseInt(r.tp) || 0, fgm: parseInt(r.fg) || 0, fpm: r.fp || 0 }; });
  }
  const val = (r, k) => k === 'two' ? Math.max(0, (r.fgm || 0) - (r.tp || 0) - (r.fpm || 0)) : r[k] || 0;
  function count(goal, rows, a, b) { const [w, k, n] = goal, v = w === 'foe' ? b : w === 'team' ? k === 'pts' ? a : rows.reduce((s, r) => s + val(r, k), 0) : w === 'one' ? Math.max(0, ...rows.map(r => val(r, k))) : (r => r ? val(r, k) : 0)(rows.find(r => r.n === w)); return { v, ok: w === 'foe' ? v < n : k === 'to' ? v <= n : v >= n }; }
  const blind = goal => !(goal[0] === 'foe' || goal[0] === 'team' && goal[1] === 'pts');
  const shoeOf = j => { const L = Shoes.list.map((m, i) => m && (!j || Shoes.brands[Shoes.brand(i)] === 'Jordan') ? i : -1).filter(i => i > 0); return L[rnd(L.length)] || 1; };
  const real = p => p.jordan !== undefined ? { text: p.text, items: [`shoe:4:${shoeOf(1)}`, ...pickBy(rnd(1e9), [0, 5, 6, 7, 9, 14, 15, 18, 24, 26, 28], 5).map(i => `boost:3:${i}`), `badge:3:${rnd(64)}`] } : p.sig ? { text: p.text, items: [`shoe:4:${shoeOf(0)}`, ...pickBy(rnd(1e9), [5, 6, 7, 9, 15, 24], 3).map(i => `boost:3:${i}`), `badge:4:${rnd(64)}`] } : p;
  // A finished group pays once more.
  const SETS = [['skill', () => SK.map(x => x.id), { pack: 2, tok: 20 }, 'All ten Fundamentals'], ['limitless', () => LL.map(x => x.id), { item: 'badge:4:27' }, 'All three Limitless challenges'], ['coll', () => FN.map(x => x.id), { pack: 2, tok: 25 }, 'All four collector challenges'], ['spot', () => spots().map(x => x.id), { tok: 50 }, 'Every spotlight player of this month'], ['jordan', () => J.map(x => x.id), { pack: 3, tok: 60 }, 'All nine Jordan challenges']];
  const setKey = k => k === 'spot' ? 'spot' + monthKey() : k;
  function finish(G, { win, a, b, g, real: R }) {
    const x = get(G.m.c); if (!x) return ''; const rows = rowsOf(G, g, R), res = x.goals.map(q => count(q, rows, a, b)), unread = !rows.length && x.goals.some(blind), ok = win && (G.met || !unread && res.every(r => r.ok)); G.goals = x.goals.map((q, i) => ({ t: say(q), v: res[i].v, ok: G.met || res[i].ok }));
    if (!win) return 'The challenge needs a win. Play it again any time.'; if (unread && !G.met) return `Won, but the player stats could not be read, so “${text(x.id)}” could not be checked. The challenge stays open.`;
    if (!ok) return `Won, but not the challenge: ${G.goals.filter(q => !q.ok).map(q => `${q.t}, you had ${q.v}`).join('. ')}.`; if (isDone(x.id)) return 'Beaten again. Its reward is paid once.';
    tidy(); cS().done[x.id] = 1; num('chal'); const p = real(x.prize); payPrize(p); let s = `Challenge beaten: ${prizeText(p)}.`; pay({ xp: 100 });
    for (const [k, ids, pz, t] of SETS) if (!cS().sets[setKey(k)] && ids().every(isDone)) { cS().sets[setKey(k)] = 1; payPrize(pz); s += ` ${t}: ${prizeText(pz)}.`; } return s;
  }
  const text = id => { const x = get(id); return x?.goals.length ? x.goals.map(say).join(', ') : 'Win the game'; };
  const strip = (G, put) => { const x = get(G.m.c); if (!x) return; if (x.line) put(`Lineup: <b>${esc(rule(x))}</b>`); x.goals.forEach(q => put(`Goal: <b>${esc(say(q))}</b>`, 'pz')); if (x.set === 'spot' && !star(x.who)) put(`<b>${esc(x.who)}</b> is lent to you`); put(isDone(x.id) ? 'Beaten already' : `Win: <b>${esc(prizeWordOf(x))}</b>`, x.goals.length ? '' : 'pz'); };
  const prizeWordOf = x => x.prize.text || prizeText(x.prize);
  More.sk = {
    n: 'Challenge', color: '#5fd04f', page: 'chal', size: m => get(m.c)?.size || 5, ql: m => get(m.c)?.size === 3 ? undefined : get(m.c)?.ql || 5, lv: m => get(m.c)?.lv ?? 1, team: null, finish, strip,
    setup: m => { const x = get(m.c) || pickup(), p = TTD[x.lv][4]; return { opp: foe(x), size: x.size || 5, base: Math.round(700 * p), tok: Math.round(3 * p) }; },
    block: m => { const x = all().find(q => q.id === m.c); if (!x) return 'This challenge is over. New ones are on the Challenges page.'; if (x.need && !isDone(x.need)) return 'Beat the challenge before this one first.'; if (x.line && inLine(x) < x.line[1]) return `This one asks for ${rule(x)}. You have ${inLine(x)}.`; return x.size !== 3 && mine(5).length < 5 ? 'Fill your five starters first.' : ''; },
    fin: G => { const x = get(G.m.c); return { kind: 'pips', label: x ? x.n : 'Challenge', size: 1, from: 0, marks: [1], note: x ? isDone(x.id) ? 'Beaten already' : prizeWordOf(x) : '', bad: 'Play it again any time.' }; },
    sub: G => (x => x ? x.goals.length ? `${x.n}: ${text(x.id)}` : x.n : 'Challenge')(get(G.m.c)), after: (G, win) => win && G.goals ? G.goals.map(q => `${q.ok ? '\u2713' : '\u2717'} ${q.t}`).join('   ') : ''
  };
  // Only a spotlight changes the lineup, and a trio is the one of Triple Threat.
  Object.defineProperty(More.sk, 'team', { get: () => m => (get(m.c)?.size === 3 ? S.tt.map(i => BY[i]).map(tuned) : team(m)) });

  // ---------- the page ----------
  const pic = x => { if (x.line) { const c = owned().filter(c => Mark.IS[x.line[0]][1](c.id)).sort(better)[0] || mine(13)[0]; return c ? card(c, { sm: 1, a: 'view', ...(Mark.IS[x.line[0]][1](c.id) ? {} : { mk: { h: 'h', g: '9.5', o: '' }[x.line[0]] }) }) : prizeArt(x.prize); } const p = x.prize; return p.jordan !== undefined || p.sig ? Gear.face(Gear.item(`shoe:4:${pickBy(p.jordan !== undefined ? p.jordan + 11 : mon() + 3, Shoes.list.map((m, i) => m && (p.sig || Shoes.brands[Shoes.brand(i)] === 'Jordan') ? i : -1).filter(i => i > 0), 1)[0]}`)) : prizeArt(p); };
  function tile(x, i) {
    const d = isDone(x.id), lock = x.need && !isDone(x.need), size = x.size === 3 ? 'First to 21' : `${x.ql}-minute quarters`, who = x.who && BY[(star(x.who) || lent(x.who))?.id];
    return `<article class="chl ${d ? 'done' : ''} ${lock ? 'lock' : ''}" data-id="${x.id}"><div class="chl-p">${x.set === 'spot' && who ? card(who, { sm: 1, a: 'view' }) : pic(x)}</div><div class="chl-t"><small>${x.from ? esc(x.from) : 'Made for the app'}</small><h3>${esc(x.n)}</h3><b class="chl-g">${esc(x.goals.length ? x.goals.map(say).join(', ') + ' and win' : x.line ? `Win with ${rule(x)}` : 'Win the game')}</b>${x.near ? `<p>In NBA 2K23: ${esc(x.near)}. The box score does not list those, so two-point baskets count.</p>` : ''}<div class="chl-c"><span>${TTD[x.lv][0]}</span><span>${size}</span>${x.set === 'spot' && !star(x.who) ? '<span>Card lent to you</span>' : ''}</div>${x.line ? `<p class="chl-l ${inLine(x) >= x.line[1] ? 'ok' : ''}"><span class="bar"><i style="width:${Math.min(100, inLine(x) / x.line[1] * 100)}%"></i></span>${Math.min(inLine(x), x.line[1])} of ${x.line[1]} in your lineup</p>` : ''}<p class="chl-r">${esc(prizeWordOf(x)[0].toUpperCase() + prizeWordOf(x).slice(1))}</p></div><button class="${d ? '' : 'go'}" data-a="mode" data-k="sk" data-c="${x.id}" ${lock ? 'disabled' : ''}>${lock ? 'Locked' : d ? 'Play again' : 'Play'}</button></article>`;
  }
  const head = (t, k, sub) => { const s = SETS.find(x => x[0] === k), ids = s[1](), n = ids.filter(isDone).length; return `<div class="chl-h"><div><h2>${t}</h2><p>${sub}</p></div><div class="chl-n"><b>${n} of ${ids.length}</b><div class="bar"><i style="width:${n / ids.length * 100}%"></i></div><span>${cS().sets[setKey(k)] ? 'Finished' : `All: ${esc(prizeText(s[2]))}`}</span></div></div>`; };
  const open = x => !isDone(x.id) && !(x.need && !isDone(x.need)), left = () => all().filter(open).length;
  SUB.chal = 'play';
  V.chal = () => {
    const p = pickup(), g = sig(), G0 = foe(g);
    return `<div data-pane="Today" data-dot="${+!isDone(p.id)}"><section class="mhero chal" style="--bg:url(look/fx/mural_a.webp)"><div><img class="ml" src="look/fx/m_challenges.webp" alt="Challenges"><small>${esc(g.from || 'Signature challenge of the month')}</small><h1 class="mword">${esc(g.who)}</h1><p>The Signature challenge, once a month. Beat ${esc(g.foe.name)} on ${TTD[g.lv][0]} difficulty, five-minute quarters.</p><p class="mfacts"><b>${esc(prizeWordOf(g)[0].toUpperCase() + prizeWordOf(g).slice(1))}</b></p><div class="row"><button class="${isDone(g.id) ? '' : 'go'}" data-a="mode" data-k="sk" data-c="${g.id}">${isDone(g.id) ? 'Beaten, play again' : 'Take the challenge'}</button>${clock(nextMonth(), 'Next one in')}</div></div><div class="fan">${G0.cards.slice(0, 5).map(c => card(c)).join('')}</div></section>
      <div class="row sp mt"><h2>Pick-Up</h2>${clock(nextDay(), 'New game in')}</div><div class="chls one">${tile(p)}</div></div>
    <div data-pane="Spotlight">${head(spotSet().n, 'spot', `Each game stars one player, who has to be in your starting five. Use your own card, or the one lent to you for the game. New players in ${left0(nextMonth())}.`)}<div class="chls">${spots().map(tile).join('')}</div></div>
    <div data-pane="Skill">${head('Fundamentals', 'skill', 'Ten short lessons. Each one pays once.')}<div class="chls">${SK.map(tile).join('')}</div>${head('Limitless', 'limitless', 'Three harder ones with better packs.')}<div class="chls">${LL.map(tile).join('')}</div></div>
    <div data-pane="Collector">${head('Collector challenges', 'coll', 'What counts is the copy in your lineup: Holo, graded, or yours from the start.')}<div class="chls">${FN.map(tile).join('')}</div></div>
    <div data-pane="Jordan">${head('Jordan challenges', 'jordan', 'One for each season of NBA 2K23, once only on PlayStation 5. Beat one to open the next. Where no source names the opponent, it is ours.')}<div class="chls">${J.map(tile).join('')}</div></div>
    <div data-pane="Moments"><div class="chl-h"><div><h2>Moments</h2><p>Repeat a big night of a player and earn that card. The goals count in every mode.</p></div><div class="row"><button class="go" data-a="missionGroup" data-k="Moments">Open Moments</button><button data-a="missionGroup" data-k="Crossover">J. Cole and Jack Harlow</button></div></div><div class="cards">${Missions.all().filter(x => x.r.kind === 'moments').sort((a, b) => a.done - b.done).slice(0, 12).map(x => `<div>${card(BY[x.id], { cls: x.done ? '' : 'no' })}<p class="chl-m">${x.done ? 'Earned' : esc(x.details)}</p></div>`).join('')}</div></div>`;
  };
  const left0 = t => { const d = Math.ceil((t - NOW()) / DAY); return `${d} day${d === 1 ? '' : 's'}`; };
  return { all, get, text, count, say, left, isDone, rowsOf, state: cS, tidy, live: (G, s) => { const x = get(G.m.c); if (!x) return []; const rows = Object.values(s.players || {}).map(r => ({ ...r, fgm: parseInt(r.fg) || 0 })); return x.goals.map(q => { const r = count(q, rows, s.home || 0, s.away || 0), low = q[0] === 'foe' || q[1] === 'to'; return { t: say(q), pin: 1, v: low ? r.ok ? 1 : 0 : Math.min(1, r.v / q[2]), h: r.ok ? 1 : low ? 0 : r.v / q[2], note: `${r.v}${low ? '' : ` of ${q[2]}`}` }; }); } };
})();
