'use strict';
// The collection as a binder: season, then set, then every card of the set with the missing ones in grey. A set can be locked in
// for its reward. Pressing a missing card shows every way to get it.
const Binder = (() => {
  const LOOK = {   // two colours, a texture and the line under the name
    'Season 1': ['#35d06e', '#0f3f8a', 'arena_lights', 'Tip-Off'], 'Season 2': ['#ff7a1a', '#4a0f6a', 'smoke', 'Nightmares and dreamers'], 'Season 3': ['#e5323f', '#0f5a34', 'bokeh', 'Holidays'], 'Season 4': ['#5fa8ff', '#5a1fb0', 'galaxy', 'All-Star'],
    'Season 5': ['#ff8b3d', '#143a7a', 'cracks', 'Bracket Busters'], 'Season 6': ['#f0c040', '#8a1a2c', 'lightrays', 'Heroes and playoffs'], 'Season 7': ['#ffb02e', '#a01f4a', 'flame3', 'Summer'], 'Season 8': ['#b25cff', '#0a0314', 'tx_nerve', 'End Game'],
    "'23 NBA: Series 1": ['#e23b4e', '#1d3f9a', 'arena_lights', 'All 30 teams'], "'23 NBA: Series 2": ['#4fa8ff', '#1a1f5c', 'arena_lights', 'All 30 teams at the deadline'], Playoffs: ['#f0c040', '#12275e', 'arena_lights', '16 playoff teams'], 'All-Time': ['#e2c08a', '#3a2413', 'dom_alltime', 'The franchises at their best'], Rewards: ['#a6f26a', '#1d4a3a', 'tx_gem', 'Earned, never bought']
  };
  const ORDER = ['Season 1', 'Season 2', 'Season 3', 'Season 4', 'Season 5', 'Season 6', 'Season 7', 'Season 8', "'23 NBA: Series 1", "'23 NBA: Series 2", 'Playoffs', 'All-Time', 'Rewards'], num = g => (/^Season (\d)$/.exec(g) || [])[1] || (/Series (\d)$/.exec(g) || [])[1];
  let grp = '', show = '';
  const real = (u, g, big, cls = '') => `<span class="sl real ${big ? 'big' : ''} ${cls}" style="--a:${LOOK[g][0]};--b:${LOOK[g][1]};--t:none">${Real.pic(u, g)}</span>`;
  const art = (n, g, big, a = LOOK[g][0]) => `<span class="sl scn ${big ? 'big' : ''}" style="--a:${a}">${Real.full(n, g)}</span>`;
  const mark = (g, big) => { if (Real.has(g)) return art(g, g, big); const u = Real.logo(g); if (u) return real(u, g, big); const [a, b, t, sub] = LOOK[g], n = num(g), top = /Series/.test(g) ? "'23 NBA" : n ? 'NBA 2K23' : 'MyTEAM', name = n ? (/Series/.test(g) ? 'Series' : 'Season') : g; return `<span class="sl ${big ? 'big' : ''} ${n ? '' : 'word'}" style="--a:${a};--b:${b};--t:url(look/fx/${t}.webp)"><small>${top}</small><b>${esc(name)}</b>${n ? `<i>${n}</i>` : ''}<em>${esc(sub)}</em></span>`; };
  const team = n => TEAMS.findIndex(t => n.endsWith(t)), wrap = n => WRAP[n] || WRAP[n.replace(/ \d$/, '')] || WRAP[n.replace(/^S\d /, '')];
  // A team's crest, or the set's name on its wrapper colours.
  const logo = (x, big) => { const t = team(x.n); if (t >= 0) return `<span class="sl team ${big ? 'big' : ''}" style="--a:${LOOK[x.grp][0]};--b:${LOOK[x.grp][1]};--t:url(${Real.scene(x.grp) || 'look/fx/arena_lights.webp'})"><img alt="" src="art/logo${t}.png"></span>`; if (Real.has(x.n, x.grp)) return art(x.n, x.grp, big, (wrap(x.n) || LOOK[x.grp])[0]); const u = Real.logo(x.n, x.grp); if (u) return real(u, x.grp, big); const w = wrap(x.n) || LOOK[x.grp]; return `<span class="sl set ${big ? 'big' : ''} ${x.n.length > 13 ? 'long' : ''}" style="--a:${w[0]};--b:${w[1]};--t:url(look/fx/${w[2]}.webp)"><small>${esc(x.grp)}</small><b>${esc(x.n.replace(/^S\d:? /, ''))}</b>${Real.edge(x.c)}</span>`; };
  const locked = x => x.c.filter(c => Keep.locked(c.id)).length, cards = L => L.reduce((a, x) => a + x.c.length, 0), got = L => L.reduce((a, x) => a + have(x), 0);
  let prizeC; const prizes = x => { if (!prizeC) { prizeC = {}; for (const [id, r] of Object.entries(RewardCards)) if (r.kind === 'collect' && r.ids.length > 1) { const S0 = new Set(r.ids.map(i => BY[i]?.s)); if (S0.size === 1) (prizeC[[...S0][0]] ||= []).push(id); } } return (prizeC[x.i] || []).filter(id => BY[id]); };
  const due = x => !S.sets[x.k] && have(x) === x.c.length || prizes(x).some(id => { const s = Missions.status(id); return s.ready || !s.done && s.locks?.length && Collect.can(s); });
  // How far a season or a set is: nothing yet (grey), partly (colour up to the share that is owned), all of it (gold).
  const stage = (a, b) => !a ? 'none' : a >= b ? 'full' : 'some', veil = (a, b) => a >= b ? '' : `<i class="veil" style="--p:${a ? Math.max(6, a / b * 100) : 0}%"></i>`;
  const MEDAL = '<i class="medal" aria-hidden="true"><svg viewBox="0 0 48 56"><path class="rib" d="M13 30 7 54l9-5 6 7 4-22zM35 30l6 24-9-5-6 7-4-22z"/><path class="sun" d="M24 1l5 4 6-1 3 6 6 2v6l4 5-4 5v6l-6 2-3 6-6-1-5 4-5-4-6 1-3-6-6-2v-6l-4-5 4-5v-6l6-2 3-6 6 1z"/><circle cx="24" cy="23" r="13.5"/><path class="tick" pathLength="1" d="M17 23.500l5 5 9.500-10.500"/></svg></i>';
  const left = n => `${n} missing`;
  const face = c => { const own = S.own[c.id], l = Keep.locked(c.id); return `<div class="bcd ${own ? 'has' : 'miss'} ${l ? 'lk' : ''}">${card(c, { n: own ? 1 : 0, cls: own ? '' : 'no' })}${l ? '<i class="lock" title="Locked in"><svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3M5.500 11h13v9h-13zM12 14.500v2.500"/></svg></i>' : ''}${own ? '' : `<span class="mtag">Not owned</span>`}</div>`; };

  function home() {
    const L = sets(), G = ORDER.map(g => [g, L.filter(x => x.grp === g)]), n = got(L), all = cards(L), lk = Object.keys(Looks.KIND), sf = G.filter(([, L]) => got(L) === cards(L)).length, tf = L.filter(x => have(x) === x.c.length).length, on = L.filter(x => have(x) && have(x) < x.c.length).length;
    return `<div class="bn-top"><div class="ring" style="--p:${n / all * 100}"><b>${Math.floor(n / all * 100)}%</b></div><div><h2>${fmt(n)} of ${fmt(all)} cards</h2><p>${fmt(Object.keys(S.locked || {}).length)} cards locked in.</p></div><ul class="bn-sum"><li class="full"><b>${sf}<i>/${G.length}</i></b>seasons complete</li><li class="full"><b>${tf}<i>/${L.length}</i></b>sets complete</li><li class="some"><b>${on}</b>sets started</li><li class="zero"><b>${L.length - tf - on}</b>sets not started</li></ul></div>
    <div class="bn-g">${G.map(([g, L]) => { const a = got(L), b = cards(L), d = L.filter(due).length, k = stage(a, b), f = L.filter(x => have(x) === x.c.length).length; return `<button class="st-${k}" data-a="bnseason" data-k="${esc(g)}"><span class="slw">${mark(g)}${veil(a, b)}${k === 'full' ? MEDAL + '<em class="won">Season complete</em>' : ''}</span><b class="nm">${esc(/^Season/.test(g) ? `${g}: ${LOOK[g][3]}` : g)}</b><span class="bar"><i style="width:${a / b * 100}%"></i></span><span class="row sp"><b>${a} / ${b}</b><small>${k === 'none' ? 'Not started' : k === 'full' ? 'All sets' : `${f} of ${L.length} sets`}</small></span>${d ? `<em class="dot">${d}</em>` : ''}</button>`; }).join('')}
    ${lk.map(k => { const a = Looks.count(k), b = Looks.total(k), n = lookNow(S.host); return `<button class="st-${stage(a, b)}" data-a="bnlook" data-k="${k}"><span class="slw"><span class="sl pic" style="--a:#6a5cff;--b:#141a44;--t:url(look/fx/arena_lights.webp)"><img alt="" src="${k === 'logo' ? crest() : LIMG[k](n[k])}"></span></span><b class="nm">${Looks.KIND[k][2]}</b><span class="bar"><i style="width:${a / b * 100}%"></i></span><span class="row sp"><b>${a} / ${b}</b><small>Team style</small></span></button>`; }).join('')}</div>`;
  }
  const season = g => { const L = sets().filter(x => x.grp === g), a = got(L), b = cards(L), F = stage(a, b), done = L.filter(x => have(x) === x.c.length).length; return `<div class="bn-hd ${F === 'full' ? 'won' : ''}"><button data-a="bnseason" data-k="">‹ All seasons</button><span class="slw">${mark(g, 1)}${F === 'full' ? MEDAL : ''}</span><div><h2>${F === 'full' ? `${esc(g)} complete` : `${a} of ${b} cards`}</h2><p>${F === 'full' ? `All ${b} cards of ${L.length} sets are yours.` : `${done} of ${L.length} sets complete, ${b - a} cards missing.`}</p><div class="bar big"><i style="width:${a / b * 100}%"></i></div></div></div>${Real.strip(Real.shots(g))}<div class="bn-g sets">${L.map(x => { const h = have(x), l = locked(x), full = h === x.c.length, k = stage(h, x.c.length); return `<button class="st-${k} ${due(x) ? 'due' : S.sets[x.k] ? 'done' : ''}" data-a="set" data-k="${x.k}"><span class="slw">${logo(x)}${veil(h, x.c.length)}${full ? MEDAL + '<em class="won">Set complete</em>' : ''}</span><b class="nm">${esc(x.n)}</b><span class="bar"><i style="width:${h / x.c.length * 100}%"></i></span><span class="row sp"><b>${h} / ${x.c.length}</b><small>${S.sets[x.k] ? 'Reward claimed' : full ? 'Claim your reward' : !h ? 'Not started' : left(x.c.length - h)}</small></span></button>`; }).join('')}</div>`; };
  function set(x) {
    const h = have(x), n = x.c.length, l = locked(x), full = h === n, P = prizes(x), free = Keep.lockable(x.c.map(c => c.id)), on = onSale().find(y => y.p.c.some(c => c.s === x.i) && y.p.n === x.n), L = x.c.filter(c => !show || !!S.own[c.id] === (show === 'own'));
    return `<div class="bn-hd ${full ? 'won' : ''}"><button data-a="bnseason" data-k="${esc(x.grp)}">‹ ${esc(x.grp)}</button><span class="slw">${logo(x, 1)}${full ? MEDAL : ''}</span><div><h2>${esc(x.n)}${full ? ' complete' : ''}</h2><div class="bar big two"><i style="width:${h / n * 100}%"></i><u style="width:${l / n * 100}%"></u></div><p>${h} of ${n} collected${full ? '' : `, ${left(n - h)}`}, ${l} locked in.</p></div>
    <div class="bn-w">${P.map(id => { const s = Missions.status(id); return `<div class="bn-p">${card(BY[id], { sm: 1, cls: s.done ? '' : 'no' })}<div><small>Collection reward</small><b>${BY[id].o} ${esc(BY[id].n)}</b>${s.done ? '<span class="ok">Yours</span>' : s.ready ? `<button class="go" data-a="missionClaim" data-id="${id}">Claim</button>` : Collect.can(s) ? `<button class="go" data-a="collclaim" data-k="${BY[s.r.ids[0]].s}">Lock in and claim</button>` : `<span class="dim">${s.r.ids.length < n - P.length ? `${s.r.ids.filter(i => S.own[i]).length} of ${s.r.ids.length} cards of this step` : `Needs the ${P.some(i => BY[i].s === x.i) ? 'other ' : ''}${s.r.ids.length} cards locked in`}${s.r.team !== undefined && !S.dom[s.r.team] ? ' and a Domination win' : ''}.</span>`}</div></div>`; }).join('')}
    <div class="bn-p"><img alt="" src="look/fx/prize.webp"><div><small>Set bonus</small><b>${fmt(x.mt)} MT, ${x.tok} tokens, Diamond Pack</b>${S.sets[x.k] ? '<span class="ok">Claimed</span>' : `<button class="go" data-a="setclaim" data-k="${x.k}" ${full ? '' : 'disabled'}>${full ? 'Claim' : `${n - h} to go`}</button>`}</div></div></div></div>${team(x.n) < 0 ? Real.strip(Real.shots(x.n, x.grp)) : ''}
    <div class="row sp"><div class="seg" role="tablist" aria-label="Show">${[['', `All ${n}`], ['own', `Mine ${h}`], ['miss', `Missing ${n - h}`]].map(([k, t]) => `<button role="tab" aria-selected="${show === k}" data-a="bnshow" data-k="${k}">${t}</button>`).join('')}</div><span class="row">${on ? `<button data-a="go" data-k="packs">${esc(x.n)} packs are on sale</button>` : ''}${free.length ? `<button data-a="lockin" data-id="${free.join(',')}">Lock in ${free.length} card${free.length > 1 ? 's' : ''}</button>` : ''}</span></div>
    <div class="cards mt bn-c">${L.map(face).join('') || '<p>Nothing here.</p>'}</div>`;
  }
  V.sets = () => { const x = sets().find(y => y.k === openSet); return `${CP()}<h1 class="sr">Collection</h1><div class="bn">${x ? set(x) : grp ? season(grp) : home()}</div>`; };
  After.sets = () => { const x = sets().find(y => y.k === openSet); wantArt(x ? x.c : []); };
  const oldGo = A.go; A.go = e => { grp = ''; show = ''; oldGo(e); };
  Object.assign(A, {
    bnseason: e => { grp = e.dataset.k; openSet = ''; show = ''; go('sets'); }, bnshow: e => { show = e.dataset.k; softGo('sets'); }, bnlook: e => { lkTab = e.dataset.k; go('look'); },
    set: e => { const x = sets().find(y => y.k === e.dataset.k); openSet = x ? x.k : ''; if (x) grp = x.grp; show = ''; go('sets'); }
  });
  const oldClaim = A.setclaim; A.setclaim = e => { const x = sets().find(y => y.k === e.dataset.k); if (!x || S.sets[x.k] || have(x) < x.c.length) return; const L = Keep.lockable(x.c.map(c => c.id)), run = () => { Keep.lockIn(x.c.map(c => c.id)); oldClaim(e); }; if (!L.length) return run(); CourtUI.review(`Lock in ${x.n}?`, `All ${x.c.length} cards of the set stay with you for good: they can no longer be sold or auctioned.`, null, 'Lock in and claim', run); };

  // ---------- a set or a season is complete ----------
  // Each device keeps what it celebrated already, per profile and outside the save: opening a page must not look like new progress to the sync.
  // What a profile has complete when it is first seen here is noted without a show.
  const news = () => {
    const L = sets(), f = L.filter(x => x.c.length && have(x) === x.c.length), k = f.map(x => x.k).concat(ORDER.filter(g => L.some(x => x.grp === g) && L.every(x => x.grp !== g || f.includes(x)))), who = window.MTCloud?.who?.() || '', was = JSON.parse(localStorage.getItem('mt.cheer') || 'null'), first = was?.who !== who, D = first || !k.length ? {} : was.D, fresh = k.filter(y => !D[y]);
    fresh.forEach(y => D[y] = 1); if (first || fresh.length || !k.length) localStorage.setItem('mt.cheer', JSON.stringify({ who, D })); return first ? [] : fresh;
  };
  async function cheer() {
    if (Show.on || !$('#modal').hidden || !S.started) return; const N = news(); if (!N.length) return; const g = N.find(y => ORDER.includes(y)), x = sets().find(y => y.k === N[0]), M = g ? sets().filter(y => y.grp === g) : [x], C = M.flatMap(y => y.c).sort((a, b) => b.o - a.o).filter((c, i, L) => L.findIndex(y => y.n === c.n) === i).slice(0, 5), a = LOOK[g || x.grp], more = N.filter(y => !ORDER.includes(y) && !M.some(z => z.k === y)).length, col = pal('gold').concat(a[0]);
    Show.on = true; Show.up(); const gone = new Promise(r => { Show.leave = Show.click = r; }); try {
      Show.bg.style.setProperty('--a', a[0]); Show.bg.style.setProperty('--b', a[1]);
      Show.st.innerHTML = `<div class="cheer"><i class="rays"></i><small>${g ? 'Season collected' : 'Set collected'}</small><span class="slw">${g ? mark(g, 1) : logo(x, 1)}${MEDAL}</span><h1>${esc(g || x.n)}</h1><div class="cfan">${C.map((c, i) => `<div style="--i:${i - (C.length - 1) / 2}">${flatCard(c)}</div>`).join('')}</div><p>${g ? `Every card of all ${M.length} sets is in your collection.` : `All ${x.c.length} cards are in your collection${S.sets[x.k] ? '' : `. ${fmt(x.mt)} MT, ${x.tok} tokens and a Diamond Pack are waiting`}.`}${more > 0 ? ` ${more} more set${more > 1 ? 's' : ''} complete too.` : ''}</p></div>`;
      Show.ui.innerHTML = `${!g && !S.sets[x.k] ? '<button class="go" data-k="see">Open the set</button>' : ''}<button data-k="ok" data-pad="o" class="${g || S.sets[x.k] ? 'go' : ''}">Continue</button>`; const pick = k => Show.ui.querySelector(`[data-k=${k}]`); let to = '';
      if (pick('see')) pick('see').onclick = () => { to = x.k; Show.leave(); }; pick('ok').onclick = () => Show.leave(); (pick('see') || pick('ok')).focus();
      Show.play('level-up-overlay', { v: .8, len: 5 }); Show.flash(a[0]); [0, 260, 620, 1050].forEach((t, i) => setTimeout(() => Show.on && !Show.el.hidden && Fx.burst(innerWidth * [.5, .22, .78, .5][i], innerHeight * [.36, .3, .3, .24][i], col, i ? 60 : 130, { v: 900, k: 1, s: 11, g: 240, l: 1.8 }), calm() ? 0 : t)); await gone;
      if (to) { openSet = to; grp = x.grp; show = ''; }
    } finally { Show.on = false; Show.down(); go(openSet && N.includes(openSet) ? 'sets' : view); }
  }
  const flatCard = c => card(c, { a: 'nop' }).replace('<button', '<div').replace(/<\/button>$/, '</div>');

  // ---------- ways to get a card ----------
  const pct = v => v >= 10 ? `${Math.round(v)}%` : v >= 1 ? `${v.toFixed(1)}%` : `${v.toFixed(2)}%`, way = (t, d, b = '') => `<div><b>${t}</b><span>${d}</span>${b}</div>`;
  function ways(c) {
    const r = RewardCards[c.id], out = [];
    if (r) {
      out.push(`<div class="wide">${Missions.tile(c.id)}</div>`);
      if (r.kind === 'collect') { const L = r.ids.map(i => BY[i]).filter(y => y && !S.own[y.id]); if (L.length) out.push(`<div class="wide"><b>Still missing</b><span class="row">${L.slice(0, 10).map(y => card(y, { cls: 'mini no', a: 'view' })).join('')}${L.length > 10 ? `and ${L.length - 10} more` : ''}</span></div>`); }
      if (r.club !== undefined) {
        if (Take.run(c.id)) out.push(way('Takeover Agenda', `${Take.done(c.id)} of ${Take.jobs(c).length} goals done.`, '<button class="go" data-a="take">See the goals</button>'));
        const m = Vault.has(c.id); out.push(way('The Vault', m ? `One of this week's prizes in ${m === 'tt' ? 'Triple Threat' : 'Unlimited'}.` : 'Captains you miss take turns there, one each week.', `<button data-a="go" data-k="${m || 'tt'}">Look there</button>`), way('Limited', 'Six rings open an option pack with captains to choose from.', '<button data-a="go" data-k="lim">Look there</button>'));
      }
      return out.join('');
    }
    if (S.career && !Car.out(c)) return way(`Arrives ${Car.short(Car.relDay(c))}`, `Season ${Math.min(9, Math.floor(Car.relDay(c) / Car.LEN) + 1)} of your career. Until then nobody has it.`, `<button class="go" data-a="crjump" data-k="${Car.relDay(c)}">Go to that day</button><button data-a="go" data-k="career">Open the calendar</button>`);
    const p = realPacks().find(q => q.c.includes(c)), now = p && onSale().filter(x => x.p === p || x.p.id === p.id);
    if (p) {
      const t = p.c.reduce((a, y) => a + wt(p, y), 0), ch = wt(p, c) / t * 100, d = dropDay(p), f = now.length ? [...new Set(now.flatMap(x => x.f))] : [];
      out.push(way(`${esc(p.n)} pack`, now.length ? `On sale now. ${pct(ch)} of the ${esc(p.n)} cards that drop are this one: ${pct(ch * HIT(p))} per pack, ${pct(ch)} in a Deluxe pack.` : `${pct(ch * HIT(p))} per pack. ${d ? `Back on sale ${d === 1 ? 'tomorrow' : `in ${d} days`}.` : 'It comes back as a season pack.'}`, now.length ? `<span class="row">${f.filter(k => k !== 'opt').map(k => `<button class="${k === 'one' ? 'go' : ''}" data-a="buyreal" data-k="${esc(p.id)}" data-f="${k}" ${S.mt < costs(p)[k] ? 'disabled' : ''}>${FORM[k][0]}, ${fmt(costs(p)[k])} MT</button>`).join('')}</span>` : `<button data-a="pkset" data-k="${esc(p.id)}">See the pack</button>`));
    }
    const m = (S.market?.L || []).map((l, i) => [l, i]).find(([l]) => l.id === c.id && !l.sold); if (m) out.push(way('Marketplace', `In stock until the next full hour${/h/.test(m[0].m || '') ? ', as a Holo' : ''}${Mark.gradeOf(m[0].m || '') ? `, graded ${Mark.gradeOf(m[0].m)}` : ''}.`, `<button class="go" data-a="bid" data-i="${m[1]}" ${S.mt < m[0].p ? 'disabled' : ''}>Buy for ${fmt(m[0].p)} MT</button>`));
    const n = poolOf(c.g).length, B = PACKS.filter(q => q.odds[c.g] && poolOf(c.g).includes(c)); if (B.length) { const b = B.slice().sort((x, y) => y.odds[c.g] / y.c - x.odds[c.g] / x.c)[0]; out.push(way('Packs that are always there', `${B.map(q => `${q.n} ${pct(q.odds[c.g])}`).join(', ')} for a ${GEMS[c.g][0]} per player. This card is one of ${fmt(n)}.`, `<button data-a="buy" data-k="${b.id}" ${S.mt < b.c ? 'disabled' : ''}>${b.n}, ${fmt(b.c)} MT</button>`)); }
    out.push(way('Auction House', window.MTCloud?.online?.() ? 'Other players may have it on auction.' : 'Sign in to bid on the cards of other players.', '<button data-a="go" data-k="auction">Look there</button>'));
    if (!m) out.push(way('Marketplace', 'Restocks with 24 random cards every hour.', '<button data-a="go" data-k="market">Look there</button>'));
    return out.join('');
  }
  const oldView = A.view; A.view = (e, ...a) => {
    oldView(e, ...a); const c = BY[e?.dataset?.id], f = $('#modal .player-sheet .facts'); if (!c || !f) return; const t = $('#modal .player-tools');
    if (!S.own[c.id]) f.insertAdjacentHTML('afterend', `<section class="get"><h3>Ways to get ${esc(c.n)}</h3><div class="wayl">${ways(c)}</div></section>`);
    else if (Keep.locked(c.id)) { f.insertAdjacentHTML('beforeend', '<li class="lkd">Locked in</li>'); t?.querySelector('[data-a=cloudStage]')?.remove(); if (S.own[c.id] < 2) { t?.querySelector('[data-a=quick]')?.remove(); t?.querySelector('#lf')?.remove(); } }
    else if (t && c.id[0] === 'K') t.insertAdjacentHTML('beforeend', `<button data-a="set" data-k="s${c.s}">Open its set</button>`);
  };
  return { ways, logo, mark, look: g => LOOK[g], home, cheer, news, prizes: s => prizes({ i: s }) };
})();
