'use strict';
// What one copy of a card is, as in NBA 2K23: an Original Owner card, a card that cannot be auctioned, a Holo card, a graded card.
// On record: the first two have a round sticker in the same place on the card, Original Owner means pulled by you and never bought, reward cards cannot be auctioned,
// and every player from the Pack Market can come out as a Holo, "extremely rare". No odds were ever published, so HOLO is ours.
// S.mk[id] has a word for each copy, the one you keep first: b bought, n not for auction, h Holo, then the grade (the kept copy's grade is in S.grade). Nothing noted: yours from the start.
const Mark = (() => {
  const HOLO = 2, FOIL = 3, CASED = 10, UP = { 7: .9, 8: 1, 9: 1.1, 9.25: 1.2, 9.5: 1.35, 9.75: 1.55, 10: 2 };
  const letters = m => m.replace(/[^a-z]/g, ''), gradeOf = m => parseFloat(m.replace(/[a-z]/g, '')) || 0, staged = id => (Array.isArray(S.auctionQueue) ? S.auctionQueue : []).filter(x => x === id).length;
  // All copies with everything about them, and back again.
  function read(id, n = S.own[id] || 0) { const L = (S.mk?.[id] || []).slice(0, n); while (L.length < n) L.push(''); if (n && S.grade?.[id]) L[0] = letters(L[0]) + S.grade[id]; return L; }
  function write(id, L) {
    const g = L.length ? gradeOf(L[0]) : 0; if (g) (S.grade = S.grade || {})[id] = g; else if (S.grade) delete S.grade[id]; if (L.length) L[0] = letters(L[0]);
    if (L.some(Boolean)) (S.mk = S.mk || {})[id] = L; else if (S.mk) delete S.mk[id]; if (L.length) S.own[id] = L.length; else { delete S.own[id]; if (S.gradeq) S.gradeq = S.gradeq.map(o => ({ ...o, ids: o.ids.filter(i => i !== id) })).filter(o => o.ids.length); }
  }
  // Copies that wait in My Auctions stand last, new ones come before them.
  function gain(id, m = '') { const L = read(id); L.splice(Math.max(L.length - staged(id), 0), 0, m); write(id, L); return m; }
  const spare = id => { const n = S.own[id] || 0; return Math.max(0, n - staged(id) - 1); };
  function lose(id, i = spare(id)) { const L = read(id), m = L.splice(i, 1)[0] || ''; write(id, L); return m; }
  const last = (id, i) => { const L = read(id); L.push(L.splice(i, 1)[0]); write(id, L); };
  // The online profile knows how many copies there are, not what they are. was: the collection before its answer; how: what happened.
  function merge(was, how) {
    const now = S.own, out = S.mkout = S.mkout || {}; S.own = { ...was };
    for (const id of new Set([...Object.keys(was), ...Object.keys(now)])) {
      const a = was[id] || 0, b = now[id] || 0; if (!BY[id]) { if (b) S.own[id] = b; continue; }
      for (let i = a; i > b; i--) { const m = lose(id, i - 1); if (how === 'list') out[id] = [...(out[id] || []), m].slice(-5); }
      for (let i = a; i < b; i++) { const L = out[id]; if (how === 'back' && L) { gain(id, L.pop()); if (!L.length) delete out[id]; } else gain(id, how === 'back' ? '' : 'b'); }
    }
    if (!Object.keys(out).length) delete S.mkout;
  }
  const forget = id => { const L = S.mkout?.[id]; if (L) { L.shift(); if (!L.length) delete S.mkout[id]; } };
  const at = (id, i = 0) => read(id)[i] || '', holo = id => S.own[id] > 0 && /h/.test(S.mk?.[id]?.[0] || ''), bought = id => /b/.test(S.mk?.[id]?.[0] || '');
  // na: the round sticker with the crossed out gavel, oo: Original Owner. A card has one of them, as there is one place for it.
  const seal = (id, m, mine = true) => RewardCards[id] || /n/.test(m) ? 'na' : mine && !/b/.test(m) ? 'oo' : '', first = id => S.own[id] > 0 && !bought(id), free = (id, i = 0) => !RewardCards[id] && !/n/.test(at(id, i));
  const special = m => /h/.test(m) || !!gradeOf(m), worth = (c, m = '') => price(c) * (/h/.test(m) ? 2.5 : 1) * (UP[gradeOf(m)] || 1);
  // From the Pack Market or a pack won in a mode: can be auctioned. From agendas, rewards, tokens and free packs: stays yours. Now and then a Holo.
  // The game's own text: Holos come "in market packs and even rewards".
  const pull = (c, market) => c.item ? '' : (market ? '' : 'n') + ((!market || !RewardCards[c.id]) && c.g !== 'fa' && Math.random() * 100 < HOLO ? 'h' : '');
  // For the market: other people's cards, some of them Holo or in a case.
  const offer = c => (c.g !== 'fa' && Math.random() * 100 < FOIL ? 'h' : '') + (c.g !== 'fa' && Math.random() * 100 < CASED ? Grade.roll() : '');
  const say = (id, m, mine) => { const L = [], s = seal(id, m, mine); if (/h/.test(m)) L.push(['holo', 'Holo', 'The same player with a holographic finish. Any player from a pack or a reward can come out as one.']); if (s === 'oo') L.push(['oo', 'Original Owner', 'You are the first and only owner of this card.']); if (s === 'na') L.push(['na', 'Not for auction', RewardCards[id] ? 'A reward card. It cannot be sold in the auctions.' : 'It came from an agenda, a reward, tokens or a free pack, so it cannot be sold in the auctions.']); if (!s && mine) L.push(['no', 'Bought', 'It had an owner before you.']); return L; };
  const chips = (id, m, mine = true) => say(id, m, mine).map(([k, t, d]) => `<li class="mkc ${k}" title="${esc(d)}"><i class="seal ${k}"></i><span><b>${t}</b>${esc(d)}</span></li>`).join('');

  // ---------- pictures ----------
  // The stickers and the hologram of the installed game take the place of the app's own drawings, once, for every card.
  const ART = { oo: 't_my_team_card_sticker_oo', na: 't_my_team_card_sticker_na', holo: 't_myteam_card_hologram' };
  async function art() { for (const [k, n] of Object.entries(ART)) { const u = await GamePics.url('gooeymyteam/' + n); if (!u) return; document.documentElement.style.setProperty('--mk-' + k, `url(${u})`); if (k === 'oo') document.documentElement.classList.add('game-oo'); } }
  if (!window.MTWeb) setTimeout(() => art().catch(() => { }), 4000);
  // A Holo, a case and a big card follow the light: turned a little with the pointer.
  let on = null; const calmed = () => matchMedia('(prefers-reduced-motion: reduce)').matches, still = c => ['--rx', '--ry', '--hx', '--hy'].forEach(k => c.style.removeProperty(k));
  document.addEventListener('pointermove', e => {
    const c = e.target.closest?.('.card.holo,.card.slabbed,.card.big'); if (on && on !== c) { still(on); on.classList.remove('lit'); on = null; } if (!c || calmed()) return; on = c; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    c.classList.add('lit'); c.style.setProperty('--rx', (y * -14).toFixed(1) + 'deg'); c.style.setProperty('--ry', (x * 18).toFixed(1) + 'deg'); c.style.setProperty('--hx', (50 + x * 90).toFixed(0) + '%'); c.style.setProperty('--hy', (50 + y * 70).toFixed(0) + '%');
  }, { passive: true });
  // The same finish on a picture, for the cards NBA 2K23 itself shows during a game and on the loading and result screens.
  const pics = {}, pic = n => pics[n] || (pics[n] = new Promise(q => { const i = new Image(); i.onload = () => q(i); i.onerror = () => q(null); i.src = `look/fx/${n}.webp`; })), stamp = id => { const m = at(id); return S.own[id] ? m + '/' + seal(id, m) : ''; };
  async function skin(src, id) {
    const m = at(id), s = S.own[id] ? seal(id, m) : '', g = gradeOf(m), h = /h/.test(m); if (!s && !g && !h) return src; const W = src.width, H = src.height, make = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, [holo, mt, st] = await Promise.all([h ? pic('holo') : null, g ? pic('holo_mt') : null, s ? pic('seal_' + s) : null]);
    const a = make(), x = a.getContext('2d'), u = W / 100; if (h) x.filter = 'saturate(.62) contrast(1.06)'; x.drawImage(src, 0, 0, W, H); x.filter = 'none';
    if (holo) {
      const b = make(), y = b.getContext('2d'), M = y.createRadialGradient(W / 2, H * .36, W * .08, W / 2, H * .36, W * .62); y.drawImage(holo, 0, 0, W * 1.6, W * 1.6); M.addColorStop(0, '#0008'); M.addColorStop(1, '#0000'); y.globalCompositeOperation = 'destination-out'; y.fillStyle = M; y.fillRect(0, 0, W, H);
      x.globalCompositeOperation = 'hard-light'; x.globalAlpha = .34; x.drawImage(b, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; const G = x.createLinearGradient(0, 0, W, H * .4);[[0, '#a8761a'], [.14, '#ffdb69'], [.28, '#fff6cf'], [.42, '#ffdb69'], [.58, '#b98522'], [.76, '#ffdb69'], [.88, '#fffbe6'], [1, '#a8761a']].forEach(([p, k]) => G.addColorStop(p, k)); x.strokeStyle = G; x.lineWidth = 2.6 * u; x.beginPath(); x.roundRect(1.3 * u, 1.3 * u, W - 2.6 * u, H - 2.6 * u, 4 * u); x.stroke();
    }
    if (st) { const d = 13.6 * u, X = 5 * u, Y = H * .306; x.drawImage(st, X, Y, d, d); if (s === 'oo') { x.font = `700 ${d * .54}px Bahnschrift,Arial,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#2a1470'; x.fillText('OO', X + d / 2, Y + d * .53); } }
    if (!g) return a;
    const o = make(), z = o.getContext('2d'), F = z.createLinearGradient(0, 0, W, H * .3);[[0, '#f4f8ff'], [.12, '#8b9ab8'], [.3, '#dfe8f7'], [.55, '#66738f'], [.8, '#cfdaf0'], [1, '#8492ae']].forEach(([p, k]) => F.addColorStop(p, k)); z.beginPath(); z.roundRect(0, 0, W, H, 4.4 * u); z.clip(); z.fillStyle = F; z.fillRect(0, 0, W, H); z.imageSmoothingQuality = 'high'; z.drawImage(a, W * .036, H * .11, W * .928, H * .87);
    const [lx, ly, lw, lh] = [W * .036, H * .019, W * .928, H * .081]; z.save(); z.beginPath(); z.roundRect(lx, ly, lw, lh, 1.8 * u); z.clip(); z.fillStyle = '#6a6fd0'; z.fillRect(lx, ly, lw, lh); if (mt) z.drawImage(mt, lx, ly, lw, lw * mt.height / mt.width); const D = z.createLinearGradient(lx, 0, lx + lw, 0); D.addColorStop(0, '#1a1250c0'); D.addColorStop(.55, '#1a125020'); D.addColorStop(1, '#1a1250b0'); z.fillStyle = D; z.fillRect(lx, ly, lw, lh); z.fillStyle = '#fff'; z.textBaseline = 'middle'; z.font = `700 ${6.4 * u}px Bahnschrift,Arial,sans-serif`; z.fillText(BY[id]?.n || '', lx + 3 * u, ly + lh / 2, lw * .72); z.textAlign = 'right'; z.font = `700 ${9.4 * u}px Bahnschrift,Arial,sans-serif`; z.fillText(g, lx + lw - 3 * u, ly + lh / 2 + .4 * u); z.restore(); return o;
  }
  // Which copies a page or a lineup rule asks for.
  const IS = { h: ['Holo cards', id => holo(id)], g: ['Graded cards', id => !!S.grade?.[id] && S.own[id] > 0], t: ['Graded 10', id => S.grade?.[id] === 10 && S.own[id] > 0], o: ['Original Owner', id => first(id)], a: ['Can be auctioned', id => S.own[id] > 0 && free(id)], n: ['Cannot be auctioned', id => S.own[id] > 0 && !free(id)] };
  return { IS, skin, stamp, HOLO, FOIL, read, gain, lose, last, merge, forget, at, holo, bought, first, free, seal, special, worth, pull, offer, say, chips, gradeOf, letters, staged, spare };
})();
