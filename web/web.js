'use strict';
// The web companion: the pages of the Windows app in a browser. index.html loads this file first, then the app's own scripts.
// There is no launcher here, so what the app would ask it for is answered in this file. The online profile is always right:
// the companion shows it, trades with it and puts cards into My Auctions, and leaves everything else to the app.
window.MTWeb = (() => {
  const KEY = 'mtr.web.session.v1', SNAP = 'mtr.cloud.snapshot.v1.';
  // Zooming and the browser's own menu stay as they are on a web page.
  for (const t of ['wheel', 'contextmenu']) addEventListener(t, e => { if (t === 'contextmenu' || e.ctrlKey) e.stopImmediatePropagation(); }, { capture: true, passive: true });
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
  let note = null, install = null, seenAt = Date.now(), loaded = false, isReady; const ready = new Promise(r => { isReady = r; });

  // ---------- no launcher ----------
  // Pages, pictures and the online services go out as they are. Every /api/ call belongs to the launcher.
  const real = window.fetch.bind(window), json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
  window.fetch = (url, o) => { const p = /^\/api\/([\w-]+)/.exec(typeof url === 'string' ? url : ''); if (!p) return real(url, o); return Promise.resolve(p[1] === 'state' || p[1] === 'cache' ? json({ ok: true }) : json({ error: 'Not found' }, 404)); };

  // ---------- back from the confirmation mail ----------
  const claims = t => { try { const b = atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')); return JSON.parse(new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0)))); } catch { return null; } };
  (() => {
    const p = new URLSearchParams(location.hash.slice(1)), access = p.get('access_token'), refresh = p.get('refresh_token'); if (!access && !p.get('error')) return;
    history.replaceState(null, '', location.pathname + location.search); if (p.get('error')) { note = [p.get('error_description') || p.get('error'), 1]; return; }
    const c = claims(access); if (!refresh || !c?.sub) { note = ['That link has expired. Sign in with your email and password.', 1]; return; }
    write(KEY, { access_token: access, refresh_token: refresh, token_type: 'bearer', user: { id: c.sub, email: c.email, user_metadata: c.user_metadata || {} } }); note = ['Your email is confirmed. Welcome!'];
  })();

  // ---------- what the companion offers ----------
  const PAGES = ['home', 'club', 'sets', 'coll', 'lineup', 'duos', 'look', 'auction', 'set'];
  const DO = new Set('go view nop close pane rail find tab duo more lnt bnseason bnshow bnlook set lkt lkopen webInstall webStarter webArt'.split(' ')), may = a => DO.has(a) || /^cloud/.test(a);
  const guest = () => !read(KEY)?.user;
  // The app's pages also hold what only the Windows app can do. Those buttons are taken out of the page.
  function tidy(root) {
    if (root.nodeType !== 1) return; const L = [...root.querySelectorAll('[data-a]')]; if (root.matches('[data-a]')) L.unshift(root);
    for (const e of L) {
      const a = e.dataset.a; if (a === 'go' ? PAGES.includes(e.dataset.k) : may(a)) continue; if (!e.isConnected) continue;
      if (e.matches('.card') || e.querySelector('.card')) { if (e.dataset.id && BY[e.dataset.id]) e.dataset.a = 'view'; else e.dataset.a = 'nop'; continue; }
      if (e.matches('.badge-cell') || e.matches('.slot')) { const d = document.createElement('div'); d.className = e.className; d.innerHTML = e.matches('.slot') ? 'Empty' : e.innerHTML; e.replaceWith(d); continue; }
      e.remove();
    }
  }

  // ---------- pages ----------
  const box = (h, body, cls = '') => `<section class="cb-box ${cls}"><h2>${h}</h2>${body}</section>`;
  const APP = 'https://github.com/costaskk/MyTeam-NBA-2K23-Revival/releases/latest';
  function welcome() {
    return `<section class="wb-hi"><div class="wb-t"><h1>Your team,<br>anywhere</h1><p>The whole NBA 2K23 card collection and a live auction house, in your browser. Sign in with the same account as the Windows app and your club is here too.</p><div class="row"><button class="go big" data-a="cloudSignin">Sign in or join</button><button data-a="go" data-k="sets">Browse the cards</button></div></div><div class="cb-fan">${best(5).map(c => card(c)).join('')}</div></section>
      <div class="wb-go">${[['sets', 'Collection', `${fmt(ALL.length)} cards by season and set`, 'galaxy'], ['auction', 'Auction House', 'Live auctions from other players', 'arena_lights'], ['duos', 'Dynamic duos', `${DUOS.length} pairs that lift each other`, 'court_night']].map(([k, n, t, bg]) => `<button data-a="go" data-k="${k}" style="--bg:url(look/fx/${bg}.webp)">${Shell.icon(k === 'duos' ? 'lineup' : k)}<b>${n}</b><span>${t}</span></button>`).join('')}</div>${appBox()}`;
  }
  const best = n => { const seen = new Set(); return ALL.filter(c => window.cardThumbnails?.[c.id]).sort(better).filter(c => !seen.has(c.n) && seen.add(c.n)).slice(0, n); };
  const appBox = () => box('Play with these cards', `<p>Packs, games and rewards happen in the Windows app, next to your own copy of NBA 2K23. Everything you earn there shows up here.</p><a class="btn" target="_blank" rel="noopener noreferrer" href="${APP}">Get the Windows app</a>`, 'wb-app');
  const install$ = () => install ? '<button class="go" data-a="webInstall">Install on this device</button>' : '';

  // A new account without a team yet: the same five starters as in the app.
  function starters() {
    if (S.started) { S = fresh(); index(); } $('#modal').hidden = true;
    modal(`<section class="wb-start"><h1>Pick your first star</h1><p>Twelve more cards and 5,000 MT come with your choice.</p><div class="row">${ALL.filter(c => c.s === 91).map(c => card(c, { a: 'webStarter' })).join('')}</div><button class="lnk" data-a="cloudSignout">Sign out</button></section>`, true);
  }

  // ---------- start ----------
  let moving = false;
  async function start() {
    const main = $('#main');
    // The ratings of every card are a large file: the pages are there first, a card opens as soon as it has arrived.
    Library.init().then(() => { index(); MTCloud.lift(); }).catch(() => toast('Some card details could not be loaded. Reload the page to try again.', 1)).finally(() => { loaded = true; isReady(); });
    // Work the launcher or the page of a game would do.
    want = () => { }; resume = () => false; starter = starters; Snd.play = Snd.load = () => Promise.resolve(null);
    NAV.splice(0, NAV.length, ['home', 'Club'], ['sets', 'Collection'], ['lineup', 'Lineup'], ['auction', 'Auctions'], ['set', 'Account']); SUB.club = 'home';
    document.body.classList.add('web'); document.title = 'MyTEAM Revival';
    V.home = V.club = () => guest() ? welcome() : Club.page(); After.home = After.club = () => { };
    const pages = [['lineup', 'My lineup'], ['look', 'Jersey, court and ball'], ['duos', 'Dynamic duos']], tabs = L => `<div class="row tabs" style="margin-top:0">${L.map(([k, n]) => `<button data-a="go" data-k="${k}" aria-selected="${view === k}">${n}</button>`).join('')}</div>`;
    const swap = (v, L) => { const old = V[v]; V[v] = () => old().replace(/^<div class="row tabs".*?<\/div>/s, tabs(L)); }; ['lineup', 'look', 'duos'].forEach(v => swap(v, pages)); ['sets', 'coll'].forEach(v => swap(v, [['sets', 'Seasons and sets'], ['coll', 'All cards']]));
    const coll0 = V.coll; V.coll = () => coll0().replace(/<section data-pane="Transfer and artwork">.*$/s, '');   // screenshots of an old collection are read in the app
    V.set = () => `<h1>Account</h1><section class="cb-box cloudbox" id="cloudbox" data-on=""></section><div class="cb-2 even mt">${box('This device', `<p>${install ? 'Put the companion on your home screen. It opens like an app and remembers your club.' : matchMedia('(display-mode: standalone)').matches ? 'The companion is installed on this device.' : 'Add this page to your home screen from the menu of your browser, and it opens like an app.'}</p><div class="row">${install$()}</div>${Artwork.controls()}`)}${appBox()}</div><p class="wb-fine">A community project for the card collection of NBA 2K23. It does not connect to 2K’s servers, and nothing here costs real money. Card pictures come from 2KDB.</p>`;
    After.set = () => window.MTCloud.account();
    // Everything of the collection can be seen without an account.
    F.own = guest() ? '0' : '1'; const oldHud = hud; hud = () => { oldHud(); if (guest()) { const w = $('.app-bar .wal'); if (w) w.innerHTML = '<button class="go" data-a="cloudSignin">Sign in</button>'; } }; const oldGo = go; go = v => { v = PAGES.includes(v) ? v : 'home'; document.body.classList.toggle('guest', guest()); if (v !== view && !moving) history.pushState({ v }, ''); oldGo(v); if (guest() && v === 'sets') { const h = $('.bn-top h2'); if (h) h.textContent = `${fmt(ALL.length)} cards`; } main.querySelectorAll('.tabs [aria-selected=true]').forEach(b => { const t = b.parentElement; t.scrollLeft = b.offsetLeft - t.offsetLeft - 12; }); };
    // The detail sheet: ratings, badges, tendencies and moves to read, and the ways into the auctions.
    const view0 = A.view; A.view = (e, keep) => { if (!loaded) return ready.then(() => A.view(e, keep)); view0(e, keep); const m = $('#modal'); m.querySelector('.scan-state')?.remove(); m.querySelector('#lf')?.remove(); };
    const anims0 = anims; anims = c => { const g = DB.st[c.id]?.g || {}; return Object.keys(g).length ? `<div class="attrs cv-stats">${CardView.moves.map(([t, L]) => `<div><h3>${t}</h3>${L.map(k => `<div class="at"><span>${esc(k)}</span><b>${esc(g[k] || '–')}</b></div>`).join('')}</div>`).join('')}</div><h3>Dunk packages</h3><p>${esc(g.Dunks?.join(' · ') || 'None')}</p>` : anims0(c); };
    A.webInstall = async () => { const p = install; if (!p) return; install = null; p.prompt(); await p.userChoice; go(view); };
    A.webStarter = async e => {
      const c = BY[e.dataset.id]; if (S.started || c?.s !== 91) return; add(c); const got = [c];
      for (let p = 0; p < 5; p++) for (let k = 0; k < (p < 2 ? 3 : 2); k++) { const q = ALL.filter(x => x.p === p && x.f && !RewardCards[x.id] && x.g !== 'fa' && x.o >= 74 && x.o <= (k ? 79 : 83) && !got.some(y => y.n === x.n)), z = q[rnd(q.length)]; got.push(z); add(z); }
      S.line = bestFive(got, 13).map(x => x.id); S.tt = S.line.slice(0, 3); S.started = true; try { await MTCloud.create(); $('#modal').hidden = true; go('home'); toast('Your club is ready. It is waiting in the Windows app too.'); } catch (x) { S = fresh(); S.started = false; toast(x.message, 1); }
    };
    new MutationObserver(L => { for (const r of L) for (const n of r.addedNodes) tidy(n); }).observe(document.body, { childList: true, subtree: true });

    const id = read(KEY)?.user?.id, last = id && read(SNAP + id); S = Object.assign(fresh(), last || {}); S.started = true; index(); MTCloud.lift();
    if (guest()) S.name = 'MyTEAM Revival'; const v0 = VALID_VIEWS.includes(view) ? view : 'home'; go(PAGES.includes(v0) ? v0 : 'home'); if (note) { toast(...note); note = null; }
    if (id) { main.classList.toggle('is-loading', !last); await refresh(); main.classList.remove('is-loading'); }
    history.replaceState({ v: view }, '');
    addEventListener('popstate', e => { const m = $('#modal'); if (!m.hidden && !m.dataset.lock) { CourtUI.back(); history.pushState({ v: view }, ''); return; } moving = true; go(e.state?.v || 'home'); moving = false; });
    // Coming back to the page after a game: fetch what the PC has sent since.
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - seenAt > 20000) refresh(); });
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
  }
  async function refresh() { seenAt = Date.now(); if (!guest()) await MTCloud.pull(); }
  // Signed out: nothing of the club stays in this browser.
  function reset() {
    try { for (const k of Object.keys(localStorage)) if (k.startsWith(SNAP)) localStorage.removeItem(k); } catch { }
    ALL.forEach(c => { if (c.base) { Object.assign(c, c.base, { k: 0 }); delete c.base; } }); S = fresh(); S.started = true; if (guest()) S.name = 'MyTEAM Revival'; F.own = guest() ? '0' : '1'; index(); go(view);
  }

  addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; if (typeof view !== 'undefined' && view === 'set' && $('#modal').hidden) go('set'); });
  return { start, starters, reset, ready };
})();
