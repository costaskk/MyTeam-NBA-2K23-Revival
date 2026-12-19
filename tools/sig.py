import json,re,glob,zlib,struct,numpy as np,collections
f=glob.glob('/tmp/claude-tool-results/*/*maaxwbxhsmlv-*.txt')[0];t=json.load(open(f))[0]['text'];t=t[:t.index('####')].strip()
if t[0]=='"':t=json.loads(t+'"')
CAL=json.loads(t)
U0="/mnt/user-data/uploads/Games/MyTEAM Revival 2K23/tools/"
def rd(p):
    z=open(p,'rb').read();cs=struct.unpack_from('<I',z,18)[0];return zlib.decompress(z[41:41+cs],-15)
S=9443;NB=1869*8
def recs(p,n):
    B=np.unpackbits(np.frombuffer(rd(p),np.uint8));return B[NB:NB+n*S].reshape(n,S)
M=recs(U0+'old/sandbox_myteam_roster.iff',3034);R=recs('rev/backup/roster_original.iff',4202)
U=lambda X,o,n:(X[:,o:o+n].astype(np.int64)*(1<<np.arange(n-1,-1,-1))).sum(1)
PL=json.load(open(U0+'players.json'))
C={c['id'][1:]:c for c in json.loads(re.search(r'window.CARDS=(\[.*?\]);\nwindow.OPP',open('rev/app/cards.js').read(),re.S).group(1))}
MI={(x[1].replace('Ming Yao','Yao Ming'),x[9],tuple(x[8])):x[0] for x in PL['M']}
