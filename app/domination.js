'use strict';
// Domination the way MyTEAM had it: beat a team for its player, all five of a division, a conference, then the whole tier.
// The reward players are the 42 Domination Rewards cards. Each one is given for a team it belongs to:
// the thirty golds for their own team, the six emeralds for their division, the five season prizes for conferences and tiers.
const Dom = (() => {
  const DIV = [
    ['Atlantic', 0, [0, 4, 12, 16, 21], 'K2361312'], ['Central', 0, [1, 2, 3, 18, 20], 'K2361313'], ['Southeast', 0, [7, 8, 9, 14, 29], 'K2361314'],
    ['Northwest', 1, [10, 17, 25, 26, 27], 'K2361315'], ['Pacific', 1, [5, 11, 13, 24, 28], 'K2361316'], ['Southwest', 1, [6, 15, 19, 22, 23], 'K2361317']];
  const CONF = [['Eastern Conference', 'K2361162'], ['Western Conference', 'K2361161']], WHOLE = ['K2361160', 'K2361159', 'K2361158'];
  const teamsOf = c => DIV.filter(d => d[1] === c).flatMap(d => d[2]), beat = (k, L) => L.filter(t => S.dom[domKey(t, k)] > 0).length, every = [...Array(30).keys()];
  // MT, tokens and pack for each step, by tier: '23 NBA, All-Time, Franchise Best.
  const PAY = {
    d: [{ mt: 3000, tok: 10, pack: 1 }, { mt: 6000, tok: 18, pack: 2 }, { mt: 10000, tok: 28, pack: 2 }],
    c: [{ mt: 8000, tok: 25, pack: 2 }, { mt: 15000, tok: 45, pack: 3 }, { mt: 25000, tok: 70, pack: 3 }],
    a: [{ mt: 20000, tok: 60, pack: 3 }, { mt: 35000, tok: 100, pack: 3 }, { mt: 60000, tok: 150, pack: 3 }]
  };
  const golds = {}; Object.entries(RewardCards).forEach(([id, r]) => { if (r.kind === 'domTeam') golds[r.team] = id; });
  // The missions page and the online profile (supabase/migrations/20261223_v14_profile.sql) use the same goals.
  const rule = (id, tier, teams, text) => { RewardCards[id] = { group: 'Domination', kind: 'domSet', goal: teams.length, tier, teams, text, adapted: true }; };
  DIV.forEach(([n, , L, id]) => rule(id, 0, L, `Beat all five ${n} Division teams in '23 NBA Domination.`));
  CONF.forEach(([n, id], c) => rule(id, 0, teamsOf(c), `Beat every ${n} team in '23 NBA Domination.`));
  WHOLE.forEach((id, k) => rule(id, k, every, `Beat all 30 teams in ${["'23 NBA", 'All-Time', 'Franchise Best'][k]} Domination.`));

  // Every step of a tier: key, name, teams, prize and player.
  const steps = k => [
    ...DIV.map(([n, c, L, id], i) => ({ key: `d${k}${i}`, n: `${n} Division`, L, r: PAY.d[k], id: k ? null : id, div: i, conf: c })),
    ...CONF.map(([n, id], c) => ({ key: `c${k}${c}`, n, L: teamsOf(c), r: PAY.c[k], id: k ? null : id, conf: c })),
    { key: `a${k}`, n: `${["'23 NBA", 'All-Time', 'Franchise Best'][k]} tier`, L: every, r: PAY.a[k], id: WHOLE[k] }];
  const got = x => !!(S.domGot || {})[x.key], full = (x, k) => beat(k, x.L) === x.L.length, has = id => !id || S.own[id] > 0 || !!S.archive?.claimed?.[id];
  const due = () => [0, 1, 2].flatMap(k => steps(k).filter(x => full(x, k) && !(got(x) && has(x.id))).map(x => ({ ...x, k })))
    .concat(every.filter(t => S.dom[t] > 0 && golds[t] && !has(golds[t])).map(t => ({ key: 't' + t, n: TEAMS[t], id: golds[t] })));
  // Pays everything that is finished. Returns what to say about it.
  function settle() {
    const say = []; due().forEach(x => {
      if (x.r && !got(x)) { (S.domGot ??= {})[x.key] = 1; payPrize(x.r); }
      if (x.id && !has(x.id)) add(BY[x.id], 'n');
      say.push(x.r ? `${x.n} cleared${x.id ? `: ${BY[x.id].n} joins you` : ''}.` : `${BY[x.id].n} of the ${x.n} joins you.`);
    }); return say.join(' ');
  }
  A.domclaim = () => { const b = snap(), n = due(); if (!n.length) return; toast.mute = true; try { settle(); save(); go(view); } finally { toast.mute = false; } Rw.show(gained(b), { title: 'Domination rewards', sub: n.map(x => x.n).slice(0, 4).join(', ') }); };

  // ---------- the page ----------
  let tier = 0; const S2 = 3, tabs = n => `<div class="row sp"><div class="row tabs" role="tablist">${TIERS.map(([t], k) => `<button role="tab" aria-selected="${tier === k}" data-a="dtier" data-k="${k}">${t} <span class="dim">${domWon(k)}/30</span></button>`).join('')}<button role="tab" aria-selected="${tier === S2}" data-a="dtier" data-k="${S2}">Series 2 <span class="dim">${Dom2.count()}/30</span></button></div>${n ? `<button class="go" data-a="domclaim">Claim ${n} reward${n > 1 ? 's' : ''}</button>` : ''}</div>`;
  const flat = h => h.replace('<button', '<div').replace(/<\/button>$/, '</div>'), still = (id, o = {}) => card(BY[id], { a: 'view', cls: 'mini ' + (o.cls || '') }), pct = (a, b) => Math.round(a / b * 100);
  const prize = (x, k, cls = '') => { const n = beat(k, x.L), done = full(x, k), taken = done && got(x) && has(x.id); return `<div class="dm-prize ${cls} ${taken ? 'got' : done ? 'due' : ''}">${x.id ? still(x.id, { cls: has(x.id) ? '' : 'no' }) : `<span class="dm-pack">${wrapArt(heldArt(heldP(x.r.pack)), 'xs')}</span>`}<div><small>${taken ? 'Won' : done ? 'Ready' : `${n} of ${x.L.length}`}</small><b>${x.id ? esc(BY[x.id].n) : esc(PACKS[x.r.pack].n)}</b><em>${fmt(x.r.mt)} MT · ${x.r.tok} tokens${x.id ? ` · ${PACKS[x.r.pack].n}` : ''}</em><i class="dm-bar"><u style="width:${pct(n, x.L.length)}%"></u></i></div></div>`; };
  const team = (t, k) => {
    const o = tierOpen(t, k), key = domKey(t, k), s = S.dom[key] || 0, g = !k && golds[t], best = (S.best || {})['dom' + key];
    return `<button class="dm-team ${s ? 'won' : ''} s${s}" data-a="mode" data-k="dom" data-t="${key}" ${o ? '' : 'disabled'} aria-label="${esc(TEAMS[t])}, ${s} of 3 stars"><img class="dm-logo" src="art/logo${t}.png" alt="">${g ? `<span class="dm-gold ${has(g) ? '' : 'no'}">${flat(mini(BY[g]))}</span>` : ''}<b>${TEAMS[t]}</b><span class="dim">${o ? lineOvr(squad(t, k).cards) + ' OVR' : 'Locked'}${best ? ` · Best ${fmt(best)}` : ''}</span>${stars(s)}</button>`;
  };
  function page() {
    if (tier === S2) return `<div class="dm" data-tier="3"><div class="dm-top"><div><img class="dm-mark" alt="Domination" src="look/fx/m_domination.webp"><p>${Dom2.open() ? 'All thirty teams with their Series 2 cards. Win by enough and one of them is yours.' : `Opens with Season 5, ${Car.say(168)}.`}</p></div>${Dom2.head()}</div>${tabs(due().length)}${Dom2.page()}</div>`;
    const L = steps(tier), whole = L[8], n = due().length, st = every.reduce((a, t) => a + (S.dom[domKey(t, tier)] || 0), 0);
    return `<div class="dm" data-tier="${tier}"><div class="dm-top"><div><img class="dm-mark" alt="Domination" src="look/fx/m_domination.webp"><p>${TIERS[tier][1]}. ${tier ? `Beat a team's ${TIERS[tier - 1][0]} squad to open this one.` : 'Beat a team for its player, a division for the next one, then the conference and all thirty.'}</p></div>
    <div class="dm-count"><b>${st}</b><span>of 90 stars</span></div>${prize(whole, tier, 'big')}<div class="dm-prize big ${has('K2362207') ? 'got' : ''}">${still('K2362207', { cls: has('K2362207') ? '' : 'no' })}<div><small>${domStars()} of 270 stars</small><b>${esc(BY.K2362207.n)}</b><em>Every star in all three tiers</em><i class="dm-bar"><u style="width:${pct(domStars(), 270)}%"></u></i></div></div></div>
    ${tabs(n)}
    <div class="dm-confs">${CONF.map(([name], c) => `<section class="dm-conf c${c}"><header><h2>${name}</h2>${prize(L[6 + c], tier)}</header>${L.slice(0, 6).filter(x => x.conf === c).map(x => `<div class="dm-div ${full(x, tier) ? 'clear' : ''}"><h3>${esc(x.n)}</h3><div class="dm-teams">${x.L.map(t => team(t, tier)).join('')}</div>${prize(x, tier)}</div>`).join('')}</section>`).join('')}</div></div>`;
  }
  A.dtier = e => { tier = +e.dataset.k; again(); };
  // What the next win over this team is worth, for the matchup page and the loading screen.
  function next(t) { const k = Math.floor(t / 100), i = t % 100; if (S.dom[t]) return ''; const d = DIV.find(d => d[2].includes(i)), left = 5 - beat(k, d[2]); return left === 1 ? `Win and the ${d[0]} Division is yours` : `${left} ${d[0]} Division teams to go`; }
  return { div: t => DIV.find(d => d[2].includes(t))?.[0], page, settle, due, next, DIV, CONF, golds, beat, teamsOf };
})();
