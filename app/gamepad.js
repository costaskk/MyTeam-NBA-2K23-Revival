'use strict';
// Standard Gamepad API. Only the focused launcher consumes input.
// The buttons of a PS5 controller as pictures: cross, circle, square, triangle, L1 to R3, the sticks, up and down.
const PadIcon = k => {
  const SH = {x:'<path d="M7 7L17 17M17 7L7 17"/>',o:'<circle cx="12" cy="12" r="5.700"/>',s:'<path d="M6.800 6.800H17.200V17.200H6.800Z"/>',t:'<path d="M12 5.600L18.200 16.400H5.800Z"/>'}, NM = {x:'Cross',o:'Circle',s:'Square',t:'Triangle',rs:'Right stick',ls:'Left stick',ud:'D-pad up and down',op:'Options',l1:'L1',r1:'R1',l2:'L2',r2:'R2',l3:'L3',r3:'R3'};
  const body = SH[k] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${SH[k]}</svg>` : k==='ud' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3H15V9H21V15H15V21H9V15H3V9H9Z"/><path class="f" d="M12 4.500L14 7.500H10ZM12 19.500L10 16.500H14Z"/></svg>' : k==='op' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8.500H17M7 12H17M7 15.500H17"/></svg>' : /s$/.test(k) ? `<i>${k[0].toUpperCase()}</i>` : k.toUpperCase();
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
  const usable = e => e && !e.matches(':disabled,[data-a=nop],.fc.on:not(.opc,.selectable),.ac.on,.wl2 .fc,[aria-disabled=true],.dead *') &&
    !e.closest('[inert],[hidden]') && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const targets = root => {
    const cut = root.id === 'show' && root.querySelector('.cut:not(.bye)'), L = Array.from((cut || root).querySelectorAll(selector)).filter(usable);
    // A sealed pack or box opens with the cross; its "Skip" button is only for the circle.
    return root.id === 'show' && Show.click && L.every(e => e.matches('[data-pad=o]')) ? [] : L;
  };
  // ---------- shortcuts ----------
  // Each screen says with data-pad which button presses what. The rest is found here: the green button of a window (triangle),
  // the other buttons of an opening, and the main action of a page (right stick pressed). Nothing that spends without asking.
  const KEY = {x:0,o:1,s:2,t:3,l1:4,r1:5,l2:6,r2:7,l3:10,r3:11};
  const ASKS = 'quick,cloudQuickSell,bid,cloudBuy,buy,buyreal,dupes'.split(','), MAIN = 'agall,domclaim,doors,vault,wheel,drop,badge,asc,free,freeD,opt,heldopen,login,setclaim,collclaim,missionClaim,takegoal,fest,agc,readnow,ingame,mode,go'.split(',');
  const label = e => Array.from(e.childNodes).filter(n => !(n.nodeType===1 && n.matches('.ps,small'))).map(n => n.nodeType===1 && n.querySelector('b') ? n.querySelector('b').textContent : n.textContent).join(' ').replace(/\s+/g,' ').trim();
  // These change or give away something for good, so they stay without a shortcut.
  const HEAVY = 'close,cloudUseRemote,cloudCreateListing,cloudPlaceBid,cloudStageAuction,evolve'.split(',');
  const free = e => !/\d ?(MT|tokens?)\b/.test(e.textContent) || /claim/i.test(e.dataset.a+e.textContent) || ASKS.includes(e.dataset.a);
  function shortcuts(root) {
    const M = {}, show = root.id==='show', cut = show && root.querySelector('.cut:not(.bye)'), can = e => usable(e) && !M[e.dataset.pad];
    for (const e of (cut || root).querySelectorAll('[data-pad]')) if ((root!==document.body || !e.closest('#modal,#show')) && can(e)) M[e.dataset.pad]=e;
    if (show && !cut) { const F = ['t','s','r3'].filter(k => !M[k]); for (const e of root.querySelectorAll('.sui button:not([data-pad])')) if (F.length && usable(e)) M[F.shift()]=e; }
    else if (root.open || root.id==='modal') { const e = M.t || root.matches('.pad-keys') ? null : Array.from(root.querySelectorAll('.go')).find(e => usable(e) && !HEAVY.includes(e.dataset.a) && (root.open || free(e))); if (e) M.t=e; }
    else if (root===document.body && S?.started && !M.r3) { const L = Array.from(document.querySelectorAll('#main .go,#main .wtb')).filter(e => usable(e) && free(e) && MAIN.includes(e.dataset.a)); L.sort((a,b) => MAIN.indexOf(a.dataset.a)-MAIN.indexOf(b.dataset.a)); if (L[0]) M.r3=L[0]; }
    return M;
  }
  // The picture of its button on everything that has a shortcut.
  function mark(M,root) {
    if (root===document.body) return;
    const on = new Map(Object.entries(M).map(([k,e]) => [e,k]));
    for (const i of root.querySelectorAll('button>.ps.pk-i')) if (!on.has(i.parentElement) || !i.classList.contains('p-'+on.get(i.parentElement))) i.remove();
    for (const [e,k] of on) if (!e.querySelector(':scope>.pk-i')) { e.insertAdjacentHTML('afterbegin',P(k)); e.firstElementChild.classList.add('pk-i'); }
  }
  const token = e => [e.id,e.tagName,e.dataset.a,e.dataset.k,e.dataset.i,e.dataset.id,e.dataset.f,e.dataset.l,e.dataset.t,e.name].join('|');
  const mem = {}; let map = {}, mapAt = 0, mapRoot, rootAt = 0, last, editing, nextMove = 0, direction = '', activePad, lastGuide = '';
  const remember = el => { if (el.closest('main') && document.body.classList.contains('using-pad')) mem[view]=token(el); last = {key:token(el),root:scope(),view,el}; if (el.matches('.fc,.ac,.dr')) last.box=el.getBoundingClientRect(); };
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
    const now = document.activeElement;
    // A card of the board that is turning keeps the cursor until it is gone.
    if (list.includes(now) || now.matches('.ac.lift')) return now;
    if (last?.root === root && last.view === view) {
      const match = list.find(e => token(e) === last.key);
      if (match) return focus(match);
      // A card that was just turned: on to the nearest one, the right one first.
      if (last.box && last.el.isConnected) {
        const c = r => [(r.left+r.right)/2,(r.top+r.bottom)/2], [u,v] = c(last.box), far = e => { const [x,y] = c(e.getBoundingClientRect()); return Math.hypot(x-u,y-v)+(x<u?9:0)+(y<v?9:0); };
        const near = list.filter(e => e.matches('.fc,.ac,.dr')).sort((a,b) => far(a)-far(b))[0];
        if (near) return focus(near);
      }
    }
    const back = root===document.body && mem[view] && list.find(e => e.closest('main') && token(e)===mem[view]);
    if (back) return focus(back);
    const start = root.querySelector('.player-sheet [aria-selected=true]') || list.find(e => e.matches('[data-start]')) || (root === document.body ? list.find(e => e.closest('main')) :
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
    if (best && best.closest('#show')) Snd.play('pack-select-card-generic',{v:.35,len:.25,fade:.12});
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
    caps.dataset.pad='l1'; space.dataset.pad='t'; del.dataset.pad='s'; done.dataset.pad='r2';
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
    const action = [0,1,2,3,4,5,6,7,9,10,11].some(tap);
    if (action || mapRoot!==root || now-mapAt>140) { if (mapRoot!==root) rootAt=now; map = shortcuts(root); mapAt=now; mapRoot=root; if (padMode) mark(map,root); }
    const seen = e => !!e?.getClientRects().length, pages = !show && seen(root.querySelector('.pager')), tabs = !show && Array.from(root.querySelectorAll('.tabs')).some(e => seen(e) && (root!==document.body || !e.closest('#modal')));
    const name = k => { const t = map[k] && label(map[k]); return t ? `<span>${P(k)} ${esc(t.length>26 ? t.slice(0,25)+'\u2026' : t)}</span>` : ''; };
    const hint = editing ? `<span>${P('ud')} Change</span><span>${P('x')}${P('o')} Finish</span>` :
      `<span>${P('x')} Select</span><span>${P('o')} Back</span>`+name('r3')+(modal||root.open?name('t'):'')+name('s')+(!modal&&!root.open&&tracker||modal&&tracker&&!map.s?`<span>${P('s')} Tracker</span>`:'')+(modal||root.open?'':`<span>${P('t')} Find</span>`)+
      (modal||root.open?'':`<span>${P('l1')}${P('r1')} Sections</span>`)+(pages||tabs?`<span>${P('l2')}${P('r2')} ${pages?'Pages':'Tabs'}</span>`:'')+`<span>${P('rs')} Scroll</span>`+(modal||root.open?'':`<span>${P('op')} Menu</span>`);
    if (hint!==lastGuide) {guide.innerHTML=hint;lastGuide=hint;}
    if (!action && !moved && !axis(2) && !axis(3)) return;
    document.body.classList.add('using-pad');
    if (axis(2) || axis(3)) scroll(document.activeElement,root,axis(2),axis(3));
    if (!action && !moved) return;
    if (editing) {
      if (tap(1) || tap(0)) editing=null;
      else if (moved) adjust(editing,x || -y);
      return;
    }
    if (tap(9) && modal && root.querySelector('.hub')) return CourtUI.back();
    if (tap(1)) {
      if (root.open) root.close();
      else if (show) Show.exit();
      else if (modal) CourtUI.back();
      else if (S?.started) {
        const parent = SUB[view];
        if (parent && parent !== view) go(parent);
        else if (view!=='home') go('home');
        else focus($('#top [aria-current]'));
      }
      return;
    }
    // The shortcuts of this screen come before the general ones.
    // A window that comes up under the thumb does not take that press.
    const fresh = (modal || root.open) && now-rootAt<500 && !root.matches('.pad-keys');
    if (fresh && (tap(2)||tap(3)||tap(11))) return;
    for (const k in map) if (k!=='o' && tap(KEY[k]) && usable(map[k])) { const e = map[k]; mapAt=0; e.click(); return; }
    if (!show && !root.open && (tap(4)||tap(5)||tap(6)||tap(7))) return cycle(root,tap(4)||tap(6)?-1:1,tap(4)||tap(5));
    // The same button opens the tracker over the game and closes it, also with a window open.
    if (tap(2) && !show && !root.open && tracker && S?.started) return A.openTracker();
    if (root===document.body && S?.started) {
      if (tap(3)) return A.find();
      if (tap(9)) return A.hub && !document.body.classList.contains('web') ? A.hub() : focus($('#top [aria-current]'));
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
