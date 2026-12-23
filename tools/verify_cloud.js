// The app with an online profile, end to end: the real pages against the real migrations on a throwaway local Postgres.
// Nothing reaches the internet. Needs Node with Playwright, Chromium, Python 3 and PostgreSQL 16. Run: node tools/verify_cloud.js
const {chromium}=require('playwright');
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process'),readline=require('readline');
const APP=path.resolve(__dirname,'../app');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.json':'application/json'};
const A='00000000-0000-0000-0000-00000000000a',B='00000000-0000-0000-0000-00000000000b',NAME={[A]:'player_a',[B]:'player_b'};
const states={};   // one save per pretend PC, chosen by port
const serve=()=>{let me;const srv=http.createServer((q,r)=>{const b=[];q.on('data',d=>b.push(d));q.on('end',()=>{const u=new URL(q.url,'http://x'),J=o=>{r.writeHead(200,{'content-type':'application/json'});r.end(JSON.stringify(o));};
 if(u.pathname.startsWith('/api/')){const k=u.pathname.slice(5);if(k==='state'){if(q.method==='POST'){states[me]=JSON.parse(Buffer.concat(b));return J({ok:true});}return J(states[me]||{empty:true});}if(k==='info')return J({game:'P:/x',found:true,error:'',patched:false,running:false});return J({ok:true,empty:true});}
 const f=path.join(APP,decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(f.startsWith(APP)&&fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});return fs.createReadStream(f).pipe(r);}r.writeHead(404);r.end('{}');});});
 return new Promise(ok=>srv.listen(0,()=>{me=srv.address().port;ok(srv);}));};
let fail=0;const ok=(n,c,x='')=>{if(!c)fail++;console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(x));};
(async()=>{
 const db=spawn('python3',[path.join(__dirname,'verify_profile.py'),'--serve'],{stdio:['pipe','pipe','inherit']}),lines=readline.createInterface({input:db.stdout}),wait=[];let up;const ready=new Promise(r=>up=r);
 lines.on('line',l=>{if(l==='ready')return up();if(l[0]==='"'&&wait.length)wait.shift()(JSON.parse(l));});
 const ask=(u,q)=>new Promise(r=>{wait.push(r);db.stdin.write(JSON.stringify({u,q})+'\n');});
 await ready;
 const lit=v=>v===null?'null':"'"+(typeof v==='object'?JSON.stringify(v):String(v)).replace(/'/g,"''")+"'",calls={};
 // The few parts of Supabase the app talks to.
 async function supabase(route){
  const q=route.request(),u=new URL(q.url()),body=q.postDataJSON?.()||{},cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
  if(q.method()==='OPTIONS')return route.fulfill({status:204,headers:cors});
  const send=(o,status=200)=>route.fulfill({status,headers:cors,contentType:'application/json',body:JSON.stringify(o)}),who=(q.headers().authorization||'').replace('Bearer ','');
  if(u.pathname.startsWith('/auth/v1/token')){const id=/^a@/.test(body.email)?A:B;return send({access_token:id,refresh_token:'r'+id,user:{id,email:body.email,user_metadata:{handle:NAME[id]}}});}
  if(u.pathname.startsWith('/auth/'))return send({});
  const n=u.pathname.split('/').pop();let sql;calls[n]=(calls[n]||0)+1;
  if(u.pathname.includes('/rpc/')){const a=Object.entries(body).map(([k,v])=>`${k} => ${lit(v)}`).join(',');sql=/^my_/.test(n)?`select coalesce(json_agg(t),'[]') from public.${n}(${a}) t;`:`select to_json(public.${n}(${a}));`;}
  else if(n==='player_profiles')sql=`select coalesce(json_agg(t),'[]') from (select user_id,handle,save,revision from public.player_profiles where user_id='${who}') t;`;
  else sql=`select coalesce(json_agg(t),'[]') from (select id,seller_handle,card_id,price_mt,starting_bid_mt,buy_now_mt,current_bid_mt,bid_count,ends_at from public.market_listings where status='active') t;`;
  const o=await ask(who,sql);if(o.startsWith('ERROR')){(calls.err||=[]).push(n+': '+o.slice(0,200));return send({message:(/ERROR: +(.*)/.exec(o.slice(5))||[0,o])[1]},400);}
  const l=o.split('\n').pop();return send(l&&l!=='SET'?JSON.parse(l):null);
 }
 const b=await chromium.launch(),errs=[],servers=[];
 async function pc(){const s=await serve();servers.push(s);const c=await b.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'}),p=await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>errs.push(e.stack));
  await p.route(u=>u.hostname!=='localhost',r=>/supabase\.co$/.test(new URL(r.request().url()).hostname)?supabase(r):r.abort());await p.goto(`http://localhost:${s.address().port}/`);await p.waitForFunction('typeof S!=="undefined"&&S&&typeof Keep==="object"');return p;}
 const signin=async(p,mail)=>{await p.evaluate(()=>MTCloud.startGate());await p.fill('#cloud-signin-email',mail);await p.fill('#cloud-signin-password','x');await p.click('#cloud-signin button');await p.waitForFunction(()=>MTCloud.online());};
 const start=(p,step)=>p.evaluate(step=>{S.started=true;S.name='Night Shift';let k=0;for(const c of ALL)if((k++%40)===step&&!RewardCards[c.id])S.own[c.id]=1;S.line=bestFive(owned(),13).map(c=>c.id);S.tt=S.line.slice(0,3);S.mt=200000;S.tok=50;S.cut='off';S.snd=0;save();go('home');},step);
 const synced=async(p,ms=9000)=>{await p.waitForTimeout(1500);const t=Date.now();while(Date.now()-t<ms){const n=await p.evaluate(()=>{const k=Object.keys(localStorage).find(k=>k.startsWith('mtr.cloud.snapshot')&&!k.endsWith('.sent'));if(!k)return false;const b=JSON.parse(localStorage[k]);return b.mt===S.mt&&JSON.stringify(Object.entries(b.own).sort())===JSON.stringify(Object.entries(S.own).sort());});if(n)return true;await p.waitForTimeout(250);}return false;};
 const online=async u=>JSON.parse((await ask(u,`select save from public.player_profiles where user_id='${u}';`)).split('\n').pop());
 try{
  const [p,q]=await Promise.all([pc(),pc()]);await start(p,0);await start(q,1);await signin(p,'a@x');await signin(q,'b@x');
  ok('first upload',await synced(p)&&(await online(A)).mt===200000);
  // packs, looks, shoes, badges, a team of its own
  const card=await p.evaluate(()=>{const c=ALL.find(c=>!S.own[c.id]&&!RewardCards[c.id]&&c.o>85);add(c);S.mt-=2500;Looks.collect(Looks.item('uni',UNI[600][1]));Looks.collect(Looks.item('ball',BALLS[4][0]));look().ball=BALLS[4][0];Gear.collect(Gear.item('badge:4:3'));Gear.collect(Gear.item('shoe:4:200'));S.team={name:'Night Owls',city:'Athens',abbr:'OWL',png:'data:image/png;base64,'+'A'.repeat(250000),id:'c1'};save();hud();return c.id;});
  let sy=await synced(p),o=await online(A);const me=await p.evaluate(()=>S);
  ok('a pack, looks, shoes, badges, name and logo',sy&&o.own[card]===1&&o.mt===197500&&JSON.stringify(o.looks)===JSON.stringify(me.looks)&&Object.keys(o.looks.own.uni).length>0&&JSON.stringify(o.gear.stock)===JSON.stringify(me.gear.stock)&&o.team.abbr==='OWL'&&o.team.png.length>250000&&!o.econ,{sy,mt:o.mt,own:o.own[card],looks:o.looks,gear:o.gear});
  // a second copy: sold, then one sent to the auctions
  await p.evaluate(id=>{S.own[id]=2;save();Keep.check();},card);const mt0=await p.evaluate(()=>S.mt);await p.click('.kp-s.new [data-a=keepsell]');sy=await synced(p);o=await online(A);ok('the extra copy sold online too',sy&&o.own[card]===1&&o.mt>mt0,{sy,own:o.own[card],mt:o.mt,mt0});
  await p.evaluate(id=>{S.own[id]=2;save();Keep.check();},card);await p.click('.kp-s.new [data-a=keepauction]');
  ok('waits in My Auctions',await p.evaluate(id=>S.auctionQueue.includes(id)&&S.own[id]===2&&$('#modal').hidden,card));
  await p.evaluate(id=>A.cloudStageAuction({dataset:{id}}),card);await p.fill('#cloud-list-start','500');await p.fill('#cloud-list-buy-now','900');await p.click('[data-a=cloudCreateListing]');await p.waitForFunction(id=>S.own[id]===1,card);
  ok('listed, one stays',(await online(A)).own[card]===1);
  // the other player already has that card and buys it
  await q.evaluate(id=>{S.own[id]=1;save();go('auction');},card);await synced(q);await q.click('[data-a=cloudBuy]');if(await q.isVisible('.trade-review .go'))await q.click('.trade-review .go');await q.click('[data-a=cloudAccept]');await q.waitForSelector('#modal .kp');
  ok('bought twice: both copies are shown',await q.evaluate(id=>S.own[id]===2&&document.querySelectorAll('.kp-s').length===2,card));await q.click('.kp-s.new [data-a=keepsell]');sy=await synced(q);ok('and one is given away',sy&&(await online(B)).own[card]===1);
  // rewards: a whole set locked in, a division of Domination
  const r=await p.evaluate(()=>{const x=sets().find(y=>y.k==='s126'),id=Binder.prizes(126)[0];for(const c of x.c)S.own[c.id]=1;Keep.lockIn(x.c.map(c=>c.id));const d='K2361312';for(const t of RewardCards[d].teams)S.dom[t]=2;save();return {id,d,n:x.c.length,ready:[id,d].map(i=>Missions.status(i).ready),c:x.c[0].id};});
  await synced(p);await p.evaluate(r=>{A.missionClaim({dataset:{id:r.id}});},r);await p.waitForTimeout(900);await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('#modal').hidden=true;});await p.evaluate(r=>{A.missionClaim({dataset:{id:r.d}});},r);
  sy=await synced(p);o=await online(A);ok('collection and division rewards',r.ready.every(Boolean)&&o.own[r.id]===1&&o.own[r.d]===1&&Object.keys(o.locked).length===r.n,{sy,r,a:o.own[r.id],b:o.own[r.d]});
  // a second PC
  const p2=await pc();await signin(p2,'a@x');await p2.waitForFunction(()=>S.started);
  const [one,two]=await Promise.all([p,p2].map(x=>x.evaluate(()=>{const sorted=v=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sorted(v[k])])):v;return JSON.stringify([S.mt,Object.entries(S.own).sort(),S.looks,S.locked,S.team.abbr,S.team.png.length,S.dom,S.gear.stock].map(sorted));})));ok('everything on another PC',one===two,[one,two]);
  // two PCs at once: cards and MT add up on their own, other progress asks
  await p2.evaluate(()=>{const c=ALL.find(c=>!S.own[c.id]&&!RewardCards[c.id]);window.nw=c.id;add(c);S.mt+=1000;save();});await synced(p2);await p.evaluate(()=>{const c=ALL.filter(c=>!S.own[c.id]&&!RewardCards[c.id])[5];window.nw=c.id;add(c);S.mt+=500;save();});sy=await synced(p);
  ok('no question for cards and MT',sy&&await p.evaluate(()=>!document.querySelector('[data-a=cloudUseLocal]')||$('#modal').hidden),sy);
  await p2.evaluate(async()=>{A.cloudSync();});await p2.waitForTimeout(1500);await p2.evaluate(()=>{S.tok+=7;S.mt+=100;save();});await synced(p2);await p.evaluate(()=>{S.tok+=1;S.mt+=200;save();});
  await p.waitForSelector('[data-a=cloudUseLocal]');await p.evaluate(()=>{Show.down();document.querySelector('[data-a=cloudUseLocal]').click();});await synced(p);const n2=await p2.evaluate(()=>nw),n1=await p.evaluate(()=>nw);o=await online(A);ok('two PCs at once lose nothing',o.own[n1]===1&&o.own[n2]===1);
 }catch(e){fail++;console.log('FAIL',e.stack.slice(0,900));for(const c of b.contexts())for(const x of c.pages())console.log(await x.evaluate(()=>[document.querySelector('.toast')?.innerText,document.querySelector('#modal:not([hidden])')?.innerText.slice(0,300),view]).catch(()=>''));}
 console.log('errors',errs,calls.err||[],fail||errs.length?'SOMETHING FAILED':'all good');await b.close();servers.forEach(s=>s.close());db.stdin.end();setTimeout(()=>process.exit(fail||errs.length?1:0),1500);
})();
