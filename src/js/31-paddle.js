// Segundo lector de imágenes (PaddleOCR, corre en el celular, sin internet): se baja una sola vez (~27 MB) y queda guardado.
// Lee letras, números y signos por línea; se usa para confirmar o corregir lotes, dosis y vacunas de la tabla de Acuario.
let _paddleFrame=null, _paddleId=0;
function paddleListo(){ if(_paddleFrame) return _paddleFrame; _paddleFrame=new Promise((ok,no)=>{ const f=document.createElement("iframe"); f.src=OCR_BASE+"/paddle/frame.html"; f.style.cssText="position:fixed;width:1px;height:1px;left:-9px;top:-9px;border:0;opacity:0;pointer-events:none"; f.setAttribute("aria-hidden","true"); f.tabIndex=-1;
    const alOir=e=>{ if(e.source===f.contentWindow&&e.origin===location.origin&&e.data&&e.data.tipo==="listo"){ removeEventListener("message",alOir); ok(f); } }; addEventListener("message",alOir); f.onerror=()=>no(new Error("no abrió")); document.body.append(f); setTimeout(()=>no(new Error("el lector no arrancó")),60000); });
  _paddleFrame.catch(()=>{ _paddleFrame=null; }); return _paddleFrame; }
async function paddleLineas(cv){ const f=await paddleListo(); const k=Math.min(1,2000/Math.max(cv.width,cv.height)); let c=cv; if(k<1){ c=document.createElement("canvas"); c.width=Math.round(cv.width*k); c.height=Math.round(cv.height*k); c.getContext("2d").drawImage(cv,0,0,c.width,c.height); }
  const png=await (await new Promise(ok=>c.toBlob(ok,"image/png"))).arrayBuffer(); const id=++_paddleId;
  return new Promise((ok,no)=>{ const t=setTimeout(()=>{ removeEventListener("message",al); no(new Error("el lector tarda")); },240000);
    const al=e=>{ const d=e.data; if(e.source!==f.contentWindow||e.origin!==location.origin||!d||d.id!==id) return; clearTimeout(t); removeEventListener("message",al); if(d.tipo==="texto") ok(d.lineas); else no(new Error(d.error||"error")); };
    addEventListener("message",al); f.contentWindow.postMessage({tipo:"leer",id,png},location.origin,[png]); }); }
// Arma las filas aunque la foto esté torcida: endereza los cuadros según su inclinación y junta los que quedan a la misma altura.
function filasDePaddle(L){ const B=(L||[]).filter(x=>x&&x.b&&x.b.length===4); if(!B.length) return (L||[]).map(x=>x.t).join("\n");
  const anch=x=>Math.hypot(x.b[1][0]-x.b[0][0],x.b[1][1]-x.b[0][1]); const W=B.slice().sort((a,b)=>anch(b)-anch(a)).slice(0,Math.max(3,B.length>>1)); const ang=W.map(x=>Math.atan2(x.b[1][1]-x.b[0][1],x.b[1][0]-x.b[0][0])).sort((a,b)=>a-b)[W.length>>1]; const c=Math.cos(-ang), s=Math.sin(-ang);
  const P=B.map(x=>{ const cx=(x.b[0][0]+x.b[2][0])/2, cy=(x.b[0][1]+x.b[2][1])/2; return {t:x.t,x:cx*c-cy*s,y:cx*s+cy*c,h:Math.hypot(x.b[3][0]-x.b[0][0],x.b[3][1]-x.b[0][1])||10}; }).sort((a,b)=>a.y-b.y);
  const rows=[]; P.forEach(p=>{ const r=rows.find(r=>Math.abs(r.y-p.y)<Math.min(r.h,p.h)*0.3); if(r){ r.p.push(p); r.y=r.p.reduce((a,q)=>a+q.y,0)/r.p.length; } else rows.push({y:p.y,h:p.h,p:[p]}); });
  return rows.sort((a,b)=>a.y-b.y).map(r=>r.p.sort((a,b)=>a.x-b.x).map(p=>p.t).join(" ")).join("\n"); }
async function paddleTexto(cv){ try{ return filasDePaddle(await paddleLineas(cv)); } finally{ paddleCerrar(); } }
function paddleCerrar(){ const p=_paddleFrame; _paddleFrame=null; if(p) p.then(f=>f.remove(),()=>{}); } // suelta la memoria del lector apenas termina
// Junta lo que leyó el segundo lector con las filas ya leídas (misma fecha = misma aplicación).
function fusionarVacunasPaddle(P,filas){ const usados=new Set(); const res={confirmadas:0,corregidas:0,agregadas:0}; P.vacunas=P.vacunas||[];
  filas.forEach(f=>{ const cand=P.vacunas.map((v,i)=>[v,i]).filter(([v,i])=>!usados.has(i)&&v.fecha===f.fecha);
    const par=cand.find(([v])=>v.vac&&f.vac&&v.vac===f.vac)||cand.find(([v])=>!v.vac||!f.vac)||cand[0];
    if(!par){ P.vacunas.push(Object.assign({},f,{duda:[...(f.duda||[]),"la encontró solo el segundo lector: revisala"]})); res.agregadas++; return; }
    const [v,i]=par; usados.add(i); v.duda=v.duda||[]; let cambio=false;
    if(!v.vac&&f.vac){ v.vac=f.vac; v.duda=v.duda.filter(d=>!/vacuna/i.test(d)); cambio=true; }
    else if(v.vac&&f.vac&&v.vac!==f.vac){ v.duda.push("los dos lectores no coinciden en la vacuna: «"+v.vac+"» y «"+f.vac+"». Elegila vos"); v.vac=""; cambio=true; }
    if(!v.dosis&&f.dosis){ v.dosis=f.dosis; v.duda=v.duda.filter(d=>!/dosis/i.test(d)); cambio=true; }
    if(f.lote&&/\d/.test(f.lote)&&f.lote.length>=3){ if(!v.lote){ v.lote=f.lote; v.duda=v.duda.filter(d=>!/lote/i.test(d)); cambio=true; }
      else if(v.lote!==f.lote){ v.duda.push("el lote se leyó distinto con dos lectores: «"+v.lote+"» y «"+f.lote+"». Dejé el segundo, confirmalo"); v.lote=f.lote; cambio=true; } }
    if(cambio) res.corregidas++; else res.confirmadas++; });
  return res; }
async function leerArchivoCarga(file,prog){ const esImg=/^image\//.test(file.type||"")||/\.(jpe?g|png|webp|heic)$/i.test(file.name||""); const nav=navigator, poca=!!(nav.deviceMemory&&nav.deviceMemory<=4);
  const usar=esImg&&!window._sinPaddle&&!(nav.connection&&nav.connection.saveData);
  const leerSeg=async()=>{ const cv=await imagenACanvas(file,1200,poca?1600:2000); return await paddleTexto(cv); };
  // con memoria de sobra trabajan al mismo tiempo; en celulares justos, uno después del otro (si no, la app se reinicia)
  const seg=(usar&&!poca)?leerSeg().then(t=>({t}),e=>({e})):null;
  const res=await leerArchivoCargaBase(file,prog); if(!usar||res.personas.length!==1) return res;
  try{ prog("Leyendo con el segundo lector…"); const r0=seg?await seg:await leerSeg().then(t=>({t}),e=>({e})); if(r0.e) throw r0.e; const filas=parseTablaAcuario(arreglarDosisOCR(r0.t)); if(filas.length){ const r=fusionarVacunasPaddle(res.personas[0],filas); res.avisos.push("Segundo lector: confirmó "+r.confirmadas+" vacunas, corrigió "+r.corregidas+(r.agregadas?" y encontró "+r.agregadas+" más":"")+". Lo que dudo está en amarillo."); } }catch(e){ console.warn("segundo lector no disponible",e); }
  return res; }
