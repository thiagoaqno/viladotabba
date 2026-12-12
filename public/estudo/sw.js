// Guarda a página para abrir sem internet. Busca a versão nova quando há rede.
const C='estudo-tjsp-v1';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./']).catch(()=>{})))});
self.addEventListener('activate',e=>{e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  const page=e.request.mode==='navigate'&&u.origin===location.origin;
  const font=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(!page&&!font)return;
  e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(page?'./':e.request,cp));return r})
    .catch(()=>caches.match(page?'./':e.request).then(r=>r||Response.error())));
});
