'use strict';
// Head to Head: two owners of this app meet for one game of NBA 2K23. The server (supabase/migrations/20261223_versus.sql) pairs
// them. Both apps then write the same two teams into their own copy of the game. The servers of 2K are gone, so the game itself
// runs on one of the two PCs and the other player joins it over Steam Remote Play Together. Everything the other side sends is
// checked here before it is shown or written.
const Versus = (() => {
  const FLAG = 'mtr.vs.on', PAID = 'mtr.vs.paid', SCORE = 'mtr.vs.score', DONE = 'mtr.vs.print';
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { } };
  // The forms of Steam's own Remote Play invitations. The server refuses everything else too.
  const LINK = /^https:\/\/(s\.team|store\.steampowered\.com|steamcommunity\.com)\/([a-z]+\/){0,2}remoteplay[\/?][A-Za-z0-9\/?=&%._~:+-]+$/i, isLink = u => typeof u === 'string' && u.length <= 400 && LINK.test(u);
  // Steam forwards s.team/remoteplay/connect/... to store.steampowered.com/steamlink/connect/... with the same ending. The service knows the first form.
  const steam = u => String(u || '').trim().replace(/^https:\/\/store\.steampowered\.com\/(?:[a-z]+\/)?steamlink\/connect\//i, 'https://s.team/remoteplay/connect/');
  let X = null, bad = '', busy = '', timer = 0, seenAt = 0, shown = '', board = null, wrote = null, failed = '', sent = '';

  // ---------- the two teams, the same on both PCs ----------
  const plain = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const kit = n => UNI.some(u => u[0] === n) ? n : undefined, court = n => ARENA.some(a => a[0] === n) ? n : undefined;
  function side(who, seat, other) {
    const t = who.team || {}, ids = [...new Set((Array.isArray(t.cards) ? t.cards : []).filter(i => typeof i === 'string' && BY[i]))].slice(0, 13);
    let name = Team.fit(t.name, 22), city = Team.fit(t.city, 17); const full = () => (city ? city + ' ' : '') + name, clash = () => name.length < 2 || full().length > 22 || plain(full()).length < 3 || TEAMS.some((_, i) => i !== seat && plain(full()).endsWith(plain(TEAMS[i]))) || other && plain(other.full) === plain(full());
    if (clash()) { city = ''; name = other ? 'Challengers' : 'Home Team'; } const abbr = /^[A-Z0-9]{2,4}$/.test(t.abbr) ? t.abbr : other ? 'CHA' : 'HOM';
    return { handle: String(who.handle || 'Player').slice(0, 40), rating: +who.rating || 1000, seat, name, city, abbr, full: full(), cards: ids, logo: LID[t.logo] ? t.logo : '', uni: kit(t.uni), arena: court(t.arena) };
  }
  // The host's team is the home team. Its seat in the league comes first.
  function match(M = X && X.match) {
    const H = M.host ? M.me : M.foe, A2 = M.host ? M.foe : M.me, ok = n => Number.isInteger(n) && n >= 0 && n < 30, hs = ok(H.team.seat) ? H.team.seat : 13, as = ok(A2.team.seat) && A2.team.seat !== hs ? A2.team.seat : [28, 4, 1].find(t => t !== hs);
    const home = side(H, hs); return { k: 'on', t: 0, id: M.id, host: !!M.host, home, away: side(A2, as, home) };
  }
  // Thirteen players on each side. Short lineups are filled the same way everywhere: by name order from cards no better than their worst.
  function squad(T, other) {
    const L = T.cards.map(i => BY[i]).map(asBase).filter((c, i, a) => a.findIndex(x => x.n === c.n) === i); if (L.length < 13) { const o = Math.min(...L.map(c => c.o)), names = new Set(L.concat(other).map(c => c.n)); for (const c of AV().map(asBase).filter(c => c.o <= o && c.o >= o - 6 && c.r >= 0).sort((a, b) => b.o - a.o || (a.id < b.id ? -1 : 1))) { if (L.length >= 13) break; if (!names.has(c.n)) { names.add(c.n); L.push(c); } } } return L;
  }
  const squads = m => { const h = squad(m.home, []), a = squad(m.away, h); return [h, a]; };
  const pairs = L => L.map(c => paired(c, L) ? boosted(c) : c);
  // As the game gets them: printed ratings, active duos, the stock version of every player. Nothing that only one of the two PCs knows.
  const jobs = m => { const [h, a] = squads(m).map(L => pairs(L).map(c => Versions.apply(forGame(c, true), true))); return [{ team: m.home.seat, cards: h }, { team: m.away.seat, cards: a }]; };
  const badge = T => T.logo ? LIMG.logo(T.logo) : `art/logo${T.seat}.png`;
  function game(m) {
    const [h, a] = squads(m), T = (t, L) => ({ name: t.full, cards: onFloor(L), logo: t.seat, img: badge(t) }), home = T(m.home, h), away = T(m.away, a);
    return { m, me: m.host ? home : away, opp: m.host ? away : home, size: 5, poss: 22, per: 4, base: 1800, tok: 8, to: 0, ct: false, lv: 3, ql: 5 };
  }
  const mine = () => { const t = Team.get(), l = look(); return { cards: S.line.filter((i, k, a) => i && BY[i] && a.indexOf(i) === k).slice(0, 13), name: t.name, city: t.city, abbr: t.abbr, seat: S.host, logo: LID[l.logo] ? l.logo : null, uni: UID[l.uni] ? UID[l.uni][0] : null, arena: AID[l.arena] ? AID[l.arena][0] : null }; };

  // ---------- writing both teams into this PC's copy of the game ----------
  const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
  const roleKey = () => X && X.match ? X.match.id + (X.match.host ? 'h' : 'g') : '';
  const say = t => { busy = t; draw(); };
  async function write(close) {
    if (busy || !X || !X.match) return; const key = roleKey(), m = match(); failed = ''; say('Getting both teams ready.');
    try {
      const inf = await api('info'); if (!inf.found) throw new Error('NBA 2K23 was not found on this PC. Choose its folder in Settings.');
      if (inf.running) { if (!close) { failed = 'open'; return; } say('Closing NBA 2K23.'); const c = await api('closegame', {}); if (!c.ok) throw new Error('NBA 2K23 did not close. Quit it yourself, then try again.'); }
      let extra; const J = jobs(m); if (J.some(j => j.cards.some(c => c.r < 0 && XFACES[faceKey(c.n)]))) { await api('faces', {}); extra = { FACES: Object.assign({}, FACES, XFACES), DONOR }; }
      await GameArt.load(); const L = jobs(m); await Portraits.prepare(L, (i, n) => say(`Drawing the players' cards, ${i} of ${n}.`)); say('Writing both teams into NBA 2K23.');
      const one = (t, host) => { const o = { team: t.seat, name: t.name, city: t.city, abbr: t.abbr }; if (t.logo) o.logo = t.logo; else if (host) o.logo = 'logo004cle1971'; return o; };
      if (m.host && !m.home.logo) await Team.useLogo(say);
      const looks = [m.home, m.away].map((t, i) => ({ team: t.seat, uni: t.uni, arena: i ? undefined : t.arena })).filter(l => l.uni !== undefined || l.arena !== undefined);
      const out = Patch.build(await api('roster', undefined, true), L, pako, { extra, look: looks, team: [one(m.home, 1), one(m.away)] });
      const print = await hash(Patch.sheet(out, [m.home.seat, m.away.seat], META, pako)); await api('apply', out); if (m.host) await useBall(true);
      if (roleKey() !== key) return; wrote = { key, print }; put(DONE, wrote); await act('written', { print });
    } catch (e) { failed = /not found$/.test(e.message) ? 'Close the app and open it again to finish the update.' : e.message; } finally { busy = ''; draw(); }
  }
  const written = () => { if (!wrote) wrote = get(DONE, null); return !!wrote && wrote.key === roleKey(); };
  async function start(sure) {
    if (busy || !X || !X.match || !X.match.host) return; const m = match(), G = game(m);
    try {
      const inf = await api('info'); if (inf.running && !sure) { modal('<h2>NBA 2K23 is open</h2><p>It reads the teams only when it starts, so it has to close first.</p><div class="row mt"><button class="go" data-a="vsclose">Close it and start our game</button><button data-a="close">Cancel</button></div>'); return; }
      $('#modal').hidden = true; if (inf.running) { say('Closing NBA 2K23.'); const c = await api('closegame', {}); if (!c.ok) throw new Error('NBA 2K23 did not close. Quit it yourself, then try again.'); }
      say('Starting NBA 2K23.'); const id = 'g' + Date.now(); S.pend = { id, m, name: G.opp.name, up: 0, cards: G.opp.cards.map(c => c.id), me: G.me.cards.map(c => c.id), goals: liveGoals(G) };
      await startGameReader(G, id); save(); await api('launch', {}); busy = ''; follow(G, id, howTo(G));
    } catch (e) { S.pend = null; save(); failed = e.message; } finally { busy = ''; if ($('#modal').hidden) draw(); }
  }

  // ---------- the server ----------
  const TEXT = [[/versus_code_unknown/, 'No room has this code. Ask for a new one, codes end when the other app closes.'], [/versus_card_not_owned/, 'Your online profile does not have all cards of your lineup yet. Wait for the sync, then try again.'], [/versus_team_invalid/, 'You need at least five different players in your lineup.'], [/versus_link_invalid/, 'That is not an invitation from Steam Remote Play Together.'], [/versus_not_now|versus_no_match/, 'The match has moved on. This page shows how it stands.'], [/failed to fetch|networkerror/i, 'No connection to the server. Trying again.']];
  const word = e => (TEXT.find(([r]) => r.test(e.message)) || [0, e.message])[1], off = e => /PGRST202|schema cache|does not exist|Could not find the function/i.test(e.message);
  function take(x) {
    const was = X && X.match, q = X && X.queue; X = x; bad = ''; seenAt = Date.now(); const M = X.match; put(FLAG, M || X.queue ? 1 : null);
    if (M && (!was || was.id !== M.id)) { failed = ''; sent = ''; if (q || M.state === 'found') { if (S.snd !== 0) Snd.play('level-up-overlay', { v: .5, len: 3 }); if (view !== 'vs') { toast(`Opponent found: ${M.foe.handle}.`); if ($('#modal').hidden && !S.pend) go('vs'); } } }
    if (M) {
      const own = get(SCORE, null); if (own && (own.id !== M.id || !['setup', 'playing'].includes(M.state))) put(SCORE, null); else if (own) act('score', own.d).catch(() => { });
      if (M.state === 'setup' && !written() && !busy && !failed && !S.pend) write();
      if (M.state === 'done' && !M.host) settle();
    } draw(); beat();
  }
  async function act(a, d) { const x = await MTCloud.call('versus_act', { p_action: a, p_match: X && X.match ? X.match.id : null, p_data: d || null }); take(x); return x; }
  const run = async f => { try { await f(); } catch (e) { bad = off(e) ? 'off' : word(e); if (bad !== 'off') toast(bad, 1); draw(); beat(); } };
  async function poll() { clearTimeout(timer); if (!MTCloud.online()) return beat(); try { take(await MTCloud.call('versus_poll')); } catch (e) { bad = off(e) ? 'off' : word(e); draw(); beat(); } }
  // Asks often while something is going on, and not at all when nobody waits for anything.
  function beat() { clearTimeout(timer); const M = X && X.match, live = X ? X.queue || M && !['done', 'void'].includes(M.state) : get(FLAG, 0); if (bad === 'off') { if (view === 'vs') timer = setTimeout(poll, 30000); } else if (live) timer = setTimeout(poll, M && M.state === 'playing' ? 8000 : 3000); else if (view === 'vs') timer = setTimeout(poll, X ? 20000 : 2500); }
  async function join(code) {
    if (S.pend) return toast('Finish or cancel your running game first.', 1); if (mine().cards.length < 5) { toast('You need at least five players in your lineup.', 1); return go('lineup'); }
    busy = 'Bringing your lineup up to date.'; draw(); try { await MTCloud.flush(); take(await MTCloud.call('versus_join', { p_team: mine(), p_code: code || null, p_tz: -new Date().getTimezoneOffset() })); } finally { busy = ''; draw(); }
  }

  // ---------- the running game and its result ----------
  // From the reader of the host's game: the link copied in the Steam overlay, and that the game is on.
  function heard(G, s) {
    if (!X || !X.match || X.match.id !== G.m.id) return; const url = steam(s.invite); if (isLink(url) && url !== X.match.invite && url !== sent) { sent = url; act('invite', { url }).catch(() => { sent = ''; }); }
    if (s.state === 'playing' && s.home !== null && s.home !== undefined && X.match.state === 'setup' && sent !== 'on') { sent = 'on'; act('playing').catch(() => { sent = ''; }); }
  }
  const strip = () => { const M = X && X.match; return M ? `<div class="vs-in"><p>${M.invite ? `<b class="ok">The invitation is with ${esc(M.foe.handle)}.</b>` : `In NBA 2K23 press <kbd>Shift</kbd> + <kbd>Tab</kbd>, open your friends list and find <b>Remote Play Together</b> at the top. Choose <b>Invite a Guest</b>, then <b>Copy Link</b>. The app passes the copied link on by itself. If you are Steam friends, you can also invite ${esc(M.foe.handle)} there.`}</p><button data-a="vspaste">Paste the link here</button></div>` : ''; };
  const num0 = v => Math.max(0, Math.min(250, parseInt(v) || 0)), shot = v => /^\d{1,3}-\d{1,3}$/.test(v) ? v : '0-0';
  const lines = L => (Array.isArray(L) ? L : []).filter(x => x && typeof x === 'object').slice(0, 15).map(x => ({ n: String(x.n || '').slice(0, 30), min: num0(x.min), pts: num0(x.pts), reb: num0(x.reb), ast: num0(x.ast), stl: num0(x.stl), blk: num0(x.blk), fg: shot(x.fg), tp: shot(x.tp) }));
  function finished(G, a, b, real) {
    if (!G.m.host) return; put(SCORE, { id: G.m.id, d: { me: a, foe: b, box: real ? real.slice(0, 2).map(lines) : null } });
    if (X && X.match && X.match.id === G.m.id) act('score', get(SCORE, {}).d).catch(() => beat()); else { put(FLAG, 1); poll(); }
  }
  // The guest's rewards, once per match, as soon as the result stands.
  function settle() {
    const M = X.match, L = get(PAID, []); if (M.host || !M.pts || L.includes(M.id)) return; if (!$('#modal').hidden || Show.el && !Show.el.hidden || S.pend) return; put(PAID, [M.id, ...L].slice(0, 40));
    const box = Array.isArray(M.box) ? [lines(M.box[1]), lines(M.box[0])] : null; finish(game(match(M)), num0(M.pts[0]), num0(M.pts[1]), null, 1.5, box && box[0].length ? box : null, { asked: true });
  }

  // ---------- the page ----------
  const rec = r => `<span class="vs-r"><b>${r.rating}</b> rating</span><span class="vs-r"><b>${r.w}-${r.l}</b> record</span>${Math.abs(r.streak) > 1 ? `<span class="vs-r"><b>${r.streak > 0 ? 'W' : 'L'}${Math.abs(r.streak)}</b> streak</span>` : ''}${r.quits ? `<span class="vs-r no"><b>${r.quits}</b> left early</span>` : ''}`;
  const five = (L, cls) => `<div class="vs-five ${cls}">${L.slice(0, 5).map(c => card(c.duo || c, { sm: 1, a: 'nop' })).join('')}</div>`;
  const team = (T, W, L, you, ok) => `<section class="vs-t ${you ? 'me' : ''}"><header><img src="${badge(T)}" alt=""><div><small>${you ? 'You' : 'Opponent'}${ok === undefined ? '' : ok ? ' · <b class="ok">Ready</b>' : ' · not ready yet'}</small><h2>${esc(T.full)}</h2><p>${esc(W.handle)}</p></div><b class="vs-o">${lineOvr(L.map(x => x.duo || x))}</b></header>${five(L, you ? '' : 'r')}<footer>${rec(W)}</footer></section>`;
  const face = (ok, msg = '') => { const M = X.match, m = match(), [h, a] = squads(m).map(onFloor), me = M.host ? [m.home, h] : [m.away, a], fo = M.host ? [m.away, a] : [m.home, h]; return `<div class="vs-m">${team(me[0], M.me, me[1], 1, ok && M.ok[0])}<div class="vs-v"><b>VS</b><span>${M.friendly ? 'Friendly' : 'Ranked'}</span></div>${team(fo[0], M.foe, fo[1], 0, ok && M.ok[1])}</div>${msg}`; };
  const li = (st, t, x = '') => `<li class="${st}"><b>${t}</b>${x ? `<span>${x}</span>` : ''}</li>`;
  const HOW = `<ol class="vs-how"><li><b>Find an opponent</b><span>Anyone who is searching, or a friend with a code.</span></li><li><b>Both games get the same rosters</b><span>Each app writes both lineups, names and jerseys into its own NBA 2K23.</span></li><li><b>One PC hosts</b><span>The app starts the game there and sets up the matchup.</span></li><li><b>The other joins over Steam</b><span>With the host's Remote Play Together invitation, as the second controller.</span></li></ol>`;
  const WHY = { no_answer: 'One of you was not ready in time.', timeout: 'The match took too long to get going, so it was closed.', dispute: 'You two did not agree on the score. The game counts for nobody.', host_left: 'The host left the match.', guest_left: 'Your opponent left the match.' };
  function lobby() {
    const q = X && X.queue, r = X ? X.record : null, tab = board && board.length ? `<ol class="vs-lb">${board.map((x, i) => `<li class="${x.me ? 'me' : ''}"><i>${i + 1}</i><b>${esc(x.handle)}</b><span>${x.w}-${x.l}</span><em>${x.rating}</em></li>`).join('')}</ol>` : '<p>Nobody has finished a ranked game yet. The first name here could be yours.</p>';
    const main = q ? q.code ? `<small class="eyebrow">Your room is open</small><h2>Give your friend this code</h2><p class="vs-code" aria-label="Room code">${esc(q.code)}</p><p>The match starts here by itself once your friend has entered it. Keep the app open.</p><div class="row"><button class="go" data-a="vscopy" data-pad="t">Copy the code</button><button data-a="vsout" data-pad="s">Close the room</button></div>`
      : `<small class="eyebrow">Searching</small><h2>Looking for an opponent</h2><div class="vs-scan"><i></i><i></i><i></i><img src="${crest()}" alt=""></div><p><b id="vs-clock">0:00</b> ${X.waiting ? `${X.waiting} more waiting, further away` : 'Players near your time zone come first, after 40 seconds anyone'}. You can use the rest of the app meanwhile.</p><div class="row"><button data-a="vsout" data-pad="s">Stop searching</button></div>`
      : `<small class="eyebrow">Player against player</small><h1>Head to Head</h1><p>Take your lineup into a real NBA 2K23 game against another owner of this app.</p><div class="row"><button class="go big" data-a="vsfind" data-pad="r3">Find a match</button><span class="dim">${X && X.waiting ? `${X.waiting} waiting now` : 'Nobody is waiting right now, you would be the first'}</span></div>`;
    return `<div class="vs-top"><section class="vs-hero ${q ? 'on' : ''}">${main}</section><section class="box vs-you"><h3>Your lineup <b>${lineOvr(mine().cards)}</b></h3>${five(onFloor(mine().cards.map(i => asBase(BY[i]))), '')}<div class="row">${r ? rec(r) : ''}</div><p>Cards play as printed for both sides. Upgrades, training and shoes stay out, evolved cards start at their first level.</p><button data-a="lnt" data-k="main">Change lineup</button></section></div>
    ${q ? '' : `<div class="vs-b"><section class="box"><h3>Play a friend</h3><p>Friendly games pay the same rewards and leave the rating alone.</p><div class="row"><button data-a="vsroom" data-pad="t">Open a room</button></div><form id="vsf" class="row"><input name="c" maxlength="6" autocomplete="off" spellcheck="false" placeholder="Code" aria-label="Room code"><button>Join</button></form></section><section class="box"><h3>How it works</h3>${HOW}</section><section class="box"><h3>Best rated</h3>${tab}</section></div>`}`;
  }
  function setup() {
    const M = X.match, own = written(), p = M.print, foe = esc(M.foe.handle), same = p[0] && p[1] ? p[0] === p[1] : null, stop = '<button data-a="vsleave">Leave the match</button>';
    const mineLi = busy ? li('on', 'Your NBA 2K23', esc(busy)) : failed === 'open' ? li('no', 'Your NBA 2K23 is open', 'It has to close before the teams can be written. <button data-a="vswrite" data-k="1">Close it and write the teams</button>') : failed ? li('no', 'Your NBA 2K23', `${esc(failed)} <button data-a="vswrite">Try again</button>`) : own ? li('ok', 'Your NBA 2K23 has both teams') : li('on', 'Your NBA 2K23', 'Waiting to write both teams.');
    const foeLi = p[1] ? li('ok', `${foe}'s NBA 2K23 has both teams`, same === false ? 'The two copies of the game are not quite alike. The host\'s version counts.' : same ? 'Checked: both rosters are the same.' : '') : li('on', `${foe}'s NBA 2K23`, 'Not written yet.');
    const last = M.host ? li(M.invite ? 'ok' : '', `Invite ${foe} over Steam`, M.invite ? 'The invitation has arrived.' : 'The app tells you when. You copy one link in the Steam overlay.') : li(M.invite ? 'ok' : 'on', `${foe} invites you over Steam`, M.invite ? 'Connect your controller first, then join.' : 'The invitation appears here, or in Steam itself.');
    const go2 = M.host ? `<button class="go big" data-a="vsstart" data-pad="t" ${own && !busy ? '' : 'disabled'}>Start NBA 2K23</button><button data-a="vsswap" data-pad="s" ${busy ? 'disabled' : ''}>Let ${foe} host</button>` : isLink(M.invite) ? `<a class="btn go big" data-pad="t" target="_blank" rel="noopener noreferrer" href="${esc(M.invite)}">Join the game</a>` : `<span class="dim">Waiting for ${foe} to start the game.</span>`;
    return `${face()}<section class="box vs-s"><div><h3>${M.host ? 'You host this game' : `${foe} hosts this game`}</h3><ul class="vs-st">${mineLi}${foeLi}${last}</ul></div><div class="vs-do">${M.host ? `<p>The game runs on your PC and Steam sends the picture to ${foe}. Whoever has the better upload should host.</p>` : `<p>You play on ${foe}'s PC through Steam. In the team menu move your controller to the <b>left side</b>. You need Steam running, or the free Steam Link app. Leave your own NBA 2K23 closed.</p>`}<div class="row">${go2}${stop}</div></div></section>`;
  }
  function page() {
    const M = X && X.match;
    if (!MTCloud.online()) return `<div class="vs-top one"><section class="vs-hero"><small class="eyebrow">Player against player</small><h1>Head to Head</h1><p>Sign in to your online profile to meet other owners of this app. Your lineup comes along from there.</p><div class="row"><button class="go big" data-a="cloudSignin" data-pad="r3">Sign in</button></div></section></div><section class="box mt"><h3>How it works</h3>${HOW}</section>`;
    if (bad === 'off') return `<div class="vs-top one"><section class="vs-hero"><small class="eyebrow">Player against player</small><h1>Head to Head</h1><p>The online service does not know this mode yet. It needs the update <b>20261223_versus.sql</b> once, see CLOUD_SETUP.md. This page tries again every half minute.</p></section></div><section class="box mt"><h3>How it works</h3>${HOW}</section>`;
    if (!M) return lobby(); const foe = esc(M.foe.handle);
    if (M.state === 'found') return `<div class="vs-h"><small class="eyebrow">Opponent found</small><h1>${M.ok[0] ? `Waiting for ${foe}` : 'Are you ready?'}</h1></div>${face(1)}<div class="vs-go"><div class="vs-bar"><i id="vs-left"></i></div><div class="row">${M.ok[0] ? '' : '<button class="go big" data-a="vsready" data-pad="t">I am ready</button>'}<button data-a="vsleave" data-pad="s">Decline</button></div></div>`;
    if (M.state === 'setup') return setup();
    if (M.state === 'playing') return `${face()}<section class="box vs-s"><div><h3>Game on</h3><p>${M.host ? 'The app reads the score from your game and sends it over at the end.' : `Play on ${foe}'s PC through Steam. The result appears here when the game is over.`}</p></div><div class="vs-do"><div class="row">${!M.host && isLink(M.invite) ? `<a class="btn go" data-pad="t" target="_blank" rel="noopener noreferrer" href="${esc(M.invite)}">Join again</a>` : ''}${M.host && !S.pend ? '<button class="go" data-a="vsscore" data-pad="t">Enter the final score</button>' : ''}<button data-a="vsleave">Leave the match</button></div></div></section>`;
    if (M.state === 'void') return `<div class="vs-top one"><section class="vs-hero"><small class="eyebrow">Match ended</small><h1>No result</h1><p>${esc(WHY[M.why] || 'The match was closed.')} Nothing changes in your record.</p><div class="row"><button class="go big" data-a="vsnext" data-pad="t">Continue</button></div></section></div>`;
    const [a, b] = M.pts, win = a > b, score = `<div class="vs-end ${win ? 'w' : 'l'}"><small class="eyebrow">${M.state === 'review' ? 'Final score' : win ? 'Victory' : 'Defeat'}</small><p class="vs-n"><b>${+a}</b><i>:</i><b>${+b}</b></p><span>${esc(match().host ? match().home.full : match().away.full)} against ${esc(match().host ? match().away.full : match().home.full)}</span></div>`;
    if (M.state === 'review') return `${score}<section class="box vs-c">${M.host ? `<h3>${foe} checks the score</h3><p>It stands as soon as ${foe} agrees, or by itself after ten minutes.</p>` : `<h3>Is that right?</h3><p>${foe}'s app read this score from the game. Agree to collect your rewards.</p><div class="row"><button class="go big" data-a="vsyes" data-pad="t">Yes, that is the score</button><button data-a="vsno">No, that is wrong</button></div>`}</section>`;
    return `${score}<section class="box vs-c"><div class="row">${rec(X.record)}${M.friendly ? '<span class="vs-r">Friendly game, the rating stays</span>' : `<span class="vs-r ${win ? 'up' : 'no'}"><b>${win ? '+' : '-'}${+M.delta}</b> rating</span>`}</div><div class="row mt"><button class="go big" data-a="vsnext" data-pad="t">Continue</button></div></section>`;
  }
  // Draws again only when something changed, so a button keeps the focus and a half-typed code stays.
  function draw() { if (view !== 'vs') return; const e = $('#vs'); if (!e) return; const h = page(); if (h === shown && e.firstChild) return; const f = document.activeElement, k = f && e.contains(f) ? f.dataset.a : '', typed = $('#vsf')?.c.value || ''; shown = h; e.innerHTML = h; wantArt([...e.querySelectorAll('.card[data-id]')].map(x => BY[x.dataset.id]).filter(Boolean)); const i = $('#vsf'); if (i) { i.c.value = typed; i.onsubmit = x => { x.preventDefault(); const c = i.c.value.trim().toUpperCase(); if (!/^[A-Z2-9]{6}$/.test(c)) return toast('A code has six letters and numbers.', 1); run(() => join(c)); }; } if (k) (e.querySelector(`[data-a="${k}"]`) || e.querySelector('.go'))?.focus({ preventScroll: true }); clock(); }
  function clock() { const p = (Date.now() - seenAt) / 1000, q = X && X.queue, M = X && X.match, c = $('#vs-clock'), l = $('#vs-left'); if (c && q) { const s = Math.floor(q.since + p); c.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; } if (l && M) l.style.width = Math.max(0, 100 - (M.since + p) / 1.2) + '%'; }
  setInterval(() => { if (view === 'vs') clock(); }, 1000);
  V.vs = () => '<h1 class="sr">Head to Head</h1><div id="vs"></div>';
  After.vs = () => { shown = ''; draw(); if (X && X.match && X.match.state === 'done') settle(); poll(); if (MTCloud.online() && !board) MTCloud.call('versus_board').then(b => { board = b; draw(); }).catch(() => { }); };
  Object.assign(A, {
    vsfind: () => run(() => join()), vsroom: () => run(() => join('new')), vsout: () => run(() => act('unqueue')), vsready: () => run(() => act('ready')), vsswap: () => run(() => act('swap')), vswrite: e => write(e.dataset.k), vsstart: () => start(), vsclose: () => start(1),
    vscopy: () => navigator.clipboard.writeText(X.queue.code).then(() => toast('Code copied.')).catch(() => toast('Copying did not work. The code is ' + X.queue.code + '.')),
    vspaste: async () => { try { const t = steam(await navigator.clipboard.readText()); if (!isLink(t)) throw new Error('versus_link_invalid'); await act('invite', { url: t }); toast('Invitation sent.'); } catch (e) { toast(word(e), 1); } },
    vsscore: () => manual(game(match()), 'Enter the result of your game.'), vsyes: () => run(() => act('confirm')), vsno: () => { modal('<h2>Report a wrong score?</h2><p>The game then counts for nobody.</p><div class="row mt"><button class="go" data-a="vsno2">Yes, the score is wrong</button><button data-a="close">Back</button></div>'); }, vsno2: () => { $('#modal').hidden = true; run(() => act('dispute')); },
    vsleave: () => { const on = X.match.state === 'playing' && !X.match.friendly; if (X.match.state === 'found') return run(() => act('leave')); modal(`<h2>Leave this match?</h2><p>${on ? 'The game has started. Leaving now is noted on your profile.' : 'Your opponent goes back to the lobby.'}</p><div class="row mt"><button data-a="vsleave2">Leave</button><button class="go" data-a="close">Stay</button></div>`); }, vsleave2: () => { $('#modal').hidden = true; run(() => act('leave')); },
    vsnext: () => run(async () => { board = null; await act('close'); MTCloud.call('versus_board').then(b => { board = b; draw(); }).catch(() => { }); })
  });
  addEventListener('DOMContentLoaded', () => setTimeout(beat, 4000));
  return { game, heard, finished, strip, jobs, squads, match, isLink, now: () => X, poll };
})();
window.Versus = Versus;
