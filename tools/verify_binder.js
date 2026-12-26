// One of each, locking in, looks as cards, the binder, ways to get a card and the pack boxes against a pretend launcher.
// Needs Node with Playwright and a Chromium. Run: node tools/verify_binder.js [rules|looks|pages|boxes]
const {chromium}=require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const APP=path.resolve(__dirname,'../app');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.json':'application/json'};
let state=null;
const srv=http.createServer((q,r)=>{let b=[];q.on('data',d=>b.push(d));q.on('end',()=>{const u=new URL(q.url,'http://x');const J=o=>{r.writeHead(200,{'content-type':'application/json'});r.end(JSON.stringify(o));};
 if(u.pathname.startsWith('/api/')){const k=u.pathname.slice(5);
  if(k==='state'){if(q.method==='POST'){state=JSON.parse(Buffer.concat(b));return J({ok:true});}return J(state||{empty:true});}
  if(k==='cache')return J({empty:true});
  if(k==='info')return J({game:'P:/x',found:true,error:'',patched:false,running:false});
  return J({ok:true,empty:true});}
 const f=path.join(APP,decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
 if(f.startsWith(APP)&&fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});return fs.createReadStream(f).pipe(r);}
 r.writeHead(404);r.end('{}');});});
let fail=0;const ok=(n,c,x='')=>{if(!c)fail++;console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(x));};
(async()=>{
 await new Promise(r=>srv.listen(0,r));const port=srv.address().port,b=await chromium.launch(),errs=[];
 async function open(calm=true){state=null;const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:calm?'reduce':'no-preference'});p.on('pageerror',e=>errs.push(e.stack));p.setDefaultTimeout(15000);
  await p.route(u=>u.hostname!=='localhost',r=>r.abort());await p.goto(`http://localhost:${port}/`);await p.waitForFunction('typeof S!=="undefined"&&S&&typeof bestFive==="function"');
  await p.evaluate(()=>{S.started=true;S.name='Night Shift';let k=0;for(const c of ALL)if((k++%3)===0&&!RewardCards[c.id])S.own[c.id]=1;S.line=bestFive(owned(),13).map(c=>c.id);S.tt=S.line.slice(0,3);S.mt=9e6;S.tok=100;S.cut='off';S.snd=0;save();go('home');});return p;}
 const yes=p=>p.click('.trade-review .go');
 const rules=async()=>{const p=await open();
  // a second copy: the new one is sold, then the old one goes with everything on it
  let r=await p.evaluate(()=>{const id=S.line[0];S.own[id]=2;S.gear={stock:{},made:[],worn:{[id]:{brand:12,r:4,left:null,mods:{7:3}}}};S.up={[id]:{a:{shoot:2},b:{12:1}}};Keep.check();window.m0=S.mt;window.id0=id;return {n:document.querySelectorAll('#modal .kp-s').length,x:document.querySelector('.kp-s.old .kp-x').innerText};});
  ok('both copies are shown',r.n===2&&/LeBron/.test(r.x)&&/Posterizer/.test(r.x)&&/Shooting \+2/.test(r.x),r);
  await p.click('.kp-s.new [data-a=keepsell]');
  ok('sell the new copy',await p.evaluate(()=>S.own[id0]===1&&S.mt>m0&&!!S.gear.worn[id0]&&!!S.up[id0]&&$('#modal').hidden));
  await p.evaluate(()=>{S.own[id0]=2;Keep.check();});await p.click('.kp-s.old [data-a=keepauction]');await yes(p);
  ok('the upgraded copy to auction',await p.evaluate(()=>S.own[id0]===1&&S.lst.some(x=>x.id===id0)&&!S.gear.worn[id0]&&!S.up[id0]));
  ok('taking it back asks again',await p.evaluate(async()=>{const i=S.lst.findIndex(x=>x.id===id0);if(!A.unlist)return 'no unlist';A.unlist({dataset:{i}});await new Promise(r=>setTimeout(r,900));return !!$('#modal .kp');})===true);
  await p.click('.kp-s.new [data-a=keepsell]');
  // old saves with many extras
  await p.evaluate(()=>{for(const c of ALL.slice(0,30))S.own[c.id]=3;Looks.state().dup.push('ball:'+BALLS[4][0]);Keep.check();});
  ok('many extras at once',await p.isVisible('.kp.many'));await p.click('[data-a=keepall][data-k=sell]');await yes(p);
  ok('all sold, one stays',await p.evaluate(()=>Object.values(S.own).every(n=>n<=1)&&!Looks.state().dup.length&&Keep.total()===0));
  // lock in, claim, no sale
  r=await p.evaluate(()=>{const x=sets().find(y=>y.k==='s126');x.c.forEach(c=>S.own[c.id]=1);const id=Binder.prizes(126)[0],a=Missions.status(id);S.dom[0]=1;A.set({dataset:{k:'s126'}});return {id,n:a.value,ready:a.ready,b:!!document.querySelector('.bn [data-a=lockin]')};});
  ok('owned is not locked in',r.n===0&&!r.ready&&r.b,r);await p.click('.bn [data-a=lockin]');await yes(p);
  r=await p.evaluate(id=>{const x=sets().find(y=>y.k==='s126'),c=x.c[0],n=S.own[c.id];const a=Missions.status(id).ready;A.quick&&A.quick({dataset:{id:c.id}});const lk=document.querySelectorAll('.bcd.lk').length;return {a,lk,res:RewardLocked(S,c.id),n,still:S.own[c.id]};},r.id);
  ok('locked in',r.a&&r.lk===8&&r.res&&r.still===1,r);
  await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());A.missionClaim({dataset:{id:Binder.prizes(126)[0]}});});await p.waitForTimeout(400);
  ok('collection reward',await p.evaluate(()=>S.own[Binder.prizes(126)[0]]===1));
  await p.close();};
 const looks=async()=>{const p=await open();
  const r=await p.evaluate(()=>{const n={},seen={};for(let i=0;i<4000;i++){const c=Looks.draw();n[c.g]=(n[c.g]||0)+1;seen[c.look]=1;}const min=GO.indexOf('emerald'),five=Array.from({length:300},()=>Looks.five()[0]).every(c=>GO.indexOf(c.g)>=min);
   const c=Looks.item('uni',UNI[600][1]);const was=Looks.has('uni',c.id);Looks.collect(c);const now=Looks.has('uni',c.id);Looks.collect(c);const dup=Looks.state().dup.length;const w=UNI.find(u=>!Looks.has('uni',u[1]))[1],b=look().uni;go('look');A.lkset({dataset:{k:'uni',id:w}});return {n,k:Object.keys(seen).length,five,was,now,dup,blocked:look().uni===b,ways:document.querySelectorAll('#modal .wayl>div').length};});
  ok('looks have levels',r.k===4&&r.n.gold>r.n.ruby&&r.n.ruby>(r.n.pink||0)&&r.five,r);ok('one of each look',!r.was&&r.now&&r.dup===1);ok('missing looks cannot be worn',r.blocked&&r.ways===3,r);
  await p.evaluate(()=>{A.close();Keep.check();});await p.click('[data-a=keeplook]');ok('a second look is sold',await p.evaluate(()=>!Looks.state().dup.length));
  await p.close();};
 const pages=async()=>{const p=await open();
  const r=await p.evaluate(()=>{const o={sets:sets().length,bad:[],img:new Set,ways:0};go('sets');o.seasons=document.querySelectorAll('.bn-g>button').length;let n=0;for(const x of [...document.querySelectorAll('.bn-g [data-a=bnseason]')].map(b=>b.dataset.k)){A.bnseason({dataset:{k:x}});n+=document.querySelectorAll('.bn-g>button').length;document.querySelectorAll('.bn .sl,.bn .sl *').forEach(e=>{const m=/url\("?([^")]+)/.exec(e.getAttribute('style')||'')||(e.tagName==='IMG'&&!e.dataset.k2?[0,e.getAttribute('src')||'']:0);if(m&&m[1].startsWith('look/'))o.img.add(m[1]);});}o.n=n;
   for(const x of sets()){A.set({dataset:{k:x.k}});const c=document.querySelectorAll('.bn-c .card').length;if(c!==x.c.length)o.bad.push(x.n);}
   for(const c of ALL){const h=Binder.ways(c);if(!h||h.length<60||/undefined|NaN/.test(h))o.bad.push(c.id);else o.ways++;}
   realPacks().forEach(x=>{const h=boxArt(x,10)+boxArt(x,20)+oddsTable(x);if(/undefined|NaN/.test(h))o.bad.push(x.n);});o.img=[...o.img];return o;});
  ok('every set is in a season',r.n===r.sets&&!r.bad.length,{...r,bad:r.bad.slice(0,9)});ok('set pictures exist',r.img.length>15&&r.img.every(f=>fs.existsSync(path.join(APP,f))),r.img);ok('ways for every card',r.ways>3000,r.ways);
  const q=await p.evaluate(()=>{const c=ALL.find(c=>!S.own[c.id]&&!RewardCards[c.id]);A.view({dataset:{id:c.id}});return document.querySelectorAll('#modal .wayl>div').length;});ok('missing card says how',q>=2,q);
  await p.close();};
 const boxes=async()=>{const p=await open(false);
  for(const f of ['b10','b20']){
   const r=await p.evaluate(async f=>{if(!$('#modal').hidden)A.close();const x=onSale().find(y=>y.f.includes(f)&&y.f.includes('b20'));S.mt=9e6;for(const c of x.p.c)delete S.own[c.id];const before=owned().length;A.buyreal({dataset:{k:x.p.id,f}});document.querySelector('.trade-review .go').click();await nap(700);const art=!!document.querySelector('.sbx .bxa.'+(f==='b20'?'n2':'n1'))&&document.querySelectorAll('.pkx').length===(f==='b20'?20:10);Show.click({});await nap(f==='b20'?2600:1900);return {art,fly:document.querySelectorAll('.fly .wrp').length,before,mt:S.mt};},f);
   ok(f+' opens',r.art&&r.fly===(f==='b20'?21:11)&&r.mt<9e6,r);await p.waitForTimeout(3200);
   for(let i=0;i<60&&await p.evaluate(()=>Show.on);i++){await p.evaluate(()=>{const B=[...document.querySelectorAll('#show .sui button')].filter(b=>!b.disabled&&b.offsetWidth),b=B.find(b=>/reveal|show|all|skip/i.test(b.textContent))||B.find(b=>/done|close|continue|collect|keep/i.test(b.textContent))||B[0];if(b)b.click();else if(Show.click)Show.click({});});await p.waitForTimeout(250);}
   ok(f+' ends',!(await p.evaluate(()=>Show.on)),await p.evaluate(()=>document.querySelector('#show').innerText.slice(0,200)));
   await p.waitForTimeout(2200);const k=await p.evaluate(()=>({t:Keep.total(),kp:!!$('#modal .kp')&&!$('#modal').hidden}));ok(f+' asks about duplicates',k.t===0||k.kp,k);
   if(k.kp){await p.evaluate(()=>document.querySelector('[data-a=keepall][data-k=sell],[data-a=keeplook],.kp-s.new [data-a=keepsell]').click());if(await p.isVisible('.trade-review .go'))await yes(p);await p.waitForTimeout(300);}
  }
  await p.close();};
 const P={rules,looks,pages,boxes},only=process.argv.slice(2),R=await Promise.allSettled(Object.keys(P).filter(k=>!only.length||only.includes(k)).map(k=>P[k]()));R.forEach(r=>{if(r.status==='rejected'){fail++;console.log('FAIL',r.reason.stack.slice(0,700));}});
 console.log('errors',errs,fail||errs.length?'SOMETHING FAILED':'all good');await b.close();srv.close();process.exit(fail||errs.length?1:0);
})();
