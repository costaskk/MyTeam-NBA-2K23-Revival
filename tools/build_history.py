"""Builds app/history.js: draft year, pick, birthplace, school and years of every player on a card.
Usage: python3 -I tools/build_history.py <folder>   with cards.json, common_player_info.csv, draft_history.csv, player.csv, wikidata.csv
Sources: NBA player and draft tables (Kaggle wyattowalsh/basketball, copy on Hugging Face) and Wikidata, matched by NBA player ID.
"""
import json, csv, re, sys, unicodedata, collections
from pathlib import Path
H = Path(sys.argv[1]); OUT = Path(__file__).resolve().parent.parent / 'app/history.js'
norm = lambda s: re.sub(r'[^a-z]', '', re.sub(r'\b(jr|sr|ii|iii|iv)\b\.?', '', unicodedata.normalize('NFKD', s.replace('ı', 'i').replace('đ', 'd')).encode('ascii', 'ignore').decode().lower()))
suf = lambda s: (re.search(r'\b(jr|sr|ii|iii|iv)\b', s.lower()) or [''])[0]
rows = lambda f: csv.DictReader(open(H / f, encoding='utf-8'))
cards = json.load(open(H / 'cards.json'))['cards']; NAMES = sorted({c[1] for c in cards})
ALIAS = {'Louis Williams': 'Lou Williams', 'Patrick Mills': 'Patty Mills', 'Nicolas Claxton': 'Nic Claxton', 'Cameron Thomas': 'Cam Thomas', 'Cameron Reddish': 'Cam Reddish', "Nah'Shon Hyland": 'Bones Hyland', 'Jianlian Yi': 'Yi Jianlian', 'Zhi Zhi Wang': 'Wang Zhi-zhi', 'Seung-Jin Ha': 'Ha Seung-Jin', 'Cincinnatus Powell': 'Cincy Powell', 'Moritz Wagner': 'Moe Wagner', 'Penny Hardaway': 'Anfernee Hardaway', 'Ron Artest': 'Metta World Peace', 'Juan Toscano': 'Juan Toscano-Anderson', 'Maurice Harkless': 'Moe Harkless', 'Mohamed Bamba': 'Mo Bamba', 'Fat Lever': 'Lafayette Lever', 'Cliff Robinson': 'Clifford Robinson', 'Sviatoslav Mykhailiuk': 'Svi Mykhailiuk'}
ID = {}      # name on the card -> NBA player ID, where a name alone is not enough
ID = {'Bobby Jones': '77193', 'Brandon Williams': '1630314', 'Charles Smith': '293', 'Corey Brewer': '201147', 'David Thompson': '78326', 'Dee Brown': '244', 'Dennis Johnson': '77141', 'Eddie Johnson': '698', 'Fred Brown': '76272', 'Fred Jones': '2410', 'Glen Rice': '779', 'Jim Paxson': '77819', 'Joe Smith': '693', 'John Collins': '1628381', 'Johnny Davis': '1631098', 'Larry Johnson': '913', 'Mike Dunleavy': '2399', 'Reggie Williams': '199'}
# Players the tables miss or leave half empty: [draft year, pick, country, school, born, first season, last season]
SET = {
    'Bogdan Bogdanovic': [2014, 27, 'Serbia', '', 1992, 2017, 2022], 'Dwight Powell': [2014, 45, 'Canada', 'Stanford', 1991, 2014, 2022], 'Jerami Grant': [2014, 39, 'USA', 'Syracuse', 1994, 2014, 2022], 'Julius Randle': [2014, 7, 'USA', 'Kentucky', 1994, 2014, 2022], 'Nik Stauskas': [2014, 8, 'Canada', 'Michigan', 1993, 2014, 2022],
    'Dave Bing': [1966, 2, 'USA', 'Syracuse', 1943, 1966, 1977], 'Jack Marin': [1966, 5, 'USA', 'Duke', 1944, 1966, 1976], 'Phil Chenier': [1971, 0, 'USA', 'California', 1950, 1971, 1980], 'Moses Malone': [1974, 0, 'USA', '', 1955, 1974, 1994],
    'Justin Jackson': [2017, 15, 'USA', 'North Carolina', 1995, 2017, 2022], 'Jaylin Williams': [2022, 34, 'USA', 'Arkansas', 2002, 2022, 2022], 'Steve Smith': [1991, 5, 'USA', 'Michigan State', 1969, 1991, 2004], 'Patrick Ewing': [1985, 1, 'Jamaica', 'Georgetown', 1962, 1985, 2001], 'Robert Williams': [2018, 27, 'USA', 'Texas A&M', 1997, 2018, 2022],
    'World B. Free': [1975, 23, 'USA', 'Guilford', 1953, 1975, 1987], 'Louie Dampier': [1967, 38, 'USA', 'Kentucky', 1944, 1967, 1978], 'Cincinnatus Powell': [1965, 0, 'USA', 'Portland', 1942, 1967, 1974], 'Juan Hernangomez': [2016, 15, 'Spain', '', 1995, 2016, 2022], 'Maurice Harkless': [2012, 15, 'USA', "St. John's (NY)", 1993, 2012, 2021], 'Moritz Wagner': [2018, 25, 'Germany', 'Michigan', 1997, 2018, 2022], 'Ron Artest': [1999, 16, 'USA', "St. John's (NY)", 1979, 1999, 2016], 'J.R. Smith': [2004, 18, 'USA', '', 1985, 2004, 2019],
    'Johnny Davis (1976)': [1976, 22, 'USA', 'Dayton', 1955, 1976, 1985]
}
# The NBA table lists these as USA.
ABROAD = {'Manute Bol': 'Sudan', 'Bill Wennington': 'Canada', 'Luc Longley': 'Australia', 'Mychal Thompson': 'Bahamas', 'Petur Gudmundsson': 'Iceland', 'Rik Smits': 'Netherlands', 'Swen Nater': 'Netherlands', 'Rony Seikaly': 'Lebanon', 'Detlef Schrempf': 'Germany', 'Yuta Tabuse': 'Japan'}
HOME = {'Bob Netolicky': ('USA', 1942), 'Brook Lopez': ('USA', 1988), 'Dwyane Wade': ('USA', 1982), 'JaVale McGee': ('USA', 1988), 'Kyle Guy': ('USA', 1997), 'Ray Allen': ('USA', 1975), 'Ricky Rubio': ('Spain', 1990), 'Russell Westbrook': ('USA', 1988), 'Steve Kerr': ('USA', 1965), 'Tracy McGrady': ('USA', 1979), 'Tyrese Maxey': ('USA', 2000)}
info = {r['person_id']: r for r in rows('common_player_info.csv')}
full = {r['id']: r['full_name'] for r in rows('player.csv')}; full.update({i: r['display_first_last'] for i, r in info.items()})
draft = {}      # drafted twice (Baylor, Sabonis, Sloan, Bol): the draft that counted
for r in rows('draft_history.csv'):
    if r['person_id'] not in draft or info.get(r['person_id'], {}).get('draft_year') == r['season']: draft[r['person_id']] = r
    full.setdefault(r['person_id'], r['player_name'])
wd = collections.defaultdict(lambda: {'b': '', 'c': [], 'p': ''})
for r in rows('wikidata.csv'):
    w = wd[r['id']]; w['b'] = w['b'] or r['birth'][:4]; w['p'] = w['p'] or r['pob']; r['ctry'] and r['ctry'] not in w['c'] and w['c'].append(r['ctry']); full.setdefault(r['id'], r['pLabel'])
by = collections.defaultdict(set)
for i, n in full.items(): by[norm(n)].add(i)
CN = {'United States of America': 'USA', 'United States': 'USA', "People's Republic of China": 'China', 'Democratic Republic of the Congo': 'DR Congo', 'DRC': 'DR Congo', 'Republic of the Congo': 'Congo', 'US Virgin Islands': 'U.S. Virgin Islands', 'United States Virgin Islands': 'U.S. Virgin Islands', 'The Bahamas': 'Bahamas', 'Kingdom of the Netherlands': 'Netherlands', 'Czechia': 'Czech Republic', 'England': 'United Kingdom', 'Bosnia': 'Bosnia and Herzegovina'}
cn = lambda s: CN.get(s, s)
out, bad, none = {}, [], []
for n in NAMES:
    ids = {ID[n]} if n in ID else by.get(norm(ALIAS.get(n, n)), set())
    if len(ids) > 1:
        s = {i for i in ids if suf(full[i]) == suf(n)}
        ids = s or ids
    if not ids: none.append(n); continue
    if len(ids) > 1: bad.append((n, [(i, full[i], info.get(i, {}).get('from_year'), info.get(i, {}).get('draft_year'), info.get(i, {}).get('height')) for i in sorted(ids)])); continue
    i = ids.pop(); r = info.get(i, {}); d = draft.get(i, {}); w = wd.get(i) or {'b': '', 'c': [], 'p': ''}
    y = d.get('season') or (r.get('draft_year') if (r.get('draft_year') or '').isdigit() else '') or ''
    pick = d.get('overall_pick') or (r.get('draft_number') if (r.get('draft_number') or '').isdigit() else '') or 0
    if r.get('draft_year', '').isdigit() and d.get('season') and r['draft_year'] != d['season']: bad.append((n, 'draft', r['draft_year'], d['season']))
    c = cn(r.get('country') or ''); c = c or (next((cn(x) for x in w['c'] if cn(x) != 'USA'), '') if cn(w['p']) != 'USA' else 'USA') or cn(w['p'])
    c = ABROAD.get(n) or c or HOME.get(n, ('', 0))[0]
    school = (r.get('school') or '') or (d.get('organization') if d.get('organization_type') == 'College/University' else '') or ''
    out[n] = [int(y or 0), int(float(pick or 0)), c, school if school != c else '', int((r.get('birthdate') or w['b'] or '0')[:4]) or HOME.get(n, ('', 0))[1], int(float(r.get('from_year') or 0)), int(float(r.get('to_year') or 0))]
for n, v in SET.items(): out[n] = v
# Went undrafted; the table has the year they were eligible.
for n in ('Armoni Brooks', 'Haywood Highsmith', 'T.J. McConnell'): out[n][0] = 0
none = [n for n in none if n not in out]
miss = [n for n in out if not out[n][2]]
print(len(NAMES), 'names,', len(out), 'matched; none:', none); print('unclear:', len(bad)); [print(' ', b) for b in bad if b[0] not in SET]; print('no country:', miss)
A = sorted({v[2] for v in out.values()} | {v[3] for v in out.values()}); ix = {a: k for k, a in enumerate(A)}
body = '|'.join(f"{n}~{v[0] or ''}~{v[1] or ''}~{ix[v[2]]}~{ix[v[3]]}~{v[4] or ''}~{v[5] or ''}~{v[6] or ''}" for n, v in sorted(out.items()))
OUT.write_text("'use strict';\n// Built by tools/build_history.py: name, draft year, overall pick, country, school, year of birth, first and last season. Empty draft year: undrafted.\nconst HISTORY = (() => { const W = " + json.dumps(A, ensure_ascii=False, separators=(',', ':')) + ";\n  const D = " + json.dumps(body, ensure_ascii=False) + ";\n  return Object.fromEntries(D.split('|').map(r => { const [n, y, p, c, s, b, f, t] = r.split('~'); return [n, { y: +y, p: +p, c: W[c], s: W[s], b: +b, f: +f, t: +t }]; })); })();\nconst hist = c => HISTORY[c.n === 'Johnny Davis' && /Vol\\. 1$/.test(SN(c)) ? 'Johnny Davis (1976)' : c.n];\nconst decade = (c, y) => (h => !!h && h.y >= y && h.y < y + 10)(hist(c)), abroad = c => (h => !!h && h.c !== 'USA')(hist(c)), drafted = (c, a, b) => (h => !!h && h.p >= a && h.p <= b)(hist(c)), lateOne = c => (h => !!h && (h.p > 30 || undraftedOne(h)))(hist(c));\nconst undraftedOne = h => !h.y && (h.f > 1976 || !h.f && h.b > 1955);\nconst nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');\nconst histLine = c => { const h = hist(c); return !h ? '' : [h.y ? h.p ? `Drafted ${nth(h.p)} in ${h.y}` : `Drafted in ${h.y}` : undraftedOne(h) ? 'Undrafted' : '', h.s && `from ${h.s}`, h.c !== 'USA' && h.s !== h.c && h.c].filter(Boolean).join(', '); };\n", encoding='utf-8', newline='\n')
print(OUT.stat().st_size, 'bytes'); json.dump(out, open(H / 'out.json', 'w'))
