'use strict';
// This file is shared with the web companion by web/build_assets.py.
const CardView=(()=>{
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const GEMS = { bronze: ['Bronze', '#b0713c'], silver: ['Silver', '#b9c0c9'], gold: ['Gold', '#e3b341'], emerald: ['Emerald', '#2fbf71'], sapphire: ['Sapphire', '#3f7df0'], ruby: ['Ruby', '#e03350'], amethyst: ['Amethyst', '#a45cf0'], diamond: ['Diamond', '#8fdcff'], pink: ['Pink Diamond', '#ff6fc0'], opal: ['Galaxy Opal', '#c9a7ff'], dark: ['Dark Matter', '#8a3df5'], fa: ['Free Agent', '#9fb3c8'] };
const GO = Object.keys(GEMS).filter(g => g !== 'fa'), POS = ['PG', 'SG', 'SF', 'PF', 'C'];
const TEX = { gold: 'gem', emerald: 'gem', sapphire: 'gem', ruby: 'gem', amethyst: 'gem', diamond: 'diamond', pink: 'holo', opal: 'opal', dark: 'dark' };
const CATS = [['Finishing', 0, 16], ['Shooting', 16, 32], ['Playmaking', 32, 48], ['Defense', 48, 64]], LV = [['Hall of Fame', '#b06cff'], ['Gold', '#f0c040'], ['Silver', '#c8d0da'], ['Bronze', '#c07f4a']];
const ATG = [['Shooting', [5, 6, 7, 8, 31, 32]], ['Inside', [0, 22, 23, 4, 3, 2, 1, 35]], ['Playmaking', [25, 9, 11, 36, 10]], ['Athleticism', [24, 26, 27, 28, 29, 30]], ['Defense', [14, 15, 21, 16, 17, 19, 18, 20]], ['Rebounding', [12, 13]], ['Other', [33]]];
const AG2 = [['Shooting', ['Lower Base', 'Upper Release', 'Release Timing', 'Contested', 'Free Throw', 'Leaner', 'Spin Jumper', 'Hop Jumper']], ['Dribble', ['Dribble Style', 'Triple Threat Style', 'Signature Size Up', 'Size Up Escape Packages', 'Moving Crossover', 'Moving Behind The Back', 'Moving Stepback', 'Moving Spin', 'Moving Hesitation']], ['Post', ['Post Fade', 'Post Hook', 'Post Hop Shot', 'Post Spin Shot']], ['Other', ['Motion Style', 'Dominant Hand', 'Dominant Dunk Hand', 'Layup Package']]];
const COURT = ['0,0 0,175 40,150 20,130 20,0', '20,0 20,130 40,150 90,115 70,95 70,0', '70,0 70,95 103,127 140,60 125,45 125,0', '103,127 140,60 160,60 197,127 150,143', '230,0 230,95 197,127 160,60 175,45 175,0', '40,150 90,115 112,133 125,140 105,190 80,180', '105,190 125,140 150,143 175,140 195,190 150,201', '260,150 210,115 188,133 175,140 195,190 220,180', '125,0 175,0 175,45 150,62 125,45', '280,0 280,130 260,150 210,115 230,95 230,0', '300,0 300,175 260,150 280,130 280,0', '0,175 0,250 80,250 105,190 80,180 40,150', '80,250 220,250 195,190 150,201 105,190', '300,175 300,250 220,250 195,190 220,180 260,150'];
function zones(e) { if (!e || !e.hz) return ''; return `<h3 class="mt">Hot zones</h3><svg viewBox="0 0 300 250" role="img" aria-label="Hot zones: ${[...e.hz].filter(x => x === '2').length} hot, ${[...e.hz].filter(x => x === '0').length} cold" style="width:100%;margin-top:8px;display:block">${COURT.map((p, i) => `<polygon points="${p}" fill="${['#2f86e8', '#1b1f3d', '#ff5a3c'][e.hz[i]]}" stroke="#ffffff66" stroke-width="1.2"/>`).join('')}</svg><p style="font-size:13px">Red is hot, blue is cold.${e.ez ? '' : ' From the closest version.'}</p>`; }

// Keep the generated face visible until the correct edition has decoded.
// Browser HTTP caching handles the image bytes. Never cache an opaque error body.
function picture(url,id,big=false) {
  if(view.painted)return '';   // the desktop app paints the card itself, the same one the game shows
  const small=window.cardThumbnails?.[id];
  let large;
  try {
    if(typeof url==='string' && !/\s/.test(url) && url.startsWith('https://img.2kdb.net/') &&
      'K'+decodeURIComponent(url).match(/\/(23\d{3,7})\.(?:jpg|jpeg|png|webp)(?:\?|$)/i)?.[1]===id) large=url;
  } catch {}
  const links=[...new Set((big?[large,small]:[small,large]).filter(Boolean))];
  return links.length?'<img class="await-art" alt="" data-picture="'+esc(links.join(' '))+'" referrerpolicy="no-referrer">':'';
}
const pending=new Set(), failed=new Map(), active=new Map();
let busy=0;
// When 2KDB turns picture after picture away, leave it alone for five minutes instead of asking for every card.
let refused=0, restUntil=0;
const online=src=>src.startsWith('https://img.2kdb.net/');
function fetchPicture(src) {
  if(active.has(src))return active.get(src);
  if(online(src) && Date.now()<restUntil)return Promise.resolve(false);
  const img=new Image();
  img.referrerPolicy='no-referrer';
  const work=new Promise(resolve=>{
    const finish=ok=>{
      clearTimeout(timer);
      img.onload=img.onerror=null;
      if(!ok){failed.set(src,Date.now()+60000);img.removeAttribute('src');}
      if(online(src)){if(ok)refused=0;else if(++refused>=8){refused=0;restUntil=Date.now()+300000;}}
      resolve(ok);
    };
    const timer=setTimeout(()=>finish(false),12000);
    img.onerror=()=>finish(false);
    img.onload=()=>finish(img.naturalWidth>0 && img.naturalHeight>0);
    img.src=src;
  }).finally(()=>active.delete(src));
  active.set(src,work);
  return work;
}
async function loadPicture(el){
  const badge=el.hasAttribute('data-badge-src');
  const links=badge?[el.dataset.badgeSrc].filter(Boolean):el.dataset.picture.split(' ');
  const key=badge?el.dataset.iconKey:el.closest('[data-id]')?.dataset.id;
  const local=await Artwork.get(key).catch(()=>null);
  const objectURL=local?URL.createObjectURL(local):null;
  if(objectURL)links.unshift(objectURL);
  try{
    for(const src of links){
      if(!el.isConnected)return;
      if(src!==objectURL && (failed.get(src)>Date.now() || !await fetchPicture(src)))continue;
      if(!el.isConnected)return;
      el.src=src;
      try{await el.decode();}catch{continue;}
      if(!el.isConnected)return;
      if(badge){
        el.className='badge-emblem db-icon';
        el.previousElementSibling?.remove();
      }else{el.className='art';el.parentElement.querySelector('canvas.made')?.remove();}
      viewport.unobserve(el);
      delete el.dataset.picture;
      delete el.dataset.badgeSrc;
      return;
    }
    el.removeAttribute('src');
    el.dataset.unavailable='1';
    if(!badge && typeof GameArt!=='undefined')GameArt.missing(el);
  }finally{if(objectURL)URL.revokeObjectURL(objectURL);}
}
function pump(){
  while(busy<6 && pending.size){
    const el=pending.values().next().value;
    pending.delete(el);
    if(!el.isConnected || el.dataset.fetching)continue;
    el.dataset.fetching='1';
    busy++;
    loadPicture(el).finally(()=>{delete el.dataset.fetching; busy--;pump();});
  }
}
const viewport=new IntersectionObserver(entries=>{
  for(const {target:el,isIntersecting} of entries){
    if(isIntersecting && (el.dataset.picture||el.dataset.badgeSrc))pending.add(el);
    else pending.delete(el);
  }
  pump();
},{rootMargin:'180px'});
const selector='img[data-picture],img[data-badge-src]';
function observePictures(node,add){
  if(node.nodeType!==1)return;
  const visit=el=>{
    if(add)viewport.observe(el);
    else {viewport.unobserve(el);pending.delete(el);}
  };
  if(node.matches(selector))visit(node);
  node.querySelectorAll(selector).forEach(visit);
}
new MutationObserver(records=>{
  for(const r of records){
    r.removedNodes.forEach(n=>observePictures(n,false));
    r.addedNodes.forEach(n=>observePictures(n,true));
  }
}).observe(document.documentElement,{childList:true,subtree:true});
function retryPictures(again=true){
  if(again)refused=restUntil=0;
  failed.clear();
  document.querySelectorAll('img[data-unavailable]').forEach(el=>{
    delete el.dataset.unavailable; viewport.unobserve(el); viewport.observe(el);
  });
}
window.addEventListener('online',()=>retryPictures());
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden && navigator.onLine && [...failed.values()].some(t=>t<=Date.now()))retryPictures(false);
});
function badgeImage(i,l,name){
  const src=!view.localBadges&&window.badgeLinks?.[name]||'';   // the installed game's own icon comes first
  return emblem(i,l)+(window.badgeLinks?'<img class="await-art" alt="" data-icon-key="'+Artwork.slug(name)+'" data-level="'+l+'" data-badge-src="'+esc(src)+'" referrerpolicy="no-referrer">':'');
}
// A long last name gets smaller letters instead of losing its end.
const long=s=>s.length>8?' style="--s:'+(8.4/s.length).toFixed(2)+'"':'';
const SEAL={oo:'Original Owner',na:'cannot be auctioned'};
function face(c,o={}) {
  const {n=0,col=GEMS[c.g][1],i=c.n.indexOf(' '),gi,ev,up1}=o;
  return `<button class="card ${up1 ? 'lifted' : ''} ${TEX[c.g] === 'gem' ? 'tint' : ''} ${GO.indexOf(c.g) >= 7 ? 'foil f-' + c.g : ''} ${o.holo ? 'holo' : ''} ${o.trip ? 'trip' : ''} ${o.grade ? 'slabbed' : ''} ${o.sm ? 'sm' : ''} ${o.cls || ''}" ${o.desktop?'data-a="'+(o.a || 'view')+'"':'data-do="cardDetails"'} data-id="${esc(c.id)}" ${o.x || ''} aria-label="${esc(c.n)}, ${c.o} overall, ${GEMS[c.g][0]}${o.holo ? ', Holo' : ''}${o.grade ? ', graded ' + o.grade[0] : ''}${o.seal ? ', ' + SEAL[o.seal] : ''}${o.trip ? ', on an exhibition' : ''}" style="--c:${col};${o.desktop && TEX[c.g] ? `--tex:url(art/tex_${TEX[c.g]}.jpg)` : ''}">
  <span class="num">${c.j}</span>${o.desktop?`<img class="logo" alt="" src="art/${c.t < 30 ? 'logo' + c.t : 'myteam'}.png">`:''}<span class="ov">${c.o}</span><span class="po">${POS[c.p]}${c.q != null ? '/' + POS[c.q] : ''}</span>${!o.desktop || ['bronze', 'silver'].includes(c.g) ? '' : `<img class="gem" alt="" src="art/gem_${gi}.png">`}
  <span class="nm"><small>${esc(i < 0 ? '' : c.n.slice(0, i))}</small><b${long(i < 0 ? c.n : c.n.slice(i + 1))}>${esc(i < 0 ? c.n : c.n.slice(i + 1))}</b><i>${esc(o.set)}</i></span>${picture(o.art,c.id,o.cls==='big')}${o.scanned?'<span class="scanned-tag">✓</span>':''}${up1 ? `<span class="lift"><b>${c.o}</b>${c.lift ? 'Duo' : 'Evolved'}</span>` : ''}${ev ? `<span class="bolts" aria-label="Evolution ${ev.l} of ${ev.s.length}">${ev.s.map((_, i) => `<i class="${i < ev.l ? 'on' : ''}"></i>`).join('')}</span>` : ''}${o.holo ? '<i class="hl a"></i><i class="hl b"></i><i class="hl f"></i>' : ''}${o.seal ? `<i class="seal ${o.seal}"></i>` : ''}${o.trip ? '<i class="trp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c3.200 2.700 4 5.700 4 9s-.8 6.300-4 9c-3.200-2.700-4-5.700-4-9s.8-6.300 4-9"/></svg>Away</i>' : ''}${o.grade ? `<i class="gls"></i><span class="slb" style="--g:${o.grade[1]}"><b>${Grade.NAME[o.grade[0]]}</b><em>${Unbox.word(+o.grade[0])}</em></span>` : ''}${o.showCount && n > 1 ? `<span class="x">x${n}</span>` : ''}</button>`;
}
const head=(z,set,n)=>`<div class="sheet-label">${esc(set)} &nbsp; / &nbsp; ${n ? 'IN COLLECTION' : 'SCOUTING'}</div><h2>${esc(z.n)}</h2><div class="scout">${[7,23,24,18].map((k,i)=>`<span>${['3PT','DUNK','SPEED','BLOCK'][i]} <b>${z.a[k] ?? '–'}</b></span>`).join('')}</div>`;
const lvl = v => v >= 90 ? 'v4' : v >= 80 ? 'v3' : v >= 65 ? 'v2' : 'v1';
const up = v => v ? ` <em>+${Number(v)}</em>` : '';
// Original line marks in the project's fixed 64-slot roster order.
const marks=[
 'M5 19Q5 3 19 5L15 9M9 10L18 19M13 14L5 16', 'M4 18L13 9M6 4L8 9L3 8M16 3L17 7L21 8L17 10L16 14L14 10L10 8L14 7Z',
 'M20 5V19M15 12H3M9 6L3 12L9 18', 'M4 5L9 9L15 9L20 5L17 16L12 20L7 16ZM8 12H10M14 12H16',
 'M3 9Q12 0 21 9Q12 18 3 9ZM12 8V10M6 18Q12 13 18 18', 'M6 5H17V16H9M13 12L9 16L13 20M5 10V14',
 'M3 8H10L7 4M3 16H10L7 20M12 5L20 12L12 19', 'M12 20L4 11Q1 2 12 7Q23 2 20 11ZM5 12H10L12 9L14 14L16 12H19',
 'M4 18L17 5M7 5L17 15M14 4L20 10M5 14L9 18','M4 20L20 4L16 17L11 13L7 18M4 10L8 6',
 'M4 5H14V12H4ZM9 12L18 21M15 4L20 9', 'M3 12Q4 2 14 6Q23 10 18 17Q12 23 8 16L14 15L11 11',
 'M4 6H20L16 18H8ZM7 10L15 17M17 10L9 17', 'M5 17Q11 3 19 12M6 20H18M13 6L17 4',
 'M5 14L12 6L19 14M5 20L12 12L19 20', 'M19 6Q6 2 7 9T16 14Q20 21 5 18',
 'M6 6Q22 3 13 12Q23 20 6 18M10 12H14','M14 3L5 14H11L9 21L19 9H13Z',
 'M3 9L6 15H10L12 11L14 15H18L21 9ZM7 7H17','M3 6L8 11L3 16M11 5L19 12L11 19M20 4V8',
 'M6 4L20 18M4 6L18 20M6 16L16 6M4 20L8 20','M12 5A7 7 0 1 0 12.1 5M12 8V12L15 14M10 2H14',
 'M6 5V11H12M6 11Q13 1 19 12Q19 20 8 19','M5 4V19H20M10 4Q10 14 20 14',
 'M12 5A7 7 0 1 0 12.1 5M2 12H8M16 12H22M12 2V8M12 16V22','M4 12L10 18L20 5M4 6L9 11',
 'M4 17L8 5L12 13L16 5L20 17M5 19H19','M4 19Q5 3 20 5M14 3L20 5L17 10M8 19H19',
 'M4 18V8H20V18M8 18V13Q12 9 16 13V18','M4 7Q10 1 14 8T20 12M4 14Q10 8 14 15T20 19',
 'M3 12H21M7 8L3 12L7 16M17 8L21 12L17 16','M4 17V12M9 17V8M14 17V4M19 17V10',
 'M4 5L12 10L8 14L19 19M16 4L15 8M6 16L4 20','M12 4A8 8 0 1 0 12.1 4M12 8A4 4 0 1 0 12.1 8M6 6L9 9M15 15L18 18',
 'M4 20L18 6M11 5L19 5L19 13M4 12L8 8','M6 5L11 10L6 15L12 20M18 5L13 10L18 15',
 'M4 5L19 19M4 19L19 5M4 5H9M19 5V10','M3 14L9 8L12 11L20 4M15 4H20V9M5 19H19',
 'M4 17L4 7L9 12L12 5L15 12L20 7L20 17ZM6 20H18','M4 7Q11 1 12 12Q13 23 20 17M4 17Q11 23 12 12Q13 1 20 7',
 'M4 6L11 12L4 18M12 6L19 12L12 18','M6 18V9L3 12M16 5V18L20 14M12 9V12',
 'M3 15L21 5L13 15L9 19L8 15ZM8 15L15 10','M4 6H12V18H4ZM15 9L20 12L15 15',
 'M5 17L15 4L13 12H20L9 20L11 14Z','M4 9H20V19H4ZM12 9V19M6 5Q10 1 12 9Q14 1 18 5L12 9',
 'M5 10H19V19H5ZM8 10V7Q12 0 16 7V10M12 13V16','M5 4H9V8H5V16H9V20H5M19 4H15V8H19V16H15V20H19',
 'M12 4V20M4 13Q12 26 20 13M7 9H17M10 4H14','M8 4L6 15L13 20L19 17L12 12L13 4M8 9H12',
 'M4 17L10 11L13 14L20 6M4 6H10V9','M3 8H9M2 13H7M10 18L17 5L20 16L12 14',
 'M9 5H4V19H9M15 5H20V19H15M8 12H16','M5 11V6M9 11V4M13 11V5M17 12V7L17 17L11 20L4 14',
 'M3 6L9 12L3 18M20 6L14 12L20 18M12 4V8','M3 6L10 11L6 13ZM21 6L14 11L18 13ZM8 17H16',
 'M4 9H20M4 15H20M8 5L16 19M16 5L8 19','M5 19Q7 7 19 7L14 3M5 9V5M16 14H20V19',
 'M5 4H19V11Q19 16 12 20Q5 16 5 11ZM12 8V14','M8 4H16L8 8L16 12L8 16H16M12 16V21',
 'M4 18L9 4L18 8L19 16L15 12L12 19M10 9H11','M4 4H20V20H4ZM8 16L16 8M8 8L16 16',
 'M4 12Q12 4 20 12M6 12V18H18V12M12 11V4L8 7M12 4L16 7','M4 6H20V18H4ZM4 12H20M12 6V12M8 12V18M16 12V18'
];
function emblem(i,l){
 const color=LV[4-l]?.[1]||'#697088';
 return `<svg data-mark="${i}" data-level="${l}" class="badge-emblem" aria-hidden="true" viewBox="0 0 48 52" style="--metal:${color}"><path fill="var(--metal)" d="M24 1L46 9V31L24 51L2 31V9Z"/><path fill="#111328" d="M24 5L42 12V30L24 45L6 30V12Z"/><path fill="var(--metal)" opacity=".28" d="M24 5L42 12V30L24 45Z"/><path transform="translate(9 9) scale(1.25)" stroke="${l?'white':'#aaaac0'}" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.1" fill="none" d="${marks[i]}"/></svg>`;
}
// The rendered 2K23 pages suppress all Gold upgrades and omit Glove.
function eligibility(c,u){
  if(!u||c.g==='gold'||c.g==='fa')return '';
  return u.slice(0,53)+'0'+u.slice(54);
}
function badges(c,names,flags='',action=false){
 const levels=c.b||'0'.repeat(64),counts=[4,3,2,1].map(l=>levels.split(l).length-1);
 const cells=CATS.map(([title,a,b])=>{
  const rows=Array.from({length:b-a},(_,j)=>a+j).sort((i,j)=>levels[j]-levels[i]||names[i].localeCompare(names[j]));
  return '<h3>'+title+' · '+rows.filter(i=>+levels[i]).length+'</h3><div class="badge-list">'+rows.map(i=>{
   const l=+levels[i],can=flags[i]==='1'&&l<4,tag=can&&action?'button':'div';
   const tier=LV[4-l]?.[0]||(can?'Add badge':'Locked');
   const arrow=can?'<svg class="up-arrow" viewBox="0 0 24 24" aria-label="Upgradeable"><path d="M4 12L12 4L20 12M4 20L12 12L20 20"/></svg>':'';
   return `<${tag} class="badge-cell ${l?'has':'absent'}" title="${esc(names[i])} · ${tier}${can?' · Upgradeable':''}" ${tag==='button'?'data-a="equip" data-id="'+esc(c.id)+'" data-badge="'+i+'"':''}><span>${badgeImage(i,l,names[i])}${arrow}</span><b>${esc(names[i])}</b><small style="color:${LV[4-l]?.[1]||'#a6a5bd'}">${tier}</small></${tag}>`;
  }).join('')+'</div>';
 }).join('');
 return '<div class="badge-wall"><div class="badge-counts">'+LV.map(([name,col],i)=>'<span style="color:'+col+'">'+counts[i]+' '+name+'</span>').join('')+'</div><p>Green arrows mark badges you can add or upgrade.'+(window.MTWeb?' Badge cards are used in the Windows app.':action?' Select one to view your badge cards.':'')+'</p>'+cells+'</div>';
}
function ratings(c,ATT,boost){
  const bo=boost||{a:{},b:{}};
  return `<div class="attrs cv-stats">${ATG.map(([n, l]) => `<div><h3>${n}<b>${Math.round(l.reduce((t, i) => t + (+c.a[i] || 0), 0) / l.length)}</b></h3>${l.map(i => `<div class="at ${lvl(c.a[i])}" style="--v:${+c.a[i] || 0}"><span>${ATT[i]}${up(bo.a[i])}</span><b>${c.a[i]}</b></div>`).join('')}</div>`).join('')}</div>`;

}
function tendencies(values){
const TL=Object.keys(values);
const TG = [['Defense', ['Crash', 'Pass Interception', 'On Ball Steal', 'Contest Shot', 'Block Shot', 'Foul', 'Hard Foul', 'Take Charge']], ['Isolation', ['Triple Threat Pump Fake', 'Triple Threat Jab Step', 'Triple Threat Idle', 'Triple Threat Shoot', 'Setup With Sizeup', 'Setup With Hesitation', 'No Setup Dribble', 'Drive', 'Attack Strong On Drive', 'Drive Right', 'Dish To Open Man']], ['Passing', ['Flashy Pass', 'Alley Oop Pass']], ['Playbook', ['Spot Up Drive', 'Off Screen Drive', 'Touches', 'Post Up', 'Roll Vs Pop', 'Transition Spot Up', 'Iso Vs Elite Defender', 'Iso Vs Good Defender', 'Iso Vs Average Defender', 'Iso Vs Poor Defender', 'Play Discipline']],
  ['Dribble moves', TL.filter(l => /^(Driving (Cross|Spin|Step|Half|Double|Behind|Dribble|In )|No Driving)/.test(l))], ['Post', TL.filter(l => /Post |From Post|Step Through/.test(l) && l !== 'Post Up')]]; TG.push(['Shooting', TL.filter(l => !TG.some(g => g[1].includes(l)))]);

return '<div class="attrs cv-stats">'+TG.map(([title,list])=>{
  const rows=list.filter(name=>Number.isFinite(values[name])).map(name=>`<div class="at vt" style="--v:${values[name]}"><span>${esc(name)}</span><b>${values[name]}</b></div>`).join('');
  return rows?'<div><h3>'+title+'</h3>'+rows+'</div>':'';
}).join('')+'</div>';
}
const view={retryPictures,long,eligibility,badges,emblem,GEMS,GO,POS,TEX,face,picture,head,ratings,zones,tendencies,moves:AG2};
return view;
})();
