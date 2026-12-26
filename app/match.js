'use strict';
// What a matchup is about: its mode, rules, prize and what a result is worth.
// The loading screen and the result screen over NBA 2K23 (app/loader.ps1, app/stage.ps1) and the result page here all use it.
const Match = (() => {
  const NAME = { dom: 'Domination', leg: 'Legends', ct: 'Clutch Time', tt: 'Triple Threat', lim: 'Limited', unl: 'Unlimited', boss: 'Boss Battle', spot: 'Spotlight Series', flash: 'Flash Challenge', wk: 'Weekend League', on: 'Head to Head', archive: 'Challenge' };
  const COLOR = { dom: '#8b5cf6', leg: '#d9a441', ct: '#ff4d6d', tt: '#22b8a6', lim: '#f59e0b', unl: '#4f8cff', boss: '#e0454b', spot: '#a78bfa', flash: '#facc15', wk: '#38bdf8', on: '#ff7a3c', archive: '#5fd04f' };
  // The six groups of ratings, as on the back of a card.
  const ATG = [['Shooting', [5, 6, 7, 8, 31, 32]], ['Inside', [0, 22, 23, 4, 3, 2, 1, 35]], ['Playmaking', [25, 9, 11, 36, 10]], ['Athleticism', [24, 26, 27, 28, 29, 30]], ['Defense', [14, 15, 21, 16, 17, 19, 18, 20]], ['Rebounding', [12, 13]]];
  const avg = (c, L) => Math.round(L.reduce((s, i) => s + (c.a[i] || 0), 0) / L.length), cats = c => ATG.map(([, L]) => avg(c, L));
  const text = h => String(h || '').replace(/<[^>]+>/g, '');
  // What a win or a loss moves. stars: margin needed for each star. bar: points or wins up to the next prize. pips: one dot per win.
  function fin(G) {
    const m = G.m, k = m.k;
    if (More[k]) return More[k].fin(G);
    if (isDom(m)) return { kind: 'stars', need: DNEED, max: domS(m), had: starsOf(m), note: `Playing for ${domS(m)} star${domS(m) > 1 ? 's' : ''} on ${TTD[G.lv][0]}` };
    if (k === 'unl') { const u = unlS(), t = unlT(), n = UT[t + 1]; return { kind: 'bar', label: 'Season Points', from: u.p, floor: UT[t][1], goal: n ? n[1] : u.p + 500, goalText: n ? n[0] + ' tier' : 'Every tier finished', win: { base: 200, plus: 0, per: 3, cap: 60 }, loss: { base: 80, plus: 40, per: -2, cap: 40 }, note: 'Up to 60 more for your grade' }; }
    if (k === 'tt' && !m.challenge) { const w = ttW(), n = TTL().find(([x]) => x > w), p = TTL().filter(([x]) => x <= w).pop(); return { kind: 'bar', label: 'Season wins', from: w, floor: p ? p[0] : 0, goal: n ? n[0] : w + 1, goalText: n ? prizeText(n[1]) : 'Ladder finished', win: { base: 1 }, loss: { base: 0 }, note: '' }; }
    if (k === 'ct') { const r = S.ct.run || 0, o = S.ct.out || 0, p = CTP().find(x => x[0] > r); return { kind: 'pips', label: `Clutch Time, tier ${ctTier() + 1}`, size: 10, from: r, marks: CTP().map(x => x[0]), reset: o >= 2, note: p ? `${p[0]} wins: ${prizeText(p[1])}` : '', bad: o >= 2 ? 'Three losses in a row. Back to the start of this tier.' : `${2 - o} more loss${o === 1 ? '' : 'es'} in a row end${o === 1 ? 's' : ''} the run.` }; }
    if (k === 'lim') { const s = limS(), R = S.rings; return { kind: 'pips', label: 'Championship rings', size: 6, from: R.n, marks: [6], stay: 1, note: s.ring ? 'A win opens a door' : `A win opens a door. ${Math.round(ringOdds() * 100)}% for the ring`, bad: 'Win to open a door.' }; }
    if (k === 'wk') { const e = eventBy('wk'); return { kind: 'pips', label: 'Weekend League wins', size: 10, from: e.w, marks: e.at, note: (i => i < 0 ? '' : e.steps[i])(e.at.findIndex(n => e.w < n)), bad: `Game ${e.w + e.l + 1} of 10` }; }
    if (k === 'spot') { const e = eventBy('spot'); return { kind: 'pips', label: 'Spotlight wins', size: 3, from: e.w, marks: [3], note: e.steps[Math.min(2, e.w)], bad: 'Beat the set three times.' }; }
    if (k === 'flash') return { kind: 'pips', label: 'Flash Challenge', size: 1, from: 0, marks: [1], note: eventBy('flash').steps[0], bad: 'Try again before the rule changes.' };
    if (k === 'boss') return { kind: 'pips', label: 'Bosses beaten', size: BOSS.length, from: Object.keys(S.boss || {}).length, marks: [BOSS.length], stay: (S.boss || {})[m.t] ? 1 : 0, note: `${fmt(G.base)} MT${(S.boss || {})[m.t] ? '' : ', trophy and End Game Pack'}`, bad: 'The boss stands.' };
    return { kind: 'pips', label: 'Win the game', size: 1, from: 0, marks: [1], note: `${fmt(G.base)} MT and ${G.tok} tokens`, bad: 'Play it again any time.' };
  }
  const gain = (x, d) => (x.base || 0) + Math.max(0, Math.min(x.cap || 0, (x.plus || 0) + (x.per || 0) * Math.abs(d)));
  const sub = G => { const m = G.m, k = m.k; if (More[k]) return More[k].sub(G); if (k === 'dom') return text(Dom.next(m.t)); if (k === 'lim') return limRule().n; if (k === 'unl') return UT[unlT()][0] + ' tier'; if (k === 'tt') return TTD[G.lv || 0][0] + ' crew'; if (k === 'flash') return eventBy('flash').rule[0]; if (k === 'on') return `Against ${G.m.away.handle}`; if (k === 'ct') return `Tier ${ctTier() + 1}, ${S.ct.run || 0} of 10 wins`; return ''; };
  function pic(src, n = 200) { return new Promise(ok => { const i = new Image(); i.onload = () => { const v = document.createElement('canvas'), k = Math.min(n / i.width, n / i.height); v.width = Math.round(i.width * k); v.height = Math.round(i.height * k); const x = v.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, v.width, v.height); try { ok(v.toDataURL('image/png').split(',')[1]); } catch { ok(''); } }; i.onerror = () => ok(''); i.src = src; }); }
  // For the windows over the game. Text only, no markup.
  async function info(G) {
    const div = document.createElement('div'), n = G.size === 3 ? 3 : 5; div.innerHTML = ruleStrip(G); const rules = [...div.querySelectorAll('.rst span')].map(e => ({ t: e.textContent, pz: e.classList.contains('pz') }));
    const side = T => T.cards.slice(0, n).map(c => ({ id: c.id, cats: cats(c), h: c.h || '', b: [...(c.b || '')].filter(x => +x > 2).length }));
    return { mode: G.m.k, title: G.m.challenge ? 'Challenge' : NAME[G.m.k] || More[G.m.k]?.n || 'MyTEAM', sub: sub(G), color: COLOR[G.m.k] || More[G.m.k]?.color || '#8b5cf6', ovr: [lineOvr(G.me.cards.map(x => x.duo || x)), lineOvr(G.opp.cards.map(x => x.duo || x))], five: [side(G.me), side(G.opp)], cats: ATG.map(x => x[0]), rules, goals: liveGoals(G).slice(0, 3).map(g => g.label).filter(Boolean),
      logos: [await pic(crest()), await pic(G.opp.img ? G.opp.img : G.opp.logo !== undefined ? `art/logo${G.opp.logo}.png` : 'art/myteam.png')], fin: fin(G), host: G.size === 3 ? '' : TEAMS[hostFor(G.m)], exit: S.exit || 'ask' };
  }

  // ---------- the same panel on this app's result page ----------
  const STAR = 'M50 4 61.8 36.2 96 37.6 69.2 58.8 78.4 92 50 73 21.6 92 30.8 58.8 4 37.6 38.2 36.2Z';
  const star = (i, on, had) => `<svg class="ms ${on ? 'on' : ''} ${had ? 'had' : ''}" style="--i:${i}" viewBox="0 0 100 100"><path d="${STAR}"/></svg>`;
  function panel(f, d) {
    if (!f) return ''; const win = d > 0;
    if (f.kind === 'stars') { const got = win ? f.need.filter((n, i) => d >= n && i < f.max).length : 0, next = f.need[got]; return `<div class="mp stars" style="--n:${got}"><div class="mp-st">${(f.one ? [0] : [1, 0, 2]).map(i => star(i, i < got, i < f.had)).join('')}<b class="mp-d">${win ? '+' : '\u2212'}${Math.abs(d)}</b></div><p>${f.one ? esc(got ? f.one : `Win by ${f.need[0]} for the card.`) : got ? `<b>${got} star${got > 1 ? 's' : ''}.</b> ` : ''}${got < f.max && next ? `Win by ${next} for ${got + 1} star${got ? 's' : ''}.` : got ? 'Every star you played for.' : ''}</p></div>`; }
    if (f.kind === 'bar') { const g = win ? gain(f.win, d) : gain(f.loss, d), w = v => Math.max(0, Math.min(100, (v - f.floor) / Math.max(1, f.goal - f.floor) * 100)); return `<div class="mp"><div class="row sp"><b>${esc(f.label)}</b><b class="mp-g">+${fmt(g)}</b></div><div class="mp-b"><i style="width:${w(f.from)}%"></i><u style="left:${w(f.from)}%;width:${w(f.from + g) - w(f.from)}%"></u></div><div class="row sp"><span>${fmt(f.from + g)} of ${fmt(f.goal)}</span><span>${esc(f.goalText)}</span></div></div>`; }
    const to = win ? Math.min(f.size, f.from + (f.stay ? 0 : 1)) : f.reset ? 0 : f.from; return `<div class="mp"><b>${esc(f.label)}</b><div class="mp-p">${Array.from({ length: f.size }, (_, i) => `<i class="${i < to ? 'on' : ''} ${i >= f.from && i < to ? 'new' : ''} ${f.marks.includes(i + 1) ? 'pz' : ''}"></i>`).join('')}</div><p>${esc(win ? f.note : f.bad)}</p></div>`;
  }
  return { info, fin, panel, gain, cats, ATG, NAME, COLOR };
})();
