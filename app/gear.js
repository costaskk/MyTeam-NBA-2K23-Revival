'use strict';
const Gear=(()=>{
  const brands=['Any','Nike','Adidas','Jordan','Converse','Puma','Under Armour','New Balance','Reebok'];
  // Brand, model and optional named colorway from the installed 2K23
  // roster. A zero color selects that model's game-day variant.
  const models=[null,[1,1208,0],[2,2090,0],[3,5035,0],[4,3515,0],
    [15,7616,1286579480],[6,4049,0],[17,7707,0],[5,3018,0]];
  const modelName=i=>(i===5?'PUMA MB.01 Red':brands[i])+' · #'+models[i][1];
  function gameShoe(c){
    const s=S.gear?.worn?.[c.id];
    if(!s||!models[s.brand]||!compatible(c,s)||s.left===0)return null;
    const [brand,model,color]=models[s.brand];
    return {brand,model,color};
  }
  const slots=[0,1,2,3,5],life=[0,2,4,6,null],tiers=['','Bronze','Silver','Gold','Diamond'];
  const grade=['','bronze','silver','gold','diamond'],badge=['None','Bronze','Silver','Gold','Hall of Fame'];
  const attrs=[0,1,2,3,4,5,6,7,8,9,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,35,36];
  const pick=a=>a[rnd(a.length)];
  const bag=()=>S.gear??={stock:{},made:[],worn:{}};
  const owned=id=>!!(BY[id]&&S.own[id]);
  const scan=id=>Library.seed.st[id]||DB.st[id]||{};
  const can=(c,i)=>owned(c.id)&&CardView.eligibility(c.base||c,scan(c.id).u)[i]==='1'&&+upped(c).b[i]<4;
  const tier=(type,r)=>type==='badge'?badge[r]:tiers[r];
  function item(key){
    const [type,a,b]=key.split(':'),r=+a,i=+b;
    if(!grade[r]||!Number.isInteger(i))return null;
    const g=type==='badge'&&r===4?'amethyst':grade[r];
    const label=type==='shoe'&&models[i]?modelName(i):type==='badge'?BN[i]:type==='boost'&&attrs.includes(i)?ATT[i]:null;
    if(!label)return null;
    const desc=type==='shoe'?slots[r]+' slots · '+(life[r]?life[r]+' games':'Permanent'):type==='badge'?'Badge card':'Shoe boost';
    return {item:true,key,type,r,i,g,o:0,n:label,desc};
  }
  function draw(type,rank){
    const x=Math.random(),r=rank||(type==='badge'?(x<.02?4:x<.22?3:x<.54?2:1):(x<.09?4:x<.32?3:x<.65?2:1));
    const i=type==='badge'?rnd(64):type==='shoe'?1+rnd(brands.length-1):pick(attrs);
    return item([type,r,i].join(':'));
  }
  function pack(players,count){
    const all=players.slice();
    while(all.length<count){
      const x=Math.random();
      all.push(draw(x<.44?'boost':x<.79?'badge':'shoe'));
    }
    for(let i=all.length-1;i>0;i--){const j=rnd(i+1);[all[i],all[j]]=[all[j],all[i]];}
    return all;
  }
  function collect(c){
    const inv=bag().stock;
    inv[c.key]=(inv[c.key]||0)+1;
  }
  const glyphs={
    shoe:'<path fill="currentColor" d="M12 71L18 37L34 34Q45 57 62 37L76 23L110 52Q121 60 146 66L153 74V84H11Z"/><path d="M14 74Q83 81 151 74M73 33L60 43M83 41L70 51M93 50L80 60M24 50L51 64L108 57M29 81H45M63 81H99"/>',
    badge:'<path fill="currentColor" d="M80 5L122 20L116 65L80 94L44 65L38 20Z"/><path d="M80 15L111 27L107 59L80 81L53 59L49 27Z"/><path fill="#fff" d="M80 25L86 39L102 41L90 52L93 66L80 59L67 66L70 52L58 41L74 39Z"/>',
    boost:'<path d="M48 22L80 5L112 22V72L80 91L48 72Z" fill="currentColor"/><path fill="white" d="M89 12L60 53H78L70 85L102 41H83Z"/>'
  };
  function face(c){
    return '<div class="card supply '+c.type+'" style="--c:'+GEMS[c.g][1]+'"><small>'+tier(c.type,c.r)+'</small>'+(c.type==='badge'?CardView.emblem(c.i,c.r):'<svg aria-hidden="true" viewBox="0 0 160 100">'+glyphs[c.type]+'</svg>')+'<strong>'+(c.type==='boost'?'+'+c.r+' ':'')+esc(c.n)+'</strong><span>'+c.desc+'</span></div>';
  }
  const bundles={
    kit:['Locker starter',0,'A Gold colorway, two boosts and two badges',()=>[draw('shoe',3),draw('boost',3),draw('boost',2),draw('badge',1),draw('badge',2)]],
    badges:['Badge pack',650,'Three badge cards · Bronze through Hall of Fame',()=>[draw('badge',1),draw('badge'),draw('badge')]],
    elite:['Premium badges',2700,'Five badges · at least one Gold or Hall of Fame',()=>[draw('badge',Math.random()<.1?4:3),...Array.from({length:4},()=>draw('badge'))]],
    shoes:['Shoe Lab pack',1100,'One colorway and four attribute boosts',()=>[draw('shoe'),...Array.from({length:4},()=>draw('boost'))]]
  };
  const packs=()=>'<div class="row sp mt"><h2>Locker packs</h2><button data-a="go" data-k="gear">My consumables</button></div><div class="supply-store">'+
    Object.entries(bundles).filter(([k])=>k!=='kit'||!bag().starter).map(([k,[title,cost,desc]])=>'<article class="box"><svg aria-hidden="true" viewBox="0 0 160 100">'+glyphs[k==='shoes'?'shoe':k==='kit'?'boost':'badge']+'</svg><h3>'+title+'</h3><p>'+desc+'</p><button class="go" data-a="gearPack" data-k="'+k+'" '+(cost>S.mt?'disabled':'')+'>'+(cost?fmt(cost)+' MT':'Claim free')+'</button></article>').join('')+'</div>';
  A.gearPack=e=>{
    const k=e.dataset.k,[title,price,desc,roll]=bundles[k];
    const buy=()=>{
      if(Show.on||price>S.mt||!price&&bag().starter)return;
      if(!price)bag().starter=true;
      S.mt-=price;num('pack');
      openPack({id:'gear',n:title,w:COREW.diamond},roll(),{pack:1});
    };
    if(price)CourtUI.review(title,desc,-price,'Open pack',buy);else buy();
  };
  function stock(type){
    return Object.entries(bag().stock).filter(([,n])=>n>0).map(([k])=>item(k)).filter(c=>c?.type===type);
  }
  function use(k){const s=bag().stock;if(!--s[k])delete s[k];}
  const note=s=>esc(models[s.brand]?modelName(s.brand):brands[s.brand])+' · '+(s.left==null?'Permanent':s.left+' games left')+' · '+Object.entries(s.mods).map(([i,v])=>esc(ATT[i])+' +'+Number(v)).join(' / ');
  const equipped=c=>bag().worn[c.id]?'<p class="kit-note">Equipped · '+note(bag().worn[c.id])+'</p>':'';
  function compatible(c,s){
    const brand=scan(c.id).shoe;
    return owned(c.id)&&c.g!=='fa'&&(brand==='Any'||brands[s.brand]===brand);
  }
  function afterGame(G){
    const out=[];
    for(const id of new Set(G.me.cards.map(c=>c.id))){
      const s=bag().worn[id];
      if(s&&s.left!=null&&--s.left<=0){out.push(BY[id].n);delete bag().worn[id];}
    }
    return out.length?'Shoes expired for '+esc(out.join(', '))+'.':'';
  }
  function addShoe(c,a){
    const s=S.gear?.worn?.[c.id];
    if(s&&compatible(c,s)) for(const [k,v] of Object.entries(s.mods))if(attrs.includes(+k)&&Number.isInteger(v)&&v>0&&v<=4)a[k]=Math.min(99,a[k]+v);
  }
  const rack=(list,action)=>'<div class="gear-grid">'+list.map(c=>'<div>'+face(c)+'<span>×'+bag().stock[c.key]+'</span>'+action(c)+'</div>').join('')+'</div>';
  V.gear=()=>CP()+'<div class="row sp"><h1>Consumables</h1><button class="go" data-a="go" data-k="packs">Open packs</button></div><p>Build shoes here, then select Shoes & badges on an owned player. Diamond shoes last forever.</p>'+
    '<h2 class="mt">Shoe Lab · '+bag().made.length+' ready</h2>'+bag().made.map((s,i)=>'<div class="box row sp"><strong>'+note(s)+'</strong><button data-a="gearPlayers" data-i="'+i+'">Choose player</button></div>').join('')+
    Object.entries(bag().worn).filter(([id])=>owned(id)).map(([id,s])=>'<p class="kit-note who">'+mini(BY[id],'view')+esc(BY[id].n)+' · '+note(s)+'</p>').join('')+
    [['shoe','Colorways'],['boost','Shoe boosts'],['badge','Badge cards']].map(([type,label])=>{
      const list=stock(type);
      return '<h3 class="mt">'+label+'</h3>'+(list.length?rack(list,c=>type==='boost'?'':'<button data-a="'+(type==='shoe'?'craft':'gearPlayers')+'" data-k="'+c.key+'">'+(type==='shoe'?'Build shoe':'Find players')+'</button>'):'<div class="none"><i class="'+type+'"></i><span><b>No '+label.toLowerCase()+' yet</b>They come in packs and as event rewards.</span></div>');
    }).join('');
  A.craft=e=>{
    const shoe=item(e.dataset.k),list=stock('boost');
    if(!shoe||!bag().stock[shoe.key])return;
    const max=slots[shoe.r];
    modal('<div class="row sp"><h2>Shoe Lab</h2><button data-a="close">Close</button></div><div class="row">'+face(shoe)+'<div><h3>Choose up to '+max+' boosts</h3><p>Use a different attribute in each slot. Crafting consumes the selected cards.</p><div id="craft-count"></div><button id="make" class="go" disabled>Build shoe</button></div></div>'+
      (list.length?rack(list,c=>'<button data-boost="'+c.key+'" aria-pressed="false">Select</button>'):'<p>You need a shoe boost. Find one in a Shoe Lab pack.</p>'));
    const selected=new Map(),make=$('#make');
    for(const b of document.querySelectorAll('[data-boost]'))b.onclick=()=>{
      const c=item(b.dataset.boost);
      if(selected.get(c.i)===c.key)selected.delete(c.i);
      else if(selected.size<max||selected.has(c.i))selected.set(c.i,c.key);
      else return toast('Deselect a boost to free a slot.',1);
      document.querySelectorAll('[data-boost]').forEach(x=>{
        const on=selected.get(item(x.dataset.boost).i)===x.dataset.boost;
        x.setAttribute('aria-pressed',String(on));x.textContent=on?'✓ Selected':'Select';
      });
      make.disabled=!selected.size;
      $('#craft-count').textContent=selected.size+' / '+max+' slots used';
    };
    make.onclick=()=>{
      const shoeData={brand:shoe.i,r:shoe.r,left:life[shoe.r],mods:Object.fromEntries([...selected].map(([i,k])=>[i,item(k).r]))};
      const keys=[shoe.key,...selected.values()];
      CourtUI.review('Build this shoe?',note(shoeData),null,'Build shoe',()=>{
        if(!selected.size||!keys.every(k=>bag().stock[k]>0))return;
        keys.forEach(use);bag().made.push(shoeData);save();go('gear');toast('Shoe ready. Choose a player to wear it.');
      });
    };
  };
  function allowed(c,b){
    const l=+upped(c).b[b.i];
    return can(c,b.i)&&(b.r===4||b.r===l+1);
  }
  A.gearPlayers=e=>{
    const b=e.dataset.k?item(e.dataset.k):null,s=bag().made[e.dataset.i];
    const list=ALL.filter(c=>owned(c.id)&&(b?allowed(c,b):s&&compatible(c,s))).sort(better);
    modal('<div class="row sp"><h2>'+esc(b?badge[b.r]+' · '+b.n:brands[s.brand]+' · Eligible players')+'</h2><button data-a="close">Done</button></div><input id="kit-search" placeholder="Search eligible players" aria-label="Search eligible players"><p id="kit-total"></p><div class="cards" id="kit-list"></div><button id="kit-more">More players</button>');
    const input=$('#kit-search');let limit=36;
    const render=()=>{
      const found=list.filter(c=>norm(c.n).includes(norm(input.value)));
      $('#kit-total').textContent=found.length+' eligible editions';
      $('#kit-list').innerHTML=found.slice(0,limit).map(c=>card(c,{a:'equip'})).join('');
      $('#kit-more').hidden=found.length<=limit;
    };
    input.oninput=()=>{limit=36;render();};$('#kit-more').onclick=()=>{limit+=36;render();};render();
  };
  function equip(id,focus){
    if(!owned(id))return;
    const c=BY[id],base=upped(c),u=scan(id),valid=stock('badge').filter(b=>allowed(c,b));
    const level=i=>badge[+base.b[i]];
    if(focus!=null)valid.sort((a,b)=>(b.i===+focus)-(a.i===+focus));
    const shoes=bag().made.map((s,i)=>compatible(c,s)?'<div class="row sp box"><b>'+note(s)+'</b><button data-a="wear" data-id="'+id+'" data-i="'+i+'">Equip</button></div>':'').join('');
    modal('<div class="row sp"><h2>'+esc(c.n)+' · '+c.o+' OVR</h2><button data-a="view" data-id="'+id+'">Back to card</button></div><p>'+esc(SN(c))+' · #'+id.slice(1)+'</p><div class="row sp"><h3>Shoes · '+esc(u.shoe||'Unavailable')+'</h3><button data-a="go" data-k="gear">Shoe Lab</button></div>'+equipped(c)+(shoes||'<p>No compatible shoes ready.</p>')+
    '<h3 class="mt">Apply badges</h3>'+(focus!=null?'<p class="kit-note">'+esc(BN[focus])+' · '+level(focus)+' → '+badge[+base.b[focus]+1]+(valid.some(b=>b.i===+focus)?' · Available':' · No matching badge in your locker')+'</p>':'')+'<p>Bronze adds a badge. Silver and Gold advance one tier. Hall of Fame goes straight to the top. Each upgrade uses one card.</p>'+
    (valid.length?rack(valid,b=>'<button data-a="consumeBadge" data-id="'+id+'" data-k="'+b.key+'">'+level(b.i)+' → '+badge[b.r]+'</button>'):'<p>No usable badge cards in your locker.</p>')+
    '<h3 class="mt">Eligible badges</h3><div class="bgrid">'+BN.map((n,i)=>can(c,i)?'<span class="kit-note"><i class="badge-arrow">↑</i> '+esc(n)+' · '+level(i)+'</span>':'').join('')+'</div>'+(!u.u?'<p>This edition has no published badge upgrades.</p>':''));
  }
  A.equip=e=>equip(e.dataset.id,e.dataset.badge);
  A.wear=e=>{
    const {id,i}=e.dataset,c=BY[id],s=bag().made[i];
    if(!s||!compatible(c,s))return;
    CourtUI.review('Equip shoes on '+c.n+'?',note(s)+(bag().worn[id]?' This replaces the existing shoe permanently.':''),null,'Equip',()=>{
      if(s!==bag().made[i]||!compatible(c,s))return;
      bag().worn[id]=bag().made.splice(+i,1)[0];save();equip(id);toast('Shoe equipped for your next game.');
    });
  };
  A.consumeBadge=e=>{
    const {id,k}=e.dataset,c=BY[id],b=item(k);
    if(!owned(id)||!b||!allowed(c,b)||!bag().stock[k])return;
    CourtUI.review('Apply '+b.n+'?',c.n+' · '+badge[+upped(c).b[b.i]]+' → '+badge[b.r],null,'Apply badge',()=>{
      if(!owned(id)||!bag().stock[k]||!allowed(c,b))return;
      const up=(S.up??={})[id]??={a:{},b:{}};
      up.b[b.i]=b.r-Number(c.b[b.i]);use(k);num('up');save();equip(id);toast(b.n+' upgraded.');
    });
  };
  return {gameShoe,pack,collect,face,packs,afterGame,addShoe,equipped,can,item};
})();
