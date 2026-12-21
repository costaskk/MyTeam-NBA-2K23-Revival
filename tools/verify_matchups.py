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
  const tests=[...Array.from({length:90},(_,i)=>({k:'dom',t:Math.floor(i/30)*100+i%30})),...LEG().map(x=>({k:'leg',t:x.t})),...BOSS.map((_,t)=>({k:'boss',t})),...['ct','lim','unl','spot','wk','flash','tt'].map(k=>({k,t:0}))];
  const issues=[],ok={};window.previews={};
  for(const m of tests)try{
    const g=setup(m),jobs=rosterJobs(g,g.me.cards);
    for(const j of jobs)for(const c of j.cards)if(!c.b||!c.td||c.td.length!==99||!c.sg||c.sg.length!==25||!c.dk||c.a.length!==37)throw Error('Incomplete player '+c.id);
    ok[m.k]=(ok[m.k]||0)+1;
    previews[m.k]={g,jobs};
  }catch(e){issues.push([m.k,m.t,e.message])}
  return [ok,issues.length,issues.slice(0,6)]
 }""")
 print('modes',result)
 assert result[1]==0 and len(result[0])==10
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
 assert not errors,errors
 b.close()