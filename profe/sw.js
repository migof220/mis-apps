/* Con internet, siempre lo último; sin internet (o si tarda), la copia. Los datos no pasan por aquí. */
const V='profe-2',CORE=['./','./app.css','./jardin.js','./juegos.js','./app.js','./tablet.html','./tablet.css','./tablet.js','./icon-192.png','./icon-180.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x.startsWith('profe-')).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;const f=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(u.origin!==location.origin&&!f)return;
 e.respondWith((async()=>{const c=await caches.open(V),ya=await c.match(e.request,{ignoreSearch:true});if(f&&ya)return ya;
  const red=fetch(e.request).then(r=>{if(r.ok||r.type==='opaque')c.put(e.request,r.clone());return r});if(!ya)return red;
  return Promise.race([red.then(r=>r.ok?r:ya).catch(()=>ya),new Promise(r=>setTimeout(()=>r(ya),3000))])})())});
