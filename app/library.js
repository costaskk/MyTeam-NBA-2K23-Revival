'use strict';
const Library = (() => {
  const name='Triple Threat Style';
  const timing=META.N['Release Timing'];
  // Timing uses the ordered 0..4 scale. The standard roster only uses 1..3.
  // Numbered free throws 1..25 use codes 105..129 in the local samples.
  // Marc Gasol inferred between Garnett (35) and Gay (37).
  for(let n=1;n<=73;n++) META.N['Free Throw'][104+n]??='Free Throw '+n;
  Object.assign(META.N['Free Throw'],{20:'Marquese Chriss',33:'Rick Fox',36:'Marc Gasol'});
  Object.assign(META.N['Signature Size Up'],{131:'Rafer Alston',139:'Kobe Bryant',186:'Isaiah Thomas'});
  Object.assign(META.D,{41:'Big Man Side Clutches Off One',75:'Darryl Dawkins',98:'Glenn Robinson III'});
  timing[0]??='Very Slow'; timing[4]??='Very Quick';
  META.F[name]=[5380,4];
  META.N[name]={0:'Basic',1:'Normal',2:'Pro',3:'Devin Booker',4:'Kobe Bryant',5:'Stephen Curry',6:'Luka Doncic',7:'Joel Embiid',8:'LeBron James',9:'Michael Jordan',10:'Zach LaVine',11:'Breanna Stewart',12:"A'Ja Wilson",13:'Zion Williamson'};
  SIG.push(name);
  let seed={},inventory={codes:{},triple:[]};
  const get=async path=>{const r=await fetch(path); if(!r.ok) throw Error(path);return r.json();};
  async function init() {
    [seed,inventory]=await Promise.all([get('synced_card_data.json'),get('animation-codes.json')]);
    CardData.loadShots(inventory);
    DB=CardData.merge(seed,DB);
    // Both halves of a jump shot refer to the same style inventory.
    const shots={...seed.an['Lower Base'],...seed.an['Upper Release'],...META.N['Lower Base'],...META.N['Upper Release'],
      20:'Ryan Arcidiacono',57:'Eric Bledsoe',62:'Isaac Bonga',67:'Avery Bradley',72:'Ignas Brazdeikis',
      88:'Trey Burke',103:'Marquese Chriss',112:'Darren Collison',150:'CJ Elleby',157:'Bruno Fernando',173:'Marc Gasol',
      197:'Kyle Guy',246:'Josh Jackson',254:'James Johnson',338:'Ben McLemore',431:'Glenn Robinson III',433:'Nate Robinson',468:'Nik Stauskas',
      469:'Lance Stephenson',470:'Lamar Stevens',486:'Tristan Thompson',527:'Jalen Williams',541:'Robert Woodard II'};
    for(const key of ['Lower Base','Upper Release']) Object.assign(META.N[key],shots);
    for(const c of OPP) {
      const row=inventory.legends[c.id];
      if(!row) continue;
      const [b,q,w,hands,vision,td,hz,sg,dk]=row;
      c.b=b;c.w=w;c.a[35]=hands;c.a[36]=vision;
      if(q>=0&&q<5&&q!==c.p)c.q=q;
      c.x=SRC.length; SRC.push([td,hz,sg.slice(0,24),dk]); inventory.triple[c.x]=sg[24];
    }
    // With no named player record, use a consistent positional template
    // instead of inheriting moves from whichever team's slot was overwritten.
    for(const c of CARDS) if(!(c.x>=0)) {
      const candidates=CARDS.filter(t=>t.e && t.x>=0 && t.p===c.p);
      const cost=t=>Math.abs(t.o-c.o)*10+Math.abs(t.a[7]-c.a[7])+Math.abs(t.a[23]-c.a[23]);
      const donor=candidates.sort((a,b)=>cost(a)-cost(b))[0];
      if(donor){c.x=donor.x;c.template=true;}
    }
    options.clear();
  }
  const done=c=>CardData.complete(DB.st[c.id])||!!S.reviewed?.[c.id];
  function status(c) {
    const s=DB.st[c.id],full=CardData.full(s),checked=S.reviewed?.[c.id];
    const label=full?'Full scan':CardData.complete(s)?'Core scan':s?'Partial scan':'Not scanned';
    return '<div class="scan-state"><strong>'+label+'</strong> · '+c.id.slice(1)+'<p>'+
      [['Ratings','a'],['Badges','b'],['Tendencies','t'],['Animations','g']].map(([l,k])=>'<span class="'+(s?.[k]?'ok':'')+'">'+(s?.[k]?'✓ ':'– ')+l+'</span>').join(' ')+
      '</p><div class="row"><button data-a="scanOne" data-id="'+c.id+'">Scan this card</button><button data-a="markScan" data-id="'+c.id+'" aria-pressed="'+!!checked+'">'+(checked?'Unmark reviewed':'Mark reviewed')+'</button></div></div>';
  }
  function allowed(label) {
    const list=new Set(inventory.codes[label]||[]);
    const i=SIG.indexOf(label);
    for(const src of SRC) {
      if(label==='D') src[3].forEach(n=>list.add(n));
      else if(i>=0 && src[2][i]!=null) list.add(src[2][i]);
    }
    for(const k of Object.keys(label==='D'?META.D:META.N[label]||{})) list.add(+k);
    if(label==='D') list.add(0);
    return [...list].filter(n=>Number.isInteger(n)&&n>=0&&n<(label==='D'?256:2**META.F[label][1])).sort((x,y)=>x-y);
  }
  const options=new Map();
  function codes(k) { if(!options.has(k)) options.set(k,allowed(k));return options.get(k); }
  const display=(k,v)=>v==null?'Keep game value':k==='D'&&!v?'None':(codeName(k,v)||'Style')+' · '+v;
  function base(c,o,ignoreEdits=false) {
    const s=DB.st[c.id]||{},ed=ignoreEdits?{}:S?.animEdits?.[c.id]||{};
    const sg=o.sg||[],dk=o.dk||[],missing=[];
    sg[24]=inventory.triple[c.x]??undefined;
    SIG.forEach((l,i)=>{
      const raw=s.g?.[l], v=raw==='Omer Yourtseven'?'Omer Yurtseven':raw, k=v ? (codeName(l,sg[i])===v ? sg[i] : nameCode(l,v)) : -1;
      if(k>=0 && codes(l).includes(k)) sg[i]=k;
      else if(v) missing.push(l);
      if(codes(l).includes(ed[i]) || isRosterEdit(l,v,ed[i])){
        sg[i]=ed[i];
        if(missing.at(-1)===l)missing.pop();
      }
    });
    if(s.g?.Dunks) {
      // Keep the roster's slot layout and codes when several styles share a label.
      const original=dk.filter(Boolean);
      const d=original.length===s.g.Dunks.length && original.every((v,i)=>codeName('D',v)===s.g.Dunks[i])
        ? dk.slice() : s.g.Dunks.map(n=>nameCode('D',n));
      if(d.every(k=>k>=0 && codes('D').includes(k))) {dk.length=0;dk.push(...d);}
      else missing.push('Dunks');
    }
    for(let i=0;i<15;i++) if(codes('D').includes(ed['D'+i])) dk[i]=ed['D'+i];
    return {...o,sg,dk:dk.length||s.g?.Dunks||o.dk?dk:null,missing};
  }
  function uncertain(label,source){
    return (label==='Release Timing'&&['Very Slow','Very Quick'].includes(source))||
      (label==='Free Throw'&&source==='Marc Gasol');
  }
  // Older profiles could import unnamed Cole codes from a reference roster.
  function isRosterEdit(key,source,value){
    return (source==='J. Cole'||uncertain(key,source)) && Number.isInteger(value) &&
      value>=0 && value<2**META.F[key][1];
  }
  function reviewMoves(c){
    const g=DB.st[c.id]?.g;
    return SIG.filter(k=>g?.[k] && uncertain(k,g[k]));
  }
  // An exact player+face match is necessary, but it doesn't prove the move
  // labels. Show a preview and require confirmation. Never train the shared
  // animation dictionary from a user-edited file.
  A.referenceMoves=el=>{
    const c=BY[el.dataset.id], input=document.createElement('input');
    input.type='file';input.accept='.iff';
    input.onchange=async()=>{
      try{
        const file=input.files[0];
        if(!file)return;
        if(file.size>24*1024*1024)throw Error('Choose a standard NBA 2K23 roster.iff file.');
        const bytes=new Uint8Array(await file.arrayBuffer());
        const values=Patch.referenceMoves(bytes,pako,c,META,reviewMoves(c));
        const pairs=reviewMoves(c).map(k=>[k,SIG.indexOf(k)]).filter(([,i])=>values[i]!=null);
        if(!pairs.length)throw Error('No matching slots in this roster.');
        const msg=pairs.map(([k,i])=>k+' · '+DB.st[c.id].g[k]+' → '+display(k,values[i])).join('\n');
        CourtUI.review('Use these moves for '+c.n+'?',msg+'\nReplaces these slots for this edition only. Check that the selected roster uses the moves you want.',null,'Apply moves',()=>{
          const edits=((S.animEdits??={})[c.id]??={});
          for(const [,i] of pairs)edits[i]=values[i];
          save();refresh(c.id);toast('Applied '+pairs.length+' roster moves to '+c.n+'.');
        });
      }catch(err){toast(err.message,1);}
    };
    input.click();
  };
  function editor(c) {
    const e=extra(c,true),ed=S.animEdits?.[c.id]||{};
    function row(id,label,key,v,source) {
      const mismatch=e?.missing.includes(key==='D'?'Dunks':key);
      const choices=codes(key).slice();
      if(isRosterEdit(key,source,ed[id])&&!choices.includes(ed[id]))choices.push(ed[id]);
      const opts=choices.map(n=>[n,display(key,n)]).sort((a,b)=>a[1].localeCompare(b[1],undefined,{numeric:true}));
      return '<div class="move-field"><span>'+esc(label)+'</span><select data-slot="'+id+'" aria-label="'+esc(label)+'"><option value="">Default · '+esc(display(key,v))+'</option>'+
        opts.map(([n,t])=>'<option value="'+n+'" '+(n===ed[id]?'selected':'')+'>'+esc(t)+'</option>').join('')+
        '</select><button data-a="moveList" aria-label="Browse '+esc(label)+'">⌕</button>'+(source&&(mismatch||uncertain(key,source))?'<small>Source · '+esc(source)+' · '+(ed[id]!=null?'override active':mismatch?'roster fallback':'inferred code')+'</small>':'')+'</div>';
    }
    const group=(title,html)=>'<fieldset><legend>'+title+'</legend>'+html+'</fieldset>';
    return '<div class="move-editor"><div class="row sp"><h3>Animation editor</h3><button data-a="resetMoves" data-id="'+c.id+'">Reset this card</button></div>'+
      '<p>Changes apply to your own lineup. The AI keeps the default moves for its card. Changes save to your profile and apply on the next matchup. Numbered styles are observed game codes. Some codes are inferred from the roster sequence, including Marc Gasol’s free throw and the fastest and slowest release speeds.</p>'+
      (reviewMoves(c).length?'<button data-a="referenceMoves" data-id="'+c.id+'">Match uncertain moves from roster.iff</button>':'')+
      (extra(c)?.missing.length?'<p class="move-warn">Using roster defaults for unmapped moves unless you choose an override. '+esc(extra(c).missing.join(', '))+'</p>':'')+
      AG2.map(([n,ls])=>group(n,ls.map(l=>{const i=SIG.indexOf(l);return row(i,l,l,e?.sg?.[i],e?.names?.[l]);}).join(''))).join('')+
      group('Dunk packages',Array.from({length:15},(_,i)=>row('D'+i,'Dunk '+(i+1),'D',e?.dk?.[i]??0,e?.names?.Dunks?.[i])).join(''))+'</div>';
  }
  function browse(el) {
    const dlg=document.createElement('dialog');
    dlg.className='move-picker trade-review';
    dlg.innerHTML='<div class="row sp"><h2></h2><button aria-label="Close picker">×</button></div><input aria-label="Filter styles" placeholder="Search moves or game codes"><div class="move-options"></div>';
    dlg.querySelector('h2').textContent=el.getAttribute('aria-label');
    const input=dlg.querySelector('input'),grid=dlg.querySelector('.move-options');
    dlg.querySelector('button').onclick=()=>dlg.close();
    const draw=()=>{
      const q=input.value.trim().toLowerCase();
      grid.replaceChildren();
      for(const opt of el.options) {
        if(q && !opt.textContent.toLowerCase().includes(q))continue;
        const b=document.createElement('button');
        b.textContent=opt.textContent;b.setAttribute('aria-pressed',String(opt.selected));
        b.onclick=()=>{el.value=opt.value;el.dispatchEvent(new Event('change',{bubbles:true}));dlg.close();};
        grid.append(b);
      }
      if(!grid.children.length)grid.textContent='No matching moves.';
    };
    input.oninput=draw;
    dlg.onclick=e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close();}};
    dlg.onclose=()=>{dlg.remove();if(el.isConnected)el.focus({preventScroll:true});};
    document.body.append(dlg);draw();dlg.showModal();
    if(document.body.classList.contains('using-pad'))grid.querySelector('[aria-pressed=true]')?.focus();else input.focus();
  }
  A.moveList=e=>browse(e.parentElement.querySelector('select'));
  document.addEventListener('change',event=>{
    const el=event.target;
    if(!el.matches('.move-editor select[data-slot]'))return;
    const id=el.closest('[data-stats]').dataset.stats, k=el.dataset.slot;
    if(!BY[id] || !/^(?:\d{1,2}|D\d{1,2})$/.test(k)) return;
    const ed=((S.animEdits??={})[id]??={});
    if(el.value==='')delete ed[k];else ed[k]=+el.value;
    if(!Object.keys(ed).length) delete S.animEdits[id];
    save();el.classList.toggle('edited',el.value!=='');
    if(reviewMoves(BY[id]).includes(SIG[k])){
      const root=el.closest('[data-stats]');root.innerHTML=stats(BY[id]);
      root.querySelector('[data-slot="'+k+'"]')?.focus({preventScroll:true});
    }
  });
  A.resetMoves=e=>{const id=e.dataset.id; if(S.animEdits)delete S.animEdits[id];save();$('#modal [data-stats]').innerHTML=stats(BY[id]);toast('Restored this card’s default moves.');};
  function refresh(id) {
    if(view==='coll' && $('#cl')) { listing.keep=1;listing('view')(); }
    const opened=$('#modal:not([hidden]) [data-stats]')?.dataset.stats;
    if(opened===id) {const y=$('#modal').scrollTop;A.view({dataset:{id}},true);$('#modal').scrollTop=y;}
  }
  A.markScan=e=>{const id=e.dataset.id;S.reviewed??={};if(S.reviewed[id])delete S.reviewed[id];else S.reviewed[id]=true;save();refresh(id);};
  function apply(s,url) {
    const c=BY[s.id];if(!c)throw Error('Unknown card');
    const old=DB.st[s.id]||{};
    for(const k of ['a','t','g']) if(s[k]&&old[k])s[k]={...old[k],...s[k]};
    DB.st[s.id]={...old,...s};
    exact(c,s);
    if(url && keepArt(s.id,url))paintArt(s.id);
    saveDB();
  }
  function importPage(html,id) {
    const s=CardData.page(html,id);
    Versions.learn(s.id,html);
    const art=(html.match(/https:\/\/img\.2kdb\.net\/[^"<>\\\s]+/g)||[]).filter(u=>CardData.artId(u)===s.id).sort((a,b)=>px(b)-px(a))[0];
    apply(s,art);
    return s.id;
  }
  let run=null, message='';
  function progress() {
    const el=$('#scan-progress');if(!el)return;
    const total=ALL.filter(c=>CardData.full(DB.st[c.id])).length;
    el.textContent=message+' · '+fmt(total)+' full scans of '+fmt(ALL.length);
    const stop=$('[data-a=pauseScan]'); if(stop)stop.hidden=!run;
  }
  async function scan(list) {
    if(run||working)return toast('A scan is running. Pause it before starting another.',1);
    if(!list.length)return toast('No missing scans for this selection.');
    run={stop:false};let n=0,failed=0,why='',last='';
    try {
      for(const c of list) {
        if(run.stop)break;
        message='Scanning '+(n+failed+1)+' / '+list.length+' · '+c.n;progress();
        try {
          const h=new TextDecoder().decode(await api('2kdb?p='+encodeURIComponent('/player/'+c.id.slice(1)),undefined,true));
          last=importPage(h,c.id); n++;
          if(n===1 || n%5===0)await api('cache',DB);
          if(list.length===1)refresh(last);
        } catch(e) {
          failed++;why=e.message;
          if(/403|429|503|challenge|no supported/i.test(why)||failed>=3)break;
        }
      }
      message=(run.stop||failed?'Paused':'Finished')+' · '+n+' imported'+(failed?' · '+failed+' failed · '+why:'');
      if(n)await api('cache',DB);
      toast(message,!!failed);
    } catch(e) {message='Could not save scans. '+e.message;toast(message,1);}
    finally { run=null;progress();if(list.length>1)refresh();window.MTCloud?.scheduleCardCache?.(); }
  }
  A.pauseScan=()=>{if(run)run.stop=true;};
  A.scanOne=e=>scan([BY[e.dataset.id]]);
  A.scanMissing=e=>scan((e.dataset.k==='filter'?filtered():ALL).filter(c=>(e.dataset.k!=='owned'||S.own[c.id])&&!CardData.full(DB.st[c.id])&&!S.reviewed?.[c.id]));
  A.importPages=()=>{
    if(run||working)return toast('Pause the current scan first.');
    const input=document.createElement('input'); input.type='file';input.multiple=true;input.accept='.html,.htm,.json';
    input.onchange=async()=>{
      let good=0,bad=0;
      for(const file of input.files)try {
        const txt=await file.text();
        if(/\.json$/i.test(file.name)) {
          const data=JSON.parse(txt);
          if(data.relationId){apply(CardData.player(data));good++;}
          else {
            const pack=CardData.merge(data);
            if(!Object.keys(pack.st).length)throw Error();
            DB=CardData.merge(DB,pack);
            for(const [id,x] of Object.entries(pack.st)) {exact(BY[id],x);good++;}
          }
        } else {importPage(txt);good++;}
      } catch{bad++;}
      saveDB();refresh();message=good+' imported · '+bad+' skipped';progress();toast(message,!!bad);
    };
    input.click();
  };
  A.exportScans=()=>{
    const a=document.createElement('a');a.download='Revival-card-library.json';
    a.href=URL.createObjectURL(new Blob([JSON.stringify(CardData.merge(DB))],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  };
  function tools() {
    return '<details class="box scan-tools"><summary>Card library · Scan & transfer</summary><p>Scan ratings, badges, tendencies, hot zones, animations and available duo boosts together. One public page per card. Resume by starting again. Full scans and reviewed cards are skipped.</p>'+
      '<div class="row"><button class="go" data-a="scanMissing">Scan all missing</button><button data-a="scanMissing" data-k="owned">Owned only</button>'+
      (view==='coll'?'<button data-a="scanMissing" data-k="filter">Current filters</button>':'')+
      '<button data-a="pauseScan" hidden>Pause</button></div><p id="scan-progress" role="status">Ready · '+fmt(ALL.filter(c=>CardData.full(DB.st[c.id])).length)+' full scans</p>'+
      '<div class="row"><button data-a="importPages">Import saved pages or library</button><button data-a="exportScans">Export library</button><button data-a="cloudSyncAllArt">Scan set art</button></div><p id="2kdb-sync-progress"></p></details>'+Artwork.controls();
  }
  return {init,status,base,done,editor,importPage,progress,tools,get scanning(){return !!run;},get seed(){return seed;}};
})();
