// Network-first, bypassing the HTTP cache (GitHub Pages caches ~10 min), so every launch gets the latest version.
// The cache is only an offline fallback. Only bass-lab-* (and old bass-solo-*) caches are deleted: other apps share this origin's Cache Storage.
const C='bass-lab-v1.47', FILES=['./','index.html','ritem.html','manifest.webmanifest','icon-192.png','icon-512.png','lekcije.json','loop.html','tone.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)));self.skipWaiting();});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>(k.startsWith('bass-lab-')||k.startsWith('bass-solo-'))&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method==='POST'&&new URL(e.request.url).pathname.endsWith('/share-target')){
    e.respondWith((async()=>{
      try{
        const fd=await e.request.formData(), fs=fd.getAll('media').filter(f=>f&&f.size!==undefined);
        await new Promise((res,rej)=>{
          const r=indexedDB.open('bass-lab-files',3);
          r.onupgradeneeded=()=>{const d=r.result; if(!d.objectStoreNames.contains('f')) d.createObjectStore('f'); if(!d.objectStoreNames.contains('inbox')) d.createObjectStore('inbox',{autoIncrement:true}); if(!d.objectStoreNames.contains('peaks')) d.createObjectStore('peaks');};
          r.onerror=()=>rej(r.error);
          r.onsuccess=()=>{const tx=r.result.transaction('inbox','readwrite'); fs.forEach(f=>tx.objectStore('inbox').add(f)); tx.oncomplete=res; tx.onerror=()=>rej(tx.error);};
        });
      }catch(err){}
      return Response.redirect(new URL('./',self.registration.scope).href,303);
    })());
    return;
  }
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin) return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));}return r;})
    .catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
