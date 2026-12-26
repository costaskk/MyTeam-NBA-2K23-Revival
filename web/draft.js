'use strict';
// Draft, as in NBA 2K23: two players for each position out of packs of one gem each, one from the newest promo pack, and a coach.
// The drafted team plays its own run. The app's own rules, because the original ones were never published: twelve wins or three losses.
const Draft = (() => {
  const GEM5 = ['ruby', 'amethyst', 'diamond', 'pink', 'opal'], PN5 = ['Point guards', 'Shooting guards', 'Small forwards', 'Power forwards', 'Centers'], FEE = 4000, WINS = 12;
  const NAMES = ['First Round Five', 'War Room', 'Lottery Night', 'On the Clock', 'Sleeper Picks', 'Trade Deadline', 'Big Board', 'Second Round Steals'];
  const prize = p => p;   // Rot.draft() names the badge already
  const dS = () => { S.draft = S.draft || { run: null, best: 0, n: 0 }; const id = monthKey(); if (S.draft.id !== id) { S.draft.id = id; S.draft.sw = 0; } if (S.dtw !== week()) { S.dtw = week(); if (!S.dt) S.dt = 1; } return S.draft; };
  const run = () => dS().run, ready = () => run()?.line?.length === 13, any = L => L[rnd(L.length)];
  const some = (L, n, not = []) => { const r = []; for (let i = 0; i < 400 && r.length < n; i++) { const c = any(L); if (!r.some(x => x.n === c.n) && !not.includes(c.n)) r.push(c); } return r; };
  // From Season 3 on the Takeover and Trophy Case players could be drafted too.
  const inn = c => { const r = RewardCards[c.id]; return !r || r.group === 'Takeover' && r.club !== undefined && (!S.career || Car.D() >= 84) || r.group === 'Trophy Case' && (!S.career || Car.D() >= 84); };
  const pool = (g, p) => (L => L.length > 4 ? L : AV().filter(c => c.o >= 80 && c.p === p && inn(c)))(AV().filter(c => c.g === g && c.p === p && inn(c)));
  // The whole kit is drawn once and saved, so leaving the draft does not bring other cards.
  function kit() {
    const G = GEM5.map(g => [Math.random(), g]).sort((a, b) => a[0] - b[0]).map(x => x[1]), used = [], K = G.map((g, p) => { const L = some(pool(g, p), 5, used); used.push(...L.map(c => c.n)); return { p, g, ids: L.map(c => c.id) }; });
    const promo = onSale().find(x => !x.p.theme && !x.flash).p, L = (promo.c || []).filter(c => c && !c.item && !RewardCards[c.id]).sort(better).slice(0, 8), f = some(L.length > 2 ? L : poolOf('dark'), 3, used);
    const C = pickBy(rnd(1e9), COL.filter(c => ['diamond', 'pink', 'opal', 'dark', 'amethyst'].includes(c.g)), 3);
    return { K, F: { n: promo.n, ids: f.map(c => c.id) }, C: C.map(c => c.id) };
  }
  const top2 = L => L.map(i => BY[i]).sort(better).slice(0, 2);
  // Two more from the bench of the league complete the thirteen.
  const fill = L => { const names = L.map(c => c.n); return bestFive(L.concat(some(poolOf('sapphire'), 2, names)), 13); };
  function rival() { const k = kit(), L = k.K.flatMap(x => top2(x.ids)); const f = BY[k.F.ids[0]]; if (!L.some(c => c.n === f.n)) L.push(f); return full13(fill(L)); }
  const lv = () => Math.min(5, 1 + Math.floor((run()?.w || 0) / 3));
  // Its own coach leads the drafted team, not the one of the club.
  const withCoach = (id, f) => { const s = coachState(), was = s.cur; s.cur = id; try { return f(); } finally { s.cur = was; } };
  const team = () => withCoach(run().coach, () => run().line.map(i => tuned(BY[i])));
  function setup() { const p = TTD[lv()][4]; return { opp: { name: NAMES[((run().w || 0) + (run().l || 0)) % NAMES.length], cards: rival() }, base: Math.round(1200 * p), tok: Math.round(5 * p) }; }
  function finish(G, { win }) {
    const d = dS(), r = run(); if (!r) return ''; win ? r.w++ : r.l++; let s = `Draft run: ${wl(r)}.`;
    if (win) { num('draftw'); d.sw++; ascS().p++; s += ' An Ascension pick for the win.'; const x = { 20: 250, 25: 300, 30: 400 }[d.sw]; if (x) { pay({ xp: x }); s += ` ${d.sw} Draft wins this season: ${x} XP.`; } const p = Rot.draft().find(q => q[0] === r.w); if (p) { payPrize(prize(p[1])); s += ` ${r.w} win${r.w > 1 ? 's' : ''}: ${prizeText(prize(p[1]))}.`; } }
    d.best = Math.max(d.best, r.w); if (r.w >= WINS || r.l >= 3) { d.n++; if (r.w >= WINS) d.full = (d.full || 0) + 1; s += r.w >= WINS ? ' Twelve wins, a perfect draft.' : ' Three losses, this team is done.'; d.last = { w: r.w, l: r.l, line: r.line.slice(0, 5) }; d.run = null; } return s;
  }

  // ---------- the draft itself ----------
  const back = c => { const v = Match.cats(c), x = [c.h, c.w && c.w + ' lbs', plays2(c)].filter(Boolean).join(', '); return `<div class="dfb" style="--c:${GEMS[c.g][1]}"><b>${esc(c.n)}</b><small>${esc(x)}</small>${Match.ATG.map(([n], i) => `<div><span>${n}</span><i style="--v:${v[i]}%"></i><em>${v[i]}</em></div>`).join('')}<small>${[...(c.b || '')].filter(q => +q === 4).length} Hall of Fame, ${[...(c.b || '')].filter(q => +q === 3).length} Gold badges</small></div>`; };
  const plays2 = c => [0, 1, 2, 3, 4].filter(p => plays(c, p)).map(p => POS[p]).join(' / ');
  const cell = (inner, i, name, col) => `<div class="fc opc dfc" data-i="${i}" tabindex="0" role="button" aria-label="${esc(name)}" style="--c:${col};--d:${i * 80}ms"><div class="in"><div class="bk"></div><div class="ft">${inner}</div></div></div>`;
  const tray = r => `<div class="dft">${Array.from({ length: 11 }, (_, i) => { const id = r.got[i]; return id ? `<span style="--c:${GEMS[BY[id].g][1]}">${mini(BY[id], 'nop')}</span>` : `<i>${i < 10 ? POS[i >> 1] : '\u2605'}</i>`; }).join('')}<span class="dfco ${r.coach ? 'on' : ''}">${r.coach ? esc(CID[r.coach].n.split(' ').pop()) : 'Coach'}</span></div>`;
  async function build() {
    const r = run(); if (!r || r.line || Show.on) return; Show.on = true; let done = false;
    try {
      Show.up(); Show.rearm = null; Show.el.classList.add('draft'); Snd.warm('draft-kit-pack-open', 'draft-flip-card', 'draft-select-pack', 'draft-kit-place-card');
      while (r.st < 7) {
        const st = r.st, pos = st < 5 ? r.kit.K[st] : null, feat = st === 5, need = pos ? 2 : 1, ids = pos ? pos.ids : feat ? r.kit.F.ids : r.kit.C, g = pos ? pos.g : feat ? 'dark' : 'diamond', col = GEMS[g][1]; Show.theme({ w: [col, '#120d2a'] });
        const title = pos ? PN5[pos.p] : feat ? r.kit.F.n : 'Head coach', sub = pos ? `${GEMS[g][0]} pack. Choose two.` : feat ? 'From the newest pack. Choose one.' : 'Choose who runs the team.', C = ids.map(i => pos || feat ? BY[i] : CID[i]);
        Show.st.innerHTML = `<div class="dfs" style="--c:${col}"><header><small>Draft, ${st + 1} of 7</small><h1>${esc(title)}</h1><p>${esc(sub)}</p></header><div class="dfp"><span class="dfpk"><i></i><img alt="" src="art/myteam.png"><b>${esc(pos ? POS[pos.p] : feat ? r.kit.F.n : 'Coach')}</b><em>${esc(pos ? GEMS[g][0] : feat ? '3 cards' : '3 coaches')}</em></span></div>${tray(r)}</div>`; if (pos || feat) wantArt(C);
        const leave = Symbol(), wait = f => new Promise(q => f(q)); Show.play('draft-cards-move', { v: .6 });
        Show.ui.innerHTML = '<button class="go big" data-k="go">Open</button><button data-k="no" data-pad="o">Continue later</button>'; Show.ui.firstChild.focus();
        let k = await wait(q => { Show.ui.querySelectorAll('button').forEach(b => b.onclick = () => q(b.dataset.k === 'go' ? 'go' : leave)); Show.click = e => { if (e.target.closest?.('.dfpk')) q('go'); }; }); Show.click = null; if (k === leave) return;
        Show.ui.innerHTML = ''; const pk = Show.st.querySelector('.dfp'); pk.classList.add('rip'); Show.play('draft-kit-pack-open'); const [x, y] = mid2(pk); Fx.burst(x, y, pal(g), 80, { v: 800, k: 1 }); await nap(calm() ? 0 : 520); Show.flash(col);
        pk.className = 'opl dfl'; pk.innerHTML = C.map((c, i) => cell(pos || feat ? card(c, { a: 'nop' }) : coachCard(c, { a: 'nop', full: 1 }), i, `${c.o || GEMS[c.g][0]} ${c.n}`, col)).join(''); Show.play(pos ? 'draft-kit-position-pack-5cards-show' : 'draft-kit-featured-pack-3cards-show', { v: .8 }); await nap(calm() ? 0 : 420);
        for (const e of pk.children) { e.classList.add('on'); Show.play('draft-flip-card', { v: .45 }); await nap(calm() ? 0 : 130); }
        let sel = [], flip = false; k = await wait(q => {
          const bar = () => { Show.ui.innerHTML = `${sel.length === need ? `<button class="go" data-k="ok" data-pad="t">${need > 1 ? 'Draft these two' : `Draft ${esc(C[sel[0]].n)}`}</button>` : `<span class="dim">${need - sel.length} to choose</span>`}${pos || feat ? `<button data-k="flip" data-pad="s">${flip ? 'Show the cards' : 'Show the ratings'}</button>` : ''}<button data-k="no" data-pad="o">Continue later</button>`; Show.ui.querySelectorAll('button').forEach(b => b.onclick = () => { if (b.dataset.k === 'ok') q('ok'); else if (b.dataset.k === 'no') q(leave); else { flip = !flip; Show.play('draft-flip-card', { v: .6 }); [...pk.children].forEach((e, i) => { e.classList.remove('flp'); void e.offsetWidth; e.classList.add('flp'); e.querySelector('.ft').innerHTML = flip ? back(C[i]) : card(C[i], { a: 'nop' }); }); if (!flip) wantArt(C); bar(); } }); };
          Show.click = e => { const f = e.target.closest?.('.dfc'); if (!f) return; const i = +f.dataset.i, at = sel.indexOf(i); if (at >= 0) { sel.splice(at, 1); Show.play('draft-deselect-player', { v: .6 }); } else { if (sel.length >= need) sel.shift(); sel.push(i); Show.play('draft-select-pack', { v: .6 }); } [...pk.children].forEach((x, n) => x.classList.toggle('sel', sel.includes(n))); bar(); }; bar();
        }); Show.click = null; if (k === leave) return;
        if (pos || feat) r.got.push(...sel.map(i => ids[i])); else r.coach = ids[sel[0]]; r.st++; if (r.st === 7) { r.line = fill(r.got.map(i => BY[i])).map(c => c.id); done = true; } save();
        Show.ui.innerHTML = ''; Show.play('draft-kit-place-card'); for (const i of sel) { const e = pk.children[i], [a, b] = mid2(e); Fx.burst(a, b, pal(g), 46, { v: 600, k: 1 }); } const old = Show.st.querySelector('.dft'); [...pk.children].forEach((e, i) => e.classList.add(sel.includes(i) ? 'took' : 'left')); old.outerHTML = tray(r); await nap(calm() ? 0 : 620);
      }
      if (done) {
        const L = r.line.map(i => BY[i]); Show.theme({ w: ['#ffd24a', '#1c1330'] }); Show.st.innerHTML = `<div class="dfs end"><header><small>Draft complete</small><h1>${lineOvr(L)} overall</h1><p>Coach ${esc(CID[r.coach].n)}. Three losses or twelve wins end the run.</p></header><div class="fan big">${L.slice(0, 5).map(c => card(c, { a: 'nop' })).join('')}</div></div>`; wantArt(L); Show.play('level-up-overlay', { v: .5, len: 3 }); for (let i = 0; i < 4; i++) setTimeout(() => Show.on && Fx.burst(innerWidth * (.2 + Math.random() * .6), innerHeight * .35, ['#ffd24a', '#fff3c0', '#7ad7ff'], 60, { v: 700, k: 1 }), i * 240);
        Show.ui.innerHTML = '<button class="go" data-pad="o">To the team</button>'; Show.ui.firstChild.focus(); await new Promise(q => { Show.ui.firstChild.onclick = q; });
      }
    } finally { Show.on = false; Show.el?.classList.remove('draft'); Show.down(); hud(); go(view); }
  }
  function enter(how) { const d = dS(); if (d.run) return build(); if (how === 'dt') { if (!S.dt) return; S.dt--; } else { if (S.mt < FEE) return toast(`The entry costs ${fmt(FEE)} MT.`, 1); S.mt -= FEE; } d.run = { st: 0, kit: kit(), got: [], coach: null, line: null, w: 0, l: 0 }; save(); hud(); return build(); }
  A.draft = e => { const d = dS(); if (d.run || S.dt) return enter('dt'); CourtUI.review('Enter the Draft?', 'You draft eleven players and a coach. The team plays until twelve wins or three losses. The cards stay in the Draft.', -FEE, 'Start drafting', () => enter('mt')); };
  A.draftquit = () => CourtUI.review('Give this team up?', 'The run ends with the wins it has. Prizes you have won stay yours.', null, 'End the run', () => { const d = dS(); d.last = null; d.run = null; d.n++; save(); go('draft'); });
  // Two presses swap two players.
  let held = -1; A.drswap = e => { const i = +e.dataset.i, L = run().line; if (held < 0 || held === i) held = held === i ? -1 : i; else { [L[held], L[i]] = [L[i], L[held]]; held = -1; Snd.play('draft-kit-place-card', { v: .5 }); save(); } const y = Shell.y(); go('draft'); Shell.to(y); $(`#main [data-a=drswap][data-i="${i}"]`)?.focus({ preventScroll: true }); };
  More.draft = {
    n: 'Draft', color: '#7ad7ff', page: 'draft', perf: true, ql: () => 5, lv, setup, team, finish, line: () => run()?.line || [], block: () => ready() ? '' : 'Draft your team first.',
    fin: () => { const r = run(); return { kind: 'pips', label: 'Draft run', size: WINS, from: r.w, marks: Rot.draft().map(p => p[0]), reset: r.l >= 2, note: (p => p ? `${p[0]} wins: ${prizeText(prize(p[1]))}` : '')(Rot.draft().find(p => p[0] > r.w)), bad: r.l >= 2 ? 'Third loss. The run is over.' : `${2 - r.l} more loss${r.l === 1 ? '' : 'es'} end${r.l === 1 ? 's' : ''} the run.` }; },
    sub: () => `${run().w} of ${WINS} wins, ${run().l} of 3 losses`, after: () => { const r = run() || dS().last; return r ? `Draft, ${wl(r)}` : 'Draft'; },
    strip: (G, put) => { const r = run(), p = Rot.draft().find(q => q[0] > r.w); if (p) put(`${p[0]} win${p[0] > 1 ? 's' : ''}: <b>${esc(prizeText(prize(p[1])))}</b>`, 'pz'); put(`Losses: <b>${r.l} of 3</b>`); put(`Coach: <b>${esc(CID[r.coach].n)}</b>`); put('Win: <b>an Ascension pick</b>'); }
  };
  SUB.draft = 'play';
  V.draft = () => {
    const d = dS(), r = d.run, L = r?.line?.map(i => BY[i]), nx = Rot.draft().find(p => p[0] > (r?.w || 0)), slot = (c, i) => card(c, { sm: i > 4, a: 'drswap', cls: held === i ? 'held' : '', x: `data-i="${i}"` });
    return `<section class="mhero draft" style="--bg:url(look/fx/mural_f.webp)"><div><small>${r ? L ? `Your drafted team, ${lineOvr(L)} overall` : `Draft in progress, ${r.st} of 7 done` : 'Build a team you do not own'}</small><h1 class="mword">Draft</h1><p>Every position comes in a pack of one gem, five cards each. Choose two, add a star from the newest pack and a coach, then play until twelve wins or three losses.</p>
      ${L ? `<div class="run w12" role="img" aria-label="${r.w} of ${WINS} wins">${Array.from({ length: WINS }, (_, i) => `<i class="${i < r.w ? 'on' : ''} ${Rot.draft().some(p => p[0] === i + 1) ? 'pz' : ''}"></i>`).join('')}</div><div class="rune"><span>${r.w} of ${WINS} wins</span><span>${[0, 1, 2].map(i => `<i class="${i < r.l ? 'lost' : ''}"></i>`).join('')} losses</span></div>` : ''}
      <div class="row">${L ? '<button class="go" data-a="mode" data-k="draft">Play the next game</button><button data-a="draftquit">Give this team up</button>' : `<button class="go" data-a="draft">${r ? 'Continue the draft' : S.dt ? 'Use a Draft ticket' : `Enter for ${fmt(FEE)} MT`}</button>`}</div><p class="mfacts">${L ? `<b>${TTD[lv()][0]}</b> now, harder every three wins, five-minute quarters.` : `<b>${S.dt || 0} ticket${S.dt === 1 ? '' : 's'}</b>. One is free every week.`} ${d.sw || 0} Draft wins this season, best run ${d.best}.</p></div>
      <div class="fan">${L ? L.slice(0, 5).map(c => card(c)).join('') : `<span class="dfdeck">${GEM5.map((g, i) => `<span class="dfpk" style="--c:${GEMS[g][1]};--i:${i - 2}"><i></i><img alt="" src="art/myteam.png"><b>${POS[i]}</b><em>${GEMS[g][0]}</em></span>`).join('')}</span>`}</div></section>
      ${L ? `<div class="row sp mt"><h2>Lineup</h2><span class="dim">${held < 0 ? 'Select two players to swap them' : `Select the player who changes places with ${esc(L[held].n)}`}</span></div><div class="row dfline">${L.slice(0, 5).map(slot).join('')}</div><div class="row dfline mt">${L.slice(5).map((c, i) => slot(c, i + 5)).join('')}<div class="dfcoach">${coachCard(CID[r.coach], { a: 'nop', full: 1 })}</div></div>` : ''}
      <h2 class="mt">Rewards of a run</h2><div class="lad">${Rot.draft().map(([n, p]) => { const q = prize(p), g = r && r.w >= n; return `<div class="ld ${g ? 'got' : r && nx?.[0] === n ? 'nx' : ''}"><small>${n} win${n > 1 ? 's' : ''}</small><div class="ldi">${prizeArt(q)}</div><b>${esc(q.take ? `${prizeWord({ take: 1 })}, ${prizeText(Object.assign({}, q, { take: 0 }))}` : prizeText(q))}</b></div>`; }).join('')}</div><p>Every win also brings an Ascension pick. In a season, 20, 25 and 30 Draft wins pay 250, 300 and 400 XP.</p>`;
  };
  After.draft = () => { held = Math.min(held, 12); };
  return { run, ready, enter, build, kit, state: dS };
})();
