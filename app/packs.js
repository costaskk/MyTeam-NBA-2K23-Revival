'use strict';
// Real NBA 2K23 packs in rotation, how a pack opens, sounds, and the cutscenes of top cards.
// Pictures: look/fx, sounds: look/snd. Both come from the game's own files (tools/art/fxout.py).

// ---------- sound ----------
const Snd = {
  buf: {}, ctx: null, vol: () => S && S.snd !== undefined ? S.snd : .6,
  load(n) { return this.buf[n] || (this.buf[n] = n.startsWith('game/') ? this.live(n.slice(5)) : fetch(`look/snd/${n}.ogg`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => this.on().decodeAudioData(b)).catch(() => null)); },
  // "game/name": a sound of the installed NBA 2K23, read through the launcher when it is needed. Without the game there is none, and play() takes its "alt".
  async live(n) {
    if (window.MTWeb || this.deaf > Date.now()) return null; let d; try { d = new Uint8Array(await api('gamesound?n=' + n, undefined, true)); } catch { this.deaf = Date.now() + 6e5; return null; }
    const at = (o, last) => { for (let i = o; i < d.length - 5; i++) if (d[i] === 79 && d[i + 1] === 103 && d[i + 2] === 103 && d[i + 3] === 83 && (!last || d[i + 5] === 2)) return i; return -1; }, a = at(0), b = a < 0 ? -1 : at(a + 4, 1); if (a < 0) return null;
    return this.on().decodeAudioData(d.slice(b > 0 && b < a + 9000 ? b : a).buffer).catch(() => null);
  },
  // Everything goes through one limiter, so that several sounds at once never crackle.
  on() { if (!this.ctx) { const c = this.ctx = new AudioContext(), l = c.createDynamicsCompressor(); l.threshold.value = -8; l.knee.value = 6; l.ratio.value = 16; l.attack.value = .002; l.release.value = .18; this.out = c.createGain(); this.out.gain.value = .75; this.out.connect(l).connect(c.destination); } if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => { }); return this.ctx; },
  // Loads sounds ahead, so that the first one is not late.
  warm(...L) { if (this.vol()) L.forEach(n => this.load(n)); },
  // Returns a handle at once. at: start inside the sound, stop after: len seconds.
  // SNDG evens out the files. A sound that comes late starts from its beginning, or not at all; only the long ones with a picture running along jump in.
  play(n, { at = 0, v = 1, len = 0, fade = .4, rate = 1, alt = '' } = {}) {
    const h = { g: null, off: false, end(ms = 300) { this.off = true; if (this.g) { const t = Snd.ctx.currentTime; this.g.gain.cancelScheduledValues(t); this.g.gain.setValueAtTime(this.g.gain.value, t); this.g.gain.linearRampToValueAtTime(0, t + ms / 1000); this.s.stop(t + ms / 1000 + .05); } } };
    if (!this.vol()) return h; const asked = performance.now();
    this.load(n).then(b => b || !alt ? b : this.load(n = alt)).then(async b => { if (!b || h.off) return; const c = this.on(); if (c.state !== 'running') { await Promise.race([c.resume().catch(() => { }), new Promise(r => setTimeout(r, 250))]); if (c.state !== 'running' || h.off) return; }
      const late = (performance.now() - asked) / 1000, long = b.duration > 6; if (!long && late > .7) return; const s = h.s = c.createBufferSource(), g = h.g = c.createGain(), V = this.vol() * v * ((window.SNDG || {})[n] || 1); s.buffer = b; s.playbackRate.value = rate; g.gain.value = V; s.connect(g).connect(this.out); const o = at + (long && late > .15 ? Math.min(1.5, late) : 0); if (o >= b.duration) return; s.start(0, o); this.last = n; if (len) { g.gain.setValueAtTime(V, c.currentTime + Math.max(0, len - fade)); g.gain.linearRampToValueAtTime(0, c.currentTime + len); s.stop(c.currentTime + len + .05); } }); return h;
  }
};

// ---------- the packs NBA 2K23 sold, in release order (card numbers grow with the release date) ----------
const QS = .2;   // quick sell pays this part of a card's price, so no pack can be opened at a profit by quick selling alone
const WRAP = {   // two colours and a texture from look/fx
  Limitless: ['#2fd0ff', '#1b2f9a', 'tx_gem'], Intensity: ['#ff4d2e', '#6b0f1a', 'flame3'], Silencer: ['#8d98ad', '#14161f', 'crackle'], Timeless: ['#d9b45a', '#3b2a10', 'gold'], Destroyer: ['#e2342b', '#1a0c0c', 'cracks'], Unstoppable: ['#4be07a', '#0d3b2a', 'lightrays'], 'Shades Of': ['#c3c9d6', '#2b3040', 'evo_diagonal'],
  Ferocious: ['#ff8a1e', '#4a1505', 'flame3'], 'Main Event': ['#f0c040', '#5a1030', 'arena_lights'], DREAMER: ['#9a7bff', '#1d1b54', 'galaxy'], Glitched: ['#22f0c8', '#3a0f5a', 'crackle'], Nightmare: ['#a11be0', '#0d0517', 'tx_nerve'], Pioneers: ['#c98f52', '#33200f', 'dom_alltime'], Transcendent: ['#e7d7ff', '#5b3fc4', 'lightrays'], 'S2: Eerie': ['#7fe03a', '#132611', 'smoke'], 'New Frontier': ['#39b7c9', '#10303b', 'evo_diagonal'], 'World Showcase': ['#2f7bff', '#0b7a4a', 'rainbow'],
  Fire: ['#ff6a1a', '#5a0d05', 'flame3'], Ice: ['#8fe4ff', '#12427a', 'tx_shatter'], 'Fire and Ice': ['#ff6a1a', '#1456a8', 'tx_shatter'], Zen: ['#79c99e', '#173a33', 'drays'], 'Deck the Hall': ['#d8313a', '#0f4a2a', 'bokeh'], 'Tis the Season': ['#f2f6ff', '#b3202c', 'sparks'], S3: ['#5fd04f', '#1d2b6a', 'purple_x'], "New Year's Resolution": ['#f3d06a', '#17172e', 'firework'], Fireworks: ['#ff5fa8', '#15104a', 'firework'], 'Flash Forward': ['#4ff0ff', '#28106a', 'warp'],
  'Flight School': ['#9fc6ff', '#1c3f7a', 'rays'], 'Lunar New Year': ['#ffcf4a', '#a3121c', 'gold'], Eclipse: ['#ffb14a', '#0b0b16', 'flare'], Cosmic: ['#b65cff', '#100a3a', 'galaxy'], Stellar: ['#cfe3ff', '#1a1f5c', 'sparks'], 'Out of Orbit': ['#ff7ad0', '#19124a', 'warp'], 'Alternate Reality': ['#3affc3', '#5a1a8a', 'tx_holo'], 'All-Star Showcase': ['#ffd24a', '#263a8a', 'arena_lights'], 'All-Star 2023': ['#f7f7ff', '#1d5fd0', 'arena_lights'], 'All-Star Saturday 2023': ['#ff9f43', '#3d1a78', 'arena_lights'],
  '16-Bit': ['#ff4fd8', '#1b2bd0', 'crackle'], Radiant: ['#fff0a8', '#c47a12', 'lightrays'], 'New Edition': ['#f15bb5', '#2a1a6a', 'tx_foil'], 'Highlight Reel': ['#ffd000', '#222222', 'arena_lights'], 'Bracket Busters': ['#ff8b3d', '#143a7a', 'cracks'], 'Out Of Position': ['#6cf06a', '#1f2b5a', 'evo_diagonal'], Phenoms: ['#5cc8ff', '#3a1466', 'tx_gem'], 'High-Res': ['#e6f3ff', '#2f3e58', 'tx_diamond'],
  Elemental: ['#38d6a4', '#a03a12', 'flame3'], 'Super-Sonic': ['#5af0ff', '#0d2a6a', 'lightning'], Hero: ['#ffce3a', '#b01a2c', 'lightrays'], Heroic: ['#4fa8ff', '#7a1230', 'lightrays'], 'Out Of Position 2': ['#a2ff6a', '#123a2c', 'evo_diagonal'], Interdimensional: ['#b07aff', '#071d3a', 'warp'], Titans: ['#d7b98a', '#31220f', 'cracks'], Generational: ['#ffd9a0', '#553a86', 'tx_opal'], Playoffs: ['#f0c040', '#12275e', 'arena_lights'],
  'En Fuego': ['#ff5a1a', '#3d0505', 'flame3'], Rush: ['#ff3b5c', '#16163f', 'rays'], 'Splash Zone': ['#4fd8ff', '#0a4a8a', 'burst'], Heatwave: ['#ffb02e', '#a01f4a', 'flame3'], Glorious: ['#ffe28a', '#6a3fc0', 'gold'], Encore: ['#ff7bd5', '#2b0f55', 'arena_lights'], NEXT: ['#7dffb0', '#0c2c4a', 'tx_holo'], 'Pioneers of the Game': ['#e2c08a', '#3a2413', 'dom_alltime'], Invincible: ['#d9f6ff', '#22106a', 'tx_diamond'], 'End Game': ['#b25cff', '#07020f', 'tx_nerve'], 'Season 8': ['#5fd04f', '#171036', 'galaxy']
};
const THEME = /Vol\. \d|Select|Eerie|New Frontier|World Showcase|Fire and Ice|Deck the Hall|Resolution|Lunar New Year|Out of Orbit|All-Star Showcase/;
// everyPack: all of them. realPacks: those that are out, in a career with the cards that have come out so far.
let rpC, epC; const everyPack = () => epC || (epC = packsOf(ALL)), realPacks = () => { if (!S?.career || Car.over()) return everyPack(); const n = AV().length; if (rpC?.n !== n) rpC = { n, L: packsOf(AV()) }; return rpC.L; };
function packsOf(all) {
  const by = {};
  all.forEach(c => {
    if (RewardCards[c.id] || typeof c.s !== 'number') return; let n = SETN[c.s]; if (n.startsWith('Playoffs')) n = 'Season 6 / Playoffs'; if (n === 'Season 6 / Invincible') n = 'Season 7 / Invincible'; if (n === 'Season 7 / End Game') n = 'Season 7 / Encore';   // the first End Game card came with Encore
    if (/^Season \d/.test(n) && !/Reward|Completion|Special Edition/.test(n)) (by[n] = by[n] || []).push(c);
  });
  return Object.entries(by).map(([key, c]) => {
    const [se, n] = key.split(' / '), m = c.map(x => +x.id.slice(1)).sort((a, b) => a - b), w = WRAP[n] || WRAP[n.replace(/ \d$/, '')] || ['#8a6cf0', '#1b1440', 'tx_gem']; c.sort((a, b) => b.o - a.o || sum(b) - sum(a));
    return { id: key, n, se: +se.slice(7), c, at: m[m.length >> 1], theme: THEME.test(n), w };
  }).filter(p => p.c.length > 2).sort((a, b) => a.se - b.se || a.at - b.at);
}
const promos = () => realPacks().filter(p => !p.theme), themes = () => realPacks().filter(p => p.theme);
// Super packs of NBA 2K23: a whole season or the best inserts in one pack.
let spC; const supers = () => { if (!S?.career || Car.over()) return supersOf(everyPack()); const n = AV().length; if (spC?.n !== n) spC = { n, L: supersOf(realPacks()).filter(p => p.c.length > 2) }; return spC.L; };
const supersOf = L => L.sup || (L.sup = [
  ['super:2', 'Season 2 Super Pack', 2, p => p.se === 2, ['#a11be0', '#0c2440', 'lightning']], ['super:6', 'Season 6 Super Pack', 6, p => p.se === 6 && !/Playoffs/.test(p.n), ['#4be0a0', '#0a2a5a', 'lightning']], ['super:promo', 'Promo Super Pack', 7, p => /^(Invincible|Rush|En Fuego|Splash Zone)$/.test(p.n), ['#6fc3ff', '#123a2c', 'tx_diamond']], ['super:playoffs', 'Playoffs Super Pack', 6, p => p.n === 'Playoffs', ['#f0c040', '#12275e', 'arena_lights']]
].map(([id, n, se, f, w]) => ({ id, n, se, sup: 1, theme: false, w, c: L.filter(p => !p.theme).filter(f).flatMap(p => p.c).concat(id === 'super:2' ? AV().filter(c => SN(c) === 'Season 2 / Special Edition') : []).sort((a, b) => b.o - a.o || sum(b) - sum(a)) })));
// The two base packs that joined later: Series 2 with Season 5, All-Time with Season 7.
let bsC; const bases = () => bsC || (bsC = [['base:s2', "'23 NBA: Series 2", 5, "'23 NBA: Series 2", ['#4fa8ff', '#1a1f5c', 'arena_lights']], ['base:at', 'All-Time', 7, 'All-Time', ['#e2c08a', '#3a2413', 'dom_alltime']]].map(([id, n, se, g, w]) => ({ id, n, se, theme: true, w, c: ALL.filter(c => SN(c).startsWith(g + ' / ') && !RewardCards[c.id]).sort((a, b) => b.o - a.o || sum(b) - sum(a)) })));
const wt = (p, c) => Math.pow(2, (p.c[p.c.length - 1].o - c.o) / (p.theme ? 4 : 1.3)), drawFrom = (p, L = p.c) => { let t = L.reduce((a, c) => a + wt(p, c), 0) * Math.random(); for (const c of L) if ((t -= wt(p, c)) <= 0) return c; return L[L.length - 1]; };
const HIT = p => p.theme ? .5 : .16, sellV = c => price(c) * QS;
let leagueC; const league = g => (leagueC?.n === AV().length ? leagueC : leagueC = { n: AV().length })[g] || (leagueC[g] = AV().filter(c => c.g === g && !RewardCards[c.id] && SN(c).startsWith("'23 NBA")));
const filler = () => { const g = roll(PACKS[0].odds), L = league(g).length ? league(g) : poolOf(g); return L[rnd(L.length)]; };
let fillEV; function costs(p) {   // what a pack is worth on average, times 1.35
  if (p.cost) return p.cost; fillEV = fillEV || Object.entries(PACKS[0].odds).reduce((a, [g, w]) => a + w / 100 * (league(g).reduce((s, c) => s + sellV(c), 0) / (league(g).length || 1)), 0);
  const t = p.c.reduce((a, c) => a + wt(p, c), 0), ev = p.c.reduce((a, c) => a + wt(p, c) / t * sellV(c), 0), half = p.c.slice(0, Math.ceil(p.c.length / 2)), top = half.reduce((a, c) => a + sellV(c), 0) / half.length, r = v => Math.ceil(v * 1.35 / 250) * 250;
  const one = r(4 * fillEV + HIT(p) * ev), dl = Math.max(one * 1.6, r(4 * fillEV + ev) * 1.1); return p.cost = { one, dlx: Math.ceil(dl / 250) * 250, opt: r(top * 1.1), b10: Math.ceil((one * 9 + dl) / 500) * 500, b20: Math.ceil((one * 17 + r(top)) / 500) * 500 };
}
const tiers = p => { const t = p.c.reduce((a, c) => a + wt(p, c), 0), o = {}; p.c.forEach(c => o[c.g] = (o[c.g] || 0) + wt(p, c) / t * 100); return Object.entries(o).sort((a, b) => GO.indexOf(b[0]) - GO.indexOf(a[0])); };
const ripReal = (p, sure) => { const r = sure||Math.random()<.28?[filler()]:[]; r.push(sure || Math.random() < HIT(p) ? drawFrom(p) : filler()); return Gear.pack(r,5); };

// ---------- rotation ----------
// One promo a day in release order, each stays three days. A season pack every week, a flash option pack every six hours, End Game class on weekends.
const CY0 = 351, modn = (a, n) => ((a % n) + n) % n;
function onSale() {
  if (S.career && !Car.over()) return Car.shelf();
  const P = promos(), T = themes(), d = dayNo() - CY0, h = nowD().getHours(), slot = Math.floor(h / 6), dw = nowD().getDay(), L = [0, 1, 2].map(k => ({ p: P[modn(d - k, P.length)], end: mid() + (3 - k) * DAY, tag: k ? `Day ${k + 1} of 3` : 'New today', fresh: !k, f: ['one', 'dlx', 'b10', 'b20'] }));
  const nt = T.length, th = T[modn(weekNo() - Math.floor(Date.UTC(2026, 11, 14) / 6048e5), nt)], live = new Set(L.map(x => x.p.id)); L.push({ p: th, end: nextWeek(), tag: 'Season pack of the week', f: ['one', 'dlx', 'b10'] });
  if (dw === 5 || dw === 6 || !dw) { const p = pickBy(weekNo() * 77 + 9, P.filter(p => p.se >= 7 && !live.has(p.id)), 1)[0]; live.add(p.id); L.push({ p, end: nextWeek(), tag: 'Weekend throwback', f: ['one', 'dlx', 'b10', 'b20'] }); }
  if (dw === 5 || dw === 6 || !dw) L.push({ p: supers()[modn(weekNo(), supers().length)], end: nextWeek(), tag: 'Super Pack of the weekend', f: ['one', 'dlx', 'b10', 'b20'], flash: 1 });
  const vote = Comm.won(); if (vote && !live.has(vote.id)) { live.add(vote.id); L.push({ p: vote, end: nextDay(), tag: 'You voted for it', f: ['one', 'dlx', 'b10', 'b20'], flash: 1 }); }
  const fe = nowD(); fe.setHours((slot + 1) * 6, 0, 0, 0); L.push({ p: pickBy(dayNo() * 4 + slot + 4242, P.filter(p => !live.has(p.id)), 1)[0], end: fe.getTime(), tag: 'Flash option pack', f: ['opt'], flash: 1 });
  return L.concat(Fest.sale().filter(x => !L.some(y => y.p === x.p && !y.flash)));
}
const dropDay = p => { if (S.career && !Car.over()) return Math.max(0, Math.min(...p.c.map(Car.relDay)) - Car.D()); const P = promos(), i = P.indexOf(p), d = modn(i - modn(dayNo() - CY0, P.length), P.length); return d; };
const FORM = { one: ['Pack', p => `5 cards, ${Math.round(HIT(p) * 100)}% to hold a ${p.n} card`], dlx: ['Deluxe', p => `5 cards, one ${p.n} card guaranteed`], b10: ['10 packs', p => `10 packs and a guaranteed ${p.n} topper`], b20: ['20 packs', p => `20 packs and a topper from the best half of ${p.n}`], opt: ['Option pack', p => `Five ${p.n} cards lie open, keep one`] };
// A wrapper: the real one where there is a picture of it, else one built the same way with the set's logo, its best player, the number of cards and the MT mark.
const wrapArt = (p, cls = '') => {
  const na = p.na ? '<i class="wna" title="Players in this pack cannot be auctioned"></i>' : '', r = Real.pack(p), n = p.k || p.count || 5, no = `<em class="wc"><b>${n}</b>Card${n > 1 ? 's' : ''}</em>`, st = `style="--a:${p.w[0]};--b:${p.w[1]};--t:url(look/fx/${p.w[2]}.webp)"`;
  if (r) return `<div class="wrp real k-${r.k} ${cls}" ${st}><img class="wp" alt="" src="${r.u}">${r.says === n ? '' : no}<b class="sr">${esc(p.n)}</b>${na}<i class="sh"></i></div>`;
  const sc = p.id === 'end' ? Real.scene('End Game') : p.se && p.n !== 'Topper' ? Real.scene(p.n, 'Season ' + p.se) : '', u = p.se && !sc ? Real.logo(p.n, 'Season ' + p.se) : '', c = p.c && p.c[0] && (p.c.find(x => window.cardThumbnails?.[x.id] || DB.art[x.id]) || p.c[0]), band = sc ? `<img class="wword" src="${Real.word(p.id === 'end' ? 'End Game' : p.n, 'Season ' + p.se)}" alt="${esc(p.n)}">` : u ? `<span class="wband">${Real.pic(u, p.n)}</span>` : p.se && p.n !== 'Topper' ? Real.edge(p.c || pk(p.id)?.c || []) : '';
  return `<div class="wrp dw ${sc ? 'lgo scn' : u ? 'lgo' : ''} ${cls}" ${st}>${sc ? `<img class="wscene" alt="" src="${sc}">` : ''}<i class="wt"></i><i class="seal"></i><i class="cr"></i><i class="cr b"></i><small>${p.se ? `Season ${p.se}` : p.top || 'MyTEAM'}</small>${c ? card(c, { sm: 1, a: 'nop' }).replace('<button', '<div').replace(/<\/button>$/, '</div>') : p.art || '<img class="wl" alt="" src="art/myteam.png">'}<i class="wd"></i>${band}<b>${esc(p.n)}</b>${no}${na}<i class="wm">MT</i><i class="sh"></i></div>`;
};
// Chances: per pack, in a Deluxe pack, and to see at least one in a box with its topper.
function oddsTable(p) {
  const T = tiers(p), half = p.c.slice(0, Math.ceil(p.c.length / 2)), h = HIT(p), pc = v => v > 99.4 ? '99%+' : v >= 10 ? `${Math.round(v)}%` : v >= 1 ? `${v.toFixed(1)}%` : `${v.toFixed(2)}%`, box = (w, n, t) => (1 - Math.pow(1 - h * w, n) * (1 - t)) * 100;
  return `<table class="odt"><thead><tr><th>${esc(p.n)} card</th><th>Pack</th><th>Deluxe</th><th>10 packs</th>${p.theme ? '' : '<th>20 packs</th>'}</tr></thead><tbody><tr><td>Any</td><td>${pc(h * 100)}</td><td>100%</td><td>100%</td>${p.theme ? '' : '<td>100%</td>'}</tr>${T.map(([g, w]) => { w /= 100; return `<tr><td><i style="background:${GEMS[g][1]}"></i>${GEMS[g][0]}</td><td>${pc(h * w * 100)}</td><td>${pc(w * 100)}</td><td>${pc(box(w, 10, w))}</td>${p.theme ? '' : `<td>${pc(box(w, 20, half.filter(c => c.g === g).length / half.length))}</td>`}</tr>`; }).join('')}</tbody></table>`;
}
const COREW = { base: ['#b49cff', '#3a1e8a', 'purple_x'], deluxe: ['#7dffa0', '#0f4a2a', 'tx_gem'], diamond: ['#a8ecff', '#145a7a', 'tx_diamond'], end: ['#c47aff', '#0a0314', 'tx_nerve'], free: ['#ffd24a', '#5b3fc4', 'tx_holo'] };
const coreP = p => ({ id: p.id, n: p.n, k: p.k, w: COREW[p.id] || COREW.free, se: 0, c: null });

// Players that only come from locking in the pack's whole set.
const packPrize = p => p.sup ? '' : (Binder.prizes(p.c[0].s) || []).map(id => `<button class="pkz" data-a="view" data-id="${id}">${Studio.flat(card(BY[id], { cls: 'mini', a: 'nop' }))}<span>Collection reward, never in a pack: lock in ${RewardCards[id].ids.length} cards for <b>${BY[id].o} ${esc(BY[id].n)}</b></span></button>`).join('');
const anyPack = id => /^super:s\d/.test(id) ? Car.superOf(+id.slice(7)) || everyPack().find(p => p.se === +id.slice(7)) : [...everyPack(), ...supersOf(everyPack()), ...bases()].find(p => p.id === id), pk = id => realPacks().find(p => p.id === id) || supers().find(p => p.id === id) || anyPack(id);
function packCard(x) {
  const p = x.p, c = costs(p), own = p.c.filter(y => S.own[y.id]).length;
  return `<article class="pk" style="--a:${p.w[0]};--b:${p.w[1]}"><div class="pkw">${Real.has(p.n, 'Season ' + p.se) ? `<img class="pkbg" loading="lazy" alt="" src="${Real.shots(p.n, 'Season ' + p.se)[0] || Real.scene(p.n, 'Season ' + p.se)}">` : ''}${wrapArt(p)}${x.f.includes('b10') ? boxArt(p, 10, 'mini') : ''}${x.f.includes('b20') ? boxArt(p, 20, 'mini') : ''}</div><div class="pkt"><div class="row"><span class="live ${x.fresh ? 'new' : ''}">${x.tag}</span>${clock(x.end)}</div><h2>${esc(p.n)}</h2><p>Season ${p.se}, ${p.c.length} cards, ${p.c[p.c.length - 1].o === p.c[0].o ? p.c[0].o : `${p.c[p.c.length - 1].o} to ${p.c[0].o}`} overall. You own ${own}.</p>
  <div class="pkb">${x.f.map(f => `<button class="${f === 'one' || f === 'opt' ? 'go' : ''}" data-a="buyreal" data-k="${esc(p.id)}" data-f="${f}" ${S.mt < c[f] ? 'disabled' : ''} title="${esc(FORM[f][1](p))}"><b>${FORM[f][0]}</b><span>${fmt(c[f])} MT</span></button>`).join('')}</div>${packPrize(p)}${Drop.chip(p)}<button class="lnk" data-a="pkset" data-k="${esc(p.id)}">Odds and all ${p.c.length} cards</button></div></article>`;
}
let calOpen = false;
const heldBtn = ([k, n]) => `<button class="wtb" data-a="heldopen" data-k="${k}">${wrapArt(heldArt(heldP(k)), 'xs')}<span><b>${n} ${esc(heldName(heldP(k)))}${n > 1 ? 's' : ''} earned</b>${/!$/.test(k) ? 'Not for auction' : 'Open one'}</span></button>`;
A.heldall = () => modal(`<h2>Earned packs</h2><p>Packs with the crossed-out gavel come from agendas: their players stay with you and cannot be auctioned. Players from packs won in Unlimited and the other modes can.</p><div class="held-all">${Object.entries(S.held || {}).map(heldBtn).join('')}</div>`);
V.packs = () => {
  tick0(); const L = onSale(), held = Object.entries(S.held || {}), wait = held.length || S.free || optS().length || S.daily !== today();
  const core = p => `<article class="pk core" style="--a:${COREW[p.id][0]};--b:${COREW[p.id][1]}"><div class="pkw">${wrapArt(coreP(p))}</div><div class="pkt"><h3>${p.n}</h3><p>${p.k} cards · ${p.min?(p.k===3?"2":"2–3"):"1–2"} players plus consumables${p.min ? `, at least one ${GEMS[p.min][0]} or better` : ''}</p><div class="odds" role="img" aria-label="Pack odds">${Object.entries(p.odds).map(([g, w]) => `<i style="width:${w}%;background:${GEMS[g][1]}"></i>`).join('')}</div><details class="odl"><summary>Odds per standard player</summary>${Object.entries(p.odds).reverse().map(([g, w]) => `${GEMS[g][0]} ${w}%`).join('<br>')}</details><button class="go" data-a="buy" data-k="${p.id}" ${S.mt < p.c ? 'disabled' : ''}>${fmt(p.c)} MT</button></div></article>`;
  return `<div class="row sp pk-head"><h1 class="sr">Pack market</h1>${wait ? `<div class="wait">${S.daily !== today() ? `<button class="wtb" data-a="free">${wrapArt(coreP(FREE), 'xs')}<span><b>Daily free pack</b>Open it</span></button>` : ''}${S.free ? `<button class="wtb" data-a="freeD">${wrapArt(coreP(PACKS[1]), 'xs')}<span><b>${S.free} free Deluxe Pack${S.free > 1 ? 's' : ''}</b>Open one</span></button>` : ''}${Opt.waiting().join('')}${(held.length > 4 ? held.slice(0, 3) : held).map(heldBtn).join('')}${held.length > 4 ? `<button class="wtb" data-a="heldall"><span><b>${fmt(held.slice(3).reduce((a, [, n]) => a + n, 0))} more earned packs</b>See all</span></button>` : ''}</div>` : ''}<span class="row pk-set"><label class="row dim" style="gap:8px">Cutscenes <select id="cutm" aria-label="Cutscenes">${[['full', 'full'], ['short', 'short'], ['off', 'off']].map(([k, n]) => `<option value="${k}" ${(S.cut || 'full') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="row dim" style="gap:8px">Sound <input id="vol" type="range" min="0" max="1" step=".05" value="${Snd.vol()}" aria-label="Sound volume" style="width:110px;padding:0"></label></span></div>
  <section data-pane="On sale"><div class="pks">${Opt.sale().filter(x => x.k === 'week').map(Opt.shelf).join('')}${L.filter(x => !x.f.includes('opt')).sort((a, b) => !!b.fest - !!a.fest).map(packCard).join('')}${Opt.sale().filter(x => x.k !== 'week').map(Opt.shelf).join('')}</div></section>
  <section data-pane="Always available"><div class="pks three mt">${packsNow().map(core).join('')}</div>
  </section><section data-pane="Badges and shoes">${Gear.packs()}</section>${S.career && !Car.over() ? `<section data-pane="Release calendar"><div class="row sp"><h2>What comes next</h2><button data-a="go" data-k="career">Whole calendar</button></div><div class="cal mt">${Car.timeline().filter(x => x.d > Car.D()).flatMap(x => x.L.map(q => ({ ...q, d: x.d }))).slice(0, 18).map(q => `<button data-a="crpeek" data-k="${esc(q.p.id)}">${wrapArt(q.p, 'xs')}<span><b>${esc(q.p.n)}</b>Season ${Car.season(q.d)}${q.part > 1 ? `, part ${q.part}` : ''}<br>${q.d - Car.D() === 1 ? 'Tomorrow' : Car.short(q.d)}</span></button>`).join('')}</div></section>` : `<section data-pane="Release calendar"><div class="row sp"><h2>Release calendar</h2><button data-a="cal">${calOpen ? 'Show the next ones' : `Show all ${promos().length}`}</button></div><div class="cal mt">${promos().map(p => [p, dropDay(p)]).filter(([, d]) => d > 0).sort((a, b) => a[1] - b[1]).slice(0, calOpen ? 999 : 18).map(([p, d]) => `<button data-a="pkset" data-k="${esc(p.id)}">${wrapArt(p, 'xs')}<span><b>${esc(p.n)}</b>Season ${p.se}<br>${d === 1 ? 'Tomorrow' : new Date(mid() + d * DAY + HOUR * 2).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</span></button>`).join('')}</div></section>`}`;
};
After.packs = () => { $('#cutm').onchange = e => { S.cut = e.target.value; save(); }; $('#vol').onchange = e => { S.snd = +e.target.value; save(); Snd.play('packpreview-gold'); }; ['open-special-pack', 'open-pack'].forEach(n => Snd.vol() && Snd.load(n)); };
Object.assign(A, {
  shot: e => { const on = !e.classList.contains('big'); e.parentElement.querySelectorAll('.big').forEach(x => { x.classList.remove('big'); x.setAttribute('aria-pressed', false); }); e.classList.toggle('big', on); e.setAttribute('aria-pressed', on); if (on) e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); },
  cal: () => { calOpen = !calOpen; again(); }, sndoff: () => { S.snd = Snd.vol() ? 0 : .6; save(); },
  pkset: e => {
    const p = pk(e.dataset.k), own = p.c.filter(c => S.own[c.id]).length, x = onSale().find(y => y.p === p), c = costs(p), F = p.theme ? ['one', 'dlx', 'b10'] : ['one', 'dlx', 'b10', 'b20'], d = dropDay(p);
    modal(`<div class="row sp"><h2>${esc(p.n)}, Season ${p.se}</h2><span class="dim">${own} of ${p.c.length} collected${x ? '' : p.theme ? ', comes back as a season pack' : `, ${!d ? 'comes back on weekends' : `on sale ${d === 1 ? 'tomorrow' : `in ${d} days`}`}`}</span></div>${Real.strip(Real.shots(p.n, 'Season ' + p.se))}<div class="pkf">${F.map(f => `<div>${f === 'b10' || f === 'b20' ? boxArt(p, f === 'b10' ? 10 : 20) : wrapArt(p, f)}<b>${FORM[f][0]}</b><small>${esc(FORM[f][1](p))}</small>${x && x.f.includes(f) ? `<button class="${f === 'one' ? 'go' : ''}" data-a="buyreal" data-k="${esc(p.id)}" data-f="${f}" ${S.mt < c[f] ? 'disabled' : ''}>${fmt(c[f])} MT</button>` : `<span class="dim">${fmt(c[f])} MT</span>`}</div>`).join('')}</div>
    <div class="pko">${oddsTable(p)}<div>${packPrize(p)}<p class="dim">A pack holds five cards: one or two players, the rest shoes, badges, boosts, jerseys, courts, balls and logos. For the boxes the table shows the chance of at least one.</p><p class="holo-odds"><i></i><span>Every player in it can come out as a <b>Holo</b>: ${Mark.HOLO}% each, our number, as NBA 2K23 never told its own. Cards you pull are Original Owner cards and can be auctioned.</span></p></div></div><div class="cards mt">${p.c.map(c => card(c, { n: 1, cls: S.own[c.id] ? '' : 'no' })).join('')}</div>`);
  },
  buyreal: e => {
    const p = pk(e.dataset.k), f = e.dataset.f, x = onSale().find(y => y.p === p && y.f.includes(f)), c = costs(p)[f]; if (!x) { toast('That pack has just rotated out.', 1); return go('packs'); } if (S.mt < c) return; S.mt -= c; $('#modal').hidden = true; const P = Object.assign({ again: e }, p);
    if (f === 'opt') { S.mt += c; return A.optbuy({ dataset: { k: 'flash' } }); }
    if (f === 'one' || f === 'dlx') { num('pack'); return openPack(P, ripReal(p, f === 'dlx'), { pack: 1, market: 1 }); }
    const n = f === 'b10' ? 10 : 20, all = []; for (let i = 0; i < n; i++) all.push(...ripReal(p)); const half = p.c.slice(0, Math.ceil(p.c.length / 2)), top = f === 'b20' ? half[rnd(half.length)] : drawFrom(p); num('pack', n); openPack(P, all.concat(top), { box: n, top, market: 1 });
  }
});

// ---------- opening ----------
const CUTS = ['amethyst', 'diamond', 'pink', 'opal', 'dark'], isTop = c => !c.item && (CUTS.includes(c.g) || c.g === 'fa' && c.o >= 90), gq = c => c.g === 'fa' ? gemOf(c.o) : c.g;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, nap = ms => new Promise(r => setTimeout(r, ms));
// Sparks and shards on one canvas.
const Fx = {
  L: [], run: false, c: null, x: null, spr: {},
  size() { const c = this.c; c.width = innerWidth; c.height = innerHeight; },
  dot(col) { if (this.spr[col]) return this.spr[col]; const v = document.createElement('canvas'); v.width = v.height = 64; const x = v.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.22, col); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return this.spr[col] = v; },
  go() { if (this.run) return; this.run = true; let t0 = performance.now(); const f = t => { const d = Math.min(.05, (t - t0) / 1000), x = this.x; t0 = t; x.clearRect(0, 0, this.c.width, this.c.height); x.globalCompositeOperation = 'lighter'; this.L = this.L.filter(p => (p.l -= d) > 0); for (const p of this.L) { p.vx *= 1 - p.dr * d; p.vy = p.vy * (1 - p.dr * d) + p.gr * d; p.x += p.vx * d; p.y += p.vy * d; p.r += p.w * d; const a = Math.min(1, p.l / p.m * 1.6); x.globalAlpha = a; if (p.k) { x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.scale(1, Math.cos(p.r * 1.7)); x.fillStyle = p.c; x.beginPath(); x.moveTo(-p.s, p.s * .6); x.lineTo(p.s * .9, p.s * .2); x.lineTo(-p.s * .1, -p.s); x.fill(); x.restore(); } else x.drawImage(this.dot(p.c), p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); } x.globalAlpha = 1; if (this.L.length) requestAnimationFrame(f); else { this.run = false; x.clearRect(0, 0, this.c.width, this.c.height); } }; requestAnimationFrame(f); },
  burst(px, py, cols, n, o = {}) { if (calm()) return; for (let i = 0; i < n; i++) { const a = o.up ? -Math.PI / 2 + (Math.random() - .5) * (o.w || 1) : Math.random() * 6.283, v = (o.v || 500) * (.25 + Math.random()), m = (o.l || 1.3) * (.5 + Math.random() * .8); this.L.push({ x: px + (Math.random() - .5) * (o.sx || 0), y: py + (Math.random() - .5) * (o.sy || 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v, dr: o.dr === undefined ? 1.6 : o.dr, gr: o.g === undefined ? 260 : o.g, l: m, m, s: (o.s || 8) * (.4 + Math.random()), c: cols[i % cols.length], k: o.k && i % 3 < o.k, r: Math.random() * 6, w: (Math.random() - .5) * 9 }); } this.go(); }
};
const PAL = { gold: ['#ffd24a', '#fff3c0'], emerald: ['#2fbf71', '#b6ffd6'], sapphire: ['#3f7df0', '#bcd3ff'], ruby: ['#e03350', '#ffc0cb'], amethyst: ['#a45cf0', '#e5c8ff', '#6a2fd0'], diamond: ['#8fdcff', '#ffffff', '#3fb8ff'], pink: ['#ff6fc0', '#ffd4ec', '#ff2f98'], opal: ['#ff9ad8', '#9affea', '#c9a7ff', '#ffe99a', '#8fc4ff'], dark: ['#b25cff', '#ff4fb0', '#5a7bff', '#ffffff'] }, pal = g => PAL[g] || ['#c0c8d8', '#ffffff'];
const CUTBG = { amethyst: ['gem_amethyst', 'tx_gem'], diamond: ['gem_diamond', 'tx_diamond'], pink: ['gem_pink_diamond', 'tx_diamond'], opal: ['tx_opal', 'gem_galaxy_opal'], dark: ['gem_darkmatter', 'tx_nerve'] };

const Show = {
  el: null, busy: false, click: null,
  up() {
    if (!this.el) { const d = document.createElement('div'); d.id = 'show'; d.innerHTML = '<div class="sbg"></div><div class="sst"></div><canvas></canvas><div class="sui"></div>'; document.body.append(d); this.el = d; Fx.c = d.querySelector('canvas'); Fx.x = Fx.c.getContext('2d'); addEventListener('resize', () => Fx.size()); d.addEventListener('click', e => { if (!e.target.isConnected || e.target.closest('.sui')) return; if (this.click) this.click(e); }); d.addEventListener('pointermove', e => { d.style.setProperty('--mx', (e.clientX / innerWidth - .5).toFixed(3)); d.style.setProperty('--my', (e.clientY / innerHeight - .5).toFixed(3)); }); }
    this.el.hidden = false; this.el.className = ''; document.body.classList.add('noscroll'); Fx.size(); this.st = this.el.querySelector('.sst'); this.ui = this.el.querySelector('.sui'); this.bg = this.el.querySelector('.sbg'); this.ui.innerHTML = ''; this.st.innerHTML = ''; this.bg.innerHTML = ''; this.room = ''; this.click = null; this.leave = null; this.quick = false; Snd.on();
  },
  down() { if (!this.el) return; this.el.hidden = true; document.body.classList.remove('noscroll'); this.st.innerHTML = ''; this.click = null; this.leave = null; this.quick = false; Fx.L = []; (this.snd || []).forEach(s => s.end(200)); this.snd = []; },
  play(n, o) { const h = Snd.play(n, o); (this.snd = this.snd || []).push(h); return h; },
  theme(p) { this.bg.style.setProperty('--a', p.w ? p.w[0] : '#b49cff'); this.bg.style.setProperty('--b', p.w ? p.w[1] : '#1b1440'); if (p.n && p.w && this.room !== p.n) { this.room = p.n; this.bg.innerHTML = Studio.room(p); } },
  wait() { return new Promise(r => { this.click = e => { this.click = null; r(e); }; }); },
  // Circle, Escape: skips a scene, presses the button that leaves, or does what the screen set as its way out.
  exit() { if (this.skip) return this.skip(); const b = this.ui && [...this.ui.querySelectorAll('[data-pad=o]')].find(x => x.getClientRects().length); if (b) return b.click(); if (this.leave) this.leave(); },
  // A line at the bottom of a sealed pack: how to open it and how to go straight to the cards.
  sealed(t) { this.ui.innerHTML = `<span class="dim">${PadIcon('x')} ${t}</span><button data-pad="o">Skip to the cards</button>`; this.ui.firstElementChild.nextElementSibling.onclick = () => { this.quick = true; if (this.click) this.click({ target: this.el }); }; },

  // A sealed pack: tilts with the pointer, one click tears it.
  async pack(p) {
    const w = p.w ? p : coreP(p); this.theme(w); this.st.innerHTML = `<div class="spk" style="--a:${w.w[0]}"><i class="rays"></i><div class="lite"></div><i class="shock"></i><div class="p3"><div class="half t">${wrapArt(w, 'xl')}</div><div class="half b">${wrapArt(w, 'xl')}</div><i class="seam"></i></div></div>`; this.sealed('Tear the pack open'); Snd.warm(p.se ? 'open-special-pack' : 'open-pack', 'pack-flip-card-generic', 'level-up-overlay'); this.play('pack-open-cards-animate-on', { v: .7 });
    await this.wait(); this.ui.innerHTML = ''; if (this.quick) return; const k = this.st.querySelector('.spk'); this.play(p.se ? 'open-special-pack' : 'open-pack'); k.classList.add('rip'); await nap(calm() ? 60 : 420); const c = pal('gold').concat(w.w[0]); Fx.burst(innerWidth / 2, innerHeight * .3, c, 60, { up: 1, w: 2.2, v: 700, sx: 260 });
    await nap(calm() ? 60 : 900); this.flash(w.w[0]); Fx.burst(innerWidth / 2, innerHeight / 2, c, 90, { v: 900, k: 1, s: 11 }); await nap(160);
  },
  // The lid of the box swings back, the packs rise out of it in an arc of ten or two rings of ten, then the cards are dealt.
  async box(p, n, top) {
    const big = n > 10; this.theme(p); this.st.innerHTML = `<div class="sbx">${Studio.box(p, n, '', true)}</div>`; this.sealed('Open the box'); Snd.warm('box-open-large', 'all-cards-slide-out', 'flipall'); this.play('box-open-med-element');
    await this.wait(); this.ui.innerHTML = ''; if (this.quick) return; const b = this.st.querySelector('.sbx'); this.play('box-open-large', { len: big ? 6 : 4.5 }); b.classList.add('rip'); if (calm()) return nap(160);
    let skip = false; const stop = new Promise(r => { this.click = this.leave = () => { skip = true; this.click = this.leave = null; r(); }; }), rest = ms => skip ? 0 : Promise.race([nap(ms), stop]), cols = pal('gold').concat(p.w[0]);
    await rest(big ? 1700 : 1250); for (let i = 0; i < (big ? 3 : 2) && !skip; i++) { Fx.burst(innerWidth / 2, innerHeight * .52, cols, 45, { up: 1, w: 1.5, v: 1100, sx: 200, s: 10, k: 1 }); await rest(200); }
    const fly = document.createElement('div'), plain = Object.assign({}, p, { c: null }), W = Math.min(innerWidth * .4, 620), R = innerHeight; fly.className = 'fly'; fly.innerHTML = Array(n).fill(wrapArt(plain, 'xs')).join('') + (top ? wrapArt(Object.assign({}, p, { n: 'Topper', c: null }), 'xs tp-w') : ''); if (!skip) { this.st.append(fly); b.classList.add('low'); }
    const at = (i, t) => { if (!big) { const k = i - 4.5; return `translate(${k * W / 5}px,${-R * .2 + k * k * 7}px) rotate(${k * 5}deg) scale(1.35)`; } const ring = i < 10 ? 1 : 0, a = i % 10 / 10 * 6.283 + (ring ? t : -t) * 1.9; return `translate(${Math.cos(a) * W * (ring ? 1 : .62)}px,${-R * .13 + Math.sin(a) * R * (ring ? .24 : .13)}px) scale(${(1.05 + Math.sin(a) * .28) * (ring ? 1 : .85)})`; };
    [...fly.children].forEach((e, i) => { const tp = i === n, from = 'translate(0,60px) scale(.2)', go = tp ? 'translate(0,-13vh) scale(2)' : at(i, 0), F = [{ transform: from, opacity: 0 }, { transform: go, opacity: 1, offset: .32, easing: 'linear' }]; if (big && !tp) for (let t = 1; t < 6; t++) F.push({ transform: at(i, t / 6), offset: .32 + t * .09, easing: 'linear' }); F.push({ transform: tp ? go : big ? at(i, 1) : go, opacity: 1, offset: .86, easing: 'cubic-bezier(.6,0,.9,.4)' }, { transform: `translate(0,-13vh) scale(${tp ? 2.6 : .5})`, opacity: tp ? 1 : 0 }); if (!skip) e.animate(F, { duration: big ? 3400 : 2100, delay: tp ? 500 : i * (big ? 22 : 45), fill: 'both', easing: 'cubic-bezier(.2,.9,.3,1)' }); });
    await rest(big ? 3900 : 2450); this.click = this.leave = null; Fx.burst(innerWidth / 2, innerHeight * .38, cols, 110, { v: 1000, k: 1, s: 11 }); this.flash(p.w[0]); await nap(160);
  },
  flash(c = '#fff') { if (calm()) return; const f = document.createElement('div'); f.className = 'sfl'; f.style.background = `radial-gradient(#fff,${c})`; this.el.append(f); setTimeout(() => f.remove(), 700); },
  face(c, i, big) { const q = gq(c); return `<div class="fc ${isTop(c) ? 'top g-' + q : ''} ${big ? 'bigc' : ''}" data-i="${i}" tabindex="0" role="button" aria-label="Reveal card ${i + 1}" style="--c:${GEMS[q][1]};--d:${i * 70}ms"><div class="in"><div class="bk"></div><div class="ft"></div></div></div>`; },
  // Turns one face-down card over. Top cards play their cutscene first.
  async turn(e, c, isNew, quick) {
    if (e.dataset.on) return; e.dataset.on = 1; const mk = this.mk?.[+e.dataset.i] || '', foil = /h/.test(mk), q = gq(c), r = () => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
    if (isTop(c) && !quick && (S.cut || 'full') !== 'off') { this.busy = true; await this.cut(c, isNew, '', mk); this.busy = false; } else if (!quick) this.play(isTop(c) ? `pack-player-reveal-${{ pink: 'pink-diamond', opal: 'galaxy-opal', dark: 'dark-matter' }[q] || q}-hide` : ['gold', 'emerald', 'sapphire', 'ruby'].includes(q) ? `pack-player-flip-${q}` : 'pack-flip-card-generic', { v: .8 });
    e.querySelector('.ft').innerHTML = c.item ? Gear.face(c) + (c.look && isNew ? '<em class="nw">New</em>' : '') : card(c, { a: 'nop', mk }) + (isNew ? '<em class="nw">New</em>' : ''); if(!c.item)wantArt([c]); e.classList.add('on'); if (foil) e.classList.add('hol'); e.classList.remove('top'); if (!quick || isTop(c)) { const [x, y] = r(); setTimeout(() => Fx.burst(x, y, pal(q), quick ? 14 : GO.indexOf(q) > 4 ? 46 : 20, { v: 420, s: 7, k: 1 }), 180); }
    if (foil && !quick) { this.busy = true; if (!calm()) await nap(420); await this.holo(c, mk); this.busy = false; }
  },
  // A Holo gets a moment of its own.
  holo(c, mk) {
    const d = document.createElement('div'); d.className = 'hmo'; d.innerHTML = `<div class="hmo-c">${card(c, { a: 'nop', cls: 'big', mk })}</div><h1>Holo</h1><p>${c.o} ${esc(c.n)}. One in ${Math.round(100 / Mark.HOLO)} players from packs and rewards comes out like this.</p><button class="skp" data-pad="o">Continue</button>`; this.el.append(d); wantArt([c]);
    const s = this.play('universal-reward', { v: .7 }), P = ['#ff7ad0', '#7fe8ff', '#ffe98a', '#b69cff', '#ffffff']; this.flash('#ffb8f0'); [0, 260, 620].forEach((t, i) => setTimeout(() => d.isConnected && Fx.burst(innerWidth / 2, innerHeight * .42, P, 90, { v: 700 + i * 260, k: 2, s: 11, l: 1.7 }), t));
    return new Promise(done => { let out = false; const end = this.skip = () => { if (out) return; out = true; s.end(300); d.classList.add('bye'); setTimeout(() => d.remove(), 300); this.skip = null; if (this.rearm) this.rearm(); done(); }; d.addEventListener('click', e => { e.stopPropagation(); end(); }); });
  },
  async cards(p, cards, news, o) {
    const n = cards.length, box = n > 10; this.theme(p); const idx = cards.map((_, i) => i), top = box ? idx.filter(i => isTop(cards[i])) : idx, low = box ? idx.filter(i => !isTop(cards[i])) : [];
    if (box) { this.st.innerHTML = `<div class="wall"><h2>${esc(p.n)}, ${o.box} packs</h2><div class="wl1">${top.map((i, k) => this.face(cards[i], i, 1)).join('')}</div><div class="wl2">${low.map(i => this.face(cards[i], i)).join('')}</div></div>`; this.play('all-cards-slide-out'); const t = [...this.st.querySelectorAll('.wl2 .fc')]; await nap(600); this.play('flipall'); t.forEach((e, k) => setTimeout(() => this.turn(e, cards[+e.dataset.i], news[+e.dataset.i], 1), k * 45)); }
    else { this.st.innerHTML = `<div class="hand">${cards.map((c, i) => this.face(c, i, n < 3)).join('')}</div>`; this.play('pack-open-cards-animate-on', { v: .8 }); }
    const F = () => [...this.st.querySelectorAll(box ? '.wl1 .fc' : '.fc')], L = () => F().filter(e => !e.dataset.on);
    return new Promise(done => {
      // One after the other with their scenes, or all at once when the owner skips.
      let all = false; const turnAll = async () => { if (all || this.busy) return; all = true; bar(); for (const e of L()) { if (this.el.hidden) return; const c = cards[+e.dataset.i], q = this.quick; await this.turn(e, c, news[+e.dataset.i], q); if (!q) await nap(isTop(c) ? 250 : 170); } all = false; if (this.quick) this.play('flipall', { v: .7 }); bar(); };
      const bar = () => { const left = L().length; this.ui.innerHTML = left ? `<span class="dim">${left === 1 ? 'One card left' : `${left} cards to reveal`}</span>${all ? '' : '<button data-k="all" data-pad="t">Reveal all</button>'}<button data-k="end" data-pad="o">Skip to the result</button>` : this.sum(p, cards, news); const b = this.ui.querySelector('[data-k=all]'), z = this.ui.querySelector('[data-k=end]'); if (b) b.onclick = turnAll; if (z) z.onclick = () => { if (this.busy) return; this.quick = true; turnAll(); }; if (!left) { this.play('level-up-overlay', { v: .35, len: 2 }); this.bind(p, cards, done); } };
      const tap = async e => { if (this.busy || all) return; const f = e.target.closest('.fc'); if (!f || f.dataset.on) return; await this.turn(f, cards[+f.dataset.i], news[+f.dataset.i]); bar(); };
      const arm = () => { this.click = tap; }; arm(); this.next = () => { const e = L()[0]; if (e && !this.busy) tap({ target: e }); else if (!e && !all) done(); }; this.rearm = arm; bar(); if (this.quick) turnAll();
    });
  },
  sum(p, cards, news) {
    const players=cards.filter(c=>!c.item), items=cards.length-players.length; if(!players.length)return `<span><b>${items} cards added to your locker.</b></span><button class="go" data-k="done" data-pad="o">Done</button>`; const b = players.sort((a, c) => c.o - a.o || sum(c) - sum(a))[0], dup = cards.filter((c, i) => !news[i]), a = p.again, can = a && S.mt >= costs(p)[a.dataset.f] && a.dataset.f !== 'opt';
    return `<span><b>Best pull: ${b.o} ${esc(b.n)}, ${GEMS[b.g][0]}.</b> <span class="dim">${news.filter((x, i) => x && !cards[i].item).length} new players · ${items} other cards.${(k => k ? ` ${k} Holo${k > 1 ? 's' : ''}!` : '')(cards.filter((c, i) => /h/.test(this.mk?.[i] || '')).length)}</span></span><span class="row">${dup.length ? `<span class="dim">${dup.length} you already have: you choose which copy to keep next.</span>` : ''}${can ? `<button data-k="more" data-pad="s">Open another, ${fmt(costs(p)[a.dataset.f])} MT</button>` : ''}<button class="go" data-k="done" data-pad="o">Done</button></span>`;
  },
  bind(p, cards, done) {
    const u = this.ui, b = k => u.querySelector(`[data-k=${k}]`); b('done').onclick = () => done(); b('done').focus();
    if (b('more')) b('more').onclick = () => { done('more'); };
  },
  async run(p, cards, o = {}) {
    if (this.on) return; this.on = true; const seen = {}; this.news = cards.map(c => { if(c.look){const h=Looks.has(c.look,c.id)||seen[c.key];seen[c.key]=1;return !h;} if(c.item)return true; const had = (S.own[c.id] || 0) > 0 || seen[c.id]; seen[c.id] = 1; return !had; }); this.mk = cards.map(c => Mark.pull(c, o.market)); cards.forEach((c, i) => c.item ? Gear.collect(c) : add(c, this.mk[i], 1)); const foil = this.mk.filter(m => /h/.test(m)).length; if (foil) num('holo', foil); save(); hud(); let r; this.up();
    try { if (o.box) await this.box(p, o.box, o.top); else if (o.pack) await this.pack(p); r = await this.cards(p, cards, this.news, o); } finally { this.on = false; this.next = null; this.down(); go(view); }
    Keep.check(() => { if (r === 'more') A.buyreal(p.again); });
  },
  // ---------- cutscene ----------
  // Runs along the game's own reveal sound: a hit, hints that build up for ten seconds, silence, then the card.
  cut(c, isNew, title, mk) {
    const q = CUTS.includes(gq(c)) ? gq(c) : 'amethyst', full = (S.cut || 'full') === 'full' && !calm(), from = full ? 0 : 7.35, HIT = 9.95, B = CUTBG[q], P = pal(q), X = innerWidth / 2, Y = innerHeight / 2, best = SHOW.map(i => [c.a[i], ATT[i]]).sort((a, b) => b[0] - a[0]).slice(0, 5), d = document.createElement('div');
    d.className = `cut g-${q}`; d.style.setProperty('--c', GEMS[q][1]); d.innerHTML = `<div class="c1" style="background-image:url(look/fx/${B[0]}.webp)"></div><div class="c2" style="background-image:url(look/fx/${B[1]}.webp)"></div><div class="c3"></div><div class="c4"></div><div class="crt"></div><div class="vig"></div>${Studio.jumbo(c, TH(c))}<div class="crk"></div><div class="rv"></div><button class="skp" data-pad="o">Skip</button>`; this.el.append(d);
    const clu = d.querySelector('.clu'), say = (h, k = '') => { clu.innerHTML = `<div class="${k}">${h}</div>`; Studio.fitHint(clu); clu.querySelectorAll('img').forEach(i => i.complete || i.addEventListener('load', () => Studio.fitHint(clu))); }, snd = this.play(`pack-player-reveal-${{ pink: 'pink-diamond', opal: 'galaxy-opal', dark: 'dark-matter' }[q] || q}-show`, { at: from }), nm = c.n.indexOf(' ');
    return new Promise(done => {
      const T = []; let t0 = performance.now() - from * 1000, out = false, shown = false, raf = 0; const at = (s, f) => T.push([s, f]), kick = () => { d.classList.remove('kick'); void d.offsetWidth; d.classList.add('kick'); };
      const show = () => {
        if (shown) return; shown = true; d.classList.add('open'); clu.innerHTML = ''; this.flash(P[0]); kick();
        d.querySelector('.rv').innerHTML = `<div class="rvn"><small>${title ? esc(title) : GEMS[c.g][0]}</small><span>${esc(nm < 0 ? '' : c.n.slice(0, nm))}</span><b style="font-size:min(${(52 / Math.max(8, c.n.length - nm - 1)).toFixed(1)}vw,96px)">${esc(c.n.slice(nm + 1))}</b><p>${esc(TH(c))}${isNew === undefined ? '' : isNew ? ', new in your collection' : ', you had this one'}</p></div><div class="rvc">${card(c, { a: 'nop', cls: 'big', mk })}</div><div class="rvs">${best.map(([v, n], i) => `<div style="--i:${i}"><span>${n}</span><b>${v}</b><i style="--v:${v}%"></i></div>`).join('')}</div>`; d.querySelector('.skp').textContent = 'Continue'; wantArt([c]);
        Fx.burst(X, Y, P, 190, { v: 1300, k: 2, s: 15, l: 1.9, dr: 1.2 }); if (q === 'dark') this.shatter(d); if (c.o >= 99 || q === 'opal') [0, 1, 2, 3, 4].forEach(i => setTimeout(() => !out && Fx.burst(innerWidth * (.14 + .72 * Math.random()), innerHeight * (.15 + .3 * Math.random()), P, 60, { v: 520, s: 7, l: 1.6, g: 180 }), 500 + i * 520));
      };
      const end = () => { if (out) return; out = true; cancelAnimationFrame(raf); snd.end(350); this.play(`pack-player-reveal-${{ pink: 'pink-diamond', opal: 'galaxy-opal', dark: 'dark-matter' }[q] || q}-hide`, { v: .6 }); d.classList.add('bye'); setTimeout(() => d.remove(), 320); this.skip = null; if (this.rearm) this.rearm(); done(); };
      const skip = this.skip = () => { if (shown) return end(); const now = (performance.now() - t0) / 1000; if (now < HIT - .3) { snd.end(60); t0 = performance.now() - (HIT - .25) * 1000; T.length = 0; at(HIT, show); Object.assign(snd, this.play(`pack-player-reveal-${{ pink: 'pink-diamond', opal: 'galaxy-opal', dark: 'dark-matter' }[q] || q}-show`, { at: HIT - .25 })); clu.innerHTML = ''; } };
      d.addEventListener('click', e => { e.stopPropagation(); skip(); });
      if (full) { at(.05, () => { say(GEMS[q][0], 'slam'); kick(); Fx.burst(X, Y, P, 110, { v: 1000, k: 1, s: 12 }); }); at(2.5, () => { say(Studio.posHint(c), 'hpos'); kick(); }); at(4, () => { say(Studio.teamHint(c), 'hteam'); kick(); Fx.burst(X, Y, P, 40, { v: 700 }); }); at(5.5, () => { say(Studio.setHint(c), 'st'); kick(); }); at(7, () => { if (c.nn) say(esc(c.h), 'no ht'); else say('#' + c.j, 'no'); kick(); Fx.burst(X, Y, P, 50, { v: 800, k: 1 }); }); at(8.4, () => { d.classList.add('rise'); say(`${c.o}`, 'ov9'); Fx.burst(X, innerHeight, P, 130, { up: 1, w: .9, v: 1300, sx: innerWidth * .8, g: -120, dr: .6 }); }); }
      else { at(from + .05, () => { say(GEMS[q][0], 'slam'); kick(); }); at(8.5, () => d.classList.add('rise')); }
      at(9.35, () => { d.classList.add('dk'); clu.innerHTML = ''; }); at(HIT, show);
      const f = () => { const t = (performance.now() - t0) / 1000; while (T.length && T[0][0] <= t) T.shift()[1](); if (!out && T.length) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); const _ = setInterval(() => { if (out || shown) return clearInterval(_); if (document.hidden) f(); }, 400);
    });
  },
  shatter(d) { if (calm()) return; const s = document.createElement('div'); s.className = 'sht'; let h = ''; for (let i = 0; i < 26; i++) { const x = Math.random() * 100, y = Math.random() * 100, r = 9 + Math.random() * 13, a = Math.atan2(y - 50, x - 50); h += `<i style="clip-path:polygon(${[0, 1, 2].map(k => { const b = k * 2.1 + Math.random(); return `${(x + Math.cos(b) * r).toFixed(1)}% ${(y + Math.sin(b) * r * 1.5).toFixed(1)}%`; }).join(',')});--x:${(Math.cos(a) * 60).toFixed(0)}vw;--y:${(Math.sin(a) * 60).toFixed(0)}vh;--r:${(Math.random() * 300 - 150).toFixed(0)}deg;transform-origin:${x}% ${y}%"></i>`; } s.innerHTML = h; d.append(s); setTimeout(() => s.remove(), 1500); },
  // A cutscene on its own, for evolutions and picks.
  async solo(c, title) { if (this.on || !isTop(c) || (S.cut || 'full') === 'off') return; this.on = true; this.up(); this.bg.style.setProperty('--b', '#0b0917'); try { await this.cut(c, undefined, title); } finally { this.on = false; this.rearm = null; this.down(); } }
};
// Every way to get cards ends here. Without a list the pack rolls its own.
function openPack(p, cards, o) { const own = !cards; if (own) num('pack'); return Show.run(p, cards || rip(p), o || (own ? { pack: 1 } : {})); }
addEventListener('keydown', e => {
  if (!Show.el || Show.el.hidden || $('dialog[open]')) return; const sp = e.key === ' ' || e.key === 'Enter'; if (!sp && e.key !== 'Escape') return; if (Show.skip) { e.preventDefault(); e.stopPropagation(); return Show.skip(); }
  if (document.activeElement && document.activeElement.closest('.sui') && sp) return; e.preventDefault(); e.stopPropagation(); const f = document.activeElement; if (sp && f && f.matches('.fc,.ac')) return f.click(); if (!sp) return Show.exit(); if (Show.next) Show.next(); else if (Show.click && sp) Show.click({ target: Show.el });
}, true);
