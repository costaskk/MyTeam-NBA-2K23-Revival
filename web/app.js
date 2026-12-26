'use strict';
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const {GEMS,GO,POS,TEX}=CardView;
const TEAMS = '76ers,Bucks,Bulls,Cavaliers,Celtics,Clippers,Grizzlies,Hawks,Heat,Hornets,Jazz,Kings,Knicks,Lakers,Magic,Mavericks,Nets,Nuggets,Pacers,Pelicans,Pistons,Raptors,Rockets,Spurs,Suns,Thunder,Timberwolves,Trail Blazers,Warriors,Wizards'.split(',');
const ATT = CardData.attr, AG2=CardView.moves;
const SHOW = [7, 6, 5, 0, 23, 22, 9, 11, 15, 14, 18, 19, 12, 13, 24, 28];
const gemOf = o => o >= 99 ? 'dark' : o >= 97 ? 'opal' : o >= 95 ? 'pink' : o >= 92 ? 'diamond' : o >= 90 ? 'amethyst' : o >= 87 ? 'ruby' : o >= 84 ? 'sapphire' : o >= 80 ? 'emerald' : o >= 75 ? 'gold' : o >= 70 ? 'silver' : 'bronze';
const price = c => Math.round(({ bronze: 120, silver: 200, gold: 450, emerald: 900, sapphire: 2000, ruby: 4200, amethyst: 8500, diamond: 17000, pink: 36000, opal: 65000, dark: 110000, fa: 1500 }[c.g] * (1 + (c.o % 3) * .12)) / 10) * 10;
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, '').trim();
// The day of the club. A career (app/career.js) has its own calendar that starts on 9 September 2022, the clock on the wall stays the same.
const realDay = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; }, carD = (c = S.career) => c.s + Math.max(0, realDay() - c.r) * (c.pace || 1);
const nowD = () => { const d = new Date(); return typeof S !== 'undefined' && S && S.career ? new Date(2022, 8, 9 + carD(), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds()) : d; }, NOW = () => nowD().getTime();
const AV = () => S?.career ? Car.avail() : ALL;   // the cards that are out: all of them, in a career those released so far
const rnd = n => Math.floor(Math.random() * n), today = () => nowD().toLocaleDateString('sv'), fmt = n => Math.round(n).toLocaleString('en-US');

const VIEW_KEY = 'mtr.local.view.v1', VALID_VIEWS = ['home','play','vs','events','asc','lineup','coll','gear','sets','packs','market','auction','tokens','agenda','missions','set','club','career','trophy','exch','prizes','balls'];
var S, ALL = [], BY = {}, view = (() => { try { const v = performance.getEntriesByType('navigation')[0]?.type==='reload' && sessionStorage.getItem(VIEW_KEY); return VALID_VIEWS.includes(v) ? v : 'home'; } catch { return 'home'; } })(), busy = false;
const fresh = () => ({ v: 2, name: 'MyTEAM', mt: 5000, tok: 0, xp: 0, own: {}, line: Array(13).fill(null), tt: [null, null, null], w: 0, l: 0, dom: {}, leg: {}, ttw: 0, ct: { w: 0, l: 0 }, lim: { wk: '', w: 0 }, daily: '', ag: {}, cnt: {}, sets: {}, market: null, lst: [], started: false, host: 13, free: 0 });
let saving=Promise.resolve();
async function api(p, body, raw) {
  if(p==='state'&&body!==undefined){
    const data=JSON.stringify(body);
    saving=saving.catch(()=>{}).then(()=>requestLocal('state',data,false));
    return saving;
  }
  const payload=body === undefined ? undefined : body instanceof Uint8Array ? body : JSON.stringify(body);
  return requestLocal(p,payload,raw);
}
async function requestLocal(p,payload,raw){
  const r = await fetch('/api/' + p, { keepalive:p==='state' && !!payload && new Blob([payload]).size<60000, method: payload !== undefined ? 'POST' : 'GET', headers: { 'X-MT': '1' }, body: payload });
  if (raw) { if (!r.ok) throw new Error(((await r.json().catch(() => 0)) || {}).error || 'Request failed'); return new Uint8Array(await r.arrayBuffer()); }
  const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Request failed'); return j;
}
let sv; const save = () => { clearTimeout(sv); sv = setTimeout(() => { sv=0; api('state', S).catch(e => toast('Could not save: ' + e.message, 1)); }, 0); window.MTCloud?.scheduleSave(); };
function toast(m, er) { if (toast.mute && !er) return; const t = $('#toast'); t.textContent = m; t.className = 'on' + (er ? ' er' : ''); clearTimeout(toast.t); toast.t = setTimeout(() => t.className = '', er ? 8500 : 4500); }
const SN = c => typeof c.s === 'number' ? SETN[c.s] : c.s || '', TH = c => { const n = SN(c), i = n.indexOf(' / '); return i < 0 ? n : n.slice(i + 3); };
OPP.forEach(c => { c.g = gemOf(c.o); c.s = 'Opponent'; });
function index() { ALL = window.CARDS; BY = {}; ALL.forEach(c => BY[c.id] = c); Object.entries(DB.st).forEach(([id, x]) => BY[id] && exact(BY[id], x)); }
const sum = c => c.k || (c.k = c.a.reduce((a, b) => a + b, 0)), plays = (c, p) => c.p === p || c.q === p, better = (a, b) => b.o - a.o || sum(b) - sum(a);
function exact(c,x) {
  if (!c || x.id && x.id!==c.id) return;
  const t=c.base||c;
  if(x.a) { for(const [i,v] of Object.entries(x.a)) t.a[i]=v; c.k=0; c.pa=Object.keys(x.a).length>=36; }
  if(x.b) t.b=x.b;
  if(c.base) evolved(c);
}
// Tendencies, hot zones and animations: from the player's own game record, overridden by a pasted 2KDB page.
const SIG = Object.keys(META.F), TI = META.T, TL = Object.keys(TI);
const codeName = (l, v) => (DB.an && DB.an[l] && DB.an[l][v]) || (l === 'D' ? META.D[v] : META.N[l] && META.N[l][v]);
const nameCode = (l, n) => { for (const t of [DB.an && DB.an[l], l === 'D' ? META.D : META.N[l]]) for (const k in t || {}) if (t[k] === n) return +k; return -1; };
function extra(c,ignoreEdits=false) {
  const b=c.x>=0?SRC[c.x]:null, p=DB.st[c.id]||{};
  if(!b && !p.t && !p.g && !p.z && !S?.animEdits?.[c.id])return null;
  const o={td:b?[...b[0]].map(x=>x.charCodeAt(0)-40):[],hz:p.z||b?.[1]||'',sg:b?.[2].slice(),dk:b?.[3].slice(),names:p.g||null,et:!!p.t,ez:!!p.z};
  for(const [i,v] of Object.entries(p.t||{}))o.td[i]=v;
  return Library.base(c,o,ignoreEdits);
}
const forGame = (c,ai=false) => { const e = extra(c,ai===true); return e ? Object.assign({}, c, { td: e.td, hz: e.hz, sg: e.sg, dk: e.dk, gameShoe:ai===true?null:Gear.gameShoe(c) }) : c; };

// Dynamic duos: 122 pairs. Boosts come from cards.js or from a 2KDB page copied with its duo switch on (DB.st[id].d).
const MATE = {}; DUOS.forEach(([a, b]) => { MATE[a] = b; MATE[b] = a; });
const boost = id => DB.st[id]?.d || BOOST[id] || null, mate = c => BY[MATE[c.id]];
// What the ratings and badges add up to, learnt from exact cards (tools/ovr.js). Only differences are used.
const ovrRaw = c => { const w = OW[c.p], b = c.b || ''; let t = w[0], k = 1; for (let i = 0; i < 37; i++) if (i !== 34) t += c.a[i] / 10 * w[k++]; for (let g = 0; g < 4; g++) { let n = 0; for (let i = g * 16; i < g * 16 + 16; i++) n += +b[i] || 0; t += n / 10 * w[k++]; } return t; };
const gemFor = (c, o) => c.g === 'fa' ? 'fa' : GO.indexOf(gemOf(o)) > GO.indexOf(c.g) ? gemOf(o) : c.g;
function boosted(c) {   // a duo lifts ratings, badges, the overall and with it the gem
  const x = boost(c.id); if (!x || c.lift) return c; const a = c.a.slice(), b = [...(c.b || '')]; for (const i in x.a) a[i] = Math.min(99, a[i] + x.a[i]); for (const i in x.b) if (b.length) b[i] = Math.min(4, +b[i] + x.b[i]);
  const n = Object.assign({}, c, { a, b: b.join(''), k: 0 }), o = x.o || Math.min(99, c.o + Math.max(1, Math.round(ovrRaw(n) - ovrRaw(c)))); return Object.assign(n, { o: Math.max(c.o, o), g: gemFor(c, Math.max(c.o, o)), lift: { o: c.o, g: c.g } });
}
// More: modes of their own file (challenges.js, rooftop.js, draft.js). Each says how its games are set up, what they are about and what a result means.
// Clutch Time can have its own thirteen (S.cl). Without one it uses the five-on-five lineup.
let lnTab = 'main'; const More = {}, lineFor = k => More[k]?.line ? More[k].line() : k === 'ct' && S.cl ? S.cl : k === 'lim' ? limLine() : S.line, shown = () => view === 'lineup' ? lineFor(lnTab) : S.line;
const lineC = k => { const L = mine(13, k); return L.map(c => paired(c, L) ? boosted(c) : c); };
const paired = (c, L) => !!MATE[c.id] && L.some(x => x && x.id === MATE[c.id]), activeDuos = (L = S.line) => DUOS.filter(d => d.every(i => L.includes(i)));
const onFloor = L => L.map(c => paired(c, L) && boost(c.id) ? Object.assign({}, c, { mate: MATE[c.id], duo: boosted(c) }) : c);   // live games: only while both are on the court
const inGame = L => L.map(c => S.duo !== false && paired(c, L) ? boosted(c) : c);                                                   // NBA 2K23: fixed for the whole game
function startDuo(d, T = S.line) { if (d.some(i => Exhib.away(i))) return toast(Exhib.NO, 1);   // puts both in the starting five, moves the players they replace to the bench
  const L = T, low = () => { let k = -1; for (let i = 5; i < 13; i++) { if (!L[i]) return i; if (!d.includes(L[i]) && (k < 0 || BY[L[i]].o < BY[L[k]].o)) k = i; } return k; };
  d.forEach(id => { L.forEach((x, i) => { if (x && BY[x].n === BY[id].n) L[i] = null; }); });
  d.forEach(id => { const c = BY[id], k = [c.p, c.q, 0, 1, 2, 3, 4].find(p => p !== undefined && !d.includes(L[p])), out = L[k]; L[k] = id; if (out) { const j = low(); if (j >= 0 && (!L[j] || BY[L[j]].o <= BY[out].o)) L[j] = out; } });
  for (let p = 0; p < 5; p++) if (!L[p]) { const b = [5, 6, 7, 8, 9, 10, 11, 12].filter(i => L[i]).sort((x, y) => plays(BY[L[y]], p) - plays(BY[L[x]], p) || BY[L[y]].o - BY[L[x]].o)[0]; if (b) { L[p] = L[b]; L[b] = null; } }
}

// ---------- card art and exact stats, read from 2KDB one page at a time as they are needed ----------
let DB = { v: 3, art: {}, st: {}, sets: {} }, jobs = [], working = false, dead = false, dbt;
const saveDB = () => { clearTimeout(dbt); if(Library.scanning)return; dbt = setTimeout(() => { dbt=0; api('cache', DB).catch(() => toast('Card library could not be saved.',1)); window.MTCloud?.scheduleCardCache?.(); }, 1500); };
const setPath = i => { const [a, b] = SETN[i].split(' / '); const e = x => encodeURIComponent(x.replace(/ /g, '_')); return `/collections/23/${e(a)}/${e(b)}`; };
function want(key) { if (S.online !== true || dead || Library.scanning) return; const i = jobs.indexOf(key); if (i >= 0) jobs.splice(i, 1); jobs.unshift(key); if (jobs.length > 5000) jobs.length = 5000; work(); }
const wantArt = cs => cs.slice().reverse().forEach(c => { if (c && typeof c.s === 'number' && !DB.art[c.id] && !DB.sets[c.s]) want('s' + c.s); });
const wantStats = cs => cs.slice().reverse().forEach(c => { if (c && c.id[0] === 'K' && !CardData.full(DB.st[c.id])) want('p' + c.id); });
async function work() {
  if (working) return; working = true;
  while (jobs.length && !dead) {
    const k = jobs.shift(), set = k[0] === 's', i = k.slice(1);
    try {
      const path = set ? setPath(+i) : '/player/' + i.slice(1), h = new TextDecoder().decode(await api('2kdb?p=' + encodeURIComponent(path), undefined, true)), d = new DOMParser().parseFromString(h, 'text/html');
      if (set) { const art = setArt(d); Object.assign(DB.art, art); DB.sets[i] = 1; Object.keys(art).forEach(paintArt);  } else { Library.importPage(h,i); }
      saveDB(); work.bad = 0;
    } catch (e) { if (/HTTP (403|429|503)/.test(e.message)) { dead = e.message; jobs = []; S.online = false; save(); break; } if ((work.bad = (work.bad || 0) + 1) >= 3) { dead = e.message || 'unknown error'; jobs = []; toast('2KDB did not answer the launcher (' + dead + '). You can still copy a 2KDB page and paste it here.', 1); } }
  } working = false;
}
// Fallback: a set or card page copied in the browser and pasted anywhere in the launcher.
document.addEventListener('paste', e => {
  if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; const h = e.clipboardData.getData('text/html'); if (!h) return;
  const d = new DOMParser().parseFromString(h, 'text/html'), txt = e.clipboardData.getData('text/plain') || '', art = setArt(d), ids = Object.keys(art).filter(i => BY[i]);
  const bigImage=[...d.querySelectorAll('img')].find(i=>/OVR\)$/.test(i.alt||'') && pic(i));
  const canonical=d.querySelector('link[rel=canonical]')?.getAttribute('href')||'';
  const pageId=canonical.match(/\/player\/(23\d+)/)?.[1];
  const artId=bigImage && CardData.artId(pic(bigImage));
  if(pageId && artId && artId!=='K'+pageId) return toast('Conflicting card IDs. Nothing imported.',1);
  const c=BY[artId || (pageId?'K'+pageId:'')], got=[];
  const g=/^\(\w+\) (.+) \((\d+) OVR\)$/.exec(bigImage?.alt||'');
  const bo=c=>(c.base||c).o;
  if (bigImage && !c) return toast('Cannot verify the card ID. Use Scan this card or import a saved player page.',1);
  if (c && g && norm(c.n)!==norm(g[1]==='Ming Yao'?'Yao Ming':g[1])) return toast('Card name and ID disagree. Nothing imported.',1);
  if (c) {
    const x = cardPage(d), t = tendPage(txt), m = animPage(txt), z = zonePage(d), du = duoPage(d), st = DB.st[c.id] = DB.st[c.id] || {id:c.id}, big = bigImage;
    if (big && keepArt(c.id, pic(big))) { paintArt(c.id); got.push('art'); }
    if (x) { if (du) Object.entries(du.a).forEach(([i, v]) => { if (x.a[i]) x.a[i] -= v; }); st.a = {...st.a,...x.a}; exact(c, st); got.push('ratings'); } if (du && MATE[c.id]) { if (g && +g[2] > bo(c)) du.o = +g[2]; st.d = du; got.push('duo boost'); } if (t) { st.t = t; got.push('tendencies'); tab = 'tend'; } if (m) { st.g = {...st.g,...m}; got.push('animations'); tab = 'anim'; } if (z) { st.z = z; got.push('hot zones'); }
    if (x && !t && !m) tab = 'rate'; if (Object.keys(st).length===1) delete DB.st[c.id];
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
const keepArt = (id, u) => { if (!u || CardData.artId(u)!==id || (px(u) && px(u) < 200) || px(u) < px(DB.art[id])) return false; DB.art[id] = u; return true; };
function cleanDB() {
  Object.keys(DB.art).forEach(i => { if (px(DB.art[i]) && px(DB.art[i]) < 200) delete DB.art[i]; });
  const ov = DB.v || 1; if (ov < 2) { Object.values(DB.st).forEach(x => { const a = x.a || {}; [a[17], a[20], a[25], a[26]] = [a[20], a[17], a[26], a[25]]; delete x.b; delete x.img; }); }
  if (ov < 3) { Object.values(DB.st).forEach(x => { if (x.a) [x.a[20], x.a[21]] = [x.a[21], x.a[20]]; }); DB.v = 3; saveDB(); }
}
function setArt(d) { const o = {}; d.querySelectorAll('a[href*="/player/"]').forEach(a => { const i = a.querySelector('img'), u = i && pic(i); if (u && !(px(u) && px(u) < 200)) { const id='K'+a.getAttribute('href').split('/').pop().split('?')[0]; if(CardData.artId(u)===id)o[id]=u; } }); return o; }
function cardPage(d) {
  const a = {}; d.querySelectorAll('p').forEach(p => { const v = p.previousElementSibling && p.previousElementSibling.textContent.trim(), i = ATT.indexOf(p.textContent.trim()); if (i >= 0 && /^\d\d$/.test(v)) a[i] = +v; });
  if (Object.keys(a).length < 25) return null;
  const g = [...d.querySelectorAll('img')].find(i => /OVR\)$/.test(i.alt || '')); return { a, img: g ? pic(g) : '' };
}
function paintArt(id) { document.querySelectorAll(`.card[data-id="${id}"]`).forEach(e => { const o = e.querySelector('.art,[data-picture]'); if (o) o.remove(); e.insertAdjacentHTML('beforeend', artTag(id)); }); }
const artTag = id => CardView.picture(DB.art[id],id);
const owned = () => Object.keys(S.own).filter(i => S.own[i] > 0 && BY[i]).map(i => BY[i]), atHome = () => owned().filter(c => !Exhib.away(c.id));   // atHome: not on an exhibition
// how: what this copy is, see marks.js. Nothing said: the owner's from the start.
// A reward ('n') can be a Holo too. Packs have rolled for it already and say so with 1.
const add = (c, how, rolled) => { if(RewardCards[c.id])Missions.earned(c.id); if (how === 'n' && rolled !== 1) { how = Mark.pull(c, false); if (/h/.test(how)) { num('holo'); setTimeout(() => toast(`Holo! ${c.o} ${c.n} came with a holographic finish.`), 900); } } return Mark.gain(c.id, typeof how === 'string' ? how : ''); };
const cnt = (k, n = 1) => S.cnt[k] = (S.cnt[k] || 0) + n;
const lineOvr = L => { const c = L.filter(Boolean).map(i => BY[i] || i); if (!c.length) return 0; const w = c.map((_, i) => i < 5 ? 3 : 1); return Math.round(c.reduce((a, x, i) => a + x.o * w[i], 0) / w.reduce((a, b) => a + b)); };

function card(c, o = {}) {
  const [, col] = GEMS[c.g], i = c.n.indexOf(' '), gi = { pink: 'elite_diamond', opal: 'elite_diamond', dark: 'elite_diamond' }[c.g] || c.g, n = S.own[c.id] || 0;
  const ev = evoOf(c), up1 = c.lift || (c.base && !c.lift ? c.base : null);
  const m = o.mk ?? (n ? Mark.at(c.id) : ''), g = Mark.gradeOf(m);   // o.mk: another copy than the one in the collection
  return CardView.face(c,{...o, n,showCount:!!o.n,col,i,gi,ev,up1,art:DB.art[c.id],set:TH(c),scanned:view==='coll'&&o.n&&Library.done(c),holo:/h/.test(m),trip:n&&o.mk===undefined&&o.trip!==0&&Exhib.away(c.id)?1:0,seal:Mark.seal(c.id,m,o.mk!==undefined||n>0),grade:g?[g,Grade.COL[g]]:0,desktop:true}).replace(/<\/button>$/, (ev ? bolts(c) : '') + '</button>');
}

// A thumbnail of the card for lists, tables and lines of text.
const mini = (c, a = 'nop') => c ? card(c, { a, cls: 'mini' }) : '';

// ---------- packs ----------
const PACKS = [
  { id: 'base', n: 'Base Pack', c: 1500, k: 5, tex: 'back', odds: { gold: 46, emerald: 26, sapphire: 16, ruby: 8, amethyst: 2.7, diamond: 1.1, pink: .2 } },
  { id: 'deluxe', n: 'Deluxe Pack', c: 5000, k: 5, tex: 'gem', odds: { gold: 22, emerald: 33, sapphire: 23, ruby: 13, amethyst: 5.5, diamond: 2.8, pink: .5, opal: .15, dark: .05 }, min: 'sapphire' },
  { id: 'diamond', n: 'Diamond Pack', c: 14000, k: 5, tex: 'diamond', odds: { emerald: 22, sapphire: 34, ruby: 24, amethyst: 11, diamond: 6.5, pink: 1.6, opal: .6, dark: .3 }, min: 'amethyst' },
  { id: 'end', n: 'End Game Pack', c: 45000, k: 3, tex: 'dark', odds: { ruby: 25, amethyst: 30, diamond: 28, pink: 10, opal: 4.5, dark: 2.5 }, min: 'diamond' }];
const FREE = { id: 'free', n: 'Daily Free Pack', c: 0, k: 3, tex: 'holo', odds: PACKS[0].odds, min: 'emerald' };
const pool = {}; const poolIn = g => pool[g] && pool[g].n === AV().length ? pool[g].c : (pool[g] = { n: AV().length, c: AV().filter(c => c.g === g && !RewardCards[c.id]) }).c;
// Early in a career the highest levels have no cards yet: the next lower level stands in, in the packs and in their printed odds.
const gemIn = g => { let i = GO.indexOf(g); while (i > 2 && !poolIn(GO[i]).length) i--; return GO[i] || g; }, poolOf = g => S?.career ? poolIn(gemIn(g)) : poolIn(g);
[...PACKS, FREE].forEach(p => { const all = p.odds; let c; Object.defineProperty(p, 'odds', { get: () => { if (!S?.career) return all; const n = AV().length; if (c?.n !== n) { const o = {}; Object.entries(all).forEach(([g, w]) => { const k = gemIn(g); o[k] = Math.round(((o[k] || 0) + w) * 100) / 100; }); c = { n, o }; } return c.o; } }); const m = p.min; if (m) Object.defineProperty(p, 'min', { get: () => S?.career ? gemIn(m) : m }); });
const packsNow = () => PACKS.filter(p => p.id !== 'end' || !S.career || Car.D() >= 294);   // End Game players came with Season 8
function roll(odds, min) { let e = Object.entries(odds); if (min) e = e.filter(([g]) => GO.indexOf(g) >= GO.indexOf(min)); let t = e.reduce((a, b) => a + b[1], 0) * Math.random(); for (const [g, w] of e) if ((t -= w) <= 0) return g; return e[e.length - 1][0]; }
function rip(p) { const r = [], n=Math.min(Math.max(1,p.k-1),(p.min?2:1)+(Math.random()<.22?1:0)); for (let i = 0; i < n; i++) { const c = poolOf(roll(p.odds, i === n - 1 ? p.min : null)); r.push(c[rnd(c.length)]); } return Gear.pack(r,p.k); }
// Opening a pack, its animation and the packs page: packs.js

// ---------- modes ----------
const bestFive = (cards, n = 10) => { const s = cards.slice().sort(better), r = [], used = new Set(); for (let k = 0; k < Math.ceil(n / 5); k++) for (let p = 0; p < 5; p++) { const c = s.find(x => !used.has(x.id) && !r.some(y => y.n === x.n) && plays(x, p)) || s.find(x => !used.has(x.id) && !r.some(y => y.n === x.n)); if (c) { used.add(c.id); r.push(c); } } return r.slice(0, n); };
let legends; const LEG = () => legends || (legends = [...new Set(OPP.filter(c => c.t >= 30 && c.t < 255).map(c => c.t))].map(t => ({ t, cards: bestFive(OPP.filter(c => c.t === t), 13) })).filter(x => x.cards.length >= 8).map(x => ({ ...x, o: lineOvr(x.cards), name: 'Team ' + x.cards.slice().sort((a, b) => b.o - a.o)[0].n })).sort((a, b) => a.o - b.o).slice(-30));
const week = () => { const d = nowD(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + (S?.career ? 2 : 6)) % 7); return d.toLocaleDateString('sv'); };   // Monday; in a career Friday, the day new things came out
const rivals = (lo, hi, n) => { let c = AV().filter(x => x.o >= lo && x.o <= hi); for (let k = lo - 1; k > 60 && new Set(c.map(x => x.n)).size < Math.max(18, n + 8); k--) c = AV().filter(x => x.o >= k && x.o <= hi); const r = []; for (let i = 0; i < n; i++) { let p = c.filter(x => x.p === i % 5 && !r.some(y => y.n === x.n)); if (!p.length) p=c.filter(x=>!r.some(y=>y.n===x.n)); if (!p.length) p=AV().filter(x=>!r.some(y=>y.n===x.n)); r.push(p[rnd(p.length)]); } return r; };
const mine = (n, k) => lineFor(k).slice(0, n).filter(Boolean).map(i => BY[i]).filter(Boolean);
function ready(k) { if (k === 'lim') return true; if (mine(5, k).length < 5) { toast(k === 'ct' ? 'Fill your five Clutch Time starters first.' : 'Fill your five starters first.', 1); lnTab = k === 'ct' ? 'ct' : 'main'; go('lineup'); return false; } return true; }

const CTN = ['Buzzer Beaters', 'Last Shot Crew', 'Fourth Quarter Kings', 'Ice in the Veins', 'Deep Range Squad', 'Shot Clock Killers'];
function setup(m) {
  if (m.k === 'on') return Versus.game(m);
  let opp, size = 5, poss, per = 4, base, tok, done; const X = More[m.k];
  if (X) ({ opp, size = 5, base, tok } = X.setup(m));
  if (m.k === 'dom') { const z = Math.floor(m.t / 100); opp = squad(m.t % 100, z); const p = TTD[domLv(m)][4]; poss = 22; base = Math.round([700, 1100, 1600][z] * p); tok = Math.round([3, 5, 8][z] * p); }
  if (['spot', 'flash', 'wk', 'boss'].includes(m.k)) ({ opp, poss, per, base, tok } = eventGame(m.k, m.t));
  if (m.k === 'leg') { opp = LEG().find(x => x.t === m.t); const p = TTD[domLv(m)][4]; poss = 22; base = Math.round(1500 * p); tok = Math.round(8 * p); }
  if (m.k === 'ct') { const o = Math.max(74, Math.min(98, lineOvr(S.cl || S.line) - 2 + Math.floor(ctTier() / 3) + Math.min(4, Math.floor((S.ct.run || 0) / 2)))); opp = { name: CTN[(S.ct.w + S.ct.l) % CTN.length], cards: rivals(o - 2, o + 1, 13) }; poss = 26; per = 1; base = 800; tok = 4; }
  if (m.k === 'lim') { const p = TTD[modeLv(m)][4]; opp = limRivals(); base = Math.round(1300 * p); tok = Math.round(6 * p); }
  if (m.k === 'unl') { const p = TTD[modeLv(m)][4]; opp = unlRivals(); base = Math.round(1100 * p); tok = Math.round(5 * p); }
  if (qlOf(m) && m.k !== 'ct') { poss = Math.round(4.4 * qlOf(m)); per = 4; }
  if (m.k === 'archive') { opp = Missions.opponent(m); base = 1000; tok = 4; }
  if (m.k === 'tt') { opp = m.challenge ? Missions.opponent(m) : ttRivals(); const p = TTD[m.challenge ? m.difficulty : ttTier()][4]; size = 3; poss = 60; per = 1; base = Math.round(500 * p); tok = Math.round(2 * p); }
  if (X && size === 3) { poss = 60; per = 1; }
  const me = { name: S.name, cards: X?.team ? X.team(m) : (size === 3 ? S.tt.map(i => BY[i]) : mine(13, m.k)).map(tuned) }, raw = me.cards;
  opp = Object.assign({}, opp, { cards: opp.cards.map(asBase).map(c => lifted(c, opp.up || 0)) }); opp = Object.assign({}, opp, { cards: onFloor(size === 5 ? full13(opp.cards) : opp.cards) }); me.cards = onFloor(me.cards); const ev = eventBy(m.k); return { m, opp, size, poss, per, base, tok, me, raw, eid: ev && ev.id, to: size === 3 ? 21 : 0, ct: m.k === 'ct', lv: m.challenge ? m.difficulty : levelOf(m), ql: qlOf(m) };
}
const NM = { tt: 'Triple Threat', ct: 'Clutch Time', unl: 'Unlimited', lim: 'Limited', dom: 'Domination', leg: 'Legends Domination', spot: 'Spotlight event', flash: 'Flash event', wk: 'Weekend League', boss: 'Boss game', fest: 'Seasonal event' };
function preview(m) {
  if (Pb.must() || Pb.waiting()) return Pb.next().then(() => Pb.must() || preview(m));   // a broken prize ball first: open it, choose the next one
  const X = More[m.k], stop = X?.block(m); if (stop) { toast(stop, 1); if (X.page) go(X.page); return; }
  if ((m.k === 'tt' || X?.size?.(m) === 3) && m.k !== 'try') { if (S.tt.some(i => !BY[i])) { toast('Pick three players for Triple Threat first.', 1); lnTab = 'tt'; go('lineup'); return; } } else if (!X?.team && !ready(m.k)) return;
  if (m.k === 'lim') { const t = limT(); if (!t.open || !limOk(limRule(), limLine())) { toast('Your Limited lineup does not follow this week\'s rules yet.', 1); go('lim'); return; } }
  const no = eventBlock(m.k, m.t); if (no) { toast(no, 1); return; }
  const G = setup(m), side = (t, r) => { const L = t.cards.slice(0, G.size).map(x => x.duo || x); return `<div class="vsd-s ${r ? 'r' : ''}"><header><img alt="" src="${r ? t.img || (t.logo !== undefined ? `art/logo${t.logo}.png` : 'art/myteam.png') : crest()}"><div><h2>${esc(t.name)}</h2><p><b>${lineOvr(t.cards.map(x => x.duo || x))}</b> overall</p></div></header><div class="vsd-f n${L.length}">${L.map(x => card(x, { sm: 1 })).join('')}</div></div>`; };
  A.pstar = e => preview(Object.assign({}, m, { s: +e.dataset.k }));
  const nm = NM[m.k] || More[m.k]?.n || 'MyTEAM';
  modal(`<div class="vsd"><div class="row sp vsd-h"><div><small>${esc(nm)}</small></div><span class="row"><button data-a="lnt" data-k="${G.size === 3 ? 'tt' : G.ct ? 'ct' : m.k === 'lim' ? 'lim' : 'main'}" ${m.k === 'draft' ? 'hidden' : ''}>Change lineup</button><button data-a="close">Back</button></span></div>${isDom(m) ? starPick(m) : ''}<div class="vsd-m">${side(G.me)}<i class="vsd-v" aria-hidden="true">VS</i>${side(G.opp, 1)}</div>${ruleStrip(G)}
  <div class="vsd-b"><div class="box main"><div><h3>Play it in NBA 2K23</h3><p>${G.size === 3 ? 'Straight into a three-on-three on the blacktop. You are the Ballerz.' : G.ct ? 'On the Clutch Time court, with the four-point line. It stops after five minutes, and a level score goes to sudden death.' : `${esc(hostName())} takes the place of the ${TEAMS[hostFor(m)]}, your opponent the place of the ${TEAMS[awayFor(m)]}.`} ${G.lv === undefined ? '' : `The launcher sets the difficulty${G.ql ? ' and quarter length' : ''} first. `}Score and stats are read at the end.</p>${Portraits.showCards()?'<p class="dim">Both teams’ cards · F8 or LB + RB + R3 to cycle in game</p>':''}</div>${G.size === 5 ? lookLine(hostFor(m), G.ct) : ''}<div class="row"><button class="go big" data-a="ingame">Play this game</button><button data-a="score">Enter final score</button></div></div>
  <div class="box"><div><h3>Coach it here</h3><p>${G.ct ? 'One quarter, four-point shots, sudden death if it is level.' : G.size === 3 ? 'First to 21, baskets count one and two.' : 'Four quarters from the real card ratings. You set the tactics each quarter.'}</p></div><button data-a="sim">Tip off</button></div></div></div>`);
  A.sim = () => live(G); A.ingame = () => ingame(G); A.score = () => manual(G);
}
const hostFor = m => m.k === 'on' ? m.home.seat : ['dom', 'dom2'].includes(m.k) && m.t % 100 === S.host ? (S.host + 1) % 30 : S.host;
const awayFor = m => m.k === 'on' ? m.away.seat : ['dom', 'dom2'].includes(m.k) ? m.t % 100 : [28, 4, 1].find(t => t !== hostFor(m));
const CTCOURT = 202;   // row of the Clutch Time arena in the game's own arena table
const ttFill = L => pickBy(dayNo(), AV().filter(c => c.o <= 74 && c.r >= 0 && !L.some(x => x.n === c.n)), 7);   // seven low cards, so the six chosen ones lead the list on the Blacktop screen
const gameJob = (G, id, x) => Object.assign(G.size === 3 ? { id, mode: 'tt', left: 0, right: 0, me: G.me.cards.map(c => c.n), opp: G.opp.cards.map(c => c.n) } : { id, mode: G.ct ? 'ct' : '', qlen: G.ql, left: awayFor(G.m), right: hostFor(G.m), teamName: hostName(G.m), foeName: G.m.k === 'on' ? G.opp.name : undefined, guest: G.m.k === 'on' ? G.m.away.handle : undefined, me: ((S.pend && S.pend.id === id && S.pend.me) || (More[G.m.k] ? G.raw.map(c => c.id) : lineFor(G.m.k))).map(i => BY[i]).filter(Boolean).map(c => c.n), opp: G.opp.cards.map(c => c.n) }, { diff: G.lv, lineup: G.me.cards.map(c => ({id:c.id,n:c.n})), foes: G.opp.cards.map(c => ({id:c.id,n:c.n})) }, x || {});
async function startGameReader(G,id,options){
  const job=gameJob(G,id,options);
  job.cardNames=await Portraits.present(G,id);
  await api('auto',job);
}
// The owner's team wears its own name in the game.
const hostName = m => m && m.k === 'on' ? m.home.full : Team.full();
const howTo = G => G.size === 3 ? 'In NBA 2K23 open Play Now, Blacktop, Three vs Three. All six players are on the 76ers: give yours to the Ballerz on the right.' : `In NBA 2K23 choose Play Now and pick ${esc(hostName(G.m))} (where the ${TEAMS[hostFor(G.m)]} were) against ${G.m.k === 'on' ? esc(G.opp.name) + ' (where the ' + TEAMS[awayFor(G.m)] + ' were)' : 'the ' + TEAMS[awayFor(G.m)]}.${G.ct ? ' Play five minutes of the first quarter. If it is level then, play on: the next bucket wins.' : ''} If your players don't show, load the default roster in the game's Roster menu.`;
function rosterJobs(G,mineL) {
  const me=inGame(mineL).map(c=>Versions.apply(forGame(c)));
  const opp=inGame(G.opp.cards).map(c=>Versions.apply(forGame(c,true)));
  if(opp.length!==(G.size===3?3:13) || new Set(opp.map(c=>c.n)).size!==opp.length)
    throw Error('Incomplete or duplicate opponent lineup. Choose the matchup again.');
  return G.size===3 ? [{team:0,cards:me.concat(opp,ttFill(me.concat(opp)).map(c=>forGame(c,true)))}] :
    [{team:hostFor(G.m),cards:me},{team:awayFor(G.m),cards:opp}];
}
async function ingame(G, sure) {
  if (busy) return; busy = true;
  try {
    const inf = await api('info').catch(() => ({}));
    if (inf.running) {
      if (!sure) { busy = false; modal('<h2>NBA 2K23 is open</h2><p>It reads the teams only when it starts, so it has to close first. Finish anything you want to keep there.</p><div class="row mt"><button class="go" data-a="closeplay">Close it and start this game</button><button data-a="close">Cancel</button></div>'); A.closeplay = () => ingame(G, 1); return; }
      modal('<h2>Closing NBA 2K23</h2><p>One moment.</p>', true); const c = await api('closegame', {}); if (!c.ok) throw new Error('NBA 2K23 did not close. Quit it yourself, then try again.');
    }
    modal(`<h2>Preparing both ${G.size === 3 ? 'trios' : 'teams'}</h2><p>Writing ${G.size === 3 ? 'all six cards' : 'your lineup and the opponent'} into NBA 2K23. This takes up to half a minute.</p><p id="prep" class="dim"></p>`, true); await new Promise(r => setTimeout(r, 80));
    // Extra faces (community scans) are put into unused slots the first time one of them is needed.
    const mineL = G.size === 3 ? G.me.cards : More[G.m.k] ? G.raw : mine(13, G.m.k).map(tuned); let X; const need = L => L.some(c => c.r < 0 && XFACES[faceKey(c.n)]); if (need(mineL) || need(G.opp.cards)) try { await api('faces', {}); X = { FACES: Object.assign({}, FACES, XFACES), DONOR }; } catch (e) { toast(/not found/.test(e.message) ? 'Close the launcher and open it again to use the new faces.' : 'New faces not added: ' + e.message, 1); await new Promise(r => setTimeout(r, 3000)); }
    const look = G.size === 3 ? undefined : lookJob(hostFor(G.m), G.ct ? CTCOURT : undefined);
    if (G.ct && look) look.clutch = true;
    await GameArt.load();   // the versions of each player
    const jobs = rosterJobs(G,mineL);
    await Portraits.prepare(jobs, (i, n) => { const e = $('#prep'); if (e) e.textContent = `Drawing the players' cards for the game, ${i} of ${n}.`; }); { const e = $('#prep'); if (e) e.textContent = 'Writing the roster.'; }
    // Without the logo the team still gets its name, and keeps the logo of the team it replaces.
    const team = G.size === 5 ? Team.job(hostFor(G.m)) : undefined; if (team) try { await Team.useLogo(t => { const e = $('#prep'); if (e) e.textContent = t; }); } catch (e) { team.logo = ''; toast(/not found/.test(e.message) ? 'Close the launcher and open it again to use your logo in the game.' : 'Logo not changed: ' + e.message, 1); }
    const out = Patch.build(await api('roster', undefined, true), jobs, pako, { extra: X, look, team }); await api('apply', out); await useBall(G.size === 5 && !G.ct);
    const how = howTo(G);
    if (S.auto !== false) {
      const id = 'g' + Date.now(); S.pend = { id, m: G.m, eid: G.eid, name: G.opp.name, up:G.opp.up||0, cards: G.opp.cards.map(c => c.id), me: G.size === 3 || More[G.m.k] ? G.me.cards.map(c => c.id) : lineFor(G.m.k).slice(), goals: liveGoals(G) }; await startGameReader(G,id); save(); await api('launch', {}); follow(G, id, how);
    } else { await Portraits.present(G,'m'+Date.now(),true); await api('launch', {}); manual(G, how); }
  } catch (e) { toast(/not found/.test(e.message) ? 'Close the launcher and open it again to finish the update.' : e.message, 1); preview(G.m); } busy = false;
}
// Follows auto.ps1: it opens the matchup, keeps the score and reads the box score after the buzzer.
let polling = 0;
function follow(G, id, how, late) {
  const my = ++polling, T = [hostName(G.m), G.m.k === 'on' ? G.opp.name : TEAMS[awayFor(G.m)]], STEP = [['boot', 'NBA 2K23 starts'], ['menu', `${G.lv === undefined ? '' : `${TTD[G.lv][0]} difficulty${G.ql ? `, ${G.ql}-minute quarters` : ''}, then `}${G.size === 3 ? 'Blacktop, three on three' : 'Quick Play'}`], ['teams', G.size === 3 ? 'Both trios are picked' : `${T[0]} against ${T[1]}${G.ct ? ', on the Clutch Time court' : ''}`], ...(G.m.k === 'on' ? [['guest', `${G.m.away.handle} joins over Steam`]] : []), ['playing', G.size === 3 ? 'You play, first to 21' : G.ct ? 'You play five minutes' : 'You play'], ['reading', 'Score and stats are read']], at = { start: 0, boot: 0, you: 2, menu: 1, teams: 2, loading: 2, playing: 3, reading: 4, final: 5 }; if (G.m.k === 'on') Object.assign(at, { playing: 4, reading: 5, final: 6 }); const live0 = at.playing;
  // A fresh reader for a game that is already running: after a reload, when the first one has gone quiet, or on request.
  let born = Date.now(); const again = s => { born = Date.now(); const own = s?.board || s; return startGameReader(G,id,{ read:true,away:own?.away??null,home:own?.home??null,sd:!!s?.ct?.sd,shots:s?.shots||[],plays:Math.max(0,...[...(s?.feed||[]),...(s?.shots||[])].map(x=>x?.n||0)) }); };
  let lastAt = late ? live0 : 0; const stop = () => { polling++; S.pend = null; save(); api('autostop', {}).catch(() => { }); };
  let shown = '', plays = '', pts = '';
  const buttons = k => `<div class="row lg-act">${k >= live0 ? '<button class="go" data-a="readnow">Read the result now</button>' : ''}<button data-a="byhand">Enter the score myself</button><button data-a="dropgame">Cancel this game</button></div>`;
  const draw = s => {
    const you = s.state === 'you', k = s.guest ? 3 : at[s.state] === undefined || you ? lastAt : at[s.state], on = k >= live0 && s.home !== null && s.home !== undefined && s.away !== null && s.away !== undefined && !you; lastAt = k; liveCue.step(id, s);
    const body = on ? livePage(G, s) : `<div class="lg-boot"><div class="lg-vs"><div><img alt="" src="${crest()}"><h2>${esc(G.me.name)}</h2></div><b>VS</b><div>${liveBadge(G.opp)}<h2>${esc(G.opp.name)}</h2></div></div><ol>${STEP.map(([, t], i) => `<li class="${i < k ? 'ok' : i === k ? 'on' : ''}">${esc(t)}</li>`).join('')}</ol>${you ? `<p class="rule ${s.guest ? 'yes' : 'no'}">${esc(s.msg)}</p>` : ''}${s.warn ? `<p class="rule no">${esc(s.warn)}</p>` : ''}${window.Versus && s.guest ? Versus.strip() : ''}<p>${s.guest ? 'The app does not press anything now. It takes over again when the game has started.' : you ? 'Do that in NBA 2K23. After that the launcher goes on by itself.' : k < live0 ? 'Don\'t touch the keyboard or controller until the game has loaded. The launcher is pressing the buttons.' : G.ct ? 'Play the first quarter. When the clock runs out the launcher checks the score. If it is level, play on: the next bucket wins.' : G.size === 3 ? 'Play to 21 and stay on the screen that follows. The launcher opens the box score.' : 'Play to the final buzzer and stay on the screen that follows. The launcher opens the box score.'}</p></div>`;
    const foot = buttons(you && k > 1 && !s.guest ? live0 : k), all = body + foot; const fresh = !$('#modal:not([hidden]) #live-game'); if (all === shown && !fresh) return; shown = all;
    if (fresh) modal('<div id="live-game"></div><div id="live-foot"></div>', true);
    const f = $('#live-foot'); if (fresh || f.dataset.k !== foot) { f.innerHTML = foot; f.dataset.k = foot; }
    $('#live-game').innerHTML = body + (on && s.warn ? `<p class="rule no">${esc(s.warn)}</p>` : '');
    // Only a new basket moves on the page.
    const now = (s.feed || []).map(x => x.score + x.pts).join(), sc = [s.home, s.away].join(); if (now === plays || fresh) document.querySelectorAll('#live-game .new').forEach(e => e.classList.remove('new')); if (pts && sc !== pts && on) { const [h, a] = pts.split(','); if (+h !== s.home) $('#live-home')?.classList.add('hit'); if (+a !== s.away) $('#live-away')?.classList.add('hit'); } plays = now; pts = on ? sc : '';
    A.readnow = () => { again(s).then(() => toast('Switch to NBA 2K23 within a few seconds and leave its end screen open.')).catch(e => toast(e.message, 1)); };
    A.flip4 = e => api('four', { id, n:+e.dataset.n }).then(() => toast('Changed. The score follows in a moment.')).catch(x => toast(x.message, 1));
    A.byhand = () => { stop(); manual(G, how, null, null, s.shots); }; A.dropgame = () => { stop(); go(G.m.k === 'on' ? 'vs' : 'play'); };
  };
  const tick = async () => {
    clearTimeout(follow.t); if (my !== polling) return; let s; try { s = await api('auto'); } catch { s = null; } if (my !== polling) return;
    if (s && s.id === id) {
      if (G.m.k === 'on') Versus.heard(G, s);
      if (s.done) {
        polling++; const P = S.pend, a = s.home, b = s.away; S.pend = null; save(); const sd = !!(s.result ? s.result.sudden : s.ct && s.ct.sd);
        if (s.state === 'final' && a !== null && b !== null && (a !== b || s.board && s.board.home !== s.board.away)) { const ok = s.box && s.box.some(x => x && x.length); if (!ok) toast('Score read. The player stats could not be read this time.', 1); const R = ok ? s.box.map(x => x || []) : null; if (P) { P.r = { a, b, R, shots:s.shots, sd, board:s.board }; S.pend = P; save(); } return ended(G, a, b, R, s.shots, sd, s.board); }
        return manual(G, `${s.msg} ${s.state === 'lost' || s.state === 'roster' ? how : 'If you finished the game, enter the score.'}`, a, b, s.shots);
      }
      draw(s); if (['playing', 'reading'].includes(s.state) && s.at && Date.now() / 1000 - s.at > 75 && Date.now() - born > 75000) again(s).catch(() => { });
    } clearTimeout(follow.t); follow.t = setTimeout(tick, s?.state === 'playing' ? 850 : 2000);
  }; draw({ state: 'boot' }); setTimeout(tick, 2500); follow.now = tick;
}
function resume() { const p = S.pend; if (!p) return false; if (p.m.k === 'on') { const G = setup(p.m); if (p.r) ended(G, p.r.a, p.r.b, p.r.R, p.r.shots, p.r.sd, p.r.board); else follow(G, p.id, howTo(G), 1); return true; } const G = setup(p.m), L = p.cards.map(i => BY[i] || OPP.find(c => c.id === i)).filter(Boolean); G.eid = p.eid; if (L.length >= (G.size === 3 ? 3 : 5)) G.opp = { name:p.name, up:p.up||0, cards:onFloor(L.map(asBase).map(c=>lifted(c,p.up||0))) }; if (p.r) { ended(G, p.r.a, p.r.b, p.r.R, p.r.shots, p.r.sd, p.r.board); return true; } follow(G, p.id, 'In NBA 2K23 choose Play Now, Quick Play.', 1); return true; }
const faceKey = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 -]/g, '').replace(/[- ]+/g, ' ').trim();
function manual(G, msg, a0, b0, shots) {
  const F = fourTally(shots);
  modal(`<h2>Final score</h2><p>${esc(msg || 'Enter the result of the game you played in NBA 2K23.')}</p><form class="row mt" id="sf"><label>${esc(G.me.name)} <input name="a" type="number" value="${a0 || ''}" min="0" max="250" required style="width:90px"></label><label>${esc(G.opp.name)} <input name="b" type="number" value="${b0 || ''}" min="0" max="250" required style="width:90px"></label>${G.ct ? `<label>Four-pointers you made <input name="f" type="number" value="${F.n}" min="0" max="60" style="width:80px"></label>` : ''}${G.m.k === 'sk' ? `<label class="row"><input name="met" type="checkbox"> ${esc(Chal.text(G.m.c))}</label>` : ''}<button class="go">Claim rewards</button><button type="button" data-a="reread">Read it from NBA 2K23</button><button type="button" data-a="close">Cancel</button></form>${G.ct ? '<p>Count a shot from behind the four-point line as four points here. NBA 2K23 shows only three for it.</p>' : ''}`);
  A.reread = async () => { try { const inf = await api('info'); if (!inf.running) return toast('NBA 2K23 is not running, so there is nothing to read.', 1); const id = 'g' + Date.now(); S.pend = { id, m: G.m, eid: G.eid, name: G.opp.name, up:G.opp.up||0, cards: G.opp.cards.map(c => c.id), me: G.me.cards.map(c => c.id), goals: liveGoals(G) }; save(); await startGameReader(G,id,{read:true,away:null,home:null}); follow(G, id, howTo(G), 1); toast('Switch to NBA 2K23. I read the game as it goes, or its end screen.'); } catch (e) { toast(e.message, 1); } };
  $('#sf').onsubmit = e => { e.preventDefault(); const a = +e.target.a.value, b = +e.target.b.value; if (a === b) return toast('A game can’t end in a tie.', 1); if (e.target.met) G.met = e.target.met.checked; if (G.ct) { const n = Math.max(0, +e.target.f.value || 0); G.fours = { n, by: n >= F.n ? F.by : {} }; } finish(G, a, b, null, 1.5); };
}
function live(G) {
  const g = Sim.Game(G.me, G.opp, { size: G.size, four: G.ct, ones: G.size === 3 }), QL = (G.ql || 12) * 60; if (G.lv !== undefined) g.teams[1].edge = simEdge(G); let q = 0, t = null, fast = 1, line = [0], seen = 0, tac = 'balanced';
  const lg = x => x.logo !== undefined ? `<img class="sbl" alt="" src="art/logo${x.logo}.png">` : `<img class="sbl" alt="" src="${x === G.me ? crest() : 'art/myteam.png'}">`, sd = () => G.ct && q >= G.per;
  const time = () => { if (G.to || sd()) return ''; const n = G.poss, d = g.poss - n * q, s = Math.max(0, Math.round(QL * (1 - d / n))); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const per = () => G.to ? 'First to 21' : sd() ? 'Sudden death' : q >= G.per ? 'Overtime' : G.per === 1 ? 'One quarter' : `Quarter ${q + 1}`;
  const paint = () => {
    const [a, b] = g.teams; [['#sa', a], ['#sb', b]].forEach(([s, x]) => { const e = $(s); if (+e.textContent !== x.pts) { e.textContent = x.pts; e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); } }); $('#per').textContent = per(); $('#clk').textContent = time();
    const f = $('#feed'), nw = g.log.slice(seen); seen = g.log.length; f.insertAdjacentHTML('beforeend', nw.slice(-40).map(l => `<div class="${l.t === 0 ? 'me' : ''} ${l.big ? 'big' : ''}">${l.score.join('-')}&ensp;${esc(l.s)}</div>`).join('')); while (f.children.length > 60) f.firstChild.remove(); f.scrollTop = f.scrollHeight; line.push(a.pts - b.pts);
    const m = Math.max(8, ...line.map(Math.abs)), N = line.length - 1, pts = line.map((v, i) => `${(i / (N || 1) * 600).toFixed(1)},${(40 - v / m * 36).toFixed(1)}`).join(' '); $('#mom').innerHTML = `<line x1="0" x2="600" y1="40" y2="40"/><polyline points="${pts}"/>`;
    const top = x => x.cards.map(c => [c, x.box[c.id]]).sort((p, r) => r[1].pts - p[1].pts)[0]; $('#lead').innerHTML = [a, b].map(x => { const [c, s] = top(x); return `<span class="who">${mini(c)}<b>${esc(c.n)}</b> ${s.pts} pts, ${s.reb} reb, ${s.ast} ast</span>`; }).join('');
  };
  const over = () => { const [a, b] = g.teams; return G.to ? g.teams.some(x => x.pts >= G.to) : sd() ? a.pts !== b.pts : g.poss >= G.poss * (q + 1); };
  const tick = () => { if (!$('#per')) return clearInterval(t); for (let i = 0; i < fast; i++) if (!over()) g.step(); paint(); if (over()) { clearInterval(t); t = null; g.endPeriod(); const [a, b] = g.teams; if (G.to || a.pts !== b.pts && q + 1 >= G.per) { Snd.play('level-up-overlay', { v: a.pts > b.pts ? .5 : 0, len: 3 }); $('#per').textContent = 'Final'; $('#clk').textContent = ''; $('#ctl').innerHTML = `<h2 class="fin">${a.pts > b.pts ? 'You win' : 'You lose'}, ${a.pts}-${b.pts}</h2>`; return setTimeout(() => finish(G, a.pts, b.pts, g, 1, null, { sudden: sd() }), calm() ? 200 : 1300); } q++; paint(); ctl(sd() ? 'Overtime is sudden death, the first bucket wins' : q >= G.per ? 'Overtime' : `Quarter ${q + 1}`); } };
  const ctl = label => { $('#ctl').innerHTML = `<h3>${label}. Choose your game plan</h3><div class="row mt" style="margin-top:10px">${Object.entries(Sim.TACTICS).map(([k, v]) => `<button class="${k === tac && q ? 'go' : ''}" data-a="tac" data-k="${k}">${v.n}</button>`).join('')}</div>`; };
  A.tac = e => { tac = g.teams[0].tactic = e.dataset.k; g.teams[1].tactic = ['balanced', 'bombs', 'paint', 'lock'][rnd(4)]; if (t) return plan(); fast = 1; t = setInterval(tick, sd() ? 900 : G.ct ? 420 : 190); plan(); };
  const plan = () => { $('#ctl').innerHTML = `<div class="row">${Object.entries(Sim.TACTICS).map(([k, v]) => `<button class="${k === tac ? 'go' : ''}" data-a="tac" data-k="${k}">${v.n}</button>`).join('')}<button data-a="fast" style="margin-left:auto">Skip ahead</button></div>`; };
  A.fast = () => { fast = 400; };
  modal(`<div class="sbd"><div class="sbt">${lg(G.me)}<h2>${esc(G.me.name)}</h2></div><div class="d" id="sa">0</div><div class="sbc"><b id="per"></b><span id="clk"></span></div><div class="d" id="sb">0</div><div class="sbt r">${lg(G.opp)}<h2>${esc(G.opp.name)}</h2></div></div><svg id="mom" viewBox="0 0 600 80" preserveAspectRatio="none" role="img" aria-label="Score margin over the game"></svg><div class="lead" id="lead"></div><div class="feed" id="feed"><div>Players are on the floor.${G.ct ? ' One five-minute quarter, shots from behind the far line count four.' : ''}</div></div><div class="mt" id="ctl"></div>`, true);
  paint(); line = [0]; ctl(G.to ? 'Tip off' : G.ct ? 'Clutch Time' : 'Quarter 1');
}
function finish(G, a, b, g, mul, real, x = {}) {
  const mul0 = mul > 1, b4 = snap(); if (mul0 && !x.asked && S.exit === 'close') setTimeout(() => A.exitgame(), 400);
  const played = mul > 1, ev = scored(G, a > b, Math.abs(a - b), a, mul > 1); mul *= ev.mul;
  const win = a > b, d = a - b, k = G.m.k; const pf = hasPerf(G.m) ? perf(G, a, b, g, real) : null; let mt = Math.round((win ? G.base + (pf ? pf.mt : Math.min(d, 30) * 12) : G.base * .35 + (pf ? pf.mt * .5 : 0)) * mul), tok = (win ? G.tok : 1) * ev.tmul, stars = 0, extra = '';
  win ? S.w++ : S.l++; S.xp += win ? 250 : 90;
  if (win && (k === 'dom' || k === 'leg')) { stars = [3, 2, 1].find(n => n <= domS(G.m) && d >= DNEED[n - 1]); const o = k === 'dom' ? S.dom : S.leg, was = o[G.m.t] || 0; if (!was) { mt += k === 'dom' ? 1200 : 3000; extra = 'First win bonus included.'; } if (stars > was) { num('star', stars - was); Rw.extra.push({ k: 'star', n: stars, t: stars === 1 ? 'First star' : `${stars} stars` }); } if (stars < domS(G.m)) extra += ` You needed to win by ${DNEED[domS(G.m) - 1]} for ${domS(G.m)} stars.`; o[G.m.t] = Math.max(was, stars); }
  if (k === 'dom' && win) { const t = Dom.settle(); if (t) extra += ' ' + t; }
  if (k === 'tt' && win) { S.ttw++; if (S.ttw % 5 === 0) { S.free++; extra = 'Five wins: a free Deluxe Pack.'; } extra += ' ' + ttWin(); }
  if (k === 'ct') { extra = clutch(win); if (win && x.sudden) { mt += SDWIN.mt; tok += SDWIN.tok; extra += ` Sudden death winner: ${fmt(SDWIN.mt)} MT and ${SDWIN.tok} tokens on top.`; } }
  if (k === 'lim') extra = limEnd(win);
  if (k === 'unl') extra = unlEnd(win, d, pf); if (More[k]) extra = More[k].finish(G, { win, a, b, d, g, real, played });
  if (pf) { S.best = S.best || {}; const bk = G.m.k + (G.m.k === 'unl' ? '' : G.m.t), nb = win && pf.score > (S.best[bk] || 0); if (nb) S.best[bk] = pf.score; if (pf.box) Rw.extra.push({ k: 'perf', n: pf.score, g: pf.grade, t: `performance points${nb ? ', your best here' : ''}` }); } const evs = G.size === 5 || g || real ? record(G, win, g, real) : []; const gb = Grade.bonus(G.me.cards.filter(c => c && S.own[c.id])); if (gb) { const m = Math.round(mt * gb); if (m) { mt += m; extra += ` Graded cards: ${fmt(m)} MT more.`; } } S.mt += mt; S.tok += tok; extra += Grade.played(); extra += Missions.finish(G, a, b); extra += Fest.finish(G, win, a, b, played); extra += Take.finish(G, win, a - b); if (k === 'on') Versus.finished(G, a, b, real); const sold = settle()+' '+Gear.afterGame(G); save(); hud();
  const bx = t => `<h3>${esc(t.name)}</h3><table><tr><th>Player</th><th>PTS</th><th>REB</th><th>AST</th><th>STL</th><th>BLK</th><th>FG</th><th>3P</th>${G.ct ? '<th>4P</th>' : ''}</tr>${t.cards.map(c => { const x = t.box[c.id]; return `<tr><td><span class="who">${mini(c)}${esc(c.n)}</span></td><td>${x.pts}</td><td>${x.reb}</td><td>${x.ast}</td><td>${x.stl}</td><td>${x.blk}</td><td>${x.fgm}/${x.fga}</td><td>${x.tpm - (x.fpm || 0)}/${x.tpa - (x.fpa || 0)}</td>${G.ct ? `<td>${x.fpm || 0}/${x.fpa || 0}</td>` : ''}</tr>`; }).join('')}</table>`;
  modal(`<div class="row sp"><h1 class="result-title">${win ? 'Win' : 'Loss'}, ${a}-${b}</h1>${G.m.challenge?Missions.link():''}<button class="go" data-a="close">Continue</button></div>${stars ? `<div class="st" style="font-size:30px">${'★'.repeat(stars)}<s>${'★'.repeat(3 - stars)}</s></div>` : ''}<p>You earned ${fmt(mt)} MT and ${tok} token${tok > 1 ? 's' : ''}. ${extra} ${esc(ev.say)} ${sold}</p>${evs.length ? `<p class="rule yes">Ready to evolve: ${esc(evs.join(', '))}. Open Collection, Evolutions.</p>` : ''}${pf ? perfBox(pf, win) : ''}${mul0 && !x.asked ? exitBox() : x.closing ? '<div class="gst row sp" id="exitb"><div><b>Closing NBA 2K23.</b></div></div>' : ''}${real ? realBox(G, real) : g ? `<div class="grid g2 mt">${g.teams.map(t => `<div style="overflow:auto">${bx(t)}</div>`).join('')}</div>` : ''}`);
  if (x.closing) closedNote(x.closing); const L = gained(b4); if (win || L.some(y => !['mt', 'tok', 'xp'].includes(y.k))) Rw.show(L, { title: `${win ? 'Victory' : 'Defeat'}, ${a}-${b}`, sub: stars ? `${'\u2605'.repeat(stars)} on ${TTD[G.lv][0]} difficulty` : k === 'tt' && win ? `${ttW()} Triple Threat win${ttW() > 1 ? 's' : ''} this season` : k === 'ct' ? `${win && x.sudden ? 'Sudden death winner. ' : ''}${extra.split('. ')[0].replace(/\.$/, '')}` : More[k] ? More[k].after(G, win) : k === 'lim' ? `${wl(limS())} this week` : k === 'unl' ? `${UT[unlT()][0]} tier, ${fmt(unlS().p)} Season Points` : pf ? `${TTD[G.lv][0]} difficulty` : '', win });
}

// A box score read from the game: teams[0] is mine. Rows carry the names exactly as the game prints them, "J. Embiid".
function realBox(G, R) {
  return `<div class="grid g2 mt">${R.map((L, i) => `<div style="overflow:auto"><h3>${esc((i ? G.opp : G.me).name)}</h3><table><tr><th>Player</th><th>MIN</th><th>PTS</th><th>REB</th><th>AST</th><th>STL</th><th>BLK</th><th>FG</th><th>3P</th>${G.fours?.n || G.foeFours?.n ? '<th>4P</th>' : ''}</tr>${L.map(x => `<tr><td><span class="who">${mini(Missions.matchPlayer((i ? G.opp : G.me).cards, x))}${esc(x.n)}</span></td><td>${x.min}</td><td>${x.pts}</td><td>${x.reb}</td><td>${x.ast}</td><td>${x.stl}</td><td>${x.blk}</td><td>${esc(x.fg)}</td><td>${esc(x.tp)}</td>${G.fours?.n || G.foeFours?.n ? `<td>${x.fp || 0}</td>` : ''}</tr>`).join('') || '<tr><td colspan="9">Not read</td></tr>'}</table></div>`).join('')}</div>`;
}

document.addEventListener('visibilitychange', () => { if (!document.hidden && follow.now && S.pend) follow.now(); });

// ---------- market ----------
function market() {
  const h = Math.floor(NOW() / 36e5); if (!S.market || S.market.h !== h || S.market.L.some(l => RewardCards[l.id])) { const L = []; for (let i = 0; i < 24; i++) { const g = roll({ gold: 8, emerald: 14, sapphire: 18, ruby: 20, amethyst: 15, diamond: 13, pink: 6, opal: 3.5, dark: 2.5 }), c = poolOf(g), x = c[rnd(c.length)]; const m = Mark.offer(x); L.push({ id: x.id, ...(m ? { m } : {}), p: Math.round(Mark.worth(x, m) * (.75 + Math.random() * .6) / 10) * 10 }); } S.market = { h, L }; save(); } return S.market.L;
}
function settle() { const s = []; S.lst = S.lst.filter(l => { const c = BY[l.id]; if (!c) return false; if (RewardCards[l.id]) { add(c, 'n'); return false; } const p = Math.max(.04, Math.min(.95, 1.35 - l.p / Mark.worth(c, l.m))); if (Math.random() < p) { const n = Math.round(l.p * .9); S.mt += n; s.push(`${c.n} for ${fmt(n)} MT`); return false; } return true; }); return s.length ? 'Sold at auction: ' + s.join(', ') + '.' : ''; }
const TOK = { sapphire: 10, ruby: 25, amethyst: 50, diamond: 90, pink: 160, opal: 260, dark: 400 };

// ---------- sets ----------
let setsC; function sets() {
  if (setsC) return setsC; const L = SETN.map((n, i) => { const [grp, t] = n.split(' / '); return { k: 's' + i, i, grp, n: t || n, c: [] }; });
  ALL.forEach(c => L[c.s].c.push(c)); L.forEach(x => { x.c.sort((a, b) => b.o - a.o); const v = x.c.reduce((a, c) => a + price(c), 0); x.mt = Math.round(Math.max(2000, v * .35) / 500) * 500; x.tok = Math.max(5, Math.min(250, Math.round(v / 4000))); }); return setsC = L;
}
const GROUPS = ['Season 8', 'Season 7', 'Season 6', 'Season 5', 'Season 4', 'Season 3', 'Season 2', 'Season 1', 'Playoffs', 'Rewards', 'All-Time', "'23 NBA: Series 2", "'23 NBA: Series 1"];
const have = x => x.c.filter(c => S.own[c.id]).length; let openSet = '';

// ---------- views ----------
const NAV = [['home', 'Home'], ['play', 'Play'], ['vs', 'Head to Head'], ['events', 'Events'], ['comm', 'Community'], ['lineup', 'Lineup'], ['sets', 'Collection'], ['packs', 'Packs'], ['market', 'Marketplace'], ['auction', 'Auction House'], ['tokens', 'Tokens'], ['agenda', 'Agendas'], ['prizes', 'Rewards'], ['set', 'Settings']], SUB = { team: 'lineup', duos: 'lineup', look: 'lineup', coach: 'lineup', coll: 'sets', gear: 'sets', badges: 'sets', rebuild: 'sets', evo: 'sets', exch: 'sets', trophy: 'prizes', career: 'home' };
const pages = (...L) => `<div class="row tabs" style="margin-top:0">${L.map(([k, n]) => `<button data-a="go" data-k="${k}" aria-selected="${view === k}">${n}</button>`).join('')}</div>`, LP = () => pages(['lineup', 'My lineup'], ['coach', 'Head coach'], ['look', 'Jersey, court and ball'], ['balls', 'Prize balls'], ['team', 'Team name and logo'], ['duos', 'Dynamic duos']), CP = () => pages(['sets', 'Seasons and sets'], ['coll', 'All my cards'], ['evo', 'Evolutions'], ['badges', 'Badge Lab'], ['gear', 'Shoe Lab'], ['grade', 'Grading'],['rebuild', 'Add cards I had']);
function hud() {
  tick0(); const due = claimable().length + seasonDue().length + Drop.count() + Life.count() + Begin.due() + Tc.dueAll() + (S.log && !S.log.got ? 1 : 0), pk = S.free + Object.values(S.held || {}).reduce((a, b) => a + b, 0), badge = k => (k === 'agenda' ? due : k === 'packs' ? pk : k === 'sets' ? evoReady().length : k === 'events' ? Fest.badge() + Star.badge() : k === 'comm' ? Comm.badge() : k === 'prizes' ? Prizes.due() : 0) || navDot(k);
  const lv = Math.floor(S.xp / 1000) + 1, y = $('#top nav')?.scrollTop || 0;
  $('#top').innerHTML = `<aside class="app-side"><button class="app-brand" data-a="go" data-k="home" title="Home"><img src="${crest()}" alt=""><span><b>${esc(S.name)}</b><small>Level ${lv}</small><i><u style="width:${S.xp % 1000 / 10}%"></u></i></span></button><nav aria-label="Sections">${Shell.nav(badge)}</nav><button class="app-fold" data-a="rail" title="Show or hide the section names" aria-label="Show or hide the section names"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 6l-6 6 6 6M19 5v14"/></svg></button></aside><div class="app-bar"><div class="app-title">${Shell.title()}</div><button class="fnd" data-a="find" title="Ctrl+K"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5 21 21"/></svg><span>Find a card</span><kbd>Ctrl K</kbd></button><div class="wal"><span id="hmt" title="MT">${fmt(S.mt)}<small>MT</small></span><span title="Tokens"><img alt="" src="look/fx/token.webp">${fmt(S.tok)}<small>tokens</small></span><span class="rec" title="Record">${S.w}-${S.l}<small>record</small></span></div></div>`;
  $('#top nav').scrollTop = y;
  const d = S.mt - (hud.mt === undefined ? S.mt : hud.mt); hud.mt = S.mt; if (d) { const e = document.createElement('em'); e.className = d > 0 ? 'gain' : 'gain neg'; e.textContent = (d > 0 ? '+' : '-') + fmt(Math.abs(d)); $('#hmt').append(e); setTimeout(() => e.remove(), 1500); } window.MTCloud?.renderHud();
}
function go(v) { tick0(); Shell.seen(v); if (view !== v) { const m = $('#main'); m.classList.remove('enter'); void m.offsetWidth; m.classList.add('enter'); } view = v; try { sessionStorage.setItem(VIEW_KEY, v); } catch { } $('#modal').hidden = true; hud(); $('#main').innerHTML = V[v](); Shell.to(0); Shell.heads(); Shell.panes(); if (After[v]) After[v](); const on = [...document.querySelectorAll('#main .card[data-id]')].map(e => BY[e.dataset.id]).filter(Boolean); wantArt(on); if (v === 'lineup') wantStats(on); }
function modal(h, lock) { const m = $('#modal'); m.innerHTML = `<div role="dialog" tabindex="-1" aria-modal="true">${h}</div>`; m.hidden = false; m.scrollTop = 0; m.dataset.lock = lock ? 1 : ''; CourtUI.open(m); wantArt([...m.querySelectorAll('.card[data-id]')].map(e => BY[e.dataset.id]).filter(Boolean)); }
const F = { q: '', g: '', p: '', s: '', own: '1', sort: 'o', mk: '' }; let picking = null;
function filtered() { const q = norm(F.q); return ALL.filter(c => (view!=='coll' || !F.scan || (F.scan==='missing' ? !Library.done(c) : F.scan==='full' ? CardData.full(DB.st[c.id]) : Library.done(c))) && (!/^(?:K)?23\d+$/i.test(F.q) || c.id==='K'+F.q.replace(/^K/i,'')) && (F.own !== '1' || S.own[c.id]) && (!F.mk || Mark.IS[F.mk][1](c.id)) && (!q || norm(c.n).includes(q) || /^K23\d+$/i.test(F.q)) && (!F.g || c.g === F.g) && (F.p === '' || plays(c, +F.p)) && (!F.s || c.s === +F.s)).sort((a, b) => F.sort === 'n' ? a.n.localeCompare(b.n) : b.o - a.o || a.n.localeCompare(b.n)); }
const filters = own => `<div class="row"><input id="fq" placeholder="Search players" aria-label="Search players" value="${esc(F.q)}"><select id="fg" aria-label="Gem tier"><option value="">All tiers</option>${GO.slice(2).reverse().concat('fa').map(g => `<option value="${g}" ${F.g === g ? 'selected' : ''}>${GEMS[g][0]}</option>`).join('')}</select><select id="fp" aria-label="Position"><option value="">All positions</option>${POS.map((p, i) => `<option value="${i}" ${F.p === String(i) ? 'selected' : ''}>${p}</option>`).join('')}</select><select id="fs" aria-label="Set"><option value="">All sets</option>${GROUPS.map(g => `<optgroup label="${esc(g)}">${SETN.map((n, i) => n.startsWith(g + ' / ') ? `<option value="${i}" ${F.s === String(i) ? 'selected' : ''}>${esc(n.slice(g.length + 3))}</option>` : '').join('')}</optgroup>`).join('')}</select>${own ? `<select id="fo" aria-label="Owned"><option value="1" ${F.own === '1' ? 'selected' : ''}>Cards I own</option><option value="0" ${F.own === '0' ? 'selected' : ''}>Every card</option></select><select id="fm" aria-label="Kind of card"><option value="">Holo, graded, owner</option>${Object.entries(Mark.IS).map(([k, [t]]) => `<option value="${k}" ${F.mk === k ? 'selected' : ''}>${t}</option>`).join('')}</select>` : ''}</div>`;
function bind(draw) { [['fq', 'q'], ['fg', 'g'], ['fp', 'p'], ['fs', 's'], ['fo', 'own'],['fm', 'mk'],['scan-filter','scan']].forEach(([i, k]) => { const e = $('#' + i); if (e) e.oninput = () => { F[k] = e.value; draw(); }; }); draw(); }
const stars = n => `<span class="st" aria-label="${n} of 3 stars">${'★'.repeat(n)}<s>${'★'.repeat(3 - n)}</s></span>`;
function lineDuos() { const LN = shown(), on = activeDuos(LN), half = DUOS.filter(d => d.every(i => S.own[i]) && d.filter(i => LN.includes(i)).length === 1).slice(0, 4), nm = (d, up) => d.map(i => { const c = BY[i], x = up ? boosted(c) : c; return `${mini(c, 'view')} ${c.o} ${x.o > c.o ? `<b class="ok">→ ${x.o} ${GEMS[x.g][0]}</b> ` : ''}${esc(c.n)}`; }).join(' and '); return `<div class="box mt"><h3>Dynamic duos</h3>${on.map(d => `<p><b class="ok">Active:</b> ${nm(d, 1)}${d.every(boost) ? '' : '. <button data-a="view" data-id="' + d.find(i => !boost(i)) + '">Load boost</button>'}</p>`).join('')}${half.map(d => `<p>${nm(d)} <button data-a="duoadd" data-id="${d[0]}">Start both</button></p>`).join('')}${on.length + half.length ? '' : '<p>None of your lineup cards has its duo partner here.</p>'}<button data-a="go" data-k="duos">See all duos</button></div>`; }
const V = {
  lineup() {
    const ct = lnTab === 'ct', l = ct ? 'cl' : 'line', LN = lineFor(lnTab), LC = lineC(lnTab), g = (a, b, t) => `<section class="ln ln${a}"><h3>${t}</h3><div class="ln-row">${LN.slice(a, b).map((i, k) => BY[i] ? card(LC.find(c => c.id === i) || BY[i], { sm: a > 0, a: 'pick', x: `data-l="${l}" data-i="${a + k}"` }) : `<button class="slot" data-a="pick" data-l="${l}" data-i="${a + k}">${a ? 'Add' : POS[k]}</button>`).join('')}</div></section>`;
    const top = `${LP()}<div class="seg" role="tablist" aria-label="Lineup for">${[['main', 'Five on five'], ['lim', 'Limited'], ['ct', 'Clutch Time'], ['tt', 'Triple Threat']].map(([k, n]) => `<button role="tab" aria-selected="${lnTab === k}" data-a="lnt" data-k="${k}">${n}</button>`).join('')}</div>`;
    if (lnTab === 'lim') return limLineup(top);
    if (lnTab === 'tt') { const T = S.tt.map(i => BY[i]), F = T.filter(Boolean); return `${top}<div class="row sp"><h1>Triple Threat${F.length ? `, ${lineOvr(F)} overall` : ''}</h1><span class="row"><button class="go" data-a="mode" data-k="tt">Play Triple Threat</button><button data-a="ttbest">Fill with my best three</button><button data-a="ttclear">Clear</button></span></div><p>Three players, no bench. Any positions work, and the head coach counts here too. Click a card to change it.</p><div class="row trio3 mt">${T.map((c, k) => c ? card(c, { a: 'pick', cls: 'mid', x: `data-l="tt" data-i="${k}"` }) : `<button class="slot mid" data-a="pick" data-l="tt" data-i="${k}">Add player ${k + 1}</button>`).join('')}</div>`; }
    return `${top}<div class="row sp"><h1>${ct ? 'Clutch Time' : 'Lineup'}, ${lineOvr(LC)} overall</h1><span class="row">${ct ? `<button class="go" data-a="mode" data-k="ct">Play Clutch Time</button><button data-a="ctbest">Fill with my best shooters</button>${S.cl ? '<button data-a="ctsame">Use my five-on-five lineup</button>' : ''}` : `<button class="go" data-a="auto">Fill with my best</button>${S.prev ? '<button data-a="oldline">Bring back my previous lineup</button>' : ''}`}<button data-a="clear">Clear</button></span></div>${ct ? `<p>${S.cl ? 'This lineup is used only in Clutch Time.' : 'Clutch Time uses your five-on-five lineup. Change any card here and it gets its own.'}</p>` : ''}<div class="court">${g(0, 5, 'Starters')}</div><div class="ln2">${g(5, 10, 'Bench')}${g(10, 13, 'Reserves')}</div>${ct ? '' : `<div class="lkhero small">${headCoach() ? coachCard(headCoach(), { cls: 'sm', a: 'go2', full: 1 }) : '<button class="slot" data-a="go" data-k="coach">Coach</button>'}<button class="plain" data-a="go" data-k="look" aria-label="Change jersey, court and ball">${stage(lookNow(S.host), { cls: 'mini' })}</button><div>${headCoach() ? `<h3>${esc(headCoach().n)}</h3><p>${CSYS[headCoach().s]}, +${headCoach().up} to six ratings per position</p>` : '<h3>No head coach</h3><p>A coach adds points to six ratings per position.</p>'}${lookLine(S.host)}<div class="row" style="margin-top:10px"><button data-a="go" data-k="coach">Change coach</button><button data-a="go" data-k="look">Change jersey, court and ball</button></div></div></div>`}${lineDuos()}`;
  },
  duos() { return `${LP()}<h1>Dynamic duos</h1><p>All ${DUOS.length} duos from NBA 2K23. Both cards get their boost while they are on the court together.</p><div class="row mt"><input id="dq" placeholder="Search players" aria-label="Search players" value="${esc(DF.q)}"><select id="df" aria-label="Show">${[['', 'All duos'], ['on', 'Active in my lineup'], ['own', 'I own both cards'], ['miss', 'Boosts not loaded yet']].map(([k, n]) => `<option value="${k}" ${DF.f === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div><p id="ct"></p><div class="grid" id="dl" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))"></div>`; },
  coll() { return `${CP()}<h1 class="sr">Collection</h1><section data-pane="Cards"><div class="row">${filters(1)}<select id="scan-filter" aria-label="Transfer status"><option value="">All transfer states</option><option value="missing">Hide scanned & reviewed</option><option value="done">Scanned or reviewed</option><option value="full">Full scans with badges</option></select></div><div id="ct" class="ctl"></div><div class="cards" id="cl"></div><div id="more"></div></section><section data-pane="Transfer and artwork">${Library.tools()}</section>`; },
  sets() {
    const L = sets(), x = L.find(y => y.k === openSet);
    if (x) { const h = have(x), full = h === x.c.length; return `<button data-a="set" data-k="">All sets</button><div class="row sp mt"><h1>${esc(x.n)}</h1>${S.sets[x.k] ? '<span style="color:var(--dim)">Reward claimed</span>' : `<button class="go" data-a="setclaim" data-k="${esc(x.k)}" ${full ? '' : 'disabled'}>Claim ${fmt(x.mt)} MT, ${x.tok} tokens and a Diamond Pack</button>`}</div><p>${h} of ${x.c.length} collected. <a target="_blank" rel="noopener noreferrer" href="https://2kdb.net${setPath(x.i)}">Open this set on 2KDB</a>${x.c.every(c => DB.art[c.id]) ? '' : '. Missing art? Copy that page with Ctrl+A and Ctrl+C, then press Ctrl+V here.'}</p><div class="bar"><i style="width:${h / x.c.length * 100}%"></i></div><div class="cards mt">${x.c.map(c => card(c, { n: 1, cls: S.own[c.id] ? '' : 'no' })).join('')}</div>`; }
    return `<h1>Sets</h1><p>All ${SETN.length} sets from NBA 2K23. Complete one to earn MT, tokens and a Diamond Pack.</p>${GROUPS.map(g => `<div data-pane="${esc(g)}" data-dot="${L.filter(y => y.grp === g && !S.sets[y.k] && have(y) === y.c.length).length}" class="grid mt" style="grid-template-columns:repeat(auto-fill,minmax(216px,1fr));gap:12px;margin-top:0">${L.filter(y => y.grp === g).map(y => `<button class="setb ${S.sets[y.k] ? 'done' : have(y) === y.c.length ? 'due' : ''}" data-a="set" data-k="${esc(y.k)}"><span class="set-f">${y.c.slice().sort((a, b) => b.o - a.o).slice(0, 3).map(c => card(c, { sm: 1, a: 'nop' }).replace('<button', '<div').replace(/<\/button>$/, '</div>')).join('')}</span><span class="ring" style="--p:${have(y) / y.c.length * 100}"><b>${S.sets[y.k] ? '✓' : have(y)}</b></span><span><b>${esc(y.n)}</b><small>${S.sets[y.k] ? 'Complete, reward claimed' : have(y) === y.c.length ? 'Complete, claim your reward' : `${have(y)} of ${y.c.length} cards`}</small></span></button>`).join('')}</div>`).join('')}`;
  },
  market() { const L = market(); return `<h1>Market</h1><p>The auction house restocks every hour. Cards you list sell after your next games, less the 10% fee.</p><div class="cards mt">${L.map((l, i) => { const c = BY[l.id]; return c ? `<div>${card(c, { mk: 'b' + (l.m || '') })}<button class="price" data-a="bid" data-i="${i}" ${l.sold || S.mt < l.p ? 'disabled' : ''}>${l.sold ? 'Bought' : `<b>${fmt(l.p)}</b> MT`}</button></div>` : ''; }).join('')}</div>${S.lst.length ? `<h2 class="mt">Your listings</h2>${S.lst.map((l, i) => `<div class="ag"><span class="who">${mini(BY[l.id], 'view')}${BY[l.id].o} ${esc(BY[l.id].n)}${/h/.test(l.m || '') ? ', Holo' : ''}${Mark.gradeOf(l.m || '') ? `, graded ${Mark.gradeOf(l.m)}` : ''}, asking ${fmt(l.p)} MT</span><button data-a="unlist" data-i="${i}">Take back</button></div>`).join('')}` : ''}`; },
  rebuild() { return `${CP()}<h1>Rebuild your old collection</h1><p>Your collection was stored on 2K's servers, so add back the cards you had.</p><div class="box mt"><h3>Paste a list</h3><p>One card per line: overall, name and, if you know it, the set. Example: 99 LeBron James End Game</p><textarea id="pl" aria-label="List of cards"></textarea><button class="go" data-a="paste">Add these cards</button></div>
   <h2 class="mt">Add cards in batches or one by one</h2><p>Filter by tier, position, set or name, then add everything that matches. Or click single cards.</p><div class="row mt">${filters(0)}<button class="go" data-a="batch">Add all matching cards</button></div><div id="ct" class="ctl"></div><div class="cards mt" id="cl"></div><div class="mt" style="text-align:center" id="more"></div>`; },
  // cloud.js puts the account in front of the grid.
  set() { const lv = Math.floor(S.xp / 1000) + 1, five = S.line.slice(0, 5).map(i => BY[i]).filter(Boolean), g = S.w + S.l; return `<h1>Settings</h1><section class="club"><div class="club-id"><div class="ag-level" style="--p:${S.xp % 1000 / 10}"><span><small>Level</small><b>${lv}</b></span></div><div><h2>${esc(S.name)}</h2><p>${fmt(1000 - S.xp % 1000)} XP to level ${lv + 1}</p><ul class="club-n"><li><b>${S.w}-${S.l}</b>record</li><li><b>${g ? Math.round(S.w / g * 100) : 0}%</b>won</li><li><b>${fmt(owned().length)}</b>cards</li><li><b>${five.length === 5 ? lineOvr(mine(13)) : '–'}</b>overall</li></ul></div></div>${five.length ? `<div class="fan">${five.map(c => card(c, { sm: 1 })).join('')}</div>` : ''}</section><div class="grid g2 mt sets"><div class="box" data-pane="Team"><h3>Team</h3><div class="row mt" style="margin-top:10px"><img src="${crest()}" alt="" style="width:44px;height:44px;object-fit:contain"><b>${esc(Team.full())} (${esc(Team.get().abbr)})</b><button data-a="go" data-k="team">Change name and logo</button></div><p>In NBA 2K23 your lineup replaces this team:</p><select id="host" aria-label="Team your lineup replaces">${TEAMS.map((t, i) => `<option value="${i}" ${S.host === i ? 'selected' : ''}>${t}</option>`).join('')}</select><label class="row" style="margin-top:10px"><input type="checkbox" id="duo" ${S.duo !== false ? 'checked' : ''}> Send duo boosts</label><label class="row" style="margin-top:10px"><input type="checkbox" id="auto" ${S.auto !== false ? 'checked' : ''}> Take me into the game and read the result</label><label class="row" style="margin-top:10px">After the game <select id="exit" aria-label="After the game">${[['ask', 'ask whether to close NBA 2K23'], ['close', 'always close NBA 2K23'], ['stay', 'leave NBA 2K23 open']].map(([k, n]) => `<option value="${k}" ${(S.exit || 'ask') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label><p>Each card's player is traded in complete: voice name, portraits, face, body, gear and stat history, with the card's ratings, badges, tendencies and animations on top. Duo boosts stay on for the whole game in NBA 2K23.</p></div>
   <div class="box" data-pane="NBA 2K23"><h3>NBA 2K23</h3><div id="gi"><p>Checking the game.</p></div></div><div class="box wide" data-pane="This PC"><h3>Is this PC ready?</h3><div id="pcl"><p>Checking this PC.</p></div></div><div class="box" data-pane="NBA 2K23"><h3>Tracker over the game</h3><p>Score, clock, your players and your objectives, live while you play. ${PadIcon('s')} in this app opens and closes it. During a game, Ctrl+Shift+O or holding ${PadIcon('l3')} ${PadIcon('r3')} makes it smaller, hides it and brings it back.</p><label class="row" style="margin-top:10px">Show it <select id="hudm" aria-label="When the tracker shows">${[['auto', 'in every game'], ['key', 'only with the shortcut']].map(([k, n]) => `<option value="${k}" ${(S.hud || 'auto') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="row" style="margin-top:10px"><input type="checkbox" id="stg" ${S.stage !== 'off' ? 'checked' : ''}> Banners and the win or loss sequence over the game</label></div><div data-pane="Card pictures" class="stack">${Portraits.styles()}</div><div data-pane="Card pictures" class="stack">${Portraits.panel()}</div><div class="box" data-pane="NBA 2K23"><h3>Extra faces</h3><div id="fi"><p>Checking.</p></div></div>${window.MTWeb ? '' : `<div class="box wide" data-pane="Career"><h3>${S.career ? `Career, Season ${Car.season()}` : 'Start from Season 1'}</h3><p>${S.career ? `Day ${Car.day()} of 42. Your first club waits exactly as you left it.` : 'A new club on 9 September 2022. Packs, reward cards and events arrive season after season, as they did. The club you have now is kept.'}</p><div class="row">${S.career ? '<button class="go" data-a="go" data-k="career">Open the career</button><button data-a="crturn" data-k="main">Switch to the first club</button>' : '<button class="go" data-a="newgame">Start a new career</button><button data-a="crturn" data-k="career">Continue a career</button>'}</div></div>`}<div class="box" data-pane="Save and transfer"><h3>Save file</h3><p>Your progress is stored in the save folder next to the launcher, with one backup per day.</p><div class="row"><button data-a="export">Export</button><button data-a="import">Import</button><button class="bad" data-a="reset">Start over</button><input type="file" id="imp" accept=".json" hidden></div></div><div data-pane="Save and transfer" class="stack">${Library.tools()}</div><div class="box" data-pane="Team"><h3>Free play</h3><p>Skip the grind if you just want your team back.</p><button data-a="rich">Add 100,000 MT</button> <button class="bad" data-a="quit">Close launcher</button></div></div>`; }
};
let page0 = 0; const listing = act => () => {
  const c = filtered(); if (listing.keep) listing.keep = 0; else page0 = 0;
  const d = () => { const L = $('#cl'); if (c.length && !L.querySelector('.card')) L.innerHTML = card(c[0], { n: 1, a: act }); const size = Shell.fit(L, 150), last = Math.max(0, Math.ceil(c.length / size) - 1); page0 = Math.min(last, Math.max(0, page0)); const P = c.slice(page0 * size, (page0 + 1) * size);
    L.innerHTML = P.map(x => card(x, { n: 1, a: act, cls: S.own[x.id] ? '' : 'no' })).join('') || '<p style="grid-column:1/-1">No cards match. Try a different filter.</p>'; wantArt(P); $('#ct').innerHTML = `<span>${fmt(c.length)} card${c.length === 1 ? '' : 's'}</span>${Shell.pager(page0, last, 'more')}`; $('#more').innerHTML = ''; };
  A.more = e => { page0 = +e.dataset.i; d(); }; d();
};
// What this PC has and what it still needs, from the launcher (pc.ps1).
async function pcInfo() {
  let h; try {
    const L = (await api('check')).checks, n = L.filter(c => c.ok < 1).length;
    h = `<div class="pc-top ${n ? L.some(c => c.ok < 0) ? 'bad' : 'warn' : 'good'}"><b>${n ? `${n} thing${n === 1 ? '' : 's'} to look at` : 'This PC is ready'}</b><span>${L.length - n} of ${L.length} checks passed</span><button data-a="pcCheck">Check again</button></div><ul class="pc-list">${L.slice().sort((a, b) => a.ok - b.ok).map(c => `<li class="${c.ok > 0 ? 'good' : c.ok < 0 ? 'bad' : 'warn'}"><i>${c.ok > 0 ? 'OK' : c.ok < 0 ? 'Fix' : 'Look'}</i><div><b>${esc(c.title)}</b><p>${esc(c.text)}</p></div></li>`).join('')}</ul>`;
  } catch (e) { h = `<p>${/not found/i.test(e.message) ? 'Close the launcher and open it again to finish this update.' : esc(e.message)}</p>`; }
  if (view === 'set' && $('#pcl')) $('#pcl').innerHTML = h;
}
async function faceInfo() {
  let h; try { const f = await api('faces'), on = f.installed === f.total; h = `<p>Community face scans for Orlando Robinson and Keyonte George. ${on ? 'They are in the game.' : 'They are added when you first send a lineup with one of them.'} They use two face slots that no player in the game has, and the originals are backed up.</p><div class="row">${on ? '' : '<button data-a="facesOn">Add them now</button>'}${f.installed ? '<button data-a="facesOff">Remove extra faces</button>' : ''}</div>`; }
  catch (e) { h = `<p>${/not found/.test(e.message) ? 'Close the launcher and open it again to finish this update.' : esc(e.message)}</p>`; }
  if (view === 'set' && $('#fi')) $('#fi').innerHTML = h;
}
const DF = { q: '', f: '' };
const duoRow = d => { const c = d.map(i => BY[i]), on = d.every(i => S.line.includes(i)), own = d.every(i => S.own[i]), n = d.filter(boost).length, need = c.filter(x => !S.own[x.id]).map(x => `${x.o} ${x.n}`); return `<div class="box"><div class="row" style="justify-content:center;flex-wrap:nowrap">${c.map(x => card(boosted(x), { sm: 1, cls: S.own[x.id] ? '' : 'no' })).join('')}</div><p style="margin:12px 0">${c.filter(x => boost(x.id)).map(x => { const y = boosted(x); return `${esc(x.n)}: ${x.o} ${GEMS[x.g][0]} ${y.o > x.o ? `becomes <b class="ok">${y.o} ${GEMS[y.g][0]}</b>` : 'stays at the top, with better badges and ratings'}.<br>`; }).join('')}${on ? '<b class="ok">Active in your lineup.</b> ' : need.length ? `You need ${esc(need.join(' and '))}. ` : ''}${n === 2 ? 'Boosts loaded.' : n ? `Boost loaded for ${esc(c.find(x => boost(x.id)).n)} only.` : 'Boosts not loaded yet.'}</p>${own && !on ? `<button data-a="duoadd" data-id="${esc(d[0])}">Start both</button>` : ''}</div>`; };
const After = {
  duos() { const draw = () => { DF.q = $('#dq').value; DF.f = $('#df').value; const q = norm(DF.q), L = DUOS.filter(d => (!q || d.some(i => norm(BY[i].n).includes(q))) && (!DF.f || (DF.f === 'on' ? d.every(i => S.line.includes(i)) : DF.f === 'own' ? d.every(i => S.own[i]) : d.some(i => !boost(i))))).sort((a, b) => BY[b[0]].o + BY[b[1]].o - BY[a[0]].o - BY[a[1]].o); $('#ct').textContent = `${L.length} duo${L.length === 1 ? '' : 's'}`; $('#dl').innerHTML = L.map(duoRow).join('') || '<p>No duos match.</p>'; }; $('#dq').oninput = $('#df').oninput = draw; draw(); },
  coll() { $('#scan-filter').value=F.scan||''; Library.progress();bind(listing('view')); }, rebuild() { F.own = '0'; F.mk = ''; bind(listing('tog')); F.own = '1'; const own = () => F.own = '0'; $('#fq').addEventListener('focus', own); ['fg', 'fp', 'fs'].forEach(i => $('#' + i).addEventListener('focus', own)); F.own = '0';
  },
  async set() { Library.progress(); faceInfo(); pcInfo(); Portraits.settings(); $('#exit').onchange = e => { S.exit = e.target.value; save(); toast('Saved.'); }; $('#hudm').onchange = e => { S.hud = e.target.value; save(); toast('Saved.'); }; $('#stg').onchange = e => { S.stage = e.target.checked ? 'on' : 'off'; save(); toast('Saved.'); }; $('#auto').onchange = e => { S.auto = e.target.checked; save(); toast('Saved.'); }; $('#duo').onchange = e => { S.duo = e.target.checked; save(); toast('Saved.'); }; $('#host').onchange = e => { S.host = +e.target.value; save(); toast('Saved.'); };
    $('#imp').onchange = async e => { try { const j = JSON.parse(await e.target.files[0].text()); if (!j.own || !Array.isArray(j.line)) throw 0; S = upgrade(Object.assign(fresh(), { v: 1 }, j)); index(); save(); go('home'); toast('Save imported.'); } catch { toast('That file is not a MyTEAM Revival save.', 1); } };
    try { const i = await api('info'); if (view !== 'set') return; $('#gi').innerHTML = `<p>${i.found ? (i.patched ? 'Your lineup is loaded into the game roster.' : 'Found. The game roster is untouched.') : 'Not found: ' + esc(i.error)}</p><form id="gf" class="row"><input name="g" aria-label="Game folder" style="flex:1;min-width:220px" value="${esc(i.game)}"><button>Save folder</button><button type="button" data-a="findGame">Find it for me</button></form><div class="row mt" style="margin-top:12px"><button data-a="launch">Start NBA 2K23</button><button data-a="restore" ${i.found ? '' : 'disabled'}>Restore original roster</button></div>`; $('#gf').onsubmit = async e => { e.preventDefault(); try { const r = await api('game', { game: e.target.g.value.trim() }); if(r.ok) BadgeView.reset(); toast(r.ok ? 'Game folder saved.' : r.error, !r.ok); go('set'); } catch (x) { toast(x.message, 1); } }; } catch (e) { toast(e.message, 1); } }
};

const BN = BADGES.map(b => ({ HandDownManDown: 'Guard Up', PostDropStepper: 'Dropstepper', Agent3: 'Agent 3', Glove: 'Glove' }[b] || b.replace(/([a-z])([A-Z])/g, '$1 $2')));
BN.forEach((n, i) => BK[nk(n)] = i);
let tab = 'rate', duoOn = false; const TABS = [['rate', 'Ratings'],['badges','Badges'], ['tend', 'Tendencies'], ['anim', 'Animations']];
const copyTip = (c, t, w) => `<p>${w} <a target="_blank" rel="noopener noreferrer" href="https://2kdb.net/player/${c.id.slice(1)}?tab=${t}">Open this page on 2KDB</a>, press Ctrl+A and Ctrl+C there, then Ctrl+V here.</p>`;
const rating = cx => {
  const c0=S.own[cx.id]?tuned(cx):cx, c=duoOn?boosted(c0):c0;
  return CardView.ratings(c,ATT,duoOn&&boost(c0.id))+
    (c.pa?'':copyTip(c,'attributes',c.e?'Matched roster ratings.':'Ratings include estimates.'));
};
function zones(c){return CardView.zones(extra(c));}
function tends(c){
  const e=extra(c);
  if(!e)return copyTip(c,'tendencies','No tendencies in your game files for this player.');
  return CardView.tendencies(Object.fromEntries(TL.map(n=>[n,e.td[TI[n]]])))+
    (e.et?'':copyTip(c,'tendencies',c.template?'Position-based fallback.':'Closest roster version.'));
}
function anims(c) { return Library.editor(c); }
function duoInfo(c) {
  const m = mate(c); if (!m) return ''; const x = boost(c.id), on = S.line.includes(c.id) && S.line.includes(m.id), L = x ? Object.entries(x.a).map(([i, v]) => [v, ATT[i]]).sort((a, b) => b[0] - a[0]).concat(Object.entries(x.b).map(([i, v]) => [v, BN[i] + ' badge'])) : [], own = S.own[c.id] && S.own[m.id];
  return `<div class="duo">${card(m, { sm: 1 })}<div><h3>Dynamic duo</h3><p>${c.n === m.n ? '' : 'With '}${m.o} ${esc(m.n)}, ${esc(TH(m))}. ${on ? '<b class="ok">Active in your lineup.</b>' : 'Put both in your lineup to turn it on.'}</p>
  ${x ? `<div class="bdg">${L.slice(0, 6).map(([v, t]) => `<span style="--b:var(--grn)">+${v} ${esc(t)}</span>`).join('')}${L.length > 6 ? `<span style="--b:var(--dim)">and ${L.length - 6} more</span>` : ''}</div><label class="row" style="margin-top:10px"><input type="checkbox" data-a="duosw" data-id="${esc(c.id)}" ${duoOn ? 'checked' : ''}> Show ratings with the boost</label>` : `<p>This card's boost is not loaded yet. <a target="_blank" rel="noopener noreferrer" href="https://2kdb.net/player/${c.id.slice(1)}">Open it on 2KDB</a>, flip the switch under Dynamic Duo, press Ctrl+A and Ctrl+C there, then Ctrl+V here.</p>`}
  ${!on && own ? `<button data-a="duoadd" data-id="${esc(c.id)}" style="margin-top:10px">Start both</button>` : ''}</div></div>`;
}
const stats = c => `<div class="row tabs" role="tablist">${TABS.map(([k, n]) => `<button role="tab" aria-selected="${tab === k}" data-a="tab" data-k="${k}" data-id="${esc(c.id)}">${n}</button>`).join('')}</div>${tab === 'tend' ? tends(c) : tab === 'anim' ? anims(c) : tab==='badges'?CardView.badges(duoOn?boosted(tuned(c)):tuned(c),BN,CardView.eligibility(c.base||c,Library.seed.st[c.id]?.u),!!S.own[c.id]):rating(c)}`;

// ---------- actions ----------
const A = {
  async findGame() { try { const r = await api('game', { game: '' }); toast(r.ok ? 'NBA 2K23 found.' : r.error, !r.ok); if (r.ok) BadgeView.reset(); go('set'); } catch (e) { toast(e.message, 1); } },
  pcCheck() { $('#pcl').innerHTML = '<p>Checking this PC.</p>'; pcInfo(); },
  facesOn: async () => { try { $('#fi').innerHTML = '<p>Adding the faces.</p>'; await api('faces', {}); toast('Extra faces added.'); } catch (e) { toast(e.message, 1); } faceInfo(); }, facesOff: async () => { try { await api('nofaces', {}); toast('Original faces restored.'); } catch (e) { toast(e.message, 1); } faceInfo(); },
  go: e => { if (e.dataset.k === 'coll') F.own = '1'; openSet = ''; go(e.dataset.k); }, close: () => CourtUI.close(),
  mode: e => preview({ k: e.dataset.k, t: +e.dataset.t, ...(e.dataset.c ? { c: e.dataset.c } : {}) }),
  free: () => { if (S.daily === today()) return; S.daily = today(); openPack(FREE); }, freeD: () => { if (S.free < 1) return; S.free--; openPack(PACKS[1]); },
  buy: e => { const p = PACKS.find(x => x.id === e.dataset.k); if (S.mt < p.c) return; S.mt -= p.c; openPack(p, null, { pack: 1, market: 1 }); },
  bid: e => { const l = S.market.L[+e.dataset.i]; if (!l || RewardCards[l.id] || l.sold || S.mt < l.p) return; S.mt -= l.p; l.sold = 1; num('buy'); add(BY[l.id], 'b' + (l.m || '')); save(); go('market'); toast(`${BY[l.id].n} added to your collection.`); },
  unlist: e => { const l = S.lst.splice(+e.dataset.i, 1)[0]; add(BY[l.id], l.m || ''); save(); go('market'); },
  tok: e => { const g = e.dataset.k; if (S.tok < TOK[g]) return; S.tok -= TOK[g]; const p = poolOf(g); openPack({ n: GEMS[g][0] + ' Token Reward' }, [p[rnd(p.length)]]); },
set: e => { openSet = e.dataset.k; go('sets'); }, setclaim: e => { const x = sets().find(y => y.k === e.dataset.k); if (!x || S.sets[x.k] || have(x) < x.c.length) return; S.sets[x.k] = 1; S.mt += x.mt; S.tok += x.tok; openPack(PACKS[2]); },
  duosw: e => { duoOn = e.checked; tab = 'rate'; A.view({ dataset: { id: e.dataset.id } }, true); },
  duoadd: e => { const a = e.dataset.id, d = [a, MATE[a]]; if (d.some(i => !S.own[i])) return; if (d.some(i => Exhib.away(i))) return toast(Exhib.NO, 1); startDuo(d, shown()); save(); go(view); toast(`${BY[d[0]].n} and ${BY[d[1]].n} now start together.`); },
  view: (e, keep) => { if (!keep) { tab = 'rate'; duoOn = false; } const c = BY[e.dataset.id]; if (!c || !$('#modal').hidden && $('#modal').dataset.lock) return; const n = S.own[c.id] || 0, z = duoOn ? boosted(c) : c, cs = (S.cs || {})[c.id]; modal(`<div class="detail player-sheet" style="--tier:${GEMS[z.g][1]}"><div>${card(z, { a: 'nop', cls: 'big' })}${c.id[0] !== 'K' ? '' : `<a class="btn" target="_blank" rel="noopener noreferrer" href="https://2kdb.net/player/${c.id.slice(1)}">Open on 2KDB</a>${DB.art[c.id] ? '' : '<p class="hint">For its picture, press Ctrl+A and Ctrl+C there, then Ctrl+V here.</p>'}`}${Missions.note(c)}${c.id.startsWith("K")?Library.status(c):""}<div data-zones>${zones(c)}</div></div><div>${CardView.head(z,TH(c),n)}<ul class="facts"><li class="gem-tag">${z.o} ${GEMS[z.g][0]}${z.o > c.o ? ` with the duo, ${c.o} without` : ''}</li><li>${POS[c.p]}${c.q !== undefined ? ' / ' + POS[c.q] : ''}</li><li>${esc(SN(c))}</li>${c.h ? `<li>${esc(c.h)}, ${c.w} lbs</li>` : ''}${(h => h ? `<li>${esc(h)}</li>` : '')(histLine(c))}${Grade.of(c.id) ? `<li class="own">Graded ${Grade.of(c.id)}, +${Grade.pct(Grade.bonusOf(c))} MT</li>` : Grade.sent(c.id) ? '<li>With the graders</li>' : ''}${(r => r ? `<li class="trip">On an exhibition in ${esc(r.m.pl)}, back in ${left(r.end)}</li>` : '')(Exhib.away(c.id))}<li class="${n ? 'own' : ''}">${n ? `You own ${n}` : 'Not in your collection'}</li></ul>${n || RewardCards[c.id] ? `<ul class="mkl">${Mark.chips(c.id, n ? Mark.at(c.id) : '', n > 0)}</ul>` : ''}${cs && cs.g ? `<div class="myline"><span>With your team<b>${cs.g}</b>game${cs.g > 1 ? 's' : ''}</span>${['pts', 'reb', 'ast'].map(k => `<span><b>${(cs[k] / cs.g).toFixed(1)}</b>${{ pts: 'points', reb: 'rebounds', ast: 'assists' }[k]}</span>`).join('')}</div>` : ''}${n?Gear.equipped(c):''}${evoBox(c)}<div data-duo>${duoInfo(c)}</div><div data-stats="${esc(c.id)}">${stats(c)}</div><div class="row mt player-tools">${n ? `<button class="go" data-a="equip" data-id="${esc(c.id)}">Shoes & badges</button><button data-a="lab" data-id="${esc(c.id)}">Upgrade with tokens</button><button data-a="quick" data-id="${esc(c.id)}">Quick sell for ${fmt(price(c) * QS)} MT</button>${Grade.can(c) ? `<button data-a="grone" data-id="${esc(c.id)}">Send to be graded</button>` : ''}${Mark.free(c.id, Mark.spare(c.id)) ? `<form id="lf" class="row"><input type="number" aria-label="Asking price" min="500" max="400000" step="10" value="${Math.max(500, Math.round(Mark.worth(c, Mark.at(c.id, Mark.spare(c.id))) / 10) * 10)}" style="width:110px"><button>List locally</button></form>` : ''}` : ''}<button class="go" data-a="close">Done</button></div></div></div>`); const f = $('#lf'); if (f) f.onsubmit = ev => { ev.preventDefault(); const m = Mark.at(c.id, Mark.spare(c.id)); if (RewardLocked(S,c.id) || !Mark.free(c.id, Mark.spare(c.id)) || !take(c.id)) return; S.lst.push({ id: c.id, ...(m ? { m } : {}), p: +f.querySelector('input').value }); save(); go(view); toast(`${c.n} listed.`); }; },
  nop: () => { }, go2: () => go('coach'), tab: e => { tab = e.dataset.k; $('#modal [data-stats]').innerHTML = stats(BY[e.dataset.id]); }, quick: e => { const c = BY[e.dataset.id]; if ((RewardLocked(S,c.id) && S.own[c.id] < 2) || !take(c.id)) return; S.mt += Math.round(price(c) * QS); save(); go(view); toast(`Sold for ${fmt(price(c) * QS)} MT.`); },
  dupes: () => { let n = 0, m = 0; Object.keys(S.own).forEach(i => { const c = BY[i]; if (c) for (let k = S.own[i] - 1; k > 0; k--) if (!Mark.special(Mark.at(i, k))) { Mark.lose(i, k); n++; m += Math.round(price(c) * QS); } }); S.mt += m; save(); go('coll'); toast(n ? `Sold ${n} duplicates for ${fmt(m)} MT.` : 'You have no duplicates.'); },
  lnt: e => { lnTab = e.dataset.k; go('lineup'); },
  ttbest: () => { const r = []; for (const c of atHome().sort(better)) if (!r.some(x => x.n === c.n)) { r.push(c); if (r.length === 3) break; } S.tt = [0, 1, 2].map(i => r[i] ? r[i].id : null); save(); go('lineup'); }, ttclear: () => { S.tt = [null, null, null]; save(); go('lineup'); },
  ctbest: () => { const v = c => c.o + c.a[7] * 1.4, b = bestFive(atHome().sort((x, y) => v(y) - v(x)).slice(0, 45), 13); S.cl = Array.from({ length: 13 }, (_, i) => b[i] ? b[i].id : null); save(); go('lineup'); }, ctsame: () => { S.cl = null; save(); go('lineup'); },
  auto: () => { const b = bestFive(atHome(), 13); S.line = Array.from({ length: 13 }, (_, i) => b[i] ? b[i].id : null); if (S.tt.some(i => !S.own[i])) S.tt = b.slice().sort((a, c) => c.o - a.o).slice(0, 3).map(c => c.id); save(); go('lineup'); },
  clear: () => { if (lnTab === 'lim') return A.limclear(); if (lnTab === 'ct') S.cl = Array(13).fill(null); else S.line = Array(13).fill(null); save(); go('lineup'); },
  pick: e => { const l = e.dataset.l, i = +e.dataset.i; if (l === 'll') limLine(); let free = l === 'll'; const own = l === 'cl' && !S.cl ? S.line.slice() : null, L = own || S[l], keep = () => { if (own) S.cl = own; }, p = l !== 'tt' && i < 5 ? i : -1; let all = false; const draw = () => { const q = norm($('#pq').value), c = atHome().filter(x => (!q || norm(x.n).includes(q)) && (all || q || p < 0 || plays(x, p)) && (!free || limFits(limRule(), x, L, i)) && !L.some((y, k) => k !== i && BY[y] && BY[y].n === x.n)).sort(better).slice(0, 48); $('#pl2').innerHTML = c.map(x => card(x, { sm: 1, a: 'choose' })).join('') || '<p>No cards fit this spot.</p>'; wantArt(c); }; modal(`<div class="row sp"><h2>Choose a ${p >= 0 ? POS[p] : 'player'}</h2><span class="row"><input id="pq" placeholder="Search your cards" aria-label="Search your cards">${p >= 0 ? '<button data-a="allpos">Any position</button>' : ''}${l === 'll' ? '<button data-a="limall">Show cards that break the rules too</button>' : ''}<button data-a="rem">Leave empty</button><button data-a="close">Cancel</button></span></div><div class="row mt" id="pl2"></div>`); $('#pq').oninput = draw; A.allpos = () => { all = true; draw(); }; A.limall = () => { free = false; draw(); }; A.rem = () => { keep(); L[i] = null; save(); go(view); }; A.choose = x => { keep(); L[i] = x.dataset.id; save(); go(view); }; draw(); },
  tog: e => { const c = BY[e.dataset.id]; if (RewardCards[c.id]) return A.missionInfo(e); if(RewardReserve(S,c.id))return toast("Keep your earned reward copy.",1); if (S.own[c.id]) { while (take(c.id)); toast(`${c.n} removed.`); } else { add(c); toast(`${c.o} ${c.n} added.`); } save(); e.classList.toggle('no', !S.own[c.id]); },
  batch: () => { const c = filtered().filter(x => !S.own[x.id]); if (!c.length) return toast('You already own every card that matches.'); modal(`<h2>Add ${fmt(c.length)} card${c.length === 1 ? '' : 's'} to your collection?</h2><p>This adds one copy of every matching card you don’t own yet.</p><div class="row mt"><button class="go" data-a="batchgo">Add ${fmt(c.length)} card${c.length === 1 ? '' : 's'}</button><button data-a="batchno">Cancel</button></div>`); A.batchno = () => { $('#modal').hidden = true; }; A.batchgo = () => { $('#modal').hidden = true; c.forEach(add); save(); listing('tog')(); toast(`Added ${fmt(c.length)} cards.`); }; },
  paste: () => {
    const bad = []; let n = 0; const names = [...new Set(ALL.map(c => c.n))].map(x => [norm(x), x]).sort((a, b) => b[0].length - a[0].length);
    $('#pl').value.split('\n').map(s => s.trim()).filter(Boolean).forEach(l => {
      const direct=l.match(/(?:^|\/player\/|\s)K?(23\d{3,7})(?:$|\s|[?#])/i);
      if(direct){const c=BY['K'+direct[1]];if(!c)return bad.push(l);if(!S.own[c.id]){add(c);n++;}return;}
      const q = ' ' + norm(l).replace(/ +/g, ' ') + ' ', o = +(/\b([6-9]\d)\b/.exec(l) || [])[1] || 0, hit = names.find(x => q.includes(' ' + x[0] + ' ')); if (!hit) return bad.push(l);
      let candidates=ALL.filter(x=>x.n===hit[1] && (!o || (x.base||x).o===o));
      const text=nk(l.replace(/\b[6-9]\d\b/,'').replace(hit[1],''));
      if(text) candidates=candidates.filter(x=>nk(TH(x))===text || nk(SN(x))===text);
      if(candidates.length!==1)return bad.push(l);
      const c=candidates[0]; if (!S.own[c.id]) { add(c); n++; }
    }); save(); go('rebuild'); if (bad.length) { $('#pl').value = bad.join('\n'); toast(`Added ${n}. ${bad.length} not recognised, left in the box.`, 1); } else toast(`Added ${n} cards.`);
  },
  export: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })); a.download = `myteam-revival-${today()}.json`; a.click(); }, import: () => $('#imp').click(),
  reset: () => { modal('<h2>Start over?</h2><p>This erases your collection and progress in the launcher. Today’s backup in the save folder is kept.</p><div class="row mt"><button class="bad" data-a="wipe">Erase and start over</button><button data-a="close">Keep my team</button></div>'); A.wipe = () => { ALL.forEach(c => { if (c.base) { Object.assign(c, c.base, { k: 0 }); delete c.base; } }); S = S.career ? Car.fresh0(S.career.pace) : fresh(); index(); save(); starter(); }; },
  rich: () => { S.mt += 100000; save(); hud(); toast('100,000 MT added.'); }, launch: async () => { try { await api('launch', {}); toast('Starting NBA 2K23.'); } catch (e) { toast(e.message, 1); } },
  restore: async () => { try { await api('restore', {}); await api('noball', {}); toast('Original roster and ball restored.'); go('set'); } catch (e) { toast(e.message, 1); } }
};
function take(id) { if (!S.own[id]) return false; Mark.lose(id); if (!S.own[id]) { S.line = S.line.map(i => i === id ? null : i); S.tt = S.tt.map(i => i === id ? null : i); if (S.cl) S.cl = S.cl.map(i => i === id ? null : i); } return true; }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled && A[b.dataset.a]) A[b.dataset.a](b); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]')) CourtUI.back();
  // Edge reserves Ctrl+Shift+O for Favorites. When the game tracker is not
  // already running, launch it from this page and cancel the browser action.
  if (!document.querySelector('dialog[open]') && e.ctrlKey && e.shiftKey && (e.code === 'KeyO' || e.key.toLowerCase() === 'o')) {
    e.preventDefault(); e.stopPropagation();
    if (e.repeat || !S) return;
    A.openTracker();
  }
});

const index0 = () => window.CARDS.forEach(c => BY[c.id] = c);
// Version 1 saves used stand-in cards. Someone who had added every one of them gets every real card.
function upgrade(s) {
  if (s.v >= 2) return s; const had = Object.keys(s.own), all = had.length >= 2000; s.v = 2; delete s.custom; s.sets = {}; s.market = null; s.lst = []; s.own = {};
  if (all) window.CARDS.forEach(c => s.own[c.id] = 1); else { const pool = window.CARDS.filter(c => c.o <= 89); had.forEach(() => { const c = pool[rnd(pool.length)]; s.own[c.id] = 1; }); }
  const b = bestFive(Object.keys(s.own).map(i => BY[i]), 13); s.line = Array.from({ length: 13 }, (_, i) => b[i] ? b[i].id : null); s.tt = b.slice(0, 3).map(c => c.id); if (b.length < 13) s.started = false; return s;
}
function starter() { Begin.open(); }   // the first minutes of a club: app/start.js
window.addEventListener('DOMContentLoaded', async () => { if (window.MTWeb) return MTWeb.start(); try { const j = await api('state'); let d; try { d = await api('cache'); } catch { await api('quit', {}).catch(() => { }); document.body.innerHTML = '<main><h1>Launcher updated</h1><p>Close this window and open MyTEAM Revival.cmd again to finish. Your progress is safe.</p></main>'; return; } if (!d.empty) { DB = d; cleanDB(); } await Library.init(); if(!d.empty && d.v<4) saveDB(); index0(); S = j.empty ? fresh() : upgrade(Object.assign(fresh(), { v: 1 }, j)); } catch (e) { document.body.innerHTML = '<main><h1>Launcher not running</h1><p>Open MyTEAM Revival.cmd, then reload this window.</p></main>'; return; } index(); if (S.started) { Object.keys(S.evo || {}).forEach(i => BY[i] && evolved(BY[i])); if (!S.cs) { S.cs = {}; try { const q = await api('auto'); if (q.state === 'final' && q.box) record({ me: { cards: mine(13) } }, q.home > q.away, null, q.box); } catch { } } save(); } setInterval(() => api('info').catch(() => { }), 240000); if (window.MTCloud?.startGate()) return; if (!S.started) return starter(); go(view); resume(); window.MTCloud?.resumeCloud?.(); });
