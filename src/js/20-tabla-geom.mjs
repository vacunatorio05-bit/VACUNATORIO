/* Tabla «Vacunas» de Acuario/SISA leída por posición de las palabras (no por líneas de texto).
   Cada vacuna ocupa dos renglones: arriba «NOMBRE · dosis · fecha · op · prestador» y abajo «(descripción) · Lote: · número».
   Se ancla en la palabra de la dosis (Dosis/Refuerzo), se corrige la inclinación de la foto y se arma una fila por ancla. */
function tgMediana(a){ if(!a.length) return 0; const s=[...a].sort((x,y)=>x-y); return s[Math.floor(s.length/2)]; }
function tgNum(t){ // «Tra», «Zda», «4ta»… → «1ra», «2da», «4ta»
  const s=String(t||"").replace(/[^A-Za-z0-9|!]/g,""); if(/^[1Il|Tt!i]r?a$/.test(s)&&s.length<=3&&/a$/.test(s)) return "1ra"; if(/^[rt]a$/.test(s)) return "1ra"; if(/^[2Zz]d?a$/.test(s)) return "2da"; if(/^[3]r?a$/.test(s)) return "3ra"; if(/^[4A]t?a$/.test(s)) return "4ta"; if(/^[5S]t?a$/.test(s)) return "5ta"; return s; }
function tgEsAncla(t){ const n=String(t||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9]/g,""); return /^d[o0]sis$/.test(n)||/^refuer[a-z]{1,4}$/.test(n)||/^unica$/.test(n)||/^adicional$/.test(n)||/^neonatal$/.test(n); }
const TG_FECHA=/(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{4})/;
function tgFechaTxt(t){ const x=String(t||"").replace(/(?<=\d)[Oo](?=[\d\/.\-])/g,"0").replace(/(?<=[\d\/.\-])[Oo](?=\d)/g,"0").replace(/(?<=\d)[lI](?=[\d\/.\-])/g,"1").replace(/(?<=[\/.\-])[lI](?=\d)/g,"1"); const m=TG_FECHA.exec(x); return m?{m,f:fechaTextoALibre(m[0])}:null; }
// Un solo dígito mal leído: se prueba cambiar un dígito por otro parecido hasta que la fecha respete el orden de la tabla
const TG_PAR={"0":"862","1":"7","2":"073","3":"85","5":"6","6":"580","7":"1","8":"036","9":"4"};
function tgArreglarFecha(f,prev,sig){ const ok=x=>x&&(!prev||x>=prev)&&(!sig||x<=sig)&&x<=iso(hoy)&&x>="1990-01-01"; if(ok(f)) return {f,cambio:false}; const out=new Set(); const cs=f.split(""); for(let i=0;i<cs.length;i++){ if(cs[i]==="-") continue; for(const r of (TG_PAR[cs[i]]||"")){ const c=[...cs]; c[i]=r; const g=c.join(""); if(ok(g)&&!isNaN(parseISO(g))&&iso(parseISO(g))===g) out.add(g); } } if(out.size===1) return {f:[...out][0],cambio:true}; return {f,cambio:false,dudosa:true}; }
function tablaAcuarioGeom(words){
  const W=(words||[]).filter(w=>w&&w.text&&String(w.text).trim()&&w.bbox).map(w=>{ const b=w.baseline; return {t:String(w.text).trim(),x0:w.bbox.x0,x1:w.bbox.x1,y0:w.bbox.y0,y1:w.bbox.y1,cx:(w.bbox.x0+w.bbox.x1)/2,cy:(w.bbox.y0+w.bbox.y1)/2,h:w.bbox.y1-w.bbox.y0,bs:b&&b.has_baseline&&b.x1-b.x0>=60?(b.y1-b.y0)/(b.x1-b.x0):null}; });
  if(W.length<8) return [];
  const H=tgMediana(W.filter(w=>w.h>8).map(w=>w.h))||20; const maxX=Math.max(...W.map(x=>x.x1));
  // inclinación de la foto: la pendiente que reporta el lector en cada palabra larga (si no, la de dosis↔fecha)
  const bsl=W.filter(w=>w.bs!=null).map(w=>w.bs); let m=bsl.length>=12?tgMediana(bsl):0; if(Math.abs(m)>0.2) m=0;
  const Y=w=>w.cy-m*w.cx;
  // renglones: se ancla en la palabra de la dosis (Dosis/Refuerzo) y en las fechas de la columna «fecha» que no tienen dosis al lado
  const ancl=W.filter(w=>tgEsAncla(w.t)&&w.h<H*2.4&&w.h>H*0.4); if(ancl.length<2) return [];
  const cxm=tgMediana(ancl.map(w=>w.cx)); const anc=ancl.filter(w=>Math.abs(w.cx-cxm)<maxX*0.12); if(anc.length<2) return [];
  const colDos=anc.map(w=>w.x0).sort((a,b)=>a-b)[Math.floor(anc.length*0.1)]; const limNom=colDos-H*2.6;
  const fechasA=[]; anc.forEach(a=>{ let mej=null; W.forEach(d=>{ if(d.x0<a.x1||!tgFechaTxt(d.t)||/\.{2,}|…/.test(d.t)) return; if(Math.abs(Y(d)-Y(a))>H*0.9) return; if(!mej||Math.abs(Y(d)-Y(a))<Math.abs(Y(mej)-Y(a))) mej=d; }); if(mej) fechasA.push(mej); });
  const fx0=tgMediana(fechasA.map(d=>d.x0)), fx1=tgMediana(fechasA.map(d=>d.x1));
  const lista=anc.map(a=>({y:Y(a),a})); const yAnc=lista.map(r=>r.y);
  if(fechasA.length>=2){ W.forEach(d=>{ if(!tgFechaTxt(d.t)||/\.{2,}|…/.test(d.t)||Math.abs(d.x0-fx0)>maxX*0.06) return; const y=Y(d); if(W.some(w=>/^l?ote/i.test(w.t.replace(/[^A-Za-z]/g,""))&&Math.abs(Y(w)-y)<H*0.7&&w.x1<=d.x0+2)) return; if(yAnc.some(v=>Math.abs(v-y)<H*0.9)) return; lista.push({y,a:null,fecha:d}); yAnc.push(y); }); }
  lista.sort((p,q)=>p.y-q.y);
  const pasos=[]; for(let i=1;i<lista.length;i++) pasos.push(lista[i].y-lista[i-1].y); const paso=tgMediana(pasos.filter(x=>x>H*1.2))||H*2.2;
  const filas=[];
  lista.forEach((rw,k)=>{ const ya=rw.y, yTop=ya-H*0.6, yBot=k+1<lista.length?lista[k+1].y-H*0.6:ya+paso;
    const zona=W.filter(w=>{ const y=Y(w); return y>=yTop&&y<yBot; }); const A=zona.filter(w=>Math.abs(Y(w)-ya)<H*0.6).sort((p,q)=>p.x0-q.x0); const B=zona.filter(w=>Math.abs(Y(w)-ya)>=H*0.6).sort((p,q)=>p.x0-q.x0);
    const dw=rw.fecha||A.find(w=>w.x0>=limNom&&tgFechaTxt(w.t)&&!/\.{2,}|…/.test(w.t)); const fecha=dw?(tgFechaTxt(dw.t).f||""):"";
    const nom=A.filter(w=>w.x1<=limNom+H*0.5).map(w=>w.t).join(" ");
    const dosA=A.filter(w=>w.x0>=limNom&&(!dw||w.x1<=dw.x0+2)); const dosTxt=dosA.map((w,i)=>/^[A-Za-z0-9|!]{1,4}$/.test(w.t)&&i<dosA.length-1?tgNum(w.t):w.t).join(" ");
    const rest=dw?A.filter(w=>w.x0>dw.x1-2):[]; const op=rest.findIndex(w=>/^(si|sí|no|s[il1]|n[o0])$/i.test(w.t.replace(/[^A-Za-zí]/g,""))); const prest=(op>=0?rest.slice(op+1):rest).map(w=>w.t).filter(t=>t.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g,"").length>=2).join(" ").replace(/[~`´'"|_]+/g,"").trim();
    const iL=B.findIndex(w=>/^lote/i.test(w.t.replace(/[^A-Za-z0-9]/g,""))); const desc=(iL>=0?B.slice(0,iL):B.filter(w=>w.x1<=limNom+H*0.5)).map(w=>w.t).join(" ");
    let lote=""; if(iL>=0){ const toks=[]; const corte=(fx1||maxX)+H*2.2; for(const w of B.slice(iL+1)){ if(w.x0>corte) break; const t=w.t.replace(/^[:;.\s]+/,""); if(!t) continue; if(/\.{2,}|…/.test(t)){ const a0=t.split(/\.{2,}|…/)[0]; if(a0) toks.push(a0); break; } if(TG_FECHA.test(t)||/^[Vv]to/.test(t)) break; toks.push(t); } lote=toks.filter((t,i)=>i===0||t.replace(/[^A-Za-z0-9]/g,"").length>=3).slice(0,2).join(" ").replace(/[^A-Za-z0-9\- \/]/g,"").trim().toUpperCase(); }
    const r=vacResolver(norm((nom.replace(/[^A-Za-z]/g,"").length>=3?nom:"")+" | "+desc.replace(/lote.*$/i,""))); const d=dosisDeLinea(norm(dosTxt));
    filas.push({vac:r.estado==="nada"?"":r.vac,cands:r.cands,dosis:d,fecha,lote,vacunador:prest,cond:"",rnota:r.nota,restado:r.estado,raw:[nom,dosTxt,fecha,prest,desc,lote].join(" ¦ ")}); });
  // la tabla viene ordenada por fecha: un dígito mal leído se corrige si hay una sola opción parecida
  const out=[];
  filas.forEach((f,i)=>{ const duda=[]; let fecha=f.fecha; if(!fecha) duda.push("no leí la fecha");
    if(fecha){ const prev=(()=>{ for(let j=i-1;j>=0;j--) if(filas[j].fechaFinal) return filas[j].fechaFinal; return ""; })(); const sig=(()=>{ for(let j=i+1;j<filas.length;j++) if(filas[j].fecha) return filas[j].fecha; return ""; })(); const fx=tgArreglarFecha(fecha,prev,sig); if(fx.cambio){ fecha=fx.f; duda.push("corregí un número de la fecha para que siga el orden de la tabla, revisala"); } else if(fx.dudosa) duda.push("la fecha no sigue el orden de la tabla, revisala"); f.fechaFinal=fecha; }
    if(!fecha||fecha>iso(hoy)) return;
    if(f.restado!=="ok") duda.push(f.rnota||"revisá la vacuna"); else if(f.rnota) duda.push(f.rnota); if(!f.dosis) duda.push("no dice la dosis"); if(!f.lote) duda.push("no leí el lote"); else if(!/\d/.test(f.lote)&&f.lote.length<4) duda.push("revisá el lote");
    let dosis=f.dosis; if(!dosis&&f.vac&&f.restado==="ok"){ if(/Antigripal/i.test(f.vac)) dosis="Refuerzo"; else { const n=out.filter(x=>x.vac===f.vac&&/^\d/.test(x.dosis||"")).length+1; if(n<=4) dosis=n+["","ra","da","ra","ta"][n]+" Dosis"; } if(dosis){ const k=duda.indexOf("no dice la dosis"); if(k>=0) duda.splice(k,1); duda.push("la dosis no se leyó: puse «"+dosis+"» por el orden de la tabla, revisala"); } }
    out.push({vac:f.vac,cands:f.cands,dosis,fecha,lote:f.lote,vacunador:/[A-Za-z]{3}/.test(f.vacunador)&&f.vacunador.length>=6?f.vacunador:"",cond:"",duda,raw:f.raw}); });
  out.region=filas.length?{x1:maxX,y0:Math.min(...lista.map(r=>r.y))-H*2.5,y1:Math.max(...lista.map(r=>r.y))+paso*1.2,H,m}:null; out.region=filas.length?{x1:maxX,y0:Math.min(...lista.map(r=>r.y))-H*2.5,y1:Math.max(...lista.map(r=>r.y))+paso*1.2,H,m}:null; return out; }

function tgPuntaje(v){ return (v.vac?1:0)+(v.dosis?1:0)+(v.lote?1:0)+((v.duda||[]).some(d=>/fecha/.test(d))?0:1); }
function tgMismoRenglon(a,b){ return a.fecha===b.fecha&&(!a.vac||!b.vac||a.vac===b.vac)&&(!a.dosis||!b.dosis||a.dosis===b.dosis); }
function tgUnir(listas){ const L=listas.filter(l=>l&&l.length).sort((a,b)=>b.reduce((t,v)=>t+tgPuntaje(v),0)-a.reduce((t,v)=>t+tgPuntaje(v),0)); if(!L.length) return []; const base=L[0].map(v=>({...v,duda:[...(v.duda||[])]}));
  L.slice(1).forEach(l=>l.forEach(v=>{ const b=base.find(x=>tgMismoRenglon(x,v)); if(b){ ["vac","dosis","lote","vacunador"].forEach(k=>{ if(!b[k]&&v[k]){ b[k]=v[k]; b.duda=b.duda.filter(d=>!(k==="vac"&&/vacuna/.test(d))&&!(k==="dosis"&&/dosis/.test(d))&&!(k==="lote"&&/lote/.test(d))); } }); } else if(v.fecha&&v.lote&&!v.vac&&!base.some(x=>x.fecha===v.fecha)) base.push({...v,duda:[...(v.duda||[]),"esta fila la leí solo en una pasada, revisala"]}); else if(v.vac&&v.dosis&&v.lote&&tgPuntaje(v)>=3&&!base.some(x=>x.fecha===v.fecha&&(x.vac===v.vac||!x.vac))) base.push({...v,duda:[...(v.duda||[]),"esta fila la leí solo en una pasada, revisala"]}); }));
  base.sort((a,b)=>a.fecha<b.fecha?-1:a.fecha>b.fecha?1:0); return base; }
// Segunda lectura de la tabla: se recorta solo la tabla de la foto original, se endereza y se agranda, y se lee otra vez
async function tablaGeomMejorada(file,vg,cvw){ try{ const reg=vg.region; if(!reg||!file) return vg; const cv2=await imagenACanvas(file,2000,4000); const r=cv2.width/cvw; const T=enderezarCanvas(cv2); const Hr=reg.H*r;
    const x1=Math.min(T.width,Math.ceil(reg.x1*r)+Math.round(Hr)), y0=Math.max(0,Math.floor(reg.y0*r)), y1=Math.min(T.height,Math.ceil(reg.y1*r)); const cw=x1, ch=y1-y0; if(cw<200||ch<100) return vg;
    const s=Math.max(1,Math.min(2.2,38/Math.max(8,Hr),3600/cw)); const mk=()=>{ const c=document.createElement("canvas"); c.width=Math.round(cw*s); c.height=Math.round(ch*s); const x=c.getContext("2d",{willReadFrequently:true}); x.fillStyle="#fff"; x.fillRect(0,0,c.width,c.height); x.drawImage(T,0,y0,cw,ch,0,0,c.width,c.height); return c; };
    const w=await ocrWorker(); const res=[vg]; const flojas=l=>l.filter(x=>!x.vac||!x.dosis||!x.lote).length; for(const f of [prepararGris,prepararAdaptativo]){ try{ const rr=await w.recognize(f(mk())); const g=tablaAcuarioGeom(rr.data.words); if(g.length>=3) res.push(g); if(flojas(tgUnir(res))===0) break; }catch(e){} }
    const u=tgUnir(res); return u.length>=vg.length?u:vg; }catch(e){ return vg; } }

export { tablaAcuarioGeom, tablaGeomMejorada, tgEsAncla, tgUnir };
