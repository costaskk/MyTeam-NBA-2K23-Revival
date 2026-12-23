// Card pictures and player versions against a pretend launcher and a pretend 2KDB: original pictures by default, painted cards only
// where one is refused, End Game Kobe with his young face, choosing a version by eye. Needs Node with Playwright and a Chromium.
// Run: node tools/verify_versions.js [folder for screenshots]
const {chromium}=require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const APP=path.resolve(__dirname,'../app'),SHOTS=process.argv[2];
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json'};
const D=JSON.parse(fs.readFileSync(path.join(__dirname,'players.json'),'utf8')),key=n=>n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z ]/g,'').replace(/ +/g,' ').trim();
// The roster as the launcher would give it: each record gets a picture number of its own, except spares without a team.
const V={},P=new Array(4274*2).fill(0);for(const [i,n,f,t,,,j] of D.R){(V[key(n)]||=[]).push([i,t,j,f]);if(t!==255)P[i*2]=20000+i;}
const NICK='76ers,Bucks,Bulls,Cavaliers,Celtics,Clippers,Grizzlies,Hawks,Heat,Hornets,Jazz,Kings,Knicks,Lakers,Magic,Mavericks,Nets,Nuggets,Pacers,Pelicans,Pistons,Raptors,Rockets,Spurs,Suns,Thunder,Timberwolves,Trail Blazers,Warriors,Wizards'.split(',');
const T={};NICK.forEach((n,t)=>{T[t]='City|'+n;T[131+t]='City|All-Time '+n;});for(const [t,n] of [[93,'Lakers'],[99,'Lakers'],[104,'Lakers'],[194,'USA']])T[t]='Los Angeles|'+n;
const r=[...new Set(P)].filter(Boolean),SIG='1-1';
// One plain BC3 picture with a body in the middle.
const art=(()=>{const b=Buffer.alloc(256*256);for(let y=0;y<64;y++)for(let x=0;x<64;x++){const p=(y*64+x)*16,on=x>22&&x<42&&y>6;b[p]=b[p+1]=on?255:0;b.writeUInt16LE(y<18?0xb3a8:0x6a1f,p+8);}return b;})();
// A plain 40 x 60 PNG.
const png=(()=>{const z=require('zlib'),T=[...Array(256)].map((_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^n>>>1:n>>>1;return n>>>0;}),crc=b=>{let c=~0;for(const x of b)c=T[(c^x)&255]^c>>>8;return ~c>>>0;},part=(t,d)=>{const o=Buffer.alloc(12+d.length);o.writeUInt32BE(d.length);o.write(t,4);d.copy(o,8);o.writeUInt32BE(crc(o.subarray(4,8+d.length)),8+d.length);return o;},h=Buffer.alloc(13);h.writeUInt32BE(40);h.writeUInt32BE(60,4);h[8]=8;h[9]=2;return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),part('IHDR',h),part('IDAT',z.deflateSync(Buffer.alloc(60*121,90).map((v,i)=>i%121?(i%121)%3*60+40+(i/121|0):0))),part('IEND',Buffer.alloc(0))]);})();
let state=null,sent=[];
const srv=http.createServer((q,s)=>{let b=[];q.on('data',d=>b.push(d));q.on('end',()=>{const u=new URL(q.url,'http://x'),J=o=>{s.writeHead(200,{'content-type':'application/json'});s.end(JSON.stringify(o));};
 if(u.pathname.startsWith('/api/')){const k=u.pathname.slice(5);
  if(k==='state'){if(q.method==='POST'){state=JSON.parse(Buffer.concat(b));return J({ok:true});}return J(state||{empty:true});}
  if(k==='portraits')return J({g:[],r,sig:SIG,hook:true,have:{}});
  if(k==='player-art'){s.writeHead(200,{'content-type':'application/x-bc3'});return s.end(art);}
  if(k==='portrait'){sent.push(u.search);return J({ok:true});}
  if(k==='info')return J({game:'P:/x',found:true,error:'',patched:false,running:false});
  return J({ok:true,empty:true});}
 const f=path.join(APP,decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
 if(f.startsWith(APP)&&fs.existsSync(f)&&fs.statSync(f).isFile()){s.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});return fs.createReadStream(f).pipe(s);}
 s.writeHead(404);s.end('{}');});});
let fail=0;const errs0=[];const ok=(n,c,x='')=>{if(!c)fail++;console.log(c?'ok  ':'FAIL',n,x);};
(async()=>{
 await new Promise(r=>srv.listen(2323,r));const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:1440,height:900}}),p=await ctx.newPage(),errs=[];p.setDefaultTimeout(6000);p.on('pageerror',e=>{errs.push(e.stack);errs0.push(e.stack);});
 let mode='all',asked=0;   // what the pretend 2KDB does: answers all, refuses all
 await ctx.route(u=>u.hostname!=='localhost',q=>{if(!q.request().url().includes('img.2kdb.net'))return q.abort();asked++;return mode==='all'?q.fulfill({contentType:'image/png',headers:{'access-control-allow-origin':'*'},body:png}):q.fulfill({status:403,contentType:'text/html',body:'Just a moment...'});});
 await p.addInitScript(([k,v])=>localStorage.getItem(k)||localStorage.setItem(k,v),['mt.gamePictures',JSON.stringify({sig:SIG,P,V,T})]);
 await p.addInitScript(()=>localStorage.setItem('mt.cardStyle','game'));   // the setting of v1.3 to v1.5 must not keep the originals away
 const start=async()=>{await p.goto('http://localhost:2323/');await p.waitForFunction('typeof S!=="undefined"&&S&&typeof Versions==="object"&&GameArt.now()');await p.getByText('Continue without an account').click({timeout:5000}).catch(()=>{});};
 await start();
 await p.evaluate(()=>{S.started=true;S.name='Test Club';for(const c of ALL.filter(c=>/^(Kobe Bryant|LeBron James|Kevin Durant|Dennis Rodman|Dirk Nowitzki)$/.test(c.n)))S.own[c.id]=1;S.line=owned().slice(0,5).map(c=>c.id);S.stamp=1;save();go('coll');});
 await p.waitForTimeout(500);const cards=ids=>p.evaluate(ids=>{const d=document.createElement('div');d.id='probe';d.style='position:fixed;inset:0;z-index:99999;background:#111;display:flex;gap:12px;padding:20px';document.getElementById('probe')?.remove();d.innerHTML=ids.map(i=>'<div style="width:190px">'+card(BY[i])+'</div>').join('');document.body.append(d);},ids);
 const ids=['K2363021','K2361100','K2363022','K2362507'],look=()=>p.evaluate(()=>[...document.querySelectorAll('#probe .card')].map(e=>e.querySelector('canvas.made')?'painted':e.querySelector('img.art')?'original':'text'));
 await cards(ids);await p.waitForTimeout(1500);let L=await look();ok('original pictures by default',L.every(x=>x==='original'),L.join());
 mode='none';await start();await cards(ids);await p.waitForTimeout(2500);L=await look();ok('refused pictures are painted',L.every(x=>x==='painted'),L.join());if(SHOTS)await p.screenshot({path:SHOTS+'/ver-painted.png'});
 mode='all';await p.evaluate(()=>{});asked=0;await p.evaluate(()=>window.dispatchEvent(new Event('online')));await p.waitForTimeout(1500);L=await look();ok('the original replaces the painted card once it loads',L.every(x=>x==='original'),L.join());
 // a page full of refused cards must not ask for every one of them
 mode='none';asked=0;await start();await p.evaluate(()=>{const d=document.createElement('div');d.id='probe';d.style='position:fixed;inset:0;z-index:99999;display:flex;flex-wrap:wrap;overflow:hidden';d.innerHTML=ALL.slice(0,60).map(c=>'<div style="width:90px">'+card(c)+'</div>').join('');document.body.append(d);});await p.waitForTimeout(3500);if(SHOTS)await p.screenshot({path:SHOTS+'/ver-many.png'});ok('stops asking after refusals',asked>0&&asked<=20,asked+' requests for a page of 60 cards');
 await p.evaluate(()=>document.getElementById('probe').remove());
 // versions
 const v=await p.evaluate(()=>{const f=id=>{const c=BY[id],x=Versions.apply(c);return {n:c.n,was:c.r,r:x.r,f:x.f,j:x.j,t:Versions.find(c)?.t,why:Versions.find(c)?.why};};return {kobe:f('K2363021'),heat:f('K2315692'),lal:f('K2351013'),suns:f('K2351411')};});
 ok('End Game Kobe has the young face',v.kobe.f===2061&&v.kobe.j===8&&v.kobe.t===93,JSON.stringify(v.kobe));ok('All-Time Heat LeBron',v.heat.t===139&&v.heat.j===6,JSON.stringify(v.heat));ok('Lakers LeBron of this season',v.lal.t===13&&v.lal.j===6,JSON.stringify(v.lal));ok('Suns Durant uses a current record',v.suns.t<30,JSON.stringify(v.suns));
 const every=await p.evaluate(()=>{let n=0,bad=[];const w={};for(const c of ALL){const x=Versions.find(c);if(!x)continue;n++;w[x.why]=(w[x.why]||0)+1;const names=Object.entries(GameArt.now().V).find(([k,L])=>L.some(r=>r[0]===x.i))[0];const a=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z]/g,'').replace(/(jr|sr|ii|iii|iv)$/,'');if(a(names)!==a(c.n)&&c.n!=='Ming Yao'&&c.n!=='Yao Ming')bad.push(c.n+'>'+names);}return{n,w,bad:bad.slice(0,8)};});
 ok('no card gets another player',!every.bad.length,every.n+' cards '+JSON.stringify(every.w)+' '+every.bad);
 const pic=await p.evaluate(()=>{const I=GameArt.now();let bad=0,n=0;for(const c of ALL){for(const id of GameArt.own(I,c)){n++;const w=I.whose.get(id);if(w&&!w.has((Object.entries(I.V).find(([k,L])=>L.some(r=>r[0]===Versions.record(c)))||[])[0]))bad++;}}return{n,bad};});ok('no picture number of somebody else',pic.bad===0,JSON.stringify(pic));
 // choosing by eye
 mode='all';await start();await p.evaluate(()=>A.view({dataset:{id:'K2361757'}}));await p.waitForSelector('[data-a=versions]').catch(async e=>{if(SHOTS)await p.screenshot({path:SHOTS+'/ver-fail.png'});console.log(await p.evaluate(()=>[document.querySelector('#modal').hidden,document.querySelector('#modal').innerText.slice(0,300),Versions.looks(BY.K2361757).length].join(' / ')));throw e;});await p.click('[data-a=versions]');await p.waitForSelector('.ver-p canvas');await p.waitForTimeout(700);
 const n=await p.$$eval('.ver-l button',L=>L.map(e=>e.innerText.replace(/\n+/g,' ')));ok('versions listed',n.length>=4&&n.some(x=>/^1997-98 Lakers/.test(x))&&n.some(x=>/^2003-04 Lakers/.test(x)),n.join(' | '));if(SHOTS)await p.screenshot({path:SHOTS+'/ver-picker.png'});
 const w=await p.evaluate(()=>Versions.looks(BY.K2361757).findIndex(x=>x.t===99));await p.click(`.ver-l button[data-n="${w}"]`);await p.waitForTimeout(400);
 ok('choice used',await p.evaluate(()=>{const x=Versions.apply(BY.K2361757);return x.f===2061&&x.j===8&&x.look===x.r&&x.a===BY.K2361757.a;}));await start();ok('choice kept after a restart',await p.evaluate(()=>Versions.find(BY.K2361757)?.why==='you'));
 await p.evaluate(()=>A.vercheck());await p.waitForSelector('.ver');const one=await p.textContent('.ver h2');ok('check my cards opens one',!!one,one);await p.evaluate(()=>A.verback());
 await p.evaluate(()=>Versions.learn('K2362260','<meta name="description" content="Dennis Rodman Dark Matter card from X (Season 5) in NBA 2K23 MyTEAM: 99 OVR PF/C, Los Angeles Lakers. See full ratings, badges.">'));ok('team of a read page kept',await p.evaluate(()=>JSON.parse(localStorage['mt.cardTeams']).K2362260)==='Los Angeles Lakers');
 // both teams of a real matchup, and the portraits inside the game
 const job=await p.evaluate(async()=>{S.line=['K2363021',...bestFive(owned().filter(c=>c.n!=='Kobe Bryant'),12).map(c=>c.id)];const G=setup({k:'ct'}),J=rosterJobs(G,mine(13,'ct').map(tuned)),k=J[0].cards.find(c=>c.n==='Kobe Bryant');await Portraits.prepare(J);return{f:k?.f,look:k?.look,j:k?.j,por:J.flatMap(x=>x.cards).filter(c=>c.portrait).length,n:J.flatMap(x=>x.cards).length};});
 ok('the matchup sends the young Kobe',job.f===2061&&job.j===8&&job.look>=0,JSON.stringify(job));ok('every player gets a portrait',job.por===job.n&&sent.length>0,sent.length+' written');
 if(SHOTS){await p.evaluate(()=>{A.close();go('set');});await p.waitForTimeout(700);await p.getByRole('tab',{name:'Card pictures'}).or(p.getByText('Card pictures',{exact:true})).first().click();await p.waitForTimeout(400);await p.screenshot({path:SHOTS+'/ver-settings.png'});}
 ok('no script errors',!errs.length,errs.slice(0,3).join('\n'));await b.close();srv.close();console.log(fail?fail+' FAILED':'all good');process.exit(fail?1:0);
})().catch(e=>{console.error(e.message,errs0.slice(0,3));process.exit(1);});
