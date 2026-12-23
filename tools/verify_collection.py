import os,json
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
# Use a clean Chromium profile. All launcher and cloud routes are mocked.
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True)
 errors=[]
 def setup(folder,width=1250,height=800):
  def handle(r):
   u=urlparse(r.request.url)
   f=Path(folder)/(u.path[1:] or 'index.html')
   if u.hostname!='localhost':
    if '/rest/v1/' in u.path:r.fulfill(json=[])
    else:r.abort()
   elif u.path=='/api/roster':r.fulfill(path='backup/roster_original.iff')
   elif u.path.startswith('/api/'):r.fulfill(json={"empty":True,"ok":True})
   elif f.is_file():r.fulfill(path=f)
   else:r.fulfill(status=404,body='')
  p=b.new_page(viewport={"width":width,"height":height},reduced_motion="reduce")
  p.set_default_timeout(4500)
  p.on('pageerror',lambda e: errors.append(str(e)+' '+str(e.stack)[:180]))
  p.route('**/*',handle)
  p.goto('http://localhost:8989/',wait_until='domcontentloaded')
  p.wait_for_selector('#nav-cards' if folder=='web' else '.cloud-start',timeout=20000)
  print(folder,errors[:2],p.locator('body').inner_text()[:70])
  return p
 p=setup('app')
 p.evaluate("""()=>{S.started=true; for(const c of ALL)S.own[c.id]=1;S.line=bestFive(ALL,13).map(c=>c.id);S.tt=S.line.slice(0,3);S.ll=S.line.slice(); go('home')}""")
 assert p.evaluate("""()=>{
 const check=(v,m)=>{if(!v)throw Error(m)};
 check(ALL.every(c=>CardData.full(DB.st[c.id])&&CardData.artId(DB.art[c.id])===c.id),'edition mismatch');
 check(ALL.every(c=>extra(c).missing.length===0),'unexpected animation fallback');
 const cole=BY.K2361493, moves={'Upper Release':547,'Lower Base':547,'Free Throw':22,'Signature Size Up':142,'Moving Crossover':8,'Layup Package':14};
 for(const [key,code] of Object.entries(moves)){
   const i=SIG.indexOf(key);
   check(nameCode(key,'J. Cole')===code && codeName(key,code)==='J. Cole',key+' mapping');
   check(forGame(cole).sg[i]===code && forGame(cole,true).sg[i]===code,key+' signature');
 }
 const lower=SIG.indexOf('Lower Base');
 S.animEdits={...S.animEdits,[cole.id]:{[lower]:600}};
 check(forGame(cole).sg[lower]===600 && forGame(cole,true).sg[lower]===547,'personal reference override');
 S.animEdits[cole.id][lower]=1024;
 check(forGame(cole).sg[lower]===547,'out-of-range override');
 delete S.animEdits[cole.id];
 const merged=CardData.merge({an:{'Lower Base':{35:'J. Cole'},'Free Throw':{22:'Wrong',99:'J. Cole'}}});
 check(!merged.an['Lower Base']?.[35]&&!merged.an['Free Throw']?.[22]&&!merged.an['Free Throw']?.[99],'stale signature alias');
 for(const p of PACKS)for(let i=0;i<60;i++){
  const box=rip(p),players=box.filter(c=>!c.item);
  check(box.length===p.k&&players.length>0&&players.length<box.length,'pack');
  check(!p.min||players.some(c=>GO.indexOf(c.g)>=GO.indexOf(p.min)),'minimum');
 }
 for(const p of realPacks())check(ripReal(p,true).some(c=>p.c.includes(c)),'featured guarantee');
 const c=BY.K231013, id=c.id;
 check(!Gear.can(c,0)&&Gear.can(c,1),'arrows');
 check(/MB\\.01/.test(Gear.item('shoe:4:5').n)&&Shoes.model(5)===7616,'PUMA model');
 const b=Gear.item('badge:2:1');Gear.collect(b);
 const click=key=>{A.consumeBadge({dataset:{id,k:key}});document.querySelector('dialog[open] .go')?.click()};
 click(b.key);check(upped(c).b[1]==='2'&&!S.gear.stock[b.key],'level up');
 click(b.key);check(upped(c).b[1]==='2','double spend');
 Gear.collect(Gear.item('badge:4:1'));click('badge:4:1');
 check(upped(c).b[1]==='4'&&!Gear.can(c,1)&&c.b[1]==='1','HOF');
 Gear.collect(Gear.item('badge:4:0'));click('badge:4:0');check(S.gear.stock['badge:4:0']===1,'locked badge spent');
 S.gear.made=[{brand:2,r:3,left:6,mods:{7:4}},{brand:1,r:1,left:2,mods:{7:4}}];
 A.wear({dataset:{id,i:'0'}});check(!document.querySelector('dialog[open]'),'brand');
 const old=tuned(c).a[7];A.wear({dataset:{id,i:'1'}});document.querySelector('dialog[open] .go').click();
 check(tuned(c).a[7]===old+4&&forGame(c,true).a[7]===74,'shoe');
 const g={me:{cards:[c,c]}};Gear.afterGame(g);check(S.gear.worn[id].left===1,'countdown');
 Gear.afterGame(g);check(!S.gear.worn[id]&&tuned(c).a[7]===old,'expired');
 S.gear.worn[id]={brand:1,r:4,left:null,mods:{7:2}};Gear.afterGame(g);check(S.gear.worn[id].left===null,'diamond');
 for(const v of ['gear','packs','coach','set','lineup','coll','auction','home'])go(v);
 return true;
 }""")
 print('gear, scans, badges and packs OK',errors)
 assert not errors,errors
 p.close()
 for folder in ['app','web']:
  p=setup(folder,390 if folder=='web' else 1200,844)
  if folder=='web':p.wait_for_selector('#nav-cards[aria-current]',state='attached',timeout=20000)
  p.evaluate("""()=>{document.body.innerHTML='<main>'+Artwork.controls()+'<section></section></main>';window.draw=()=>document.querySelector('section').innerHTML=CardView.face({n:'LeBron James',id:'K2362883',o:99,g:'dark',p:0},{art:'https://img.2kdb.net/wrong/2362158.jpg'})}""")
  p.evaluate("draw()")
  p.wait_for_selector('[data-unavailable]',state='attached')
  assert p.locator('[data-picture]').count()==1
  assert '2362158' not in p.locator('[data-picture]').get_attribute('data-picture')
  p.locator('summary').click()
  with p.expect_file_chooser() as fc:p.locator('[data-local-art]').click()
  fc.value.set_files([{'name':'2362883.png','mimeType':'image/png','buffer':Path('app/art/myteam.png').read_bytes()}])
  p.wait_for_selector('.card .art')
  print(folder,p.locator('.art-controls').inner_text()[-85:],p.locator('.art').evaluate('el=>el.naturalWidth'))
  p.evaluate('draw()')
  p.wait_for_selector('.card .art')
  p.close()
 assert not errors,errors
 p=setup('web',390,844)
 p.wait_for_function("!document.body.innerText.includes('Loading listings')",timeout=20000)
 p.locator('#nav-cards').click()
 print('cards',p.locator('#binder-results .card').count(),errors[:3])
 p.locator('#collection-search').fill('2362883')
 p.locator('#binder-results .card').first.click()
 p.locator('[data-tab=badges]').click()
 print('badges',p.locator('.badge-cell').count(),p.locator('.up-arrow').count(),p.evaluate("()=>[document.documentElement.scrollWidth,innerWidth,document.querySelector('#card-dialog').scrollWidth,document.querySelector('#card-dialog').clientWidth]"))
 assert p.locator('.badge-cell').count()==64 and p.locator('.up-arrow').count()==9
 for tab in ['tendencies','animations','ratings']:
  p.locator('[data-tab='+tab+']').click()
  print(tab,p.locator('#card-detail section').inner_text()[:70])
 p.locator('.dialog-x').click()
 p.locator('#nav-market').click()
 assert not errors,errors
 p.close()
 p=setup('web',390,844)
 p.wait_for_function("!document.body.innerText.includes('Loading listings')")
 def art(r):
  if 's:640:0' in r.request.url:r.fulfill(status=404,body='unavailable')
  else:r.fulfill(path='app/art/myteam.png',content_type='image/png')
 p.route('https://img.2kdb.net/**',art)
 p.locator('#nav-cards').click()
 p.locator('#collection-search').fill('2362883')
 p.locator('#binder-results .card').first.click()
 p.locator('[data-tab=badges]').click()
 p.locator('#card-detail .big .art').first.wait_for()
 assert 's:384:0' in p.locator('#card-detail .big .art').first.get_attribute('src')
 p.locator('.badge-cell').first.scroll_into_view_if_needed()
 p.locator('.badge-cell .db-icon').first.wait_for()
 print('icon',p.locator('.db-icon').first.get_attribute('src')[-26:])
 for width in [390,1280]:
  p.set_viewport_size({'width':width,'height':844})
  p.locator('.badge-cell').last.scroll_into_view_if_needed()
  rect=p.locator('.dialog-x').bounding_box()
  ico=p.locator('.dialog-x svg').bounding_box()
  print(width,rect,ico)
  assert rect['width']==44 and abs(ico['x']-rect['x']-12)<1 and abs(ico['y']-rect['y']-12)<1
 p.locator('.dialog-x').click()
 assert not p.locator('#card-dialog').is_visible()
 assert not errors,errors
 p.close()
 p=setup('app',1080,740)
 print(p.evaluate("""()=>{
 const check=(x,s)=>{if(!x)throw Error(s)};
 const id=(n,s)=>ALL.find(c=>c.s===s&&c.n===n).id;
 const ev=id=>({dataset:{id}});
 const list=Object.keys(RewardCards);
 starter(); A.start(ev(id('Joel Embiid',91)));
 check(S.started && Object.keys(S.own).length===13,'starter');
 check(Object.keys(S.own).filter(i=>RewardCards[i]).length===1,'starter extras');
 S.tt=S.line.slice(0,3);
 go('missions');
 check(list.length===972 && !RewardCards.K2362883 && RewardCards.K2362828,'edition flags');
 check(list.every(i=>BY[i] && (RewardCards[i].ids||[]).every(k=>BY[k]&&k!==i)),'dependencies');
 check(realPacks().every(p=>p.c.every(c=>!RewardCards[c.id])),'pack leak');
 check(market().every(l=>!RewardCards[l.id]),'local listing');
 check(spotSets().every(s=>s.c.every(c=>!RewardCards[c.id])),'spotlight');
 for(let s=0;s<7;s++)check(takeSet(s).every(c=>!['bracket','collect'].includes(RewardCards[c.id].kind)),'limited');
 for(const g of Object.keys(GEMS).filter(g=>g!=='fa')){
   check(poolOf(g).every(c=>!RewardCards[c.id]),'pool '+g);
 }
 const old=Rw.show; Rw.show=()=>{};
 for(const c of ['K2361493','K2361494']){
   const G=setup(Missions.challenge(c));
   check(G.opp.cards[0].id===c && G.size===3 && G.lv===1,'Crossover lineup');
   Missions.finish(G,19,21);check(!Missions.status(c).ready,'lost game');
   finish(G,21,17,null,1);
   check(Missions.status(c).ready,'game win');
   A.missionClaim(ev(c));A.missionClaim(ev(c));check(S.own[c]===1,'claim once');
   A.view(ev(c));check(!document.querySelector('#lf')&&!document.querySelector('[data-a=quick]'),'blocked local listing');
   check(!!document.querySelector('#modal .mission-note'),'card hint');go('missions');
 }
 S.tt=['K2361493','K2361494',S.line[0]];
 const g=setup(Missions.challenge('duet')),t=S.tok,x=S.archive.xp[1];
 Missions.finish(g,21,12);Missions.finish(g,21,12);
 check(S.tok===t+10 && S.archive.xp[1]===x+750,'finale');
 const joel=id('Joel Embiid',122),starterId=id('Joel Embiid',91);
 for(const [k,v] of Object.entries(RewardCards[joel].stats)){
   record({me:{cards:[BY[starterId]]}},true,null,[[{n:'J. Embiid',min:'12:00',[k]:k==='tp'?'1/1':v}]]);
 }
 check(Missions.status(joel).ready,'Embiid objectives');
 check(!Missions.matchPlayer([BY[starterId],BY[joel]],{n:'J. Embiid'}),'ambiguous edition');
 const wave=list.find(i=>RewardCards[i].group==='Galactic'&&RewardCards[i].kind==='wave');
 for(const d of [1,2,2,3,4]){
   const G=setup(Missions.challenge(wave));check(G.lv===d,'difficulty');
   Missions.finish(G,21,5);Missions.finish(G,21,5);
 }
 check(Missions.status(wave).ready,'captain unlocked');
 const bracket=list.filter(i=>RewardCards[i].kind==='bracket');
 check(bracket.length===35,'35 teams');
 for(const i of bracket){
   const G=setup(Missions.challenge(i));check(G.ql===5&&G.lv===3&&G.opp.cards.length===13,'alumni game');add(BY[i]);
 }
 const pete=()=>Missions.status(id('Pete Maravich',96));
 check(pete().value===0,'bracket needs locking in');Keep.lockIn(bracket);
 check(pete().value===35&&pete().goal===35&&(pete().ready||pete().shut),'bracket collection');
 S.archive.season=5;Missions.xp(150000);
 check(Missions.status(id('Tyler Herro',164)).ready&&!Missions.status(id('Hakeem Olajuwon',173)).ready,'season isolation');
 check(vltStar().n==='Billy Knight','season 5 vault');
 S.archive.season=6;check(vltStar().n==='Malik Sealy','season 6 vault');
 for(const i of list)if(RewardCards[i].kind==='domTeam')S.dom[RewardCards[i].team]=3;
 for(const i of list)if(RewardCards[i].kind==='tokens')add(BY[i]);
 const trophy=list.filter(i=>RewardCards[i].group==='Trophy Case'),lock=()=>Keep.lockIn(trophy.flatMap(i=>RewardCards[i].ids||[]));lock();
 for(let j=0;j<4;j++,lock())for(const i of trophy)if(Missions.status(i).ready)add(BY[i]);
 check(trophy.every(i=>S.own[i]),'trophy path');
 check(!RewardLocked(S,'K2362904'),'standard Invincible copy');
 for(const [k,pts,fpm] of [['tt',21,0],['unl',10,0],['ct',0,3]])Missions.box([{id:'K2361156',pts,fpm}],{m:{k}});
 A.missionInfo(ev('K2361156'));
 A.missionBonus(ev('K2362904'));document.querySelector('dialog[open] .go')?.click();
 check(RewardLocked(S,'K2362904')&&S.own.K2362904===1,'Trophy Case Bird agenda');
 add(BY.K2362904);S.auctionQueue=['K2362904','K2362904','K2361493'];
 check(!RewardLocked(S,'K2362904')&&TradableQueue(S).length===1,'only duplicate tradable');
 for(const i of list)if(RewardCards[i].group==='All-Time')add(BY[i]);
 A.missionBonus(ev('K2363085'));document.querySelector('dialog[open] .go')?.click();A.missionBonus(ev('K2362919'));
 check(S.archive.endChoice==='K2363085'&&!S.own.K2362919&&RewardLocked(S,'K2363085'),'option pack');
 Rw.show=old;
 A.missionHome();
 return [list.length,bracket.length,trophy.length,document.body.scrollWidth]
 }"""))
 for group in p.locator('#mission-group option').all_text_contents():
  p.locator('#mission-group').select_option(label=group)
  assert p.locator('.mission-tile').count()>0,group
 p.wait_for_timeout(300)
 p.close()
 p=setup('web',390,844)
 p.locator('#nav-cards').click()
 p.locator('#collection-search').fill('2361493')
 p.locator('#binder-results .card').first.click()
 assert 'Non-auctionable' in p.locator('#card-detail').inner_text()
 assert not p.locator('#card-detail [data-do=stageCard]').count()
 assert not errors,errors
 b.close()
 print('Mission and auction rules passed')
