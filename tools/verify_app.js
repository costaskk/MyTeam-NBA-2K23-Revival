// A Clutch Time game against a pretend launcher: live page, level at the horn, sudden death, win screen, one close request, rewards.
// Needs Node with Playwright and a Chromium. Run: node tools/verify_app.js
const {chromium}=require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const APP=path.resolve(__dirname,'../app');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.json':'application/json'};
let state=null,cache=null,auto={id:'',state:'none',done:true},running=false,log=[];
const srv=http.createServer((q,r)=>{let b=[];q.on('data',d=>b.push(d));q.on('end',()=>{b=Buffer.concat(b);const u=new URL(q.url,'http://x');const J=o=>{r.writeHead(200,{'content-type':'application/json'});r.end(JSON.stringify(o));};
 if(u.pathname==='/test/auto'){auto=JSON.parse(b);return J({ok:1});}
 if(u.pathname==='/test/running'){running=JSON.parse(b);return J({ok:1});}
 if(u.pathname==='/test/log')return J(log);
 if(u.pathname.startsWith('/api/')){const k=u.pathname.slice(5);log.push(q.method+' '+k);
  if(k==='state'){if(q.method==='POST'){state=JSON.parse(b);return J({ok:true});}return J(state||{empty:true});}
  if(k==='cache')return J(cache||{empty:true});
  if(k==='auto'&&q.method==='GET')return J(auto);
  if(k==='info')return J({game:'P:/x',found:true,error:'',patched:false,running});
  if(k==='closegame'){running=false;return J({ok:true});}
  return J({ok:true,empty:true});}
 const f=path.join(APP,decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
 if(f.startsWith(APP)&&fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});return fs.createReadStream(f).pipe(r);}
 r.writeHead(404);r.end('{}');});});

const post=(k,o)=>fetch('http://localhost:2323/test/'+k,{method:'POST',body:JSON.stringify(o)});
let fail=0;const ok=(n,c,x='')=>{if(!c)fail++;console.log(c?'ok  ':'FAIL',n,x)};
(async()=>{await new Promise(r=>srv.listen(2323,r));const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.stack));
await p.route(u=>u.hostname!=='localhost',r=>r.abort());await p.goto('http://localhost:2323/');await p.waitForFunction('typeof S!=="undefined"&&S&&typeof bestFive==="function"');
const id=await p.evaluate(()=>{S.started=true;S.name='Night Shift';let k=0;for(const c of ALL)if((k++%3)===0)S.own[c.id]=1;S.line=bestFive(owned(),13).map(c=>c.id);S.tt=S.line.slice(0,3);S.w=34;S.l=11;S.mt=48250;S.tok=64;S.xp=7420;S.ct={w:5,l:2,run:4,out:1};go('play');
 const G=setup({k:'ct'});window.__G=G;const id='g'+Date.now();S.pend={id,m:G.m,eid:G.eid,name:G.opp.name,up:0,cards:G.opp.cards.map(c=>c.id),me:S.line.slice(),goals:liveGoals(G)};save();follow(G,id,'x');return id;});
const g=await p.evaluate(()=>S.pend.goals);ok('goals written',g.length>0,g.length+' '+g.map(x=>x.kind+':'+(x.counter||x.card)).join(' '));
await p.waitForTimeout(500);
const me=await p.evaluate(()=>__G.me.cards.slice(0,3).map(c=>({id:c.id,n:c.n})));
const pl=(a,b,c)=>({[me[0].id]:{name:me[0].n,pts:a,fg:'3/5',ast:2},[me[1].id]:{name:me[1].n,pts:b,reb:3,blk:1},[me[2].id]:{name:me[2].n,pts:c,tp:1,fg:'1/2'}});
const feed=[{n:1,side:'home',pts:3,clk:'2:40',score:'11-9'},{n:2,side:'away',pts:2,clk:'2:20',score:'11-11'},{n:3,side:'home',pts:3,clk:'1:58',score:'14-11'}];
const at=()=>Math.floor(Date.now()/1000);
const step=async(name,o)=>{await post('auto',Object.assign({id,done:false,at:at(),msg:'',mode:'ct',per:'1ST'},o));await p.waitForTimeout(2600);};
await step('2-live',{state:'playing',home:14,away:11,clk:'1:52',players:pl(7,4,3),feed,ct:{phase:'play',left:112,sd:false}});
ok('live score',await p.textContent('#live-home')==='14');
await step('3-crunch',{state:'playing',home:14,away:15,clk:'31.4',players:pl(7,4,3),feed:feed.concat({n:4,side:'away',pts:4,clk:'0:40',score:'14-15'}),ct:{phase:'crunch',left:31,sd:false}});
await step('4-sudden',{state:'playing',home:18,away:18,per:'2ND',clk:'4:51',players:pl(9,4,5),feed:feed.concat({n:5,side:'home',pts:4,clk:'0:02',score:'18-18'}),ct:{phase:'sudden',left:0,sd:true}});
ok('sudden death shown',/next bucket wins/i.test(await p.textContent('#game-message')));
const res={win:true,home:20,away:18,sudden:true,mode:'ct',at:at()};
await step('5-reading',{state:'reading',home:20,away:18,clk:'',per:'',players:pl(11,4,5),feed,ct:{phase:'over',left:0,sd:true},result:res});
const box=[me.map((m,i)=>({n:m.n.replace(/^(\w)\w*/,'$1.'),min:5,pts:[11,4,5][i],reb:3,ast:2,stl:0,blk:1,fg:'4-6',tp:'2-3'})),[{n:'L. James',min:5,pts:18,reb:3,ast:2,stl:0,blk:1,fg:'7-9',tp:'2-3'}]];
await post('running',true);
await post('auto',{id,state:'final',done:true,at:at(),home:20,away:18,box,shots:[{side:'home',points:4,clock:'0:02',score:'18-18'},{side:'home',points:3,clock:'1:58',score:'14-11'}],players:pl(11,4,5),ct:{phase:'over',left:0,sd:true},result:res});
await p.waitForSelector('#fx',{timeout:6000});await p.waitForTimeout(1300);
ok('prompt to close',/Close NBA 2K23 now/.test(await p.textContent('#fq2')));ok('victory',await p.textContent('#fw')==='Victory');
const b4=await p.evaluate(()=>({mt:S.mt,tok:S.tok,run:S.ct.run,w:S.w}));
// survives a reload at this point
ok('result kept for a reload',await p.evaluate(()=>S.pend&&S.pend.r&&S.pend.r.sd===true));
await p.click('[data-a=endclose]');await p.waitForTimeout(3500);
const af=await p.evaluate(()=>({mt:S.mt,tok:S.tok,run:S.ct.run,w:S.w,pend:S.pend}));ok('run and win counted',af.run===b4.run+1&&af.w===b4.w+1);ok('sudden bonus paid',/Sudden death winner/.test(await p.textContent('#modal')),`+${af.mt-b4.mt} MT +${af.tok-b4.tok}`);ok('no pending game',!af.pend);
const log=await(await fetch('http://localhost:2323/test/log')).json();ok('closed once',log.filter(x=>x==='POST closegame').length===1);
await p.waitForTimeout(6000);await p.evaluate(()=>Show.ui?.querySelector('[data-k=ok]')?.click());await p.waitForTimeout(900);
// loss
await p.evaluate(()=>{ended(__G,11,15,null,[],false)});await p.waitForTimeout(900);ok('defeat',await p.textContent('#fw')==='Defeat');
await p.click('[data-a=endstay]');await p.waitForTimeout(700);
// Four-pointers: the reader's score is the real one, NBA 2K23 shows less. Threes and fours stay apart, live and in the records.
for(let i=0;i<20;i++){await p.waitForTimeout(300);if(await p.evaluate(()=>{const e=document.querySelector('#show');if(!e||e.hidden||!e.offsetWidth)return true;Show.ui?.querySelector('[data-k=ok]')?.click();return false;})&&i>2)break;}
const f4=await p.evaluate(()=>{const G=setup({k:'ct'});window.__G=G;const id='g'+(Date.now()+1);S.pend={id,m:G.m,eid:G.eid,name:G.opp.name,up:0,cards:G.opp.cards.map(c=>c.id),me:S.line.slice(),goals:liveGoals(G)};save();follow(G,id,'x');return{id,me:G.me.cards.slice(0,3).map(c=>({id:c.id,n:c.n})),n:Object.assign({},S.n),cs:Object.assign({tp:0,pts:0},(S.cs||{})[G.me.cards[0].id])};});
p.setDefaultTimeout(8000);
// The reward sequence lies over the page until it is dismissed.
const clear=async()=>{for(let i=0;i<20;i++){await p.waitForTimeout(300);if(await p.evaluate(()=>{const e=document.querySelector('#show');if(!e||e.hidden||!e.offsetWidth)return true;Show.ui?.querySelector('[data-k=ok]')?.click();return false;})&&i>2)break;}};
const M=f4.me,S4=[{n:1,side:'home',points:3,four:'three',who:M[0].id,clock:'1ST 4:10',score:'3-0'},{n:3,side:'home',points:3,four:'four',who:M[0].id,clock:'1ST 3:10',score:'10-7'},{n:5,side:'away',points:3,four:'',who:'',clock:'1ST 2:40',score:'10-10'},{n:7,side:'home',points:3,four:'four',who:'',clock:'1ST 1:10',score:'20-19'},{n:8,side:'home',points:3,four:'four',who:M[0].id,clock:'1ST 0:03',score:'24-23'}];
const st4={id:f4.id,done:false,at:at(),msg:'',mode:'ct',per:'1ST',clk:'0:03',state:'playing',home:24,away:23,board:{home:21,away:23},ct:{phase:'crunch',left:3,sd:false},players:{[M[0].id]:{name:M[0].n,pts:11,tp:1,fp:2}},team:{tp:1,fp:3,reb:0,ast:0,stl:0,blk:0},fours:[{n:3,side:'home',who:M[0].id,name:M[0].n},{n:7,side:'home',who:'',name:''},{n:8,side:'home',who:M[0].id,name:M[0].n}],feed:[{n:7,side:'home',pts:4,four:true,clk:'1:10',score:'20-19'},{n:8,side:'home',pts:4,four:true,clk:'0:03',score:'24-23'}],shots:S4};
await post('auto',st4);await p.waitForSelector('#live-plate',{timeout:6000});
ok('four: real score live',await p.textContent('#live-home')==='24'&&/shows 21-23/.test(await p.textContent('#live-plate')));
if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'-live.png'});
const lc=await p.evaluate(s=>{const c=liveCount(__G,s);return[c.now.tp,c.now.fp,c.now.fpg,c.hold.fpw,c.hold.win].join()},st4);ok('four: live counters',lc==='1,3,1,1,1',lc);
await p.click('[data-a=flip4][data-n="8"]');await p.waitForTimeout(300);ok('four: correction sent',(await(await fetch('http://localhost:2323/test/log')).json()).includes('POST four'));
const bx4=[M.map((m,i)=>({n:m.n,min:5,pts:[9,4,8][i],reb:1,ast:0,stl:0,blk:0,fg:'3-5',tp:['3-4','0-0','1-2'][i]})),[{n:'L. James',min:5,pts:23,reb:3,ast:2,stl:0,blk:1,fg:'9-9',tp:'1-3'}]];
await post('auto',Object.assign({},st4,{state:'final',done:true,at:at(),box:bx4,ct:{phase:'over',left:0,sd:false},result:{win:true,home:24,away:23,sudden:false,mode:'ct',at:at()}}));
await p.waitForSelector('#fx',{timeout:6000});await p.waitForTimeout(900);const T=s=>p.textContent(s);
ok('four: end page has the real score',await T('#fa')==='24'&&await T('#fb')==='23'&&await T('#fw')==='Victory'&&/21-23/.test(await T('#fx-plate')));
if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'-end.png',fullPage:false});
await p.click('#modal [data-a=adjustShot][data-i="4"]');ok('four: undone means a level game',await T('#fw')==='Tie · Review shots');await p.click('[data-a=endstay]');await p.waitForTimeout(200);ok('four: a level game is not paid',!!await p.$('#fx'));
await p.click('#modal [data-a=adjustShot][data-i="4"]');await p.selectOption('#modal [data-shooter="3"]',M[2].id);
ok('four: box score split',/11.*1-2.*2/.test((await p.textContent('#fx-box tr:nth-child(2)')).replace(/\s+/g,' ')),await p.textContent('#fx-box tr:nth-child(2)'));
await p.click('[data-a=endstay]');await p.waitForTimeout(900);
const af4=await p.evaluate(id=>({n:S.n,cs:S.cs[id]}),M[0].id),dn=k=>(af4.n[k]||0)-(f4.n[k]||0),D=['fp','fpg','fpw','tp','pts','ct','win','close'].map(k=>k+dn(k)).join(' ');
ok('four: agendas',D==='fp3 fpg1 fpw1 tp1 pts24 ct1 win1 close1',D);ok('four: player',af4.cs.tp-f4.cs.tp===1&&af4.cs.pts-f4.cs.pts===11,`${af4.cs.tp-f4.cs.tp} threes, ${af4.cs.pts-f4.cs.pts} points`);
await clear();
// without a readable box score, and by hand
const nob=await p.evaluate(([s,b])=>{const n=Object.assign({},S.n);ended(__G,24,23,null,s,false,b);return n},[S4,st4.board]);await p.waitForTimeout(300);await p.click('[data-a=endstay]');await p.waitForTimeout(500);
ok('four: counts without a box score',await p.evaluate(n=>S.n.fp-n.fp===3&&S.n.fpg-n.fpg===1&&(S.n.tp||0)===(n.tp||0),nob));
await clear();
const man=await p.evaluate(s=>{const n=Object.assign({},S.n);manual(__G,'',24,23,s);return n},S4);await p.click('#sf .go');await p.waitForTimeout(500);ok('four: counts when entered by hand',await p.evaluate(n=>S.n.fp-n.fp===3,man));
await clear();
// the opponent's fours: live page, score, box score, and none of my agendas
const g5=await p.evaluate(()=>{const G=setup({k:'ct'});window.__G=G;const id='g'+(Date.now()+2);S.pend={id,m:G.m,eid:G.eid,name:G.opp.name,up:0,cards:G.opp.cards.map(c=>c.id),me:S.line.slice(),goals:liveGoals(G)};save();follow(G,id,'x');const f=c=>({id:c.id,n:c.n});return{id,me:G.me.cards.slice(0,3).map(f),opp:G.opp.cards.slice(0,5).map(f),job:gameJob(G,id).foes,squad:G.opp.cards.length,n:Object.assign({},S.n)};});
ok('foes: the reader gets their ids',g5.job.length===g5.squad&&g5.job[0].id===g5.opp[0].id);
const O=g5.opp,N=g5.me,S5=[{n:2,side:'away',points:3,four:'four',who:O[0].id,clock:'1ST 4:10',score:'0-4'},{n:4,side:'home',points:3,four:'four',who:N[0].id,clock:'1ST 3:10',score:'10-9'},{n:6,side:'away',points:3,four:'three',who:O[0].id,clock:'1ST 2:40',score:'14-12'},{n:9,side:'away',points:3,four:'four',who:'',clock:'1ST 0:50',score:'22-20'}];
const st5={id:g5.id,done:false,at:at(),msg:'',mode:'ct',per:'1ST',clk:'0:50',state:'playing',home:22,away:20,board:{home:21,away:18},ct:{phase:'crunch',left:50,sd:false},players:Object.fromEntries(N.map((c,i)=>[c.id,{name:c.n,pts:[10,7,5][i],reb:2+i,fp:i?0:1}])),rivals:Object.fromEntries(O.map((c,i)=>[c.id,{name:c.n,pts:[7,6,4,2,1][i],reb:i,tp:i?0:1,fp:i?0:1,fg:i?'':'2/4'}])),team:{tp:0,fp:1,reb:9,ast:3,stl:1,blk:0},foe:{tp:1,fp:2,reb:10,ast:4,stl:0,blk:2},fours:[{n:2,side:'away',who:O[0].id,name:O[0].n},{n:4,side:'home',who:N[0].id,name:N[0].n},{n:9,side:'away',who:'',name:''}],feed:[{n:8,side:'home',pts:2,clk:'1:10',score:'22-16'},{n:9,side:'away',pts:4,four:true,clk:'0:50',score:'22-20'}],shots:S5};
await post('auto',st5);await p.waitForSelector('#live-foes',{timeout:6000});
ok('foes: real score live',await T('#live-home')==='22'&&await T('#live-away')==='20'&&/shows 21-18/.test(await T('#live-plate')));
ok('foes: their players',await p.$$eval('#live-foes>div',e=>e.length)===3&&(await T('#live-foes>div')).includes(O[0].n)&&/1 4PM/.test(await T('#live-foes>div')));
ok('foes: both totals',/1\s*2/.test(await T('.lg-team .four b')),await T('.lg-team .four b'));
ok('foes: live counters are mine only',await p.evaluate(s=>liveCount(__G,s).now.fp,st5)===1);
if(process.env.SHOT){await p.waitForTimeout(500);await p.screenshot({path:process.env.SHOT+'-foes-live.png'});}
const bx5=[N.map((m,i)=>({n:m.n,min:5,pts:[9,7,5][i],reb:1,ast:0,stl:0,blk:0,fg:'3-5',tp:['1-2','0-0','0-1'][i]})),O.map((m,i)=>({n:m.n,min:5,pts:[6,5,4,2,1][i],reb:1,ast:0,stl:0,blk:0,fg:'2-4',tp:['2-4','1-2','0-0','0-0','0-0'][i]}))];
await post('auto',Object.assign({},st5,{state:'final',done:true,at:at(),box:bx5,ct:{phase:'over',left:0,sd:false},result:{win:true,home:22,away:20,sudden:false,mode:'ct',at:at()}}));
await p.waitForSelector('#fx',{timeout:6000});await p.waitForTimeout(900);
ok('foes: end page score',await T('#fa')==='22'&&await T('#fb')==='20'&&/21-18/.test(await T('#fx-plate')));
await p.selectOption('#modal [data-shooter="3"]',O[1].id);const cells=await p.$$eval('#fx-box table:last-of-type',t=>[...t[t.length-1].rows].slice(1,3).map(r=>[r.cells[2],r.cells[8],r.cells[9]].map(c=>c.textContent).join(' ')));
ok('foes: their box score split',cells.join(' / ')==='7 1-3 1 / 6 0-1 1',cells.join(' / '));
if(process.env.SHOT){await p.evaluate(()=>document.querySelectorAll('#modal details').forEach(e=>e.open=true));await p.screenshot({path:process.env.SHOT+'-foes-end.png'});}
await p.click('[data-a=endstay]');await p.waitForTimeout(700);const d5=await p.evaluate(n=>['fp','fpg','tp','win'].map(k=>k+((S.n[k]||0)-(n[k]||0))).join(' '),g5.n);ok('foes: only my own four counts',d5==='fp1 fpg0 tp0 win1',d5);
await clear();
// small window
await p.setViewportSize({width:900,height:640});await p.evaluate(()=>{A.close?.();go('home')});await p.waitForTimeout(500);
ok('no sideways scroll',await p.evaluate(()=>document.querySelector('#main').scrollWidth<=document.querySelector('#main').clientWidth));
// keyboard, back, folding
await p.setViewportSize({width:1440,height:900});await p.evaluate(()=>{go('packs');go('market');Shell.back()});ok('back',await p.evaluate(()=>view)==='packs');
await p.click('[data-a=rail]');await p.waitForTimeout(400);ok('folds',await p.evaluate(()=>document.querySelector('.app-side').offsetWidth)===64);
ok('scroll kept',await p.evaluate(()=>{go('agenda');Shell.to(300);again();return Shell.y()})===300);
console.log('errors',errs,fail?'FAILED '+fail:'all good');await b.close();srv.close();process.exit(0);})().catch(e=>{console.log(e);process.exit(1)});
