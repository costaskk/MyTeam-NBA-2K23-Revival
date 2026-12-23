"""Runs every migration on a throwaway local Postgres and checks the online profile rules.
Needs PostgreSQL 16 server binaries. Never connects anywhere else. Run: python3 tools/verify_profile.py"""
import json, os, shutil, subprocess, sys, tempfile
from pathlib import Path
root = Path(__file__).resolve().parents[1]
BIN = Path(os.environ.get('PGBIN', '/usr/lib/postgresql/16/bin'))
ORDER = '''profiles_auction private_rpc auction_bidding auction_settlement_permissions auction_tie_break auction_public_columns
auction_unlimited_bids auction_limits_and_private_policy auction_buyout_escrow auction_claim_queue auction_starting_bid_cap
auction_live_bid_refunds auction_legacy_rpc_compat'''.split()
FILES = ['20261219_%s.sql' % n for n in ORDER] + ['20261222_reward_cards.sql', '20261222_reward_claims.sql', '20261223_v14_profile.sql']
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
    d = push(A, {**s, 'econ': {'id': 'sync-0005', 'mt': 90000000, 'own': {v[0]: 60 for v in val}}}, 7); o = d['save']; ok('one day has a limit', o['mt'] == 3500 + 2500000 and sum(o['own'].values()) < 1520, f"{o['mt']} MT, {sum(o['own'].values())} cards")
    d = push(A, {**s, 'econ': {'id': 'sync-0006', 'mt': -100, 'own': {c1: -1}}}, 8); ok('spending still works at the limit', d['save']['mt'] == o['mt'] - 100 and d['save']['own'][c1] == o['own'][c1] - 1)
    n = d['save']['own'][c1]; e = rpc(A, f"public.quick_sell_card('{c1}',9)"); ok('quick sell', e['save']['own'][c1] == n - 1)
    ok('a broken change list is refused', 'invalid_econ' in push(A, {**s, 'econ': {'id': "x'", 'mt': 1}}, 10, True))
    ok('no direct writes', 'permission denied' in sql(f"set test.uid='{A}'; set role authenticated; update public.player_profiles set save='{{}}'", True) and 'permission denied' in sql(f"set role authenticated; select mtr_private.apply_econ('{A}','{{}}','{{}}')", True) and 'permission denied' in sql("set role authenticated; select * from mtr_private.progress_meter", True))
    push(B, {'mt': 100000, 'own': {}, 'started': True}, 0, imp='true')
    l = rpc(A, f"public.create_market_auction('{c1}',500,1000,4,10)"); r = rpc(B, f"public.buy_market_auction('{l['listing']['id']}')"); a = rpc(B, f"public.accept_market_result('{l['listing']['id']}')"); ok('an auction from one player to another', a['save']['own'] == {c1: 1} and r['save']['mt'] == 99000)
finally:
    subprocess.run([*user, str(BIN / 'pg_ctl'), '-D', str(tmp / 'd'), '-m', 'immediate', 'stop'], capture_output=True, cwd='/'); shutil.rmtree(tmp, ignore_errors=True)
print('all good' if not fails else f'{fails} failed'); sys.exit(bool(fails))
