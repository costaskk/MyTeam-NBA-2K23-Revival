// node tools/pachinko.js [balls]   drops many balls on every ball drop board (app/board.js) and prints the chances written there:
// four pockets and the cup, out of 100 balls. Also how often each wheel is lit and how long a ball takes. One process per board.
const { fork } = require('child_process'), P = require('../app/board.js'), N = +process.argv[2] || 6000;
if (process.argv[3]) {
  const [s, v] = process.argv[3].split('/').map(Number), b = P.build(s, v), p = [0, 0, 0, 0], w = b.wheels.map(() => 0); let cup = 0, T = 0, mx = 0;
  for (let i = 0; i < N; i++) { const r = P.drop(b, 40 + Math.random() * 304); p[r.pocket]++; T += r.T; mx = Math.max(mx, r.T); if (r.ev.some(e => e.k === 'cup')) cup++; const lit = b.wheels.map(q => Array(q.n).fill(0)); P.lamps(b, r, lit).forEach(l => w[l.i]++); }
  process.send({ s, v, o: p.concat(cup).map(x => +(x / N * 100).toFixed(1)), w: w.map((x, i) => b.wheels[i].k + (x / N).toFixed(2)), T: (T / N).toFixed(1), mx: mx.toFixed(1), pegs: b.pegs.length });
} else {
  const out = [[], [], []]; let left = 9; for (let s = 0; s < 3; s++) for (let v = 0; v < 3; v++) fork(__filename, [N, `${s}/${v}`]).on('message', m => { out[m.s][m.v] = m.o; console.log(`board ${m.s + 1}, layout ${m.v + 1}: ${m.o.join(' ')}   lamps a ball ${m.w.join(' ')}   seconds ${m.T}, at most ${m.mx}`); if (!--left) console.log('const ODDS = ' + JSON.stringify(out) + ';'); });
}
