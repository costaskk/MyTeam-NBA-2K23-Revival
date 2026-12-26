'use strict';
// Team look (jersey, home court, ball, logo) and head coaches. Data: look.js. Pictures: app/look, made from the game's own files.

// ---------- head coaches ----------
const CUP = { bronze: 1, silver: 1, gold: 1, emerald: 2, sapphire: 2, ruby: 3, amethyst: 4, diamond: 5, pink: 6, opal: 8 }, CPRICE = { bronze: 800, silver: 1000, gold: 1500, emerald: 3000, sapphire: 5000, ruby: 9000, amethyst: 18000, diamond: 35000, pink: 60000, opal: 120000 };
// Per system, in the order of CSYS: ratings lifted for guards (PG, SG), wings (SF, PF) and centers. Numbers are places in ATT.
const CBON = [[[0, 5, 6, 15, 9, 7], [15, 6, 5, 9, 7, 13], [13, 5, 15, 12, 0, 6]], [[21, 16, 15, 7, 10, 19], [0, 21, 16, 15, 7, 10], [13, 21, 14, 12, 15, 3]], [[9, 7, 24, 15, 10, 21], [9, 21, 15, 7, 10, 24], [13, 21, 14, 15, 10, 24]], [[9, 6, 7, 15, 23, 13], [6, 7, 15, 9, 23, 13], [6, 13, 15, 12, 7, 9]], [[6, 7, 13, 15, 19, 0], [7, 15, 6, 3, 0, 13], [6, 15, 13, 12, 0, 23]], [[6, 7, 13, 14, 10, 20], [5, 10, 20, 6, 7, 13], [3, 10, 20, 7, 13, 14]], [[9, 0, 7, 6, 10, 24], [9, 0, 35, 7, 10, 24], [24, 23, 0, 35, 7, 13]], [[18, 20, 21, 16, 15, 28], [18, 20, 21, 16, 15, 28], [13, 21, 14, 12, 15, 28]]];
const CGRP = ['Guards', 'Wings', 'Centers'], cgrp = c => c.p < 2 ? 0 : c.p < 4 ? 1 : 2;
const COL = COACHES.map(([n, g, s, k, tag, logo]) => ({ id: [n, g, tag].join('|'), n, g, s, k, tag, logo, up: CUP[g] })), CID = {}; COL.forEach(c => CID[c.id] = c);
const PHIL = 'Phil Jackson|amethyst|2K23';
// Earned ones work like in the game: 1,550 cards for Don Nelson, Kareem and Rodman for Jerry West, season level 2 for Sue Bird.
const CEARN = { 'Don Nelson|opal|2K23': ['Collect 1,550 cards', () => owned().length >= 1550], 'Jerry West|pink|2K23': ['Own the coaches Kareem Abdul-Jabbar and Dennis Rodman', () => hasC('Kareem Abdul-Jabbar|ruby|2K22') && hasC('Dennis Rodman|diamond|2K23')], 'Sue Bird|ruby|2K23': ['Reach season level 2', () => season().l >= 2] };
function coachState() { if (!S.hc) S.hc = { own: { [PHIL]: 1 }, cur: PHIL }; return S.hc; }
const hasC = id => !!coachState().own[id], headCoach = () => CID[coachState().cur] || null;
function coachUp(c, a) { const k = headCoach(); if (k) CBON[k.s][cgrp(c)].forEach(i => a[i] = Math.min(99, a[i] + k.up)); }
function checkCoaches() { const got = Object.keys(CEARN).filter(i => !hasC(i) && CEARN[i][1]()); got.forEach(i => { S.hc.own[i] = 1; }); if (got.length) { save(); toast(`New coach: ${got.map(i => `${GEMS[CID[i].g][0]} ${CID[i].n}`).join(', ')}.`); } }

const coachPhotos={"Kelsey Mitchell": "https://cdn.wnba.com/headshots/wnba/latest/260x190/1628909.png", "Teresa Weatherspoon": "https://cdn.wnba.com/headshots/wnba/latest/260x190/100101.png", "Elena Delle Donne": "https://cdn.wnba.com/headshots/wnba/latest/260x190/203399.png", "Brionna Jones": "https://cdn.wnba.com/headshots/wnba/latest/260x190/1628280.png", "Breanna Stewart": "https://cdn.wnba.com/headshots/wnba/latest/260x190/1627668.png", "Diana Taurasi": "https://cdn.wnba.com/headshots/wnba/latest/260x190/100940.png", "Jackie Young": "https://cdn.wnba.com/headshots/wnba/latest/260x190/1629498.png", "Jonquel Jones": "https://cdn.wnba.com/headshots/wnba/latest/260x190/1627673.png", "Candace Parker": "https://cdn.wnba.com/headshots/wnba/latest/260x190/201496.png", "Jewell Loyd": "https://cdn.wnba.com/headshots/wnba/latest/260x190/204319.png", "A'ja Wilson": "https://cdn.wnba.com/headshots/wnba/latest/260x190/1628932.png", "Kelsey Plum": "https://cdn.wnba.com/headshots/wnba/latest/260x190/1628276.png", "Brittney Griner": "https://cdn.wnba.com/headshots/wnba/latest/260x190/203398.png", "Emma Meesseman": "https://cdn.wnba.com/headshots/wnba/latest/260x190/203416.png", "Sue Bird": "https://cdn.wnba.com/headshots/wnba/latest/260x190/100720.png", "Sabrina Ionescu": "https://cdn.wnba.com/headshots/wnba/latest/260x190/1629477.png", "Nneka Ogwumike": "https://cdn.wnba.com/headshots/wnba/latest/260x190/203014.png", "Chelsea Gray": "https://cdn.wnba.com/headshots/wnba/latest/260x190/203833.png", "Sylvia Fowles": "https://cdn.wnba.com/headshots/wnba/latest/260x190/201480.png", "Wes Unseld": "https://cdn.nba.com/headshots/nba/latest/260x190/78392.png", "LeBron James": "https://cdn.nba.com/headshots/nba/latest/260x190/2544.png", "Chris Paul": "https://cdn.nba.com/headshots/nba/latest/260x190/101108.png", "Yao Ming": "https://cdn.nba.com/headshots/nba/latest/260x190/2397.png", "Steve Nash": "https://cdn.nba.com/headshots/nba/latest/260x190/959.png", "Elgin Baylor": "https://cdn.nba.com/headshots/nba/latest/260x190/76127.png", "Bob Cousy": "https://cdn.nba.com/headshots/nba/latest/260x190/600003.png", "Allen Iverson": "https://cdn.nba.com/headshots/nba/latest/260x190/947.png", "Nate Thurmond": "https://cdn.nba.com/headshots/nba/latest/260x190/600001.png", "Bill Russell": "https://cdn.nba.com/headshots/nba/latest/260x190/78049.png", "Rajon Rondo": "https://cdn.nba.com/headshots/nba/latest/260x190/200765.png", "Shaquille O'Neal": "https://cdn.nba.com/headshots/nba/latest/260x190/406.png", "Scottie Pippen": "https://cdn.nba.com/headshots/nba/latest/260x190/937.png", "Tim Duncan": "https://cdn.nba.com/headshots/nba/latest/260x190/1495.png", "Jerry West": "https://cdn.nba.com/headshots/nba/latest/260x190/78497.png", "Steve Kerr": "https://cdn.nba.com/headshots/nba/latest/260x190/70.png", "Julius Erving": "https://cdn.nba.com/headshots/nba/latest/260x190/76681.png", "Nate Archibald": "https://cdn.nba.com/headshots/nba/latest/260x190/76054.png", "George Gervin": "https://cdn.nba.com/headshots/nba/latest/260x190/76804.png", "David Robinson": "https://cdn.nba.com/headshots/nba/latest/260x190/764.png", "Tyronn Lue": "https://cdn.nba.com/headshots/nba/latest/260x190/1731.png", "Dennis Rodman": "https://cdn.nba.com/headshots/nba/latest/260x190/23.png", "Kareem Abdul-Jabbar": "https://cdn.nba.com/headshots/nba/latest/260x190/76003.png", "Kawhi Leonard": "https://cdn.nba.com/headshots/nba/latest/260x190/202695.png", "Zion Williamson": "https://cdn.nba.com/headshots/nba/latest/260x190/1629627.png", "Ben Wallace": "https://cdn.nba.com/headshots/nba/latest/260x190/1112.png", "Magic Johnson": "https://cdn.nba.com/headshots/nba/latest/260x190/77142.png", "Chauncey Billups": "https://cdn.nba.com/headshots/nba/latest/260x190/1497.png", "Penny Hardaway": "https://cdn.nba.com/headshots/nba/latest/260x190/358.png"};
const coachArt = c => DB.cimg?.[c.n]||coachPhotos[c.n]||"";
function coachCard(c, o = {}) {
  const i = c.n.indexOf(' '), col = GEMS[c.g][1], gi = { pink: 'elite_diamond', opal: 'elite_diamond' }[c.g] || c.g, pic = coachArt(c), t = (ALL.find(x => x.n === c.n) || {}).t;
  return `<button class="card coach ${TEX[c.g] === 'gem' ? 'tint' : ''} ${o.cls || ''} ${hasC(c.id) || o.full ? '' : 'no'}" data-a="${o.a || 'coachview'}" data-id="${esc(c.id)}" aria-label="Coach ${esc(c.n)}, ${GEMS[c.g][0]}, plus ${c.up}, ${CSYS[c.s]}" style="--c:${col};${TEX[c.g] ? `--tex:url(art/tex_${TEX[c.g]}.jpg)` : ''}">
  <svg class="playbook" viewBox="0 0 150 220" aria-hidden="true"><g fill="none" stroke="white" stroke-width="1.7"><path d="M7 68H143V176H7Z M48 68V105H102V68 M12 68V87A63 63 0 0 0 138 87V68"/><circle cx="75" cy="105" r="15"/><path stroke-dasharray="4 4" d="M30 154Q31 111 51 115T106 130L124 87"/><circle cx="30" cy="154" r="6"/><path d="M114 94L124 87L126 100M87 129l12 12m0-12l-12 12"/></g></svg><img class="logo" alt="" src="${c.logo || `art/${t < 30 ? 'logo' + t : 'myteam'}.png`}">${pic ? `<img class="cpic" alt="" loading="lazy" src="${esc(pic)}" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<span class="ov">+${c.up}</span><span class="po">COACH</span>${['bronze', 'silver'].includes(c.g) ? '' : `<img class="gem" alt="" src="art/gem_${gi}.png">`}
  <span class="sys">${esc(CSYS[c.s])}</span><span class="nm"><small>${esc(c.n.slice(0, Math.max(0, i)))}</small><b${CardView.long(c.n.slice(i + 1))}>${esc(c.n.slice(i + 1))}</b></span>${coachState().cur === c.id ? '<span class="x">In charge</span>' : ''}</button>`;
}
const bonusTable = c => `<div class="bons">${CGRP.map((g, i) => `<div><h3>${g}</h3><small>${['PG, SG', 'SF, PF', 'C'][i]}</small>${CBON[c.s][i].map(a => `<div class="at"><span>${ATT[a]}</span><b class="hi">+${c.up}</b></div>`).join('')}</div>`).join('')}</div>`;
const CF = { s: '', g: '', o: '' };
V.coach = () => {
  checkCoaches(); const h = headCoach(), L = COL.filter(c => (CF.s === '' || c.s === +CF.s) && (!CF.g || c.g === CF.g) && (!CF.o || hasC(c.id))).sort((a, b) => b.up - a.up || GO.indexOf(b.g) - GO.indexOf(a.g) || a.n.localeCompare(b.n)), opt = (v, t, cur) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${t}</option>`;
  return `${LP()}<div class="row sp"><h1>Head coach</h1><button data-a="coachall">Add the coaches I had</button></div>
  ${h ? `<div class="bench" style="--c:${GEMS[h.g][1]}">${coachCard(h, { cls: 'big' })}<div><h2>${esc(h.n)} runs ${CSYS[h.s]}</h2><p>Every player in your lineup gets +${h.up} in the six ratings this system works on, here and in NBA 2K23. Ratings stop at 99.</p>${bonusTable(h)}<div class="row mt"><button data-a="coachoff">Play without a coach</button></div></div></div>` : '<div class="box"><p>No coach is in charge. Pick one below.</p></div>'}
  <div class="row sp mt"><h2>${Object.keys(S.hc.own).length} of ${COL.length} coaches</h2><span class="row"><select id="cs" aria-label="System">${opt('', 'All systems', CF.s)}${CSYS.map((s, i) => opt(i, s, CF.s)).join('')}</select><select id="cg" aria-label="Gem tier">${opt('', 'All tiers', CF.g)}${Object.keys(CUP).reverse().map(g => opt(g, `${GEMS[g][0]}, +${CUP[g]}`, CF.g)).join('')}</select><select id="co" aria-label="Show">${opt('', 'All coaches', CF.o)}${opt(1, 'My coaches', CF.o)}</select></span></div>
  <div class="cards mt">${L.map(c => coachCard(c)).join('') || '<p>No coach matches.</p>'}</div>`;
};
const CNOTE = c => c.k === 0 ? `Card and system as listed for NBA ${c.tag}.` : c.k === 1 ? 'This card is on the NBA 2K23 list. The list does not name the system, so it was chosen for this launcher.' : "A head coach in NBA 2K23. Card level and system follow the game's own system ratings.";
Object.assign(A, {
  coachview: e => {
    const c = CID[e.dataset.id], own = hasC(c.id), cur = S.hc.cur === c.id, earn = CEARN[c.id], L = mine(13);
    const gain = L.map(x => { const t = upped(x), n = CBON[c.s][cgrp(x)].reduce((s, i) => s + Math.min(99, t.a[i] + c.up) - t.a[i], 0); return [x, n]; }).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
    modal(`<div class="detail"><div>${coachCard(c, { cls: 'big', a: 'nop', full: 1 })}</div><div><div class="row sp"><h1>${esc(c.n)}</h1><button data-a="close">Close</button></div><p>${GEMS[c.g][0]} coach. ${CSYS[c.s]}, +${c.up}. ${CNOTE(c)}</p><div class="row mt">${own ? (cur ? '<button disabled>In charge</button>' : `<button class="go" data-a="coachset" data-id="${esc(c.id)}">Put in charge</button>`) : `<button class="go" data-a="coachbuy" data-id="${esc(c.id)}" ${S.mt < CPRICE[c.g] ? 'disabled' : ''}>Hire for ${fmt(CPRICE[c.g])} MT</button>${earn ? `<span class="dim">Or earn it: ${earn[0].toLowerCase()}.</span>` : ''}`}</div><div class="mt">${bonusTable(c)}</div>
    <h3 class="mt">Your lineup with ${esc(c.n)}</h3><p>${gain.length ? 'Rating points gained: ' + gain.slice(0, 13).map(([x, n]) => `${esc(x.n)} +${n}`).join(', ') + '.' : 'All six ratings are already at 99 for everyone.'}</p>
    <h3 class="mt">Picture</h3><p>NBA 2K23 has no coach card pictures on disk; it loaded them online. Copy a coach card picture from a card site and press Ctrl+V here, or choose a file.</p><div class="row"><input type="file" id="cpf" accept="image/*" aria-label="Choose a picture" data-n="${esc(c.n)}">${(DB.cimg || {})[c.n] ? `<button data-a="cpdel" data-id="${esc(c.id)}">Remove picture</button>` : ''}</div></div></div>`);
    $('#cpf').onchange = e => e.target.files[0] && keepPic(c, e.target.files[0]); coachPaste = c;
  },
  coachset: e => { coachState().cur = e.dataset.id; save(); A.close(); toast(`${CID[e.dataset.id].n} is in charge.`); if (view === 'coach') go('coach'); },
  coachbuy: e => { const c = CID[e.dataset.id]; if (S.mt < CPRICE[c.g]) return; S.mt -= CPRICE[c.g]; S.hc.own[c.id] = 1; S.hc.cur = c.id; save(); hud(); A.close(); toast(`${c.n} is hired and in charge.`); go('coach'); },
  coachoff: () => { S.hc.cur = ''; save(); go('coach'); },
  coachall: () => { modal(`<h2>Add the coaches you had</h2><p>Adds all ${COL.length} coaches to your collection, like the cards you had before.</p><div class="row mt"><button class="go" data-a="coachall2">Add all coaches</button><button data-a="close">Cancel</button></div>`); },
  coachall2: () => { coachState(); COL.forEach(c => S.hc.own[c.id] = 1); save(); A.close(); toast(`All ${COL.length} coaches are yours.`); go('coach'); },
  cpdel: e => { const c = CID[e.dataset.id]; delete DB.cimg[c.n]; saveDB(); A.coachview(e); if (view === 'coach') softGo('coach'); }
});
let coachPaste = null;
async function keepPic(c, blob) {
  try { const b = await createImageBitmap(blob), k = Math.min(1, 420 / b.width, 630 / b.height), v = document.createElement('canvas'); v.width = Math.round(b.width * k); v.height = Math.round(b.height * k); v.getContext('2d').drawImage(b, 0, 0, v.width, v.height); (DB.cimg = DB.cimg || {})[c.n] = v.toDataURL('image/webp', .86); saveDB(); toast(`Picture saved for ${c.n}.`); A.coachview({ dataset: { id: c.id } }); if (view === 'coach') softGo('coach'); } catch { toast('That file is not a picture.', 1); }
}
document.addEventListener('paste', e => { if ($('#modal').hidden || !$('#cpf') || !coachPaste) return; const f = [...(e.clipboardData || {}).files || []].find(x => /^image\//.test(x.type)); if (f) { e.preventDefault(); keepPic(coachPaste, f); } });
const softGo = v => { const y = Shell.y(), m = $('#modal'), h = m.hidden; go(v); if (!h) m.hidden = false; Shell.to(y); };

// ---------- jersey, court, ball, logo ----------
const UID = {}, AID = {}, BID = {}, LID = {}; UNI.forEach(u => UID[u[1]] = u); ARENA.forEach(a => AID[a[1]] = a); BALLS.forEach(b => BID[b[0]] = b); LOGOS.forEach(l => LID[l[0]] = l);
const look = () => S.look = S.look || {}, LIMG = { uni: u => `look/u/${u}.webp`, arena: s => `look/a/f${s.slice(1)}.webp`, ball: b => `look/b/${b}.webp`, logo: l => `look/l/${l}.webp` };
const HOMES = ['s000', 's001', 's003', 's004', 's005', 's006', 's008', 's009', 's010', 's031', 's012', 's013', 's014', 's015', 's016', 's017', 's018', 's019', 's020', 's011', 's021', 's022', 's023', 's025', 's026', 's024', 's027', 's028', 's029', 's002'];
const ownUni = t => (UNI.find(u => u[4] === 0 && u[1].startsWith('u' + HOMES[t].slice(1)) && /_current_home$/.test(u[1])) || [])[1];
const lookNow = t => { const L = look(); return { uni: UID[L.uni] ? L.uni : ownUni(t), arena: AID[L.arena] ? L.arena : HOMES[t], ball: Pb.on() || (BID[L.ball] ? L.ball : 'nba_official'), logo: LID[L.logo] ? L.logo : '' }; };
const crest = () => { const l = look().logo; if (l === 'own' && S.team?.png) return S.team.png; return LID[l] ? LIMG.logo(l) : 'art/myteam.png'; };
const LNAME = { uni: u => `${UID[u][2]} ${UID[u][3]}`, arena: s => AID[s] ? AID[s][2] : '', ball: b => Pb.on() === b ? `${Pb.name(b)}, ${Pb.pct(Pb.chance(b))}` : BID[b][1] + ' ball', logo: l => LID[l] ? LID[l][1] + ' logo' : l === 'own' || !l && look().logo === 'own' ? 'My own logo' : 'MyTEAM logo' };
const stage = (n, o = {}) => `<div class="stage ${o.cls || ''}"><img class="floor" src="${LIMG.arena(n.arena)}" alt="${esc(LNAME.arena(n.arena))} court"><img class="kit" src="${LIMG.uni(n.uni)}" alt="${esc(LNAME.uni(n.uni))} jersey"><img class="rock" src="${LIMG.ball(n.ball)}" alt="${esc(LNAME.ball(n.ball))}"></div>`;
const lookLine = (t, clutch) => { const n = lookNow(t); return `<div class="lks">${['uni', 'arena', 'ball'].map(k => clutch && k === 'arena' ? '<span><img alt="" src="look/fx/m_clutchtime.webp">Clutch Time arena</span>' : `<span><img alt="" src="${LIMG[k](n[k])}">${esc(LNAME[k](n[k]))}</span>`).join('')}</div>`; };
const LT = [['uni', 'Jerseys'], ['arena', 'Home courts'], ['ball', 'Balls'], ['logo', 'Logos']], LGR = { uni: ['Current', 'Classic', 'All-Star and WNBA', 'MyTEAM and special', 'College, school and USA', 'Practice'], arena: ['NBA', 'Classic', 'All-Star', 'MyTEAM', 'Expansion cities', 'WNBA', 'College and summer'], ball: ['Official', 'Season and event', 'MyTEAM', 'Teams', 'Colors and patterns', 'Animals and faces', 'Holidays', 'Countries', 'Sports and fun'], logo: ['Current', 'Classic', 'WNBA and expansion'] };
let lkTab = 'uni', lkMine = false, lkQ = '', lkG = { uni: 0, arena: 0, ball: '', logo: 0 };
const lkRows = { uni: () => UNI.map(u => [u[1], u[2], u[3], u[4]]), arena: () => ARENA.map(a => [a[1], a[2], a[3], a[4]]), ball: () => BALLS.map(b => [b[0], b[1], '', b[2]]), logo: () => LOGOS.map(l => [l[0], l[1], '', l[2]]) };
function lkGrid() {
  const nz = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ''), q = nz(lkQ).split(' ').filter(Boolean), cur = lookNow(S.host)[lkTab], L = lkRows[lkTab]().filter(([i]) => !lkMine || Looks.has(lkTab, i)).filter(([i, a, b, g]) => q.length ? q.every(w => nz(`${a} ${b} ${LGR[lkTab][g]}`).includes(w)) : lkG[lkTab] === '' || g === lkG[lkTab]);
  L.sort((a, b) => Looks.has(lkTab, b[0]) - Looks.has(lkTab, a[0]));
  $('#lkg').innerHTML = L.map(([i, a, b]) => `<button class="lk ${lkTab} ${Looks.has(lkTab, i) ? '' : 'no'}" style="--lv:${GEMS[Looks.level(lkTab, i)][1]}" data-a="lkopen" data-k="${lkTab}" data-id="${esc(i)}" aria-pressed="${i === cur}"><i class="lkv">${GEMS[Looks.level(lkTab, i)][0]}</i><img alt="" loading="lazy" src="${LIMG[lkTab](i)}"><b>${esc(a)}</b>${b ? `<small>${esc(b)}</small>` : ''}</button>`).join('') || '<p>Nothing matches.</p>'; $('#lkg').className = 'lkg ' + lkTab; $('#lkn').textContent = `${L.length} shown`;
}
V.look = () => {
  const n = lookNow(S.host), L = look(), own = { uni: !L.uni, arena: !L.arena, ball: !L.ball && !Pb.on(), logo: !L.logo }, reset = { uni: `Wear the ${TEAMS[S.host]} jerseys`, arena: `Play at ${LNAME.arena(HOMES[S.host])}`, ball: 'Use the official ball', logo: 'Use the MyTEAM logo' };
  return `${LP()}<div class="lkhero"><div>${stage(n)}</div><div><h1>${esc(S.name)}</h1><div class="lkc">${LT.map(([k]) => `<button data-a="lkt" data-k="${k}"><img alt="" src="${k === 'logo' ? crest() : LIMG[k](n[k])}"><span><b>${esc(LNAME[k](n[k]))}</b><small>${{ uni: 'Jersey', arena: 'Home court', ball: 'Ball', logo: 'Logo' }[k]}</small></span></button>`).join('')}</div><p>Jersey, court, ball and logo go into NBA 2K23 the next time you press Play this game. You are always the home team. Triple Threat uses the game's own.</p></div></div>
  <div class="row tabs mt" role="tablist">${LT.map(([k, t]) => `<button role="tab" aria-selected="${lkTab === k}" data-a="lkt" data-k="${k}">${t} <span class="dim">${Looks.count(k)} / ${lkRows[k]().length}</span></button>`).join('')}</div>
  <div class="row"><input id="lkq" placeholder="Search team, city or year" aria-label="Search" value="${esc(lkQ)}"><select id="lkf" aria-label="Group"><option value="">Everything</option>${LGR[lkTab].map((g, i) => `<option value="${i}" ${lkG[lkTab] === i ? 'selected' : ''}>${g}</option>`).join('')}</select><label class="row" style="gap:7px"><input type="checkbox" id="lkm" ${lkMine ? 'checked' : ''}> Only mine</label><span class="dim" id="lkn"></span>${lkTab === 'ball' ? '<button data-a="go" data-k="balls">Prize balls</button>' : ''}<button data-a="lkown" ${own[lkTab] ? 'disabled' : ''}>${esc(reset[lkTab])}</button></div>${lkTab === 'arena' ? '<p>MyTEAM courts come from modes other than five-on-five. If the game does not load one, go back to an NBA court.</p>' : ''}<div id="lkg" class="lkg"></div>`;
};
Object.assign(After, {
  look: () => { $('#lkq').oninput = e => { lkQ = e.target.value; lkGrid(); }; $('#lkf').onchange = e => { lkG[lkTab] = e.target.value === '' ? '' : +e.target.value; lkQ = ''; $('#lkq').value = ''; lkGrid(); }; $('#lkm').onchange = e => { lkMine = e.target.checked; lkGrid(); }; lkGrid(); },
  coach: () => [['cs', 's'], ['cg', 'g'], ['co', 'o']].forEach(([i, k]) => { $('#' + i).onchange = e => { CF[k] = e.target.value; softGo('coach'); $('#' + i).focus(); }; })
});
Object.assign(A, {
  lkt: e => { lkTab = e.dataset.k; lkQ = ''; softGo('look'); }, lkset: e => { const k = e.dataset.k || lkTab, id = e.dataset.id; if (!Looks.has(k, id)) return Looks && A.lkopen(e); if (k === 'ball') Pb.wear(id); else look()[k] = id; save(); $('#modal').hidden = true; softGo('look'); if (k === 'logo') hud(); toast(`${LNAME[k](id)} selected.`); }, lkown: () => { if (lkTab === 'ball') Pb.wear('nba_official'); delete look()[lkTab]; save(); softGo('look'); hud(); }
});
// What patch.js writes for the host team. Nothing chosen: the team keeps its own.
const lookJob = (t, court) => { const L = look(), r = { team: t }; if (UID[L.uni]) r.uni = UID[L.uni][0]; if (court !== undefined) r.arena = court; else if (AID[L.arena]) r.arena = AID[L.arena][0]; return r.uni === undefined && r.arena === undefined ? undefined : r; };
async function useBall(five) {
  const want = lookNow(S.host).ball, paint = BALLDEF.D[want];   // painted balls go onto a ball file of the game
  const {slots} = await api('ball?mode=' + (five ? 'five' : 'regular'));
  if (!slots) throw new Error('Restart MyTEAM Revival to update the ball selector.');
  if (want === 'nba_official') {
    await api('noball', {});
    return;
  }
  if (slots.some(s => !s.cur)) throw new Error('A different mod changed a game ball. The files were left alone.');
  const pending = slots.filter(s => s.cur !== want || !s.ok);
  if (!pending.length) return;
  const src = await api('ballsrc?name=' + (paint ? paint.m === 'gem' ? 'gemball_default' : 'default' : want), undefined, true);
  // Finish all size conversions before touching the archive.
  const worker = new Worker('ball-worker.js');
  try {
    await new Promise((resolve, reject) => {
      const status = $('#modal [role=dialog] p');
      let done = 0;
      const progress = () => {
        if (status) status.textContent = 'Preparing ' + LNAME.ball(want) + ' · ' + done + ' of ' + pending.length + ' variants ready';
      };
      progress();
      worker.onerror = () => reject(new Error('Ball preparation failed. Restart MyTEAM Revival and try again.'));
      worker.onmessage = ({data}) => {
        if (data.error) return reject(new Error(data.error));
        pending[done++].bytes = data.bytes;
        progress();
        if (done === pending.length) resolve();
      };
      worker.postMessage({ src, want, paint: !!paint, slots: pending }, [src.buffer]);
    });
  } finally { worker.terminate(); }
  for (const slot of pending) {
    const written = await api('ball?name=' + want + '&target=' + slot.key, slot.bytes);
    if (written.cur !== want || !written.ok) throw new Error('Ball verification failed for ' + slot.key);
  }
}
