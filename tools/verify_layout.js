// Nothing cut off: goes through every page, every tab and the main dialogs with the controller look on, at three window sizes.
// Reports focus rings, texts and pictures that a box cuts off, controls behind the controller hints, and pages that scroll sideways.
// Needs Node with Playwright and a Chromium. Run: node tools/verify_layout.js [folder for pictures]
const {chromium}=require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const APP=path.resolve(__dirname,'../app'),OUT=process.argv[2];
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.json':'application/json'};
const CHECKS=[['windows',1,'Windows','Build 22631.'],['game',1,'NBA 2K23','D:/SteamLibrary/steamapps/common/NBA 2K23'],['version',1,'Game version','The last version of the game, the one this app was made for.'],['write',0,'Lineups into the game','The game files are in use right now. Close NBA 2K23 and check again.'],['language',-1,'Game language','The game is set to german. The app reads English menus. In Steam, open the properties of NBA 2K23, then Language, and choose English.'],['reader',1,'Text recognition','Windows reads English (en-US).'],['browser',1,'App window','msedge'],['steam',1,'Steam','Running.'],['screen',0,'Screen','Not 16:9. The reader looks for the menus by itself. If it gets lost, set NBA 2K23 to 1920x1080 or 1280x720 in its video settings.'],['save',1,'Saving','Your progress can be saved.']].map(([k,ok,title,text])=>({k,ok,title,text}));
const srv=http.createServer((q,r)=>{q.resume();const u=new URL(q.url,'http://x');
 if(u.pathname==='/api/check'){r.writeHead(200,{'content-type':'application/json'});return r.end(JSON.stringify({port:2323,checks:CHECKS}));}
 if(u.pathname.startsWith('/api/')){r.writeHead(200,{'content-type':'application/json'});return r.end(JSON.stringify(u.pathname==='/api/info'?{game:'P:/x',found:true,error:'',patched:false,running:false}:{ok:true,empty:true}));}
 const f=path.join(APP,decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
 if(f.startsWith(APP)&&fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});return fs.createReadStream(f).pipe(r);}
 r.writeHead(404);r.end('{}');});
let fail=0,views=0;const ok=(n,c,x='')=>{if(!c)fail++;console.log(c?'ok  ':'FAIL',n,x);};

// Runs in the page.
function look(sel){
 const root=document.querySelector(sel),out=[],seen=new Set(),Z=+getComputedStyle(document.documentElement).getPropertyValue('--z')||1;
 const name=e=>e.tagName.toLowerCase()+'.'+String(e.className||'').split(' ')[0]+' "'+(e.textContent||e.placeholder||e.getAttribute('src')||'').replace(/\s+/g,' ').trim().slice(0,24)+'"';
 const say=(k,t)=>{if(!seen.has(k)){seen.add(k);out.push(t);}};
 const bar=document.querySelector('#pad-guide').getBoundingClientRect().top;
 const list=[...root.querySelectorAll('button,a[href],input,select,summary,[role=button],[tabindex="0"]')].filter(e=>!e.disabled&&e.getClientRects().length&&!e.closest('[hidden],[inert]')).slice(0,120);
 for(const e of list){
  e.focus({preventScroll:true});if(document.activeElement!==e)continue;e.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  const q=e.getBoundingClientRect(),g=5.5*Z;
  for(let a=e.parentElement;a&&a!==document.documentElement;a=a.parentElement){
   const s=getComputedStyle(a),ox=s.overflowX!=='visible',oy=s.overflowY!=='visible';if(!ox&&!oy)continue;const c=a.getBoundingClientRect();
   const x=ox?Math.max(c.left-q.left+g,q.right+g-c.right):0,y=oy?Math.max(c.top-q.top+g,q.bottom+g-c.bottom):0;
   if(Math.max(x,y)>1.5){say('r'+a.className+e.className,`focus ring cut ${Math.max(x,y).toFixed(0)}px: ${name(e)} in ${a.tagName.toLowerCase()}.${a.className}`);break;}
  }
  if(q.bottom>bar+2)say('b',`behind the controller hints: ${name(e)}`);
 }
 if(document.activeElement)document.activeElement.blur();document.querySelector('#main').scrollTop=0;
 for(const e of root.querySelectorAll('*')){
  if(!e.getClientRects().length||e.closest('.sr,svg,select,canvas,.track,.lad,.wrp,.sea,.num,.ovl,.tc-a'))continue;
  const pic=e.tagName==='IMG'&&!e.matches('.art,.await-art,.floor,.cpic'),own=[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim());if(!own&&!pic)continue;
  if(own&&e.clientWidth>1&&getComputedStyle(e).overflowX!=='visible'&&e.scrollWidth>e.clientWidth+1)say('t'+e.className+e.parentElement.className,`text cut ${e.scrollWidth-e.clientWidth}px: ${name(e)} in .${e.parentElement.className}`);
  let q=e;if(own){q=document.createRange();q.selectNodeContents(e);}q=q.getBoundingClientRect();
  for(let a=e.parentElement;a&&a!==root.parentElement;a=a.parentElement){
   const t=getComputedStyle(a);if(t.overflowX==='visible'||t.display==='contents')continue;if(/auto|scroll/.test(t.overflowX)&&a.scrollWidth>a.clientWidth+1)break;
   const c=a.getBoundingClientRect(),d=Math.max(q.right-c.right,c.left-q.left);if(d>1.5)say('o'+e.className+a.className,`${pic?'picture':'text'} cut ${d.toFixed(0)}px: ${name(e)} in .${a.className}`);break;
  }
 }
 if(root.scrollWidth>root.clientWidth+1)out.push(`scrolls sideways by ${root.scrollWidth-root.clientWidth}px`);
 return out;
}

async function run(b,port,w,h,part,parts){
 const p=await b.newPage({viewport:{width:w,height:h},reducedMotion:'reduce'}),tag=`${w}x${h}`,errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(u=>u.hostname!=='localhost',r=>r.abort());await p.goto(`http://localhost:${port}/`);await p.waitForFunction('typeof S!=="undefined"&&S&&typeof bestFive==="function"');
 await p.evaluate(()=>{S.started=true;S.name='Night Shift';let k=0;for(const c of ALL)if((k++%3)===0&&!RewardCards[c.id])S.own[c.id]=1;S.line=bestFive(owned(),13).map(c=>c.id);S.tt=S.line.slice(0,3);S.mt=5e5;S.tok=100;S.ct.run=4;S.cut='off';save();go('home');document.body.classList.add('using-pad');});
 const bad=[],see=async(n,sel)=>{await p.waitForTimeout(150);const r=await p.evaluate(look,sel);views++;r.forEach(x=>bad.push(`\n       ${n}: ${x}`));if(OUT)await p.screenshot({path:path.join(OUT,`${tag}-${n.replace(/\W+/g,'-')}.png`)});};
 const shut=()=>p.evaluate(()=>{document.querySelector('#modal').hidden=true;document.body.classList.add('using-pad');});
 const tabs=()=>p.evaluate(()=>[...document.querySelectorAll('#main .tabs button')].filter(e=>e.getClientRects().length&&e.getAttribute('aria-selected')!=='true').map(e=>e.textContent.trim()));
 const all=await p.evaluate(()=>Object.keys(V));
 for(const v of all.filter((_,i)=>i%parts===part)){
  await shut();await p.evaluate(v=>go(v),v);await see(v,v==='home'?'body':'#main');
  for(const t of await tabs()){
   const same=await p.evaluate(([v,t])=>{const e=[...document.querySelectorAll('#main .tabs button')].find(e=>e.textContent.trim()===t);if(e)e.click();return !!e&&view===v;},[v,t]);
   await shut();if(same)await see(v+' '+t,'#main');else await p.evaluate(v=>go(v),v);
  }
 }
 if(part){   // every state of a Head to Head match, with a stand-in for the server
  await p.evaluate(()=>{MTCloud.online=()=>true;const team={cards:S.line.slice(),name:'Midnight Thunderbolts',city:'',abbr:'MTB',seat:13},w=(h,x)=>({handle:h,w:12,l:9,rating:1184,streak:3,quits:1,team,...x});
   window.vs=(state,host,x={})=>{const M={id:'m'+state+host,state,host,friendly:false,me:w('a_rather_long_player_name_here'),foe:w('another_long_player_name_too'),ok:[false,true],print:['aa','bb'],invite:null,pts:null,box:null,why:'timeout',delta:16,away:1,since:9,...x};MTCloud.call=async n=>n==='versus_board'?Array.from({length:12},(_,i)=>({handle:'player_number_'+i,w:20-i,l:i,rating:1300-i*20,me:i===3})):state==='queue'?{record:w('me'),queue:x,waiting:2}:state==='idle'?{record:w('me'),waiting:0}:{record:w('me'),match:M};localStorage.setItem('mtr.vs.paid',JSON.stringify([M.id]));go('vs');return Versus.poll();};});
  for(const [n,...a] of [['idle','idle'],['search','queue',0,{code:null,since:75}],['room','queue',0,{code:'WWMMQQ',since:5}],['found','found',true],['host','setup',true],['guest','setup',false,{invite:'https://s.team/remoteplay/connect/1'}],['playing','playing',false,{invite:'https://s.team/remoteplay/connect/1'}],['review','review',false,{pts:[101,120]}],['done','done',false,{pts:[120,101]}],['void','void',true]]){await shut();await p.evaluate(a=>vs(...a),a);await p.waitForTimeout(200);await see('versus '+n,'#main');}
 }
 if(!part){
  for(const [n,f] of [['card',()=>A.view({dataset:{id:lineC()[0].id}})],['find',()=>A.find()],['pick',()=>{go('lineup');document.querySelector('#main [data-a=pick]').click();}]]){
   await shut();await p.evaluate(()=>go('home'));await p.evaluate(f);await see('dialog '+n,'#modal');}
  await shut();await p.evaluate(()=>go('home'));await p.waitForTimeout(200);
  const wt=await p.evaluate(()=>{const e=[...document.querySelectorAll('button')].filter(b=>b.getClientRects().length&&/(exit|close|quit|minimi|maximi|full.?screen)/i.test((b.getAttribute('aria-label')||'')+' '+b.id+' '+b.textContent)),t=document.querySelector('#window-tools').getBoundingClientRect();return{top:e.filter(b=>{const r=b.getBoundingClientRect();return r.top<innerHeight/3&&r.right>innerWidth*.6;}).map(b=>b.id||b.textContent),n:document.querySelectorAll('#window-tools').length,foot:t.left<240&&t.bottom<=innerHeight&&t.top>innerHeight*.6};});
  ok(`${tag} the window's own buttons are the only ones at the top right`,!wt.top.length&&wt.n===1&&wt.foot,wt);
  const d=await p.evaluate(()=>{const m=document.querySelector('#main'),f=[...document.querySelectorAll('.dash .fan .card')].map(e=>[e.offsetLeft,e.offsetLeft+e.offsetWidth]),g=[...document.querySelectorAll('.dash .mode')].map(e=>e.style.getPropertyValue('--bg'));
   return{more:m.scrollHeight-m.clientHeight,apart:f.every((x,i)=>!i||x[0]>=f[i-1][1]),art:g.length===5&&g.every(x=>/mural_/.test(x))&&new Set(g).size===5};});
  ok(`${tag} Home fits without scrolling`,d.more<=2,d.more+'px');ok(`${tag} the five cards lie side by side`,d.apart);ok(`${tag} every mode has a picture of its own`,d.art);
 }
 ok(`${tag} part ${part+1}: nothing cut off, no script errors`,!bad.length&&!errs.length,bad.join('')+errs.join('\n'));await p.close();
}
(async()=>{
 await new Promise(r=>srv.listen(0,r));const b=await chromium.launch(),port=srv.address().port;
 await Promise.all([[1920,1080],[1536,864],[1280,720]].flatMap(([w,h])=>[0,1].map(i=>run(b,port,w,h,i,2))));
 await b.close();srv.close();console.log(`${views} views`,fail?`${fail} failed`:'all good');process.exit(fail?1:0);
})().catch(e=>{console.log(e.stack);process.exit(1);});
