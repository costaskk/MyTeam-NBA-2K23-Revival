'use strict';
// The Community Hub of NBA 2K23: Locker Codes, a tip, the lineup you play most, the largest sale and a poll.
// The codes and what they gave come from the lists of 2022 and 2023. The original ones ran out after days; here one is printed every week and all of them work once.
const Comm = (() => {
  const choose = (t, ids) => { optS().push({ t, ids: ids.filter(i => BY[i]) }); return true; }, give = id => { const c = BY[id]; if (c) add(c, 'n'); };
  const ball = n => { const r = S.roof = S.roof || { w: 0, l: 0, balls: [], runs: 0, full: 0, best: 0, all: 0 }; r.balls.push(n); };
  // [code, what it says, what happens, 1: opens a choice]
  const CODES = [
    ['ASK-A-DEV-LOCKER-CODE', 'A ball for the prize board', () => ball(1)],
    ['MyTEAM-SILENCERS-PACK-3HWPC', 'A Silencer pack', () => holdPack('Season 1 / Silencer', 1)],
    ['MYTEAM-MLK-DAY-2K23', 'A Deluxe Pack', () => holdPack(1, 1)],
    ['CONGRATS-HOF-MANU', 'Manu Ginobili, All-Time Spurs', () => give('K2318039')],
    ['2K23-MyTEAM-HA-SEUNG-JIN-X8WN', '91 Seung-Jin Ha', () => give('K2361932')],
    ['JORDAN-TATUM1-ONLYUP', 'A Diamond Jordan shoe and 5 boosts', () => { const L = Shoes.list.map((m, i) => m && Shoes.brands[Shoes.brand(i)] === 'Jordan' ? i : -1).filter(i => i > 0); [`shoe:4:${L[rnd(L.length)] || 1}`, ...[7, 5, 9, 14, 15].map(i => `boost:3:${i}`)].forEach(i => Gear.collect(Gear.item(i))); }],
    ['CONGRATS-HOF-HARDAWAY', 'Tim Hardaway, All-Time Heat', () => give('K2315690')],
    ['MYTEAM-DIAMOND-DEVIN-BOOKER-4U', '93 Devin Booker', () => give('K2362155')],
    ['THANK-YOU-MELO', 'Carmelo Anthony, All-Time Knicks', () => give('K2315746')],
    ['2KDAY-IN-MyTEAM-NBA2K23', 'The 2K Day option pack', () => choose('2K Day option pack', ['K2361102', ...AV().filter(c => c.g === 'fa' && c.o === 95 && ['Larry Bird', 'Patrick Ewing'].includes(c.n)).map(c => c.id)]), 1],
    ['PLAYOFFS-LONNIE-WALKER-IV-EVO', '95 Lonnie Walker IV, who evolves', () => give('K2362827')],
    ['LAL-DEN-SZN7-2K23', 'A Playoffs player of the Lakers or the Nuggets', () => choose('Lakers or Nuggets', pickBy(rnd(1e9), ALL.filter(c => /^Playoffs \/ (Los Angeles Lakers|Denver Nuggets)$/.test(SN(c)) && c.o < 97), 4).map(c => c.id)), 1],
    ['HOPPY-MYTEAM-EASTER', 'Giannis Antetokounmpo, Dennis Rodman or Alperen Sengun', () => choose('Easter option pack', ['K2362416', 'K2362260', 'K2362358']), 1],
    ['2K23-FINALS-DEN-MIA', 'An evolving Finals player', () => choose('Finals option pack', pickBy(rnd(1e9), ALL.filter(c => /^Playoffs \/ (Miami Heat|Denver Nuggets)$/.test(SN(c)) && evoSteps(c)), 4).map(c => c.id)), 1]];
  // In a career a code is known from the day it was given out.
  const CD = [0, 14, 126, 0, 140, 217, 0, 126, 256, 0, 240, 252, 210, 265], known = () => CODES.filter((_, i) => !S.career || CD[i] <= Car.D());
  const norm = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, ''), used = () => S.codes = S.codes || {}, wk = () => modn(weekNo() - LS0, known().length);
  // After all of them, and in a week whose code was typed in before, the hub prints one of its own.
  const own = () => ['REVIVAL-WEEK-' + weekNo().toString(36).toUpperCase(), 'A ball for the prize board and 10 tokens', () => { ball(1); S.tok += 10; }];
  const weekly = () => { const c = known()[wk()], t = used()[norm(c[0])]; return !t || t >= nextWeek() - 7 * DAY ? c : own(); };
  const find = s => { const n = norm(s); return known().find(c => norm(c[0]) === n) || (norm(own()[0]) === n ? own() : null); };
  function redeem(s) {
    const c = find(s); if (!norm(s)) return { bad: 'Type a code first.' }; if (!c) return { bad: 'This code is not known here. Check every letter.' }; if (used()[norm(c[0])]) return { bad: 'You have used this code already.' };
    const b = snap(); used()[norm(c[0])] = NOW(); c[2](); save(); hud(); return { c, got: gained(b) };
  }
  // The five cards with the most games, one for each position.
  function team() { const T = Array(5).fill(null), seen = new Set(); Object.entries(S.cs || {}).filter(([i, x]) => BY[i] && x.g).sort((a, b) => b[1].g - a[1].g || b[1].pts - a[1].pts).forEach(([i, x]) => { const c = BY[i], p = [c.p, c.q].find(q => q >= 0 && q < 5 && !T[q]); if (p !== undefined && !seen.has(c.n)) { T[p] = { c, x }; seen.add(c.n); } }); return T; }
  const TIPS = ['Packs with the crossed-out gavel come from agendas. Their players cannot be auctioned, so lock those in first.', 'A four-pointer in Clutch Time counts in the overlay and in the final score, for both teams.', 'Triple Threat gets harder every 25 wins. The Vault does not care: its chance grows with every win without it.', 'Lock in the other cards of a set to earn the players no pack ever holds.', 'Send players you do not need on an Exhibition. They come back with a prize and tired of nothing.', 'A Holo card is worth more on the market. A graded one too, and a 10 doubles the price.', 'Your head coach lifts ratings in the game as well. Look at what each one is good at.', 'The first win of a day brings three Ascension picks.', 'Dynamic duos lift each other only when both start.', 'A starter you fully evolve opens the next one: look at the Starter agendas.', 'Ball drops change every day. On Saturday and Sunday two pockets are great.', 'Hold L3 and R3 in a game to change the size of the tracker.', 'Packs of an event leave with it. Its cards come back when the event does.', 'Six Limited rings open an option pack with Takeover captains.'];
  // The poll decides: the pack you vote for is on sale tomorrow.
  const poll = () => { const on = new Set(onSale().map(x => x.p.id)); return pickBy(dayNo() * 313 + 5, promos().filter(p => !on.has(p.id)), 3); }, voted = () => S.poll?.d === today() ? S.poll.id : '';
  const won = () => S.poll && S.poll.d === new Date(NOW() - DAY).toLocaleDateString('sv') ? pk(S.poll.id) : null;
  const badge = () => +!used()[norm(weekly()[0])];

  V.comm = () => {
    market(); const w = weekly(), u = used()[norm(w[0])], T = team(), L = (S.market?.L || []).slice().sort((a, b) => b.p - a.p)[0], P = poll(), v = voted(), n = known().filter(c => used()[norm(c[0])]).length;
    return `<div class="ch"><section class="ch-code"><div><small>Locker Code of the week</small><h2>${esc(w[0])}</h2><p>${esc(w[1])}</p><div class="row">${u ? '<b class="ok">Used</b>' : `<button class="go" data-a="codeuse" data-k="${esc(w[0])}">Redeem</button>`}${clock(nextWeek(), 'Next code in')}</div></div><form id="codef"><label for="codei">Have another one?</label><div class="row"><input id="codei" autocomplete="off" spellcheck="false" maxlength="48" placeholder="LOCKER-CODE"><button>Redeem</button></div><p id="codem" role="status">${n} of ${known().length} codes of NBA 2K23 used. Every one works once, with or without its hyphens.</p></form></section>
    <section class="ch-team"><div class="row sp"><h3>Team of the week</h3><span class="dim">Your most used cards</span></div>${T.some(Boolean) ? `<div class="ch-five">${T.map((t, i) => `<div>${t ? card(t.c, { sm: 1, a: 'view' }) : '<span class="ch-no"></span>'}<b>${POS[i]}</b><small>${t ? `${t.x.g} game${t.x.g > 1 ? 's' : ''}` : 'Nobody yet'}</small></div>`).join('')}</div>` : '<p>Play a game with player stats and your five most used cards stand here.</p>'}</section>
    <section><small>Tip of the day</small><p class="ch-tip">${esc(TIPS[modn(dayNo(), TIPS.length)])}</p></section>
    ${L ? `<section class="ch-sale"><div><small>Largest offer in the Marketplace</small><h3>${BY[L.id].o} ${esc(BY[L.id].n)}</h3><p><b>${fmt(L.p)} MT</b></p><button data-a="go" data-k="market">Go there</button></div>${card(BY[L.id], { sm: 1, a: 'view' })}</section>` : ''}
    <section class="ch-poll"><div class="row sp"><h3>Community poll: which pack should be back tomorrow?</h3><span class="dim">${v ? `${esc(pk(v)?.n || '')} it is, for one day` : 'One vote a day, yours decides'}</span></div><div class="ch-vote">${P.map(p => `<button data-a="vote" data-k="${esc(p.id)}" aria-pressed="${v === p.id}" ${v ? 'disabled' : ''}>${wrapArt(p, 'sm')}<b>${esc(p.n)}</b><small>Season ${p.se}, ${p.c.length} cards</small></button>`).join('')}</div></section></div>
    <p class="fnote">NBA 2K23's Community Hub had the same corners. Its codes ran out in 2022 and 2023. The prizes follow what they gave; where a card is not in the collection, the closest one of the same player stands in.</p>`;
  };
  async function use(s) { const r = redeem(s), m = $('#codem'); if (r.bad) { if (m) { m.textContent = r.bad; m.className = 'bad'; } else toast(r.bad, 1); Snd.play('universal-error', { v: .5 }); return; } softGo('comm'); await Rw.show(r.got, { title: 'Locker Code', sub: r.c[1] }); if (r.c[3] && optS().length) A.opt(); }
  After.comm = () => { $('#codef').onsubmit = e => { e.preventDefault(); use($('#codei').value); }; };
  Object.assign(A, { codeuse: e => use(e.dataset.k), vote: e => { if (voted()) return; S.poll = { d: today(), id: e.dataset.k }; save(); softGo('comm'); toast(`${pk(e.dataset.k).n} packs are on sale tomorrow.`); } });
  return { CODES, weekly, redeem, team, poll, won, badge, own };
})();
