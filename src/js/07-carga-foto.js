/* ===================== CARGAR DESDE FOTO, CAPTURA O ARCHIVO (todo se lee en este celular; nada sale a internet) ===================== */
const OCR_BASE="ocr";
let _pdfP=null, _leafP=null;
function cargarJsPDF(){ if(window.jspdf) return Promise.resolve(); if(_pdfP) return _pdfP; _pdfP=cargarScript("lib/jspdf.umd.min.js").then(()=>{ if(!window.jspdf) throw new Error("x"); }).catch(()=>{ _pdfP=null; throw new Error("Para armar el PDF hace falta abrir la app una vez con internet."); }); return _pdfP; }
function cargarLeaflet(){ if(window.L) return Promise.resolve(); if(_leafP) return _leafP; if(!document.getElementById("leaflet-css")){ const l=document.createElement("link"); l.id="leaflet-css"; l.rel="stylesheet"; l.href="lib/leaflet.css"; document.head.append(l); }
  _leafP=cargarScript("lib/leaflet.js").then(()=>{ if(!window.L) throw new Error("x"); }).catch(()=>{ _leafP=null; throw new Error("mapa"); }); return _leafP; }
function cargarScript(src){ return new Promise((ok,no)=>{ const s=document.createElement("script"); s.src=src; s.onload=ok; s.onerror=()=>no(new Error("No se pudo cargar "+src+". Hace falta abrir esta opción una vez con internet.")); document.head.append(s); }); }
let _ocrW=null;
function matarOCR(){ try{ if(_ocrW){ _ocrW.terminate(); } }catch(e){} _ocrW=null; }
let _ocrT=null; function ocrReposo(){ clearTimeout(_ocrT); _ocrT=setTimeout(()=>{ try{ if(_ocrW){ _ocrW.terminate(); _ocrW=null; } }catch(e){} },60000); } // libera memoria cuando no se usa
async function ocrWorker(){ ocrReposo(); if(!window.Tesseract) await cargarScript(OCR_BASE+"/tesseract.min.js");
  if(!_ocrW) _ocrW=await Tesseract.createWorker("spa",1,{workerPath:OCR_BASE+"/worker.min.js",corePath:OCR_BASE,langPath:OCR_BASE+"/lang",gzip:true,workerBlobURL:false,logger:m=>{ ocrReposo(); if(window._ocrProg&&m.status==="recognizing text") window._ocrProg(m.progress); }});
  return _ocrW; }
// Imagen → canvas: se agranda si es chica (capturas), se pasa a grises y, si es fondo oscuro, se invierte
function topeImagen(max){ const m=navigator.deviceMemory; return Math.min(max,(m&&m<=4)?1800:2400); } // celulares con poca memoria se reinician si la imagen es muy grande
async function imagenACanvas(file,min=2000,max=3000){ max=topeImagen(max); if(min>max) min=max;
  let bmp; try{ bmp=await createImageBitmap(file,{imageOrientation:"from-image"}); }catch(e){ bmp=await createImageBitmap(file); } let k=1; const m=Math.max(bmp.width,bmp.height); if(m<min) k=min/m; else if(m>max) k=max/m;
  const c=document.createElement("canvas"); c.width=Math.round(bmp.width*k); c.height=Math.round(bmp.height*k); const x=c.getContext("2d",{willReadFrequently:true}); x.fillStyle="#fff"; x.fillRect(0,0,c.width,c.height); x.drawImage(bmp,0,0,c.width,c.height); try{ bmp.close(); }catch(e){}
  return c; }
function prepararOCR(c){ const x=c.getContext("2d",{willReadFrequently:true}); const im=x.getImageData(0,0,c.width,c.height), d=im.data; let suma=0; const g=new Uint8ClampedArray(d.length/4);
  for(let i=0,j=0;i<d.length;i+=4,j++){ g[j]=(d[i]*0.299+d[i+1]*0.587+d[i+2]*0.114); suma+=g[j]; }
  const oscuro=suma/g.length<110; if(oscuro) for(let j=0;j<g.length;j++) g[j]=255-g[j];
  const hist=new Uint32Array(256); for(let j=0;j<g.length;j++) hist[g[j]|0]++; let acum=0, fondo=255; for(let v=0;v<256;v++){ acum+=hist[v]; if(acum>=g.length*0.8){ fondo=v; break; } } const corte=Math.max(90,fondo*0.74); // fondos de color o filas alternadas: todo lo claro pasa a blanco y queda solo el texto
  for(let i=0,j=0;i<d.length;i+=4,j++){ const v=g[j]>=corte?255:g[j]*0.7; d[i]=d[i+1]=d[i+2]=v; d[i+3]=255; } x.putImageData(im,0,0); return c; }
async function ocrDe(canvas){ const w=await ocrWorker(); const r=await w.recognize(prepararOCR(enderezarCanvas(canvas))); window._ocrUltimo=r.data; return r.data.text||""; }
// Capturas de tablas (SISA, Acuario): cada fila ocupa varias líneas y la fecha queda en el medio. Se arma una fila por cada fecha con todas las palabras que están a su altura.
function filasPorFecha(d){ const W=((d&&d.words)||[]).filter(w=>w.text&&w.text.trim()&&w.bbox); if(W.length<8) return ""; const cy=w=>(w.bbox.y0+w.bbox.y1)/2, hh=w=>w.bbox.y1-w.bbox.y0;
  const anchors=W.filter(w=>/^\(?\d{1,2}\s*[\/.\-]\s*\d{1,2}\s*[\/.\-]\s*\d{2,4}/.test(w.text)).sort((a,b)=>cy(a)-cy(b)); if(anchors.length<2) return "";
  const ys=anchors.map(cy); const gaps=ys.slice(1).map((y,i)=>y-ys[i]).filter(g=>g>8).sort((a,b)=>a-b); const med=gaps.length?gaps[Math.floor(gaps.length/2)]:60;
  const filas=anchors.map((a,i)=>{ const y=ys[i], lo=i?(ys[i-1]+y)/2:y-med/2, hi=i<anchors.length-1?(y+ys[i+1])/2:y+med/2;
    const ws=W.filter(w=>cy(w)>=lo&&cy(w)<hi).sort((p,q)=>cy(p)-cy(q)); const lineas=[]; ws.forEach(w=>{ const L=lineas[lineas.length-1]; if(L&&Math.abs(cy(w)-L.y)<0.6*Math.max(hh(w),20)) L.w.push(w); else lineas.push({y:cy(w),w:[w]}); });
    return lineas.map(L=>L.w.sort((p,q)=>p.bbox.x0-q.bbox.x0).map(w=>w.text).join(" ")).join(" "); });
  return filas.join("\n"); }

// ---- DNI: lectura sin etiquetas (cuando el OCR no ve las letras chicas de «Apellido», «Nombre»…) y zona de lectura mecánica (MRZ) del dorso ----
const DNI_BASURA=/(republica|argentina|mercosur|documento|nacional|identidad|nacionalidad|nationality|apellido|surname|nombre|name|sexo|sex|fecha|date|birth|nacimiento|emision|issue|vencimiento|expiry|tramite|ejemplar|domicilio|address|lugar|place|firma|signature|pulgar|huella|policia|federal|registro|personas|ministerio|interior|renaper)/;
function parseDNISinEtiquetas(texto){ const o={}; const L=String(texto).split(/\r?\n/).map(x=>x.replace(/[|_—–~'"“”`´^*•·\[\]{}()]+/g," ").replace(/\s+/g," ").trim()).filter(Boolean);
  const nombres=[]; L.forEach(ln=>{ const n=norm(ln); if(/\d/.test(ln)||ln.length<3||ln.length>40||DNI_BASURA.test(n)) return; const letras=ln.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g,""); if(letras.length<3||letras.length<ln.replace(/\s/g,"").length*0.9) return;
    const may=letras.replace(/[^A-ZÁÉÍÓÚÜÑ]/g,"").length; if(may<letras.length*0.7) return; if(ln.split(" ").every(w=>w.length<2)) return; nombres.push(ln.replace(/\s+/g," ")); });
  if(nombres[0]) o.apellido=nombres[0].toUpperCase(); if(nombres[1]) o.nombre=nombres[1].toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());
  for(const ln of L){ if(/\d{9,}/.test(ln.replace(/[.\s]/g,""))&&!/\d{1,2}[.\-]\d{3}[.\-]\d{3}/.test(ln)) continue; const m=/(?:^|\D)(\d{1,2}[.\-]\d{3}[.\-]\d{3})(?!\d)/.exec(ln); if(m){ o.dni=m[1].replace(/\D/g,""); break; } }
  if(!o.dni){ for(const ln of L){ const m=/^\W*(\d{8})\W*$/.exec(ln); if(m){ o.dni=m[1]; break; } } }
  const fechas=[]; L.forEach(ln=>{ const re=/(\d{1,2}\s*[\/.\-]\s*\d{1,2}\s*[\/.\-]\s*\d{4})|(\d{1,2}\s*[A-Za-z]{3}[A-Za-z]*\s*(?:\/\s*[A-Za-z]{3,}\s*)?\d{4})/g; let m; while((m=re.exec(ln))){ const f=fechaTextoALibre(m[0]); if(f) fechas.push(f); } });
  if(fechas.length) o.nac=fechas.sort()[0];
  for(const ln of L){ const m=/^\W*([MFX])\W*$/.exec(ln); if(m){ o.sexo=m[1]; break; } }
  return o; }
function parseMRZ(texto){ const o={}; const L=String(texto).split(/\r?\n/).map(x=>x.replace(/\s+/g,"").toUpperCase()).filter(x=>x.length>=10);
  const nm=L.find(x=>/^[A-Z]{2,}<<[A-Z<]{2,}$/.test(x.replace(/[^A-Z<]/g,""))&&x.indexOf("<<")>0&&!/^ID/.test(x)); if(nm){ const [ap,no]=nm.replace(/[^A-Z<]/g,"").split("<<"); o.apellido=ap.replace(/</g," ").trim(); o.nombre=(no||"").replace(/</g," ").trim().toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase()); }
  const l2=L.find(x=>/\d{6}\d?[MF<]\d{6}/.test(x)); if(l2){ const m=/(\d{2})(\d{2})(\d{2})\d?([MF<])/.exec(l2); if(m){ let y=+m[1]; y=y<=((hoy.getFullYear()+1)%100)?2000+y:1900+y; const f=fechaTextoALibre(m[3]+"/"+m[2]+"/"+y); if(f) o.nac=f; if(m[4]!=="<") o.sexo=m[4]; } }
  const l1=L.find(x=>/^IDARG\d{7,8}/.test(x)); if(l1){ const m=/^IDARG(\d{7,8})/.exec(l1); if(m) o.dni=m[1]; }
  return o; }
function prepararAdaptativo(c){ const w=c.width,h=c.height,x=c.getContext("2d",{willReadFrequently:true}); const im=x.getImageData(0,0,w,h),d=im.data; const g=new Float32Array(w*h); for(let i=0,j=0;i<d.length;i+=4,j++) g[j]=d[i]*0.299+d[i+1]*0.587+d[i+2]*0.114;
  const I=new Float64Array((w+1)*(h+1)); for(let yy=0;yy<h;yy++){ let fila=0; for(let xx=0;xx<w;xx++){ fila+=g[yy*w+xx]; I[(yy+1)*(w+1)+xx+1]=I[yy*(w+1)+xx+1]+fila; } }
  const r=Math.max(12,Math.round(Math.min(w,h)/24)); for(let yy=0;yy<h;yy++){ const y0=Math.max(0,yy-r),y1=Math.min(h-1,yy+r); for(let xx=0;xx<w;xx++){ const x0=Math.max(0,xx-r),x1=Math.min(w-1,xx+r); const s=I[(y1+1)*(w+1)+x1+1]-I[y0*(w+1)+x1+1]-I[(y1+1)*(w+1)+x0]+I[y0*(w+1)+x0]; const m=s/((x1-x0+1)*(y1-y0+1)); const v=g[yy*w+xx]<m*0.9?0:255; const k=(yy*w+xx)*4; d[k]=d[k+1]=d[k+2]=v; d[k+3]=255; } }
  x.putImageData(im,0,0); return c; }
function prepararGris(c){ const x=c.getContext("2d",{willReadFrequently:true}); const im=x.getImageData(0,0,c.width,c.height),d=im.data; const hist=new Uint32Array(256); for(let i=0;i<d.length;i+=4){ const v=(d[i]*0.299+d[i+1]*0.587+d[i+2]*0.114)|0; d[i]=v; hist[v]++; }
  const tot=d.length/4; let a=0,lo=0,hi=255; for(let v=0;v<256;v++){ a+=hist[v]; if(a>=tot*0.02){ lo=v; break; } } a=0; for(let v=255;v>=0;v--){ a+=hist[v]; if(a>=tot*0.02){ hi=v; break; } }
  const k=255/Math.max(30,hi-lo); for(let i=0;i<d.length;i+=4){ const v=Math.max(0,Math.min(255,(d[i]-lo)*k)); d[i]=d[i+1]=d[i+2]=v; d[i+3]=255; } x.putImageData(im,0,0); return c; }
// Endereza fotos inclinadas (monitor, papel): busca el ángulo en que las líneas de texto quedan más "apretadas" en filas.
function anguloInclinacion(c){ const k=Math.min(1,320/c.width); const w=Math.max(40,Math.round(c.width*k)), h=Math.max(40,Math.round(c.height*k)); const s=document.createElement("canvas"); s.width=w; s.height=h; const x=s.getContext("2d",{willReadFrequently:true}); x.drawImage(c,0,0,w,h); const d=x.getImageData(0,0,w,h).data; const g=new Float32Array(w*h); let m=0; for(let i=0,j=0;i<d.length;i+=4,j++){ g[j]=d[i]*0.299+d[i+1]*0.587+d[i+2]*0.114; m+=g[j]; } m/=g.length;
  const pts=[]; for(let j=0;j<g.length;j++) if(g[j]<m*0.72) pts.push([j%w,(j/w)|0]); if(pts.length<50) return 0; let mejor=0,bs=-1; const cx=w/2,cy=h/2;
  for(let a=-25;a<=25;a+=1){ const r=a*Math.PI/180, co=Math.cos(r), si=Math.sin(r); const filas=new Float32Array(h*2); for(const [px,py] of pts){ const y=Math.round((px-cx)*si+(py-cy)*co+cy); if(y>=0&&y<h*2) filas[y]++; } let sc=0; for(let i=0;i<filas.length;i++) sc+=filas[i]*filas[i]; if(sc>bs){ bs=sc; mejor=a; } } return mejor; }
function enderezar(c){ const a=anguloInclinacion(c); if(Math.abs(a)<1.5) return c; const r=-a*Math.PI/180; const n=document.createElement("canvas"); const w=c.width,h=c.height; n.width=Math.round(Math.abs(w*Math.cos(r))+Math.abs(h*Math.sin(r))); n.height=Math.round(Math.abs(w*Math.sin(r))+Math.abs(h*Math.cos(r))); const x=n.getContext("2d",{willReadFrequently:true}); x.fillStyle="#888"; x.fillRect(0,0,n.width,n.height); x.translate(n.width/2,n.height/2); x.rotate(r); x.drawImage(c,-w/2,-h/2); return n; }
const reducirCanvas=(c,k)=>{ const n=document.createElement("canvas"); n.width=Math.max(300,Math.round(c.width*k)); n.height=Math.max(300,Math.round(c.height*k)); const x=n.getContext("2d",{willReadFrequently:true}); x.fillStyle="#fff"; x.fillRect(0,0,n.width,n.height); x.drawImage(c,0,0,n.width,n.height); return n; };
const copiaCanvas=c=>{ const n=document.createElement("canvas"); n.width=c.width; n.height=c.height; n.getContext("2d",{willReadFrequently:true}).drawImage(c,0,0); return n; };
// Une lo leído en cada pasada: lo que una pasada no vio lo completa otra.
function camposDeTextoDNI(t){ const c=parseCamposTexto(t); const campos=Object.assign({},c.campos); const dudas=new Set(c.dudas);
  const pant=parsePantallaSalud(t); let pantalla=false;
  if(pant){ pantalla=true; for(const [k,v] of Object.entries(pant)){ if(k[0]==="_"||!v) continue; campos[k]=v; if(!(pant._seguro&&(k==="apellido"||k==="nombre"))) dudas.add(k); else dudas.delete(k); } }
  let sin=pant?{}:parseDNISinEtiquetas(t); const mrz=parseMRZ(t); if(!sin.dni&&!sin.nac) sin={}; // sin número ni fecha, un «nombre» suelto es casi seguro ruido
  if(sin.apellido&&![sin.apellido,sin.nombre||""].join(" ").split(/\s+/).filter(Boolean).every(w=>w.length>=3&&/[AEIOUÁÉÍÓÚaeiouáéíóú]/.test(w))){ delete sin.apellido; delete sin.nombre; }
  for(const [k,v] of Object.entries(Object.assign({},sin,mrz))){ if(v&&!campos[k]){ campos[k]=v; dudas.add(k); } }
  return {campos,dudas,pantalla,nomPant:!!(pant&&pant.apellido)}; }
const _puntosDNI=c=>["apellido","nombre","dni","nac","sexo"].filter(k=>c[k]).length;
async function ocrDNI(cv,t1,prog){ // t1: texto de la 1.ª pasada (la de siempre). Devuelve campos unidos de hasta 3 pasadas.
  const _ini=Date.now(); let u=camposDeTextoDNI(t1); const pasos=[c=>prepararGris(reducirCanvas(c,0.6)),c=>prepararGris(reducirCanvas(c,0.4)),c=>prepararOCR(reducirCanvas(c,0.4)),c=>prepararGris(reducirCanvas(enderezar(c),0.6)),c=>prepararAdaptativo(reducirCanvas(enderezar(c),0.7)),c=>prepararAdaptativo(reducirCanvas(c,0.6)),prepararAdaptativo,prepararGris]; const conf0=(window._ocrUltimo&&window._ocrUltimo.confidence)||50; u.conf={}; Object.keys(u.campos).forEach(k=>u.conf[k]=conf0); const completo=x=>_puntosDNI(x.campos)>=(x.pantalla?4:4)&&(!x.pantalla||(x.campos.domicilio&&x.campos.telefono));
  for(let i=0;i<pasos.length&&!completo(u)&&Date.now()-_ini<22000;i++){ try{ if(prog) prog("Probando otra forma de leer la imagen ("+(i+2)+" de "+(pasos.length+1)+")…"); const w=await ocrWorker(); const r=await w.recognize(pasos[i](copiaCanvas(cv))); const v=camposDeTextoDNI(r.data.text||"");
    if(v.pantalla) u.pantalla=true; const cf=r.data.confidence||0; const pNom=s=>String(s||"").split(/\s+/).filter(w=>w.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g,"").length>=3).join("").length; const nv=pNom((v.campos.apellido||"")+" "+(v.campos.nombre||"")), na=pNom((u.campos.apellido||"")+" "+(u.campos.nombre||""));
    if(v.campos.apellido&&((v.nomPant&&(!u.nomPant||nv>na+1))||!u.campos.apellido)){ u.campos.apellido=v.campos.apellido; if(v.campos.nombre) u.campos.nombre=v.campos.nombre; u.nomPant=u.nomPant||v.nomPant; u.dudas.add("apellido"); u.dudas.add("nombre"); }
    for(const [k,val] of Object.entries(v.campos)){ if(k==="apellido"||k==="nombre") continue; if(val&&(!u.campos[k]||(/^(domicilio|telefono)$/.test(k)&&cf>(u.conf[k]||0)+4&&val!==u.campos[k]))){ u.campos[k]=val; u.conf[k]=cf; u.dudas.add(k); } } }catch(e){} }
  return u; }

// ---- Pantalla de la historia clínica (Acuario / SISA «Registro Único de Información de Salud»): captura de celular o foto de monitor ----
function partirNombreApellido(tok){ tok=cortarPegados(tok); const PART=new Set(["DE","DEL","LA","LAS","LOS","SAN","SANTA","VAN","VON","DA","DAS","DO","MC","MAC","DI"]); const n=tok.length; if(n<=1) return {apellido:tok[0]||"",nombre:""};
  let k=n-1; while(k>1&&PART.has(tok[k-1])) k--; if(n===4&&k===3) k=2;
  return {apellido:tok.slice(k).join(" ").toUpperCase(),nombre:tok.slice(0,k).join(" ").toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase())}; }
function domicilioValido(d){ d=String(d||"").trim(); if(d.length<6) return false; const ok=d.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 .,:°ºª\-\/]/g,"").length; if(ok<d.length*0.88) return false; const pal=d.split(/\s+/).filter(w=>w.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]/g,"").length>=3); if(pal.length<2) return false; const cortas=d.split(/\s+/).filter(w=>w.length<=2).length; return cortas<=d.split(/\s+/).length*0.5; }
function parsePantallaSalud(texto){ const T=String(texto||""); const lineas=T.split(/\r?\n/).map(x=>x.replace(/\s+/g," ").trim()).filter(Boolean); let J=lineas.join(" ").replace(/(?<=\d)[lI|](?=\d)/g,"1").replace(/(?<=\d)[Oo](?=\d)/g,"0");
  const nj=norm(J); if(!/[dp]ocumento nacional|[dp]ireccion particular|obra soci|registro unico de inf|[dp]ocumento nacional de/.test(nj)&&!/fecha de [pn]acimiento.{0,40}\d{4}/.test(nj)) return null;
  const o={}; let m;
  if((m=/[dp]ocumento\s+nacional\s+de\s+\S{0,3}[dg]\w{0,2}ntidad\s*[:;.,]?\s*(\d[\d.\s]{5,13})/i.exec(J))||(m=/identidad\s*[:;.,]\s*(\d[\d.\s]{5,13})/i.exec(J))){ const d=m[1].replace(/\D/g,"").slice(0,8); if(d.length>=7) o.dni=d; }
  if((m=/[pn]acimiento\s*[:;.,]?\s*(\d{1,2}\s*[\/.\-]\s*\d{1,2}\s*[\/.\-]\s*\d{4})/i.exec(J))){ const f=fechaTextoALibre(m[1]); if(f) o.nac=f; }
  { let iD=J.search(/[dp]irecci[oó]n\s+particular/i); if(iD<0){ const mc=/\bcalle\s*[:;]/i.exec(J); if(mc) iD=mc.index; } if(iD>=0){ let r=J.slice(iD).replace(/^[dp]irecci[oó]n\s+particular\s*[:;!]?\s*/i,""); const cut=r.search(/\s*[tp]?el[eé]fono|\s*\.?efono|\s*e-?mail|\s*mail\b|sin conexi|datos\s+(materno|socio)/i); if(cut>=0) r=r.slice(0,cut);
      const e=r.search(/\b(calle|barrio|b°|manzana|mza|grupo|av\.|avenida|pasaje|psje|ruta|sector)\s*[:;]/i)>=0?r.search(/\b(calle|barrio|b°|manzana|mza|grupo|av\.|avenida|pasaje|psje|ruta|sector)\s*[:;]/i):r.search(/\bcalle\b/i); if(e>=0) r=r.slice(e); const fin=/^(.*?(?:,\s*SALTA(?:\s*,\s*[A-Za-zÁÉÍÓÚ]+)?))/i.exec(r); if(fin) r=fin[1]; r=r.slice(0,110);
      let d=r.replace(/^[^A-Za-z0-9ÁÉÍÓÚÑ]+/,"").replace(/^calle\s*[:;]?\s*/i,"").replace(/(\d)[%*|]/g,"$1").replace(/[\s.,;:]+$/,"").trim(); if(domicilioValido(d)) o.domicilio=d; } }
  if((m=/(?:[tp]el[eé]fono|\.?efono)\s*(?:celular|cetular|particular|laboral|fijo)?\s*[:;]?\s*([+(\s]*\d[\d\s()+*\-]{5,28})/i.exec(J))){ let tl=m[1].replace(/[+(\s]*\+?\s*54\s*\)?\s*/,"").replace(/[()+*]/g," ").replace(/\s+/g," ").trim(); if(tl.replace(/\D/g,"").length>=7) o.telefono=tl; }
  // Nombre: línea(s) grande(s) en MAYÚSCULAS arriba de «Documento Nacional de Identidad» (termina con «()»). Viene «NOMBRE APELLIDO». En el celular puede partirse en 2 líneas.
  const palabrasNombre=ln=>{ if(/\(\s*\)/.test(ln)) ln=ln.slice(0,ln.search(/\(\s*\)/)); const w=ln.replace(/\(.*?\)/g," ").split(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/).filter(x=>x.length>=2); while(w.length>1&&w[0]!==w[0].toUpperCase()) w.shift(); return w; };
  const esMay=w=>w===w.toUpperCase();
  const lineaNombre=(ln,max)=>{ const w=palabrasNombre(ln); if(!w.length||w.length>max||!w.every(esMay)||!w.every(x=>x.length>=3||/^(DE|DA|DI|DO|LA|EL)$/.test(x))||!w.some(x=>/[AEIOUÁÉÍÓÚ]/.test(x))||w.some(x=>/(.)\1\1/.test(x))) return null; return w; };
  let idx=lineas.findIndex(x=>/[dp]ocumento\s+nacional|\S?[dg]entidad\s*[:;]?/i.test(x)); if(idx<0) idx=lineas.findIndex(x=>/identidad/i.test(x));
  if(idx>0){ let anc=-1; for(let i=idx-1;i>=Math.max(0,idx-6);i--){ if(/\(\s*\)/.test(lineas[i])&&lineaNombre(lineas[i],4)){ anc=i; break; } }
    let tok=[]; if(anc>=0){ tok=lineaNombre(lineas[anc],4); let prev=0; for(let i=anc-1;i>=Math.max(0,anc-5)&&prev<2;i--){ const w=lineaNombre(lineas[i],2); if(w&&!/registro|informacion|salud|publica|nacional|obra|social/i.test(norm(lineas[i]))){ tok=w.concat(tok); prev++; } } }
    else { for(let i=idx-1;i>=Math.max(0,idx-4);i--){ if(lineas[i].replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g,"").length<2) continue; const w=lineaNombre(lineas[i],4); if(!w||/registro|informacion|salud|publica|nacional|obra|social|vacunas?|historial|turnos?|calendario/i.test(norm(lineas[i]))) break; tok=w.concat(tok); } }
    if(tok.length&&tok.length<=6){ const r=partirNombreApellido(tok); o.apellido=r.apellido; if(r.nombre) o.nombre=r.nombre; o._nombreCompleto=tok.join(" "); } }
  // Si ya hay un paciente con ese DNI, se usa su orden de apellido y nombre (sin duda)
  if(o.dni&&o._nombreCompleto){ const ex=(S.pacientes||[]).find(p=>p.dni===o.dni&&p.apellido&&p.nombre); if(ex){ const a=norm(ex.apellido+" "+ex.nombre).split(" ").sort().join(" "), b=norm(o._nombreCompleto).split(" ").sort().join(" "); if(a===b){ o.apellido=ex.apellido.toUpperCase(); o.nombre=ex.nombre; o._seguro=true; } } }
  return (o.dni||o.apellido||o.nac)?o:null; }

// ---- Listados impresos (pantalla o papel) con VARIAS personas: una fila = una persona ----
const VAC_PALABRAS=/\b(bcg|hepatitis|pentavalente|quintuple|triple|sabin|salk|neumo\w*|rotavirus|varicela|gripe|influenza|dosis|lote|meningo\w*|vph|dtp|covid|fiebre|dengue|sarampion|rubeola|refuerzo)\b/;
const ENCAB_LISTA=/\b(apellido|apellidos|nombres?|dni|documento|curso|grado|escuela|lista|nomina|fecha de nac\w*|domicilio|telefono|n°|nro|residentes?|geriatrico|hogar|observaciones?|firma|autorizacion)\b/;
function personasDeListado(texto,nom){ const out=[]; const L=String(texto||"").split(/\r?\n/).map(x=>x.replace(/[|¦_~]+/g," ").replace(/\s+/g," ").trim()).filter(Boolean);
  for(const raw of L){ const n=norm(raw); if(VAC_PALABRAS.test(n)) continue; const sinNum=raw.replace(/^\s*\d{1,3}\s*[\).\-]?\s+(?=[A-Za-zÁÉÍÓÚÑáéíóúñ])/,""); const q=parsearLinea(sinNum); if(!q||!q.apellido) continue;
    const letras=(q.apellido+" "+q.nombre).replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]/g,"").trim(); if(letras.replace(/\s/g,"").length<4) continue; if(ENCAB_LISTA.test(norm(letras))&&!q.dni) continue;
    if(!q.dni&&!q.nac) continue; if(q.dni&&(q.dni.length<7||q.dni.length>8)) continue; if(/\d/.test(q.apellido+q.nombre)) continue;
    const dudas=new Set(["apellido","nombre"]); const campos={apellido:q.apellido,nombre:q.nombre,dni:q.dni||"",nac:q.nac||""}; if(sinNum.includes(",")) dudas.delete("apellido"); if(q.nac) dudas.add("nac"); if(q.dni) dudas.add("dni");
    out.push({campos,dudas,vacunas:[],sueltas:[],fuentes:[nom],multi:true}); }
  return out; }

// ---- Pantalla de la historia clínica, 2.ª etapa: se ubica el bloque de datos, se recorta y se vuelve a leer ampliado (separa bien las palabras y los números) ----
const NOMBRES_COMUNES="ADRIAN,ALBERTO,ALEJANDRO,ALEJANDRA,ANA,ANDREA,ANDRES,ANGEL,ANTONIO,BEATRIZ,CARLOS,CARMEN,CLAUDIA,CRISTIAN,DANIEL,DANIELA,DARIO,DAVID,DIEGO,EDUARDO,ELENA,EMILIO,ERNESTO,ESTELA,FABIAN,FABIANA,FEDERICO,FELIPE,FERNANDO,FLORENCIA,FRANCISCO,GABRIEL,GABRIELA,GUSTAVO,HECTOR,HUGO,IGNACIO,IVAN,JAVIER,JORGE,JOSE,JUAN,JULIA,JULIO,LAURA,LEONARDO,LUCAS,LUCIA,LUIS,MANUEL,MARCELA,MARCELO,MARCOS,MARGARITA,MARIA,MARIANO,MARIO,MARTA,MARTIN,MATIAS,MAURICIO,MIGUEL,MONICA,NELSON,NICOLAS,NORMA,OSCAR,PABLO,PATRICIA,PAULA,PEDRO,RAFAEL,RAMON,RAUL,RICARDO,ROBERTO,ROSA,ROXANA,RUBEN,SANDRA,SANTIAGO,SERGIO,SILVIA,SOFIA,SUSANA,TOMAS,VANESA,VERONICA,VICTOR,VIVIANA,WALTER,YANINA".split(",");
function cortarPegados(tok){ const conocidos=new Set(NOMBRES_COMUNES); try{ (S.pacientes||[]).forEach(p=>String(p.nombre||"").toUpperCase().split(/\s+/).forEach(w=>{ if(w.length>=3) conocidos.add(w); })); }catch(e){}
  const out=[]; for(const w of tok){ let hecho=false; if(w.length>=9&&!conocidos.has(w)){ for(let i=3;i<=w.length-3&&!hecho;i++){ const a=w.slice(0,i), b=w.slice(i); if(conocidos.has(a)&&(conocidos.has(b)||b.length>=4)){ out.push(a,b); hecho=true; } } } if(!hecho) out.push(w); } return out; }
function arreglarPegado(v){ v=String(v||"").trim(); const T=v.split(/\s+/).filter(Boolean); if(!T.length) return {v,cambio:false,duda:false}; const sep=cortarPegados(T.map(x=>x.toUpperCase())); if(sep.length>T.length){ const r=[]; let i=0; T.forEach(w=>{ const n=cortarPegados([w.toUpperCase()]); let p=0; n.forEach(x=>{ r.push(w.slice(p,p+x.length)); p+=x.length; }); }); const f=r.map(x=>x.charAt(0).toUpperCase()+x.slice(1).toLowerCase()).join(" "); return {v:f,cambio:true,duda:true}; }
  return {v,cambio:false,duda:T.length===1&&T[0].length>=10}; }
function agruparLineasOCR(words){ const W=(words||[]).filter(w=>w&&w.text&&w.text.trim()&&w.bbox); const cy=w=>(w.bbox.y0+w.bbox.y1)/2, hh=w=>w.bbox.y1-w.bbox.y0; W.sort((a,b)=>cy(a)-cy(b)); const L=[];
  W.forEach(w=>{ const l=L[L.length-1]; if(l&&Math.abs(cy(w)-l.cy)<0.55*Math.max(hh(w),l.h)){ l.w.push(w); l.cy=(l.cy*(l.w.length-1)+cy(w))/l.w.length; l.h=Math.max(l.h,hh(w)); } else L.push({cy:cy(w),h:hh(w),w:[w]}); });
  return L.map(l=>{ l.w.sort((a,b)=>a.bbox.x0-b.bbox.x0); return {txt:l.w.map(w=>w.text).join(" "),x0:Math.min(...l.w.map(w=>w.bbox.x0)),x1:Math.max(...l.w.map(w=>w.bbox.x1)),y0:Math.min(...l.w.map(w=>w.bbox.y0)),y1:Math.max(...l.w.map(w=>w.bbox.y1)),h:l.h,w:l.w,xr:(()=>{ let r=l.w[0].bbox.x1; for(let i=1;i<l.w.length;i++){ if(l.w[i].bbox.x0-l.w[i-1].bbox.x1>5*l.h) break; r=l.w[i].bbox.x1; } return r; })()}; }); }
async function leerPantallaSalud(cv,prog){
  const w=await ocrWorker(); let k=Math.min(1,1000/cv.width), L=[], tq="", iDoc=-1; if(prog) prog("Paso 1 de 4: mirando la imagen…");
  for(const an of [1000,1700]){ k=Math.min(1,an/cv.width); const rq=await w.recognize(prepararGris(reducirCanvas(cv,k))); L=agruparLineasOCR(rq.data.words); tq=rq.data.text||"";
    iDoc=L.findIndex(l=>/[dp]ocument\w*\s+nacional|nacional\s+de\s+\S*ntidad|identidad\s*[:;]/i.test(l.txt)); if(iDoc>=0||k>=1||cv.width<=1000) break; if(prog) prog("Paso 1 de 4: mirando la imagen con más detalle…"); }
  if(iDoc<0){ // foto torcida: se endereza y se vuelve a mirar
    try{ const c2=enderezarCanvas(copiaCanvas(cv)); if(c2&&c2!==cv){ if(prog) prog("Enderezando la foto…"); for(const an of [1000,1700]){ const k2=Math.min(1,an/c2.width); const rq=await w.recognize(prepararGris(reducirCanvas(c2,k2))); const L2=agruparLineasOCR(rq.data.words); const i2=L2.findIndex(l=>/[dp]ocument\w*\s+nacional|nacional\s+de\s+\S*ntidad|identidad\s*[:;]/i.test(l.txt)); if(i2>=0){ cv=c2; k=k2; L=L2; tq=rq.data.text||""; iDoc=i2; break; } } } }catch(e){} }
  if(iDoc<0){ // captura que muestra solo la tabla de vacunas (sin los datos de la persona): se lee fila por fila
    try{ const iT=L.findIndex(l=>/vacunas?\s+dosis|dosis\s+fecha|fecha\s+op\b|prestador/i.test(l.txt)); if(iT>=0){ const tx=arreglarDosisOCR(await textoTablaPorBandas(cv,w,Math.max(0,L[iT].y0/k-8),prog)); await w.setParameters({tessedit_pageseg_mode:"3"}); const vb=tx?parseTablaAcuario(tx):[]; if(vb.length>=3) return {quick:tq,campos:null,vacunasBanda:vb,textoBanda:tx}; } }catch(e){ try{ await w.setParameters({tessedit_pageseg_mode:"3"}); }catch(_){} }
    return {quick:tq,campos:null}; }
  let iFin=L.findIndex((l,i)=>i>iDoc&&/e-?mail|mail\s+part|@/i.test(l.txt)); if(iFin<0) iFin=L.findIndex((l,i)=>i>iDoc&&/efono/i.test(l.txt)); if(iFin<0) iFin=Math.min(L.length-1,iDoc+7); iFin=Math.min(L.length-1,iFin+0);
  const iIni=Math.max(0,iDoc-3); const zona=L.slice(iIni,iFin+1); const marg=Math.round(8/k);
  let x0=Math.max(0,Math.floor(Math.min(...zona.map(l=>l.x0))/k)-marg), x1=Math.min(cv.width,Math.ceil(Math.max(...zona.map(l=>l.xr))/k)+marg), y0=Math.max(0,Math.floor(zona[0].y0/k)-marg), y1=Math.min(cv.height,Math.ceil(zona[zona.length-1].y1/k)+marg);
  const hs=L.slice(iDoc,iFin+1).map(l=>l.h).sort((a,b)=>a-b); const hFull=(hs[Math.floor(hs.length/2)]||20)/k; const hChica=(hs[Math.floor(hs.length*0.2)]||20)/k; /* hChica: las letras chicas (dirección y teléfono). Si solo se mide con las grandes, esas líneas quedan diminutas y no se leen: por eso hay una pasada más con su propia escala */ const s=Math.max(0.8,Math.min(2.5,36/Math.max(8,hFull))); const sCh=Math.max(0.8,Math.min(2.5,36/Math.max(8,hChica)));
  const cw=x1-x0, ch=y1-y0; if(cw<100||ch<60) return {quick:tq,campos:null};
  const mk=(sc=s)=>{ const c=document.createElement("canvas"); c.width=Math.round(cw*sc); c.height=Math.round(ch*sc); const x=c.getContext("2d",{willReadFrequently:true}); x.fillStyle="#fff"; x.fillRect(0,0,c.width,c.height); x.drawImage(cv,x0,y0,cw,ch,0,0,c.width,c.height); return c; };
  let u=null, texto="", tablaTxt="", bandaTxt="", dniC=[], tablasTxt=[], tablasWords=[]; const mk2=(X0,Y0,W0,H0,ss)=>{ const c=document.createElement("canvas"); c.width=Math.max(8,Math.round(W0*ss)); c.height=Math.max(8,Math.round(H0*ss)); const x=c.getContext("2d",{willReadFrequently:true}); x.fillStyle="#fff"; x.fillRect(0,0,c.width,c.height); x.drawImage(cv,X0,Y0,W0,H0,0,0,c.width,c.height); return c; };
  try{ await w.setParameters({tessedit_pageseg_mode:"6"});
    for(const [i,[f,esc]] of [[prepararGris,s],[prepararAdaptativo,s],...(sCh>s*1.15?[[prepararGris,sCh]]:[])].entries()){ if(prog) prog(i?"Paso 3 de 4: reforzando la lectura…":"Paso 2 de 4: leyendo los datos ampliados…"); const r=await w.recognize(f(mk(esc))); const v=camposDeTextoDNI(r.data.text||""); texto=texto||(r.data.text||""); if(i===2&&r.data.text) texto+="\n"+r.data.text;
      if(v.campos&&v.campos.dni) dniC.push(v.campos.dni);
      if(!u) u=v; else { for(const [kk,val] of Object.entries(v.campos)){ if(val&&!u.campos[kk]){ u.campos[kk]=val; u.dudas.add(kk); } } }
      if(u.pantalla&&u.campos.apellido&&u.campos.dni&&u.campos.nac&&(u.campos.domicilio||u.campos.telefono)) break; }
    // Dirección y teléfono: si siguen sin leerse, se recorta SOLO ese bloque (entre «Número de Afiliado» y «Email») y se lee ampliado, con su propio tamaño de letra
    if(!u||!u.campos.domicilio||!u.campos.telefono||puntosDom(u.campos.domicilio)<3){ try{
      let iA=L.findIndex((l,i)=>i>iDoc&&/afiliad/i.test(l.txt)); if(iA<0) iA=L.findIndex((l,i)=>i>iDoc&&/obra\s*soc/i.test(l.txt));
      if(iA>=0){ let iB=L.findIndex((l,i)=>i>iA&&/e-?mail|mail\s*part|sin\s*conexi/i.test(l.txt)); if(iB<0) iB=Math.min(L.length,iA+5);
        const fil=L.slice(iA+1,iB).filter(l=>l.txt.replace(/\s/g,"").length>=3);
        if(fil.length&&fil.length<=6){ if(prog) prog("Leyendo la dirección y el teléfono…"); const pd=Math.round(8/k), bx0=Math.max(0,Math.floor(Math.min(...fil.map(l=>l.x0))/k)-pd), bx1=Math.min(cv.width,Math.ceil(Math.max(...fil.map(l=>l.xr))/k)+pd), by0=Math.max(0,Math.floor(Math.min(...fil.map(l=>l.y0))/k)-pd), by1=Math.min(cv.height,Math.ceil(Math.max(...fil.map(l=>l.y1))/k)+pd);
          const hh=fil.map(l=>l.h).sort((a,b)=>a-b)[Math.floor(fil.length/2)]/k, sb=Math.max(1,Math.min(4,40/Math.max(8,hh)));
          await w.setParameters({tessedit_pageseg_mode:"6"});
          for(const f of [prepararGris,prepararAdaptativo]){ const r=await w.recognize(f(mk2(bx0,by0,bx1-bx0,by1-by0,sb))); const tx=r.data.text||""; texto+="\n"+tx;
            const pp=parsePantallaSalud("Documento Nacional de Identidad: 00000000\nDirección Particular:\n"+tx); if(pp){ if(!u) u={campos:{},dudas:new Set(),pantalla:true}; for(const kk of ["domicilio","telefono"]){ if(pp[kk]&&(!u.campos[kk]||(kk==="domicilio"&&puntosDom(pp[kk])>puntosDom(u.campos[kk])))){ u.campos[kk]=pp[kk]; u.dudas.add(kk); } } }
            if(u&&u.campos.domicilio&&u.campos.telefono&&puntosDom(u.campos.domicilio)>=3) break; } } } }catch(e){} }
    // DNI: se relee solo el número, ampliado, y se vota dígito por dígito
    const numW=(()=>{ for(let j=iDoc;j<Math.min(L.length,iDoc+3);j++){ const x=L[j].w.find(x=>{ const d=String(x.text||"").replace(/\D/g,""); return d.length>=7&&d.length<=9; }); if(x) return x; } return null; })();
    if(numW){ try{ const bb=numW.bbox, pad=Math.round(6/k), cx0=Math.max(0,Math.floor(bb.x0/k)-pad), cx1=Math.min(cv.width,Math.ceil(bb.x1/k)+pad), cy0=Math.max(0,Math.floor(bb.y0/k)-pad), cy1=Math.min(cv.height,Math.ceil(bb.y1/k)+pad); const ss=Math.max(1,Math.min(4,70/Math.max(8,cy1-cy0)));
      await w.setParameters({tessedit_pageseg_mode:"7",tessedit_char_whitelist:"0123456789"});
      const intentos=[[prepararGris,1],[prepararAdaptativo,1],[prepararGris,0.65],[prepararGris,1.5],[prepararAdaptativo,0.8]]; for(let ii=0;ii<intentos.length;ii++){ if(ii===2){ const dd=dniC.filter(d=>d.length>=7); if(dd.length>=2&&dd.slice(-2)[0]===dd.slice(-1)[0]) break; } const [f,ks]=intentos[ii]; const r=await w.recognize(f(mk2(cx0,cy0,cx1-cx0,cy1-cy0,Math.max(0.6,ss*ks)))); const d=String(r.data.text||"").replace(/\D/g,""); if(d.length>=7&&d.length<=8) dniC.push(d); }
      await w.setParameters({tessedit_char_whitelist:""}); }catch(e){ try{ await w.setParameters({tessedit_char_whitelist:""}); }catch(_){} } }
    const q=parsePantallaSalud(tq); if(q&&q.dni) dniC.push(q.dni);
    // Dirección y teléfono: si la lectura ampliada no los trajo, se toman de la primera lectura de TODA la imagen (ahí sí aparecían)
    { const qq=camposDeTextoDNI(tq).campos; if(!u) u={campos:{},dudas:new Set(),pantalla:true}; for(const kk of ["domicilio","telefono"]){ if(!u.campos[kk]&&qq[kk]){ u.campos[kk]=qq[kk]; u.dudas.add(kk); } } }
    if(dniC.length){ const cnt={}; dniC.forEach(d=>cnt[d.length]=(cnt[d.length]||0)+1); const len=+Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]||b-a)[0]; const C=dniC.filter(d=>d.length===len); let r=""; for(let i=0;i<len;i++){ const c2={}; C.forEach(d=>c2[d[i]]=(c2[d[i]]||0)+1); r+=Object.keys(c2).sort((a,b)=>c2[b]-c2[a])[0]; }
      if(!u) u={campos:{},dudas:new Set(),pantalla:false}; u.campos.dni=r; const exacto=C.filter(d=>d===r).length; if(exacto<2||exacto<dniC.length*0.5||len<7){ u.dudas.add("dni"); u.notas=Object.assign(u.notas||{},{dni:"verificá el DNI"}); } else u.dudas.delete("dni"); }
    // Tabla de vacunas (Acuario «Vacunas»): se recorta lo que está debajo de los datos y se lee ampliado
    const iTab=L.findIndex((l,i)=>i>iDoc&&/vacunas?\s+dosis|dosis\s+fecha|fecha\s+op\b|prestador/i.test(l.txt)); const yIni=iTab>=0?L[iTab].y0/k:(L[iFin].y1/k+marg);
    if(cv.height-yIni>=Math.max(120,cv.height*0.12)){ if(prog) prog("Paso 4 de 4: leyendo la tabla de vacunas…"); await w.setParameters({tessedit_pageseg_mode:"3"}); const ty0=Math.max(0,Math.floor(yIni-marg)); const ss=Math.max(0.8,Math.min(2,2400/cv.width,s)); for(const f of [prepararGris,prepararAdaptativo]){ const r=await w.recognize(f(mk2(0,ty0,cv.width,cv.height-ty0,ss))); const filas=agruparLineasOCR(r.data.words).map(l=>l.txt).join("\n"); if(/dosis|lote/i.test(filas)){ tablasTxt.push(filas); tablasWords.push(r.data.words||[]); } } tablaTxt=tablasTxt.join("\n"); try{ bandaTxt=arreglarDosisOCR(await textoTablaPorBandas(cv,w,yIni-marg,prog)); }catch(e){ bandaTxt=""; } }
  }finally{ try{ await w.setParameters({tessedit_pageseg_mode:"3",tessedit_char_whitelist:""}); }catch(e){} }
  let vacunas=[]; if(tablaTxt){ const vistos=new Map(); for(const tx of [texto,...tablasTxt]) for(const v of parseTablaAcuario(tx)){ const kk=[v.vac,v.dosis,v.fecha].join("|"); const ya=vistos.get(kk); if(!ya){ vistos.set(kk,v); vacunas.push(v); } else if(!ya.lote&&v.lote){ vacunas[vacunas.indexOf(ya)]=v; vistos.set(kk,v); } } if(!vacunas.length) vacunas=parseVacunasTexto(tablaTxt).vacunas;
    try{ let mejor=[]; for(const ws of tablasWords){ const g=tablaAcuarioGeom(ws); if(g.length>mejor.length) mejor=g; } if(mejor.length>=3&&mejor.length>=vacunas.length) vacunas=mejor; }catch(e){} }
  if(bandaTxt){ const vb=parseTablaAcuario(bandaTxt); const res=arr=>arr.filter(v=>v.vac).length; if(vb.length>=3&&(vb.length>vacunas.length||res(vb)>res(vacunas))) vacunas=vb; }
  return {quick:tq,campos:u?u.campos:null,dudas:u?u.dudas:new Set(),notas:u&&u.notas||{},pantalla:!!(u&&u.pantalla),texto:texto+(tablaTxt?"\n"+tablaTxt:"")+(bandaTxt?"\n"+bandaTxt:""),pantallaVista:true,vacunas}; }
// Qué tan limpia salió una dirección leída (para quedarse con la mejor lectura): termina en SALTA/CAPITAL y casi todas las palabras son normales
function puntosDom(d){ d=String(d||"").trim(); if(!d) return -9; const T=d.split(/\s+/); let p=/(salta|capital)\W*$/i.test(d)?3:0; T.forEach(w=>{ if(/^(?:[A-Za-zÁÉÍÓÚÑáéíóúñ°.:,]{2,}|\d{1,5}[.,]?|[A-Za-zÁÉÍÓÚÑ]\d{0,3}[.:]?)$/.test(w)) p+=0.3; else p-=1.5; }); return Math.round(p*10)/10; }
// Lotes: si el lote tiene números, una «O» pegada a un número es un cero (F01, no FO1); una «I» o «l» también es un 1.
function arreglarLote(t){ t=String(t||""); if(!/\d/.test(t)) return t; return t.replace(/(?<=\d)[OQ](?=[\dA-Z]|$)|(?<=[A-Z])[OQ](?=\d)|^[OQ](?=\d)/g,"0").replace(/(?<=\d)[Il](?=\d)/g,"1"); }
// Dosis con el número mal leído («Tra Dosis», «Zda Dosis»)
function arreglarDosisOCR(t){ return String(t||"").replace(/dos[l1!|]s\b/gi,"Dosis").replace(/\b[TtIil!|1]\s*ra\s*dosis/gi,"1ra Dosis").replace(/\b[Zz2]\s*da\s*dosis/gi,"2da Dosis").replace(/\b[3B]\s*ra\s*dosis/gi,"3ra Dosis").replace(/\b[4A]\s*ta\s*dosis/gi,"4ta Dosis"); }
// La tabla de Acuario tiene filas con fondo blanco y celeste alternadas: leída entera, el OCR se saltea las celestes.
// Acá se detecta cada fila por el color de fondo, se recorta, se le saca el fondo y se lee de a una (así se leen todas, con el nombre de la vacuna incluido).
function bandasDeFilas(cv,yIni){ const W=cv.width, y0=Math.max(0,Math.floor(yIni)), H=cv.height-y0; if(H<40) return []; const x=cv.getContext("2d",{willReadFrequently:true}); const d=x.getImageData(0,y0,W,H).data; const med=a=>{ a.sort((p,q)=>p-q); return a[a.length>>1]; };
  const col=[]; for(let y=0;y<H;y++){ const R=[],G=[],B=[]; for(let xx=0;xx<W;xx+=4){ const i=(y*W+xx)*4; R.push(d[i]); G.push(d[i+1]); B.push(d[i+2]); } col.push([med(R),med(G),med(B)]); }
  const dist=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]); const lum=c=>0.299*c[0]+0.587*c[1]+0.114*c[2];
  const bandas=[]; let ini=0, ref=col[0], fuera=0; for(let y=1;y<=H;y++){ const dife=y<H&&dist(col[y],ref)>=40; if(dife) fuera++; else fuera=0; if(y===H||fuera>=3){ const fin=y===H?y-1:y-3; if(fin-ini>=14){ const c=col[ini+Math.floor((fin-ini)/2)]; bandas.push({y0:y0+ini,y1:y0+fin,c,lum:lum(c)}); } ini=y===H?y:y-2; ref=col[Math.min(H-1,ini+3)]||col[ini]; fuera=0; } }
  return bandas.filter(b=>b.lum>=165); }
async function textoTablaPorBandas(cv,w,yIni,prog){ const B=bandasDeFilas(cv,yIni); if(B.length<3) return ""; if(prog) prog("Leyendo la tabla de vacunas fila por fila…"); const out=[];
  const leer=async(b,sc,psm)=>{ const h=b.y1-b.y0+1; const c=document.createElement("canvas"); const mar=14; c.width=Math.round(cv.width*sc)+mar*2; c.height=Math.round(h*sc)+mar*2; const g=c.getContext("2d",{willReadFrequently:true}); g.fillStyle="#fff"; g.fillRect(0,0,c.width,c.height); g.imageSmoothingQuality="high"; g.drawImage(cv,0,b.y0,cv.width,h,mar,mar,c.width-mar*2,c.height-mar*2);
    const im=g.getImageData(0,0,c.width,c.height), dd=im.data, k=255/Math.max(120,b.lum); for(let i=0;i<dd.length;i+=4){ const v=Math.min(255,(dd[i]*0.299+dd[i+1]*0.587+dd[i+2]*0.114)*k); dd[i]=dd[i+1]=dd[i+2]=v; dd[i+3]=255; } g.putImageData(im,0,0);
    await w.setParameters({tessedit_pageseg_mode:psm}); const r=await w.recognize(c); return String(r.data.text||"").split(/\r?\n/).map(z=>z.trim()).filter(Boolean).join("\n"); };
  const puntos=t=>(/\d{1,2}\s*[\/.\-]\s*\d{1,2}\s*[\/.\-]\s*\d{4}/.test(t)?1:0)+(/lote/i.test(t)?1:0)+(/\(/.test(t)?1:0);
  for(const b of B){ const h=b.y1-b.y0+1; if(h<14||h>400) continue; const sc=Math.max(1,Math.min(4,100/h)); let mejor="", pm=-1;
    for(const [f,psm] of [[1,"6"],[0.75,"6"],[1.3,"6"],[1,"4"]]){ const t=await leer(b,sc*f,psm); const pt=puntos(t); if(pt>pm){ mejor=t; pm=pt; } if(pt>=3) break; }
    if(mejor) out.push(mejor); }
  return out.join("\n=====\n"); }
// Vacuna de una fila de la tabla: manda lo que dice la columna del nombre; la descripción de abajo solo si el nombre no alcanza; nunca por una sigla suelta (FA) ni por parecido débil.
function vacTabla(nomTxt,par){ const nt=nomTxt.replace(/[^A-Za-z]/g,"").length>=3?nomTxt:""; const fz=t=>norm(t).replace(/\bn[eo]u?m[a-z0-9]{2,9}ic[ao]\b/,"neumococica");
  let r=nt?vacResolver(fz(nt)):{estado:"nada",vac:"",cands:[],hits:[],nota:""};
  if(r.estado!=="ok"&&par){ const r2=vacResolver(fz((nt?nt+" | ":"")+par)); if(r2.estado==="ok"||r.estado==="nada") r=r2; }
  if(r.estado==="ok"&&r.vac==="Fiebre Amarilla"&&!/fiebre|amarill/.test(norm(nt+" "+par))) r={estado:"amb",vac:"",cands:["Fiebre Amarilla"],hits:r.hits,nota:"no estoy seguro de que sea fiebre amarilla. Elegila vos"};
  return r; }
function parseTablaAcuario(texto){ const L=String(texto).split(/\r?\n/).map(x=>x.replace(/\s+/g," ").trim()).filter(Boolean); const out=[]; const reF=/(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{4})/;
  for(let i=0;i<L.length;i++){ const ln=L[i].replace(/(?<=\d)[Oo](?=[\d\/])/g,"0").replace(/(?<=[\d\/])[Oo](?=\d)/g,"0"); const fm=reF.exec(ln); if(!fm) continue; const n=norm(ln); if(!/dosis|refuerzo|unica|adicional/.test(n)) continue; const f=fechaTextoALibre(fm[0]); if(!f||f>iso(hoy)) continue;
    const antes=ln.slice(0,fm.index); const nomTxt=antes.replace(/\s*(\d+\s*[a-zº°]{0,3}\s*)?dosis.*$/i,"").replace(/\s*(refuerzo|adicional).*$/i,"").trim(); const sig=[]; for(let j=i+1;j<=i+2&&j<L.length&&L[j]!=="=====";j++){ if(!reF.test(L[j])) sig.push(L[j]); } const nxt=sig.join(" ");
    const par=(sig.find(x=>/^\(/.test(x))||"").replace(/lote.*$/i,"").trim(); const r=vacTabla(nomTxt,par); let d=dosisDeLinea(norm(antes)); const mL=/lote\s*[:;.]?\s*([A-Za-z0-9][A-Za-z0-9\-\/.]{2,24})/i.exec(ln.slice(fm.index)+" "+nxt); const lo=mL?arreglarLote(mL[1].replace(/[.\-]+$/,"").toUpperCase()):"";
    const duda=[]; if(r.estado!=="ok") duda.push(r.nota||"revisá la vacuna"); else if(r.nota) duda.push(r.nota); if(!d) duda.push("no dice la dosis"); if(!lo) duda.push("no leí el lote"); else if(!/\d/.test(lo)||lo.length<3) duda.push("revisá el lote");
    out.push({vac:r.estado==="nada"?"":r.vac,cands:r.cands,dosis:d,fecha:f,lote:lo,vacunador:"",cond:"",duda,raw:ln}); }
  return out; }
// Código de barras PDF417 del dorso del DNI argentino
async function leerPDF417(canvas){
  if("BarcodeDetector" in window){ try{ const d=new BarcodeDetector({formats:["pdf417"]}); const r=await d.detect(canvas); if(r.length&&r[0].rawValue) return r[0].rawValue; }catch(e){} }
  try{ if(!window.ZXing) await cargarScript(OCR_BASE+"/zxing.min.js");
    const hints=new Map(); hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS,[ZXing.BarcodeFormat.PDF_417]); hints.set(ZXing.DecodeHintType.TRY_HARDER,true);
    const rd=new ZXing.MultiFormatReader(); rd.setHints(hints);
    const _t0=Date.now(); for(const esc of [1,0.7,0.5,0.35]) for(const rot of [0,180,90,270]){ if(Date.now()-_t0>4000) break; const w=Math.round(canvas.width*esc), h=Math.round(canvas.height*esc); const t=document.createElement("canvas"); const gir=rot%180!==0; t.width=gir?h:w; t.height=gir?w:h;
      const x=t.getContext("2d",{willReadFrequently:true}); x.fillStyle="#fff"; x.fillRect(0,0,t.width,t.height); x.translate(t.width/2,t.height/2); x.rotate(rot*Math.PI/180); x.drawImage(canvas,-w/2,-h/2,w,h);
      try{ const src=new ZXing.HTMLCanvasElementLuminanceSource(t); const r=rd.decode(new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(src))); if(r&&r.getText()) return r.getText(); }catch(e){} }
  }catch(e){ if(/internet/.test(e.message)) throw e; }
  return null; }
const MESES3={ene:1,feb:2,mar:3,abr:4,may:5,jun:6,jul:7,ago:8,sep:9,set:9,oct:10,nov:11,dic:12};
function fechaTextoALibre(s){ s=String(s||"").trim(); let m=/(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{2,4})/.exec(s); let d,mo,y;
  if(m){ d=+m[1]; mo=+m[2]; y=+m[3]; } else { m=/(\d{1,2})\s*([A-Za-z]{3})[A-Za-z]*\s*(?:\/\s*[A-Za-z]{3,}\s*)?(\d{4})/.exec(s); if(!m||!MESES3[norm(m[2])]) return ""; d=+m[1]; mo=MESES3[norm(m[2])]; y=+m[3]; }
  if(y<100) y=y<=((hoy.getFullYear()+1)%100)?2000+y:1900+y; if(mo<1||mo>12||d<1||d>31||y<1900||y>hoy.getFullYear()+1) return "";
  const t=new Date(y,mo-1,d); if(t.getMonth()!==mo-1) return ""; return iso(t); }
function parseDNIcodigo(t){ const a=String(t).split("@").map(x=>x.trim()); const o={}; const i=a.findIndex((x,k)=>k>=2&&/^[MFX]$/.test(x)&&/^\d{7,8}$/.test(a[k+1]||""));
  if(i>=2){ o.apellido=a[i-2]; o.nombre=a[i-1]; o.sexo=a[i]; o.dni=a[i+1]; const f=a.slice(i+2).find(x=>/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(x)); if(f) o.nac=fechaTextoALibre(f); }
  else { const d=a.find(x=>/^\d{7,8}$/.test(x)); if(d) o.dni=d; const sx=a.find(x=>/^[MFX]$/.test(x)); if(sx) o.sexo=sx; const f=a.find(x=>/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(x)); if(f) o.nac=fechaTextoALibre(f);
    const nom=a.filter(x=>/^[A-ZÁÉÍÓÚÑ ]{2,}$/.test(x)&&!/ARGENTIN/.test(x)); if(nom[0]) o.apellido=nom[0]; if(nom[1]) o.nombre=nom[1]; }
  if(o.apellido) o.apellido=o.apellido.toUpperCase(); if(o.nombre) o.nombre=o.nombre.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());
  return (o.dni||o.apellido)?o:null; }
// Etiquetas de datos del paciente en un texto (DNI de frente y dorso, historia clínica, carnet)
function parseCamposTexto(texto){ const L=String(texto).split(/\r?\n/).map(x=>x.replace(/\s+/g," ").trim()).filter(Boolean); const o={}; const dud=new Set();
  const val=(i,re)=>{ const m=re.exec(L[i]); let v=m?m[m.length-1].replace(/^[\s:\-–|]+/,"").trim():""; if(!v&&L[i+1]&&!/^[A-Za-zÁÉÍÓÚñ ]{3,40}[:]/.test(L[i+1])) v=L[i+1]; return v.replace(/\s*\/\s*[A-Za-z ]+$/,"").trim(); };
  L.forEach((ln,i)=>{ const n=norm(ln);
    let m;
    if(!o.apellido&&/^(apellidos?|surname)\b/.test(n)&&!/^apellidos? (y|,) ?nombre/.test(n)){ o.apellido=val(i,/^(?:apellidos?|surname)[^:]*[:]?\s*(.*)$/i); dud.add("apellido"); }
    else if(/^(apellido y nombre|apellido y nombres|paciente|nombre y apellido|apellido, nombre)\b/.test(n)){ const v=val(i,/^[^:]*:\s*(.*)$/); if(v){ if(v.includes(",")){ const [ap,no]=v.split(","); o.apellido=ap.trim(); o.nombre=no.trim(); } else { const p=v.split(" "); if(/^nombre y apellido/.test(n)){ o.nombre=p.slice(0,-1).join(" "); o.apellido=p.slice(-1)[0]; } else { o.apellido=p[0]; o.nombre=p.slice(1).join(" "); } dud.add("apellido"); dud.add("nombre"); } } }
    else if(!o.nombre&&/^(nombres?|name)\b/.test(n)){ o.nombre=val(i,/^(?:nombres?|name)[^:]*[:]?\s*(.*)$/i); dud.add("nombre"); }
    if(!o.dni&&(m=/(?:dni|d\.n\.i\.?|documento|n[uú]mero de documento|nro\.? doc\w*|doc\.?)[^0-9]{0,30}(\d{1,2}[\.\s]?\d{3}[\.\s]?\d{3})/i.exec(ln))){ o.dni=m[1].replace(/\D/g,""); dud.add("dni"); }
    else if(!o.dni&&/^(documento|dni|d\.n\.i)\b/.test(n)&&!/nacional de identidad/.test(n)&&(m=/^\W*(\d{1,2}[\.\s\-]?\d{3}[\.\s\-]?\d{3})\W*$/.exec(L[i+1]||""))){ o.dni=m[1].replace(/\D/g,""); dud.add("dni"); }
    if(!o.nac&&/(nacimiento|f\. ?nac|birth|nac\.)/.test(n)){ const f=fechaTextoALibre(ln)||fechaTextoALibre(L[i+1]||""); if(f){ o.nac=f; dud.add("nac"); } }
    if(!o.sexo&&(m=/\b(?:sexo|sex)\b[^A-Za-z]{0,6}(masculino|femenino|[MFX])\b/i.exec(ln))){ o.sexo=/^m/i.test(m[1])?"M":/^f/i.test(m[1])?"F":"X"; dud.add("sexo"); }
    else if(!o.sexo&&/^(sexo|sex)\b/.test(n)&&(m=/^\W*(masculino|femenino|[MFX])\W*$/i.exec(L[i+1]||""))){ o.sexo=/^m/i.test(m[1])?"M":/^f/i.test(m[1])?"F":"X"; dud.add("sexo"); }
    if(!o.domicilio&&/^(domicilio|direcci[oó]n|dom\.)\b/.test(n)){ const v=val(i,/^[^:]*:?\s*(.*)$/); if(v){ o.domicilio=v; dud.add("domicilio"); } }
    if(!o.telefono&&(m=/(?:tel[eé]fono|tel\.?|celular|cel\.?)[^0-9+]{0,12}([0-9][0-9 \-]{6,})/i.exec(ln))){ o.telefono=m[1].trim(); dud.add("telefono"); } });
  if(o.apellido) o.apellido=o.apellido.toUpperCase(); return {campos:o,dudas:dud}; }
// Vacunas en un texto: una línea con fecha + nombre de vacuna (o la vacuna de una línea anterior si la fila viene sin nombre)
// Tabla de equivalencias de siglas y nombres (historia clínica, SISA, carnet). Se lee en este orden y cada pedazo reconocido se "consume".
// [patrón, vacuna de la app (null = existe pero la app no la tiene), familia, candidatas si es genérica, etiqueta, aviso suave]
const V_TV="Triple Viral",V_DV="Doble Viral",V_HB="Hepatitis B",V_HA="Hepatitis A",V_Q="Quintuple",V_N13="Neumococo Conjugada VCN 13",V_N20="Neumococo Conjugada VCN 20",V_N23="Neumococo Polisacárida 23",V_TBC="Triple Bacteriana Celular",V_TBA="Triple Bacteriana Acelular",V_DB="Doble Bacteriana",V_MEN="Meningocócica Tetravalente Conjugada",V_SALK="IPV SALK",V_SABIN="Sabín (OPV)";
const SIGLAS_VAC=[
 [/sextuple|hexavalente|\bhexa\b|dtpa ?-? ?(?:ipv|vpi) ?-? ?hib ?-? ?hb/g,null,"hexa",0,"Sextuple / Hexavalente"],
 [/quintuple|penta ?valente|\bpenta\b|\bpen\b|dtp ?-? ?hib ?-? ?hb|dtp ?-? ?hb ?-? ?hib|cuadruple/g,V_Q,"quin"],
 [/\b(?:vc ?n? ?-? ?13|pcv ?-? ?13|vpc ?-? ?13|prevenar ?-? ?13)\b|neumoc\w*[^|]{0,30}\b13\b/g,V_N13,"neumo"],
 [/\b(?:vc ?n? ?-? ?20|pcv ?-? ?20|vpc ?-? ?20|prevenar ?-? ?20)\b|apexxnar|neumoc\w*[^|]{0,30}\b20\b/g,V_N20,"neumo"],
 [/\b(?:vc ?n? ?-? ?15|pcv ?-? ?15|vpc ?-? ?15)\b|vaxneuvance|neumoc\w*[^|]{0,30}\b15\b/g,null,"neumo",0,"Neumococo conjugada 15 (VCN 15)"],
 [/\b(?:np ?-? ?23|vpn ?-? ?23|ppsv ?-? ?23|vnp ?-? ?23|vpp ?-? ?23)\b|polisac\w*|neumoc\w*[^|]{0,30}\b23\b/g,V_N23,"neumo"],
 [/neumoc\w*|\bneumo\b|prevenar|\bvc ?n\b|\bpcv\b|\bvpc\b|\bvc\b/g,undefined,"neumo",[V_N13,V_N20],"Neumocócica","",V_N20],
 [/mening\w*[^|]{0,15}\bb\b|\bmen ?b\b|\bmenb\b|bexsero|trumenba|4cmenb/g,"Meningococo B","menb",0,"Meningococo B"],
 [/acwy|menactra|nimenrix|menveo|\bamc\b|\bmcv ?4\b|menacwy|mening\w*[^|]{0,20}tetravalente/g,V_MEN,"men"],
 [/mening\w*/g,V_MEN,"men",0,"Meningocócica","dice «meningocócica» sin aclarar ACWY o B: la tomé como tetravalente (ACWY)"],
 [/triple bacteriana acelular|\bdptace\b|\bdtpace\b|\bdpta ?ce\b|\bdtpa\b|\bdpta\b|\btdpa\b|\bdtap\b|acelular/g,V_TBA,"tb"],
 [/triple bacteriana celular|\b(?:dpt|dtp|dtpw|dtwp|dpw)\b/g,V_TBC,"tb"],
 [/triple bacteriana|triple bact\b/g,undefined,"tb",[V_TBC,V_TBA],"Triple bacteriana (no dice celular o acelular)"],
 [/doble bacteriana|\bdt\b|\btd\b|\bdta\b|doble adulto|toxoide|difteria[^|]{0,8}tetan\w*/g,V_DB,"db"],
 [/triple viral|\bsrp\b|\bmmr\b|sarampion[^|]{0,18}paperas/g,V_TV,"viral"],
 [/doble viral|\bsr\b|sarampion[^|]{0,18}rubeola/g,V_DV,"viral"],
 [/sarampion|rubeola|paperas/g,undefined,"viral",[V_TV,V_DV],"Sarampión/rubéola (no dice si triple o doble viral)"],
 [/hepatitis ?b|\bhep ?b\b|\bhbv?\b|anti ?hep\w* ?b\b/g,V_HB,"hep"],
 [/hepatitis ?a|\bhep ?a\b|\bhav?\b/g,V_HA,"hep"],
 [/hepatitis|\bhep\b/g,undefined,"hep",[V_HB,V_HA],"Hepatitis (no dice A o B)"],
 [/\bbcg\b|tuberculosis/g,"BCG","bcg"],
 [/salk|\bipv\b|\bvip\b|\bvpi\b/g,V_SALK,"polio"],
 [/sabin|bopv|\bopv\b|\bvop\b/g,V_SABIN,"polio"],
 [/polio\w*|antipolio\w*/g,undefined,"polio",[V_SALK,V_SABIN],"Polio (no dice Salk o Sabín)"],
 [/rotavirus|\brota\b|rotv/g,"Rotavirus Monovalente","rota"],
 [/\bvph\b|\bhpv\b|papiloma|gardasil/g,"VPH Nonavalente","vph"],
 [/sincicial|\bvsr\b|abrysvo|arexvy/g,"Virus Sincicial Respiratorio","vsr"],
 [/fiebre amarilla|\bfa\b|amarilla/g,"Fiebre Amarilla","fa"],
 [/dengue|qdenga|tetravalente contra/g,"Tetravalente contra el Dengue","dengue"],
 [/antirrab\w*|rabia|\batr\b/g,"Antirrábica","rabia"],
 [/antigripal|\bgripe\b|influenza|\batg\b/g,"Antigripal","gripe"],
 [/varicela|\bavc\b/g,"Varicela","varic"],
 [/covid|arnm|spikevax|pfizer|comirnaty|moderna|sinopharm|astrazeneca|sputnik/g,"COVID-19","covid"]];
function vacHits(n){ let t=" "+String(n||"")+" "; const hits=[]; for(const [re,vac,fam,cands,lab,soft,def] of SIGLAS_VAC){ t=t.replace(re,s=>{ hits.push({vac,fam,cands:cands||null,gen:vac===undefined,lab:lab||vac,soft:soft||"",def:def||"",txt:s.trim()}); return " "; }); } return hits; }
// Resuelve: una sigla exacta o una descripción manda; la genérica solo se usa si no hay nada más específico de la misma vacuna; si hay dudas, queda vacío y se pregunta.
function vacResolver(n){ const hits=vacHits(n); if(!hits.length) return {estado:"nada",vac:"",cands:[],hits,nota:""};
  const fams={}; hits.forEach(h=>{ (fams[h.fam]=fams[h.fam]||[]).push(h); }); const fin=[];
  for(const f in fams){ const H=fams[f], esp=H.filter(h=>!h.gen);
    if(esp.length){ const vs=[...new Set(esp.map(h=>h.vac))]; if(vs.length===1) fin.push({vac:vs[0],lab:esp[0].lab,soft:esp[0].soft}); else vs.forEach(v=>fin.push({vac:v,lab:esp.find(h=>h.vac===v).lab,conf:true})); }
    else if(H[0].def) fin.push({vac:H[0].def,lab:H[0].lab,soft:"dice «"+H[0].txt+"» sin número: la tomé como neumococo conjugada 20 (el calendario actual). Si era la 13, cambiala"});
    else { const c=[...new Set(H.flatMap(h=>h.cands))]; fin.push({gen:true,cands:c,lab:H[0].lab}); } }
  if(fin.length===1&&!fin[0].gen&&!fin[0].conf){ const f=fin[0]; return f.vac?{estado:"ok",vac:f.vac,cands:[f.vac],hits,nota:f.soft}:{estado:"sinapp",vac:"",cands:[],hits,nota:"«"+f.lab+"» no está en la lista de la app: elegí otra o dejala sin vacuna (anotala en OTRAS del carnet)"}; }
  const c=[...new Set(fin.flatMap(f=>f.gen?f.cands:(f.vac?[f.vac]:[])))]; const nom=fin.map(f=>f.lab).filter(Boolean);
  return {estado:"amb",vac:"",cands:c,hits,nota:"no estoy seguro de cuál es la vacuna"+(fin.length>1?" (el texto dice: "+nom.join(" y ")+")":"")+(c.length?": puede ser "+c.join(" o "):"")+". Elegila vos"}; }
function vacunaDeLinea(n){ return vacResolver(n).vac; }
function hayVacunaEn(n){ return vacHits(n).length>0; }
function dosisDeLinea(n){ if(/neonat|recien nacido|\brn\b/.test(n)) return "Dosis Neonatal"; let m=/(?:^|\s)([1-4])\s*(?:°|º|ra|da|er|ro|ta|to|mo|vo|no|a|ª)?\s*dosis|dosis\s*([1-4])\b|\b([1-4])\s*(?:°|º|ª)\s/.exec(n); const k=m&&(m[1]||m[2]||m[3]); if(k) return k+(["","ra","da","ra","ta"][+k])+" Dosis"; if(/refuerzo|\bref\b/.test(n)) return "Refuerzo"; if(/unica|\bu\b dosis|dosis unica/.test(n)) return "Unica Dosis"; if(/anual/.test(n)) return "Dosis Anual"; return ""; }
function loteDeLinea(ln){ let m=/lote[\s:.nº°]*([A-Z0-9][A-Z0-9\-\/]{2,14})/i.exec(ln); if(m) return m[1].toUpperCase(); const toks=ln.replace(/\d{1,2}\s*[\/.\-]\s*\d{1,2}\s*[\/.\-]\s*\d{2,4}/g," ").split(/[\s|;,]+/);
  const c=toks.find(t=>/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z0-9\-\/]{4,14}$/.test(t)&&!/^(vcn|vc|vpc|hb|ha|dt|dtp|dtpa|dpt|ipv|bcg|hpv|vph|covid|np|pcv|srp|sr|amc|pen|vpn)\d*$/i.test(t)); return c?c.toUpperCase():""; }
function vacunadorDeLinea(ln){ if(ln.includes("|")){ const c=ln.split("|").map(x=>x.trim()).find(sg=>/^[A-Za-zÁÉÍÓÚÑáéíóúñ.' ]{4,40}$/.test(sg)&&!hayVacunaEn(norm(sg))&&!/dosis|refuerzo|unica|anual|lote/i.test(sg)); if(c) return c; } let m=/(?:aplic[oó]|aplicad[ao] por|vacunador[a]?|vacun[oó]|responsable|enfermer[oa]|profesional|agente)\s*[:.\-]?\s*([A-Za-zÁÉÍÓÚÑáéíóúñ.,' ]{3,40})\s*(?:\||$)/i.exec(ln); if(m){ const v=m[1].replace(/\d.*$/,"").trim(); if(v.length>=3) return v; }
  const lm=/lote[\s:.nº°]*[A-Z0-9][A-Z0-9\-\/]{2,14}/i.exec(ln); let resto=lm?ln.slice(lm.index+lm[0].length):ln.replace(/^.*\d{1,2}\s*[\/.\-]\s*\d{1,2}\s*[\/.\-]\s*\d{2,4}/,""); resto=resto.replace(/^[\s|;,:\-]+/,"").replace(/^(si|no)\s+/i,"").replace(/\d.*$/,"").trim();
  if(/^[A-Za-zÁÉÍÓÚÑáéíóúñ.,' ]{4,45}$/.test(resto)&&resto.split(" ").length<=6&&!hayVacunaEn(norm(resto))&&!/dosis|refuerzo|unica|lote|centro|salud|personal|esquema|adultos|riesgo|zona|region|sanitaria|factores|mayores/i.test(resto)) return resto; return ""; }
function parseVacunasTexto(texto){ const L=String(texto).split(/\r?\n/).map(x=>x.replace(/\s+/g," ").trim()).filter(Boolean); const out=[], sueltas=[]; let ult=null,ultN=-99; const reF=/\d{1,2}\s*[\/.\-]\s*\d{1,2}\s*[\/.\-]\s*\d{2,4}/;
  L.forEach((ln,i)=>{ const n=norm(ln); let r=vacResolver(n); const fechas=[...ln.matchAll(/\d{1,2}\s*[\/.\-]\s*\d{1,2}\s*[\/.\-]\s*\d{2,4}/g)].map(m=>({t:m[0],f:fechaTextoALibre(m[0])})).filter(x=>x.f);
    if(fechas.length&&(r.estado!=="ok"||r.nota)){ // la sigla y la descripción pueden venir en filas de arriba (tabla partida): se suman
      let t=n; for(let k=i-1;k>=Math.max(0,i-2);k--){ if(reF.test(L[k])||/[:]\s*$/.test(L[k])) break; t=norm(L[k])+" | "+t; } if(t!==n){ const r2=vacResolver(t); if(r2.estado!=="nada") r=r2; } if(r.estado==="nada"&&L[i+1]&&!reF.test(L[i+1])){ const r3=vacResolver(norm(L[i+1])); if(r3.estado!=="nada"){ r=Object.assign({},r3,{nota:((r3.nota?r3.nota+"; ":"")+"la vacuna la tomé de la fila de abajo, revisala")}); } } }
    const g=r.estado!=="nada"; if(g){ ult=r; ultN=i; }
    const ok=fechas.filter(x=>x.f<=iso(hoy)); if(!fechas.length){ if(g&&!/[:]\s*$/.test(ln)) sueltas.push(ln); return; }
    const rr=g?r:(i-ultN<=8?ult:null); if(!rr){ if(!/nacimiento|emision|vence|vto|fecha de (nac|emi)|tramite/.test(n)) sueltas.push(ln); return; }
    if(/nacimiento|f\. ?nac/.test(n)&&!g) return; const f=(ok[0]||fechas[0]); const duda=[]; if(!ok.length) duda.push("la fecha es futura"); if(!g) duda.push("la vacuna la tomé de la fila de arriba"); if(rr.nota) duda.push(rr.nota); let d=dosisDeLinea(n); if(!d){ for(let k=i-1;k>=Math.max(0,i-2)&&!d;k--){ if(reF.test(L[k])) break; d=dosisDeLinea(norm(L[k])); } } if(!d) duda.push("no dice la dosis");
    let lo=loteDeLinea(ln); if(!lo&&L[i+1]&&!reF.test(L[i+1])){ const m2=/lote\s*[:.]?\s*([A-Z0-9][A-Z0-9\-\/. ]{2,24})/i.exec(L[i+1]); if(m2) lo=m2[1].trim().split(/\s{1,}/)[0].toUpperCase(); }
    out.push({vac:rr.vac,cands:rr.cands,dosis:d,fecha:f.f,lote:lo,vacunador:vacunadorDeLinea(ln),cond:/personal de salud/.test(n)?"Personal de Salud":"",duda,raw:ln}); });
  return {vacunas:out,sueltas}; }
// Word (.docx): se abre el zip y se toma el texto de word/document.xml
async function textoDeDocx(file){ const buf=new Uint8Array(await file.arrayBuffer()); const dv=new DataView(buf.buffer); let p=0, xml=null;
  while(p+30<buf.length&&dv.getUint32(p,true)===0x04034b50){ const flag=dv.getUint16(p+6,true), met=dv.getUint16(p+8,true); let csz=dv.getUint32(p+18,true); const nl=dv.getUint16(p+26,true), el2=dv.getUint16(p+28,true); const name=new TextDecoder().decode(buf.slice(p+30,p+30+nl)); const ini=p+30+nl+el2;
    if(flag&8&&!csz){ let q=ini; while(q+4<buf.length&&!(dv.getUint32(q,true)===0x08074b50||dv.getUint32(q,true)===0x04034b50||dv.getUint32(q,true)===0x02014b50)) q++; csz=q-ini; }
    if(name==="word/document.xml"){ const data=buf.slice(ini,ini+csz); if(met===0) xml=new TextDecoder().decode(data); else { const ds=new DecompressionStream("deflate-raw"); const w=ds.writable.getWriter(); w.write(data); w.close(); xml=await new Response(ds.readable).text(); } break; }
    p=ini+csz; if(flag&8) p+=(dv.getUint32(p,true)===0x08074b50?16:12); }
  if(xml==null) throw new Error("No pude abrir el Word (¿es .docx?)");
  return xml.replace(/<\/w:p>\s*<\/w:tc>/g," | ").replace(/<w:tab\/>/g," | ").replace(/<\/w:tc>/g," | ").replace(/<\/w:tr>/g,"\n").replace(/<\/w:p>/g,"\n").replace(/<w:br\/>/g,"\n").replace(/<[^>]+>/g,"").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'"); }
// PDF: con texto se lee directo; si es una foto escaneada se pasa por el OCR
async function textoDePDF(file,progreso){ await cargarPDFJS(); const pdf=await pdfjsLib.getDocument({isEvalSupported:false,data:new Uint8Array(await file.arrayBuffer())}).promise; let txt="";
  for(let n=1;n<=Math.min(pdf.numPages,8);n++){ const pg=await pdf.getPage(n); const tc=await pg.getTextContent(); const por={}; tc.items.filter(i=>i.str.trim()).forEach(i=>{ const y=Math.round(i.transform[5]/4); (por[y]=por[y]||[]).push({t:i.str,x:i.transform[4]}); });
    Object.keys(por).map(Number).sort((a,b)=>b-a).forEach(y=>{ txt+=por[y].sort((a,b)=>a.x-b.x).map(c=>c.t).join(" ")+"\n"; }); }
  if(txt.replace(/\s/g,"").length>40) return {texto:txt,ocr:false};
  let o=""; for(let n=1;n<=Math.min(pdf.numPages,4);n++){ progreso&&progreso("Leyendo la página "+n+" con el lector de imágenes…"); const pg=await pdf.getPage(n); const vp=pg.getViewport({scale:2.2}); const c=document.createElement("canvas"); c.width=vp.width; c.height=vp.height; await pg.render({canvasContext:c.getContext("2d"),viewport:vp}).promise; o+=await ocrDe(c)+"\n"; }
  return {texto:o,ocr:true}; }
const CLAVES_XLS={apellido:["apellido","apellidos"],nombre:["nombre","nombres"],dni:["dni","documento","nro documento","nro. documento","nrodoc","numero de documento"],nac:["fecha de nacimiento","nacimiento","fecha nacimiento","f nac","fnac"],sexo:["sexo"],domicilio:["domicilio","direccion"],telefono:["telefono","tel","celular"],
  vac:["vacuna","vacunas"],dosis:["dosis"],fecha:["fecha","fecha de aplicacion","fecha aplicacion","fecha de vacunacion"],lote:["lote"],vacunador:["vacunador","vacunadora","aplico","aplicado por","responsable","profesional","vacunador/a","quien aplico"],an:["apellido y nombre","apellido y nombres","paciente","nombre y apellido"]};
function personasDeFilas(filas,cab,dudas){ const mapa={}; Object.entries(CLAVES_XLS).forEach(([k,al])=>{ const h=cab.find(c=>al.includes(norm(c))); if(h) mapa[k]=h; }); const grupos=new Map();
  filas.forEach(f=>{ const g=k=>mapa[k]?String(f[mapa[k]]==null?"":f[mapa[k]]).trim():""; let ap=g("apellido"), no=g("nombre"); const an=g("an"); if(an&&!ap){ if(an.includes(",")){ [ap,no]=an.split(",").map(x=>x.trim()); } else { const p=an.split(" "); ap=p[0]; no=p.slice(1).join(" "); } }
    const dni=g("dni").replace(/\.0+$/,"").replace(/\D/g,""); const clave=dni||(ap+"|"+no); if(!clave||clave==="|") return; if(!grupos.has(clave)) grupos.set(clave,{campos:{apellido:ap.toUpperCase(),nombre:no,dni,nac:mapa.nac?fechaDesde(f[mapa.nac]):"",sexo:/^[MFX]/i.test(g("sexo"))?g("sexo")[0].toUpperCase():"",domicilio:g("domicilio"),telefono:g("telefono")},dudas:new Set(),vacunas:[],fuentes:[]});
    const P=grupos.get(clave); const vt=g("vac"), fe=mapa.fecha?fechaDesde(f[mapa.fecha]):""; if(vt&&fe){ const rv=vacResolver(norm(vt)), gr=rv.vac; const duda=[]; if(!gr) duda.push(rv.nota||("no reconocí la vacuna «"+vt+"»")); else if(rv.nota) duda.push(rv.nota); const d=dosisDeLinea(norm(g("dosis")))||g("dosis"); if(!d) duda.push("no dice la dosis"); P.vacunas.push({vac:gr,dosis:d,fecha:fe,lote:g("lote").toUpperCase(),vacunador:g("vacunador"),duda,raw:vt}); } });
  return [...grupos.values()]; }
async function leerArchivoCargaBase(file,prog){ const nom=file.name||"archivo"; const ext=(nom.split(".").pop()||"").toLowerCase(); const res={personas:[],avisos:[],fuente:nom,esImagen:/^image\//.test(file.type)||/^(jpe?g|png|webp|heic)$/.test(ext)};
  const desdeTexto=(t,sure)=>{ const lst=personasDeListado(t,nom); if(lst.length>=3){ res.personas.push(...lst); res.avisos.push("Leí un listado de "+lst.length+" personas en "+nom+". Revisá cada una: lo amarillo es dudoso o falta (apellido y nombre, si no vienen con coma, pueden estar al revés)."); return {c:{campos:{},dudas:new Set()},v:{vacunas:[],sueltas:[]}}; } const c=parseCamposTexto(t); const v=parseVacunasTexto(t); const dni=/documento|republica argentina|mercosur|tramite|nacionalidad/.test(norm(t)); res.personas.push({campos:c.campos,dudas:c.dudas,vacunas:dni&&!v.vacunas.length?[]:v.vacunas,sueltas:v.sueltas,fuentes:[nom]}); return {c,v}; };
  if(res.esImagen){ const cv=await imagenACanvas(file); let ps=null; try{ ps=await leerPantallaSalud(cv,prog); }catch(e){ ps=null; }
    const esPant=!!(ps&&ps.campos&&ps.pantalla&&ps.campos.apellido&&(ps.campos.dni||ps.campos.nac)); const camp={}; let sure=false;
    if(!esPant&&!(ps&&ps.pantallaVista)){ prog("Buscando el código de barras del DNI…"); const cod=await leerPDF417(cv); if(cod){ const o=parseDNIcodigo(cod); if(o){ Object.assign(camp,o); sure=true; } } }
    if(esPant){ window._ocrUltimo={text:ps.texto||ps.quick}; res.personas.push({campos:ps.campos,dudas:new Set([...dudasPantalla(ps)].filter(k=>ps.campos[k]||k==="nombre")),vacunas:ps.vacunas||[],sueltas:[],notas:ps.notas||{},fuentes:[nom],codigo:false,deCodigo:[],texto:String(ps.texto||ps.quick||"").slice(0,1500)});
      res.avisos.push("Leí la pantalla de la historia clínica de "+nom+". Revisá que apellido y nombre estén bien (lo amarillo es dudoso) y completá lo que falte."); return res; }
    prog("Leyendo el texto de la imagen (puede tardar un poco)…"); const t=await ocrDe(cv); const ultimoOcr=window._ocrUltimo; let c=parseCamposTexto(t); const pareceDNI=/documento|republica argentina|mercosur|tramite|nacionalidad|domicilio|surname|apellido|idarg|<<</.test(norm(t))||t.trim().length<25||(_puntosDNI(c.campos)<3&&!parseVacunasTexto(t).vacunas.length);
    let pantalla=false; let lst=(!sure&&!/documento nacional de identidad|direccion particular|registro unico de informacion/.test(norm(t)))?personasDeListado(t,nom):[];
    if(lst.length<3&&!sure&&(t.match(/\b\d{1,2}[.\s]?\d{3}[.\s]?\d{3}\b/g)||[]).length>=3){ for(const fn of [prepararAdaptativo,prepararGris,c=>prepararGris(reducirCanvas(c,0.5))]){ try{ prog("Probando otra forma de leer el listado…"); const w=await ocrWorker(); const r=await w.recognize(fn(copiaCanvas(cv))); const l2=personasDeListado(r.data.text||"",nom); if(l2.length>lst.length) lst=l2; if(lst.length>=3&&l2.length>=(t.match(/\b\d{1,2}[.\s]?\d{3}[.\s]?\d{3}\b/g)||[]).length) break; }catch(e){} } }
    if(lst.length>=3){ res.personas.push(...lst); res.avisos.push("Leí un listado de "+lst.length+" personas en "+nom+". Revisá cada una: lo amarillo es dudoso o falta (apellido y nombre, si no vienen con coma, pueden estar al revés). Si faltan filas, sacá la foto más derecha y de a una hoja."); window._ocrUltimo=ultimoOcr; return res; }
    if(pareceDNI&&!sure){ const u=await ocrDNI(cv,t,prog); c={campos:u.campos,dudas:u.dudas}; pantalla=!!u.pantalla; window._ocrUltimo=ultimoOcr; } let v=parseVacunasTexto(t); const tf=filasPorFecha(window._ocrUltimo); if(tf){ const v2=parseVacunasTexto(tf); if(v2.vacunas.length>=v.vacunas.length) v=v2; } try{ const vg=tablaAcuarioGeom(window._ocrUltimo&&window._ocrUltimo.words); if(vg.length>=3){ const flojas=vg.filter(x=>!x.vac||!x.dosis||!x.lote||(x.duda||[]).length).length; let vm=vg; if(flojas){ prog("Leyendo la tabla de vacunas con más detalle…"); vm=await tablaGeomMejorada(file,vg,cv.width); } if(vm.length>=v.vacunas.length) v={vacunas:vm,sueltas:v.sueltas||[]}; } }catch(e){} if(ps&&ps.vacunasBanda&&ps.vacunasBanda.length>=3&&(ps.vacunasBanda.length>=v.vacunas.length||ps.vacunasBanda.filter(z=>z.vac).length>v.vacunas.filter(z=>z.vac).length)) v={vacunas:ps.vacunasBanda,sueltas:v.sueltas||[]}; const esDNI=/documento|republica argentina|mercosur|tramite|nacionalidad|domicilio/.test(norm(t))&&!v.vacunas.length;
    const campos=Object.assign({},c.campos,camp); const dudas=new Set([...c.dudas].filter(k=>!(sure&&camp[k]))); res.personas.push({campos,dudas,vacunas:esDNI?[]:v.vacunas,sueltas:v.sueltas,fuentes:[nom],codigo:sure,deCodigo:Object.keys(camp),texto:String(t||"").slice(0,1500)}); if(!sure&&!lst.length&&!pantalla&&!Object.values(campos).some(Boolean)&&!v.vacunas.length) res.avisos.push("No pude reconocer datos de paciente en "+nom+" (leí "+String(t||"").trim().length+" caracteres). Probá con la captura de pantalla en vez de la foto, o con la foto de frente, bien enfocada y sin reflejos. Abajo, «Ver el texto que leí» te muestra qué vio la app.");
    if(!t.trim()&&!sure) res.avisos.push("No pude leer texto en "+nom+". Probá con una foto más derecha, con buena luz y sin sombras."); else if(pantalla) res.avisos.push("Leí la pantalla de la historia clínica de "+nom+". En la pantalla el nombre viene como «NOMBRE APELLIDO»: revisá que apellido y nombre estén en su lugar (lo amarillo es lo que hay que mirar).");
      else if(!sure&&esDNI) res.avisos.push("No encontré el código de barras del DNI en "+nom+": leí solo el texto, revisá bien los datos. Para mejor lectura, fotografiá el dorso del DNI de frente y bien enfocado.");
    return res; }
  if(ext==="pdf"){ const r=await textoDePDF(file,prog); if(r.ocr) res.avisos.push("El PDF era una imagen: lo leí con el lector de imágenes, revisalo bien."); desdeTexto(r.texto); return res; }
  if(ext==="docx"){ const t=await textoDeDocx(file); desdeTexto(t); return res; }
  if(ext==="doc") { res.avisos.push("El formato .doc viejo no se puede leer. Abrilo y guardalo como .docx o PDF."); return res; }
  if(/^(xlsx|xls|csv|txt)$/.test(ext)){ if(ext==="txt"){ desdeTexto(await file.text()); return res; }
    await cargarXLSX(); const u8=new Uint8Array(await file.arrayBuffer()); let wb; if(ext==="csv"){ let tx; try{ tx=new TextDecoder("utf-8",{fatal:true}).decode(u8); }catch(_){ tx=new TextDecoder("windows-1252").decode(u8); } wb=XLSX.read(tx,{type:"string",cellDates:true}); } else wb=XLSX.read(u8,{type:"array",cellDates:true});
    const ext2=detectarExterno(wb); if(ext2){ res.externo={tipo:ext2.tipo,filas:ext2.filas}; return res; }
    for(const sn of wb.SheetNames){ arreglarRango(wb.Sheets[sn]); const A=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:"",raw:true}); let hi=-1; for(let i=0;i<Math.min(A.length,15);i++){ const r=A[i].map(x=>norm(String(x))); const n=Object.values(CLAVES_XLS).filter(al=>r.some(x=>al.includes(x))).length; if(n>=2){ hi=i; break; } }
      if(hi>=0){ const cab=A[hi].map(x=>String(x).trim()); const filas=A.slice(hi+1).filter(r=>r.some(c=>c!=="")).map(r=>{ const o={}; cab.forEach((c,j)=>{ if(c) o[c]=r[j]; }); return o; }); const ps=personasDeFilas(filas,cab); ps.forEach(p=>{ p.fuentes=[nom]; p.dudas=new Set(); res.personas.push(p); }); }
      else { const t=A.map(r=>r.filter(c=>c!=="").map(c=>c instanceof Date?fmt(iso(c)):String(c)).join(" | ")).join("\n"); desdeTexto(t); } }
    return res; }
  res.avisos.push("No sé leer archivos «."+ext+"». Probá con foto, captura, PDF, Excel o Word (.docx)."); return res; }
// Junta lo leído de varios archivos del mismo paciente (frente + dorso del DNI + captura de vacunas)
// Misma vacuna y misma fecha (Acuario y SISA, o dos capturas) = una sola dosis; se completan los datos que falten
function sumarVacuna(U,v){ const prestada=y=>(y.duda||[]).some(d=>/fila de arriba|fila de abajo/.test(d)); if(prestada(v)&&U.vacunas.some(y=>y.fecha===v.fecha&&y.vac&&!prestada(y))) return; if(!prestada(v)) U.vacunas=U.vacunas.filter(y=>!(y.fecha===v.fecha&&prestada(y))); const x=U.vacunas.find(y=>y.fecha===v.fecha&&((y.vac&&y.vac===v.vac)||(!y.vac&&!v.vac&&y.raw===v.raw))); if(!x){ U.vacunas.push(Object.assign({},v)); return; } ["dosis","lote","vacunador","cond"].forEach(k=>{ if(!x[k]&&v[k]) x[k]=v[k]; }); x.duda=(x.duda||[]).filter(d=>!/no dice la dosis/.test(d)||!x.dosis); }
function sumarPersona(U,p,fijos){ U.sueltas=U.sueltas||[]; U.fuentes=U.fuentes||[]; U.vacunas=U.vacunas||[]; Object.entries(p.campos).forEach(([k,v])=>{ if(v&&!U.campos[k]) U.campos[k]=v; }); if(p.codigo&&p.deCodigo) p.deCodigo.forEach(k=>{ if(p.campos[k]){ U.campos[k]=p.campos[k]; fijos.add(k); } }); p.dudas.forEach(k=>U.dudas.add(k)); p.vacunas.forEach(v=>sumarVacuna(U,v)); U.sueltas.push(...(p.sueltas||[])); U.fuentes.push(...p.fuentes); U.codigo=U.codigo||p.codigo; }
function unirPersonas(listas){ const todas=listas.flat(); if(!todas.length) return [];
  if(todas.some(p=>p.multi)){ // planilla con varias personas + otros archivos (captura, DNI): lo suelto se une a la persona que coincide por DNI o nombre
    const multi=todas.filter(p=>p.multi), sueltos=todas.filter(p=>!p.multi); if(!sueltos.length) return multi;
    const U={campos:{},dudas:new Set(),vacunas:[],sueltas:[],fuentes:[],codigo:false}, fj=new Set(); sueltos.forEach(p=>sumarPersona(U,p,fj)); fj.forEach(k=>U.dudas.delete(k));
    const nk=c=>norm(((c.apellido||"")+" "+(c.nombre||"")).replace(/[,]/g," ")).split(" ").filter(Boolean).sort().join(" ");
    const par=multi.find(m=>U.campos.dni&&m.campos.dni&&m.campos.dni===U.campos.dni)||multi.find(m=>nk(U.campos)&&nk(m.campos)===nk(U.campos));
    if(par){ const f2=new Set(); sumarPersona(par,U,f2); Object.entries(U.campos).forEach(([k,v])=>{ if(v&&U.dudas.has(k)===false&&f2.has(k)) par.campos[k]=v; }); return multi; }
    const hay=Object.values(U.campos).some(Boolean)||U.vacunas.length; if(hay){ U.avisoUnir="No encontré a esta persona en la planilla (por DNI ni por nombre): la dejé aparte."; return [...multi,U]; } return multi; }
  const U={campos:{},dudas:new Set(),vacunas:[],sueltas:[],fuentes:[],codigo:false}; const fijos=new Set();
  todas.forEach(p=>{ Object.entries(p.campos).forEach(([k,v])=>{ if(v&&!U.campos[k]) U.campos[k]=v; }); if(p.codigo&&p.deCodigo) p.deCodigo.forEach(k=>{ if(p.campos[k]){ U.campos[k]=p.campos[k]; fijos.add(k); } }); p.dudas.forEach(k=>U.dudas.add(k)); p.vacunas.forEach(v=>sumarVacuna(U,v)); U.sueltas.push(...(p.sueltas||[])); U.fuentes.push(...p.fuentes); U.codigo=U.codigo||p.codigo; if(p.texto) U.texto=((U.texto||"")+"\n"+p.texto).trim(); });
  fijos.forEach(k=>U.dudas.delete(k));
  return [U]; }
// Sexo sugerido por el primer nombre (solo nombres claramente de un sexo en Argentina). Es una SUGERENCIA: queda en amarillo para confirmar.
const NOMBRES_F=new Set("maria ana laura lucia sofia valentina camila martina julieta agustina florencia carolina paula daniela romina vanesa veronica claudia silvia susana marta graciela patricia norma gabriela natalia mariana andrea jimena milagros micaela abril luna emma mia olivia isabella catalina delfina renata candela antonella bianca brenda belen candelaria celeste constanza dalila dana erica estefania eva fabiana fernanda guadalupe ines irma jazmin jessica johana josefina karina lara leila lorena lourdes luciana luisa magdalena malena marcela margarita mirta mercedes mayra melina nadia nancy nicole noelia pilar rocio rosa rosario sabrina samanta sandra sara selena shirley sol soledad tamara tatiana teresa triana victoria viviana yamila zoe ariana aylen ayelen alma amelia analia anabella angeles araceli barbara cecilia clara cristina diana elena elisa elizabeth emilia flavia gisela giselle iara ivana julia lidia liliana lilian lucrecia ludmila mabel marina monica noemi paola rafaela rebeca rita romina ruth sonia stella ursula vera wendy yesica yanina".split(" "));
const NOMBRES_M=new Set("juan jose luis carlos jorge miguel pedro pablo diego martin matias nicolas lucas facundo agustin santiago tomas franco ignacio gonzalo sebastian fernando alejandro ricardo roberto eduardo daniel marcelo gustavo hector oscar raul sergio walter javier cristian damian emiliano ezequiel federico fabian gabriel guillermo hugo ivan joaquin leandro lautaro marcos mario mauricio maximiliano nahuel oliver rodrigo ramiro santino thiago benicio bautista valentino bruno dante dylan elias enzo felipe gaston german gerardo horacio isaac jeremias julian kevin leonardo lorenzo manuel mateo maximo nelson adrian omar patricio rafael ramon renzo rolando rubén ruben salvador samuel simon teo ulises victor vicente zacarias alan alberto alexis andres angel anibal armando arturo augusto braian brian cesar claudio cristobal dario david edgardo emanuel ernesto esteban fausto francisco genaro gregorio ismael ivo jonatan lisandro luciano marco nestor norberto orlando osvaldo rogelio tobias walter".split(" "));
function sexoPorNombre(nombre){ const t=String(nombre||"").trim().split(/\s+/).filter(Boolean); for(const w of t){ const n=norm(w); const f=NOMBRES_F.has(n), m=NOMBRES_M.has(n); if(f&&!m) return "F"; if(m&&!f) return "M"; } return ""; }
// Qué campos de una pantalla de historia clínica quedan en amarillo: solo los que de verdad dejan duda
function dudasPantalla(ps){ const c=ps.campos||{}, d=new Set(ps.dudas||[]), notas=ps.notas||{};
  if(c.nac&&/^\d{4}-\d{2}-\d{2}$/.test(c.nac)&&c.nac<=iso(hoy)&&c.nac>="1900-01-01") d.delete("nac");
  if(c.domicilio&&domicilioValido(c.domicilio)) d.delete("domicilio");
  if(c.dni&&/^\d{7,8}$/.test(c.dni)&&!notas.dni) d.delete("dni");
  if(c.telefono&&/^(\d{2,4} )?\d{6,8}$/.test(c.telefono)) d.delete("telefono");
  const pal=((c.apellido||"")+" "+(c.nombre||"")).trim().split(/\s+/).filter(Boolean).length; if(pal===2){ d.delete("apellido"); d.delete("nombre"); } else { d.add("apellido"); d.add("nombre"); }
  if(!c.sexo){ const s=sexoPorNombre(c.nombre); if(s){ c.sexo=s; d.add("sexo"); ps.notas=Object.assign(notas,{sexo:"sugerido por el nombre: confirmalo"}); } }
  return d; }
const CAMPOS_PAC=[["apellido","Apellido"],["nombre","Nombre"],["dni","DNI"],["nac","Fecha de nacimiento (dd/mm/aaaa)"],["sexo","Sexo"],["domicilio","Domicilio y barrio"],["telefono","Teléfono"]];
function faltantesPaciente(p){ const f=[]; if(!p.nac) f.push("fecha de nacimiento"); if(!p.dni) f.push("DNI"); if(!p.apellido||!p.nombre) f.push("nombre completo"); if(!p.sexo) f.push("sexo"); if(!p.domicilio) f.push("domicilio"); return f; }
let _xlsxP=null;
function cargarXLSX(){ if(window.XLSX) return Promise.resolve(); if(_xlsxP) return _xlsxP; const cargar=src=>new Promise((ok,mal)=>{ const sc=document.createElement("script"); sc.src=src; sc.onload=ok; sc.onerror=()=>mal(new Error("no cargó")); document.head.appendChild(sc); });
  _xlsxP=cargar("lib/xlsx.full.min.js").then(()=>{ if(!window.XLSX) throw new Error("no cargó"); }).catch(e=>{ _xlsxP=null; throw new Error("No pude abrir el lector de Excel. Abrí la app una vez con internet y probá de nuevo."); }); return _xlsxP; }
const ACEPTA_FOTO="image/*", ACEPTA_DOC=".xlsx,.xls,.csv,.docx,.pdf,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain";
function botonCarga(opts,txt){ return el("button",{type:"button",class:"btn ghost full",onclick:()=>dialogoCargaArchivo(opts||{})},txt||"📥 Cargar desde foto, captura, Excel, Word o PDF"); }
/* ===================== CÁMARA CON GUÍA (paso B1): marco, aviso de calidad, enderezado. Todo en el celular. ===================== */
// Calidad de una imagen en grises (g: Uint8ClampedArray w×h): brillo medio, nitidez (varianza del laplaciano) y % de píxeles quemados (reflejo)
function calidadFoto(g,w,h){ let s=0,quem=0; for(let i=0;i<g.length;i++){ s+=g[i]; if(g[i]>=250) quem++; } const brillo=s/g.length, reflejo=quem/g.length;
  let n=0,m=0,m2=0; for(let y=1;y<h-1;y++){ for(let x=1;x<w-1;x++){ const i=y*w+x, l=4*g[i]-g[i-1]-g[i+1]-g[i-w]-g[i+w]; n++; m+=l; m2+=l*l; } }
  const nitidez=n?(m2/n-(m/n)*(m/n)):0; return {brillo,nitidez,reflejo}; }
function mensajeCalidad(q){ if(q.brillo<70) return {ok:false,t:"Muy oscura: buscá más luz"}; if(q.brillo>248&&q.nitidez<150) return {ok:false,t:"Demasiado brillo o reflejo: inclinala un poco"}; if(q.nitidez<150) return {ok:false,t:"Movida o desenfocada: acercate despacio y esperá a que enfoque"}; return {ok:true,t:"Lista ✔ tocá el botón"}; }
function aGrises(im){ const d=im.data, g=new Uint8ClampedArray(d.length/4); for(let i=0,j=0;i<d.length;i+=4,j++) g[j]=d[i]*0.299+d[i+1]*0.587+d[i+2]*0.114; return g; }
// Ángulo de inclinación del texto (grados, entre -8 y 8) buscando el giro que deja las líneas de texto más «rayadas»
function anguloTexto(g,w,h){ const lado=Math.max(w,h); const k=lado>420?420/lado:1; const W=Math.round(w*k), H=Math.round(h*k); const px=[]; let suma=0;
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){ suma+=g[Math.floor(y/k)*w+Math.floor(x/k)]; } const corte=(suma/(W*H))*0.8;
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){ if(g[Math.floor(y/k)*w+Math.floor(x/k)]<corte) px.push(x-W/2,y-H/2); }
  if(px.length<200) return 0; let mejor=0, mejorV=-1, v0=0;
  for(let a=-8;a<=8.01;a+=0.5){ const r=a*Math.PI/180, sn=Math.sin(r), cs=Math.cos(r); const filas=new Float64Array(H*2+4); for(let i=0;i<px.length;i+=2){ const yy=Math.round(-px[i]*sn+px[i+1]*cs+H); if(yy>=0&&yy<filas.length) filas[yy]++; }
    let mm=0; for(let i=0;i<filas.length;i++) mm+=filas[i]; mm/=filas.length; let vv=0; for(let i=0;i<filas.length;i++) vv+=(filas[i]-mm)*(filas[i]-mm); if(Math.abs(a)<0.01) v0=vv; if(vv>mejorV){ mejorV=vv; mejor=a; } }
  if(Math.abs(mejor)<1||mejorV<v0*1.08) return 0; return mejor; }
function enderezarCanvas(c){ try{ const x=c.getContext("2d",{willReadFrequently:true}); const im=x.getImageData(0,0,c.width,c.height); const a=anguloTexto(aGrises(im),c.width,c.height); if(!a) return c;
    const o=document.createElement("canvas"); o.width=c.width; o.height=c.height; const y=o.getContext("2d"); y.fillStyle="#fff"; y.fillRect(0,0,o.width,o.height); y.translate(o.width/2,o.height/2); y.rotate(-a*Math.PI/180); y.drawImage(c,-c.width/2,-c.height/2); return o; }catch(e){ return c; } }
// Por defecto se usa la cámara del celular (toda la calidad del sensor); la cámara integrada de la app queda como «Cámara rápida».
function abrirCamaraGuia(alFoto,alFallar){ const i=el("input",{type:"file",accept:"image/*",capture:"environment",hidden:true,onchange:e=>{ const f=e.target.files[0]; i.remove(); if(f) alFoto(f); }}); document.body.append(i); i.click(); }
function abrirCamaraApp(alFoto,alFallar){
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){ alFallar&&alFallar("Este celular no deja abrir la cámara desde la app."); return; }
  const cont=el("div",{style:"position:fixed;inset:0;z-index:60;background:#000;display:flex;flex-direction:column;color:#fff"});
  const video=el("video",{autoplay:true,playsinline:true,muted:true,style:"flex:1;min-height:0;width:100%;object-fit:cover;background:#000"}); video.muted=true;
  const marco=el("div",{style:"position:absolute;left:6%;right:6%;top:10%;bottom:26%;border:3px solid #fff;border-radius:12px;box-shadow:0 0 0 9999px rgba(0,0,0,.45);pointer-events:none"});
  const aviso=el("div",{style:"position:absolute;left:0;right:0;top:calc(env(safe-area-inset-top,0px) + 8px);text-align:center;font-weight:700;padding:8px 12px;font-size:1rem"},"Abriendo cámara…");
  const ayuda=el("div",{style:"position:absolute;left:0;right:0;bottom:calc(26% + 6px);text-align:center;font-size:.85rem;opacity:.9"},"Poné el documento o la pantalla dentro del marco");
  const visor=el("div",{style:"position:relative;flex:1;min-height:0;display:flex"},video,marco,aviso,ayuda);
  let stream=null, timer=null; const cerrar=()=>{ clearInterval(timer); try{ stream&&stream.getTracks().forEach(t=>t.stop()); }catch(e){} cont.remove(); };
  const btnFoto=el("button",{type:"button",style:"width:76px;height:76px;border-radius:50%;border:5px solid #fff;background:#e33;color:#fff;font-size:0","aria-label":"Sacar foto"},"Sacar foto");
  const btnLuz=el("button",{type:"button",class:"btn ghost sm",hidden:true,style:"color:#fff;border-color:#fff"},"🔦 Luz");
  const btnCerrar=el("button",{type:"button",class:"btn ghost sm",style:"color:#fff;border-color:#fff",onclick:cerrar},"✕ Cancelar");
  const nat=el("input",{type:"file",accept:"image/*",capture:"environment",hidden:true,onchange:e=>{ const f=e.target.files[0]; e.target.value=""; if(f){ cerrar(); alFoto(f); } }});
  const btnNat=el("button",{type:"button",class:"btn ghost sm",style:"color:#fff;border-color:#fff",onclick:()=>nat.click()},"📱 Cámara del celular");
  const barra=el("div",{style:"display:flex;align-items:center;justify-content:space-around;padding:14px 12px calc(14px + env(safe-area-inset-bottom,0px));background:#000"},btnCerrar,btnFoto,btnLuz,btnNat,nat);
  cont.append(visor,barra); document.body.append(cont);
  const mini=document.createElement("canvas"); const mx=mini.getContext("2d",{willReadFrequently:true}); let ultimo={ok:false};
  function medir(){ if(!video.videoWidth||!marco.isConnected) return; const W=video.videoWidth,H=video.videoHeight; const r=video.getBoundingClientRect(), mr=marco.getBoundingClientRect(); const esc=Math.max(r.width/W,r.height/H); const offx=(W*esc-r.width)/2, offy=(H*esc-r.height)/2;
    const sx=Math.max(0,(mr.left-r.left+offx)/esc), sy=Math.max(0,(mr.top-r.top+offy)/esc), sw=Math.min(W-sx,mr.width/esc), sh=Math.min(H-sy,mr.height/esc); if(sw<8||sh<8) return; const k=Math.min(1,360/sw); mini.width=Math.max(8,Math.round(sw*k)); mini.height=Math.max(8,Math.round(sh*k)); mx.drawImage(video,sx,sy,sw,sh,0,0,mini.width,mini.height);
    const im=mx.getImageData(0,0,mini.width,mini.height); ultimo=mensajeCalidad(calidadFoto(aGrises(im),mini.width,mini.height)); aviso.textContent=ultimo.t; aviso.style.background=ultimo.ok?"rgba(20,140,60,.85)":"rgba(190,110,0,.85)"; marco.style.borderColor=ultimo.ok?"#4f4":"#fff"; }
  let ic=null; async function fotoCompleta(){ try{ if(!ic||!window.ImageCapture) return null; let opt={}; try{ const pc=await ic.getPhotoCapabilities(); if(pc&&pc.imageWidth&&pc.imageHeight&&pc.imageWidth.max) opt={imageWidth:pc.imageWidth.max,imageHeight:pc.imageHeight.max}; }catch(e){} let bl; try{ bl=await ic.takePhoto(opt); }catch(e){ bl=await ic.takePhoto(); } let b; try{ b=await createImageBitmap(bl,{imageOrientation:"from-image"}); }catch(e){ b=await createImageBitmap(bl); } const v=video.videoWidth&&video.videoHeight; if(v&&(b.width>b.height)!==(video.videoWidth>video.videoHeight)&&Math.abs(b.width/b.height-video.videoHeight/video.videoWidth)<0.05*(b.width/b.height)){ const g=document.createElement("canvas"); g.width=b.height; g.height=b.width; const gx=g.getContext("2d"); gx.translate(g.width/2,g.height/2); gx.rotate(video.videoWidth>video.videoHeight?-Math.PI/2:Math.PI/2); gx.drawImage(b,-b.width/2,-b.height/2); try{ b.close(); }catch(e){} return await createImageBitmap(g); } return b; }catch(e){ return null; } }
  async function sacar(){ if(!video.videoWidth) return; const W=video.videoWidth,H=video.videoHeight; btnFoto.disabled=true; const full=await fotoCompleta(); btnFoto.disabled=false; const r=video.getBoundingClientRect(), mr=marco.getBoundingClientRect(); const esc=Math.max(r.width/W,r.height/H); const offx=(W*esc-r.width)/2, offy=(H*esc-r.height)/2;
    const m=0.03; let sx=(mr.left-r.left+offx)/esc, sy=(mr.top-r.top+offy)/esc, sw=mr.width/esc, sh=mr.height/esc; sx=Math.max(0,sx-sw*m); sy=Math.max(0,sy-sh*m); sw=Math.min(W-sx,sw*(1+2*m)); sh=Math.min(H-sy,sh*(1+2*m));
    const c=document.createElement("canvas"); const fm=full&&Math.abs(full.width/full.height-W/H)<0.03*(W/H);
    if(fm){ const q=full.width/W; c.width=Math.round(sw*q); c.height=Math.round(sh*q); c.getContext("2d").drawImage(full,sx*q,sy*q,sw*q,sh*q,0,0,c.width,c.height); }
    else if(full&&full.width>W){ c.width=full.width; c.height=full.height; c.getContext("2d").drawImage(full,0,0); }
    else { c.width=Math.round(sw); c.height=Math.round(sh); c.getContext("2d").drawImage(video,sx,sy,sw,sh,0,0,c.width,c.height); } try{ if(full&&full.close) full.close(); }catch(e){} const calidad=Object.assign({},ultimo); if(Math.max(c.width,c.height)<1400){ calidad.ok=false; calidad.t="la foto salió chica ("+c.width+"×"+c.height+"): acercate un poco o usá «Cámara del celular»"; }
    const prev=el("img",{style:"flex:1;min-height:0;width:100%;object-fit:contain;background:#000"}); prev.src=URL.createObjectURL(await new Promise(ok=>c.toBlob(ok,"image/jpeg",0.95)));
    const msg=el("div",{style:"text-align:center;padding:8px;font-weight:700;background:"+(calidad.ok?"rgba(20,140,60,.85)":"rgba(190,110,0,.85)")},calidad.ok?"Se ve bien":"Ojo: "+calidad.t+". Si no se lee, repetila.");
    const usar=el("button",{type:"button",class:"btn",onclick:()=>{ c.toBlob(b=>{ cerrar(); alFoto(new File([b],"foto_camara_"+Date.now()+".jpg",{type:"image/jpeg"})); },"image/jpeg",0.95); }},"✔ Usar esta foto");
    const otra=el("button",{type:"button",class:"btn ghost",style:"color:#fff;border-color:#fff",onclick:()=>{ cont.replaceChildren(visor,barra); }},"↺ Repetir");
    cont.replaceChildren(msg,prev,el("div",{style:"display:flex;gap:12px;justify-content:center;padding:14px 12px calc(14px + env(safe-area-inset-bottom,0px));background:#000"},otra,usar)); }
  btnFoto.onclick=sacar;
  navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:4096,min:1920},height:{ideal:3072,min:1080}},audio:false}).then(s=>{ stream=s; video.srcObject=s; video.play&&video.play().catch(()=>{});
    const tr=s.getVideoTracks()[0]; try{ if(window.ImageCapture) ic=new ImageCapture(tr); }catch(e){} try{ const cap=tr.getCapabilities&&tr.getCapabilities(); if(cap&&cap.focusMode&&cap.focusMode.includes("continuous")) tr.applyConstraints({advanced:[{focusMode:"continuous"}]}).catch(()=>{}); if(cap&&cap.torch){ let on=false; btnLuz.hidden=false; btnLuz.onclick=()=>{ on=!on; tr.applyConstraints({advanced:[{torch:on}]}).catch(()=>{}); }; } }catch(e){}
    timer=setInterval(medir,500); }).catch(e=>{ cerrar(); alFallar&&alFallar(/denied|permission|NotAllowed/i.test((e&&e.name)+" "+(e&&e.message))?"No diste permiso para usar la cámara. Podés darlo en los ajustes del navegador, o usar «Elegir archivos».":"No se pudo abrir la cámara."); }); }
function dialogoCargaArchivo(opts){ opts=opts||{};
  const estado=el("div",{class:"small muted"}); const barra=el("progress",{max:1,value:0,hidden:true,style:"width:100%"}); const avisos=el("div");
  const cola=[]; const colaEl=el("div",{style:"display:flex;flex-direction:column;gap:8px"});
  const pintarCola=()=>{ colaEl.replaceChildren(); if(!cola.length) return;
    colaEl.append(el("b",{},"En cola: "+cola.length+(cola.length===1?" archivo":" archivos")));
    cola.forEach((f,i)=>{ const esImg=/^image\//.test(f.type||"")||/\.(jpe?g|png|webp)$/i.test(f.name); let mini=null; if(esImg){ try{ mini=el("img",{src:URL.createObjectURL(f),alt:"",style:"width:44px;height:44px;object-fit:cover;border-radius:8px;flex:none"}); }catch(e){} }
      colaEl.append(el("div",{style:"display:flex;align-items:center;gap:10px;border:1px solid var(--line);border-radius:10px;padding:6px 8px;background:var(--surface)"},mini||el("span",{style:"width:44px;height:44px;border-radius:8px;background:var(--ico-bg);display:grid;place-items:center;flex:none"},luc("file-text")),el("span",{style:"flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"},f.name),el("button",{type:"button",class:"btn ghost sm","aria-label":"Quitar "+f.name,onclick:()=>{ cola.splice(i,1); pintarCola(); }},"✕"))); });
    colaEl.append(el("button",{type:"button",class:"btn big",onclick:()=>{ const fs=cola.splice(0); pintarCola(); procesar(fs); }},"▶ Enviar todo ("+cola.length+")"),el("button",{type:"button",class:"btn ghost",onclick:()=>{ cola.length=0; pintarCola(); }},"Vaciar la cola")); };
  const alElegir=e=>{ const fs=[...e.target.files]; e.target.value=""; if(!fs.length) return; cola.push(...fs); pintarCola(); estado.textContent=""; };
  const inp=el("input",{type:"file",hidden:true,multiple:true,onchange:alElegir}); // sin filtro: así el celular deja elegir fotos, capturas, Excel, Word y PDF juntos
  let cancelar=null; const btnCancel=el('button',{type:'button',class:'btn ghost full',hidden:true,onclick:()=>{ if(cancelar) cancelar(); }},'✋ Cancelar y completar a mano');
  async function procesar(fs){ const listas=[], av=[], externos=[]; barra.hidden=false; btnCancel.hidden=false; let cancelado=false; const pCancel=new Promise(ok=>{ cancelar=()=>{ cancelado=true; ok('cancel'); }; }); window._ocrProg=p=>{ barra.value=p; };
    for(let i=0;i<fs.length;i++){ const f=fs[i]; estado.textContent="Archivo "+(i+1)+" de "+fs.length+": "+f.name; barra.value=0; try{ const r=await Promise.race([leerArchivoCarga(f,t=>{ if(!cancelado) estado.textContent="Archivo "+(i+1)+" de "+fs.length+": "+t; }),pCancel]); if(r==='cancel'){ matarOCR(); listas.push([{campos:{},dudas:new Set(),vacunas:[],sueltas:[],fuentes:[f.name],codigo:false,deCodigo:[],texto:''}]); av.push('Cancelaste la lectura: completá los datos a mano.'); break; } r.personas.forEach(p=>p.multi=p.multi||r.personas.length>1&&!!r.externo===false&&p.fuentes[0]===f.name&&r.personas.length>1&&/xls|csv/i.test(f.name)); listas.push(r.personas); av.push(...r.avisos); if(r.externo) externos.push({...r.externo,nombre:f.name}); }catch(err){ av.push("No pude leer "+f.name+": "+(/memory|alloc|bitmap|decode/i.test(String(err.message))?"la imagen es muy pesada o de un formato que este celular no abre. Probá con una captura de pantalla.":/cargar|internet|network|fetch/i.test(String(err.message))?"el lector de imágenes no se pudo cargar. Abrí la app una vez con internet y volvé a probar.":err.message)); } }
    barra.hidden=true; btnCancel.hidden=true; window._ocrProg=null; if(listas.flat().some(p=>p.codigo)){ for(let k=av.length-1;k>=0;k--) if(/código de barras del DNI/.test(av[k])) av.splice(k,1); } if(externos.length&&!listas.flat().length){ cerrarOverlay(); importarExterno(externos[0].tipo,externos[0].filas,externos[0].nombre); return; }
    const personas=unirPersonas(listas); if(!personas.length){ estado.textContent=""; avisos.replaceChildren(...av.map(t=>el("div",{class:"note",style:"background:var(--warn-soft);color:var(--warn)"},t)),el("p",{},"No encontré datos para cargar.")); return; }
    pantallaRevision(personas,av,fs.filter(f=>/^image\/|pdf$/i.test(f.type||"")||/\.(pdf|jpe?g|png|webp)$/i.test(f.name)),opts); }
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"},
    el("div",{class:"card"},el("h3",{},"📥 Cargar desde foto o archivo"),el("p",{},"Elegí la captura de la historia clínica, la foto del DNI (frente y dorso), el carnet, o una planilla de Excel, Word o PDF con pacientes y vacunas (columnas: apellido, nombre, DNI, nacimiento, vacuna, dosis, fecha, lote, vacunador). Podés elegir varios juntos."),
      el("div",{class:"note",style:"background:var(--accent-soft);color:var(--accent)"},el("b",{},"Fotos de vacunas (Acuario / SISA): "),"antes de sacar la foto, abrí «Vacunas» y desplegá TODAS las categorías (tocá cada una) para que se vean todas las filas. Si la foto no trae el DNI, después te dejo elegir a qué paciente sumarla. Podés sacar varias fotos de la misma persona: elegilas todas juntas, o una por una y las sumás al mismo paciente."),
      el("p",{class:"small"},el("b",{},"Todo se lee en este celular."),", no se envía ninguna foto ni dato a internet. Antes de guardar vas a ver todo lo leído para corregirlo."),
      el("button",{class:"btn big",onclick:()=>abrirCamaraGuia(f=>{ cola.push(f); pintarCola(); toast("Agregada a la cola"); },m=>{ toast(m); })},"📱 Cámara del celular (recomendado)"),el("button",{class:"btn ghost",onclick:()=>abrirCamaraApp(f=>{ cola.push(f); pintarCola(); toast("Agregada a la cola"); },m=>{ toast(m); })},"⚡ Cámara rápida de la app"),el("button",{class:"btn ghost big",onclick:()=>inp.click()},"📎 Agregar archivos (foto, captura, Excel, Word, PDF)"),colaEl,el("p",{class:"small muted",style:"margin:6px 0 0"},"Podés ir agregando de a tandas (fotos, capturas, PDF, Excel, Word mezclados): quedan en una cola, quitás los que sobren y tocás «Enviar todo». La app los lee juntos y los une por DNI o nombre.")),
    el("div",{class:"card small"},el("b",{},"Qué lee bien: "),"capturas de pantalla, texto impreso, PDF con texto, Excel, CSV, Word (.docx) y el código de barras del dorso del DNI.",el("br"),el("b",{},"Qué lee mal: "),"letra a mano, fotos borrosas, torcidas, con sombras o reflejos, y carnets con sellos encima del texto. Si algo no se lee, queda en blanco para que lo completes."),
    estado,barra,btnCancel,avisos,inp);
  abrirOverlay("Cargar desde archivo",c); }
let _orgAsignar="";
function pantallaRevision(personas,avisos,archivosImg,opts){ opts=opts||{}; _orgAsignar="";
  const vistas=[]; let guardarFoto=false;
  const nombresVac=GRILLA.map(g=>g[0]);
  const cards=personas.map((P,pi)=>{ const dup=(opts.paciente&&pi===0)?S.pacientes.find(x=>x.id===opts.paciente):(P.campos.dni&&S.pacientes.find(x=>x.dni===P.campos.dni)); P.dupId=dup?dup.id:""; const campoEls={}; P.accion=dup?"sumar":"nuevo";
    const grid=el("div",{class:"form",style:"display:grid;grid-template-columns:1fr;gap:8px"},CAMPOS_PAC.map(([k,t])=>{ let inp; if(k==="sexo") inp=el("select",{},["","F","M","X"].map(x=>el("option",{value:x,selected:(P.campos.sexo||"")===x},x||"—"))); else { if(k==="nombre"&&P.campos.nombre){ const ap=arreglarPegado(P.campos.nombre); if(ap.cambio) P.campos.nombre=ap.v; if(ap.duda){ P.dudas.add("nombre"); P.notaNombre=true; } } inp=el("input",{value:k==="nac"&&P.campos.nac?fmt(P.campos.nac):(P.campos[k]||""),placeholder:k==="nac"?"dd/mm/aaaa":"",inputmode:(k==="dni"||k==="telefono")?"numeric":"text"}) };
      const falta=!(P.campos[k]); const dudoso=P.dudas.has(k); if(falta||dudoso) inp.style.outline="2px solid var(--warn)"; campoEls[k]=inp; return el("label",{class:(k==="domicilio"||k==="nac")?"full":"",style:"grid-column:1/-1;min-width:0"},t,inp,falta?el("span",{class:"small",style:"color:var(--warn)"},"no se leyó: completá ahora o después"):dudoso?el("span",{class:"small",style:"color:var(--warn)"},(P.notas&&P.notas[k])?P.notas[k]:(k==="nombre"&&P.notaNombre)?"revisá el espacio entre nombres":"revisá que esté bien leído"):null); }));
    grid.prepend(botonFotoCampos(grid,"¿No se leyó la dirección o el teléfono? Sacá otra foto solo de esa parte (más cerca) y los completo."));
    const filas=el("div",{style:"display:flex;flex-direction:column;gap:8px"}); const vs=[];
    const nuevaFila=v=>{ const r={vac:v.vac||"",cond:v.cond||"",dosis:v.dosis||"",fecha:v.fecha||"",lote:v.lote||"",vacunador:v.vacunador||quienAplicaDef(),duda:v.duda||[],raw:v.raw||""}; vs.push(r); Object.defineProperty(r,"_ui",{value:{},enumerable:false,writable:true});
      const vSel=el("select",{"aria-label":"Vacuna"},el("option",{value:""},"Elegí la vacuna…"),nombresVac.map(n=>el("option",{value:n,selected:n===r.vac},n)));
      const dSel=el("select",{"aria-label":"Dosis"}); const fillD=()=>{ const g=GRILLA.find(x=>x[0]===vSel.value); const ops=g?dosisOpciones(g):[]; if(r.dosis&&!ops.some(o=>norm(o)===norm(r.dosis))){ const k=claveDosis(r.dosis); const m=ops.find(o=>claveDosis(o)===k&&k); if(m) r.dosis=m; } dSel.replaceChildren(el("option",{value:""},"Que la app la elija"),...ops.map(o=>el("option",{value:o,selected:norm(o)===norm(r.dosis)},o))); r.dosis=dSel.value; };
      fillD(); vSel.addEventListener("change",()=>{ r.vac=vSel.value; r.dosis=""; fillD(); }); dSel.addEventListener("change",()=>{ r.dosis=dSel.value; });
      const fIn=el("input",{value:r.fecha?fmt(r.fecha):"",placeholder:"dd/mm/aaaa","aria-label":"Fecha",inputmode:"numeric",style:"flex:1.5;min-width:0",oninput:e=>{ r.fecha=fechaDesde(e.target.value)||""; }}); const lIn=el("input",{value:r.lote,placeholder:"Lote","aria-label":"Lote",style:"flex:1;min-width:0",oninput:e=>{ r.lote=e.target.value.trim().toUpperCase(); }});
      const vIn=el("input",{value:r.vacunador,placeholder:"Quién la aplicó","aria-label":"Vacunador/a",oninput:e=>{ r.vacunador=e.target.value.trim(); }}); r._ui={vSel,dSel,fIn,lIn,fillD}; const dudas=[...r.duda]; if(!r.vac) dudas.unshift("elegí la vacuna"); if(!r.fecha) dudas.unshift("falta la fecha");
      const fila=el("div",{class:"card",style:"padding:8px;display:flex;flex-direction:column;gap:6px"+(dudas.length?";outline:2px solid var(--warn)":"")},vSel,dSel,el("div",{style:"display:flex;gap:6px"},fIn,lIn,el("button",{type:"button",class:"btn ghost sm","aria-label":"Quitar",onclick:()=>{ vs.splice(vs.indexOf(r),1); fila.remove(); }},"✕")),vIn,
        dudas.length?el("div",{class:"small",style:"color:var(--warn)"},"Revisá: "+dudas.join(", ")+"."):null,r.raw?el("div",{class:"small muted"},"Leído: «"+r.raw.slice(0,90)+"»"):null); filas.append(fila); };
    P.vacunas.forEach(nuevaFila);
    const sinIdent=!P.campos.dni&&!P.campos.apellido&&!P.campos.nombre; const OTRO=["otro","Sumar a un paciente que ya está en la app (elegirlo)"];
    const sel=el("select",{"aria-label":"Qué hacer con esta persona"},(dup?[["sumar","Ya está en la app ("+nombreCompleto(dup)+"): sumarle estas vacunas y completar sus datos vacíos"],["nuevo","Crear una persona nueva igual"],OTRO,["no","No cargar"]]:(sinIdent?[OTRO,["nuevo","Crear paciente nuevo"],["no","No cargar"]]:[["nuevo","Crear paciente nuevo"],OTRO,["no","No cargar"]])).map(([v,t])=>el("option",{value:v},t)));
    const pickBox=el("div",{class:"note",hidden:true,style:"flex-direction:column;gap:8px"}); const pk=(v)=>{ pickBox.hidden=!v; pickBox.style.display=v?"flex":"none"; }; pk(false); const elegido=el("div",{class:"small",style:"font-weight:700"});
    function pintarPick(){ const q=el("input",{placeholder:"DNI o apellido del paciente",autocomplete:"off","aria-label":"Buscar paciente"}); const res=el("div",{style:"display:flex;flex-direction:column;gap:6px"});
      const elegir=x=>{ P.dupId=x.id; P.accion="sumar"; elegido.textContent="✔ Se suma a: "+nombreCompleto(x)+(x.dni?" · DNI "+x.dni:""); res.replaceChildren(); q.value=""; };
      const buscar=()=>{ const t=q.value.trim(); res.replaceChildren(); if(t.length<2) return; const d=t.replace(/\D/g,""); const n=norm(t); const L=S.pacientes.filter(x=>(d.length>=3&&String(x.dni||"").startsWith(d))||(n.length>=2&&norm((x.apellido||"")+" "+(x.nombre||"")).includes(n))).slice(0,8); if(!L.length){ res.append(el("div",{class:"small muted"},"No encontré a nadie. Probá con otro dato.")); return; } L.forEach(x=>res.append(el("button",{type:"button",class:"btn ghost sm",style:"justify-content:flex-start;text-align:left",onclick:()=>elegir(x)},nombreCompleto(x)+(x.dni?" · "+x.dni:"")+" · "+edadTexto(edadMeses(x.nac))))); };
      q.addEventListener("input",buscar); const ult=window._ultimoCargaId&&S.pacientes.find(x=>x.id===window._ultimoCargaId);
      pickBox.replaceChildren(el("div",{class:"small"},"Elegí a quién pertenecen estas vacunas (por ejemplo, cuando la foto no trae el DNI)."),ult?el("button",{type:"button",class:"btn sm",onclick:()=>elegir(ult)},"Seguir con el último paciente cargado: "+nombreCompleto(ult)):null,q,res,elegido); }
    pintarPick();
    sel.addEventListener("change",()=>{ pk(sel.value==="otro"); if(sel.value==="otro"){ P.accion=P.dupId&&elegido.textContent?"sumar":"otro"; } else { P.accion=sel.value; if(sel.value==="nuevo"&&!dup) P.dupId=""; } });
    if(sinIdent){ P.accion="otro"; pk(true); }
    vistas.push({P,campoEls,vs});
    return el("div",{class:"card",style:"display:flex;flex-direction:column;gap:10px"},el("h3",{style:"overflow-wrap:anywhere"},"Persona "+(pi+1)+(P.fuentes.length?" · "+P.fuentes.map(f=>f.length>26?f.slice(0,12)+"…"+f.slice(-10):f).join(", "):"")),dup?el("div",{class:"note",style:"background:var(--warn-soft);color:var(--warn)"},(opts.paciente?"Se suma a: ":"Ese DNI ya está cargado: ")+nombreCompleto(dup)+"."):null,P.avisoUnir?el("div",{class:"note",style:"background:var(--warn-soft);color:var(--warn)"},P.avisoUnir):null,
      el("label",{},"Qué hacer",sel),pickBox,grid,el("b",{},"Vacunas leídas ("+P.vacunas.length+")"),filas,el("button",{type:"button",class:"btn ghost sm",onclick:()=>nuevaFila({})},"➕ Agregar otra vacuna"),
      P.texto?el("details",{class:"small"},el("summary",{},"Ver el texto que leí"),el("pre",{style:"white-space:pre-wrap;font-size:.75rem;max-height:200px;overflow:auto"},P.texto)):null,
      (P.sueltas&&P.sueltas.length)?el("details",{class:"small"},el("summary",{},"Líneas con vacuna pero sin fecha ("+P.sueltas.length+")"),P.sueltas.slice(0,15).map(t=>el("div",{class:"muted"},t))):null); });
  const fotoCk=archivosImg.length?el("label",{class:"check"},el("input",{type:"checkbox",onchange:e=>{ guardarFoto=e.target.checked; }}),"Guardar también la foto o archivo en la ficha (queda solo en este celular)"):null;
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"},
    el("button",{class:"btn",onclick:()=>confirmarCarga(vistas,guardarFoto?archivosImg:[],opts)},"✓ Confirmar todo y guardar"),
    (opts.padrones&&opts.padrones.length)?el("div",{class:"note"},"A todas las personas que confirmes se les agrega: "+opts.padrones.map(padronNombre).join(", ")+"."):null,
    opts.escuela?el("div",{class:"note"},"Se cargan como alumnos de «"+opts.escuela+"»"+(opts.curso?" · "+opts.curso:"")+"."):null,
    (!opts.escuela&&(S.organismos||[]).length)?el("label",{class:"small"},"Asignar estas personas a un organismo (opcional)",el("select",{id:"rev-org",onchange:e=>{ _orgAsignar=e.target.value; }},el("option",{value:""},"— no asignar —"),...(S.organismos||[]).filter(o=>!o.deleted).map(o=>el("option",{value:o.id},o.nombre+" ("+((ORG_CATS.find(c=>c[0]===o.cat)||[])[1]||"")+")")))):null,
    asistenteRevision(vistas),
    el("div",{class:"note",style:"background:var(--accent-soft);color:var(--accent)"},"Revisá lo que leí. Lo marcado en amarillo es dudoso o falta. Podés guardar igual: el paciente queda en «Completar después»."),
    ...avisos.map(t=>el("div",{class:"note",style:"background:var(--warn-soft);color:var(--warn)"},t)),...cards,fotoCk,
    el("div",{class:"toolbar"},el("button",{class:"btn",onclick:()=>confirmarCarga(vistas,guardarFoto?archivosImg:[],opts)},"✓ Confirmar y guardar"),el("button",{class:"btn ghost",onclick:cerrarOverlay},"Cancelar")));
  abrirOverlay("Revisar lo leído",c); }
async function confirmarCarga(vistas,fotos,opts){ opts=opts||{};
  let nuevos=0,act=0,vac=0; const sinRegla=[]; const guardados=[];
  for(const {P,campoEls,vs} of vistas){ if(P.accion==="no") continue; const f={}; CAMPOS_PAC.forEach(([k])=>{ f[k]=(campoEls[k].value||"").trim(); }); f.nac=fechaDesde(f.nac)||""; f.apellido=f.apellido.toUpperCase(); f.dni=f.dni.replace(/\D/g,"");
    if(P.accion==="otro"){ sinRegla.push("Una persona no se cargó: no elegiste a qué paciente sumarla."); continue; }
    if(!f.dni&&!f.apellido&&!f.nombre&&!(P.accion==="sumar"&&P.dupId)){ sinRegla.push("Una persona sin nombre ni DNI no se cargó."); continue; }
    let p=P.accion==="sumar"?(S.pacientes.find(x=>x.id===P.dupId)||(f.dni?S.pacientes.find(x=>x.dni===f.dni):null)):null;
    if(!p){ p={id:uid(),aplicadas:{},historial:[],embarazada:false,grupos:[],riesgos:[],tipoPac:"area",docente:false,tipodoc:"DNI",cargaRapida:iso(hoy)}; Almacen.alta("pacientes",p); nuevos++; if(opts.escuela){ p.escuela=opts.escuela; p.curso=opts.curso||""; p.tipoPac="alumno"; } } else { act++; if(opts.escuela&&!p.escuela){ p.escuela=opts.escuela; p.curso=opts.curso||""; if(!p.tipoPac||p.tipoPac==="area") p.tipoPac="alumno"; } }
    ["apellido","nombre","dni","nac","sexo","domicilio","telefono"].forEach(k=>{ if(f[k]&&!p[k]) p[k]=f[k]; });
    if(opts.padrones&&opts.padrones.length){ p.padrones=[...new Set([...(p.padrones||[]),...opts.padrones])]; }
    if(_orgAsignar&&!opts.escuela){ const og=(S.organismos||[]).find(o=>o.id===_orgAsignar); if(og){ p.orgId=og.id; if(og.cat==="escuela"&&!p.escuela) p.escuela=og.nombre; } }
    vs.forEach(r=>{ if(!r.vac||!r.fecha){ sinRegla.push((r.vac||"vacuna sin nombre")+" sin "+(r.vac?"fecha":"elegir")+" (no se cargó)"); return; } const em=p.nac?edadMeses(p.nac,parseISO(r.fecha)):null; const rule=reglaExterna(p,r.vac,"",r.dosis,r.cond||"",em,r.fecha); if(!rule){ sinRegla.push(r.vac+" "+fmt(r.fecha)+": no encontré la dosis"); return; }
      p.historial=p.historial||[]; if(p.historial.some(h=>h.fecha===r.fecha&&(h.dosis===rule.id||mismaVacuna(h.dosis,rule.id)))) return;
      p.historial.push({rid:uid(),dosis:rule.id,fecha:r.fecha,lote:r.lote||"",vacunador:r.vacunador||quienAplicaDef(),lugar:"",establecimiento:S.ajustes.establecimiento||estDefault(),condicion:condSugerida(p,rule),oportuna:true,nDosis:nDosisDe(r.dosis)||undefined,obs:"Cargado desde foto/archivo; revisar",esavi:false}); recalcular(p,rule.id); vac++; });
    guardados.push(p); window._ultimoCargaId=p.id; }
  if(fotos.length&&guardados.length&&typeof guardarAdjunto==="function"){ for(const f of fotos){ try{ await guardarAdjunto(f,"","","Cargado desde foto/archivo",{pacienteId:guardados[0].id}); }catch(e){} } }
  save(); const falt=guardados.filter(p=>p.cargaRapida).map(p=>({p,f:faltantesPaciente(p)})).filter(x=>x.f.length);
  const c=el("div",{class:"card",style:"gap:10px"},el("h3",{},"✓ Listo"),el("p",{},nuevos+" paciente(s) nuevo(s), "+act+" actualizado(s), "+vac+" vacuna(s) cargada(s)."),
    sinRegla.length?el("div",{class:"note",style:"background:var(--warn-soft);color:var(--warn)"},sinRegla.map(t=>el("div",{},t))):null,
    falt.length?el("div",{class:"note",style:"background:var(--accent-soft);color:var(--accent)"},el("b",{},"Quedan en «Completar después»: "),falt.map(x=>el("div",{},nombreCompleto(x.p)+" · falta: "+x.f.join(", ")))):null,
    el("p",{class:"small muted"},"Acordate de cargar también lo aplicado en el sistema oficial."),
    el("div",{class:"toolbar"},guardados[0]?el("button",{class:"btn",onclick:()=>{ if(opts.alTerminar){ opts.alTerminar(guardados[0]); return; } cerrarOverlay(); abrirPaciente(guardados[0].id); }},opts.alTerminar?"Seguir con este paciente":"Abrir la ficha"):null,guardados[0]&&typeof carnetListo==="function"?el("button",{class:opts.carnet?"btn":"btn ghost",onclick:()=>{ cerrarOverlay(); carnetListo(guardados[0]); }},"📄 Hacer el carnet"):null,el("button",{class:"btn ghost",onclick:()=>{ cerrarOverlay(); render(); }},"Cerrar")));
  abrirOverlay("Carga lista",c); }
function panelCompletar(){ const l=S.pacientes.filter(p=>p.cargaRapida&&faltantesPaciente(p).length); if(!l.length) return null;
  return el("div",{class:"card"},el("h3",{style:"margin:0 0 6px"},"📝 Completar después ("+l.length+")"),el("div",{class:"list"},l.slice(0,8).map(p=>el("button",{class:"row",onclick:()=>editarPaciente(p.id)},el("div",{class:"main"},el("div",{class:"name"},nombreCompleto(p).trim()||("DNI "+p.dni)),el("div",{class:"small muted"},"Falta: "+faltantesPaciente(p).join(", ")))))),l.length>8?el("p",{class:"small muted"},"y "+(l.length-8)+" más en Pacientes."):null); }

