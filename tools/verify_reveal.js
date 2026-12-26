// The cutscene of a top card: every hint fits its screen at every window size, and every card names a team.
// Usage: node tools/verify_reveal.js [folder for pictures]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const APP = path.join(__dirname, '../app'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { q.resume(); const u = new URL(q.url, 'http://x'); if (u.pathname.startsWith('/api/')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify(u.pathname === '/api/info' ? { game: 'P:/x', found: true, error: '', patched: false, running: false } : { ok: true, empty: true })); } const f = path.join(APP, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)); if (fs.existsSync(f) && fs.statSync(f).isFile()) { r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); return fs.createReadStream(f).pipe(r); } r.writeHead(404); r.end(); });
const SIZES = [[2560, 1080], [1920, 1080], [1366, 768], [1024, 640], [820, 1000], [640, 480]], out = process.argv[2];
(async () => {
  await new Promise(r => srv.listen(0, r)); const b = await chromium.launch();
  try {
    await Promise.all(SIZES.map(async ([width, height], n) => {
      const p = await b.newPage({ viewport: { width, height } }), errors = []; p.on('pageerror', e => errors.push(e.message)); await p.route(u => u.hostname !== 'localhost', r => r.abort());
      await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction('typeof S!=="undefined"&&S&&typeof Show==="object"');
      if (!n) {
        const r = await p.evaluate(() => ({ none: ALL.filter(c => Take.teamOf(c) < 0).map(c => c.n), kemp: TEAMS[Take.teamOf(BY.K2361851)], wrong: ALL.filter(c => RewardCards[c.id]?.team !== undefined && Take.teamOf(c) !== RewardCards[c.id].team).length, lost: ALL.filter(c => !(c.t < 30) && Take.teamOf(c) >= 0).length }));
        assert.deepEqual(r.none.sort(), ['Dak Prescott', 'Deebo Samuel', 'Jack Harlow', 'Jalen Ramsey', 'Jermaine Cole', 'Lil Durk', 'Lil Wayne', 'Lil Yachty'], 'only the guests of the Crossover cards have no team'); assert.equal(r.kemp, 'Thunder'); assert.equal(r.wrong, 0); assert.equal(r.lost, 0);
      }
      const bad = await p.evaluate(async () => {
        const st = document.createElement('style'); st.textContent = '.clu,.clu *{animation:none!important}'; document.head.append(st);
        const box = document.createElement('div'); box.className = 'cut g-opal'; box.style.cssText = 'position:fixed;inset:0;z-index:99'; document.body.append(box); await document.fonts.ready; const bad = [], seen = new Set();
        const look = async (c, kind, html, k) => {
          const clu = box.querySelector('.clu'); clu.innerHTML = `<div class="${k}">${html}</div>`; await Promise.all([...clu.querySelectorAll('img')].map(i => i.decode().catch(() => bad.push(`${kind} ${c.n}: picture missing ${i.getAttribute('src')}`)))); Studio.fitHint(clu);
          const a = clu.getBoundingClientRect(), t = clu.querySelectorAll('small,b,i,em,span,.jset,.jteam>img:not(.gh)'), L = t.length ? [...t] : [clu.firstElementChild]; if (kind !== 'team') L.push(clu.firstElementChild);
          for (const x of L) { const r = x.getBoundingClientRect(); if (r.left < a.left - 1 || r.right > a.right + 1 || r.top < a.top - 1 || r.bottom > a.bottom + 1) { bad.push(`${kind} ${c.n} ${SN(c)}: ${x.tagName} "${x.textContent.slice(0, 24)}" leaves the screen`); break; } }
          for (const x of clu.querySelectorAll('.jteam b,.jteam i')) if (x.scrollWidth > x.parentElement.clientWidth + 1) bad.push(`team ${c.n}: ${x.textContent} is too wide`);
        };
        for (const c of ALL.filter(isTop)) {
          const K = [['pos', c.p + '/' + c.q, Studio.posHint(c), 'hpos'], ['team', Take.teamOf(c), Studio.teamHint(c), 'hteam'], ['set', TH(c), Studio.setHint(c), 'st'], ['num', c.nn ? c.h : '#' + c.j, c.nn ? esc(c.h) : '#' + c.j, c.nn ? 'no ht' : 'no'], ['gem', GEMS[c.g][0], GEMS[c.g][0], 'slam'], ['ovr', c.o, String(c.o), 'ov9']].filter(x => !seen.has(x[0] + x[1]));
          if (!K.length) continue; box.innerHTML = Studio.jumbo(c, TH(c)); for (const [kind, key, html, k] of K) { seen.add(kind + key); await look(c, kind, html, k); }
          const r = box.querySelector('.jrib'), w = [...r.children].reduce((n, x) => n + x.offsetWidth, 0); if (w > r.clientWidth) bad.push(`ribbon "${r.textContent}" is cut off`);
        }
        window.revealOne = (id, k) => { const c = BY[id]; box.innerHTML = Studio.jumbo(c, TH(c)); const clu = box.querySelector('.clu'); clu.innerHTML = { pos: `<div class="hpos">${Studio.posHint(c)}</div>`, team: `<div class="hteam">${Studio.teamHint(c)}</div>`, set: `<div class="st">${Studio.setHint(c)}</div>` }[k]; Studio.fitHint(clu); };
        return { bad, n: seen.size };
      });
      assert.deepEqual(bad.bad.slice(0, 12), [], `${width}x${height}: ${bad.bad.length} hints are cut off`); assert(bad.n > 150); assert.deepEqual(errors, []);
      if (out) for (const [id, k] of [['K2315292', 'pos'], ['K2315292', 'team'], ['K2361851', 'team'], ['K2362938', 'pos'], ['K2362938', 'set']]) { await p.evaluate(([i, k]) => revealOne(i, k), [id, k]); await p.waitForTimeout(150); await p.screenshot({ path: path.join(out, `${id}_${k}_${width}.png`) }); }
    }));
    console.log(`Reveal hints fit at ${SIZES.length} window sizes, and every card but the guests has a team.`);
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
