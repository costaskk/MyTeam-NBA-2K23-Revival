'use strict';
// Card IDs are 2KDB relation IDs, never a face ID, team slot or player name.
const CardData = (() => {
  const clean = s => String(s).normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g,'');
  const valid = (v,m=99,n=0) => Number.isInteger(v) && v >= n && v <= m;
  const attr = ['Driving Layup','Post Fade','Post Hook','Post Moves','Draw Foul','Shot Close','Shot Mid','Shot 3pt','Free Throw','Ball Handle','Passing IQ','Passing Accuracy','Offensive Rebound','Defensive Rebound','Interior Defense','Perimeter Defense','Lateral Quickness','Pass Perception','Block','Steal','Defensive Consistency','Help Defense IQ','Standing Dunk','Driving Dunk','Speed','Speed With Ball','Acceleration','Vertical','Strength','Stamina','Hustle','Shot IQ','Offensive Consistency','Intangibles','Potential','Hands','Passing Vision'];
  const badges = BADGES.map(b=>clean(({HandDownManDown:'Guard Up',PostDropStepper:'Dropstepper'})[b]||b));
  // Jump-shot IDs go beyond 511. Migrate the old low-nine-bit aliases as
  // well as the source vectors, so older local/cloud scans cannot reintroduce collisions.
  const shots={'Upper Release':2507,'Lower Base':2529};
  const moved={'Russell Westbrook':520,'Coby White':521,'Andrew Wiggins':524,'Dominique Wilkins':525,'Jason Williams':528,'Zion Williamson':535,'Trae Young':544};
  for(const [key,offset] of Object.entries(shots)) {
    META.F[key]=[offset,10];
    const table=META.N[key];
    for(const [n,label] of Object.entries(table))if(moved[label])delete table[n];
    for(const [label,n] of Object.entries(moved)) table[n]=label;
    // Matching base and release IDs on the corresponding players' 2K23 records.
    Object.assign(table,{9:'LaMarcus Aldridge',12:'Jarrett Allen',13:'Ray Allen',
      56:'Nemanja Bjelica',74:'Miles Bridges',92:'Devontae Cacok',115:'Tyler Cook',
      159:'Derek Fisher',205:'Montrezl Harrell',464:'J.R. Smith',483:'Isaiah Thomas'});
  }
  // NBA 2K23 PC Signature editor. These values are missing from the stock
  // roster sample. Both jump-shot fields need the full ten bits.
  const cole={'Upper Release':547,'Lower Base':547,'Free Throw':22,
    'Signature Size Up':142,'Moving Crossover':8,'Layup Package':14};
  for(const [key,n] of Object.entries(cole)) META.N[key][n]='J. Cole';
  function loadShots(inventory) {
    for(const [i,pair] of Object.entries(inventory.shots)) [SRC[i][2][1],SRC[i][2][2]]=pair;
  }
  const keys = Object.keys(META.F);
  const variants = new Map(CARDS.map(c=>[c.id,c]));
  const mates = new Map(DUOS.flatMap(([a,b])=>[[a,b],[b,a]]));
  const fields = o => Object.fromEntries(Object.entries(o).map(([k,v])=>[clean(k),v]));
  const artId = u => {
    try { return 'K'+decodeURIComponent(u).match(/\/(?:players\/23\/)?(23\d{3,7})\.(?:jpg|jpeg|png|webp)(?:\?|$)/i)[1]; }
    catch { return ''; }
  };
  function complete(s) {
    return !!s && attr.every((_,i)=>i===34 || valid(s.a?.[i],99,25)) &&
      Object.values(META.T).every(i=>valid(s.t?.[i],100)) &&
      keys.every(k=>!!s.g?.[k]) && Array.isArray(s.g?.Dunks);
  }
  const full = s => complete(s) && !!s.g['Triple Threat Style'] && /^[0-4]{64}$/.test(s.b);
  function player(p,expected) {
    const id = 'K'+p.relationId, card = variants.get(id);
    if (!card || String(p.version)!=='23' || expected && expected!==id) throw Error('Wrong edition or card ID.');
    const f=fields(p), s={id,a:{},t:{},g:{}};
    attr.forEach((label,i)=>{const v=f[clean(label)]; if(valid(v,99,25)) s.a[i]=v;});
    for (const [label,i] of Object.entries(META.T)) {
      const v=f[clean(label)+'t']; if(valid(v,100)) s.t[i]=v;
    }
    const b=badges.map(k=>f[k]);
    if(b.every(v=>valid(v,4))) s.b=b.join('');
    const row=p.upgrades?.find(u=>'K'+u.relationId===id);
    if(row){
      const flags=fields(row), bits=badges.map(k=>flags[k]);
      if(bits.every(v=>valid(v,1)))s.u=bits.join('');
    }
    if(typeof p.shoe==='string' && p.shoe.length<48)s.shoe=p.shoe;
    for (const label of keys.concat('Triple Threat Style')) {
      const k=clean(label), v=f[k+'a']??f[k];
      if(typeof v==='string' && v.length<100) s.g[label]=v.replace(/\u043e/g,'o');
    }
    if(Array.isArray(p.dunks)) s.g.Dunks=p.dunks.filter(n=>typeof n==='string' && n && n!=='None').slice(0,15).map(n=>n.replace(/\u043e/g,'o'));
    const zones=['3pt_left','mid_left','close_left','close_middle','close_right','mid_left_center','mid_center','mid_right_center','under_basket','mid_right','3pt_right','3pt_left_center','3pt_center','3pt_right_center'].map(k=>p['hz_'+k]);
    if(zones.every(v=>valid(v,2))) s.z=zones.join('');
    const duo=p.duo1?.find(d=>'K'+d.relationId1===id);
    if(duo) {
      const pair='K'+duo.relationId2;
      if(mates.get(id)!==pair) throw Error('Duo partner ID needs review for '+id);
      const df=fields(duo), d={a:{},b:{}};
      attr.forEach((l,i)=>{const v=df[clean(l)]; if(valid(v,99,1)) d.a[i]=v;});
      badges.forEach((k,i)=>{if(valid(df[k],4,1)) d.b[i]=df[k];});
      if(Object.keys(d.a).length+Object.keys(d.b).length) s.d=d;
    }
    if(Object.keys(s.a).length<33) throw Error('Incomplete player page.');
    return s;
  }
  // Read only JSON embedded in a public player page. Never run downloaded scripts.
  function page(html,expected) {
    const chunks=[];
    for(const [,body] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
      const m=/self\.__next_f\.push\((\[[\s\S]*\])\)\s*;?\s*$/.exec(body);
      if(m) { try { const data=JSON.parse(m[1]); if(typeof data[1]==='string') chunks.push(data[1]); } catch {} }
    }
    const text=chunks.join('');
    for(const m of text.matchAll(/"player"\s*:\s*(?=\{"relationId":)/g)) {
      const start=m.index+m[0].length;
      let depth=0, quote=false;
      for(let i=start;i<text.length;i++) {
        const c=text[i];
        if(quote && c==='\\') {i++; continue;}
        if(c==='"') quote=!quote;
        if(quote) continue;
        if(c==='{') depth++;
        if(c==='}' && --depth===0) {
          const p=JSON.parse(text.slice(start,i+1));
          if(p.shot_close!=null) return player(p,expected);
          break;
        }
      }
    }
    throw Error('No supported NBA 2K23 player record in this page.');
  }
  // Whitelist shareable fields. Never include a profile, per-user edits or saved progress.
  function sanitize(id,x) {
    if(!variants.has(id) || !x || x.id && x.id!==id) return null;
    const s={id};
    for (const [k,size,max,min] of [['a',37,99,25],['t',99,100,0]]) {
      const pairs=Object.entries(x[k]||{}).filter(([i,v])=>/^\d{1,2}$/.test(i) && +i<size && valid(v,max,min));
      if(pairs.length) s[k]=Object.fromEntries(pairs);
    }
    if(typeof x.b==='string' && /^[0-4]{64}$/.test(x.b)) s.b=x.b;
    if(typeof x.u==='string' && /^[01]{64}$/.test(x.u))s.u=x.u;
    if(typeof x.shoe==='string' && x.shoe.length<48)s.shoe=x.shoe;
    if(typeof x.z==='string' && /^[0-2]{14}$/.test(x.z)) s.z=x.z;
    if(x.g) {
      const g={};
      for(const k of keys.concat('Triple Threat Style')) if(typeof x.g[k]==='string' && x.g[k].length<100) g[k]=x.g[k];
      if(Array.isArray(x.g.Dunks)) g.Dunks=x.g.Dunks.filter(n=>typeof n==='string' && n.length<100).slice(0,15);
      if(Object.keys(g).length) s.g=g;
    }
    if(mates.has(id) && x.d) {
      const d={a:{},b:{}};
      for(const k of ['a','b']) for(const [i,v] of Object.entries(x.d[k]||{}))
        if(/^\d{1,2}$/.test(i) && +i<(k==='a'?37:64) && valid(v,k==='a'?99:4,1)) d[k][i]=v;
      if(valid(x.d.o,99,60)) d.o=x.d.o;
      if(Object.keys(d.a).length+Object.keys(d.b).length) s.d=d;
    }
    return Object.keys(s).length>1 ? s : null;
  }
  function merge(...sources) {
    const out={v:4,st:{},art:{},an:{},sets:{}};
    for(const data of sources) {
      if(!data) continue;
      for(const [id,url] of Object.entries(data.art||{})) {
        if(variants.has(id) && typeof url==='string' && /^https:\/\/img\.2kdb\.net\//.test(url) && artId(url)===id) out.art[id]=url;
      }
      for(const [id,x] of Object.entries(data.st||{})) {
        const prev=out.st[id];
        if(!x?.id && (data.art?.[id] && artId(data.art[id])!==id || prev?.b && full(prev))) continue;
        const s=sanitize(id,x); if(!s) continue;
        for(const k of ['a','t','g']) if(prev?.[k] && s[k]) s[k]={...prev[k],...s[k]};
        out.st[id]={...prev,...s};
      }
      for(const key of keys.concat('D')) for(const [n,v] of Object.entries(data.an?.[key]||{})) {
        // A previously learned alias must not shadow a verified signature.
        if(key in cole && (+n===cole[key] || v==='J. Cole')) continue;
        if(key in shots && (moved[v] || META.N[key][n])) continue;
        if(/^\d{1,4}$/.test(n) && +n<(key==='D'?256:2**META.F[key][1]) && typeof v==='string' && v.length<100) (out.an[key]??={})[n]=v;
      }
      for(const k of Object.keys(data.sets||{})) if(/^\d+$/.test(k)) out.sets[k]=1;
    }
    return out;
  }
  return {loadShots,page,player,attr,merge,sanitize,complete,full,artId};
})();
if(typeof module!=='undefined') module.exports=CardData;
