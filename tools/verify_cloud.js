// The app with an online profile, end to end: the real pages against the real migrations on a throwaway local Postgres.
// Nothing reaches the internet. Needs Node with Playwright, Chromium, Python 3 and PostgreSQL 16. Run: node tools/verify_cloud.js
(async()=>{
 const {A,B,pc,signin:go_in,online,start,synced,ok,crash,end}=await require('./cloud_rig.js')(),signin=async(p,mail)=>{await go_in(p,mail);await p.waitForFunction(()=>MTCloud.online());};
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
  // Spent and sold on one PC while the other had progress of its own: it must not come back.
  await p2.evaluate(()=>A.cloudSync());await p2.waitForFunction(id=>S.own[id]===1,n1);const m0=(await online(A)).mt;
  await p2.evaluate(id=>{S.mt-=900;delete S.own[id];save();},n1);await synced(p2);await p.evaluate(()=>{S.xp+=5;return A.cloudSync();});await p.waitForTimeout(800);
  const there=await p.evaluate(id=>[S.mt,S.own[id]||0],n1);await p.evaluate(()=>{S.xp+=5;return A.cloudSync();});await p.waitForTimeout(800);o=await online(A);
  ok('what another PC spent and sold stays gone',there[0]===m0-900&&!there[1]&&o.mt===m0-900&&!o.own[n1],{m0,there,mt:o.mt,own:o.own[n1]});
 }catch(e){await crash(e);}
 await end();
})();
