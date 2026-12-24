// Reward cards stay out of packs, the Vault, the weekly Takeover and the collection claims, against a pretend launcher.
// Needs Node with Playwright and a Chromium. Run: node tools/verify_rewards.js
const {chromium}=require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const APP=path.resolve(__dirname,'../app');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.json':'application/json'};
const srv=http.createServer((q,r)=>{q.resume();const u=new URL(q.url,'http://x');const J=o=>{r.writeHead(200,{'content-type':'application/json'});r.end(JSON.stringify(o));};
 if(u.pathname.startsWith('/api/'))return J(u.pathname==='/api/info'?{game:'P:/x',found:true,error:'',patched:false,running:false}:{ok:true,empty:true});
 const f=path.join(APP,decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
 if(f.startsWith(APP)&&fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});return fs.createReadStream(f).pipe(r);}
 r.writeHead(404);r.end('{}');});
let fail=0;const ok=(n,c,x='')=>{if(!c)fail++;console.log(c?'ok  ':'FAIL',n,c?'':typeof x==='string'?x:JSON.stringify(x));};
(async()=>{
 await new Promise(r=>srv.listen(0,r));const b=await chromium.launch(),errs=[];
 async function open(reduced){const c=await b.newContext({viewport:{width:1440,height:900},reducedMotion:reduced?'reduce':'no-preference'}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.stack));await p.route(u=>u.hostname!=='localhost',r=>r.abort());await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForFunction('typeof S!=="undefined"&&S&&typeof bestFive==="function"');
  await p.evaluate(()=>{S.started=true;S.name='Night Shift';let k=0;for(const c of ALL)if((k++%3)===0&&!RewardCards[c.id])S.own[c.id]=1;S.line=bestFive(owned(),13).map(c=>c.id);S.tt=S.line.slice(0,3);S.mt=5e5;S.tok=100;S.cut='off';save();go('home');$('#modal').hidden=true;});return p;}

 // ---------- packs ----------
 async function packs(){const p=await open();const r=await p.evaluate(()=>{
   const bad=[],see=(from,L)=>{for(const c of L)if(c&&BY[c.id]&&RewardCards[c.id])bad.push(from+': '+c.n);};
   for(const g of Object.keys(GEMS))see('tier '+g,poolOf(g)); for(const q of realPacks())see(q.n,q.c); for(const s of spotSets())see('spotlight',s.c);
   for(let i=0;i<400;i++)for(const q of PACKS)see('pack '+q.n,rip(q)); for(const q of realPacks())for(let i=0;i<8;i++)see('set pack '+q.n,ripReal(q,i%2));
   for(let h=0;h<40;h++){S.market=null;market();see('market',(S.market?.L||[]).map(l=>BY[l.id]));}
   const left=Object.keys(RewardCards).filter(id=>RewardCards[id].group==='Collection rewards');
   return {bad:[...new Set(bad)].slice(0,8),n:left.length,sets:left.every(id=>RewardCards[id].ids.length&&!RewardCards[id].ids.includes(id)&&RewardCards[id].ids.every(i=>BY[i]&&!RewardCards[i]))};}).catch(e=>({bad:[String(e)]}));
  ok('no reward card in any pack, pool or market',!r.bad.length,r.bad);ok('42 collection rewards, each earned with cards that packs hold',r.n===42&&r.sets,r);
  await p.context().close();}

 // ---------- the Vault ----------
 async function vault(){const p=await open(true);const r=await p.evaluate(()=>{
   const o={},W=weekNo(),rows=[];for(let w=0;w<12;w++)for(const m of ['tt','unl']){const L=Vault.row(m,W+w);rows.push(L.map(x=>JSON.stringify(x.r)).join());o.six=(o.six??true)&&L.length===6&&L.reduce((a,x)=>a+x.w,0)===100;}
   o.turns=new Set(rows).size; o.same=JSON.stringify(Vault.row('tt'))===JSON.stringify(Vault.row('tt'));
   S.vault={m:3,n:4,wait:2,box:[1]};o.old=Vault.odds()===1;const a=Vault.roll(),b=Vault.roll();o.oldBoth=a.open&&b.open&&S.vault.n===6&&S.vault.wait===0&&!S.vault.box;o.none=Vault.roll()===null;
   S.vault={m:0,n:0,wait:0};let open=0,run=0,worst=0;const N=6000,got={};for(let i=0;i<N;i++){Vault.win('tt');while(S.vault.wait){const x=Vault.roll();if(x.open){open++;run=0;const k=x.p.r.c?'player':Object.keys(x.p.r)[0];got[k]=(got[k]||0)+1;}else worst=Math.max(worst,++run);}}
   const n=N*(Vault.double().on?2:1);o.rate=open/n;o.worst=worst;o.got=got;o.count=S.vault.n===open;return o;});
  ok('rows of six that change every week',r.six&&r.turns>=20&&r.same,r);ok('Vaults won before v1.10.0 still open',r.old&&r.oldBoth&&r.none,r);ok('opens about 4 times in 10, never five misses in a row',r.rate>.36&&r.rate<.46&&r.worst===4&&r.count,r);ok('players are the rarer prizes',r.got.player/6000<.2&&r.got.player>0,r.got);
  const s=await p.evaluate(async()=>{for(const c of Take.list())delete S.own[c.id];const id=Vault.row('tt').find(x=>x.tag==='Takeover').r.c;S.vault={v:2,q:['tt'],sure:1,m:0,n:0,wait:1};const R=Math.random;Math.random=()=>.33;const x=Vault.roll();Math.random=R;return {id,got:x.p.r.c,own:S.own[id],pr:Missions.progress()[id],cl:S.archive.claimed[id],reset:Vault.row('tt').some(y=>y.r.c===id)};});
  ok('a Takeover captain from the Vault counts for the profile',s.got===s.id&&s.own===1&&s.pr===1&&s.cl===1&&!s.reset,s);
  await p.evaluate(()=>{S.vault={v:2,q:['tt'],sure:1,m:0,n:0,wait:1};save();Vault.open();});await p.waitForSelector('#show .vd');await p.click('#show [data-k=open]');await p.waitForSelector('.vw',{timeout:9000});ok('the door opens and shows the prize',await p.evaluate(()=>/received/.test($('#show .vw').textContent)&&S.vault.wait===0&&S.vault.n===1));await p.click('#show [data-k=ok]');ok('and closes again',await p.evaluate(()=>Show.el.hidden&&!Show.on));
  await p.evaluate(()=>{S.vault={v:2,q:['unl'],sure:0,m:1,n:0,wait:1};window.RR=Math.random;Math.random=()=>.99;Vault.open();});await p.click('#show [data-k=open]');await p.waitForSelector('.vs.no');ok('red lights: it stays closed, nothing is lost but the try',await p.evaluate(()=>S.vault.wait===0&&S.vault.m===2&&S.vault.n===0&&/40%/.test($('.vs-say').textContent)));await p.click('#show [data-k=ok]');await p.evaluate(()=>{Math.random=RR;});
  ok('a win gives a try in both modes',await p.evaluate(()=>{S.vault={m:0,n:0,wait:0};const n=Vault.double().on?2:1;ttWin(true);const a=S.vault.wait;unlEnd(true,10,null);return a===n&&S.vault.wait===2*n&&S.vault.q.includes('unl');}).catch(e=>String(e)));
  const f=await p.evaluate(()=>['tt','unl'].filter(v=>{go(v);return !document.querySelector('.vp')||document.querySelectorAll('.vp-i').length!==6||$('#main').scrollWidth>$('#main').clientWidth+1;}));ok('the prizes are on both pages',!f.length,f);await p.context().close();}

 // ---------- Takeover ----------
 async function takeover(){const p=await open(true);const r=await p.evaluate(()=>{
   const o={},L=Take.list(),c=Take.cap(),J=Take.jobs(c);o.n=L.length;o.year=new Set(Array.from({length:35},(_,i)=>Take.of(weekNo()+i).id)).size;o.jobs=L.every(x=>{const j=Take.jobs(x);return j.length>=5&&j.length<=6&&j.every(y=>y.t&&y.g>0&&typeof y.f==='function'&&prizeText(y.r));});
   o.real=['Deron Williams','Andrew Wiggins','Nate Archibald','Kevin Johnson','Alex English','Shawn Kemp'].every(n=>L.some(x=>x.n===n));
   const before=JSON.stringify(S.take);Prizes.open('takeover');go('agenda');o.quiet=JSON.stringify(S.take)===before;
   // a huge team game with five players of his franchise in the lineup finishes the agenda
   const me=ALL.filter(x=>Take.teamOf(x)===RewardCards[c.id].club).slice(0,13);const teams=ALL.filter(x=>x.o>80);let i=0;
   while(Take.done(c.id)<J.length&&i<60){const rows=me.slice(0,5).concat(teams.filter(x=>[0,1,2,3,4].includes(x.p)).slice(i*9,i*9+9)).map(x=>({id:x.id,pts:40,reb:14,ast:14,stl:4,blk:4,tp:8,fpm:0,fgm:18}));Take.box(rows);Take.finish({m:{k:['ct','tt','unl','dom','spot'][i%5]},me:{cards:me}},true);i++;}
   o.games=i;o.done=Take.done(c.id)===J.length;o.prog=Missions.progress()[c.id]===1;const t=S.tok,m=S.mt;Take.due(c.id).slice().forEach(k=>A.takegoal({dataset:{id:c.id,i:k}}));o.paid=Object.keys(S.take.got).length===J.length&&(S.tok>t||S.mt>m);o.twice=!Take.due(c.id).length;
   o.ready=Missions.status(c.id).ready;return o;});
  ok('35 captains, each with an agenda of its own',r.n===35&&r.year===35&&r.jobs&&r.real,r);ok('looking at the pages changes nothing',r.quiet);ok('games finish the goals, every goal pays once',r.done&&r.paid&&r.twice&&r.prog,r);ok('all goals bring the captain',r.ready,r);
  await p.evaluate(()=>{$('#show')&&($('#show').hidden=true);Show.on=false;A.missionClaim({dataset:{id:Take.cap().id}});});ok('claimed',await p.evaluate(()=>S.own[Take.cap().id]===1));
  const q=await p.evaluate(()=>{Show.on=false;$('#show')&&($('#show').hidden=true);const x=Take.list().find(c=>!S.own[c.id]&&!Take.run(c.id));A.takepick({dataset:{id:x.id}});const t=S.tok;document.querySelector('.trade-review .go').click();return {paid:t-S.tok,runs:!!Take.run(x.id),live:Take.live().length,one:(()=>{const y=Take.list().find(c=>!S.own[c.id]&&!Take.run(c.id));A.takepick({dataset:{id:y.id}});return !document.querySelector('.trade-review').open;})()};});
  ok('an older agenda for 15 tokens, one at a time',q.paid===15&&q.runs&&q.live===2&&q.one,q);
  ok('old Triple Threat wins against a captain still count',await p.evaluate(()=>{const x=Take.list().find(c=>!S.own[c.id]&&!Take.run(c.id));Missions.progress()[x.id]=1;return Missions.status(x.id).ready;}));
  ok('a full Clutch Time run brings a captain',await p.evaluate(()=>{const c=Take.spare();payPrize({take:1});return S.own[c.id]===1&&Missions.progress()[c.id]===1;}));await p.context().close();}

 // ---------- collection rewards ----------
 async function collect(){const p=await open(true);const r=await p.evaluate(()=>{const L=Collect.list(),e=L.find(x=>x.x.n==='Fire and Ice');const o={n:L.length,all:L.reduce((a,x)=>a+x.R.length,0)};e.ids.slice(1).forEach(i=>S.own[i]=1);delete S.own[e.ids[0]];Collect.claim(e.x.i);o.early=!document.querySelector('.trade-review').open;S.own[e.ids[0]]=1;Prizes.open('collections');o.btn=!!document.querySelector('.cr-h [data-a=collclaim]');Collect.claim(e.x.i);o.ask=document.querySelector('.trade-review').open;document.querySelector('.trade-review .go').click();o.own=e.R.every(x=>S.own[x.id]===1&&S.archive.claimed[x.id]);o.lock=e.ids.every(i=>Keep.locked(i));o.sell=e.ids.every(i=>RewardLocked(S,i));return o;});
  ok('all collections are listed',r.n===31&&r.all===50,r);ok('not before the last card',r.early);ok('one step locks in and claims both players',r.btn&&r.ask&&r.own&&r.lock&&r.sell,r);
  await p.waitForSelector('.cs-r',{timeout:8000});ok('the claim shows both',await p.evaluate(()=>document.querySelectorAll('.cs-r .card').length===2));await p.click('#show .go');ok('back on the page',await p.evaluate(()=>Show.el.hidden&&!!document.querySelector('.crw.got')));
  const h=await p.evaluate(()=>{const e=Collect.list().find(x=>x.x.n==='Hero'),F=e.steps.find(s=>s.ids.length===10);F.ids.forEach(i=>S.own[i]=1);e.steps.find(s=>s.ids.length===15).ids.forEach(i=>delete S.own[i]);Collect.claim(e.x.i);document.querySelector('.trade-review .go').click();return {chet:S.own[F.R[0].id],other:e.steps.find(s=>s.ids.length===15).R.every(x=>!S.own[x.id])};});ok('a set with steps pays each step on its own',h.chet===1&&h.other,h);await p.context().close();}
 await Promise.all([packs(),vault(),takeover(),collect()].map(x=>x.catch(e=>ok('ran to the end',false,e.stack))));
 if(errs.length)console.log(errs);console.log(fail||errs.length?'FAILED':'all good');await b.close();process.exit(fail||errs.length?1:0);
})();
