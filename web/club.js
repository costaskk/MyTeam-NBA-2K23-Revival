'use strict';
// The club profile: one page with everything a team has reached. The Windows app and the web companion (web/) show the same page.
// It only reads the save. Signing in, syncing and the account itself are in cloud.js.
const Club = (() => {
  const TIERS2 = [['Bronze', 'bronze', 4, '#f09a52'], ['Silver', 'silver', 9, '#d2d7e1'], ['Gold', 'gold', 14, '#ffd26f'], ['Emerald', 'emerald', 19, '#71e6aa'], ['Sapphire', 'sapphire', 24, '#7db9ff'], ['Ruby', 'ruby', 29, '#ff7388'], ['Amethyst', 'amethyst', 39, '#c78aff'], ['Diamond', 'diamond', 49, '#b6dfff'], ['Elite Diamond', 'elite_diamond', Infinity, '#e3f1ff']];
  const level = () => Math.floor((Number(S?.xp) || 0) / 1000) + 1, tier = (l = level()) => { const [name, slug, max, col] = TIERS2.find(x => l <= x[2]); return { name, slug, max, col, img: `art/gem_${slug}.png` }; };
  const five = () => (S.line || []).slice(0, 5).map(i => BY[i]).filter(Boolean), div = c => c.replace('<button', '<div').replace(/<\/button>$/, '</div>');
  const pc = (a, b) => b ? Math.min(100, a / b * 100) : 0, bar = (v, col = '') => `<span class="bar"><i style="width:${v}%;${col ? `background:${col}` : ''}"></i></span>`, num = (n, t, x = '') => `<li><b>${n}</b><span>${t}</span>${x}</li>`;
  const court = () => LIMG.arena(lookNow(S.host).arena);

  // The banner: home court, own logo, level and the starting five.
  function hero(o = {}) {
    const l = level(), t = tier(l), F = five(), g = S.w + S.l, name = Team.full(), acc = window.MTCloud?.who?.();
    return `<section class="cb-hero" style="--tier:${t.col};--court:url(${court()})"><div class="cb-id"><img class="cb-crest" src="${crest()}" alt="Team logo"><div>
      <span class="cb-tier"><img src="${t.img}" alt="">${t.name} · Level ${fmt(l)}</span><h1>${esc(name)}</h1>
      <p>${acc ? `<b>${esc(acc)}</b>` : 'On this device'}<i>${esc(Team.get().abbr)}</i></p>
      <div class="cb-xp">${bar(S.xp % 1000 / 10)}<small>${fmt(1000 - S.xp % 1000)} XP to level ${fmt(l + 1)}</small></div></div></div>
      ${F.length ? `<div class="cb-fan">${F.map(c => card(c, { a: 'view' })).join('')}</div>` : ''}
      <ul class="cb-num">${num(`${S.w}-${S.l}`, 'Record')}${num(`${g ? Math.round(S.w / g * 100) : 0}%`, 'Won')}${num(F.length === 5 ? lineOvr(lineC()) : '–', 'Overall')}${num(fmt(owned().length), 'Cards')}${num(fmt(S.mt), 'MT')}${num(fmt(S.tok), 'Tokens')}</ul>${o.foot || ''}</section>`;
  }

  // ---------- Team ----------
  function leaders() {
    const L = Object.entries(S.cs || {}).filter(([i, s]) => BY[i] && s.g).map(([i, s]) => ({ c: BY[i], s })); if (!L.length) return '';
    const best = [['pts', 'Points'], ['reb', 'Rebounds'], ['ast', 'Assists']].map(([k, n]) => { const x = L.slice().sort((a, b) => b.s[k] / b.s.g - a.s[k] / a.s.g)[0]; return `<button class="cb-lead" data-a="view" data-id="${esc(x.c.id)}">${div(card(x.c, { sm: 1, a: 'nop' }))}<span><small>${n}</small><b>${(x.s[k] / x.s.g).toFixed(1)}</b><em>${esc(x.c.n)}</em></span></button>`; });
    return `<section class="cb-box"><h2>Team leaders</h2><div class="cb-leads">${best.join('')}</div></section>`;
  }
  function team() {
    const n = lookNow(S.host), co = headCoach(), F = five(), B = (S.line || []).slice(5, 13).map(i => BY[i]).filter(Boolean);
    return `<div class="cb-2"><section class="cb-box cb-court"><div class="row sp"><h2>Starting five</h2><button data-a="go" data-k="lineup">Full lineup</button></div>${F.length ? `<div class="cb-five">${F.map(c => card(c)).join('')}</div>` : '<p>No lineup yet.</p>'}${B.length ? `<h3>Bench</h3><div class="cb-bench">${B.map(c => card(c, { sm: 1 })).join('')}</div>` : ''}</section>
      <div class="stack"><section class="cb-box cb-style"><h2>Team style</h2>${stage(n)}${lookLine(S.host)}${co ? `<p class="cb-coach">Coached by <b>${esc(co.n)}</b></p>` : ''}</section>${leaders()}</div></div>`;
  }

  // ---------- Cards ----------
  function cards() {
    const L = owned().sort(better), G = GO.slice(2).reverse(), top = L.slice(0, 8), n = L.length, st = sets(), done = st.filter(x => have(x) === x.c.length).length, lk = Object.keys(Looks.KIND), shoes = Object.entries(S.gear?.stock || {}).reduce((a, [k, v]) => a + (k.startsWith('shoe:') ? +v || 0 : 0), 0) + (S.gear?.made || []).length + Object.keys(S.gear?.worn || {}).length;
    return `<div class="cb-2"><section class="cb-box"><div class="row sp"><h2>Best cards</h2><button data-a="go" data-k="sets">Collection</button></div>${top.length ? `<div class="cb-show">${top.map(c => card(c)).join('')}</div>` : '<p>No cards yet.</p>'}</section>
      <div class="stack"><section class="cb-box"><div class="cb-ring"><div class="ring" style="--p:${pc(n, ALL.length)}"><b>${Math.floor(pc(n, ALL.length))}%</b></div><div><h2>${fmt(n)} of ${fmt(ALL.length)}</h2><p>${done} of ${st.length} sets complete, ${fmt(Object.keys(S.locked || {}).length)} cards locked in.</p></div></div>
      <ul class="cb-gems">${G.map(g => { const a = L.filter(c => c.g === g).length, b = poolAll(g); return b ? `<li style="--c:${GEMS[g][1]}"><b>${GEMS[g][0]}</b>${bar(pc(a, b), GEMS[g][1])}<span>${fmt(a)} / ${fmt(b)}</span></li>` : ''; }).join('')}</ul></section>
      <section class="cb-box"><h2>Team items</h2><ul class="cb-gems">${lk.map(k => `<li><b>${Looks.KIND[k][2]}</b>${bar(pc(Looks.count(k), Looks.total(k)))}<span>${fmt(Looks.count(k))} / ${fmt(Looks.total(k))}</span></li>`).join('')}${shoes ? `<li><b>Shoes</b><i></i><span>${fmt(shoes)}</span></li>` : ''}</ul></section></div></div>`;
  }
  const pool = {}, poolAll = g => { if (!Object.keys(pool).length) ALL.forEach(c => { pool[c.g] = (pool[c.g] || 0) + 1; }); return pool[g] || 0; };

  // ---------- Honours ----------
  function honours() {
    const u = unlS(), ut = UT[unlT()], T = Dom.DIV, conf = Dom.CONF, bosses = BOSS.map((_, i) => i).filter(i => (S.boss || {})[i]);
    const mode = (k, bg, h, a, b, p) => `<li class="m-${k}" style="--bg:url(look/fx/${bg}.webp)"><img src="look/fx/m_${k}.webp" alt="${h}"><b>${a}</b><small>${b}</small>${bar(p)}</li>`;
    return `<ul class="cb-modes">${mode('triplethreat', 'mural_b', 'Triple Threat', `${fmt(ttW())} won`, `${TTD[ttTier()][0]} difficulty`, pc(ttTier() + 1, TTD.length))}${mode('clutchtime', 'mural_e', 'Clutch Time', `${S.ct?.w || 0}-${S.ct?.l || 0}`, `${S.ct?.run || 0} of 10 wins in this run`, pc(S.ct?.run || 0, 10))}${mode('domination', 'mural_a', 'Domination', `${domStars()} stars`, `of ${TEAMS.length * 9}`, pc(domStars(), TEAMS.length * 9))}${mode('unlimited', 'mural_f', 'Unlimited', `${ut[0]} tier`, `${fmt(u.p)} Season Points`, pc(unlT() + 1, UT.length))}${mode('limited', 'mural_c', 'Limited', `${S.rings?.n || 0} of 6 rings`, 'This season', pc(S.rings?.n || 0, 6))}</ul>
    <div class="cb-2 even"><section class="cb-box"><div class="row sp"><h2>Domination</h2><span class="dim">${[0, 1, 2].map(k => `${['’23 NBA', 'All-Time', 'Franchise Best'][k]} ${domWon(k)}/30`).join(' · ')}</span></div><div class="cb-dom">${conf.map(([n], c) => `<div><h3>${esc(n)}</h3>${T.filter(d => d[1] === c).map(([d, , L]) => `<div class="cb-div ${Dom.beat(0, L) === 5 ? 'clear' : ''}"><span>${d}</span>${L.map(t => `<i class="${S.dom[t] ? 'on' : ''}" title="${esc(TEAMS[t])}, ${S.dom[t] || 0} of 3 stars"><img alt="${esc(TEAMS[t])}" src="art/logo${t}.png"><u>${'★'.repeat(S.dom[t] || 0)}</u></i>`).join('')}</div>`).join('')}</div>`).join('')}</div></section>
    <section class="cb-box"><h2>Trophies</h2><div class="cb-cups"><div>${ringRow(S.rings?.n || 0)}<p>Championship rings this season</p></div><div class="cb-boss">${BOSS.map((_, i) => `<span class="${bosses.includes(i) ? 'on' : ''}"><img alt="" src="look/fx/trophy.webp">${esc(bossN(i))}</span>`).join('')}</div>${cupRow() ? `<div class="row">${cupRow()}</div>` : ''}</div></section></div>`;
  }
  const page = (o = {}) => `<div class="cb">${hero(o)}<div data-pane="Team">${team()}</div><div data-pane="Cards">${cards()}</div><div data-pane="Honours">${honours()}</div>${o.more || ''}</div>`;
  V.club = () => page();
  SUB.club = 'set';
  // The settings page opens it from its own banner.
  const oldSet = V.set; V.set = () => oldSet().replace('<ul class="club-n">', '<button class="cb-open" data-a="go" data-k="club">Open club profile</button><ul class="club-n">');
  return { page, hero, level, tier, team, cards, honours };
})();
