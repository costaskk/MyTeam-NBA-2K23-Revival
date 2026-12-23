// Ascension boards, the free packs on them, the PS5 button pictures and the tracker button.
// Needs Node with Playwright and a Chromium. Run: node tools/verify_ascension.js
const {chromium}=require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const APP=path.resolve(__dirname,'../app');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.json':'application/json'};
let open=false;const posts=[];
const srv=http.createServer((q,r)=>{const u=new URL(q.url,'http://x');
 if(u.pathname.startsWith('/api/')){let b='';q.on('data',d=>b+=d);q.on('end',()=>{let a={ok:true,empty:true};if(u.pathname==='/api/overlay'){posts.push(b);open=!open;a={ok:true,open};}r.writeHead(200,{'content-type':'application/json'});r.end(JSON.stringify(a));});return;}
 q.resume();const f=path.join(APP,decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
 if(f.startsWith(APP)&&fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});return fs.createReadStream(f).pipe(r);}
 r.writeHead(404);r.end('{}');});
let fail=0;const ok=(n,c,x='')=>{if(!c)fail++;console.log(c?'ok  ':'FAIL',n,x);};
(async()=>{
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));const b=await chromium.launch(),c=await b.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'}),p=await c.newPage(),errs=[];
 p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.hostname.startsWith('127.'),r=>r.abort());
 await p.addInitScript(()=>{window.__k={};navigator.getGamepads=()=>window.__pad?[{index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:!!window.__k[i],value:0}))}]:[];});
 await p.goto('http://127.0.0.1:'+srv.address().port);await p.waitForFunction(()=>typeof S!=='undefined'&&S&&typeof Asc!=='undefined');
 await p.evaluate(()=>{S.started=true;S.name='Night Shift';let k=0;for(const c of ALL)if((k++%5)===0&&!RewardCards[c.id])S.own[c.id]=1;S.line=bestFive(owned(),13).map(c=>c.id);S.cut='off';save();go('home');});
 // boards
 const B=await p.evaluate(()=>[0,1,2].map(l=>{const n={};for(let i=0;i<40;i++){const L=ascBoard(l);n.len=L.length;const k={};L.forEach(x=>k[x.k]=(k[x.k]||0)+1);n.mix=JSON.stringify(k);n.up=L.filter(x=>['up','top'].includes(x.k)).length;n.bad=(n.bad||0)+L.filter(x=>x.k==='pack'&&(!heldP(x.p)||!heldArt(heldP(x.p)))).length;}return n;}));
 ok('9, 36 and 81 cards',B.map(x=>x.len).join()==='9,36,81',B[2].mix);ok('one grand prize, ways up below it',B.map(x=>x.up).join()==='3,6,1');ok('every pack on a board exists',B.every(x=>!x.bad));
 ok('seven grand prizes',await p.evaluate(()=>new Set(Array.from({length:7},(_,i)=>ascGrand(i).id)).size===7));
 // rules of the cards
 const R=await p.evaluate(()=>{const r={},set=(k,o={})=>{S.asc=Object.assign({v:2,p:5,lv:1,n:0,x:1,f:0,op:[],b:null,won:[]},o);ascNow();S.asc.b[0]=k;const m=S.mt,t=S.tok,h=JSON.stringify(S.held||{}),a=Asc.pay(0);return{p:S.asc.p,lv:S.asc.lv,x:S.asc.x,f:S.asc.f,mt:S.mt-m,tok:S.tok-t,held:h!==JSON.stringify(S.held||{}),out:!!a.out,op:S.asc.op.length};};
  r.up=set({k:'up'});r.x2=set({k:'x',n:2});r.x3on=set({k:'x',n:3},{x:2});r.mt=set({k:'mt',n:1000},{x:2});r.plus=set({k:'mt',n:500,a:1});r.tok=set({k:'tok',n:5},{x:3});r.pack=set({k:'pack',n:1,p:'g:badge:2'},{x:2});r.foul=set({k:'foul'});r.six=set({k:'foul'},{f:5,x:2});r.top=set({k:'top'},{lv:2,f:3});r.won=S.asc.won.length&&S.own[S.asc.won[0]]>0;return r;});
 ok('Ascend: next board and a free pick',R.up.p===5&&R.up.lv===2);ok('x2: a free pick, kept for the next card',R.x2.p===5&&R.x2.x===2&&R.x3on.x===6);ok('x2 doubles MT once',R.mt.mt===2000&&R.mt.x===1&&R.mt.p===4&&R.tok.tok===15);
 ok('+1 gives the pick back',R.plus.p===5&&R.plus.mt===500);ok('a pack waits in the pack market and keeps the multiplier',R.pack.held&&R.pack.x===2&&R.pack.p===4);ok('foul',R.foul.f===1&&!R.foul.out&&R.foul.p===4&&R.foul.lv===1);ok('six fouls end the visit only',R.six.out&&R.six.f===0&&R.six.lv===1&&R.six.p===4&&R.six.op===1);ok('grand prize',R.top.lv===0&&R.top.tok===100&&R.won&&R.top.f===0);
 // saves of the five-floor version
 const M=await p.evaluate(()=>[0,1,2,3,4].map(lv=>{S.asc={p:3,lv,n:2,x:2,op:[1,5],b:[{k:'up'}],won:['K2361222']};const s=ascS();return[s.v,s.lv,s.p,s.n,s.x,s.won.length,ascNow().b.length].join();}));ok('older saves keep height, picks and prizes',M.join(' ')==='2,0,5,2,2,1,9 2,1,5,2,2,1,36 2,1,5,2,2,1,36 2,2,5,2,2,1,81 2,2,5,2,2,1,81',M.join(' '));
 // packs
 const K=await p.evaluate(()=>{const o=[];for(const k of ['badge','shoe','boost','arena'])for(const l of [1,2,3]){const h=Gear.held(`g:${k}:${l}`);for(let i=0;i<30;i++){const c=h.roll();if(!c.every(x=>x&&x.item)||c.length!==(k==='badge'?3:5)||k!=='arena'&&(c[0].type!==k||c[0].r!==l)||k==='shoe'&&c.slice(1).some(x=>x.type!=='boost'))o.push(h.n);}}return o;});ok('contents of the twelve packs',!K.length,K.join());
 // how long it takes
 const T=await p.evaluate(()=>{const N=300,m=S.mt;let u=0;for(let i=0;i<N;i++){S.asc={v:2,p:1e6,lv:0,n:0,x:1,f:0,op:[],b:null,won:[]};S.held={};while(!S.asc.n){ascNow();const L=S.asc.b.map((_,j)=>j).filter(j=>!S.asc.op.includes(j));Asc.pay(L[rnd(L.length)]);}u+=1e6-S.asc.p;}return[Math.round(u/N),Math.round((S.mt-m)/u)];});ok('a whole tower',T[0]>15&&T[0]<50,`${T[0]} picks on average, ${T[1]} MT a pick`);
 // whole board on the screen, cards big enough, at every size
 for(const [w,h] of [[1280,720],[1536,864],[1920,1080],[3440,1440],[1024,768],[390,844]]){await p.setViewportSize({width:w,height:h});
  const f=await p.evaluate(async()=>{const out=[];for(const lv of [0,1,2]){S.asc={v:2,p:5,lv,n:0,x:2,f:2,op:[],b:null,won:[]};if(!Show.el||Show.el.hidden)Asc.open();else Asc.draw('');await new Promise(r=>setTimeout(r,120));const r=[...document.querySelectorAll('.asc .ac')].map(e=>e.getBoundingClientRect()),ui=document.querySelector('.sui').getBoundingClientRect().top,a=document.querySelector('.ascm .asl').getBoundingClientRect(),phone=innerWidth<innerHeight;const L=Math.min(...r.map(q=>q.left)),R=Math.max(...r.map(q=>q.right),a.right),B=Math.max(...r.map(q=>q.bottom)),m=Math.min(...r.map(q=>Math.min(q.width,q.height)));if(L<0||R>innerWidth||B>(phone?innerHeight:ui+14)||m<28)out.push([lv,L|0,R|0,B|0,ui|0,m|0].join('/'));}Asc.leave();await new Promise(r=>setTimeout(r,60));return out;});ok(`boards fit ${w}x${h}`,!f.length,f.join(' '));}
 // controller: PS5 pictures, a card with the cross, the tracker with the square, twice
 await p.setViewportSize({width:1280,height:720});const tap=async i=>{await p.evaluate(async i=>{const f=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));window.__pad=1;window.__k[i]=1;await f();window.__k[i]=0;await f();},i);await p.waitForTimeout(160);};
 await p.evaluate(()=>{for(const k in S.own)S.own[k]=1;Looks.state().dup=[];$('#modal').hidden=true;S.asc={v:2,p:5,lv:0,n:0,x:1,f:0,op:[],b:null,won:[]};go('asc');});await p.bringToFront();await tap(13);
 ok('hints are PS5 buttons',await p.evaluate(()=>[...document.querySelectorAll('#pad-guide .ps')].map(e=>e.getAttribute('aria-label')).join())==='Cross,Circle,R3,Square,Triangle,L1,R1,Right stick,Options');
 await tap(2);const t1=await p.textContent('#toast');await p.waitForTimeout(150);await tap(2);const t2=await p.textContent('#toast');ok('square opens the tracker and closes it',posts.length===2&&posts.every(x=>/"toggle":true/.test(x))&&/opened/.test(t1)&&/closed/.test(t2),`${t1} / ${t2}`);
 await p.evaluate(()=>{ascNow().b.fill({k:'mt',n:500});Asc.open();});await p.waitForTimeout(150);await tap(13);await tap(0);await p.waitForTimeout(300);
 ok('cross turns a card, the cursor goes on',await p.evaluate(()=>S.asc.op.length===1&&document.activeElement.matches('.ac[data-i]')&&document.querySelectorAll('.asc .ac.gone').length===1));await tap(1);await p.waitForTimeout(150);ok('circle leaves the board',await p.evaluate(()=>Show.el.hidden));
 await p.evaluate(()=>{Asc.open();});await p.waitForTimeout(150);await p.keyboard.press('Escape');await p.waitForTimeout(150);ok('Escape leaves the board',await p.evaluate(()=>Show.el.hidden));
 // first win of the day, many earned packs
 ok('first win of the day pays 3 picks, once',await p.evaluate(()=>{const G={m:{k:'dom'},size:5,me:{cards:S.line.slice(0,5).map(i=>BY[i]||ALL[0])}},a=S.asc.p;delete S.asc.d;scored(G,false,-3,80);const l=S.asc.p;scored(G,true,3,80);const w=S.asc.p;scored(G,true,3,80);return l===a&&w===a+3&&S.asc.p===w;}));
 ok('many earned packs stay in one place',await p.evaluate(()=>{S.held={};['badge','shoe','boost','arena'].forEach(k=>[1,2,3].forEach(l=>S.held[`g:${k}:${l}`]=2));go('packs');const n=document.querySelectorAll('.pk-head [data-a=heldopen]').length,t=document.querySelector('[data-a=heldall]').textContent;A.heldall();return n===3&&/^18 more/.test(t)&&document.querySelectorAll('.held-all .wtb').length===12;}));
 await p.click('.held-all [data-k="g:shoe:2"]');await p.waitForTimeout(300);ok('an earned pack opens',await p.evaluate(()=>Show.on&&S.held['g:shoe:2']===1&&document.querySelector('#modal').hidden));
 console.log('errors',errs,fail||errs.length?'FAILED':'all good');await b.close();process.exit(fail||errs.length?1:0);
})().catch(e=>{console.log(e);process.exit(1);});
