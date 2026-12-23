'use strict';
// Pictures of the installed NBA 2K23, read through the launcher when a page needs them: card backgrounds, pack boxes, shoes.
// They stay in this window's memory. Where the game or a picture is missing, the drawing that was there before stays.
// Markup: <img data-2k="gooeymyteam/image_myteam_box_wrap_default" alt=""> or <img data-shoe="1208-default">.
const GamePics = (() => {
  const u32 = (b, o) => (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0;
  function info(d) {
    if (d.length < 148 || u32(d, 0) !== 0x20534444) return null; const h = u32(d, 12), w = u32(d, 16), cc = String.fromCharCode(d[84], d[85], d[86], d[87]); let kind = cc === 'DXT1' ? 'bc1' : cc === 'DXT5' ? 'bc3' : '', head = 128;
    if (cc === 'DX10') { const f = u32(d, 128); head = 148; kind = f >= 70 && f <= 72 ? 'bc1' : f >= 76 && f <= 78 ? 'bc3' : f >= 79 && f <= 81 ? 'bc4' : f >= 97 && f <= 99 ? 'bc7' : f >= 27 && f <= 29 ? 'rgba' : f === 87 || f === 91 ? 'bgra' : f === 61 ? 'r8' : ''; }
    return kind && w && h && w <= 4096 && h <= 4096 ? { w, h, kind, head } : null;
  }
  const bpb = { bc1: 8, bc3: 16, bc4: 8, bc7: 16 }, size = (k, w, h) => k === 'rgba' || k === 'bgra' ? w * h * 4 : k === 'r8' ? w * h : (w + 3 >> 2) * (h + 3 >> 2) * bpb[k];
  function ramp(b, o, v) { v[0] = b[o]; v[1] = b[o + 1]; for (let i = 2; i < 8; i++) v[i] = v[0] > v[1] ? ((8 - i) * v[0] + (i - 1) * v[1]) / 7 : i < 6 ? ((6 - i) * v[0] + (i - 1) * v[1]) / 5 : i === 6 ? 0 : 255; }
  const at3 = (b, o, i) => { const p = i * 3, q = o + 2 + (p >> 3); return ((b[q] | (b[q + 1] || 0) << 8) >> (p & 7)) & 7; };
  function block(b, from, w, h, kind) {
    const px = new Uint8ClampedArray(w * h * 4), W = w + 3 >> 2, H = h + 3 >> 2, n = bpb[kind], C = new Float32Array(16), A = new Float32Array(8);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let o = from + (y * W + x) * n; const alpha = kind !== 'bc1'; if (alpha) ramp(b, o, A); const a0 = o; if (kind === 'bc3') o += 8;
      if (kind !== 'bc4') { const p = b[o] | b[o + 1] << 8, q = b[o + 2] | b[o + 3] << 8; [p, q].forEach((v, i) => { C[i * 4] = (v >> 11) * 255 / 31; C[i * 4 + 1] = (v >> 5 & 63) * 255 / 63; C[i * 4 + 2] = (v & 31) * 255 / 31; C[i * 4 + 3] = 255; }); const four = p > q || kind === 'bc3'; for (let k = 0; k < 3; k++) { C[8 + k] = four ? (2 * C[k] + C[4 + k]) / 3 : (C[k] + C[4 + k]) / 2; C[12 + k] = four ? (C[k] + 2 * C[4 + k]) / 3 : 0; } C[11] = 255; C[15] = four ? 255 : 0; }
      for (let i = 0; i < 16; i++) { const X = x * 4 + (i & 3), Y = y * 4 + (i >> 2); if (X >= w || Y >= h) continue; const t = (Y * w + X) * 4; if (kind === 'bc4') { const v = A[at3(b, a0, i)]; px[t] = px[t + 1] = px[t + 2] = 255; px[t + 3] = v; continue; } const c = (b[o + 4 + (i >> 2)] >> (i & 3) * 2 & 3) * 4; for (let k = 0; k < 4; k++) px[t + k] = C[c + k]; if (alpha) px[t + 3] = A[at3(b, a0, i)]; }
    } return px;
  }
  // To a canvas, starting with the first step that is not larger than needed.
  function canvas(d, want = 1024) {
    const f = info(d); if (!f) return null; let { w, h, head, kind } = f; while (Math.max(w, h) > want && w > 4 && h > 4 && head + size(kind, w, h) + size(kind, w >> 1, h >> 1) <= d.length) { head += size(kind, w, h); w >>= 1; h >>= 1; } if (head + size(kind, w, h) > d.length) return null;
    let px; if (kind === 'bc7') px = BadgeView.decode(d, head, w, h); else if (kind === 'rgba' || kind === 'bgra') { px = new Uint8ClampedArray(d.slice(head, head + w * h * 4)); if (kind === 'bgra') for (let i = 0; i < px.length; i += 4) { const t = px[i]; px[i] = px[i + 2]; px[i + 2] = t; } } else if (kind === 'r8') { px = new Uint8ClampedArray(w * h * 4).fill(255); for (let i = 0; i < w * h; i++) px[i * 4 + 3] = d[head + i]; } else px = block(d, head, w, h, kind);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(px, w, h), 0, 0); return c;
  }
  const crc = s => { let c = ~0; for (const ch of s) { c ^= ch.charCodeAt(0); for (let i = 0; i < 8; i++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return (~c) >>> 0; };
  const shoeCode = (m, col) => crc(`shoe_${m}_${col}`);
  // One at a time, so a page full of cards never keeps the launcher from anything else.
  const kept = new Map(); let line = Promise.resolve(), quiet = 0;
  function url(key) {
    if (kept.has(key)) return kept.get(key); const p = line.then(async () => {
      if (Date.now() < quiet) return null; let b; const m = /^shoe:(\d{4})-(\w+)$/.exec(key);
      try { b = await api(m ? `shoepic?c=${shoeCode(m[1], m[2]).toString(16).padStart(8, '0')}&m=${m[1]}` : `gameart?f=${key.split('/')[0]}&n=${key.split('/')[1]}`, undefined, true); } catch (e) { if (/not found/i.test(e.message)) quiet = Date.now() + 6e5; return null; }
      const c = b && b.length > 200 && canvas(b); if (!c) return null; return new Promise(ok => c.toBlob(x => ok(x ? URL.createObjectURL(x) : null)));
    }); line = p.catch(() => { }); kept.set(key, p); return p;
  }
  async function fill(e) { const key = e.dataset.shoe ? 'shoe:' + e.dataset.shoe : e.dataset['2k']; const u = await url(key); if (!u || !e.isConnected) return; e.src = u; e.closest('[data-pics]')?.classList.add('real'); e.classList.add('in'); }
  const look = n => { if (n.nodeType !== 1) return; const L = n.matches('img[data-2k],img[data-shoe]') ? [n] : n.querySelectorAll('img[data-2k],img[data-shoe]'); for (const e of L) if (!e.dataset.asked) { e.dataset.asked = 1; seen.observe(e); } };
  const seen = new IntersectionObserver(L => { for (const x of L) if (x.isIntersecting) { seen.unobserve(x.target); fill(x.target).catch(() => { }); } }, { rootMargin: '300px' });
  new MutationObserver(L => { for (const m of L) for (const n of m.addedNodes) look(n); }).observe(document.body, { childList: true, subtree: true });
  return { url, canvas, info, shoeCode };
})();
