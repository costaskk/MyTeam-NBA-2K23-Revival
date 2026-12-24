// The web companion, end to end, together with the app: the real pages against the real migrations on a throwaway local Postgres.
// Build first (python3 web/build_assets.py). Needs what tools/verify_cloud.js needs. Run: node tools/verify_web.js [folder for screenshots]
(async()=>{
 const {A,B,C,ask,pc,web,signin,online,start,synced,ok,crash,end}=await require('./cloud_rig.js')(),shots=process.argv[2],snap=async(p,n)=>shots&&p.screenshot({path:`${shots}/${n}.png`});
 const PHONE={width:390,height:844},text=p=>p.evaluate(()=>document.querySelector('#main').innerText),wide=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
 try{
  const [p,q]=await Promise.all([pc(),pc()]);await start(p,0);await start(q,1);await signin(p,'a@x');await signin(q,'b@x');await p.waitForFunction(()=>MTCloud.online());await q.waitForFunction(()=>MTCloud.online());await synced(p);await synced(q);
  // Player B sells a card, a visitor sees it without an account.
  const card=await q.evaluate(()=>{const c=ALL.find(c=>!S.own[c.id]&&!RewardCards[c.id]&&c.o>85);S.own[c.id]=2;save();return c.id;});await synced(q);await q.evaluate(id=>{A.cloudStageAuction({dataset:{id}});},card);await q.fill('#cloud-list-start','500');await q.fill('#cloud-list-buy-now','900');await q.click('[data-a=cloudCreateListing]');await q.waitForFunction(id=>S.own[id]===1,card);
  const w=await web(PHONE);await w.waitForFunction(()=>document.querySelector('.wb-hi'));ok('a visitor gets the welcome page',(await text(w)).includes('YOUR TEAM')||/your team/i.test(await text(w)));
  for(const v of ['sets','coll','lineup','duos','look','set','auction']){await w.evaluate(v=>go(v),v);await w.waitForTimeout(300);const n=await wide(w),bad=await w.evaluate(()=>[...document.querySelectorAll('#main [data-a]')].map(e=>e.dataset.a).filter(a=>!/^(go|view|nop|pane|find|more|ln|bn|set|lk|cloud|web)/.test(a)));ok('page '+v+' fits a phone and holds only what works here',n<=0&&!bad.length,{n,bad});}
  await w.waitForSelector('.ah .card');ok('a visitor sees the auctions',/sign in to bid/i.test(await text(w)));
  // Player A signs in on the phone: the same club as on the PC.
  await signin(w,'a@x');await w.waitForFunction(()=>S.mt===200000);await w.evaluate(()=>go('home'));await w.waitForSelector('.cb-hero');
  const both=await Promise.all([p,w].map(x=>x.evaluate(()=>JSON.stringify([S.mt,S.tok,Object.entries(S.own).sort(),S.line,S.name]))));ok('the same club on the phone',both[0]===both[1]);ok('the club page fits a phone',await wide(w)<=0,await wide(w));await snap(w,'club');
  // Bid, then Buy Now, then collect. The PC gets it without a question.
  await w.evaluate(()=>go('auction'));await w.click('.ah [data-a=cloudBid]');await w.waitForSelector('#cloud-bid-max');await snap(w,'bid');await w.fill('#cloud-bid-max','600');await w.click('#modal .go');await w.waitForFunction(()=>/you lead/i.test(document.querySelector('#main').innerText));ok('leads after a bid',true);await w.click('#modal [data-a=close]');
  await w.click('.ah [data-a=cloudBuy]');if(await w.isVisible('.trade-review .go'))await w.click('.trade-review .go');await w.click('[data-a=cloudAccept]');await w.waitForFunction(id=>S.own[id]===1,card);ok('bought and collected on the phone',(await online(A)).own[card]===1&&(await online(A)).mt===199100,(await online(A)).mt);
  await p.evaluate(()=>A.cloudSync());await p.waitForFunction(id=>S.own[id]===1&&S.mt===199100,card);ok('the PC has the card, without a question',await p.evaluate(()=>!document.querySelector('[data-a=cloudUseLocal]')));
  // New progress on the PC shows up on the phone, and nothing of the phone gets in the way.
  await p.evaluate(()=>{S.tok+=7;S.xp+=900;S.mt+=50;save();});await synced(p);await w.evaluate(()=>A.cloudSync());await w.waitForFunction(()=>S.tok===57&&S.mt===199150);ok('progress of the PC arrives on the phone',true);
  await p.evaluate(()=>{S.tok+=1;S.mt+=10;save();});ok('the PC goes on without a question',await synced(p)&&await p.evaluate(()=>!document.querySelector('[data-a=cloudUseLocal]')));
  // A second copy listed from the phone, then taken back; another sold.
  const extra=await p.evaluate(()=>{const c=owned().find(c=>!RewardCards[c.id]&&!S.line.includes(c.id));S.own[c.id]=2;save();return c.id;});await synced(p);await w.evaluate(()=>A.cloudSync());await w.waitForFunction(id=>S.own[id]===2,extra);
  await w.evaluate(id=>A.view({dataset:{id}}),extra);await w.waitForSelector('#modal .detail');await snap(w,'card');ok('the card sheet can send it to the auctions',await w.evaluate(()=>!!document.querySelector('#modal [data-a^=cloud]')));
  await w.evaluate(id=>{A.cloudStageAuction({dataset:{id}});},extra);await w.fill('#cloud-list-start','700');await w.click('[data-a=cloudCreateListing]');await w.waitForFunction(id=>S.own[id]===1,extra);ok('listed from the phone',(await online(A)).own[extra]===1);
  await w.evaluate(()=>A.cloudAuctionTab({dataset:{k:'mine'}}));await w.click('[data-a=cloudCancel]');await w.click('[data-a=cloudCancelProceed]');await w.waitForFunction(id=>S.own[id]===2,extra);ok('and taken back',(await online(A)).own[extra]===2);
  // A new player comes back from the confirmation mail, picks a star, and leaves.
  const part=o=>Buffer.from(JSON.stringify(o)).toString('base64url'),tok=[part({alg:'x'}),part({sub:C,email:'c@x',exp:4e9,user_metadata:{handle:'player_c'}}),'s'].join('.');
  const n=await web(undefined,`#access_token=${tok}&refresh_token=r&type=signup`);await n.waitForSelector('.wb-start .card');ok('the link of the mail is used and removed from the address',await n.evaluate(()=>!location.hash));await snap(n,'starters');await n.click('.wb-start .card');await n.waitForFunction(()=>$('#modal').hidden&&document.querySelector('.cb-hero'));const o=await online(C);ok('a new club is made online',o.started===true&&Object.keys(o.own).length===13&&o.mt===5000&&o.line.length===13,o);
  await n.evaluate(()=>go('set'));await n.click('#main [data-a=cloudSignout]');await n.waitForFunction(()=>document.body.classList.contains('guest'));ok('signing out leaves nothing of the club behind',await n.evaluate(()=>!Object.keys(localStorage).some(k=>k.startsWith('mtr.cloud'))&&!Object.keys(S.own).length&&!JSON.parse(localStorage.getItem('mtr.web.session.v1')||'null')));
  // Without a connection.
  await w.waitForFunction(async()=>(await caches.keys()).length>0&&navigator.serviceWorker.controller);await w.waitForTimeout(1500);await w.context().setOffline(true);await w.reload();await w.waitForSelector('#top aside');await w.evaluate(()=>go('home'));await w.waitForSelector('.cb-hero');ok('opens without a connection, with the last club',await w.evaluate(()=>Object.keys(S.own).length>50));await w.context().setOffline(false);
 }catch(e){await crash(e);}
 await end();
})();
