'use strict';
// Run from the project root after a scan. Only normalized card data enters a release.
global.window=global;
const fs=require('node:fs'), path=require('node:path');
require('../app/cards.js');
const D=require('../app/card-data.js');
const read=f=>fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')):null;
const output='app/synced_card_data.json';   // python web/build_assets.py takes it to the companion
D.loadShots(read('app/animation-codes.json'));
const seed=read(output);
const input=read('save/2kdb_cache.json');
const lib=D.merge(seed,input);
const lookup=Object.fromEntries(CARDS.map(c=>[c.id,c]));
for(const folder of process.argv.slice(2)) for(const filename of fs.readdirSync(folder)) {
  const match=/^player-(23\d+)\.html$/i.exec(filename);
  if(!match) continue;
  const html=fs.readFileSync(path.join(folder,filename),'utf8');
  const s=D.page(html,'K'+match[1]);
  if(!D.full(s)) throw Error('Incomplete file '+filename);
  lib.st[s.id]=s;
  for(const u of html.match(/https:\/\/img\.2kdb\.net\/[^"<>\\\s]+/g)||[]) {
    if(D.artId(u)===s.id && /\/s:(?:[4-9]\d\d|\d{4}):/.test(u)) {lib.art[s.id]=u;break;}
  }
  // Calibrate only when the exact game ratings and all 64 badge levels agree.
  const c=lookup[s.id];
  if(c.e && c.x>=0 && c.b===s.b && Object.keys(s.a).every(i=>+i===34 || c.a[i]===s.a[i])) {
    const src=SRC[c.x];
    const dk=src[3].filter(Boolean);
    if(dk.length===s.g.Dunks.length && dk.every((k,i)=>!META.D[k] || META.D[k]===s.g.Dunks[i])) {
      dk.forEach((v,i)=>{ if(!META.D[v]) (lib.an.D??={})[v]??=s.g.Dunks[i]; });
    }
    Object.keys(META.F).forEach((label,i)=>{
      const v=src[2][i], name=s.g[label];
      if(name && !META.N[label]?.[v]) (lib.an[label]??={})[v]??=name;
    });
  }
}
lib.sets={};
const clean=D.merge(lib);
clean.mates=Object.fromEntries(DUOS.flatMap(([a,b])=>[[a,b],[b,a]]));
clean.badgeNames=BADGES.map(b=>({HandDownManDown:'Guard Up',PostDropStepper:'Dropstepper'}[b]||b.replace(/([a-z])([A-Z])/g,'$1 $2')));
const raw=JSON.stringify(clean);
if(!Object.keys(clean.st).length) throw Error('Empty library');
fs.writeFileSync(output,raw);
console.log('Scans',Object.keys(clean.st).length,'complete',Object.values(clean.st).filter(D.complete).length,
  'with badges and styles',Object.values(clean.st).filter(D.full).length,'art',Object.keys(clean.art).length);
