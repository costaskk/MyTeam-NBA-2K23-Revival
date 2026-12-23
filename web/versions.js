'use strict';
// Which version of the player a card means. NBA 2K23 has many players several times: young with an afro, older and bald,
// in another team's kit, each with a face, hair, body, gear and number of its own. The card's picture decides: a version
// chosen in the player sheet comes first, then what is known about the picture, then the team in the card's set.
const Versions=(()=>{
  const KEY='mt.versions',TEAM='mt.cardTeams';
  // Seen on the card itself: face number and roster team of the version.
  const ART={K2363021:[2061,93]};   // End Game Kobe Bryant: afro, number 8
  const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{};}catch{return {};}};
  let chosen=read(KEY),teams=read(TEAM);
  const plain=n=>n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z ]/g,'').replace(/ +/g,' ').trim();
  const stem=n=>plain(n).replace(/ (jr|sr|ii|iii|iv)$/,'').replace(/^ming yao$/,'yao ming');
  const data=()=>GameArt.now();
  // Every record of the player. A father and son with the same name stay apart.
  function all(c){
    const I=data();if(!I||!I.V)return [];
    if(!I.stems){I.stems={};for(const n in I.V)(I.stems[stem(n)]||=[]).push(n);}
    const names=I.V[plain(c.n)]?[plain(c.n)]:I.stems[stem(c.n)]||[];
    return names.length>1&&c.r>=0?I.V[names.find(n=>I.V[n].some(x=>x[0]===c.r))]||[]:names.length?I.V[names[0]]:[];
  }
  const rec=x=>({i:x[0],t:x[1],j:x[2],f:x[3]});
  const list=c=>all(c).map(rec);
  const club=t=>{const [city='',name='']=(data()?.T?.[t]||'').split('|');return {city,name:name.replace(/^All-Time /,'')};};
  // Seasons of the classic teams, rows 64 to 130 of the team table.
  const YEARS='64 64 70 71 71 76 84 85 85 85 86 88 88 89 90 90 90 90 92 92 93 93 94 94 95 95 96 97 97 97 97 98 99 99 00 00 01 01 02 02 03 03 03 04 04 05 05 06 06 06 07 07 07 09 10 10 11 11 12 12 13 13 13 15 15 16 18'.split(' ');
  function label(x){
    const {city,name}=club(x.t);
    if(x.t<30)return name+', this season';
    if(x.t>=131&&x.t<=160)return 'All-Time '+name;
    if(x.t>=64&&x.t<=130){const y=+YEARS[x.t-64];return `${y<30?2000+y:1900+y}-${String((y+1)%100).padStart(2,'0')} ${name}`;}
    if(x.t>=227&&x.t<=235)return 'Classic '+name;
    if(x.t===255||!name)return 'No team';
    return [city&&city!==name?city:'',name].filter(Boolean).join(' ');
  }
  // Of several records the one the card already uses, then the same face, then the same number.
  const nearest=(L,c)=>L.find(x=>x.i===c.r)||L.find(x=>x.f===c.f&&x.j===c.j)||L.find(x=>x.f===c.f)||L.find(x=>x.j===c.j)||L[0];
  // The version and why it was taken, or null when the closest ratings decide as before.
  // stock: without the owner's own choices, so two PCs come to the same version.
  function find(c,stock){
    if(!c||c.id?.[0]!=='K')return null;
    const L=list(c);if(!L.length)return null;
    const s=!stock&&chosen[c.id],mine=s&&(L.find(x=>x.i===s[0]&&x.f===s[1])||L.find(x=>x.f===s[1]&&x.t===s[2]));
    if(mine)return {...mine,why:'you'};
    const a=ART[c.id],known=a&&(L.find(x=>x.f===a[0]&&x.t===a[1])||L.find(x=>x.f===a[0]));
    if(known)return {...known,why:'art'};
    const set=SN(c),of=t=>L.filter(x=>x.t===t);
    let P=[];
    if(c.t<30){
      if(set.startsWith('All-Time'))P=of(131+c.t);
      else if(set.startsWith("'23 NBA")){P=of(c.t);if(!P.length)P=L.filter(x=>x.t<30);}
      else if(set.startsWith('Playoffs')){P=of(c.t);if(!P.length)P=L.filter(x=>x.t!==255&&club(x.t).name===TEAMS[c.t]);}
    }
    if(!stock&&!P.length&&teams[c.id])P=L.filter(x=>x.t!==255&&plain(club(x.t).city+' '+club(x.t).name)===plain(teams[c.id]));
    return P.length?{...nearest(P,c),why:'team'}:null;
  }
  // The card as the game gets it: face, hair, body, gear and number of its version. Ratings and moves stay the card's own.
  function apply(c,stock){const x=find(c,stock);return x?Object.assign({},c,{r:x.i,look:x.i,f:x.f||c.f,j:x.j}):c;}
  const record=c=>{const x=find(c);return x?x.i:c.r;};
  // One entry for each look: records with the same face, number and picture are the same to the eye.
  function looks(c){
    const I=data(),now=find(c),seen=new Map();
    for(const x of list(c)){
      const k=[x.f,x.j,I.P[x.i*2]||0].join();
      if(!seen.has(k)||now&&x.i===now.i||!now&&x.i===c.r)seen.set(k,x);
    }
    return [...seen.values()];
  }
  const faces=c=>new Set(list(c).map(x=>x.f)).size;
  // Owned cards of players with several faces that nothing has decided yet.
  const open=()=>ALL.filter(c=>S.own[c.id]&&!c.e&&faces(c)>1&&!find(c)).sort((a,b)=>b.o-a.o);
  function choose(id,x){
    if(x)chosen[id]=[x.i,x.f,x.t];else delete chosen[id];
    localStorage.setItem(KEY,JSON.stringify(chosen));GameArt.fresh();
  }
  // The team a public player page names, kept when the user reads that page.
  function learn(id,html){
    const m=/name="description" content="[^"]*?\bOVR\b[^",]*, ([A-Za-z0-9 .'-]{3,40}?)\. /.exec(html);
    if(m&&BY[id]){teams[id]=m[1];try{localStorage.setItem(TEAM,JSON.stringify(teams));}catch{}GameArt.fresh();}
  }

  // ---------- choosing by eye ----------
  let shown=null;
  async function sheet(id,from){
    const I=await GameArt.load(),c=BY[id];if(!c)return;
    const L=I?looks(c):[];if(!L.length)return toast('Your roster has no version of this player to choose from.',1);
    const now=find(c),used=now?now.i:c.r,next=open().filter(x=>x.id!==id);shown={id,L,from,next:next[0]?.id};
    modal(`<div class="ver"><div class="ver-c">${card(c,{a:'nop',cls:'big'})}</div><div><small class="eyebrow">Look in NBA 2K23</small><h2>${esc(c.n)}</h2><p>Pick the version that looks like the card. In the game the player gets its face, hair, body, gear and number. Ratings and moves stay the card's own.</p>
      <div class="ver-l">${L.map((x,n)=>`<button data-a="verset" data-n="${n}" aria-pressed="${x.i===used}"><span class="ver-p" data-n="${n}"></span><b>${esc(label(x))}</b><i>Number ${x.j===100?'00':x.j}</i></button>`).join('')}</div>
      <div class="row mt">${chosen[id]?'<button data-a="verset" data-n="auto">Let the app decide</button>':''}${next.length?`<button data-a="vernext">Next card to check (${next.length})</button>`:''}<button data-a="verback">Back</button></div></div></div>`);
    for(const e of document.querySelectorAll('.ver-p'))GameArt.portrait(c,L[+e.dataset.n]).then(L=>{if(e.isConnected)L.length?e.append(...L):e.classList.add('none');}).catch(()=>{});
  }
  Object.assign(A,{
    versions:e=>sheet(e.dataset.id,e.dataset.id),
    verset:e=>{
      const x=shown&&shown.L[+e.dataset.n],{id,from}=shown;choose(id,e.dataset.n==='auto'?null:x);
      toast(e.dataset.n==='auto'?'The app decides again.':`${BY[id].n}: ${label(x)}, number ${x.j===100?'00':x.j}. Used from the next game on.`);sheet(id,from);
    },
    vernext:()=>shown?.next&&sheet(shown.next,shown.from),
    verback:()=>shown?.from?A.view({dataset:{id:shown.from}}):A.close(),
    vercheck:async()=>{await GameArt.load();const L=open();L.length?sheet(L[0].id):toast('Nothing to check. Every card you own has its version.');}
  });
  const oldView=A.view;A.view=(e,...a)=>{
    oldView(e,...a);const id=e?.dataset?.id,c=BY[id],t=document.querySelector('#modal .player-tools');
    if(!c||!t||id[0]!=='K')return;
    GameArt.load().then(()=>{if(t.isConnected&&!t.querySelector('[data-a=versions]')&&looks(c).length>1)t.insertAdjacentHTML('beforeend',`<button data-a="versions" data-id="${esc(id)}">Look in NBA 2K23</button>`);});
  };
  return {find,apply,record,looks,list,label,learn,choose,open};
})();
