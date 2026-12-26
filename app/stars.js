'use strict';
// Limited events of NBA 2K23 that stand beside the seasonal ones: the week-long Player Takeovers, the Dark Matter a day of Season 8, and three parts of Bracket Busters.
// On record: a pack after every win in any mode but challenges and games with friends (McGrady 4 to 10 July 2023, then Kobe Bryant, then LeBron James); a Holo Dark Matter
// for a daily agenda all through Season 8; the mural of 15 pieces for Glen Rice; 15 Takeover agendas with a choice of two players. Days outside the original ones are ours.
const Star = (() => {
  const X = () => S.xt = S.xt || {}, MD = (y, [m, d], add = 0) => new Date(y, m - 1, d + add).getTime();

  // ---------- Player Takeover ----------
  const ST = [
    { k: 'tmac', n: 'Tracy McGrady', s: 'T-Mac', from: [7, 4], to: [7, 10], w: ['#5aa8ff', '#12266e', 'lightrays'], ids: ['K2315221', 'K2361698', 'K2315228', 'K2361697', 'K2315775', 'K2361696', 'K2362561', 'K2362247', 'K2362809'], pic: 'tmac' },
    { k: 'kobe', n: 'Kobe Bryant', s: 'Kobe', from: [7, 11], to: [7, 17], w: ['#ffc53d', '#3f1478', 'gold'], ids: ['K2361757', 'K2361629', 'K2361628', 'K2361627', 'K2361767', 'K2315761', 'K2362280', 'K2362901'] },
    { k: 'lebron', n: 'LeBron James', s: 'LeBron', from: [7, 18], to: [7, 24], w: ['#ff5a5a', '#43101c', 'flame3'], ids: ['K2361754', 'K2361477', 'K2361476', 'K2361475', 'K2361766', 'K2351013', 'K2315621', 'K2362158', 'K2362883'] }];
  const BACK = [22, 28], starBy = k => ST.find(x => x.k === k), cardsOf = x => x.ids.map(i => BY[i]).filter(Boolean).sort((a, b) => b.o - a.o || a.id.localeCompare(b.id));
  // The original days in July, else the fourth week of the month with one player after the other.
  function when(now = Date.now()) {
    const d = new Date(now), y = d.getFullYear(), L = [];
    for (let i = -1; i < 14; i++) { const b = new Date(y, d.getMonth() + i, 1), Y = b.getFullYear(), m = b.getMonth() + 1; if (m === 7) ST.forEach(x => L.push({ x, from: MD(Y, x.from), end: MD(Y, x.to, 1), real: 1 })); else L.push({ x: ST[modn(Y * 12 + m, 3)], from: MD(Y, [m, BACK[0]]), end: MD(Y, [m, BACK[1]], 1) }); }
    const w = L.find(e => now < e.end); return { ...w, id: w.x.k + new Date(w.from).toLocaleDateString('sv'), live: now >= w.from };
  }
  const odd = c => c.o < 90 ? 26 : c.o < 94 ? 20 : c.o < 95 ? 15 : c.o < 96 ? 12 : c.o < 98 ? 9 : c.o < 99 ? 5 : 3;
  const chance = (L, c) => odd(c) / L.reduce((a, y) => a + odd(y), 0) * 100, draw = L => { let t = Math.random() * L.reduce((a, c) => a + odd(c), 0); return L.find(c => (t -= odd(c)) < 0) || L[0]; };
  // The pack: one card, kept in S.held as x:<player>.
  const pack = key => { const x = starBy(key.slice(2)) || ST[0], c = cardsOf(x); return { id: 'x:' + x.k, n: `${x.s} Takeover Pack`, k: 1, gear: 1, kind: 'star', w: x.w, c, sc: 'takeover', roll: () => [draw(c)] }; };

  // ---------- a Dark Matter a day ----------
  const DM = { from: [6, 30], to: [8, 11] };
  const pool = () => pool.c || (pool.c = ALL.filter(c => c.g === 'dark' && !RewardCards[c.id])), tot = (x, k) => x.rows.reduce((a, r) => a + (r[k] || 0), 0), two = r => Math.max(0, (r.fgm || 0) - (r.tp || 0) - (r.fpm || 0)), tt = k => k === 'tt', dbl = r => ['pts', 'reb', 'ast', 'stl', 'blk'].filter(k => r[k] >= 10).length;
  const one = f => x => +x.rows.some(f);
  const DG = [
    ['Make 7 threes with one player in 2 games', 2, one(r => r.tp >= 7), 'lineup'], ['Score 30 with one player in 2 games', 2, one(r => r.pts >= 30), 'play'], ['Record a double-double in 3 games', 3, one(r => dbl(r) > 1), 'play'], ['Block 8 shots', 8, x => tot(x, 'blk'), 'play'],
    ['Win 3 Clutch Time games', 3, x => +(x.win && x.k === 'ct'), 'play'], ['Win 4 Triple Threat games', 4, x => +(x.win && tt(x.k)), 'tt'], ['Record 45 assists', 45, x => tot(x, 'ast'), 'play'], ['Grab 70 rebounds', 70, x => tot(x, 'reb'), 'play'],
    ['Win 2 Domination games by 10 or more', 2, x => +(x.win && x.d >= 10 && ['dom', 'leg'].includes(x.k)), 'play'], ['Get 10 steals', 10, x => tot(x, 'stl'), 'play'], ['Make 8 two-pointers with one player in 2 games', 2, one(r => two(r) >= 8), 'play'], ['Win 2 Unlimited games', 2, x => +(x.win && x.k === 'unl'), 'unl'], ['Record a triple-double', 1, one(r => dbl(r) > 2), 'play']];
  // With the new card in the lineup: more XP. J.R. Smith's threes and Tyrese Haliburton's double-double are on record.
  const FOLLOW = [['Get 10 assists in a game', r => r.ast >= 10], ['Make 7 threes in a game', r => r.tp >= 7], ['Score 30 in a game', r => r.pts >= 30], ['Grab 12 rebounds in a game', r => r.reb >= 12], ['Get a double-double', r => dbl(r) > 1]];
  const dmLive = (t = Date.now()) => { const d = new Date(t), y = d.getFullYear(); return t >= MD(y, DM.from) && t < MD(y, DM.to, 1) ? 2 : [0, 6].includes(d.getDay()) ? 1 : 0; };
  const dmNext = () => { let t = nextDay(); while (!dmLive(t + HOUR)) t += DAY; return t; };
  const dmCard = (n = dayNo()) => { const P = pool(); if (!P.length) return null; const r = Math.floor(n / P.length), L = pickBy(r * 7919 + 13, P, P.length); return L[modn(n, L.length)]; };
  const dmGoal = () => DG[modn(dayNo() * 5 + 2, DG.length)], dmS = () => { const s = X().dm; return s && s.d === today() ? s : { d: today(), n: 0, got: 0, xp: s?.xp || null }; };
  const dmDue = () => !!dmLive() && !dmS().got && dmS().n >= dmGoal()[1], xpNow = () => { const q = X().dm?.xp; return q && q.end > Date.now() && BY[q.id] ? q : null; }, XPN = 2, XPR = 400;

  // ---------- Bracket Busters: mural and Takeover agendas ----------
  const isPos = (...P) => r => P.includes(r.c.p) || P.includes(r.c.q), club = n => r => Take.teamOf(r.c) === TEAMS.indexOf(n), atLeast = g => c => GO.indexOf(c.g) >= GO.indexOf(g);
  const BR = [
    ['Get 4 blocks in a game', 1, x => +(tot(x, 'blk') >= 4), 'play', 'K2362293', 'K2362294'], ['Score 21 with one player in a Triple Threat game', 1, x => +(tt(x.k) && x.rows.some(r => r.pts >= 21)), 'tt', 'K2362312', 'K2362313'],
    ['Make 5 threes with a shooting guard in a game', 1, one(r => isPos(1)(r) && r.tp >= 5), 'lineup', 'K2362349', 'K2362350'], ['Score 27 with a Bulls player in a game', 1, one(r => club('Bulls')(r) && r.pts >= 27), 'lineup', 'K2362352', 'K2362351'],
    ['Score 23 and grab 8 rebounds with a power forward in a game', 1, one(r => isPos(3)(r) && r.pts >= 23 && r.reb >= 8), 'lineup', 'K2362366', 'K2362365'], ['Make 5 two-pointers with a center in 3 games', 3, one(r => isPos(4)(r) && two(r) >= 5), 'lineup', 'K2362369', 'K2362370', '10 points in the paint'],
    ['Win 4 Triple Threat games by 9 or more', 4, x => +(x.win && tt(x.k) && x.d >= 9), 'tt', 'K2362376', 'K2362375'], ['Make 10 four-pointers in Clutch Time', 10, x => x.k === 'ct' ? tot(x, 'fpm') : 0, 'play', 'K2362378', 'K2362377'],
    ['Win 3 Clutch Time games with 5 Diamond cards or better', 3, x => +(x.win && x.k === 'ct' && x.me.slice(0, 5).every(atLeast('diamond'))), 'lineup', 'K2362379', 'K2362380'], ['Grab 6 rebounds with a Wizards player in 4 games', 4, one(r => club('Wizards')(r) && r.reb >= 6), 'lineup', 'K2362393', 'K2362394', '6 defensive rebounds'],
    ['Grab 100 rebounds', 100, x => tot(x, 'reb'), 'play', 'K2362396', 'K2362395', '50 offensive rebounds'], ['Win 5 Domination or Unlimited games with 13 Pink Diamonds or better', 5, x => +(x.win && ['dom', 'leg', 'unl'].includes(x.k) && x.me.length > 12 && x.me.every(atLeast('pink'))), 'lineup', 'K2362401', 'K2362402'],
    ['Record 150 assists', 150, x => tot(x, 'ast'), 'play', 'K2362408', 'K2362407'], ['Get 20 steals', 20, x => tot(x, 'stl'), 'play', 'K2362410', 'K2362409'], ['Score 400 points', 400, x => tot(x, 'pts'), 'play', 'K2362423', 'K2362424']];
  const GLEN = 'K2362425', KAREEM = () => Object.keys(RewardCards).find(i => BY[i]?.n === 'Kareem Abdul-Jabbar' && RewardCards[i].kind === 'collect' && BY[i].g === 'dark'), ev = () => Fest.by('bracket'), brun = () => Fest.run(ev());
  const brS = () => { const w = brun(), s = X().br; return s && s.id === w.id ? s : { id: w.id, n: {}, got: {}, m: 0, d: '' }; }, brOwn = () => X().br = brS();
  const opened = i => { const w = brun(); return w.live && (w.ticket || Date.now() >= w.from + i * DAY - HOUR * 2); }, brHave = i => Math.min(BR[i][1], brS().n[i] || 0), brDue = i => opened(i) && brHave(i) >= BR[i][1] && !brS().got[i];
  const pieces = () => brun().ticket ? 3 : 1, mDue = () => brun().live && brS().m < 15 && brS().d !== today();
  const dayOf = id => BR.findIndex(b => b[4] === id || b[5] === id), hint = id => id === GLEN ? 'Put a piece into the mural every day of the event' : (i => i < 0 ? '' : `Takeover agenda ${i + 1}: ${BR[i][0]}`)(dayOf(id));

  // ---------- a finished game ----------
  // x: {k, win, d, me, rows: [{c, pts, ...}], m: the game's own settings, real}
  const counts = x => x.k !== 'sk' && x.k !== 'vs' && x.k !== 'on' && !x.m?.challenge && x.k !== 'archive';
  function played(x) {
    const say = [], w = when();
    if (w.live && x.win && counts(x)) { const s = X().st = X().st?.id === w.id ? X().st : { id: w.id, w: 0 }; s.w++; holdPack('x:' + w.x.k); say.push(`Player Takeover: a ${w.x.s} pack for the win.`); }
    if (dmLive()) { const s = dmS(), g = dmGoal(), n = s.got ? 0 : g[2](x); if (n) { const was = s.n >= g[1]; s.n = Math.min(g[1], s.n + n); X().dm = s; if (!was && s.n >= g[1]) say.push(`Today's Dark Matter agenda is complete.`); } }
    const q = xpNow(); if (q && q.n < XPN) { const c = BY[q.id], r = x.rows.find(r => r.c.id === q.id); if (r && FOLLOW[c.p][1](r) && ++q.n === XPN) { Missions.xp(XPR); S.xp += XPR; say.push(`${c.n}: ${XPR} XP.`); } }
    if (brun().live) { let k = 0; BR.forEach((b, i) => { if (!opened(i) || brS().got[i] || brHave(i) >= b[1]) return; const n = b[2](x); if (!n) return; const s = brOwn(); s.n[i] = Math.min(b[1], (s.n[i] || 0) + n); if (s.n[i] >= b[1]) k++; }); if (k) say.push(`Bracket Busters Takeover: ${k} agenda${k > 1 ? 's' : ''} complete.`); }
    return say.join(' ');
  }
  const badge = () => +dmDue() + (brun().live ? BR.filter((_, i) => brDue(i)).length + +mDue() : 0) + (S.held?.['x:' + when().x.k] || 0);

  // ---------- views ----------
  const bar = (v, n) => `<div class="bar"><i style="width:${Math.min(100, v / n * 100)}%"></i></div>`, flat = c => card(c, { a: 'nop' }).replace('<button', '<div').replace(/<\/button>$/, '</div>');
  const art = x => x.pic ? Real.shot(x.pic) : Real.scene('Takeover');
  function starBanner(big) {
    const w = when(), x = w.x, L = cardsOf(x), n = L.filter(c => S.own[c.id]).length, h = S.held?.['x:' + x.k] || 0;
    return `<section class="kbn pto ${w.live ? '' : 'off'}" style="--a:${x.w[0]};--b:${x.w[1]}"><img alt="" src="${art(x)}"><div class="pto-t"><small>${w.live ? 'Limited time event' : 'Next Player Takeover'}</small><h2>${esc(x.n)} Takeover</h2><p>Win a game in any mode, get a ${esc(x.s)} pack: one of ${L.length} ${esc(x.n)} cards, ${L[L.length - 1].o} to ${L[0].o} overall. Challenges and Head to Head do not count.</p><div class="row">${w.live ? `<span class="live">Live</span>${clock(w.end)}` : clock(w.from, 'Starts in')}<b>${n} of ${L.length} collected</b></div><div class="row">${h ? `<button class="go" data-a="heldopen" data-k="x:${x.k}">Open ${h > 1 ? `one of ${h} packs` : 'your pack'}</button>` : w.live ? '<button class="go" data-a="go" data-k="play">Play</button>' : ''}${big ? '' : `<button data-a="starpage" data-k="star">See the cards</button>`}</div></div>${x.pic ? '' : `<div class="pto-f">${L.slice(0, 3).map(flat).join('')}</div>`}</section>`;
  }
  function dayBanner(big) {
    const c = dmCard(), g = dmGoal(), s = dmS(), on = dmLive(), full = s.n >= g[1]; if (!c) return '';
    return `<section class="kbn dmd ${on ? '' : 'off'}"><img alt="" src="${Real.shot('daily')}"><div class="pto-t"><small>${on ? 'Only today' : 'Back at the weekend'}</small><h2>A Dark Matter a day</h2>${on ? `<p>Today: a Holo ${c.o} ${esc(c.n)} that stays with you. ${esc(g[0])}.</p>${s.got ? '<b class="ok">Yours. A new one tomorrow or at the next weekend.</b>' : bar(s.n, g[1])}<div class="row">${s.got ? '' : full ? '<button class="go" data-a="dmgo">Claim the card</button>' : `<button class="go" data-a="go" data-k="${g[3]}">${fmt(s.n)} of ${fmt(g[1])}, play</button>`}${clock(nextDay(), 'Ends in')}${big ? '' : '<button data-a="starpage" data-k="day">More</button>'}</div>` : `<p>Finish one agenda in a day and a Holo Dark Matter is yours. Every day from 30 June to 11 August, on Saturdays and Sundays the rest of the year.</p><div class="row">${clock(dmNext(), 'Next one in')}</div>`}</div>${on ? `<div class="pto-f one">${card(c, { mk: 'nh', a: 'view' })}</div>` : ''}</section>`;
  }
  let tab = 'star';
  const PG = {
    star: ['Player Takeover', () => { const w = when(), L = cardsOf(w.x); return starBanner(1) + `<div class="cards mt">${L.map(c => `<div>${card(c, { n: 1, cls: S.own[c.id] ? '' : 'no' })}<p class="chl-m">${chance(L, c).toFixed(1)}% per pack</p></div>`).join('')}</div><h2 class="mt">The three takeovers</h2><div class="pto-l">${ST.map(x => { const C = cardsOf(x), h = S.held?.['x:' + x.k] || 0; return `<article style="--a:${x.w[0]};--b:${x.w[1]}">${wrapArt(pack('x:' + x.k), 'sm')}<div><h3>${esc(x.n)}</h3><p>${x.from[1]} to ${x.to[1]} July${x.k === 'lebron' ? '' : ', as in 2023'}</p>${bar(C.filter(c => S.own[c.id]).length, C.length)}<small>${C.filter(c => S.own[c.id]).length} of ${C.length} cards</small>${h ? `<button data-a="heldopen" data-k="x:${x.k}">Open, ${h} left</button>` : ''}</div></article>`; }).join('')}</div><p class="fnote">NBA 2K23 held them in July 2023, a pack after every win for a week. LeBron James had one too, its dates are not on record. The chances are ours, and so is the fourth week of every other month, when one of the three comes back.</p>`; }],
    day: ['A Dark Matter a day', () => { const q = xpNow(), c = q && BY[q.id], L = pool().filter(c => S.own[c.id] && Mark.holo(c.id)).length; return dayBanner(1) + (q ? `<div class="kx">${card(c, { sm: 1, a: 'view' })}<div><h3>${esc(c.n)} at work</h3><p>${FOLLOW[c.p][0]} with ${esc(c.n)}, twice, for ${XPR} XP.</p>${bar(q.n, XPN)}<div class="row"><b>${q.n >= XPN ? 'Done' : `${q.n} of ${XPN}`}</b>${clock(q.end)}</div></div></div>` : '') + `<p class="fnote">All through Season 8 of NBA 2K23 an agenda a day brought a Holo version of an older Dark Matter that cannot be auctioned, and playing with it paid more XP. ${L ? `You have ${L} Holo Dark Matter${L > 1 ? 's' : ''}. ` : ''}The goals are ours, in the size of the ones on record.</p>`; }]
  };
  V.stars = () => `<div class="row tabs" role="tablist">${Object.entries(PG).map(([k, [n]]) => `<button role="tab" aria-selected="${tab === k}" data-a="starpage" data-k="${k}">${n}</button>`).join('')}</div>${PG[tab][1]()}`;
  SUB.stars = 'events'; After.stars = () => wantArt(tab === 'star' ? cardsOf(when().x) : [dmCard()]);

  // Pages inside the Bracket Busters event.
  const tabs = {
    mural: ['Mural', () => {
      const w = brun(), s = brS(), c = BY[GLEN], own = S.own[GLEN];
      return `<div class="bmu"><div class="bmu-w ${s.m >= 15 ? 'whole' : ''}" style="--poster:url(${Real.shot('mural')})">${Array.from({ length: 15 }, (_, i) => `<i class="${i < s.m ? 'on' : mDue() && i < s.m + pieces() ? 'due' : ''}" style="--x:${i % 5 * 25}%;--y:${(i / 5 | 0) * 50}%"><span>${i + 1}</span></i>`).join('')}</div><div class="bmu-t"><h2>A piece for every day</h2><p>Come by every day of the event and put a piece on the wall. Fifteen pieces and ${c.o} ${esc(c.n)} is yours.</p>${bar(s.m, 15)}<div class="row"><b>${s.m} of 15</b>${!w.live ? clock(w.from, 'Starts in') : s.m >= 15 ? own ? '<b class="ok">Complete</b>' : `<button class="go" data-a="brglen">Claim ${esc(c.n)}</button>` : mDue() ? `<button class="go" data-a="brpiece">Place ${pieces() > 1 ? 'three pieces' : "today's piece"}</button>` : clock(nextDay(), 'Next piece in')}</div>${card(c, { cls: own ? '' : 'no' })}<p class="fnote">In 2023 it was every weekday, and one missed day was the end of it. Here the event has a few days to spare${w.ticket ? ', and in a replay week every day brings three pieces' : ''}.</p></div></div>`;
    }],
    brt: ['Takeover', () => `<section class="kbn"><img alt="" src="${Real.shot('brtake')}"><h2>Two players, one choice</h2><p>A new agenda every day. Finish it and choose one of its two alumni. They stay open until the event ends.</p></section><div class="brt">${BR.map((b, i) => { const v = brHave(i), o = opened(i), g = brS().got[i], full = v >= b[1], P = [BY[b[4]], BY[b[5]]]; return `<article class="${g ? 'got' : full && o ? 'due' : o ? '' : 'shut'}"><em>${g ? '✓' : i + 1}</em><div class="brt-c">${P.map(c => card(c, { sm: 1, cls: S.own[c.id] ? '' : 'no' })).join('<i>or</i>')}</div><div class="brt-t"><b>${esc(b[0])}</b>${b[6] ? `<small>In NBA 2K23: ${b[6]}, which the box score does not show</small>` : ''}${bar(v, b[1])}</div>${g ? '' : full && o ? `<button class="go" data-a="brpick" data-i="${i}">Choose</button>` : o ? `<button data-a="go" data-k="${b[3]}" aria-label="Go and play: ${esc(b[0])}">${fmt(v)} / ${fmt(b[1])}</button>` : `<span class="dim">${brun().live ? `Opens ${new Date(brun().from + i * DAY + HOUR * 2).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}` : fmt(b[1])}</span>`}</article>`; }).join('')}</div>`],
    ins: ['Inserts', () => { const id = KAREEM(), r = id && RewardCards[id], s = id && Missions.status(id), L = r ? r.ids.map(i => BY[i]).filter(Boolean) : []; return id ? `<section class="kbn"><img alt="" src="${Real.shot('inserts')}"><h2>In packs, for three weeks</h2><p>${esc(r.text)} The prize is ${BY[id].o} ${esc(BY[id].n)}.</p><div class="row"><b>${s.value} of ${s.goal}</b>${s.done ? '<b class="ok">Owned</b>' : s.ready ? `<button class="go" data-a="missionClaim" data-id="${id}">Claim</button>` : s.locks?.length ? `<button data-a="lockin" data-id="${s.locks.join(',')}">Lock in ${s.locks.length}</button>` : '<button data-a="go" data-k="packs">Go to the packs</button>'}</div></section><div class="cards mt">${[BY[id], ...L].map(c => card(c, { n: 1, cls: S.own[c.id] ? '' : 'no' })).join('')}</div>` : ''; }]
  };
  // Playing a challenge or opening the choice of an agenda.
  Object.assign(A, {
    starpage: e => { tab = e.dataset.k; go('stars'); },
    dmgo: () => { if (!dmDue()) return; const c = dmCard(), s = dmS(), nw = !S.own[c.id]; X().dm = { ...s, got: 1, xp: { id: c.id, n: 0, end: Date.now() + 7 * DAY } }; add(c, 'nh', 1); num('holo'); num('dmday'); save(); hud(); softGo(view); Rw.show([{ k: 'card', n: 1, c, nw }], { title: `${c.o} ${c.n}`, sub: 'Holo, not for auction' }); },
    brpiece: () => { if (!mDue()) return; const s = brOwn(), n = Math.min(15 - s.m, pieces()); s.d = today(); s.m += n; save(); softGo(view); hud(); Snd.play('universal-reward', { v: .5 }); document.querySelectorAll('.bmu-w i.on').forEach((e, i, L) => { if (i >= L.length - n) e.classList.add('new'); }); if (s.m >= 15) toast('The mural is complete.'); },
    brglen: () => { if (brS().m < 15 || S.own[GLEN]) return; const c = BY[GLEN]; add(c, 'n'); num('mural'); save(); hud(); softGo(view); Rw.show([{ k: 'card', n: 1, c, nw: 1 }], { title: c.n, sub: 'The mural is complete' }); },
    brpick: e => { const i = +e.dataset.i; if (!brDue(i)) return; brOwn().got[i] = 1; num('pick'); Missions.xp(150); S.xp += 150; optS().unshift({ t: 'Bracket Busters: choose one', ids: [BR[i][4], BR[i][5]] }); save(); hud(); softGo(view); A.opt(); }
  });
  return { list: ST, when, pack, cardsOf, chance, played, badge, starBanner, dayBanner, dmLive, dmCard, dmGoal, dmState: dmS, dmDue, tabs, BR, brHave, brDue, brState: brS, hint, counts, pool };
})();
