"""Offline regression checks. Run from the project root using Python Playwright and Chromium.
No launcher, game writes, remote requests or profile saves. Requires the local original roster backup.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlparse
import json
with sync_playwright() as p:
 b=p.chromium.launch(headless=True)
 page=b.new_page(viewport={"width":960,"height":540})
 errors=[]
 page.on('pageerror',lambda e: errors.append(str(e)))
 def handle(r):
  u=urlparse(r.request.url)
  f=(Path('app')/(u.path[1:] or 'index.html')).resolve()
  if u.hostname!='localhost':r.abort()
  elif u.path=='/api/roster':r.fulfill(path='backup/roster_original.iff')
  elif u.path.startswith('/api/'):r.fulfill(json={"empty":True})
  elif f.is_relative_to(Path('app').resolve()) and f.is_file():r.fulfill(path=f)
  else:r.fulfill(status=404,body='')
 page.route('**/*',handle)
 page.goto('http://localhost:8989/',wait_until='domcontentloaded')
 page.wait_for_timeout(600)
 print('startup',errors[:3],page.locator('body').inner_text()[:70])
 page.evaluate("""()=>{S.started=true; for(const c of ALL)S.own[c.id]=1;S.line=bestFive(ALL,13).map(c=>c.id);S.tt=S.line.slice(0,3);S.ll=S.line.slice(); go('coll')}""")
 print('catalog',page.evaluate("()=>[OPP.length,OPP.filter(c=>c.x==null).length,ALL.filter(c=>c.x==null).length,LEG().length,BOSS.length,events().map(e=>e.k)]"))
 result=page.evaluate("""()=>{
  const tests=[...Array.from({length:90},(_,i)=>({k:'dom',t:Math.floor(i/30)*100+i%30})),...LEG().map(x=>({k:'leg',t:x.t})),...BOSS.map((_,t)=>({k:'boss',t})),...['ct','lim','unl','spot','wk','flash','tt'].map(k=>({k,t:0})),{k:'roof'},{k:'draft'},...Chal.all().map(x=>({k:'sk',c:x.id}))];
  const kit=Draft.kit(),got=kit.K.flatMap(x=>x.ids.slice(0,2)).concat(kit.F.ids[0]).map(i=>BY[i]);Draft.state().run={st:7,kit,got:[],coach:kit.C[0],line:full13(bestFive(got,13)).map(c=>c.id),w:0,l:0};
  const issues=[],ok={};window.previews={};
  for(const m of tests)try{
    const g=setup(m),jobs=rosterJobs(g,g.size===3?g.me.cards:More[m.k]?g.raw:g.me.cards);
    for(const j of jobs)for(const c of j.cards)if(!c.b||!c.td||c.td.length!==99||!c.sg||c.sg.length!==25||!c.dk||c.a.length!==37)throw Error('Incomplete player '+c.id);
    ok[m.k]=(ok[m.k]||0)+1;
    previews[m.k]={g,jobs};
  }catch(e){issues.push([m.k,m.t,e.message])}
  return [ok,issues.length,issues.slice(0,6)]
 }""")
 print('modes',result)
 assert result[1]==0 and len(result[0])==13
 assert page.evaluate("""async()=>{
  const send=window.api, get=Artwork.get;
  let deck,undo;
  try {
    window.api=async(path,data)=>{if(path==='presentation')deck=data;else throw Error(path)};
    for(const [mode,{g}] of Object.entries(previews)){
      const names=await Portraits.present(g,'g1');
      if(!names||deck.teams.length!==2)throw Error('Missing presentation '+mode);
      for(const [s,t] of [g.me,g.opp].entries()){
        if(deck.teams[s].length!==t.cards.length || deck.teams[s].some((c,i)=>c.id!==t.cards[i].id||c.n!==names[s][i]))
          throw Error('Wrong cards '+mode+' side '+s);
      }
    }
    const a=BY.K2362883,b=BY.K2362158;
    const canvas=document.createElement('canvas');
    canvas.width=80;canvas.height=120;
    const art=await new Promise(r=>canvas.toBlob(r));
    Artwork.get=async()=>art;
    await Portraits.present({me:{cards:[a]},opp:{cards:[b]},size:5},'m2',true);
    if(!deck.manual||!deck.images[a.id]||!deck.images[b.id])throw Error('Local art');
    const load=GameArt.load,paint=GameArt.paint,I={hook:1,r:new Set(),g:new Set(),have:{},m:{}},slot=26000+Object.keys(cardThumbnails).sort().indexOf(a.id);
    const own=GameArt.own;undo=()=>{GameArt.load=load;GameArt.own=own;GameArt.paint=paint;};GameArt.load=async()=>I;GameArt.own=()=>[];GameArt.paint=async()=>canvas;
    window.api=async path=>{if(path.startsWith('portrait?id='+slot+'&'))throw Error('Portrait slot occupied');return {ok:true}};
    const first={id:a.id},second={id:b.id},copy={id:b.id};
    await Portraits.prepare([{cards:[first]},{cards:[second,copy]}]);
    if(first.portrait||!second.portrait||second.portrait!==copy.portrait)throw Error('Portrait conflict affected opponent');
    localStorage.setItem('mt.presentation','0');
    window.api=async(path,data)=>{deck=data};
    await Portraits.present(previews.tt.g,'g3');
    return deck.cards===false&&deck.off===false;
  } finally {
    localStorage.removeItem('mt.presentation');
    window.api=send;Artwork.get=get;if(undo)undo();
  }
 }""")
 print('Both presentation lineups, import thumbnails, opt-out and portrait collision passed')
 assert page.evaluate("""()=>{
  const a=BY.K2362883,b=BY.K2362158;
  const allen=forGame(BY.K237517),wiggins=forGame(BY.K234091);
  return allen.sg[2]===12 && wiggins.sg[2]===524 && mate(a).n==='Kyrie Irving' && mate(b).n==='Anthony Davis' &&
    a.a[7]===98 && b.a[7]===93 && forGame(a).sg[0]!==forGame(b).sg[0] &&
    DUOS.every(([x,y])=>MATE[x]===y && MATE[y]===x);
 }""")
 page.evaluate("async()=>{window.roster=await api('roster',undefined,true)}")
 for mode in ['tt','dom','ct','leg','boss','spot','wk','flash','lim','unl']:
  result=page.evaluate("""mode=>{
   try{
    const {g,jobs}=previews[mode],look=g.ct?{team:jobs[0].team,arena:202,clutch:true}:undefined;
    if(mode==='ct') {
      jobs[0].cards[0].sg[2]=524;
      jobs[1].cards[0].sg[2]=12;
    }
    const out=Patch.build(roster,jobs,pako,{meta:META,extra:{FACES:{...FACES,...XFACES},DONOR},look});
    return ['PASS',jobs.map(j=>j.cards.length),out.length];
   }catch(e){return ['FAIL',e.message]}
  }""",mode)
  print(mode,result,flush=True)
  assert result[0]=="PASS"
 assert page.evaluate("""async()=>{
    S.started=true; for(const c of ALL)S.own[c.id]=1;
    const roster=await api('roster',undefined,true);
    const any=ALL.filter(c=>Library.seed.st[c.id]?.shoe==='Any'&&c.g!=='fa'&&c.r>=0&&c.n!=='Kobe Bryant').slice(0,8);
    S.gear={worn:{},stock:{},made:[]};
    any.forEach((c,i)=>S.gear.worn[c.id]={brand:i+1,left:null,r:4,mods:{7:1}});
    const batch=any.map(c=>forGame(c));
    if(batch.some(c=>!c.gameShoe)||any.some(c=>forGame(c,true).gameShoe))throw Error('shoe selection');
    batch[0].portrait=26005;
    const kobes=['K2361627','K2361629','K2362901'].map(id=>forGame(BY[id]));
    const cole=BY.K2361493;
    const out=Patch.build(roster,[{team:0,cards:batch.concat(kobes,forGame(cole))},{team:1,cards:[forGame(cole,true)]}],pako,{meta:META,extra:{FACES:{...FACES,...XFACES},DONOR}});
    const raw=Patch.open(out,pako).raw;
    const faces=Patch.slots(raw,0).slice(8,11).map(slot=>Patch.read(raw,slot).f);
    if(faces.join()!=='8607,2061,195')throw Error('wrong Kobe models '+faces);
    const sig=Patch.referenceMoves(roster,pako,BY.K2361627,META,['Release Timing']);
    let rejected=false;
    try{Patch.referenceMoves(roster,pako,BY.K2361493,META,['Free Throw']);}catch(e){rejected=e.message;}
    for(const slot of [Patch.slots(raw,0)[11],Patch.slots(raw,1)[0]]){
      const moves=Patch.extras(raw,slot,META).sg;
      const codes=['Upper Release','Lower Base','Free Throw','Signature Size Up','Moving Crossover','Layup Package'].map(k=>moves[SIG.indexOf(k)]);
      if(codes.join()!=='547,547,22,142,8,14')throw Error('Incorrect J. Cole signatures '+codes);
    }
    return sig.length===25 && !!rejected && extra(cole).missing.length===0;
 }""")
 assert not errors,errors
 b.close()