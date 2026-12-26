'use strict';
// The season: 40 levels with the XP table and the MyTEAM rewards of NBA 2K23, all nine seasons as they were. Levels follow the season that is on.
// The players of the level rewards are the real cards. Where a prize has no counterpart (base and standard boxes, name of a ball), the nearest one stands in.
const Lv = (() => {
  const MAX = 40, XPT = [0, 250, 500, 750, 1000, 1250, 1500, 1800, 2150, 2550, 3050, 3650, 4350, 5150, 6100, 7200, 8450, 9900, 11550, 13400, 15500, 17850, 20500, 23450, 26750, 30450, 34600, 39250, 44450, 50250, 56700, 63850, 71750, 80400, 89850, 100100, 111200, 123200, 136100, 150000];
  // c a card, t tokens, m MT, a Ascension pack, f Free Agent pack, k skill pack (kD deluxe), p season pack (pD deluxe), q another pack, b prize ball, s season ball, l a ball, x exchange ticket, u Trophy Case pack,
  // d Diamond shoe, y shoe colorway pack, z Diamond boosts, e every Diamond boost, h Hall of Fame Badge Option Pack, g a player of that level from the season's pack, o End Game choice.
  const L = {
    1: 'cK2361226|t1|kFinisher|f|a|kShot Creator|t3|cK2361225|p|s|a|kPlaymaker|t5|p|xeh|cK2361224|p|a|y|t10|pD|a|xeh|cK2361223|uhist|a|umom|t20|ucurr|a|xeh|cK2361179|bamethyst|zc|z|a|t75|m25000|h1|cK2361157',
    2: 'cK2361409|t1|f|kShot Creator|a|p|bgold|cK2361408|ucurr|s|a|kSharpshooter|t5|p|xeh|cK2361407|p|a|umom|t10|pD|xlm|a|cK2361406|uhist|a|xem|t20|xeh|a|xlm|cK2361240|bamethyst|d|a|xem|t75|m25000|h1|cK2361405',
    3: 'cK2361705|t1|f|kSharpshooter|cK2361458|a|bgold|p|s|cK2361524|a|kShot Creator|p|t5|gsapphire|usuper|lblue|a|t10|gruby|xeh|pD|a|t15|xem|a|xlm|t25|bamethyst|cK2361497|a|d|t75|a|xopt|cK2361422|h1|m25000|xcp|cK2361642',
    4: 'cK2361868|t2|f|kFinisher|cK2361762|bgold|a|p|s|cK2361745|t5|a|p|bsapphire|cK2361792|a|t10|bruby|a|cK2361793|pD|t25|a|t15|cK2361789|a|t50|d|a|cK2361834|qSeason 3 / Ice|a|t75|a|cK2361717|a|t100|h1|m25000|cK2361866',
    5: 'cK2362216|t2|f|kSharpshooter|s|bgold|a|p|bemerald|cK2362215|t5|a|p|bsapphire|cK2362214|a|t10|bruby|a|cK2362213|pD|t25|a|bamethyst|cK2362212|a|t50|d|a|cK2362211|qSeason 4 / All-Star 2023|a|t75|bdiamond|a|cK2362210|t100|h2|m25000|cK2362197',
    6: 'cK2362504|wSue Bird|t3|kRim Protector|s|bemerald|a|p|bsapphire|cK2362503|t5|a|kDRim Protector|lflags|cK2362502|a|t10|bruby|p|cK2362501|t25|pD|a|bamethyst|cK2362500|a|t50|d|pD|cK2362499|qSeason 5 / Highlight Reel|a|t75|bdiamond|a|cK2362498|t100|h2|m25000|cK2362489',
    7: 'cK2362846|f|t3|kFinisher|s|bemerald|a|p|bsapphire|cK2362845|t5|a|kDFinisher|bruby|cK2362844|a|t10|bamethyst|p|cK2362843|t25|d|a|pD|cK2362842|a|t50|h2|pD|cK2362841|qSeason 6 / Interdimensional|a|t75|bdiamond|cK2362840|a|t100|h3|m25000|cK2362828',
    8: 'cK2363005|f|t3|kRebounding|s|bemerald|a|pD|bsapphire|cK2363004|t5|a|kDPost Scorer|bruby|cK2363003|a|t10|bamethyst|pD|cK2363002|t25|d|a|bdiamond|cK2363001|a|t50|h5|qSeason 7 / Heatwave|cK2363000|bpink|a|t75|a|cK2362999|QSeason 7 / NEXT|t100|h5|m25000|cK2362988',
    9: 'h1|f|t3|kSharpshooter|s|bemerald|a|pD|bsapphire|h1|t5|a|kDSharpshooter|bruby|h1|a|t10|bamethyst|pD|h1|t25|d|a|bdiamond|h1|a|t50|d|QSeason 7 / NEXT|h5|a|bpink|t75|a|h10|t100|e|QSeason 8 / Invincible|m25000|o'
  }, SET = { 1: 'Season 1 / Season 1 Vol. 1', 2: 'Season 2 / S2: Eerie', 3: 'Season 3 / Fire and Ice', 4: 'Season 4 / Lunar New Year', 5: 'base:s2', 6: 'base:s2', 7: 'base:at', 8: 'base:at', 9: 'base:at' };
  const SK = { Finisher: 'fin', 'Shot Creator': 'shot', Sharpshooter: 'sharp', Playmaker: 'play', 'Rim Protector': 'rim', Rebounding: 'reb', 'Post Scorer': 'post' };
  const sn = () => Rot.sn(), set = s => anyPack(SET[s]) || everyPack().find(p => p.se === Math.min(8, s) && !p.theme), look = re => { const b = BALLS.find(x => re.test(x[0] + ' ' + x[1])); return b && 'ball:' + b[0]; };
  function make(s, n) {
    const q = L[s].split('|')[n - 1], k = q[0], v = q.slice(1), big = n === 40 || n % 10 === 0 || k === 'c' || k === 'h' || k === 'o', P = (id, d) => { const p = id === set(s).id ? set(s) : anyPack(id); return { n: `${d ? 'Deluxe ' : ''}${p.n} Pack`, pk: (d ? 'd:' : '') + p.id }; };
    const r = k === 'c' ? { n: `${BY[v].o} ${BY[v].n}`, c: v } : k === 't' ? { n: `${v} token${v > 1 ? 's' : ''}`, tok: +v } : k === 'm' ? { n: `${fmt(+v)} MT`, mt: +v } : k === 'a' ? { n: 'Ascension picks', pick: 2 } : k === 'f' ? { n: 'Free Agent Pack', gear: 'g:fa:1' } : k === 'k' ? (d => ({ n: `${d ? 'Deluxe ' : ''}${d || v} Pack`, gear: `g:sk-${SK[d || v]}:${d ? 3 : 2}` }))(v[0] === 'D' && SK[v.slice(1)] ? v.slice(1) : '')
      : k === 'p' ? P(set(s).id, v === 'D') : k === 'q' || k === 'Q' ? P(v, k === 'Q') : k === 'b' ? { n: `${GEMS[v][0]} Prize Ball`, ball: v } : k === 's' ? { n: `Season ${s} Ball`, look: `ball:2k23season_2k23_season${s}` } : k === 'l' ? { n: 'Ball', look: look(v === 'blue' ? /blue|marble/i : /flag|world|fiba|usa/i) || 'ball:all_nbalogos' }
      : k === 'x' ? { n: Tc.text({ tx: v }), tx: v } : k === 'u' ? { n: Tc.text({ tp: v }), tp: v } : k === 'd' ? { n: 'Diamond Shoe', item: `shoe:4:${1 + s % 8}` } : k === 'y' ? { n: 'Shoe Colorway Pack', gear: 'g:shoe:3' } : k === 'z' ? v ? { n: 'Diamond Consumables', items: ['badge:3:' + (s * 7 % 64), 'boost:4:' + ATTS()[s % ATTS().length], 'boost:4:' + ATTS()[(s + 5) % ATTS().length]], text: 'a Gold badge and two Diamond boosts' } : { n: 'Diamond Shoe Boosts', items: [1, 4, 7].map(i => 'boost:4:' + ATTS()[(i + s) % ATTS().length]), text: 'three Diamond boosts' }
      : k === 'e' ? { n: 'Every Diamond Shoe Boost', items: ATTS().map(i => 'boost:4:' + i), text: 'every Diamond boost' } : k === 'h' ? { n: `HOF Badge Option Pack${+v > 1 ? `, pick ${v}` : ''}`, hof: +v } : k === 'g' ? { n: `${set(s).n} ${GEMS[v][0]} Player`, gset: [set(s).id, v] } : k === 'w' ? { n: `${v} as your coach`, coach: v, tok: 20 } : { n: 'End Game Option Pack', eg: 1 };
    return { ...r, big: +big };
  }
  const ATTS = () => Gear.attrs(), memo = {}, reward = (n, s = sn()) => memo[s + '/' + n] ||= make(s, n);
  const level = x => { let l = 1; while (l < MAX && XPT[l] <= x) l++; return l; };
  const season = () => { const x = S.per.s.xp, l = level(x), a = XPT[l - 1], b = XPT[l] ?? a; return { x, l, a, b, need: Math.max(0, b - x), p: l >= MAX ? 100 : (x - a) / (b - a) * 100 }; };
  const got = i => !!S.per.s.got['v' + i], due = () => S.per.s?.id ? Array.from({ length: season().l }, (_, i) => i + 1).filter(i => !got(i)) : [];
  // Pays one level. A player that is there already turns into MT. The missions of the season know the card as earned.
  function pay(i, s = sn()) {
    const r = reward(i, s); S.per.s.got['v' + i] = 1;
    if (r.c) { const c = BY[r.c], a = S.archive ||= { season: 1, xp: {}, won: {}, progress: {}, claimed: {} }; if (S.own[r.c]) { const m = Math.max(1000, Math.round(price(c) / 2)); S.mt += m; return `${c.n} is yours already: ${fmt(m)} MT`; } add(c, 'n'); if (RewardCards[r.c]) { a.claimed[r.c] = 1; a.xp[s] = Math.max(a.xp[s] || 0, XPT[i - 1]); } return r.n; }
    if (r.gset) { const L = (anyPack(r.gset[0])?.c || []).filter(c => c.g === r.gset[1]), c = (L.length ? L : poolOf(r.gset[1]))[rnd((L.length ? L : poolOf(r.gset[1])).length)]; add(c, 'n'); return `${c.o} ${c.n}`; }
    if (r.eg) { const P = AV().filter(c => SN(c) === 'Season 8 / End Game'), F = P.filter(c => !S.own[c.id] && !RewardCards[c.id]); optS().push({ t: 'Level 40 End Game Option Pack', ids: pickBy(rnd(1e9), F.length > 4 ? F : P, 5).map(c => c.id) }); return r.n; }
    if (r.coach) { const c = COL.find(x => x.n === r.coach); if (c) coachState().own[`${c.n}|ruby|2K23`] = 1; }
    payPrize(r, 1); return r.n;
  }
  // When a season ends, what was reached and not taken is paid all the same.
  let told = '';
  function settle(quiet) { const D = due(); if (!D.length || !S.started) return 0; const p = S.per.s.id, s = /^c\d/.test(p) ? modn(+p.slice(1), 9) + 1 : modn((+p.slice(0, 4) - 2026) * 12 + +p.slice(5) - 12, 9) + 1; D.forEach(i => pay(i, s)); const t = `Season ${s} is over. ${D.length} level reward${D.length > 1 ? 's' : ''} you had not claimed ${D.length > 1 ? 'are' : 'is'} yours.`; if (!quiet) toast(t); else told = t; return D.length; }
  const icon = r => icon0(r).replace(/<button/g, '<div').replace(/<\/button>/g, '</div>'), icon0 = r => r.gset ? `<div class="opf">${(anyPack(r.gset[0])?.c || []).filter(c => c.g === r.gset[1]).slice(0, 3).map(c => card(c, { sm: 1, a: 'nop' })).join('')}</div>` : r.eg ? `<div class="opf">${ALL.filter(c => SN(c) === 'Season 8 / End Game').slice(0, 3).map(c => card(c, { sm: 1, a: 'nop' })).join('')}</div>` : r.coach ? '<img alt="" src="look/fx/prize.webp">' : prizeIcon(r);
  // The whole track of any season, to look ahead and back.
  let see = 0; A.lvsee = e => { see = +e.dataset.k; const s = see, now = s === sn(); modal(`<div class="lv-all"><div class="row sp"><h2>Season ${s} levels</h2><div class="seg" role="tablist" aria-label="Season">${Object.keys(L).map(i => `<button role="tab" aria-selected="${+i === s}" data-a="lvsee" data-k="${i}" aria-label="Season ${i}">${i}</button>`).join('')}</div></div><p>All 40 rewards of the MyTEAM track, as they were in NBA 2K23. 150,000 XP in all.${s === Beyond.SE ? ' Only this season went on after level 40.' : ''}</p><ol>${XPT.map((x, i) => { const r = reward(i + 1, s); return `<li class="${r.big ? 'big' : ''} ${now && got(i + 1) ? 'got' : ''}"><em>${i + 1}</em><span>${icon(r)}</span><b>${esc(r.n)}</b><small>${fmt(x)} XP</small></li>`; }).join('')}</ol>${s === Beyond.SE ? Beyond.panel() : ''}</div>`); };
  return { said: () => { const t = told; told = ''; return t; }, MAX, XPT, reward, season, due, pay, settle, got, icon, level, L };
})();
