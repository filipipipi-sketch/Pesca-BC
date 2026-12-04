const C='pescadicas-v1';
const CORE=['./','index.html','condicoes.html','faq.html','blog/index.html','assets/site.css','assets/site.js','assets/mare.js','assets/home.js','assets/logo-icon.svg','assets/icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).catch(()=>{}));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim();});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||/\.(m3u8|ts)$/.test(u.pathname)||/googlesyndication|doubleclick|google\.com/.test(u.host))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok&&(u.origin===location.origin||/cdnjs|jsdelivr|fonts\./.test(u.host))){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));}return r;}).catch(()=>caches.match(e.request)));});
