'use strict';
// Standard Gamepad API. Only the focused launcher consumes input.
// The buttons of a PS5 controller as pictures: cross, circle, square, triangle, L1 to R3, the sticks, up and down.
const PadIcon = k => {
  const SH = {x:'<path d="M7 7L17 17M17 7L7 17"/>',o:'<circle cx="12" cy="12" r="5.700"/>',s:'<path d="M6.800 6.800H17.200V17.200H6.800Z"/>',t:'<path d="M12 5.600L18.200 16.400H5.800Z"/>'}, NM = {x:'Cross',o:'Circle',s:'Square',t:'Triangle',rs:'Right stick',ls:'Left stick',ud:'D-pad up and down',l1:'L1',r1:'R1',l2:'L2',r2:'R2',l3:'L3',r3:'R3'};
  const body = SH[k] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${SH[k]}</svg>` : k==='ud' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3H15V9H21V15H15V21H9V15H3V9H9Z"/><path class="f" d="M12 4.500L14 7.500H10ZM12 19.500L10 16.500H14Z"/></svg>' : /s$/.test(k) ? `<i>${k[0].toUpperCase()}</i>` : k.toUpperCase();
  return `<b class="ps p-${k}" role="img" aria-label="${NM[k]}">${body}</b>`;
};
(() => {
  if (!navigator.getGamepads) return;
  const guide = document.createElement('aside');
  guide.id = 'pad-guide';
  document.body.append(guide);
  const tracker = !document.body.classList.contains('web') && typeof A.openTracker === 'function', P = PadIcon;
  const scope = () => Array.from(document.querySelectorAll('dialog[open]')).at(-1) || $('#show:not([hidden])') || $('#modal:not([hidden])') || document.body;
  const selector = 'button,a[href],input,select,textarea,summary,[role=button],.ac,.dr,.opc,[tabindex="0"]';
  const usable = e => e && !e.matches(':disabled,[data-a=nop],.fc.on:not(.opc,.selectable),.ac.on,.wl2 .fc,[aria-disabled=true]') &&
    !e.closest('[inert],[hidden]') && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const targets = root => Array.from(root.querySelectorAll(selector)).filter(usable);
  const token = e => [e.id,e.tagName,e.dataset.a,e.dataset.k,e.dataset.i,e.dataset.id,e.dataset.f,e.dataset.l,e.dataset.t,e.name].join('|');
  let last, editing, nextMove = 0, direction = '', activePad, lastGuide = '';
  const remember = el => { last = {key:token(el),root:scope(),view}; };
  document.addEventListener('focusin', e => { if (e.target.matches(selector)) remember(e.target); });
  function focus(el) {
    if (!el) return;
    if (el.tabIndex < 0) el.tabIndex = 0;
    el.focus({preventScroll:true});
    el.scrollIntoView({block:'nearest',inline:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
    remember(el);
    return el;
  }
  function current(root,list) {
    if (list.includes(document.activeElement)) return document.activeElement;
    if (last?.root === root && last.view === view) {
      const match = list.find(e => token(e) === last.key);
      if (match) return focus(match);
    }
    const start = root.querySelector('.player-sheet [aria-selected=true]') || (root === document.body ? list.find(e => e.closest('main')) :
      list.find(e => e.matches('[autofocus],[data-a=cloudStartContinue],[data-k=done],[aria-selected=true],.fc,.ac,.dr,.opc')));
    return focus(start || list[0]);
  }
  function move(el,list,dx,dy) {
    const rect = el.getBoundingClientRect();
    let best, low = Infinity;
    for (const e of list) {
      if (e === el) continue;
      const r = e.getBoundingClientRect(), x = (r.left+r.right-rect.left-rect.right)/2, y = (r.top+r.bottom-rect.top-rect.bottom)/2;
      const f = x*dx+y*dy;
      if (f < 3) continue;
      const side = Math.abs(dx ? y : x);
      const gap = Math.max(0,side-(dx ? r.height+rect.height : r.width+rect.width)/2);
      const score = f + side*.33 + gap*2.7 + (gap > f ? 180 : 0);
      if (score < low) { best = e; low = score; }
    }
    focus(best);
  }
  function cycle(root,delta,section) {
    // The triggers turn the pages of a list first, then change its tab.
    if (!(root === document.body && section)) {
      const turn = targets(root).find(e => e.matches(delta > 0 ? '.pager button:last-child' : '.pager button:first-child'));
      if (turn) { const id = turn.dataset.a; turn.click(); const first = targets(scope()).find(e => e.matches('main .cards .card,main .mission-grid button')); focus(first || targets(scope()).find(e => e.dataset.a === id)); return; }
    }
    const tabs = root === document.body && section ? $('#top nav') :
      document.activeElement.closest('.tabs') || root.querySelector('[data-stats] .tabs,.tabs');
    if (!tabs) return;
    const items = targets(tabs);
    if (!items.length) return;
    const index = items.findIndex(e => e.matches('[aria-current=page],[aria-selected=true]'));
    const target = items[(index+delta+items.length)%items.length];
    const id = token(target);
    target.click();
    const next = scope();
    const choices = targets(next);
    focus(section && next === document.body ? choices.find(e => e.closest('main')) : choices.find(e => token(e) === id));
  }
  function scroll(el,root,x,y) {
    let box = el;
    const axis = Math.abs(x)>Math.abs(y) ? 'X' : 'Y';
    while (box && box !== document.body) {
      if (/auto|scroll/.test(getComputedStyle(box)['overflow'+axis]) &&
          (axis==='Y' ? box.scrollHeight>box.clientHeight : box.scrollWidth>box.clientWidth)) break;
      if (box === root) break;
      box = box.parentElement;
    }
    if (root.id === 'show' && (!box || box === root)) box = root.querySelector('.sst');
    if (!box || box === document.body) box = root === document.body ? $('#main') : root;
    box.scrollBy({top:y*15,left:x*15,behavior:'instant'});
  }
  function adjust(el,d) {
    if (el.tagName === 'SELECT') {
      let i = el.selectedIndex+d;
      while (el.options[i]?.disabled) i+=d;
      if (!el.options[i]) return;
      el.selectedIndex=i;
    } else {
      if (!el.value && d>0) el.value=el.min || '0';
      else if (d<0 && !el.required && el.placeholder && Number(el.value)<=Number(el.min)) el.value='';
      else if(d>0) el.stepUp(); else el.stepDown();
    }
    el.dispatchEvent(new Event('input',{bubbles:true}));
    el.dispatchEvent(new Event('change',{bubbles:true}));
  }
  // Controller text entry uses a draft so Back cancels without changing the field.
  function keyboard(input) {
    const d = document.createElement('dialog');
    d.className = 'trade-review pad-keys';
    d.innerHTML = '<h2>Enter text</h2><output></output><div class="keys"></div><div class="row"><button>Shift</button><button>Space</button><button>Delete</button><button class="go">Done</button></div>';
    let draft = input.value, shift = false;
    const out = d.querySelector('output'), grid = d.querySelector('.keys');
    const paint = () => { out.textContent = input.type === 'password' ? '•'.repeat(draft.length) : draft || '…'; };
    const append = s => { if (input.maxLength < 0 || draft.length < input.maxLength) draft+=s; paint(); };
    for (const ch of '1234567890qwertyuiopasdfghjkl@zxcvbnm.-_!#$%&*+/?=') {
      const b = document.createElement('button'); b.textContent = ch;
      b.onclick = () => append(b.textContent); grid.append(b);
    }
    const [caps,space,del,done] = d.querySelectorAll('.row button');
    caps.onclick = () => { shift = !shift; for(const b of grid.children) b.textContent = shift ? b.textContent.toUpperCase() : b.textContent.toLowerCase(); };
    space.onclick = () => append(' ');
    del.onclick = () => { draft = draft.slice(0,-1); paint(); };
    done.onclick = () => { input.value=draft; d.close(); input.dispatchEvent(new Event('input',{bubbles:true})); input.dispatchEvent(new Event('change',{bubbles:true})); };
    d.onclose = () => d.remove();
    document.body.append(d); paint(); d.showModal();
  }
  function input(pad,now) {
    const held = i => !!pad.buttons[i]?.pressed;
    const prev = activePad?.index === pad.index ? activePad.keys : [];
    activePad = {index:pad.index,keys:pad.buttons.map(b => b.pressed)};
    const tap = i => held(i) && !prev[i];
    const axis = i => Math.abs(pad.axes[i] || 0) > .27 ? pad.axes[i] : 0;
    let x = held(14) ? -1 : held(15) ? 1 : Math.abs(axis(0))>.55 ? Math.sign(axis(0)) : 0;
    let y = held(12) ? -1 : held(13) ? 1 : Math.abs(axis(1))>.55 ? Math.sign(axis(1)) : 0;
    if (x && y) { if (Math.abs(axis(0))>Math.abs(axis(1))) y=0; else x=0; }
    const dir = x || y ? x+','+y : '', moved = dir && (dir!==direction || now>=nextMove);
    if (moved) nextMove = now + (dir===direction ? 105 : 330);
    direction = dir;
    const padMode = document.body.classList.contains('using-pad');
    const root = scope(), show = root.id==='show', modal = root.id==='modal';
    if (editing && (!editing.isConnected || editing !== document.activeElement)) editing=null;
    const hint = editing ? `<span>${P('ud')} Change</span><span>${P('x')}${P('o')} Finish</span>` :
      `<span>${P('x')} Select</span><span>${P('o')} Back</span>`+(show||!tracker?'':`<span>${P('s')} Tracker</span>`)+(modal||show?'':`<span>${P('t')} Find</span>`)+
      (show?'':`<span>${P('l1')}${P('r1')} ${modal?'Tabs':'Sections'}</span><span>${P('l2')}${P('r2')} ${root.querySelector('.pager')?.getClientRects().length?'Pages':'Tabs'}</span>`)+(show&&!root.querySelector('.asc')||!show?`<span>${P('rs')} Scroll</span>`:'');
    if (hint!==lastGuide) {guide.innerHTML=hint;lastGuide=hint;}
    const action = [0,1,2,3,4,5,6,7,9].some(tap);
    if (!action && !moved && !axis(2) && !axis(3)) return;
    document.body.classList.add('using-pad');
    if (axis(2) || axis(3)) scroll(document.activeElement,root,axis(2),axis(3));
    if (!action && !moved) return;
    if (editing) {
      if (tap(1) || tap(0)) editing=null;
      else if (moved) adjust(editing,x || -y);
      return;
    }
    if (tap(1)) {
      if (root.open) root.close();
      else if (show) { if (Show.skip) Show.skip(); else Array.from(root.querySelectorAll('.sui button')).find(e => /^(done|back|leave|exit|continue|decide later|return)$/i.test(e.textContent.trim()))?.click(); }
      else if (modal) CourtUI.back();
      else if (S?.started) {
        const parent = SUB[view];
        if (parent && parent !== view) go(parent);
        else if (view!=='home') go('home');
        else focus($('#top [aria-current]'));
      }
      return;
    }
    if (!show && !root.open && (tap(4)||tap(5)||tap(6)||tap(7))) return cycle(root,tap(4)||tap(6)?-1:1,tap(4)||tap(5));
    // The same button opens the tracker over the game and closes it, also with a window open.
    if (tap(2) && !show && tracker && S?.started) return A.openTracker();
    if (root===document.body && S?.started) {
      if (tap(3)) return A.find();
      if (tap(9)) return focus($('#top [aria-current]'));
    }
    if (show && tap(0) && Show.skip) return Show.skip();
    const list = targets(root);
    if (!list.length) { if (show && tap(0) && Show.click) Show.click({target:root}); return; }
    const wasFocused = list.includes(document.activeElement), el = current(root,list);
    if (!el || !padMode && !wasFocused) return;
    if (moved) return move(el,list,x,y);
    if (!tap(0)) return;
    if (el.matches('.move-field select')) el.parentElement.querySelector('button').click();
    else if (el.matches('select,input[type=range],input[type=number]')) editing=el;
    else if (el.matches('textarea,input:not([type=checkbox],[type=radio],[type=button],[type=file],[type=submit])')) keyboard(el);
    else el.click();
  }
  function stop() { activePad=null; editing=null; direction=''; document.body.classList.remove('using-pad'); }
  window.addEventListener('pointerdown',stop);
  window.addEventListener('blur',stop);
  window.addEventListener('gamepaddisconnected',stop);
  function frame(t) {
    requestAnimationFrame(frame);
    if (document.hidden || !document.hasFocus() || !S) return;
    const pads=Array.from(navigator.getGamepads()).filter(p=>p && p.connected && p.mapping==='standard');
    const pad=pads.find(p=>p.buttons.some(b=>b.pressed)||p.axes.some(a=>Math.abs(a)>.35)) || pads.find(p=>p.index===activePad?.index) || pads[0];
    if (pad) {
      input(pad,t);
      if (document.body.classList.contains('using-pad') && (document.activeElement === document.body ||
          document.activeElement.matches('[role=dialog],.fc.on:not(.opc,.selectable),.ac.on'))) {
        const root = scope();
        if (root !== document.body || !$('#main').inert) current(root,targets(root));
      }
    }
  }
  requestAnimationFrame(frame);
})();
