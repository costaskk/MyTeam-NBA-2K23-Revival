'use strict';
// The first minutes of a new club, and the Starter agendas.
// On record for NBA 2K23: a starter card at 80 overall (Ja Morant, Jimmy Butler or Joel Embiid) that a Triple Threat game lets you try first, a team name, "a 30-card starter kit" with
// players, customization and enhancements, a first Clutch Time game, an evolution after 6 points, and another starter for fully evolving the first. NBA 2K21 and 2K22 had five starters.
// Devin Booker and Zion Williamson fill the two open positions here. The faces of the five starter packs of NBA 2K21 are still in the files of 2K23: they are the legends below.
const Begin = (() => {
  const FIVE = ['K2361000', 'K2361087', 'K2361001', 'K2361110', 'K2361002'], ORIG = ['K2361000', 'K2361001', 'K2361002'];
  const SAY = { K2361000: 'Fast breaks, floaters and rim-shaking dunks', K2361087: 'Pull-ups and jumpers from everywhere', K2361001: 'Locks up the best scorer, then takes the last shot', K2361110: 'Power at the rim nobody wants to stand under', K2361002: 'Owns the paint at both ends' };
  const AMB = { K2361000: ['#3e7ad6', '#0c1a3c'], K2361087: ['#ff8b2e', '#2a1244'], K2361001: ['#f0405a', '#30070f'], K2361110: ['#e0b04a', '#0f2348'], K2361002: ['#3b7bff', '#3a0f22'] };
  const five = () => FIVE.map(i => BY[i]).filter(Boolean), evoFull = c => !!c && !!S.own[c.id] && !evoProg(c), B = () => S.begin = S.begin || { step: 0 }, is = id => FIVE.includes(id);

  // ---------- the first team ----------
  // Twelve players around the starter: two or three for every position, one good one at each, one from the starter's own franchise when there is one.
  function squad(star) {
    const got = [star], L = AV().filter(x => x.f && !RewardCards[x.id] && x.g !== 'fa'), take = (p, lo, hi) => { const q = L.filter(x => x.p === p && x.o >= lo && x.o <= hi && !got.some(y => y.n === x.n)), home = hi > 80 && !got.slice(1).some(x => x.t === star.t) ? q.filter(x => x.t === star.t) : [], z = (home.length ? home : q)[rnd((home.length ? home : q).length)]; if (z) got.push(z); };
    for (let p = 0; p < 5; p++) { if (p !== star.p) take(p, 79, 83); take(p, 75, 79); } take(star.p, 74, 78); while (got.length < 13) take(rnd(5), 74, 79); return got.slice(1, 13);
  }
  // 12 players, 8 pieces of customization, 10 enhancements: 30 cards.
  const LK = ['uni', 'uni', 'arena', 'ball', 'logo'];
  function kit(star) {
    const seen = new Set(), look = k => { for (let i = 0; i < 400; i++) { const c = Looks.draw(i < 200 ? 'emerald' : undefined); if ((!k || c.look === k) && !seen.has(c.key) && !Looks.has(c.look, c.id)) { seen.add(c.key); return c; } } return Looks.draw(); };
    const lab = k => { for (let i = 0; i < 60; i++) { const c = Gear.pack([], 5).find(c => c.type === k); if (c) return c; } return Gear.item({ shoe: 'shoe:1:1', boost: 'boost:1:7', badge: 'badge:1:27' }[k]); }, fresh = (k, r) => { const it = lab(k); return Gear.item([k, r, it.i].join(':')) || it; };
    return { players: squad(star), style: [...LK.map(look), look(), look(), look()], gear: [fresh('shoe', 3), fresh('shoe', 2), fresh('boost', 3), fresh('boost', 2), fresh('boost', 2), fresh('boost', 1), fresh('badge', 3), fresh('badge', 2), fresh('badge', 2), fresh('badge', 1)] };
  }
  // Everything of the kit is booked at once, so a closed window never leaves half a team.
  function found(star, k = kit(star)) {
    num('starter'); add(star, 'n', 1); k.players.forEach(c => add(c, 'n', 1)); [...k.style, ...k.gear].forEach(c => Gear.collect(c)); if (Gear.bag) Object.assign(Gear.bag(), { starter: true, style0: true });
    const L = bestFive([star, ...k.players], 13); S.line = Array.from({ length: 13 }, (_, i) => L[i]?.id || null); S.tt = L.slice().sort((a, c) => c.o - a.o).slice(0, 3).map(c => c.id); S.started = true; Object.assign(B(), { step: 3, first: star.id }); save(); return k;
  }

  // ---------- the steps ----------
  let pick = null, form = null, box = null;
  const dots = i => `<ol class="bg-dots" aria-label="Step ${i + 1} of 4">${['Your starter', 'Your team', 'Starter kit', 'First game'].map((n, k) => `<li class="${k < i ? 'ok' : k === i ? 'on' : ''}">${n}</li>`).join('')}</ol>`;
  const frame = (cls, i, h, amb) => { modal(`<section class="bg ${cls}" style="--a:${amb?.[0] || '#7b5cff'};--b:${amb?.[1] || '#140c33'}"><i class="bg-l" aria-hidden="true"></i>${i < 0 ? '' : dots(i)}${h}</section>`, true); $('#modal').classList.add('bgm'); };
  const steps = {
    0() {
      frame('w', -1, `<div class="bg-w"><img class="bg-mt" alt="MyTEAM" src="art/myteam.png"><h1>${S.career ? 'Season 1 begins' : 'Begin your legacy'}</h1><p>${S.career ? 'It is Friday, 9 September 2022. Nobody has a card yet, and the first packs are in the store.' : 'Collect yesterday\'s legends and today\'s stars, and build the team you always wanted.'} It starts with one player.</p><div class="row"><button class="go big" data-a="bgnext" data-k="1">Choose your starter</button>${S.career || window.MTWeb ? '' : '<button class="big" data-a="bgcareer">Start in Season 1, 2022</button>'}</div>${S.career || window.MTWeb ? '' : '<p class="bg-n">With <b>Choose your starter</b> every card of the year is out from the first day. <b>Start in Season 1</b> releases packs and rewards over nine seasons, as they came.</p>'}<small>Your old cards can come back too: later, under Collection, Add cards I had.</small></div><div class="bg-fan">${five().map((c, i) => `<div style="--i:${i - 2}">${card(c, { a: 'nop' })}</div>`).join('')}</div>`);
    },
    1() {
      const c = pick || (pick = BY[B().first] || five()[0]), s = evoSteps(c) || [], top = SHOW.map(i => [c.a[i], ATT[i]]).sort((a, b) => b[0] - a[0]).slice(0, 5), tried = B().tried;
      frame('c', 0, `<header><h1>Choose your starter</h1><p>One for every position. The other four come later, as Starter agendas.</p></header><div class="bg-five" role="radiogroup" aria-label="Starters">${five().map(x => `<button role="radio" aria-checked="${x === c}" data-a="bgpick" data-id="${x.id}" aria-label="${esc(`${x.o} ${x.n}, ${POS[x.p]}`)}">${flat(x)}<b>${POS[x.p]}</b></button>`).join('')}</div>
      <div class="bg-info"><div><small>${POSL[c.p]}</small><h2>${esc(c.n)}</h2><p>${SAY[c.id]}.</p></div><ul>${top.map(([v, n]) => `<li><span>${esc(n)}</span><i style="--v:${v}%"></i><b>${v}</b></li>`).join('')}</ul><div class="bg-evo"><small>Grows with you</small><p>${[c.base ? c.base.o : c.o, ...s.map(q => q[0])].map(o => `<b style="--g:${GEMS[gemOf(o)][1]}">${o}</b>`).join('<i>›</i>')}</p><span>First step: 6 points in a game</span></div></div>
      <div class="bg-b row"><button class="go big" data-a="bgnext" data-k="2">Choose ${esc(c.n)}</button><button data-a="bgtry">${tried ? 'Try three starters again' : 'Try three of them in Triple Threat first'}</button></div>`, AMB[c.id]); document.querySelector('.bg-five [aria-checked=true]')?.focus({ preventScroll: true });
    },
    2() {
      const c = BY[B().first] || five()[0], t = form || (form = { ...Team.get(), ...(S.name === 'MyTEAM' ? { city: '', name: 'MyTEAM', abbr: 'MYT' } : {}) });
      frame('t', 1, `<div class="bg-t"><form id="bgf"><h1>Name your team</h1><p>It takes the court under this name, here and on the scoreboard of NBA 2K23.</p><label>City or first line<input name="city" maxlength="17" value="${esc(t.city)}" placeholder="Optional" autocomplete="off"></label><label>Team name<input name="name" maxlength="22" value="${esc(t.name)}" required autocomplete="off"></label><label>Abbreviation<input name="abbr" maxlength="4" value="${esc(t.abbr)}" required autocomplete="off"></label><p id="bge" role="status" class="dim">Up to 22 letters for city and name together. A logo of your own can follow under Lineup.</p><div class="row"><button class="go big">Continue</button><button type="button" data-a="bgnext" data-k="1">Back</button></div></form>
      <div class="bg-ban"><img alt="" src="${crest()}"><small id="bgc">${esc(t.city || '\u00a0')}</small><h2 id="bgn">${esc(t.name)}</h2>${flat(c)}<b id="bga">${esc(t.abbr)}</b></div></div>`, AMB[c.id]);
      const f = $('#bgf'), read = () => ({ city: Team.fit(f.city.value, 17), name: Team.fit(f.name.value, 22), abbr: f.abbr.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) }); let own = !!t.typed;
      f.oninput = e => { if (e.target === f.abbr) own = true; const q = read(); if (!own) { q.abbr = Team.short(`${q.city} ${q.name}`); f.abbr.value = q.abbr; } form = { ...q, typed: own }; $('#bgc').textContent = q.city || '\u00a0'; $('#bgn').textContent = q.name || '…'; $('#bga').textContent = q.abbr; };
      f.onsubmit = e => { e.preventDefault(); const q = read(), bad = Team.check(q); if (bad) { $('#bge').textContent = bad; $('#bge').className = 'bad'; return; } Object.assign(Team.get(), q); S.name = Team.full(q); B().step = 2; open_(c); };
    },
    3() {
      const L = mine(13), S5 = L.slice(0, 5);
      frame('f', 3, `<header><h1>${esc(S.name)}</h1><p>${lineOvr(L)} overall. This is where it starts.</p></header><div class="bg-floor">${S5.map((c, i) => `<div style="--i:${i}">${flat(c)}<b>${POS[i]}</b></div>`).join('')}</div><div class="bg-bench">${L.slice(5).map(c => card(c, { sm: 1, a: 'nop' })).join('')}</div><div class="bg-b row"><button class="go big" data-a="bgplay">Play your first Clutch Time game</button><button data-a="bgres">Everything you start with</button><button data-a="bgdone">Look around first</button></div>`, AMB[B().first]);
    }
  };
  const flat = c => card(c, { a: 'nop' }).replace('<button', '<div').replace(/<\/button>$/, '</div>'), POSL = ['Point guard', 'Shooting guard', 'Small forward', 'Power forward', 'Center'];
  const show = n => { form = n === 2 ? form : null; steps[n](); };
  // The kit: a box, then thirty cards in three groups.
  async function open_(star) {
    if (Show.on) return; const k = found(star); $('#modal').hidden = true; Show.on = true; const p = { n: 'Starter Kit', w: AMB[star.id], se: 0, c: [star, ...k.players], unit: 'cards' }; let quick = calm();
    try {
      Show.up(); Show.theme(p); Show.st.innerHTML = `<div class="sbx skb">${Studio.box(Object.assign({ id: 'kit' }, p), 30, '', true)}</div>`; Show.ui.innerHTML = `<span class="dim">${PadIcon('x')} Open your 30-card starter kit</span>`; Snd.warm('game/starter-kit-open', 'flipall'); await Show.wait(); Show.ui.innerHTML = ''; Show.play('game/starter-kit-open', { alt: 'box-open-large', len: 5 }); Show.st.firstElementChild.classList.add('rip');
      const P = pal('gold').concat(p.w[0]); await nap(quick ? 60 : 1100); for (let i = 0; i < (quick ? 0 : 3); i++) { Fx.burst(innerWidth / 2, innerHeight * .5, P, 70, { up: 1, w: 1.5, v: 1200, sx: 200, s: 11, k: 1 }); await nap(210); } Show.flash(p.w[0]);
      Show.st.innerHTML = `<div class="skw"><h2>${esc(S.name)}</h2>${[['Players', k.players], ['Jerseys, courts, balls and logos', k.style], ['Shoes, boosts and badges', k.gear]].map(([n, L], g) => `<section class="g${g}"><h3>${n}<small>${L.length}</small></h3><div>${L.map((c, i) => `<span style="--d:${g * 420 + i * 55}ms">${c.item ? Gear.face(c) : card(c, { a: 'nop', sm: g ? 1 : 0 })}</span>`).join('')}</div></section>`).join('')}</div>`; wantArt(k.players); Show.play('all-cards-slide-out'); setTimeout(() => Show.on && Show.play('flipall', { v: .7 }), 450);
      Show.ui.innerHTML = '<span><b>30 cards for your club.</b> <span class="dim">None of the players can be auctioned.</span></span><button class="go" data-pad="o">Meet your team</button>'; await new Promise(r => { const b = Show.ui.querySelector('button'); b.onclick = r; b.focus(); });
    } finally { Show.on = false; Show.down(); } hud(); show(3);
  }
  function open() {
    if (S.pend && resume()) return; view = 'home'; hud(); $('#main').innerHTML = ''; const n = S.started ? 3 : Math.min(2, B().step || 0); show(n === 2 && !B().first ? 1 : n);
  }
  // Everything a new club holds, next to what NBA 2K23 gave.
  const RES = () => [
    ['Players', '13', 'Your starter, 80 to 84 overall, and 12 players from 74 to 83. None of them can be auctioned.', 'One starter of your choice and the players of the starter kit', 'coll'],
    ['MT', '5,000', 'Enough for three Base Packs. A win pays about 900 MT, and more against stronger teams.', 'No MT at the start, 1,000 MT for the first win in each of the four main modes', 'sets'],
    ['Tokens', '0', 'They come from agendas, season levels and the login calendar.', '0', 'tokens'],
    ['Free pack', '1 a day', 'Opens under Packs, every day.', 'The daily spin gave a prize for each login', 'wheel'],
    ['Jerseys, courts, balls, logos', '8', '2 jerseys, a court, a ball, a logo and 3 more of any kind, Emerald at best most of the time.', 'Jerseys, a court, a ball and a logo in the starter kit', 'lineup'],
    ['Shoes', '2', 'A Sapphire and an Emerald pair, each lifts the ratings of the player who wears it.', 'Shoes in the starter kit', 'gear'],
    ['Boosts', '4', 'One Gold, two Silver, one Bronze level, for a few games each.', 'Consumables in the starter kit', 'gear'],
    ['Badges', '4', 'One Gold, two Silver, one Bronze, for good on a player with an open slot.', 'Badge cards in the starter kit', 'gear'],
    ['Coach', '1', 'Phil Jackson runs your bench from the first game.', 'A head coach', 'lineup'],
    ['Ascension', '5 picks', 'Your first board. Season levels and games bring more.', 'Picks came with season levels', 'asc'],
    ['Season level 1', '1 reward', 'Level 1 of the season is open at once: in Season 1 it is the 90 overall free agent Giannis Antetokounmpo.', 'The same', 'agenda'],
    ['Agendas', `First steps`, 'First game, first Clutch Time win, first evolution, 10 games for Fred Jones, and the Starter agendas for the other starters.', 'The same goals led to Fred Jones and the starters', 'agenda']];
  A.bgres = () => modal(`<div class="bg-res"><h2>What a new club starts with</h2><p>On the left what you get here, on the right what is known of NBA 2K23. The extras of the paid editions (packs, a Diamond shoe, boosts) were bought and are not part of it.</p><table><thead><tr><th>Resource</th><th>You get</th><th>What it is</th><th>NBA 2K23</th></tr></thead><tbody>${RES().map(([n, v, t, r, go]) => `<tr><th>${n}</th><td><b>${v}</b></td><td>${t}</td><td>${r}</td></tr>`).join('')}</tbody></table><div class="row mt"><button class="go" data-a="${S.begin?.step === 3 ? 'bgback' : 'close'}">Back</button></div></div>`);
  A.bgback = () => show(3);
  function leave(v) { B().step = 9; save(); $('#modal').hidden = true; go(v); }
  // Closing a try-out game leads back to the choice.
  new MutationObserver(() => setTimeout(() => { const m = $('#modal'); if (m.hidden) { m.classList.remove('bgm'); if (!window.MTWeb && S && !S.started && S.begin?.tried && !S.pend && !Show.on) { hud(); show(1); } } else if (!m.querySelector('.bg')) m.classList.remove('bgm'); }, 60)).observe($('#modal'), { attributes: true, attributeFilter: ['hidden'], childList: true });

  // The try-out: three starters against a crew of the same level. Nothing to win, nothing to lose.
  const trio = () => { const c = pick && !ORIG.includes(pick.id) ? pick : null, L = ORIG.map(i => BY[i]); if (c) L[c.p === 1 ? 1 : c.p === 3 ? 1 : 0] = c; return L; };
  More.try = {
    n: 'Starter try-out', color: '#ffd24a', page: 'home', size: () => 3, ql: () => undefined, lv: () => 0, team: () => trio(), block: () => '', setup: () => ({ opp: { name: 'Blacktop regulars', cards: rivals(74, 78, 3) }, size: 3, base: 0, tok: 0 }), finish: () => { B().tried = 1; return 'Now choose the one who stays.'; },
    fin: () => ({ kind: 'pips', label: 'Try-out', size: 1, from: 0, marks: [1], note: 'Next: choose your starter', bad: 'Next: choose your starter' }), sub: () => 'Try the starters', after: () => 'Now choose your starter', strip: (G, put) => put('Nothing at stake: <b>get to know the starters</b>')
  };
  Object.assign(A, {
    bgnext: e => { const n = +e.dataset.k; if (n === 2) { B().first = (pick || five()[0]).id; B().step = 2; save(); } show(n); },
    bgpick: e => { const c = BY[e.dataset.id]; if (!c) return; pick = c; Snd.play('option-pack-select-card', { v: .6 }); show(1); },
    bgtry: () => { B().tried = 1; B().step = 1; save(); preview({ k: 'try' }); },
    bgdone: () => leave('home'), bgplay: () => { leave('play'); preview({ k: 'ct' }); },
    // Without the steps: used by tests and as a short way in.
    start: e => { const c = BY[e.dataset.id]; if (S.started || !is(c?.id)) return; found(c); B().step = 9; save(); go('home'); }
  });

  // ---------- Starter agendas ----------
  const LEG = [['K2361539', 'carmelo_anthony', 'Score 150 points with your starters', 150, 'pts'], ['K2361108', 'shaquille_oneal', 'Grab 60 rebounds with your starters', 60, 'reb'], ['K2361749', 'kevin_garnett', 'Win 15 games with a starter playing', 15, 'w'], ['K2315826', 'allen_lverson', 'Record 120 assists with your starters', 120, 'ast'], ['K2361303', 'dwyane_wade', 'Score 1,000 points with your starters', 1000, 'pts']];
  const sum = k => five().reduce((a, c) => a + (csOf(c.id)[k] || 0), 0), got = () => S.begin?.got || {}, ownN = () => five().filter(c => S.own[c.id]).length, full = () => five().filter(evoFull).length;
  // One more starter for every one that is fully evolved.
  const choices = () => S.started ? Math.max(0, Math.min(5 - ownN(), 1 + full() - ownN())) : 0;
  const legs = () => LEG.map(([id, pic, t, g, k], i) => { const v = Math.min(g, sum(k)); return { id, pic, t, g, v, i, got: !!got()['l' + i], ready: v >= g && !got()['l' + i] }; });
  // Three goals for every starter.
  const JOB = [['pts', 'points'], ['tp', 'threes'], ['stl', 'steals'], ['reb', 'rebounds'], ['blk', 'blocks']], JOBN = [100, 20, 12, 60, 15];
  const jobs = c => [['w', 'wins', 5, { tok: 10 }], [JOB[c.p][0], JOB[c.p][1], JOBN[c.p], { mt: 3000 }], ['pts', 'points', 300, { pack: 1 }]].map(([k, n, g, r], i) => { const v = Math.min(g, csOf(c.id)[k] || 0), id = c.id + i; return { id, t: `${fmt(g)} ${n} with ${c.n}`, g, v, r, got: !!got()[id], ready: !!S.own[c.id] && v >= g && !got()[id] }; });
  const ALLR = { pack: 3, tok: 60, promo: 2 }, allDone = () => full() === 5, due = () => choices() + legs().filter(x => x.ready).length + five().flatMap(jobs).filter(x => x.ready).length + +(allDone() && !got().all);
  function page() {
    const n = choices(), G = legs();
    return `<div class="sa"><section class="sa-h"><div><h2>Your starters</h2><p>Play with a starter until fully evolved, then choose the next one. All five fully evolved bring ${prizeText(ALLR).replace(' and ', ', ')}.</p></div><div class="sa-m"><b>${full()} of 5</b><span>fully evolved</span>${n ? `<button class="go" data-a="saopen">Choose your next starter</button>` : allDone() ? got().all ? '<b class="ok">Complete</b>' : '<button class="go" data-a="saall">Claim the reward</button>' : ''}</div></section>
    <div class="sa-g">${five().map(c => { const o = S.own[c.id], p = evoProg(c), e = evoOf(c); return `<article class="${o ? evoFull(c) ? 'full' : 'on' : n ? 'free' : 'no'}" style="--a:${AMB[c.id][0]}">${card(c, { cls: o ? '' : 'no' })}<h3>${esc(c.n)}</h3>${o ? `<p>${[c.base ? c.base.o : c.o, ...e.s.map(x => x[0])].map((x, i) => i === e.l ? `<b class="ok">${x}</b>` : x).join(' → ')}</p>${p ? p.full ? `<button class="go" data-a="evolve" data-id="${c.id}">Evolve to ${p.to}</button>` : evoBars(c) : '<p class="ok">Fully evolved</p>'}<div class="sa-j">${jobs(c).map(j => `<div class="${j.got ? 'got' : j.ready ? 'due' : ''}"><span>${esc(j.t.replace(` with ${c.n}`, ''))}</span>${j.got ? '<b class="ok">✓</b>' : j.ready ? `<button class="go" data-a="sajob" data-k="${j.id}">Claim</button>` : `<b>${fmt(j.v)} / ${fmt(j.g)}</b>`}<small>${esc(prizeText(j.r))}</small></div>`).join('')}</div>` : `<p class="dim">${n ? 'Yours to choose' : 'Fully evolve a starter first'}</p>`}</article>`; }).join('')}</div>
    <section class="sa-h mt"><div><h2>The class of 2021</h2><p>Five starters of NBA 2K21. Their packs never left the files of the game, and your own starters open them.</p></div></section>
    <div class="sa-l">${G.map(x => { const c = BY[x.id]; return `<article class="${x.got ? 'got' : x.ready ? 'due' : ''}"><div class="sa-p">${x.got ? card(c) : `<div class="sa-w"><img data-2k="gooeymyteam/image_myteam_starterpack_${x.pic === 'dwyane_wade' ? '' : 'screen_'}${x.pic}" alt="">${card(c, { a: 'view' })}<i>Starter pack</i></div>`}</div><h3>${c.o} ${esc(c.n)}</h3><p>${esc(x.t)}</p>${x.got ? '<b class="ok">Yours</b>' : x.ready ? `<button class="go" data-a="saleg" data-i="${x.i}">Open the pack</button>` : `<div class="bar"><i style="width:${x.v / x.g * 100}%"></i></div><small>${fmt(x.v)} of ${fmt(x.g)}</small>`}</article>`; }).join('')}</div></div>`;
  }
  const mark = k => { (B().got ||= {})[k] = 1; };
  Object.assign(A, {
    saopen: async () => {
      if (!choices() || Show.on) return; const L = five().filter(c => !S.own[c.id]); optS().unshift({ t: 'Choose your next starter', ids: L.map(c => c.id) }); save(); const had = L.map(c => c.id); await Opt.open(); if (optS()[0]?.t === 'Choose your next starter') optS().shift(); else if (had.some(i => S.own[i])) { num('starter'); Missions.xp(300); S.xp += 300; } save(); hud(); softGo('agenda');
    },
    sajob: e => { const j = five().flatMap(jobs).find(x => x.id === e.dataset.k); if (!j?.ready) return; const b = snap(); mark(j.id); payPrize(j.r, 1); Missions.xp(150 * XF); S.xp += 150; save(); hud(); softGo('agenda'); Rw.show(gained(b), { title: 'Starter agenda', sub: j.t, quick: !j.r.pack }); },
    saleg: e => { const x = legs()[+e.dataset.i]; if (!x?.ready) return; const c = BY[x.id], w = ['#ffd24a', '#241052']; mark('l' + x.i); num('starter'); save(); openPack({ id: 'st:' + x.i, n: `${c.n.split(' ').pop()} Starter Pack`, k: 1, w, gear: 1, c: [c] }, [c], { pack: 1, market: false }); },
    saall: () => { if (!allDone() || got().all) return; const b = snap(); mark('all'); payPrize(ALLR, 1); save(); hud(); softGo('agenda'); Rw.show(gained(b), { title: 'All five starters', sub: 'Every one fully evolved' }); }
  });
  return { FIVE, five, is, open, squad, kit, found, page, due, choices, legs, jobs, full, flat };
})();
