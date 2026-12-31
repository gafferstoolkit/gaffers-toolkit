/* Gaffer's Toolkit offline support: keeps the app and its scripts on the phone so it opens with no signal on set.
   The page itself: network first (3 s), else the saved copy. Everything else (fonts, Firebase scripts, icons): saved copy first, refreshed in the background. */
const CACHE='gt-20261231075142';
const CORE=['./','index.html'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const SAVE=/^https:\/\/(www\.gstatic\.com\/firebasejs\/|fonts\.googleapis\.com\/|fonts\.gstatic\.com\/)/;
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET')return;
  const u=new URL(r.url), same=u.origin===self.location.origin;
  if(r.mode==='navigate'){
    e.respondWith((async()=>{const c=await caches.open(CACHE);
      try{const net=await Promise.race([fetch(r),new Promise((_,no)=>setTimeout(()=>no('slow'),3000))]); if(!net.ok)throw 'an error page, not the app'; c.put('index.html',net.clone()); return net}
      catch(x){return (await c.match('index.html'))||(await c.match('./'))||fetch(r)}})());
    return;
  }
  if(same&&u.pathname.startsWith('/v1/'))return;   /* the new server's answers must never come from a saved copy */
  if(same&&/\.(png|webmanifest)$/.test(u.pathname))return;   /* icons and the install file always come straight from the site (iPhones fetch these for the home screen) */
  if(!same&&!SAVE.test(r.url))return;   /* Firebase sign-in and database calls go straight to the network */
  e.respondWith((async()=>{const c=await caches.open(CACHE), hit=await c.match(r);
    const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone()); return res}).catch(()=>hit);
    return hit||net})());
});
