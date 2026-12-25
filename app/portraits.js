'use strict';
// The cards inside NBA 2K23: every player of the matchup gets their card as the portrait, through NBA2K Hook's Mods folder.
// Both portrait families use BC3 with 10 mips. Nothing of this leaves the PC.
const Portraits=(()=>{
  function bc3(rgba,size,out,offset){
    const block=new Uint8Array(64),pal=new Uint8Array(8),rgb=new Uint8Array(12);
    const pack=i=>((block[i]&248)<<8)|((block[i+1]&252)<<3)|(block[i+2]>>3);
    const unpack=(v,i)=>{
      rgb[i]=(v>>11)*255/31;rgb[i+1]=((v>>5)&63)*255/63;rgb[i+2]=(v&31)*255/31;
    };
    for(let y=0;y<size;y+=4)for(let x=0;x<size;x+=4){
      let hi=-1,lo=2048,first=0,last=0;
      pal[0]=0;pal[1]=255;
      for(let j=0;j<16;j++){
        const p=4*(Math.min(y+(j>>2),size-1)*size+Math.min(x+(j&3),size-1)),k=j*4;
        for(let t=0;t<4;t++)block[k+t]=rgba[p+t];
        const a=block[k+3],l=block[k]*2+block[k+1]*4+block[k+2];
        if(a>pal[0])pal[0]=a;
        if(a<pal[1])pal[1]=a;
        if(a && l>hi){hi=l;first=k;}
        if(a && l<lo){lo=l;last=k;}
      }
      out[offset]=pal[0];out[offset+1]=pal[1];
      for(let j=1;j<=6;j++)pal[j+1]=((7-j)*pal[0]+j*pal[1])/7;
      const a=pack(first),b=pack(last),v0=Math.max(a,b),v1=Math.min(a,b);
      out[offset+8]=v0;out[offset+9]=v0>>8;out[offset+10]=v1;out[offset+11]=v1>>8;
      unpack(v0,0);unpack(v1,3);
      for(let k=0;k<3;k++){
        rgb[k+6]=(2*rgb[k]+rgb[k+3])/3;
        rgb[k+9]=(rgb[k]+2*rgb[k+3])/3;
      }
      let alpha=0,colors=0;
      for(let j=15;j>=0;j--){
        const p=j*4;
        let best=0,dist=256;
        for(let i=0;i<8;i++){
          const d=Math.abs(block[p+3]-pal[i]);
          if(d<dist){best=i;dist=d;}
        }
        alpha=alpha*8+best;
        dist=Infinity;
        for(let i=0;i<4;i++){
          const d=(block[p]-rgb[i*3])**2+(block[p+1]-rgb[i*3+1])**2+(block[p+2]-rgb[i*3+2])**2;
          if(d<dist){best=i;dist=d;}
        }
        colors=colors*4+best;
      }
      for(let i=0;i<6;i++){out[offset+2+i]=alpha;alpha=Math.floor(alpha/256);}
      for(let i=0;i<4;i++){out[offset+12+i]=colors;colors>>>=8;}
      offset+=16;
    }
    return offset;
  }
  async function encode(file){
    const image=file instanceof HTMLCanvasElement?file:await createImageBitmap(file);
    const canvas=document.createElement('canvas'),out=new Uint8Array(349680);
    const header=new DataView(out.buffer);
    for(const [offset,value] of [[0,0x20534444],[4,124],[8,0xa1007],[12,512],[16,512],[20,262144],[28,10],
      [76,32],[80,4],[84,0x35545844],[108,0x401008]])header.setUint32(offset,value,true);
    let offset=128;
    try{
      for(let size=512;size;size>>=1){
        canvas.width=canvas.height=size;
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        const scale=size/Math.max(image.width,image.height),w=image.width*scale,h=image.height*scale;
        ctx.drawImage(image,(size-w)/2,(size-h)/2,w,h);
        offset=bc3(ctx.getImageData(0,0,size,size).data,size,out,offset);
      }
    }finally{image.close?.();}
    if(offset!==out.length)throw Error('Incorrect portrait mip length');
    return out;
  }
  const enabled=()=>localStorage.getItem('mt.cardPortraits')!=='0';
  const showCards=()=>localStorage.getItem('mt.presentation')!=='0';
  // The display gets the two actual lineups, never the seven Blacktop fillers.
  // Keep the side and slot, even if both teams use the same edition.
  function sides(G,id){
    const saved=S.pend?.id===id?S.pend.me:null;
    const home=saved?.length?saved.map(key=>BY[key]).filter(Boolean).map(tuned):G.me.cards;
    return [home,G.opp.cards].map(line=>inGame(line.slice(0,G.size===3?3:13)).map(c=>{
      const [gem,color]=GEMS[c.g]||GEMS.silver;
      return {id:c.id,n:c.n,ovr:c.o,jersey:c.j,team:c.t,texture:TEX[c.g]||'gem',pos:[POS[c.p],POS[c.q]].filter(Boolean).join('/'),set:TH(c),gem,color};
    }));
  }
  // Holo, slab and sticker of my copy. If that fails the plain card is still right.
  const skinned=(pic,id)=>Mark.skin(pic,id).catch(()=>pic);
  async function thumbnail(file){
    const bmp=file instanceof HTMLCanvasElement||file instanceof ImageBitmap?file:await createImageBitmap(file);
    try{
      const can=document.createElement('canvas'),s=Math.min(1,224/bmp.width,300/bmp.height);
      can.width=Math.max(1,Math.round(bmp.width*s));can.height=Math.max(1,Math.round(bmp.height*s));
      const ctx=can.getContext('2d');ctx.fillStyle='#131129';ctx.fillRect(0,0,can.width,can.height);
      ctx.drawImage(bmp,0,0,can.width,can.height);
      for(const q of [.88,.65,.42]){
        const data=can.toDataURL('image/jpeg',q).split(',')[1];
        if(data.length<=48000)return data;
      }
    }finally{bmp.close?.();}
  }
  async function present(G,id,manual=false){
    try{
      const show=showCards();   // off: no cards during the game. The loading and result screens still get both lineups.
      const teams=sides(G,id), images={}, made={};
      for(const key of new Set(teams.flat().map(c=>c.id))){
        try{
          const file=await Artwork.get(key);
          if(file)images[key]=await thumbnail(await skinned(await createImageBitmap(file),key));
          else if(BY[key])made[key]=await thumbnail(await skinned(await GameArt.paint(BY[key],600,await GameArt.online(BY[key])),key));
        }catch{} // A bad import must not block either team.
      }
      let match=null; try{match=await Match.info(G);}catch(e){console.warn(e);}
      await api('presentation',{id,manual,off:manual&&!show,cards:show,teams,images,made,match,names:[G.me.name,G.opp.name]});
      if(!show)return;
      return teams.map(line=>line.map(c=>c.n));
    }catch{toast('Card overlay unavailable. Restart the updated launcher to enable it.',1);}
  }
  function controls(){
    return '<label><input type="checkbox" id="show-presentation" '+(showCards()?'checked':'')+'> Show both teams’ cards over NBA 2K23</label>'+
      '<p>Use borderless or windowed mode. Automatic matchups show cards during loading and recognized replays. Press F8 or hold '+PadIcon('l1')+' '+PadIcon('r1')+' and tap '+PadIcon('r3')+' to cycle starters, reserves and off. Manual matchups use the shortcut. Imported art takes priority. Unavailable images show the edition, team and jersey number.</p>'+
      '<p>Cards as player portraits inside NBA 2K23 are under Settings.</p>';
  }
  document.addEventListener('change',e=>{
    if(e.target.id==='show-presentation')localStorage.setItem('mt.presentation',e.target.checked?'1':'0');
    if(e.target.id==='card-portraits'){
      localStorage.setItem('mt.cardPortraits',e.target.checked?'1':'0');
      if(e.target.checked)settings();else clear().then(settings);
    }
  });
  // The box in Settings.
  async function settings(){
    const box=document.querySelector('#card-portrait-state');if(!box)return;
    const I=await GameArt.load(true);if(!box.isConnected)return;
    const n=Object.keys(I?.have||{}).length;
    box.innerHTML=!I?'<p>The launcher does not answer. Close it and open it again.</p>':!I.hook?
      '<p class="rule no">NBA2K Hook was not found in the game folder. It is the free mod loader that shows the cards inside the game. Without it the usual portraits stay.</p>':
      `<p class="rule yes">NBA2K Hook found. ${enabled()?n?`${n} cards are in the game now.`:'The cards go in with your next game.':'Turned off, the usual portraits show.'}</p>`;
  }
  const panel=()=>`<div class="box"><h3>Cards inside NBA 2K23</h3><p>In the game's menus, rosters and box scores, every player of the matchup appears as their card instead of a portrait.</p><label class="row" style="margin-top:10px"><input type="checkbox" id="card-portraits" ${enabled()?'checked':''}> Show cards as portraits</label><div id="card-portrait-state"><p>Checking.</p></div></div>`;
  const styles=()=>`<div class="box"><h3>Card pictures</h3><p>The original card pictures come from 2KDB, one at a time as you look at a card. Where one does not load, the app paints that card from the player pictures of your installed game. Artwork you imported comes first everywhere.</p><div class="row tabs" role="tablist">${[['web','Original pictures'],['game','Painted by the app']].map(([k,n])=>`<button role="tab" aria-selected="${GameArt.style()===k}" data-a="cardStyle" data-k="${k}">${n}</button>`).join('')}</div></div><div class="box"><h3>Player versions</h3><p>NBA 2K23 has many players more than once, for example Kobe Bryant with the afro and without. Each card uses the version that fits it. Where the picture has to decide, open the player and choose <b>Look in NBA 2K23</b>, or go through your cards one by one.</p><button data-a="vercheck">Check my cards</button></div>`;
  async function clear(){
    try{const r=await api('portraits-keep',{keep:[]});if(r.left)toast(`${r.left} portrait files were changed by something else, so they stay.`,1);}
    catch(e){toast(/not found/.test(e.message)?'Close the launcher and open it again first.':e.message,1);}
  }
  const ids=Object.keys(window.cardThumbnails).sort();
  // Short fingerprint of what the picture shows, so an unchanged card is not written again.
  async function mark(c,web){
    const file=await Artwork.get(c.id).catch(()=>null),t=['3',web?'w':'p',c.look??'',c.j,c.id,c.n,c.o,c.g,c.p,c.q,c.t,TH(c),!!(c.lift||c.base),file?file.size+file.type:'',Mark.stamp(c.id)].join('|');
    let h=5381,k=52711;for(let i=0;i<t.length;i++){h=h*33^t.charCodeAt(i);k=k*31^t.charCodeAt(i);}
    return (h>>>0).toString(36)+(k>>>0).toString(36);
  }
  // Gives each card of the matchup a portrait number and puts its picture there. It is the player's own number, so without
  // the Hook the usual portrait shows. Two cards of one player, or a player without a number, use one the game leaves free.
  async function prepare(jobs,say=()=>{}){
    if(!enabled())return;
    const I=await GameArt.load(true);if(!I||!I.hook)return;
    const cards=jobs.flatMap(j=>j.cards),done=new Map(),taken=new Set();let failed='',n=0;
    for(const c of cards){
      const key=c.id+'/'+c.o;
      if(done.has(key)){c.portrait=done.get(key)||undefined;continue;}
      say(++n,cards.length);
      const base=BY[c.id]?GameArt.own(I,BY[c.id]):[],stock=['r','g'].map(k=>base.find(v=>I[k].has(v))).find(Boolean),index=ids.indexOf(c.id);
      const tries=[stock&&!taken.has(stock)?stock:0,index<0?0:26000+index].filter(v=>v&&!taken.has(v));
      for(const id of tries){
        try{
          // A card that already shows its original picture stays as it is.
          let sig=await mark(c,true);
          if(I.have[id]!==sig||GameArt.style()!=='web'){
            const web=await GameArt.online(c);if(!web)sig=await mark(c);
            if(I.have[id]!==sig)await api(`portrait?id=${id}&sig=${sig}`,await encode(await skinned(await GameArt.paint(c,512,web),c.id)));
          }
          taken.add(id);done.set(key,id);c.portrait=id;break;
        }catch(e){failed=e.message;}
      }
      if(!done.has(key))done.set(key,0);
    }
    await api('portraits-keep',{keep:[...taken]}).catch(()=>{});
    if(failed&&!taken.size)toast('The cards could not be put into the game, so the usual portraits stay. '+failed,1);
  }
  return {prepare,controls,encode,present,showCards,panel,styles,settings};
})();
