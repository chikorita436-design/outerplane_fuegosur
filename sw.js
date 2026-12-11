// Guía FuegoSur: guarda la página para abrirla sin internet.
const C="fuegosur-v61";
const P=["cada-dia.html", "cada-semana.html", "eventos.html", "jefes.html", "codigos.html", "armar-equipo.html", "personajes.html", "tiendas.html", "consejos.html", "gremio.html", "noticias.html", "tierlist.html", "herramientas.html","fondos.html","fondos-data.js","fichas-extra.js", "index.html"].concat(["./","style.css","app.js","outer.js","img/fondo-cruz-del-sur.svg","datos-auto.js","noticias-data.js","noticias-oficiales.js","manifest.webmanifest","icon-192.png","icon-512.png"]);
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(P)));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))));self.clients.claim()});
// Primero la red (para ver siempre la versión nueva) y, si no hay conexión, la copia guardada.
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin||new URL(e.request.url).pathname.startsWith("/api/"))return;
  e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match("index.html"))))});
