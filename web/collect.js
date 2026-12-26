'use strict';
// Collection rewards. In NBA 2K23 most sets had one or two players that no pack ever held: lock in every other card of the set and
// they were yours. The big sets of a season gave two, the Select sets one, New Edition one per tier, Hero one per day.
const Collect = (() => {
  const plain = h => h.replace('<button', '<div').replace(/<\/button>$/, '</div>'), flat = c => plain(card(c, { sm: 1, a: 'nop' }));
  const mine = r => r.kind === 'collect' && r.ids.length > 1 && !['Trophy Case', 'Galactic'].includes(r.group) && !/Series 2/.test(r.text);
  // One entry per set: its steps (the cards asked for, and the rewards they bring).
  function list(T = Missions.all()) {
    const M = new Map(); for (const x of T) if (mine(x.r)) { const s = BY[x.r.ids[0]].s, e = M.get(s) || { x: sets()[s], steps: [] }, k = x.r.ids.join(), st = e.steps.find(y => y.k === k); if (st) st.R.push(x); else e.steps.push({ k, ids: x.r.ids, R: [x] }); M.set(s, e); }
    return [...M.values()].map(e => { const ids = [...new Set(e.steps.flatMap(s => s.ids))], own = ids.filter(i => S.own[i]).length, R = e.steps.flatMap(s => s.R); return { ...e, ids, own, lock: ids.filter(i => Keep.locked(i)).length, R, done: R.every(x => x.done), can: R.filter(can).length }; });
  }
  // Everything is owned, so locking in is all that is left.
  const can = x => !x.done && !x.shut && x.r.ids.every(i => S.own[i]) && (!Beyond.need(x.r) || Beyond.cards(x.r.event) > 4) && (x.r.team === undefined || S.dom[x.r.team] > 0);
  const count = T => list(T).filter(e => e.can).length;
  const btn = e => e.can ? `<button class="go" data-a="collclaim" data-k="${e.x.i}">${e.ids.some(i => S.own[i] && !Keep.locked(i)) ? 'Lock in and claim' : `Claim ${e.can > 1 ? `${e.can} players` : 'player'}`}</button>` : '';
  const state = e => e.done ? '<b class="ok">Collected</b>' : `<b>${e.own} of ${e.ids.length}</b><span class="dim">${e.lock} locked in</span>`;
  const bar = e => `<div class="bar big two"><i style="width:${e.own / e.ids.length * 100}%"></i><u style="width:${e.lock / e.ids.length * 100}%"></u></div>`;
  const face = x => card(BY[x.id], { sm: 1, cls: x.done ? '' : 'no' }), skin = e => { const [a, b] = Binder.look(e.x.grp) || ['#a6f26a', '#1d4a3a']; return `--a:${a};--b:${b}`; };
  const steps = e => e.steps.length < 2 ? '' : `<ul class="cr-s">${e.steps.map(s => { const n = s.ids.filter(i => S.own[i]).length; return `<li class="${s.R[0].done ? 'ok' : ''}"><b>${s.R.map(x => esc(BY[x.id].n)).join(', ')}</b><span>${esc(s.R[0].r.text.replace(/^Lock in the /, '').replace(/\.$/, '').replace(/^./, m => m.toUpperCase()))}: ${n} of ${s.ids.length}</span></li>`; }).join('')}</ul>`;
  const tile = e => `<article class="crw ${e.done ? 'got' : e.can ? 'due' : e.own ? 'some' : 'none'}" style="${skin(e)}"><button class="cr-l" data-a="set" data-k="${e.x.k}" aria-label="Open ${esc(e.x.n)}"><span class="slw">${Binder.logo(e.x)}</span></button><div class="cr-m"><h3>${esc(e.x.n)}</h3>${bar(e)}<div class="row">${state(e)}${btn(e)}</div>${steps(e)}</div><div class="cr-r n${e.R.length}">${e.R.map(face).join('')}</div></article>`;
  function page(T) {
    const L = list(T), open = L.filter(e => !e.done), next = open.slice().sort((a, b) => !!b.can - !!a.can || b.own / b.ids.length - a.own / a.ids.length || a.ids.length - b.ids.length)[0], G = [...new Set(L.map(e => e.x.grp))].sort(), n = L.reduce((a, e) => a + e.R.filter(x => x.done).length, 0), all = L.reduce((a, e) => a + e.R.length, 0);
    const miss = next ? next.ids.filter(i => !S.own[i]).map(i => BY[i]).sort((a, b) => a.o - b.o) : [];
    return `<div class="crs"><p class="cr-i">These players were never in a pack. Lock in every other card of their set and they join you. Locked cards can still play, but not be sold. <b>${n} of ${all} earned.</b></p>
    ${next ? `<section class="cr-h" style="${skin(next)}"><div class="cr-hl"><span class="slw">${Binder.logo(next.x, 1)}</span><h2>${esc(next.x.n)}</h2><p>${next.can ? 'Every card is yours. Lock them in for the reward.' : next.own ? `Your closest collection, ${miss.length} card${miss.length > 1 ? 's' : ''} to go.` : `${next.ids.length} cards to collect.`}</p>${bar(next)}<div class="row">${state(next)}${btn(next)}<button data-a="set" data-k="${next.x.k}">Open the set</button></div>${miss.length ? `<div class="cr-x"><small>Still missing</small><div class="row">${miss.slice(0, 7).map(c => card(c, { cls: 'mini no', a: 'view' })).join('')}${miss.length > 7 ? `<span class="dim">and ${miss.length - 7} more</span>` : ''}</div></div>` : ''}</div><div class="cr-hr n${next.R.length}"><i class="vw-r"></i>${next.R.map(face).join('')}</div></section>` : ''}
    ${G.map(g => { const E = L.filter(e => e.x.grp === g); return `<div class="row sp mt"><h2>${esc(g)}</h2><span class="dim">${E.filter(e => e.done).length} of ${E.length} collections</span></div><div class="cr-g">${E.map(tile).join('')}</div>`; }).join('')}</div>`;
  }
  function claim(k) {
    const e = list().find(y => y.x.i === k); if (!e || !e.can) return; const R = e.R.filter(can), ids = [...new Set(R.flatMap(x => x.r.ids))], open = Keep.lockable(ids), names = R.map(x => BY[x.id].n).join(', ');
    const run = () => { if (!R.every(x => can(Missions.status(x.id)))) return; Keep.lockIn(ids); const got = R.map(x => x.id).filter(id => Missions.take(id)); save(); hud(); if (got.length) show(got, ids); };
    if (!open.length) return run(); CourtUI.review(`Lock in ${e.x.n}?`, `${open.length} card${open.length > 1 ? 's' : ''} stay with you for good: you can still play with them, but not sell or auction them. In return you get ${names}.`, null, 'Lock in and claim', run);
  }
  // The claim: every card of the collection gets its lock, all of them fly together, and the reward comes out.
  async function show(rewards, ids) {
    if (Show.on) return; Show.on = true; const C = ids.map(i => BY[i]).filter(Boolean).slice(0, 36), W = rewards.map(i => BY[i]), x = sets()[C[0].s], look = Binder.look(x.grp) || ['#a6f26a', '#1d4a3a'];
    try {
      Show.up(); Show.rearm = null; Show.theme({ w: look }); Show.bg.style.setProperty('--b', look[1]); wantArt(C.concat(W)); Snd.warm('generic-card-flip', 'universal-reward', 'all-cards-slide-out', 'limited-door-reveal-prize');
      Show.st.innerHTML = `<div class="cs n${C.length > 20 ? 3 : C.length > 12 ? 2 : 1}"><span class="slw">${Binder.logo(x, 1)}</span><div class="cs-g">${C.map(c => `<div class="cs-i">${flat(c)}<i class="lock"><svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3M5.500 11h13v9h-13zM12 14.500v2.500"/></svg></i></div>`).join('')}</div></div>`; Show.ui.innerHTML = '<span class="dim">Collection complete</span><button data-pad="o">Skip</button>';
      let skip = calm(), stopIt; const stop = new Promise(r => { stopIt = () => { skip = true; r(); }; }), rest = ms => skip ? 0 : Promise.race([nap(ms), stop]); Show.click = Show.leave = stopIt; Show.ui.querySelector('button').onclick = stopIt; Show.play('all-cards-slide-out', { v: .6 }); await rest(700);
      const I = [...Show.st.querySelectorAll('.cs-i')], gap = Math.max(45, Math.min(130, 2200 / I.length)); for (const [i, e] of I.entries()) { e.classList.add('on'); if (!skip && i % 2 === 0) Show.play('generic-card-flip', { v: .35 }); await rest(gap); }
      await rest(420); const X = innerWidth / 2, Y = innerHeight * .46;
      if (!skip) { Show.play('universal-reward'); I.forEach((e, i) => { const r = e.getBoundingClientRect(), dx = X - r.left - r.width / 2, dy = Y - r.top - r.height / 2; e.animate([{ transform: 'none' }, { transform: `translate(${-dx * .08}px,${-dy * .08}px) scale(1.05)`, offset: .25 }, { transform: `translate(${dx}px,${dy}px) rotate(${(i % 7 - 3) * 14}deg) scale(.2)`, opacity: .2 }], { duration: 900, delay: i * 9, fill: 'both', easing: 'cubic-bezier(.6,0,.9,.5)' }); }); await rest(980 + I.length * 9); }
      Show.click = Show.leave = null; Show.ui.innerHTML = ''; Show.st.innerHTML = ''; Show.flash(look[0]); Fx.burst(X, Y, pal('gold').concat(look[0]), 150, { v: 1100, k: 1, s: 12 }); await nap(calm() ? 0 : 220);
      if ((S.cut || 'full') !== 'off') for (const c of W.filter(isTop).slice(0, 4)) await Show.cut(c, true, 'Collection reward');
      Show.st.innerHTML = `<div class="cs-w"><small>${esc(x.grp)}</small><h1>${esc(x.n)}</h1><p>Collection reward${W.length > 1 ? 's' : ''}</p><div class="cs-r n${W.length}"><i class="vw-r"></i>${W.map((c, i) => `<div style="--i:${i}">${flat(c)}<b>${c.o} ${esc(c.n)}</b></div>`).join('')}</div></div>`; Show.play('limited-door-reveal-prize'); Fx.burst(X, Y, pal(gq(W[0])), 130, { v: 900, k: 1, s: 11 });
      Show.ui.innerHTML = '<button class="go" data-pad="o">Continue</button>'; const b = Show.ui.querySelector('button'); b.focus(); await new Promise(r => { b.onclick = r; });
    } finally { Show.on = false; Show.down(); go(view); }
  }
  A.collclaim = e => claim(+e.dataset.k);
  return { page, list, count, can, show, claim };
})();
