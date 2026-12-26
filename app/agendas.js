'use strict';
// Agendas that arrive with something new: a themed one every Monday, and one with every pack that goes on sale, for as long as the pack stays.
// In NBA 2K23 a promo came with its agenda ("Get 25 assists with Dreamer Kyle Lowry", "Win a Triple Threat game using three of its players") and a pack or badge at the end.
// The goals here follow those; numbers and prizes are ours. Players are looked up in app/history.js where a week is about when or where they were drafted.
const Drop = (() => {
  const { game, sum, wins, mode, dbl } = Take.G, an = n => /^[AEIOU]/i.test(n) ? 'an' : 'a', H = f => c => (h => !!h && f(h))(hist(c));
  const W = (f, a, all) => ({ f, a, all });
  // [name, line, colour, mural, who]
  const WEEKS = [
    ['Nineties Night', 'Everyone who heard their name called between 1990 and 1999.', '#ff5fa8', 'mural_a', W(c => decade(c, 1990), 'a player drafted in the 90s', 'players drafted in the 90s')],
    ['World Tour', 'The players who came to the NBA from outside the USA.', '#4fd8ff', 'mural_c', W(abroad, 'a player from outside the USA', 'players from outside the USA')],
    ['First in Line', 'The first three names of every draft.', '#ffd24a', 'mural_e', W(c => drafted(c, 1, 3), 'a top three pick', 'top three picks')],
    ['Division Week', '', '#5fd04f', 'mural_b', null],
    ['Second Chances', 'Picked after 30th, or not picked at all.', '#ff8a4a', 'mural_d', W(lateOne, 'a player picked after 30th or undrafted', 'players picked after 30th or undrafted')],
    ['Eighties Classics', 'The drafts from 1980 to 1989.', '#c78bff', 'mural_f', W(c => decade(c, 1980), 'a player drafted in the 80s', 'players drafted in the 80s')],
    ['Young Guns', 'Drafted in 2018 or later.', '#7dffb0', 'mural_a', W(H(h => h.y >= 2018), 'a player drafted since 2018', 'players drafted since 2018')],
    ['Big Man Week', 'Power forwards and centers run the week.', '#ff6a5a', 'mural_c', W(c => c.p > 2, 'a big man', 'big men')],
    ['Millennium Class', 'The drafts from 2000 to 2009.', '#8fb4ff', 'mural_e', W(c => decade(c, 2000), 'a player drafted from 2000 to 2009', 'players drafted from 2000 to 2009')],
    ['Point Guard Week', 'The ball is in their hands.', '#5ff0ff', 'mural_b', W(c => c.p === 0 || c.q === 0, 'a point guard', 'point guards')],
    ['Before the Lottery', 'Drafted before 1980.', '#e2c08a', 'mural_d', W(H(h => h.y > 0 && h.y < 1980), 'a player drafted before 1980', 'players drafted before 1980')]
  ];
  const tt = k => k === 'tt' || k === 'roof', tot = (x, k) => x.rows.reduce((a, r) => a + (r[k] || 0), 0);
  // From the agendas of Season 2: a mode and what to do in it.
  const MODES = [
    { t: 'Get 6 steals in Triple Threat games', g: 6, f: x => tt(x.k) ? tot(x, 'stl') : 0, go: 'tt' },
    { t: 'Make 10 threes in Unlimited games', g: 10, f: x => x.k === 'unl' ? tot(x, 'tp') : 0, go: 'unl' },
    { t: 'Make 5 four-pointers in Clutch Time', g: 5, f: x => x.k === 'ct' ? tot(x, 'fpm') : 0, go: 'play' },
    { t: 'Win 3 Triple Threat games with three Diamond cards or better', g: 3, f: x => +(x.win && tt(x.k) && x.me.slice(0, 3).every(c => GO.indexOf(c.g) >= GO.indexOf('diamond'))), go: 'tt' },
    { t: 'Win 2 games with 13 Amethyst cards or better', g: 2, f: x => +(x.win && x.me.length > 12 && x.me.every(c => GO.indexOf(c.g) >= GO.indexOf('amethyst'))), go: 'lineup' },
    { t: 'Win 2 Limited games', g: 2, f: x => +(x.win && x.k === 'lim'), go: 'lim' },
    { t: 'Win 2 Draft games', g: 2, f: x => +(x.win && x.k === 'draft'), go: 'draft' }
  ];
  // New ones join from the week of 4 January 2027 on: a week that has begun keeps its goals, as progress goes by their place.
  const MODES2 = [...MODES,
    { t: 'Win 2 games with 3 graded cards in your lineup', g: 2, f: x => +(x.win && x.me.filter(c => Grade.of(c.id)).length > 2), go: 'grade' },
    { t: 'Win 3 games with 5 Original Owner cards in your lineup', g: 3, f: x => +(x.win && x.me.filter(c => Mark.first(c.id)).length > 4), go: 'lineup' }
  ];
  const team = (w, n, k) => ({ t: `Win ${n} game${n > 1 ? 's' : ''} with ${k > 1 ? `${k} ${w.all}` : w.a} in your lineup`, g: n, f: x => +(x.win && x.me.filter(w.f).length >= k), go: 'lineup' });
  const PAYW = [{ tok: 8 }, { mt: 2500 }, { pick: 1 }, { item: 1 }, { tok: 12 }, { spin: 1 }, { mt: 4000 }, { pack: 1 }], PAYP = [{ mt: 1000 }, { tok: 6 }, { pick: 1 }, { item: 2 }, { tok: 10 }];
  const named = (r, n) => typeof r.item === 'number' ? { item: Rot.badge(r.item, n) } : r, memo = {};
  function week(w) {
    const n = w - LS0, i = modn(n, WEEKS.length), T = WEEKS[i].slice(); if (!T[4]) { const D = Dom.DIV[modn(Math.floor(n / WEEKS.length), 6)], N = `${D[0]} Division players`; T[0] = `${D[0]} Division Week`; T[1] = D[2].map(t => TEAMS[t]).join(', ') + '.'; T[4] = W(c => D[2].includes(Take.teamOf(c)), `${an(D[0])} ${D[0]} Division player`, N); }
    const q = T[4], reb = T[0] === 'Big Man Week' || T[0] !== 'Point Guard Week' && n % 2, M = pickBy(w * 97 + 5, n < 3 ? MODES : MODES2, 3), G = [sum(q, 'pts', 150), sum(q, reb ? 'reb' : 'ast', reb ? 60 : 45), game(q, { pts: 25 }), M[0], team(q, 3, 5), M[1], dbl(q, 2), M[2]];
    return { key: 'w' + w, kind: 'w', n: T[0], d: T[1], c: T[2], bg: T[3], who: q, jobs: G.map((x, k) => ({ ...x, r: named(PAYW[k], w * 9 + k), xp: 1600 })), last: { promo: 1, tok: 40, item: Rot.badge(3, w + 77) } };
  }
  // What NBA 2K23 asked for with these packs, with its XP. Dunks and points in the paint are not in the box score: two-pointers stand in, a point in the paint being half of one.
  // [player, gem or '', text, goal, value of his line, XP]. They come after the goals every pack has, so nobody loses progress.
  const two = r => Math.max(0, (r.fgm || 0) - (r.tp || 0) - (r.fpm || 0)), at = (k, n) => r => +((k === 'two' ? two(r) : r[k] || 0) >= n), su = k => r => k === 'two' ? two(r) : r[k] || 0;
  const REC = {
    'Season 1 / Limitless': [['Scottie Barnes', '', 'Score 15 with # in 3 games', 3, at('pts', 15), 1000], ['Pau Gasol', '', 'Block 8 shots with #', 8, su('blk'), 1000], ['Stephen Curry', 'amethyst', 'Make 5 threes with Amethyst # in 3 games', 3, at('tp', 5), 1000], ['Rudy Gobert', '', 'Grab 6 rebounds with # in 2 games', 2, at('reb', 6), 1500], ['Zach LaVine', '', 'Score 60 points with #', 60, su('pts'), 1500], ['Stephen Curry', 'diamond', 'Make 20 threes with Diamond #', 20, su('tp'), 2000], ['Dominique Wilkins', '', 'Make 3 two-pointers with # in 4 games', 4, at('two', 3), 2500], ['Stephen Curry', 'pink', 'Make 25 threes with Pink Diamond #', 25, su('tp'), 3000]],
    'Season 8 / End Game': [['Luka Doncic', '', 'Make 4 threes with # in 3 games', 3, at('tp', 4), 5000], ['Paul George', '', 'Score 100 points with #', 100, su('pts'), 5000]],
    'Season 8 / Invincible': [['Devin Booker', '', 'Make 30 threes with #', 30, su('tp'), 3000], ['Danny Granger', '', 'Make 20 two-pointers with #', 20, su('two'), 3000], ['Anthony Edwards', '', 'Make 30 two-pointers with #', 30, su('two'), 3000]],
    'Season 8 / Season 8': [['Larry Johnson', '', 'Make 5 two-pointers with # in 2 games', 2, at('two', 5), 1500], ['Antawn Jamison', '', 'Score 7 with # in 2 games', 2, at('pts', 7), 1500]] };
  const rec = p => (REC[p.id] || []).map(([n, g, t, goal, f, xp], i) => { const c = p.c.find(c => c.n === n && (!g || c.g === g)); return c && { t: t.replace('#', n), g: goal, f: x => x.rows.filter(r => r.c.id === c.id).reduce((a, r) => a + f(r), 0), go: S.own[c.id] ? 'lineup' : 'packs', c, src: 1, r: { mt: 1000 + i * 250 }, xp }; }).filter(Boolean);
  function pack(id) {
    const p = pk(id), name = p.n, q = W(c => p.c.includes(c), `${an(name)} ${name} player`, `${name} players`), top = p.c[0], big = top.p > 2, sd = promos().indexOf(p) + 3;
    const G = [{ t: `Own ${an(name)} ${name} card`, g: 1, s: () => +p.c.some(c => S.own[c.id]), go: 'packs' }, sum(q, 'pts', 60), team(q, 2, 1), big ? sum(q, 'reb', 25) : top.p < 2 && sd % 2 ? sum(q, 'tp', 12) : sum(q, 'ast', 20), sd % 3 ? game(q, { pts: 25 }) : { t: `Win a Triple Threat game with two ${name} players`, g: 1, f: x => +(x.win && tt(x.k) && x.me.slice(0, 3).filter(q.f).length > 1), go: 'tt' }];
    return { kind: 'p', p, n: name, d: `Goals for the players of the ${name} pack, as long as it is on sale.`, c: p.w[0], jobs: G.map((x, k) => ({ ...x, r: named(PAYP[k], sd * 5 + k), xp: 1200 })).concat(rec(p)), last: { pk: p.id } };
  }
  const def = key => memo[key] || (memo[key] = key[0] === 'w' ? week(+key.slice(1)) : { ...pack(key.slice(1, key.lastIndexOf('@'))), key });

  // ---------- progress: S.drop = { key: { n: {goal: done}, got: {goal or 'all': 1}, end } } ----------
  const D = () => S.drop = S.drop || {}, blank = { n: {}, got: {} };
  // This week's agenda first, then those of the packs on sale. A pack that comes back starts a new one.
  const live = () => [{ key: 'w' + weekNo(), end: nextWeek() }, ...onSale().filter(x => !x.flash && !x.fest && x.p.c.length > 2).map(x => ({ key: `p${x.p.id}@${Math.round(x.end / DAY)}`, end: x.end }))];
  const st = key => S.drop?.[key] || blank, have = (key, i) => { const j = def(key).jobs[i]; return Math.min(j.g, j.s ? Math.max(j.s(), st(key).n[i] || 0) : st(key).n[i] || 0); }, full = (key, i) => have(key, i) >= def(key).jobs[i].g;
  const done = key => def(key).jobs.filter((_, i) => full(key, i)).length, due = key => { const s = st(key), J = def(key).jobs, L = J.map((_, i) => i).filter(i => full(key, i) && !s.got[i]); if (done(key) === J.length && !s.got.all) L.push('all'); return L; };
  const count = () => live().reduce((n, x) => n + due(x.key).length, 0), own = (key, end) => D()[key] = D()[key] || { n: {}, got: {}, end };
  const claim = (key, i) => { const x = live().find(q => q.key === key), s = own(key, x?.end), d = def(key); if (!due(key).includes(i)) return 0; s.got[i] = 1; const r = i === 'all' ? d.last : d.jobs[i].r, xp = i === 'all' ? 3200 : d.jobs[i].xp; payPrize(r, 1); Missions.xp(xp); S.xp += Math.round(xp / XF); return 1; };
  // Agendas that ran out: what was finished and not collected is paid now.
  function tidy() {
    let n = 0; const L = new Set(live().map(x => x.key)); for (const key of Object.keys(D())) if (!L.has(key) && !((S.drop[key].end || 0) > NOW())) { let ok = true; try { def(key); } catch { ok = false; } if (ok) { const s = S.drop[key]; def(key).jobs.forEach((j, i) => { if (!s.got[i] && (s.n[i] || 0) >= j.g) { s.got[i] = 1; payPrize(j.r, 1); n++; } }); if (!s.got.all && def(key).jobs.every((_, i) => s.got[i])) { payPrize(def(key).last, 1); n++; } } delete S.drop[key]; }
    return n;
  }
  // One finished game. x comes from the Takeover agendas: {k, win, me, rows: [{c, pts, ...}]}.
  function played(x) {
    const say = [], late = tidy(); if (late) say.push(`${late} finished goal${late > 1 ? 's' : ''} of an agenda that ended ${late > 1 ? 'were' : 'was'} paid.`);
    for (const { key, end } of live()) { const d = def(key), was = due(key).length; d.jobs.forEach((j, i) => { const n = j.f ? j.f(x) : 0; if (n && !full(key, i)) { const s = own(key, end); s.n[i] = (s.n[i] || 0) + n; } }); const n = due(key).length - was; if (n > 0) say.push(`${d.n} agenda: ${n} goal${n > 1 ? 's' : ''} complete.`); }
    return say.join(' ');
  }

  // ---------- pages ----------
  const fresh = key => !(S.dropSeen || []).includes(key), news = () => live().filter(x => fresh(x.key)), seen = K => { const L = live().map(x => x.key); const N = [...new Set([...(S.dropSeen || []), ...K])].filter(k => L.includes(k)); if (N.join() !== (S.dropSeen || []).join()) { S.dropSeen = N; save(); } };
  const goals = key => { const d = def(key), s = st(key); return `<div class="tk-g ${d.kind}">${d.jobs.map((j, i) => { const v = have(key, i), f = full(key, i), g = s.got[i]; return `<article class="${g ? 'got' : f ? 'due' : ''}"><div class="tk-p">${j.c && !g ? card(j.c, { sm: 1, a: 'view', cls: S.own[j.c.id] ? '' : 'no' }) : prizeIcon(j.r)}</div><div><b>${esc(j.t)}</b><small>${esc(prizeText(j.r))}, ${fmt(j.xp)} XP${j.src ? '<i class="lf-r" title="Known from NBA 2K23"></i>' : ''}</small><div class="bar"><i style="width:${v / j.g * 100}%"></i></div></div>${g ? '<em class="ok">✓</em>' : f ? `<button class="go" data-a="dropgoal" data-k="${esc(key)}" data-i="${i}">Claim</button>` : `<button data-a="go" data-k="${j.go}" aria-label="Go and play: ${esc(j.t)}">${fmt(v)} / ${fmt(j.g)}</button>`}</article>`; }).join('')}</div>`; };
  const pips = key => `<span class="tk-d">${def(key).jobs.map((_, i) => `<i class="${full(key, i) ? 'on' : ''}"></i>`).join('')}</span>`;
  const head = ({ key, end }) => { const d = def(key), n = d.jobs.length, k = done(key), s = st(key), all = due(key).includes('all'); return `<section class="dr-h ${d.kind}" style="--c:${d.c};${d.bg ? `--bg:url(look/fx/${d.bg}.webp)` : ''}"><div class="dr-a">${d.p ? wrapArt(d.p, 'sm') : `<span class="dr-w">${ALL.filter(d.who.f).sort(better).filter((c, i, L) => L.findIndex(x => x.n === c.n) === i).slice(0, 3).map(c => card(c, { sm: 1, a: 'nop' })).join('')}</span>`}</div><div><small>${d.kind === 'w' ? 'Agenda of the week' : 'Pack agenda'}${fresh(key) ? '<em class="nwt">New</em>' : ''}</small><h2>${esc(d.n)}</h2><p>${esc(d.d)}</p><div class="row">${pips(key)}<b>${k} of ${n}</b>${clock(end, 'Ends in')}</div></div><div class="dr-l"><div>${prizeIcon(d.last)}</div><b>${esc(prizeText(d.last))}</b>${s.got.all ? '<span class="ok">Claimed</span>' : all ? `<button class="go" data-a="dropgoal" data-k="${esc(key)}" data-i="all">Claim</button>` : `<span class="dim">for all ${n} goals</span>`}</div></section>`; };
  let openK = ''; const packsNow = () => live().slice(1);
  const weekPage = () => { const x = live()[0]; setTimeout(() => seen([x.key]), 50); return head(x) + goals(x.key); };
  const packPage = () => { const L = packsNow(); if (!L.some(x => x.key === openK)) openK = (L.find(x => due(x.key).length) || L[0])?.key || ''; const x = L.find(q => q.key === openK); setTimeout(() => seen([openK]), 50); return `<div class="dr-t" role="tablist" aria-label="Packs with an agenda">${L.map(y => { const d = def(y.key), n = due(y.key).length; return `<button role="tab" data-a="dropopen" data-k="${esc(y.key)}" aria-selected="${y.key === openK}" style="--c:${d.c}">${wrapArt(d.p, 'xs')}<span><b>${esc(d.n)}</b>${n ? `<em class="ok">${n} to claim</em>` : fresh(y.key) ? '<em class="nwt">New</em>' : ''}${pips(y.key)}</span></button>`; }).join('')}</div>${x ? head(x) + goals(x.key) : ''}`; };
  // For the pack market: how far the agenda of a pack is.
  const chip = p => { const x = packsNow().find(y => def(y.key).p === p); if (!x) return ''; const n = due(x.key).length; return `<button class="dr-c ${n ? 'due' : ''}" data-a="dropgo" data-k="${esc(x.key)}">${fresh(x.key) ? '<em class="nwt">New</em>' : ''}Agenda ${n ? `<b>${n} to claim</b>` : `<b>${done(x.key)} of ${def(x.key).jobs.length}</b>`}</button>`; };
  Object.assign(A, {
    dropgoal: e => { const i = e.dataset.i === 'all' ? 'all' : +e.dataset.i, key = e.dataset.k, b = snap(); if (!claim(key, i)) return; save(); hud(); softGo(view); Rw.show(gained(b), { title: i === 'all' ? `${def(key).n}, complete` : `${def(key).n} agenda`, sub: i === 'all' ? 'Every goal of the agenda' : def(key).jobs[i].t, quick: i !== 'all' }); },
    dropopen: e => { openK = e.dataset.k; again(); }, dropgo: e => { openK = e.dataset.k; if (!$('#modal').hidden) A.close(); agTab = openK[0] === 'w' ? 'w' : 'p'; go('agenda'); }
  });
  return { live, def, have, full, done, due, count, claim, played, tidy, news, weekPage, packPage, chip, week, st };
})();
