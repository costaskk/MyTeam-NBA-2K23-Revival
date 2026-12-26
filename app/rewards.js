'use strict';
// Reward animations, the step right after a game in NBA 2K23, and the Triple Threat ladder. The Vault: vault.js.
// Pictures: look/fx/asc_*, vault, coins_*, prize, trophy (tools/art/fx2.py and fx3.py). Sounds: look/snd.

const ascS = () => {
  if (S.asc) return S.asc.v === 2 ? S.asc : ascMove(S.asc); tick0(); let old = 0; for (let i = 1; i <= 30; i++) if (S.per.s.got['l' + i]) old += i % 10 === 0 ? 3 : i % 5 === 0 ? 2 : i % 4 === 2 ? 1 : 0;   // levels claimed before Ascension existed
  return S.asc = { v: 2, p: 5 + old, lv: 0, n: 0, x: 1, f: 0, op: [], b: null, won: [] };
};
const vltS = () => S.vault = S.vault || { m: 0, n: 0, wait: 0 };
const setCard = (n, set) => ALL.find(c => c.n === n && SN(c).includes(set));
const snap = () => ({ mt: S.mt, tok: S.tok, xp: S.per.s.xp, free: S.free, held: Object.assign({}, S.held), pick: ascS().p, vault: vltS().wait, door: limS().doors, opt: optS().length, spin: Wheel.n(), drop: Roof.balls(), dt: S.dt || 0, stock: Object.assign({}, S.gear?.stock), looks: new Set(Object.entries(Looks.state().own).flatMap(([k, o]) => Object.keys(o).map(i => k + ':' + i))), pb: Object.assign({}, S.pb?.own), own: Object.assign({}, S.own) });
const PN = { 0: 'Base', 1: 'Deluxe', 2: 'Diamond', 3: 'End Game' };
// What was added since the snapshot, as tiles for the reward screen.
function gained(b) {
  const L = [], up = (k, n, x) => { if (n > 0) L.push(Object.assign({ k, n }, x)); };
  up('mt', S.mt - b.mt); up('tok', S.tok - b.tok); up('xp', S.per.s.xp - b.xp); up('pick', ascS().p - b.pick);
  up('pack', S.free - b.free, { p: 1, free: 1 }); Object.entries(S.held || {}).forEach(([k, n]) => up('pack', n - (b.held[k] || 0), { p: k }));
  Object.entries(S.own).forEach(([i, n]) => { if (n > (b.own[i] || 0) && BY[i]) L.push({ k: 'card', n: 1, c: BY[i], nw: !b.own[i] }); }); up('vault', vltS().wait - b.vault); up('door', limS().doors - b.door); optS().slice(b.opt).forEach(o => L.push({ k: 'opt', n: 1, t: o.t, o })); up('spin', Wheel.n() - b.spin); up('drop', Roof.balls() - b.drop); up('dt', (S.dt || 0) - b.dt); Object.entries(S.pb?.own || {}).forEach(([id, n]) => up('pball', n - (b.pb?.[id] || 0), { id }));
  Object.entries(S.gear?.stock || {}).forEach(([i, n]) => { if (n > (b.stock[i] || 0)) L.push({ k: 'gear', n: n - (b.stock[i] || 0), c: null, it: Gear.item(i) }); }); Object.entries(Looks.state().own).forEach(([k, o]) => Object.keys(o).forEach(i => { if (b.looks && !b.looks.has(k + ':' + i)) L.push({ k: 'gear', n: 1, c: null, it: Looks.item(k, i) }); })); return L;
}
const RT = {   // label, picture, colours of the sparks, sound
  mt: [n => 'MT', n => n >= 5000 ? 'coins_m' : 'coins_s', ['#dfe8ff', '#9fb0d8', '#ffffff'], 'ascension-card-coins-appear'], tok: [n => n === 1 ? 'token' : 'tokens', () => 'token', ['#ffb44a', '#fff0c0'], 'pachinko-tokens-awarded'],
  xp: [() => 'season XP', () => 'xp', ['#5fd04f', '#d8ffd0'], 'universal-reward'], pick: [n => n === 1 ? 'Ascension pick' : 'Ascension picks', () => 'asc_up', ['#7ad7ff', '#ffb3e6', '#ffffff'], 'ascension-card-popup-before-flip'],
  door: [() => 'Choose a door', () => 'ring', ['#ffd24a', '#fff3c0', '#5fd04f'], 'limited-door-reveal-prize'], opt: [() => 'Limited Option Pack', () => 'ring', ['#ffd24a', '#ffffff'], 'rubycardreceived'], sp: [() => 'Season Points', () => 'trophy', ['#ffd24a', '#fff3c0'], 'universal-reward'], gem: [() => '', null, ['#ffffff', '#ffd24a'], 'pachinko-spwin-reward-medal-appear'],
  spin: [n => n > 1 ? `${n} spins of the wheel` : 'A spin of the wheel', () => 'asc_up', ['#5fff4f', '#ffd24a', '#ffffff'], 'pachinko-spwin-reward-medal-appear'], drop: [n => n > 1 ? `${n} balls to drop` : 'A ball to drop', () => 'token', ['#ff9a4a', '#ffd24a', '#ffffff'], 'pachinko-spwin-reward-medal-appear'],
  dt: [n => n > 1 ? 'Draft tickets' : 'Draft ticket', () => 'prize', ['#7ad7ff', '#ffffff'], 'ascension-card-popup-before-flip'], gear: [() => '', null, ['#ffd24a', '#ffffff', '#b49cff'], 'option-pack-card-redemption'],
  star: [() => '', null, ['#ffd24a', '#fff3c0', '#ffffff'], 'pachinko-spwin-reward-medal-appear'], perf: [() => '', null, ['#5fd04f', '#ffd24a', '#ffffff'], 'ascension-card-2x-appear'],
  pack: [n => '', null, ['#b49cff', '#ffd24a'], 'pachinko-packs-awarded'], pball: [() => '', null, ['#ffd24a', '#bfe4ff', '#ffffff'], 'card-spinning-ball'], card: [() => '', null, null, 'option-pack-card-redemption'], vault: [n => n > 1 ? `${n} tries at the Vault` : 'A try at the Vault', () => 'vault', ['#5fff4f', '#ffd24a', '#ffffff'], 'limited-door-reveal-prize'], tier: [() => '', () => 'trophy', ['#ffd24a', '#fff3c0', '#ff9a2e'], 'pachinko-spwin-reward-medal-appear']
};
const rtPic = x => x.k === 'pball' ? Pb.ico(x.id, x.l || 0) : x.k === 'gear' ? Gear.face(x.it) : x.k === 'spin' ? '<i class="wh-mini"></i>' : x.k === 'drop' ? '<i class="rf-ball big"></i>' : x.k === 'star' ? `<div class="stx">${[1, 2, 3].map(i => `<i class="${i <= x.n ? 'on' : ''}" style="--i:${i}">\u2605</i>`).join('')}</div>` : x.k === 'perf' ? `<div class="grd g${x.g}">${x.g}</div>` : x.k === 'card' ? card(x.c, { a: 'nop' }) : x.k === 'opt' && x.o ? Opt.art(x.o, 'sm') : x.k === 'gem' ? gemB(x.g, x.pr) : x.k === 'pack' ? wrapArt(heldArt(heldP(x.p)), 'sm') : `<img alt="" src="look/fx/${RT[x.k][1](x.n)}.webp">`;
const rtName = x => x.t || (x.k === 'pball' ? Pb.name(x.id) + (x.n > 1 ? ` ×${x.n}` : '') : x.k === 'gear' && x.it.look ? x.it.n : x.k === 'gear' ? `${x.it.type === 'badge' ? ['', 'Bronze', 'Silver', 'Gold', 'Hall of Fame'][x.it.r] : ['', 'Bronze', 'Silver', 'Gold', 'Diamond'][x.it.r]} ${x.it.n}` : x.k === 'card' ? `${x.c.o} ${x.c.n}` : x.k === 'pack' ? `${heldName(heldP(x.p))}${x.n > 1 ? 's' : ''}` : RT[x.k][0](x.n));
const BIGT = ['card', 'vault', 'tier', 'star', 'door', 'opt', 'gem', 'spin', 'drop', 'gear', 'pball'];
const rtTile = (x, i) => `<div class="rt k-${x.k}" data-i="${i}" style="--c:${x.k === 'card' ? GEMS[gq(x.c)][1] : (RT[x.k][2] || ['#b49cff'])[0]}"><div class="rti"><i class="rth"></i>${rtPic(x)}</div>${BIGT.includes(x.k) ? '' : '<b class="rtn">0</b>'}<span>${esc(rtName(x))}${x.k === 'card' && !x.nw ? '<small>You have this one already</small>' : ''}</span></div>`;
const mid2 = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
function countUp(e, to, pre = '+', ms = 650) { if (!e) return; if (calm()) { e.textContent = pre + fmt(to); return; } const t0 = performance.now(), f = t => { const q = Math.min(1, (t - t0) / ms), v = to * (1 - Math.pow(1 - q, 3)); e.textContent = pre + fmt(v); if (q < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); setTimeout(() => e.textContent = pre + fmt(to), ms + 80); }
const Rw = {
  extra: [],
  // L: tiles. o: title, sub, quick (leaves by itself), w (two colours).
  async show(L, o = {}) {
    L = this.extra.splice(0).concat(L); if (!L.length) return; while (Show.on) await nap(120); Show.on = true; let next = null;
    try {
      Show.up(); Show.rearm = null; Show.theme({ w: o.w || ['#8f6bff', '#2a1a6a'] }); let fast = false; Show.click = () => { fast = true; };
      const top = L.filter(x => x.k === 'card' && isTop(x.c)); if ((S.cut || 'full') !== 'off') for (const x of top) await Show.cut(x.c, x.nw, o.ct || 'Reward');
      Show.st.innerHTML = `<div class="rwz ${L.length > 5 ? 'many' : ''}"><div class="lite"></div>${o.title ? `<h1>${esc(o.title)}</h1>` : ''}${o.sub ? `<p>${esc(o.sub)}</p>` : ''}<div class="rwl">${L.map(rtTile).join('')}</div></div>`; wantArt(L.filter(x => x.c).map(x => x.c)); Show.ui.innerHTML = ''; Show.click = Show.leave = () => { fast = true; }; Snd.warm(...L.map(x => RT[x.k][3]));
      if (o.win) Show.play('level-up-overlay', { v: .45, len: 3 }); await nap(calm() ? 0 : o.quick ? 120 : 420);
      for (const e of Show.st.querySelectorAll('.rt')) { const x = L[+e.dataset.i], big = BIGT.includes(x.k); e.classList.add('vis'); if (!fast || big) Show.play(RT[x.k][3], { v: .75, len: 2.4 }); countUp(e.querySelector('.rtn'), x.n, x.k === 'pack' || x.k === 'perf' ? '' : '+'); const [a, b] = mid2(e); Fx.burst(a, b, RT[x.k][2] || (x.c ? pal(gq(x.c)) : ['#ffd24a']), big ? 90 : 34, { v: big ? 900 : 520, s: big ? 11 : 7, k: 1 }); if (x.k === 'mt') Fx.burst(a, b, RT.mt[2], 26, { up: 1, w: .9, v: 800, k: 3, s: 9, g: 900, dr: .4 }); if (big) Show.flash(RT[x.k][2] ? RT[x.k][2][0] : pal(gq(x.c))[0]); await nap(calm() || fast ? 60 : big ? 900 : 430); }
      const pk0 = L.find(x => x.k === 'pack'), has = k => L.some(x => x.k === k); const main = L.some(x => x.k === 'pball' && x.go) ? 'pball' : has('door') ? 'door' : has('vault') ? 'vault' : has('opt') ? 'opt' : has('spin') ? 'spin' : has('drop') ? 'drop' : ''; if (o.quick && !main) { await Promise.race([nap(1500), new Promise(r => { Show.click = Show.leave = r; })]); } else {
        Show.ui.innerHTML = `<span class="row">${main === 'pball' ? '<button class="go" data-k="pball">Break the ball</button>' : has('door') ? '<button class="go" data-k="door">Choose a door</button>' : ''}${has('vault') ? `<button class="${main === 'vault' ? 'go' : ''}" data-k="vault">Go to the Vault</button>` : ''}${has('opt') ? '<button class="go" data-k="opt">Open the option pack</button>' : ''}${has('spin') ? '<button class="go" data-k="spin">Spin the wheel</button>' : ''}${has('drop') ? '<button class="go" data-k="drop">Drop the ball</button>' : ''}${has('pick') ? '<button data-k="pick">Use your picks</button>' : ''}${pk0 ? `<button data-k="pack">Open ${pk0.n > 1 ? 'a pack' : 'the pack'} now</button>` : ''}<button class="${main ? '' : 'go'}" data-k="ok" data-pad="o">${main || has('pick') || pk0 ? 'Later' : 'Collect'}</button></span>`;
        Show.click = Show.leave = null; next = await new Promise(r => { Show.ui.querySelectorAll('button').forEach(b => b.onclick = () => r(b.dataset.k)); Show.ui.querySelector('.go').focus(); }); if (next === 'pack') next = pk0.free ? 'free' : 'pack' + pk0.p;
      }
      Show.st.querySelector('.rwz').classList.add('off'); Show.play('ascension-right-side-card-panel-hide', { v: .5, len: 1 }); await nap(calm() ? 0 : 380);
    } finally { Show.on = false; Show.down(); hud(); }
    if (next === 'pball' || Pb.waiting()) return Pb.next(); if (next === 'door') return Doors.open(); if (next === 'opt') return Opt.open(optS().length - 1); if (next === 'vault') return Vault.open(); if (next === 'spin') return Wheel.open(); if (next === 'drop') return Roof.open(); if (next === 'pick') return Asc.open(); if (next === 'free') return A.freeD(); if (next && next.startsWith('pack')) return A.heldopen({ dataset: { k: next.slice(4) } });
  }
};
// Claims keep their own logic. The reward screen shows whatever they added.
[['agc', () => ['Agenda complete'], 1], ['agall', () => ['Rewards claimed'], 0], ['lvl', e => [`Season level ${e.dataset.i}`], 1], ['login', () => [`Login streak, day ${S.log.n}`], 1]].forEach(([k, t, quick]) => { const f = A[k]; A[k] = e => { const b = snap(), n = t(e); toast.mute = true; try { f(e); } finally { toast.mute = false; } const L = gained(b); Rw.show(L, { title: n[0], quick: quick && !L.some(x => x.k === 'pack') }); }; });
A.setclaim = e => { const x = sets().find(y => y.k === e.dataset.k); if (!x || S.sets[x.k] || have(x) < x.c.length) return; const b = snap(); S.sets[x.k] = 1; S.mt += x.mt; S.tok += x.tok; ascS().p += 2; save(); go(view); const L = gained(b); Rw.show(L, { title: 'Set complete', sub: x.n, quick: 1 }).then(() => openPack(PACKS[2])); };

// ---------- right after a game in NBA 2K23: the score is in, close the game, collect ----------
// NBA 2K23 counts a shot from behind the four-point line as a three, on its scoreboard and in its box score.
// Fours of one team among the shots the reader saw: how many, and whose.
const fourTally = (shots, team = 'home') => { const by = {}, L = (Array.isArray(shots) ? shots : []).filter(x => x && x.side === team && x.four === 'four'); L.forEach(x => { if (x.who) by[x.who] = (by[x.who] || 0) + 1; }); return { n: L.length, by }; };
// The game's box score with fours taken out of the threes and their extra point added.
// F: my team's fours, O: the opponent's.
function withFours(G, R, F, O) {
  if (!R || !R[0] || !F) return R; const split = (t, n) => { const m = /(\d+)(\D+)(\d+)/.exec(t || ''); return m ? `${Math.max(0, m[1] - n)}${m[2]}${Math.max(0, m[3] - n)}` : t; };
  return R.map((L, i) => { const q = i ? O : F, cards = (i ? G.opp : G.me).cards; return q && L ? L.map(x => { const c = Missions.matchPlayer(cards, x), n = (c && q.by[c.id]) || 0; return n ? { ...x, pts: (+x.pts || 0) + n, tp: split(x.tp, n), fp: n } : x; }) : L; });
}
// a, b: the real score. board: what NBA 2K23 shows, without the extra points for fours.
function ended(G, a, b, R, shots = [], sudden = false, board = null) {
  if (board) { a = board.home; b = board.away; }
  const events = (Array.isArray(shots) ? shots : []).filter(x => x && (x.points === 3 || x.four === 'four'));
  // A four nobody was named for came from a player with a three in the box score. With a single one the case is clear.
  const squads = [G.me, G.opp], shooters = squads.map((t, k) => t.cards.filter(c => !R || !R[k]?.length || R[k].some(x => parseInt(x.tp) > 0 && Missions.matchPlayer(t.cards, x)?.id === c.id))), kOf = x => x.side === 'home' ? 0 : 1, named = events.map(x => x.who || (R && shooters[kOf(x)].length === 1 ? shooters[kOf(x)][0].id : ''));
  const review = events.map((x,i) => {
    const team = squads[kOf(x)], who = x.who && (team.cards.find(c => c.id === x.who) || BY[x.who]);
    return `<div class="shot-row"><span class="who">${who ? mini(who) : ''}<b>${esc(who ? who.n : team.name)}</b> · ${esc(x.clock)} · ${esc(x.score)}</span><span class="row">${!who ? `<select data-shooter="${i}" aria-label="Who made this shot?" hidden><option value="">Who made it?</option>${shooters[kOf(x)].map(c => `<option value="${c.id}">${esc(c.n)}</option>`).join('')}</select>` : ''}<button data-a="adjustShot" data-i="${i}" aria-pressed="false">+3 · Count as 4</button></span></div>`;
  }).join('');
  const how = S.exit || 'ask', v = [0, 0], made = k => R && R[k]?.length ? R[k].reduce((s, x) => s + (parseInt(x.tp) || 0), 0) : 30, four = (k, n) => `<label class="four"><span>${esc(n)}</span><button type="button" data-a="f4" data-k="${k}" data-d="-1" aria-label="One less">-</button><b id="f4${k}">0</b><button type="button" data-a="f4" data-k="${k}" data-d="1" aria-label="One more">+</button></label>`;
  // Shots the launcher saw go up from behind the four-point line count already, as they did during the game.
  const seen = events.map((_, i) => i).filter(i => events[i].four === 'four'), bird = 'K2361156';
  let closing = null, live = true, mode = null; const what = Match.fin(G); const shut = () => closing = closing || api('closegame', {}).catch(x => ({ ok: false, error: x.message }));
  const say = { ask: '<div><h2>Close NBA 2K23 now?</h2><p>The game has saved itself. It has to close before your next matchup.</p></div><div class="row"><button class="go" data-a="endclose">Close it and collect my rewards</button><button data-a="endstay">Keep it open and collect</button></div>', no: '<div class="row"><button class="go" data-a="endstay">Collect my rewards</button></div>' };
  modal(`<div class="fin2 fx" id="fx"><div class="fx-in"><p class="fx-eye">${Match.NAME[G.m.k] || 'Final'}${sudden ? ' · Decided in sudden death' : ''}</p><h1 class="finw" id="fw"></h1>
  <div class="fx-sb"><div class="lg-side"><img alt="" src="${crest()}"><h2>${esc(G.me.name)}</h2></div><b class="d" id="fa"></b><i></i><b class="d" id="fb"></b><div class="lg-side r">${liveBadge(G.opp)}<h2>${esc(G.opp.name)}</h2></div></div><p class="lg-plate" id="fx-plate" hidden></p><div id="fx-mode"></div>
  <div id="fx-star"></div><div class="finq" id="fq2">${how === 'ask' ? say.ask : say.no}</div></div>
  <div class="fx-more">${G.ct ? `<details class="box" ${events.length ? 'open' : ''}><summary>Review four-pointers</summary><p>NBA 2K23 puts three points on the board for a shot from behind the four-point line. ${seen.length ? `${seen.length} ${seen.length > 1 ? 'shots were' : 'shot was'} seen from there and ${seen.length > 1 ? 'count' : 'counts'} as four already. They are never counted as threes. Undo one that was a normal three.` : 'None was seen from there in this game. Mark one the launcher missed.'}</p>${review}${G.me.cards.some(c=>c.id===bird)?`<label>Trophy Case Bird · four-pointers made <input type="number" id="bird-four" min="0" max="25" value="0"></label>`:""}${four(0, G.me.name)}${four(1, G.opp.name)}</details>` : ''}${R ? `<details class="box"><summary>Box score</summary><div id="fx-box"></div></details>` : '<p>The player stats could not be read this time. The score counts all the same.</p>'}</div></div>`, true);
  const score = () => [a + v[0], b + v[1]], draw = () => { const [p, q] = score(); $('#fa').textContent = p; $('#fb').textContent = q; $('#fw').textContent = p === q ? 'Tie · Review shots' : p > q ? 'Victory' : 'Defeat'; $('#fw').className = 'finw ' + (p > q ? 'w' : p === q ? 'tie' : ''); $('#fx').classList.toggle('win', p > q); $('#fx').classList.toggle('loss', p < q); v.forEach((x, k) => { const e = $('#f4' + k); if (e) e.textContent = x; });
    const plate = $('#fx-plate'), F = tally(), O = tally(1), X = withFours(G, R, F, O); plate.hidden = !v[0] && !v[1]; plate.innerHTML = `<b>Real score, four-pointers counted.</b> NBA 2K23 shows ${a}-${b}.`;
    if (mode !== p - q) { mode = p - q; $('#fx-mode').innerHTML = Match.panel(what, p - q); }
    $('#fx-star').innerHTML = starOf(G, X); if (R) { G.fours = F; G.foeFours = O; $('#fx-box').innerHTML = realBox(G, X); } const n = $('#bird-four'); if (n && !own) n.value = F.by[bird] || 0;
    events.forEach((_, i) => { const e = $(`#modal [data-shooter="${i}"]`); if (e) { e.hidden = !marked.has(i); e.value = named[i] || ''; } }); };
  const marked = new Set(); let own = false;   // own: the number of Bird's fours was typed in
  const side = i => events[i].side === 'home' ? 0 : 1;
  const toggle = i => {
    const k = side(i), on = !marked.has(i);
    if (on && v[k] >= made(k)) return toast('Every recorded three is already included.', 1);
    if (on) marked.add(i); else marked.delete(i);
    v[k] += on ? 1 : -1;
    const button = $('#modal [data-a=adjustShot][data-i="' + i + '"]');
    button.setAttribute('aria-pressed',String(on));
    button.textContent = on ? 'Counted as 4 · Undo' : '+3 · Count as 4';
    draw();
  };
  const tally = (k = 0) => {
    const by = {}, L = [...marked].filter(i => side(i) === k); L.forEach(i => { const w = named[i]; if (w) by[w] = (by[w] || 0) + 1; });
    if (own && !k) { const q = parseInt($('#bird-four').value) || 0; if (q > 0) by[bird] = q; else delete by[bird]; }
    return { n: Math.max(v[k], Object.values(by).reduce((x, y) => x + y, 0)), by };
  };
  seen.forEach(i => { marked.add(i); v[side(i)]++; const e = $('#modal [data-a=adjustShot][data-i="' + i + '"]'); e.setAttribute('aria-pressed', 'true'); e.textContent = 'Counted as 4 · Undo'; }); draw();
  $('#bird-four')?.addEventListener('input', () => { own = true; draw(); });
  document.querySelectorAll('#modal [data-shooter]').forEach(e => e.onchange = () => { named[+e.dataset.shooter] = e.value; draw(); });
  A.adjustShot = e => toggle(+e.dataset.i);
  A.f4 = e => {
    const k = +e.dataset.k, markedTeam = [...marked].filter(i => side(i)===k);
    if (+e.dataset.d < 0 && markedTeam.length && v[k] === markedTeam.length) return toggle(markedTeam.pop());
    v[k] = Math.max(0, Math.min(made(k), v[k] + +e.dataset.d)); draw();
  };
  const pay = close => { if (!live) return; const [p, q] = score(); if (p === q) return toast('The adjusted score is tied. Review the four-pointers or undo the adjustment to keep the game result.', 1); live = false; if (close) shut(); S.pend = null; if (G.ct) { G.fours = tally(); G.foeFours = tally(1); } finish(G, p, q, null, 1.5, G.ct ? withFours(G, R, G.fours, G.foeFours) : R, { asked: 1, sudden, closing: close ? closing : how === 'close' ? shut() : null }); };
  A.endclose = () => pay(true); A.endstay = () => pay(false);
  // The owner may still be on the result screen over the game. Leaving it there closes the game and brings this page up.
  const left = async () => {
    if (!live || !$('#fq2')) return; const x = await api('exit').catch(() => ({})); if (!live || !$('#fq2')) return; if (!x.id) return void setTimeout(left, 900);
    if (x.close) { shut(); $('#fq2').innerHTML = say.no.replace('<div class="row">', '<div><h2>Your rewards</h2><p id="fq3">Closing NBA 2K23.</p></div><div class="row">'); closing.then(r => { const e = $('#fq3'); if (e) e.textContent = r.ok ? 'NBA 2K23 is closed.' : 'NBA 2K23 did not close. Close it yourself before your next game.'; }); } else if (how === 'ask') $('#fq2').innerHTML = say.no;
    $('#fq2 .go')?.focus({ preventScroll: true }); const p = $('#fx-mode'); if (p && !calm()) p.innerHTML = p.innerHTML;   // play the panel again, now that somebody sees it
  }; setTimeout(left, 50); if (how === 'close') shut(); else if (how === 'ask') api('info').then(i => { if (!i.running && live && $('#fq2')) $('#fq2').innerHTML = say.no; }).catch(() => { });
  const go1 = $('#fq2 .go'); if (go1) go1.focus({ preventScroll: true }); const [p0, q0] = score(); if (p0 > q0 && !calm()) $('#fx').insertAdjacentHTML('afterbegin', confetti()); Snd.play(p0 > q0 ? 'level-up-overlay' : 'overlay-box-reveal-card-comes-back-lands', { v: .45, len: 2.5 });
}
// Fills the line about the game's window on the result page once NBA 2K23 answered.
async function closedNote(p) { const r = await p, b = $('#exitb'); if (!b) return r.ok ? 0 : toast('NBA 2K23 did not close. Close it yourself before your next game.', 1); b.innerHTML = r.ok ? '<div><b>NBA 2K23 is closed.</b></div>' : '<div><b>NBA 2K23 does not answer. It saved this game already, so it can be forced to close.</b></div><button class="bad" data-a="exitgame" data-force="1">Force it to close</button>'; }

// ---------- Triple Threat: ladder, rising difficulty ----------
// A season starts on Rookie, and every 25 wins bring the next level. name, season wins that open it, opponents against your trio, points added to their ratings, pay
const TTD = [['Rookie', 0, -5, 0, 1], ['Semi-Pro', 25, -3, 0, 1.15], ['Pro', 50, -1, 0, 1.3], ['All-Star', 75, 0, 1, 1.5], ['Superstar', 100, 1, 2, 1.8], ['Hall of Fame', 125, 1, 4, 2.2]];   // the names are NBA 2K23's own difficulty levels, auto.ps1 sets them in the game
const TTL = () => Rot.ladder();   // [season wins, prize]: app/rotation.js
const ttW = () => { tick0(); return since('s', 'tt'); }, ttMax = () => { const w = ttW(); let t = 0; TTD.forEach((d, i) => { if (w >= d[1]) t = i; }); return t; }, ttTier = () => Number.isInteger(S.ttd) && S.ttd < ttMax() ? S.ttd : ttMax();
const lifted = (c, n) => n ? Object.assign({}, c, { a: c.a.map((v, i) => i === 34 ? v : Math.min(99, v + n)), b: n > 5 && c.b ? [...c.b].map(x => x > 0 && x < 4 ? +x + 1 : x).join('') : c.b, k: 0 }) : c;
function ttRivals() {
  const d = TTD[ttTier()], T = S.tt.map(i => BY[i]), a = Math.round(T.reduce((x, c) => x + c.o, 0) / 3), o = Math.max(70, Math.min(ttTier() > 3 ? 99 : 98, a + d[2])), mn = T.map(c => c.n); let r = [];
  for (let i = 0; r.length < 3 && i < 30; i++) r = r.concat(rivals(o - 1 - i, o + 1, 40).filter((c, k, L) => !mn.includes(c.n) && !r.some(x => x.n === c.n) && L.findIndex(x => x.n === c.n) === k).slice(0, [3, 3, 3, 5, 9, 20][ttTier()]).sort((x, y) => ttTier() > 2 ? sum(y) - sum(x) : 0)).slice(0, 3);
  return { name: `${d[0]} Crew`, cards: r, up: d[3] };
}

// ---------- Domination and Legends: choose one, two or three stars before the game ----------
const DNEED = [1, 6, 12], isDom = m => m.k === 'dom' || m.k === 'leg', starsOf = m => (m.k === 'dom' ? S.dom : S.leg)[m.t] || 0;
const domS = m => m.s || Math.min(3, starsOf(m) + 1);   // without a choice: the next star that is still missing
const domLv = (m, s = domS(m)) => Math.min(5, 1 + s + (m.k === 'leg' || m.t >= 200 ? 1 : 0)), ctLv = () => Math.min(5, 1 + Math.floor(ctTier() / 2) + ((S.ct.run || 0) >= 7 ? 1 : 0)), levelOf = m => More[m.k] ? More[m.k].lv(m) : isDom(m) ? domLv(m) : m.k === 'tt' ? ttTier() : m.k === 'ct' ? ctLv() : modeLv(m);
// What the difficulty means in a game coached here: added to every shot the opponents take.
const simEdge = G => (G.m.k === 'dom' && G.m.t < 200 ? [0, 0, .03, .09, .15, .19] : G.m.k === 'lim' ? [0, 0, .02, .05, .08, .11] : [-.04, -.02, 0, .02, .04, .06])[G.lv];
const starPick = m => `<div class="spk3" role="group" aria-label="Play for">${[1, 2, 3].map(n => { const had = starsOf(m) >= n; return `<button data-a="pstar" data-k="${n}" aria-pressed="${domS(m) === n}"><span class="st">${'\u2605'.repeat(n)}<s>${'\u2605'.repeat(3 - n)}</s></span><b>${TTD[domLv(m, n)][0]}</b><span>${n === 1 ? 'Win by any margin' : `Win by ${DNEED[n - 1]} or more`}</span><small>${had ? 'Earned already' : `+${Math.round((TTD[domLv(m, n)][4] - 1) * 100)}% MT`}</small></button>`; }).join('')}</div>`;
// Points for how well the team played. Works from a box score read in NBA 2K23 and from a game coached here.
function perf(G, a, b, g, real) {
  const t = { pts: a, reb: 0, ast: 0, stl: 0, blk: 0, to: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, dd: 0, td: 0, top: null }, two = s => (/(\d+)\D+(\d+)/.exec(s || '') || [0, 0, 0]).slice(1).map(Number);
  const R = real && real[0] && real[0].length ? real[0].map(x => { const [fgm, fga] = two(x.fg), [tpm, tpa] = two(x.tp); return { n: x.n, pts: +x.pts || 0, reb: +x.reb || 0, ast: +x.ast || 0, stl: +x.stl || 0, blk: +x.blk || 0, to: +x.to || 0, fgm, fga, tpm, tpa }; }) : g ? g.teams[0].cards.map(c => Object.assign({ n: c.n }, g.teams[0].box[c.id])) : [];
  R.forEach(x => { ['reb', 'ast', 'stl', 'blk', 'to', 'fgm', 'fga', 'tpm', 'tpa'].forEach(k => t[k] += x[k] || 0); const n = ['pts', 'reb', 'ast', 'stl', 'blk'].filter(k => x[k] >= 10).length; if (n > 2) t.td++; else if (n === 2) t.dd++; if (!t.top || x.pts > t.top.pts) t.top = x; });
  const fg = t.fga ? t.fgm / t.fga * 100 : 0, tp = t.tpa ? t.tpm / t.tpa * 100 : 0, L = [['Points', a, a * 5]]; const put = (n, v, p) => { p = Math.round(p); if (p) L.push([n, v, p]); };
  put('Rebounds', t.reb, t.reb * 6); put('Assists', t.ast, t.ast * 10); put('Steals and blocks', t.stl + t.blk, (t.stl + t.blk) * 15); put('Turnovers', t.to, -t.to * 8); if (t.fga > 9) put('Field goals', fg.toFixed(0) + '%', Math.max(0, Math.min(200, (fg - 40) * 10))); if (t.tpa > 4) put('Threes', tp.toFixed(0) + '%', Math.max(0, Math.min(150, (tp - 30) * 6)));
  put('Double-doubles', t.dd, t.dd * 40); put('Triple-doubles', t.td, t.td * 120); if (t.top && t.top.pts >= 25) put(`${t.top.n}, ${t.top.pts} points`, '', 60); if (a > b) put('Winning margin', a - b, Math.min(30, a - b) * 10);
  const score = Math.max(0, L.reduce((s, x) => s + x[2], 0)), grade = !R.length ? '' : score >= 1450 ? 'S' : score >= 1150 ? 'A' : score >= 900 ? 'B' : score >= 650 ? 'C' : 'D', m = TTD[G.lv || 0][4]; return { L, score, grade, mul: m, mt: Math.round(score * m), box: R.length > 0 };
}
const perfBox = (p, win) => `<div class="pfb mt"><div class="grd g${p.grade}">${p.grade || '-'}</div><div><h3>${fmt(p.score)} performance points</h3><p>Worth ${fmt(win ? p.mt : p.mt / 2)} MT, ${p.mul}x for the difficulty${win ? '' : ' and half after a loss'}.${p.box ? '' : ' Only the score counted, because the player stats were not read.'}</p><div class="pfl">${p.L.map(([n, v, x]) => `<span>${esc(n)}${v === '' ? '' : ` <b>${v}</b>`}</span><i class="${x < 0 ? 'neg' : ''}">${x > 0 ? '+' : ''}${fmt(x)}</i>`).join('')}</div></div></div>`;
const prizeText = r => [r.mt && fmt(r.mt) + ' MT', r.tok && r.tok + ' tokens', r.pick && `${r.pick} Ascension pick${r.pick > 1 ? 's' : ''}`, r.pack !== undefined && PACKS[r.pack].n, r.card && (c => c ? `${c.o} ${c.n}` : '')(setCard(...r.card)), r.c && (c => `${c.o} ${c.n}`)(BY[r.c.id || r.c]), ...moreText(r)].filter(Boolean).join(' and ');
function payPrize(r, na) { if (r.mt) S.mt += r.mt; if (r.tok) S.tok += r.tok; if (r.pick) ascS().p += r.pick; payMore(r, na); if (r.pack !== undefined) holdPack(r.pack, na); const c = r.c || r.card && setCard(...r.card); if (c) add(BY[c] || c, 'n'); }
// After a Triple Threat win. Returns what to tell the player.
function ttWin() {
  const w = ttW(), say = [], got = S.per.s.got; TTL().filter(([n]) => n <= w && !got['t' + n]).forEach(([n, r]) => { got['t' + n] = 1; payPrize(r); say.push(`Ladder, ${n} win${n > 1 ? 's' : ''}: ${prizeText(r)}.`); });
  const t = TTD.findIndex((d, i) => i && d[1] === w); if (t > 0) { delete S.ttd; say.push(`You moved up to ${TTD[t][0]}. Opponents are tougher and pay ${Math.round((TTD[t][4] - 1) * 100)}% more.`); Rw.extra.push({ k: 'tier', n: 1, t: `${TTD[t][0]} difficulty reached` }); }
  say.push(Vault.win('tt')); return say.join(' ');
}
const MON = () => S?.career ? Car.per() : (nowD().getFullYear() - 2026) * 12 + nowD().getMonth() - 11;
const asTile = r => r.ball || r.pb ? { k: 'pball', n: 1, id: r.pb || Pb.of(r.ball) } : r.look ? { k: 'gear', n: 1, it: Looks.item(...r.look.split(':')) } : r.pk ? { k: 'pack', n: 1, p: r.pk } : r.spin ? { k: 'spin', n: r.spin } : r.item ? { k: 'gear', n: 1, it: Gear.item(r.item) } : r.dt ? { k: 'dt', n: r.dt } : r.gear ? { k: 'pack', n: 1, p: r.gear } : r.promo ? { k: 'pack', n: r.promo, p: promoNow().id } : r.c ? (c => ({ k: 'card', n: 1, c, nw: !S.own[c.id] }))(BY[r.c.id || r.c]) : r.pack !== undefined ? { k: 'pack', n: 1, p: r.pack } : r.pick ? { k: 'pick', n: r.pick } : r.tok ? { k: 'tok', n: r.tok } : { k: 'mt', n: r.mt };
const still = x => `<div class="rt vis k-${x.k}" style="--c:${x.k === 'card' ? GEMS[gq(x.c)][1] : RT[x.k][2][0]}"><div class="rti"><i class="rth"></i>${rtPic(x)}</div>${x.k === 'card' || x.k === 'tier' || x.k === 'pball' ? '' : `<b class="rtn">${x.k === 'pack' ? '' : '+'}${x.k === 'pack' ? '1' : fmt(x.n)}</b>`}<span>${esc(rtName(x))}</span></div>`;
A.ttd = e => { const t = +e.dataset.k; if (t > ttMax()) return; if (t === ttMax()) delete S.ttd; else S.ttd = t; again(); };
V.tt = () => {
  const w = ttW(), mx = ttMax(), t = ttTier(), T = S.tt.map(i => BY[i]), full = T.every(Boolean), nx = TTL().find(([n]) => n > w), nt = TTD[mx + 1];
  return `<section class="tth"><div><img class="ml" src="look/fx/m_triplethreat.webp" alt="Triple Threat"><p>Three on three, first to 21. Your trio against ${esc(TTD[t][0])} opponents.</p><div class="row"><button class="go" data-a="mode" data-k="tt">Play Triple Threat</button><button data-a="lnt" data-k="tt">${full ? 'Change lineup' : 'Pick your three players'}</button></div><p class="ttw"><b>${w}</b> win${w === 1 ? '' : 's'} this season, ${S.ttw} in all</p></div><div class="fan">${T.filter(Boolean).map(c => card(c)).join('')}</div></section>
  <div class="row sp mt"><h2>Difficulty</h2><span class="dim">${nt ? `${nt[1] - w} more win${nt[1] - w === 1 ? '' : 's'} to ${nt[0]}` : 'Top level reached'}</span></div><div class="diff">${TTD.map((d, i) => `<button data-a="ttd" data-k="${i}" aria-pressed="${i === t}" class="${i <= mx ? 'ok' : ''}" ${i <= mx ? '' : 'disabled'}><b>${d[0]}</b><span>${i <= mx ? i ? `+${Math.round((d[4] - 1) * 100)}% MT` : 'Standard pay' : `At ${d[1]} wins`}</span></button>`).join('')}</div><p>Every 25 wins NBA 2K23 itself moves to the next difficulty, and the opponents bring better cards. A new season starts on Rookie again. You can step back to a lower level.</p>
  ${Vault.box('tt')}
  <div class="row sp mt"><h2>Season ladder<small class="lsn">Season ${Rot.sn()} rewards</small></h2>${clock(nextMonth(), 'New ladder in')}</div><p>${nx ? `Next reward at ${nx[0]} win${nx[0] > 1 ? 's' : ''}, ${nx[0] - w} to go. The further you climb, the longer the way to the next one, and the better it gets.` : 'You finished the whole ladder.'} ${esc(Rot.note())}</p><div class="lad">${TTL().map(([n, r]) => { const c = r.card ? setCard(...r.card) : r.c, g = S.per.s.got['t' + n]; return `<div class="ld ${n % 25 ? '' : 'mile'} ${g ? 'got' : nx && nx[0] === n ? 'nx' : ''}"><small>${n} win${n > 1 ? 's' : ''}</small><div class="ldi">${c ? card(c, { sm: 1 }) : rtPic(asTile(r))}</div><b>${esc(prizeText(r))}</b></div>`; }).join('')}</div>`;
};
After.tt = () => { const e = document.querySelector('.ld.nx'), l = document.querySelector('.lad'); if (e) l.scrollLeft = e.offsetLeft - l.offsetLeft - 160; };

NAV.splice(3, 0, ['asc', 'Ascension']); SUB.tt = 'play';
const navDot = k => k === 'asc' ? ascS().p : k === 'play' ? vltS().wait + limS().doors + Wheel.n() + Roof.balls() + Exhib.ready() : 0;
