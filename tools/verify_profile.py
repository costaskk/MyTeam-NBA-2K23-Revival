"""Runs every migration on a throwaway local Postgres and checks the online profile rules.
Needs PostgreSQL 16 server binaries. Never connects anywhere else. Run: python3 tools/verify_profile.py"""
import json, os, shutil, subprocess, sys, tempfile
from pathlib import Path
root = Path(__file__).resolve().parents[1]
BIN = Path(os.environ.get('PGBIN', '/usr/lib/postgresql/16/bin'))
ORDER = '''profiles_auction private_rpc auction_bidding auction_settlement_permissions auction_tie_break auction_public_columns
auction_unlimited_bids auction_limits_and_private_policy auction_buyout_escrow auction_claim_queue auction_starting_bid_cap
auction_live_bid_refunds auction_legacy_rpc_compat'''.split()
FILES = ['20261219_%s.sql' % n for n in ORDER] + ['20261222_reward_cards.sql', '20261222_reward_claims.sql', '20261223_v14_profile.sql', '20261223_versus.sql', '20261224_collection_rewards.sql', '20261226_events_starters.sql', '20261227_trophy_case.sql', '20261228_beyond.sql']
missing = {p.name for p in (root / 'supabase/migrations').glob('*.sql')} ^ set(FILES)
assert not missing, missing
tmp = Path(tempfile.mkdtemp(prefix='mtpg')); port = '54399'
user = [] if os.getuid() else ['runuser', '-u', 'postgres', '--']
if user: shutil.chown(tmp, 'postgres')
os.chmod(tmp, 0o755)
def run(*a, **k): return subprocess.run([*user, *map(str, a)], check=True, capture_output=True, text=True, cwd='/', **k).stdout
def sql(q, quiet=False):
    r = subprocess.run([*user, str(BIN / 'psql'), '-h', str(tmp), '-p', port, '-U', 'postgres', '-X', '-At', '-v', 'ON_ERROR_STOP=1', '-c', q] if len(q) < 90000 else
        [*user, str(BIN / 'psql'), '-h', str(tmp), '-p', port, '-U', 'postgres', '-X', '-At', '-v', 'ON_ERROR_STOP=1'], input=None if len(q) < 90000 else q, capture_output=True, text=True, cwd='/')
    if r.returncode and not quiet: raise SystemExit(r.stderr[-1500:])
    return r.stdout.strip() if not r.returncode else 'ERROR ' + r.stderr.strip()
fails = 0
def ok(n, c, x=''):
    global fails; fails += not c; print('ok  ' if c else 'FAIL', n, x)
try:
    run(BIN / 'initdb', '-D', tmp / 'd', '-U', 'postgres', '-A', 'trust')
    run(BIN / 'pg_ctl', '-D', tmp / 'd', '-w', '-l', tmp / 'log', '-o', f'-p {port} -k {tmp} -h ""', 'start')
    sql('''create role anon; create role authenticated; create role supabase_auth_admin; create schema auth;
create table auth.users(id uuid primary key, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
grant usage on schema auth to public;''')
    for f in FILES: sql((root / 'supabase/migrations' / f).read_text(encoding='utf8') + '\n--' + ' ' * 90000)
    sql((root / 'supabase/migrations' / FILES[-1]).read_text(encoding='utf8') + '\n--' + ' ' * 90000)   # safe to run twice
    ok('migrations run', True, f'{len(FILES)} files')
    A, B = '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b'
    for u, h in ((A, 'player_a'), (B, 'player_b')): sql(f"""insert into auth.users values('{u}','{{"handle":"{h}"}}')""")
    if '--serve' in sys.argv:   # for tools/cloud_rig.js: one JSON line {"u": user, "q": query} in, one JSON line out
        C = '00000000-0000-0000-0000-00000000000c'; sql(f"""insert into auth.users values('{C}','{{"handle":"player_c"}}')""")
        print('ready', flush=True)
        for line in sys.stdin:
            m = json.loads(line); print(json.dumps(sql(f"set test.uid='{m['u']}'; set role authenticated; {m['q']}\n--" + ' ' * 90000, True)), flush=True)
        raise SystemExit(0)
    def rpc(u, call, quiet=False):
        o = sql(f"set test.uid='{u}'; set role authenticated; select {call};", quiet); return o if o.startswith('ERROR') else json.loads(o.splitlines()[-1])
    q = lambda o: "'" + json.dumps(o).replace("'", "''") + "'::jsonb"
    push = lambda u, s, rev, quiet=False, imp='false': rpc(u, f'public.save_player_progress({q(s)},{rev},{imp})', quiet)
    val = [x.split('|') for x in sql('select card_id,quick_sell_mt from public.market_card_values where card_id not in (select card_id from mtr_private.archive_rules) order by card_id limit 40').splitlines()]
    c1, c2, c3 = (v[0] for v in val[:3]); reward = 'K2361312'
    base = {'mt': 5000, 'own': {c1: 1}, 'started': True, 'team': {'n': 'Night Shift', 'a': 'NSH'}}
    d = push(A, base, 0, imp='true'); ok('first upload', d['save']['own'] == {c1: 1} and d['revision'] == 1)
    s = {**base, 'mt': 3500, 'own': {c1: 1, c2: 1, c3: 2}, 'econ': {'id': 'sync-0001', 'mt': -1500, 'own': {c2: 1, c3: 2}}}
    d = push(A, s, 1); ok('a pack is kept', d['save']['mt'] == 3500 and d['save']['own'] == {c1: 1, c2: 1, c3: 2} and 'econ' not in d['save'] and d['save']['econId'] == 'sync-0001' and d['save']['team']['a'] == 'NSH')
    d = push(A, s, 2); ok('the same sync counts once', d['save']['mt'] == 3500 and d['save']['own'][c3] == 2)
    d = push(A, {**base, 'mt': 999999, 'own': {c1: 50}}, 3); ok('an older app changes nothing', d['save']['mt'] == 3500 and d['save']['own'][c1] == 1)
    ok('a stale revision is refused', 'save_conflict' in push(A, s, 1, True))
    d = push(A, {**s, 'econ': {'id': 'sync-0002', 'mt': 0, 'own': {reward: 1, 'K1': 5, c2: -1}}}, 4); ok('reward and unknown cards need their proof', reward not in d['save']['own'] and 'K1' not in d['save']['own'] and c2 not in d['save']['own'])
    dom = {str(t): 1 for t in (0, 4, 12, 16)}
    claim = lambda i, dm, own: {**s, 'dom': dm, 'own': {**own, reward: 1}, 'archive': {'claimed': {reward: 1}}, 'econ': {'id': i, 'mt': 0, 'own': {reward: 1}}}
    d = push(A, claim('sync-0003', dom, d['save']['own']), 5); ok('four of five teams: no division player', reward not in d['save']['own'])
    d = push(A, claim('sync-0004', {**dom, '21': 2}, d['save']['own']), 6); ok('the whole division: its player', d['save']['own'].get(reward) == 1 and d['save']['archive']['claimed'].get(reward) == 1)
    tc = sql("select card_id from mtr_private.archive_rules where rule->>'kind'='tc6'"); full = lambda k, i, rev: push(A, {**s, 'n': {'tc6': k}, 'own': {**d['save']['own'], tc: 1}, 'archive': {'claimed': {tc: 1}}, 'econ': {'id': i, 'mt': 0, 'own': {tc: 1}}}, rev)
    d = full(14, 'sync-0004b', 7); ok('fourteen trophies: no player', tc not in d['save']['own'])
    d = full(15, 'sync-0004c', 8); ok('a full Trophy Case: its player', d['save']['own'].get(tc) == 1)
    d = push(A, {**s, 'econ': {'id': 'sync-0005', 'mt': 90000000, 'own': {v[0]: 60 for v in val}}}, 9); o = d['save']; ok('one day has a limit', o['mt'] == 3500 + 2500000 and sum(o['own'].values()) < 1520, f"{o['mt']} MT, {sum(o['own'].values())} cards")
    d = push(A, {**s, 'econ': {'id': 'sync-0006', 'mt': -100, 'own': {c1: -1}}}, 10); ok('spending still works at the limit', d['save']['mt'] == o['mt'] - 100 and d['save']['own'][c1] == o['own'][c1] - 1)
    n = d['save']['own'][c1]; e = rpc(A, f"public.quick_sell_card('{c1}',11)"); ok('quick sell', e['save']['own'][c1] == n - 1)
    ok('a broken change list is refused', 'invalid_econ' in push(A, {**s, 'econ': {'id': "x'", 'mt': 1}}, 12, True))
    ok('no direct writes', 'permission denied' in sql(f"set test.uid='{A}'; set role authenticated; update public.player_profiles set save='{{}}'", True) and 'permission denied' in sql(f"set role authenticated; select mtr_private.apply_econ('{A}','{{}}','{{}}')", True) and 'permission denied' in sql("set role authenticated; select * from mtr_private.progress_meter", True))
    push(B, {'mt': 100000, 'own': {}, 'started': True}, 0, imp='true')
    l = rpc(A, f"public.create_market_auction('{c1}',500,1000,4,12)"); r = rpc(B, f"public.buy_market_auction('{l['listing']['id']}')"); a = rpc(B, f"public.accept_market_result('{l['listing']['id']}')"); ok('an auction from one player to another', a['save']['own'] == {c1: 1} and r['save']['mt'] == 99000)
    # ---------- Head to Head ----------
    ids = [v[0] for v in val[5:18]]; C, D = B[:-1] + 'c', B[:-1] + 'd'
    for u, h in ((C, 'player_c'), (D, 'player_d')): sql(f"""insert into auth.users values('{u}','{{"handle":"{h}"}}')""")
    for u in (A, B, C, D): sql(f"""update public.player_profiles set save=coalesce(save,'{{}}'::jsonb)||{q({'own': {i: 1 for i in ids}})} where user_id='{u}'""")
    team = lambda **k: {'cards': ids, 'name': 'Night <b>Owls', 'city': 'Athens', 'abbr': 'owl!', 'seat': 13, **k}
    join = lambda u, code='null', tz=0, t=None, quiet=False: rpc(u, f"public.versus_join({q(t or team())},{code},{tz})", quiet)
    poll = lambda u: rpc(u, 'public.versus_poll()')
    act = lambda u, a, m=None, d=None, quiet=False: rpc(u, f"public.versus_act('{a}',{'null' if not m else chr(39) + m + chr(39)},{q(d) if d else 'null'})", quiet)
    ok('vs: a card the player does not own', 'versus_card_not_owned' in join(A, t=team(cards=ids[:4] + ['K999999999']), quiet=True))
    ok('vs: the same card twice', 'versus_team_invalid' in join(A, t=team(cards=ids[:4] + ids[:1]), quiet=True))
    r = join(A); ok('vs: waits', 'queue' in r and 'match' not in r and r['record']['rating'] == 1000)
    r = join(B, tz=600); ok('vs: far away waits first', 'queue' in r and r['waiting'] == 1)
    r = join(C, tz=60); m = r['match']['id']; ok('vs: a neighbour is paired, names are cleaned', r['match']['foe']['handle'] == 'player_a' and not r['match']['host'] and r['match']['foe']['team']['name'] == 'Night bOwls' and r['match']['foe']['team']['abbr'] == 'OWL')
    ok('vs: nobody else sees the match', 'match' not in poll(B) and 'versus_no_match' in act(B, 'ready', m, quiet=True))
    act(A, 'ready', m); ok('vs: one is ready', poll(C)['match']['ok'] == [False, True]); r = act(C, 'ready', m); ok('vs: both are ready', r['match']['state'] == 'setup')
    act(A, 'written', m, {'print': 'ab12ab12'}); r = act(C, 'written', m, {'print': 'ab12ab12'}); ok('vs: the same rosters', r['match']['print'] == ['ab12ab12'] * 2)
    good = 'https://s.team/remoteplay/connect/1234567890'
    for bad in ('https://evil.example/remoteplay/x', 'https://s.team/q/1/99?x=remoteplay', 'https://s.team.evil.com/remoteplay/1', 'javascript:alert(1)', 'https://s.team@evil.com/remoteplay/1', good + '" onclick="x', good + '\n'):
        ok('vs: link refused ' + bad[:34].strip(), 'versus_link_invalid' in act(A, 'invite', m, {'url': bad}, True))
    ok('vs: only the host invites', 'versus_not_now' in act(C, 'invite', m, {'url': good}, True)); act(A, 'invite', m, {'url': good}); ok('vs: the guest gets the link', poll(C)['match']['invite'] == good)
    act(A, 'playing', m); ok('vs: only the host reports', 'versus_not_now' in act(C, 'score', m, {'me': 99, 'foe': 1}, True)); ok('vs: no tie', 'versus_invalid' in act(A, 'score', m, {'me': 80, 'foe': 80}, True))
    r = act(A, 'score', m, {'me': 88, 'foe': 80, 'box': [[], []]}); ok('vs: score waits for the other player', r['match']['state'] == 'review' and r['record']['w'] == 0 and 'versus_not_now' in act(A, 'confirm', m, quiet=True))
    r = act(C, 'confirm', m); ok('vs: confirmed', r['match']['state'] == 'done' and r['match']['pts'] == [80, 88] and r['record']['l'] == 1 and r['record']['rating'] == 984 and poll(A)['record']['rating'] == 1016)
    ok('vs: counted once', 'versus_not_now' in act(C, 'confirm', m, quiet=True)); act(A, 'close', m); ok('vs: closed', 'match' not in poll(A) and 'match' in poll(C))
    ok('vs: the table', [(x['handle'], x['me']) for x in rpc(A, 'public.versus_board()')] == [('player_a', True), ('player_c', False)])
    act(B, 'unqueue'); code = join(A, "'new'")['queue']['code']; r = join(D); ok('vs: a room with a code is private', 'match' not in r and r['waiting'] == 0); act(D, 'unqueue')
    ok('vs: a wrong code', 'versus_code_unknown' in join(B, "'QQQQQQ'", quiet=True)); r = join(B, f"'{code.lower()}'", 700); m = r['match']['id']; ok('vs: friends meet by code', r['match']['friendly'] and r['match']['foe']['handle'] == 'player_a')
    act(A, 'ready', m); act(B, 'ready', m); act(A, 'written', m, {'print': 'ab12ab12'}); r = act(A, 'swap', m); ok('vs: the other PC hosts', not r['match']['host'] and r['match']['print'] == [None, None] and poll(B)['match']['host'])
    act(B, 'playing', m); act(B, 'score', m, {'me': 70, 'foe': 71}); r = act(A, 'confirm', m); ok('vs: friends do not change the rating', r['match']['state'] == 'done' and r['match']['delta'] == 0 and r['record']['w'] == 1)
    join(A); r = join(B); m = r['match']['id']; r = act(B, 'leave', m); ok('vs: leaving', 'match' not in r and poll(A)['match']['why'] == 'guest_left'); join(A); ok('vs: not paired again at once', 'match' not in join(B))
    join(C); r = poll(C); m = (r.get('match') or poll(A)['match'])['id']; sql("update mtr_private.versus_matches set changed_at=now()-interval '3 minutes' where state='found'"); ok('vs: no answer ends it', poll(C)['match']['why'] == 'no_answer')
    sql("delete from mtr_private.versus_queue; update mtr_private.versus_matches set changed_at=now()-interval '9 minutes'"); join(A); r = join(C); m = r['match']['id']; [act(u, 'ready', m) for u in (A, C)]; act(A, 'playing', m); r = act(C, 'leave', m); ok('vs: leaving a running game is noted', r['record']['quits'] == 1)
    join(A); join(D); m = poll(A)['match']['id']; [act(u, 'ready', m) for u in (A, D)]; act(A, 'score', m, {'me': 9, 'foe': 8}); r = act(D, 'dispute', m); ok('vs: a wrong score counts for nobody', r['match']['why'] == 'dispute' and r['record']['l'] == 0)
    sql("update mtr_private.versus_matches set changed_at=now()-interval '9 minutes'"); join(A); join(D); m = poll(A)['match']['id']; [act(u, 'ready', m) for u in (A, D)]; act(A, 'score', m, {'me': 9, 'foe': 8}); sql(f"update mtr_private.versus_matches set changed_at=now()-interval '11 minutes' where id='{m}'"); ok('vs: silence accepts the score', poll(A)['match']['state'] == 'done')
    ok('vs: tables are closed', all('permission denied' in sql(f"set test.uid='{A}'; set role authenticated; select * from mtr_private.versus_{t}", True) for t in ('queue', 'matches', 'records')) and all('permission denied' in sql(f"set test.uid='{A}'; set role authenticated; select mtr_private.{f}", True) for f in (f"versus_view('{B}')", f"versus_settle('{m}')", f"versus_pair('{B}')")) and 'permission denied' in sql('set role anon; select public.versus_poll()', True))
    # v1.10.0: collection rewards, the Vault's four players and Takeover captains won in a new way
    cr = lambda own, arch, **k: json.loads(sql("select mtr_private.credit_archive('{\"mt\":0,\"own\":{},\"started\":true}'::jsonb,'%s'::jsonb)->'own'" % json.dumps({'mt': 0, 'own': own, 'archive': arch, **k})))
    ids = json.loads(sql("select rule->'ids' from mtr_private.archive_rules where card_id='K2361324'"))
    full = {i: 1 for i in ids + ['K2361324']}
    ok('collection reward with the whole set', 'K2361324' in cr(full, {'claimed': {'K2361324': 1}}))
    ok('not with one card missing', 'K2361324' not in cr({k: 1 for k in full if k != ids[0]}, {'claimed': {'K2361324': 1}}))
    ok('Vault player after an opened Vault', 'K2362824' in cr({'K2362824': 1}, {'claimed': {'K2362824': 1}}, vault={'n': 1}))
    ok('not without one', 'K2362824' not in cr({'K2362824': 1}, {'claimed': {'K2362824': 1}}, vault={'n': 0}))
    ok('Takeover captain', 'K2361268' in cr({'K2361268': 1}, {'claimed': {'K2361268': 1}, 'progress': {'K2361268': 1}}))
finally:
    subprocess.run([*user, str(BIN / 'pg_ctl'), '-D', str(tmp / 'd'), '-m', 'immediate', 'stop'], capture_output=True, cwd='/'); shutil.rmtree(tmp, ignore_errors=True)
print('all good' if not fails else f'{fails} failed'); sys.exit(bool(fails))
