// Head to Head needs both teams of a roster renamed at once. Writes two lineups with one shared star into a real roster file,
// in memory only, and reads them back. Run: node tools/verify_twoteams.js <path to backup/roster_original.iff>
const fs=require('fs'),path=require('path'),vm=require('vm'),app=path.join(__dirname,'../app'),w={console,TextEncoder,TextDecoder,atob,btoa,crypto:globalThis.crypto};w.window=w;w.self=w;w.globalThis=w;vm.createContext(w);
for(const f of ['pako.min.js','patch.js','shoes.js','cards.js','look.js'])vm.runInContext(fs.readFileSync(path.join(app,f),'utf8'),w,{filename:f});
const {Patch,pako,META,CARDS,SRC}=w,file=new Uint8Array(fs.readFileSync(process.argv[2]));let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':x);};
const uniq=L=>L.filter((c,i,a)=>a.findIndex(x=>x.n===c.n)===i),top=uniq(CARDS.filter(c=>c.r>=0&&c.x>=0).sort((a,b)=>b.o-a.o||(a.id<b.id?-1:1))),star=top[0];
const full=c=>{const b=SRC[c.x];return Object.assign({},c,{td:[...b[0]].map(x=>x.charCodeAt(0)-40),hz:b[1],sg:b[2].slice(),dk:b[3].slice()});},one=[star,...top.slice(1,13)].map(full),two=[star,...top.slice(13,25)].map(full);
const build=(a,b)=>Patch.build(file.slice(),[{team:a,cards:one.map(c=>({...c}))},{team:b,cards:two.map(c=>({...c}))}],pako,{look:[{team:a,uni:600,arena:3},{team:b,uni:40}],team:[{team:a,name:'Night Owls',city:'Athens',abbr:'OWL',logo:'logo004cle1971'},{team:b,name:'City Kings',city:'Rival',abbr:'KNG'}]});
const raw=x=>Patch.open(x,pako).raw,before=raw(file.slice());
for(const [a,b] of [[13,28],[4,13],[0,29]]){
 const out=build(a,b),d=raw(out),T=[a,b].map(t=>Patch.readTeam(d,t)),S=[a,b].map(t=>Patch.slots(d,t).map(i=>Patch.read(d,i)));
 ok(`teams ${a} and ${b}: names`,T[0].name==='Night Owls'&&T[0].abbr==='OWL'&&T[1].name==='City Kings'&&T[1].city==='Rival'&&T[0].logo.main==='logo004cle1971.iff'&&T[1].logo.main===Patch.readTeam(before,b).logo.main,T);
 ok('  thirteen each, in order',S[0].map(p=>p.n).join()===one.map(c=>c.n).join()&&S[1].map(p=>p.n).join()===two.map(c=>c.n).join(),S.map(L=>L.map(p=>p.n)));
 ok('  the star in both, alike',JSON.stringify(S[0][0].a)===JSON.stringify(S[1][0].a)&&S[0][0].f===S[1][0].f);
 ok('  the other 28 names stay',Array.from({length:30},(_,t)=>t).filter(t=>t!==a&&t!==b).every(t=>JSON.stringify(Patch.readTeam(d,t))===JSON.stringify(Patch.readTeam(before,t))));
 ok('  the same print twice, another one with another card',(()=>{const x=Patch.sheet(out,[a,b],META,pako),y=Patch.sheet(build(a,b),[a,b],META,pako);two[12]=full(top[40]);const z=Patch.sheet(build(a,b),[a,b],META,pako);two[12]=full(top[24]);return x.length>5000&&x===y&&x!==z;})());
}
console.log(bad?'SOMETHING FAILED':'all good');process.exit(bad?1:0);
