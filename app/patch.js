// Writes a lineup into a copy of the game's roster file. Works in the browser and in Node (tests).
(function (g) {
  const S = 9443, NB = 1869 * 8;                       // bits per player record, bit position of record 0
  const F = { last: 0, first: 320, team: 752, face: 792, jersey: 836, pos: 1360, pos2: 1363, weight: 696, badge: 9159, attr: 7883, hands: 8315, vision: 8299 };
  const get = (d, o, n) => { let v = 0; for (let i = 0; i < n; i++) { const b = o + i; v = v * 2 + ((d[b >> 3] >> (7 - (b & 7))) & 1); } return v; };
  const put = (d, o, n, v) => { for (let i = n - 1; i >= 0; i--) { const b = o + i, m = 1 << (7 - (b & 7)); if (v & 1) d[b >> 3] |= m; else d[b >> 3] &= ~m; v = Math.floor(v / 2); } };
  const str = (d, o) => { let s = ''; for (let i = 0; i < 20; i++) { const c = get(d, o + i * 16, 8) | (get(d, o + i * 16 + 8, 8) << 8); if (!c) break; s += String.fromCharCode(c); } return s; };
  const putStr = (d, o, s) => { for (let i = 0; i < 20; i++) { const c = i < 19 && i < s.length ? s.charCodeAt(i) : 0; put(d, o + i * 16, 8, c & 255); put(d, o + i * 16 + 8, 8, c >> 8); } };
  const at = i => NB + i * S;
  const COUNT = 4274;
  // ---- real positions below count from the true start of a record, 8 bits before at(i) ----
  const rec = i => 1868 * 8 + i * S, NONE = 0xffffffff;
  const R = { team: [736, 32], face: [800, 16], voice: [1232, 32], portrait: [1296, 16], portrait2: [1312, 16] };
  const val = (d, i, f) => get(d, rec(i) + R[f][0], R[f][1]);
  // Belongs to the roster spot, not the person: team, record type, active flag, home team, contract.
  const SPOT = [[736, 768], [837, 841], [896, 928], [2707, 2931], [5753, 5755], [5788, 5793], [5934, 5939], [6094, 6096]];
  // Must stay one per record: signature, head, appearance, unique ID, source ID. Only skipped when a person is copied instead of moved.
  const UNIQUE = [[672, 704], [928, 960], [960, 992], [1328, 1344], [5256, 5288]];
  function move(dst, j, src, i, skip) { const a = rec(i), b = rec(j); for (let o = 0; o < S; o++) { if (skip.some(([x, y]) => o >= x && o < y)) continue; const e = a + o, t = b + o, m = 1 << (7 - (t & 7)); if (src[e >> 3] >> (7 - (e & 7)) & 1) dst[t >> 3] |= m; else dst[t >> 3] &= ~m; } }
  // A team's 13 active players in rotation order, from the team table (section 9: 33,325 bits per team, active list at bit 832).
  function slots(d, team) {
    let p = 40; while (u32(d, p + 8) !== 0xe34fad55) p += 60 + u32(d, p + 4);
    const r = []; for (let i = 0; i < 13; i++) { const v = get(d, (p + 60) * 8 + team * 33325 + 832 + i * 32, 32); if (v !== NONE && v < COUNT) r.push(v); } return r;
  }
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), copy = (d, o, B, p, n, skip) => { for (let z = 0; z < n; z++) if (!skip.some(([x, y]) => z >= x && z < y)) put(d, o + z, 1, B[(p + z) >> 3] >> (7 - ((p + z) & 7)) & 1); };
  const key = s => plain(s).toLowerCase().replace(/[^a-z0-9 -]/g, '').replace(/[- ]+/g, ' ').trim();
  const nameOf = (d, i) => (str(d, at(i) + F.first) + ' ' + str(d, at(i) + F.last)).trim();

  const u32 = (z, o) => (z[o] | z[o + 1] << 8 | z[o + 2] << 16 | z[o + 3] << 24) >>> 0;
  const w32 = (z, o, v) => { z[o] = v & 255; z[o + 1] = v >>> 8 & 255; z[o + 2] = v >>> 16 & 255; z[o + 3] = v >>> 24; };
  let T; const crc = d => { if (!T) { T = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xEDB88320 : c >>> 1; T[i] = c; } } let c = ~0; for (let i = 0; i < d.length; i++) c = T[(c ^ d[i]) & 255] ^ c >>> 8; return ~c >>> 0; };

  // The roster is 76 sections: "BNDL", size, type, ..., data length at +32, checksum at +36, data from +60. The checksum is the
  // CRC-32 of the data followed by 22 fixed bytes. The game drops the whole roster, then crashes, if one is stale.
  // CRC is linear, so those bytes are folded into one constant instead of being stored.
  const adv = c => { for (let i = 0; i < 22; i++) c = T[c & 255] ^ c >>> 8; return c >>> 0; };
  const sum = (d, p) => { const st = ~crc(d.subarray(p + 60, p + 60 + u32(d, p + 32))) >>> 0; return (adv(st) ^ adv(0xffffffff) ^ 0xb3005d98) >>> 0; };
  const sections = d => { const r = []; for (let p = 40; p + 60 <= d.length && u32(d, p) === 0x4c444e42; p += 60 + u32(d, p + 4)) r.push(p); return r; };
  const stale = d => sections(d).filter(p => sum(d, p) !== u32(d, p + 36));
  function open(iff, pako) {
    const o = 30 + (iff[26] | iff[27] << 8) + (iff[28] | iff[29] << 8), cs = u32(iff, 18);
    const raw = pako.inflateRaw(iff.subarray(o, o + cs));
    if (crc(raw) !== u32(iff, 14)) throw new Error('The original roster copy is damaged.');
    if (sections(raw).length !== 76 || stale(raw).length) throw new Error('The roster checksums do not add up, so nothing was changed.');
    return { raw, o, cs };
  }
  // Re-compress to exactly the same size. The game's own files contain only dynamic and fixed Huffman
  // blocks, no extra fields and no slack. So the spare room is used up by storing the last stretch of the
  // roster as one plain fixed block, plus a few empty fixed blocks (10 bits each) to land on the exact byte.
  function close(iff, h, raw, pako) {
    const df = new pako.Deflate({ level: 9, raw: true, chunkSize: 1 << 20 }), N = raw.length, TAIL = 90000, STEP = 256, end = (h.o + h.cs) * 8;
    df.strm.state.max_chain_length = 6000;               // search a little harder than level 9 to gain room
    const cost = b => b < 144 ? 8 : 9, marks = []; let used = 0, seen = 0, rest = 0; for (let i = N - TAIL; i < N; i++) rest += cost(raw[i]);
    const mark = i => { for (; seen < df.chunks.length; seen++) used += df.chunks[seen].length; marks.push({ i, n: seen, bits: used * 8 + df.strm.state.bi_valid, buf: df.strm.state.bi_buf, v: df.strm.state.bi_valid, lit: rest }); };
    df.push(raw.subarray(0, N - TAIL), 5); mark(N - TAIL);  // 5 = Z_BLOCK: end the block without a stored marker
    for (let i = N - TAIL; i + STEP < N; i += STEP) { df.push(raw.subarray(i, i + STEP), 5); for (let k = i; k < i + STEP; k++) rest -= cost(raw[k]); mark(i + STEP); }
    for (const m of marks) {                                // earliest mark that fits = least padding
      const room = end - h.o * 8 - m.bits - m.lit, x = Math.floor(room / 10), left = room - x * 10;
      if (x < 1 || left > 7) continue;
      const out = iff.slice(); out.fill(0, h.o, h.o + h.cs); let p = h.o;
      for (let c = 0; c < m.n; c++) { out.set(df.chunks[c], p); p += df.chunks[c].length; } p *= 8;
      const bit = v => { if (v) out[p >> 3] |= 1 << (p & 7); p++; }, lsb = (v, n) => { for (let i = 0; i < n; i++) bit(v >> i & 1); }, msb = (v, n) => { for (let i = n - 1; i >= 0; i--) bit(v >> i & 1); };
      lsb(m.buf, m.v); for (let i = 1; i < x; i++) { lsb(2, 3); msb(0, 7); }
      lsb(3, 3); for (let i = m.i; i < N; i++) { const b = raw[i]; b < 144 ? msb(0x30 + b, 8) : msb(0x190 + b - 144, 9); } msb(0, 7);
      const c = crc(raw), cd = h.o + h.cs; w32(out, 14, c);
      if (u32(out, cd) !== 0x02014b50) throw new Error('Unexpected roster container layout.');
      w32(out, cd + 16, c); close.info = { empty: x - 1, plain: N - m.i }; return out;
    }
    throw new Error('The edited roster does not fit back into the game file.');
  }
  // ---- Team name, city, abbreviation and logo files, all in the team's own row of the team table (33,325 bits per team) ----
  const TROW = 33325, TF = { name: [4296, 25], city: [4696, 18], abbr: [4984, 16] }, TNICK = [21640, 30];
  // logo, 3D logo, its mirror image, watermark, light watermark, mural, two neon signs, second logo
  const TL = { main: 5248, d3: 7296, mir: 9344, wm: 11392, wma: 13440, mural: 15488, na: 17536, nb: 19584, sec: 2240 }, TLW = 256;
  const wide = (d, o, n) => { let s = ''; for (let i = 0; i < n; i++) { const c = get(d, o + i * 16, 8) | get(d, o + i * 16 + 8, 8) << 8; if (!c) break; s += String.fromCharCode(c); } return s; };
  const putWide = (d, o, n, s) => { for (let i = 0; i < n; i++) { const c = i < n - 1 && i < s.length ? s.charCodeAt(i) : 0; put(d, o + i * 16, 8, c & 255); put(d, o + i * 16 + 8, 8, c >> 8); } };
  const narrow = (d, o) => { let s = ''; for (let i = 0; i < TLW; i++) { const c = get(d, o + i * 8, 8); if (!c) break; s += String.fromCharCode(c); } return s; };
  const putNarrow = (d, o, s) => { const old = narrow(d, o).length; for (let i = 0; i < Math.max(old, s.length) + 1; i++) put(d, o + i * 8, 8, i < s.length ? s.charCodeAt(i) : 0); };
  function readTeam(d, start, t) { const o = start + t * TROW; return { name: wide(d, o + TF.name[0], TF.name[1]), city: wide(d, o + TF.city[0], TF.city[1]), abbr: wide(d, o + TF.abbr[0], TF.abbr[1]), logo: Object.fromEntries(Object.entries(TL).map(([k, p]) => [k, narrow(d, o + p)])) }; }
  function putTeam(d, src, start, T) {
    const o = start + T.team * TROW, was = readTeam(src, start, T.team);
    if (!(T.team >= 0 && T.team < 30) || !/^logo\w+\.iff$/.test(was.logo.main) || !was.name) throw new Error('Unexpected team table.');
    for (const k of ['name', 'city', 'abbr']) { if (typeof T[k] !== 'string' || /[^ -~]/.test(T[k]) || T[k].length >= TF[k][1]) throw new Error('That team name cannot be used.'); putWide(d, o + TF[k][0], TF[k][1], T[k]); }
    putWide(d, o + TNICK[0], TNICK[1], '');
    if (!T.logo) return; const file = T.logo + '.iff'; if (!/^logo\w{3,40}\.iff$/.test(file)) throw new Error('Unknown logo.');
    // A team that has this logo brings its whole family of files along. Otherwise one file does for all, as on the game's own classic teams.
    let fam; for (let t = 0; t < 236 && !fam; t++) { const r = readTeam(src, start, t).logo; if (r.main === file && r.d3 !== file) fam = r; }
    fam = fam || { main: file, d3: file, mir: file, wm: file, wma: file, sec: file, mural: '', na: '', nb: '' };
    for (const k in TL) putNarrow(d, o + TL[k], fam[k]);
  }
  // jobs: [{team: 0-29, cards: [...]}] - card order becomes the rotation order.
  // Every player has a complete record: voice name, portraits, head, body, gear, stat history, plus his own head, appearance and ID entries.
  // So a card's player is traded in: his record and the one in the roster spot change places, and then the card's ratings go on top.
  // NBA teams keep their own players, only copies on classic teams or without a team are moved. Without such a copy, everything
  // except the one-per-record entries is copied from him. Without any record, the old player's voice and portraits are blanked.
  // Both picture numbers of every record, two per player. 0 means the game goes by the face number instead.
  function portraits(iff, pako) {
    const raw = open(iff, pako).raw, P = new Uint16Array(COUNT * 2);
    for (let i = 0; i < COUNT; i++) { P[i * 2] = val(raw, i, 'portrait'); P[i * 2 + 1] = val(raw, i, 'portrait2'); }
    return P;
  }
  // Every named record by player: [record, team, number, face], and the teams' own names. For choosing the version a card shows.
  function people(iff, pako) {
    const raw = open(iff, pako).raw, V = {}, T = {}, start = (sections(raw).find(p => u32(raw, p + 8) === 0xe34fad55) + 60) * 8;
    for (let i = 0; i < COUNT; i++) { const n = key(nameOf(raw, i)); if (n) (V[n] = V[n] || []).push([i, get(raw, at(i) + F.team, 8), get(raw, at(i) + F.jersey, 8), val(raw, i, 'face')]); }
    for (let t = 0; t < 236; t++) { const x = readTeam(raw, start, t); T[t] = x.city + '|' + x.name; }
    return { V, T };
  }
  function build(iff, jobs, pako, opt) {
    const M = (opt && opt.meta) || (typeof META !== 'undefined' ? META : { HZ: [], F: {}, DK: [] });
    const h = open(iff, pako), d = h.raw, src = d.slice(), fb = new DataView(new ArrayBuffer(4)), by = {}, log = [];
    for (let i = 0; i < COUNT; i++) { const n = key(nameOf(src, i)); if (n) (by[n] = by[n] || []).push(i); }
    const X = (opt && opt.extra) || { FACES: typeof FACES !== 'undefined' ? FACES : {}, DONOR: typeof DONOR !== 'undefined' ? DONOR : {} };
    const SO = {}, sect = t => SO[t] || (SO[t] = sect0(t)), sect0 = t => { for (const p of sections(src)) if (u32(src, p + 8) === t) return (p + 60) * 8; throw new Error('Unexpected roster layout.'); };
    let BD; const bodies = () => BD || (BD = Array.from({ length: COUNT }, (_, i) => i).filter(i => val(src, i, 'team') === NONE && str(src, at(i) + F.last) && !get(src, rec(i) + 672, 32) && get(src, rec(i) + 837, 3) !== 6).map(i => { fb.setUint32(0, get(src, rec(i) + 704, 32)); return { i, w: fb.getFloat32(0), f: val(src, i, 'face'), p: get(src, rec(i) + 1368, 3), h: get(src, sect(0x66bfbd42) + get(src, rec(i) + 960, 32) * 483, 15) / 254 }; }));
    const spots = jobs.map(j => slots(src, j.team)), used = new Set(spots.flat());
    // Who lives where after the swaps made so far. A spot's player can be one a later card needs, so every swap goes through here.
    const liv = {}, pos = {}, at0 = i => i in liv ? liv[i] : i, where = p => p in pos ? pos[p] : p;
    const trade = (slot, p) => { const w = where(p), o = at0(slot); if (w === slot) return; move(d, slot, src, p, SPOT); move(d, w, src, o, SPOT); liv[slot] = p; pos[p] = slot; liv[w] = o; pos[o] = w; };
    // The slot order can change after trades. A row is only evidence if its
    // identity still matches the card. Do not copy another player's voice/gear.
    const identity=n=>key(n).replace(/ (jr|sr|ii|iii|iv)$/,'').replace(/^ming yao$/,'yao ming');
    function same(c){
      const ids=by[key(c.n)]||[];
      if(c.r>=0 && c.r<COUNT && identity(nameOf(src,c.r))===identity(c.n))
        return by[key(nameOf(src,c.r))];
      return ids;
    }
    function far(x,c){
      if(c.look===x)return -1e6;   // the version that looks like the card (versions.js)
      let t=0;
      for(let z=0;z<33;z++) t+=Math.abs(get(src,at(x)+F.attr+z*8,8)/3+25-c.a[z]);
      return t/33+(c.f && val(src,x,'face')!==c.f?10000:0)+
        (get(src,at(x)+F.jersey,8)!==c.j?300:0)+(val(src,x,'portrait')?0:100)+
        (val(src,x,'voice')?0:200)+(c.r===x?-90:0);
    }
    const best=(L,c)=>L.map(x=>[far(x,c),x]).sort((a,b)=>a[0]-b[0])[0]?.[1];
    // Copied players keep unique head and appearance pointers. Populate their
    // private rows with the same era's head, body and accessory selections.
    const lookRows=[[928,0xc54beb40,361],[960,0x66bfbd42,483]];
    const lookAddress=(data,slot,[offset,type,size])=>{
      const start=sect(type),idx=get(data,rec(slot)+offset,32);
      if((idx+1)*size>u32(src,start/8-28)*8) throw Error('Invalid appearance reference');
      return start+idx*size;
    };
    const looks=new Map();
    function copyLook(slot,source){
      for(const row of lookRows){
        const dst=lookAddress(d,slot,row),origin=lookAddress(src,source,row);
        if(dst!==origin)copy(d,dst,src,origin,row[2],[]);
      }
      looks.set(slot,source);
    }
    const shoeFields=[[1970,13],[1983,13],[1996,6],[2002,32],[2034,32]];
    function shoeValues(c){
      const s=c.gameShoe;
      if(!s)return null;
      const values=[s.model,s.model,s.brand,s.color,s.color];
      if(values.some((v,i)=>!Number.isInteger(v)||v<0||v>=2**shoeFields[i][1]))throw Error('Invalid shoe for '+c.id);
      return values;
    }
    // Players who already belong to the team keep their own record, they only change seats. They sit down first, so nobody takes their place.
    const home = jobs.map((job, q) => { const s = spots[q], taken = new Set(), H = {}; job.cards.slice(0, s.length).forEach((c, i) => { const p = best(same(c).filter(x => !taken.has(x) && (s.includes(x) || !used.has(x) && !(val(src, x, 'team') < 30))), c); if (p !== undefined && s.includes(p)) { taken.add(p); H[i] = p; } }); Object.entries(H).forEach(([i, p]) => trade(s[i], p)); return H; });
    jobs.forEach((job, q) => {
      const s = spots[q], k = Math.min(s.length, job.cards.length);
      for (let i = 0; i < k; i++) {
        let made = false; const b = at(s[i]), c = job.cards[i], sp = c.n.indexOf(' '), all = same(c);
        // Not in this roster at all: take an obscure spare player of the same size as a body, then make it this person.
        const k0 = key(c.n), who = !all.length && X.FACES[k0], don = !all.length && X.DONOR[k0], tall = c.h ? Math.round(parseInt(c.h) * 12 + +/'(\d+)/.exec(c.h)[1]) : 0;
        if (!all.length && tall) {
          const base = bodies().filter(b => !used.has(b.i)).sort((x, y) => cost(x) - cost(y))[0]; function cost(b) { return Math.abs(b.h - tall) * 12 + Math.abs(b.w - (c.w || 220)) + (b.p === c.p ? 0 : 8) + (who || don || b.f === 1 ? 0 : 400); }
          if (base) {
            used.add(base.i); trade(s[i], base.i); const o = rec(s[i]), uid = get(d, o + 1328, 16), ap = sect(0x66bfbd42) + get(d, o + 960, 32) * 483, hd = sect(0xc54beb40) + get(d, o + 928, 32) * 361;
            if (don) { const B = don.map(t => Uint8Array.from(atob(t), x => x.charCodeAt(0))); copy(d, o, B[0], 0, S, SPOT.concat(UNIQUE)); copy(d, hd, B[1], 0, 361, []); copy(d, ap, B[2], 0, 483, []); }
            else {
              put(d, o + 1232, 32, 0); put(d, o + 1264, 32, 0); put(d, o + 3828, 16, 0); for (const [a, n] of [[2996, 256], [3252, 256]]) for (let z = 0; z < n; z += 16) put(d, o + a + z, 16, 0);
              put(d, o + 1296, 16, 0); put(d, o + 1312, 16, 0);
              if (who) { put(d, o + 1232, 32, crc(new TextEncoder().encode(plain(c.n).toUpperCase().replace(/[.'-]/g, '').replace(/ /g, '_')))); put(d, o + 3828, 16, who[2]); put(d, o + 800, 16, who[0]); put(d, ap + 308, 4, who[1]); }
            }
            put(d, o + 672, 32, 0); put(d, o + 1344, 16, uid); put(d, o + 6494, 22, uid); for (let z = 0; z < 25; z++) put(d, o + 1392 + z * 16, 16, 0xffff);   // no old career stats
            put(d, ap, 15, Math.round(tall * 254)); put(d, ap + 15, 15, Math.round((who && who[3] || (don ? get(d, ap + 15, 15) / 254 : tall + 3.75)) * 254));
            log.push({ n: c.n, spot: s[i], from: base.i, how: don ? 'other roster' : who ? 'built from scan' : 'body only' }); made = true;
          }
        }
        const seat = home[q][i], own = made ? undefined : seat !== undefined ? seat : best(all.filter(x => !used.has(x) && !(val(src, x, 'team') < 30)), c), from = made || own !== undefined ? own : best(all, c);
        if (own !== undefined) { used.add(own); trade(s[i], own); }
        else if (from !== undefined) move(d, s[i], src, from, SPOT.concat(UNIQUE));
        else if (!made) for (const f of ['voice', 'portrait', 'portrait2']) put(d, rec(s[i]) + R[f][0], R[f][1], 0);
        // A movable duplicate may have the wrong era. Copy the best matching
        // full record into this seat without taking IDs from a second team.
        const preferred=best(all,c);
        if(!made && preferred!==undefined){
          if(preferred!==from)move(d,s[i],src,preferred,SPOT.concat(UNIQUE));
          copyLook(s[i],preferred);
        }
        const shoe=shoeValues(c);
        if(shoe)shoeFields.forEach(([off,bits],k)=>put(d,rec(s[i])+off,bits,shoe[k]));
        if (preferred !== undefined) for (const f of ['voice', 'portrait', 'portrait2']) if (!val(d, s[i], f)) { const o = all.find(x => val(src, x, f) && val(src, x, 'face') === val(src, preferred, 'face')); if (o !== undefined) put(d, rec(s[i]) + R[f][0], R[f][1], val(src, o, f)); }
        if(c.portrait!=null){
          if(!Number.isInteger(c.portrait)||c.portrait<1||c.portrait>65535)throw Error('Invalid portrait for '+c.id);
          for(const off of [1296,1312])put(d,rec(s[i])+off,16,c.portrait);
        }
        if (!made) log.push({ n: c.n, spot: s[i], from: from === undefined ? -1 : from, how: seat !== undefined ? 'own player' : own !== undefined ? 'moved' : from !== undefined ? 'copied' : 'none' });
        putStr(d, b + F.first, sp < 0 ? '' : c.n.slice(0, sp)); putStr(d, b + F.last, sp < 0 ? c.n : c.n.slice(sp + 1));
        if (c.f) put(d, b + F.face, 16, c.f);
        put(d, b + F.jersey, 8, c.j); put(d, b + F.pos, 3, c.p); put(d, b + F.pos2, 3, c.q === undefined ? 5 : c.q);
        if (c.w > 100) { fb.setFloat32(0, c.w); put(d, b + F.weight, 32, fb.getUint32(0)); }
        if (c.td) c.td.forEach((v, q) => put(d, b + 8339 + q * 8, 8, v));
        if (c.hz) M.HZ.forEach((o, q) => put(d, b + o, 2, +c.hz[q]));
        if (c.sg) Object.values(M.F).forEach(([o,n],q) => {
          const v=c.sg[q]; if(v==null) return;
          if(!Number.isInteger(v) || v<0 || v>=2**n) throw Error('Invalid animation code for '+c.id);
          put(d,b+o,n,v);
        });
        if (c.dk) M.DK.forEach((o, q) => put(d, b + o, 8, c.dk[q] || 0));
        if (c.b) for (let q = 0; q < 64; q++) put(d, b + F.badge + q * 3, 3, +c.b[q]);
        c.a.forEach((v, q) => put(d, b + (q < 35 ? F.attr + q * 8 : q === 35 ? F.hands : F.vision), 8, (Math.max(25, Math.min(99, v)) - 25) * 3));
      }
    });
    // Jersey and arena of a team are row numbers in the team table. Every jersey the team owns is pointed at the chosen one
    // (the two practice ones stay), so whatever the game preselects is the right one.
    for (const L of [].concat(opt && opt.look || [])) {
      const o = sect(0xe34fad55) + L.team * 33325; if (get(src, o + 23472, 16) > 31 || L.team > 29) throw new Error('Unexpected team table.');
      if (L.uni !== undefined) for (let i = 0; i < 30; i++) if (i < 2 || get(src, o + 22224 + i * 32, 32) !== 0xffffffff) put(d, o + 22224 + i * 32, 32, L.uni);
      if (L.arena !== undefined) put(d, o + 23248, 32, L.arena);
      // The stock Clutch Time row names s790 but references a nonexistent f941.
      // Keep the arena and any custom floor supplied by an alternate roster.
      if (L.clutch) {
        const row = sect(0x6226b174) / 8 + L.arena * 4860;
        const field = (offset, width) => Array.from({ length: 4 }, (_, i) =>
          String.fromCharCode(get(src, (row + offset + i * width) * 8, width * 8))).join('');
        if (field(194, 2) !== 's790') throw new Error('Clutch Time arena missing from this roster.');
        if (field(204, 1) === 'f941') d.set([102, 55, 57, 48], row + 204); // f790
      }
    }
    const named = [].concat(opt && opt.team || []); named.forEach(T => putTeam(d, src, sect(0xe34fad55), T));
    stale(d).forEach(p => w32(d, p + 36, sum(d, p))); build.log = log;
    const out = close(iff, h, d, pako); const verified=open(out,pako).raw;
    named.forEach(T => { const t = readTeam(verified, sect(0xe34fad55), T.team); if (t.name !== T.name || t.city !== T.city || t.abbr !== T.abbr) throw new Error('The team name could not be written.'); });
    // Refuse to install if any assigned player field changed in the finished file.
    jobs.forEach((job,j)=>job.cards.forEach((c,i)=>{
      if(spots[j][i]==null)throw Error('Missing roster slot for '+c.id);
      const slot=spots[j][i], r=read(verified,slot), e=extras(verified,slot,M);
      function check(type,actual,expected) {
        if(!expected)return;
        for(let k=0;k<expected.length;k++) if(expected[k]!=null && actual[k]!==expected[k])
          throw Error('Roster mismatch for '+c.id+' · '+type+' '+k);
      }
      if(r.n!==c.n || c.f && r.f!==c.f || r.p!==c.p || r.j!==c.j ||
         r.q!==(c.q??5)) throw Error('Player verification failed for '+c.id+' '+c.n);
      if(c.portrait!=null)check('portrait',[val(verified,slot,'portrait'),val(verified,slot,'portrait2')],[c.portrait,c.portrait]);
      const source=looks.get(slot);
      if(source!==undefined){
        for(const row of lookRows){
          const a=lookAddress(verified,slot,row),b=lookAddress(src,source,row);
          for(let j=0;j<row[2];j++)if(get(verified,a+j,1)!==get(src,b+j,1))
            throw Error('Appearance verification failed for '+c.id);
        }
        // Both accessory arrays, including color choices.
        for(let j=4594;j<5192;j++) if(get(verified,rec(slot)+j,1)!==get(src,rec(source)+j,1))
          throw Error('Gear verification failed for '+c.id);
      }
      check('shoe',shoeFields.map(([off,bits])=>get(verified,rec(slot)+off,bits)),shoeValues(c));
      check('rating',r.a,c.a.map(v=>Math.max(25,Math.min(99,v))));
      check('badge',r.b,c.b);
      check('tendency',e.td,c.td);
      check('hot zone',e.hz,c.hz);
      check('animation',e.sg,c.sg);
      check('dunk',e.dk,c.dk);
    }));
    return out;
  }
  // What two PCs compare before a Head to Head game: both teams as they stand in the finished file, without the parts that are
  // only numbers of the file itself (unique IDs, portraits).
  function sheet(iff, teams, M, pako) {
    const d = open(iff, pako).raw, start = (sections(d).find(p => u32(d, p + 8) === 0xe34fad55) + 60) * 8;
    return JSON.stringify(teams.map(t => { const T = readTeam(d, start, t); return [T.name, T.city, T.abbr, T.logo.main, slots(d, t).map(i => { const r = read(d, i), e = extras(d, i, M); return [r.n, r.f, r.p, r.q, r.j, r.a.map(Math.round), r.b, e.td, e.hz, e.sg, e.dk]; })]; }));
  }
  function read(d, i) { const b = at(i); return { n: (str(d, b + F.first) + ' ' + str(d, b + F.last)).trim(), t: get(d, b + F.team, 8), f: get(d, b + F.face, 16), q: get(d, b + F.pos2, 3), b: Array.from({ length: 64 }, (_, q) => get(d, b + F.badge + q * 3, 3)).join(''), w: (() => { const v = new DataView(new ArrayBuffer(4)); v.setUint32(0, get(d, b + F.weight, 32)); return v.getFloat32(0); })(), uid: get(d, b + 968, 16), tend: Array.from({ length: 102 }, (_, q) => get(d, b + 8339 + q * 8, 8)), j: get(d, b + F.jersey, 8), p: get(d, b + F.pos, 3), a: Array.from({ length: 37 }, (_, q) => get(d,b+(q<35 ? F.attr+q*8 : q===35 ? F.hands : F.vision),8)/3+25) }; }
  const extras = (d, i, M) => { const b = at(i); return { td: Array.from({ length: 99 }, (_, q) => get(d, b + 8339 + q * 8, 8)), hz: M.HZ.map(o => get(d, b + o, 2)).join(''), sg: Object.values(M.F).map(([o, n]) => get(d, b + o, n)), dk: M.DK.map(o => get(d, b + o, 8)) }; };
  // the one-per-player entries: signature, head, appearance, unique ID, source ID
  const ids = (d, i) => { const o = rec(i); return [[672, 32], [928, 32], [960, 32], [1328, 16], [5256, 32]].map(([a, n]) => get(d, o + a, n)); };
  function referenceMoves(iff,pako,c,meta,labels){
    if(iff.length<64||u32(iff,0)!==0x04034b50||u32(iff,22)>24000000)
      throw Error('Choose an NBA 2K23 roster.iff file.');
    const data=open(iff,pako).raw;
    const bytes=u32(data,1808+32), count=Math.floor(bytes*8/S);
    if(sections(data)[2]!==1808||u32(data,1816)!==1926629204||!count||Math.ceil(count*S/8)!==bytes||bytes>u32(data,1812)||1868+bytes>data.length)
      throw Error('This roster does not use the 2K23 player layout.');
    const matches=new Map();
    const names=c.id==='K2361493'?['jermaine cole','jermaine lamarr cole','j cole','jcole']: [key(c.n)];
    for(let i=0;i<count;i++){
      if(!c.f || val(data,i,'face')!==c.f || !names.includes(key(nameOf(data,i))))continue;
      const sg=extras(data,i,meta).sg;
      const signature=Object.keys(meta.F).map((k,j)=>[k,sg[j]]).filter(([k])=>labels.includes(k));
      matches.set(JSON.stringify(signature),sg);
    }
    if(matches.size!==1)throw Error(matches.size?'Multiple editions have different moves in this roster.':'No matching player and face in this roster.');
    return [...matches.values()][0];
  }
  g.Patch = { sheet, readTeam: (raw, t) => readTeam(raw, (sections(raw).find(p => u32(raw, p + 8) === 0xe34fad55) + 60) * 8, t), referenceMoves, extras, portraits, people, build, open, read, slots, close, ids };
})(typeof window === 'undefined' ? module.exports : window);
