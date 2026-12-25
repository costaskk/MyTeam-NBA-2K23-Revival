'use strict';
const CourtUI = (() => {
  const layer = $('#modal'), main = $('#main'), top = $('#top');
  let opener, outside = false;
  function open(m) {
    if (!opener) opener = document.activeElement;
    const box = m.firstElementChild, heading = box.querySelector('h1,h2,h3');
    box.setAttribute('aria-label', heading?.textContent || 'MyTEAM');
    if (!m.dataset.lock) {
      const rail = document.createElement('div');
      rail.className = 'dialog-head';
      rail.innerHTML = '<span></span><button data-a="close" aria-label="Close dialog">×</button>';
      rail.firstChild.textContent = box.querySelector('.detail') ? 'PLAYER PROFILE' :
        box.querySelector('.cloud-start') ? '' : box.querySelector('[id^=cloud-],.cloud-action-dialog') ? 'AUCTION HOUSE' : 'MYTEAM REVIVAL';
      box.prepend(rail);
      if (box.querySelector('.cloud-action-dialog,#cloud-list-start,#cloud-bid-max,[data-a=wipe],[data-a=closeplay],[data-a=batchgo],[data-a=coachall2]')) box.classList.add('compact');
    }
    main.inert = top.inert = true;
    box.focus({preventScroll:true});
    const card = box.querySelector('.player-sheet');
    if (card) card.querySelector('[data-a=nop]')?.setAttribute('tabindex','-1');
  }
  new MutationObserver(() => {
    if (!layer.hidden) return;
    main.inert = top.inert = false;
    const prev = opener;
    opener = null;
    layer.dataset.lock = '';
    if (prev?.isConnected && !$('#show:not([hidden])')) prev.focus({preventScroll:true});
  }).observe(layer, {attributes:true,attributeFilter:['hidden']});
  function close() {
    // Browsing details shouldn't rebuild the listing, lose filters or reset scroll.
    if (layer.hidden) return;
    if (layer.querySelector('.detail,.cloud-action-dialog,#cloud-bid-max,#cloud-list-start,#fz') ||
        (!layer.dataset.lock && !layer.querySelector('.result-title,.fin2,.fin,#exitb,[data-a=exitgame]'))) {
      layer.hidden = true;
    } else go(view);
  }
  function back() {
    if (confirmBox.open) return confirmBox.close();
    if (!layer.hidden && !layer.dataset.lock) close();
  }
  layer.addEventListener('pointerdown', e => { outside = e.target === layer; });
  layer.addEventListener('click', e => {
    if (outside && e.target === layer) back();
    outside = false;
  });
  const confirmBox = document.createElement('dialog');
  confirmBox.className = 'trade-review';
  confirmBox.setAttribute('aria-labelledby','review-title');
  document.body.append(confirmBox);
  let onBackdrop = false;
  function backdrop(e) {
    const r = confirmBox.getBoundingClientRect();
    return e.target === confirmBox && (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom);
  }
  confirmBox.onpointerdown = e => { onBackdrop = backdrop(e); };
  confirmBox.onclick = e => { if (onBackdrop && backdrop(e)) confirmBox.close(); onBackdrop = false; };
  function review(title, item, amount, accept, fn) {
    if (confirmBox.open) return;
    confirmBox.innerHTML = '<div class="eyebrow">MYTEAM &nbsp; / &nbsp; TRANSACTION</div><h2 id="review-title"></h2><p></p><div class="ledger"><span></span><b></b></div><div class="row"><button autofocus>Cancel</button><button class="go"></button></div>';
    const get = s => confirmBox.querySelector(s);
    get('h2').textContent = title;
    get('p').textContent = item;
    get('.ledger').hidden=amount==null;
    get('.ledger span').textContent = amount > 0 ? 'You receive' : 'Price';
    get('.ledger b').textContent = fmt(Math.abs(amount)) + ' MT';
    get('button').onclick = () => confirmBox.close();
    get('.go').textContent = accept;
    get('.go').onclick = () => { if (!confirmBox.open) return; confirmBox.close(); fn(); };
    confirmBox.showModal();
  }
  // Wrap the action, not the DOM event. Pack rebuys also use this path.
  for (const key of ['quick','cloudQuickSell','bid','cloudBuy','buy','buyreal','dupes']) {
    const original = A[key];
    A[key] = el => {
      const d = el.dataset, run = () => original(el);
      if (key === 'dupes') {
        let amount = 0, count = 0;
        for (const [id,n] of Object.entries(S.own)) if (n > 1 && BY[id]) {
          const k = Mark.read(id).slice(1).filter(m => !Mark.special(m)).length;   // Holo and graded copies stay
          amount += k * Math.round(price(BY[id]) * QS); count += k;
        }
        if (!count) return toast('No duplicates to sell.');
        return review('Sell all duplicates?', count + ' extra copies will leave your collection. Holo and graded ones stay.', amount, 'Sell duplicates', run);
      }
      if (key === 'quick' || key === 'cloudQuickSell') {
        const c = BY[d.id];
        if (!c || !S.own[c.id]) return;
        return review('Quick sell this card?', c.o + ' OVR · ' + c.n + ' · ' + (S.own[c.id] === 1 ? 'Last copy' : S.own[c.id] + ' owned') + (m => (/h/.test(m) ? ' · This copy is a Holo' : '') + (Mark.gradeOf(m) ? ` · Graded ${Mark.gradeOf(m)}` : ''))(Mark.at(c.id, Mark.spare(c.id))), Math.round(price(c)*QS), 'Sell one copy', run);
      }
      if (key === 'buyreal' || key === 'buy') {
        const promo = key === 'buyreal', p = promo ? pk(d.k) : PACKS.find(x => x.id === d.k);
        if (!p) return;
        return review('Open ' + p.n + '?', promo ? FORM[d.f][1](p) : p.k + ' cards', -(promo ? costs(p)[d.f] : p.c), 'Buy and open', run);
      }
      const l = key === 'bid' ? S.market.L[+d.i] : {id:d.card,p:+d.cost};
      if (!l || !BY[l.id]) return;
      const c = BY[l.id];
      return review('Buy this card?', c.o + ' OVR · ' + c.n + ' · ' + TH(c) + (/h/.test(l.m || '') ? ' · Holo' : '') + (Mark.gradeOf(l.m || '') ? ' · Graded ' + Mark.gradeOf(l.m) : ''), -l.p, 'Buy now', () => {
        if (key === 'bid' && S.market.L[+d.i] !== l) return toast('The market changed. Select the card again.',1);
        run();
      });
    };
  }
  return {open,close,back,review};
})();
