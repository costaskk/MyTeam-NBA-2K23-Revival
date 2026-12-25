// Possession-by-possession game simulation from real 2K attributes.
(function (g) {
  const A = { lay: 0, fade: 1, hook: 2, close: 5, mid: 6, three: 7, ft: 8, hdl: 9, piq: 10, pass: 11, orb: 12, drb: 13, intd: 14, perd: 15, lat: 16, help: 21, blk: 18, stl: 19, sdunk: 22, ddunk: 23, spd: 24, str: 28, sta: 29 };
  const v = (c, k) => c.a[A[k]], avg = (...x) => x.reduce((a, b) => a + b, 0) / x.length;
  const pick = (w, r) => { let t = w.reduce((a, b) => a + b, 0) * r(); for (let i = 0; i < w.length; i++) { t -= w[i]; if (t <= 0) return i; } return w.length - 1; };
  const inside = c => Math.max(v(c, 'lay'), v(c, 'close'), v(c, 'ddunk'), v(c, 'sdunk'));
  const TACTICS = { balanced: { n: 'Balanced', three: 1, in: 1, d: 0, pace: 1 }, bombs: { n: 'Let it fly', three: 1.7, in: .75, d: -.005, pace: 1.06 }, paint: { n: 'Attack the rim', three: .6, in: 1.45, d: 0, pace: .98 }, lock: { n: 'Lock down', three: .95, in: .95, d: .022, pace: .92 } };
  function Game(home, away, o) {
    o = o || {}; const size = o.size || 5, r = o.rng || Math.random;
    const mk = (t, s) => ({ name: t.name, cards: t.cards.slice(0, size === 3 ? 3 : 10), pts: 0, s, tactic: 'balanced', q: [], box: {} });
    const T = [mk(home, 0), mk(away, 1)]; T.forEach(t => t.cards.forEach(c => t.box[c.id] = { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0 }));
    let ball = r() < .5 ? 0 : 1, poss = 0; const log = [];
    const both = L => L.map(c => c.mate && L.some(x => x.id === c.mate) ? c.duo : c);   // a dynamic duo is boosted only while both are on the court
    const five = t => both(pickFive(t)), pickFive = t => { if (size === 3 || t.cards.length <= 5) return t.cards; const on = t.cards.slice(0, 5); for (let i = 0; i < 5; i++) if (t.cards[5 + i] && r() < .28) on[i] = t.cards[5 + i]; return on; };
    const say = (s, tm, big) => log.push({ s, t: tm, score: [T[0].pts, T[1].pts], big });
    function possession() {
      const off = T[ball], def = T[1 - ball], O = five(off), D = five(def).slice().sort((a, b) => a.p - b.p), k = TACTICS[off.tactic], dk = TACTICS[def.tactic]; poss++;
      for (let chance = 0; chance < 4; chance++) {
        const i = pick(O.map(c => Math.pow(Math.max(v(c, 'three'), v(c, 'mid'), inside(c)) * .6 + v(c, 'hdl') * .4, 3.6)), r), c = O[i], d = D[O.slice().sort((a, b) => a.p - b.p).indexOf(c)] || D[0], b = off.box[c.id];
        if (chance === 0 && r() < .125 + (v(d, 'stl') - v(c, 'hdl')) * .0011) {
          b.to = (b.to || 0) + 1;
          if (r() < .55) { def.box[d.id].stl++; say(`${d.n} picks ${c.n}'s pocket`, 1 - ball); } return;
        }
        const w = [Math.pow(inside(c) / 80, 6) * 1.15 * k.in, Math.pow(v(c, 'mid') / 80, 6) * .5, Math.pow(v(c, 'three') / 80, 7) * 1.7 * k.three], z = pick(w, r);
        const help = avg(...D.map(x => v(x, 'intd'))), spacing = (avg(...O.map(x => v(x, 'three'))) - 75) * .0012, feed = O.filter(x => x !== c).sort((a, q) => v(q, 'pass') - v(a, 'pass'))[0];
        let p = z === 0 ? .475 + (inside(c) - (v(d, 'intd') * .5 + help * .5)) * .0042 : z === 1 ? .40 + (v(c, 'mid') - v(d, 'perd')) * .0034 : .338 + (v(c, 'three') - v(d, 'perd')) * .0031;
        p += spacing + (v(feed, 'pass') - 80) * .0009 - dk.d + (off.s === 0 ? .004 : 0) + (off.edge || 0); p = Math.max(.12, Math.min(.82, p));
        const deep = o.four && z === 2 && r() < .22 + (v(c, 'three') - 80) * .012; if (deep) p = Math.max(.1, p - .065); const val = o.ones ? (z === 2 ? 2 : 1) : deep ? 4 : z === 2 ? 3 : 2; b.fga++; if (z === 2) b.tpa++; if (deep) b.fpa = (b.fpa || 0) + 1;
        if (r() < p) {
          b.fgm++; b.pts += val; off.pts += val; if (z === 2) b.tpm++; if (deep) b.fpm = (b.fpm || 0) + 1;
          let tail = ''; if (r() < .58) { const m = O.filter(x => x !== c), a = m[pick(m.map(x => Math.pow(v(x, 'pass'), 6)), r)]; off.box[a.id].ast++; tail = ` off the feed from ${a.n}`; }
          const how = deep ? 'buries a four from way out' : z === 2 ? (o.ones ? 'hits from deep for two' : 'drills a three') : z === 1 ? 'hits the mid-range jumper' : v(c, 'ddunk') > 84 && r() < .5 ? 'throws it down' : 'finishes inside'; say(`${c.n} ${how}${tail}`, ball, z === 2 || how[0] === 't'); return;
        }
        if (!o.ones && r() < .085) { let m = 0; for (let f = 0; f < 2; f++) if (r() < v(c, 'ft') / 105) m++; b.fga--; if (z === 2) b.tpa--; b.pts += m; off.pts += m; say(`${c.n} draws the foul and makes ${m} of 2`, ball); return; }
        if (z === 0) { const bb = D.slice().sort((x, y) => v(y, 'blk') - v(x, 'blk'))[0]; if (r() < Math.max(.02, (v(bb, 'blk') - 45) * .0032)) { def.box[bb.id].blk++; say(`${bb.n} swats ${c.n}`, 1 - ball, true); } }
        const oi = pick(O.map(x => Math.pow(v(x, 'orb') / 80, 4)), r), di = pick(D.map(x => Math.pow(v(x, 'drb') / 80, 4)), r);
        if (r() < .24 + (v(O[oi], 'orb') - v(D[di], 'drb')) * .0022) { off.box[O[oi].id].reb++; say(`${O[oi].n} keeps it alive on the glass`, ball); continue; }
        def.box[D[di].id].reb++; return;
      }
    }
    const step = () => { possession(); ball = 1 - ball; };
    return { teams: T, log, step, get poss() { return poss; }, endPeriod() { T.forEach(t => t.q.push(t.pts - t.q.reduce((a, b) => a + b, 0))); } };
  }
  g.Sim = { Game, TACTICS };
})(typeof window === 'undefined' ? module.exports : window);
