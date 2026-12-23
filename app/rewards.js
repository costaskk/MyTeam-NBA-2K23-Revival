'use strict';
// Reward animations, the step right after a game in NBA 2K23, the Triple Threat ladder with its vault, and Ascension.
// Pictures: look/fx/asc_*, vault, coins_*, prize, trophy (tools/art/fx2.py and fx3.py). Sounds: look/snd.

const ascS = () => {
  if (S.asc) return S.asc; tick0(); let old = 0; for (let i = 1; i <= 30; i++) if (S.per.s.got['l' + i]) old += reward(i).pick || 0;   // levels claimed before Ascension existed
  return S.asc = { p: 5 + old, lv: 0, n: 0, x: 1, op: [], b: null, won: [] };
};
const vltS = () => S.vault = S.vault || { m: 0, n: 0, wait: 0 };
const setCard = (n, set) => ALL.find(c => c.n === n && SN(c).includes(set));
const snap = () => ({ mt: S.mt, tok: S.tok, xp: S.per.s.xp, free: S.free, held: Object.assign({}, S.held), pick: ascS().p, vault: vltS().wait, door: limS().doors, opt: optS().length, own: Object.assign({}, S.own) });
const PN = { 0: 'Base', 1: 'Deluxe', 2: 'Diamond', 3: 'End Game' };
// What was added since the snapshot, as tiles for the reward screen.
function gained(b) {
  const L = [], up = (k, n, x) => { if (n > 0) L.push(Object.assign({ k, n }, x)); };
  up('mt', S.mt - b.mt); up('tok', S.tok - b.tok); up('xp', S.per.s.xp - b.xp); up('pick', ascS().p - b.pick);
  up('pack', S.free - b.free, { p: 1, free: 1 }); Object.entries(S.held || {}).forEach(([k, n]) => up('pack', n - (b.held[k] || 0), { p: k }));
  Object.entries(S.own).forEach(([i, n]) => { if (n > (b.own[i] || 0) && BY[i]) L.push({ k: 'card', n: 1, c: BY[i], nw: !b.own[i] }); }); up('vault', vltS().wait - b.vault); up('door', limS().doors - b.door); up('opt', optS().length - b.opt); return L;
}
const RT = {   // label, picture, colours of the sparks, sound
  mt: [n => 'MT', n => n >= 5000 ? 'coins_m' : 'coins_s', ['#dfe8ff', '#9fb0d8', '#ffffff'], 'ascension-card-coins-appear'], tok: [n => n === 1 ? 'token' : 'tokens', () => 'token', ['#ffb44a', '#fff0c0'], 'pachinko-tokens-awarded'],
  xp: [() => 'season XP', () => 'xp', ['#5fd04f', '#d8ffd0'], 'universal-reward'], pick: [n => n === 1 ? 'Ascension pick' : 'Ascension picks', () => 'asc_up', ['#7ad7ff', '#ffb3e6', '#ffffff'], 'ascension-card-flip-with-pop'],
  door: [() => 'Choose a door', () => 'ring', ['#ffd24a', '#fff3c0', '#5fd04f'], 'limited-door-reveal-prize'], opt: [() => 'Limited Option Pack', () => 'ring', ['#ffd24a', '#ffffff'], 'pachinko-spwin-reward-medal-appear'], sp: [() => 'Season Points', () => 'trophy', ['#ffd24a', '#fff3c0'], 'universal-reward'], gem: [() => '', null, ['#ffffff', '#ffd24a'], 'pachinko-spwin-reward-medal-appear'],
  star: [() => '', null, ['#ffd24a', '#fff3c0', '#ffffff'], 'pachinko-spwin-reward-medal-appear'], perf: [() => '', null, ['#5fd04f', '#ffd24a', '#ffffff'], 'ascension-card-2x-appear'],
  pack: [n => '', null, ['#b49cff', '#ffd24a'], 'pachinko-packs-awarded'], card: [() => '', null, null, 'option-pack-card-redemption'], vault: [() => 'The Vault is open', () => 'vault', ['#5fff4f', '#ffd24a', '#ffffff'], 'limited-door-reveal-prize'], tier: [() => '', () => 'trophy', ['#ffd24a', '#fff3c0', '#ff9a2e'], 'pachinko-spwin-reward-medal-appear']
};
const rtPic = x => x.k === 'star' ? `<div class="stx">${[1, 2, 3].map(i => `<i class="${i <= x.n ? 'on' : ''}" style="--i:${i}">\u2605</i>`).join('')}</div>` : x.k === 'perf' ? `<div class="grd g${x.g}">${x.g}</div>` : x.k === 'card' ? card(x.c, { a: 'nop' }) : x.k === 'gem' ? gemB(x.g, x.pr) : x.k === 'pack' ? wrapArt(heldArt(heldP(x.p)), 'sm') : `<img alt="" src="look/fx/${RT[x.k][1](x.n)}.webp">`;
const rtName = x => x.t || (x.k === 'card' ? `${x.c.o} ${x.c.n}` : x.k === 'pack' ? `${heldName(heldP(x.p))}${x.n > 1 ? 's' : ''}` : RT[x.k][0](x.n));
const rtTile = (x, i) => `<div class="rt k-${x.k}" data-i="${i}" style="--c:${x.k === 'card' ? GEMS[gq(x.c)][1] : (RT[x.k][2] || ['#b49cff'])[0]}"><div class="rti"><i class="rth"></i>${rtPic(x)}</div>${['card', 'vault', 'tier', 'star', 'door', 'opt', 'gem'].includes(x.k) ? '' : '<b class="rtn">0</b>'}<span>${esc(rtName(x))}${x.k === 'card' && !x.nw ? '<small>You have this one already</small>' : ''}</span></div>`;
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
      Show.st.innerHTML = `<div class="rwz ${L.length > 5 ? 'many' : ''}"><div class="lite"></div>${o.title ? `<h1>${esc(o.title)}</h1>` : ''}${o.sub ? `<p>${esc(o.sub)}</p>` : ''}<div class="rwl">${L.map(rtTile).join('')}</div></div>`; wantArt(L.filter(x => x.c).map(x => x.c)); Show.ui.innerHTML = ''; Show.click = () => { fast = true; };
      if (o.win) Show.play('level-up-overlay', { v: .45, len: 3 }); await nap(calm() ? 0 : o.quick ? 120 : 420);
      for (const e of Show.st.querySelectorAll('.rt')) { const x = L[+e.dataset.i], big = ['card', 'vault', 'tier', 'star', 'door', 'opt', 'gem'].includes(x.k); e.classList.add('vis'); if (!fast || big) Show.play(RT[x.k][3], { v: .75, len: 2.4 }); countUp(e.querySelector('.rtn'), x.n, x.k === 'pack' || x.k === 'perf' ? '' : '+'); const [a, b] = mid2(e); Fx.burst(a, b, RT[x.k][2] || pal(gq(x.c)), big ? 90 : 34, { v: big ? 900 : 520, s: big ? 11 : 7, k: 1 }); if (x.k === 'mt') Fx.burst(a, b, RT.mt[2], 26, { up: 1, w: .9, v: 800, k: 3, s: 9, g: 900, dr: .4 }); if (big) Show.flash(RT[x.k][2] ? RT[x.k][2][0] : pal(gq(x.c))[0]); await nap(calm() || fast ? 60 : big ? 900 : 430); }
      const pk0 = L.find(x => x.k === 'pack'), has = k => L.some(x => x.k === k); const main = has('door') ? 'door' : has('vault') ? 'vault' : has('opt') ? 'opt' : ''; if (o.quick && !main) { Show.click = null; await Promise.race([nap(1500), Show.wait()]); } else {
        Show.ui.innerHTML = `<span class="row">${has('door') ? '<button class="go" data-k="door">Choose a door</button>' : ''}${has('vault') ? `<button class="${main === 'vault' ? 'go' : ''}" data-k="vault">Open the Vault</button>` : ''}${has('opt') ? '<button class="go" data-k="opt">Choose your player</button>' : ''}${has('pick') ? '<button data-k="pick">Use your picks</button>' : ''}${pk0 ? `<button data-k="pack">Open ${pk0.n > 1 ? 'a pack' : 'the pack'} now</button>` : ''}<button class="${main ? '' : 'go'}" data-k="ok">${main || has('pick') || pk0 ? 'Later' : 'Collect'}</button></span>`;
        Show.click = null; next = await new Promise(r => { Show.ui.querySelectorAll('button').forEach(b => b.onclick = () => r(b.dataset.k)); Show.ui.querySelector('.go').focus(); }); if (next === 'pack') next = pk0.free ? 'free' : 'pack' + pk0.p;
      }
      Show.st.querySelector('.rwz').classList.add('off'); Show.play('ascension-right-side-card-panel-hide', { v: .5, len: 1 }); await nap(calm() ? 0 : 380);
    } finally { Show.on = false; Show.down(); hud(); }
    if (next === 'door') return Doors.open(); if (next === 'opt') return Opt.open(); if (next === 'vault') return Vault.open(); if (next === 'pick') return Asc.open(); if (next === 'free') return A.freeD(); if (next && next.startsWith('pack')) return A.heldopen({ dataset: { k: next.slice(4) } });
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

// ---------- Triple Threat: ladder, rising difficulty, vault ----------
// name, season wins that open it, opponents against your trio, points added to their ratings, pay
const TTD = [['Rookie', 0, -5, 0, 1], ['Semi-Pro', 3, -3, 0, 1.15], ['Pro', 8, -1, 0, 1.3], ['All-Star', 15, 0, 1, 1.5], ['Superstar', 25, 1, 2, 1.8], ['Hall of Fame', 40, 1, 4, 2.2]];   // the names are NBA 2K23's own difficulty levels, auto.ps1 sets them in the game
const TTL = [[1, { mt: 1500 }], [3, { tok: 10 }], [5, { pick: 2 }], [8, { mt: 4000 }], [10, { pack: 2 }], [15, { pick: 3 }], [20, { tok: 40 }], [25, { pack: 2, tok: 25 }], [30, { pack: 3 }], [40, { pick: 5 }], [50, { pack: 3, tok: 30 }], [60, { mt: 25000 }], [75, { pack: 3, tok: 60 }], [100, { pack: 3, tok: 50 }], [125, { mt: 40000 }], [150, { pick: 10 }], [200, { tok: 150 }], [250, { tok: 100, pack: 3 }]];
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
const domLv = (m, s = domS(m)) => Math.min(5, 1 + s + (m.k === 'leg' || m.t >= 200 ? 1 : 0)), ctLv = () => Math.min(5, 2 + Math.floor((S.ct.run || 0) / 3)), levelOf = m => isDom(m) ? domLv(m) : m.k === 'tt' ? ttTier() : m.k === 'ct' ? ctLv() : modeLv(m);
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
function payPrize(r) { if (r.mt) S.mt += r.mt; if (r.tok) S.tok += r.tok; if (r.pick) ascS().p += r.pick; payMore(r); if (r.pack !== undefined) { S.held = S.held || {}; S.held[r.pack] = (S.held[r.pack] || 0) + 1; } const c = r.c || r.card && setCard(...r.card); if (c) add(c); }
const rushOn = () => eventBy('vault'), vltOdds = () => { const m = vltS().m, r = rushOn().on; return m >= (r ? 2 : 8) ? 1 : Math.min(.9, r ? .5 : .12 + .04 * m); };
// After a Triple Threat win. Returns what to tell the player.
function ttWin() {
  const w = ttW(), say = [], got = S.per.s.got; TTL.filter(([n]) => n <= w && !got['t' + n]).forEach(([n, r]) => { got['t' + n] = 1; payPrize(r); say.push(`Ladder, ${n} win${n > 1 ? 's' : ''}: ${prizeText(r)}.`); });
  const t = TTD.findIndex((d, i) => i && d[1] === w); if (t > 0) { delete S.ttd; say.push(`You moved up to ${TTD[t][0]}. Opponents are tougher and pay ${Math.round((TTD[t][4] - 1) * 100)}% more.`); Rw.extra.push({ k: 'tier', n: 1, t: `${TTD[t][0]} difficulty reached` }); }
  const v = vltS(); if (Math.random() < vltOdds()) { v.m = 0; v.wait++; v.n++; say.push('The Vault has opened.'); } else v.m++; return say.join(' ');
}
const MON = () => (new Date().getFullYear() - 2026) * 12 + new Date().getMonth() - 11;
const vltStars = () => [BY[Missions.featuredVault()]], vltStar = () => { const L = vltStars(); return L[modn(MON(), L.length)]; };
function vltBoxes() {
  const any = L => L[rnd(L.length)], top = Math.random() < .5 ? { card: 1, c: vltStar().id } : { c: any(poolOf(any(['diamond', 'pink', 'opal']))).id }, L = [top, any([{ pack: 3 }, { tok: 80 }, { mt: 20000 }]), any([{ pick: 4 }, { pack: 2 }, { tok: 45 }]), { mt: any([6000, 8000, 10000]) }, any([{ tok: 25 }, { pick: 2 }, { pack: 1 }])];
  for (let i = L.length - 1; i; i--) { const j = rnd(i + 1); [L[i], L[j]] = [L[j], L[i]]; } return L;
}
const asTile = r => r.promo ? { k: 'pack', n: r.promo, p: promoNow().id } : r.c ? { k: 'card', n: 1, c: BY[r.c], nw: !S.own[r.c] } : r.pack !== undefined ? { k: 'pack', n: 1, p: r.pack } : r.pick ? { k: 'pick', n: r.pick } : r.tok ? { k: 'tok', n: r.tok } : { k: 'mt', n: r.mt };
const still = x => `<div class="rt vis k-${x.k}" style="--c:${x.k === 'card' ? GEMS[gq(x.c)][1] : RT[x.k][2][0]}"><div class="rti"><i class="rth"></i>${rtPic(x)}</div>${x.k === 'card' || x.k === 'tier' ? '' : `<b class="rtn">${x.k === 'pack' ? '' : '+'}${x.k === 'pack' ? '1' : fmt(x.n)}</b>`}<span>${esc(rtName(x))}</span></div>`;
const Vault = {
  async open() {
    const v = vltS(); if (v.wait < 1 || Show.on) return; Show.on = true; v.box = v.box || vltBoxes(); save(); const B = v.box;
    try {
      Show.up(); Show.rearm = null; Show.theme({ w: ['#5fff4f', '#1a1038'] }); Show.st.innerHTML = '<div class="vlt"><div class="vglow"></div><div class="vbase"></div><div class="vdoor"></div></div><p class="hint">Click to open the Vault</p>'; Show.play('reward-market-dark-matters-show', { v: .6 });
      await Show.wait(); const d = Show.st.querySelector('.vlt'); Show.st.querySelector('.hint').remove(); d.classList.add('turn'); Show.play('card-grading-press-and-hold'); await nap(calm() ? 50 : 1500); d.classList.add('open'); Show.play('box-open-large', { len: 4 }); for (let i = 0; i < 3; i++) { const [x, y] = mid2(d.querySelector('.vdoor')); Fx.burst(x, y, RT.vault[2], 60, { v: 900, k: 1, s: 11 }); await nap(calm() ? 0 : 420); } d.classList.add('go'); await nap(calm() ? 0 : 650); Show.flash('#eaffd8'); await nap(150);
      Show.st.innerHTML = `<div class="vpick"><h1>Choose one box</h1><p>One pick, and what is inside is yours.</p><div class="hand">${B.map((_, i) => `<div class="fc bx" data-i="${i}" tabindex="0" role="button" aria-label="Box ${i + 1}" style="--d:${i * 90}ms;--c:#5fd04f"><div class="in"><div class="bk"><img alt="" src="look/fx/prize.webp"></div><div class="ft"></div></div></div>`).join('')}</div></div>`; Show.play('ascension-right-side-card-panel-show');
      const e = await new Promise(r => { const f = x => { const c = x.target.closest('.fc'); if (c) { Show.click = null; r(c); } }; Show.click = f; }), i = +e.dataset.i, r = B[i], x = asTile(r); v.wait--; delete v.box; num('vault'); payPrize(r.c ? { c: BY[r.c] } : r); save();
      const turn = (el, t, q) => { el.querySelector('.ft').innerHTML = still(t); el.classList.add('on'); if (t.c) wantArt([t.c]); if (!q) { const [a, b] = mid2(el); Fx.burst(a, b, RT[t.k][2] || pal(gq(t.c)), 110, { v: 1000, k: 1, s: 12 }); } };
      Show.play('limited-door-select-other-prize'); e.classList.add('mine'); await nap(calm() ? 0 : 700); if (x.c && isTop(x.c) && (S.cut || 'full') !== 'off') await Show.cut(x.c, x.nw, BY[r.c] === vltStar() ? 'Vault star' : 'From the Vault'); else Show.play('limited-door-reveal-prize'); turn(e, x); await nap(calm() ? 0 : 1100);
      for (const o of Show.st.querySelectorAll('.fc')) if (o !== e) { o.classList.add('lost'); turn(o, asTile(B[+o.dataset.i]), 1); Show.play('generic-card-flip', { v: .35 }); await nap(calm() ? 0 : 130); } Show.st.querySelector('.vpick h1').textContent = rtName(x) + (x.k === 'mt' || x.k === 'tok' || x.k === 'pick' ? `, ${fmt(x.n)}` : ''); Show.st.querySelector('.vpick p').textContent = 'Added to your account. The other boxes held the prizes shown.';
      Show.ui.innerHTML = `<span class="row">${v.wait ? '<button class="go" data-k="more">Open the next Vault</button>' : ''}<button class="${v.wait ? '' : 'go'}" data-k="ok">Done</button></span>`; const k = await new Promise(q => { Show.ui.querySelectorAll('button').forEach(b => b.onclick = () => q(b.dataset.k)); Show.ui.querySelector('.go').focus(); }); if (k === 'more') setTimeout(() => Vault.open(), 60);
    } finally { Show.on = false; Show.down(); go(view); }
  }
};
A.vault = () => Vault.open(); A.ttd = e => { const t = +e.dataset.k; if (t > ttMax()) return; if (t === ttMax()) delete S.ttd; else S.ttd = t; again(); };
V.tt = () => {
  const w = ttW(), mx = ttMax(), t = ttTier(), T = S.tt.map(i => BY[i]), full = T.every(Boolean), v = vltS(), R = rushOn(), odds = vltOdds(), st = vltStar(), nx = TTL.find(([n]) => n > w), nt = TTD[mx + 1], sure = Math.max(1, (R.on ? 2 : 8) - v.m + 1);
  return `<section class="tth"><div><img class="ml" src="look/fx/m_triplethreat.webp" alt="Triple Threat"><p>Three on three, first to 21. Your trio against ${esc(TTD[t][0])} opponents.</p><div class="row"><button class="go" data-a="mode" data-k="tt">Play Triple Threat</button><button data-a="lnt" data-k="tt">${full ? 'Change lineup' : 'Pick your three players'}</button></div><p class="ttw"><b>${w}</b> win${w === 1 ? '' : 's'} this season, ${S.ttw} in all</p></div><div class="fan">${T.filter(Boolean).map(c => card(c)).join('')}</div></section>
  <div class="row sp mt"><h2>Difficulty</h2><span class="dim">${nt ? `${nt[1] - w} more win${nt[1] - w === 1 ? '' : 's'} to ${nt[0]}` : 'Top level reached'}</span></div><div class="diff">${TTD.map((d, i) => `<button data-a="ttd" data-k="${i}" aria-pressed="${i === t}" class="${i <= mx ? 'ok' : ''}" ${i <= mx ? '' : 'disabled'}><b>${d[0]}</b><span>${i <= mx ? i ? `+${Math.round((d[4] - 1) * 100)}% MT` : 'Standard pay' : `At ${d[1]} wins`}</span></button>`).join('')}</div><p>Every few wins NBA 2K23 itself moves to the next difficulty, and the opponents bring better cards. You can step back to a lower level.</p>
  <div class="vpan mt ${v.wait ? 'rdy' : ''}"><div class="vimg"></div><div><h2>${v.wait ? `${v.wait > 1 ? v.wait + ' Vaults are' : 'The Vault is'} open` : 'The Vault'}</h2>${v.wait ? '<p>Pick one of five boxes.</p><button class="go" data-a="vault">Open the Vault</button>' : `<p>Any Triple Threat win can open it. Your next win has a ${Math.round(odds * 100)}% chance, and it opens within ${sure} win${sure > 1 ? 's' : ''} at the latest.</p><div class="bar"><i style="width:${odds * 100}%"></i></div>`}<p class="${R.on ? 'rule yes' : ''}">${R.on ? 'Vault Rush is on: the Vault opens about every second win.' : 'Vault Rush, every Wednesday and Saturday from 18:00: it opens about every second win.'} ${clock(R.end, R.on ? 'Ends in' : 'Starts in')}</p></div><div class="vst">${card(st)}<p>This month's star, in one box of every second Vault.</p></div></div>
  <div class="row sp mt"><h2>Season ladder</h2>${clock(nextMonth(), 'New ladder in')}</div><p>${nx ? `Next reward at ${nx[0]} win${nx[0] > 1 ? 's' : ''}, ${nx[0] - w} to go. Rewards are paid right after the game.` : 'You finished the whole ladder.'}</p><div class="lad">${TTL.map(([n, r]) => { const c = r.card && setCard(...r.card), g = S.per.s.got['t' + n]; return `<div class="ld ${g ? 'got' : nx && nx[0] === n ? 'nx' : ''}"><small>${n} win${n > 1 ? 's' : ''}</small><div class="ldi">${c ? card(c, { sm: 1 }) : rtPic(asTile(r))}</div><b>${esc(prizeText(r))}</b></div>`; }).join('')}</div>`;
};
After.tt = () => { const e = document.querySelector('.ld.nx'), l = document.querySelector('.lad'); if (e) l.scrollLeft = e.offsetLeft - l.offsetLeft - 160; };

// ---------- Ascension: five floors, one prize at the top ----------
const ASCG = [['Isiah Thomas', 'Season 6 Rewards'], ['Monta Ellis', 'Season 5 Rewards'], ['B.J. Armstrong', 'Season 1 / Season Rewards']];
const ascGrand = (n = ascS().n) => { const L = ASCG.map(g => setCard(...g)).filter(Boolean); return L[modn(MON() + n, L.length)]; };
const ASCF = ['Street level', 'Second floor', 'Third floor', 'Skyline', 'The summit'];
function ascBoard(lv) {
  const mt = k => ({ k: 'mt', n: Math.round([600, 1200, 2200, 4000, 8000][lv] * (.8 + Math.random() * .6) / 50) * 50 }), tok = () => ({ k: 'tok', n: [4, 7, 12, 20, 40][lv] + rnd(3) }), pack = p => ({ k: 'pack', n: 1, p }), crd = g => { const L = poolOf(g); return { k: 'card', n: 1, id: L[rnd(L.length)].id }; }, x = n => ({ k: 'x', n }), up = { k: 'up' }, free = { k: 'pick', n: 1 };
  const L = [[up, up, x(2), pack(0), free, tok(), tok(), tok(), mt(), mt(), mt(), mt()], [up, up, x(2), pack(1), free, tok(), tok(), mt(), mt(), mt()], [up, x(2), pack(1), crd('amethyst'), tok(), tok(), mt(), mt()], [up, x(3), pack(2), crd('diamond'), tok(), mt()], [{ k: 'top' }, pack(3), crd('pink'), tok(), mt()]][lv];
  for (let i = L.length - 1; i; i--) { const j = rnd(i + 1); [L[i], L[j]] = [L[j], L[i]]; } return L;
}
const ascNow = () => { const s = ascS(); if (!s.b) { s.b = ascBoard(s.lv); s.op = []; save(); } return s; };
const Asc = {
  face(x, grand) { if (x.k === 'up') return '<div class="aup"><img alt="" src="look/fx/asc_up.webp"><b>Ascend</b></div>'; if (x.k === 'top') return '<div class="aup"><img alt="" src="look/fx/asc_grand.webp"><b>Grand prize</b></div>'; if (x.k === 'x') return `<div class="amul"><b>${x.n}x</b><span>on your next MT or tokens</span></div>`; return still(x.k === 'card' ? { k: 'card', n: 1, c: BY[x.id], nw: true } : x); },
  tower() { const s = ascS(); return `<div class="twr"><div class="tgp">${card(ascGrand(), { sm: 1, a: 'nop' })}<small>Grand prize</small></div>${[4, 3, 2, 1, 0].map(i => `<div class="tf ${i === s.lv ? 'on' : i < s.lv ? 'ok' : ''}" style="--w:${100 - i * 12}%"><span>${ASCF[i]}</span></div>`).join('')}</div>`; },
  board() { const s = ascNow(); return `<div class="abd f${s.lv}">${s.b.map((x, i) => `<div class="fc ac ${s.op.includes(i) ? 'on' : ''}" data-i="${i}" ${s.op.includes(i) ? '' : 'tabindex="0" role="button"'} aria-label="Card ${i + 1}" style="--d:${i * 45}ms;--c:#b49cff"><div class="in"><div class="bk"></div><div class="ft">${s.op.includes(i) ? this.face(x) : ''}</div></div></div>`).join('')}</div>`; },
  draw(fresh) { const s = ascNow(); Show.st.innerHTML = `<div class="asc ${fresh || ''}"><div class="al">${this.tower()}</div><div class="am"><h1>${ASCF[s.lv]}</h1><p>${s.lv === 4 ? 'One of these cards holds the grand prize.' : `Find ${s.b.filter(x => x.k === 'up').length > 1 ? 'an' : 'the'} Ascend card to climb.`}</p>${this.board()}</div><div class="ar" id="ar"></div></div>`; this.side(); wantArt([ascGrand(), ...s.b.filter((x, i) => x.id && s.op.includes(i)).map(x => BY[x.id])]); },
  side() { const s = ascS(), a = $('#ar'); if (a) a.innerHTML = `<div class="apk"><b>${s.p}</b><span>pick${s.p === 1 ? '' : 's'} left</span></div>${s.x > 1 ? `<div class="amx">${s.x}x waiting</div>` : ''}<h3>This visit</h3><ul>${this.log.slice(-9).reverse().map(t => `<li>${esc(t)}</li>`).join('') || '<li>Nothing yet</li>'}</ul>`; Show.ui.innerHTML = s.p ? '<span class="dim">Turn over any card. Your place in the tower is kept.</span><button data-k="out">Leave</button>' : '<span><b>No picks left.</b> <span class="dim">Your place in the tower is kept.</span></span><button class="go" data-k="out">Done</button>'; Show.ui.querySelector('[data-k=out]').onclick = () => this.leave && this.leave(); },
  log: [],
  async open() {
    if (Show.on) return; Show.on = true; this.log = []; ascNow(); const before = snap();
    try {
      Show.up(); Show.rearm = null; Show.theme({ w: ['#a45cf0', '#2b1470'] }); Show.el.classList.add('ascm'); this.draw('rise'); Show.play('ascension-open-atrium-tier', { v: .6, len: 5 });
      await new Promise(done => { let hold = false; this.leave = () => { if (!hold) done(); }; Show.click = async e => { const f = e.target.closest('.ac'); if (!f || hold || f.classList.contains('on')) return; if (ascS().p < 1) return toast('No picks left. Play games and claim agendas to earn more.', 1); hold = true; try { await this.pick(f); } finally { hold = false; } }; });
    } finally { this.leave = null; Show.on = false; Show.down(); save(); go(view); } const g = gained(before).filter(x => x.k !== 'pick'); if (g.length > 1) toast(`${g.length} prizes collected in Ascension.`);
  },
  async pick(f) {
    const s = ascS(), i = +f.dataset.i, x = s.b[i]; s.p--; s.op.push(i); num('asc'); let say = '', grand = null, card0 = null; const P = { mt: ['ascension-card-coins-appear'], tok: ['ascension-card-coins-appear'], x: [x.n > 2 ? 'ascension-card-3x-noreplace-appear' : 'ascension-card-2x-appear'], up: ['pachinko-spwin-reward-medal-appear'], top: ['pachinko-spwin-reward-medal-appear'] };
    // Pay first, so closing the window in the middle of the animation loses nothing.
    if (x.k === 'mt' || x.k === 'tok') { const n = x.n * s.x; S[x.k] += n; say = `${fmt(n)} ${x.k === 'mt' ? 'MT' : 'tokens'}${s.x > 1 ? `, ${s.x}x` : ''}`; s.x = 1; x.n = n; } else if (x.k === 'pack') { payPrize({ pack: x.p }); say = PACKS[x.p].n; } else if (x.k === 'pick') { s.p++; say = 'Free pick'; } else if (x.k === 'x') { s.x = Math.min(6, s.x * x.n); say = `${x.n}x multiplier`; } else if (x.k === 'card') { card0 = BY[x.id]; x.nw = !S.own[x.id]; add(card0); say = `${card0.o} ${card0.n}`; } else if (x.k === 'up') { say = 'Ascended'; } else { grand = ascGrand(); x.nw = !S.own[grand.id]; add(grand); S.tok += 100; payPrize({ pack: 3 }); say = `Grand prize: ${grand.o} ${grand.n}`; }
    const B = s.b, op = s.op.slice(); if (x.k === 'up') { s.lv++; s.b = null; s.op = []; } if (x.k === 'top') { (s.won = s.won || []).push(grand.id); s.n++; s.lv = 0; s.b = null; s.op = []; s.x = 1; } save(); this.log.push(say);
    f.classList.add('lift'); Show.play('ascension-card-popup-before-flip', { v: .8 }); await nap(calm() ? 0 : 480); f.querySelector('.ft').innerHTML = this.face(x); f.classList.remove('lift'); f.classList.add('on', 'now'); Show.play('ascension-card-flip-with-pop'); await nap(calm() ? 0 : 260); if (P[x.k]) Show.play(P[x.k][0], { v: .8 }); const [a, b] = mid2(f), big = ['up', 'top', 'card', 'x'].includes(x.k); Fx.burst(a, b, card0 ? pal(gq(card0)) : RT[x.k] ? RT[x.k][2] || RT.pack[2] : ['#7ad7ff', '#ffb3e6', '#ffe99a'], big ? 110 : 42, { v: big ? 950 : 520, k: 1, s: big ? 12 : 7 }); if (x.k === 'mt') Fx.burst(a, b, RT.mt[2], 30, { up: 1, w: .9, v: 820, k: 3, s: 9, g: 900, dr: .4 });
    if (card0) { wantArt([card0]); if (isTop(card0) && card0.o >= 92 && (S.cut || 'full') !== 'off') { await nap(calm() ? 0 : 700); await Show.cut(card0, x.nw, 'Ascension'); } }
    hud(); if (x.k !== 'up' && x.k !== 'top') { this.side(); await nap(calm() ? 0 : 320); return f.classList.remove('now'); }
    await nap(calm() ? 0 : 900); for (const o of Show.st.querySelectorAll('.ac:not(.on)')) { o.querySelector('.ft').innerHTML = this.face(B[+o.dataset.i]); o.classList.add('on', 'lost'); const id = B[+o.dataset.i].id; if (id) wantArt([BY[id]]); } Show.play('flipall', { v: .4 }); await nap(calm() ? 0 : 1500);
    if (grand) { if ((S.cut || 'full') !== 'off') await Show.cut(grand, x.nw, 'Ascension grand prize'); for (let i = 0; i < 5; i++) setTimeout(() => Fx.burst(innerWidth * (.15 + Math.random() * .7), innerHeight * (.2 + Math.random() * .3), pal('opal'), 60, { v: 600, g: 200, s: 8 }), i * 260); Show.st.innerHTML = `<div class="rwz"><div class="lite"></div><h1>You reached the top</h1><p>${esc(grand.n)}, 100 tokens and an End Game Pack are yours. The next tower starts now.</p><div class="rwl">${still({ k: 'card', n: 1, c: grand, nw: x.nw })}${still({ k: 'tok', n: 100 })}${still({ k: 'pack', n: 1, p: 3 })}</div></div>`; wantArt([grand]); Show.ui.innerHTML = '<button class="go">Start the next tower</button>'; await new Promise(r => { Show.ui.firstChild.onclick = r; Show.ui.firstChild.focus(); }); return this.draw('rise'); }
    const z = Show.st.querySelector('.asc'); z.classList.add('climb'); Show.play('ascension-radio-tower-tier', { v: .8, len: 6 }); if (!calm()) for (let i = 0; i < 7; i++) { Fx.burst(innerWidth / 2, innerHeight + 20, ['#b49cff', '#7ad7ff', '#ffffff'], 34, { up: 1, w: .7, v: 1700, sx: innerWidth * .9, g: -300, dr: .3, l: 1 }); await nap(130); } Show.flash('#b49cff'); this.draw('land');
  }
};
const ASCH = () => { const s = season(), nl = Array.from({ length: 30 }, (_, i) => i + 1).find(i => i > s.l && reward(i).pick), l = ttW(), nt = TTL.find(([n, r]) => r.pick && n > l); return [['Season levels', nl ? `Level ${nl} pays ${reward(nl).pick}` : 'All levels reached', 'agenda'], ['Login streak', 'Days 3 and 6 pay 1 each', 'agenda'], ['Triple Threat ladder', nt ? `${nt[0]} wins pay ${nt[1].pick}` : 'Ladder finished', 'tt'], ['Clutch Time run', '2, 5 and 8 wins pay 1, 1 and 2', 'play'], ['Events', 'Spotlight pays 2, Flash Challenge 1', 'events'], ['Limited doors', 'Some doors hold picks', 'lim'], ['Sets', 'Every completed set pays 2', 'sets'], ['The Vault', 'Some boxes hold picks', 'tt']]; };
A.asc = () => Asc.open();
V.asc = () => {
  const s = ascNow(), g = ascGrand(), up = s.b.filter((x, i) => ['up', 'top'].includes(x.k) && !s.op.includes(i)).length, left = s.b.length - s.op.length; return `<section class="ach"><div class="al">${Asc.tower()}</div><div class="act"><h1>Ascension</h1><p>Turn over cards, climb five floors and reach the grand prize. Every card pays something, and you keep your place between visits.</p><div class="apk"><b>${s.p}</b><span>pick${s.p === 1 ? '' : 's'}</span></div><button class="go" data-a="asc">${s.p ? `Enter the tower with ${s.p} pick${s.p === 1 ? '' : 's'}` : 'Look at your floor'}</button><p>You are on ${s.lv === 4 ? 'the summit' : `floor ${s.lv + 1} of 5`}. ${left} cards are face down and ${up === 1 ? 'one of them' : up + ' of them'} ${s.lv === 4 ? 'is the grand prize' : up === 1 ? 'takes you up' : 'take you up'}.${s.x > 1 ? ` A ${s.x}x multiplier is waiting.` : ''}</p></div><div class="agp">${card(g, { cls: 'big' })}<p><b>${g.o} ${esc(g.n)}</b>${GEMS[g.g][0]}, ${esc(TH(g))}. With it come 100 tokens and an End Game Pack.</p></div></section>
  <h2 class="mt">Ways to earn picks</h2><div class="ways">${ASCH().map(([n, d, k]) => `<button data-a="go" data-k="${k}"><img alt="" src="look/fx/asc_img.webp"><span><b>${n}</b>${d}</span></button>`).join('')}</div>
  <h2 class="mt">Next towers</h2><p>${s.n ? `You have reached the top ${s.n} time${s.n > 1 ? 's' : ''}. ` : ''}Each finished tower moves you on to the next grand prize.</p><div class="cards mt">${[1, 2, 3, 4, 5, 6].map(i => card(ascGrand(s.n + i), { n: 1 })).join('')}</div>`;
};
NAV.splice(3, 0, ['asc', 'Ascension']); SUB.tt = 'play';
const navDot = k => k === 'asc' ? ascS().p : k === 'play' ? vltS().wait + limS().doors : 0;
