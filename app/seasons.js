'use strict';
// Seasonal events on the days NBA 2K23 held them, every year. Each has its own agendas, pieces of a picture, an exchange,
// packs on sale and cards that only it gives. A ticket opens one again for a week outside its days.
const Fest = (() => {
  // Agendas: [text, goal, what counts, where to play]. A word is one of the lifetime counters, a function looks at one finished game:
  // {k: mode, win, d: margin, rows: [{id,pts,reb,ast,stl,blk,tp,fpm}]}.
  const of = (...N) => r => { const c = BY[r.id]; return !!c && N.some(n => TH(c).includes(n)); };
  const one = f => x => +x.rows.some(f), all = (k, f = () => true) => x => x.rows.reduce((a, r) => a + (f(r) ? +r[k] || 0 : 0), 0);
  const game = (...K) => x => +K.includes(x.k), won = (...K) => x => +(x.win && K.includes(x.k)), EV = ['spot', 'flash', 'wk', 'boss'];
  const E = [
    { k: 'tip', n: 'Tip-Off', from: [9, 9], to: [9, 23], a: '#35d06e', b: '#1b2f9a', tex: 'arena_lights', deco: 'confetti', cur: ['Game ball', 'Game balls'], sets: ['Season 1 / Limitless', 'Season 1 / Shades Of', 'Season 1 / Destroyer'], pickOf: 'Season 1 / Limitless',
      d: 'NBA 2K23 opened its doors on 9 September. The first packs are back and a new season starts.', src: 0,
      t: [['Play 5 games', 5, 'play', 'play'], ['Win 3 Triple Threat games', 3, 'tt', 'tt'], ['Win 3 Clutch Time games', 3, 'ct', 'play'], ['Win 3 Domination games', 3, 'dom', 'play'], ['Score 25 with one player', 1, 'p25', 'play'], ['Record 40 assists', 40, 'ast', 'play'], ['Grab 60 rebounds', 60, 'reb', 'play'], ['Make 20 threes', 20, 'tp', 'play'], ['Win a game in NBA 2K23', 1, 'real', 'play']] },
    { k: 'night', n: 'The Long Night', from: [10, 28], to: [10, 31], a: '#a11be0', b: '#ff7a1a', tex: 'smoke', deco: 'bats', cur: ['Treat', 'Treats'], sets: ['Season 2 / Nightmare', 'Season 2 / S2: Eerie'], pickOf: 'Season 2 / Nightmare',
      d: 'Four nights of Halloween. Nightmare cards return, wins drop treats and Dennis Rodman waits for a challenger.', src: 1,
      t: [['Win 2 games', 2, 'win', 'play'], ['Win a Triple Threat game', 1, 'tt', 'tt'], ['Block 5 shots', 5, all('blk'), 'play'], ['Win a Clutch Time game', 1, 'ct', 'play'], ['Win a game with a Nightmare or Eerie player on the floor', 1, x => +(x.win && x.rows.some(of('Nightmare', 'Eerie'))), 'lineup'], ['Score 30 with one player', 1, one(r => r.pts >= 30), 'play']] },
    { k: 'turkey', n: 'Happy Thanksgiving', from: [11, 21], to: [11, 30], a: '#ff9a2e', b: '#7a2410', tex: 'gold', deco: 'leaves', cur: ['Plate', 'Plates'], sets: ['Season 2 / Ferocious', 'Season 2 / DREAMER', 'Season 2 / Main Event', 'Season 2 / Pioneers', 'Season 2 / Transcendent', 'Season 2 / Glitched', 'Season 2 / Nightmare'], pickOf: 'pd',
      d: 'Sixteen agendas, sixteen dishes. Bring them all to the table and a Pink Diamond is yours.', src: 1,
      t: [['Play 5 Clutch Time games', 5, game('ct'), 'play', 'Rolls'], ['Play 5 Triple Threat games', 5, game('tt'), 'tt', 'Corn'], ['Win 3 Triple Threat games', 3, 'tt', 'tt', 'Mac and Cheese'], ['Play 3 Limited games', 3, game('lim'), 'lim', 'Sweet Potatoes'], ['Play 3 event games', 3, 'ev', 'events', 'Bread'], ['Play 3 Domination games', 3, game('dom', 'leg'), 'play', 'Green Bean Casserole'], ['Win 3 Clutch Time games', 3, 'ct', 'play', 'Stuffing'], ['Play 3 Unlimited games', 3, game('unl'), 'unl', 'Turkey'],
        ['Make 7 threes in a game with a Ferocious player', 1, one(r => r.tp >= 7 && of('Ferocious')(r)), 'lineup', 'Mashed Potatoes'], ['Make 5 twos and grab 2 rebounds with a Nightmare player', 1, one(r => (r.fgm || 0) - (r.tp || 0) - (r.fpm || 0) >= 5 && r.reb >= 2 && of('Nightmare')(r)), 'lineup', 'Gravy'], ['Score 20 and block a shot with a Pioneers player', 1, one(r => r.pts >= 20 && r.blk >= 1 && of('Pioneers')(r)), 'lineup', 'Cranberry Sauce'], ['Get 40 points and 5 assists with a DREAMER player', 1, one(r => r.pts >= 40 && r.ast >= 5 && of('DREAMER')(r)), 'lineup', 'Pumpkin Pie'],
        ['Get 20 assists and 10 points with a Main Event player', 1, one(r => r.ast >= 20 && r.pts >= 10 && of('Main Event')(r)), 'lineup', 'Ham'], ['Score 50 with a Transcendent player', 1, one(r => r.pts >= 50 && of('Transcendent')(r)), 'lineup', 'Pecan Pie'], ['Make 10 threes in a game with a Glitched player', 1, one(r => r.tp >= 10 && of('Glitched')(r)), 'lineup', 'Salad'], ['Record 10 assists', 10, 'ast', 'play', 'Basketball']] },
    { k: 'xmas', n: 'Happy Holidays', from: [12, 13], to: [12, 30], a: '#e5323f', b: '#0f5a34', tex: 'bokeh', deco: 'snow', cur: ['Ornament', 'Ornaments'], sets: ['Season 3 / Tis the Season', 'Season 3 / Deck the Hall', 'Season 3 / Fire and Ice'], grand: 'K2361782',
      d: 'A new card behind a door every day. Collect all fifteen and Bam Adebayo joins you.', src: 1,
      t: [['Win 5 games', 5, 'win', 'play'], ['Win 3 Triple Threat games', 3, 'tt', 'tt'], ['Win 3 Clutch Time games', 3, 'ct', 'play'], ['Make 25 threes', 25, 'tp', 'play'], ['Grab 60 rebounds', 60, 'reb', 'play'], ['Record 50 assists', 50, 'ast', 'play'], ["Win 2 games with a Tis the Season or Deck the Hall player", 2, x => +(x.win && x.rows.some(of('Tis the Season', 'Deck the Hall'))), 'lineup'], ['Win a game by 15 or more', 1, 'by15', 'play'], ['Win 2 games in NBA 2K23', 2, 'real', 'play']] },
    { k: 'ny', n: "New Year's Resolution", from: [12, 31], to: [1, 12], a: '#f3d06a', b: '#3a2a9a', tex: 'galaxy', deco: 'fireworks', cur: ['Sparkler', 'Sparklers'], sets: ['Season 3 / Fireworks', "Season 3 / New Year's Resolution", 'Season 3 / Flash Forward'], pickOf: 'Season 3 / Flash Forward',
      d: 'Fireworks over the arena. Keep your resolutions, one agenda at a time, and look ahead with Flash Forward.', src: 0,
      t: [['Play 10 games', 10, 'play', 'play'], ['Win 3 games in NBA 2K23', 3, 'real', 'play'], ['Record 75 assists', 75, 'ast', 'play'], ['Grab 90 rebounds', 90, 'reb', 'play'], ['Get 15 steals', 15, all('stl'), 'play'], ['Record 2 double-doubles', 2, 'dd', 'play'], ['Win 5 Triple Threat games', 5, 'tt', 'tt'], ['Win 3 Unlimited games', 3, 'unlw', 'unl'], ['Score 23 with one player in 3 games', 3, one(r => r.pts >= 23), 'play']] },
    { k: 'lunar', n: 'Lunar New Year', from: [1, 13], to: [1, 26], a: '#ffcf4a', b: '#a3121c', tex: 'gold', deco: 'lanterns', cur: ['Red envelope', 'Red envelopes'], sets: ['Season 4 / Lunar New Year', 'Season 4 / Flight School'], grand: 'K2361880',
      d: 'Beat the ten captains of the festival. With all of them in your collection, Yi Jianlian follows.', src: 1,
      t: [['Win 8 games', 8, 'win', 'play'], ['Win 4 Triple Threat games', 4, 'tt', 'tt'], ['Win 4 Clutch Time games', 4, 'ct', 'play'], ['Score 88 points in one game', 1, x => +(x.pts >= 88), 'play'], ['Score 8 or more with five players in a game', 1, x => +(x.rows.filter(r => r.pts >= 8).length >= 5), 'play'], ['Win 2 games with a Lunar New Year player', 2, x => +(x.win && x.rows.some(of('Lunar New Year'))), 'lineup'], ['Record 60 assists', 60, 'ast', 'play'], ['Block 12 shots', 12, all('blk'), 'play'], ['Beat a boss', 1, won('boss'), 'tokens']] },
    { k: 'orbit', n: 'Out of Orbit', from: [1, 27], to: [2, 10], a: '#ff7ad0', b: '#19124a', tex: 'galaxy', deco: 'planets', cur: ['Star', 'Stars'], sets: ['Season 4 / Out of Orbit', 'Season 4 / Cosmic', 'Season 4 / Stellar', 'Season 4 / Eclipse'], grand: 'K2362010',
      d: 'Win streaks and long climbs for Baron Davis, Paul Pierce, Toni Kukoc and Willis Reed. All ten bring Ray Allen.', src: 1,
      t: [['Win 10 games', 10, 'win', 'play'], ['Win 5 games in a row', 5, 'streak', 'play'], ['Make 40 threes', 40, 'tp', 'play'], ['Make 5 four-pointers in Clutch Time', 5, 'fp', 'play'], ['Win 3 Unlimited games', 3, 'unlw', 'unl'], ['Win 4 Domination games', 4, 'dom', 'play'], ['Win 2 games with an Out of Orbit player', 2, x => +(x.win && x.rows.some(of('Out of Orbit'))), 'lineup'], ['Score 40 with one player', 1, one(r => r.pts >= 40), 'play'], ['Win 3 games by 5 or less', 3, 'close', 'play']] },
    { k: 'allstar', n: 'All-Star Showcase', from: [2, 11], to: [2, 24], a: '#5fa8ff', b: '#7a1fd0', tex: 'arena_lights', deco: 'stars', cur: ['Vote', 'Votes'], sets: ['Season 4 / All-Star 2023', 'Season 4 / All-Star Saturday 2023', 'Season 4 / All-Star Showcase'], grand: 'K2362101',
      d: 'The Saturday contests, the Sunday game and ten captains on the way to Russell Westbrook.', src: 1,
      t: [['Make 10 threes in one game', 1, x => +(x.rows.reduce((a, r) => a + (r.tp || 0), 0) >= 10), 'play'], ['Win 8 games', 8, 'win', 'play'], ['Record 80 assists', 80, 'ast', 'play'], ['Make 4 four-pointers in Clutch Time', 4, 'fp', 'play'], ['Win 3 event games', 3, 'evw', 'events'], ['Score 50 with one player', 1, one(r => r.pts >= 50), 'play'], ['Win 2 games with an All-Star player', 2, x => +(x.win && x.rows.some(of('All-Star'))), 'lineup'], ['Win a game by 15 or more', 1, 'by15', 'play'], ['Record a triple-double', 1, one(r => ['pts', 'reb', 'ast', 'stl', 'blk'].filter(k => r[k] >= 10).length > 2), 'play']] },
    { k: 'bracket', n: 'Bracket Busters', from: [3, 13], to: [3, 31], a: '#ff8b3d', b: '#143a7a', tex: 'cracks', deco: 'bracket', cur: ['Cut net', 'Cut nets'], sets: ['Season 5 / Bracket Busters', 'Season 5 / New Edition', 'Season 5 / Phenoms'], grand: 'K2362314',
      d: 'Thirty-five schools, thirty-five challenges. Win them all and Pete Maravich cuts down the net.', src: 1,
      t: [['Win 10 games', 10, 'win', 'play'], ['Win 6 games in a row', 6, 'streak', 'play'], ['Win 3 games by 5 or less', 3, 'close', 'play'], ['Win 5 event games', 5, 'evw', 'events'], ['Grab 120 rebounds', 120, 'reb', 'play'], ['Win 2 games with a Bracket Busters player', 2, x => +(x.win && x.rows.some(of('Bracket Busters'))), 'lineup'], ['Win 5 Triple Threat games', 5, 'tt', 'tt'], ['Record 4 double-doubles', 4, 'dd', 'play'], ['Win 3 games in NBA 2K23', 3, 'real', 'play']] },
    { k: 'playoffs', n: 'Playoffs', from: [4, 15], to: [5, 18], a: '#f0c040', b: '#12275e', tex: 'arena_lights', deco: 'confetti', cur: ['Ticket', 'Tickets'], sets: ['Season 6 / Playoffs', 'Season 6 / Hero', 'Season 6 / Heroic'], pickOf: 'Season 6 / Hero',
      d: 'Sixteen teams, one trophy. Playoffs cards grow with you, sixteen wins take you to the title.', src: 0,
      t: [['First round: win 4 games', 4, 'win', 'play'], ['Semifinals: win 8 games', 8, 'win', 'play'], ['Conference finals: win 12 games', 12, 'win', 'play'], ['The Finals: win 16 games', 16, 'win', 'play'], ['Complete an evolution', 1, 'evolve', 'evo'], ['Win 5 games in NBA 2K23', 5, 'real', 'play'], ['Win 3 games with a Playoffs card', 3, x => +(x.win && x.rows.some(r => BY[r.id] && SN(BY[r.id]).startsWith('Playoffs'))), 'lineup'], ['Score 30 with one player in 3 games', 3, one(r => r.pts >= 30), 'play'], ['Beat a boss', 1, won('boss'), 'tokens']] },
    { k: 'summer', n: 'Heatwave', from: [7, 1], to: [7, 18], a: '#ffb02e', b: '#a01f4a', tex: 'flame3', deco: 'sun', cur: ['Sunray', 'Sunrays'], sets: ['Season 7 / Heatwave', 'Season 7 / Splash Zone', 'Season 7 / En Fuego'], pickOf: 'Season 7 / Splash Zone',
      d: 'Blacktop weather. Splash Zone, En Fuego and Heatwave share the shelf while the summer lasts.', src: 0,
      t: [['Win 6 Triple Threat games', 6, 'tt', 'tt'], ['Win 6 Clutch Time games', 6, 'ct', 'play'], ['Make 50 threes', 50, 'tp', 'play'], ['Make 6 four-pointers in Clutch Time', 6, 'fp', 'play'], ['Win 5 games in a row', 5, 'streak', 'play'], ['Win 3 Unlimited games', 3, 'unlw', 'unl'], ['Score 35 with one player', 1, one(r => r.pts >= 35), 'play'], ['Block 15 shots', 15, all('blk'), 'play'], ['Win 3 event games', 3, 'evw', 'events']] }
  ];
  // One holiday card a day, the quick ones first.
  const DOOR = ['Jaylen Brown', 'Tom Chambers', 'Wendell Carter Jr.', 'James Harden', 'Michael Cooper', 'Deandre Ayton', 'Jerome Kersey', 'Mark Aguirre', 'Mike Miller', 'Jerry Stackhouse', 'Michael Redd', 'John Stockton', 'Bradley Beal', 'Glen Rice', 'Jaren Jackson Jr.'];
  // The Season 1 Pink Diamonds one of which was promised for a full table in 2022.
  const PDS = ['Stephen Curry', 'Dominique Wilkins', 'Blake Griffin', 'Khris Middleton', 'Joe Johnson', 'Ja Morant', 'Chris Bosh', 'Zion Williamson', 'Vince Carter', 'Michael Jordan', 'Jayson Tatum', 'Wilt Chamberlain', 'Damian Lillard', 'Kawhi Leonard', 'Kevin Garnett', 'Joel Embiid', 'Dwyane Wade'];
  const TICKET = 25, BONUS = 6, by = k => E.find(e => e.k === k);

  // ---------- the calendar ----------
  const at = (y, [m, d], add = 0) => new Date(y, m - 1, d + add).getTime();
  // The running edition of an event, or its next one.
  function when(e) {
    const now = NOW(), y = nowD().getFullYear(), over = e.to[0] < e.from[0] ? 1 : 0;
    for (const s of [y - 1, y, y + 1]) { const from = at(s, e.from), end = at(s + over, e.to, 1); if (now < end) return { id: e.k + s, from, end, live: now >= from }; }
  }
  const again = e => S.replay && S.replay.k === e.k && S.replay.end > NOW() ? { id: 'r' + S.replay.end, from: S.replay.end - 7 * DAY, end: S.replay.end, live: true, ticket: 1 } : null;
  const run = e => { const w = when(e); return w.live ? w : again(e) || w; };
  const live = () => E.filter(e => run(e).live);
  const day = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
  const span = e => `${e.from[1]}${e.from[0] === e.to[0] ? '' : ' ' + MON3[e.from[0] - 1]} – ${e.to[1]} ${MON3[e.to[0] - 1]}`, MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // ---------- progress, kept in the save next to the day, the week and the season ----------
  const key = e => 'f_' + e.k;
  function st(e) {
    const w = run(e), p = S.per[key(e)];
    if (!w.live) return p || { id: '', base: S.n, got: {}, n: {}, cur: 0, buy: {} };
    return p && p.id === w.id ? p : S.per[key(e)] = { id: w.id, base: Object.assign({}, S.n), got: {}, n: {}, cur: 0, buy: {} };
  }
  const tick = () => live().forEach(st);
  const have = (e, i) => { const p = st(e), c = e.t[i][2]; return Math.min(e.t[i][1], typeof c !== 'string' ? p.n[i] || 0 : c === 'streak' ? p.n.streak || 0 : (S.n[c] || 0) - (p.base[c] || 0)); };
  const full = (e, i) => have(e, i) >= e.t[i][1];
  const claimed = e => e.t.filter((_, i) => st(e).got[i]).length, due = e => run(e).live ? e.t.map((_, i) => i).filter(i => !st(e).got[i] && full(e, i)) : [];
  // For the reward archive: what an event has seen of a counter so far.
  const count = (k, c) => { const e = by(k), p = S.per && S.per[key(e)]; return !p || !run(e).live || p.id !== run(e).id ? 0 : c === 'streak' ? p.n.streak || 0 : (S.n[c] || 0) - (p.base[c] || 0); };
  let doorC; const doors = () => doorC || (doorC = DOOR.map(n => ALL.find(c => c.n === n && (RewardCards[c.id] || {}).group === 'Happy Holidays')).filter(Boolean));
  // Why an event card cannot be earned now. Empty when it can.
  function shut(id) {
    const r = RewardCards[id], e = r && r.event && by(r.event); if (!e) return '';
    const w = run(e); if (!w.live) return `Back on ${day(w.from)}`;
    if (e.k === 'xmas' && !w.ticket) { const i = doors().findIndex(c => c.id === id), t = w.from + i * DAY; if (i > 0 && NOW() < at(new Date(w.from).getFullYear(), [new Date(w.from).getMonth() + 1, new Date(w.from).getDate()], i)) return `Opens on ${day(t + HOUR * 2)}`; }
    return '';
  }

  // ---------- a finished game ----------
  let rows = [];
  const box = R => { rows = R; };
  function finish(G, win, a, b, real) {
    const x = { k: G.m.k, win, d: a - b, pts: a, rows }, say = []; rows = [];
    for (const e of live()) {
      const p = st(e), before = due(e).length, n = (win ? 3 : 1) * (real ? 2 : 1);
      e.t.forEach((t, i) => { if (typeof t[2] === 'function') p.n[i] = (p.n[i] || 0) + t[2](x); });
      p.n.now = win ? (p.n.now || 0) + 1 : 0; p.n.streak = Math.max(p.n.streak || 0, p.n.now);
      p.cur += n; const more = due(e).length - before;
      say.push(`${e.n}: ${amount(e, n)}${more > 0 ? ` and ${more} agenda${more > 1 ? 's' : ''} complete` : ''}.`);
    }
    return say.length ? ' ' + say.join(' ') : '';
  }
  const amount = (e, n) => `${fmt(n)} ${e.cur[n === 1 ? 0 : 1].toLowerCase()}`;
  // Open agendas a tracker over the game can follow.
  const goals = can => live().flatMap(e => e.t.map((t, i) => [t, i]).filter(([t, i]) => typeof t[2] === 'string' && can(t[2]) && !st(e).got[i] && !full(e, i)).map(([t, i]) => ({ kind: 'agenda', id: String(i), period: key(e), label: `${e.n}: ${t[0]}`, counter: t[2], target: t[1], season: st(e).id })));

  // ---------- exchange ----------
  const packOf = id => id && pk(id);
  const SHELF = e => [
    { id: 'tok', c: 8, m: 3, n: '24 tokens', pic: `<img alt="" src="${Real.icon('tokens')}">`, f: () => { S.tok += 24; } },
    { id: 'mt', c: 6, m: 5, n: '4,000 MT', pic: `<img alt="" src="${Real.icon('mt')}">`, f: () => { S.mt += 4000; } },
    { id: 'pack', c: 14, m: 5, n: `${packOf(e.sets[0]).n} pack`, pic: wrapArt(packOf(e.sets[0]), 'sm'), f: () => hold(e.sets[0]) },
    ...(e.sets[1] ? [{ id: 'pack2', c: 10, m: 5, n: `${packOf(e.sets[1]).n} pack`, pic: wrapArt(packOf(e.sets[1]), 'sm'), f: () => hold(e.sets[1]) }] : []),
    { id: 'badge', c: 16, m: 2, n: 'Hall of Fame badge', pic: `<span class="em">${CardView.emblem(24, 4)}</span>`, f: () => { const it = Gear.item('badge:4:' + rnd(64)); Gear.collect(it); return it; } },
    { id: 'shoe', c: 16, m: 1, n: 'Diamond shoe', pic: `<span class="em lv-diamond">${Gear.svg('shoe', 'diamond')}</span>`, f: () => { const it = Gear.item('shoe:4:' + (1 + rnd(8))); Gear.collect(it); return it; } },
    { id: 'opt', c: 30, m: 2, n: `${packOf(e.sets[0]).n} option pack`, pic: '<img alt="" src="look/fx/prize.webp">', sub: 'Five cards, keep one', f: () => option(`${packOf(e.sets[0]).n} Option Pack`, some(packOf(e.sets[0]).c, 5)) },
    // "Takeover Players Everywhere" of 2022: on these days the captains were in special packs. The only shelf with reward cards on it.
    ...(['tip', 'turkey'].includes(e.k) ? [{ id: 'take', c: 45, m: 1, n: 'Takeover option pack', pic: `<img alt="" src="${Real.logo('Takeover')}">`, sub: 'Contains reward cards. See three captains, keep one', f: () => option('Takeover Option Pack', some(Take.list(), 3)) }] : [])
  ];
  const hold = holdPack, option = (t, L) => { optS().push({ t, ids: L.map(c => c.id) }); };
  const some = (L, n) => { const one = L.filter((c, i) => L.findIndex(y => y.n === c.n) === i), fresh = one.filter(c => !S.own[c.id]); return pickBy(rnd(1e9), fresh.length >= n ? fresh : one, n); };
  const prizeSet = e => e.pickOf === 'pd' ? PDS.map(n => ALL.find(c => c.n === n && c.g === 'pink' && SN(c).startsWith('Season 1') && !RewardCards[c.id])).filter(Boolean) : packOf(e.pickOf).c;
  const grandText = e => e.grand ? 'an End Game Pack, 40 tokens and 3 Ascension picks' : `your choice of ${e.pickOf === 'pd' ? 'five Season 1 Pink Diamonds' : `five ${packOf(e.pickOf).n} cards`}, an End Game Pack and 40 tokens`;
  function finale(e) { hold(3, 1); S.tok += 40; if (e.grand) ascS().p += 3; else option(`${e.n}: choose a card`, some(prizeSet(e), 5)); st(e).grand = 1; }

  // ---------- pictures ----------
  // Every event has a poster of its own: its colours, its weather and three of its players.
  const image = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const rand = s => () => (s = (Math.imul(s ^ s >>> 15, 2246822519) + 2654435769) >>> 0) / 4294967296;
  const DECO = {
    snow(x, W, H, r) { for (let i = 0; i < 210; i++) { const s = r() ** 3 * 9 + 1.3; x.globalAlpha = .35 + r() * .6; x.fillStyle = '#fff'; x.filter = s > 6 ? 'blur(2px)' : 'none'; x.beginPath(); x.arc(r() * W, r() * H, s, 0, 7); x.fill(); } x.filter = 'none'; },
    confetti(x, W, H, r, e) { for (let i = 0; i < 150; i++) { x.save(); x.translate(r() * W, r() * H * .9); x.rotate(r() * 6); x.globalAlpha = .55 + r() * .45; x.fillStyle = [e.a, '#fff', '#ffd45b', '#ae82ff'][i % 4]; x.fillRect(0, 0, 5 + r() * 12, 4 + r() * 5); x.restore(); } },
    leaves(x, W, H, r) { for (let i = 0; i < 46; i++) { const s = 10 + r() * 26; x.save(); x.translate(r() * W, r() * H); x.rotate(r() * 6); x.globalAlpha = .5 + r() * .5; x.fillStyle = ['#ff9a2e', '#d4491c', '#ffc940', '#8c2a12'][i % 4]; x.beginPath(); x.moveTo(0, -s); x.quadraticCurveTo(s * .8, -s * .3, 0, s); x.quadraticCurveTo(-s * .8, -s * .3, 0, -s); x.fill(); x.strokeStyle = '#0004'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, -s * .8); x.lineTo(0, s * 1.3); x.stroke(); x.restore(); } },
    bats(x, W, H, r) { const m = x.createRadialGradient(W * .78, H * .24, 10, W * .78, H * .24, H * .3); m.addColorStop(0, '#fff3d0'); m.addColorStop(.55, '#ffc46a'); m.addColorStop(.58, '#ff9a2e55'); m.addColorStop(1, '#ff9a2e00'); x.fillStyle = m; x.fillRect(0, 0, W, H); for (let i = 0; i < 22; i++) { const s = 12 + r() * 34; x.save(); x.translate(W * (.35 + r() * .65), r() * H * .6); x.rotate(r() * .8 - .4); x.scale(s / 20, s / 20); x.fillStyle = '#0a0412'; x.globalAlpha = .75 + r() * .25; x.beginPath(); x.moveTo(0, -3); x.lineTo(3, -7); x.lineTo(4, -2); x.quadraticCurveTo(12, -12, 24, -4); x.quadraticCurveTo(17, -3, 16, 4); x.quadraticCurveTo(11, 0, 7, 5); x.quadraticCurveTo(3, 3, 0, 9); x.quadraticCurveTo(-3, 3, -7, 5); x.quadraticCurveTo(-11, 0, -16, 4); x.quadraticCurveTo(-17, -3, -24, -4); x.quadraticCurveTo(-12, -12, -4, -2); x.lineTo(-3, -7); x.closePath(); x.fill(); x.restore(); } },
    fireworks(x, W, H, r) { x.globalCompositeOperation = 'screen'; for (let i = 0; i < 9; i++) { const cx = W * (.3 + r() * .7), cy = H * (.06 + r() * .5), R = 60 + r() * 150, h = ['#ffd45b', '#ff5fa8', '#7ad7ff', '#b58cff', '#8dff9a'][i % 5]; for (let j = 0; j < 46; j++) { const a = j / 46 * 6.283 + r() * .06, q = R * (.7 + r() * .3), g = x.createLinearGradient(cx, cy, cx + Math.cos(a) * q, cy + Math.sin(a) * q); g.addColorStop(.1, h + '00'); g.addColorStop(1, h); x.strokeStyle = g; x.lineWidth = 2.4; x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx + Math.cos(a) * q * .7, cy + Math.sin(a) * q * .7, cx + Math.cos(a) * q, cy + Math.sin(a) * q + q * .14); x.stroke(); } } },
    lanterns(x, W, H, r) { for (let i = 0; i < 9; i++) { const s = 26 + r() * 34, cx = W * (.3 + i / 13 + r() * .04), cy = H * (.08 + r() * .34); x.strokeStyle = '#ffcf4a88'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, 0); x.lineTo(cx, cy - s); x.stroke(); const g = x.createRadialGradient(cx, cy, 2, cx, cy, s * 1.15); g.addColorStop(0, '#ffe9a0'); g.addColorStop(.35, '#ff5a2e'); g.addColorStop(1, '#8c0d14'); x.shadowColor = '#ff7a2e'; x.shadowBlur = 34; x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, s, s * .82, 0, 0, 7); x.fill(); x.shadowBlur = 0; x.fillStyle = '#ffcf4a'; x.fillRect(cx - s * .4, cy - s * .92, s * .8, s * .16); x.fillRect(cx - s * .4, cy + s * .76, s * .8, s * .16); x.fillRect(cx - 1.500, cy + s * .9, 3, s * .8); x.strokeStyle = '#ffcf4a77'; [.35, .72].forEach(k => { x.beginPath(); x.ellipse(cx, cy, s * k, s * .82, 0, 0, 7); x.stroke(); }); } },
    planets(x, W, H, r) { for (let i = 0; i < 130; i++) { x.globalAlpha = r(); x.fillStyle = '#fff'; x.fillRect(r() * W, r() * H, 1 + r() * 2.4, 1 + r() * 2.4); } x.globalAlpha = 1; [[.82, .24, 92, '#ffb86a', '#a02f6a', 1], [.46, .15, 34, '#8fe4ff', '#2b3aa8', 0], [.97, .66, 50, '#d9a4ff', '#4a1e8a', 0]].forEach(([a, b, s, p, q, ring]) => { const cx = W * a, cy = H * b, g = x.createRadialGradient(cx - s * .4, cy - s * .4, s * .1, cx, cy, s); g.addColorStop(0, p); g.addColorStop(1, q); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, s, 0, 7); x.fill(); if (ring) { x.strokeStyle = '#ffd9a0cc'; x.lineWidth = 9; x.beginPath(); x.ellipse(cx, cy, s * 1.75, s * .42, -.35, -.25, 3.4); x.stroke(); } }); },
    stars(x, W, H, r, e) { for (let i = 0; i < 34; i++) { const s = 8 + r() ** 2 * 60; x.save(); x.translate(W * r(), H * r() * .9); x.rotate(r()); x.globalAlpha = .25 + r() * .6; x.fillStyle = i % 3 ? '#fff' : e.a; x.beginPath(); for (let j = 0; j < 10; j++) { const q = j % 2 ? s * .42 : s; x.lineTo(Math.sin(j * .6283) * q, -Math.cos(j * .6283) * q); } x.fill(); x.restore(); } },
    bracket(x, W, H, r, e) { x.lineWidth = 5; x.strokeStyle = e.a; x.globalAlpha = .75; const draw = (x0, y, h, dir, n) => { if (!n) return; const w = 96 * dir; [y - h / 2, y + h / 2].forEach(q => { x.beginPath(); x.moveTo(x0 - w, q); x.lineTo(x0, q); x.lineTo(x0, y); x.lineTo(x0 + w * .2, y); x.stroke(); draw(x0 - w, q, h / 2, dir, n - 1); }); }; draw(W * .62, H * .5, H * .5, 1, 4); draw(W * .8, H * .5, H * .5, -1, 4); },
    sun(x, W, H) { const cx = W * .74, cy = H * .3; x.save(); x.translate(cx, cy); for (let i = 0; i < 24; i++) { x.rotate(6.283 / 24); x.fillStyle = i % 2 ? '#ffd45b55' : '#ff7a2e44'; x.beginPath(); x.moveTo(0, 0); x.lineTo(W, -70); x.lineTo(W, 70); x.fill(); } x.restore(); const g = x.createRadialGradient(cx, cy, 10, cx, cy, 170); g.addColorStop(0, '#fff8d8'); g.addColorStop(.6, '#ffd45b'); g.addColorStop(.62, '#ffb02e66'); g.addColorStop(1, '#ffb02e00'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  };
  const FRONT = ['snow', 'confetti', 'leaves'];
  function heroes(e) { const g = e.grand && BY[e.grand], L = packOf(e.sets[0]).c.concat(packOf(e.sets[1] || e.sets[0]).c), r = g ? [g] : []; for (const c of L) { if (r.length > 5) break; if (!r.some(y => y.n === c.n)) r.push(c); } return r; }
  async function paint(e) {
    const W = 1280, H = 720, cv = document.createElement('canvas'), x = cv.getContext('2d'), r = rand(e.k.length * 7919 + e.from[1]); cv.width = W; cv.height = H;
    const [tex, court, scene] = await Promise.all([image(`look/fx/${e.tex}.webp`), image('look/fx/court_night.webp'), image(Real.scene(Real.event(e.k)))]);
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, `color-mix(in srgb,${e.b} 80%,#07060f)`); g.addColorStop(.6, `color-mix(in srgb,${e.b} 60%,${e.a})`); g.addColorStop(1, `color-mix(in srgb,${e.a} 50%,#0b0917)`); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const cover = (i, a, m) => { if (!i) return; const s = Math.max(W / i.width, H / i.height); x.globalAlpha = a; x.globalCompositeOperation = m; x.drawImage(i, (W - i.width * s) / 2, (H - i.height * s) / 2, i.width * s, i.height * s); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; };
    if (scene) cover(scene, 1, 'source-over'); else { cover(court, .5, 'overlay'); cover(tex, .5, 'screen'); }
    x.save(); if (!scene && !FRONT.includes(e.deco)) DECO[e.deco](x, W, H, r, e); x.restore();
    const lit = x.createRadialGradient(W * .68, H * .55, 20, W * .68, H * .55, W * .42); lit.addColorStop(0, `color-mix(in srgb,${e.a} 60%,transparent)`); lit.addColorStop(1, 'transparent'); x.fillStyle = lit; x.fillRect(0, 0, W, H);
    const art = []; for (const c of heroes(e)) { if (art.length === 3) break; const a = await GameArt.of(c, 512); if (a) art.push(a); }
    art.map((a, i) => [a, i]).reverse().forEach(([a, i]) => { const h = H * (i ? .8 : .98), s = h / a.h * (a.k === 'g' ? .86 : 1), cx = W * [.68, .47, .89][i], y = H - a.h * s * (a.k === 'g' ? 1 : .9); x.save(); x.shadowColor = `color-mix(in srgb,${e.a} 70%,#000)`; x.shadowBlur = 40; if (i) x.filter = 'brightness(.72)'; x.drawImage(a.cv, cx - (a.mid) * s, y - a.y0 * s, a.cv.width * s, a.cv.height * s); x.restore(); });
    x.save(); if (FRONT.includes(e.deco)) DECO[e.deco](x, W, H, r, e); x.restore(); x.globalAlpha = 1;
    const sh = x.createLinearGradient(0, H * .6, 0, H); sh.addColorStop(0, '#07060f00'); sh.addColorStop(1, '#07060fe0'); x.fillStyle = sh; x.fillRect(0, 0, W, H);
    return new Promise(ok => cv.toBlob(b => ok(URL.createObjectURL(b)), 'image/jpeg', .86));
  }
  const posters = {}, poster = e => posters[e.k] || (posters[e.k] = paint(e).catch(() => { delete posters[e.k]; return ''; }));
  // Posters are painted one after the other once the page stands, so it opens at once.
  async function hang() { for (const el of [...document.querySelectorAll('[data-poster]')]) { if (!el.isConnected || el.dataset.hung) continue; const u = await poster(by(el.dataset.poster)); if (u && el.isConnected) { el.dataset.hung = 1; el.style.setProperty('--poster', `url(${u})`); } } }
  const look = e => `data-poster="${e.k}" style="--ea:${e.a};--eb:${e.b}"`;
  const COIN = { snow: 'M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M12 7l-2.500-2.500M12 7l2.500-2.500M12 17l-2.500 2.500M12 17l2.500 2.500', other: 'M12 3l2.600 5.900 6.400.6-4.800 4.300 1.400 6.200-5.600-3.300L6.400 20l1.400-6.200L3 9.500l6.400-.6z' };
  const chip = (e, n) => `<span class="fcoin" style="--ea:${e.a};--eb:${e.b}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${COIN[e.deco] || COIN.other}"/></svg><b>${fmt(n)}</b></span>`;

  // ---------- views ----------
  let open = '', tab = 'tasks';
  const shown = () => by(open) || live()[0] || E.slice().sort((a, b) => when(a).from - when(b).from)[0];
  const status = e => { const w = run(e); return w.live ? `<span class="live">${w.ticket ? 'Replay' : 'Live'}</span>${clock(w.end)}` : `<span class="fsoon">${day(w.from)}</span>${clock(w.from, 'Starts in')}`; };
  // The event's own logo from NBA 2K23, else the logos of the sets it brings back.
  const sign = (e, small) => { const r = Real.event(e.k); return r ? `<span class="fsign w"><i class="rb" style="background-image:url(${Real.scene(r)})"></i><img class="rl" src="${Real.word(r)}" alt="${esc(e.n)}"></span>` : small ? '' : `<span class="fsets">${e.sets.map(packOf).filter(Boolean).map(p => Real.logo(p.n)).filter(Boolean).slice(0, 3).map(u => `<span class="fsign s">${Real.pic(u)}</span>`).join('')}</span>`; };
  function banner(e, o = {}) {
    const w = run(e), n = due(e).length;
    return `<section class="fban ${o.big ? 'big' : ''} ${w.live ? '' : 'off'}" ${look(e)}><div class="fb-t"><div class="row">${status(e)}</div>${sign(e)}<h2>${esc(e.n)}</h2><p>${esc(e.d)}</p>${w.live ? `<div class="fb-n"><span><b>${claimed(e)} of ${e.t.length}</b>pieces</span>${Life.festDue(e) ? `<span><b>${Life.festDue(e)}</b>to claim</span>` : ''}<span>${chip(e, st(e).cur)}${esc(e.cur[1].toLowerCase())}</span></div>` : ''}${o.big ? '' : `<div class="row"><button class="go" data-a="fest" data-k="${e.k}">${n ? `Claim ${n} piece${n > 1 ? 's' : ''}` : w.live ? 'Open event' : 'Look inside'}</button></div>`}</div></section>`;
  }
  // The year at a glance, next event first.
  const year = () => `<div class="fyear">${E.slice().sort((a, b) => run(b).live - run(a).live || when(a).from - when(b).from).map(e => { const w = run(e); return `<button class="fy ${w.live ? 'on' : ''}" data-a="fest" data-k="${e.k}" ${look(e)}><small>${w.live ? 'Live now' : span(e)}</small>${sign(e, 1)}<b>${esc(e.n)}</b><span>${w.live ? left(w.end) + ' left' : `in ${Math.ceil((w.from - NOW()) / DAY)} days`}</span></button>`; }).join('')}</div>`;
  const cardsOf = e => Object.keys(RewardCards).filter(i => RewardCards[i].event === e.k && i !== e.grand && !['pick', 'mural'].includes(RewardCards[i].kind));
  const TABS = {
    tasks: ['Agendas', e => {
      const p = st(e), w = run(e), k = e.t.length, cols = k === 16 ? 4 : k === 6 ? 3 : 3, rows = k / cols, got = claimed(e);
      return `<div class="fgrid"><div class="mural ${got === k ? 'whole' : ''}" ${look(e)} data-c="${cols}">${e.t.map((t, i) => `<i class="${p.got[i] ? 'on' : full(e, i) && w.live ? 'due' : ''}" style="--x:${cols > 1 ? i % cols / (cols - 1) * 100 : 0}%;--y:${rows > 1 ? (i / cols | 0) / (rows - 1) * 100 : 0}%;--c:${cols};--r:${rows}"><span>${i + 1}</span></i>`).join('')}</div>
      <div class="ftasks ${k > 9 ? 'many' : ''}">${e.t.map((t, i) => { const v = have(e, i), ok = p.got[i], f = v >= t[1]; return `<article class="${ok ? 'got' : f && w.live ? 'due' : ''}"><em>${ok ? '✓' : i + 1}</em><div><b>${esc(t[0])}</b>${t[4] ? `<small>${esc(t[4])}</small>` : ''}<div class="bar"><i style="width:${ok ? 100 : v / t[1] * 100}%"></i></div></div>${ok ? '' : f && w.live ? `<button class="go" data-a="festtask" data-k="${e.k}" data-i="${i}">Claim</button>` : w.live ? `<button data-a="go" data-k="${t[3]}" aria-label="Go and play: ${esc(t[0])}">${fmt(v)} / ${fmt(t[1])}</button>` : `<span class="dim">${fmt(t[1])}</span>`}</article>`; }).join('')}</div></div>
      <div class="fprize ${got === k && !p.grand && w.live ? 'due' : ''}"><img alt="" src="look/fx/prize.webp"><div><h3>The whole picture</h3><p>Every agenda adds a piece and ${amount(e, BONUS)}. The last piece brings ${esc(grandText(e))}.</p></div>${p.grand ? '<b class="ok">Claimed</b>' : `<button class="go" data-a="festgrand" data-k="${e.k}" ${got === k && w.live ? '' : 'disabled'}>${got} of ${k} pieces</button>`}</div>`; }],
    more: ['More agendas', e => Life.festPage(e)],
    cards: ['Event cards', e => {
      const L = e.k === 'xmas' ? doors().map(c => c.id) : cardsOf(e), g = e.grand && Missions.status(e.grand), n = L.filter(i => S.own[i]).length, w = run(e);
      const head = g ? `<div class="fgrand">${card(BY[e.grand], { n: 1, cls: S.own[e.grand] ? '' : 'no' })}<div><small>Collect them all</small><h2>${BY[e.grand].o} ${esc(BY[e.grand].n)}</h2><p>${esc(g.r.text)}</p><div class="bar big"><i style="width:${g.value / g.goal * 100}%"></i></div><div class="row"><b>${g.value} of ${g.goal}</b>${g.done ? '<b class="ok">Owned</b>' : g.ready ? `<button class="go" data-a="missionClaim" data-id="${e.grand}">Claim ${esc(BY[e.grand].n)}</button>` : ''}</div></div></div>` : '';
      if (e.k === 'xmas') return head + `<div class="doors">${L.map((id, i) => { const t = Missions.status(id), c = BY[id], shutD = w.live && t.shut && !t.done; return `<article class="door ${shutD ? 'shut' : ''} ${t.ready ? 'due' : ''}"><em>${i + 1}</em>${shutD ? `<div class="wrapped"><img alt="" src="look/fx/prize.webp"><span>${esc(t.shut)}</span></div>` : `${card(c, { sm: 1, cls: S.own[id] ? '' : 'no' })}<div><b>${esc(c.n)}</b><p>${esc(t.r.text)}</p>${t.done ? '<b class="ok">Owned</b>' : t.ready ? `<button class="go" data-a="missionClaim" data-id="${id}">Claim</button>` : `<div class="bar"><i style="width:${t.value / t.goal * 100}%"></i></div><small>${w.live ? `${fmt(t.value)} of ${fmt(t.goal)}` : esc(t.shut)}</small>`}</div>`}</article>`; }).join('')}</div>`;
      if (!L.length) return head + Beyond.evPage(e) + `<p>These sets are on the shelf during the event.</p>${shelf(e)}`;
      const T = L.map(id => Missions.status(id)).sort((a, b) => b.ready - a.ready || a.done - b.done), size = 9, last = Math.ceil(T.length / size) - 1; page = Math.min(page, last);
      return head + Beyond.evPage(e) + `<div class="row sp"><p>${n} of ${L.length} in your collection. Only this event gives them.</p>${last > 0 ? pager(page, last, 'festpage') : ''}</div><div class="mission-grid">${T.slice(page * size, page * size + size).map(t => Missions.tile(t.id)).join('')}</div>`; }],
    shop: ['Exchange', e => { const p = st(e), w = run(e); return `<p>Every game played during the event pays ${esc(e.cur[1].toLowerCase())}: 1 for a loss, 3 for a win, twice that in NBA 2K23. Agendas pay ${BONUS} each.</p><div class="fshop">${SHELF(e).map(x => { const leftN = x.m - (p.buy[x.id] || 0); return `<article><div class="fs-pic">${x.pic}</div><h3>${esc(x.n)}</h3><small>${x.sub ? x.sub + ', ' : ''}${leftN ? `${leftN} left` : 'Sold out'}</small><button class="${leftN && p.cur >= x.c && w.live ? 'go' : ''}" data-a="festbuy" data-k="${e.k}" data-i="${x.id}" ${leftN && p.cur >= x.c && w.live ? '' : 'disabled'}>${chip(e, x.c)}</button></article>`; }).join('')}</div>`; }],
    packs: ['Packs', e => shelf(e)]
  };
  const tabsOf = e => e.k === 'bracket' ? { tasks: TABS.tasks, more: TABS.more, ...Star.tabs, cards: ['35 alumni', TABS.cards[1]], shop: TABS.shop, packs: TABS.packs } : TABS;
  const shelf = e => { const w = run(e), T = sale().filter(x => x.fest === e.k); return w.live ? `<div class="pks mt">${T.map(packCard).join('')}</div>` : `<div class="cal mt">${e.sets.map(packOf).filter(Boolean).map(p => `<button data-a="pkset" data-k="${esc(p.id)}">${wrapArt(p, 'xs')}<span><b>${esc(p.n)}</b>Season ${p.se}<br>${p.c.length} cards</span></button>`).join('')}</div>`; };
  const pager = (...a) => Shell.pager(...a);
  // Packs of the running events, three of them a day.
  function sale() {
    return live().flatMap(e => { const w = run(e), n = e.sets.length, L = Array.from({ length: Math.min(3, n) }, (_, i) => e.sets[n > 3 ? modn(dayNo() + i, n) : i]).map(packOf).filter(Boolean); return L.map(p => ({ p, end: n > 3 ? Math.min(w.end, nextDay()) : w.end, tag: e.n, fresh: 0, f: p.theme ? ['one', 'dlx', 'b10'] : ['one', 'dlx', 'b10', 'b20'], fest: e.k })); });
  }
  let page = 0;
  V.fest = () => {
    tick0(); const e = shown(), w = run(e); open = e.k;
    return `<div class="festp" ${look(e)}>${banner(e, { big: 1 })}<div class="row sp ftabs"><div class="row tabs" role="tablist">${Object.entries(tabsOf(e)).filter(([k]) => k !== 'cards' || e.grand || cardsOf(e).length).map(([k, [n]]) => `<button role="tab" aria-selected="${tab === k}" data-a="festtab" data-k="${k}">${n}${(d => d ? `<em class="dot">${d}</em>` : '')(k === 'tasks' ? due(e).length : k === 'more' ? Life.festDue(e) : 0)}</button>`).join('')}</div>${w.live ? '' : `<button data-a="festopen" data-k="${e.k}" ${S.tok < TICKET ? 'disabled' : ''}>Open it for a week, ${TICKET} tokens</button>`}</div>${(tabsOf(e)[tab] || TABS.tasks)[1](e)}<p class="fnote">${e.src ? 'Dates, cards and most agendas follow the 2022 and 2023 event. Offline play replaces its online games.' : 'The cards and their season are those of NBA 2K23. The agendas are made for MyTEAM Revival.'}</p></div>`;
  };
  SUB.fest = 'events'; After.fest = hang;
  Object.assign(A, {
    fest: e => { open = e.dataset.k; tab = e.dataset.t || 'tasks'; page = 0; go('fest'); if (!$('#modal').hidden) $('#modal').hidden = true; },
    festtab: e => { tab = e.dataset.k; page = 0; again0(); }, festpage: e => { page = +e.dataset.i; again0(); },
    festtask: e => { const f = by(e.dataset.k), i = +e.dataset.i; if (!due(f).includes(i)) return; const b = snap(); st(f).got[i] = 1; st(f).cur += BONUS; Missions.xp(200 * XF); S.xp += 200; save(); again0(); Rw.show(gained(b), { title: 'Piece added', sub: `${f.t[i][4] || f.t[i][0]}, ${amount(f, BONUS)}`, quick: 1 }); },
    festgrand: e => { const f = by(e.dataset.k); if (st(f).grand || claimed(f) < f.t.length || !run(f).live) return; const b = snap(); finale(f); save(); again0(); Rw.show(gained(b), { title: f.n + ' complete', sub: 'The whole picture' }).then(() => { if (optS().length && !f.grand) A.opt(); }); },
    festbuy: e => { const f = by(e.dataset.k), x = SHELF(f).find(y => y.id === e.dataset.i), p = st(f); if (!x || !run(f).live || p.cur < x.c || (p.buy[x.id] || 0) >= x.m) return; CourtUI.review(`Trade for ${x.n}?`, `${amount(f, x.c)} of your ${amount(f, p.cur)}.`, null, 'Trade', () => { if (p.cur < x.c) return; const b = snap(); p.cur -= x.c; p.buy[x.id] = (p.buy[x.id] || 0) + 1; const it = x.f(); save(); hud(); again0(); if (it) openPack(Object.assign(Gear.wrap(it.type === 'badge' ? 'elite' : 'shoes'), { n: x.n }), [it], { pack: 1 }); else if (['opt', 'take'].includes(x.id)) A.opt(); else Rw.show(gained(b), { title: x.n, sub: f.n, quick: 1 }); }); },
    festopen: e => { const f = by(e.dataset.k); if (run(f).live) return; const other = S.replay && S.replay.end > NOW() && by(S.replay.k); if (other) return toast(`${other.n} is still open. One replay at a time.`, 1); CourtUI.review(`Open ${f.n} for a week?`, `Costs ${TICKET} tokens. Its agendas start from zero, its packs go on sale and its cards can be earned for seven days.`, null, 'Open event', () => { if (!spend(TICKET)) return; S.replay = { k: f.k, end: NOW() + 7 * DAY }; delete S.per[key(f)]; tick(); save(); hud(); again0(); Snd.play('universal-reward', { v: .5 }); }); }
  });
  const again0 = () => { const y = Shell.y(); go(view); Shell.to(y); };
  const badge = () => live().reduce((n, e) => n + due(e).length + Life.festDue(e) + (claimed(e) === e.t.length && !st(e).grand ? 1 : 0), 0) + (live().some(e => e.k === 'xmas') ? doors().filter(c => Missions.status(c.id).ready).length : 0);
  const next = () => E.slice().sort((a, b) => when(a).from - when(b).from)[0];
  return { next, list: E, live, run, tick, shut, count, box, finish, goals, banner, year, sale, hang, badge, status, due, doors, st, pager, by };
})();
