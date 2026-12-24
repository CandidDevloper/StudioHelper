const C='album-v17';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','reel.html','ui.css','mp4-muxer.js','reels.js','studio.html','beforeafter.html','beforeafter.js','invite.html','invite.js','select.html','select.js','client.js','kit.js','qr.js','beats.js','music.js','app.js','nav.js','photo.js','utsav.js','manifest.webmanifest','icon-192.png','icon-512.png','marcellus-latin-400-normal.woff2','marcellus-latin-ext-400-normal.woff2','manrope-latin-400-normal.woff2','manrope-latin-600-normal.woff2','manrope-latin-800-normal.woff2'])))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('album-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
// newest copy when online, saved copy when offline
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.location.origin))return;
  e.respondWith(fetch(r).then(res=>{if(res.ok){const copy=res.clone();caches.open(C).then(c=>c.put(r,copy))}return res}).catch(()=>caches.match(r,{ignoreSearch:true})))});
