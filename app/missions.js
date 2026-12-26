'use strict';
// Archive progress belongs to the active save. Never cache S across profile changes.
const Missions = (() => {
  const ids = Object.keys(RewardCards);
  const groups = ['Crossover','Season XP','Season wins','Galactic','Bracket Busters','Happy Holidays',
    'Moments','Collection rewards','Trophy Case','Vault','Ascension','Takeover','All-Time','Domination','Team collections','Collector','Starter','Events'];
  const crew = ['K2361493','K2361494'];
  const agendas = [
    ['K2361225','ast',10,4,500], ['K2361223','pts',30,6,1000], ['K2361179','reb',6,10,1500],
    ['K2361408','ast',1,20,500,true], ['K2361407','tp',1,20,750,true],
    ['K2363001','pts',1,40,1000,true], ['K2363002','reb',1,15,1000,true],
    ['K2363003','stl',1,1,1250], ['K2363000','ast',7,3,2000]
  ];
  const book = () => S.archive ||= {season:1,xp:{},won:{},progress:{},claimed:{}};
  const progress = () => book().progress;
  const inc = (key,n=1) => {const a=progress();a[key]=(a[key]||0)+n;};
  const has = id => Number(S.own[id])>0;
  const xp = n => {
    if(!n)return; S.per.s.xp+=n;
    const a=book(), s=a.season;
    a.xp[s]=Math.min(150000,(a.xp[s]||0)+n);
  };
  const momentIds=ids.filter(id=>RewardCards[id].kind==='moments');
  // The PC box score can use a first initial. Never guess between two editions.
  function matchPlayer(cards,row){
    if(row.id && cards.some(c=>c.id===row.id))return cards.find(c=>c.id===row.id);
    const key=faceKey(row.n||'');
    const exact=cards.filter(c=>faceKey(c.n)===key);
    if(exact.length)return exact.length===1?exact[0]:null;
    const matches=cards.filter(c=>faceKey(c.n).replace(/^([a-z])[^ ]* /,'$1 ')===key);
    return matches.length===1?matches[0]:null;
  }
  function box(rows,G) {
    if(!rows.length)return;
    const sum=k=>rows.reduce((s,x)=>s+Number(x[k]||0),0);
    const two=Math.max(0,sum('fgm')-sum('tp')-sum('fpm'));
    inc('twoFG',two);inc('blocks',sum('blk'));
    for(const [key,hit] of Object.entries({
      tenReb:sum('reb')>=10,fiveBlk:sum('blk')>=5,fiveFG:two>=5,fourFG:two>=4,
      fiveReb:rows.some(x=>x.reb>=5),twenty:rows.some(x=>x.pts>=20),seven:rows.some(x=>x.tp>=7)
    }))if(hit)inc(key);
    const bird=rows.find(x=>x.id==='K2361156');
    if(bird && G?.m){
      if(G.m.k==='ct')inc('bird4',bird.fpm||0);
      if(G.m.k==='tt')inc('birdTT',bird.pts||0);
      if(G.m.k==='unl')inc('birdUNL',bird.pts||0);
    }
    for(const [id,k,target,n,bonus,cumulative] of agendas){
      const key='crew'+id;
      if(rows.some(x=>x.id===id && x[k]>=target) && (progress()[key]||0)<n){
        inc(key,cumulative?Math.min(n-(progress()[key]||0),rows.find(x=>x.id===id)[k]):1);
        if(progress()[key]===n){pay({xp:bonus});toast(BY[id].n+' · +'+fmt(bonus)+' XP');}
      }
    }
    for(const id of momentIds){
      const r=RewardCards[id];
      for(const row of rows){
        const c=BY[row.id];
        if(c?.n!==BY[id].n || (r.series && c.s>=30))continue;
        for(const [k,target] of Object.entries(r.stats)){
          const key=id+k;
          if(row[k]>=target && !progress()[key]){
            inc(key);
            if(c.n==='Joel Embiid' && k==='tp'){S.tok+=30;toast('Embiid three · +30 tokens');}
          }
        }
      }
    }
  }
  function finish(G,a,b){
    if(a<=b)return '';
    const save=book(),s=save.season,m=G.m,id=m.challenge;
    if(a-b>=10)inc('margin');
    inc('season'+s+'win');inc('season'+s+m.k);
    if(!id || (m.k==='tt' && a<21))return '';
    const r=RewardCards[id], step=progress()[id]||0;
    if(id==='duet'){
      if(!save.won.duet && crew.every(i=>save.won[i] && G.me.cards.some(c=>c.id===i))){
        save.won.duet=1;pay({xp:750,tok:10});
        const item=Gear.item('badge:'+(1+rnd(3))+':'+rnd(64));
        Gear.collect(item);
        return ' Crossover complete! +750 XP, 10 tokens and a '+item.n+' badge.';
      }
      return '';
    }
    if(!r || step!==(m.step||0) || step>=(r.kind==='wave'?r.goal:1))return '';
    inc(id);save.won[id]=1;
    if(crew.includes(id))pay({xp:750});
    if(r.kind==='wave' && step<4){
      if(r.group==='Galactic'){
        if(step===1) S.tok+=3;
        if(step===3) S.mt+=1250;
        if(step===0 || step===2){
          const item=Gear.item('shoe:3:'+(1+rnd(8)));
          Gear.collect(step===0?Gear.item('badge:'+(1+rnd(3))+':'+rnd(64)):
            item);
        }
      }
      return ' Wave '+(step+1)+' complete. Return to Missions for the next game.';
    }
    return ' Claim '+BY[id].n+' in Agendas → Missions.';
  }
  function opponent(m){
    const id=m.challenge, c=BY[id], r=RewardCards[id], step=m.step||0;
    if(id==='duet')return {name:'Crossover finale',cards:['K231612','K231013','K232768'].map(i=>BY[i])};
    const cards=[c],size=m.k==='archive'?13:3;
    const pool=r.pool!==undefined?ALL.filter(x=>x.s===r.pool).sort((a,b)=>a.o-b.o):
      r.kind==='bracket'?ids.filter(i=>RewardCards[i].kind==='bracket').map(i=>BY[i]):
      ALL.filter(x=>x.s<30&&x.o>=80&&x.o<=91);
    const offset=r.pool!==undefined?Math.floor(Math.max(0,pool.length-3)*step/4):Number(id.slice(1))%pool.length;
    for(const x of [...pool.slice(offset),...pool.slice(0,offset),...ALL]){
      if(cards.length===size)break;
      if(!cards.some(y=>y.n===x.n))cards.push(x);
    }
    return {name:r.pool!==undefined?TEAMS[r.team]+' · '+(r.rematch?'Rematch':'Wave '+(step+1)):c.n+' · '+r.group,cards};
  }
  function challenge(id){
    const r=RewardCards[id], step=progress()[id]||0;
    if(id==='duet')return {k:'tt',challenge:id,difficulty:1};
    const difficulty=r.kind==='wave'?[1,2,2,3,4][Math.min(4,step)]:r.rematch?4:r.kind==='cross'?1:3;
    return {k:r.kind==='bracket'?'archive':'tt',challenge:id,step,difficulty};
  }
  function status(id,counts){
    const r=RewardCards[id],p=progress(),a=book();
    let value=p[id]||0, goal=r.price||r.goal, details='', playable=false, lock=false, locks=[];
    const dom=()=>Number((S.dom[r.team]||0)>0);
    switch(r.kind){
      case 'collect':
        // A collection counts what is locked in, except for one-card rematch goals.
        lock=r.ids.length>1;value=r.ids.filter(i=>has(i)&&(!lock||S.locked?.[i])).length;locks=lock?r.ids.filter(i=>has(i)&&!S.locked?.[i]):[];
        if(r.rematch){playable=value===goal;goal++;value+=p[id]||0;}
        else if(r.team!==undefined){goal++;value+=dom();}
        details=r.ids.filter(i=>!has(i)).slice(0,3).map(i=>BY[i].n).join(' · ');
        if(Beyond.need(r)){goal+=5;value+=Beyond.cards(r.event);}
        if(details)details='Missing '+details;
        else if(locks.length)details='All collected. Lock them in to finish.';
        else if(value<goal&&Beyond.need(r))details='Event Cards to go: '+(goal-value);
        break;
      case 'join':value=Number(a.season===r.season);break;
      case 'xp':value=a.xp[r.season]||0;break;
      case 'tokens':value=S.tok;break;
      case 'domTeam':value=dom();break;
      case 'domSet':value=r.teams.filter(t=>S.dom[r.tier*100+t]>0).length;details=value<goal&&goal-value<5?'Still to beat: '+r.teams.filter(t=>!S.dom[r.tier*100+t]).map(t=>TEAMS[t]).join(' · '):'';break;
      case 'stars':value=counts.stars;break;
      case 'count':value=counts.players;break;
      case 'seasonWin':value=p['season'+r.season+r.mode]||0;break;
      case 'moments':
        value=Object.keys(r.stats).filter(k=>p[id+k]).length;
        details=Object.entries(r.stats).map(([k,n])=>(p[id+k]?'✓ ':'')+n+' '+k.toUpperCase()).join(' · ');
        break;
      case 'takeover':if(r.task){value=Math.max((p[id]||0)*r.task[1],Fest.count(r.event,r.task[0]));goal=r.task[1];break;}
        if(r.club!==undefined){const t=Take.status(id);goal=t.n;value=p[id]?goal:t.v;details=t.live?'Its agenda is running now':'Agenda over for now. Pick it up again, or watch the Vault';break;}
        playable=true;break;
      case 'cross':case 'bracket':case 'wave':playable=true;break;
      case 'vault':{const k=Vault.when(id);details=Vault.has(id)?'In the Vault this week':k===1?'In the Vault next week':'In the Vault in '+k+' weeks';break;}
      case 'pick':case 'mural':details=Star.hint(id);break;
      case 'starter':details=Begin.is(id)?'Fully evolve a starter to choose the next one':'A Starter agenda opens this pack';break;
      case 'asc':details=ascGrand()?.id===id?'Current board prize':'Rotating board prize';break;
      default:value=p[r.kind]||S.n?.[r.kind]||0;
    }
    const owned=has(id),done=owned||!!a.claimed[id],shut=!done&&(Car.shut(id)||Fest.shut(id));
    return {id,r,value:Math.min(goal,value),goal,details,owned,done,shut,locks,ready:!done&&!shut&&value>=goal,playable:!shut&&playable&&value<goal};
  }
  const counts=()=>({players:ALL.reduce((n,c)=>n+Number(has(c.id)),0),stars:Object.values(S.dom).reduce((a,b)=>a+b,0)});
  let group='Crossover',filter='all',query='',page=0;
  const pageSize=12;
  const button=(act,label,id='',cls='')=>`<button class="${cls}" data-a="${act}" data-id="${esc(String(id))}">${esc(label)}</button>`;
  const link=()=>button('missionHome','Open Missions','', 'go');
  const note=c=>{
    const r=RewardCards[c.id];
    if(RewardReserve(S,c.id))return '<aside class="mission-note">One earned copy is non-auctionable. Extra copies can be listed.</aside>';
    return r?`<aside class="mission-note"><strong>Non-auctionable · ${esc(r.group)}</strong><p>${esc(r.text)} ${r.adapted?'· Revival rules':''}</p>${button('missionInfo','View mission',c.id)}</aside>`:'';
  };
  const bar=(n,max)=>`<progress value="${n}" max="${max}"></progress><small>${fmt(n)} / ${fmt(max)}</small>`;
  function tile({id,r,value,goal,details,owned,done,shut,ready,playable,locks=[]}){
    const c=BY[id];
    const action=shut?`<span class="shut">${esc(shut)}</span>${r.event&&!Car.shut(id)?`<button data-a="fest" data-k="${r.event}">See the event</button>`:''}`:ready?button('missionClaim',r.kind==='tokens'?'Redeem · '+goal+' tokens':'Claim player',id,'go'):
      playable?button('missionGame',r.kind==='wave'?'Play wave '+(value+1):'Play challenge',id,'go'):
      !done&&locks.length?`<button data-a="lockin" data-id="${locks.join(',')}">Lock in ${locks.length} card${locks.length>1?'s':''}</button>`:
      r.club!==undefined&&!done?`<button data-a="take" data-id="${id}">See its goals</button>`:
      r.kind==='starter'?`<button data-a="goag" data-k="b">Starter agendas</button>`:
      ['pick','mural'].includes(r.kind)?`<button data-a="fest" data-k="bracket" data-t="${r.kind==='pick'?'brt':'mural'}">See the event</button>`:
      r.kind==='vault'||r.kind==='asc'?`<button data-a="go" data-k="${r.kind==='vault'?'tt':'asc'}">Open mode</button>`:'';
    return `<article class="mission-tile${ready?' ready':''}" style="--gem:${GEMS[c.g][1]}">
      <div>${card(c,{sm:1})}</div><div><small>${esc(r.group)} · ${r.adapted?'Revival rules':'Classic goal'}</small>
      <h3>${c.o} ${esc(c.n)}</h3><p>${esc(r.text)}</p>
      ${details?`<p class="mission-hint">${esc(details)}</p>`:''}
      ${['vault','asc'].includes(r.kind)?'':bar(value,goal)}
      <div class="row">${done?'<b class="ok">'+(owned?'Owned':'Claimed')+'</b>':''}${done&&!ready&&!playable?'':action}</div></div></article>`;
  }
  const endOptions=['K2363085','K2362919','K2362937'];
  const allTime=()=>ids.filter(i=>RewardCards[i].group==='All-Time'&&has(i)).length;
  const birdProgress=()=>[['birdTT',21,'Triple Threat points'],['birdUNL',10,'Unlimited points'],['bird4',3,'Clutch Time four-pointers']];
  const birdReady=()=>has('K2361156')&&birdProgress().every(([k,n])=>progress()[k]>=n);
  function extras(){
    if(group==='All-Time'){
      const total=allTime();
      return `<section class="mission-note"><h3>End Game · Option pack</h3><p>Collect all 30 All-Time rewards and choose one non-auctionable player.</p>
        ${bar(total,30)}<div class="row">${book().endChoice?'<b>Selected '+BY[book().endChoice].n+'</b>':total===30?endOptions.map(i=>button('missionBonus',BY[i].n,i,'go')).join(''):''}</div></section>`;
    }
    if(group==='Trophy Case'){
      return `<section class="mission-note"><h3>Invincible Larry Bird</h3>
        <p>Use Trophy Case Larry Bird across games. His four-pointers in Clutch Time are recognised while you play, and you can correct them in the shot review.</p>
        <div class="mission-grid">${birdProgress().map(([k,n,t])=>'<div>'+t+bar(Math.min(n,progress()[k]||0),n)+'</div>').join('')}</div>
        ${RewardReserve(S,'K2362904')?'<b class="ok">Claimed</b>':birdReady()?button('missionBonus','Claim Larry Bird','K2362904','go'):''}</section>`;
    }
    if(group==='Crossover'){
      const cleared=crew.every(i=>book().won[i]);
      return `<section class="mission-note row sp"><div><h3>Crossover finale · ${crew.filter(i=>book().won[i]).length}/2</h3>
        <p>Win the Cole and Harlow challenges, then play both together against the stars. Each win earns 750 XP once. The finale adds 10 tokens and a badge.</p></div>
        ${book().won.duet?'<b class="ok">Finale complete</b>':cleared?button('missionGame','Play finale','duet','go'):''}</section>`;
    }
    if(group==='Season XP')return `<div class="mission-grid">${agendas.map(([id,k,target,n,bonus,cumulative])=>
       `<section class="mission-note"><b>Season ${RewardCards[id].season} · ${BY[id].n} · +${fmt(bonus)} XP</b><p>${cumulative?'Record '+n+' '+k.toUpperCase()+' across games':'Get '+target+' '+k.toUpperCase()+' in '+n+' game'+(n===1?'':'s')} with this reward.</p>${bar(progress()['crew'+id]||0,n)}</section>`).join('')}</div>`;
    return '';
  }
  // The launch picture that belongs to a group of rewards.
  const GP={'Trophy Case':'trophycase','All-Time':'alltime','Takeover':'takeover','Crossover':'crossover','Bracket Busters':'bracketbusters'};
  function render(){
    const a=book(), data=counts(),s=a.season;
    const all=ids.map(i=>status(i,data)),ready=all.filter(x=>x.ready&&x.r.kind!=='tokens').length;
    const rows=all.filter(x=>x.r.kind!=='tokens'&&(group==='All'||group===x.r.group)&&
      (!query||[BY[x.id].n,x.id,x.r.text].join(' ').toLowerCase().includes(query.toLowerCase()))&&
      (filter==='all'||(filter==='claim'?x.ready&&x.r.kind!=='tokens':filter==='ready'?x.ready:!x.done))).sort((a,b)=>Number(b.ready)-Number(a.ready)||Number(a.done)-Number(b.done));
    const last=Math.max(0,Math.ceil(rows.length/pageSize)-1);
    page=Math.min(last,Math.max(0,page));
    const options=(l,v)=>l.map(x=>`<option ${v===x?'selected':''}>${esc(String(x))}</option>`).join('');
    return `<div class="mission-page">
      <div class="mission-banner">${Real.shot(GP[group])?`<img class="mb-a" alt="" src="${Real.shot(GP[group])}">`:""}<div><small>MYTEAM · REWARD ARCHIVE</small><h1>Missions</h1>
      <p>${all.filter(x=>x.owned).length} / ${ids.length} owned · Non-auctionable editions</p>
      <div class="row">${button('missionReady',ready+' ready to claim')}<button data-a="go" data-k="agenda">Agendas</button></div></div>
      <div><label>Active season <select id="mission-season">${options([1,2,3,4,5,6,7,8],s)}</select></label>
      ${bar(a.xp[s]||0,150000)}<p>New XP and season wins go to this season. Switch anytime and keep your progress.</p></div></div>
      <div class="row mission-tools">
        <select aria-label="Reward group" id="mission-group">${options(['All',...groups],group)}</select>
        <select aria-label="Progress" id="mission-filter">${[['all','All cards'],['missing','Not owned'],['ready','Ready'],['claim','Claimable rewards']].map(([v,t])=>`<option value="${v}" ${v===filter?'selected':''}>${t}</option>`).join('')}</select>
        <form id="mission-search" class="row"><input aria-label="Search rewards" placeholder="Player, team or ID" value="${esc(query)}"><button>Search</button></form>
        ${button('missionReset','Reset')}<span>${rows.length} results</span>
      </div>
      <p>Classic goals use documented targets. Revival rules adapt expired events and missing stats for offline play. Opponent lineups are custom.</p>
      ${extras()}
      <div class="mission-grid">${rows.slice(page*pageSize,(page+1)*pageSize).map(tile).join('')||'<p>No matching missions. Try another group or filter.</p>'}</div>
      ${last?`<div class="row">${page?button('missionPage','Previous',page-1):''} Page ${page+1} of ${last+1} ${page<last?button('missionPage','Next',page+1):''}</div>`:''}
    </div>`;
  }
  const open=(g='All',q='',f='all')=>{group=g;query=q;filter=f;page=0;go('missions');};
  SUB.missions='agenda';V.missions=render;
  After.missions=()=>{
    $('#mission-group').onchange=e=>open(e.target.value,'',filter);
    $('#mission-season').onchange=e=>{book().season=+e.target.value;save();go('missions');};
    $('#mission-filter').onchange=e=>open(group,query,e.target.value);
    $('#mission-search').onsubmit=e=>{e.preventDefault();open('All',e.target.querySelector('input').value.trim(),filter);};
  };
  A.missionHome=()=>view==='missions'?go('missions'):open('Crossover');
  A.missionTokens=()=>{tokTab='series';go('tokens');};
  A.missionReset=()=>open();
  A.missionInfo=e=>{
    const id=e.dataset.id,r=RewardCards[id];
    if(r.kind==='tokens')return A.seriesteam({dataset:{i:BY[id].t}});
    if(r.event)return A.fest({dataset:{k:r.event}});
    open(r.group,id);
  };
  A.missionGroup=e=>open(e.dataset.k);
  A.missionPage=e=>{page=+e.dataset.id;go('missions');};
  A.missionReady=()=>open('All','','claim');
  A.missionGame=e=>{
    const id=e.dataset.id;
    if(id==='duet'){
      if(book().won.duet || !crew.every(i=>book().won[i]&&S.tt.includes(i)))return toast('Win both challenges and put Cole and Harlow in your Triple Threat lineup.',1);
    }else if(!RewardCards[id]||!status(id,counts()).playable)return;
    preview(challenge(id));
  };
  A.missionBonus=e=>{
    const id=e.dataset.id;
    const valid=()=>id==='K2362904'?birdReady()&&!RewardReserve(S,id):endOptions.includes(id)&&!book().endChoice&&allTime()===30;
    if(!valid())return;
    CourtUI.review('Claim '+BY[id].n+'?',(id==='K2362904'?'':'This is your only selection. ')+'One earned copy will stay in your collection.',null,'Claim player',()=>{
      if(!valid())return;
      (book().bonus||={})[id]=1;
      if(id!=='K2362904')book().endChoice=id;
      const nw=!has(id);
      add(BY[id],'n');save();go('missions');
      Rw.show([{k:'card',n:1,c:BY[id],nw}],{title:BY[id].n,sub:'Reward copy · Non-auctionable'});
    });
  };
  A.missionClaim=e=>{
    const id=e.dataset.id;
    if(!RewardCards[id])return;
    const t=status(id,counts());
    if(!t.ready)return toast('This reward is not available.',1);
    if(t.r.kind==='tokens')return CourtUI.review('Redeem '+BY[id].n+'?',t.r.text+' This player cannot be auctioned.',null,'Redeem',()=>{
      if(!status(id,counts()).ready)return toast('This reward is not available.',1);
      S.tok-=t.goal;grant(id);
    });
    grant(id);
  };
  // For Collect: takes a reward whose goal is met, without its own show.
  function take(id){if(!status(id,counts()).ready)return false;book().claimed[id]=1;add(BY[id],'n');return true;}
  function grant(id){
    const t=status(id,counts());
    if(t.r.kind==='takeover')progress()[id]=1;
    book().claimed[id]=1;add(BY[id],'n');save();go(view);
    if(t.r.kind==='collect'&&t.r.ids.length>1)return Collect.show([id],t.r.ids);
    Rw.show([{k:'card',n:1,c:BY[id],nw:true}],{title:BY[id].n,sub:t.r.group+' · Added to collection'});
  };
  return {tile:id=>tile(status(id,counts())),all:()=>{const n=counts();return ids.map(i=>status(i,n));},progress,xpOf:s=>book().xp[s]||0,earned:id=>{book().claimed[id]=1;if(RewardCards[id].kind==='takeover')progress()[id]=1;},xp,finish,box,matchPlayer,opponent,challenge,note,link,take,status:id=>status(id,counts())};
})();
