/* ===================== CARNET PDF ===================== */
function aplicacionesDe(p){
  const out=[]; const vistos=new Set();
  (p.historial||[]).forEach(h=>{ out.push(h); vistos.add(h.dosis+"|"+h.fecha); });
  Object.entries(p.aplicadas||{}).forEach(([k,f])=>{ if(!vistos.has(k+"|"+f)) out.push({dosis:k,fecha:f,lote:"",vacunador:"",condicion:"",sinDetalle:true}); });
  return out.sort((a,b)=>a.fecha<b.fecha?-1:1); }
function dibujarCarnet(doc,p,opt={}){
  const W=210; let y=18; marcaDeAgua(doc,W,297,120);
  doc.setFillColor(13,107,110); doc.rect(0,0,W,12,"F"); doc.setTextColor(255); doc.setFontSize(11); doc.setFont("helvetica","bold"); doc.text(opt.titulo||"Certificado de vacunación",14,8);
  doc.setFontSize(8); doc.setFont("helvetica","normal"); doc.text(S.ajustes.establecimiento||estDefault(),W-14,8,{align:"right"});
  if(logoActual()){ try{ doc.addImage(logoActual(),"PNG",W-34,15,20,20); }catch(e){} }
  doc.setTextColor(20); doc.setFontSize(14); doc.setFont("helvetica","bold"); doc.text(((p.apellido||"").toUpperCase()+", "+(p.nombre||"")),14,y+4); y+=10; doc.setFont("helvetica","normal");
  const dat=[(p.dni?(p.tipodoc||"DNI"):(p.idInt?"ID propio (sin DNI)":(p.tipodoc||"DNI")))+": "+(p.dni||p.idInt||"—"),"Nacimiento: "+fmt(p.nac)+"   Edad: "+(p.nac?edadTexto(edadMeses(p.nac)):"—")];
  if(p.escuela) dat.push("Escuela: "+p.escuela+(p.curso?" · "+p.curso:"")); else if(p.domicilio) dat.push("Domicilio: "+p.domicilio);
  doc.setFontSize(9); doc.text(dat,14,y); y+=dat.length*5+6;
  const cols=[14,36,92,122,168]; const head=["Fecha","Vacuna","Dosis","Esquema","Lote"];
  const fila=(arr,bold)=>{ if(y>272){ doc.addPage(); y=18; } doc.setFont("helvetica",bold?"bold":"normal"); arr.forEach((t,i)=>doc.text(doc.splitTextToSize(String(t||"—"),(cols[i+1]||200)-cols[i]-2)[0],cols[i],y)); y+=6; doc.setDrawColor(220); doc.line(14,y-4,196,y-4); };
  doc.setFontSize(8.5); fila(head,true);
  let regs=aplicacionesDe(p); if(opt.desde) regs=regs.filter(h=>h.fecha>=opt.desde); if(opt.hasta) regs=regs.filter(h=>h.fecha<=opt.hasta);
  regs.forEach(h=>{ const r=regla(h.dosis)||{id:h.dosis,vac:h.dosis,dosis:""}; fila([fmt(h.fecha),nombreSisa(r,p,h.fecha),dosisSisa(r),condNueva(h.condicion)||"",h.lote||""]); });
  if(!regs.length) fila(["","Sin vacunas registradas","","",""]);
  if(opt.pendientes!==false&&p.nac){ const res=resumen(p); y+=4; if(y>255){doc.addPage(); y=18;}
    doc.setFont("helvetica","bold"); doc.text("Vacunas pendientes según el calendario:",14,y); y+=5; doc.setFont("helvetica","normal");
    const pend=[...res.atrasada,...res.pendiente].map(r=>nombreSisa(r,p)+" ("+dosisSisa(r)+")").join(", ")||"Ninguna.";
    doc.splitTextToSize(pend,180).forEach(l=>{ doc.text(l,14,y); y+=5; }); }
  y+=6; doc.setFontSize(7); doc.setTextColor(110);
  doc.splitTextToSize("Constancia emitida el "+fmt(iso(hoy))+" a partir de los registros del vacunatorio. No reemplaza el carnet oficial ni el registro nominal en NomiVac/SISA."+(S.ajustes.vacunador?" Vacunador/a: "+S.ajustes.vacunador+".":""),180).forEach(l=>{ doc.text(l,14,y); y+=4; });
}
const slug=t=>String(t||"").replace(/[^\wÁÉÍÓÚÑáéíóúñ]+/g,"_").replace(/^_+|_+$/g,"");

/* ===================== CONSTANCIA DE VACUNACIÓN (para entregar o compartir) ===================== */
function telWA(p){ let t=String(p.telefono||"").replace(/\D/g,""); if(t.startsWith("0")) t=t.slice(1); if(t.startsWith("54")) t=t.slice(2); if(t.startsWith("9")) t=t.slice(1); return t.replace(/^(\d{3,4})15/,"$1"); }
function registrosConstancia(p,alc){ let regs=aplicacionesDe(p); if(alc==="hoy") regs=regs.filter(h=>h.fecha===iso(hoy)); return regs; }
function textoConstancia(p,regs){
  const l=regs.map(h=>{ const r=regla(h.dosis)||{vac:h.dosis,dosis:""}; return "• "+fmt(h.fecha)+" · "+nombreSisa(r,p,h.fecha)+" · "+dosisSisa(r)+(h.lote?" · lote "+h.lote:""); });
  return "Constancia de vacunación — "+(S.ajustes.establecimiento||estDefault())+"\n"+((p.nombre||"")+" "+(p.apellido||"")).trim()+(p.dni?" · "+(p.tipodoc||"DNI")+" "+p.dni:"")+"\n\nVacunas aplicadas:\n"+(l.join("\n")||"(ninguna registrada)")+"\n\nGuardá este mensaje o el PDF: sirve como constancia. Traé siempre el carnet y el DNI al vacunatorio."; }
function dibujarConstancia(doc,p,regs,opt){
  const W=210; let y=42; marcaDeAgua(doc,W,297,120); const est=S.ajustes.establecimiento||estDefault();
  doc.setFillColor(0,91,159); doc.rect(0,0,W,12,"F"); doc.setTextColor(255); doc.setFontSize(11); doc.setFont("helvetica","bold"); doc.text("Constancia de vacunación",14,8);
  doc.setFontSize(8); doc.setFont("helvetica","normal"); doc.text(est,W-14,8,{align:"right"});
  if(logoActual()){ try{ doc.addImage(logoActual(),"PNG",W-34,15,20,20); }catch(e){} }
  doc.setTextColor(20); doc.setFontSize(10.5);
  const nom=((p.apellido||"").toUpperCase()+", "+(p.nombre||"")).trim();
  const parrafo="Se deja constancia de que "+nom+", "+(p.dni?(p.tipodoc||"DNI"):(p.idInt?"ID propio (sin DNI)":(p.tipodoc||"DNI")))+" N° "+(p.dni||p.idInt||"—")+(p.nac?", nacido/a el "+fmt(p.nac):"")+", recibió en el "+est+" ("+(S.ajustes.lugar||"Vacunatorio")+") las vacunas que se detallan a continuación:";
  doc.splitTextToSize(parrafo,175).forEach(l=>{ doc.text(l,14,y); y+=6; }); y+=3;
  const cols=[14,36,96,128,156]; const fila=(arr,b)=>{ if(y>240){ doc.addPage(); y=20; } doc.setFont("helvetica",b?"bold":"normal"); doc.setFontSize(9); arr.forEach((t,i)=>doc.text(doc.splitTextToSize(String(t||"—"),(cols[i+1]||198)-cols[i]-2)[0],cols[i],y)); y+=6.5; doc.setDrawColor(200); doc.line(14,y-4.5,196,y-4.5); };
  fila(["Fecha","Vacuna","Dosis","Lote","Vacunador/a"],true);
  regs.forEach(h=>{ const r=regla(h.dosis)||{vac:h.dosis,dosis:""}; fila([fmt(h.fecha),nombreSisa(r,p,h.fecha),dosisSisa(r),h.lote||"",h.vacunador||opt.vacunador||""]); });
  if(!regs.length) fila(["","Sin vacunas registradas para el período elegido","","",""]);
  y+=8; doc.setFont("helvetica","normal"); doc.setFontSize(10);
  doc.splitTextToSize("Se extiende la presente a pedido del/la interesado/a, para ser presentada ante quien corresponda, en Salta, a "+fmt(iso(hoy))+".",175).forEach(l=>{ if(y>262){doc.addPage();y=20;} doc.text(l,14,y); y+=6; });
  y=Math.max(y+22,236); if(y>262){ doc.addPage(); y=60; }
  doc.setDrawColor(40); doc.line(20,y,90,y); doc.line(120,y,190,y); doc.setFontSize(8.5);
  doc.text("Firma y sello del vacunador/a",55,y+5,{align:"center"}); doc.text("Sello del Centro de Salud",155,y+5,{align:"center"});
  if(opt.vacunador) doc.text(opt.vacunador+(opt.matricula?" · Mat./Legajo "+opt.matricula:""),55,y+10,{align:"center"});
  doc.setFontSize(7); doc.setTextColor(110);
  doc.splitTextToSize("Documento emitido por el vacunatorio a partir de sus registros. Las dosis también se cargan en el registro nominal oficial (NomiVac/SISA). Ante cualquier duda, consultar en el Centro de Salud.",180).forEach((l,i)=>doc.text(l,14,280+i*3.5)); }
function constanciaDialogo(p){
  const alc=el("select",{id:"cn-alc"},[["hoy","Solo lo aplicado hoy"],["todo","Todo el historial"]].map(([k,t])=>el("option",{value:k},t)));
  const vac=el("input",{id:"cn-vac",value:S.ajustes.vacunador||"",placeholder:"Nombre y apellido",autocomplete:"off",style:"width:100%;box-sizing:border-box"});
  const mat=el("input",{id:"cn-mat",value:S.ajustes.matricula||"",placeholder:"Matrícula o legajo (opcional)",autocomplete:"off",style:"width:100%;box-sizing:border-box"});
  const guardarAj=()=>{ S.ajustes.vacunador=vac.value.trim(); S.ajustes.matricula=mat.value.trim(); save(); };
  const armar=async()=>{ try{ await cargarJsPDF(); }catch(e){ toast(e.message); return null; }
    guardarAj(); const regs=registrosConstancia(p,alc.value); const doc=new window.jspdf.jsPDF({unit:"mm",format:"a4"}); dibujarConstancia(doc,p,regs,{vacunador:vac.value.trim(),matricula:mat.value.trim()});
    return {regs,blob:doc.output("blob"),nombre:"Constancia_"+slug(p.apellido||"paciente")+"_"+(p.dni||"")+"_"+iso(hoy)+".pdf"}; };
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"},
    el("p",{class:"small muted"},"Arma una constancia con texto formal, la fecha de hoy y lugar para firma y sello. Después la compartís por WhatsApp, mail o la imprimís."),
    el("label",{},"¿Qué vacunas incluye?",alc),el("label",{},"Vacunador/a que firma",vac),el("label",{},"Matrícula o legajo",mat),
    el("button",{class:"btn big",onclick:async()=>{ const a=await armar(); if(!a) return; const f=puedeCompartir(a.nombre,a.blob,"application/pdf");
        if(f){ try{ await navigator.share({files:[f],title:a.nombre,text:textoConstancia(p,a.regs)}); }catch(e){ if(!e||e.name!=="AbortError") await descargarArchivo(a.nombre,a.blob,"application/pdf"); } }
        else { await descargarArchivo(a.nombre,a.blob,"application/pdf"); toast("Se descargó el PDF. Adjuntalo en WhatsApp o en el mail."); } }},"📤 Compartir el PDF (WhatsApp, mail…)"),
    el("button",{class:"btn ghost",onclick:async()=>{ const a=await armar(); if(a) descargarArchivo(a.nombre,a.blob,"application/pdf"); }},"⬇ Descargar / imprimir"),
    p.telefono?el("button",{class:"btn ghost",onclick:()=>{ guardarAj(); const t=telWA(p); window.open("https://wa.me/549"+t+"?text="+encodeURIComponent(textoConstancia(p,registrosConstancia(p,alc.value))),"_blank","noopener"); }},"💬 Mandar el detalle en texto por WhatsApp"):null,
    el("button",{class:"btn ghost",onclick:()=>{ guardarAj(); const regs=registrosConstancia(p,alc.value); location.href="mailto:?subject="+encodeURIComponent("Constancia de vacunación")+"&body="+encodeURIComponent(textoConstancia(p,regs)); }},"✉ Mandar el detalle en texto por mail"),
    el("p",{class:"small muted"},"Escribí la dirección o el número solo si la persona te lo pide. Lo aplicado también hay que cargarlo en NomiVac."));
  abrirOverlay("Constancia de vacunación",c); }

/* ===================== CARNET DE VACUNACIÓN (frente: datos · dorso: tabla enmarcada) y MARCA DE AGUA ===================== */
// Marca de agua: usa SOLO el logo que Nelson subió en Registro → Logo (queda en el celular; no está en el repo)
function marcaDeAgua(doc,W,H,tam){ const L=S.ajustes&&S.ajustes.logo; if(!L) return;
  try{ const fmtImg=/^data:image\/jpe?g/i.test(L)?"JPEG":"PNG"; const t=tam||Math.min(W,H)*0.62;
    if(doc.GState&&doc.setGState){ doc.saveGraphicsState(); doc.setGState(new doc.GState({opacity:0.08})); doc.addImage(L,fmtImg,(W-t)/2,(H-t)/2,t,t); doc.restoreGraphicsState(); }
    else doc.addImage(L,fmtImg,(W-t)/2,(H-t)/2,t,t,undefined,"NONE"); }catch(e){} }
const ORDEN_VAC=[/bcg/,/hepatitis b/,/quintuple|pentavalente|quíntuple/,/salk|ipv|polio/,/rotavirus/,/neumococo/,/meningo/,/gripe|antigripal|influenza/,/hepatitis a/,/triple viral|doble viral|sarampion|sarampión/,/varicela/,/celular|dpt/,/acelular|dtpa/,/doble|dt\b/,/vph|papiloma/,/fiebre amarilla/,/dengue/,/vsr|sincicial/,/rabia|antirr/];
const rangoVac=n=>{ n=norm(n); const i=ORDEN_VAC.findIndex(r=>r.test(n)); return i<0?99:i; };
// Formato del Centro: libreta A5 apaisada de 2 caras. Cara 1: calendario (izquierda) + tapa con datos (derecha). Cara 2: grilla fija vacuna/dosis con fecha, lote y firma y sello.
const CARNET_NINOS={titulo:"NIÑOS Y ADOLESCENTES",
 izq:[["HEPATITIS B (HB)",[["Neonatal","neo"]],/hepatitis b/],["BCG",[["Única dosis","u"]],/bcg/],["ROTAVIRUS",[["1ª dosis","1"],["2ª dosis","2"]],/rotavirus/],["NEUMOCOCO CONJUGADA",[["1ª dosis","1"],["2ª dosis","2"],["Refuerzo","r"]],/neumococo/],["QUÍNTUPLE (DTP-HB-Hib)",[["1ª dosis","1"],["2ª dosis","2"],["3ª dosis","3"],["1º Refuerzo","r"]],/quintuple|pentavalente/],["ANTIPOLIOMIELÍTICA INACTIVADA (IPV)",[["1ª dosis","1"],["2ª dosis","2"],["3ª dosis","3"],["Refuerzo","r"]],/salk|ipv|polio/],["MENINGOCOCO (ACYW)",[["1ª dosis","1"],["2ª dosis","2"],["Refuerzo","r"],["Única dosis","u"]],/meningo/]],
 der:[["ANTIGRIPAL",[["1ª dosis","1"],["2ª dosis","2"]],/gripe|antigripal|influenza/],["HEPATITIS A (HA)",[["Única dosis","u"]],/hepatitis a/],["TRIPLE VIRAL (SRP)",[["1ª dosis","1"],["2ª dosis","2"]],/triple viral|sarampion|sarampión/],["VARICELA",[["1ª dosis","1"],["2ª dosis","2"]],/varicela/],["TRIPLE BACTERIANA CELULAR (DTP)",[["2º Refuerzo","r"]],/celular|dpt/],["TRIPLE BACTERIANA ACELULAR (dTpa)",[["Refuerzo","r"]],/acelular|dtpa/],["VIRUS PAPILOMA HUMANO (VPH)",[["Única dosis","u"]],/vph|papiloma/],["FIEBRE AMARILLA (FA)",[["1ª dosis","1"],["Refuerzo","r"]],/fiebre amarilla/]],
 cal:[["Recién nacido","BCG · Hepatitis B (primeras 12 horas)"],["2 meses","Neumococo · Quíntuple · IPV · Rotavirus (1ª)"],["3 meses","Meningococo (1ª)"],["4 meses","Neumococo · Quíntuple · IPV · Rotavirus (2ª)"],["5 meses","Meningococo (2ª)"],["6 meses","Quíntuple · IPV (3ª) · Antigripal anual"],["12 meses","Neumococo (refuerzo) · Hepatitis A · Triple viral (1ª)"],["15 meses","Meningococo (refuerzo) · Varicela (1ª)"],["18 meses","Quíntuple (refuerzo) · Fiebre amarilla*"],["5 años","IPV · Triple viral · Varicela · Triple bacteriana celular"],["11 años","VPH · dTpa · Meningococo · Hepatitis B (completar) · Fiebre amarilla*"]],
 nota:"* Fiebre amarilla: solo en zona de riesgo. Consultá siempre con el equipo de salud."};
const CARNET_ADULTOS={titulo:"ADULTOS",
 izq:[["HEPATITIS B (HB)",[["1ª dosis","1"],["2ª dosis","2"],["3ª dosis","3"]],/hepatitis b/],["ANTIGRIPAL",[["Dosis anual","1"],["Dosis anual","2"],["Dosis anual","3"]],/gripe|antigripal|influenza/],["NEUMOCOCO CONJUGADA",[["Única dosis","u"]],/neumococo/],["TRIPLE BACTERIANA ACELULAR (dTpa)",[["Una dosis","u"],["Refuerzo","r"]],/acelular|dtpa/]],
 der:[["DOBLE BACTERIANA (dT)",[["1ª dosis","1"],["2ª dosis","2"],["3ª dosis","3"],["Refuerzo","r"]],/doble bacteriana|\bdt\b/],["DOBLE / TRIPLE VIRAL (SR / SRP)",[["1ª dosis","1"],["2ª dosis","2"]],/triple viral|doble viral|sarampion|sarampión/],["VIRUS SINCICIAL RESPIRATORIO (VSR)",[["Única dosis","u"]],/vsr|sincicial/],["FIEBRE AMARILLA (FA)",[["Única dosis","u"]],/fiebre amarilla/],["HEPATITIS A (HA)",[["Única dosis","u"]],/hepatitis a/]],
 cal:[["Desde los 15 años","Triple viral · dT (refuerzo cada 10 años) · Hepatitis B (completar)"],["Adultos","Antigripal anual (riesgo) · Neumococo (riesgo) · dT cada 10 años"],["Embarazadas","Antigripal · dTpa (desde la semana 20) · VSR (semana 32 a 36) · Hepatitis B"],["Puérperas","Antigripal (hasta 10 días, si no la recibió)"],["Personal de salud","Antigripal anual · Hepatitis B · Triple viral · dTpa cada 5 años*"],["65 años y más","Antigripal anual · Neumococo conjugada"]],
 nota:"* dTpa cada 5 años: personal que atiende menores de 12 meses."};
function claveDosis(t){ t=norm(t||""); if(/neonat/.test(t)) return "neo"; if(/unica|unico/.test(t)) return "u"; if(/ref/.test(t)) return "r"; const m=/(\d)\s*(er|ra|da|ro|°|º)?\s*dosis|^(\d)/.exec(t)||/(\d)/.exec(t); return m?(m[1]||m[3]):""; }
function dibujarCarnetNuevo(doc,p){
  const W=220,H=150, est="Centro de Salud N° 41", azul=[0,91,159], gris=[225,225,225];
  const adulto=p.nac&&edadMeses(p.nac)>=18*12; const T=adulto?CARNET_ADULTOS:CARNET_NINOS;
  const nom=((p.nombre||"")+" "+(p.apellido||"")).trim();
  // ---- CARA 1: calendario (izq) + tapa con datos (der) ----
  marcaDeAgua(doc,W,H,100);
  doc.setDrawColor(90); doc.setLineWidth(0.4); doc.rect(6,6,W-12,H-12);
  doc.setTextColor(20); doc.setFont("helvetica","bold"); doc.setFontSize(11); doc.text("Calendario de Vacunación",10,14);
  doc.setFont("helvetica","normal"); doc.setFontSize(7); doc.text("Este documento es importante, cuidalo.",10,18.5);
  let y=25; doc.setFontSize(7.2);
  T.cal.forEach(([ed,vs],i)=>{ const l=doc.splitTextToSize(vs,66); const h=Math.max(1,l.length)*3.4+2.4; if(i%2===0){ doc.setFillColor(...gris); doc.rect(9,y-3.6,96,h,"F"); }
    doc.setFont("helvetica","bold"); doc.text(ed,10.5,y); doc.setFont("helvetica","normal"); doc.text(l,36,y); y+=h; });
  doc.setFontSize(6.2); doc.setTextColor(90); doc.splitTextToSize(T.nota,94).forEach(l=>{ doc.text(l,10.5,y+2); y+=3; });
  doc.setDrawColor(150); doc.line(108,10,108,H-10);
  // tapa
  const X=114, Wd=W-X-10; doc.setTextColor(20); doc.setFont("helvetica","bold"); doc.setFontSize(15); doc.text("Carnet de Vacunación",X,19); doc.setFontSize(10); doc.text(T.titulo,X,26);
  doc.setFont("helvetica","normal"); doc.setFontSize(8); doc.text("Las vacunas son obligatorias.",X,32);
  const campos=[["Nombre y Apellido",nom.toUpperCase()],["Fecha de Nacimiento",p.nac?fmt(p.nac):""],[(p.tipodoc||"DNI"),p.dni||""],["Teléfono",p.telefono||""],["Domicilio",[p.domicilio,p.barrio?("B° "+p.barrio):""].filter(Boolean).join(" · ")],["Localidad","Tres Cerritos"],["Provincia","Salta"]];
  campos.forEach(([et,v],i)=>{ const yy=38+i*11.5; if(i%2===0){ doc.setFillColor(...gris); doc.rect(X-2,yy-1,Wd+4,10.5,"F"); } doc.setDrawColor(120); doc.setLineWidth(0.2); doc.line(X-2,yy+9.5,X+Wd+2,yy+9.5);
    doc.setFont("helvetica","normal"); doc.setFontSize(6.5); doc.setTextColor(90); doc.text(et,X,yy+2.8); doc.setFont("helvetica","bold"); doc.setFontSize(10); doc.setTextColor(20); doc.text(doc.splitTextToSize(String(v||""),Wd-2)[0]||"",X,yy+7.8); });
  doc.setFont("helvetica","normal"); doc.setFontSize(7); doc.setTextColor(90); doc.text("Centro de Salud N° 41 Gerónimo Angeletti · Tres Cerritos · Salta",X,H-12);
  if(p.tutor){ doc.setFontSize(6.5); doc.text("Madre, padre o tutor: "+p.tutor,X,H-16); }
  // ---- CARA 2: grilla fija ----
  doc.addPage(); marcaDeAgua(doc,W,H,100);
  const regs=aplicacionesDe(p).map(h=>{ const r=regla(h.dosis)||{vac:h.dosis,dosis:""}; return {h,vac:nombreSisa(r,p,h.fecha),dosis:dosisSisa(r)}; }).sort((a,b)=>a.h.fecha<b.h.fecha?-1:1);
  const grupos=[...T.izq,...T.der]; const asign=new Map(); const otras=[];
  regs.forEach(r=>{ const n=norm(r.vac); const g=grupos.find(x=>x[2].test(n)); if(!g){ otras.push(r); return; }
    const sl=g[1]; const k=claveDosis(r.dosis); let idx=sl.findIndex((x,i)=>x[1]===k&&!asign.has(g[0]+i));
    if(idx<0&&k==="r") idx=sl.findIndex((x,i)=>x[1]==="r"&&!asign.has(g[0]+i));
    if(idx<0) idx=sl.findIndex((x,i)=>!asign.has(g[0]+i)&&(x[1]==="1"||x[1]==="2"||x[1]==="3"||x[1]==="u"||x[1]==="r")&&!regs.some(o=>o!==r&&grupos.find(z=>z[2].test(norm(o.vac)))===g&&claveDosis(o.dosis)===x[1]));
    if(idx<0) otras.push(r); else asign.set(g[0]+idx,r); });
  const cols=[0,27,44,60,76,100]; // relativo: vacuna, dosis, fecha, lote, firma
  const tabla=(x0,lista,filasExtra,y0,alto,off)=>{ const w=cols[5]; doc.setFont("helvetica","bold"); doc.setFontSize(6.4); doc.setTextColor(20); doc.setFillColor(...gris); doc.rect(x0,y0,w,8,"F");
    doc.text("Vacuna",x0+cols[0]+13.5,y0+5,{align:"center"}); doc.text("Dosis",x0+cols[1]+8.5,y0+5,{align:"center"}); doc.text("Fecha",x0+cols[2]+8,y0+5,{align:"center"}); doc.text("Lote",x0+cols[3]+8,y0+5,{align:"center"}); doc.text("Vacunatorio",x0+cols[4]+12,y0+3.4,{align:"center"}); doc.text("Firma y Sello",x0+cols[4]+12,y0+6.5,{align:"center"});
    let y=y0+8; doc.setDrawColor(110); doc.setLineWidth(0.25);
    lista.forEach(g=>{ const h=g[1].length*alto; doc.setFont("helvetica","bold"); doc.setFontSize(6); const nl=doc.splitTextToSize(g[0],cols[1]-3); doc.text(nl,x0+cols[0]+13.5,y+h/2-(nl.length-1)*1.2+0.8,{align:"center"});
      g[1].forEach(([lab],i)=>{ const r=asign.get(g[0]+i); const yy=y+i*alto; doc.setFont("helvetica","normal"); doc.setFontSize(6.2); doc.text(lab,x0+cols[1]+8.5,yy+alto/2+1,{align:"center"});
        if(r){ doc.setFont("helvetica","bold"); doc.setFontSize(6.2); doc.text(fmt(r.h.fecha),x0+cols[2]+8,yy+alto/2+1,{align:"center"}); doc.text(doc.splitTextToSize(String(r.h.lote||""),cols[4]-cols[3]-1)[0]||"",x0+cols[3]+8,yy+alto/2+1,{align:"center"}); doc.setFontSize(5.4); doc.text(["Centro de Salud","N° 41"],x0+cols[4]+12,yy+alto/2-0.2,{align:"center"}); }
        doc.line(x0+cols[1],yy+alto,x0+w,yy+alto); });
      doc.setLineWidth(0.45); doc.line(x0,y+h,x0+w,y+h); doc.setLineWidth(0.25); y+=h; });
    if(filasExtra){ doc.setFont("helvetica","bold"); doc.setFontSize(6.4); doc.text("OTRAS",x0+cols[0]+13.5,y+filasExtra*alto/2+1,{align:"center"});
      for(let i=0;i<filasExtra;i++){ const yy=y+i*alto; const r=otras[i+(off||0)];
        if(r){ doc.setFont("helvetica","normal"); doc.setFontSize(5.4); doc.text(doc.splitTextToSize(r.vac+" "+r.dosis,cols[2]-cols[1]-1).slice(0,2),x0+cols[1]+1,yy+alto/2-0.4); doc.setFont("helvetica","bold"); doc.setFontSize(6.2); doc.text(fmt(r.h.fecha),x0+cols[2]+8,yy+alto/2+1,{align:"center"}); doc.text(String(r.h.lote||""),x0+cols[3]+8,yy+alto/2+1,{align:"center"}); doc.setFontSize(5.4); doc.text(["Centro de Salud","N° 41"],x0+cols[4]+12,yy+alto/2-0.2,{align:"center"}); }
        doc.line(x0+cols[1],yy+alto,x0+w,yy+alto); } y+=filasExtra*alto; }
    doc.setLineWidth(0.5); doc.rect(x0,y0,w,y-y0); doc.setLineWidth(0.25); [1,2,3,4].forEach(i=>doc.line(x0+cols[i],y0+8,x0+cols[i],y)); };
  const nIzq=T.izq.reduce((t,g)=>t+g[1].length,0), nDer=T.der.reduce((t,g)=>t+g[1].length,0), tot=Math.max(nIzq,nDer+4);
  const alto=Math.min(6.9,(H-12-8-14)/tot); const yTab=10;
  const exI=Math.max(0,tot-nIzq); tabla(8,T.izq,exI,yTab,alto,0); tabla(W-8-cols[5],T.der,Math.max(0,tot-nDer),yTab,alto,exI);
  doc.setFont("helvetica","normal"); doc.setFontSize(6); doc.setTextColor(90); doc.text("Carnet de vacunación · "+nom.toUpperCase()+" · emitido el "+fmt(iso(hoy))+" · Centro de Salud N° 41 Gerónimo Angeletti · Tres Cerritos",W/2,H-6.5,{align:"center"});
}

/* ===================== CARNET SOBRE LA PLANTILLA OFICIAL (CUV en blanco, incluida en la app) ===================== */
// Se dibujan encima de las imágenes del carnet en blanco: datos del paciente, dosis, fechas, lotes y sello. Medidas en puntos (623,6 x 425,2).
const R=(...a)=>a;
const CPL={
 ninos:{img:"carnet/ninos",
  xL:{dosis:[109,163],fecha:[163,200],lote:[200,239],firma:[239,307]}, xR:{dosis:[385.2,438.1],fecha:[438.1,475.9],lote:[475.9,514.3],firma:[514.3,582]},
  izq:[{re:/hepatitis b/,rows:[["neo",43,71]]},{re:/bcg/,rows:[["u",71,99]]},{re:/rotavirus/,rows:[["1",99,117.5],["2",117.5,135.7]]},{re:/neumococo/,rows:[["1",135.7,154.1],["2",154.1,171.8],["r",171.8,190.2]]},{re:/quintuple|pentavalente/,rows:[["1",190.2,208.7],["2",208.7,226.6],["3",226.6,244.8],["r",244.8,263.6]]},{re:/salk|ipv|polio/,rows:[["1",263.6,281],["2",281,299.4],["3",299.4,317.9],["r",317.9,336.1]]},{re:/meningo/,rows:[["1",336.1,353.8],["2",353.8,372.2],["r",372.2,390.2],["u",390.2,408.3]]}],
  der:[{re:/gripe|antigripal|influenza/,rows:[["1",43,61.2],["2",61.2,79.9],["3",79.9,97.7]]},{re:/hepatitis a/,rows:[["u",97.7,126.3]]},{re:/triple viral|sarampion|sarampión/,rows:[["1",126.3,144.5],["2",144.5,162.7]]},{re:/varicela/,rows:[["1",162.7,180.9],["2",180.9,199.1]]},{re:/celular|dpt/,rows:[["r",199.1,233]]},{re:/acelular|dtpa/,rows:[["r",233,267.4]]},{re:/vph|papiloma/,rows:[["u",267.4,305.1]]},{re:/fiebre amarilla/,rows:[["1",305.1,322.2],["r",322.2,340]]}],
  otrasL:[], otrasR:[R(340,357.2),R(357.2,375.4),R(375.4,392.5),R(392.5,408.3)], dosisImpresa:true},
 adultos:{img:"carnet/adultos",
  xL:{dosis:[102,145.4],fecha:[145.4,187.4],lote:[187.4,228.8],firma:[228.8,290]}, xR:{dosis:[412,455.4],fecha:[455.4,497.4],lote:[497.4,538.8],firma:[538.8,600]},
  izq:[{re:/doble bacteriana|\bdt\b/,rows:[["s",60,81.6],["s",81.6,103.8],["s",103.8,124.3],["s",124.3,146.5]]},{re:/acelular|dtpa/,rows:[["s",146.5,168.6],["s",168.6,190.8],["s",190.8,212.4],["s",212.4,233.6]]},{re:/triple viral|doble viral|sarampion|sarampión/,rows:[["s",233.6,255.2],["s",255.2,276.7]]},{re:/neumococo/,rows:[["s",276.7,298.3],["s",298.3,319.4],["s",319.4,340]]},{re:/hepatitis b/,rows:[["1",340,364.4],["2",364.4,386.5],["3",386.5,408.3]],impresa:true}],
  der:[{re:/gripe|antigripal|influenza/,rows:[["s",60,81.6],["s",81.6,103.8],["s",103.8,124.3],["s",124.3,146.5],["s",146.5,168.6],["s",168.6,190.8],["s",190.8,214.4]]},{re:/vsr|sincicial/,rows:[["s",214.4,253.2]]}],
  otrasL:[], otrasR:[R(253.2,275.2),R(275.2,299),R(299,321.5),R(321.5,342.6),R(342.6,364.4),R(364.4,386.5),R(386.5,408.3)], dosisImpresa:false}};
const COVER_Y=[154.6,186,218,247.3,277.6,313.8,345.5], COVER_X=[407.6,414.6,363.6,377.4,380.8,380.4,380.3];
const _imgsCarnet={};
async function imgCarnet(base,n){ const k=base+"-"+n; if(_imgsCarnet[k]) return _imgsCarnet[k];
  const r=await fetch(k+".jpg"); if(!r.ok) throw new Error("sin plantilla"); const b=await r.blob();
  return _imgsCarnet[k]=await new Promise((ok,no)=>{ const f=new FileReader(); f.onload=()=>ok(f.result); f.onerror=no; f.readAsDataURL(b); }); }
function asignarCarnet(regs,grupos){ const asign=new Map(), otras=[]; const grupoDe=r=>grupos.find(g=>g.re.test(norm(r.vac)));
  regs.forEach(r=>{ const g=grupoDe(r); if(!g){ otras.push(r); return; } const k=claveDosis(r.dosis); const rows=g.rows; const libre=i=>!asign.has(g.re.source+i);
    let i=rows.findIndex((x,j)=>x[0]===k&&libre(j)); if(i<0&&k==="r") i=rows.findIndex((x,j)=>x[0]==="r"&&libre(j));
    if(i<0) i=rows.findIndex((x,j)=>x[0]==="s"&&libre(j));
    if(i<0) i=rows.findIndex((x,j)=>libre(j)&&!regs.some(o=>o!==r&&grupoDe(o)===g&&claveDosis(o.dosis)===x[0]));
    if(i<0) otras.push(r); else asign.set(g.re.source+i,r); });
  return {asign,otras}; }
function dibujarCarnetPlantilla(doc,p,img1,img2,C){
  const W=623.622,H=425.197; const adulto=C===CPL.adultos;
  const sello=(x,y,w,h)=>{ doc.setFont("helvetica","bold"); doc.setFontSize(6.2); doc.setTextColor(20); doc.text("Centro de Salud",x+w/2,y+h/2-0.6,{align:"center"}); doc.text("N° 41",x+w/2,y+h/2+6.4,{align:"center"}); };
  const mark=()=>{ const L=S.ajustes&&S.ajustes.logo; if(!L) return; try{ const f=/^data:image\/jpe?g/i.test(L)?"JPEG":"PNG"; const t=300; if(doc.GState&&doc.setGState){ doc.saveGraphicsState(); doc.setGState(new doc.GState({opacity:0.12})); doc.addImage(L,f,(W-t)/2,(H-t)/2,t,t); doc.restoreGraphicsState(); } }catch(e){} };
  // CARA 1
  doc.addImage(img1,"JPEG",0,0,W,H); mark();
  const nom=((p.nombre||"")+" "+(p.apellido||"")).trim().toUpperCase();
  const dom=[p.domicilio,p.barrio?("B° "+p.barrio):""].filter(Boolean).join(" · ");
  const vals=[nom,p.nac?fmt(p.nac):"",p.dni||"",p.telefono||"",dom,"Tres Cerritos, Salta","Salta"];
  doc.setFont("helvetica","bold"); doc.setTextColor(0);
  vals.forEach((v,i)=>{ let sz=i===4?9.2:10.5; const maxW=594-COVER_X[i]; doc.setFontSize(sz); while(sz>6&&doc.getTextWidth(v)>maxW){ sz-=0.4; doc.setFontSize(sz); } doc.text(String(v),COVER_X[i],COVER_Y[i]); });
  // CARA 2
  doc.addPage(); doc.addImage(img2,"JPEG",0,0,W,H); mark();
  const regs=aplicacionesDe(p).map(h=>{ const r=regla(h.dosis)||{vac:h.dosis,dosis:""}; return {h,vac:nombreSisa(r,p,h.fecha),dosis:dosisSisa(r)}; }).sort((a,b)=>a.h.fecha<b.h.fecha?-1:1);
  const {asign,otras}=asignarCarnet(regs,[...C.izq,...C.der]);
  const celda=(r,xs,a,b,etDosis)=>{ const cy=(a+b)/2; doc.setTextColor(0); doc.setFont("helvetica","bold");
    if(etDosis){ doc.setFont("helvetica","normal"); doc.setFontSize(5.4); const t=doc.splitTextToSize(r.dosis||"",xs.dosis[1]-xs.dosis[0]-3).slice(0,2); doc.text(t,(xs.dosis[0]+xs.dosis[1])/2,cy-(t.length-1)*2.5+1.5,{align:"center"}); doc.setFont("helvetica","bold"); }
    doc.setFontSize(5.8); doc.text(fmt(r.h.fecha),(xs.fecha[0]+xs.fecha[1])/2,cy+2,{align:"center"});
    const lt=String(r.h.lote||""); if(lt){ let sz=lt.length<=6?8.5:6; doc.setFontSize(sz); const mw=xs.lote[1]-xs.lote[0]-3; while(sz>4&&doc.getTextWidth(lt)>mw){ sz-=0.3; doc.setFontSize(sz); } doc.text(lt,(xs.lote[0]+xs.lote[1])/2,cy+2.4,{align:"center"}); }
    sello(xs.firma[0],a,xs.firma[1]-xs.firma[0],b-a); };
  [[C.izq,C.xL],[C.der,C.xR]].forEach(([gs,xs])=>gs.forEach(g=>g.rows.forEach(([k,a,b],i)=>{ const r=asign.get(g.re.source+i); if(r) celda(r,xs,a,b,!C.dosisImpresa&&!g.impresa); })));
  let oi=0; [[C.otrasL,C.xL],[C.otrasR,C.xR]].forEach(([rows,xs])=>rows.forEach(([a,b])=>{ const r=otras[oi++]; if(!r) return;
    doc.setFont("helvetica","normal"); doc.setFontSize(5); doc.setTextColor(0); const t=doc.splitTextToSize((r.vac+" "+(r.dosis||"")).trim(),xs.dosis[1]-xs.dosis[0]-3).slice(0,3); doc.text(t,xs.dosis[0]+1.5,(a+b)/2-(t.length-1)*2.4+1.4);
    celda(r,xs,a,b,false); }));
  // Si hay más vacunas «otras» que renglones en el carnet, siguen en una hoja de continuación: nada aplicado queda sin salir
  const resto=otras.slice(oi); if(resto.length){ const L=[...resto]; while(L.length){ doc.addPage(); doc.setFillColor(255); doc.rect(0,0,W,H,"F"); mark(); doc.setTextColor(0); doc.setFont("helvetica","bold"); doc.setFontSize(10); doc.text("Carnet Unificado de Vacunación — Otras vacunas (continuación)",20,24); doc.setFontSize(8); doc.setFont("helvetica","normal"); doc.text(nom+(docTxt(p)?" · "+docTxt(p):""),20,36);
    const cols=[20,230,300,370,440,604]; const hs=["Vacuna","Dosis","Fecha","Lote","Firma y sello"]; doc.setDrawColor(60); doc.setFont("helvetica","bold"); doc.setFontSize(8); hs.forEach((t,i)=>{ doc.text(t,(cols[i]+cols[i+1])/2,50,{align:"center"}); }); let y=56;
    L.splice(0,14).forEach(r=>{ doc.rect(cols[0],y,cols[5]-cols[0],22); cols.slice(1,5).forEach(x=>doc.line(x,y,x,y+22)); doc.setFont("helvetica","normal"); doc.setFontSize(7); const t=doc.splitTextToSize(r.vac||"",200).slice(0,2); doc.text(t,cols[0]+3,y+9); doc.setFontSize(6.5); doc.text(doc.splitTextToSize(r.dosis||"",64).slice(0,2),(cols[1]+cols[2])/2,y+9,{align:"center"}); doc.text(fmt(r.h.fecha),(cols[2]+cols[3])/2,y+13,{align:"center"}); doc.text(String(r.h.lote||""),(cols[3]+cols[4])/2,y+13,{align:"center"}); sello(cols[4],y,cols[5]-cols[4],22); y+=22; }); } }
}

/* ===================== CONSTANCIA DE VISITA (PDF con logo) ===================== */
function dibujarConstanciaVisita(doc,v,opt){
  const W=210; let y=42; const est=S.ajustes.establecimiento||estDefault(); marcaDeAgua(doc,W,297,120);
  doc.setFillColor(0,91,159); doc.rect(0,0,W,12,"F"); doc.setTextColor(255); doc.setFont("helvetica","bold"); doc.setFontSize(11); doc.text("Constancia de visita",14,8);
  doc.setFontSize(8); doc.setFont("helvetica","normal"); doc.text(est,W-14,8,{align:"right"});
  if(logoActual()){ try{ doc.addImage(logoActual(),/^data:image\/jpe?g/i.test(logoActual())?"JPEG":"PNG",W-34,15,20,20); }catch(e){} }
  const tipo=(TIPOS_VIS.find(t=>t[0]===(v.tipo||"vacunacion"))||[])[1]||"Visita"; const res=(RESULTADOS.find(r=>r[0]===v.resultado)||[])[1]||v.resultado||"";
  doc.setTextColor(20); doc.setFont("helvetica","normal"); doc.setFontSize(10.5);
  const parr="Se deja constancia de que el día "+fmt(v.fecha)+(v.hora?" a las "+v.hora+" hs":"")+", personal del "+est+" realizó una visita de tipo «"+tipo+"»"+(v.direccion?" en "+v.direccion:"")+(v.personas?", a: "+v.personas:"")+".";
  doc.splitTextToSize(parr,175).forEach(l=>{ doc.text(l,14,y); y+=6; }); y+=4;
  const fila=(et,val)=>{ if(!val) return; doc.setFont("helvetica","bold"); doc.setFontSize(9.5); doc.text(et,14,y); doc.setFont("helvetica","normal"); const l=doc.splitTextToSize(String(val),135); doc.text(l,58,y); y+=Math.max(1,l.length)*5.2+2; };
  fila("Tipo de visita",tipo); fila("Situación / enfermedad",v.detalle); fila("Resultado",res); fila("Personas visitadas",v.personas); fila("DNI",v.dni); fila("Vacunas aplicadas",v.vacunas); fila("Fecha de notificación",v.notificacion?fmt(v.notificacion):"");
  fila("Dirección",v.direccion); if(v.lat!=null) fila("Ubicación (GPS)",v.lat+", "+v.lng); fila("Observaciones",v.obs);
  y=Math.max(y+24,236); if(y>262){ doc.addPage(); marcaDeAgua(doc,W,297,120); y=60; }
  doc.setDrawColor(40); doc.line(20,y,90,y); doc.line(120,y,190,y); doc.setFontSize(8.5); doc.setFont("helvetica","normal");
  doc.text("Firma y sello del vacunador/a",55,y+5,{align:"center"}); doc.text("Sello del Centro de Salud N° 41",155,y+5,{align:"center"});
  const vn=v.vacunador||S.ajustes.vacunador||""; if(vn) doc.text(vn+(S.ajustes.matricula?" · Mat./Legajo "+S.ajustes.matricula:""),55,y+10,{align:"center"});
  doc.setFontSize(7); doc.setTextColor(110); doc.text("Emitida el "+fmt(iso(hoy))+" a partir de los registros del vacunatorio.",14,282); }
async function constanciaVisitaPDF(v){
  try{ await cargarJsPDF(); }catch(e){ toast(e.message); return; }
  const doc=new window.jspdf.jsPDF({unit:"mm",format:"a4"}); dibujarConstanciaVisita(doc,v);
  return guardarArchivo("Constancia_visita_"+(v.fecha||iso(hoy))+"_"+slug((v.personas||v.direccion||"visita").slice(0,30))+".pdf",doc.output("blob"),"application/pdf"); }
async function carnetPDF(p){
  try{ await cargarJsPDF(); }catch(e){ toast(e.message); return; }
  const nombre="Carnet_"+slug(p.apellido||"paciente")+"_"+(p.dni||"")+"_"+iso(hoy)+".pdf";
  try{ const adulto=p.nac&&edadMeses(p.nac)>=18*12; const C=adulto?CPL.adultos:CPL.ninos;
    const [i1,i2]=await Promise.all([imgCarnet(C.img,1),imgCarnet(C.img,2)]);
    const doc=new window.jspdf.jsPDF({unit:"pt",format:[623.622,425.197],orientation:"landscape"}); dibujarCarnetPlantilla(doc,p,i1,i2,C);
    return guardarArchivo(nombre,doc.output("blob"),"application/pdf");
  }catch(e){ // sin la plantilla (por ejemplo, sin haber abierto nunca la app con internet): diseño propio
    const doc=new window.jspdf.jsPDF({unit:"mm",format:[220,150],orientation:"landscape"}); dibujarCarnetNuevo(doc,p);
    return guardarArchivo(nombre,doc.output("blob"),"application/pdf"); } }
// Un solo PDF con una hoja por persona (para imprimir o compartir por WhatsApp)
async function certificadosPDF(lista,nombre,opt){
  try{ await cargarJsPDF(); }catch(e){ toast(e.message); return; }
  if(!lista.length){ toast("No hay nadie para el certificado"); return; }
  const doc=new window.jspdf.jsPDF({unit:"mm",format:"a4"});
  lista.forEach((p,i)=>{ if(i) doc.addPage(); dibujarCarnet(doc,p,opt||{}); });
  return guardarArchivo(nombre+"_"+iso(hoy)+".pdf",doc.output("blob"),"application/pdf"); }
function vacunadosEn(lista,desde,hasta){ return lista.filter(p=>(p.historial||[]).some(h=>(!desde||h.fecha>=desde)&&(!hasta||h.fecha<=hasta))); }


export { aplicacionesDe, dibujarCarnet, slug, telWA, registrosConstancia, textoConstancia, dibujarConstancia, constanciaDialogo, marcaDeAgua, ORDEN_VAC, rangoVac, CARNET_NINOS, CARNET_ADULTOS, claveDosis, dibujarCarnetNuevo, R, CPL, COVER_Y, _imgsCarnet, imgCarnet, asignarCarnet, dibujarCarnetPlantilla, dibujarConstanciaVisita, constanciaVisitaPDF, carnetPDF, certificadosPDF, vacunadosEn };
