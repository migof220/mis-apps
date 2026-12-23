// La web de la Grabadora se quitó el 23/12/2026 (ahora está en Mi rutina → Tareas). Este archivo solo borra la copia que quedara en los navegadores.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('grabadora-'))await caches.delete(k);await self.registration.unregister();for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url)})()));
