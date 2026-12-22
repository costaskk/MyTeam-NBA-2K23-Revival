'use strict';
// The game's own player pictures on the cards. Every record of the roster names a head picture (g) and, for most players,
// a cut-out from a real game (r). The launcher reads them from the installed game; nothing is copied into the app or a release.
const GameArt=(()=>{
  const KEY='mt.gamePictures';
  let ready;
  // {g,r: numbers that exist, P: two numbers per roster record, hook, have}
  function load(again){
    if(again)ready=null;
    return ready||=(async()=>{
      try{
        const x=await api('portraits');
        if(!Array.isArray(x.r)||!x.r.length)return x.hook===undefined?null:{g:new Set(),r:new Set(),P:[],hook:x.hook,have:x.have||{}};
        let P;
        try{const old=JSON.parse(localStorage.getItem(KEY));if(old&&old.sig===x.sig)P=old.P;}catch{}
        if(!P){
          P=[...Patch.portraits(await api('roster',undefined,true),pako)];
          const sig=x.sig[0]==='-'||x.sig[0]==='0'?(await api('portraits')).sig:x.sig;
          try{localStorage.setItem(KEY,JSON.stringify({sig,P}));}catch{}
        }
        return {g:new Set(x.g),r:new Set(x.r),P,hook:!!x.hook,have:x.have||{}};
      }catch{setTimeout(()=>{ready=null;},30000);return null;}
    })();
  }
  // The numbers a card's own record points to, then those of the same player's other cards.
  const names=()=>names.m||(names.m=ALL.reduce((m,c)=>{(m[c.n]=m[c.n]||[]).push(c);return m;},{}));
  const own=(I,c)=>[c.r>=0?I.P[c.r*2]:0,c.r>=0?I.P[c.r*2+1]:0,c.f].filter(Boolean);
  function pick(I,c){
    const mine=own(I,c),team=(names()[c.n]||[]).slice().sort((a,b)=>(b.t===c.t)-(a.t===c.t)||(b.j===c.j)-(a.j===c.j));
    for(const list of [mine,team.flatMap(x=>own(I,x))])for(const k of 'rg'){const id=list.find(v=>I[k].has(v));if(id)return {k,id};}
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

  // ---------- the cards on the page ----------
  async function show(el){
    const c=BY[el.dataset.id];if(!c||el.classList.contains('posed')||el.dataset.pose)return;
    el.dataset.pose='1';
    try{
      const big=el.classList.contains('big'),a=await of(c,big?512:256);
      if(!a||!el.isConnected||el.querySelector('.art:not(.await-art)'))return;
      const cv=document.createElement('canvas');cv.className='pose';cv.setAttribute('aria-hidden','true');
      cv.width=big?600:300;cv.height=cv.width*1.5;stand(cv.getContext('2d'),a,cv.width,cv.height);
      (el.querySelector('.logo')||el.querySelector('.num'))?.after(cv);el.classList.add('posed');
    }finally{delete el.dataset.pose;}
  }
  const seen=new IntersectionObserver(L=>{for(const x of L)if(x.isIntersecting){seen.unobserve(x.target);show(x.target).catch(()=>{});}},{rootMargin:'200px'});
  const sel='.card[data-id]:not(.coach,.supply)';
  const watch=n=>{if(n.nodeType!==1)return;if(n.matches(sel))seen.observe(n);n.querySelectorAll(sel).forEach(e=>seen.observe(e));};
  new MutationObserver(R=>{for(const r of R)r.addedNodes.forEach(watch);}).observe(document.documentElement,{childList:true,subtree:true});

  // ---------- a whole card as a picture, for the game ----------
  const files={};
  const image=src=>files[src]||=new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src;});
  const GEMFILE={pink:'elite_diamond',opal:'elite_diamond',dark:'elite_diamond'};
  // Art of the exact edition: imported by the player first, then the online picture where that site lets pages read it.
  let online=true;
  async function edition(c){
    const file=await Artwork.get(c.id).catch(()=>null);
    if(file)return createImageBitmap(file).catch(()=>null);
    const src=DB.art[c.id]||window.cardThumbnails?.[c.id];
    if(!online||typeof src!=='string'||!src.startsWith('https://img.2kdb.net/'))return null;
    try{
      const r=await fetch(src,{referrerPolicy:'no-referrer',credentials:'omit',signal:AbortSignal.timeout(6000)});
      return r.ok&&/^image\//.test(r.headers.get('content-type')||'')?await createImageBitmap(await r.blob()):null;
    }catch{online=false;return null;}
  }
  const cover=(ctx,i,x,y,w,h)=>{const s=Math.max(w/i.width,h/i.height);ctx.drawImage(i,x+(w-i.width*s)/2,y+(h-i.height*s)/2,i.width*s,i.height*s);};
  async function paint(c,H=512){
    const W=Math.round(H*2/3),cv=document.createElement('canvas'),ctx=cv.getContext('2d'),[,col]=GEMS[c.g]||GEMS.silver,u=W/150,font=(n,f='Bahnschrift,Oswald,"Arial Narrow",sans-serif')=>`700 ${n*u}px ${f}`;
    cv.width=W;cv.height=H;ctx.beginPath();ctx.roundRect(0,0,W,H,8*u);ctx.clip();
    const art=await edition(c);
    if(art){ctx.fillStyle='#0b0917';ctx.fillRect(0,0,W,H);cover(ctx,art,0,0,W,H);
      if(c.lift||c.base){ctx.fillStyle=col;ctx.fillRect(0,0,38*u,34*u);ctx.fillStyle='#0b0917';ctx.font=font(30);ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(c.o,19*u,18*u);}
      return cv;}
    const [tex,logo,gem,a]=await Promise.all([TEX[c.g]?image(`art/tex_${TEX[c.g]}.jpg`):null,image(`art/${c.t<30?'logo'+c.t:'myteam'}.png`),['bronze','silver'].includes(c.g)?null:image(`art/gem_${GEMFILE[c.g]||c.g}.png`),of(c,512)]);
    ctx.fillStyle=col;ctx.fillRect(0,0,W,H);
    if(tex){if(TEX[c.g]==='gem')ctx.globalCompositeOperation='multiply';cover(ctx,tex,0,0,W,H);ctx.globalCompositeOperation='source-over';}
    const b=5*u;ctx.save();ctx.beginPath();ctx.roundRect(b,b,W-2*b,H-2*b,5*u);ctx.clip();
    const bg=ctx.createLinearGradient(0,0,W*.4,H);bg.addColorStop(0,`color-mix(in srgb,${col} 58%,#0b0917)`);bg.addColorStop(.75,'#0b0917');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    if(a){const g=ctx.createRadialGradient(W*.55,H*.36,0,W*.55,H*.36,W*.62);g.addColorStop(0,`color-mix(in srgb,${col} 72%,transparent)`);g.addColorStop(1,`color-mix(in srgb,${col} 0%,transparent)`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
    if(logo){const n=(a?78:96)*u;ctx.globalAlpha=a?.28:1;const s=n/Math.max(logo.width,logo.height);ctx.drawImage(logo,W/2-logo.width*s/2+(a?14*u:0),H*(a?.3:.48)-logo.height*s/2,logo.width*s,logo.height*s);ctx.globalAlpha=1;}
    if(a)stand(ctx,a,W,H);
    const sh=ctx.createLinearGradient(0,H*.55,0,H);sh.addColorStop(0,'#0b091700');sh.addColorStop(.5,'#0b0917d9');sh.addColorStop(1,'#0b0917');ctx.fillStyle=sh;ctx.fillRect(0,H*.55,W,H*.45);
    ctx.restore();
    ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.shadowColor='#000c';ctx.shadowBlur=5*u;
    ctx.fillStyle='#fff';ctx.font=font(42);ctx.fillText(c.o,11*u,42*u);ctx.shadowBlur=0;
    const pos=POS[c.p]+(c.q!=null?'/'+POS[c.q]:'');ctx.font=font(15);const pw=ctx.measureText(pos).width+10*u;ctx.fillStyle=col;ctx.beginPath();ctx.roundRect(12*u,48*u,pw,18*u,3*u);ctx.fill();ctx.fillStyle='#0b0917';ctx.fillText(pos,17*u,62*u);
    if(gem)ctx.drawImage(gem,W-41*u,9*u,31*u,31*u*gem.height/gem.width);
    const i=c.n.indexOf(' '),first=i<0?'':c.n.slice(0,i),last=(i<0?c.n:c.n.slice(i+1)).toUpperCase();
    ctx.fillStyle='#fff';ctx.font=font(15);ctx.fillText(first,13*u,H-52*u);
    let n=29;do ctx.font=font(n);while(ctx.measureText(last).width>W-24*u&&--n>12);ctx.fillText(last,12*u,H-26*u);
    ctx.fillStyle=`color-mix(in srgb,${col} 70%,#fff)`;ctx.font=`600 ${11*u}px "Segoe UI",system-ui,sans-serif`;ctx.fillText(TH(c),13*u,H-12*u,W-26*u);
    return cv;
  }
  return {load,of,own,paint,edition,decode};
})();
