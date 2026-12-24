// Head to Head, end to end: two apps on two pretend PCs against the real migrations on a throwaway local Postgres. The roster file
// and the running game are stand-ins. Nothing reaches the internet. Needs the same as verify_cloud.js. Run: node tools/verify_versus.js [folder for pictures]
const OUT=process.argv[2];
(async()=>{
 const rig=await require('./cloud_rig.js')(),{pc,signin:go_in,start,synced,ok,crash,end,ask,A,errs}=rig,signin=async(p,m)=>{await go_in(p,m);await p.waitForFunction(()=>MTCloud.online());};
 const text=p=>p.evaluate(()=>$('#vs').innerText),has=(p,t,ms=15000)=>p.waitForFunction(t=>$('#vs')&&$('#vs').innerText.toLowerCase().includes(t.toLowerCase()),t,{timeout:ms}),pic=async(p,n)=>{if(OUT)await p.screenshot({path:`${OUT}/vs_${n}.png`});};
 const LINK='https://s.team/remoteplay/connect/1234567890123';
 try{
  const [p,q]=await Promise.all([pc(),pc()]),auto={p:null,q:null},sent={p:[],q:[]};
  for(const [k,x] of [['p',p],['q',q]]){
   await x.route('**/api/auto',r=>{if(r.request().method()==='POST'){sent[k].push(JSON.parse(r.request().postData()));return r.fulfill({json:{ok:true}});}return r.fulfill({json:auto[k]&&sent[k].length?{...auto[k],id:sent[k].at(-1).id}:{id:'',state:'none',done:true}});});
   await x.evaluate(()=>{GameArt.load=async()=>null;Portraits.prepare=async()=>{};Portraits.present=async()=>[];Team.useLogo=async()=>{};useBall=async()=>{};
    Patch.build=(r,jobs,z,o)=>{window.built={jobs,o};return new Uint8Array(8);};Patch.sheet=()=>JSON.stringify([built.jobs,built.o.team,built.o.look]);});
  }
  await start(p,0);await start(q,1);
  await p.evaluate(()=>{Object.assign(Team.get(),{name:'Night Owls',city:'Athens',abbr:'OWL'});S.host=13;look().uni=UNI[600][1];S.up={[S.line[0]]:{a:{shoot:5},b:{}}};S.duo=false;save();});
  await q.evaluate(()=>{Object.assign(Team.get(),{name:'<img src=x onerror=alert(1)>',city:'',abbr:'"><'});S.host=13;look().logo='logo001mil_1969';S.line=S.line.slice(0,8);S.line[0]=JSON.parse(JSON.stringify(ALL.find(c=>S.own[c.id]&&!S.line.includes(c.id)).id));save();});
  await p.evaluate(()=>go('vs'));await has(p,'Sign in');ok('asks to sign in',true);await pic(p,'signin');
  await signin(p,'a@x');await signin(q,'b@x');await synced(p);await synced(q);
  // the same star on both sides
  const star=await p.evaluate(()=>S.line[0]);await q.evaluate(id=>{S.own[id]=1;S.line[1]=id;save();},star);await synced(q);
  await p.evaluate(()=>go('vs'));await q.evaluate(()=>go('home'));await has(p,'Find a match');await pic(p,'lobby');
  await p.click('[data-a=vsfind]');await has(p,'Looking for an opponent');await pic(p,'search');
  await q.evaluate(()=>go('vs'));await q.waitForFunction(()=>Versus.now());await q.click('[data-a=vsfind]');await has(q,'Are you ready?');await has(p,'Are you ready?');await pic(p,'found');
  ok('both see each other',(await text(p)).includes('player_b')&&(await text(q)).includes('player_a')&&(await text(q)).includes('Athens Night Owls'));
  ok('a hostile name does no harm',await p.evaluate(()=>!document.querySelector('#vs img[src="x"]')&&!/[<>]/.test(Versus.match().away.full+Versus.match().away.abbr)),await p.evaluate(()=>Versus.match().away.full));
  await p.click('[data-a=vsready]');await q.click('[data-a=vsready]');await has(p,'both rosters are the same',20000);await has(q,'both rosters are the same');ok('both games get the same rosters',true);await pic(p,'setup');await pic(q,'guest');
  const J=await Promise.all([p,q].map(x=>x.evaluate(()=>JSON.stringify([built.jobs,built.o])))),b=JSON.parse(J[0]);ok('byte for byte the same teams',J[0]===J[1]);
  ok('two full teams, own seats, names and jersey',b[0].length===2&&b[0].every(t=>t.cards.length===13&&new Set(t.cards.map(c=>c.n)).size===13&&t.cards.every(c=>c.a.length===37&&c.td&&c.td.length===99))&&b[0][0].team!==b[0][1].team&&b[1].team.length===2&&b[1].team.some(t=>t.name==='Night Owls'&&t.abbr==='OWL')&&b[1].team.some(t=>t.logo==='logo001mil_1969'),b[1]);
  ok('the star plays for both, without upgrades',await p.evaluate(([b,id])=>{const L=b.map(t=>t.cards.find(c=>c.id===id));return L.every(Boolean)&&JSON.stringify(L[0].a)===JSON.stringify(L[1].a);},[b[0],star]));
  // swapping the host, back and forth
  const [h,g]=await p.evaluate(()=>Versus.now().match.host)?[p,q]:[q,p],hk=h===p?'p':'q';ok('one hosts',await g.evaluate(()=>!Versus.now().match.host));
  await h.click('[data-a=vsswap]');await has(g,'You host this game');await has(g,'both rosters are the same',20000);await g.click('[data-a=vsswap]');await has(h,'You host this game');await has(h,'both rosters are the same',20000);ok('the other PC can host',true);
  // the host's game
  await h.click('[data-a=vsstart]');await h.waitForSelector('#live-game');const job=sent[hk][0];ok('the job for the game',job.left!==job.right&&job.foeName&&job.teamName&&job.guest===(h===p?'player_b':'player_a')&&job.me.length===13&&job.opp.length===13,job);
  auto[hk]={state:'you',guest:true,msg:'Invite them in the Steam overlay.',done:false,home:null,away:null,at:Date.now()/1000};await h.waitForSelector('.vs-in');await pic(h,'invite');ok('no link yet',!(await text(g)).includes('Join the game'));
  auto[hk]={...auto[hk],invite:'https://evil.example/remoteplay/1'};await h.waitForTimeout(2600);ok('another link stays here',await h.evaluate(()=>!Versus.now().match.invite));
  auto[hk]={...auto[hk],invite:'https://store.steampowered.com/steamlink/about'};await h.waitForTimeout(1200);ok('Steam pages that are no invitation stay here',await h.evaluate(()=>!Versus.now().match.invite));
  auto[hk]={...auto[hk],invite:LINK.replace('s.team/remoteplay','store.steampowered.com/steamlink')};await has(g,'Join the game');ok('the invitation reaches the guest',await g.getAttribute('#vs a.go','href')===LINK);await pic(g,'join');
  auto[hk]={state:'playing',done:false,home:12,away:9,per:'1st',clk:'8:10',players:{},rivals:{},feed:[],at:Date.now()/1000};await has(g,'Game on');await pic(g,'playing');ok('the guest sees that the game is on',true);
  // a reload in the middle
  const mt=await g.evaluate(()=>[S.mt,S.w,S.l]);
  const box=[[{n:'A. One',min:'20',pts:'50',reb:'9',ast:'3',stl:'1',blk:'0',fg:'20-30',tp:'5-9'}],[{n:'<b>B</b>',min:'20',pts:'<img src=x>',reb:'2',ast:'3',stl:'1',blk:'0',fg:'20-30',tp:'5-9<i>'}]];
  auto[hk]={state:'final',done:true,home:88,away:80,box,shots:[],at:Date.now()/1000};await h.waitForSelector('[data-a=endstay]');await h.click('[data-a=endstay]');await has(g,'Is that right?');await pic(g,'check');
  ok('the score from the other side',/80\s*:\s*88/.test((await text(g)).replace(/\n/g,'')),await text(g));ok('nothing paid before agreeing',JSON.stringify(await g.evaluate(()=>[S.mt,S.w,S.l]))===JSON.stringify(mt));
  await g.click('[data-a=vsyes]');await g.waitForSelector('#modal .result-title');const after=await g.evaluate(()=>[S.mt,S.w,S.l,document.querySelector('#modal').innerHTML.includes('<img src=x')]);ok('the guest is paid for a loss, a forged box score does no harm',after[0]>mt[0]&&after[2]===mt[2]+1&&!after[3],{mt,after});
  await g.evaluate(()=>{Show.down?.();$('#modal').hidden=true;go('vs');});await g.waitForTimeout(3500);ok('and only once',await g.evaluate(()=>[S.mt,S.l].join())===[after[0],after[2]].join());await pic(g,'lost');
  await h.evaluate(()=>{Show.down?.();$('#modal').hidden=true;go('vs');});await has(h,'Victory');await pic(h,'won');ok('rating moves for both',(await text(h)).includes('+16')&&(await text(g)).includes('-16'));
  await h.click('[data-a=vsnext]');await has(h,'Find a match');await has(h,'1016');await g.click('[data-a=vsnext]');await has(g,'Find a match');ok('back in the lobby with the table',true);
  // friends
  await h.click('[data-a=vsroom]');await h.waitForSelector('.vs-code');await pic(h,'room');const code=await h.innerText('.vs-code');await g.fill('#vsf input','ZZZZZZ');await g.click('#vsf button');await g.waitForFunction(()=>/No room has this code/.test($('#toast').innerText));ok('a wrong code says so',true);
  await g.fill('#vsf input',code.toLowerCase());await g.click('#vsf button');await has(g,'Friendly');await has(h,'Friendly');ok('friends meet by code',true);await g.click('[data-a=vsleave]');await has(h,'Your opponent left',9000);ok('declining tells the other one',true);await pic(h,'void');
  // a server without the update
  await q.evaluate(()=>{MTCloud.call=async()=>{throw new Error('Could not find the function public.versus_poll without parameters in the schema cache');};go('vs');});await has(q,'does not know this mode yet');ok('a server without the update',true);await pic(q,'off');
  ok('no refused calls besides the wrong code',(rig.calls.err||[]).every(e=>/code_unknown/.test(e)),rig.calls.err);if(rig.calls.err)rig.calls.err.length=0;
 }catch(e){await crash(e);}
 await end();
})();
