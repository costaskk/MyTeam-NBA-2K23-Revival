'use strict';
// The badge icons of the installed game, in the colours of their level. NBA 2K23 stores every badge once, in gold, and
// tints it when it draws it. The pictures stay in memory in this window: no profile, catalog or release receives them.
const BadgeView=(()=>{
  // ---------- BC7 to pixels ----------
  // Exact and without a graphics driver, so badges look the same on every machine. Tables: the BC7 format description.
  const P2='cccc8888eeeeecc8c880feecfec8ec80c800ffecfe80e800ffe8ff00fff0f000f710008e710008ce008c731031008cce088c31106666366c17e80ff0718e399caaaaf0f05a5a33cc3c3c55aa9696a55a73ce13c8324c3bdc6996c33c99660660027204e44e402720c936936c39c6639c93369cc6817ee718ccf00fcc7744ee22'.match(/.{4}/g).map(x=>parseInt(x,16));
  const P3='aa6850506a5a50405a5a42005450a0a8a5a50000a0a050505555a0a05a5a5050aa550000aa555500aaaa55009090909094949494a4a4a4a4a9a594502a0a4250a59450400a425054a5a5a50055a0a0a0a8a854546a6a4040a4a450001a1a05000050a4a4aaa590901469691469691400a08585a0aa82141450a4a4506a5a0200a9a580005090a0a8a8a090502424242400aa5500249249242449922450a50a50500aa550aaaa444466660000a5a0a5a050a050a06928692844aaaa4466666600aa44444454a854a89580958096969600a85454a880959580aa14141496960000aaaa1414a05050a0a0a5a5a09600000040804080a9a8a9a8aaaaaa442a4a5254'.match(/.{8}/g).map(x=>parseInt(x,16));
  const hex=s=>[...s].map(x=>parseInt(x,16)),A2=hex('fffffffffffffffff282288f28228822ff6828ff28222ff66268ff22fffff22f'),A3=[hex('33ff83ff88666533338f336a588685ff8f356a8ff3f5ffff3f55585a5a8dfc33'),hex('f883ff38fffffff8f8f3f8f83f6affa8f3faa89a6f8f3668f3ffffffffff3ff8')];
  const MODE=[[3,4,0,0,4,0,1,0,3,0],[2,6,0,0,6,0,0,1,3,0],[3,6,0,0,5,0,0,0,2,0],[2,6,0,0,7,0,1,0,2,0],[1,0,2,1,5,6,0,0,2,3],[1,0,2,0,7,8,0,0,2,2],[1,0,0,0,7,7,1,0,4,0],[2,6,0,0,5,5,1,0,2,0]];
  const MIX=[,,[0,21,43,64],[0,9,18,27,37,46,55,64],[0,4,9,13,17,21,26,30,34,38,43,47,51,55,60,64]];
  function decode(b,from,w,h=w){
    const px=new Uint8ClampedArray(w*h*4),E=new Uint8Array(24);let at=0,pos=0;
    const peek=(p,n)=>{let v=0;for(let i=0;i<n;i++){const q=p+i;v|=(b[at+(q>>3)]>>(q&7)&1)<<i;}return v;};
    const read=n=>{const v=peek(pos,n);pos+=n;return v;};
    for(let by=0;by<h;by+=4)for(let bx=0;bx<w;bx+=4){
      at=from+(by*w/16+bx/4)*16;pos=0;
      let m=0;while(m<8&&!read(1))m++;if(m===8)continue;
      const [ns,pb,rb,sb,cb,ab,ep,sp,i0,i1]=MODE[m],p=ep||sp,part=read(pb),rot=read(rb),sel=read(sb);
      for(let k=0;k<4;k++){const n=k<3?cb:ab;for(let e=0;e<ns*2;e++)E[e*4+k]=n?read(n)<<p:255;}
      if(p)for(let i=0;i<ns;i++){const x=read(1),y=sp?x:read(1);for(let k=0;k<(ab?4:3);k++){E[i*8+k]|=x;E[i*8+4+k]|=y;}}
      for(let k=0;k<(ab?4:3);k++){const n=(k<3?cb:ab)+p;for(let e=0;e<ns*2;e++){const v=E[e*4+k]<<8-n;E[e*4+k]=v|v>>n;}}
      let q0=pos,q1=pos+ns*(16*i0-1);if(ns>1)q1=0;
      for(let i=0;i<16;i++){
        const s=ns===2?P2[part]>>i&1:ns===3?P3[part]>>>2*i&3:0,anchor=s?ns===2?A2[part]:A3[s-1][part]:0,less=i===anchor?1:0;
        const a=peek(q0,i0-less);q0+=i0-less;let c=MIX[i0][a],f=c;
        if(i1){const z=MIX[i1][peek(q1,i1-less)];q1+=i1-less;if(sel){c=z;}else f=z;}
        const o=((by+(i>>2))*w+bx+(i&3))*4,e=s*8,v=[0,0,0,0];
        for(let k=0;k<4;k++){const t=k<3?c:f;v[k]=E[e+k]*(64-t)+E[e+4+k]*t+32>>6;}
        if(rot){const t=v[3];v[3]=v[rot-1];v[rot-1]=t;}
        px[o]=v[0];px[o+1]=v[1];px[o+2]=v[2];px[o+3]=v[3];
      }
    }
    return px;
  }

  // ---------- gold to the colour of the level ----------
  // Shadow, metal and light of each level, measured on the two badges the game does store in every level.
  const RAMP=[[[26,26,34],[92,92,108],[196,196,210]],[[62,16,9],[176,74,50],[247,206,184]],[[48,48,51],[164,164,167],[250,250,250]],null,[[44,8,132],[124,48,255],[232,212,255]]];
  function tint(px,l){
    const R=RAMP[l];if(!R)return px;
    for(let i=0;i<px.length;i+=4){
      const r=px[i],g=px[i+1],b=px[i+2],sat=Math.max(r,g,b)-Math.min(r,g,b);if(sat<10||!px[i+3])continue;
      const v=(r*.35+g*.5+b*.15)/255,mix=Math.min(1,(sat-10)/34),t=v<.66?v/.66:(v-.66)/.34,A=R[v<.66?0:1],B=R[v<.66?1:2];
      for(let k=0;k<3;k++)px[i+k]+=(A[k]+(B[k]-A[k])*Math.min(1,t)-px[i+k])*mix;
    }
    return px;
  }

  // ---------- on the page ----------
  let ready;const made=new Map();
  const N=64,BIG=65536,SMALL=16384;
  const load=()=>ready||=api('badge-view',undefined,true).then(b=>b.length===N*(BIG+SMALL)||b.length===N*SMALL?b:null).catch(()=>{setTimeout(()=>ready=null,20000);return null;});
  // The icon as a canvas, or null where the game has none.
  function icon(bytes,i,l,big){
    const both=bytes.length===N*(BIG+SMALL);big=big&&both;const key=i+'/'+l+(big?'b':'');
    if(made.has(key))return made.get(key);
    const step=both?BIG+SMALL:SMALL,from=i*step+(both&&!big?BIG:0),w=big?256:128;let cv=null;
    if(bytes[from+2048]||bytes.subarray(from,from+4096).some(Boolean)){cv=document.createElement('canvas');cv.width=cv.height=w;cv.getContext('2d').putImageData(new ImageData(tint(decode(bytes,from,w),l),w,w),0,0);}
    made.set(key,cv);return cv;
  }
  async function display(){
    if(!document.querySelector('svg[data-mark]'))return;
    const bytes=await load();if(!bytes)return;
    CardView.localBadges=true;
    for(const node of document.querySelectorAll('svg[data-mark]')){
      const big=node.closest('.supply,.wrp,.badge-hero')!==null,src=icon(bytes,+node.dataset.mark,+node.dataset.level||0,big);if(!src)continue;
      const view=document.createElement('canvas');view.width=view.height=src.width;view.getContext('2d').drawImage(src,0,0);
      view.className='badge-emblem local-texture';view.dataset.level=node.dataset.level;view.setAttribute('aria-hidden','true');
      node.replaceWith(view);
    }
  }
  new MutationObserver(changes=>{
    if(changes.some(c=>Array.from(c.addedNodes).some(el=>el.matches?.('svg[data-mark]')||el.querySelector?.('svg[data-mark]'))))display().catch(()=>{});
  }).observe(document.body,{childList:true,subtree:true});
  load().then(b=>{if(b){CardView.localBadges=true;display().catch(()=>{});}});
  return {reset(){ready=null;made.clear();},decode,tint};
})();
