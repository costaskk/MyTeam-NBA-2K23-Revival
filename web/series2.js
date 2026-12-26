'use strict';
// Series 2 Domination. On record: it came with Season 5 as a tier of its own, open from the start, against all thirty teams with their Series 2 cards on the highest difficulty.
// A win counted when it was big enough, and each team gave one card of its Series 2 set. Which card each team gave and by how much to win was not found: here it is the best card
// the team has that you do not own, and the weaker the team, the bigger the win. In NBA 2K23 those cards came from nowhere else; here the packs keep them too.
const Dom2 = (() => {
  const setC = {}, set = t => setC[t] ||= ALL.filter(c => c.t === t && SN(c).startsWith("'23 NBA: Series 2")).sort((a, b) => b.o - a.o || a.id.localeCompare(b.id)), open = () => !S.career || Car.over() || Car.D() >= 168;
  let rk; const rank = () => rk ||= [...Array(30).keys()].sort((a, b) => lineOvr(five(b)) - lineOvr(five(a)) || a - b), five = t => bestFive(set(t).slice(), 13), need = t => { const i = rank().indexOf(t); return i < 8 ? 5 : i < 20 ? 8 : 12; };
  const D = () => S.d2 || {}, won = t => !!D()[t], count = () => Object.keys(D()).filter(k => k !== 'all').length, LV = 5, ALLP = { ball: 'opal', tok: 100 };
  // The next card of a team: the best one that is missing. With all fourteen there it is the best, and turns into MT.
  const prize = t => set(t).find(c => !S.own[c.id]) || set(t)[0];
  function finish(G, { win, a, b }) {
    if (!win) return `Win by ${need(G.m.t)} or more for the card.`; const t = G.m.t, d = a - b; 
    if (d < need(t)) return `Won by ${d}, but the ${TEAMS[t]} ask for ${need(t)}. Try again.`; if (won(t)) return 'Beaten again. The card is given once.';
    const c = prize(t), had = S.own[c.id]; (S.d2 ||= {})[t] = c.id; let s; G.d2 = `${c.o} ${c.n}`; if (had) { const m = Math.max(1000, Math.round(price(c) / 2)); S.mt += m; s = `You own every Series 2 card of the ${TEAMS[t]}: ${fmt(m)} MT.`; } else { add(c, 'n'); s = `${c.o} ${c.n} of the ${TEAMS[t]} joins you.`; }
    if (count() === 30 && !D().all) { S.d2.all = 1; payPrize(ALLP); s += ` All thirty beaten: ${prizeText(ALLP)}.`; } return s;
  }
  More.dom2 = {
    n: 'Series 2 Domination', color: '#4fa8ff', page: 'play', perf: 1, size: () => 5, ql: () => 5, lv: () => LV, team: null, finish,
    setup: m => { const p = TTD[LV][4]; return { opp: { name: `${TEAMS[m.t]}, Series 2`, logo: m.t, cards: five(m.t) }, base: Math.round(1300 * p), tok: Math.round(6 * p) }; },
    block: () => open() ? '' : `Series 2 Domination opens with Season 5, ${Car.say(168)}.`,
    fin: G => { const t = G.m.t, c = prize(t), n = need(t); return { kind: 'stars', need: [n], max: 1, had: won(t) ? 1 : 0, one: won(t) ? 'Beaten again.' : `${c.o} ${c.n} joins you.`, note: won(t) ? 'Beaten already' : `Win by ${n} for ${c.o} ${c.n}` }; },
    sub: G => `Win by ${need(G.m.t)} or more`, after: (G, win) => win ? G.d2 || 'The card needs a bigger win' : '', strip: (G, put) => { const t = G.m.t; put(`Win by <b>${need(t)}</b> or more`, 'pz'); put(won(t) ? 'Beaten already' : `Card: <b>${prize(t).o} ${esc(prize(t).n)}</b>`); }
  };
  const team = t => { const s = won(t), o = open(), c = BY[D()[t]] || prize(t); return `<button class="dm-team ${s ? 'won s3' : ''}" data-a="mode" data-k="dom2" data-t="${t}" ${o ? '' : 'disabled'} aria-label="${esc(TEAMS[t])}, win by ${need(t)}${s ? ', beaten' : ''}"><img class="dm-logo" src="art/logo${t}.png" alt=""><span class="dm-gold ${s ? '' : 'no'}">${mini(c, 'nop').replace('<button', '<div').replace(/<\/button>$/, '</div>')}</span><b>${TEAMS[t]}</b><span class="dim">${o ? lineOvr(five(t)) + ' OVR' : 'Season 5'}</span><em class="d2-n ${s ? 'ok' : ''}">${s ? 'Beaten' : `Win by ${need(t)}`}</em></button>`; };
  const page = () => { const n = count(); return `<div class="dm-confs">${Dom.CONF.map(([name], c) => `<section class="dm-conf c${c}"><header><h2>${name}</h2></header>${Dom.DIV.filter(d => d[1] === c).map(([dn, , L]) => `<div class="dm-div ${L.every(won) ? 'clear' : ''}"><h3>${dn} Division</h3><div class="dm-teams">${L.map(team).join('')}</div></div>`).join('')}</section>`).join('')}</div><p class="fnote">Hall of Fame difficulty, every team open from the start. Which card each team gave in NBA 2K23 is not on record: here it is the best one you are missing.</p>`; };
  const head = () => `<div class="dm-count"><b>${count()}</b><span>of 30 teams</span></div><div class="dm-prize big ${D().all ? 'got' : ''}"><div class="tk-p">${prizeIcon({ ball: 'opal' })}</div><div><small>${D().all ? 'Won' : `${count()} of 30`}</small><b>All thirty</b><em>${prizeText(ALLP)}</em><i class="dm-bar"><u style="width:${count() / .3}%"></u></i></div></div>`;
  return { page, head, count, won, need, prize, set, open, five };
})();
