'use strict';
// The owner's own team: name, city, abbreviation and logo, in this app and in NBA 2K23.
const Team = (() => {
  const fit = (s, n) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 .&'-]/g, '').replace(/\s+/g, ' ').trim().slice(0, n).trim();
  const short = s => { const w = fit(s, 40).toUpperCase().replace(/[^A-Z0-9 ]/g, '').split(' ').filter(Boolean); return (w.length > 2 ? w.map(x => x[0]).join('') : w.length === 2 ? w[0][0] + w[1].slice(0, 2) : (w[0] || 'MYT')).slice(0, 3); };
  const guess = () => { const w = fit(S.name, 22) || 'MyTEAM', i = w.lastIndexOf(' '); return { city: i < 0 ? '' : w.slice(0, i), name: w.slice(i + 1), abbr: short(w) }; };
  const get = () => { const t = S.team && S.team.name ? S.team : Object.assign(S.team || (S.team = {}), guess()); return t; };
  const full = (t = get()) => (t.city ? t.city + ' ' : '') + t.name;
  const REAL = ['Philadelphia 76ers', 'Milwaukee Bucks', 'Chicago Bulls', 'Cleveland Cavaliers', 'Boston Celtics', 'Los Angeles Clippers', 'Memphis Grizzlies', 'Atlanta Hawks', 'Miami Heat', 'Charlotte Hornets', 'Utah Jazz', 'Sacramento Kings', 'New York Knicks', 'Los Angeles Lakers', 'Orlando Magic', 'Dallas Mavericks', 'Brooklyn Nets', 'Denver Nuggets', 'Indiana Pacers', 'New Orleans Pelicans', 'Detroit Pistons', 'Toronto Raptors', 'Houston Rockets', 'San Antonio Spurs', 'Phoenix Suns', 'Oklahoma City Thunder', 'Minnesota Timberwolves', 'Portland Trail Blazers', 'Golden State Warriors', 'Washington Wizards'];
  const plain = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
  // The game shows city and name in one line of 22 letters, and the reader finds the team by that line.
  function check(t) {
    if (t.name.length < 2) return 'Give your team a name of at least two letters.';
    if (full(t).length > 22) return 'City and name together have room for 22 letters in NBA 2K23.';
    if (!/^[A-Z0-9]{2,4}$/.test(t.abbr)) return 'The abbreviation needs two to four letters or numbers.';
    if (plain(full(t)).length < 3) return 'City and name together need at least three letters.';
    const i = REAL.findIndex(r => plain(r) === plain(full(t))); if (i >= 0 && i !== S.host) return `The ${REAL[i]} already play in NBA 2K23. Pick another name so both teams can be told apart.`; return '';
  }
  const PLAIN = 'c00000001';   // the MyTEAM mark, for owners without a logo of their own
  const own = () => S.team?.png ? S.team : null, isOwn = () => look().logo === 'own' && !!own();
  // What patch.js writes for the team in the host's place.
  const job = host => { const t = get(), l = look().logo; return { team: host, name: t.name, city: t.city, abbr: t.abbr, logo: LID[l] ? l : 'logo004cle1971' }; };
  const bytes = u => Uint8Array.from(atob(u.split(',')[1]), c => c.charCodeAt(0));
  // Puts the own logo into the game's spare logo file. Nothing to do when it is there already.
  async function useLogo(say) {
    if (LID[look().logo]) return; const id = isOwn() ? S.team.id : PLAIN, now = await api('logo'); if (!now.cur) throw new Error('A different mod changed the spare logo file. It was left alone.'); if (now.cur === id && now.ok) return;
    if (say) say('Drawing your logo for the game.'); const src = await api('logosrc', undefined, true), w = new Worker('logo-worker.js');
    try { const png = isOwn() ? new Blob([bytes(S.team.png)], { type: 'image/png' }) : await fetch('art/myteam.png').then(r => r.blob()), r = await new Promise((ok, no) => { w.onerror = () => no(new Error('Your logo could not be prepared.')); w.onmessage = ({ data }) => data.error ? no(new Error(data.error)) : ok(data); w.postMessage({ src: src.buffer, png, len: now.len, size: now.size }); }); const x = await api('logo?name=' + id, r.bytes); if (x.cur !== id || !x.ok) throw new Error('Your logo could not be checked after writing.'); } finally { w.terminate(); }
  }

  // ---------- drawing a logo ----------
  const SHAPE = {
    shield: 'M256 26 L446 84 V262 C446 372 366 448 256 490 C146 448 66 372 66 262 V84 Z', circle: 'M256 28 A228 228 0 1 0 256.1 28 Z', hex: 'M256 22 L458 139 V373 L256 490 L54 373 V139 Z', diamond: 'M256 14 L498 256 L256 498 L14 256 Z',
    crest: 'M76 60 H436 V300 C436 330 420 352 392 370 L256 484 L120 370 C92 352 76 330 76 300 Z', star: 'M256 16 L319 178 L494 188 L358 298 L403 468 L256 372 L109 468 L154 298 L18 188 L193 178 Z', wing: 'M20 120 L200 92 L256 34 L312 92 L492 120 L420 214 L436 330 L256 478 L76 330 L92 214 Z', round: 'M96 60 H416 Q452 60 452 96 V416 Q452 452 416 452 H96 Q60 452 60 416 V96 Q60 60 96 60 Z'
  }, SNAME = { shield: 'Shield', circle: 'Circle', hex: 'Hexagon', diamond: 'Diamond', crest: 'Crest', star: 'Star', wing: 'Wings', round: 'Square' };
  const SYM = {
    none: ['No symbol', ''], ball: ['Basketball', 'M50 2A48 48 0 1 0 50.1 2ZM50 2V98M2 50H98M15 16Q42 50 15 84M85 16Q58 50 85 84'], crown: ['Crown', 'M6 82V26L30 50L50 14L70 50L94 26V82Z'], bolt: ['Bolt', 'M60 2L16 56H44L36 98L84 38H54Z'],
    flame: ['Flame', 'M52 2C60 26 86 38 84 66C82 88 66 98 50 98C32 98 16 86 16 64C16 48 28 40 32 26C40 34 42 40 42 48C52 38 54 20 52 2Z'], star: ['Star', 'M50 3L62 37L98 38L69 60L79 95L50 74L21 95L31 60L2 38L38 37Z'], peak: ['Mountain', 'M2 90L36 22L52 50L62 36L98 90Z'], wave: ['Wave', 'M2 68C18 68 22 26 52 22C78 20 90 38 88 54C78 42 62 44 60 56C58 72 78 74 98 72V92H2Z'], gem: ['Gem', 'M24 12H76L98 40L50 94L2 40Z'], horn: ['Horns', 'M6 10C2 44 20 60 36 62L42 92H58L64 62C80 60 98 44 94 10C88 30 76 38 62 38H38C24 38 12 30 6 10Z']
  };
  const base = () => ({ shape: 'shield', sym: 'ball', a: '#5b2fd6', b: '#0e0b1c', c: '#f1eefc', text: get().abbr, ribbon: '' });
  function svg(d) {
    const line = d.sym === 'ball', t = esc((d.text || '').slice(0, 4)), y = d.sym === 'none' ? 292 : 360, size = t.length > 3 ? 116 : t.length > 2 ? 138 : 168;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><path d="${SHAPE[d.shape]}" fill="${d.c}"/><g transform="translate(256 256) scale(.93) translate(-256 -256)"><path d="${SHAPE[d.shape]}" fill="${d.b}"/></g><g transform="translate(256 256) scale(.86) translate(-256 -256)"><path d="${SHAPE[d.shape]}" fill="${d.a}"/><path d="${SHAPE[d.shape]}" fill="#fff" opacity=".12" style="clip-path:inset(0 50% 0 0)"/></g>${d.sym === 'none' ? '' : `<g transform="translate(${t ? 176 : 146} ${t ? 104 : 146}) scale(${t ? 1.6 : 2.2})"><path d="${SYM[d.sym][1]}" fill="${line ? 'none' : d.c}" stroke="${line ? d.c : d.b}" stroke-width="${line ? 6 : 2}" stroke-linejoin="round"/></g>`}${t ? `<text x="256" y="${y + (d.sym === 'none' ? size * .1 : 0)}" text-anchor="middle" font-family="Bahnschrift,Oswald,Impact,Arial Narrow,sans-serif" font-weight="800" font-size="${d.sym === 'none' ? size * 1.5 : size}" fill="${d.c}" stroke="${d.b}" stroke-width="14" paint-order="stroke" stroke-linejoin="round">${t}</text>` : ''}${d.ribbon ? `<path d="M22 398H490L462 432L490 466H22L50 432Z" fill="${d.b}" stroke="${d.c}" stroke-width="7"/><text x="256" y="448" text-anchor="middle" font-family="Bahnschrift,Oswald,Arial Narrow,sans-serif" font-weight="700" font-size="${Math.min(46, 620 / d.ribbon.length)}" fill="${d.c}">${esc(d.ribbon)}</text>` : ''}</svg>`;
  }
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('That file is not a picture.')); i.src = src; });
  // A plain background around an uploaded logo becomes see-through, starting from the corners.
  function clear(x, n) {
    const p = x.getImageData(0, 0, n, n), d = p.data, at = (i, j) => (j * n + i) * 4, c = at(0, 0), ref = [d[c], d[c + 1], d[c + 2]], same = q => d[q + 3] < 20 || Math.abs(d[q] - ref[0]) + Math.abs(d[q + 1] - ref[1]) + Math.abs(d[q + 2] - ref[2]) < 54, L = [], seen = new Uint8Array(n * n);
    for (let i = 0; i < n; i++) L.push(i, (n - 1) * n + i, i * n, i * n + n - 1);
    while (L.length) { const k = L.pop(); if (seen[k]) continue; seen[k] = 1; if (!same(k * 4)) continue; d[k * 4 + 3] = 0; const a = k % n, b = (k / n) | 0; if (a) L.push(k - 1); if (a < n - 1) L.push(k + 1); if (b) L.push(k - n); if (b < n - 1) L.push(k + n); } x.putImageData(p, 0, 0);
  }
  async function keep(img, cut, design) {
    let n = 512, u; for (; n >= 192; n -= 64) { const v = document.createElement('canvas'); v.width = v.height = n; const x = v.getContext('2d', { willReadFrequently: true }), k = Math.min(n / img.width, n / img.height); x.imageSmoothingQuality = 'high'; x.drawImage(img, (n - img.width * k) / 2, (n - img.height * k) / 2, img.width * k, img.height * k); if (cut) clear(x, n); u = v.toDataURL('image/png'); if (u.length < 260000) break; }
    let h = 5381; for (let i = 0; i < u.length; i++) h = (h * 33 ^ u.charCodeAt(i)) >>> 0; Object.assign(get(), { png: u, id: 'c' + h.toString(16).padStart(8, '0'), design: design || null }); look().logo = 'own'; save(); hud();
  }

  // ---------- the page ----------
  let D = null;
  V.team = () => {
    const t = get(), l = look().logo; return `${LP()}<div class="tm"><section class="tm-card"><img class="tm-logo" src="${crest()}" alt="Team logo"><div><small>${esc(t.city || 'MyTEAM')}</small><h1>${esc(t.name)}</h1><div class="tm-bug"><span><img src="${crest()}" alt=""><b>${esc(t.abbr)}</b><i>87</i></span><span><img src="art/logo4.png" alt=""><b>BOS</b><i>84</i></span></div><p>Your name, abbreviation and logo take the place of the ${TEAMS[S.host]} the next time you press Play this game. The game's menus and scoreboard use them.</p></div></section>
    <form class="box" id="tmf"><h2>Name</h2><div class="tm-f"><label>City or first line<input name="city" maxlength="17" value="${esc(t.city)}" placeholder="Optional"></label><label>Team name<input name="name" maxlength="22" value="${esc(t.name)}" required></label><label>Abbreviation<input name="abbr" maxlength="4" value="${esc(t.abbr)}" required></label><button class="go">Save name</button></div><p id="tme" class="dim">Up to 22 letters for city and name together.</p></form>
    <section class="box"><div class="row sp"><h2>Logo</h2><span class="row"><button class="go" data-a="logomake">${own()?.design ? 'Edit my logo' : 'Create a logo'}</button><button data-a="logofile">Use a picture</button></span></div><input type="file" id="tmp" accept="image/*" hidden>
    <div class="tm-own">${own() ? `<button class="lk logo" data-a="logoown" aria-pressed="${l === 'own'}"><img src="${S.team.png}" alt=""><b>My own logo</b></button>` : ''}<button class="lk logo" data-a="logonone" aria-pressed="${!l}"><img src="art/myteam.png" alt=""><b>MyTEAM</b></button></div>
    <p>Logo cards from your collection are under <button class="lnk" data-a="lkgo" data-k="logo">Jersey, court and ball</button>.</p></section></div>`;
  };
  After.team = () => {
    const f = $('#tmf'); f.onsubmit = e => { e.preventDefault(); const t = { city: fit(f.city.value, 17), name: fit(f.name.value, 22), abbr: f.abbr.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) }, bad = check(t); if (bad) { $('#tme').textContent = bad; $('#tme').className = 'bad'; return; } Object.assign(get(), t); S.name = full(t); save(); hud(); go('team'); toast('Team name saved. It is in NBA 2K23 from the next game on.'); };
    $('#tmp').onchange = async e => { const file = e.target.files[0]; if (!file) return; try { const u = URL.createObjectURL(file), img = await load(u); await keep(img, true); URL.revokeObjectURL(u); go('team'); toast('Logo saved. A plain background was removed.'); } catch (x) { toast(x.message, 1); } };
  };
  const swatch = (k, v, n) => `<label>${n}<input type="color" data-c="${k}" value="${v}"></label>`;
  function maker() {
    modal(`<div class="row sp"><h2>Create a logo</h2><span class="row"><button data-a="close">Cancel</button><button class="go" data-a="logosave">Use this logo</button></span></div><div class="mk"><div class="mk-pic" id="mkp">${svg(D)}</div><div><h3>Shape</h3><div class="mk-r">${Object.keys(SHAPE).map(k => `<button data-a="logoset" data-f="shape" data-k="${k}" aria-pressed="${D.shape === k}" title="${SNAME[k]}"><svg viewBox="0 0 512 512"><path d="${SHAPE[k]}" fill="currentColor"/></svg></button>`).join('')}</div>
    <h3>Symbol</h3><div class="mk-r">${Object.keys(SYM).map(k => `<button data-a="logoset" data-f="sym" data-k="${k}" aria-pressed="${D.sym === k}" title="${SYM[k][0]}">${k === 'none' ? 'None' : `<svg viewBox="0 0 100 100"><path d="${SYM[k][1]}" fill="${k === 'ball' ? 'none' : 'currentColor'}" stroke="currentColor" stroke-width="${k === 'ball' ? 6 : 0}"/></svg>`}</button>`).join('')}</div>
    <h3>Colours</h3><div class="mk-c">${swatch('a', D.a, 'Main')}${swatch('b', D.b, 'Dark')}${swatch('c', D.c, 'Light')}</div><h3>Text</h3><div class="mk-c"><label>Letters<input data-t="text" maxlength="4" value="${esc(D.text)}"></label><label>Ribbon<input data-t="ribbon" maxlength="18" value="${esc(D.ribbon)}" placeholder="Optional"></label></div></div></div>`);
    const paint = () => { $('#mkp').innerHTML = svg(D); }; document.querySelectorAll('#modal [data-c]').forEach(i => i.oninput = () => { D[i.dataset.c] = i.value; paint(); }); document.querySelectorAll('#modal [data-t]').forEach(i => i.oninput = () => { D[i.dataset.t] = i.value.toUpperCase().replace(/[^A-Z0-9 .&'-]/g, ''); paint(); });
  }
  Object.assign(A, {
    logomake: () => { D = Object.assign(base(), own()?.design || {}); maker(); }, logoset: e => { D[e.dataset.f] = e.dataset.k; maker(); }, logofile: () => $('#tmp').click(), lkgo: e => { lkTab = e.dataset.k; go('look'); },
    logosave: async () => { try { await keep(await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(D))), false, { ...D }); A.close(); go('team'); toast('Your logo is ready.'); } catch (x) { toast(x.message, 1); } },
    logoown: () => { look().logo = 'own'; save(); hud(); go('team'); }, logonone: () => { delete look().logo; save(); hud(); go('team'); }
  });
  return { get, full, check, job, useLogo, isOwn, short, fit, svg };
})();
