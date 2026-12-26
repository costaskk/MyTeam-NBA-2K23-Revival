"""Compile stable, edition-specific rewards for the desktop, companion and market.
Run from the root with python tools/build_rewards.py, then python web/build_assets.py.
"""
from pathlib import Path
import json
from collections import Counter

root = Path(__file__).resolve().parents[1]
src = (root/'app/cards.js').read_text('utf8')
def table(key):
    return json.JSONDecoder().raw_decode(src.split('window.'+key+'=',1)[1])[0]
sets, cards = table('SETN'), table('CARDS')
teams = json.loads((root/'tools/reward_teams.json').read_text())
names = "76ers,Bucks,Bulls,Cavaliers,Celtics,Clippers,Grizzlies,Hawks,Heat,Hornets,Jazz,Kings,Knicks,Lakers,Magic,Mavericks,Nets,Nuggets,Pacers,Pelicans,Pistons,Raptors,Rockets,Spurs,Suns,Thunder,Timberwolves,Trail Blazers,Warriors,Wizards".split(',')
schools = {
    "T.J. McConnell": "Arizona",
    "Lamond Murray": "California",
    "Ben Gordon": "Connecticut",
    "Mike Dunleavy": "Duke",
    "Corey Brewer": "Florida",
    "Mfiondu Kabengele": "Florida State",
    "Otto Porter": "Georgetown",
    "Anthony Morrow": "Georgia Tech",
    "Ronny Turiaf": "Gonzaga",
    "Brian Cook": "Illinois",
    "Steve Alford": "Indiana",
    "Deonte Burton": "Iowa State",
    "Nick Collison": "Kansas",
    "Trey Lyles": "Kentucky",
    "Gorgui Dieng": "Louisville",
    "Garrett Temple": "LSU",
    "Markus Howard": "Marquette",
    "Larry Kenon": "Memphis",
    "Nik Stauskas": "Michigan",
    "Denzel Valentine": "Michigan State",
    "Theo Pinson": "North Carolina",
    "Pat Garrity": "Notre Dame",
    "E.J. Liddell": "Ohio State",
    "Eduardo Najera": "Oklahoma",
    "Landry Fields": "Stanford",
    "Hakim Warrick": "Syracuse",
    "Admiral Schofield": "Tennessee",
    "D.J. Augustin": "Texas",
    "Danuel House": "Texas A&M",
    "Arron Afflalo": "UCLA",
    "Taj Gibson": "USC",
    "Collin Gillespie": "Villanova",
    "Kyle Guy": "Virginia",
    "Randolph Childress": "Wake Forest",
    "Marquese Chriss": "Washington"
}
divisions = {
    'Patrick Ewing': [0,4,12,16,21], 'Jimmy Butler':[1,2,3,18,20],
    'Gilbert Arenas':[7,8,9,14,29], 'Chris Paul':[6,15,19,22,23],
    'Anthony Davis':[5,11,13,24,28], 'Clyde Drexler':[10,17,25,26,27]
}
east = sum(list(divisions.values())[:3],[])
def team(c):
    return next(i for i,n in enumerate(names) if teams[c['id']].endswith(n))
def ids(s, pred=lambda c:True):
    return [c['id'] for c in cards if c['s']==s and pred(c)]
def squad(prefix,t):
    return next(i for i,s in enumerate(sets) if s.startswith(prefix) and s.endswith('/ '+t))
rewards = {}
def rule(group,kind,goal,text,adapted=False,**data):
    return dict(group=group,kind=kind,goal=goal,text=text,adapted=adapted,**data)
def gather(group,required,text,adapted=False,**data):
    assert required and len(required)==len(set(required))
    return rule(group,'collect',len(required),text,adapted,ids=required,**data)
season_sets = [98,115,131,146,164,173,199,212]
xp = {1:{'Steve Kerr':1800,'Bill Cartwright':7200,'Toni Kukoc':23450,'Horace Grant':63850}}
xp[2]={'Tre Jones':1800,'Bogdan Bogdanovic':7200,'Mychal Thompson':23450}
xp[7]={'Steven Adams':2550,'Austin Carr':6100,'Jerami Grant':13400,'Elvin Hayes':26750,'Marques Johnson':50250,'Victor Oladipo':89850}
xp[8]={'Keith Van Horn':2550,'Tony Allen':6100,'Carlos Boozer':13400,'Walter Davis':26750,'Joe Dumars':50250}
for i,players in [(5,'Josh Hart|Bimbo Coles|Eric Money|Mark West|Gary Trent Jr.|Spencer Haywood'),
                  (6,'Darrick Martin|Louie Dampier|Bob Dandridge|Kai Jones|Rod Strickland|Gus Gerard')]:
    xp[i]=dict(zip(players.split('|'),[2550,6100,13400,26750,50250,100000]))
level40=['Scottie Pippen','Devin Booker','Trae Young','Zach LaVine','Tyler Herro','Hakeem Olajuwon','Zion Williamson','Joel Embiid']
for i,n in enumerate(level40,1):
    xp.setdefault(i,{})[n]=150000
collector=[30,250,350,550,750,950,1250,1800,2000,2200,2400,2600]
holiday={
    'Jaylen Brown':('play',1,'Finish a game.'),
    'Tom Chambers':('tenReb',1,'Grab 10 team rebounds in one game.'),
    'Wendell Carter Jr.':('fiveBlk',1,'Block 5 shots as a team in one game.'),
    'James Harden':('dd',1,'Record a double-double.'),
    'Michael Cooper':('margin',1,'Win by at least 10.'),
    'Deandre Ayton':('fiveReb',2,'Get 5 rebounds with one player in 2 games.'),
    'Jerome Kersey':('twenty',3,'Score 20 with one player in 3 games.'),
    'Mark Aguirre':('fiveFG',4,'Make 5 two-pointers in 4 games.',True),
    'Mike Miller':('seven',5,'Make 7 threes with one player in 5 games.'),
    'Jerry Stackhouse':('fourFG',5,'Make 4 two-pointers in 5 games.',True),
    'John Stockton':('ast',200,'Record 200 assists.'),
    'Bradley Beal':('pts',300,'Score 300 points.'),
    'Jaren Jackson Jr.':('blocks',40,'Block 40 shots.'),
    'Michael Redd':('tp',150,'Make 150 threes.'),
    'Glen Rice':('twoFG',100,'Make 100 two-pointers.',True)
}
def build(c,j):
    s,n,o,id=c['s'],c['n'],c['o'],c['id']
    season=season_sets.index(s)+1 if s in season_sets else {'K2362828':7,'K2362988':8}.get(id)
    if season:
        target=xp[season].get(n)
        if target:
            suffix=' · Level 40' if target==150000 else ''
            return rule('Season XP','xp',target,f'Season {season}{suffix} · Earn {target:,} XP.',season=season)
        if n in ['Monta Ellis','Isiah Thomas','B.J. Armstrong']:
            return rule('Ascension','asc',1,'Find the grand prize on the final Ascension board.')
        if n in ['Malik Sealy','Billy Knight']:
            return rule('Vault','vault',1,'Win Triple Threat and open the Vault while this card is featured.')
        if n in ['Chris Kaman','Jerry Lucas','Jamal Crawford','Bradley Beal']:
            mode='tt' if n in ['Chris Kaman','Jerry Lucas'] else 'ct'
            count,label=(250,'Triple Threat') if mode=='tt' else (100,'Clutch Time')
            return rule('Season wins','seasonWin',count,f'Season {season} · Win {count} {label} games.',season=season,mode=mode)
        if n=='Josh Giddey':return rule('Season XP','join',1,'Season 7 · Activate this season to claim the Level 1 player.',season=7)
        if n=='Fred Jones':return rule('Season wins','win',10,'Win 10 games in any mode.')
        if n in ['Jianlian Yi','Ray Allen','Russell Westbrook','Shawn Kemp']:
            req={'Jianlian Yi':148,'Ray Allen':156,'Russell Westbrook':160,'Shawn Kemp':132}[n]
            event={148:'lunar',156:'orbit',160:'allstar'}.get(req)
            return gather('Events',ids(req),'Collect the players in '+sets[req]+'.',True,**({'event':event} if event else {}))
        if n in ['Bennedict Mathurin','Alex English','Shaun Livingston']:
            mode='limw' if n=='Bennedict Mathurin' else 'unlw'
            return rule('Season wins',mode,10,'Win 10 '+('Limited' if mode=='limw' else 'Unlimited')+' games.',True)
        goal=max(1,(o-75)*2+j)
        return rule('Season wins','seasonWin',goal,f'Season {season} · Win {goal} games.',True,season=season,mode='win')
    if s<30:
        # goal stays as it is on the online service, price is what the app asks for. Known prices of 2022:
        # 30 for the 90s, 20 for Kawhi Leonard and Trae Young, 15 for Zach LaVine, Anthony Davis and Karl-Anthony Towns, 10 for gold shooters.
        cost=2 if o<80 else 5 if o<85 else 10
        price=30 if o>=90 else 20 if o>=88 or n=='Trae Young' else 15 if o>=84 else 10 if o>=75 else 5
        return rule('Series 1','tokens',cost,sets[s].split(' / ')[1]+f' · Redeem for {price} tokens.',o<84,price=price)
    if s==91:return rule('Starter','play',j+1,f'Pick at team creation or finish {j+1} games.',True)
    if s==61:
        if o<80:return rule('Domination','domTeam',1,'Defeat the '+teams[id]+' in current Domination.',True,team=team(c))
        goal={82:(j-34)*9,91:66,92:99,93:135,94:180,95:225,97:270}[o]
        return rule('Domination','stars',goal,f'Earn {goal} Domination stars.',True)
    if s==113:
        goal=collector[j]
        return rule('Collector','count',goal,f'Own {goal:,} distinct player cards.',j in (4,5,6,10,11))
    if s==95:
        if o==96:
            req=ids(squad("'23 NBA: Series 1",teams[id]))
            return gather('Trophy Case',req,'Complete Series 1 for the '+teams[id]+' and beat them in Domination.',True,team=team(c))
        if n in divisions:
            return gather('Trophy Case',ids(s,lambda x:x['o']==96 and team(x) in divisions[n]),'Collect all five division Trophy Case players.')
        members={'Julius Erving':list(divisions)[:3],'Tim Duncan':list(divisions)[3:],'Larry Bird':['Julius Erving','Tim Duncan']}[n]
        return gather('Trophy Case',ids(s,lambda x:x['n'] in members),'Collect '+' · '.join(members)+'.')
    if s==165:
        return gather('Team collections',ids(squad("'23 NBA: Series 2",teams[id])),'Complete Series 2 for the '+teams[id]+'.')
    if s in [109,130,142]:
        req={109:97,130:126,142:141}[s]
        return gather('Happy Holidays' if s==142 else 'Team collections',ids(req),'Collect all 15 holiday players.' if s==142 else 'Complete '+sets[req]+'.',s==109,**({'event':'xmas'} if s==142 else {}))
    if s==141:return rule('Happy Holidays',*holiday[n],event='xmas')
    if s==157:
        if o==94:return rule('Galactic','wave',5,teams[id]+' · Win all 5 Triple Threat waves.',True,team=team(c),pool=squad('All-Time',teams[id]))
        if o==96:return gather('Galactic',ids(s,lambda x:x['n']==n and x['o']==94),'Collect the '+teams[id]+' captain and win a Superstar rematch.',True,team=team(c),pool=squad('All-Time',teams[id]),rematch=True)
        if o==97:
            e=n=='Kyrie Irving'
            return gather('Galactic',ids(s,lambda x:x['o']==94 and (team(x) in east)==e),'Collect the 15 '+('Eastern' if e else 'Western')+' captains.')
        return gather('Galactic',ids(s,lambda x:x['o']==97),'Collect Kyrie Irving and Andrew Wiggins from Galactic Conquerors.')
    if s==209:return rule('All-Time','wave',5,teams[id]+' · Win 5 All-Time Triple Threat challenges.',True,team=team(c),pool=squad('All-Time',teams[id]))
    if s==96:
        if n=='Pete Maravich':return gather('Bracket Busters',ids(s,lambda x:x['n'] in schools),'Collect all 35 Bracket Busters challenge rewards.',event='bracket')
        if n in schools:return rule('Bracket Busters','bracket',1,schools[n]+' · Defeat the featured player on All-Star in 5-minute quarters.',True,event='bracket')
        return rule('Bracket Busters','evw',j+1,f'Win {j+1} event games.',True,event='bracket')
    if s==123:return rule('Crossover','cross',1,f'Beat {n} in Triple Threat · Semi-Pro · First to 21.',j>=2)
    if s==122:
        checks={'Joel Embiid':{'pts':59,'ast':8,'reb':11,'blk':7,'stl':1,'tp':1},
                'Donovan Mitchell':{'pts':71,'reb':8,'blk':1,'tp':7,'ast':11},
                'Keldon Johnson':{'pts':25,'ast':8,'stl':1,'blk':1,'tp':5},
                'Jalen Duren':{'pts':23,'ast':1,'reb':15,'blk':2,'stl':2}}
        stats=checks.get(n,{'pts':o-60,'ast' if c['p']<2 else 'reb':8})
        return rule('Moments','moments',len(stats),('Series 1' if n=='Keldon Johnson' else 'Any edition')+' · Hit each target in one game. Separate games count.',n!='Joel Embiid',stats=stats,series=n=='Keldon Johnson')
    if 'Takeover' in sets[s]:
        event={148:'lunar',156:'orbit',160:'allstar'}.get(s) or ('night' if n=='Dennis Rodman' else None)
        # Out of Orbit asked for these wins in January 2023. Its online targets are used here.
        task={'Baron Davis':('tt',15,'Win 15 Triple Threat games during Out of Orbit.'),'Paul Pierce':('ct',15,'Win 15 Clutch Time games during Out of Orbit.'),
              'Toni Kukoc':('unlw',8,'Win 8 Unlimited games during Out of Orbit.'),'Willis Reed':('streak',10,'Win 10 games in a row during Out of Orbit.')}.get(n) if s==156 else None
        extra={'event':event} if event else {}
        if task:return rule('Takeover','takeover',1,task[2],False,task=task[:2],**extra)
        return rule('Takeover','takeover',1,'Beat this captain in Triple Threat on All-Star or pick them in Limited.',True,**extra)
    if s in (92,94,208):
        return rule('Events','evw',j+1,f'Win {j+1} event games.',True)
    assert 'Reward' not in sets[s], (id,sets[s])
seen=Counter()
for c in cards:
    s=c['s']
    r=build(c,seen[s])
    seen[s]+=1
    if r: rewards[c['id']]=r
# ---------- v1.10.0: the players that came with a finished set ----------
# In NBA 2K23 the best one or two cards of these sets were never in packs. Locking in all the others paid them out.
# Named in guides and videos of the time: Season 1 volumes and Select, World Showcase, S2 Select 2, Lunar New Year, Hero, New Edition.
# The other sets follow the same pattern: one or two cards one step above everything else in the set.
# They are written to a migration of their own, so the two files from December 2022 below stay as they were applied.
base=dict(rewards)
FINISH={93:93,101:91,102:93,103:91,114:91,118:93,119:95,124:93,125:95,127:93,133:94,134:95,138:94,139:95,143:94,149:94,150:96,154:96,155:97,159:97}
def named(s,n):
    return next(c['id'] for c in cards if c['s']==s and c['n']==n)
def finish(s,required,prizes,text,adapted=False):
    for id in prizes:
        assert id not in required
        later[id]=gather('Collection rewards',required,text,adapted)
later={}
for s,top in FINISH.items():
    prizes=ids(s,lambda c:c['o']==top); short=sets[s].split(' / ')[1]
    assert 1<=len(prizes)<=2,(sets[s],prizes)
    finish(s,[i for i in ids(s) if i not in prizes],prizes,f'Lock in the other {len(ids(s))-len(prizes)} cards of {short}.')
# All-Star Saturday paid one of four contest winners of your choice. All four can be earned here, or the set could never be finished.
prizes=ids(163,lambda c:c['o']==97); assert len(prizes)==4
finish(163,[i for i in ids(163) if i not in prizes],prizes,'Lock in the other 10 cards of All-Star Saturday. In 2023 you chose one of the four winners, here all four are yours.',True)
# Hero came out twice a week: three cards on Fridays (Manute Bol), two on Tuesdays (Chet Holmgren). The split follows the order of the cards.
hero=[i for i in ids(175) if i not in (named(175,'Manute Bol'),named(175,'Chet Holmgren'))]; assert len(hero)==25
friday=[i for k,i in enumerate(hero) if k%5<3]; tuesday=[i for i in hero if i not in friday]
finish(175,friday,[named(175,'Manute Bol')],'Lock in the 15 Friday Heroes.',True)
finish(175,tuesday,[named(175,'Chet Holmgren')],'Lock in the 10 Tuesday Heroes.',True)
# New Edition came in five drops of four. Which cards each of its four rewards asked for is not known, so each takes one tier.
edition=ids(167); assert len(edition)==20
for n,o,t in [('Terry Dischinger',99,'Dark Matters'),('Dikembe Mutombo',98,'Galaxy Opals'),('Jerry West',96,'Pink Diamonds'),('Eddie Jones',94,'Diamonds')]:
    need=ids(167,lambda c:c['o']==o); assert len(need)==5
    finish(167,need,[named(164,n)],f'Lock in the five {t} of New Edition.',True)
# A reward never waits for another reward of the same set.
assert not any(i in later for r in later.values() for i in r['ids'])
# NBA 2K23 gave these four from the Vault, each in its own season, never for a number of wins.
for n,s in [('Danny Ferry',164),('Mike Bantom',164),('Gilbert Arenas',173),('Sean Elliott',199)]:
    later[named(s,n)]=rule('Vault','vault',1,'Win Triple Threat or Unlimited and open the Vault while this card is one of its prizes.')
rewards={**rewards,**later}
for id,r in rewards.items():
    if r['kind']=='vault': rewards[id]={**r,'text':'Win Triple Threat or Unlimited and open the Vault while this card is one of its prizes.'}
# The Takeover captains of the weekly agenda and the franchise their goals ask for, by the jersey on the card.
CLUB=dict(zip('Lamar Odom|Donovan Mitchell|Anthony Edwards|Elgin Baylor|Bill Russell|Deron Williams|Andre Iguodala|Shawn Kemp|Tony Parker|Alex English|Andrew Wiggins|Jason Kidd|Kenyon Martin|Chuck Person|Nate Archibald|Eddie Jones|Elvin Hayes|Danny Manning|Kevin Johnson|Kiki Vandeweghe|OG Anunoby|Al Horford|Corey Maggette|Allan Houston|Shareef Abdur-Rahim|Brook Lopez|Rafer Alston|Rex Chapman|Dwyane Wade|DeMarcus Cousins|Tom Gugliotta|Gerald Wallace|Derrick Coleman|Bob Pettit|Rick Barry'.split('|'),
    [5,10,26,13,4,16,28,25,23,17,28,24,22,18,11,8,22,5,24,27,21,4,5,12,6,1,22,24,8,11,26,9,16,7,28]))
byid={c['id']:c for c in cards}
weekly=[i for i,r in rewards.items() if r['kind']=='takeover' and 'event' not in r]
assert len(weekly)==len(CLUB)==35
for i in weekly:
    rewards[i]={**rewards[i],'club':CLUB[byid[i]['n']],'text':'Finish this captain’s Takeover Agenda, or find them in the Vault, at the end of a Clutch Time run or in the Limited Option Pack.'}
# Bracket Busters as it was: fifteen Takeover agendas with a choice of two players, and a mural of fifteen pieces for Glen Rice.
for i,r in rewards.items():
    if r['group']=='Bracket Busters' and r['kind']=='evw':
        rewards[i]={**r,'kind':'pick','goal':1,'adapted':False,'text':'Finish the Takeover agenda of this pair and choose one of the two.'}
rice=named(164,'Glen Rice')
rewards[rice]=rule('Bracket Busters','mural',1,'Put fifteen pieces into the Bracket Busters mural, one a day.',event='bracket')
kareem=named(164,'Kareem Abdul-Jabbar')
rewards[kareem]=gather('Collection rewards',ids(169),'Lock in all 13 Bracket Busters inserts.')
# The starters come one after the other, each for fully evolving the ones before. Shaquille O'Neal is a legend of the Starter agendas.
START=[named(91,n) for n in ('Ja Morant','Jimmy Butler','Joel Embiid')]+['K2361087','K2361110','K2361108']
for i in START:
    rewards[i]=rule('Starter','starter',1,'Choose this player when you start, or fully evolve your starters.' if i!='K2361108' else 'Finish the Starter agenda of this pack.',i in ('K2361087','K2361110','K2361108'))
later13={i:rewards[i] for i in [i for i,r in rewards.items() if r['kind'] in ('pick','mural','starter')]+[kareem]}
assert len([r for r in rewards.values() if r['kind']=='pick'])==30
# The thirty team players of the Trophy Case came for its fifteen trophies, not for a finished Series 1. Written to a migration of its own.
later14={}
for i,r in rewards.items():
    if r['group']=='Trophy Case' and byid[i]['o']==96:
        later14[i]=rule('Trophy Case','tc%d'%r['team'],15,'Fill the Trophy Case of the '+teams[i]+' with all 15 trophies.',team=r['team'])
assert len(later14)==30
rewards={**rewards,**later14}
# Shawn Kemp came for the four groups of Beyond Level 40, not for a finished set. The three event rewards of Season 4 also asked for five Event Cards, which only the app counts.
kemp=next(i for i in rewards if byid[i]['n']=='Shawn Kemp' and rewards[i]['group']=='Events')
later15={kemp:rule('Season XP','beyond',4,'Season 3 · Reach level 40, then finish the four groups of Beyond Level 40.',season=3)}
# Level 1 of Seasons 6 and 8 and level 35 of Season 8. Their card numbers stand among the rewards of the season, not among the packs whose name they carry.
for i,n,r in [('K2362504',"Shaquille O'Neal",rule('Season XP','join',1,'Season 6 · Activate this season to claim the Level 1 player.',season=6)),
    ('K2363005','Stephen Curry',rule('Season XP','join',1,'Season 8 · Activate this season to claim the Level 1 player.',season=8)),
    ('K2362999','Ben Wallace',rule('Season XP','xp',89850,'Season 8 · Earn 89,850 XP.',season=8))]:
    assert byid[i]['n']==n; later15[i]=r
before15=dict(rewards)   # the list of the files that are already out there
rewards={**rewards,**later15}
for i in [i for i,r in rewards.items() if r['group']=='Events' and r['kind']=='collect']:
    assert len(rewards[i]['ids'])==10
    rewards[i]={**rewards[i],'adapted':False,'text':'Lock in the ten Takeover players of '+{'lunar':'the Lunar New Year','orbit':'Out of Orbit','allstar':'the All-Star Showcase'}[rewards[i]['event']]+' and earn the five Event Cards.'}
assert len([r for r in rewards.values() if r['kind']=='bracket'])==35
assert sum(r['kind']=='xp' and r['goal']==150000 for r in rewards.values())==8
assert all(r['goal']>0 for r in rewards.values())
print(len(rewards),Counter(r['group'] for r in rewards.values()))
helpers="""
window.RewardReserve=(save,id)=>Number(save?.archive?.bonus?.[id]===1);
window.RewardLocked=(save,id)=>!!RewardCards[id] || (RewardReserve(save,id)>0 && !(save.own?.[id]>1));
window.TradableQueue=save=>{
  const counts={};
  return (Array.isArray(save.auctionQueue)?save.auctionQueue:[]).filter(id=>{
    counts[id]=(counts[id]||0)+1;
    return !RewardCards[id] && counts[id]<=Number(save.own?.[id]||0)-RewardReserve(save,id);
  });
};
"""
(root/'app/reward-cards.js').write_text('// Generated by tools/build_rewards.py\nwindow.RewardCards={\n'+',\n'.join(json.dumps(k)+':'+json.dumps(r,ensure_ascii=False,separators=(',',':')) for k,r in rewards.items())+'\n};\n'+helpers,encoding='utf8',newline='\n')
def block(L):
    listed=',\n'.join("    '"+k+"'" for k in sorted(L))
    return f"""-- Generated by tools/build_rewards.py. Existing auctions can still settle.
create or replace function public.reject_reward_listing() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.card_id = any(array[
{listed}
  ]::text[]) then
    raise exception 'Reward cards cannot be auctioned';
  end if;
  -- The listing RPC deducts the copy in the same transaction before insert.
  -- Keep the earned copy of otherwise tradable editions.
  if new.card_id in ('K2362904','K2363085','K2362919','K2362937') and exists (
    select 1 from public.player_profiles p
    where p.user_id=new.seller_id and
      (p.save->'archive'->'bonus'->>new.card_id)='1'
      and coalesce((p.save->'own'->>new.card_id)::integer,0)<1
  ) then raise exception 'Keep your earned reward copy'; end if;
  return new;
end;
$$;
revoke all on function public.reject_reward_listing() from public, anon, authenticated;
drop trigger if exists block_reward_listing on public.market_listings;
create trigger block_reward_listing before insert or update of card_id
on public.market_listings for each row execute function public.reject_reward_listing();
"""
(root/'supabase/migrations/20261222_reward_cards.sql').write_text(block(base),encoding='utf8',newline='\n')

# Preserve the original RPC's authentication, revision and import checks.
migrations=root/'supabase/migrations'
rpc=(migrations/'20261219_profiles_auction.sql').read_text('utf8')
rpc=rpc[rpc.index('create or replace function public.save_player_progress('):].split('$$;',1)[0]+'$$;'
rpc=rpc.replace('public.save_player_progress','mtr_private.save_player_progress')
rpc=rpc[:rpc.index('    -- Keep wallet')]+'    v_save := mtr_private.credit_archive(v_profile.save,p_save);\n'+rpc[rpc.index('  end if;\n  update public.player_profiles'):]
def rows_of(rules):
    rows=[]
    for id,r in rules.items():
        data={k:v for k,v in r.items() if k not in ('adapted','text','pool','series','price','event','task','club')}
        value=json.dumps(data,separators=(',',':')).replace("'","''")
        rows.append("('%s','%s')"%(id,value))
    return ',\n'.join(rows)
template=(root/'tools/archive_claims.sql.in').read_text('utf8')
(migrations/'20261222_reward_claims.sql').write_text(template.replace('__ROWS__',rows_of(base)).replace('__SAVE__',rpc),encoding='utf8',newline='\n')
(migrations/'20261224_collection_rewards.sql').write_text(f"""-- v1.10.0: the players that came with a finished set are reward cards now. Run after 20261223_v14_profile.sql.
-- Generated by tools/build_rewards.py. A copy somebody owns already stays theirs. Without this file the app works all the same:
-- the online profile then takes these players as ordinary cards.
insert into mtr_private.archive_rules(card_id,rule) values
{rows_of(later)}
on conflict(card_id) do update set rule=excluded.rule;

"""+block(before15)+"""
do $check$
declare
  id text := '%s';
  need jsonb := (select rule->'ids' from mtr_private.archive_rules where card_id='%s');
  a jsonb := '{"mt":0,"own":{},"started":true}';
  b jsonb;
begin
  b := jsonb_build_object('own',(select jsonb_object_agg(x,1) from jsonb_array_elements_text(need) as t(x))||jsonb_build_object(id,1),
    'archive',jsonb_build_object('claimed',jsonb_build_object(id,1)));
  if (mtr_private.credit_archive(a,b)->'own') is distinct from jsonb_build_object(id,1) then raise exception 'collection reward validation failed'; end if;
  if (mtr_private.credit_archive(a,b#-array['own',need->>0])->'own') is distinct from '{}'::jsonb then raise exception 'an unfinished set must not pay'; end if;
end $check$;
""" % (named(127,'Fernando Martin'),named(127,'Fernando Martin')),encoding='utf8',newline='\n')
(migrations/'20261226_events_starters.sql').write_text(f"""-- v1.13.0: Bracket Busters as it was (Takeover agendas, mural, inserts) and the Starter agendas. Run after 20261224_collection_rewards.sql.
-- Generated by tools/build_rewards.py. Without this file the app works all the same: the online profile then asks these
-- players for the goals of the earlier versions before it shows them.
insert into mtr_private.archive_rules(card_id,rule) values
{rows_of(later13)}
on conflict(card_id) do update set rule=excluded.rule;

do $check$
declare
  a jsonb := '{{"mt":0,"own":{{}},"started":true}}';
  b jsonb := '{{"own":{{"K2361087":1}},"n":{{"starter":1}},"archive":{{"claimed":{{"K2361087":1}}}}}}';
begin
  if (mtr_private.credit_archive(a,b)->'own') is distinct from '{{"K2361087":1}}'::jsonb then raise exception 'starter validation failed'; end if;
  if (mtr_private.credit_archive(a,b-'n')->'own') is distinct from '{{}}'::jsonb then raise exception 'a starter needs its agenda'; end if;
end $check$;
""",encoding='utf8',newline='\n')
(migrations/'20261227_trophy_case.sql').write_text(f"""-- v1.14.0: the thirty team players of the Trophy Case are paid for fifteen trophies. Run after 20261226_events_starters.sql.
-- Generated by tools/build_rewards.py. Without this file the app works all the same.
insert into mtr_private.archive_rules(card_id,rule) values
{rows_of(later14)}
on conflict(card_id) do update set rule=excluded.rule;
""",encoding='utf8',newline='\n')
(migrations/'20261228_beyond.sql').write_text(f"""-- v1.15.0: Shawn Kemp is the reward of Beyond Level 40, and three level rewards of Seasons 6 and 8 follow their season. Run after 20261227_trophy_case.sql.
-- Generated by tools/build_rewards.py. Without this file the app works all the same.
insert into mtr_private.archive_rules(card_id,rule) values
{rows_of(later15)}
on conflict(card_id) do update set rule=excluded.rule;

"""+block(rewards)+"""
do $check$
declare
  a jsonb := '{"mt":0,"own":{},"started":true}';
  b jsonb := '{"own":{"K2361851":1},"n":{"beyond":4},"archive":{"claimed":{"K2361851":1}}}';
begin
  if (mtr_private.credit_archive(a,b)->'own') is distinct from '{"K2361851":1}'::jsonb then raise exception 'Beyond Level 40 validation failed'; end if;
  if (mtr_private.credit_archive(a,jsonb_set(b,'{n,beyond}','3'))->'own') is distinct from '{}'::jsonb then raise exception 'three groups must not pay'; end if;
end $check$;
""",encoding='utf8',newline='\n')
