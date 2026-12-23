'use strict';
// Draws a custom team logo into one of the game's own logo files. The file's layout, size, picture format and
// number of steps stay as they are, only the picture changes. launcher.ps1 keeps a copy of the original first.
const LogoTex = (() => {
  const u32 = (b, o) => (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0;
  const name = a => String.fromCharCode(...a);
  // What a DDS file holds: format, size, steps and where the pixels start.
  function info(d) {
    if (d.length < 128 || name(d.subarray(0, 4)) !== 'DDS ') throw new Error('Not a picture file.');
    const h = u32(d, 12), w = u32(d, 16), mips = Math.max(1, u32(d, 28)), cc = name(d.subarray(84, 88)); let kind = '', head = 128;
    if (cc === 'DX10') { const f = u32(d, 128); head = 148; kind = f >= 70 && f <= 72 ? 'bc1' : f >= 76 && f <= 78 ? 'bc3' : f >= 97 && f <= 99 ? 'bc7' : f >= 27 && f <= 29 ? 'rgba' : f === 87 || f === 91 ? 'bgra' : ''; }
    else kind = cc === 'DXT1' ? 'bc1' : cc === 'DXT5' ? 'bc3' : '';
    if (!kind) throw new Error('This logo file uses a picture format the app cannot write.');
    if (!w || !h || w > 4096 || h > 4096) throw new Error('Unexpected logo size.');
    return { w, h, mips, kind, head };
  }
  const level = (kind, w, h) => kind === 'rgba' || kind === 'bgra' ? w * h * 4 : Math.max(1, w + 3 >> 2) * Math.max(1, h + 3 >> 2) * (kind === 'bc1' ? 8 : 16);
  // Half the size, colours weighted by how solid they are, so edges do not turn dark.
  function half(p, w, h) {
    const W = Math.max(1, w >> 1), H = Math.max(1, h >> 1), o = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let r = 0, g = 0, b = 0, a = 0; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const q = (Math.min(h - 1, y * 2 + j) * w + Math.min(w - 1, x * 2 + i)) * 4, t = p[q + 3]; r += p[q] * t; g += p[q + 1] * t; b += p[q + 2] * t; a += t; }
      const q = (y * W + x) * 4; if (a) { o[q] = r / a; o[q + 1] = g / a; o[q + 2] = b / a; } o[q + 3] = a / 4;
    } return o;
  }
  const B = new Uint8Array(64);   // the 16 pixels being worked on
  function grab(p, w, h, bx, by) {
    let r = 0, g = 0, b = 0, n = 0; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const q = (Math.min(h - 1, by * 4 + y) * w + Math.min(w - 1, bx * 4 + x)) * 4, k = (y * 4 + x) * 4; for (let i = 0; i < 4; i++) B[k + i] = p[q + i]; if (B[k + 3]) { r += B[k]; g += B[k + 1]; b += B[k + 2]; n++; } }
    if (n && n < 16) { r = r / n; g = g / n; b = b / n; for (let k = 0; k < 64; k += 4) if (!B[k + 3]) { B[k] = r; B[k + 1] = g; B[k + 2] = b; } } else if (!n) for (let k = 0; k < 64; k += 4) B[k] = B[k + 1] = B[k + 2] = 0;
  }
  // The two colours furthest apart become the ends of the block's colour line.
  function ends(ch) {
    let bi = 0, bj = 0, bd = -1; const same = () => { for (let k = 4; k < 64; k++) if (B[k] !== B[k - 4]) return false; return true; }; if (same()) return [0, 0];
    for (let i = 0; i < 16; i++) for (let j = i + 1; j < 16; j++) { let d = 0; for (let c = 0; c < ch; c++) { const v = B[i * 4 + c] - B[j * 4 + c]; d += v * v; } if (d > bd) { bd = d; bi = i; bj = j; } } return [bi, bj];
  }
  function bc1(o, at) {
    const [i, j] = ends(3), q = k => (B[k * 4] >> 3) << 11 | (B[k * 4 + 1] >> 2) << 5 | B[k * 4 + 2] >> 3; let a = q(i), b = q(j); if (a < b) { const t = a; a = b; b = t; }
    const un = v => [(v >> 11) * 255 / 31, (v >> 5 & 63) * 255 / 63, (v & 31) * 255 / 31], A = un(a), Z = un(b), P = a === b ? [A] : [A, Z, A.map((v, c) => (v * 2 + Z[c]) / 3), A.map((v, c) => (v + Z[c] * 2) / 3)];
    o[at] = a; o[at + 1] = a >> 8; o[at + 2] = b; o[at + 3] = b >> 8; let bits = 0; for (let k = 15; k >= 0; k--) { let m = 0, md = 1e9; for (let e = 0; e < P.length; e++) { const d = (P[e][0] - B[k * 4]) ** 2 + (P[e][1] - B[k * 4 + 1]) ** 2 + (P[e][2] - B[k * 4 + 2]) ** 2; if (d < md) { md = d; m = e; } } bits = bits * 4 + m; }
    for (let k = 0; k < 4; k++) o[at + 4 + k] = Math.floor(bits / 2 ** (8 * k)) & 255;
  }
  function alpha(o, at) {
    let a = 0, z = 255; for (let k = 3; k < 64; k += 4) { a = Math.max(a, B[k]); z = Math.min(z, B[k]); } o[at] = a; o[at + 1] = z; if (a === z) { for (let i = 2; i < 8; i++) o[at + i] = 0; return; }
    const P = [a, z]; for (let i = 1; i < 7; i++) P.push(((7 - i) * a + i * z) / 7); let bit = (at + 2) * 8; for (let i = 2; i < 8; i++) o[at + i] = 0;
    for (let k = 0; k < 16; k++) { let m = 0, md = 1e9; P.forEach((v, e) => { const d = Math.abs(v - B[k * 4 + 3]); if (d < md) { md = d; m = e; } }); for (let i = 0; i < 3; i++, bit++) if (m >> i & 1) o[bit >> 3] |= 1 << (bit & 7); }
  }
  const W4 = [0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64];
  // BC7, mode 6: one line of colour and transparency per block, sixteen steps. Exact for flat areas, smooth on edges.
  function bc7(o, at) {
    const [i, j] = ends(4), E = [i, j].map(k => { let best, bd = 1e9; for (let p = 0; p < 2; p++) { const q = [0, 1, 2, 3].map(c => Math.max(0, Math.min(127, Math.round((B[k * 4 + c] - p) / 2)))), d = q.reduce((s, v, c) => s + (v * 2 + p - B[k * 4 + c]) ** 2, 0); if (d < bd) { bd = d; best = { q, p }; } } return best; });
    const full = E.map(e => e.q.map(v => v * 2 + e.p)), D = full[1].map((v, c) => v - full[0][c]), len = D.reduce((s, v) => s + v * v, 0), ix = [];
    for (let k = 0; k < 16; k++) { let t = 0; if (len) for (let c = 0; c < 4; c++) t += (B[k * 4 + c] - full[0][c]) * D[c]; t = len ? Math.max(0, Math.min(64, t / len * 64)) : 0; let m = 0; for (let e = 1; e < 16; e++) if (Math.abs(W4[e] - t) < Math.abs(W4[m] - t)) m = e; ix.push(m); }
    if (ix[0] > 7) { E.reverse(); for (let k = 0; k < 16; k++) ix[k] = 15 - ix[k]; }
    for (let k = 0; k < 16; k++) o[at + k] = 0; let bit = at * 8; const put = (v, n) => { for (let k = 0; k < n; k++, bit++) if (v >> k & 1) o[bit >> 3] |= 1 << (bit & 7); };
    put(64, 7); for (let c = 0; c < 4; c++) { put(E[0].q[c], 7); put(E[1].q[c], 7); } put(E[0].p, 1); put(E[1].p, 1); put(ix[0], 3); for (let k = 1; k < 16; k++) put(ix[k], 4);
  }
  // rgba: a square picture as wide as the file's own. Returns the DDS with the same header.
  function paint(dds, rgba) {
    const f = info(dds), out = new Uint8Array(dds.length); out.set(dds.subarray(0, f.head)); let p = rgba, w = f.w, h = f.h, at = f.head;
    if (rgba.length !== w * h * 4) throw new Error('Unexpected logo picture size.');
    for (let m = 0; m < f.mips; m++) {
      const n = level(f.kind, w, h); if (at + n > dds.length) throw new Error('Unexpected logo file length.');
      if (f.kind === 'rgba' || f.kind === 'bgra') for (let i = 0; i < w * h * 4; i += 4) { const s = f.kind === 'bgra'; out[at + i] = p[i + (s ? 2 : 0)]; out[at + i + 1] = p[i + 1]; out[at + i + 2] = p[i + (s ? 0 : 2)]; out[at + i + 3] = p[i + 3]; }
      else { let o = at; for (let y = 0; y < Math.max(1, h + 3 >> 2); y++) for (let x = 0; x < Math.max(1, w + 3 >> 2); x++) { grab(p, w, h, x, y); if (f.kind === 'bc1') { bc1(out, o); o += 8; } else if (f.kind === 'bc3') { alpha(out, o); bc1(out, o + 8); o += 16; } else { bc7(out, o); o += 16; } } }
      at += n; if (m + 1 < f.mips) { p = half(p, w, h); w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); }
    }
    if (at < dds.length) out.set(dds.subarray(at), at); return out;
  }
  // Fewer colours make a smaller file. Tried only when a picture is too busy for the slot.
  function calm(p, step) { if (step < 2) return p; const o = new Uint8ClampedArray(p.length); for (let i = 0; i < p.length; i += 4) { for (let c = 0; c < 3; c++) o[i + c] = Math.round(p[i + c] / step) * step; o[i + 3] = p[i + 3] < 12 ? 0 : p[i + 3] > 243 ? 255 : p[i + 3]; } return o; }
  // src: the original file. draw(w, h): the logo as RGBA at that size. len: where the original file ends, slot: how much room it has.
  function build(src, draw, len, slot, pako, Ball) {
    const L = Ball.unzip(src, pako), e = L.filter(x => /\.dds$/i.test(name(x.name))).sort((a, b) => b.d.length - a.d.length)[0]; if (!e) throw new Error('This logo file holds no picture.');
    const f = info(e.d), pic = draw(f.w, f.h), rest = 22 + L.reduce((s, x) => s + 76 + 2 * x.name.length + (x === e ? 0 : pako.deflateRaw(x.d, { level: 9 }).length), 0), keep = e.d;
    for (const step of [0, 8, 16, 32, 64]) {
      e.d = paint(keep, calm(pic, step)); if (rest + pako.deflateRaw(e.d, { level: 9 }).length > len - 64) continue;
      return { bytes: Ball.pack(L, len, slot, pako), step, kind: f.kind, w: f.w };
    }
    throw new Error('This picture is too detailed for the game. A flat logo with fewer colours works.');
  }
  return { info, paint, build, half };
})();
if (typeof module !== 'undefined') module.exports = LogoTex;
