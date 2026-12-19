'use strict';
// Puts another of the game's own balls into the slot of the official NBA ball. Every ball file carries its own pictures and shape,
// so the whole file is rebuilt at exactly the size of the slot. The slot's original is backed up by launcher.ps1 first.
const Ball = (() => {
  const u16 = (b, o) => b[o] | b[o + 1] << 8, u32 = (b, o) => (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0;
  const w = (b, o, v, n) => { for (let i = 0; i < n; i++) b[o + i] = v >>> 8 * i & 255; };
  const CT = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xEDB88320 : c >>> 1; CT[i] = c; }
  const crc = d => { let c = ~0; for (let i = 0; i < d.length; i++) c = CT[(c ^ d[i]) & 255] ^ c >>> 8; return ~c >>> 0; };
  function unzip(b, pako) {
    let e = b.length - 22; while (e >= 0 && u32(b, e) !== 0x06054b50) e--; if (e < 0) throw new Error('Not a ball file.');
    let n = u16(b, e + 10), p = u32(b, e + 16); const r = [];
    while (n--) { const cs = u32(b, p + 20), nl = u16(b, p + 28), lo = u32(b, p + 42), o = lo + 30 + u16(b, lo + 26) + u16(b, lo + 28), z = b.subarray(o, o + cs), d = u16(b, p + 10) ? pako.inflateRaw(z) : z.slice(); if (crc(d) !== u32(b, p + 16)) throw new Error('A ball file is damaged.'); r.push({ name: b.slice(p + 46, p + 46 + nl), d }); p += 46 + nl + u16(b, p + 30) + u16(b, p + 32); }
    return r;
  }
  const str = a => String.fromCharCode(...a), raw = (d, pako) => pako.deflateRaw(d, { level: 9, memLevel: 9 });
  // A deflate stream of exactly `size` bytes: compressed head, plain tail in one fixed block, empty fixed blocks to land on the byte.
  function fit(d, size, pako) {
    const N = d.length, C = new Float64Array(N + 1); for (let i = 0; i < N; i++) C[i + 1] = C[i] + (d[i] < 144 ? 8 : 9);
    const head = cut => { const f = new pako.Deflate({ level: 9, raw: true, chunkSize: 1 << 20 }); if (cut) f.push(d.subarray(0, cut), 5); return { c: f.chunks, s: f.strm.state, len: f.chunks.reduce((a, x) => a + x.length, 0) }; }, bits = h => h.len * 8 + h.s.bi_valid;
    let lo = 0, hi = N, best; while (lo < hi) { const m = lo + hi >> 1, h = head(m); if (bits(h) + 10 + C[N] - C[m] <= size * 8) hi = m; else lo = m + 1; }
    for (let cut = hi; cut <= N && !best; cut += Math.max(1, N >> 12)) { const h = head(cut), room = size * 8 - bits(h) - (C[N] - C[cut]), x = Math.floor(room / 10); if (x >= 1 && room - x * 10 <= 7) best = { h, cut, x }; }
    if (!best) throw new Error('This ball does not fit.'); const out = new Uint8Array(size); let p = 0; for (const c of best.h.c) { out.set(c, p); p += c.length; } p *= 8;
    const bit = v => { if (v) out[p >> 3] |= 1 << (p & 7); p++; }, lsb = (v, n) => { for (let i = 0; i < n; i++) bit(v >> i & 1); }, msb = (v, n) => { for (let i = n - 1; i >= 0; i--) bit(v >> i & 1); };
    lsb(best.h.s.bi_buf, best.h.s.bi_valid); for (let i = 1; i < best.x; i++) { lsb(2, 3); msb(0, 7); } lsb(3, 3); for (let i = best.cut; i < N; i++) d[i] < 144 ? msb(0x30 + d[i], 8) : msb(0x190 + d[i] - 144, 9); msb(0, 7);
    if (Math.ceil(p / 8) !== size) throw new Error('This ball does not fit.'); return out;
  }
  const over = L => 22 + L.reduce((a, e) => a + 76 + 2 * e.name.length, 0), total = L => over(L) + L.reduce((a, e) => a + e.z.length, 0);
  // Six balls are a little larger than the slot: every k-th 4x4 block of the leather grain map then repeats its neighbour. Colours are never touched.
  function thin(L, size, pako) {
    const e = L.filter(x => /normal.*\.dds$/.test(str(x.name))).sort((a, b) => b.d.length - a.d.length)[0]; if (!e) throw new Error('This ball does not fit.');
    const o = e.d, hs = str(o.subarray(84, 88)) === 'DX10' ? 148 : 128, n = Math.floor((o.length - hs) * .75 / 16); thin.k = 0;
    for (let k = 40; k >= 2; k--) { if (total(L) - e.z.length + e.z.length * (1 - .9 / k) > size) continue; const d = o.slice(); for (let i = k; i < n; i += k) d.copyWithin(hs + i * 16, hs + i * 16 - 16, hs + i * 16); e.d = d; e.z = raw(d, pako); thin.k = k; if (total(L) <= size) return; }
    throw new Error('This ball does not fit.');
  }
  function build(src, size, pako) {
    const L = unzip(src, pako); L.forEach(e => e.z = raw(e.d, pako)); if (total(L) > size - 40) thin(L, size - 40, pako);
    let need = size - total(L); const cost = d => { let c = 0; for (let i = 0; i < d.length; i++) c += d[i] < 144 ? 8 : 9; return Math.ceil(c / 8) + 2; };
    const big = L.slice().sort((a, b) => b.d.length - a.d.length);
    for (let i = 0; i < big.length && need; i++) { const e = big[i], room = Math.max(0, cost(e.d) - e.z.length), t = need <= room ? need : Math.max(0, room - 64); if (t < 12 && t !== need) continue; try { e.z = fit(e.d, e.z.length + t, pako); need -= t; } catch (x) { continue; } }
    if (need) throw new Error('This ball does not fit.');
    const out = new Uint8Array(size); let o = 0; const cd = [];
    for (const e of L) { const c = crc(e.d); e.o = o; w(out, o, 0x04034b50, 4); w(out, o + 4, 20, 2); w(out, o + 8, 8, 2); w(out, o + 10, 0x8800, 2); w(out, o + 12, 0x4421, 2); w(out, o + 14, c, 4); w(out, o + 18, e.z.length, 4); w(out, o + 22, e.d.length, 4); w(out, o + 26, e.name.length, 2); out.set(e.name, o + 30); out.set(e.z, o + 30 + e.name.length); o += 30 + e.name.length + e.z.length; }
    const start = o; for (const e of L) { w(out, o, 0x02014b50, 4); w(out, o + 4, 0x3f, 2); out.set(out.subarray(e.o + 4, e.o + 30), o + 6); w(out, o + 32, 0, 2); w(out, o + 42, e.o, 4); out.set(e.name, o + 46); o += 46 + e.name.length; }
    w(out, o, 0x06054b50, 4); w(out, o + 8, L.length, 2); w(out, o + 10, L.length, 2); w(out, o + 12, o - start, 4); w(out, o + 16, start, 4); if (o + 22 !== size) throw new Error('This ball does not fit.');
    const back = unzip(out, pako); if (back.length !== L.length || back.some((e, i) => str(e.name) !== str(L[i].name))) throw new Error('The rebuilt ball could not be read back.'); return out;
  }
  return { build, unzip, thin };
})();
if (typeof module !== 'undefined') module.exports = Ball;
