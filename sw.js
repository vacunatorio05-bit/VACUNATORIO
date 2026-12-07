// Funciona sin internet: guarda la app, las librerías y los pedazos de mapa ya vistos.
const APP="vacunatorio-4f742383ac", TILES="mapa-tiles-v1", MAX_TILES=3000;
const ARCHIVOS=["./","index.html","manifest.json","icon-192.png","icon-512.png","icon-maskable-512.png","apple-touch-icon.png","app.js?v=4f742383ac","baseNormativas.js?v=4f742383ac","assets/index-BtnwJlcC.css","carnet/ninos-1.jpg","carnet/ninos-2.jpg","carnet/adultos-1.jpg","carnet/adultos-2.jpg",
 "lib/xlsx.full.min.js","lib/jspdf.umd.min.js","lib/leaflet.js","lib/leaflet.css","lib/dexie.min.js","lib/pdf.min.mjs","lib/pdf.worker.min.mjs","lib/images/marker-icon.png","lib/images/marker-icon-2x.png","lib/images/marker-shadow.png","lib/images/layers.png","lib/images/layers-2x.png"];
self.addEventListener("install",e=>{ e.waitUntil(caches.open(APP).then(c=>Promise.all(ARCHIVOS.map(u=>c.add(u).catch(()=>{}))))); self.skipWaiting(); });
self.addEventListener("activate",e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==APP&&k!==TILES&&k!=="ocr-v1").map(k=>caches.delete(k))))); self.clients.claim(); });
async function recortar(){ const c=await caches.open(TILES); const ks=await c.keys(); for(let i=0;i<ks.length-MAX_TILES;i++) await c.delete(ks[i]); }
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url); if(e.request.method!=="GET") return;
  if(u.hostname==="fonts.googleapis.com"||u.hostname==="fonts.gstatic.com"){ e.respondWith(caches.open(APP).then(async c=>{ const hit=await c.match(e.request); if(hit) return hit; try{ const r=await fetch(e.request); if(r.ok) c.put(e.request,r.clone()); return r; }catch(_){ return new Response("",{status:504}); } })); return; }
  if(u.hostname.endsWith("tile.openstreetmap.org")){
    e.respondWith(caches.open(TILES).then(async c=>{ const hit=await c.match(e.request); if(hit) return hit;
      try{ const r=await fetch(e.request); if(r.ok){ c.put(e.request,r.clone()); recortar(); } return r; }catch(_){ return new Response("",{status:504}); } }));
    return;
  }
  if(u.origin===location.origin&&u.pathname.includes("/ocr/")){ e.respondWith(caches.open("ocr-v1").then(async c=>{ const hit=await c.match(e.request); if(hit) return hit; const r=await fetch(e.request); if(r.ok) c.put(e.request,r.clone()); return r; })); return; }
  if(e.request.mode==="navigate"){ e.respondWith(fetch(e.request.url,{cache:"no-cache"}).then(r=>{ const cp=r.clone(); caches.open(APP).then(c=>c.put("index.html",cp)); return r; }).catch(()=>caches.match("index.html"))); return; }
  e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{ if(r.ok&&(u.origin===location.origin||false)){ const cp=r.clone(); caches.open(APP).then(c=>c.put(e.request,cp)); } return r; })));
});
