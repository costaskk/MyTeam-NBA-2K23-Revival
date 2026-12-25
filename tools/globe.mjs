// node tools/globe.mjs <land-110m.json of the npm package world-atlas> > app/globe-mesh.js
// The low-poly globe of the Exhibitions page: an icosphere whose corners near a coast are moved onto it. Land: Natural Earth, public domain.
// Needs the npm packages d3-geo and topojson-client next to where it runs.
import { readFileSync } from 'fs'; import { createRequire } from 'module'; import path from 'path';
const req = createRequire(path.resolve('x.js')), { geoContains, geoDistance } = await import(req.resolve('d3-geo')), { feature } = req('topojson-client');
const topo = JSON.parse(readFileSync(process.argv[2])), land = feature(topo, topo.objects.land), t = (1 + Math.sqrt(5)) / 2, norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm);
let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
for (let k = 0; k < +(process.argv[3] || 4); k++) { const M = {}, mid = (a, b) => { const i = a < b ? a + '_' + b : b + '_' + a; return M[i] ??= V.push(norm(V[a].map((x, j) => x + V[b][j]))) - 1; }; F = F.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; }); }
const ll = v => [Math.atan2(v[0], v[2]) * 180 / Math.PI, Math.asin(v[1]) * 180 / Math.PI], isl = v => geoContains(land, ll(v)), memo = V.map(isl);
// Every edge over a coast: the nearer corner goes onto the coast, once.
const E = new Map(); F.forEach(f => f.forEach((a, i) => { const b = f[(i + 1) % 3]; E.set(Math.min(a, b) + '_' + Math.max(a, b), [a, b]); }));
const to = {}; for (const [a, b] of E.values()) if (memo[a] !== memo[b]) { let lo = 0, hi = 1; const at = q => norm(V[a].map((x, j) => x + (V[b][j] - x) * q)); for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; isl(at(m)) === memo[a] ? lo = m : hi = m; } const q = (lo + hi) / 2, n = q < .5 ? a : b, d = Math.min(q, 1 - q); if (d < .46 && (!to[n] || to[n].d > d)) to[n] = { d, p: at(q) }; }
for (const n in to) V[n] = to[n].p;
const mask = F.map(f => { const P = f.map(i => V[i]), c = norm([0, 1, 2].map(j => P[0][j] + P[1][j] + P[2][j])), s = [c, ...P.map(p => norm(p.map((x, j) => x * .45 + c[j] * .55)))]; return s.filter(isl).length >= 2 ? 1 : 0; });
const q = x => Math.round((x + 1) * 2047.5), B = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', two = n => B[n >> 6] + B[n & 63];
const bits = []; for (let i = 0; i < mask.length; i += 6) bits.push(B[mask.slice(i, i + 6).reduce((a, b, k) => a | b << k, 0)]);
console.log(`'use strict';\n// Made by tools/globe.mjs. Corners, triangles and land of the low-poly globe. Coasts: Natural Earth, public domain.\nconst GLOBE = { v: '${V.map(v => v.map(x => two(q(x))).join('')).join('')}', f: '${F.map(f => f.map(two).join('')).join('')}', l: '${bits.join('')}' };`);
