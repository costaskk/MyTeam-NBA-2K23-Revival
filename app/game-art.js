'use strict';
// The game's own player pictures on the cards. Every record of the roster names a head picture (g) and, for most players,
// a cut-out from a real game (r). The launcher reads them from the installed game; nothing is copied into the app or a release.
const GameArt=(()=>{
  const KEY='mt.gamePictures';
  let ready,here=null;
  // {g,r: numbers that exist, P: two numbers per roster record, V and T: every player's records and the team names, hook, have}
  function load(again){
    if(again)ready=null;
    return ready||=(async()=>{
      try{
        const x=await api('portraits');
        if(x.hook===undefined&&!(x.r||[]).length)return null;
        let P,V,T;
        try{const old=JSON.parse(localStorage.getItem(KEY));if(old&&old.sig===x.sig&&old.V)({P,V,T}=old);}catch{}
        if(!P){
          const file=await api('roster',undefined,true);
          P=[...Patch.portraits(file,pako)];({V,T}=Patch.people(file,pako));
          const sig=x.sig[0]==='-'||x.sig[0]==='0'?(await api('portraits')).sig:x.sig;
          try{localStorage.setItem(KEY,JSON.stringify({sig,P,V,T}));}catch{}
        }
        // Whose picture a number is. Face numbers are a list of their own: in this one they often belong to somebody else.
        const whose=new Map();for(const n in V)for(const [i] of V[n]){const id=P[i*2];if(id)whose.set(id,(whose.get(id)||new Set()).add(n));}
        return here={g:new Set(x.g||[]),r:new Set(x.r||[]),P,V,T,whose,hook:!!x.hook,have:x.have||{}};
      }catch{setTimeout(()=>{ready=null;},30000);return null;}
    })();
  }
  // The pictures of one record. The second number and the face number only count when they are this player's too.
  function own(I,c,i=Versions.record(c)){
    const L=Versions.list(c),mine=new Set(L.map(x=>I.P[x.i*2]).filter(Boolean)),f=L.find(x=>x.i===i)?.f||c.f;
    const out=i>=0?[I.P[i*2],mine.has(I.P[i*2+1])?I.P[i*2+1]:0]:[];
    return out.concat(mine.has(f)||!mine.size&&!I.whose.has(f)?f:0).filter(Boolean);
  }
  // The card's own version first, then others with the same face, then any of this player.
  function pick(I,c,i=Versions.record(c)){
    const L=Versions.list(c),f=(L.find(x=>x.i===i)||c).f,near=L.filter(x=>x.i!==i).sort((a,b)=>(b.f===f)-(a.f===f)||(b.j===c.j)-(a.j===c.j)).map(x=>I.P[x.i*2]).filter(Boolean);
    for(const list of [own(I,c,i),near])for(const k of 'rg'){const id=list.find(v=>I[k].has(v));if(id)return {k,id};}
    return null;
  }

  // BC3 to pixels. Small and exact, so it needs no graphics driver.
  function decode(b){
    const w=Math.sqrt(b.length),px=new Uint8ClampedArray(w*w*4),A=new Uint8Array(8),C=new Uint8Array(12);
    if(w%4)throw Error('Unknown picture size');
    for(let y=0,p=0;y<w;y+=4)for(let x=0;x<w;x+=4,p+=16){
      const a=A[0]=b[p],z=A[1]=b[p+1];
      if(a>z)for(let j=1;j<7;j++)A[j+1]=((7-j)*a+j*z)/7;
      else{for(let j=1;j<5;j++)A[j+1]=((5-j)*a+j*z)/5;A[6]=0;A[7]=255;}
      [b[p+8]|b[p+9]<<8,b[p+10]|b[p+11]<<8].forEach((v,i)=>{C[i*3]=(v>>11)*255/31;C[i*3+1]=(v>>5&63)*255/63;C[i*3+2]=(v&31)*255/31;});
      for(let k=0;k<3;k++){C[6+k]=(2*C[k]+C[3+k])/3;C[9+k]=(C[k]+2*C[3+k])/3;}
      let lo=b[p+2]|b[p+3]<<8|b[p+4]<<16,hi=b[p+5]|b[p+6]<<8|b[p+7]<<16,c=(b[p+12]|b[p+13]<<8|b[p+14]<<16|b[p+15]<<24)>>>0;
      for(let j=0;j<16;j++){
        const o=((y+(j>>2))*w+x+(j&3))*4,i=(c&3)*3;c>>>=2;
        let t;if(j<8){t=lo&7;lo>>=3;}else{t=hi&7;hi>>=3;}
        px[o]=C[i];px[o+1]=C[i+1];px[o+2]=C[i+2];px[o+3]=A[t];
      }
    }
    return new ImageData(px,w,w);
  }
  // A picture as a canvas, with the box its visible part fills and the column the body stands on.
  const kept=new Map();
  function picture(k,id,size){
    const key=k+id+'/'+size;
    if(kept.has(key)){const v=kept.get(key);kept.delete(key);kept.set(key,v);return v;}
    const work=(async()=>{
      const d=decode(await api(`player-art?k=${k}&id=${id}&s=${size}`,undefined,true)),w=d.width,cv=document.createElement('canvas');
      cv.width=cv.height=w;cv.getContext('2d').putImageData(d,0,0);
      let x0=w,x1=0,y0=w,y1=0,sum=0,n=0;
      for(let y=0;y<w;y+=2)for(let x=0;x<w;x+=2)if(d.data[(y*w+x)*4+3]>40){
        if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
        if(y<w*.5){sum+=x;n++;}
      }
      if(x1<=x0)throw Error('Empty picture');
      return {cv,k,x0,y0,w:x1-x0+2,h:y1-y0+2,mid:n?sum/n:(x0+x1)/2};
    })();
    kept.set(key,work);work.catch(()=>kept.delete(key));
    if(kept.size>160)kept.delete(kept.keys().next().value);
    return work;
  }
  async function of(c,size){const I=await load(),p=I&&pick(I,c);return p?picture(p.k,p.id,size).catch(()=>null):null;}
  // Draws the player into a card of W x H: a game shot from the top down to the knees, a head picture standing on the name.
  function stand(ctx,a,W,H){
    let s,x,y;
    if(a.k==='r'){
      s=Math.min(H*.98/a.h,W*1.5/a.w);s=Math.max(s,Math.min(H*.8/a.h,W*2/a.w));
      x=W*.53-a.mid*s;y=H*.085-a.y0*s;
      x=Math.min(x,W*.2-a.x0*s);x=Math.max(x,W*.82-(a.x0+a.w)*s);
    }else{s=Math.min(W*1.02/a.w,H*.62/a.h);x=W/2-(a.x0+a.w/2)*s;y=H*.76-(a.y0+a.h)*s;}
    ctx.imageSmoothingQuality='high';ctx.drawImage(a.cv,x,y,a.cv.width*s,a.cv.height*s);
  }

  // A version as the picker shows it: the player in action, and the head picture where the game has one.
  async function portrait(c,x){
    const I=await load();if(!I)return [];
    const id=I.P[x.i*2],has=id&&(I.r.has(id)||I.g.has(id)),p=has?null:pick(I,c,x.i),out=[];
    for(const [k,n] of has?['r','g'].filter(k=>I[k].has(id)).map(k=>[k,id]):p?[[p.k,p.id]]:[]){
      const a=await picture(k,n,256).catch(()=>null);if(!a)continue;
      const cv=document.createElement('canvas'),part=k==='r'?Math.min(a.h,Math.max(a.w,a.h*.62)):a.h;cv.width=200;cv.height=220;cv.className=k;
      const s=Math.min(200/a.w,216/part);cv.getContext('2d').drawImage(a.cv,100-(a.x0+a.w/2)*s,k==='r'?4-a.y0*s:220-(a.y0+a.h)*s,a.cv.width*s,a.cv.height*s);out.push(cv);
    }
    return out;
  }

  // ---------- the look of one card ----------
  const files={};
  const image=src=>files[src]||=new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src;});
  const GEMFILE={pink:'elite_diamond',opal:'elite_diamond',dark:'elite_diamond'};
  // Metal of the frame per level: light, middle, dark.
  const METAL={bronze:['#f0b98a','#a5683a','#4d2a12'],silver:['#ffffff','#a9b2bf','#4a515e'],gold:['#fff0b8','#dfa32c','#6d4308'],emerald:['#b9ffd8','#22a862','#0a4527'],sapphire:['#c3dbff','#2f6fe6','#0d2a73'],ruby:['#ffc2cb','#dc2645','#660a1c'],amethyst:['#ecd4ff','#9849ea','#3f1478'],diamond:['#ffffff','#86d6fb','#23688f'],pink:['#ffe3f3','#ff5fb8','#8d1c5e'],opal:['#ffffff','#c5a4ff','#4a63b8'],dark:['#f2d4ff','#8a3df5','#22074e'],fa:['#ffffff','#9fb3c8','#3c4a5a']};
  const TEAMC=[['#006bb6','#ed174c'],['#00471b','#eee1c6'],['#ce1141','#1a1a1a'],['#860038','#fdbb30'],['#007a33','#ba9653'],['#c8102e','#1d428a'],['#5d76a9','#12173f'],['#e03a3e','#26282a'],['#98002e','#f9a01b'],['#1d8ca0','#1d1160'],['#002b5c','#f9a01b'],['#5a2d81','#63727a'],['#006bb6','#f58426'],['#552583','#fdb927'],['#0077c0','#c4ced4'],['#00538c','#b8c4ca'],['#3a3a3a','#d8d8d8'],['#0e2240','#fec524'],['#002d62','#fdbb30'],['#0c2340','#c8102e'],['#c8102e','#1d42ba'],['#ce1141','#a1a1a4'],['#ce1141','#c4ced4'],['#4a5257','#c4ced4'],['#1d1160','#e56020'],['#007ac1','#ef3b24'],['#0c2340','#78be20'],['#e03a3e','#2a2a2a'],['#1d428a','#ffc72c'],['#002b5c','#e31837']];
  // The colours and pattern of the edition: the pack it came from, else the team, else the level.
  function theme(c){
    const n=SN(c),t=TH(c),w=typeof WRAP==='object'&&(WRAP[t]||WRAP[t.replace(/ \d$/,'')]||WRAP[Object.keys(WRAP).find(k=>k.length>3&&t.includes(k))]);
    if(w)return w;
    if(c.t<30&&/^('23 NBA|All-Time|Franchise|Current|Rewards)/.test(n))return [...TEAMC[c.t],n.startsWith('All-Time')?'dom_alltime':'arena_lights'];
    const m=METAL[c.g]||METAL.silver;return [m[1],m[2],{diamond:'tx_diamond',pink:'tx_foil',opal:'tx_opal',dark:'tx_nerve'}[c.g]||'tx_gem'];
  }
  // Art the player imported for this exact edition comes first.
  async function edition(c){const file=await Artwork.get(c.id).catch(()=>null);return file?createImageBitmap(file).catch(()=>null):null;}
  // The card's own picture on 2KDB as pixels, for the overlay and the portraits in the game. Only where 2KDB lets other pages use
  // its pictures: a refusal is taken as it is, the painted card stands in, and nothing more is asked for a while.
  let rest=0;
  async function online(c){
    const src=useWeb()&&Date.now()>rest&&window.cardThumbnails?.[c.id];if(!src)return null;
    const ok=await new Promise(done=>{const i=new Image(),t=setTimeout(()=>done(null),8000);i.crossOrigin='anonymous';i.referrerPolicy='no-referrer';i.onload=()=>{clearTimeout(t);done(i.naturalWidth>40?i:null);};i.onerror=()=>{clearTimeout(t);done(null);};i.src=src;});
    if(!ok)rest=Date.now()+600000;
    return ok?createImageBitmap(ok).catch(()=>null):null;
  }
  const cover=(ctx,i,x,y,w,h)=>{const s=Math.max(w/i.width,h/i.height);ctx.drawImage(i,x+(w-i.width*s)/2,y+(h-i.height*s)/2,i.width*s,i.height*s);};
  const mix=(a,p,b)=>`color-mix(in srgb,${a} ${p}%,${b})`;
  // One painter for the app, the matchup cards, the four-point call and the portraits inside the game.
  async function paint(c,H=512,web=null){
    const W=Math.round(H*2/3),cv=document.createElement('canvas'),ctx=cv.getContext('2d'),[,col]=GEMS[c.g]||GEMS.silver,[li,md,dk]=METAL[c.g]||METAL.silver,u=W/150,hi=GO.indexOf(c.g)>=7;
    const font=(n,x='')=>`${x} 700 ${n*u}px Bahnschrift,Oswald,"Arial Narrow",Arial,sans-serif`;
    cv.width=W;cv.height=H;ctx.beginPath();ctx.roundRect(0,0,W,H,8*u);ctx.clip();
    const art=await edition(c)||web;
    {const v=Versions.find(c);if(v)c=Object.assign({},c,{j:v.j===100?'00':v.j});}
    if(art){ctx.fillStyle='#0b0917';ctx.fillRect(0,0,W,H);cover(ctx,art,0,0,W,H);
      if(c.lift||c.base){ctx.fillStyle=col;ctx.fillRect(0,0,38*u,34*u);ctx.fillStyle='#0b0917';ctx.font=font(30);ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(c.o,19*u,18*u);}
      return cv;}
    const [A,B,t]=theme(c),[tex,foil,logo,gem,a]=await Promise.all([image(`look/fx/${t}.webp`),hi?image('look/fx/tx_holo.webp'):null,image(`art/${c.t<30?'logo'+c.t:'myteam'}.png`),['bronze','silver'].includes(c.g)?null:image(`art/gem_${GEMFILE[c.g]||c.g}.png`),of(c,H>330?512:256)]);
    const metal=(x0,y0,x1,y1)=>{const g=ctx.createLinearGradient(x0,y0,x1,y1);[[0,li],[.18,md],[.36,dk],[.5,md],[.6,li],[.72,md],[1,dk]].forEach(([p,k])=>g.addColorStop(p,k));return g;};
    // frame
    ctx.fillStyle=metal(0,0,W,H);ctx.fillRect(0,0,W,H);
    if(foil){ctx.globalAlpha=.55;ctx.globalCompositeOperation='overlay';cover(ctx,foil,0,0,W,H);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';}
    const b=4.5*u;ctx.fillStyle='#07060d';ctx.beginPath();ctx.roundRect(b-u,b-u,W-2*b+2*u,H-2*b+2*u,6*u);ctx.fill();
    ctx.save();ctx.beginPath();ctx.roundRect(b,b,W-2*b,H-2*b,5*u);ctx.clip();
    // stage
    const bg=ctx.createLinearGradient(0,0,W*.35,H);bg.addColorStop(0,mix(A,78,'#0b0917'));bg.addColorStop(.52,mix(B,72,'#0b0917'));bg.addColorStop(1,'#07060f');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    if(tex){ctx.globalCompositeOperation='overlay';ctx.globalAlpha=.8;cover(ctx,tex,0,0,W,H);ctx.globalCompositeOperation='screen';ctx.globalAlpha=.16;cover(ctx,tex,0,0,W,H);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';}
    const spot=ctx.createRadialGradient(W*.56,H*.32,0,W*.56,H*.32,W*.72);spot.addColorStop(0,mix(A,62,'#ffffff')+'');spot.addColorStop(.45,mix(A,45,'transparent'));spot.addColorStop(1,'transparent');ctx.globalAlpha=.6;ctx.fillStyle=spot;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;
    // cuts of light behind the player
    ctx.save();ctx.transform(1,0,-.42,1,H*.3,0);[[.5,.09,li,.2],[.64,.035,'#ffffff',.3],[.7,.16,md,.26]].forEach(([x,w,k,al])=>{ctx.globalAlpha=al;ctx.fillStyle=k;ctx.fillRect(W*x,0,W*w,H);});ctx.restore();ctx.globalAlpha=1;
    if(logo){const n=(a?104:98)*u,s=n/Math.max(logo.width,logo.height);ctx.globalAlpha=a?.34:1;if(!a){ctx.shadowColor='#000b';ctx.shadowBlur=14*u;}ctx.drawImage(logo,W*(a?.6:.52)-logo.width*s/2,H*(a?.27:.4)-logo.height*s/2,logo.width*s,logo.height*s);ctx.globalAlpha=1;ctx.shadowBlur=0;}
    if(c.j!==undefined&&c.j!==''){ctx.font=font(a?74:60,'italic');ctx.textAlign='right';ctx.textBaseline='alphabetic';ctx.lineWidth=1.3*u;ctx.strokeStyle=mix(li,70,'transparent');ctx.globalAlpha=a?.55:.4;ctx.strokeText(c.j,W-9*u,H*.6);ctx.globalAlpha=1;}
    if(a){ctx.save();ctx.shadowColor=mix(A,55,'#0b0917');ctx.shadowBlur=8*u;stand(ctx,a,W,H);ctx.restore();}
    const sh=ctx.createLinearGradient(0,H*.52,0,H);sh.addColorStop(0,'#07060f00');sh.addColorStop(.55,'#07060fd0');sh.addColorStop(1,'#07060f');ctx.fillStyle=sh;ctx.fillRect(0,H*.52,W,H*.48);
    // plate for the name
    const y0=H*.737,y1=H*.707;ctx.beginPath();ctx.moveTo(0,y0);ctx.lineTo(W*.52,y0);ctx.lineTo(W*.6,y1);ctx.lineTo(W,y1);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();
    const pl=ctx.createLinearGradient(0,y1,W,H);pl.addColorStop(0,mix(B,34,'#090812')+'');pl.addColorStop(1,'#090812');ctx.globalAlpha=.9;ctx.fillStyle=pl;ctx.fill();ctx.globalAlpha=1;
    ctx.beginPath();ctx.moveTo(0,y0);ctx.lineTo(W*.52,y0);ctx.lineTo(W*.6,y1);ctx.lineTo(W,y1);ctx.lineWidth=2*u;ctx.strokeStyle=metal(0,y0,W,y1);ctx.stroke();
    // edition strip
    const sy=H-b-15*u;ctx.fillStyle=metal(0,sy,W,sy+15*u);ctx.fillRect(0,sy,W,16*u);ctx.fillStyle='#ffffff2e';ctx.fillRect(0,sy,W,u);
    // number block
    const bw=44*u,bh=60*u;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(b+bw,0);ctx.lineTo(b+bw,bh-9*u);ctx.lineTo(b+bw-9*u,bh+b);ctx.lineTo(0,bh+b);ctx.closePath();ctx.fillStyle='#080711d9';ctx.fill();ctx.strokeStyle=metal(0,0,bw,bh);ctx.lineWidth=1.6*u;ctx.stroke();
    if(foil){ctx.globalCompositeOperation='screen';ctx.globalAlpha=.07;cover(ctx,foil,0,0,W,H);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';}
    const gl=ctx.createLinearGradient(0,0,W,H*.7);gl.addColorStop(.3,'#fff0');gl.addColorStop(.42,'#ffffff24');gl.addColorStop(.47,'#ffffff08');gl.addColorStop(.6,'#fff0');ctx.fillStyle=gl;ctx.fillRect(0,0,W,H);
    ctx.restore();
    ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillStyle='#fff';ctx.font=font(35);ctx.fillText(c.o,b+bw/2,35.5*u,bw-5*u);
    const pos=POS[c.p]+(c.q!=null?'/'+POS[c.q]:'');ctx.font=font(14);ctx.fillStyle=li;ctx.fillText(pos,b+bw/2,52*u,bw-6*u);
    if(gem)ctx.drawImage(gem,W-37*u,9*u,28*u,28*u*gem.height/gem.width);
    const i=c.n.indexOf(' '),first=i<0?'':c.n.slice(0,i),last=(i<0?c.n:c.n.slice(i+1)).toUpperCase();
    ctx.textAlign='left';ctx.fillStyle=li;ctx.font=font(11.5);ctx.fillText(first.toUpperCase(),11*u,y0+13*u,W*.8);
    ctx.fillStyle='#fff';let n=25;do ctx.font=font(n,'italic');while(ctx.measureText(last).width>W-21*u&&--n>12);ctx.fillText(last,10*u,sy-6*u-(25-n)*.25*u);
    ctx.textAlign='center';ctx.fillStyle=['silver','diamond','gold','fa','opal'].includes(c.g)?'#0b0917':'#fff';n=10.5;const line=TH(c).toUpperCase();do ctx.font=font(n);while(ctx.measureText(line).width>W-20*u&&(n-=.5)>6);ctx.fillText(line,W/2,sy+10.6*u,W-16*u);
    return cv;
  }

  // ---------- the cards on the page ----------
  // 'web' shows the original card pictures on 2KDB, and the painted card where one does not load. 'game' paints every card.
  const STYLE='mt.cardArt',style=()=>localStorage.getItem(STYLE)==='game'?'game':'web';
  const useWeb=()=>style()==='web';
  if(!useWeb()&&localStorage.getItem(KEY))CardView.painted=true;
  load().then(I=>{CardView.painted=!useWeb()&&!!I;if(CardView.painted)document.querySelectorAll('.card[data-id]>img.await-art,.card[data-id]>img.art').forEach(e=>{const k=e.parentElement;e.remove();seen.unobserve(k);seen.observe(k);});});
  const faces=new Map();
  function faceOf(c,H){
    const key=[c.id,c.o,c.g,H].join('/');
    if(faces.has(key)){const v=faces.get(key);faces.delete(key);faces.set(key,v);return v;}
    const v=paint(c,H);faces.set(key,v);v.catch(()=>faces.delete(key));
    if(faces.size>140)faces.delete(faces.keys().next().value);
    return v;
  }
  const wanted=el=>CardView.painted||!!el.querySelector('.await-art[data-unavailable]');
  // Called when neither size of an online picture came: this card is painted instead, until the picture loads after all.
  function missing(img){const el=img.closest(sel);if(el)load().then(I=>{if(I&&I.r.size&&el.isConnected){queue.add(el);pump();}});}
  async function show(el){
    const c0=BY[el.dataset.id];if(!c0||!wanted(el)||el.dataset.pose||!el.isConnected)return;
    if(el.querySelector('.art:not(.await-art)'))return;
    el.dataset.pose='1';
    try{
      const o=+(el.querySelector('.ov')||{}).textContent||c0.o,c=o===c0.o?c0:Object.assign({},c0,{o}),px=(el.offsetWidth||150)*Math.min(2,(devicePixelRatio||1)*(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--z'))||1));
      const H=px<=80?150:px<=165?255:px<=240?360:px<=330?495:768,src=await faceOf(c,H);
      if(!el.isConnected||!wanted(el)||el.querySelector('.art:not(.await-art)'))return;
      const cv=document.createElement('canvas');cv.className='art made';cv.setAttribute('aria-hidden','true');cv.width=src.width;cv.height=src.height;cv.getContext('2d').drawImage(src,0,0);
      if(CardView.painted)el.querySelector('.await-art')?.remove();(el.querySelector('.nm')||el.lastElementChild)?.after(cv);
    }finally{delete el.dataset.pose;}
  }
  // What comes into view is painted first, a few at a time, so long pages keep scrolling smoothly.
  const queue=new Set();let busy=0;
  function pump(){while(busy<3&&queue.size){const el=queue.values().next().value;queue.delete(el);busy++;show(el).catch(()=>{}).finally(()=>{busy--;queue.size&&setTimeout(pump);});}}
  const seen=new IntersectionObserver(L=>{for(const x of L)if(x.isIntersecting){seen.unobserve(x.target);queue.add(x.target);}pump();},{rootMargin:'240px'});
  const sel='.card[data-id]:not(.coach,.supply)';
  const watch=n=>{if(n.nodeType!==1)return;if(n.matches(sel))seen.observe(n);n.querySelectorAll(sel).forEach(e=>seen.observe(e));};
  new MutationObserver(R=>{for(const r of R)r.addedNodes.forEach(watch);}).observe(document.documentElement,{childList:true,subtree:true});
  function setStyle(k){localStorage.setItem(STYLE,k);faces.clear();load().then(I=>{CardView.painted=k!=='web'&&!!I;go(view);});}
  return {TEAMC,load,now:()=>here,of,own,portrait,paint,online,missing,edition,decode,style,setStyle,fresh:()=>faces.clear()};
})();
