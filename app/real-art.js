'use strict';
// The real logos, wrappers and icons of NBA 2K23's MyTEAM in look/real (where they come from: docs/ART_SOURCES.md).
// A set without a logo of its own there shows the wordmark that is printed on the edge of its cards. Where that is not loaded either, the drawn name stays.
const Real = (() => {
  const D = 'look/real/', key = n => String(n).toLowerCase().replace(/[^a-z0-9]/g, '');
  const L = new Set('glitched fire highlightreel flashforward dreamer transcendent nightmare mainevent alternatereality heroic allstar2023 bracketbusters highres phenoms playoffs radiant ice zen bit16 shadesof supersonic outofposition rush enfuego endgame alltime lunarnewyear season1 season2 season3 season4 season5 season6 season7 season8 crossover promosuper takeover trophycase invincible stellar cosmic eclipse timeless destroyer ferocious unstoppable tistheseason fireworks flightschool interdimensional silencer heatwave next freeagent series2 fireandice'.split(' '));
  const P = new Set('fire flightschool bit16 playoffs rush silencer interdimensional fireandice ice highlightreel heatwave next invincible allstar2023 lunarnewyear'.split(' '));
  // How many cards the picture itself says. Another number is laid over it.
  const SAYS = { playoffs: 1, rush: 1, badges: 10, hofbadge: 1, shoes: 12, shoeboost: 35 }, SAME = { '16bit': 'bit16', endgamepack: 'endgame', promo: 'promosuper', silencers: 'silencer', trophycasereward: 'trophycase', shadesofreward: 'shadesof', outofposition2: 'outofposition', pioneersreward: 'pioneers', alltimereward: 'alltime', season6superpack: 'season6', promosuperpack: 'promosuper', playoffssuperpack: 'playoffs' };
  // Whole pictures of every set and event, painted for the app in the colours of 2K's own launch pictures: s_ is the scene, w_ its lettering (tools/set_art.js).
  const SC = new Set('allstar2023 allstarsaturday2023 allstarshowcase alltime alternatereality bit16 bracketbusters collectorrewards cosmic crossover deckthehall destroyer dominationrewards dreamer eclipse eerie elemental encore endgame enfuego ferocious fire fireandice fireworks flashforward flightschool freeagent galacticconqueror galacticconquerorreward generational glitched glorious halloween happyholidays heatwave hero heroic highlightreel highres ice intensity interdimensional invincible limitless lunarnewyear mainevent moments newedition newfrontier newyear newyearsresolution next nightmare openingnight outoforbit outofposition phenoms pioneers pioneersofthegame playoffs promosuper radiant rush season1 season2 season3 season4 season5 season6 season7 season8 series1 series2 shadesof silencer splashzone starter stellar supersonic takeover thanksgiving timeless tistheseason titans transcendent trophycase unstoppable worldshowcase zen'.split(' '));
  // 2K's launch pictures: key, or key:how many.
  const KA = Object.fromEntries('allstar2023 alltime alternatereality:2 alumni bit16 bracketbusters brtake cosmic:2 crossover:2 daily destroyer:2 dreamer:2 eclipse:2 endgame:2 enfuego ferocious:2 fire:2 fireworks:3 flashforward:2 flightschool glitched:3 heroic:2 highlightreel highres ice:2 inserts lunarnewyear mainevent:2 mural nightmare:2 outofposition phenoms playoffs:3 promosuper radiant:2 rush season1 season2 season3 season4 season5 season6 season7 season8 shadesof silencer stellar:2 super6 supersonic takeover timeless:2 tistheseason:2 tmac transcendent:2 trophycase unstoppable:2 zen:2'.split(' ').map(x => (([k, n]) => [k, +n || 1])(x.split(':'))));
  // The file of a set's logo. "Season 3 Select 2", "Vol. 1" and the season's rewards wear the season's logo.
  function name(n, grp = '') {
    if (/Takeover/.test(n)) return 'takeover'; if (/Series 2/.test(n)) return 'series2'; if (/Series 1/.test(n)) return 'series1';
    const s = /^S(\d)( Completion Reward)?$/.exec(n) || /^Season (\d) (Select|Vol|Rewards)/.exec(n) || /^Season (\d)$/.exec(n); if (s) return 'season' + s[1];
    if (/^(Season Rewards|Special Edition)$/.test(n) && /^Season \d$/.test(grp)) return key(grp);
    const k = key(n.replace(/^S\d: /, '')); return SAME[k] || k;
  }
  const logo = (n, grp) => { const k = name(n, grp); return L.has(k) ? `${D}l_${k}.webp` : ''; };
  // A logo on its own blurred background, so that every cut-out fills any tile.
  const pic = (u, alt = '') => `<i class="rb" style="background-image:url(${u})"></i><img class="rl" src="${u}" alt="${esc(alt)}">`;
  const plain = h => h.replace('<button', '<div').replace(/<\/button>$/, '</div>'), best = c => c.find(x => window.cardThumbnails?.[x.id] || DB.art[x.id]);
  // The wordmark on the right edge of a card, turned so that it reads from left to right.
  const edge = c => { const b = best(c); return b ? `<span class="edge" aria-hidden="true">${plain(card(b, { sm: 1, a: 'nop' }))}</span>` : ''; };
  // A pack's own wrapper: {file, cards the picture says}.
  function pack(p) {
    let k = p.gear ? { badge: p.lv > 1 ? 'hofbadge' : 'badges', shoe: 'shoes', boost: 'shoeboost', five: 'shoeboost' }[p.kind] : p.pic || (P.has(name(p.n)) && !/Reward/.test(p.n) ? name(p.n) : '');
    return k ? { u: `${D}p_${k}.webp`, k, says: SAYS[k] || 5 } : null;
  }
  const BALL = { gold: 'gold', emerald: 'emerald', sapphire: 'sapphire', ruby: 'ruby', amethyst: 'amethyst', diamond: 'diamond', pink: 'pinkdiamond' }, ball = g => BALL[g] ? `${D}i_ball_${BALL[g]}.webp` : '';
  const EV = { tip: 'openingnight', night: 'halloween', turkey: 'thanksgiving', xmas: 'happyholidays', ny: 'newyear', orbit: 'outoforbit', lunar: 'lunarnewyear', allstar: 'allstar2023', bracket: 'bracketbusters', playoffs: 'playoffs', summer: 'heatwave' };
  const has = (n, grp) => SC.has(name(n, grp)), scene = (n, grp) => has(n, grp) ? `${D}s_${name(n, grp)}.webp` : '', word = (n, grp) => has(n, grp) ? `${D}w_${name(n, grp)}.webp` : '';
  const full = (n, grp, alt = n) => has(n, grp) ? `<img class="scs" loading="lazy" alt="" src="${scene(n, grp)}"><img class="scw" loading="lazy" src="${word(n, grp)}" alt="${esc(alt)}">` : '';
  // The launch pictures of a set, an event or a season. shot(key) is one of them by its own name.
  const shots = (n, grp) => { const k = n === 'Season 6 Super Pack' ? 'super6' : name(n, grp); return Array.from({ length: KA[k] || 0 }, (_, i) => `${D}k_${k}${i ? '_' + (i + 1) : ''}.webp`); }, shot = k => KA[k] ? `${D}k_${k}.webp` : '';
  const strip = L => L.length ? `<div class="shots n${L.length}">${L.map(u => `<button data-a="shot" data-k="${u}" aria-pressed="false" aria-label="Launch picture, larger or smaller"><img loading="lazy" alt="" src="${u}"></button>`).join('')}</div>` : '';
  return { logo, pic, edge, pack, ball, icon: n => `${D}i_${n}.webp`, full, scene, word, has, shots, shot, strip, event: k => EV[k] || '' };
})();
