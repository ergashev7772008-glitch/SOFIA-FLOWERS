const key = 'sofia-public-v1';
const catalog = '/api/products';
const fallback = '/sofia-offline.html';
async function remember(cache, path) {
  const response = await fetch(path, {credentials:'omit', cache:'no-store'});
  if (response.ok && !response.redirected) {
    if (path === catalog && !Array.isArray((await response.clone().json()).catalog)) return;
    await cache.put(path, response);
  }
}
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(key);
  await cache.add(fallback);
  await remember(cache, catalog).catch(()=>{});
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async()=>{
  for(const name of await caches.keys()) {
    if(name.startsWith('sofia-public-') && name !== key) await caches.delete(name);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const r = event.request;
  const u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin || u.search || r.headers.has('authorization')) return;
  if (r.mode === 'navigate' && u.pathname === '/') {
    event.respondWith(fetch(r).catch(async()=> (await caches.open(key)).match(fallback)));
  } else if (u.pathname === catalog) {
    // Always pass the live response through. Only the read-only offline view uses the snapshot.
    const live = fetch(r);
    event.respondWith(live);
    event.waitUntil(live.then(async res=>{
      if (!res.ok || res.redirected) return;
      const copy=res.clone();
      if(Array.isArray((await copy.clone().json()).catalog)) await (await caches.open(key)).put(catalog,copy);
    }).catch(()=>{}));
  } else if (r.destination === 'image' && u.pathname.startsWith('/assets/aistudio/')) {
    event.respondWith((async()=>{
      const cache=await caches.open(key);
      const saved=await cache.match(r);
      if(saved) return saved;
      const res=await fetch(r);
      if(res.ok && !res.redirected && res.headers.get('content-type')?.startsWith('image/')){
        try {
          const images=(await cache.keys()).filter(k=>new URL(k.url).pathname.startsWith('/assets/aistudio/'));
          if(images.length>=40) await cache.delete(images[0]);
          await cache.put(r,res.clone());
        } catch {}
      }
      return res;
    })());
  }
});
