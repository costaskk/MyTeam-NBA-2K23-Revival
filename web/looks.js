'use strict';
// Jerseys, home courts, balls and logos as cards of a level: they come out of packs, one of each at most, and only
// owned ones can be worn. Pictures: app/look. NBA 2K23 keeps no level for them in its files, so the level follows the
// group a look belongs to (practice kits are common, MyTEAM and All-Star looks are rare) and is the same for everyone.
const Looks = (() => {
  const KIND = { uni: ['Jersey', 'jersey', 'Jerseys'], arena: ['Home court', 'court', 'Home courts'], ball: ['Ball', 'ball', 'Balls'], logo: ['Logo', 'logo', 'Logos'] };
  const LV = {   // group: levels it can have, most common first
    uni: [['gold', 'emerald'], ['sapphire', 'ruby'], ['ruby', 'amethyst', 'diamond'], ['amethyst', 'diamond', 'pink'], ['emerald', 'sapphire'], ['bronze', 'silver']],
    arena: [['gold', 'emerald'], ['sapphire', 'ruby'], ['diamond'], ['pink', 'opal'], ['sapphire', 'emerald'], ['gold'], ['silver', 'gold']],
    ball: [['silver', 'gold'], ['sapphire', 'ruby', 'amethyst'], ['amethyst', 'diamond', 'pink'], ['gold', 'emerald']],
    logo: [['gold', 'emerald'], ['sapphire', 'ruby'], ['silver', 'gold']]
  };
  const ODDS = { bronze: 22, silver: 22, gold: 20, emerald: 14, sapphire: 10, ruby: 6, amethyst: 3.4, diamond: 1.7, pink: .65, opal: .25 }, SHARE = { uni: 50, arena: 18, ball: 16, logo: 16 };
  const SELL = { bronze: 60, silver: 100, gold: 160, emerald: 280, sapphire: 500, ruby: 900, amethyst: 1800, diamond: 3600, pink: 7500, opal: 13000 };
  const hash = s => { let h = 7; for (const c of s) h = Math.imul(h, 31) + c.charCodeAt(0) >>> 0; return h; };
  const group = (k, id) => k === 'uni' ? UID[id][4] : k === 'arena' ? AID[id][4] : k === 'ball' ? BID[id][2] : LID[id][2], known = (k, id) => !!({ uni: UID, arena: AID, ball: BID, logo: LID }[k] || {})[id];
  const GEMB = { emerald: 'emerald', sapphire: 'sapphire', ruby: 'ruby', amethyst: 'amethyst', pinkdiamond: 'pink', diamond: 'diamond', galaxyopal: 'opal', darkmatter: 'opal', gold: 'gold', silver: 'silver', bronze: 'bronze' };
  function level(k, id) { if (k === 'ball' && BID[id]?.[3]) return BID[id][3]; if (k === 'ball' && id.startsWith('gemball_')) { const g = Object.keys(GEMB).find(x => id.replace(/_/g, '').endsWith(x)); if (g) return GEMB[g]; } const L = LV[k][group(k, id)] || ['gold'], h = hash(id) % 100; return L.length === 1 ? L[0] : L.length === 2 ? L[h < 66 ? 0 : 1] : L[h < 55 ? 0 : h < 86 ? 1 : 2]; }
  const item = (k, id) => { if (!known(k, id)) return null; const g = level(k, id), [a, b] = k === 'uni' ? [UID[id][2], UID[id][3]] : k === 'arena' ? [AID[id][2], AID[id][3]] : k === 'ball' ? [BID[id][1], LGR.ball[BID[id][2]]] : [LID[id][1], LGR.logo[LID[id][2]]]; return { item: true, look: k, key: k + ':' + id, id, type: KIND[k][1], g, o: 0, n: a, desc: b || LGR[k][group(k, id)] }; };
  const ids = { uni: () => UNI.map(u => u[1]), arena: () => ARENA.map(a => a[1]), ball: () => BALLS.map(b => b[0]), logo: () => LOGOS.map(l => l[0]) };
  let P; const pool = () => P || (P = Object.fromEntries(Object.keys(KIND).map(k => { const o = {}; ids[k]().filter(id => k !== 'ball' || !Pb.LOCK.has(id)).forEach(id => (o[level(k, id)] ||= []).push(id)); return [k, o]; })));
  // What a team always has: its own jerseys, court and the official ball. Looks picked before they became cards stay.
  const state = () => { if (!S.looks || !S.looks.own) { const o = { uni: {}, arena: {}, ball: {}, logo: {} }; for (const k in KIND) { const v = (S.look || {})[k]; if (known(k, v)) o[k][v] = 1; } S.looks = { own: o, dup: [] }; } S.looks.dup ||= []; for (const k in KIND) S.looks.own[k] ||= {}; return S.looks; };
  const base = (k, id) => k === 'uni' ? id.startsWith('u' + HOMES[S.host].slice(1)) && UID[id]?.[4] === 0 && /_current_(home|away)$/.test(id) : k === 'arena' ? id === HOMES[S.host] : k === 'ball' ? id === 'nba_official' : false;
  const has = (k, id) => base(k, id) || !!state().own[k][id], count = k => ids[k]().filter(id => has(k, id)).length, worth = c => SELL[c.g] || 100, cost = c => worth(c) * 12;
  const collect = c => { if (has(c.look, c.id)) state().dup.push(c.key); else state().own[c.look][c.id] = 1; };
  const pickW = o => { let t = Object.values(o).reduce((a, b) => a + b, 0) * Math.random(); for (const [k, w] of Object.entries(o)) if ((t -= w) <= 0) return k; return Object.keys(o)[0]; };
  function draw(min) { const i = min ? GO.indexOf(min) : 0, k = pickW(Object.fromEntries(Object.entries(SHARE).filter(([k]) => Object.keys(pool()[k]).some(g => GO.indexOf(g) >= i)))), o = pool()[k], g = pickW(Object.fromEntries(Object.keys(o).filter(x => GO.indexOf(x) >= i).map(x => [x, ODDS[x]]))), L = o[g]; return item(k, L[rnd(L.length)]); }
  const five = () => [draw('emerald'), draw(), draw(), draw(), draw()];
  // The card itself: jersey, court floor, ball or logo on the game's own background of that kind, in the level's colour.
  const TEAM = { uni: id => TEAMS.findIndex(t => t === UID[id][2]), arena: id => TEAMS.findIndex(t => (AID[id][3] || '').startsWith(t)) };
  const face = (c, o = {}) => { const t = TEAM[c.look] ? TEAM[c.look](c.id) : -1; return Studio.supply({ cls: `look k-${c.look} ${o.cls || ''}`, style: `--lv:${GEMS[c.g][1]}`, bg: c.type, kind: { uni: 'Jersey', arena: 'Court floor', ball: 'Ball', logo: 'Logo' }[c.look], name: c.n, foot: `${GEMS[c.g][0]} · ${c.desc}`, art: `<img class="lkp" loading="lazy" src="${LIMG[c.look](c.id)}" alt="">`, right: t >= 0 && t < 30 ? `<img class="tlogo" alt="" src="art/logo${t}.png">` : '' }); };
  function open(e) {
    const c = item(e.dataset.k, e.dataset.id); if (!c) return; const own = has(c.look, c.id), on = lookNow(S.host)[c.look] === c.id, p = cost(c);
    modal(`<div class="lk-d"><div>${face(c, { cls: 'big' })}</div><div><small class="eyebrow">${GEMS[c.g][0]} ${KIND[c.look][0].toLowerCase()}</small><h2>${esc(c.n)}</h2><p>${esc(c.desc)}</p>${own ? `<p class="ok">In your collection.</p><div class="row"><button class="go" data-a="lkset" data-k="${c.look}" data-id="${esc(c.id)}" ${on ? 'disabled' : ''}>${on ? 'In use now' : 'Use it'}</button><button data-a="close">Close</button></div>`
      : c.look === 'ball' && Pb.LOCK.has(c.id) ? `<h3 class="mt">Ways to get it</h3><div class="wayl"><div><b>Ball collections</b><span>${esc(Pb.COL.find(x => x[4].look === c.key)[2])}</span><button class="go" data-a="pbcols">See the goals</button></div></div>`
      : `<h3 class="mt">Ways to get it</h3><div class="wayl"><div><b>Style pack</b><span>Five looks, one of them Emerald or better.</span><button data-a="gearPack" data-k="style" ${S.mt < 1500 ? 'disabled' : ''}>Open for ${fmt(1500)} MT</button></div><div><b>Every pack in the store</b><span>Some of the extra cards in a pack are jerseys, courts, balls and logos.</span><button data-a="go" data-k="packs">Go to packs</button></div>${Pb.ORN.includes(c.id) ? '<div><b>Ornament Basketball Pack</b><span>One team ornament ball to keep in every pack.</span><button data-a="pborns">Team ornaments</button></div>' : ''}<div><b>Team store</b><span>Buy exactly this one.</span><button class="go" data-a="lkbuy" data-k="${c.look}" data-id="${esc(c.id)}" ${S.mt < p ? 'disabled' : ''}>Buy for ${fmt(p)} MT</button></div></div>`}</div></div>`);
  }
  Object.assign(A, {
    lkopen: open,
    lkbuy: e => { const c = item(e.dataset.k, e.dataset.id), p = c && cost(c); if (!c || has(c.look, c.id) || S.mt < p || Pb.LOCK.has(c.id)) return; CourtUI.review('Buy this ' + KIND[c.look][0].toLowerCase() + '?', `${c.n} · ${c.desc}`, -p, 'Buy now', () => { if (has(c.look, c.id) || S.mt < p) return; S.mt -= p; collect(c); save(); hud(); A.close(); softGo(view); toast(`${c.n} is in your collection.`); }); }
  });
  return { KIND, item, has, level, count, worth, collect, draw, five, face, state, total: k => ids[k]().length };
})();
