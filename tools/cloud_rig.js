// For verify_cloud.js and verify_web.js: serves a folder like the launcher or a web host does, and plays the few parts of
// Supabase the pages talk to, on the real migrations in a throwaway local Postgres. Nothing reaches the internet.
const {chromium}=require('playwright');
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process'),readline=require('readline');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.json':'application/json','.webmanifest':'application/json','.svg':'image/svg+xml'};
const A='00000000-0000-0000-0000-00000000000a',B='00000000-0000-0000-0000-00000000000b',C='00000000-0000-0000-0000-00000000000c',NAME={[A]:'player_a',[B]:'player_b',[C]:'player_c'};
module.exports=async()=>{
 const states={},servers=[],errs=[],calls={},missing=new Set();   // one save per pretend PC, chosen by port
 const serve=(folder,launcher)=>{const root=path.resolve(__dirname,'..',folder);let me;const srv=http.createServer((q,r)=>{const b=[];q.on('data',d=>b.push(d));q.on('end',()=>{const u=new URL(q.url,'http://x'),J=o=>{r.writeHead(200,{'content-type':'application/json'});r.end(JSON.stringify(o));};
  if(launcher&&u.pathname.startsWith('/api/')){const k=u.pathname.slice(5);if(k==='state'){if(q.method==='POST'){states[me]=JSON.parse(Buffer.concat(b));return J({ok:true});}return J(states[me]||{empty:true});}if(k==='info')return J({game:'P:/x',found:true,error:'',patched:false,running:false});return J({ok:true,empty:true});}
  const f=path.join(root,decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(f.startsWith(root)&&fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});return fs.createReadStream(f).pipe(r);}if(!launcher)missing.add(u.pathname);r.writeHead(404);r.end('{}');});});
  return new Promise(ok=>srv.listen(0,()=>{me=srv.address().port;servers.push(srv);ok(me);}));};
 const db=spawn('python3',[path.join(__dirname,'verify_profile.py'),'--serve'],{stdio:['pipe','pipe','inherit']}),lines=readline.createInterface({input:db.stdout}),wait=[];let up;const ready=new Promise(r=>up=r);
 lines.on('line',l=>{if(l==='ready')return up();if(l[0]==='"'&&wait.length)wait.shift()(JSON.parse(l));});
 const ask=(u,q)=>new Promise(r=>{wait.push(r);db.stdin.write(JSON.stringify({u,q})+'\n');});
 await ready;
 const lit=v=>v===null?'null':"'"+(typeof v==='object'?JSON.stringify(v):String(v)).replace(/'/g,"''")+"'";
 async function supabase(route){
  const q=route.request(),u=new URL(q.url()),body=q.postDataJSON?.()||{},cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
  if(q.method()==='OPTIONS')return route.fulfill({status:204,headers:cors});
  const send=(o,status=200)=>route.fulfill({status,headers:cors,contentType:'application/json',body:JSON.stringify(o)}),raw=(q.headers().authorization||'').replace('Bearer ',''),who=raw.includes('.')?JSON.parse(Buffer.from(raw.split('.')[1],'base64url')).sub:raw;
  if(u.pathname.startsWith('/auth/v1/token')){const id=/^a@/.test(body.email)?A:/^c@/.test(body.email)?C:B;return send({access_token:id,refresh_token:'r'+id,user:{id,email:body.email,user_metadata:{handle:NAME[id]}}});}
  if(u.pathname.startsWith('/auth/'))return send({});
  const n=u.pathname.split('/').pop();let sql;calls[n]=(calls[n]||0)+1;
  if(u.pathname.includes('/rpc/')){const a=Object.entries(body).map(([k,v])=>`${k} => ${lit(v)}`).join(',');sql=/^my_/.test(n)?`select coalesce(json_agg(t),'[]') from public.${n}(${a}) t;`:`select to_json(public.${n}(${a}));`;}
  else if(n==='player_profiles')sql=`select coalesce(json_agg(t),'[]') from (select user_id,handle,save,revision from public.player_profiles where user_id='${who}') t;`;
  else sql=`select coalesce(json_agg(t),'[]') from (select id,seller_handle,card_id,price_mt,starting_bid_mt,buy_now_mt,current_bid_mt,bid_count,ends_at from public.market_listings where status='active') t;`;
  const o=await ask(/^0{8}/.test(who)?who:B,sql);if(o.startsWith('ERROR')){(calls.err||=[]).push(n+': '+o.slice(0,200));return send({message:(/ERROR: +(.*)/.exec(o.slice(5))||[0,o])[1]},400);}
  const l=o.replace(/^(SET\n?)+/,'').trim();return send(l?JSON.parse(l):null);
 }
 const b=await chromium.launch();
 async function page(folder,launcher,size={width:1440,height:900},hash=''){const port=await serve(folder,launcher),c=await b.newContext({viewport:size,reducedMotion:'reduce',hasTouch:size.width<700,isMobile:size.width<700,serviceWorkers:launcher?'block':'allow'}),p=await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>errs.push(e.stack));
  await c.route(u=>u.hostname!=='localhost',r=>/supabase\.co$/.test(new URL(r.request().url()).hostname)?supabase(r):r.abort());await p.goto(`http://localhost:${port}/${hash}`);await p.waitForFunction('typeof S!=="undefined"&&S&&typeof Keep==="object"&&document.querySelector("#top aside")!==null||!!document.querySelector(".cloud-start")');return p;}
 const pc=()=>page('app',true),web=(size,hash)=>page('web',false,size,hash);
 const signin=async(p,mail)=>{await p.evaluate(()=>document.querySelector('#cloud-signin-email')&&!$('#modal').hidden||(window.MTWeb?A.cloudSignin():MTCloud.startGate()));await p.fill('#modal #cloud-signin-email',mail);await p.fill('#modal #cloud-signin-password','x');await p.click('#modal #cloud-signin button');};
 const online=async u=>JSON.parse((await ask(u,`select save from public.player_profiles where user_id='${u}';`)).split('\n').pop());
 const start=(p,step)=>p.evaluate(step=>{S.started=true;S.name='Night Shift';let k=0;for(const c of ALL)if((k++%40)===step&&!RewardCards[c.id])S.own[c.id]=1;S.line=bestFive(owned(),13).map(c=>c.id);S.tt=S.line.slice(0,3);S.mt=200000;S.tok=50;S.cut='off';S.snd=0;save();go('home');},step);
 const synced=async(p,ms=9000)=>{await p.waitForTimeout(1500);const t=Date.now();while(Date.now()-t<ms){const n=await p.evaluate(()=>{const k=Object.keys(localStorage).find(k=>k.startsWith('mtr.cloud.snapshot')&&!k.endsWith('.sent'));if(!k)return false;const b=JSON.parse(localStorage[k]);return b.mt===S.mt&&JSON.stringify(Object.entries(b.own).sort())===JSON.stringify(Object.entries(S.own).sort());});if(n)return true;await p.waitForTimeout(250);}return false;};
 let fail=0;const ok=(n,c,x='')=>{if(!c)fail++;console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(x));};
 const crash=async e=>{fail++;console.log('FAIL',e.stack.slice(0,900));for(const c of b.contexts())for(const x of c.pages())console.log(await x.evaluate(()=>[document.querySelector('#toast')?.innerText,document.querySelector('#modal:not([hidden])')?.innerText.slice(0,300),view]).catch(()=>''));};
 const end=async()=>{const bad=fail||errs.length||missing.size;console.log('errors',errs,calls.err||[],[...missing],bad?'SOMETHING FAILED':'all good');await b.close();servers.forEach(s=>s.close());db.stdin.end();setTimeout(()=>process.exit(bad?1:0),1500);};
 return {A,B,C,ask,pc,web,signin,online,start,synced,ok,crash,end,calls,errs};
};
