/* Como el de Mi rutina: la copia primero, y cada versión nueva (V) se instala aparte y espera a que la app la deja entrar. Los datos no pasan por aquí.
   familia.css es de Mi rutina: se sirve la copia y se mira si hay otra para la próxima vez. */
const V='profe-7',FAM='../rutina/familia.css',CORE=['./','./app.css','./jardin.js','./juegos.js','./sonido.js','./toca.js','./jugar.js','./voz.js','./ensena.js','./despierta.mp4','./app.js','./tablet.html','./tablet.css','./tablet.js','./icon-192.png','./icon-180.png',FAM];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))))});
/* una tablet con la página vieja abierta (la de la ficha, hasta la 5) pasa sola a la nueva: lo que esa pedía a la base de datos ya no existe */
/* sin esperarla: la página espera a que esto acabe, y se quedarían esperándose */
const nueva=ks=>ks.some(k=>/^profe-[1-5]$/.test(k))&&self.clients.matchAll({type:'window'}).then(c=>Promise.all(c.filter(x=>/\/tablet\.html/.test(x.url)).map(x=>x.navigate(x.url).catch(()=>{}))));
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=='profe-fonts'&&k.startsWith('profe-')).map(k=>caches.delete(k))).then(()=>self.clients.claim()).then(()=>{nueva(ks)})))});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
 if(u.origin===location.origin){const q=caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true}));
  if(u.pathname.endsWith('/rutina/familia.css'))e.waitUntil(fetch(new Request(FAM,{cache:'no-cache'})).then(async r=>{if(r.ok)await(await caches.open(V)).put(FAM,r)}).catch(()=>{}));
  e.respondWith(q.then(r=>r||fetch(e.request)));return}
 if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){e.respondWith(caches.open('profe-fonts').then(c=>c.match(e.request).then(r=>r||fetch(e.request).then(n=>{c.put(e.request,n.clone());return n}))))}});
