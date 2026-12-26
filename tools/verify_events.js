// Seasonal events, the token market, collection rewards and controller paging against a pretend launcher.
// Needs Node with Playwright and a Chromium. Run: node tools/verify_events.js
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
let fail=0;const ok=(n,c,x='')=>{if(!c)fail++;console.log(c?'ok  ':'FAIL',n,x);};
(async()=>{
 await new Promise(r=>srv.listen(0,r));const port=srv.address().port,b=await chromium.launch(),errs=[];
 async function day(when){state=null;const p=await b.newPage({viewport:{width:1440,height:900}});p.on('pageerror',e=>errs.push(when+' '+e.stack));
  await p.clock.install({time:new Date(when)});await p.route(u=>u.hostname!=='localhost',r=>r.abort());await p.goto(`http://localhost:${port}/`);await p.waitForFunction('typeof S!=="undefined"&&S&&typeof bestFive==="function"');
  await p.evaluate(()=>{S.started=true;S.name='Night Shift';let k=0;for(const c of ALL)if((k++%3)===0&&!RewardCards[c.id])S.own[c.id]=1;S.line=bestFive(owned(),13).map(c=>c.id);S.tt=S.line.slice(0,3);S.mt=5e5;S.tok=100;S.cut='off';save();go('home');});return p;}
 // every event opens on its first day, closes after its last, and all its pages draw
 const list=[['tip','2027-09-09','2027-09-24'],['night','2027-10-28','2027-11-01'],['turkey','2027-11-21','2027-12-01'],['xmas','2027-12-13','2027-12-31'],['ny','2027-12-31','2028-01-13'],['lunar','2027-01-13','2027-01-27'],['orbit','2027-01-27','2027-02-11'],['allstar','2027-02-11','2027-02-25'],['bracket','2027-03-13','2027-04-01'],['playoffs','2027-04-15','2027-05-19'],['summer','2027-07-01','2027-07-19']];
 for(const [k,from,after] of list){
  const p=await day(from+'T10:00:00');
  const a=await p.evaluate(async k=>{const e=Fest.by(k),r={live:Fest.live().map(x=>x.k),same:e.sets.every(pk),grand:!e.grand||!!BY[e.grand]&&RewardCards[e.grand].event===k,sale:Fest.sale().length};A.fest({dataset:{k}});for(const t of ['tasks','cards','shop','packs']){A.festtab({dataset:{k:t}});r[t]=$('#main').textContent.length;}r.flat=['home','events','packs'].every(v=>{go(v);return $('#main').scrollWidth<=$('#main').clientWidth+1;});return r;},k);
  ok(k+' opens',a.live.includes(k)&&a.same&&a.grand&&a.sale>0&&a.shop>100&&a.flat,JSON.stringify(a));
  await p.close();const q=await day(after+'T00:30:00');ok(k+' closes',!(await q.evaluate(()=>Fest.live().map(x=>x.k))).includes(k));await q.close();
 }
 // Thanksgiving, played through
 let p=await day('2027-11-22T12:00:00');
 const t=await p.evaluate(()=>{
  const e=Fest.by('turkey'),f=ALL.find(c=>TH(c)==='Ferocious'),out={};
  const G=(k,cards)=>({m:{k},size:5,me:{cards:cards||mine(13)},ct:k==='ct'});
  const play=(k,win,rows,real)=>{Fest.box(rows||[]);if(win&&['tt','ct','dom'].includes(k))num(k);return Fest.finish(G(k),win,win?90:80,win?80:90,real);};
  out.say=play('ct',true);out.one=Fest.st(e).cur;play('ct',false);out.two=Fest.st(e).cur;play('tt',true,[],true);out.three=Fest.st(e).cur;
  play('ct',true,[{id:f.id,tp:7,pts:21}]);out.feroc=Fest.due(e).includes(8);play('ct',true);play('ct',true);out.due=Fest.due(e);
  A.festtask({dataset:{k:'turkey',i:0}});out.claimed=!!Fest.st(e).got[0];const c0=Fest.st(e).cur;A.festtask({dataset:{k:'turkey',i:0}});out.once=Fest.st(e).cur===c0;
  A.festgrand({dataset:{k:'turkey'}});out.early=!Fest.st(e).grand;
  e.t.forEach((_,i)=>Fest.st(e).got[i]=1);const h=(S.held||{})['3!']||0;A.festgrand({dataset:{k:'turkey'}});out.grand=S.held['3!']===h+1&&S.opts.length===1&&S.opts[0].ids.length===5&&S.opts[0].ids.every(i=>BY[i].g==='pink');
  A.festgrand({dataset:{k:'turkey'}});out.twice=S.opts.length===1;out.goals=liveGoals({m:{k:'tt'},me:{cards:[]}}).some(g=>g.period==='f_turkey');return out;});
 ok('games pay plates',t.one===3&&t.two===4&&t.three===10,JSON.stringify(t));ok('agenda with a set',t.feroc);ok('pieces claim once',t.claimed&&t.once);ok('final prize',t.early&&t.grand&&t.twice);ok('goals reach the tracker',t.goals!==undefined);
 await p.evaluate(()=>{$('#show')&&($('#show').hidden=true);Fest.st(Fest.by('turkey')).cur=100;go('fest');A.festbuy({dataset:{k:'turkey',i:'tok'}});});
 const tk=await p.evaluate(()=>S.tok);await p.evaluate(()=>document.querySelector('.trade-review .go').click());
 ok('exchange',await p.evaluate(tk=>S.tok===tk+24&&Fest.st(Fest.by('turkey')).cur===92&&Fest.st(Fest.by('turkey')).buy.tok===1,tk));await p.close();
 // Happy Holidays: doors, gate outside the event and the ticket
 p=await day('2027-12-14T12:00:00');
 const x=await p.evaluate(()=>{const D=Fest.doors().map(c=>c.id);Missions.progress().play=1;Missions.progress().margin=1;S.n.play=1;return {n:D.length,open:D.filter(i=>!Fest.shut(i)).length,first:Missions.status(D[0]).ready,late:Missions.status(D[4]).ready};});
 ok('a door a day',x.n===15&&x.open===2&&x.first&&!x.late,JSON.stringify(x));await p.close();
 p=await day('2027-06-10T12:00:00');
 const g=await p.evaluate(()=>{const id=Fest.doors()[0].id,Y=ALL.find(c=>RewardCards[c.id]&&RewardCards[c.id].event==='lunar').id;Missions.progress().play=5;S.n.play=5;const r={shut:!Missions.status(id).ready&&/Back on 13 December/.test(Fest.shut(id)),cap:!Missions.status(Y).playable};A.fest({dataset:{k:'xmas'}});A.festopen({dataset:{k:'xmas'}});document.querySelector('.trade-review .go').click();r.open=Fest.live().map(e=>e.k).join();r.tok=S.tok;r.ready=Missions.status(id).ready;A.festopen({dataset:{k:'lunar'}});r.single=!document.querySelector('.trade-review').open;return r;});
 ok('closed outside its days',g.shut&&g.cap);ok('a ticket opens it again',g.open==='xmas'&&g.tok===75&&g.ready&&g.single,JSON.stringify(g));
 // Out of Orbit's own goals, token prices, claims, old saves
 await p.close();p=await day('2027-01-28T12:00:00');
 const o=await p.evaluate(()=>{const id=n=>ALL.find(c=>c.n===n&&SN(c)==='Season 4 / S4 Takeover Rewards II').id;const B=id('Baron Davis'),W=id('Willis Reed');num('tt',14);const r={a:Missions.status(B).ready};num('tt');r.b=Missions.status(B).ready;for(let i=0;i<10;i++)Fest.finish({m:{k:'dom'},me:{cards:[]}},true,9,1,false);r.w=Missions.status(W).ready;A.missionClaim({dataset:{id:B}});r.own=S.own[B]===1&&Missions.progress()[B]===1;
  const S1=ALL.filter(c=>c.s<30&&RewardCards[c.id]);r.price=n=>0;r.luka=RewardCards[S1.find(c=>c.n==='Luka Doncic').id].price;r.trae=RewardCards[S1.find(c=>c.n==='Trae Young').id].price;r.lav=RewardCards[S1.find(c=>c.n==='Zach LaVine').id].price;r.kat=RewardCards[S1.find(c=>c.n==='Karl-Anthony Towns').id].price;return r;});
 ok('Out of Orbit goals',!o.a&&o.b&&o.w&&o.own,JSON.stringify(o));ok('prices of 2022',o.luka===30&&o.trae===20&&o.lav===15&&o.kat===15);
 await p.evaluate(()=>{$('#show')&&($('#show').hidden=true);A.seriesteam({dataset:{i:15}});A.missionClaim({dataset:{id:ALL.find(c=>c.s<30&&c.n==='Luka Doncic').id}});});
 const before=await p.evaluate(()=>S.tok);await p.evaluate(()=>document.querySelector('.trade-review .go').click());
 ok('token market sells Series 1',await p.evaluate(b=>S.tok===b-30&&S.own[ALL.find(c=>c.s<30&&c.n==='Luka Doncic').id]===1&&view==='tokens',before));
 await p.evaluate(()=>{$('#show')&&($('#show').hidden=true);});
 const z=await p.evaluate(()=>{const r={};for(const k of ['trophy','collector','series2','alltime','collections','takeover']){A.prizetab({dataset:{k}});r[k]=document.querySelectorAll('#main .pz,#main .levels article,#main .crw,#main .tk-g article').length;}A.prize({dataset:{id:ALL.find(c=>SN(c)==='Rewards / Trophy Case Reward'&&c.o===96).id}});r.modal=!$('#modal').hidden;return r;});
 ok('collection rewards',z.trophy===36&&z.collector===12&&z.series2===30&&z.alltime===30&&z.collections>=25&&z.takeover===6&&z.modal,JSON.stringify(z));
 // An old save without any of this
 const old=await p.evaluate(()=>{for(const k in S.per)if(k[0]==='f')delete S.per[k];delete S.replay;delete S.archive;go('events');return Fest.st(Fest.by('orbit')).cur===0;});ok('older saves',old);
 // paging with the triggers of a controller
 await p.close();p=await day('2027-06-10T12:00:00');
 const pg=await p.evaluate(()=>{go('coll');const f=()=>document.querySelector('#cl .card').dataset.id+document.querySelector('.pager span').textContent;const a=f();document.querySelector('.pager button:last-child').click();const c=f();const m=$('#main');return {a,c,fits:m.scrollHeight-m.clientHeight};});ok('collection turns pages',pg.a!==pg.c&&pg.fits<120,JSON.stringify(pg));
 const bars=await p.evaluate(()=>['home','play','events','packs','coll','sets','tokens','agenda','prizes','missions','market','lineup','set'].filter(v=>{go(v);return [...document.querySelectorAll('*')].some(e=>getComputedStyle(e).scrollbarWidth!=='none'&&/auto|scroll/.test(getComputedStyle(e).overflowY)&&e.scrollHeight>e.clientHeight+2&&e.tagName!=='TEXTAREA');}));ok('no scroll bars',!bars.length,bars.join());
 console.log('errors',errs,fail||errs.length?'FAILED':'all good');await b.close();process.exit(fail||errs.length?1:0);
})();
