'use strict';
// The app frame: sections on the left, status on top, one scrolling page. Also the live game page and the page right after a game.
const Shell = (() => {
  const main = $('#main'), KEY = 'mt.rail', trail = [];
  const P = {   // 24 x 24 outlines
    home: 'M3 11 12 4l9 7M6 9.5V20h12V9.5M10 20v-6h4v6', play: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3v18M5.6 5.6c3.6 3.6 3.6 9.2 0 12.8M18.4 5.6c-3.6 3.6-3.6 9.2 0 12.8',
    vs: 'M7.5 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6M2 19c0-3.400 2.300-5.600 5.500-5.600M16.5 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6M22 19c0-3.400-2.300-5.600-5.500-5.600M13.500 12l-3 4.500h3l-3 4.500',
    events: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M12 12.6l.9 1.8 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z', asc: 'M12 3v18M6 9l6-6 6 6M6 16l6-6 6 6', lineup: 'M12 5a3.2 3.2 0 1 0 0 6.4A3.2 3.2 0 0 0 12 5M6 20c0-3.6 2.6-6 6-6s6 2.4 6 6M5.5 6.2a2.3 2.3 0 0 0 0 4.5M2 17.5c0-2.3 1.2-3.8 3-4.4M18.5 6.2a2.3 2.3 0 0 1 0 4.5M22 17.5c0-2.3-1.2-3.8-3-4.4',
    sets: 'M4 6.5 13 4l3.6 13L7.6 19.5zM16 5.5h4V20h-9', packs: 'M6 3h12v18H6zM6 7h12M6 17h12M12 9.5l1.6 2.5L12 14.500l-1.6-2.500z',
    market: 'M4 9l1.5-5h13L20 9M5 9v11h14V9M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9M10 20v-6h4v6', auction: 'M13 4l6 6M10.5 6.500l6 6M12 5.500l-5 5 6 6 5-5zM9.5 13.5 4 19M13 21h8', tokens: 'M12 3l7.5 4.500v9L12 21l-7.5-4.500v-9zM12 8l3.5 2v4L12 16l-3.5-2v-4z',
    comm: 'M4 5h16v11h-7l-5 4v-4H4zM8 9h8M8 12h5',
    prizes: 'M5 4h14v4a7 7 0 0 1-14 0zM5 5H2.500c0 3 1 4.500 3 5M19 5h2.500c0 3-1 4.500-3 5M12 15v3M8 21h8M9 18h6v3H9z',
    agenda: 'M12 3a9 9 0 1 0 9 9M12 7.500a4.5 4.5 0 1 0 4.5 4.500M12 12l8-8M17 4v3h3', set: 'M12 8.500a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.600l2.2 2.200M16.2 16.200l2.2 2.200M18.4 5.600l-2.2 2.200M7.8 16.200l-2.2 2.2'
  };
  const GROUP = { home: '', events: 0, lineup: 'Team', packs: 'Store', agenda: 'Progress' };
  const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="${P[k] || P.sets}"/></svg>`;
  const nav = badge => NAV.map(([k, n]) => `${GROUP[k] ? `<h6>${GROUP[k]}</h6>` : ''}<button data-a="go" data-k="${k}" title="${n}" ${(SUB[view] || view) === k ? 'aria-current="page"' : ''}>${icon(k)}<span>${n}</span>${badge(k) ? `<em class="dot">${badge(k)}</em>` : ''}</button>`).join('');
  const NAMES = { coll: window.MTWeb ? 'All cards' : 'All my cards', duos: 'Dynamic duos', look: 'Jersey, court and ball', team: 'Team name and logo', club: 'Club profile', coach: 'Head coach', gear: 'Shoe Lab', badges: 'Badge Lab', grade: 'Card grading', chal: 'Challenges', draft: 'Draft', roof: 'The Rooftop', exhib: 'Exhibitions', rebuild: 'Add cards I had', evo: 'Evolutions', tt: 'Triple Threat', lim: 'Limited', unl: 'Unlimited', missions: 'Missions', fest: 'Seasonal event', stars: 'Limited events', career: 'Career', trophy: 'Trophy Case', exch: 'The Exchange', balls: 'Prize balls' };
  const title = () => { const p = SUB[view], n = k => (NAV.find(x => x[0] === k) || [])[1]; return p && NAMES[view] ? `<button class="crumb" data-a="go" data-k="${p}">${n(p)}</button><i>/</i><b>${NAMES[view]}</b>` : `<b>${n(view) || 'MyTEAM'}</b>`; };
  // The bar names the page already, so a heading with only that name is kept for screen readers alone.
  const heads = () => { const h = $('#main').firstElementChild; if (h && h.tagName === 'H1' && h.textContent === ((NAV.find(x => x[0] === view) || [])[1] || NAMES[view])) h.classList.add('sr'); };
  // Where the page was before, for Back on the mouse and Alt + Left.
  const seen = v => { if (trail[trail.length - 1] !== v) trail.push(v); if (trail.length > 30) trail.shift(); };
  const back = () => { if (!$('#modal').hidden) return CourtUI.back(); if (trail.length < 2) return; trail.pop(); go(trail.pop()); };
  const wide = on => { document.body.classList.toggle('rail-slim', !on); try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { } };
  try { if (localStorage.getItem(KEY) === '0') document.body.classList.add('rail-slim'); } catch { }
  A.rail = () => wide(document.body.classList.contains('rail-slim'));
  document.addEventListener('mouseup', e => { if (e.button === 3 && S?.started) { e.preventDefault(); back(); } });
  document.addEventListener('keydown', e => { if (e.altKey && e.key === 'ArrowLeft' && S?.started) { e.preventDefault(); back(); } });
  // An app has no browser menu, no dragged pictures and no accidental zoom.
  const text = e => e.target.closest?.('input,textarea,a[href],.sel');
  document.addEventListener('contextmenu', e => { if (!text(e)) e.preventDefault(); });
  document.addEventListener('dragstart', e => { if (e.target.closest?.('img,a,button')) e.preventDefault(); });
  document.addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  // Parts of a page marked with data-pane become tabs, so a page is a few screens side by side and not one long roll.
  const at = {};
  function panes() {
    const P = [...main.querySelectorAll('[data-pane]')], names = [...new Set(P.map(e => e.dataset.pane))]; if (names.length < 2) return; if (names[0] === 'Cloud profile') names.push(names.shift());
    const now = names.includes(at[view]) ? at[view] : names[0], dot = n => P.filter(e => e.dataset.pane === n).reduce((a, e) => a + (+e.dataset.dot || 0), 0);
    P.forEach(e => { e.hidden = e.dataset.pane !== now; });
    let bar = main.querySelector('.panes'); if (!bar) { bar = document.createElement('div'); bar.className = 'row tabs panes'; bar.setAttribute('role', 'tablist'); P[0].before(bar); }
    bar.innerHTML = names.map(n => `<button role="tab" aria-selected="${n === now}" data-a="pane" data-k="${esc(n)}">${esc(n)}${dot(n) ? `<em class="dot">${dot(n)}</em>` : ''}</button>`).join('');
  }
  A.pane = e => { at[view] = e.dataset.k; panes(); main.scrollTop = 0; edge(); };
  // No scroll bars: a page that goes on fades out at the bottom and shows an arrow.
  const arrow = document.createElement('div'); arrow.id = 'goes-on'; arrow.setAttribute('aria-hidden', 'true'); arrow.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 9l7 7 7-7"/></svg>'; document.body.append(arrow);
  const edge = () => { main.classList.toggle('goes-on', main.scrollHeight - main.scrollTop - main.clientHeight > 46); };
  // Lists that go on sideways fade out at the side where there is more.
  const sides = () => main.querySelectorAll('.track,.lad,.pk-head .wait').forEach(e => { const m = e.scrollWidth - e.clientWidth, x = e.scrollLeft; e.classList.toggle('more-r', m - x > 8); e.classList.toggle('more-l', m > 8 && x > 8); });
  main.addEventListener('scroll', sides, { capture: true, passive: true }); addEventListener('resize', sides); new MutationObserver(() => requestAnimationFrame(sides)).observe(main, { childList: true, subtree: true });
  main.addEventListener('scroll', edge, { passive: true }); addEventListener('resize', edge);
  new ResizeObserver(edge).observe(main); new MutationObserver(() => requestAnimationFrame(edge)).observe(main, { childList: true, subtree: true });
  // Pages of a long list: as many full rows as the window has room for.
  const fit = (el, below = 0) => { const c = el.firstElementChild; if (!c) return 24; const cols = getComputedStyle(el).gridTemplateColumns.split(' ').length, gap = parseFloat(getComputedStyle(el).rowGap) || 16, h = c.offsetHeight + gap; return cols * Math.max(2, Math.floor((main.clientHeight - below) / h)); };
  const pager = (i, last, act) => last < 1 ? '' : `<div class="pager"><button data-a="${act}" data-i="${i - 1}" ${i ? '' : 'disabled'} aria-label="Previous page">‹</button><span>${i + 1} / ${last + 1}</span><button data-a="${act}" data-i="${i + 1}" ${i < last ? '' : 'disabled'} aria-label="Next page">›</button></div>`;
  const show = (n, v = view) => { at[v] = n; };
  return { panes, fit, pager, show, nav, icon, heads, title, seen, back, y: () => main.scrollTop, to: y => { main.scrollTop = y; } };
})();

// ---------- objectives while a game runs ----------
const LIVEC = ['pts', 'reb', 'ast', 'tp', 'fp', 'fpg', 'fpw', 'p25', 'dd', 'play', 'realplay', 'win', 'real', 'by15', 'close', 'dom', 'tt', 'ct', 'ev', 'evw'];
// Every open agenda and evolution this game can move. The tracker over the game reads them from the save.
function liveGoals(G) {
  tick0(); const k = G.m.k, ev = ['spot', 'flash', 'wk', 'boss'].includes(k), can = c => LIVEC.includes(c) && (c !== 'dom' || ['dom', 'leg', 'dom2'].includes(k)) && (!['tt', 'ct'].includes(c) || c === k) && (!['fp', 'fpg', 'fpw'].includes(c) || k === 'ct') && (!['ev', 'evw'].includes(c) || ev);
  const ag = [['d', daily()], ['w', weekly()]].flatMap(([p, L]) => L.map(a => perItem(p, a)).filter(x => !x.got && x.v < x.m && can(x.counter)).map(x => ({ kind: 'agenda', id: x.id, period: p, label: x.t, counter: x.counter, target: x.m, season: S.per[p].id })));
  const evo = G.me.cards.map(c => { const p = S.own[c.id] && BY[c.id] && evoProg(BY[c.id]); return p && !p.full ? { kind: 'evo', card: c.id, label: `${c.n} evolution`, targetOvr: p.to, goals: p.L.map(x => ({ key: x.k, label: STN[x.k], start: (csOf(c.id)[x.k] || 0) - x.v, target: x.n })) } : null; }).filter(Boolean);
  return ag.concat(Fest.goals(can), evo);
}
// The same sums as app/live-hud.ps1: now = seen on screen, hold = would count if the game ended like this.
function liveCount(G, s) {
  const now = { pts: s.home || 0, reb: 0, ast: 0, tp: 0, fp: 0, fpg: 0, p25: 0, dd: 0 }, k = G.m.k, d = s.home - s.away, ev = ['spot', 'flash', 'wk', 'boss'].includes(k);
  Object.values(s.players || {}).forEach(r => { ['reb', 'ast', 'tp', 'fp'].forEach(x => now[x] += r[x] || 0); if (r.pts >= 25) now.p25 = 1; if (['pts', 'reb', 'ast', 'stl', 'blk'].filter(x => r[x] >= 10).length > 1) now.dd = 1; });
  if (s.team) ['reb', 'ast', 'tp', 'fp'].forEach(x => now[x] = Math.max(now[x], s.team[x] || 0)); now.fpg = +(now.fp >= 3);
  const hold = { play: 1, realplay: 1, ev: +ev }; if (d > 0) Object.assign(hold, { win: 1, real: 1, by15: +(d >= 15), close: +(d <= 5), dom: +['dom', 'leg', 'dom2'].includes(k), tt: +(k === 'tt'), ct: +(k === 'ct'), evw: +ev, fpw: +(k === 'ct' && now.fp > 0) });
  return s.result ? { now: Object.assign(now, hold), hold: {} } : { now, hold };
}
function liveObjectives(G, s) {
  const { now, hold } = liveCount(G, s), done = new Set(), key = t => t.kind === 'evo' ? 'e' + t.card : 'a' + t.period + t.id;
  return (G.m.k === 'sk' ? Chal.live(G, s) : []).concat([...(S.track || []).map(t => [t, 1]), ...((S.pend && S.pend.goals) || []).map(t => [t, 0])].map(([t, pin]) => {
    if (done.has(key(t))) return null; done.add(key(t)); let v, h, note;
    if (t.kind === 'agenda') { const p = S.per[t.period]; if (!p || p.id !== t.season || p.got[t.id]) return null; const b = since(t.period, t.counter) + (now[t.counter] || 0); v = Math.min(t.target, b) / t.target; h = Math.min(t.target, b + (hold[t.counter] || 0)) / t.target; note = `${fmt(Math.min(t.target, b))} / ${fmt(t.target)}${h > v && h >= 1 ? ['play', 'realplay', 'ev'].includes(t.counter) ? ' · done at the final buzzer' : ' · done if you hold on' : ''}`; }
    else { const r = (s.players || {})[t.card] || {}, q = t.goals.map(g => { const b = (csOf(t.card)[g.key] || 0) - g.start + (g.key === 'w' ? now.win || 0 : r[g.key] || 0); return [Math.min(g.target, Math.max(0, b)), Math.min(g.target, b + (g.key === 'w' ? hold.win || 0 : 0)), g]; }); v = q.reduce((a, x) => a + x[0] / x[2].target, 0) / q.length; h = q.reduce((a, x) => a + x[1] / x[2].target, 0) / q.length; note = `${q.map(x => `${x[0]}/${x[2].target} ${x[2].label}`).join(' · ')} → ${t.targetOvr} OVR`; }
    return { t: t.label, pin, v, h, note };
  }).filter(Boolean)).sort((a, b) => b.pin - a.pin || (b.v >= 1) - (a.v >= 1) || b.h - a.h).slice(0, 6);
}

// ---------- the live game page ----------
const liveBadge = x => `<img alt="" src="${x.img ? x.img : x.logo !== undefined ? `art/logo${x.logo}.png` : 'art/myteam.png'}">`;
function liveMood(s) { const p = s.ct && s.ct.phase; return s.result ? s.result.win ? 'won' : 'lost' : s.state === 'reading' ? 'read' : p === 'sudden' ? 'sudden' : p === 'crunch' || p === 'buzzer' ? 'crunch' : 'live'; }
function livePage(G, s) {
  const m = liveMood(s), d = s.home - s.away, me = esc(G.me.name), op = esc(G.opp.name), linesOf = (o, n) => Object.values(o || {}).sort((a, b) => (b.pts || 0) - (a.pts || 0)).slice(0, n), theirs = linesOf(s.rivals, 3), rows = linesOf(s.players, theirs.length ? 4 : 8), O = s.foe,
    line = (r, cards) => `<div><b class="who">${mini(Missions.matchPlayer(cards, { n: r.name }))}${esc(r.name)}</b><span>${[r.fg && `${r.fg} FG`, ...[['reb', 'REB'], ['ast', 'AST'], ['stl', 'STL'], ['blk', 'BLK'], ['tp', '3PM'], ['fp', '4PM']].map(([k, n]) => r[k] ? `${r[k]} ${n}` : '')].filter(Boolean).join(' · ')}</span><em>${r.pts || 0}</em></div>`,
    feed = (s.feed || []).slice().reverse(), goals = liveObjectives(G, s), four = f => (s.fours || []).find(x => x.n === f.n), T = s.team;
  const pill = { live: 'Live', crunch: s.ct && s.ct.phase === 'buzzer' ? 'Time is up' : 'Crunch time', sudden: 'Sudden death', read: 'Reading the box score', won: 'Final', lost: 'Final' }[m];
  const off = s.board && (s.board.home !== s.home || s.board.away !== s.away), flip = f => G.ct && s.state === 'playing' && !s.result && (f.four || f.pts === 3);
  return `<div class="lg m-${m}"><div class="lg-top"><span class="lg-pill"><i></i>${pill}</span><span>${G.ct ? 'Clutch Time' : G.size === 3 ? 'Triple Threat' : 'Five on five'}${G.lv === undefined ? '' : ` · ${TTD[G.lv][0]}`}</span></div>
  <div class="lg-board"><div class="lg-side"><img alt="" src="${crest()}"><h2>${me}</h2></div><b class="lg-n ${d >= 0 ? 'on' : ''}" id="live-home">${s.home}</b><div class="lg-mid"><b id="live-clock">${esc(s.result ? 'Final' : G.size === 3 ? 'To 21' : [s.per, s.clk].filter(Boolean).join(' ') || 'Live')}</b><span>${d ? `${d > 0 ? 'Up' : 'Down'} ${Math.abs(d)}` : 'Level'}</span></div><b class="lg-n ${d <= 0 ? 'on' : ''}" id="live-away">${s.away}</b><div class="lg-side r">${liveBadge(G.opp)}<h2>${op}</h2></div></div>
  ${off ? `<p class="lg-plate" id="live-plate"><b>Real score, four-pointers counted.</b> NBA 2K23 shows ${s.board.home}-${s.board.away}, because it puts three points on its board for them.</p>` : ''}
  ${s.ct && !s.result ? `<div class="lg-time"><i style="width:${m === 'sudden' ? 100 : Math.min(100, s.ct.left / 3)}%"></i></div>` : ''}
  <p class="lg-say" id="game-message">${m === 'sudden' ? 'Next bucket wins' : esc(s.msg || (s.result ? 'That is the game. The box score is read, then your rewards are next.' : s.run && s.run.pts >= 7 ? `${s.run.side === 'home' ? G.me.name : G.opp.name} on a ${s.run.pts}-0 run` : m === 'crunch' ? 'Last minute. Level at the horn means the next bucket wins.' : 'Score, clock and stats follow the game while you play.'))}</p>
  ${T ? `<div class="lg-team">${[['reb', 'Rebounds'], ['ast', 'Assists'], ['stl', 'Steals'], ['blk', 'Blocks'], ['tp', 'Threes'], ...(G.ct ? [['fp', 'Four-pointers']] : [])].map(([x, n]) => `<div class="${x === 'fp' ? 'four' : ''}"><b>${T[x] || 0}${O ? `<i>${O[x] || 0}</i>` : ''}</b><span>${n}</span></div>`).join('')}</div>` : ''}
  <div class="lg-grid"><section><h3>Play by play</h3><div class="lg-feed">${feed.map((f, i) => `<div class="${f.side === 'home' ? 'me' : ''} ${i ? '' : 'new'} ${four(f) ? 'four' : ''}"><b>${four(f) ? 'FOUR' : `+${f.pts}`}</b><span>${esc(four(f)?.name || '') || (f.side === 'home' ? me : op)}<small>${esc(f.clk || '')}</small>${flip(f) ? `<button class="lg-flip" data-a="flip4" data-n="${f.n}">${f.four ? 'Was a three' : 'Was a four'}</button>` : ''}</span><em>${esc(f.score)}</em></div>`).join('') || '<p>Baskets show up here.</p>'}</div></section>
  <section><h3>Your players</h3><div class="lg-pl ${theirs.length ? 'two' : ''}">${rows.map(r => line(r, G.me.cards)).join('') || '<p>Stat lines fill in as your players score, rebound and pass. Pausing on the box score settles them.</p>'}</div>${theirs.length ? `<h3 class="lg-foe">${op}</h3><div class="lg-pl foe two" id="live-foes">${theirs.map(r => line(r, G.opp.cards)).join('')}</div>` : ''}</section>
  <section><h3>Objectives</h3><div class="lg-ob">${goals.map(o => `<div class="${o.v >= 1 ? 'ok' : ''}"><b>${o.v >= 1 ? '✓ ' : ''}${esc(o.t)}</b><div class="lg-bar"><i style="width:${o.h * 100}%"></i><u style="width:${o.v * 100}%"></u></div><small>${esc(o.note)}</small></div>`).join('') || '<p>Nothing open that this game can move.</p>'}</div></section></div></div>`;
}
// Sounds for the moments the tracker shows over the game. This window plays them from behind it.
const liveCue = { id: '', did: {}, step(id, s) { if (this.id !== id) { this.id = id; this.did = {}; this.first = true; } const on = (k, f) => { if (!this.did[k]) { this.did[k] = 1; if (!this.first) f(); } }; if (s.ct && s.ct.phase === 'crunch') on('crunch', () => Snd.play('ascension-card-popup-before-flip', { v: .5, len: 2 })); if (s.ct && s.ct.phase === 'sudden') on('sudden', () => Snd.play('blacktop-loading-cardhit-last', { v: .8 })); (s.fours || []).filter(f => f.side !== 'away').filter(f => f.who || this.first || Date.now() - ((s.feed || []).find(x => x.n === f.n)?.t || 0) > 3500).forEach(f => on('four' + f.n, () => { Snd.play('pack-open-card-explode', { v: .7, len: 3 }); setTimeout(() => Snd.play('pack-player-reveal-galaxy-opal-show', { v: .5, len: 3 }), 240); })); if (s.result) on('result', () => Snd.play(s.result.win ? 'level-up-overlay' : 'ascension-card-red-x-appear', { v: .6, len: 4 })); this.first = false; } };

// ---------- right after a game ----------
// The best line of my team, with the card that earned it.
function starOf(G, R) {
  const L = ((R && R[0]) || []).map(x => ({ x, v: (+x.pts || 0) + 1.2 * (+x.reb || 0) + 1.5 * (+x.ast || 0) + 2 * ((+x.stl || 0) + (+x.blk || 0)) })).sort((a, b) => b.v - a.v)[0]; if (!L || !L.v) return '';
  const c = Missions.matchPlayer(G.me.cards, L.x), x = L.x; return `<div class="fx-star">${c ? card(c, { sm: 1, a: 'nop' }) : ''}<div><small>Player of the game</small><h3>${esc(c ? c.n : x.n)}</h3><p>${[[x.pts, 'PTS'], [x.reb, 'REB'], [x.ast, 'AST'], [x.stl, 'STL'], [x.blk, 'BLK']].filter(y => +y[0]).map(y => `<b>${y[0]}</b> ${y[1]}`).join('')}${x.fg && !/^0/.test(x.fg) ? `<b>${esc(String(x.fg).replace('-', '/'))}</b> FG` : ''}</p></div></div>`;
}
const confetti = () => `<div class="fx-conf" aria-hidden="true">${Array.from({ length: 44 }, (_, i) => `<i style="--x:${(i * 37 % 100)}%;--d:${(i * 53 % 200) / 100}s;--t:${2.6 + (i * 29 % 220) / 100}s;--r:${i * 97 % 360}deg;--h:${['#5fd04f', '#ffd45b', '#ae82ff', '#ffffff', '#4fd8ff'][i % 5]}"></i>`).join('')}</div>`;
