import json,re,sys
src=open('src/app.html').read()
base=open('src/baseNormativas.js').read()
src=src.replace('<!--BASE_NORMATIVAS-->','<script>\n'+base+'\n</script>',1)
VER=__import__('hashlib').sha1(src.encode()+b''.join(open(f,'rb').read() for f in ['icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png'])).hexdigest()[:10]
head='''<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0F5C6E">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob: https://accounts.google.com; worker-src 'self' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https://tile.openstreetmap.org https://*.tile.openstreetmap.org; connect-src 'self' blob: data: https://accounts.google.com https://*.googleapis.com https://generativelanguage.googleapis.com https://nominatim.openstreetmap.org https://script.google.com https://script.googleusercontent.com; frame-src https://accounts.google.com; object-src 'none'; base-uri 'self'; form-action 'self'">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Vacunatorio">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-capable" content="yes">
<link rel="manifest" href="manifest.json">
<link rel="icon" type="image/png" href="icon-192.png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui,sans-serif}img{max-width:100%}</style>
</head><body class="bloqueado">
'''
tail='''
<script>
window.APP_VER="%s";
// Actualización automática: busca versión nueva al abrir y al volver a la app; si hay, se recarga sola (si no estás cargando algo).
if("serviceWorker" in navigator){
  let habiaControl=!!navigator.serviceWorker.controller, pendiente=false;
  const recargar=()=>{ const ov=document.getElementById("overlay"); if(ov&&!ov.hidden){ pendiente=true; return; } location.reload(); };
  navigator.serviceWorker.addEventListener("controllerchange",()=>{ if(!habiaControl){ habiaControl=true; return; } try{ sessionStorage.setItem("recienActualizada","1"); }catch(e){} recargar(); });
  document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="visible") navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>{}); else if(pendiente) location.reload(); });
  window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(r=>{ r.update().catch(()=>{}); setInterval(()=>r.update().catch(()=>{}),30*60*1000); }).catch(()=>{}));
}
try{ if(sessionStorage.getItem("recienActualizada")){ sessionStorage.removeItem("recienActualizada"); setTimeout(()=>window.toast&&toast("La app se actualizó a la última versión"),1500); } }catch(e){}
</script>
</body></html>
'''
open('index.html','w').write(head+src+tail.replace('%s',VER,1))
json.dump({"name":"Vacunatorio · CS N° 41 Tres Cerritos","short_name":"Vacunatorio","lang":"es-AR","start_url":"./","scope":"./","display":"standalone","orientation":"portrait","background_color":"#F8FAFC","theme_color":"#0F5C6E","display_override":["standalone"],"categories":["medical","health"],
 "id":"./","description":"Control de vacunas faltantes, registro de aplicaciones, escuelas y visitas domiciliarias.","icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png","purpose":"any"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"any"},{"src":"icon-maskable-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},open('manifest.json','w'),ensure_ascii=False,indent=1)
open('sw.js','w').write('''// Funciona sin internet: guarda la app, las librerías y los pedazos de mapa ya vistos.
const APP="vacunatorio-%s", TILES="mapa-tiles-v1", MAX_TILES=3000;
const ARCHIVOS=["./","index.html","manifest.json","icon-192.png","icon-512.png","icon-maskable-512.png","apple-touch-icon.png","carnet/ninos-1.jpg","carnet/ninos-2.jpg","carnet/adultos-1.jpg","carnet/adultos-2.jpg",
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
'''%VER)
print("ok",VER)
