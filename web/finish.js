'use strict';
// The finish: pages that build up, icons that move, numbers that count, tiles that lean towards the pointer.
// Everything stops while the window is in the background, and stays still for people who asked Windows for less motion.
const Finish = (() => {
  const main = $('#main'), root = document.documentElement; let off = 0, wait = 0;
  // The parts of a page come in one after the other. The class goes again, so that a page that only refreshes stands still.
  function enter() { if (calm()) return; main.classList.remove('deal'); void main.offsetWidth; main.classList.add('deal'); clearTimeout(off); off = setTimeout(() => main.classList.remove('deal'), 1100); }
  const goWas = go; go = v => {
    const before = view; goWas(v); if (before !== v) { enter(); if (!calm()) $('#top nav [aria-current=page]')?.classList.add('hop'); }
    clearTimeout(wait); wait = setTimeout(() => Binder.cheer(), 450);
  };
  for (const k of ['bnseason', 'set', 'pane', 'festtab']) { const was = A[k]; if (was) A[k] = e => { was(e); enter(); }; }
  // MT and tokens count to their new value.
  let mt, tok; const hudWas = hud; hud = () => {
    const a = mt, t = tok; hudWas(); mt = S.mt; tok = S.tok; if (calm()) return; const box = $('#hmt'), n = box?.firstChild;
    if (n?.nodeType === 3 && a !== undefined && a !== mt) { const t0 = performance.now(), to = mt, f = now => { if (!n.isConnected) return; const q = Math.min(1, (now - t0) / 700); n.data = fmt(Math.round(to - (to - a) * (1 - q) ** 3)); if (q < 1) requestAnimationFrame(f); }; box.classList.add(to > a ? 'up' : 'dn'); requestAnimationFrame(f); }
    if (t !== undefined && t !== tok) $('#top .wal img')?.classList.add('spin');
  };
  // Tiles and packs lean towards the pointer.
  const LEAN = '.bn-g>button,.pk .pkw,.modes .mode,.fy'; let on = null;
  const rest = () => { if (on) { on.style.removeProperty('--rx'); on.style.removeProperty('--ry'); on = null; } };
  document.addEventListener('pointermove', e => {
    const t = e.pointerType === 'mouse' && e.target.closest?.(LEAN); if (t !== on) rest(); if (!t || calm()) return; on = t; const r = t.getBoundingClientRect();
    t.style.setProperty('--ry', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(2)); t.style.setProperty('--rx', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(2));
  }, { passive: true });
  const idle = () => root.classList.toggle('away', document.hidden || !document.hasFocus()); ['blur', 'focus', 'visibilitychange'].forEach(k => addEventListener(k, idle)); document.addEventListener('visibilitychange', idle);
  return { enter };
})();
