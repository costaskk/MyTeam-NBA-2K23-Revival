'use strict';
// Rewards that change with the season or the week, as they did in NBA 2K23. A season here is a month and replays one of the eight seasons whose cards we have.
// On record: the Triple Threat ladder started again every season and ended at 250 wins, with Lamar Odom (Season 1), Chris Kaman (5), Jerry Lucas (6) and Elton Brand (8).
// The difficulty steps are what the owner remembers. The other steps, prizes and last players are ours.
const Rot = (() => {
  const sn = () => S.career ? Car.season() : modn(MON(), 9) + 1, se = () => Math.min(8, sn()), cyc = (n, ...L) => L[modn(n, L.length)], wk = () => weekNo() - LS0, memo = {}, once = (k, f) => memo[k] || (memo[k] = f());
  const packs = s => everyPack().filter(p => p.se === s && !p.theme && (!S.career || Car.over() || Math.min(...p.c.map(Car.relDay)) <= (Car.season() - 1) * Car.LEN + 7)), badge = (lv, n) => `badge:${lv}:${pickBy(n * 31 + lv, [...Array(64).keys()], 1)[0]}`, boost = (lv, n) => `boost:${lv}:${pickBy(n * 17 + lv, [0, 5, 6, 7, 9, 12, 14, 15, 18, 19, 24, 26, 28], 1)[0]}`;
  const REAL = { 1: 'K2361171', 5: 'K2362202', 6: 'K2362493', 8: 'K2362993' };
  const last = s => BY[REAL[s]] || once('last' + s, () => everyPack().filter(p => p.se === s && !p.theme).flatMap(p => p.c).sort((a, b) => b.o - a.o || a.id.localeCompare(b.id))[0]);
  // The way to the next reward never gets shorter: 1, 2, 3, 5, 7 ... 150, 200, 250.
  const AT = [1, 2, 3, 5, 7, 10, 13, 16, 20, 25, 30, 35, 40, 50, 60, 75, 100, 125, 150, 200, 250];
  const ladder = (s = se()) => once('lad' + s, () => {
    const P = packs(s), pk = i => ({ pk: P[modn(i + s, P.length)].id });
    const small = pickBy(s * 101 + 7, [{ mt: 1500 }, { tok: 8 }, { pick: 1 }, { item: boost(1, s) }, { mt: 2500 }, { pack: 1 }, { item: badge(1, s) }, { tok: 12 }], 8);
    const mid = pickBy(s * 211 + 3, [{ item: badge(2, s + 9) }, { pack: 2 }, { spin: 1, mt: 3000 }, { tok: 25 }, { item: boost(3, s + 4) }, { pick: 3 }, { ball: 'amethyst' }], 7);
    const [m1, m2, m3, m4, m5, m6, m7] = mid, big = pickBy(s * 307 + 11, [{ mt: 25000, tok: 40 }, { pack: 3, pick: 4 }, { ball: 'diamond', dt: 1 }], 3);
    return AT.map((n, i) => [n, [...small, m1, pk(0), m2, m3, m4, { ...pk(1), tok: 20 }, m5, { ...pk(2), ...big[0] }, { ...pk(3), item: badge(3, s) }, { ...m6, ...big[1] }, { ball: 'pink', ...m7 }, { pack: 3, tok: 100, ...big[2] }, { c: last(s), item: badge(4, s), tok: 150 }][i]]);
  });
  const note = () => (c => `${c.n} waits at 250 wins.${REAL[se()] ? ' That was the prize of the original ladder.' : ''}`)(last(se()));

  // Clutch Time: the five stops of a tier change every season, the top prize brings a Takeover captain.
  const CT = [
    [{ pick: 1 }, { pack: 1 }, { pick: 1 }, { pack: 2, tok: 15 }, { pick: 2 }],
    [{ tok: 8 }, { item: 2 }, { mt: 3000 }, { promo: 1 }, { pick: 2 }],
    [{ mt: 1500 }, { pick: 1 }, { tok: 15 }, { pack: 2 }, { boost: 3 }],
    [{ boost: 1 }, { pack: 1 }, { dt: 1 }, { tok: 20, pick: 1 }, { item: 3 }]];
  const name = (r, n) => { if (typeof r.item === 'number') return { item: badge(r.item, n) }; if (r.boost) return { item: boost(r.boost, n) }; return r; };
  const ct = () => [2, 3, 5, 6, 8].map((n, i) => [n, name(CT[modn(MON(), 4)][i], MON() * 5 + i)]).concat([[10, ctTop(ctTier())]]);
  // Limited: six rings a season, the option pack stays the last one.
  const RINGS = [[{ tok: 15 }, { promo: 1 }, { ball: 'diamond' }, { tok: 100 }, { mt: 25000 }], [{ mt: 6000 }, { item: 3 }, { promo: 1, pick: 2 }, { ball: 'pink' }, { tok: 120 }], [{ pick: 2 }, { pack: 2 }, { dt: 1, tok: 40 }, { promo: 2 }, { ball: 'pink', mt: 10000 }]];
  const rings = () => RINGS[modn(limWk().s, 3)].map((r, i) => ({ ...name(r, limWk().s * 7 + i), ...(i === 2 ? { hof: 1 } : {}) })).concat([{ opt: 1, pack: 3 }]);
  // Unlimited: the table in limited.js in one season, these in the next ones. The two reward players stay where they are.
  const UNL = [0, [0, { tok: 12 }, { item: 2 }, { mt: 6000, pick: 1 }, { pack: 2 }, { promo: 1, tok: 10 }, { ball: 'diamond' }, { dt: 1, tok: 50 }, 0, { promo: 1, tok: 20 }, { mt: 15000 }, { ball: 'pink' }, { pack: 3, pick: 4 }], [0, { pick: 1, mt: 1500 }, { tok: 15 }, { promo: 1 }, { boost: 3 }, { pack: 2, tok: 10 }, { mt: 12000 }, { ball: 'pink' }, 0, { pack: 3 }, { tok: 60 }, { promo: 2 }, { ball: 'opal' }]];
  const unl = i => { const L = UNL[modn(MON(), 3)], r = L && L[i]; const h = { 6: 1, 11: 3 }[i], z = r ? name(r, MON() * 11 + i) : UT[i][4]; return h && z ? { ...z, hof: h } : z; };   // 75 wins one badge, 200 wins three
  // Draft, by season.
  const DR = [[{ tok: 5 }, { item: 3 }, { pack: 1 }, { pack: 2, tok: 10 }, { promo: 1 }, { pack: 3, pick: 3 }, { take: 1, pack: 3, tok: 80 }], [{ mt: 1500 }, { pack: 1 }, { boost: 3 }, { promo: 1 }, { tok: 30, pick: 2 }, { ball: 'diamond', pack: 2 }, { take: 1, promo: 2, tok: 60 }], [{ pick: 1 }, { tok: 12 }, { promo: 1 }, { item: 3 }, { pack: 2, mt: 4000 }, { promo: 1, tok: 40 }, { take: 1, ball: 'pink', dt: 1 }]];
  const draft = () => [1, 2, 3, 5, 7, 9, 12].map((n, i) => [n, name(DR[modn(MON(), 3)][i], weekNo() * 7 + i)]);
  // The ball drop: the pockets and the cup change every day, the wheels every Monday, the layout and the biggest wheel with the season.
  // The pocket few balls reach gets the best prize. On Saturday and Sunday the second one is as good.
  const POOL = [
    [[{ pack: 1 }, { tok: 15 }, { mt: 5000 }, { b: 1 }, { pick: 2 }, { spin: 1, tok: 5 }], [{ mt: 2500 }, { tok: 7 }, { pick: 1 }, { boost: 1 }], [{ mt: 1500 }, { tok: 4 }], [{ mt: 1000 }, { tok: 3 }]],
    [[{ pack: 2, tok: 5 }, { promo: 1 }, { b: 2 }, { tok: 25 }, { mt: 9000 }, { ball: 'amethyst' }], [{ pack: 1 }, { tok: 12 }, { mt: 4500 }, { pick: 2 }, { dt: 1 }], [{ mt: 2500 }, { tok: 6 }, { spin: 1 }], [{ mt: 1500 }, { tok: 4 }]],
    [[{ ball: 'diamond' }, { pack: 3 }, { b: 3 }, { tok: 45 }, { promo: 1, tok: 15 }, { mt: 15000 }], [{ pack: 2 }, { mt: 7000 }, { tok: 20 }, { dt: 1 }, { pick: 3 }], [{ mt: 4000 }, { tok: 12 }, { pack: 1 }, { spin: 1 }], [{ mt: 2500 }, { tok: 8 }, { pick: 1 }]]];
  const CUP = [[], [{ tok: 5 }, { mt: 2000 }, { pick: 1 }], [{ tok: 10 }, { mt: 4000 }, { spin: 1 }]];
  const SMALL = [[], [{ pack: 2 }, { tok: 30 }, { promo: 1 }, { b: 3 }, { mt: 12000 }], [{ ball: 'diamond' }, { pack: 3 }, { b: 3 }, { tok: 50 }, { promo: 2 }]];
  const LARGE = [[{ pack: 2 }, { promo: 1 }, { tok: 30 }, { ball: 'amethyst' }, { b: 2 }], [{ ball: 'diamond' }, { pack: 3 }, { b: 4 }, { promo: 2 }], [{ ball: 'opal' }, { promo: 2, tok: 60 }, { ball: 'pink', tok: 30 }, { b: 4, tok: 40 }]];
  const layout = () => modn(se() - 1, 3);
  const pach = (t, day = dayNo(), week = wk(), mon = MON()) => {
    const v = layout(), B = Pach.build(t, v), O = Pach.ODDS[t][v], dw = nowD().getDay(), we = !(dw % 6), one = (n, L) => (r => { const { b, ...x } = name(r, n); return b ? { ...x, item: badge(b, n) } : x; })(pickBy(n * 13 + 5, L, 1)[0]);
    const rank = [0, 1, 2, 3].sort((a, b) => O[a] - O[b]), p = [], D = day * 12 + t * 4; rank.forEach((k, i) => { p[k] = one(D + i, POOL[t][we && i === 1 ? 0 : i]); }); if (JSON.stringify(p[rank[0]]) === JSON.stringify(p[rank[1]])) p[rank[1]] = one(D + 1, POOL[t][1]);
    const big = B.wheels.filter(q => q.k === 'a').length; let a = 0; return { v, we, odds: O, best: rank[0], p, cup: B.cups.length ? one(D + 9, CUP[t]) : null, w: B.wheels.map((q, i) => q.k === 'b' ? one(week * 9 + t * 3 + i, SMALL[t]) : t === 2 && (big > 1 ? !a++ : week % 2) ? { take: 1 } : one(t === 0 ? week * 7 : mon * 5 + t, LARGE[t])) };
  };
  const boards = () => [0, 1, 2].map(t => pach(t));
  // The wheel: same chances, other prizes every week. The badge and the boost change daily, the captain weekly.
  const wheel = () => { const w = wk(); return [[2, { take: 1 }], [16, { mt: 1000 }], [9, { tok: 5 }], [6, { item: 'boost' }], [12, { mt: 2000 }], [6, cyc(w, { pick: 1 }, { dt: 1 })], [5, cyc(w, { pack: 1 }, { promo: 1 }, { pack: 2 })], [15, { mt: 1500 }], [8, { tok: 10 }], [7, { item: 'badge' }], [10, { mt: 3000 }], [4, cyc(w, { tok: 25 }, { mt: 10000 }, { pick: 3 })]]; };
  const weekend = () => cyc(wk(), [{ pack: 1 }, { pack: 2 }, { pack: 3, tok: 60 }], [{ tok: 20 }, { promo: 1 }, { ball: 'diamond', pick: 4 }], [{ item: badge(2, wk()) }, { pack: 2, tok: 10 }, { promo: 2, tok: 50 }]);
  const flash = n => cyc(n, { mt: 3000, tok: 15, pick: 1 }, { pack: 1, tok: 10 }, { mt: 2000, spin: 1 }, { tok: 12, dt: 1 });
  return { se, sn, wk, ladder, last, note, ct, rings, unl, draft, boards, pach, layout, wheel, weekend, flash, badge, boost, packs, AT };
})();
