'use strict';
// Takeover rewards. In NBA 2K23 a new captain took over every week: a week-long agenda with a pack for every goal and the captain for
// all of them. The same captain was in the Vault, in the Clutch Time prizes and, with six Limited rings, in an option pack.
// The captains of an event (Lunar New Year, Out of Orbit, All-Star Showcase, Dennis Rodman) stay with their event.
const Take = (() => {
  const TICKET = 15;
  let listC, avL; const every = () => listC || (listC = Object.keys(RewardCards).filter(id => RewardCards[id].kind === 'takeover' && RewardCards[id].club !== undefined && BY[id]).map(id => BY[id]).sort((a, b) => a.s - b.s || a.id.localeCompare(b.id))), list = () => { if (!S?.career) return every(); if (avL?.n !== AV().length) avL = { n: AV().length, L: every().filter(Car.out) }; return avL.L; };
  // In a career the captains of the running season take turns, two weeks for none of them.
  const of = w => { if (S?.career && !Car.over()) { const s = (Car.season() - 1) * Car.LEN, L = every().filter(c => Car.relDay(c) === s), P = L.length ? L : list(); return P[modn(w - weekNo() + Math.floor((Car.day() - 1) / 7), P.length)]; } return list()[modn(w - LS0, list().length)]; }, cap = () => of(weekNo()), club = c => RewardCards[c.id].club;
  // The franchise a card plays for: its team, or for retired players the team of its set or reward.
  const teamC = {}; const teamOf = c => teamC[c.id] ??= c.t < 30 ? c.t : ((r, n) => r?.club ?? r?.team ?? TEAMS.findIndex(t => n.endsWith(' ' + t)))(RewardCards[c.id], SN(c));

  // ---------- goals ----------
  // f looks at one finished game: {k: mode, win, rows: [{c, pts, reb, ast, stl, blk, tp, fgm, fpm}], me: my lineup}.
  const WHO = { any: ['one player', () => true] }; const POSN = ['a point guard', 'a shooting guard', 'a small forward', 'a power forward', 'a center'], POSP = ['point guards', 'shooting guards', 'small forwards', 'power forwards', 'centers'], ST = { pts: 'points', reb: 'rebounds', ast: 'assists', stl: 'steals', blk: 'blocks', tp: 'threes', two: 'two-pointers' };
  const val = (r, k) => k === 'two' ? Math.max(0, (r.fgm || 0) - (r.tp || 0) - (r.fpm || 0)) : r[k] || 0, an = n => /^[AEIOU]/.test(n) ? 'an' : 'a', one1 = t => TEAMS[t] === 'Trail Blazers' ? 'Trail Blazer' : TEAMS[t];
  // who: {t: franchise} or {p: position} or nothing
  // or {f: which cards, a: 'a rookie', all: 'rookies'}
  const is = w => r => !w || w.f ? !w || w.f(r.c) : (w.t === undefined || teamOf(r.c) === w.t) && (w.p === undefined || r.c.p === w.p || r.c.q === w.p), a1 = w => !w ? 'one player' : w.a ? w.a : w.t !== undefined ? `${an(TEAMS[w.t])} ${TEAMS[w.t]} player` : POSN[w.p], all1 = w => !w ? 'your team' : w.all ? w.all : w.t !== undefined ? `${TEAMS[w.t]} players` : POSP[w.p];
  const game = (w, S1) => ({ t: `Get ${Object.entries(S1).map(([k, n]) => `${n} ${ST[k]}`).join(' and ')} with ${a1(w)} in a game`, g: 1, f: x => +x.rows.some(r => is(w)(r) && Object.entries(S1).every(([k, n]) => val(r, k) >= n)), go: 'lineup' });
  const sum = (w, k, n) => ({ t: `${{ pts: 'Score', reb: 'Grab', ast: 'Record', stl: 'Get', blk: 'Block', tp: 'Make', two: 'Make' }[k]} ${n} ${k === 'blk' ? 'shots' : ST[k]} with ${all1(w)}`, g: n, f: x => x.rows.filter(is(w)).reduce((a, r) => a + val(r, k), 0), go: 'play' });
  const wins = (t, n, k) => ({ t: `Win ${n} games with ${k} ${TEAMS[t]} players in your lineup`, g: n, f: x => +(x.win && x.me.filter(c => teamOf(c) === t).length >= k), go: 'lineup' });
  const mode = (n, name, go, ...K) => ({ t: `Win ${n} ${name} games`, g: n, f: x => +(x.win && K.includes(x.k)), go });
  const dbl = (w, n) => ({ t: `Record a ${n > 2 ? 'triple-double' : 'double-double'} with ${a1(w)}`, g: 1, f: x => +x.rows.some(r => is(w)(r) && ['pts', 'reb', 'ast', 'stl', 'blk'].filter(k => r[k] >= 10).length >= n), go: 'lineup' });
  // Agendas that are on record, with lighter numbers for five-minute quarters. Dunks and fast breaks cannot be read, two-pointers and points stand in.
  const T = n => TEAMS.indexOf(n);
  const REAL = {
    'Deron Williams': () => [game({ t: T('Nets') }, { pts: 32, ast: 5 }), sum({ p: 0 }, 'tp', 40), wins(T('Jazz'), 6, 3), sum({ t: T('Cavaliers') }, 'ast', 45), game({ t: T('Mavericks') }, { pts: 22, ast: 8 })],
    'Andrew Wiggins': () => [game({ p: 2 }, { pts: 24, stl: 2 }), sum(null, 'two', 80), wins(T('Timberwolves'), 3, 5), game({ t: T('Timberwolves') }, { pts: 30, reb: 4 }), wins(T('Warriors'), 3, 10), game({ t: T('Warriors') }, { pts: 14, reb: 10 })],
    'Nate Archibald': () => [game({ p: 0 }, { pts: 35 }), game({ t: T('Kings') }, { ast: 10 }), sum(null, 'pts', 300), game({ t: T('Celtics'), p: 0 }, { pts: 18, ast: 8 }), game({ t: T('Nets') }, { pts: 24, ast: 5 }), wins(T('Kings'), 4, 10)],
    'Kevin Johnson': () => [game({ t: T('Suns') }, { pts: 28, ast: 6 }), game({ p: 0 }, { ast: 12 }), sum(null, 'stl', 10), sum({ p: 0 }, 'ast', 60), dbl({ t: T('Suns') }, 2), wins(T('Suns'), 4, 10)],
    'Alex English': () => [sum({ t: T('Bucks') }, 'pts', 120), sum(null, 'two', 90), sum({ t: T('Pacers') }, 'reb', 20), sum({ t: T('Nuggets') }, 'ast', 40), game({ p: 2 }, { pts: 32, reb: 4 }), wins(T('Nuggets'), 5, 5)],
    'Shawn Kemp': () => [mode(7, 'Clutch Time', 'play', 'ct'), mode(7, 'Triple Threat', 'tt', 'tt'), mode(3, 'Unlimited', 'unl', 'unl'), mode(4, 'Domination', 'play', 'dom', 'leg'), mode(3, 'event', 'events', 'spot', 'flash', 'wk', 'boss')]
  };
  function made(c) {
    const t = { t: club(c) }, p = { p: c.p }, big = c.p > 2, n = list().indexOf(c), odd = n % 2, other = { t: modn(club(c) * 7 + 11 + n, 30) };
    return [
      big ? game(t, { pts: 24, reb: 10 }) : game(t, { pts: 28, [c.p === 2 ? 'reb' : 'ast']: 5 }),
      [sum(p, 'ast', 60), sum(p, 'tp', 25), sum(p, 'two', 40), sum(p, 'reb', 60), sum(p, 'reb', 70)][c.p],
      odd ? game(p, { pts: 34 }) : dbl(p, 2),
      big ? sum(null, 'blk', 12) : sum(null, 'stl', 12),
      odd ? sum(other, 'pts', 100) : sum(other, big ? 'reb' : 'ast', 30),
      odd ? wins(club(c), 4, 5) : wins(club(c), 3, 10)
    ];
  }
  const PAY = [{ tok: 10 }, { gear: 'g:badge:2' }, { gear: 'g:shoe:2' }, { pack: 1 }, { promo: 1 }, { mt: 3000 }];
  const jobC = {}; const jobs = c => jobC[c.id] || (jobC[c.id] = (REAL[c.n] ? REAL[c.n]() : made(c)).map((x, i) => Object.assign(x, { r: PAY[i] })));

  // ---------- progress ----------
  // S.take: wk, n, got = this week's agenda. o = an older one that was picked up for tokens: {id, end, n, got}. Written only when something happens.
  const week0 = () => { const x = S.take || {}; return x.wk === weekNo() ? x : { wk: weekNo(), n: {}, got: {}, o: x.o }; }, own = () => S.take = week0();
  const old = () => { const o = (S.take || {}).o; return o && o.end > NOW() && BY[o.id] ? o : null; };
  // The agenda of a captain that can be worked on now: this week's, or the one picked up.
  const run = id => cap().id === id ? week0() : old()?.id === id ? old() : null;
  const live = () => [cap().id, old()?.id].filter((id, i, L) => id && L.indexOf(id) === i);
  const have = (id, i) => { const s = run(id), x = jobs(BY[id])[i]; return s ? Math.min(x.g, s.n[i] || 0) : 0; }, full = (id, i) => have(id, i) >= jobs(BY[id])[i].g;
  const done = id => jobs(BY[id]).filter((_, i) => full(id, i)).length, due = id => run(id) ? jobs(BY[id]).map((_, i) => i).filter(i => full(id, i) && !run(id).got[i]) : [];
  const count = () => live().reduce((n, id) => n + due(id).length + (!S.own[id] && done(id) === jobs(BY[id]).length ? 1 : 0), 0);
  let rows = []; const box = R => { rows = R; };
  function finish(G, win, d = 0) {
    const x = { k: G.m.k === 'dom2' ? 'dom' : G.m.k, m: G.m, win, d, me: G.me.cards, rows: rows.map(r => ({ ...r, c: BY[r.id] })).filter(r => r.c) }, say = []; rows = []; own();
    for (const id of live()) { const s = run(id), was = due(id).length; jobs(BY[id]).forEach((j, i) => { const n = j.f(x); if (n && !full(id, i)) s.n[i] = (s.n[i] || 0) + n; }); if (done(id) === jobs(BY[id]).length) Missions.progress()[id] = 1; const n = due(id).length - was; if (n > 0) say.push(`${BY[id].n} Takeover: ${n} goal${n > 1 ? 's' : ''} complete.`); }
    const more = [Drop.played(x), Star.played(x), Life.played(x), Beyond.played(x), Tc.played(x), Pb.played(x)].filter(Boolean).join(' '); if (more) say.push(more); return say.length ? ' ' + say.join(' ') : '';
  }
  // A captain for the end of a Clutch Time run: this week's, or the next one still missing.
  const spare = () => { const L = list(), i = L.indexOf(cap()); for (let k = 0; k < L.length; k++) { const c = L[modn(i + k, L.length)]; if (!S.own[c.id]) return c; } return null; };

  // ---------- the page: a tab of Rewards ----------
  const flat = c => card(c, { sm: 1, a: 'nop' }).replace('<button', '<div').replace(/<\/button>$/, '</div>');
  const goals = id => `<div class="tk-g">${jobs(BY[id]).map((j, i) => { const v = have(id, i), f = full(id, i), g = run(id)?.got[i]; return `<article class="${g ? 'got' : f ? 'due' : ''}"><div class="tk-p">${prizeIcon(j.r)}</div><div><b>${esc(j.t)}</b><small>${esc(prizeText(j.r))}</small><div class="bar"><i style="width:${v / j.g * 100}%"></i></div></div>${g ? '<em class="ok">✓</em>' : f ? `<button class="go" data-a="takegoal" data-id="${id}" data-i="${i}">Claim</button>` : `<button data-a="go" data-k="${j.go}" aria-label="Go and play: ${esc(j.t)}">${fmt(v)} / ${fmt(j.g)}</button>`}</article>`; }).join('')}</div>`;
  const hero = id => { const c = BY[id], n = jobs(c).length, d = done(id), st = Missions.status(id), o = old()?.id === id && cap().id !== id, hv = S.own[id]; return `<section class="tk-h" style="--c:${GEMS[c.g][1]}"><div class="tk-c"><i class="vw-r"></i>${card(c)}</div><div class="tk-t"><small>${o ? 'Agenda picked up again' : 'Takeover of the week'}</small><h2>${c.o} ${esc(c.n)}</h2><p>${hv ? 'This captain is yours. The goals still pay their packs.' : `Finish all ${n} goals and ${esc(c.n)} joins you.`}</p><div class="bar big"><i style="width:${d / n * 100}%"></i></div><div class="row"><b>${d} of ${n} goals</b>${clock(o ? old().end : nextWeek(), o ? 'Ends in' : 'Next captain in')}${st.ready ? `<button class="go" data-a="missionClaim" data-id="${id}">Claim ${esc(c.n)}</button>` : hv ? '<b class="ok">Owned</b>' : ''}</div></div></section>${goals(id)}`; };
  function page() {
    const c = cap(), r = S.ct.run || 0, q = Vault.has(c.id), o = old(), L = list(), opt = takeSet(), next = [1, 2, 3].map(k => of(weekNo() + k)), S0 = [...new Set(L.map(x => x.s))];
    return `<div class="tk"><section class="kbn slim"><img alt="" src="${Real.shot('takeover')}"><h2>Takeover</h2><p>A new captain every week, with goals of their own.</p></section>${hero(c.id)}${o && o.id !== c.id ? hero(o.id) : ''}
    <h2 class="mt">Other ways to a captain</h2><div class="tk-w">
      <button data-a="go" data-k="tt"><img alt="" src="look/fx/vault.webp"><span><b>The Vault</b>${S.own[c.id] ? 'The next captain you miss is one of its prizes' : `${esc(c.n)} is one of its six prizes this week`}. Every Triple Threat or Unlimited win is a try.</span></button>
      <button data-a="go" data-k="play"><img alt="" src="look/fx/m_clutchtime.webp"><span><b>Clutch Time</b>The tenth win of a run brings ${spare() ? esc(spare().n) : '60 tokens'}. ${r} of 10 now.</span></button>
      <button data-a="go" data-k="lim"><img alt="" src="look/fx/ring.webp"><span><b>Limited</b>Six rings open an option pack: one of ${opt.length} captains of your choice. ${S.rings ? S.rings.n : 0} of 6 now.</span></button></div>
    <div class="row sp mt"><h2>Coming up</h2></div><div class="tk-n">${next.map((x, i) => `<div>${card(x, { sm: 1, n: 1, cls: S.own[x.id] ? '' : 'no' })}<b>${esc(x.n)}</b><small>${i ? `In ${i + 1} weeks` : 'Next week'}</small></div>`).join('')}</div>
    <div class="row sp mt"><h2>All captains</h2><span class="dim">${L.filter(x => S.own[x.id]).length} of ${L.length} in your collection</span></div><p>Missed a week? Pick up any agenda again for ${TICKET} tokens and seven days, one at a time. The captains of Lunar New Year, Out of Orbit and All-Star Showcase wait in their events.</p>
    ${S0.map(s => `<h3 class="mt">Season ${/Season (\d)/.exec(SETN[s])?.[1]}</h3><div class="cards mt">${L.filter(x => x.s === s).map(x => card(x, { sm: 1, n: 1, a: 'take', cls: S.own[x.id] ? '' : 'no' })).join('')}</div>`).join('')}</div>`;
  }
  function look(id) {
    const c = BY[id], hv = S.own[id], r = run(id), o = old();
    modal(`<div class="pz-d"><div>${card(c, { a: 'nop' })}</div><div><small class="eyebrow">Takeover captain</small><h2>${c.o} ${esc(c.n)}</h2><p>${hv ? 'In your collection.' : esc(RewardCards[id].text)}</p>${r || hv ? '' : `<div class="row"><button class="go" data-a="takepick" data-id="${id}" ${S.tok < TICKET || o ? 'disabled' : ''}>Pick up this agenda, ${TICKET} tokens</button>${o ? `<span class="dim">${esc(BY[o.id].n)} runs until ${new Date(o.end).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}.</span>` : ''}</div>`}</div></div><h3 class="mt">The goals</h3>${r ? goals(id) : `<div class="tk-g">${jobs(c).map(j => `<article><div class="tk-p">${prizeIcon(j.r)}</div><div><b>${esc(j.t)}</b><small>${esc(prizeText(j.r))}</small></div></article>`).join('')}</div>`}`);
  }
  // A thin line for the Agendas page and Home.
  const strip = () => { const c = cap(), n = jobs(c).length, d = done(c.id), k = count(); return `<button class="tk-s" data-a="take" style="--c:${GEMS[c.g][1]}">${flat(c)}<span><small>Takeover of the week</small><b>${c.o} ${esc(c.n)}</b></span><span class="tk-d">${Array.from({ length: n }, (_, i) => `<i class="${full(c.id, i) ? 'on' : ''}"></i>`).join('')}</span><span>${k ? `<b class="ok">${k} to claim</b>` : `${d} of ${n} goals`}</span>${clock(nextWeek())}</button>`; };
  Object.assign(A, {
    take: e => { const id = e?.dataset?.id; if (id && !live().includes(id)) return look(id); $('#modal').hidden = true; Prizes.open('takeover'); },
    takegoal: e => { const id = e.dataset.id, i = +e.dataset.i; if (!run(id) || !due(id).includes(i)) return; const b = snap(), j = jobs(BY[id])[i]; if (cap().id === id) own(); run(id).got[i] = 1; payPrize(j.r, 1); Missions.xp(150 * XF); S.xp += 150; save(); softGo(view); Rw.show(gained(b), { title: 'Takeover goal', sub: j.t, quick: 1 }); },
    takepick: e => { const id = e.dataset.id; if (old() || run(id) || S.own[id] || !BY[id]) return; CourtUI.review(`Pick up the agenda of ${BY[id].n}?`, `Costs ${TICKET} tokens. You have seven days for its goals.`, null, 'Pick it up', () => { if (old() || !spend(TICKET)) return; own().o = { id, end: NOW() + 7 * DAY, n: {}, got: {} }; save(); hud(); $('#modal').hidden = true; Prizes.open('takeover'); }); }
  });
  return { G: { game, sum, wins, mode, dbl }, list, of, cap, jobs, teamOf, box, finish, run, have, full, done, due, count, live, spare, page, strip, status: id => ({ v: done(id), n: jobs(BY[id]).length, live: !!run(id) }) };
})();
