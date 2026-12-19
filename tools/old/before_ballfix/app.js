'use strict';
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GEMS = { bronze: ['Bronze', '#b0713c'], silver: ['Silver', '#b9c0c9'], gold: ['Gold', '#e3b341'], emerald: ['Emerald', '#2fbf71'], sapphire: ['Sapphire', '#3f7df0'], ruby: ['Ruby', '#e03350'], amethyst: ['Amethyst', '#a45cf0'], diamond: ['Diamond', '#8fdcff'], pink: ['Pink Diamond', '#ff6fc0'], opal: ['Galaxy Opal', '#c9a7ff'], dark: ['Dark Matter', '#8a3df5'], fa: ['Free Agent', '#9fb3c8'] };
const GO = Object.keys(GEMS).filter(g => g !== 'fa'), POS = ['PG', 'SG', 'SF', 'PF', 'C'];
const TEX = { gold: 'gem', emerald: 'gem', sapphire: 'gem', ruby: 'gem', amethyst: 'gem', diamond: 'diamond', pink: 'holo', opal: 'opal', dark: 'dark' };
const TEAMS = '76ers,Bucks,Bulls,Cavaliers,Celtics,Clippers,Grizzlies,Hawks,Heat,Hornets,Jazz,Kings,Knicks,Lakers,Magic,Mavericks,Nets,Nuggets,Pacers,Pelicans,Pistons,Raptors,Rockets,Spurs,Suns,Thunder,Timberwolves,Trail Blazers,Warriors,Wizards'.split(',');
const ATT = ['Driving Layup', 'Post Fade', 'Post Hook', 'Post Moves', 'Draw Foul', 'Shot Close', 'Shot Mid', 'Shot 3pt', 'Free Throw', 'Ball Handle', 'Passing IQ', 'Passing Accuracy', 'Offensive Rebound', 'Defensive Rebound', 'Interior Defense', 'Perimeter Defense', 'Lateral Quickness', 'Pass Perception', 'Block', 'Steal', 'Defensive Consistency', 'Help Defense IQ', 'Standing Dunk', 'Driving Dunk', 'Speed', 'Speed With Ball', 'Acceleration', 'Vertical', 'Strength', 'Stamina', 'Hustle', 'Shot IQ', 'Offensive Consistency', 'Intangibles', '', 'Hands', 'Passing Vision'];
const SHOW = [7, 6, 5, 0, 23, 22, 9, 11, 15, 14, 18, 19, 12, 13, 24, 28];
const gemOf = o => o >= 99 ? 'dark' : o >= 97 ? 'opal' : o >= 95 ? 'pink' : o >= 92 ? 'diamond' : o >= 90 ? 'amethyst' : o >= 87 ? 'ruby' : o >= 84 ? 'sapphire' : o >= 80 ? 'emerald' : o >= 75 ? 'gold' : o >= 70 ? 'silver' : 'bronze';
const price = c => Math.round(({ bronze: 120, silver: 200, gold: 450, emerald: 900, sapphire: 2000, ruby: 4200, amethyst: 8500, diamond: 17000, pink: 36000, opal: 65000, dark: 110000, fa: 1500 }[c.g] * (1 + (c.o % 3) * .12)) / 10) * 10;
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, '').trim();
const rnd = n => Math.floor(Math.random() * n), today = () => new Date().toLocaleDateString('sv'), fmt = n => Math.round(n).toLocaleString('en-US');

var S, ALL = [], BY = {}, view = 'home', busy = false;
const fresh = () => ({ v: 2, name: 'MyTEAM', mt: 5000, tok: 0, xp: 0, own: {}, line: Array(13).fill(null), tt: [null, null, null], w: 0, l: 0, dom: {}, leg: {}, ttw: 0, ct: { w: 0, l: 0 }, lim: { wk: '', w: 0 }, daily: '', ag: {}, cnt: {}, sets: {}, market: null, lst: [], started: false, host: 13, free: 0 });
async function api(p, body, raw) {
  const r = await fetch('/api/' + p, { method: body !== undefined ? 'POST' : 'GET', headers: { 'X-MT': '1' }, body: body === undefined ? undefined : body instanceof Uint8Array ? body : JSON.stringify(body) });
  if (raw) { if (!r.ok) throw new Error(((await r.json().catch(() => 0)) || {}).error || 'Request failed'); return new Uint8Array(await r.arrayBuffer()); }
  const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Request failed'); return j;
}
let sv; const save = () => { clearTimeout(sv); sv = setTimeout(() => api('state', S).catch(e => toast('Could not save: ' + e.message, 1)), 250); };
function toast(m, er) { const t = $('#toast'); t.textContent = m; t.className = 'on' + (er ? ' er' : ''); clearTimeout(toast.t); toast.t = setTimeout(() => t.className = '', er ? 6000 : 2600); }
const SN = c => typeof c.s === 'number' ? SETN[c.s] : c.s || '', TH = c => { const n = SN(c), i = n.indexOf(' / '); return i < 0 ? n : n.slice(i + 3); };
OPP.forEach(c => { c.g = gemOf(c.o); c.s = 'Opponent'; });
function index() { ALL = window.CARDS; BY = {}; ALL.forEach(c => BY[c.id] = c); Object.entries(DB.st).forEach(([id, x]) => BY[id] && exact(BY[id], x)); }
const sum = c => c.k || (c.k = c.a.reduce((a, b) => a + b, 0)), plays = (c, p) => c.p === p || c.q === p, better = (a, b) => b.o - a.o || sum(b) - sum(a);
function exact(c, x) { if (x.a) { const t = c.base || c; Object.entries(x.a).forEach(([i, v]) => t.a[i] = v); c.k = 0; c.pa = 1; if (c.base) evolved(c); } }
// Tendencies, hot zones and animations: from the player's own game record, overridden by a pasted 2KDB page.
const SIG = Object.keys(META.F), TI = META.T, TL = Object.keys(TI);
const codeName = (l, v) => (DB.an && DB.an[l] && DB.an[l][v]) || (l === 'D' ? META.D[v] : META.N[l] && META.N[l][v]);
const nameCode = (l, n) => { for (const t of [DB.an && DB.an[l], l === 'D' ? META.D : META.N[l]]) for (const k in t || {}) if (t[k] === n) return +k; return -1; };
function extra(c) {
  const b = c.x >= 0 ? SRC[c.x] : null, p = DB.st[c.id] || {}; if (!b && !p.t && !p.g) return null;
  const o = { td: b ? [...b[0]].map(x => x.charCodeAt(0) - 40) : Array(99).fill(0), hz: p.z || (b ? b[1] : ''), sg: b ? b[2].slice() : null, dk: b ? b[3].slice() : null, names: p.g || null, et: !!(p.t || c.e), ea: !!(p.g || c.e), ez: !!(p.z || c.e) };
  if (p.t) Object.entries(p.t).forEach(([i, v]) => o.td[i] = v);
  if (p.g) { if (o.sg) SIG.forEach((l, i) => { const k = p.g[l] ? nameCode(l, p.g[l]) : -1; if (k >= 0) o.sg[i] = k; }); if (p.g.Dunks) { const d = p.g.Dunks.map(n => nameCode('D', n)); if (d.every(k => k >= 0)) o.dk = d; } }
  return o;
}
const forGame = c => { const e = extra(c); return e ? Object.assign({}, c, { td: e.td, hz: e.hz, sg: e.sg, dk: e.dk }) : c; };
// A pasted animations page of a card whose game record is known exactly teaches the names of its codes for every card.
function learn(c, g) { if (!c.e || !(c.x >= 0)) return; const b = SRC[c.x]; DB.an = DB.an || {}; const put = (l, k, n) => { (DB.an[l] = DB.an[l] || {})[k] = n; }; SIG.forEach((l, i) => { if (g[l]) put(l, b[2][i], g[l]); }); if (g.Dunks && g.Dunks.length === b[3].length) g.Dunks.forEach((n, i) => put('D', b[3][i], n)); }

// Dynamic duos: 122 pairs. Boosts come from cards.js or from a 2KDB page copied with its duo switch on (DB.st[id].d).
const MATE = {}; DUOS.forEach(([a, b]) => { MATE[a] = b; MATE[b] = a; });
const boost = id => BOOST[id] || (DB.st[id] && DB.st[id].d) || null, mate = c => BY[MATE[c.id]];
// What the ratings and badges add up to, learnt from exact cards (tools/ovr.js). Only differences are used.
const ovrRaw = c => { const w = OW[c.p], b = c.b || ''; let t = w[0], k = 1; for (let i = 0; i < 37; i++) if (i !== 34) t += c.a[i] / 10 * w[k++]; for (let g = 0; g < 4; g++) { let n = 0; for (let i = g * 16; i < g * 16 + 16; i++) n += +b[i] || 0; t += n / 10 * w[k++]; } return t; };
const gemFor = (c, o) => c.g === 'fa' ? 'fa' : GO.indexOf(gemOf(o)) > GO.indexOf(c.g) ? gemOf(o) : c.g;
function boosted(c) {   // a duo lifts ratings, badges, the overall and with it the gem
  const x = boost(c.id); if (!x || c.lift) return c; const a = c.a.slice(), b = [...(c.b || '')]; for (const i in x.a) a[i] = Math.min(99, a[i] + x.a[i]); for (const i in x.b) if (b.length) b[i] = Math.min(4, +b[i] + x.b[i]);
  const n = Object.assign({}, c, { a, b: b.join(''), k: 0 }), o = x.o || Math.min(99, c.o + Math.max(1, Math.round(ovrRaw(n) - ovrRaw(c)))); return Object.assign(n, { o: Math.max(c.o, o), g: gemFor(c, Math.max(c.o, o)), lift: { o: c.o, g: c.g } });
}
const lineC = () => { const L = mine(13); return L.map(c => paired(c, L) ? boosted(c) : c); };
const paired = (c, L) => !!MATE[c.id] && L.some(x => x && x.id === MATE[c.id]), activeDuos = () => DUOS.filter(d => d.every(i => S.line.includes(i)));
const onFloor = L => L.map(c => paired(c, L) && boost(c.id) ? Object.assign({}, c, { mate: MATE[c.id], duo: boosted(c) }) : c);   // live games: only while both are on the court
const inGame = L => L.map(c => S.duo !== false && paired(c, L) ? boosted(c) : c);                                                   // NBA 2K23: fixed for the whole game
function startDuo(d) {   // puts both in the starting five, moves the players they replace to the bench
  const L = S.line, low = () => { let k = -1; for (let i = 5; i < 13; i++) { if (!L[i]) return i; if (!d.includes(L[i]) && (k < 0 || BY[L[i]].o < BY[L[k]].o)) k = i; } return k; };
  d.forEach(id => { L.forEach((x, i) => { if (x && BY[x].n === BY[id].n) L[i] = null; }); });
  d.forEach(id => { const c = BY[id], k = [c.p, c.q, 0, 1, 2, 3, 4].find(p => p !== undefined && !d.includes(L[p])), out = L[k]; L[k] = id; if (out) { const j = low(); if (j >= 0 && (!L[j] || BY[L[j]].o <= BY[out].o)) L[j] = out; } });
  for (let p = 0; p < 5; p++) if (!L[p]) { const b = [5, 6, 7, 8, 9, 10, 11, 12].filter(i => L[i]).sort((x, y) => plays(BY[L[y]], p) - plays(BY[L[x]], p) || BY[L[y]].o - BY[L[x]].o)[0]; if (b) { L[p] = L[b]; L[b] = null; } }
}

// ---------- card art and exact stats, read from 2KDB one page at a time as they are needed ----------
let DB = { v: 3, art: {}, st: {}, sets: {} }, jobs = [], working = false, dead = false, dbt;
const saveDB = () => { clearTimeout(dbt); dbt = setTimeout(() => api('cache', DB).catch(() => { }), 1500); };
const setPath = i => { const [a, b] = SETN[i].split(' / '); const e = x => encodeURIComponent(x.replace(/ /g, '_')); return `/collections/23/${e(a)}/${e(b)}`; };
function want(key) { if (S.online !== true || dead) return; const i = jobs.indexOf(key); if (i >= 0) jobs.splice(i, 1); jobs.unshift(key); if (jobs.length > 80) jobs.length = 80; work(); }
const wantArt = cs => cs.slice().reverse().forEach(c => { if (c && typeof c.s === 'number' && !DB.art[c.id] && !DB.sets[c.s]) want('s' + c.s); });
const wantStats = cs => cs.slice().reverse().forEach(c => { if (c && c.id[0] === 'K' && !DB.st[c.id]) want('p' + c.id); });
async function work() {
  if (working) return; working = true;
  while (jobs.length && !dead) {
    const k = jobs.shift(), set = k[0] === 's', i = k.slice(1);
    try {
      const path = set ? setPath(+i) : '/player/' + i.slice(1), h = new TextDecoder().decode(await api('2kdb?p=' + encodeURIComponent(path), undefined, true)), d = new DOMParser().parseFromString(h, 'text/html');
      if (set) { const art = setArt(d); Object.assign(DB.art, art); DB.sets[i] = 1; Object.keys(art).forEach(paintArt); } else { const x = cardPage(d); if (x) { DB.st[i] = x; if (BY[i]) exact(BY[i], x); if (x.img && !DB.art[i]) { DB.art[i] = x.img; paintArt(i); } delete x.img; const w = $('#modal [data-stats="' + i + '"]'); if (w) w.innerHTML = stats(BY[i]); } }
      saveDB(); work.bad = 0;
    } catch (e) { if (/HTTP (403|429|503)/.test(e.message)) { dead = e.message; jobs = []; S.online = false; save(); break; } if ((work.bad = (work.bad || 0) + 1) >= 3) { dead = e.message || 'unknown error'; jobs = []; toast('2KDB did not answer the launcher (' + dead + '). You can still copy a 2KDB page and paste it here.', 1); } }
  } working = false;
}
// Fallback: a set or card page copied in the browser and pasted anywhere in the launcher.
document.addEventListener('paste', e => {
  if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; const h = e.clipboardData.getData('text/html'); if (!h) return;
  const d = new DOMParser().parseFromString(h, 'text/html'), txt = e.clipboardData.getData('text/plain') || '', art = setArt(d), ids = Object.keys(art).filter(i => BY[i]);
  const g = [...d.querySelectorAll('img')].map(i => /^\(\w+\) (.+) \((\d+) OVR\)$/.exec(i.alt || '')).find(Boolean), th = [...d.querySelectorAll('a[href*="/collections/23/"]')].map(a => a.textContent.trim());
  const bo = c => c.base ? c.base.o : c.o, same = g ? ALL.filter(c => norm(c.n) === norm(g[1] === 'Ming Yao' ? 'Yao Ming' : g[1])) : [], got = [];
  // With the duo switch on, the page can show a higher overall and gem than the card has. Then the set on the page decides.
  const fit = c => (th.includes(TH(c)) ? 2 : 0) + (bo(c) === +g[2] ? 1 : 0), c = same.filter(c => bo(c) === +g[2] || MATE[c.id] && th.includes(TH(c)) && bo(c) < +g[2]).sort((a, b) => fit(b) - fit(a) || bo(b) - bo(a))[0];
  if (c && th.length) {
    const x = cardPage(d), t = tendPage(txt), m = animPage(txt), z = zonePage(d), du = duoPage(d), st = DB.st[c.id] = DB.st[c.id] || {}, big = [...d.querySelectorAll('img')].find(i => /OVR\)$/.test(i.alt || ''));
    if (big && keepArt(c.id, pic(big))) { paintArt(c.id); got.push('art'); }
    if (x) { if (du) Object.entries(du.a).forEach(([i, v]) => { if (x.a[i]) x.a[i] -= v; }); st.a = x.a; exact(c, st); got.push('ratings'); } if (du && MATE[c.id]) { if (+g[2] > bo(c)) du.o = +g[2]; st.d = du; got.push('duo boost'); } if (t) { st.t = t; got.push('tendencies'); tab = 'tend'; } if (m) { st.g = m; learn(c, m); got.push('animations'); tab = 'anim'; } if (z) { st.z = z; got.push('hot zones'); }
    if (x && !t && !m) tab = 'rate'; if (!Object.keys(st).length) delete DB.st[c.id];
  }
  ids.forEach(i => { if (keepArt(i, art[i])) paintArt(i); }); if (!got.length && !ids.length) return toast('No cards found in that paste. Copy a 2KDB set page or card page.', 1);
  const tip = c && got.includes('ratings') && MATE[c.id] && !boost(c.id) ? ' For its duo boost, flip the Dynamic Duo switch on that page and copy it again.' : '';
  saveDB(); if (got.length && !$('#modal').hidden && !$('#modal').dataset.lock) A.view({ dataset: { id: c.id } }, true); toast(got.length ? `${c.o} ${c.n}: ${got.join(', ')} loaded.${tip}` : `Art loaded for ${ids.length} card${ids.length > 1 ? 's' : ''}.`);
});
const lines = t => t.split(/\n/).map(x => x.trim()).filter(Boolean);
function tendPage(t) { const L = lines(t), o = {}; L.forEach((l, i) => { let m = /^(\d{1,3})\s+(.+)$/.exec(l), n = m ? m[2] : l, v = m ? m[1] : L[i - 1]; if (TI[n] !== undefined && /^\d{1,3}$/.test(v || '') && +v <= 100) o[TI[n]] = +v; }); return o[TI['Pass Interception']] !== undefined && o[TI['Play Discipline']] !== undefined && Object.keys(o).length > 60 ? o : null; }
const BK = {}; const nk = t => t.toLowerCase().replace(/[^a-z0-9]/g, '');
// Boosts shown while the page's duo switch is on: "+5" after a rating, "+ 1" on a badge.
function duoPage(d) {
  const o = { a: {}, b: {} }, N = t => +((/^\+\s?(\d{1,2})$/.exec((t || '').trim()) || [])[1] || 0);
  d.querySelectorAll('p').forEach(p => { const i = ATT.indexOf(p.textContent.trim()), v = i >= 0 && p.textContent.trim() && p.nextElementSibling ? N(p.nextElementSibling.textContent) : 0; if (v) o.a[i] = v; });
  d.querySelectorAll('span').forEach(s => { const v = N(s.textContent); if (!v || v > 4) return; for (let e = s, k = 0; e && k < 7; k++, e = e.parentElement) { const i = BK[nk(e.textContent.replace(/\+\s?\d/g, ''))]; if (i !== undefined) { o.b[i] = v; break; } } });
  return Object.keys(o.a).length + Object.keys(o.b).length ? o : null;
}
function animPage(t) { const L = lines(t), keys = SIG.concat('Dunks'), stop = /^(SHOOTING|POST|DRIBBLE|MISC|FINISHING|DEFENSE|Copyright.*|2KDB.*|Home|About Us)$/, o = {}; L.forEach((l, i) => { if (!keys.includes(l) || o[l]) return; const v = []; for (let k = i + 1; k < L.length && !keys.includes(L[k]) && !stop.test(L[k]); k++) v.push(L[k].replace(/\u043e/g, 'o')); if (v.length) o[l] = l === 'Dunks' ? (v[0] === 'None' ? [] : v.slice(0, 15)) : v[0]; }); return o['Upper Release'] && o['Layup Package'] && Object.keys(o).length > 15 ? o : null; }
function zonePage(d) { const v = [...d.querySelectorAll('svg')].find(s => s.getAttribute('viewBox') === '0 0 300 250'); if (!v) return null; const f = [...v.querySelectorAll('polygon, path')].slice(0, 15).map(p => ({ '#2196f3': 0, '#303236': 1, '#e91e63': 2 })[(p.getAttribute('fill') || '').toLowerCase()]); if (f.length < 15 || f.some(x => x === undefined)) return null; f.splice(9, 1); return f.join(''); }
const okImg = u => /^https:\/\/img\.2kdb\.net\//.test(u || '') ? u : '', px = u => +((/\/s:(\d+):/.exec(u || '') || [])[1] || 0);
// The sharpest version a picture offers. 2KDB pages also carry tiny thumbnails of other cards, which are ignored.
const pic = i => [i.getAttribute('src'), ...(i.getAttribute('srcset') || '').split(/,\s+/).map(x => x.trim().split(' ')[0])].filter(okImg).sort((x, y) => px(y) - px(x))[0] || '';
const keepArt = (id, u) => { if (!u || (px(u) && px(u) < 200) || px(u) < px(DB.art[id])) return false; DB.art[id] = u; return true; };
function cleanDB() {
  Object.keys(DB.art).forEach(i => { if (px(DB.art[i]) && px(DB.art[i]) < 200) delete DB.art[i]; });
  const ov = DB.v || 1; if (ov < 2) { Object.values(DB.st).forEach(x => { const a = x.a || {}; [a[17], a[20], a[25], a[26]] = [a[20], a[17], a[26], a[25]]; delete x.b; delete x.img; }); }
  if (ov < 3) { Object.values(DB.st).forEach(x => { if (x.a) [x.a[20], x.a[21]] = [x.a[21], x.a[20]]; }); DB.v = 3; saveDB(); }
}
function setArt(d) { const o = {}; d.querySelectorAll('a[href*="/player/"]').forEach(a => { const i = a.querySelector('img'), u = i && pic(i); if (u && !(px(u) && px(u) < 200)) o['K' + a.getAttribute('href').split('/').pop()] = u; }); return o; }
function cardPage(d) {
  const a = {}; d.querySelectorAll('p').forEach(p => { const v = p.previousElementSibling && p.previousElementSibling.textContent.trim(), i = ATT.indexOf(p.textContent.trim()); if (i >= 0 && /^\d\d$/.test(v)) a[i] = +v; });
  if (Object.keys(a).length < 25) return null;
  const g = [...d.querySelectorAll('img')].find(i => /OVR\)$/.test(i.alt || '')); return { a, img: g ? pic(g) : '' };
}
function paintArt(id) { document.querySelectorAll(`.card[data-id="${id}"]`).forEach(e => { const o = e.querySelector('.art'); if (o) o.remove(); e.insertAdjacentHTML('beforeend', artTag(id)); }); }
const artTag = id => DB.art[id] ? `<img class="art" alt="" loading="lazy" src="${esc(DB.art[id])}" referrerpolicy="no-referrer" onerror="this.remove()">` : '';
const owned = () => Object.keys(S.own).filter(i => S.own[i] > 0 && BY[i]).map(i => BY[i]);
const add = c => { S.own[c.id] = (S.own[c.id] || 0) + 1; };
const cnt = (k, n = 1) => S.cnt[k] = (S.cnt[k] || 0) + n;
const lineOvr = L => { const c = L.filter(Boolean).map(i => BY[i] || i); if (!c.length) return 0; const w = c.map((_, i) => i < 5 ? 3 : 1); return Math.round(c.reduce((a, x, i) => a + x.o * w[i], 0) / w.reduce((a, b) => a + b)); };

function card(c, o = {}) {
  const [, col] = GEMS[c.g], i = c.n.indexOf(' '), gi = { pink: 'elite_diamond', opal: 'elite_diamond', dark: 'elite_diamond' }[c.g] || c.g, n = S.own[c.id] || 0;
  const ev = evoOf(c), up1 = c.lift || (c.base && !c.lift ? c.base : null);
  return `<button class="card ${up1 ? 'lifted' : ''} ${TEX[c.g] === 'gem' ? 'tint' : ''} ${GO.indexOf(c.g) >= 7 ? 'foil f-' + c.g : ''} ${o.sm ? 'sm' : ''} ${o.cls || ''}" data-a="${o.a || 'view'}" data-id="${esc(c.id)}" ${o.x || ''} aria-label="${esc(c.n)}, ${c.o} overall, ${GEMS[c.g][0]}" style="--c:${col};${TEX[c.g] ? `--tex:url(art/tex_${TEX[c.g]}.jpg)` : ''}">
  <span class="num">${c.j}</span><img class="logo" alt="" src="art/${c.t < 30 ? 'logo' + c.t : 'myteam'}.png"><span class="ov">${c.o}</span><span class="po">${POS[c.p]}${c.q !== undefined ? '/' + POS[c.q] : ''}</span>${['bronze', 'silver'].includes(c.g) ? '' : `<img class="gem" alt="" src="art/gem_${gi}.png">`}
  <span class="nm"><small>${esc(i < 0 ? '' : c.n.slice(0, i))}</small><b>${esc(i < 0 ? c.n : c.n.slice(i + 1))}</b><i>${esc(TH(c))}</i></span>${artTag(c.id)}${up1 ? `<span class="lift"><b>${c.o}</b>${c.lift ? 'Duo' : 'Evolved'}</span>` : ''}${ev ? `<span class="bolts" aria-label="Evolution ${ev.l} of ${ev.s.length}">${ev.s.map((_, i) => `<i class="${i < ev.l ? 'on' : ''}"></i>`).join('')}</span>` : ''}${o.n && n > 1 ? `<span class="x">x${n}</span>` : ''}</button>`;
}

// ---------- packs ----------
const PACKS = [
  { id: 'base', n: 'Base Pack', c: 1500, k: 5, tex: 'back', odds: { gold: 46, emerald: 26, sapphire: 16, ruby: 8, amethyst: 2.7, diamond: 1.1, pink: .2 } },
  { id: 'deluxe', n: 'Deluxe Pack', c: 5000, k: 5, tex: 'gem', odds: { gold: 22, emerald: 33, sapphire: 23, ruby: 13, amethyst: 5.5, diamond: 2.8, pink: .5, opal: .15, dark: .05 }, min: 'sapphire' },
  { id: 'diamond', n: 'Diamond Pack', c: 14000, k: 5, tex: 'diamond', odds: { emerald: 22, sapphire: 34, ruby: 24, amethyst: 11, diamond: 6.5, pink: 1.6, opal: .6, dark: .3 }, min: 'amethyst' },
  { id: 'end', n: 'End Game Pack', c: 45000, k: 3, tex: 'dark', odds: { ruby: 25, amethyst: 30, diamond: 28, pink: 10, opal: 4.5, dark: 2.5 }, min: 'diamond' }];
const FREE = { id: 'free', n: 'Daily Free Pack', c: 0, k: 3, tex: 'holo', odds: PACKS[0].odds, min: 'emerald' };
const pool = {}; const poolOf = g => pool[g] && pool[g].n === ALL.length ? pool[g].c : (pool[g] = { n: ALL.length, c: ALL.filter(c => c.g === g) }).c;
function roll(odds, min) { let e = Object.entries(odds); if (min) e = e.filter(([g]) => GO.indexOf(g) >= GO.indexOf(min)); let t = e.reduce((a, b) => a + b[1], 0) * Math.random(); for (const [g, w] of e) if ((t -= w) <= 0) return g; return e[e.length - 1][0]; }
function rip(p) { const r = []; for (let i = 0; i < p.k; i++) { const c = poolOf(roll(p.odds, i === p.k - 1 ? p.min : null)); r.push(c[rnd(c.length)]); } return r.sort((a, b) => a.o - b.o); }
// Opening a pack, its animation and the packs page: packs.js

// ---------- modes ----------
const bestFive = (cards, n = 10) => { const s = cards.slice().sort(better), r = [], used = new Set(); for (let k = 0; k < Math.ceil(n / 5); k++) for (let p = 0; p < 5; p++) { const c = s.find(x => !used.has(x.id) && !r.some(y => y.n === x.n) && plays(x, p)) || s.find(x => !used.has(x.id) && !r.some(y => y.n === x.n)); if (c) { used.add(c.id); r.push(c); } } return r.slice(0, n); };
let legends; const LEG = () => legends || (legends = [...new Set(OPP.filter(c => c.t >= 30 && c.t < 255).map(c => c.t))].map(t => ({ t, cards: bestFive(OPP.filter(c => c.t === t), 13) })).filter(x => x.cards.length >= 8).map(x => ({ ...x, o: lineOvr(x.cards), name: 'Team ' + x.cards.slice().sort((a, b) => b.o - a.o)[0].n })).sort((a, b) => a.o - b.o).slice(-30));
const week = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.toLocaleDateString('sv'); };
const RULES = [['Starters must all be Ruby or lower', c => GO.indexOf(c.g) <= 5], ["Starters must come from the '23 NBA sets", c => SN(c).startsWith("'23 NBA")], ['Starters must come from the All-Time sets', c => SN(c).startsWith('All-Time')], ['Starters must all be 88 overall or lower', c => c.o <= 88], ['Starters must all have 75 or better three-point shooting', c => c.a[7] >= 75], ['Starters must be Sapphire or Emerald', c => ['sapphire', 'emerald'].includes(c.g)]];
const rule = () => RULES[Math.floor(Date.parse(week()) / 6048e5) % RULES.length];
const rivals = (lo, hi, n) => { const c = ALL.filter(x => x.o >= lo && x.o <= hi); const r = []; for (let i = 0; i < n; i++) { let p = c.filter(x => x.p === i % 5 && !r.some(y => y.n === x.n)); if (!p.length) p = c.length ? c : ALL; r.push(p[rnd(p.length)]); } return r; };
const mine = n => S.line.slice(0, n).filter(Boolean).map(i => BY[i]).filter(Boolean);
function ready(n = 5) { if (mine(5).length < 5) { toast('Fill your five starters first.', 1); go('lineup'); return false; } return true; }

const CTN = ['Buzzer Beaters', 'Last Shot Crew', 'Fourth Quarter Kings', 'Ice in the Veins', 'Deep Range Squad', 'Shot Clock Killers'];
function setup(m) {
  let opp, size = 5, poss, per = 4, base, tok, done;
  if (m.k === 'dom') { const z = Math.floor(m.t / 100); opp = squad(m.t % 100, z); poss = 50; base = [900, 1400, 2000][z]; tok = [3, 5, 8][z]; }
  if (['spot', 'flash', 'wk', 'boss'].includes(m.k)) ({ opp, poss, per, base, tok } = eventGame(m.k, m.t));
  if (m.k === 'leg') { opp = LEG().find(x => x.t === m.t); poss = 50; base = 1800; tok = 8; }
  if (m.k === 'ct') { const o = Math.max(74, Math.min(98, lineOvr(S.line) - 1 + Math.min(4, S.ct.run || 0))); opp = { name: CTN[(S.ct.w + S.ct.l) % CTN.length], cards: rivals(o - 2, o + 1, 13) }; poss = 26; per = 1; base = 800; tok = 4; }
  if (m.k === 'lim') { const o = Math.min(96, 80 + S.lim.w * 2); opp = { name: 'Limited Rival', cards: rivals(o - 2, o + 2, 13) }; poss = 44; per = 2; base = 1200; tok = 6; }
  if (m.k === 'tt') { const a = Math.round(S.tt.reduce((x, i) => x + BY[i].o, 0) / 3); const mn = S.tt.map(i => BY[i].n); opp = { name: 'Triple Threat Crew', cards: rivals(a - 3, a + 1, 40).filter(c => !mn.includes(c.n)).slice(0, 3) }; for (let i = 1; opp.cards.length < 3 && i < 30; i++) opp.cards = opp.cards.concat(rivals(a - 3 - i, a + 1, 15).filter(c => !mn.includes(c.n) && !opp.cards.some(x => x.n === c.n))).slice(0, 3); size = 3; poss = 60; per = 1; base = 500; tok = 2; }
  const me = { name: S.name, cards: (size === 3 ? S.tt.map(i => BY[i]) : mine(13)).map(tuned) };
  opp = Object.assign({}, opp, { cards: opp.cards.map(asBase) }); opp = Object.assign({}, opp, { cards: onFloor(size === 5 ? full13(opp.cards) : opp.cards) }); me.cards = onFloor(me.cards); const ev = eventBy(m.k); return { m, opp, size, poss, per, base, tok, me, eid: ev && ev.id, to: size === 3 ? 21 : 0, ct: m.k === 'ct' };
}
function preview(m) {
  if (m.k === 'tt') { if (S.tt.some(i => !BY[i])) { toast('Pick three players for Triple Threat first.', 1); return; } } else if (!ready()) return;
  if (m.k === 'lim' && !mine(5).every(rule()[1])) { toast(rule()[0] + '. Change your lineup to enter.', 1); return; }
  const no = eventBlock(m.k, m.t); if (no) { toast(no, 1); return; }
  const G = setup(m), row = c => `<div class="row" style="gap:8px;flex-wrap:nowrap;justify-content:center">${c.slice(0, G.size).map(x => card(x.duo || x, { sm: 1 })).join('')}</div>`;
  modal(`<div class="row sp"><h2>${esc(G.me.name)} vs ${esc(G.opp.name)}</h2><button data-a="close">Back</button></div><div class="grid mt" style="overflow:auto">${row(G.me.cards)}<p style="text-align:center;max-width:none;margin:0">${lineOvr(G.me.cards.map(x => x.duo || x))} overall against ${lineOvr(G.opp.cards.map(x => x.duo || x))} overall</p>${row(G.opp.cards)}</div>
  <div class="grid g2 mt"><div class="box"><h3>Coach it here</h3><p>Plays out live from the real card ratings. ${G.ct ? 'One quarter, four-point shots, sudden death if it is level.' : G.size === 3 ? 'First to 21, baskets count one and two.' : 'You set the tactics each quarter.'}</p><button class="go" data-a="sim">Tip off</button></div>
  <div class="box"><h3>Play it in NBA 2K23</h3><p>${G.size === 3 ? 'Puts all six players into the game and takes you straight into a three-on-three on the blacktop, first to 21. You are the Ballerz. The score and stats are read at the end.' : G.ct ? 'Starts five-on-five on the real Clutch Time court with the four-point line. After five minutes of the first quarter the launcher stops the game. If it is level, the first bucket wins.' : `Puts your lineup on the ${TEAMS[hostFor(m)]} and theirs on the ${TEAMS[awayFor(m)]}, and takes you straight into the game. The score and stats are read after the buzzer.`}</p>${G.size === 5 && !G.ct ? lookLine(hostFor(m)) : ''}<button class="go" data-a="ingame">Play this game</button> <button data-a="score">Enter final score</button></div></div>`);
  A.sim = () => live(G); A.ingame = () => ingame(G); A.score = () => manual(G);
}
const hostFor = m => m.k === 'dom' && m.t % 100 === S.host ? (S.host + 1) % 30 : S.host;
const awayFor = m => m.k === 'dom' ? m.t % 100 : [28, 4, 1].find(t => t !== hostFor(m));
const CTCOURT = 202;   // row of the Clutch Time arena in the game's own arena table
const ttFill = L => pickBy(dayNo(), ALL.filter(c => c.o <= 74 && c.r >= 0 && !L.some(x => x.n === c.n)), 7);   // seven low cards, so the six chosen ones lead the list on the Blacktop screen
const gameJob = (G, id, x) => Object.assign(G.size === 3 ? { id, mode: 'tt', left: 0, right: 0, me: G.me.cards.map(c => c.n), opp: G.opp.cards.map(c => c.n) } : { id, mode: G.ct ? 'ct' : '', left: awayFor(G.m), right: hostFor(G.m), me: ((S.pend && S.pend.id === id && S.pend.me) || S.line).map(i => BY[i]).filter(Boolean).map(c => c.n), opp: G.opp.cards.map(c => c.n) }, x || {});
const howTo = G => G.size === 3 ? 'In NBA 2K23 open Play Now, Blacktop, Three vs Three. All six players are on the 76ers: give yours to the Ballerz on the right.' : `In NBA 2K23 choose Play Now and pick the ${TEAMS[hostFor(G.m)]} against the ${TEAMS[awayFor(G.m)]}.${G.ct ? ' Play five minutes of the first quarter. If it is level then, the next bucket wins.' : ''} If your players don't show, load the default roster in the game's Roster menu.`;
async function ingame(G, sure) {
  if (busy) return; busy = true;
  try {
    const inf = await api('info').catch(() => ({}));
    if (inf.running) {
      if (!sure) { busy = false; modal('<h2>NBA 2K23 is open</h2><p>It reads the teams only when it starts, so it has to close first. Finish anything you want to keep there.</p><div class="row mt"><button class="go" data-a="closeplay">Close it and start this game</button><button data-a="close">Cancel</button></div>'); A.closeplay = () => ingame(G, 1); return; }
      modal('<h2>Closing NBA 2K23</h2><p>One moment.</p>'); const c = await api('closegame', {}); if (!c.ok) throw new Error('NBA 2K23 did not close. Quit it yourself, then try again.');
    }
    modal(`<h2>Preparing both ${G.size === 3 ? 'trios' : 'teams'}</h2><p>Writing ${G.size === 3 ? 'all six cards' : 'your lineup and the opponent'} into NBA 2K23. This takes up to half a minute.</p>`); await new Promise(r => setTimeout(r, 80));
    // Extra faces (community scans) are put into unused slots the first time one of them is needed.
    const mineL = G.size === 3 ? G.me.cards : mine(13).map(tuned); let X; const need = L => L.some(c => c.r < 0 && XFACES[faceKey(c.n)]); if (need(mineL) || need(G.opp.cards)) try { await api('faces', {}); X = { FACES: Object.assign({}, FACES, XFACES), DONOR }; } catch (e) { toast(/not found/.test(e.message) ? 'Close the launcher and open it again to use the new faces.' : 'New faces not added: ' + e.message, 1); await new Promise(r => setTimeout(r, 3000)); }
    const me = inGame(mineL).map(forGame), opp = inGame(G.opp.cards).map(forGame), look = G.size === 3 ? undefined : lookJob(hostFor(G.m), G.ct ? CTCOURT : undefined);
    const jobs = G.size === 3 ? [{ team: 0, cards: me.concat(opp, ttFill(me.concat(opp)).map(forGame)) }] : [{ team: hostFor(G.m), cards: me }, { team: awayFor(G.m), cards: opp }];
    const out = Patch.build(await api('roster', undefined, true), jobs, pako, { extra: X, look }); await api('apply', out); await useBall();
    const how = howTo(G);
    if (S.auto !== false) {
      const id = 'g' + Date.now(); S.pend = { id, m: G.m, eid: G.eid, name: G.opp.name, cards: G.opp.cards.map(c => c.id), me: G.size === 3 ? G.me.cards.map(c => c.id) : S.line.slice() }; await api('auto', gameJob(G, id)); save(); await api('launch', {}); follow(G, id, how);
    } else { await api('launch', {}); manual(G, how); }
  } catch (e) { toast(/not found/.test(e.message) ? 'Close the launcher and open it again to finish the update.' : e.message, 1); preview(G.m); } busy = false;
}
// Clutch Time played in NBA 2K23: the court has the four-point line, the game's own scoring may still give three.
function fours(G, a, b, real) {
  const made = k => real && real[k] ? real[k].reduce((s, x) => s + (parseInt(x.tp) || 0), 0) : 30, box = (k, n) => `<label class="four"><span>${esc(n)}</span><button type="button" data-a="f4" data-k="${k}" data-d="-1" aria-label="One less">-</button><b id="f4${k}">0</b><button type="button" data-a="f4" data-k="${k}" data-d="1" aria-label="One more">+</button></label>`, v = [0, 0];
  modal(`<h1>${a}-${b} after the buzzer</h1><p>If NBA 2K23 gave only three points for shots from behind the far line, add here how many went in. Each one is worth one more point.</p>${box(0, G.me.name)}${box(1, G.opp.name)}<p id="f4s"></p><div class="row mt"><button class="go" data-a="f4ok">Use this result</button></div>`, true);
  const draw = () => { v.forEach((x, k) => $('#f4' + k).textContent = x); const p = a + v[0], q = b + v[1]; $('#f4s').innerHTML = p === q ? `Level at ${p}. The last bucket decided it, so <b>${a > b ? 'you win' : 'they win'}</b>.` : `Final score: <b>${p}-${q}</b>`; }; draw();
  A.f4 = e => { const k = +e.dataset.k; v[k] = Math.max(0, Math.min(made(k), v[k] + +e.dataset.d)); draw(); }; A.f4ok = () => { const p = a + v[0], q = b + v[1]; finish(G, p === q && a > b ? p + 1 : p, p === q && a < b ? q + 1 : q, null, 1.5, real); };
}
// Follows auto.ps1: it opens the matchup, keeps the score and reads the box score after the buzzer.
let polling = 0;
function follow(G, id, how, late) {
  const my = ++polling, T = [TEAMS[hostFor(G.m)], TEAMS[awayFor(G.m)]], STEP = [['boot', 'NBA 2K23 starts'], ['menu', G.size === 3 ? 'Play Now, Blacktop, three on three' : 'Play Now, Quick Play'], ['teams', G.size === 3 ? 'Both trios are picked' : `${T[0]} against ${T[1]}${G.ct ? ', on the Clutch Time court' : ''}`], ['playing', G.size === 3 ? 'You play, first to 21' : G.ct ? 'You play five minutes' : 'You play'], ['reading', 'Score and stats are read']], at = { start: 0, boot: 0, you: 0, menu: 1, teams: 2, loading: 2, playing: 3, reading: 4, final: 5 };
  // A fresh reader for a game that is already running: after a reload, when the first one has gone quiet, or on request.
  let born = Date.now(); const again = s => { born = Date.now(); return api('auto', gameJob(G, id, { read: true, away: s && s.away !== undefined ? s.away : null, home: s && s.home !== undefined ? s.home : null })); };
  let lastAt = late ? 3 : 0; const stop = () => { polling++; S.pend = null; save(); api('autostop', {}).catch(() => { }); };
  const draw = s => {
    const k = at[s.state] === undefined ? lastAt : s.state === 'you' ? lastAt : at[s.state]; lastAt = k;
    modal(`${s.away !== null && s.away !== undefined ? `<div class="sb"><div><h2>${esc(G.me.name)}</h2><div class="d">${s.home}</div></div><div class="dim">${esc([s.per, s.clk].filter(Boolean).join(' ') || 'Live')}</div><div><h2>${esc(G.opp.name)}</h2><div class="d">${s.away}</div></div></div>` : `<h2>${esc(G.me.name)} vs ${esc(G.opp.name)}</h2>`}
    <div class="gst"><ol>${STEP.map(([, t], i) => `<li class="${i < k ? 'ok' : i === k ? 'on' : ''}">${esc(t)}</li>`).join('')}</ol>${s.state === 'you' ? `<p class="rule no">${esc(s.msg)}</p>` : s.state === 'playing' && s.msg ? `<p class="rule yes">${esc(s.msg)}</p>` : ''}</div><p>${k < 3 ? 'Don\'t touch the keyboard or controller until the game has loaded. The launcher is pressing the buttons.' : G.ct ? 'Play the first quarter. After five minutes the launcher pauses the game, reads the box score and pays your rewards. If it is level, play on: the first bucket wins.' : G.size === 3 ? 'Play to 21 and stay on the screen that follows. The launcher opens the box score and pays your rewards.' : 'Play to the final buzzer and stay on the screen that follows. The launcher opens the box score and pays your rewards.'}</p><div class="row mt">${k >= 3 ? '<button class="go" data-a="readnow">Read the result now</button>' : ''}<button data-a="byhand">Enter the score myself</button><button data-a="dropgame">Cancel this game</button></div>`, true);
    A.readnow = () => { again(s).then(() => toast('Switch to NBA 2K23 within a few seconds and leave its end screen open.')).catch(e => toast(e.message, 1)); };
    A.byhand = () => { stop(); manual(G, how); }; A.dropgame = () => { stop(); go('play'); };
  };
  const tick = async () => {
    clearTimeout(follow.t); if (my !== polling) return; let s; try { s = await api('auto'); } catch { s = null; } if (my !== polling) return;
    if (s && s.id === id) {
      if (s.done) {
        polling++; S.pend = null; save(); const a = s.home, b = s.away;
        if (s.state === 'final' && a !== null && b !== null && a !== b) { const ok = s.box && s.box.some(x => x && x.length); if (!ok) toast('Score read. The player stats could not be read this time.', 1); const R = ok ? s.box.map(x => x || []) : null; return G.ct ? fours(G, a, b, R) : finish(G, a, b, null, 1.5, R); }
        return manual(G, `${s.msg} ${s.state === 'lost' || s.state === 'roster' ? how : 'If you finished the game, enter the score.'}`, a, b);
      }
      draw(s); if (['playing', 'reading'].includes(s.state) && s.at && Date.now() / 1000 - s.at > 75 && Date.now() - born > 75000) again(s).catch(() => { });
    } clearTimeout(follow.t); follow.t = setTimeout(tick, 2000);
  }; draw({ state: 'boot' }); setTimeout(tick, 2500); follow.now = tick;
}
function resume() { const p = S.pend; if (!p) return false; const G = setup(p.m), L = p.cards.map(i => BY[i] || OPP.find(c => c.id === i)).filter(Boolean); G.eid = p.eid; if (L.length >= (G.size === 3 ? 3 : 5)) G.opp = { name: p.name, cards: onFloor(L) }; follow(G, p.id, 'In NBA 2K23 choose Play Now, Quick Play.', 1); return true; }
const faceKey = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 -]/g, '').replace(/[- ]+/g, ' ').trim();
function manual(G, msg, a0, b0) {
  modal(`<h2>Final score</h2><p>${esc(msg || 'Enter the result of the game you played in NBA 2K23.')}</p><form class="row mt" id="sf"><label>${esc(G.me.name)} <input name="a" type="number" value="${a0 || ''}" min="0" max="250" required style="width:90px"></label><label>${esc(G.opp.name)} <input name="b" type="number" value="${b0 || ''}" min="0" max="250" required style="width:90px"></label><button class="go">Claim rewards</button><button type="button" data-a="close">Cancel</button></form>`);
  $('#sf').onsubmit = e => { e.preventDefault(); const a = +e.target.a.value, b = +e.target.b.value; if (a === b) return toast('A game can’t end in a tie.', 1); finish(G, a, b, null, 1.5); };
}
function live(G) {
  const g = Sim.Game(G.me, G.opp, { size: G.size, four: G.ct, ones: G.size === 3 }), QL = G.ct ? 300 : 720; let q = 0, t = null, fast = 1, line = [0], seen = 0, tac = 'balanced';
  const lg = x => x.logo !== undefined ? `<img class="sbl" alt="" src="art/logo${x.logo}.png">` : `<img class="sbl" alt="" src="${x === G.me ? crest() : 'art/myteam.png'}">`, sd = () => G.ct && q >= G.per;
  const time = () => { if (G.to || sd()) return ''; const n = G.poss, d = g.poss - n * q, s = Math.max(0, Math.round(QL * (1 - d / n))); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const per = () => G.to ? 'First to 21' : sd() ? 'Sudden death' : q >= G.per ? 'Overtime' : G.per === 1 ? 'One quarter' : `Quarter ${q + 1}`;
  const paint = () => {
    const [a, b] = g.teams; [['#sa', a], ['#sb', b]].forEach(([s, x]) => { const e = $(s); if (+e.textContent !== x.pts) { e.textContent = x.pts; e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); } }); $('#per').textContent = per(); $('#clk').textContent = time();
    const f = $('#feed'), nw = g.log.slice(seen); seen = g.log.length; f.insertAdjacentHTML('beforeend', nw.slice(-40).map(l => `<div class="${l.t === 0 ? 'me' : ''} ${l.big ? 'big' : ''}">${l.score.join('-')}&ensp;${esc(l.s)}</div>`).join('')); while (f.children.length > 60) f.firstChild.remove(); f.scrollTop = f.scrollHeight; line.push(a.pts - b.pts);
    const m = Math.max(8, ...line.map(Math.abs)), N = line.length - 1, pts = line.map((v, i) => `${(i / (N || 1) * 600).toFixed(1)},${(40 - v / m * 36).toFixed(1)}`).join(' '); $('#mom').innerHTML = `<line x1="0" x2="600" y1="40" y2="40"/><polyline points="${pts}"/>`;
    const top = x => x.cards.map(c => [c, x.box[c.id]]).sort((p, r) => r[1].pts - p[1].pts)[0]; $('#lead').innerHTML = [a, b].map(x => { const [c, s] = top(x); return `<span><b>${esc(c.n)}</b> ${s.pts} pts, ${s.reb} reb, ${s.ast} ast</span>`; }).join('');
  };
  const over = () => { const [a, b] = g.teams; return G.to ? g.teams.some(x => x.pts >= G.to) : sd() ? a.pts !== b.pts : g.poss >= G.poss * (q + 1); };
  const tick = () => { if (!$('#per')) return clearInterval(t); for (let i = 0; i < fast; i++) if (!over()) g.step(); paint(); if (over()) { clearInterval(t); t = null; g.endPeriod(); const [a, b] = g.teams; if (G.to || a.pts !== b.pts && q + 1 >= G.per) { Snd.play('level-up-overlay', { v: a.pts > b.pts ? .5 : 0, len: 3 }); $('#per').textContent = 'Final'; $('#clk').textContent = ''; $('#ctl').innerHTML = `<h2 class="fin">${a.pts > b.pts ? 'You win' : 'You lose'}, ${a.pts}-${b.pts}</h2>`; return setTimeout(() => finish(G, a.pts, b.pts, g, 1), calm() ? 200 : 1300); } q++; paint(); ctl(sd() ? 'Overtime is sudden death, the first bucket wins' : q >= G.per ? 'Overtime' : `Quarter ${q + 1}`); } };
  const ctl = label => { $('#ctl').innerHTML = `<h3>${label}. Choose your game plan</h3><div class="row mt" style="margin-top:10px">${Object.entries(Sim.TACTICS).map(([k, v]) => `<button class="${k === tac && q ? 'go' : ''}" data-a="tac" data-k="${k}">${v.n}</button>`).join('')}</div>`; };
  A.tac = e => { tac = g.teams[0].tactic = e.dataset.k; g.teams[1].tactic = ['balanced', 'bombs', 'paint', 'lock'][rnd(4)]; if (t) return plan(); fast = 1; t = setInterval(tick, sd() ? 900 : G.ct ? 420 : 190); plan(); };
  const plan = () => { $('#ctl').innerHTML = `<div class="row">${Object.entries(Sim.TACTICS).map(([k, v]) => `<button class="${k === tac ? 'go' : ''}" data-a="tac" data-k="${k}">${v.n}</button>`).join('')}<button data-a="fast" style="margin-left:auto">Skip ahead</button></div>`; };
  A.fast = () => { fast = 400; };
  modal(`<div class="sbd"><div class="sbt">${lg(G.me)}<h2>${esc(G.me.name)}</h2></div><div class="d" id="sa">0</div><div class="sbc"><b id="per"></b><span id="clk"></span></div><div class="d" id="sb">0</div><div class="sbt r">${lg(G.opp)}<h2>${esc(G.opp.name)}</h2></div></div><svg id="mom" viewBox="0 0 600 80" preserveAspectRatio="none" role="img" aria-label="Score margin over the game"></svg><div class="lead" id="lead"></div><div class="feed" id="feed"><div>Players are on the floor.${G.ct ? ' One five-minute quarter, shots from behind the far line count four.' : ''}</div></div><div class="mt" id="ctl"></div>`, true);
  paint(); line = [0]; ctl(G.to ? 'Tip off' : G.ct ? 'Clutch Time' : 'Quarter 1');
}
function finish(G, a, b, g, mul, real) {
  const mul0 = mul > 1; if (mul0 && S.exit === 'close') setTimeout(() => A.exitgame(), 400);
  const ev = scored(G, a > b, Math.abs(a - b), a, mul > 1); mul *= ev.mul;
  const win = a > b, d = a - b, k = G.m.k; let mt = Math.round((win ? G.base + Math.min(d, 30) * 12 : G.base * .35) * mul), tok = (win ? G.tok : 1) * ev.tmul, stars = 0, extra = '';
  win ? S.w++ : S.l++; S.xp += win ? 250 : 90;
  if (win && (k === 'dom' || k === 'leg')) { stars = d >= 20 ? 3 : d >= 10 ? 2 : 1; const o = k === 'dom' ? S.dom : S.leg, was = o[G.m.t] || 0; if (!was) { mt += k === 'dom' ? 1200 : 3000; extra = 'First win bonus included.'; } if (stars > was) num('star', stars - was); o[G.m.t] = Math.max(was, stars); }
  if (k === 'tt' && win) { S.ttw++; if (S.ttw % 5 === 0) { S.free++; extra = 'Five wins: a free Deluxe Pack is waiting in the pack market.'; } }
  if (k === 'ct') extra = clutch(win);
  if (k === 'lim' && win) { S.lim.w++; if (S.lim.w === 5 || S.lim.w === 10) { S.free += S.lim.w / 5; extra = 'Limited milestone: free Deluxe Pack added.'; } }
  const evs = G.size === 5 || g || real ? record(G, win, g, real) : []; S.mt += mt; S.tok += tok; const sold = settle(); save(); hud();
  const bx = t => `<h3>${esc(t.name)}</h3><table><tr><th>Player</th><th>PTS</th><th>REB</th><th>AST</th><th>STL</th><th>BLK</th><th>FG</th><th>3P</th>${G.ct ? '<th>4P</th>' : ''}</tr>${t.cards.map(c => { const x = t.box[c.id]; return `<tr><td>${esc(c.n)}</td><td>${x.pts}</td><td>${x.reb}</td><td>${x.ast}</td><td>${x.stl}</td><td>${x.blk}</td><td>${x.fgm}/${x.fga}</td><td>${x.tpm}/${x.tpa}</td>${G.ct ? `<td>${x.fpm || 0}/${x.fpa || 0}</td>` : ''}</tr>`; }).join('')}</table>`;
  modal(`<div class="row sp"><h1>${win ? 'Win' : 'Loss'}, ${a}-${b}</h1><button class="go" data-a="close">Continue</button></div>${stars ? `<div class="st" style="font-size:30px">${'★'.repeat(stars)}<s>${'★'.repeat(3 - stars)}</s></div>` : ''}<p>You earned ${fmt(mt)} MT and ${tok} token${tok > 1 ? 's' : ''}. ${extra} ${esc(ev.say)} ${sold}</p>${evs.length ? `<p class="rule yes">Ready to evolve: ${esc(evs.join(', '))}. Open Collection, Evolutions.</p>` : ''}${mul0 ? exitBox() : ''}${real ? realBox(G, real) : g ? `<div class="grid g2 mt">${g.teams.map(t => `<div style="overflow:auto">${bx(t)}</div>`).join('')}</div>` : ''}`);
}

// A box score read from the game: teams[0] is mine. Rows carry the names exactly as the game prints them, "J. Embiid".
function realBox(G, R) {
  return `<div class="grid g2 mt">${R.map((L, i) => `<div style="overflow:auto"><h3>${esc((i ? G.opp : G.me).name)}</h3><table><tr><th>Player</th><th>MIN</th><th>PTS</th><th>REB</th><th>AST</th><th>STL</th><th>BLK</th><th>FG</th><th>3P</th></tr>${L.map(x => `<tr><td>${esc(x.n)}</td><td>${x.min}</td><td>${x.pts}</td><td>${x.reb}</td><td>${x.ast}</td><td>${x.stl}</td><td>${x.blk}</td><td>${esc(x.fg)}</td><td>${esc(x.tp)}</td></tr>`).join('') || '<tr><td colspan="9">Not read</td></tr>'}</table></div>`).join('')}</div>`;
}

document.addEventListener('visibilitychange', () => { if (!document.hidden && follow.now && S.pend) follow.now(); });

// ---------- market ----------
function market() {
  const h = Math.floor(Date.now() / 36e5); if (!S.market || S.market.h !== h) { const L = []; for (let i = 0; i < 24; i++) { const g = roll({ gold: 8, emerald: 14, sapphire: 18, ruby: 20, amethyst: 15, diamond: 13, pink: 6, opal: 3.5, dark: 2.5 }), c = poolOf(g), x = c[rnd(c.length)]; L.push({ id: x.id, p: Math.round(price(x) * (.75 + Math.random() * .6) / 10) * 10 }); } S.market = { h, L }; save(); } return S.market.L;
}
function settle() { const s = []; S.lst = S.lst.filter(l => { const c = BY[l.id]; if (!c) return false; const p = Math.max(.04, Math.min(.95, 1.35 - l.p / price(c))); if (Math.random() < p) { const n = Math.round(l.p * .9); S.mt += n; s.push(`${c.n} for ${fmt(n)} MT`); return false; } return true; }); return s.length ? 'Sold at auction: ' + s.join(', ') + '.' : ''; }
const TOK = { sapphire: 10, ruby: 25, amethyst: 50, diamond: 90, pink: 160, opal: 260, dark: 400 };

// ---------- sets ----------
let setsC; function sets() {
  if (setsC) return setsC; const L = SETN.map((n, i) => { const [grp, t] = n.split(' / '); return { k: 's' + i, i, grp, n: t || n, c: [] }; });
  ALL.forEach(c => L[c.s].c.push(c)); L.forEach(x => { x.c.sort((a, b) => b.o - a.o); const v = x.c.reduce((a, c) => a + price(c), 0); x.mt = Math.round(Math.max(2000, v * .35) / 500) * 500; x.tok = Math.max(5, Math.min(250, Math.round(v / 4000))); }); return setsC = L;
}
const GROUPS = ['Season 8', 'Season 7', 'Season 6', 'Season 5', 'Season 4', 'Season 3', 'Season 2', 'Season 1', 'Playoffs', 'Rewards', 'All-Time', "'23 NBA: Series 2", "'23 NBA: Series 1"];
const have = x => x.c.filter(c => S.own[c.id]).length; let openSet = '';

// ---------- views ----------
const NAV = [['home', 'Home'], ['play', 'Play'], ['events', 'Events'], ['lineup', 'Lineup'], ['coll', 'Collection'], ['sets', 'Sets'], ['packs', 'Packs'], ['market', 'Market'], ['tokens', 'Tokens'], ['agenda', 'Agendas'], ['set', 'Settings']], SUB = { duos: 'lineup', look: 'lineup', coach: 'lineup', rebuild: 'coll', evo: 'coll' };
const pages = (...L) => `<div class="row tabs" style="margin-top:0">${L.map(([k, n]) => `<button data-a="go" data-k="${k}" aria-selected="${view === k}">${n}</button>`).join('')}</div>`, LP = () => pages(['lineup', 'My lineup'], ['coach', 'Head coach'], ['look', 'Jersey, court and ball'], ['duos', 'Dynamic duos']), CP = () => pages(['coll', 'My cards'], ['evo', 'Evolutions'], ['rebuild', 'Add cards I had']);
function hud() { tick0(); const due = claimable().length + seasonDue().length + (S.log && !S.log.got ? 1 : 0), pk = S.free + Object.values(S.held || {}).reduce((a, b) => a + b, 0); $('#top').innerHTML = `<img src="${crest()}" alt="MyTEAM"><nav>${NAV.map(([k, n]) => `<button data-a="go" data-k="${k}" ${(SUB[view] || view) === k ? 'aria-current="page"' : ''}>${n}${k === 'agenda' && due ? `<em class="dot">${due}</em>` : k === 'packs' && pk ? `<em class="dot">${pk}</em>` : k === 'coll' && evoReady().length ? `<em class="dot">${evoReady().length}</em>` : ''}</button>`).join('')}</nav><div class="wal"><button class="fnd" data-a="find" title="Ctrl+K">Find a card</button><span id="hmt">${fmt(S.mt)}<small>MT</small></span><span><img alt="" src="look/fx/token.webp">${fmt(S.tok)}<small>tokens</small></span><span>${S.w}-${S.l}<small>record</small></span></div>`; const d = S.mt - (hud.mt === undefined ? S.mt : hud.mt); hud.mt = S.mt; if (d) { const e = document.createElement('em'); e.className = d > 0 ? 'gain' : 'gain neg'; e.textContent = (d > 0 ? '+' : '-') + fmt(Math.abs(d)); $('#hmt').append(e); setTimeout(() => e.remove(), 1500); } }
function go(v) { tick0(); if (view !== v) { const m = $('#main'); m.classList.remove('enter'); void m.offsetWidth; m.classList.add('enter'); } view = v; $('#modal').hidden = true; hud(); $('#main').innerHTML = V[v](); window.scrollTo(0, 0); if (After[v]) After[v](); const on = [...document.querySelectorAll('#main .card[data-id]')].map(e => BY[e.dataset.id]).filter(Boolean); wantArt(on); if (v === 'lineup') wantStats(on); }
function modal(h, lock) { const m = $('#modal'); m.innerHTML = `<div role="dialog" aria-modal="true">${h}</div>`; m.hidden = false; m.scrollTop = 0; m.dataset.lock = lock ? 1 : ''; wantArt([...m.querySelectorAll('.card[data-id]')].map(e => BY[e.dataset.id]).filter(Boolean)); }
const F = { q: '', g: '', p: '', s: '', own: '1', sort: 'o' }; let picking = null;
function filtered() { const q = norm(F.q); return ALL.filter(c => (F.own !== '1' || S.own[c.id]) && (!q || norm(c.n).includes(q)) && (!F.g || c.g === F.g) && (F.p === '' || plays(c, +F.p)) && (!F.s || c.s === +F.s)).sort((a, b) => F.sort === 'n' ? a.n.localeCompare(b.n) : b.o - a.o || a.n.localeCompare(b.n)); }
const filters = own => `<div class="row"><input id="fq" placeholder="Search players" aria-label="Search players" value="${esc(F.q)}"><select id="fg" aria-label="Gem tier"><option value="">All tiers</option>${GO.slice(2).reverse().concat('fa').map(g => `<option value="${g}" ${F.g === g ? 'selected' : ''}>${GEMS[g][0]}</option>`).join('')}</select><select id="fp" aria-label="Position"><option value="">All positions</option>${POS.map((p, i) => `<option value="${i}" ${F.p === String(i) ? 'selected' : ''}>${p}</option>`).join('')}</select><select id="fs" aria-label="Set"><option value="">All sets</option>${GROUPS.map(g => `<optgroup label="${esc(g)}">${SETN.map((n, i) => n.startsWith(g + ' / ') ? `<option value="${i}" ${F.s === String(i) ? 'selected' : ''}>${esc(n.slice(g.length + 3))}</option>` : '').join('')}</optgroup>`).join('')}</select>${own ? `<select id="fo" aria-label="Owned"><option value="1" ${F.own === '1' ? 'selected' : ''}>Cards I own</option><option value="0" ${F.own === '0' ? 'selected' : ''}>Every card</option></select>` : ''}</div>`;
function bind(draw) { [['fq', 'q'], ['fg', 'g'], ['fp', 'p'], ['fs', 's'], ['fo', 'own']].forEach(([i, k]) => { const e = $('#' + i); if (e) e.oninput = () => { F[k] = e.value; draw(); }; }); draw(); }
const stars = n => `<span class="st" aria-label="${n} of 3 stars">${'★'.repeat(n)}<s>${'★'.repeat(3 - n)}</s></span>`;
function lineDuos() { const on = activeDuos(), half = DUOS.filter(d => d.every(i => S.own[i]) && d.filter(i => S.line.includes(i)).length === 1).slice(0, 4), nm = (d, up) => d.map(i => { const c = BY[i], x = up ? boosted(c) : c; return `${c.o} ${x.o > c.o ? `<b class="ok">→ ${x.o} ${GEMS[x.g][0]}</b> ` : ''}${esc(c.n)}`; }).join(' and '); return `<div class="box mt"><h3>Dynamic duos</h3>${on.map(d => `<p><b class="ok">Active:</b> ${nm(d, 1)}${d.every(boost) ? '' : '. <button data-a="view" data-id="' + d.find(i => !boost(i)) + '">Load boost</button>'}</p>`).join('')}${half.map(d => `<p>${nm(d)} <button data-a="duoadd" data-id="${d[0]}">Start both</button></p>`).join('')}${on.length + half.length ? '' : '<p>None of your lineup cards has its duo partner here.</p>'}<button data-a="go" data-k="duos">See all duos</button></div>`; }
const V = {
  lineup() { const g = (a, b, t) => `<h3 class="mt">${t}</h3><div class="row" style="margin-top:10px">${S.line.slice(a, b).map((i, k) => BY[i] ? card(lineC().find(c => c.id === i) || BY[i], { sm: a > 0, a: 'pick', x: `data-l="line" data-i="${a + k}"` }) : `<button class="slot" data-a="pick" data-l="line" data-i="${a + k}">${a ? 'Add' : POS[k]}</button>`).join('')}</div>`; return `${LP()}<div class="row sp"><h1>Lineup, ${lineOvr(lineC())} overall</h1><span class="row"><button class="go" data-a="auto">Fill with my best</button>${S.prev ? '<button data-a="oldline">Bring back my previous lineup</button>' : ''}<button data-a="clear">Clear</button></span></div><div class="lkhero small">${headCoach() ? coachCard(headCoach(), { cls: 'sm', a: 'go2', full: 1 }) : '<button class="slot" data-a="go" data-k="coach">Coach</button>'}<button class="plain" data-a="go" data-k="look" aria-label="Change jersey, court and ball">${stage(lookNow(S.host), { cls: 'mini' })}</button><div>${headCoach() ? `<h3>${esc(headCoach().n)}</h3><p>${CSYS[headCoach().s]}, +${headCoach().up} to six ratings per position</p>` : '<h3>No head coach</h3><p>A coach adds points to six ratings per position.</p>'}${lookLine(S.host)}<div class="row" style="margin-top:10px"><button data-a="go" data-k="coach">Change coach</button><button data-a="go" data-k="look">Change jersey, court and ball</button></div></div></div>${lineDuos()}${g(0, 5, 'Starters')}${g(5, 10, 'Bench')}${g(10, 13, 'Reserves')}`; },
  duos() { return `${LP()}<h1>Dynamic duos</h1><p>All ${DUOS.length} duos from NBA 2K23. Both cards get their boost while they are on the court together.</p><div class="row mt"><input id="dq" placeholder="Search players" aria-label="Search players" value="${esc(DF.q)}"><select id="df" aria-label="Show">${[['', 'All duos'], ['on', 'Active in my lineup'], ['own', 'I own both cards'], ['miss', 'Boosts not loaded yet']].map(([k, n]) => `<option value="${k}" ${DF.f === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div><p id="ct"></p><div class="grid" id="dl" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))"></div>`; },
  coll() { return `${CP()}<div class="row sp"><h1>Collection</h1><button data-a="dupes">Sell all duplicates</button></div><div class="mt">${filters(1)}</div><p id="ct"></p><div class="cards mt" id="cl"></div><div class="mt" style="text-align:center" id="more"></div>`; },
  sets() {
    const L = sets(), x = L.find(y => y.k === openSet);
    if (x) { const h = have(x), full = h === x.c.length; return `<button data-a="set" data-k="">All sets</button><div class="row sp mt"><h1>${esc(x.n)}</h1>${S.sets[x.k] ? '<span style="color:var(--dim)">Reward claimed</span>' : `<button class="go" data-a="setclaim" data-k="${esc(x.k)}" ${full ? '' : 'disabled'}>Claim ${fmt(x.mt)} MT, ${x.tok} tokens and a Diamond Pack</button>`}</div><p>${h} of ${x.c.length} collected. <a target="_blank" rel="noopener noreferrer" href="https://2kdb.net${setPath(x.i)}">Open this set on 2KDB</a>${x.c.every(c => DB.art[c.id]) ? '' : '. Missing art? Copy that page with Ctrl+A and Ctrl+C, then press Ctrl+V here.'}</p><div class="bar"><i style="width:${h / x.c.length * 100}%"></i></div><div class="cards mt">${x.c.map(c => card(c, { n: 1, cls: S.own[c.id] ? '' : 'no' })).join('')}</div>`; }
    return `<h1>Sets</h1><p>All ${SETN.length} sets from NBA 2K23. Complete one to earn MT, tokens and a Diamond Pack.</p>${GROUPS.map(g => `<h2 class="mt">${g}</h2><div class="grid mt" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;margin-top:12px">${L.filter(y => y.grp === g).map(y => `<button class="team" style="align-items:stretch;text-align:left" data-a="set" data-k="${esc(y.k)}"><b>${esc(y.n)}</b><span style="color:var(--dim)">${S.sets[y.k] ? 'Complete' : `${have(y)} of ${y.c.length}`}${y.c.every(c => DB.art[c.id]) ? ', art loaded' : ''}</span><div class="bar"><i style="width:${have(y) / y.c.length * 100}%"></i></div></button>`).join('')}</div>`).join('')}`;
  },
  market() { const L = market(); return `<h1>Market</h1><p>The auction house restocks every hour. Cards you list sell after your next games, less the 10% fee.</p><div class="cards mt">${L.map((l, i) => { const c = BY[l.id]; return c ? `<div>${card(c)}<button style="width:150px;margin-top:8px" data-a="bid" data-i="${i}" ${l.sold || S.mt < l.p ? 'disabled' : ''}>${l.sold ? 'Bought' : fmt(l.p) + ' MT'}</button></div>` : ''; }).join('')}</div>${S.lst.length ? `<h2 class="mt">Your listings</h2>${S.lst.map((l, i) => `<div class="ag"><span>${BY[l.id].o} ${esc(BY[l.id].n)}, asking ${fmt(l.p)} MT</span><button data-a="unlist" data-i="${i}">Take back</button></div>`).join('')}` : ''}`; },
  rebuild() { return `${CP()}<h1>Rebuild your old collection</h1><p>Your collection was stored on 2K's servers, so add back the cards you had.</p><div class="box mt"><h3>Paste a list</h3><p>One card per line: overall, name and, if you know it, the set. Example: 99 LeBron James End Game</p><textarea id="pl" aria-label="List of cards"></textarea><button class="go" data-a="paste">Add these cards</button></div>
   <h2 class="mt">Add cards in batches or one by one</h2><p>Filter by tier, position, set or name, then add everything that matches. Or click single cards.</p><div class="row mt">${filters(0)}<button class="go" data-a="batch">Add all matching cards</button></div><p id="ct"></p><div class="cards mt" id="cl"></div><div class="mt" style="text-align:center" id="more"></div>`; },
  set() { return `<h1>Settings</h1><div class="grid g2 mt"><div class="box"><h3>Team</h3><form id="tf" class="row mt" style="margin-top:10px"><input name="n" maxlength="24" aria-label="Team name" value="${esc(S.name)}"><button>Save name</button></form><p>In NBA 2K23 your lineup replaces this team:</p><select id="host" aria-label="Team your lineup replaces">${TEAMS.map((t, i) => `<option value="${i}" ${S.host === i ? 'selected' : ''}>${t}</option>`).join('')}</select><label class="row" style="margin-top:10px"><input type="checkbox" id="duo" ${S.duo !== false ? 'checked' : ''}> Send duo boosts</label><label class="row" style="margin-top:10px"><input type="checkbox" id="auto" ${S.auto !== false ? 'checked' : ''}> Take me into the game and read the result</label><label class="row" style="margin-top:10px">After the game <select id="exit" aria-label="After the game">${[['ask', 'ask whether to close NBA 2K23'], ['close', 'always close NBA 2K23'], ['stay', 'leave NBA 2K23 open']].map(([k, n]) => `<option value="${k}" ${(S.exit || 'ask') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label><p>Each card's player is traded in complete: voice name, portraits, face, body, gear and stat history, with the card's ratings, badges, tendencies and animations on top. Duo boosts stay on for the whole game in NBA 2K23.</p></div>
   <div class="box"><h3>NBA 2K23</h3><div id="gi"><p>Checking the game.</p></div></div><div class="box"><h3>Extra faces</h3><div id="fi"><p>Checking.</p></div></div><div class="box"><h3>Save file</h3><p>Your progress is stored in the save folder next to the launcher, with one backup per day.</p><div class="row"><button data-a="export">Export</button><button data-a="import">Import</button><button class="bad" data-a="reset">Start over</button><input type="file" id="imp" accept=".json" hidden></div></div><div class="box"><h3>Card art and stats</h3><p>2KDB does not allow programs to load its pages, so add pictures and exact ratings yourself: open a set or card on 2KDB, press Ctrl+A and Ctrl+C there, then Ctrl+V in this window.</p><p>${fmt(Object.keys(DB.art).length)} pictures and ${fmt(Object.keys(DB.st).length)} exact stat sheets saved.</p></div><div class="box"><h3>Free play</h3><p>Skip the grind if you just want your team back.</p><button data-a="rich">Add 100,000 MT</button> <button class="bad" data-a="quit">Close launcher</button></div></div>`; }
};
let lim = 60; const listing = act => () => { const c = filtered(); $('#ct').textContent = `${fmt(c.length)} card${c.length === 1 ? '' : 's'}`; const d = (keep) => { if (!keep) lim = 60; $('#cl').innerHTML = c.slice(0, lim).map(x => card(x, { n: 1, a: act, cls: S.own[x.id] ? '' : 'no' })).join('') || '<p style="grid-column:1/-1">No cards match. Try a different filter.</p>'; wantArt(c.slice(0, lim)); $('#more').innerHTML = c.length > lim ? '<button data-a="more">Show more</button>' : ''; }; A.more = () => { lim += 60; d(1); }; d(listing.keep); listing.keep = 0; };
async function faceInfo() {
  let h; try { const f = await api('faces'), on = f.installed === f.total; h = `<p>Community face scans for Orlando Robinson and Keyonte George. ${on ? 'They are in the game.' : 'They are added when you first send a lineup with one of them.'} They use two face slots that no player in the game has, and the originals are backed up.</p><div class="row">${on ? '' : '<button data-a="facesOn">Add them now</button>'}${f.installed ? '<button data-a="facesOff">Remove extra faces</button>' : ''}</div>`; }
  catch (e) { h = `<p>${/not found/.test(e.message) ? 'Close the launcher and open it again to finish this update.' : esc(e.message)}</p>`; }
  if (view === 'set' && $('#fi')) $('#fi').innerHTML = h;
}
const DF = { q: '', f: '' };
const duoRow = d => { const c = d.map(i => BY[i]), on = d.every(i => S.line.includes(i)), own = d.every(i => S.own[i]), n = d.filter(boost).length, need = c.filter(x => !S.own[x.id]).map(x => `${x.o} ${x.n}`); return `<div class="box"><div class="row" style="justify-content:center;flex-wrap:nowrap">${c.map(x => card(boosted(x), { sm: 1, cls: S.own[x.id] ? '' : 'no' })).join('')}</div><p style="margin:12px 0">${c.filter(x => boost(x.id)).map(x => { const y = boosted(x); return `${esc(x.n)}: ${x.o} ${GEMS[x.g][0]} ${y.o > x.o ? `becomes <b class="ok">${y.o} ${GEMS[y.g][0]}</b>` : 'stays at the top, with better badges and ratings'}.<br>`; }).join('')}${on ? '<b class="ok">Active in your lineup.</b> ' : need.length ? `You need ${esc(need.join(' and '))}. ` : ''}${n === 2 ? 'Boosts loaded.' : n ? `Boost loaded for ${esc(c.find(x => boost(x.id)).n)} only.` : 'Boosts not loaded yet.'}</p>${own && !on ? `<button data-a="duoadd" data-id="${esc(d[0])}">Start both</button>` : ''}</div>`; };
const After = {
  duos() { const draw = () => { DF.q = $('#dq').value; DF.f = $('#df').value; const q = norm(DF.q), L = DUOS.filter(d => (!q || d.some(i => norm(BY[i].n).includes(q))) && (!DF.f || (DF.f === 'on' ? d.every(i => S.line.includes(i)) : DF.f === 'own' ? d.every(i => S.own[i]) : d.some(i => !boost(i))))).sort((a, b) => BY[b[0]].o + BY[b[1]].o - BY[a[0]].o - BY[a[1]].o); $('#ct').textContent = `${L.length} duo${L.length === 1 ? '' : 's'}`; $('#dl').innerHTML = L.map(duoRow).join('') || '<p>No duos match.</p>'; }; $('#dq').oninput = $('#df').oninput = draw; draw(); },
  coll() { bind(listing('view')); }, rebuild() { F.own = '0'; bind(listing('tog')); F.own = '1'; const own = () => F.own = '0'; $('#fq').addEventListener('focus', own); ['fg', 'fp', 'fs'].forEach(i => $('#' + i).addEventListener('focus', own)); F.own = '0';
  },
  async set() { faceInfo(); $('#tf').onsubmit = e => { e.preventDefault(); S.name = e.target.n.value.trim() || 'MyTEAM'; save(); toast('Team name saved.'); }; $('#exit').onchange = e => { S.exit = e.target.value; save(); toast('Saved.'); }; $('#auto').onchange = e => { S.auto = e.target.checked; save(); toast('Saved.'); }; $('#duo').onchange = e => { S.duo = e.target.checked; save(); toast('Saved.'); }; $('#host').onchange = e => { S.host = +e.target.value; save(); toast('Saved.'); };
    $('#imp').onchange = async e => { try { const j = JSON.parse(await e.target.files[0].text()); if (!j.own || !Array.isArray(j.line)) throw 0; S = upgrade(Object.assign(fresh(), { v: 1 }, j)); index(); save(); go('home'); toast('Save imported.'); } catch { toast('That file is not a MyTEAM Revival save.', 1); } };
    try { const i = await api('info'); if (view !== 'set') return; $('#gi').innerHTML = `<p>${i.found ? (i.patched ? 'Your lineup is loaded into the game roster.' : 'Found. The game roster is untouched.') : 'Not found: ' + esc(i.error)}</p><form id="gf" class="row"><input name="g" aria-label="Game folder" style="flex:1;min-width:220px" value="${esc(i.game)}"><button>Save folder</button></form><div class="row mt" style="margin-top:12px"><button data-a="launch">Start NBA 2K23</button><button data-a="restore" ${i.found ? '' : 'disabled'}>Restore original roster</button></div>`; $('#gf').onsubmit = async e => { e.preventDefault(); try { const r = await api('game', { game: e.target.g.value.trim() }); toast(r.ok ? 'Game folder saved.' : r.error, !r.ok); go('set'); } catch (x) { toast(x.message, 1); } }; } catch (e) { toast(e.message, 1); } }
};

const BN = BADGES.map(b => ({ HandDownManDown: 'Guard Up', PostDropStepper: 'Dropstepper', Agent3: 'Agent 3', Glove: 'Glove' }[b] || b.replace(/([a-z])([A-Z])/g, '$1 $2')));
BN.forEach((n, i) => BK[nk(n)] = i);
const CATS = [['Finishing', 0, 16], ['Shooting', 16, 32], ['Playmaking', 32, 48], ['Defense', 48, 64]], LV = [['Hall of Fame', '#b06cff'], ['Gold', '#f0c040'], ['Silver', '#c8d0da'], ['Bronze', '#c07f4a']];
const ATG = [['Shooting', [5, 6, 7, 8, 31, 32]], ['Inside', [0, 22, 23, 4, 3, 2, 1, 35]], ['Playmaking', [25, 9, 11, 36, 10]], ['Athleticism', [24, 26, 27, 28, 29, 30]], ['Defense', [14, 15, 21, 16, 17, 19, 18, 20]], ['Rebounding', [12, 13]], ['Other', [33]]];
let tab = 'rate', duoOn = false; const TABS = [['rate', 'Ratings and badges'], ['tend', 'Tendencies'], ['anim', 'Animations']];
const up = v => v ? ` <em>+${v}</em>` : '';
const rating = cx => { const c0 = S.own[cx.id] ? tuned(cx) : cx, bo = duoOn && boost(c0.id) || { a: {}, b: {} }, c = duoOn ? boosted(c0) : c0, k = c.b ? [4, 3, 2, 1].map(l => c.b.split(l).length - 1) : []; return `<div class="attrs">${ATG.map(([n, l]) => `<div><h3>${n}</h3>${l.map(i => `<div class="at"><span>${ATT[i]}${up(bo.a[i])}</span><b>${c.a[i]}</b></div>`).join('')}</div>`).join('')}</div>
  ${c.b ? `<h3 class="mt">Badges</h3><div class="row" style="gap:18px;margin:8px 0">${LV.map(([n, col], i) => `<span><b style="color:${col}">${k[i]}</b> ${n}</span>`).join('')}</div><div class="attrs">${CATS.map(([n, a, b]) => { const L = []; for (let i = a; i < b; i++) if (c.b[i] > 0) L.push([+c.b[i], BN[i], bo.b[i]]); L.sort((x, y) => y[0] - x[0]); return L.length ? `<div><b>${n}</b><div class="bdg">${L.map(([l, t, n]) => `<span style="--b:${LV[4 - l][1]}">${esc(t)}${up(n)}</span>`).join('')}</div></div>` : ''; }).join('')}</div>` : ''}
  <p>${c.pa || c.e ? 'Exact ratings.' : `Ratings are estimated and the badge totals are exact. For exact ratings, <a target="_blank" rel="noopener noreferrer" href="https://2kdb.net/player/${c.id.slice(1)}">open this card on 2KDB</a>, press Ctrl+A and Ctrl+C there, then Ctrl+V here.`}</p>`; };

const TG = [['Defense', ['Crash', 'Pass Interception', 'On Ball Steal', 'Contest Shot', 'Block Shot', 'Foul', 'Hard Foul', 'Take Charge']], ['Isolation', ['Triple Threat Pump Fake', 'Triple Threat Jab Step', 'Triple Threat Idle', 'Triple Threat Shoot', 'Setup With Sizeup', 'Setup With Hesitation', 'No Setup Dribble', 'Drive', 'Attack Strong On Drive', 'Drive Right', 'Dish To Open Man']], ['Passing', ['Flashy Pass', 'Alley Oop Pass']], ['Playbook', ['Spot Up Drive', 'Off Screen Drive', 'Touches', 'Post Up', 'Roll Vs Pop', 'Transition Spot Up', 'Iso Vs Elite Defender', 'Iso Vs Good Defender', 'Iso Vs Average Defender', 'Iso Vs Poor Defender', 'Play Discipline']],
  ['Dribble moves', TL.filter(l => /^(Driving (Cross|Spin|Step|Half|Double|Behind|Dribble|In )|No Driving)/.test(l))], ['Post', TL.filter(l => /Post |From Post|Step Through/.test(l) && l !== 'Post Up')]]; TG.push(['Shooting', TL.filter(l => !TG.some(g => g[1].includes(l)))]);
const AG2 = [['Shooting', ['Lower Base', 'Upper Release', 'Release Timing', 'Contested', 'Free Throw', 'Leaner', 'Spin Jumper', 'Hop Jumper']], ['Dribble', ['Dribble Style', 'Triple Threat Style', 'Signature Size Up', 'Size Up Escape Packages', 'Moving Crossover', 'Moving Behind The Back', 'Moving Stepback', 'Moving Spin', 'Moving Hesitation']], ['Post', ['Post Fade', 'Post Hook', 'Post Hop Shot', 'Post Spin Shot']], ['Other', ['Motion Style', 'Dominant Hand', 'Dominant Dunk Hand', 'Layup Package']]];
const copyTip = (c, t, w) => `<p>${w} <a target="_blank" rel="noopener noreferrer" href="https://2kdb.net/player/${c.id.slice(1)}?tab=${t}">Open this page on 2KDB</a>, press Ctrl+A and Ctrl+C there, then Ctrl+V here.</p>`;
function tends(c) { const e = extra(c); if (!e) return copyTip(c, 'tendencies', 'No tendencies in your game files for this player.'); return `<div class="attrs">${TG.map(([n, l]) => `<div><h3>${n}</h3>${l.map(i => { const v = e.td[TI[i]]; return `<div class="at"><span>${i}</span><b class="${v >= 80 ? 'hi' : v >= 50 ? 'md' : ''}">${v}</b></div>`; }).join('')}</div>`).join('')}</div>${e.et ? '<p>Exact tendencies.</p>' : copyTip(c, 'tendencies', "From this player's closest version in your game files. For this exact card:")}`; }
function anims(c) { const e = extra(c); if (!e) return copyTip(c, 'animations', 'No animations in your game files for this player.'); let un = 0; const nm = l => { if (e.names && e.names[l]) return esc(e.names[l]); const i = SIG.indexOf(l); if (i < 0 || !e.sg) return ''; const n = codeName(l, e.sg[i]); if (!n) un++; return n ? esc(n) : `<i>Style ${e.sg[i]}</i>`; };
  const dk = e.names && e.names.Dunks ? e.names.Dunks.map(esc) : (e.dk || []).filter(k => k > 0).map(k => { const n = codeName('D', k); if (!n) un++; return n ? esc(n) : `<i>Package ${k}</i>`; });
  const b = AG2.map(([n, l]) => `<div><h3>${n}</h3>${l.map(i => { const v = nm(i); return v ? `<div class="an"><span>${i}</span><b>${v}</b></div>` : ''; }).join('')}</div>`).join('');
  return `<div class="attrs wide">${b}<div><h3>Dunks</h3><div class="bdg">${dk.map(x => `<span style="--b:var(--dim)">${x}</span>`).join('') || '<p>None</p>'}</div></div></div>${un ? '<p>Slots in italics are set correctly but have no name yet. Pasting animation pages teaches the launcher more names, for every card.</p>' : ''}${e.ea ? '<p>Exact animations.</p>' : copyTip(c, 'animations', "From this player's closest version in your game files. For this exact card:")}`; }
const COURT = ['0,0 0,175 40,150 20,130 20,0', '20,0 20,130 40,150 90,115 70,95 70,0', '70,0 70,95 103,127 140,60 125,45 125,0', '103,127 140,60 160,60 197,127 150,143', '230,0 230,95 197,127 160,60 175,45 175,0', '40,150 90,115 112,133 125,140 105,190 80,180', '105,190 125,140 150,143 175,140 195,190 150,201', '260,150 210,115 188,133 175,140 195,190 220,180', '125,0 175,0 175,45 150,62 125,45', '280,0 280,130 260,150 210,115 230,95 230,0', '300,0 300,175 260,150 280,130 280,0', '0,175 0,250 80,250 105,190 80,180 40,150', '80,250 220,250 195,190 150,201 105,190', '300,175 300,250 220,250 195,190 220,180 260,150'];
function zones(c) { const e = extra(c); if (!e || !e.hz) return ''; return `<h3 class="mt">Hot zones</h3><svg viewBox="0 0 300 250" role="img" aria-label="Hot zones: ${[...e.hz].filter(x => x === '2').length} hot, ${[...e.hz].filter(x => x === '0').length} cold" style="width:100%;margin-top:8px;display:block">${COURT.map((p, i) => `<polygon points="${p}" fill="${['#3d8fe0', '#2a2350', '#e2476b'][e.hz[i]]}" stroke="#f1eefc" stroke-width="1.5"/>`).join('')}</svg><p style="font-size:13px">Red is hot, blue is cold.${e.ez ? '' : ' From the closest version.'}</p>`; }
function duoInfo(c) {
  const m = mate(c); if (!m) return ''; const x = boost(c.id), on = S.line.includes(c.id) && S.line.includes(m.id), L = x ? Object.entries(x.a).map(([i, v]) => [v, ATT[i]]).sort((a, b) => b[0] - a[0]).concat(Object.entries(x.b).map(([i, v]) => [v, BN[i] + ' badge'])) : [], own = S.own[c.id] && S.own[m.id];
  return `<div class="duo">${card(m, { sm: 1 })}<div><h3>Dynamic duo</h3><p>${c.n === m.n ? '' : 'With '}${m.o} ${esc(m.n)}, ${esc(TH(m))}. ${on ? '<b class="ok">Active in your lineup.</b>' : 'Put both in your lineup to turn it on.'}</p>
  ${x ? `<div class="bdg">${L.slice(0, 6).map(([v, t]) => `<span style="--b:var(--grn)">+${v} ${esc(t)}</span>`).join('')}${L.length > 6 ? `<span style="--b:var(--dim)">and ${L.length - 6} more</span>` : ''}</div><label class="row" style="margin-top:10px"><input type="checkbox" data-a="duosw" data-id="${esc(c.id)}" ${duoOn ? 'checked' : ''}> Show ratings with the boost</label>` : `<p>This card's boost is not loaded yet. <a target="_blank" rel="noopener noreferrer" href="https://2kdb.net/player/${c.id.slice(1)}">Open it on 2KDB</a>, flip the switch under Dynamic Duo, press Ctrl+A and Ctrl+C there, then Ctrl+V here.</p>`}
  ${!on && own ? `<button data-a="duoadd" data-id="${esc(c.id)}" style="margin-top:10px">Start both</button>` : ''}</div></div>`;
}
const stats = c => `<div class="row tabs" role="tablist">${TABS.map(([k, n]) => `<button role="tab" aria-selected="${tab === k}" data-a="tab" data-k="${k}" data-id="${esc(c.id)}">${n}</button>`).join('')}</div>${tab === 'tend' ? tends(c) : tab === 'anim' ? anims(c) : rating(c)}`;

// ---------- actions ----------
const A = {
  facesOn: async () => { try { $('#fi').innerHTML = '<p>Adding the faces.</p>'; await api('faces', {}); toast('Extra faces added.'); } catch (e) { toast(e.message, 1); } faceInfo(); }, facesOff: async () => { try { await api('nofaces', {}); toast('Original faces restored.'); } catch (e) { toast(e.message, 1); } faceInfo(); },
  go: e => { if (e.dataset.k === 'coll') F.own = '1'; openSet = ''; go(e.dataset.k); }, close: () => { go(view); },
  mode: e => preview({ k: e.dataset.k, t: +e.dataset.t }),
  free: () => { if (S.daily === today()) return; S.daily = today(); openPack(FREE); }, freeD: () => { if (S.free < 1) return; S.free--; openPack(PACKS[1]); },
  buy: e => { const p = PACKS.find(x => x.id === e.dataset.k); if (S.mt < p.c) return; S.mt -= p.c; openPack(p); },
  bid: e => { const l = S.market.L[+e.dataset.i]; if (l.sold || S.mt < l.p) return; S.mt -= l.p; l.sold = 1; num('buy'); add(BY[l.id]); save(); go('market'); toast(`${BY[l.id].n} added to your collection.`); },
  unlist: e => { const l = S.lst.splice(+e.dataset.i, 1)[0]; add(BY[l.id]); save(); go('market'); },
  tok: e => { const g = e.dataset.k; if (S.tok < TOK[g]) return; S.tok -= TOK[g]; const p = poolOf(g); openPack({ n: GEMS[g][0] + ' Token Reward' }, [p[rnd(p.length)]]); },
set: e => { openSet = e.dataset.k; go('sets'); }, setclaim: e => { const x = sets().find(y => y.k === e.dataset.k); if (!x || S.sets[x.k] || have(x) < x.c.length) return; S.sets[x.k] = 1; S.mt += x.mt; S.tok += x.tok; openPack(PACKS[2]); },
  duosw: e => { duoOn = e.checked; tab = 'rate'; A.view({ dataset: { id: e.dataset.id } }, true); },
  duoadd: e => { const a = e.dataset.id, d = [a, MATE[a]]; if (d.some(i => !S.own[i])) return; startDuo(d); save(); go(view); toast(`${BY[d[0]].n} and ${BY[d[1]].n} now start together.`); },
  view: (e, keep) => { if (!keep) { tab = 'rate'; duoOn = false; } const c = BY[e.dataset.id]; if (!c || !$('#modal').hidden && $('#modal').dataset.lock) return; const n = S.own[c.id] || 0, z = duoOn ? boosted(c) : c, cs = (S.cs || {})[c.id]; modal(`<div class="detail"><div>${card(z, { a: 'nop', cls: 'big' })}${c.id[0] !== 'K' ? '' : `<p>${DB.art[c.id] ? '' : 'No picture yet. '}<a target="_blank" rel="noopener noreferrer" href="https://2kdb.net/player/${c.id.slice(1)}">Open this card on 2KDB</a>${DB.art[c.id] ? '' : ', press Ctrl+A and Ctrl+C there, then Ctrl+V here'}.</p>`}<div data-zones>${zones(c)}</div></div><div><h2>${esc(c.n)}</h2><p>${z.o} ${GEMS[z.g][0]}${z.o > c.o ? ` with the duo, ${c.o} ${GEMS[c.g][0]} without` : ''}, ${POS[c.p]}${c.q !== undefined ? '/' + POS[c.q] : ''}, ${esc(SN(c))}.${c.h ? ` ${esc(c.h)}, ${c.w} lbs.` : ''} ${n ? `You own ${n}.` : 'Not in your collection.'}</p>${cs && cs.g ? `<p>With your team: ${cs.g} game${cs.g > 1 ? 's' : ''}, ${['pts', 'reb', 'ast'].map(k => `${(cs[k] / cs.g).toFixed(1)} ${{ pts: 'points', reb: 'rebounds', ast: 'assists' }[k]}`).join(', ')} a game.</p>` : ''}${evoBox(c)}<div data-duo>${duoInfo(c)}</div><div data-stats="${esc(c.id)}">${stats(c)}</div><div class="row mt">${n ? `<button data-a="lab" data-id="${esc(c.id)}">Upgrade with tokens</button><button data-a="quick" data-id="${esc(c.id)}">Quick sell for ${fmt(price(c) * QS)} MT</button><form id="lf" class="row"><input type="number" aria-label="Asking price" min="500" max="200000" step="10" value="${Math.max(500, price(c))}" style="width:110px"><button>List at auction</button></form>` : ''}<button class="go" data-a="close">Done</button></div></div></div>`); const f = $('#lf'); if (f) f.onsubmit = ev => { ev.preventDefault(); if (!take(c.id)) return; S.lst.push({ id: c.id, p: +f.querySelector('input').value }); save(); go(view); toast(`${c.n} listed.`); }; },
  nop: () => { }, go2: () => go('coach'), tab: e => { tab = e.dataset.k; $('#modal [data-stats]').innerHTML = stats(BY[e.dataset.id]); }, quick: e => { const c = BY[e.dataset.id]; if (!take(c.id)) return; S.mt += Math.round(price(c) * QS); save(); go(view); toast(`Sold for ${fmt(price(c) * QS)} MT.`); },
  dupes: () => { let n = 0, m = 0; Object.keys(S.own).forEach(i => { const c = BY[i]; while (c && S.own[i] > 1) { S.own[i]--; n++; m += Math.round(price(c) * QS); } }); S.mt += m; save(); go('coll'); toast(n ? `Sold ${n} duplicates for ${fmt(m)} MT.` : 'You have no duplicates.'); },
  auto: () => { const b = bestFive(owned(), 13); S.line = Array.from({ length: 13 }, (_, i) => b[i] ? b[i].id : null); if (S.tt.some(i => !S.own[i])) S.tt = b.slice().sort((a, c) => c.o - a.o).slice(0, 3).map(c => c.id); save(); go('lineup'); },
  clear: () => { S.line = Array(13).fill(null); save(); go('lineup'); },
  pick: e => { const l = e.dataset.l, i = +e.dataset.i, L = S[l], p = l === 'line' && i < 5 ? i : -1; let all = false; const draw = () => { const q = norm($('#pq').value), c = owned().filter(x => (!q || norm(x.n).includes(q)) && (all || q || p < 0 || plays(x, p)) && !L.some((y, k) => k !== i && BY[y] && BY[y].n === x.n)).sort(better).slice(0, 48); $('#pl2').innerHTML = c.map(x => card(x, { sm: 1, a: 'choose' })).join('') || '<p>No cards fit this spot.</p>'; wantArt(c); }; modal(`<div class="row sp"><h2>Choose a ${p >= 0 ? POS[p] : 'player'}</h2><span class="row"><input id="pq" placeholder="Search your cards" aria-label="Search your cards">${p >= 0 ? '<button data-a="allpos">Any position</button>' : ''}<button data-a="rem">Leave empty</button><button data-a="close">Cancel</button></span></div><div class="row mt" id="pl2"></div>`); $('#pq').oninput = draw; A.allpos = () => { all = true; draw(); }; A.rem = () => { L[i] = null; save(); go(view); }; A.choose = x => { L[i] = x.dataset.id; save(); go(view); }; draw(); },
  tog: e => { const c = BY[e.dataset.id]; if (S.own[c.id]) { while (take(c.id)); toast(`${c.n} removed.`); } else { add(c); toast(`${c.o} ${c.n} added.`); } save(); e.classList.toggle('no', !S.own[c.id]); },
  batch: () => { const c = filtered().filter(x => !S.own[x.id]); if (!c.length) return toast('You already own every card that matches.'); modal(`<h2>Add ${fmt(c.length)} card${c.length === 1 ? '' : 's'} to your collection?</h2><p>This adds one copy of every matching card you don’t own yet.</p><div class="row mt"><button class="go" data-a="batchgo">Add ${fmt(c.length)} card${c.length === 1 ? '' : 's'}</button><button data-a="batchno">Cancel</button></div>`); A.batchno = () => { $('#modal').hidden = true; }; A.batchgo = () => { $('#modal').hidden = true; c.forEach(add); save(); listing('tog')(); toast(`Added ${fmt(c.length)} cards.`); }; },
  paste: () => {
    const bad = []; let n = 0; const names = [...new Set(ALL.map(c => c.n))].map(x => [norm(x), x]).sort((a, b) => b[0].length - a[0].length);
    $('#pl').value.split('\n').map(s => s.trim()).filter(Boolean).forEach(l => {
      const q = ' ' + norm(l).replace(/ +/g, ' ') + ' ', o = +(/\b([6-9]\d)\b/.exec(l) || [])[1] || 0, hit = names.find(x => q.includes(' ' + x[0] + ' ')); if (!hit) return bad.push(l);
      const rest = q.replace(hit[0], '').trim(), sc = c => (rest.length > 2 && (norm(TH(c)).includes(rest) || rest.includes(norm(TH(c)))) ? 1000 : 0) - (o ? Math.abs(c.o - o) * 10 : 0) + c.o / 100 - (S.own[c.id] ? .5 : 0);
      const c = ALL.filter(x => x.n === hit[1]).sort((a, b) => sc(b) - sc(a))[0]; if (!S.own[c.id]) { add(c); n++; }
    }); save(); go('rebuild'); if (bad.length) { $('#pl').value = bad.join('\n'); toast(`Added ${n}. ${bad.length} not recognised, left in the box.`, 1); } else toast(`Added ${n} cards.`);
  },
  export: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })); a.download = `myteam-revival-${today()}.json`; a.click(); }, import: () => $('#imp').click(),
  reset: () => { modal('<h2>Start over?</h2><p>This erases your collection and progress in the launcher. Today’s backup in the save folder is kept.</p><div class="row mt"><button class="bad" data-a="wipe">Erase and start over</button><button data-a="close">Keep my team</button></div>'); A.wipe = () => { ALL.forEach(c => { if (c.base) { Object.assign(c, c.base, { k: 0 }); delete c.base; } }); S = fresh(); index(); save(); starter(); }; },
  rich: () => { S.mt += 100000; save(); hud(); toast('100,000 MT added.'); }, launch: async () => { try { await api('launch', {}); toast('Starting NBA 2K23.'); } catch (e) { toast(e.message, 1); } },
  restore: async () => { try { await api('restore', {}); await api('noball', {}); toast('Original roster and ball restored.'); go('set'); } catch (e) { toast(e.message, 1); } }, quit: async () => { clearTimeout(sv); await api('state', S); await api('quit', {}); document.body.innerHTML = '<main><h1>Launcher closed</h1><p>You can close this window.</p></main>'; }
};
function take(id) { if (!S.own[id]) return false; if (--S.own[id] < 1) { delete S.own[id]; S.line = S.line.map(i => i === id ? null : i); S.tt = S.tt.map(i => i === id ? null : i); } return true; }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled && A[b.dataset.a]) A[b.dataset.a](b); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden && !$('#modal').dataset.lock && S.started) A.close(); });

const index0 = () => window.CARDS.forEach(c => BY[c.id] = c);
// Version 1 saves used stand-in cards. Someone who had added every one of them gets every real card.
function upgrade(s) {
  if (s.v >= 2) return s; const had = Object.keys(s.own), all = had.length >= 2000; s.v = 2; delete s.custom; s.sets = {}; s.market = null; s.lst = []; s.own = {};
  if (all) window.CARDS.forEach(c => s.own[c.id] = 1); else { const pool = window.CARDS.filter(c => c.o <= 89); had.forEach(() => { const c = pool[rnd(pool.length)]; s.own[c.id] = 1; }); }
  const b = bestFive(Object.keys(s.own).map(i => BY[i]), 13); s.line = Array.from({ length: 13 }, (_, i) => b[i] ? b[i].id : null); s.tt = b.slice(0, 3).map(c => c.id); if (b.length < 13) s.started = false; return s;
}
function starter() {
  view = 'home'; hud(); $('#main').innerHTML = ''; const o = ['LeBron James', 'Stephen Curry', 'Giannis Antetokounmpo', 'Kevin Durant', 'Luka Doncic'].map(n => ALL.filter(c => c.n === n && c.f && c.o >= 84 && c.o <= 92).sort((a, b) => Math.abs(a.o - 88) - Math.abs(b.o - 88))[0] || ALL.filter(c => c.n === n && c.f).sort((a, b) => a.o - b.o)[0]).filter(Boolean);
  modal(`<h1>Welcome back to MyTEAM</h1><p>Pick a starter. You also get twelve cards to fill out the roster and 5,000 MT.</p><div class="row mt" style="justify-content:center;gap:18px">${o.map(c => card(c, { a: 'start' })).join('')}</div><p class="mt">Want your old team instead? Pick anyone, then open Rebuild and add the cards you had.</p>`, true);
  A.start = e => { const c = BY[e.dataset.id]; add(c); const got = [c]; for (let p = 0; p < 5; p++) for (let k = 0; k < (p < 2 ? 3 : 2); k++) { const q = ALL.filter(x => x.p === p && x.f && x.g !== 'fa' && x.o >= 74 && x.o <= (k ? 79 : 83) && !got.some(y => y.n === x.n)), z = q[rnd(q.length)]; got.push(z); add(z); } S.started = true; A.auto(); go('home'); };
}
window.addEventListener('DOMContentLoaded', async () => { try { const j = await api('state'); let d; try { d = await api('cache'); } catch { await api('quit', {}).catch(() => { }); document.body.innerHTML = '<main><h1>Launcher updated</h1><p>Close this window and open MyTEAM Revival.cmd again to finish. Your progress is safe.</p></main>'; return; } if (!d.empty) { DB = d; cleanDB(); } index0(); S = j.empty ? fresh() : upgrade(Object.assign(fresh(), { v: 1 }, j)); } catch (e) { document.body.innerHTML = '<main><h1>Launcher not running</h1><p>Open MyTEAM Revival.cmd, then reload this window.</p></main>'; return; } index(); if (S.started) { Object.keys(S.evo || {}).forEach(i => BY[i] && evolved(BY[i])); if (!S.cs) { S.cs = {}; try { const q = await api('auto'); if (q.state === 'final' && q.box) record({ me: { cards: mine(13) } }, q.home > q.away, null, q.box); } catch { } } save(); } setInterval(() => api('info').catch(() => { }), 240000); if (!S.started) return starter(); go('home'); resume(); });
