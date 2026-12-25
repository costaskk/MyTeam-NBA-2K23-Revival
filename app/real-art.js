'use strict';
// The real logos, wrappers and icons of NBA 2K23's MyTEAM in look/real (where they come from: docs/ART_SOURCES.md).
// A set without a logo of its own there shows the wordmark that is printed on the edge of its cards. Where that is not loaded either, the drawn name stays.
const Real = (() => {
  const D = 'look/real/', key = n => String(n).toLowerCase().replace(/[^a-z0-9]/g, '');
  const L = new Set('glitched fire highlightreel flashforward dreamer transcendent nightmare mainevent alternatereality heroic allstar2023 bracketbusters highres phenoms playoffs radiant ice zen bit16 shadesof supersonic outofposition rush enfuego endgame alltime lunarnewyear season1 season2 season3 season4 season5 season6 season7 season8 crossover promosuper takeover trophycase invincible stellar cosmic eclipse timeless destroyer ferocious unstoppable tistheseason fireworks flightschool interdimensional silencer heatwave next freeagent series2 fireandice'.split(' '));
  const P = new Set('fire flightschool bit16 playoffs rush silencer interdimensional fireandice ice highlightreel heatwave next invincible endgame allstar2023 lunarnewyear'.split(' '));
  // How many cards the picture itself says. Another number is laid over it.
  const SAYS = { playoffs: 1, rush: 1, badges: 10, hofbadge: 1, shoes: 12, shoeboost: 35 }, SAME = { '16bit': 'bit16', promo: 'promosuper', silencers: 'silencer', trophycasereward: 'trophycase', shadesofreward: 'shadesof', outofposition2: 'outofposition' };
  // The file of a set's logo. "Season 3 Select 2", "Vol. 1" and the season's rewards wear the season's logo.
  function name(n, grp = '') {
    if (/Takeover/.test(n)) return 'takeover'; if (/Series 2/.test(n)) return 'series2';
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
    let k = p.gear ? { badge: p.lv > 1 ? 'hofbadge' : 'badges', shoe: 'shoes', boost: 'shoeboost', five: 'shoeboost' }[p.kind] : p.pic || (p.id === 'end' ? 'endgame' : P.has(name(p.n)) && !/Reward/.test(p.n) ? name(p.n) : '');
    return k ? { u: `${D}p_${k}.webp`, k, says: SAYS[k] || 5 } : null;
  }
  const BALL = { gold: 'gold', emerald: 'emerald', sapphire: 'sapphire', ruby: 'ruby', amethyst: 'amethyst', diamond: 'diamond', pink: 'pinkdiamond' }, ball = g => BALL[g] ? `${D}i_ball_${BALL[g]}.webp` : '';
  const EV = { lunar: 'lunarnewyear', allstar: 'allstar2023', bracket: 'bracketbusters', playoffs: 'playoffs', summer: 'heatwave' };
  return { logo, pic, edge, pack, ball, icon: n => `${D}i_${n}.webp`, event: k => EV[k] ? `${D}l_${EV[k]}.webp` : '' };
})();
