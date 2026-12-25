// Limited's rule sets, Clutch Time tiers, the prize wheel, the Rooftop run, the Draft, the challenges, the Badge Lab, the Play stage and the quick menu.
// Needs Node with Playwright and a Chromium. Run: node tools/verify_modes.js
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
 async function open(pad){const c=await b.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'}),p=await c.newPage();p.setDefaultTimeout(9000);p.on('pageerror',e=>errs.push(e.stack));await p.route(u=>u.hostname!=='localhost',r=>r.abort());
  if(pad)await p.addInitScript(()=>{window.PAD={index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false})),vibrationActuator:{playEffect:async()=>{window.RUMBLE=(window.RUMBLE||0)+1;}}};navigator.getGamepads=()=>[window.PAD];document.hasFocus=()=>true;});
  await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForFunction('typeof S!=="undefined"&&S&&typeof bestFive==="function"');
  await p.evaluate(()=>{S.started=true;S.name='Night Shift';let k=0;for(const c of ALL)if((k++%3)===0&&!RewardCards[c.id])S.own[c.id]=1;S.line=bestFive(owned(),13).map(c=>c.id);S.tt=S.line.slice(0,3);S.mt=5e5;S.tok=100;S.cut='off';save();go('home');$('#modal').hidden=true;
   window.T={shut(){Show.on&&document.querySelectorAll('#show .sui button').length;$('#modal').hidden=true;},play(m,win,x={}){const G=setup(m);finish(G,win?21:15,win?15:21,x.g||null,1,x.real,x);$('#modal').hidden=true;return G;}};Rw.show=()=>{};});return p;}

 // ---------- Limited and Clutch Time ----------
 async function rules(){const p=await open();const r=await p.evaluate(()=>{
   const o={};o.open=limT().open&&limT().end===nextWeek();o.n=LRULE.length;o.noFit=LRULE.filter(q=>{const L=limBuild(q,ALL);return !L||!limOk(q,L.map(c=>c&&(c.id||c)));}).map(q=>q.n);
   go('lim');o.weekend=/weekend/i.test($('#main').innerText);go('home');o.weekend2=/weekend/i.test($('#main').innerText.replace(/Weekend League/g,''));
   S.ct={w:0,l:0,run:0,out:0};const lv=[];const G=setup({k:'ct'});o.ql=G.ql;o.per=G.per;
   for(let i=0;i<10;i++){lv.push(ctLv());T.play({k:'ct'},1);}o.t=ctTier();o.run=S.ct.run;o.spins=S.wheel.ct;o.lv=lv;
   T.play({k:'ct'},1);T.play({k:'ct'},0);T.play({k:'ct'},0);o.keep=S.ct.run;T.play({k:'ct'},0);o.back=[S.ct.run,ctTier()];
   S.ct.full=9;S.ct.run=9;const tk=S.tok;T.play({k:'ct'},1);o.last=[ctTier(),cupS().ct,S.tok-tk>=250,ctLv()];
   o.diff=[['tt'],['ct'],['unl'],['lim'],['spot'],['wk'],['boss',0],['dom',1],['dom',1,3]].map(([k,t,s])=>[k,levelOf({k,t,s}),qlOf({k,t,s})]);return o;}).catch(e=>({err:String(e)}));
  ok('Limited is open all week and changes on Monday',r.open,r);ok('17 rule sets, a lineup exists for each',r.n===17&&!r.noFit.length,r);ok('No page speaks of a Limited weekend',!r.weekend&&!r.weekend2,r);
  ok('Clutch Time is one five-minute quarter',r.ql===5||r.ql===undefined||r.per===1,r);ok('Ten wins finish a tier, each win brings a spin',r.t===1&&r.run===0&&r.spins===10,r);ok('Only a third loss in a row leads back to the start of the tier',r.keep===1&&r.back[0]===0&&r.back[1]===1,r);
  ok('The tenth tier stays the last and pays the trophy',r.last[0]===9&&r.last[1]===1&&r.last[2]&&r.last[3]===5,r.last);ok('Every other mode has a difficulty',r.diff.every(x=>x[1]>=0&&x[1]<=5),r.diff);console.log('     levels and quarters',JSON.stringify(r.diff));await p.context().close();}

 // ---------- wheel and ball drop ----------
 async function chance(){const p=await open();const r=await p.evaluate(()=>{const o={};S.wheel={ct:6000,day:0,n:0};const n=Array(12).fill(0),keep=JSON.stringify(S.own);
   for(let i=0;i<6000;i++){n[Wheel.spin().i]++;if(i%200===0){S.gear.stock={};}}o.n=n.map(x=>x/60);o.w=Wheel.row().map(x=>x.w);o.sum=o.w.reduce((a,b)=>a+b);o.none=Wheel.spin();o.off=o.n.every((x,i)=>Math.abs(x-o.w[i])<2);S.own=JSON.parse(keep);
   S.roof={w:0,l:0,balls:Array(4000).fill(2),runs:0,full:0,best:0,all:0};const m=Array(9).fill(0);for(let i=0;i<4000;i++)m[Roof.drop().i]++;o.m=m;o.mid=m[4]>m[3]*1.05&&m[3]>m[2]&&m[2]>m[1]&&m[1]>m[0];o.empty=Roof.drop();S.own=JSON.parse(keep);save();return o;}).catch(e=>({err:String(e.stack||e)}));
  ok('The wheel lands as often as it says',r.sum===100&&r.off,r);ok('No spin and no ball without one earned',r.none===null&&r.empty===null,r);ok('The ball mostly ends in the middle',r.mid,r.m);
  await p.evaluate(()=>{S.wheel={ct:1,day:1,n:0};S.log.got=true;go('play');void Wheel.open();});await p.click('#show [data-k=go]');await p.click('#show [data-k=more]');await p.click('#show [data-k=go]');await p.waitForSelector('#show [data-k=ok]');const w=await p.evaluate(()=>({n:Wheel.n(),more:!!document.querySelector('#show [data-k=more]'),pz:document.querySelectorAll('.prw .rt').length}));await p.click('#show [data-k=ok]');await p.waitForFunction('!Show.on');
  ok('Two spins one after the other, then the page again',w.n===0&&!w.more&&w.pz>0&&await p.evaluate(()=>$('#show').hidden),w);
  await p.evaluate(()=>{S.roof.balls=[0];void Roof.open();});await p.click('#show [data-k=go]');await p.click('#show [data-k=ok]');await p.waitForFunction('!Show.on');ok('A ball drops and the board closes',await p.evaluate(()=>Roof.balls()===0));
  const d=await p.evaluate(()=>{S.log.got=false;const a=Wheel.n();A.login();$('#modal').hidden=true;return Wheel.n()-a;});ok('The daily login brings one spin',d===1,d);await p.context().close();}

 // ---------- Rooftop ----------
 async function roof(){const p=await open();const r=await p.evaluate(()=>{const o={},G=setup({k:'roof'});o.G=[G.size,G.to,G.opp.cards.length,new Set(G.opp.cards.map(c=>c.n).concat(G.me.cards.map(c=>c.n))).size,G.lv];const J=gameJob(G,1);o.job=[J.mode,J.me.length,J.diff];
   preview({k:'roof'});o.dlg=[!!$('#modal [data-a=ingame]'),!!$('#modal [data-a=sim]'),!!$('#modal [data-a=score]'),/first to 21/i.test($('#modal').innerText)];$('#modal').hidden=true;
   const lv=[];for(let i=0;i<7;i++){lv.push(levelOf({k:'roof'}));T.play({k:'roof'},1);}o.lv=lv;o.balls=S.roof.balls.slice();T.play({k:'roof'},0);T.play({k:'roof'},0);o.l=[S.roof.w,S.roof.l];T.play({k:'roof'},0);o.end=[S.roof.w,S.roof.l,S.roof.runs,S.roof.best];
   S.roof.balls=[];S.roof.w=9;T.play({k:'roof'},1);o.full=[S.roof.full,S.dt,S.roof.w];S.roof.balls=Array(10).fill(0);preview({k:'roof'});o.block=$('#modal').hidden;return o;}).catch(e=>({err:String(e.stack||e)}));
  ok('Three on three to 21 against three other players',r.G&&r.G[0]===3&&r.G[1]===21&&r.G[2]===3&&r.G[3]===6,r);ok('The game gets a blacktop job',r.job&&r.job[0]==='tt'&&r.job[1]===3&&r.job[2]===2,r.job);ok('The matchup offers all three ways to play',r.dlg&&r.dlg.every(Boolean),r.dlg);
  ok('Harder every three wins, better balls',JSON.stringify(r.lv)==='[2,2,2,3,3,3,4]'&&JSON.stringify(r.balls)==='[0,0,0,1,1,1,2]',r);ok('The third loss ends the run',r.l?.[0]===7&&r.l[1]===2&&r.end[0]===0&&r.end[1]===0&&r.end[2]===1&&r.end[3]===7,r);ok('Ten wins complete it',r.full?.[0]===1&&r.full[1]>=1&&r.full[2]===0,r.full);ok('Balls have to be dropped before the next run piles up',r.block,r.block);await p.context().close();}

 // ---------- Draft ----------
 async function draft(){const p=await open();
  const first=await p.evaluate(()=>{const st=Draft.state();void A.draft({dataset:{}});return {dt:S.dt,kit:JSON.stringify(st.run.kit),g:st.run.kit.K.map(x=>x.g).sort().join(),n:st.run.kit.K.map(x=>new Set(x.ids).size),pos:st.run.kit.K.every(x=>x.ids.every(i=>BY[i].p===x.p&&BY[i].g===x.g&&!RewardCards[i])),f:st.run.kit.F.ids.length,c:st.run.kit.C.length};});
  ok('Five packs of five, each one gem and one position',first.g==='amethyst,diamond,opal,pink,ruby'&&first.n.every(n=>n===5)&&first.pos&&first.f===3&&first.c===3,first);ok('The weekly ticket pays the entry',first.dt===0,first.dt);
  await p.click('#show [data-k=no]');await p.waitForFunction('!Show.on');await p.evaluate(()=>{void A.draft({dataset:{}});});const same=await p.evaluate(()=>JSON.stringify(Draft.run().kit));ok('Leaving does not bring other cards',same===first.kit);
  for(let st=0;st<7;st++){await p.click('#show [data-k=go]');await p.waitForSelector('#show .dfc');const n=await p.$$('#show .dfc');if(!st){await p.click('#show [data-k=flip]');ok('Ratings on the back',await p.$$eval('#show .dfb',L=>L.length===5&&L.every(e=>e.querySelectorAll('em').length===6)));await p.click('#show [data-k=flip]');}await n[0].click();if(st<5)await n[2].click();await p.click('#show [data-k=ok]');await p.waitForFunction(s=>Draft.run().st===s,st+1);}
  await p.click('#show .go');await p.waitForFunction('!Show.on');
  const r=await p.evaluate(()=>{const o={},R=Draft.run(),L=R.line.map(i=>BY[i]);o.n=L.length;o.u=new Set(L.map(c=>c.n)).size;o.five=L.slice(0,5).every((c,i)=>plays(c,i));ascS().d=today();const own=JSON.stringify(S.own),G=setup({k:'draft'});o.opp=[G.opp.cards.length,new Set(G.opp.cards.map(c=>c.n)).size];o.job=gameJob(G,1).me.length;o.ql=G.ql;o.hc=(S.hc&&S.hc.cur)||null;preview({k:'draft'});o.dlg=!!$('#modal [data-a=ingame]')&&$('#modal [data-a=lnt]').hidden;$('#modal').hidden=true;
   const p0=ascS().p,box=Engine2();function Engine2(){return null;}T.play({k:'draft'},1);o.pick=ascS().p-p0;o.own=JSON.stringify(S.own)===own;o.cs=!L.some(c=>!S.own[c.id]&&S.cs[c.id]);o.w=Draft.run().w;
   go('draft');A.drswap({dataset:{i:0}});A.drswap({dataset:{i:7}});o.swap=Draft.run().line[0]===L[7].id&&Draft.run().line[7]===L[0].id;
   Draft.run().w=11;T.play({k:'draft'},1);o.done=[Draft.run(),S.draft.full,S.draft.best];o.block=(preview({k:'draft'}),$('#modal').hidden);S.dt=0;S.mt=100;void A.draft({dataset:{}});o.dlg2=document.querySelector('dialog[open]')?.innerText.slice(0,60);document.querySelector('dialog[open] .go')?.click();o.poor=!Draft.run();document.querySelectorAll('dialog[open]').forEach(d=>d.close());
   S.draft.id='2020-01';S.dtw='';Draft.state();o.week=S.dt;return o;}).catch(e=>({err:String(e.stack||e)}));
  ok('Thirteen different players, five starters in their positions',r.n===13&&r.u===13&&r.five,r);ok('A drafted opponent of thirteen',r.opp&&r.opp[0]===13&&r.opp[1]===13&&r.job>=10&&r.ql===5,r);ok('The matchup opens without a lineup change',r.dlg,r);ok('A win pays an Ascension pick, drafted cards stay out of the collection and its stats',r.pick===1&&r.own&&r.cs&&r.w===1,r);ok('Two presses swap two players',r.swap,r);ok('Twelve wins end the run',r.done&&!r.done[0]&&r.done[1]===1&&r.done[2]===12&&r.block,r);ok('No draft without a ticket or MT, a new ticket every week',r.poor&&r.week===1,r);await p.context().close();}

 // ---------- challenges ----------
 async function chal(){const p=await open();const r=await p.evaluate(()=>{const o={bad:[]},A0=Chal.all();o.n=A0.length;o.ids=new Set(A0.map(x=>x.id)).size;
   for(const x of A0){const G=setup({k:'sk',c:x.id}),n=x.size===3?3:13;if(G.opp.cards.length!==n||new Set(G.opp.cards.map(c=>c.n)).size!==n||G.lv!==x.lv||(n===13&&G.ql!==x.ql)||G.opp.cards.some(c=>!c))o.bad.push([x.id,G.opp.cards.length,G.lv,G.ql]);if(x.set==='spot'&&!G.me.cards.slice(0,5).some(c=>c.n===x.who))o.bad.push([x.id,'not a starter']);if(G.me.cards.length!==n)o.bad.push([x.id,'me',G.me.cards.length]);}
   const g=x=>Chal.all().find(y=>y.id===x),R=(L)=>[L,[]],row=(o)=>Object.assign({n:'X. Nobody',min:'10',pts:0,reb:0,ast:0,stl:0,blk:0,to:0,fg:'0/0',tp:'0/0'},o);
   T.play({k:'sk',c:'s2'},1,{real:R([row({ast:4}),row({n:'Y. Nobody',ast:1})])});o.no=Chal.isDone('s2');T.play({k:'sk',c:'s2'},0,{real:R([row({ast:9})])});o.lost=Chal.isDone('s2');const tk=JSON.stringify(S.gear?.stock||{});T.play({k:'sk',c:'s2'},1,{real:R([row({ast:5})])});o.yes=Chal.isDone('s2');
   T.play({k:'sk',c:'s4'},1,{real:R([row({to:1})])});o.to=Chal.isDone('s4');T.play({k:'sk',c:'s4'},1,{real:R([row({to:0})])});o.to2=Chal.isDone('s4');
   T.play({k:'sk',c:'s6'},1,{});o.blind=Chal.isDone('s6');const G=setup({k:'sk',c:'s6'});G.met=true;finish(G,20,10,null,1);$('#modal').hidden=true;o.met=Chal.isDone('s6');
   o.two=[Chal.count(['one','two',5],[{fgm:7,tp:2,fpm:0}],0,0),Chal.count(['foe','pts',35],[],40,35)].map(x=>x.ok);
   preview({k:'sk',c:'j2'});o.lock=$('#modal').hidden;for(const x of ['s1','s3','s5','s7','s8','s9','s10'])Chal.state().done[x]=1;const before=S.tok;const Q=setup({k:'sk',c:'s1'});delete Chal.state().done.s1;finish(Q,20,10,null,1);$('#modal').hidden=true;o.set=Chal.state().sets.skill;
   T.play({k:'sk',c:'j1'},1,{});o.j1=Chal.isDone('j1');const Z=setup({k:'sk',c:'j1'});finish(Z,55,40,null,1);$('#modal').hidden=true;o.j=[Chal.isDone('j1'),Object.keys(S.gear.stock).filter(k=>k.startsWith('shoe:4:')).length];preview({k:'sk',c:'j2'});o.open=!$('#modal').hidden;$('#modal').hidden=true;
   go('chal');o.tiles=document.querySelectorAll('.chl').length;manual(setup({k:'sk',c:'s7'}));o.box=!!$('#modal input[name=met]');$('#modal').hidden=true;
   const LG=setup({k:'sk',c:'s7'});o.live=Chal.live(LG,{home:10,away:8,players:{a:{pts:9,tp:2,fg:'3/5'}}});
   S.chal.done['d2020-01-01']=1;Chal.tidy();o.tidy=!S.chal.done['d2020-01-01'];return o;}).catch(e=>({err:String(e.stack||e)}));
  ok('Every challenge sets up a full, legal game',r.n>=27&&r.ids===r.n&&!r.bad.length,r);ok('A goal counts only with a win and the right numbers',r.no===false&&r.lost===false&&r.yes===true,r);ok('No turnovers means none',r.to===false&&r.to2===true,r);ok('Without player stats nothing is claimed, the checkbox decides',r.blind===false&&r.met===true&&r.box,r);ok('Two-point baskets leave threes out, and 35 points are not under 35',r.two&&r.two[0]===true&&r.two[1]===false,r.two);ok('All ten Fundamentals pay the group prize',r.set===1,r);ok('Jordan challenges open one after the other and pay a Diamond shoe',r.lock&&r.j1===false&&r.j?.[0]&&r.j[1]>=1&&r.open,r);ok('All tiles are on the page',r.tiles===r.n-1,r);ok('The live page follows the goal',r.live&&Math.abs(r.live[0].v-2/3)<.01,r.live);ok('Old days leave the save',r.tidy,r);await p.context().close();}

 // ---------- badges ----------
 async function badges(){const p=await open();const r=await p.evaluate(()=>{const o={},c=mine(13).find(c=>BadgeLab.room(c).length>2);o.c=c?.n;const i=BadgeLab.room(c)[0],l=+upped(c).b[i];window.C=c;window.I=i;const st=Gear.bag().stock;st['badge:4:'+i]=2;st['badge:'+(l+1)+':'+i]=1;go('badges');o.ready=BadgeLab.ready();BadgeLab.open(c.id);o.tiles=document.querySelectorAll('.blt').length;o.arrows=document.querySelectorAll('.blt.can .up-arrow').length;
   const shut=BN.map((_,k)=>k).find(k=>!Gear.can(c,k)&&+c.b[k]<4);if(shut!==undefined){BadgeLab.pick(c.id,shut);o.shut=!document.querySelector('#modal [data-a=badgeup]');}else o.shut=true;
   BadgeLab.pick(c.id,i);o.ways=document.querySelectorAll('#modal [data-a=badgeup]').length;o.l=l;return o;}).catch(e=>({err:String(e.stack||e)}));
  ok('The lab shows 16 badges of a group with arrows on the open ones',r.tiles===16&&r.ready>0,r);ok('A locked badge offers no upgrade',r.shut,r);ok('An open badge offers cards and tokens',r.ways>=2,r);
  await p.click('#modal [data-a=badgeup][data-k^="badge:4"]');await p.click('#show [data-k=ok]');await p.waitForFunction('!Show.on');const u=await p.evaluate(()=>({l:+upped(C).b[I],n:Gear.bag().stock['badge:4:'+I],up:S.up[C.id].b[I],view}));ok('A Hall of Fame card raises it to the top once and is used up',u.l===4&&u.n===1&&u.view==='badges',u);
  const t=await p.evaluate(()=>{const c=mine(13).find(c=>BadgeLab.room(c).some(i=>+upped(c).b[i]<3)),i=BadgeLab.room(c).find(i=>+upped(c).b[i]<3);window.C=c;window.I=i;window.L=+upped(c).b[i];window.K=S.tok;BadgeLab.pick(c.id,i);return !!document.querySelector('#modal [data-a=badgeup]:not([data-k])');});
  if(t){await p.click('#modal [data-a=badgeup]:not([data-k])');await p.click('#show [data-k=ok]');await p.waitForFunction('!Show.on');const v=await p.evaluate(()=>[+upped(C).b[I]-L,K-S.tok,bCost(L)]);ok('Tokens raise it by one step for the price shown',v[0]===1&&v[1]===v[2],v);}else ok('a badge below Gold to raise with tokens',false);
  await p.evaluate(()=>{A.view({dataset:{id:C.id}});});ok('The player sheet leads to the lab',await p.evaluate(()=>{A.equip({dataset:{id:C.id}});const e=document.querySelector('#modal [data-a=badgelab],dialog[open] [data-a=badgelab]');e?.click();return !!e&&view==='badges';}));await p.context().close();}

 // ---------- the Play stage and the menu with a controller ----------
 async function stage(){const p=await open(true);const press=async i=>{const two=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(r,20)))));await p.evaluate(i=>{PAD.buttons[i].pressed=true;},i);await two();await p.evaluate(i=>{PAD.buttons[i].pressed=false;},i);await two();await p.waitForTimeout(100);};
  await p.evaluate(()=>go('play'));await press(13);const n=await p.$$eval('.pmt',L=>L.length);ok('Nine modes on the Play page',n===9,n);
  const all=await p.evaluate(()=>[...document.querySelectorAll('.pmt')].map(e=>{A.pm({dataset:e.dataset});return [e.dataset.k,document.activeElement.closest('.pm-st')?1:0,document.querySelectorAll('.pmt[aria-selected=true]').length,document.querySelector('.pm-st').scrollHeight<=document.querySelector('.pm-st').clientHeight+2?1:0];}));ok('Each one fills the stage and puts the cursor on its button',all.every(x=>x[1]&&x[2]===1&&x[3]),all);
  await p.evaluate(()=>{A.pm({dataset:{k:'tt'}});document.querySelector('.pmt[data-k=roof]').focus();});await p.waitForTimeout(250);ok('The stage follows the cursor',await p.evaluate(()=>document.querySelector('.pmt[data-k=roof]').getAttribute('aria-selected')==='true'&&/rooftop/i.test(document.querySelector('.pm-t').innerText)));
  await press(9);const hub=await p.evaluate(()=>({on:!!document.querySelector('#modal .hub'),n:document.querySelectorAll('.hub button').length,f:!!document.activeElement.closest('#modal')}));ok('Options opens the quick menu',hub.on&&hub.n>20&&hub.f,hub);await press(9);ok('Options closes it again',await p.evaluate(()=>$('#modal').hidden));
  await press(9);await p.evaluate(()=>document.querySelector('.hub [data-k=draft][data-a=pmgo]').focus());await press(0);const to=await p.evaluate(()=>[$('#modal').hidden,view,document.querySelector('.pmt[aria-selected=true]')?.dataset.k,document.activeElement.outerHTML.slice(0,80)]);ok('A choice leads to its mode',to[0]&&to[1]==='play'&&to[2]==='draft',to);
  await p.evaluate(()=>{go('agenda');});await press(13);await press(13);await press(13);const at=await p.evaluate(()=>document.activeElement.outerHTML.slice(0,90));await p.evaluate(()=>go('home'));await press(13);await p.evaluate(()=>{document.activeElement.blur();go('agenda');});await p.waitForTimeout(250);ok('A page remembers where the cursor was',await p.evaluate(a=>document.activeElement.outerHTML.slice(0,90)===a,at),at);
  const q=await p.evaluate(()=>{Hub.rumble();const a=window.RUMBLE||0;S.rumble=false;Hub.rumble();return [a,window.RUMBLE];});ok('Rumble, and a switch for it',q[0]>=1&&q[0]===q[1],q);await p.evaluate(()=>go('set'));ok('The switch is in Settings',await p.evaluate(()=>!!$('#rumble')&&!$('#rumble').checked));await p.context().close();}

 const parts={rules,chance,roof,draft,chal,badges,stage},only=process.argv.slice(2);
 await Promise.all(Object.entries(parts).filter(([k])=>!only.length||only.includes(k)).map(([k,f])=>f().catch(e=>ok(k+' ran through',false,String(e).slice(0,400)))));
 ok('no page errors',!errs.length,errs.slice(0,3));await b.close();srv.close();console.log(fail?`${fail} failed`:'all passed');process.exit(fail?1:0);
})();
