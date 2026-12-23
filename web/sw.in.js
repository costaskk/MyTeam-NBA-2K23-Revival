// Written into sw.js by build_assets.py, which fills in the file list and a mark that changes with every new build.
const MARK='@MARK@',CORE='myteam-revival-web-'+MARK,PICS='myteam-revival-web-pics',FILES=['@FILES@'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CORE).then(c=>c.addAll(['./',...FILES])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('myteam-revival-web-')&&k!==CORE&&k!==PICS).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;   // the online services are never kept
  // Pictures of courts, jerseys and logos hardly change: the kept one is shown and renewed behind it.
  if(/\/(art|look)\//.test(u.pathname))return e.respondWith(caches.open(PICS).then(async c=>{const kept=await c.match(e.request),fresh=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r});if(!kept)return fresh;e.waitUntil(fresh.catch(()=>{}));return kept}));
  e.respondWith(fetch(e.request).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('./index.html'):Response.error()))));
});
