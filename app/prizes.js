'use strict';
// What a collection earns: the collection rewards, Takeover, the Trophy Case, collector levels, Series 2 teams and the All-Time class. And the shelves of
// the token market, where every Series 1 player is on sale all year.
const Prizes = (() => {
  let tab = 'collections', team = 0;
  const inGroup = (T, g) => T.filter(x => x.r.group === g), nameOf = x => BY[x.id].n;
  // One prize as a button: its team or card, how far it is and whether it waits.
  const chip = (x, logo) => { const c = BY[x.id], p = x.done ? 100 : x.value / x.goal * 100; return `<button class="pz ${x.done ? 'got' : x.ready ? 'due' : ''} ${logo === undefined ? 'face' : ''}" data-a="prize" data-id="${x.id}" style="--p:${p};--gem:${GEMS[c.g][1]}" aria-label="${esc(`${c.o} ${c.n}, ${x.done ? 'owned' : `${x.value} of ${x.goal}`}`)}"><span class="pz-r">${logo === undefined ? card(c, { sm: 1, a: 'nop' }).replace('<button', '<div').replace(/<\/button>$/, '</div>') : `<img alt="" src="art/logo${logo}.png">`}</span><b>${esc(logo === undefined ? c.n : TEAMS[logo])}</b><small>${x.done ? 'Owned' : x.ready ? 'Claim' : `${fmt(x.value)} / ${fmt(x.goal)}`}</small></button>`; };
  const wide = (x, t) => { const c = BY[x.id]; return `<button class="pz-top ${x.ready ? 'due' : ''} ${x.done ? 'got' : ''}" data-a="prize" data-id="${x.id}">${card(c, { sm: 1, a: 'nop' }).replace('<button', '<div').replace(/<\/button>$/, '</div>')}<span><small>${t}</small><b>${c.o} ${esc(c.n)}</b><em>${x.done ? 'Owned' : x.ready ? 'Ready to claim' : `${x.value} of ${x.goal}`}</em></span></button>`; };
  // ---------- collector levels ----------
  // NBA 2K23 had more than 75 of them: twelve players (their card counts are on record) and tokens, MT and award packs in between, plus levels of their own for
  // shoe colorways, jerseys, courts and all cards together. The steps between the players are ours.
  const STEP = [5, 10, 15, 20, 40, 50, 60, 75, 90, 100, 120, 140, 160, 180, 200, 225, 275, 300, 325, 375, 400, 425, 450, 475, 500, 525, 575, 600, 625, 650, 675, 700, 725, 775, 800, 825, 850, 875, 900, 925, 1000, 1050, 1100, 1150, 1200, 1300, 1350, 1400, 1450, 1500, 1550, 1600, 1650, 1700, 1750, 1850, 1900, 1950, 2050, 2100, 2150, 2250, 2300, 2350, 2450, 2500, 2550, 2700, 2800, 2900, 3000, 3100, 3200];
  const gain = (g, i) => [{ tok: 2 + Math.floor(g / 100) * 2 }, { mt: 1500 + g * 5 }, { pack: g < 300 ? 0 : g < 900 ? 1 : g < 1900 ? 2 : 3 }, { tok: 3 + Math.floor(g / 80) * 2 }, { gear: g < 900 ? 'g:shoe:2' : 'g:shoe:3' }, { mt: 2500 + g * 6 }, { pick: 1 + Math.floor(g / 700) }, { ball: g < 300 ? 'sapphire' : g < 700 ? 'ruby' : g < 1200 ? 'amethyst' : g < 2000 ? 'diamond' : 'pink' }][i % 8];
  const shoes = () => { const L = new Set(); [...Gear.stock('shoe'), ...(S.gear?.made || []), ...Object.values(S.gear?.worn || {})].forEach(x => L.add(x.i ?? x.brand)); return L.size; };
  const ways4 = steps => steps.map(([g, r]) => ({ g, r })), TRK = {
    pl: ['Player cards', () => owned().length, STEP.map((g, i) => ({ g, r: gain(g, i) })), 'coll', 'cards'],
    shoe: ['Shoe colorways', shoes, ways4([[2, { mt: 1000 }], [5, { tok: 5 }], [10, { gear: 'g:shoe:2' }], [15, { mt: 5000 }], [20, { gear: 'g:shoe:3' }], [30, { tok: 25 }], [40, { gear: 'g:shoe:3' }], [50, { item: 'shoe:4:3' }], [75, { tok: 60, item: 'shoe:4:7' }]]), 'gear', 'colorways'],
    uni: ['Jerseys', () => Looks.count('uni'), ways4([[5, { mt: 1000 }], [10, { tok: 5 }], [20, { pack: 1 }], [35, { mt: 6000 }], [50, { tok: 20 }], [75, { ball: 'amethyst' }], [100, { ball: 'diamond', tok: 25 }], [150, { ball: 'pink', tok: 50 }]]), 'gear', 'jerseys'],
    arena: ['Courts', () => Looks.count('arena'), ways4([[3, { mt: 1000 }], [8, { tok: 5 }], [15, { pack: 1 }], [25, { mt: 6000 }], [40, { tok: 20 }], [60, { ball: 'amethyst' }], [80, { ball: 'diamond', tok: 25 }]]), 'gear', 'courts'],
    all: ['Every card type', () => owned().length + shoes() + ['uni', 'arena', 'ball', 'logo'].reduce((n, k) => n + Looks.count(k), 0), ways4([[50, { tok: 5 }], [150, { mt: 4000 }], [300, { pack: 2 }], [500, { tok: 25 }], [800, { ball: 'diamond' }], [1200, { mt: 20000 }], [1700, { ball: 'pink', tok: 40 }], [2300, { pack: 3, tok: 75 }], [3000, { ball: 'opal', tok: 100 }], [3600, { hof: 1, tok: 150 }]]), 'coll', 'cards']
  };
  let trk = 'pl'; const cgot = () => S.colv ||= {}, cdue = k => { const [, n, L] = TRK[k], v = n(); return L.filter(x => v >= x.g && !cgot()[k + x.g]); }, colDue = () => Object.keys(TRK).reduce((n, k) => n + cdue(k).length, 0);
  function colPage(T) {
    const [name, cnt, L, , w] = TRK[trk], n = cnt(), P = trk === 'pl' ? inGroup(T, 'Collector').map(x => ({ g: x.r.goal, x })) : [], A1 = [...L, ...P].sort((a, b) => a.g - b.g || (a.x ? 1 : -1)), i = A1.findIndex(q => q.g > n), q = A1[i], prev = i > 0 ? A1[i - 1].g : 0, D = cdue(trk).length;
    return `<div class="seg mb" role="tablist" aria-label="Collector levels">${Object.entries(TRK).map(([k, [t]]) => { const d = cdue(k).length; return `<button role="tab" aria-selected="${k === trk}" data-a="coltrk" data-k="${k}">${t}${d ? `<em class="dot">${d}</em>` : ''}</button>`; }).join('')}</div>
    <div class="coll-top"><b>${fmt(n)}</b><span>${trk === 'pl' ? 'different player cards' : trk === 'all' ? 'different players, shoes, jerseys, courts, balls and logos' : `different ${w}`} collected, level ${i < 0 ? A1.length : i} of ${A1.length}${q ? `. ${fmt(q.g - n)} more for ${esc(q.x ? nameOf(q.x) : prizeText(q.r))}` : ''}</span><div class="bar big"><i style="width:${q ? (n - prev) / (q.g - prev) * 100 : 100}%"></i></div>${D ? `<button class="go" data-a="colget" data-k="all">Claim ${D} level${D > 1 ? 's' : ''}</button>` : ''}</div>
    <div class="levels cl2">${A1.map((q, k) => { const x = q.x, got = x ? x.done : cgot()[trk + q.g], due = x ? x.ready : !got && n >= q.g; return `<article class="${got ? 'got' : due ? 'due' : ''} ${x ? 'big' : ''}"><em>Level ${k + 1}</em>${x ? card(BY[x.id], { sm: 1, a: 'prize', cls: got ? '' : 'no' }) : `<span class="cl-i">${prizeIcon(q.r)}</span>`}<b>${esc(x ? nameOf(x) : prizeText(q.r))}</b><small>${got ? '<span class="ok">Claimed</span>' : `${fmt(q.g)} ${w}`}</small>${due ? `<button class="go" ${x ? `data-a="missionClaim" data-id="${x.id}"` : `data-a="colget" data-k="${q.g}"`}>Claim</button>` : ''}</article>`; }).join('')}</div>`;
  }
  const colPay = (k, g) => { const x = cdue(k).find(x => x.g === g); if (!x) return; cgot()[k + g] = 1; payPrize(x.r, 1); };
  A.coltrk = e => { trk = e.dataset.k; softGo('prizes'); };
  A.colget = e => { const k = e.dataset.k, b = snap(), D = k === 'all' ? cdue(trk) : cdue(trk).filter(x => x.g === +k); if (!D.length || Show.on) return; D.forEach(x => colPay(trk, x.g)); save(); hud(); softGo('prizes'); Rw.show(gained(b), { title: D.length > 1 ? `${D.length} collector levels` : `${fmt(D[0].g)} ${TRK[trk][4]}`, sub: TRK[trk][0], quick: D.length < 2 }); };
  const teamOf = x => x.r.team !== undefined ? x.r.team : TEAMS.findIndex(t => SN(BY[x.r.ids[0]]).endsWith(t));
  const PAGES = {
    collections: ['Collection rewards', T => Collect.page(T)],
    takeover: ['Takeover', () => Take.page()],
    trophy: ['Trophy Case', () => Tc.page()],
    collector: ['Collector levels', T => colPage(T)],
    series2: ['Series 2 teams', T => { const L = inGroup(T, 'Team collections').filter(x => /Series 2/.test(x.r.text)); return `<p>Lock in a team's whole Series 2 set and its Collection Complete Pink Diamond is yours.</p><div class="pzs thirty">${L.map(x => [x, teamOf(x)]).sort((a, b) => a[1] - b[1]).map(([x, t]) => chip(x, t)).join('')}</div>`; }],
    alltime: ['All-Time', T => { const L = inGroup(T, 'All-Time'); return `<p>Win five challenges against a franchise's greats for its 99 overall reward. All thirty open a choice of an End Game player.</p><div class="pzs thirty">${L.slice().sort((a, b) => a.r.team - b.r.team).map(x => chip(x, x.r.team)).join('')}</div>${allT(L)}`; }]
  };
  const allT = L => `<p class="mt"><button data-a="missionGroup" data-k="All-Time">${L.filter(x => x.done).length} of 30 owned. Open the End Game choice</button></p>`;
  const count = (T, k) => k === 'collections' ? Collect.count(T) : k === 'takeover' ? Take.count() : k === 'trophy' ? Tc.badge() + T.filter(x => x.ready && x.r.group === 'Trophy Case').length : T.filter(x => x.ready && ({ trophy: x.r.group === 'Trophy Case', collector: x.r.group === 'Collector', series2: x.r.group === 'Team collections' && /Series 2/.test(x.r.text), alltime: x.r.group === 'All-Time' }[k])).length + (k === 'collector' ? colDue() : 0);
  V.prizes = () => { const T = Missions.all(); return `<div class="prizes"><div class="row sp"><div class="row tabs" role="tablist">${Object.entries(PAGES).map(([k, [n]]) => { const d = count(T, k); return `<button role="tab" aria-selected="${tab === k}" data-a="prizetab" data-k="${k}">${n}${d ? `<em class="dot">${d}</em>` : ''}</button>`; }).join('')}</div>${Missions.link()}</div>${PAGES[tab][1](T)}</div>`; };
  function look(id) {
    const x = Missions.status(id), c = BY[id], r = x.r, L = (r.ids || []).map(i => BY[i]).sort((a, b) => !!S.own[a.id] - !!S.own[b.id] || b.o - a.o), t = r.team, need = L.filter(y => !S.own[y.id]);
    modal(`<div class="pz-d"><div>${card(c, { a: 'nop' })}</div><div><small class="eyebrow">${esc(r.group)}</small><h2>${c.o} ${esc(c.n)}</h2><p>${esc(r.text)}</p><div class="bar big"><i style="width:${x.done ? 100 : x.value / x.goal * 100}%"></i></div><div class="row"><b>${x.done ? 'Owned' : `${fmt(x.value)} of ${fmt(x.goal)}`}</b>${x.done ? '' : x.ready ? `<button class="go" data-a="missionClaim" data-id="${id}">Claim ${esc(c.n)}</button>` : x.playable ? `<button class="go" data-a="missionGame" data-id="${id}">Play the next challenge</button>` : x.locks.length ? `<button class="${need.length ? '' : 'go'}" data-a="lockin" data-id="${x.locks.join(',')}">Lock in ${x.locks.length} card${x.locks.length > 1 ? 's' : ''}</button>` : ''}${r.group === 'Trophy Case' && t !== undefined && !x.done ? `<button class="${x.ready ? '' : 'go'}" data-a="trophy" data-t="${t}">Open its Trophy Case</button>` : ''}${t !== undefined && r.kind === 'collect' && !x.done && !S.dom[t] ? `<button data-a="mode" data-k="dom" data-t="${t}">Play the ${esc(TEAMS[t])}</button>` : ''}</div></div></div>${L.length ? `<h3 class="mt">${L.length - need.length} of ${L.length} collected${r.kind === 'collect' && L.length > 1 && !x.done ? `, ${L.filter(y => Keep.locked(y.id)).length} locked in` : ''}</h3><div class="cards mt">${L.map(y => card(y, { sm: 1, n: 1, cls: S.own[y.id] ? '' : 'no' })).join('')}</div>` : ''}`);
  }

  // ---------- Series 1 in the token market ----------
  const squadS1 = t => ALL.filter(c => c.s < 30 && c.t === t && RewardCards[c.id]).sort((a, b) => b.o - a.o || a.n.localeCompare(b.n));
  const stars = () => ALL.filter(c => c.s < 30 && c.o >= 84 && RewardCards[c.id]).sort((a, b) => b.o - a.o);
  function series() {
    const L = team < 0 ? stars() : squadS1(team), n = L.filter(c => S.own[c.id]).length, prize = team < 0 ? null : Missions.all().find(x => x.r.group === 'Trophy Case' && x.r.team === team);
    return `<div class="s1"><div class="s1-teams" role="tablist" aria-label="Team"><button role="tab" aria-selected="${team < 0}" data-a="seriesteam" data-i="-1" title="Stars of the league"><img alt="Stars" src="art/myteam.png"></button>${TEAMS.map((n, i) => `<button role="tab" aria-selected="${team === i}" data-a="seriesteam" data-i="${i}" title="${n}"><img alt="${n}" src="art/logo${i}.png"></button>`).join('')}</div>
    <div class="row sp"><div><h2>${team < 0 ? 'Stars of the league' : TEAMS[team]}</h2><p>${n} of ${L.length} in your collection. The Series 1 market is open all year at the prices of 2022.</p></div>${prize ? wide(prize, 'Trophy Case prize') : ''}</div>
    <div class="cards">${L.map(c => { const p = RewardCards[c.id].price, o = S.own[c.id]; return `<div>${card(c, { cls: o ? '' : 'no' })}${o ? '<b class="price ok">Owned</b>' : `<button class="price tok" data-a="missionClaim" data-id="${c.id}" ${S.tok < p ? 'disabled' : ''}>${p} tokens</button>`}</div>`; }).join('')}</div></div>`;
  }
  Object.assign(A, {
    prizetab: e => { tab = e.dataset.k; go('prizes'); }, prize: e => look(e.dataset.id), seriesteam: e => { team = +e.dataset.i; tokTab = 'series'; $('#modal').hidden = true; go('tokens'); }
  });
  return { series, TRK, colDue, open: k => { tab = k; go('prizes'); }, showTeam: t => { team = t; }, due: () => { const T = Missions.all(); return ['collections', 'takeover', 'trophy', 'collector', 'series2', 'alltime'].reduce((n, k) => n + count(T, k), 0); } };
})();
