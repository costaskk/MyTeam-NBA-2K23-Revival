'use strict';
const Gear=(()=>{
  // Every shoe is a real one of the installed game: see shoes.js. "brand" in a built shoe is its number in that list.
  const models=Shoes.list,modelName=i=>Shoes.full(i);
  function gameShoe(c){
    const s=S.gear?.worn?.[c.id];
    if(!s||!models[s.brand]||!compatible(c,s)||s.left===0)return null;
    return {brand:Shoes.code(s.brand),model:Shoes.model(s.brand),color:Shoes.color(s.brand)};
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
  // Makers first, so the ones with few models are not rarer than Nike and Jordan.
  const shoeOf=()=>{const b=1+rnd(Shoes.brands.length-1);return pick(models.map((m,i)=>m&&m[0]===b?i:0).filter(Boolean));};
  function draw(type,rank){
    const x=Math.random(),r=rank||(type==='badge'?(x<.02?4:x<.22?3:x<.54?2:1):(x<.09?4:x<.32?3:x<.65?2:1));
    const i=type==='badge'?rnd(64):type==='shoe'?shoeOf():pick(attrs);
    return item([type,r,i].join(':'));
  }
  function pack(players,count){
    const all=players.slice();
    while(all.length<count){
      const x=Math.random();
      all.push(x<.02?Pb.find():x<.17?Looks.draw():draw(x<.5?'boost':x<.82?'badge':'shoe'));
    }
    for(let i=all.length-1;i>0;i--){const j=rnd(i+1);[all[i],all[j]]=[all[j],all[i]];}
    return all;
  }
  function collect(c){
    if(c.pb)return Pb.gain(c.pb);
    if(c.look)return Looks.collect(c);
    const inv=bag().stock;
    inv[c.key]=(inv[c.key]||0)+1;
  }
  // Hexagon with a shoe and the plus of a boost, and a shoe with its paint, after the slots of the game's own combiner.
  const SHOE='M29 9C35 15 47 17 58 11L66 9C68 22 77 31 90 38L118 49C138 54 149 61 151 74V79H17C14 62 20 46 24 31C25 23 26 16 29 9Z';
  const sole='M15 79H152V84Q152 91 143 91H25Q15 91 15 82Z';
  const drawn={
    shoe:'<path d="'+SHOE+'" fill="url(#ID)" stroke="#07060d" stroke-width="2.6"/><path d="M24 31C38 36 54 34 70 24L78 32C62 46 40 50 21 46Z" fill="#07060d" opacity=".8"/><path d="M18 79C17 66 19 56 21 50C34 54 44 62 48 79Z" fill="#07060d" opacity=".62"/><path d="M118 49C138 54 149 61 151 74V79H122C126 68 124 58 118 49Z" fill="#07060d" opacity=".55"/><path d="'+sole+'" fill="#fff" stroke="#07060d" stroke-width="2.6"/><path d="M22 85H146" stroke="url(#ID)" stroke-width="2.6"/><path d="M76 42L86 33M86 47L95 38M97 52L105 43M108 56L115 48" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><path d="M54 66C74 74 98 74 118 62" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".85"/><path d="M29 9C35 15 47 17 58 11" stroke="#fff" stroke-width="2.4" fill="none" opacity=".7"/>',
    boost:'<path d="M80 1L124 25V75L80 99L36 75V25Z" fill="#07060d" stroke="url(#ID)" stroke-width="4.500"/><path d="M80 11L115 30V70L80 89L45 70V30Z" fill="none" stroke="url(#ID)" stroke-width="1.8" opacity=".85"/><g transform="translate(53 36) scale(.36)"><path d="'+SHOE+'" fill="url(#ID)"/><path d="'+sole+'" fill="url(#ID)"/></g><path d="M58 24H64V18H70V24H76V30H70V36H64V30H58Z" fill="url(#ID)"/>'
  };
  const LEVEL=['','bronze','silver','gold','hof'];
  const metalSvg=(type,lv)=>'<svg class="sv sv-'+type+'" aria-hidden="true" viewBox="'+(type==='boost'?'30 0 100 100':'8 4 150 92')+'"><defs><linearGradient id="mt-'+lv+'" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--m1)"/><stop offset=".45" stop-color="var(--m2)"/><stop offset=".56" stop-color="var(--m1)"/><stop offset="1" stop-color="var(--m3)"/></linearGradient></defs>'+drawn[type].replaceAll('#ID','#mt-'+lv)+'</svg>';
  const ABBR={7:'3PT',5:'CLOSE',6:'MID'};
  function face(c){
    if(c.pb)return Pb.face(c);
    if(c.look)return Looks.face(c);
    const lv=c.type==='badge'?LEVEL[c.r]:c.r===4?'diamond':LEVEL[c.r],kind=c.type==='badge'?['Finishing','Shooting','Playmaking','Defense'][c.i>>4]+' badge':c.desc;
    if(c.type==='shoe'){
      // As on the game's shoe cards: how many boosts it takes, the maker, the shoe itself, then its exact name and colourway.
      return Studio.supply({cls:'shoe real2k lv-'+lv,bg:'shoe',kind:Shoes.way(c.i)&&Shoes.way(c.i)!=='Standard'?Shoes.way(c.i):'Shoe colorway',name:Shoes.name(c.i),foot:tier('shoe',c.r)+' · '+(life[c.r]?life[c.r]+' games':'permanent'),
        left:'<b class="cnt" title="Boosts it can hold">'+Studio.hexGreen(slots[c.r])+'<i>boosts</i></b>',right:'<b class="maker">'+esc(Shoes.brands[Shoes.brand(c.i)])+'</b>',art:metalSvg('shoe',lv)+'<img class="kick" data-shoe="'+Shoes.pic(c.i)+'" alt="">'});
    }
    if(c.type==='boost')return Studio.supply({cls:'boost lv-'+lv,bg:'shoe_boost',kind:'Shoe boost',name:c.n,foot:tier('boost',c.r),art:Studio.hexGreen('+'+c.r,ABBR[c.i]||c.n.split(' ').pop().toUpperCase())});
    return Studio.supply({cls:'badge lv-'+lv,bg:'badge',kind,name:c.n,foot:tier('badge',c.r),art:CardView.emblem(c.i,c.r)});
  }
  const bundles={
    kit:['Locker starter',0,'Gold shoes, two boosts and two badges',()=>[draw('shoe',3),draw('boost',3),draw('boost',2),draw('badge',1),draw('badge',2)]],
    badges:['Badge pack',650,'Three badge cards · Bronze through Hall of Fame',()=>[draw('badge',1),draw('badge'),draw('badge')]],
    elite:['Premium badges',2700,'Five badges · at least one Gold or Hall of Fame',()=>[draw('badge',Math.random()<.1?4:3),...Array.from({length:4},()=>draw('badge'))]],
    shoes:['Shoe Lab pack',1100,'One pair of shoes and four attribute boosts',()=>[draw('shoe'),...Array.from({length:4},()=>draw('boost'))]],
    first:['Style starter',0,'Five jerseys, courts, balls or logos to begin with',()=>Looks.five()],
    style:['Style pack',1500,'Five jerseys, courts, balls or logos · one Emerald or better',()=>Looks.five()]
  };
  // The wrappers of the locker packs: badges, shoes and boosts of the levels that can be inside.
  const em=(i,l)=>'<span class="em">'+CardView.emblem(i,l)+'</span>',sv=(t,l)=>'<span class="em lv-'+l+'">'+metalSvg(t,l)+'</span>';
  const lks=(u,b,l)=>'<span class="em lkw"><img alt="" src="'+LIMG.uni(u)+'"></span><span class="em lkw"><img alt="" src="'+LIMG.ball(b)+'"></span><span class="em lkw"><img alt="" src="'+LIMG.logo(l)+'"></span>';
  const WR={
    kit:{n:'Locker starter',top:'Free pack',w:['#7dffa0','#123a4a','tx_gem'],art:()=>sv('shoe','gold')+em(37,2)+em(27,1)},
    badges:{n:'Badge pack',pic:'badges',count:3,top:'3 badge cards',w:['#ffc857','#5a2a10','evo_diagonal'],art:()=>em(12,3)+em(27,2)+em(52,1)},
    elite:{n:'Premium badges',pic:'hofbadge',top:'5 badge cards',w:['#a65cff','#1a0650','tx_nerve'],art:()=>em(24,4)+em(48,3)+em(37,3)},
    shoes:{n:'Shoe Lab pack',pic:'shoes',top:'1 colorway, 4 boosts',w:['#ff5a4a','#1b2358','arena_lights'],art:()=>sv('shoe','diamond')+sv('boost','gold')+sv('boost','silver')},
    first:{n:'Style starter',top:'Free pack',w:['#35d0a0','#12324a','arena_lights'],art:()=>lks('u000phi_current_home','2k_day','logo013')},
    style:{n:'Style pack',top:'Jerseys, courts, balls',w:['#ff7ad0','#2a1464','arena_lights'],art:()=>lks(HOMES&&ownUni(S.host),'gemball_gem_darkmatter','logo000')}
  };
  const free={kit:'starter',first:'style0'};   // once each
  const wrap=k=>Object.assign({id:'gear'},WR[k],{se:0,c:null,art:'<span class="fan3">'+WR[k].art()+'</span>'});
  // Free packs of the Ascension boards, "g:kind:level": badges, a shoe with boosts, boosts, or courts, jerseys, balls and logos.
  const ICO={badge:'<path d="M50 6C64 15 78 17 88 17V52C88 74 72 88 50 96C28 88 12 74 12 52V17C22 17 36 15 50 6Z" fill="#e9b84a"/><path d="M50 15C62 22 72 24 80 24V52C80 69 67 81 50 88Z" fill="#c3172c"/><path d="M50 15C38 22 28 24 20 24V52C20 69 33 81 50 88Z" fill="#e8e2d2"/><path d="M57 24a6 6 0 1 1-.1 0M41 34L49 36L58 47L55 62L62 78H55L47 65L40 78H33L42 58L41 47L31 44L33 38Z" fill="#111"/>',
    arena:'<path d="M8 58L50 38L92 58V76H8Z" fill="#2f7fc4"/><path d="M8 58L50 38L92 58L50 66Z" fill="#7cc7ff"/><path d="M30 46H70V54H30Z" fill="#f5d44a"/><path d="M34 60H46V76H34ZM54 60H66V76H54Z" fill="#e2562e"/><path d="M14 62H26V76H14ZM74 62H86V76H74Z" fill="#46b05c"/><path d="M20 44V26L32 30L20 34M50 38V16L63 20L50 25M80 44V26L68 30L80 34" fill="#e2562e" stroke="#fff" stroke-width="2.500"/>'};
  const LVN=['','bronze','silver','gold'],LKM=[,'gold','emerald','sapphire'],svgI=k=>'<svg class="em ico" viewBox="0 0 100 100" aria-hidden="true">'+ICO[k]+'</svg>';
  const GK={
    badge:['Badge Pack','3 badge cards',()=>svgI('badge'),r=>[draw('badge',r),draw('badge'),draw('badge')]],
    shoe:['Shoe Pack','1 colorway, 4 boosts',r=>'<span class="em one lv-'+LVN[r]+'">'+metalSvg('shoe',LVN[r])+'</span>',r=>[draw('shoe',r),...Array.from({length:4},()=>draw('boost'))]],
    boost:['Shoe Boost Pack','5 attribute boosts',r=>'<span class="em one lv-'+LVN[r]+'">'+metalSvg('boost',LVN[r])+'</span>',r=>[draw('boost',r),...Array.from({length:4},()=>draw('boost'))]],
    five:['Shoe Boost Pack','5 boosts of one level',r=>'<span class="em one lv-'+LVN[r]+'">'+metalSvg('boost',LVN[r])+'</span>',r=>Array.from({length:5},()=>draw('boost',r))],
    fa:['Free Agent Pack','1 free agent, 5 games',()=>svgI(ICO.card?'card':'badge'),()=>{const L=ALL.filter(c=>c.g==='fa'&&(!S.career||Car.out(c))&&c.id!=='K2361226');return [L[rnd(L.length)]];}],
    orn:['Ornament Basketball Pack','1 ornament ball to keep',()=>'<span class="em one orn"><img alt="" src="'+LIMG.ball(Pb.ORN[12])+'"></span>',()=>{const L=Pb.ORN.filter(i=>!Looks.has('ball',i)),P=L.length&&Math.random()<.6?L:Pb.ORN;return [Looks.item('ball',P[rnd(P.length)]),draw('boost'),draw('badge')];}],
    arena:['Arena Pack','Courts, jerseys, balls',()=>svgI('arena'),r=>[Looks.draw(LKM[r]),...Array.from({length:4},()=>Looks.draw())]]
  };
  // Skill packs: badges of one trade only.
  const SKN={fin:['Finisher',0],shot:['Shot Creator',1],sharp:['Sharpshooter',1],play:['Playmaker',2],rim:['Rim Protector',3],reb:['Rebounding',3],post:['Post Scorer',0]};
  for(const [k,[n,cat]] of Object.entries(SKN)){const i=()=>k==='reb'?60+rnd(3):cat*16+rnd(16),b=r=>item('badge:'+r+':'+i());GK['sk-'+k]=[n+' Pack','3 '+['finishing','shooting','playmaking','defense'][cat]+' badges',()=>svgI('badge'),r=>[b(r),b(Math.random()<.5?2:1),b(Math.random()<.35?r:1)]];}
  const held=k=>{const [,kind,lv]=k.split(':'),[n,top,art,roll]=GK[kind]||GK.badge,r=Math.min(3,Math.max(1,+lv||1));
    return {id:'gear',gear:1,kind,lv:r,count:kind==='fa'?1:kind==='badge'||kind==='orn'||/^sk-/.test(kind)?3:5,se:0,c:null,n:kind==='fa'||kind==='orn'?n:/^sk-/.test(kind)?(r>2?'Deluxe ':'')+n:tiers[r]+' '+n,short:n,top,w:kind==='orn'?['#e5323f','#0f5a34','planks1']:[['','#b3743c','#aeb6c4','#e3b03a'][r],['','#3a2110','#23262f','#5b3a0c'][r],'planks'+r],art:'<span class="solo">'+art(r)+'</span>',roll:()=>roll(r)};};
  const packs=()=>'<div class="row sp mt"><h2>Locker packs</h2><button data-a="go" data-k="gear">My consumables</button></div><div class="pks mt locker">'+
    Object.entries(bundles).filter(([k])=>!free[k]||!bag()[free[k]]).map(([k,[title,cost,desc]])=>'<article class="pk core" style="--a:'+WR[k].w[0]+';--b:'+WR[k].w[1]+'"><div class="pkw">'+wrapArt(wrap(k))+'</div><div class="pkt"><h3>'+title+'</h3><p>'+desc+'</p><button class="go" data-a="gearPack" data-k="'+k+'" '+(cost>S.mt?'disabled':'')+'>'+(cost?fmt(cost)+' MT':'Claim free')+'</button></div></article>').join('')+'</div>';
  A.gearPack=e=>{
    const k=e.dataset.k,[title,price,desc,roll]=bundles[k];
    const buy=()=>{
      if(Show.on||price>S.mt||!price&&bag()[free[k]])return;
      if(!price)bag()[free[k]]=true;
      S.mt-=price;num('pack');
      openPack(wrap(k),roll(),{pack:1});
    };
    if(price)CourtUI.review(title,desc,-price,'Open pack',buy);else buy();
  };
  function stock(type){
    return Object.entries(bag().stock).filter(([,n])=>n>0).map(([k])=>item(k)).filter(c=>c?.type===type);
  }
  function use(k){const s=bag().stock;if(!--s[k])delete s[k];}
  const note=s=>esc(models[s.brand]?modelName(s.brand):'Shoe')+' · '+(s.left==null?'Permanent':s.left+' games left')+' · '+Object.entries(s.mods).map(([i,v])=>esc(ATT[i])+' +'+Number(v)).join(' / ');
  const equipped=c=>bag().worn[c.id]?'<p class="kit-note">Equipped · '+note(bag().worn[c.id])+'</p>':'';
  function compatible(c,s){
    const brand=scan(c.id).shoe;
    return owned(c.id)&&c.g!=='fa'&&models[s.brand]&&(brand==='Any'||Shoes.brands[Shoes.brand(s.brand)]===brand);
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
  // The three steps of a shoe, then what is in the locker.
  const step=(n,t,d,on)=>'<li class="'+(on?'on':'')+'"><b>'+n+'</b><span><strong>'+t+'</strong>'+d+'</span></li>';
  V.gear=()=>CP()+'<section class="mhero lab" style="--bg:url(look/fx/planks3.webp)"><div><small>Consumables</small><h1 class="mword">Shoe Lab</h1><p>Put boosts into a pair of shoes and give it to a player whose card wears that maker. The boosts go into NBA 2K23 with the card. Diamond shoes last forever.</p><div class="row"><button class="go" data-a="go" data-k="packs">Open packs</button><button data-a="go" data-k="badges">Badge Lab'+(BadgeLab.ready()?'<em class="dot">'+BadgeLab.ready()+'</em>':'')+'</button></div></div>'+
    '<ol class="lab-st">'+step(1,'Colorway',stock('shoe').length+' in your locker',stock('shoe').length)+step(2,'Boosts',stock('boost').length+' in your locker',stock('boost').length)+step(3,'Player',bag().made.length+' pair'+(bag().made.length===1?'':'s')+' ready to wear',bag().made.length)+'</ol></section>'+
    (bag().made.length?'<h2 class="mt">Ready to wear</h2><div class="grid g2 mt">':'')+bag().made.map((s,i)=>'<div class="box row sp"><strong>'+note(s)+'</strong><button class="go" data-a="gearPlayers" data-i="'+i+'">Choose player</button></div>').join('')+(bag().made.length?'</div>':'')+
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
    modal('<div class="row sp"><h2>'+esc(b?badge[b.r]+' · '+b.n:modelName(s.brand)+' · Eligible players')+'</h2><button data-a="close">Done</button></div><input id="kit-search" placeholder="Search eligible players" aria-label="Search eligible players"><p id="kit-total"></p><div class="cards" id="kit-list"></div><button id="kit-more">More players</button>');
    const input=$('#kit-search');let limit=36;
    const render=()=>{
      const found=list.filter(c=>norm(c.n).includes(norm(input.value)));
      $('#kit-total').textContent=found.length+' eligible editions';
      $('#kit-list').innerHTML=found.slice(0,limit).map(c=>card(c,{a:'equip',x:b?'data-badge="'+b.i+'"':''})).join('');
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
    '<h3 class="mt">Eligible badges</h3><div class="bgrid">'+BN.map((n,i)=>can(c,i)?'<span class="kit-note"><i class="badge-arrow">↑</i> '+esc(n)+' · '+level(i)+'</span>':'').join('')+'</div>'+(!u.u?'<p>This edition has no published badge upgrades.</p>':'<div class="row mt"><button data-a="badgelab" data-id="'+id+'">Open the Badge Lab</button></div>'));
  }
  A.equip=e=>equip(e.dataset.id,e.dataset.badge);
  A.wear=e=>{
    const {id,i}=e.dataset,c=BY[id],s=bag().made[i];
    if(!s||!compatible(c,s))return;
    CourtUI.review('Equip shoes on '+c.n+'?',note(s)+(bag().worn[id]?' This replaces the existing shoe permanently.':''),null,'Equip',()=>{
      if(s!==bag().made[i]||!compatible(c,s))return;
      bag().worn[id]=bag().made.splice(+i,1)[0];num('shoe');save();equip(id);toast('Shoe equipped for your next game.');
    });
  };
  A.consumeBadge=e=>{
    const {id,k}=e.dataset,c=BY[id],b=item(k);
    if(!owned(id)||!b||!allowed(c,b)||!bag().stock[k])return;
    CourtUI.review('Apply '+b.n+'?',c.n+' · '+badge[+upped(c).b[b.i]]+' → '+badge[b.r],null,'Apply badge',()=>{
      if(!owned(id)||!bag().stock[k]||!allowed(c,b))return;
      BadgeLab.apply(id,b.i,b.r,{card:k});
    });
  };
  return {attrs:()=>attrs,stock,allowed,use,bag,note,compatible,rack,GRADE:badge,svg:metalSvg,wrap,gameShoe,pack,collect,face,packs,afterGame,addShoe,equipped,can,item,held};
})();
