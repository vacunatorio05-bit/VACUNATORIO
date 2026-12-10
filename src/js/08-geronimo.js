/* ===================== GUÍA DE VACUNAS (resumen del Manual de Vacunación Salta 2025) ===================== */
// g: nombre de la fila en la grilla (GRILLA[0]) para abrir la guía desde "Vacunar".
/* GUIA, GUIA_GENERAL, NORMAS, FUENTES y buscarBase() están en src/baseNormativas.js (se incrusta al compilar). */
function normasDe(n){ const out=[]; NORMAS.forEach(x=>{ const re=new RegExp(x.k); const m=n.match(new RegExp(x.k,"g")); if(re.test(n)) out.push([m?m.length:1,x]); }); out.sort((a,b)=>b[0]-a[0]||b[1].f.localeCompare(a[1].f)); return out.map(x=>x[1]); }
function fichaNorma(x,corta){ return el("div",{class:"card",style:"padding:10px;display:flex;flex-direction:column;gap:4px"},
  el("b",{},"📄 "+x.t),el("div",{class:"small muted"},x.fte+" · "+(x.f?fmt(x.f):"sin fecha")),
  el("ul",{class:"small",style:"margin:4px 0"},(corta?x.p.slice(0,4):x.p).map(s=>el("li",{},s))),
  x.ojo&&!corta?el("div",{class:"note",style:"background:var(--warn-soft);color:var(--warn)"},"⚠ Cambió: "+x.ojo.join(" ")):null,
  corta&&(x.p.length>4||x.ojo)?el("button",{class:"btn ghost sm",type:"button",onclick:()=>abrirNorma(x.id)},"Ver completa"):null); }
function abrirNorma(id){ const x=NORMAS.find(y=>y.id===id); if(x) abrirOverlay(x.t,el("div",{style:"display:flex;flex-direction:column;gap:10px"},fichaNorma(x,false),el("p",{class:"small muted"},"Resumen de la circular. Ante la duda, leé el original en la carpeta de normativas del proyecto."))); }
function abrirNormas(){ const L=[...NORMAS].sort((a,b)=>b.f.localeCompare(a.f));
  abrirOverlay("Normativas y circulares",el("div",{style:"display:flex;flex-direction:column;gap:10px"},btnDocs("normativas"),
    el("p",{class:"small muted"},"Lo que aprendió el bot de las circulares cargadas. Lo más nuevo arriba. Manda el Manual 2025, salvo donde una circular más nueva lo cambia (eso está marcado con ⚠)."),
    el("div",{class:"list"},L.map(x=>el("button",{class:"row",type:"button",style:"min-height:56px",onclick:()=>abrirNorma(x.id)},el("div",{class:"main"},el("div",{class:"name"},x.t),el("div",{class:"small muted"},(x.f?fmt(x.f):"sin fecha")+" · "+x.fte+(x.ojo?" · ⚠ cambió":"")))))),
    el("p",{class:"small muted"},NORMAS_VIEJAS))); }
function respuestaNormas(lista){ const top=lista.slice(0,2); return [el("p",{},el("b",{},"Según las circulares:")),...top.map(x=>fichaNorma(x,true)),lista.length>2?el("p",{class:"small muted"},"También habla de esto: "+lista.slice(2,5).map(x=>x.t).join(" · ")):null,el("button",{class:"btn ghost sm",type:"button",onclick:abrirNormas},"📚 Ver todas las normativas")].filter(Boolean); }
// Para la IA (Gemini): solo reglas generales, sin ningún dato de personas.
function resumenNormas(){ return NORMAS.filter(x=>x.f>="2024-01-01").map(x=>"- "+x.t+" ("+x.fte+", "+x.f+"): "+x.p.slice(0,3).join(" ")+(x.ojo?" CAMBIO: "+x.ojo[0]:"")).join("\n").slice(0,6000); }
const NORMA_FORZAR=/sospecha|manchas|circular|normativa|radiograma|novedad|que cambio|cambio en 2026|lineamiento|alerta|brote|puesta al dia|semana de las americas|inundaci|rabia|mordedura|meningitis|jeringa|menquadfi|mecoyita|nomivac|\bsisa\b|registr|recien nacido|descarte|bexsero|dosis cero|viaj|2026|implante|coclear|vcn13|vpn23|vcn20|huesped|tabla|trasplante|inmunocomprom|contacto|jardin|guarderia|gammaglobulina|qdenga|f4|formulario 4|pedido|insumo/;
function novedadDe(g){ const x=NORMAS.find(y=>y.vac===g&&y.nov); return x?el("div",{class:"note",style:"margin-top:6px"},"🆕 "+x.nov+" ",el("button",{class:"btn ghost sm",type:"button",onclick:()=>abrirNorma(x.id)},"Ver circular")):null; }
function guiaDe(nombreGrilla){ return GUIA.find(x=>x.g===nombreGrilla)||null; }
function fichaGuia(x){
  const L=(t,arr)=>arr&&arr.length?el("div",{class:"gu-sec"},el("b",{},t),el("ul",{},arr.map(s=>el("li",{},s)))):null;
  const F=(t,v)=>v?el("div",{class:"gu-f"},el("span",{},t),el("b",{},v)):null;
  return el("div",{class:"card gu-card"},el("h3",{},x.n),el("p",{class:"small muted",style:"margin:0 0 8px"},x.prev+" · "+x.tipo),
    el("div",{class:"gu-fs"},F("Vía",x.via),F("Sitio",x.sitio),F("Dosis",x.dosis),F("Aguja",x.aguja)),
    L("Esquema",x.esq), x.inter?L("Intervalos",[x.inter]):null, L("Contraindicaciones",x.contra), L("Precauciones",x.prec),
    x.efectos?L("Efectos esperables",[x.efectos]):null, x.notas?L("Importante",[x.notas]):null, x.cons?L("Conservación",[x.cons]):null);
}
function abrirGuia(nombre){
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  const q=el("input",{type:"search",placeholder:"Buscar: varicela, intervalo, frasco, ESAVI…",style:"min-height:46px"});
  const lista=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  const pintar=()=>{ const t=norm(q.value||""); const m=s=>!t||norm(JSON.stringify(s)).includes(t);
    const gen=GUIA_GENERAL.filter(m).map(([ti,arr])=>el("details",{class:"card",open:!!t},el("summary",{},el("b",{},ti)),el("ul",{},arr.map(s=>el("li",{},s)))));
    const vs=GUIA.filter(m).map(x=>el("details",{class:"gu-item",open:!!t||GUIA.filter(m).length===1},el("summary",{},el("b",{},x.n),el("span",{class:"small muted"}," · "+x.via.split(" (")[0])),fichaGuia(x)));
    lista.replaceChildren(...gen,el("div",{class:"group-h"},"Vacunas"),...vs, (!gen.length&&!vs.length)?el("p",{class:"muted"},"No encontré nada con eso."):null); };
  q.addEventListener("input",pintar);
  c.append(el("p",{class:"small muted",style:"margin:0"},"Resumen del Manual de Vacunación de Salta 2025, que manda siempre. Después van los calendarios y carnets unificados 2026 (donde actualizan o completan) y recién al final los manuales 2013, 2011 y 2008, solo si lo anterior no dice nada. Ante una duda, manda el manual y la normativa vigente."),q,lista);
  if(nombre){ const x=guiaDe(nombre); if(x){ q.value=x.n.split(" (")[0]; } }
  pintar(); abrirOverlay("Guía de vacunas",c);
}

/* ===================== ASISTENTE DE CONSULTAS (sin internet: usa la Guía y las reglas del calendario) ===================== */
const VIVAS_INY=["Triple Viral","Varicela","Fiebre Amarilla","Tetravalente contra el Dengue","Doble Viral"];
const PREG_FREC=["¿Cuántos hipertensos hay y cuántos se controlaron?","¿Cuántos casos hay sin notificar?","Casos de dengue esta semana","Cruce: ¿a quién visitar y hay stock?","Próximas dosis de esta semana","¿Qué tengo que pedir este mes?","Turnos de hoy","¿Cómo están las heladeras?","¿Cuántas dosis se aplicaron este mes?","¿Cómo estamos? (resumen del Centro)","¿Qué medicamentos o insumos vencen?","Visitas programadas o para volver","Esquemas incompletos","Novedades 2026 de las circulares","¿Cuándo va la 2ª dosis de triple viral?","Puesta al día 2026","¿Cuánto stock hay de vacunas?","¿Qué lotes vencen pronto?","Resumen de hoy","¿Qué campañas hay?","¿Qué vacunas le tocan a un nene de 5 años?","¿Qué vacunas le tocan a los 11 años?","¿Qué vacunas recibe una embarazada?","Se atrasó la 2ª dosis, ¿qué hago?","Intervalo entre triple viral y varicela","Contraindicaciones de la varicela","¿Cómo notifico un ESAVI?","Cadena de frío: ¿qué hago si se cortó la luz?","¿Cuánto dura un frasco abierto?","¿Qué le falta a un paciente? (escribí su DNI o apellido)"];
function vacunasEnTexto(t){ const n=" "+norm(t)+" "; const out=[];
  GRILLA.forEach(g=>{ const keys=[g[0],g[1],g[2],...(g[4]||[])].map(x=>norm(x)).filter(k=>k.length>=3); if(keys.some(k=>n.includes(" "+k)||n.includes(k+" "))) out.push(g[0]); });
  const extra=[["sarampion","Triple Viral"],["srp","Triple Viral"],["polio","IPV SALK"],["neumo","Neumococo Conjugada VCN 20"],["mening","Meningocócica Tetravalente Conjugada"],["gripe","Antigripal"],["hepatitis b","Hepatitis B"],["hepatitis a","Hepatitis A"],["papiloma","VPH Nonavalente"],["dtpa","Triple Bacteriana Acelular"],["triple bacteriana acelular","Triple Bacteriana Acelular"],["dtp","Triple Bacteriana Celular"],["doble adulto","Doble Bacteriana"],["dt ","Doble Bacteriana"],["tetanos","Doble Bacteriana"],["pentavalente","Quintuple"],["quintuple","Quintuple"],["rabia","Antirrábica"],["sincicial","Virus Sincicial Respiratorio"],["vsr","Virus Sincicial Respiratorio"],["amarilla","Fiebre Amarilla"],["dengue","Tetravalente contra el Dengue"]];
  extra.forEach(([k,g])=>{ if(n.includes(k)&&!out.includes(g)) out.push(g); });
  return out.filter((x,i)=>out.indexOf(x)===i); }
function edadEnTexto(t){ const n=norm(t);
  if(/recien nacid|\brn\b|al nacer/.test(n)) return 0;
  let m=/(\d+(?:[.,]\d+)?)\s*(mes|meses|m\b)/.exec(n); if(m) return Math.round(parseFloat(m[1].replace(",",".")));
  m=/(\d+)\s*(ano|anos|anio|anios|a\b)/.exec(n); if(m) return +m[1]*12;
  m=/(?:de|tiene|con)\s+(\d{1,2})\b(?!\s*(sem|dia))/.exec(n); if(m&&+m[1]<100) return +m[1]*12;
  return null; }
const cita=t=>el("div",{class:"small muted",style:"margin-top:6px"},"📖 "+t);
function respuestaEdad(A,t){
  const out=[]; const etq=A===0?"recién nacido":A<24?A+" meses":Math.floor(A/12)+" años";
  const y=Math.floor(A/12); const nac=new Date(hoy); nac.setMonth(nac.getMonth()-A); const fake={id:"_",nac:iso(nac),aplicadas:{},historial:[],grupos:[],riesgos:[]};
  const exactas=CAL.map(r=>reglaPara(fake,r)).filter(r=>!r.cond&&!r.zona&&!r.especial&&(r.cohorte? y===r.cohorte : (r.edad===A||(r.tipo==="anual"&&A>=r.edad&&(r.max==null||A<=r.max)))));
  out.push(el("p",{},el("b",{},"A los "+etq+" (calendario regular):")));
  out.push(exactas.length?el("ul",{},exactas.map(r=>el("li",{},nombreSisa(r,fake)+" · "+dosisSisa(r)+(r.cohorte?" (por cohorte: el año en que cumple "+r.cohorte+")":"")))):el("p",{class:"small"},"No hay una dosis del calendario justo a esa edad."));
  const r=resumen(fake);
  const prev=[...r.atrasada,...r.pendiente].filter(x=>!exactas.some(e=>e.id===x.id));
  if(prev.length) out.push(el("p",{class:"small"},el("b",{},"Si no tiene vacunas anteriores, también le faltaría: "),prev.map(x=>nombreSisa(x,fake)+" "+dosisSisa(x)).join(", ")+". Revisá el carnet: el esquema no se reinicia, se completa."));
  if(A>=780) out.push(el("p",{class:"small"},"65 años o más: antigripal anual, neumococo VCN20 (1 dosis), dT cada 10 años, hepatitis B si no tiene esquema."));
  out.push(cita("Calendario Nacional y Manual de Vacunación Salta 2025 (esquemas por vacuna)."));
  return out; }
function respuestaPaciente(p){ const r=resumen(p); const ed=edadCampania(p);
  const li=(arr,cls)=>arr.map(x=>el("li",{},el("span",{class:"chip "+cls},nombreSisa(x,p)+" · "+dosisSisa(x))));
  return [el("p",{},el("b",{},nombreCompleto(p))," · "+(docTxt(p)?docTxt(p)+" · ":"")+(p.nac?edadTexto(edadMeses(p.nac)):"sin fecha de nacimiento")),
    !p.nac?el("p",{class:"small"},"Cargale la fecha de nacimiento para calcular lo que le falta."):null,
    r.atrasada.length?el("div",{},el("b",{},"Atrasadas:"),el("ul",{},li(r.atrasada,"bad"))):null,
    r.pendiente.length?el("div",{},el("b",{},"Le tocan ahora:"),el("ul",{},li(r.pendiente,"warn"))):null,
    r.proxima.length?el("div",{},el("b",{},"Próximas:"),el("ul",{},li(r.proxima.slice(0,5),""))):null,
    (!r.atrasada.length&&!r.pendiente.length&&p.nac)?el("p",{class:"ok-txt"},"Está al día según lo cargado en la app."):null,
    ed?el("p",{class:"small"},"Campaña escolar "+anioCampania()+": "+(faltanCampania(p,ed).length?"le faltan "+faltanCampania(p,ed).map(x=>x.vac.split(" (")[0]).join(", "):"completa")+"."):null,
    el("div",{class:"toolbar"},el("button",{class:"btn sm",type:"button",onclick:()=>abrirPaciente(p.id)},"Abrir ficha"),(r.atrasada.length||r.pendiente.length)?el("button",{class:"btn ghost sm",type:"button",onclick:()=>vacunarVarias(p)},"💉 Vacunar"):null),
    cita("Calculado con las reglas del calendario de la app y lo registrado en su ficha.")]; }
/* ===== Gerónimo: CRUCE LOCAL de pacientes, vacunas aplicadas, visitas y stock =====
   Todo esto corre en el celular. Nombres, DNI, domicilios y visitas NUNCA salen a internet ni a la IA. */
const normDir=t=>norm(t||"").replace(/\b(calle|pasaje|pje|barrio|b|av|avenida|n|nro|numero|casa|mz|manzana|lote)\b/g," ").replace(/\s+/g," ").trim();
function visitasDePaciente(p){ const ap=norm(p.apellido||""), no=norm((p.nombre||"").split(" ")[0]||""), dir=normDir(p.domicilio);
  return (S.visitas||[]).filter(v=>!v.ejemplo&&((v.paciente&&v.paciente===p.id)||(ap&&ap.length>=3&&norm(v.personas||"").includes(ap)&&(!no||norm(v.personas||"").includes(no)))||(dir&&dir.length>=6&&normDir(v.direccion)===dir))).sort((a,b)=>(a.fecha||"").localeCompare(b.fecha||"")); }
function ultimaAtencion(p){ return (p.historial||[]).map(h=>h.fecha).filter(Boolean).sort().pop()||null; }
// ¿Necesita visita domiciliaria? Devuelve el motivo o null.
function necesitaVisita(p,r){ r=r||resumen(p); if(!r.atrasada.length&&!r.pendiente.length) return null;
  const vs=visitasDePaciente(p); const ult=vs[vs.length-1];
  const prog=vs.find(v=>v.fecha>iso(hoy)); if(prog) return {k:"programada",t:"visita programada el "+fmt(prog.fecha),v:prog};
  if(ult&&["volver","nadie"].includes(ult.resultado)) return {k:"volver",t:(ult.resultado==="volver"?"quedó para volver":"no había nadie")+" ("+fmt(ult.fecha)+")",v:ult};
  if(ult&&["rechazo","mudo","nodir"].includes(ult.resultado)) return null; // rechazó, se mudó o no se encontró: no insistir desde acá
  if(r.atrasada.length&&p.domicilio){ const ua=ultimaAtencion(p); const dias=ua?Math.round((hoy-parseISO(ua))/86400000):null; if(dias==null||dias>60) return {k:"sinvenir",t:ua?"no vino hace "+dias+" días":"sin aplicaciones registradas"}; }
  return null; }
function stockDeVac(vac,sp){ sp=sp||stockPorVacuna(); const x=sp[vac]; return x?x.t:0; }
function cruceCompleto(){ const sp=stockPorVacuna(); const hayLotes=(S.lotes||[]).length>0;
  const base=S.pacientes.filter(p=>!p.ejemplo&&!p.docente&&p.nac); const filas=[];
  base.forEach(p=>{ const r=resumen(p); if(!r.atrasada.length&&!r.pendiente.length) return; const nv=necesitaVisita(p,r);
    const dosis=[...r.atrasada.map(x=>[x,"atrasada"]),...r.pendiente.map(x=>[x,"le toca"])].map(([x,e])=>({r:x,e,stock:stockDeVac(x.vac,sp)}));
    filas.push({p,r,nv,dosis,conStock:dosis.filter(d=>d.stock>0),sinStock:dosis.filter(d=>d.stock<=0)}); });
  return {filas,hayLotes,sp}; }
function proximasDosis(dias){ const lim=addDias(hoy,dias); const out=[];
  S.pacientes.filter(p=>!p.ejemplo&&!p.docente&&p.nac).forEach(p=>CAL.forEach(r=>{ const s=estadoDosis(p,r); if((s.e==="proxima"||s.e==="futura")&&s.due&&parseISO(s.due)<=lim) out.push({p,r,due:s.due}); }));
  return out.sort((a,b)=>a.due.localeCompare(b.due)); }
function diasEnTexto(n){ if(/hoy\b/.test(n)) return 0; if(/manana/.test(n)) return 1; if(/semana/.test(n)) return 7; if(/quincena|15 dias/.test(n)) return 15; if(/mes/.test(n)) return 30; const m=/(\d{1,3})\s*dias?/.exec(n); return m?Math.min(+m[1],365):30; }
function cruceHark(q,n){
  const cita=t=>el("p",{class:"small muted"},t); const btn=(t,f)=>el("button",{class:"btn ghost sm",type:"button",onclick:f},t);
  const privado=cita("🔒 Cruce hecho en este celular. Nombres, DNI y domicilios no salen a internet ni a la IA.");
  const filaP=(p,extra)=>el("li",{},el("b",{},nombreCompleto(p)),p.domicilio?" · "+p.domicilio+(p.barrio?" ("+p.barrio+")":""):"",extra?el("div",{class:"small"},extra):null,
    el("div",{class:"toolbar",style:"margin-top:4px"},btn("Ficha",()=>abrirPaciente(p.id)),btn("📍 Visita",()=>nuevaVisita(null,p))));
  // 1) Cruce completo: dosis pendiente + necesita visita + stock
  if(/\bcruce|cruz(a|ar|ame)\b|necesitan? visita|a quien(es)? (hay que )?visitar|para visitar|visita domiciliaria|visitas? con stock|hay stock para (los|las) (pendientes|atrasad)|alcanza el stock/.test(n)){
    const {filas,hayLotes}=cruceCompleto(); const conV=filas.filter(f=>f.nv);
    const listos=conV.filter(f=>f.conStock.length), faltan=conV.filter(f=>!f.conStock.length);
    const det=f=>[f.nv.t,f.conStock.length?"✅ hay stock: "+[...new Set(f.conStock.map(d=>d.r.vac.split(" (")[0]))].join(", "):"",f.sinStock.length?"⚠ sin stock: "+[...new Set(f.sinStock.map(d=>d.r.vac.split(" (")[0]))].join(", "):""].filter(Boolean).join(" · ");
    const out=[el("p",{},el("b",{},"Cruce: dosis pendientes + visita domiciliaria + stock")),
      el("ul",{},el("li",{},filas.length+" pacientes con dosis atrasadas o que les tocan ahora"),el("li",{},conV.length+" de ellos necesitan visita (quedó para volver, no había nadie, visita programada o atrasados que no vienen hace más de 60 días)"),el("li",{},listos.length+" con stock disponible de al menos una de sus vacunas · "+faltan.length+" sin stock")),
      !hayLotes?el("div",{class:"note"},"No hay lotes cargados en Stock: no puedo saber si alcanza. Cargá el remito en Stock."):null];
    if(listos.length) out.push(el("b",{},"Para salir a visitar (hay vacuna):"),el("ul",{},listos.slice(0,15).map(f=>filaP(f.p,det(f)))));
    if(faltan.length) out.push(el("b",{},"Necesitan visita pero falta la vacuna:"),el("ul",{},faltan.slice(0,8).map(f=>filaP(f.p,det(f)))));
    if(conV.length) out.push(btn("Descargar el cruce en Excel",()=>exportarFilas(conV.map(f=>({Apellido:f.p.apellido,Nombre:f.p.nombre,DNI:f.p.dni,Domicilio:f.p.domicilio,Barrio:f.p.barrio,Teléfono:f.p.telefono,"Motivo visita":f.nv.t,"Dosis pendientes":f.dosis.map(d=>d.r.vac+" "+d.r.dosis+" ("+d.e+")").join("; "),"Con stock":f.conStock.map(d=>d.r.vac).join("; "),"Sin stock":f.sinStock.map(d=>d.r.vac).join("; ")})),"cruce_visitas_stock_"+iso(hoy))));
    if(!conV.length) out.push(el("p",{},"Nadie necesita visita según lo cargado."));
    out.push(privado,cita("Dosis según el calendario de la app (Manual 2025 y circulares 2026). Stock = lotes cargados menos aplicaciones registradas.")); return out; }
  // 2) Próximas dosis por fecha
  if(/proxim\w* dosis|dosis (proxim|que vienen|que tocan)|les? toca\w* (esta|la proxima|este|en)|vacunas? de (esta|la proxima) semana|turnos? de vacuna/.test(n)){
    const d=diasEnTexto(n); const L=proximasDosis(d); const porP=new Map(); L.forEach(x=>{ (porP.get(x.p)||porP.set(x.p,[]).get(x.p)).push(x); });
    const out=[el("p",{},el("b",{},"Próximas dosis en los próximos "+d+" días: "),L.length+" dosis de "+porP.size+" pacientes.")];
    if(porP.size) out.push(el("ul",{},[...porP].slice(0,20).map(([p,xs])=>filaP(p,xs.map(x=>fmt(x.due)+": "+x.r.vac.split(" (")[0]+" "+x.r.dosis.split(" (")[0]+" (stock "+stockDeVac(x.r.vac)+")").join(" · ")))),
      btn("Descargar en Excel",()=>exportarFilas(L.map(x=>({Fecha:fmt(x.due),Apellido:x.p.apellido,Nombre:x.p.nombre,DNI:x.p.dni,Teléfono:x.p.telefono,Domicilio:x.p.domicilio,Vacuna:x.r.vac,Dosis:x.r.dosis,"Stock hoy":stockDeVac(x.r.vac)})),"proximas_dosis_"+iso(hoy))));
    out.push(privado,cita("Fechas calculadas con edad mínima e intervalos del calendario de la app.")); return out; }
  // 3) Visitas pendientes o programadas
  if(/visitas? (programad|pendient|agendad|para volver|a hacer)|domicilios? pendientes|que visitas (tengo|hay)/.test(n)){
    const V=(S.visitas||[]).filter(v=>!v.ejemplo); const prog=V.filter(v=>v.fecha>iso(hoy)).sort((a,b)=>a.fecha.localeCompare(b.fecha)); const vol=V.filter(v=>["volver","nadie"].includes(v.resultado)&&v.fecha<=iso(hoy));
    const li=v=>el("li",{},fmt(v.fecha)+(v.hora?" "+v.hora:"")+" · "+(v.direccion||"sin dirección")+(v.personas?" · "+v.personas:"")+" · "+((RESULTADOS.find(r=>r[0]===v.resultado)||[])[1]||""));
    return [el("p",{},el("b",{},"Visitas: "),prog.length+" programadas · "+vol.length+" para volver o sin nadie en casa."),prog.length?el("div",{},el("b",{},"Programadas:"),el("ul",{},prog.slice(0,12).map(li))):null,vol.length?el("div",{},el("b",{},"Para volver:"),el("ul",{},vol.slice(-12).reverse().map(li))):null,
      btn("Abrir Visitas",()=>{ cerrarOverlay(); setTab("visitas"); }),privado].filter(Boolean); }
  // 4) Esquemas incompletos
  if(/esquemas? incomplet|incompletos|quienes? (estan|tienen) (atrasad|incomplet)|lista de atrasados/.test(n)){
    const vs=vacunasEnTexto(q); const vac=vs.length?vs[0]:null; const base=S.pacientes.filter(p=>!p.ejemplo&&!p.docente&&p.nac).map(p=>({p,r:resumen(p)})).filter(x=>x.r.atrasada.length&&(!vac||x.r.atrasada.some(d=>nombreSisa(d,x.p)===vac||norm(d.vac).includes(norm(vac).split(" ")[0]))));
    const cuenta={}; base.forEach(x=>[...new Set(x.r.atrasada.map(d=>d.vac.split(" (")[0]))].forEach(k=>{ cuenta[k]=(cuenta[k]||0)+1; }));
    return [el("p",{},el("b",{},"Esquemas incompletos"+(vac?" ("+vac+")":"")+": "),base.length+" pacientes con al menos una dosis atrasada."),
      el("p",{class:"small"},Object.entries(cuenta).sort((a,b)=>b[1]-a[1]).map(([k,c])=>k+": "+c).join(" · ")),
      el("ul",{},base.sort((a,b)=>b.r.atrasada.length-a.r.atrasada.length).slice(0,15).map(x=>filaP(x.p,x.r.atrasada.map(d=>d.vac.split(" (")[0]+" "+d.dosis.split(" (")[0]).join(", ")))),
      base.length?btn("Descargar en Excel",()=>exportarFilas(base.map(x=>({Apellido:x.p.apellido,Nombre:x.p.nombre,DNI:x.p.dni,Teléfono:x.p.telefono,Domicilio:x.p.domicilio,Atrasadas:x.r.atrasada.map(d=>d.vac+" "+d.dosis).join("; ")})),"esquemas_incompletos_"+iso(hoy))):null,privado].filter(Boolean); }
  return null; }
// Estadísticas SIN personas para la IA (solo números).
function statsAnonimas(){ try{ const {filas}=cruceCompleto(); const porVac={}; filas.forEach(f=>[...new Set(f.r.atrasada.map(d=>d.vac.split(" (")[0]))].forEach(k=>{ porVac[k]=(porVac[k]||0)+1; }));
  const V=(S.visitas||[]).filter(v=>!v.ejemplo); return "\nEstadísticas anónimas del vacunatorio (sin personas): "+S.pacientes.filter(p=>!p.ejemplo).length+" pacientes cargados; "+filas.length+" con dosis pendientes; pacientes con atrasos por vacuna: "+(Object.entries(porVac).map(([k,c])=>k+" "+c).join(", ")||"ninguna")+"; "+filas.filter(f=>f.nv).length+" necesitan visita; visitas programadas "+V.filter(v=>v.fecha>iso(hoy)).length+", para volver "+V.filter(v=>v.resultado==="volver").length+"."; }catch(e){ return ""; } }
/* ===== Gerónimo: herramientas locales (leen los datos de este celular; nada de esto sale a internet) ===== */
function herramientasHark(q,n){
  const cita=t=>el("p",{class:"small muted"},t);
  const btn=(t,f)=>el("button",{class:"btn ghost sm",type:"button",onclick:f},t);
  // Stock y lotes
  { const spr=stockProductosRespuesta(n,btn); if(spr) return spr; }
  if(/\b(stock|lotes?|disponibilidad|disponibles?|vencid\w*|vencen|por vencer|vencimiento|cuantas dosis|dosis (hay|quedan|tengo))\b/.test(n)){
    S.lotes=S.lotes||[]; const v=vacDeTextoStock(n).vac; const ls=S.lotes.filter(l=>(l.categoria||"vacuna")==="vacuna"&&(!v||l.vacuna===v));
    if(!S.lotes.length) return [el("p",{class:"sin-hark"},"Todavía no cargaste lotes. En Stock podés importar el remito o el Excel."),btn("Abrir Stock",abrirStock)];
    if(!ls.length) return [el("p",{},"No tengo lotes cargados de "+v+"."),btn("Abrir Stock",abrirStock)];
    const out=[el("p",{},el("b",{},v?"Stock de "+v+":":"Stock de vacunas:"))];
    const pv={}; ls.forEach(l=>{ const e=estadoLote(l); (pv[l.vacuna]=pv[l.vacuna]||{t:0,l:[]}); pv[l.vacuna].t+=Math.max(0,e.st); pv[l.vacuna].l.push([l,e]); });
    out.push(el("ul",{},Object.keys(pv).sort().map(k=>el("li",{},el("b",{},k+": "+pv[k].t+" dosis"),el("div",{class:"small muted"},pv[k].l.filter(x=>x[1].st>0||x[1].k==="vencido").map(([l,e])=>"Lote "+l.lote+" · vence "+fmt(l.vence)+" · "+Math.max(0,e.st)+" dosis · "+e.t).join(" | ")||"Sin dosis disponibles")))));
    const a=alertasStock("vacuna"); if(a.vencidos||a.porvencer||a.poco) out.push(el("div",{class:"note",style:"background:var(--warn-soft);color:var(--warn)"},[a.vencidos&&a.vencidos+" lotes vencidos con dosis",a.porvencer&&a.porvencer+" lotes vencen en 30 días",a.poco&&a.poco+" lotes con menos de 10 dosis"].filter(Boolean).join(" · ")));
    out.push(btn("Abrir Stock",abrirStock),cita("Datos de este celular (lotes cargados menos las aplicaciones registradas).")); return out; }
  // Turnos / agenda
  if(/\b(turnos?|agendar|agenda|citas?|sacar turno|reservar)\b/.test(n)){
    const vol=(S.visitas||[]).filter(x=>x.resultado==="volver"&&!x.ejemplo);
    return [el("p",{},el("b",{},"Turnos: "),"la app todavía no tiene agenda de turnos. Hoy podés anotar un domicilio para «volver otro día» al registrar una visita."),vol.length?el("p",{},"Tenés "+vol.length+" domicilios para volver."):null,btn("Registrar una visita",()=>nuevaVisita(null)),vol.length?btn("Ver visitas",()=>{ cerrarOverlay(); setTab("visitas"); }):null,cita("Si querés una agenda de turnos dentro de la app, pedíselo a Nelson/al equipo técnico.")].filter(Boolean); }
  // Visitas / domicilios para volver
  if(/\b(domicilios?|volver|visitas? (de )?hoy|visitas pendientes)\b/.test(n)){
    const vol=(S.visitas||[]).filter(x=>x.resultado==="volver"&&!x.ejemplo), hoyV=(S.visitas||[]).filter(x=>x.fecha===iso(hoy)&&!x.ejemplo).length;
    return [el("p",{},el("b",{},"Visitas: ")+hoyV+" hoy · "+vol.length+" domicilios para volver."),vol.length?el("ul",{},vol.slice(0,8).map(x=>el("li",{},fmt(x.fecha)+" · "+(x.direccion||"sin dirección")+(x.obs?" · "+x.obs:"")))):null,btn("Abrir Visitas",()=>{ cerrarOverlay(); setTab("visitas"); })].filter(Boolean); }
  // Campañas
  if(/\bcampan\w*/.test(n)){
    return [el("p",{},el("b",{},"Campañas:")),el("ul",{},CAMPANIAS.map(c=>{ const [est]=estadoCampania(c); return el("li",{},el("b",{},c.t+": "),est+" · "+c.sub); })),cita("Las fechas de campañas 2026 hay que confirmarlas con las circulares.")]; }
  // Pendientes / atención de hoy
  if((/\bhoy\b|pendientes?|atrasad\w*|a quienes?|resumen/.test(n))&&edadEnTexto(q)==null){
    const base=S.pacientes.filter(p=>!p.ejemplo&&p.nac); const res=base.map(p=>({p,r:resumen(p)})); const atr=res.filter(x=>x.r.atrasada.length).sort((a,b)=>b.r.atrasada.length-a.r.atrasada.length);
    let dosisHoy=0; S.pacientes.forEach(p=>(p.historial||[]).forEach(h=>{ if(h.fecha===iso(hoy)) dosisHoy++; }));
    return [el("p",{},el("b",{},"Resumen de hoy:")),el("ul",{},el("li",{},dosisHoy+" dosis aplicadas hoy"),el("li",{},res.filter(x=>x.r.faltan).length+" pacientes con vacunas pendientes ("+atr.length+" con alguna atrasada)"),el("li",{},paraPasar().length+" aplicaciones pendientes de cargar en SISA / Acuario")),
      atr.length?el("div",{},el("b",{},"Los más atrasados:"),el("ul",{},atr.slice(0,5).map(x=>el("li",{},nombreCompleto(x.p)+" · "+x.r.atrasada.length+" atrasadas")))):null,
      btn("Pendientes SISA / Acuario",abrirParaPasar),cita("Datos de este celular. Los nombres se ven solo acá: no se envían a ninguna IA.")].filter(Boolean); }
  return null; }
function abrirMiHark(){ abrirAsistente(); const t=document.querySelector("#overlay h2,#overlay .ov-title,#overlay header b"); }
/* ===== Gerónimo: memoria, resumen proactivo, pendientes y stock por lenguaje natural (todo local; a Gemini solo van conteos anónimos) ===== */
const HARK_KEY="vacunatorio_hark_v1";
function harkConfig(){ const a=S.ajustes; if(a.hark===undefined){ let v={}; try{ v=JSON.parse(localStorage.getItem(HARK_KEY)||"{}"); localStorage.removeItem(HARK_KEY); }catch(e){} a.hark=v; save(true); } return a.hark; }
function harkGuardar(c){ S.ajustes.hark=c; save(true); return true; }
const harkMin=()=>{ const m=parseInt(harkConfig().stockMin,10); return m>0?m:10; };
const tareasHark=()=>{ S.ajustes.tareas=S.ajustes.tareas||[]; return S.ajustes.tareas; };
/* ===== Gerónimo: medicamentos, TBC e insumos (saldo, vencimientos, qué pedir). Todo local; no hay nombres de personas acá. ===== */
const NOMBRES_CAT_STOCK={medicamento:"Medicamentos",tbc:"Medicamentos de TBC",insumo:"Insumos de enfermería",vacuna:"Vacunas"};
function stockProductosRespuesta(n,btn){
  const pidePedir=/\b(pedir|pedido|pedidos|solicitar|necesito pedir|hay que pedir|me falta|me faltan|que falta|que faltan)\b/.test(n);
  const pideVence=/\b(vencid\w*|vencen|por vencer|vencimientos?|vence)\b/.test(n);
  const pideSalida=/\b(salio|salieron|consumo|gaste|gastamos|se uso|se usaron|usamos)\b/.test(n);
  const pideStock=/\b(stock|saldo|cuanto|cuantos|cuantas|queda|quedan|hay|tengo|tenemos|disponible\w*)\b/.test(n);
  const cats=[]; if(/\btbc\b|tuberculosis|isoniazida|rifampicina|pirazinamida|etambutol/.test(n)) cats.push("tbc");
  if(/medicament|remedio|pastilla|comprimid/.test(n)&&!cats.includes("tbc")) cats.push("medicamento");
  if(/insumo|materiales?\b|enfermeria|jeringa|aguja|gasa|guante|algodon|barbijo|agua destilada|descartador/.test(n)) cats.push("insumo");
  const todos=["medicamento","tbc","insumo"].flatMap(c=>resumenProductos(c).map(g=>({...g,cat:c})));
  const ignora=new Set(["comp","amp","jbe","frasco","sachet","susp","gotas","crema","mg","ml","x1","dosis","para","pedir","stock","tengo","cuanto","cuantos","cuantas","queda","quedan","hay","saldo","salio","vence","vencen"]);
  const sig=g=>norm(g.nombre).split(/[^a-z0-9]+/).filter(w=>w.length>=5&&!/^\d/.test(w)&&!ignora.has(w));
  let prods=[]; if(!pidePedir||/(cuanto|stock|saldo|hay|queda)/.test(n)){ const sc=todos.map(g=>({g,k:sig(g).filter(w=>n.includes(w)).length})).filter(x=>x.k>0); const mx=Math.max(0,...sc.map(x=>x.k)); prods=sc.filter(x=>x.k===mx).map(x=>x.g).slice(0,6); }
  const vac=vacDeTextoStock(n).vac;
  if(!prods.length&&!cats.length&&!(pidePedir||pideVence||pideSalida)) return null;
  if(!prods.length&&!cats.length&&vac&&!pidePedir) return null; // lo de una vacuna lo contesta el bloque de vacunas
  if(!todos.length&&!(S.lotes||[]).length) return [el("p",{class:"sin-hark"},"Todavía no cargaste stock. En Stock podés cargar un remito con foto o a mano."),btn("Abrir Stock",abrirStock)];
  const li=g=>el("li",{},el("b",{},g.nombre+": "+g.saldo+" "+g.unidad),el("div",{class:"small muted"},NOMBRES_CAT_STOCK[g.cat]+" · entró este mes "+g.ing+" · salió "+g.salMes+" · consumo estimado "+g.consumo+(g.pedir>0?" · pedir "+g.pedir:" · alcanza")));
  const bot=cat=>[btn("Abrir Pedido mensual",()=>abrirPedido(cat||"medicamento")),btn("Abrir Stock",()=>abrirStock(cat))];
  if(prods.length&&!pidePedir){ const pr=prods;
    if(pideVence){ const out=[el("p",{},el("b",{},"Vencimientos de "+pr.map(x=>x.nombre).join(", ")+":"))]; pr.forEach(g=>out.push(el("ul",{},g.lotes.filter(l=>estadoLote(l).st>0).map(l=>{ const e=estadoLote(l); return el("li",{},(l.lote?"Lote "+l.lote+" · ":"")+(l.vence?"vence "+fmt(l.vence):"sin vencimiento")+" · "+Math.max(0,e.st)+" "+g.unidad+" · "+e.t); })))); return [...out,...bot(pr[0].cat)]; }
    return [el("p",{},el("b",{},pideSalida?"Lo que salió este mes:":"Stock:")),el("ul",{},pr.map(li)),...bot(pr[0].cat)]; }
  const lista=cats.length?cats:["medicamento","tbc","insumo"];
  if(pidePedir){ const out=[el("p",{},el("b",{},"Qué hay que pedir"+(cats.length?" ("+lista.map(c=>NOMBRES_CAT_STOCK[c]).join(", ")+")":"")+":"))]; let hay=0;
    lista.forEach(c=>{ const xs=todos.filter(g=>g.cat===c&&g.pedir>0); if(xs.length){ hay+=xs.length; out.push(el("div",{class:"small muted"},NOMBRES_CAT_STOCK[c]),el("ul",{},xs.map(g=>el("li",{},g.nombre+": pedir "+g.pedir+" "+g.unidad+" (saldo "+g.saldo+", consumo estimado "+g.consumo+")")))); } });
    if(!hay) out.push(el("p",{},"Con el consumo estimado que tengo, nada para pedir. Si no cargaste lo que salió, escribilo en «Pedido mensual»."));
    return [...out,...bot(lista[0])]; }
  if(pideVence){ const out=[el("p",{},el("b",{},"Vencimientos:"))]; let hay=0; lista.forEach(c=>{ const xs=(S.lotes||[]).filter(l=>catStock(l)===c).map(l=>[l,estadoLote(l)]).filter(([l,e])=>e.k==="vencido"||e.k==="porvencer"); if(xs.length){ hay+=xs.length; out.push(el("div",{class:"small muted"},NOMBRES_CAT_STOCK[c]),el("ul",{},xs.map(([l,e])=>el("li",{},l.vacuna+(l.lote?" · lote "+l.lote:"")+": "+Math.max(0,e.st)+" · "+e.t)))); } });
    if(!hay) out.push(el("p",{},"Nada vencido ni por vencer en 30 días en esas categorías.")); return [...out,...bot(lista[0])]; }
  if(pideSalida||pideStock){ const out=[el("p",{},el("b",{},(pideSalida?"Salidas del mes":"Stock")+" · "+lista.map(c=>NOMBRES_CAT_STOCK[c]).join(", ")+":"))];
    lista.forEach(c=>{ const xs=todos.filter(g=>g.cat===c); out.push(el("div",{class:"small muted"},NOMBRES_CAT_STOCK[c]+" · "+xs.length+" productos"+(pideSalida?" · salieron "+xs.reduce((t,g)=>t+g.salMes,0):" · con saldo "+xs.filter(g=>g.saldo>0).length+" · sin saldo "+xs.filter(g=>g.saldo<=0).length))); const top=xs.slice().sort((a,b)=>pideSalida?b.salMes-a.salMes:a.saldo-b.saldo).slice(0,8); if(top.length) out.push(el("ul",{},top.map(li))); });
    return [...out,...bot(lista[0])]; }
  return null; }
function stockPorVacuna(){ const m={}; (S.lotes||[]).filter(l=>(l.categoria||"vacuna")==="vacuna").forEach(l=>{ const e=estadoLote(l); const v=m[l.vacuna]=m[l.vacuna]||{t:0,venc:0,porv:0}; if(e.k!=="vencido") v.t+=Math.max(0,e.st); if(e.st>0&&e.k==="vencido") v.venc+=e.st; if(e.k==="porvencer") v.porv+=e.st; }); return m; }
// Datos de gestión SIN personas, para que la IA los lea al responder
function harkContexto(){ const H=harkConfig(); let t=""; if((H.reglas||"").trim()) t+="\nReglas fijas del equipo (respetalas siempre): "+H.reglas.trim().slice(0,900); if((H.tono||"").trim()) t+="\nTono de respuesta pedido: "+H.tono.trim().slice(0,120);
  const sp=stockPorVacuna(); const ks=Object.keys(sp); if(ks.length) t+="\nStock actual del vacunatorio (dosis por vacuna): "+ks.map(k=>k+" "+sp[k].t).join("; ")+". Stock mínimo de alerta: "+harkMin()+".";
  const ab=tareasHark().filter(x=>!x.hecho).length; if(ab) t+="\nPendientes de gestión abiertos: "+ab+"."; return t+statsAnonimas(); }
function resumenDiaNodos(){
  const min=harkMin(); const sp=stockPorVacuna(); const items=[]; const urg=[];
  Object.keys(sp).forEach(k=>{ const v=sp[k]; if(v.venc) urg.push("⛔ "+k+": "+v.venc+" dosis en lotes VENCIDOS (no usar)"); if(v.porv) items.push("⏳ "+k+": "+v.porv+" dosis vencen en 30 días"); if(v.t<min) items.push("📉 "+k+": quedan "+v.t+" dosis (mínimo "+min+")"); });
  ["medicamento","tbc","insumo"].forEach(c=>{ const a=alertasStock(c); const nm=NOMBRES_CAT_STOCK[c]; if(a.vencidos) urg.push("⛔ "+nm+": "+a.vencidos+" vencidos con stock (no usar)"); if(a.porvencer) items.push("⏳ "+nm+": "+a.porvencer+" vencen en 30 días"); if(a.poco) items.push("🧮 "+nm+": "+a.poco+" para pedir"); });
  const vol=(S.visitas||[]).filter(x=>x.resultado==="volver"&&!x.ejemplo).length; const pasar=paraPasar().length; const ab=tareasHark().filter(x=>!x.hecho);
  const base=S.pacientes.filter(p=>!p.ejemplo&&p.nac); let atr=0; base.forEach(p=>{ try{ if(resumen(p).atrasada.length) atr++; }catch(e){} });
  try{ const c2=c2Pendiente(); if(c2) (c2.atrasada?urg:items).push((c2.atrasada?"⛔ ":"📋 ")+"Planilla C2 de la SE "+c2.se+(c2.atrasada?" atrasada (debía mandarse hasta el ":" pendiente (se manda hasta el ")+fmt(c2.vence)+")"); }catch(e){}
  try{ const tH=(S.turnos||[]).filter(t=>!t.deleted&&t.fecha===iso(hoy)).length; if(tH) items.push("📅 "+tH+(tH===1?" turno":" turnos")+" para hoy");
    const frR=(S.frio||[]).filter(x=>x&&!x.deleted); const ff=frR.filter(x=>x.fecha>=mas(-1)&&(x.temp<2||x.temp>8)).length; if(ff) urg.push("⛔ Cadena de frío: "+ff+" lecturas fuera de rango en las últimas 24-48 h");
    else if(frR.length&&hoy.getHours()>=10&&!frR.some(x=>x.fecha===iso(hoy))) items.push("🕒 Todavía no cargaste la temperatura de hoy");
    const D=salaDatos("mes"); if(D.casosSinNotif) items.push("🩺 "+D.casosSinNotif+" casos sin notificar al SNVS"); if(D.cronicosSin) items.push("🩸 "+D.cronicosSin+" crónicos sin control reciente"); }catch(e){}
  if(pasar) items.push("🔄 "+pasar+" aplicaciones sin cargar en SISA/Acuario");
  if(vol) items.push("📍 "+vol+" domicilios para volver");
  if(atr) items.push("🟥 "+atr+" pacientes con vacunas atrasadas");
  if(ab.length) items.push("📝 "+ab.length+" pendientes tuyos sin tachar");
  CAMPANIAS.forEach(c=>{ const [est,act]=estadoCampania(c); if(act&&c.hasta) items.push("📣 Campaña «"+c.t+"»: "+est); });
  const dias=S.ultimaCopia?Math.floor((hoy-parseISO(S.ultimaCopia))/86400000):null; if(base.length&&(dias==null||dias>=7)) items.push("💾 "+(dias==null?"Todavía no hiciste copia de seguridad":"Última copia de seguridad hace "+dias+" días"));
  const todo=[...urg,...items]; const fh=hoy.toLocaleDateString("es-AR",{weekday:"long",day:"numeric",month:"long"});
  return [el("p",{},el("b",{},"Buen día. Estado del "+fh+":")),todo.length?el("ul",{},todo.slice(0,10).map(x=>el("li",{},x))):el("p",{},"✅ Todo en orden: sin alertas de stock ni pendientes urgentes."),todo.length>10?el("p",{class:"small muted"},"y "+(todo.length-10)+" avisos más."):null,el("p",{class:"small muted"},"Calculado en este celular; no se envió nada a internet.")].filter(Boolean); }
function faltaStockNodos(){ const min=harkMin(); const sp=stockPorVacuna(); const sin=VACUNAS.filter(v=>!sp[v]), bajo=Object.keys(sp).filter(k=>sp[k].t<min).sort();
  return [el("p",{},el("b",{},"Qué falta en stock (mínimo "+min+" dosis):")),bajo.length?el("ul",{},bajo.map(k=>el("li",{},k+": "+sp[k].t+" dosis"))):el("p",{},"Ninguna vacuna cargada está bajo el mínimo."),sin.length?el("p",{class:"small muted"},"Sin lotes cargados: "+sin.join(", ")+"."):null,(()=>{ const ot=["medicamento","tbc","insumo"].map(c=>[c,resumenProductos(c).filter(g=>g.pedir>0).length]).filter(x=>x[1]); return ot.length?el("p",{},"Para pedir (consumo estimado − saldo): "+ot.map(([c,k])=>NOMBRES_CAT_STOCK[c]+" "+k).join(" · ")+"."):null; })(),el("button",{class:"btn ghost sm",type:"button",onclick:abrirStock},"Abrir Stock")].filter(Boolean); }
function tareasNodos(){ const T=tareasHark(); const ab=T.filter(x=>!x.hecho), hc=T.filter(x=>x.hecho).slice(-3);
  const fila=(x,i)=>el("li",{style:"margin:6px 0"},el("span",{style:x.hecho?"text-decoration:line-through;color:var(--muted)":""},(i+1)+". "+x.t),esAdmin()?el("span",{style:"margin-left:8px"},!x.hecho?el("button",{class:"btn ghost sm",type:"button",onclick:()=>{ x.hecho=iso(hoy); save(); toast("Tachado"); abrirAsistente("pendientes de hoy"); }},"✓ Tachar"):null,el("button",{class:"btn ghost sm",type:"button",onclick:()=>{ S.ajustes.tareas=T.filter(y=>y!==x); save(); abrirAsistente("pendientes de hoy"); }},"🗑")):null);
  return [el("p",{},el("b",{},"Tus pendientes:")),ab.length?el("ul",{style:"list-style:none;padding:0"},ab.map(fila)):el("p",{},"No tenés pendientes anotados."),hc.length?el("p",{class:"small muted"},"Tachados hace poco: "+hc.map(x=>x.t).join(" · ")):null,el("p",{class:"small muted"},"Para anotar uno escribí: «agregar pendiente: llamar al depósito». Para tachar: «tachar pendiente 1».")].filter(Boolean); }
function confirmarHark(texto,aplicar,hecho){ const c=el("div",{class:"card",style:"display:flex;flex-direction:column;gap:8px"},el("p",{},texto),el("div",{class:"toolbar"},
  el("button",{class:"btn",type:"button",onclick:()=>{ aplicar(); c.replaceChildren(el("p",{},"✓ "+hecho)); }},"Confirmar"),el("button",{class:"btn ghost",type:"button",onclick:()=>c.replaceChildren(el("p",{class:"muted"},"Cancelado, no cambié nada."))},"Cancelar"))); return c; }
function comandosHark(q,n){
  if(/^(?:el )?resumen del dia$|^estado del dia$|^como estamos hoy$/.test(n)) return resumenDiaNodos();
  if(/(?:que )?falta(?:n)? en stock|stock bajo|poco stock|que vacunas faltan/.test(n)) return faltaStockNodos();
  // ---- pendientes
  const mAdd=/^\s*(?:agreg\w+|anot\w+|sum\w+|nuevo|crea\w*)\s+(?:(?:un|una|el|la)\s+)?(?:pendiente|tarea|recordatorio)\s*[:\-]?\s*(.+)$/i.exec(q)||/^\s*(?:record\w+|anot\w+)\s*(?:me)?\s*[:\-]?\s+(.{3,})$/i.exec(q);
  if(mAdd){ if(!soloAdmin("anotar pendientes")) return [el("p",{},"Solo el administrador puede anotar pendientes.")]; const t=mAdd[1].trim().slice(0,160);
    return [confirmarHark("¿Anoto este pendiente? «"+t+"»",()=>{ tareasHark().push({id:uid(),t,fecha:iso(hoy)}); save(); },"Pendiente anotado.")]; }
  const mTa=/^\s*(?:tach\w+|complet\w+|marc\w+|hech\w+)\s+(?:como\s+hech\w+\s+)?(?:(?:el|la)\s+)?(?:pendiente|tarea)?\s*(?:n[°º.]?\s*)?(.+)$/i.exec(q);
  const mDel=/^\s*(?:borr\w+|elimin\w+|quit\w+)\s+(?:(?:el|la)\s+)?(?:pendiente|tarea)\s*(?:n[°º.]?\s*)?(.+)$/i.exec(q);
  if((mTa&&/pendiente|tarea|tach/i.test(q))||mDel){ if(!soloAdmin("tachar pendientes")) return [el("p",{},"Solo el administrador puede tachar o borrar pendientes.")]; const m=mTa&&!mDel?mTa:mDel; const ab=tareasHark().filter(x=>!x.hecho); const k=m[1].trim(); let hit=[];
    if(/^\d+$/.test(k)){ const x=ab[+k-1]; if(x) hit=[x]; } else hit=ab.filter(x=>norm(x.t).includes(norm(k)));
    if(hit.length!==1) return [el("p",{},hit.length?"Hay varios que coinciden: decime el número.":"No encontré ese pendiente."),...tareasNodos()];
    const x=hit[0]; return [confirmarHark((mDel?"¿Borro":"¿Tacho")+" el pendiente «"+x.t+"»?",()=>{ if(mDel) S.ajustes.tareas=tareasHark().filter(y=>y!==x); else x.hecho=iso(hoy); save(); },mDel?"Pendiente borrado.":"Pendiente tachado.")]; }
  if(/^\s*(?:ver\s+|mis\s+|lista(?:r)?\s+)?(?:mis\s+)?(?:pendientes|tareas)\s*(?:de hoy)?\s*$/.test(n)||/^pendientes de hoy$/.test(n)) return [...tareasNodos(),...(herramientasHark("resumen de hoy","resumen de hoy")||[])];
  // ---- stock
  const num=(q.match(/\b(\d{1,5})\b/)||[])[1];
  const verbo=/^\s*(?:agreg\w+|sum\w+|ingres\w+|entraron|recib\w+|llegaron|dar? de baja|da de baja|descart\w+|baja\b|rest\w+|saca\w*|rompi\w*|perdi\w*)/.exec(norm(q));
  const ajus=/\b(?:dej\w+|ajust\w+|pon\w+)\b.*\bstock\b.*\ben\s+(\d{1,5})/.exec(n);
  if((verbo&&num&&/dosis|frasco|vacuna|lote|stock/.test(n))||ajus){
    if(!soloAdmin("cambiar el stock")) return [el("p",{},"Solo el administrador puede cambiar el stock.")];
    const vac=vacDeTextoStock(n).vac; const mL=/lote\s*[:#]?\s*([A-Za-z0-9][A-Za-z0-9\-\/]{2,})/i.exec(q); let lote=mL?mL[1].toUpperCase():"";
    const tipo=ajus?"ajustar":/baja|descart|rest|saca|rompi|perdi/.test(verbo?verbo[0]:"")?"baja":"ingreso"; const cant=parseInt(ajus?ajus[1]:num,10);
    if(!vac) return [el("p",{},"¿De qué vacuna? Por ejemplo: «sumar "+cant+" dosis de triple viral lote TV1234».")];
    const ls=(S.lotes||[]).filter(l=>l.vacuna===vac);
    if(!lote){ const act=ls.filter(l=>estadoLote(l).st>0); if(act.length===1) lote=act[0].lote; else if(ls.length===1) lote=ls[0].lote; else return [el("p",{},"¿De qué lote? "+(ls.length?"Tenés: "+ls.map(l=>l.lote+" ("+Math.max(0,estadoLote(l).st)+")").join(", ")+".":"No hay lotes de "+vac+" cargados."))]; }
    const ex=ls.find(l=>l.lote===lote);
    if(!ex){ if(tipo!=="ingreso") return [el("p",{},"No encontré el lote "+lote+" de "+vac+".")]; return [el("p",{},"El lote "+lote+" de "+vac+" es nuevo y necesito su vencimiento: completalo acá."),el("button",{class:"btn",type:"button",onclick:()=>formLote(null)},"+ Ingreso de lote")]; }
    const st=stockLote(ex).stock; const motivo=MOTIVOS_BAJA.find(m=>{ const k=norm(m).split(" ")[0]; return n.includes(k.slice(0,6)); })||"Otro";
    let delta=tipo==="ajustar"?cant-st:tipo==="baja"?-cant:cant; if(delta===0) return [el("p",{},"El stock ya es de "+st+" dosis: no hay nada que cambiar.")];
    if(st+delta<0) return [el("p",{},"No puedo: el lote "+lote+" tiene "+st+" dosis y pedís sacar "+(-delta)+".")];
    const frase=delta>0?"Sumar "+delta+" dosis":"Dar de baja "+(-delta)+" dosis"+(tipo!=="ajustar"?" (motivo: "+motivo+")":"");
    return [confirmarHark("¿"+frase+" al lote "+lote+" de "+vac+"? El stock pasaría de "+st+" a "+(st+delta)+".",()=>{ ex.movs.push(delta>0?{tipo:"ingreso",cant:delta,fecha:iso(hoy),motivo:tipo==="ajustar"?"Ajuste desde Gerónimo":""}:{tipo:"baja",cant:-delta,fecha:iso(hoy),motivo:tipo==="ajustar"?"Otro":motivo}); save(); },"Stock actualizado: "+vac+" lote "+lote+" ahora "+(st+delta)+" dosis.")]; }
  return null; }
function abrirReglasHark(){
  const H=harkConfig(); const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  const reg=el("textarea",{rows:5,placeholder:"Ej.: El vacunatorio atiende de lunes a viernes de 8 a 14. Las vacunas de campaña se aplican los miércoles.",style:"width:100%;box-sizing:border-box"},H.reglas||"");
  const min=el("input",{type:"number",min:1,inputmode:"numeric",value:H.stockMin||10}); const tono=el("input",{placeholder:"Ej.: corto y directo, con voseo",value:H.tono||"",style:"width:100%;box-sizing:border-box"});
  c.append(el("div",{class:"note bad"},"🔒 Estas reglas se guardan solo en este celular y la IA (Gemini) las lee antes de responder. NO escribas nombres, DNI ni datos de pacientes: la app lo bloquea si lo detecta."),
    el("label",{},"Reglas fijas (horarios, normas del centro…)",reg),el("label",{},"Stock mínimo de alerta (dosis por vacuna)",min),el("label",{},"Tono de las respuestas",tono),
    el("div",{class:"toolbar"},el("button",{class:"btn",onclick:()=>{ const m1=datosPersonales(reg.value+" "+tono.value); if(m1){ toast("No se guardó: "+m1); return; } if(!harkGuardar({reglas:reg.value.trim(),stockMin:parseInt(min.value,10)||10,tono:tono.value.trim()})){ toast("No se pudo guardar en este celular"); return; } toast("Reglas guardadas"); abrirAsistente(); }},"Guardar"),el("button",{class:"btn ghost",onclick:()=>abrirAsistente()},"Volver")));
  abrirOverlay("Reglas / Memoria de Gerónimo",c); }
/* Consultas con CONTEOS resueltas en el celular (padrones, control y vigilancia). Nada de esto se manda a internet. */
// Preguntas de vigilancia que NO piden conteos: semana epidemiológica, qué se notifica, plazos, definiciones de caso, fichas.
function vigPatDe(n){ return VIG_PAT.filter(x=>x.id!=="otra"&&[norm(x.n).split(/[ \/(]/)[0].slice(0,6),x.id==="tbc"?"tuberc":"",x.id==="sarampion"?"rubeola":"",x.id==="diarrea"?"eta":"",x.id==="hepa"?"hepatitis":"",x.id==="coqueluche"?"tos convulsa":""].filter(Boolean).some(k=>new RegExp("\\b"+k).test(n))); }
function vigInfoHark(q,n){ const btn=(t,f)=>el("button",{class:"btn ghost sm",type:"button",style:"min-height:44px",onclick:f},t);
  if(/\b(cuantos|cuantas|cantidad|numero de casos|total de casos|casos (hay|cargad|tengo))\b/.test(n)) return null;
  if(/semana epidemiologica|\ben que (se|semana)\b|\bse actual\b|\bque se (es|estamos)\b/.test(n)&&!/\b(casos|dengue|notific)/.test(n)){ const s=semanaEpi(iso(hoy)); const [d,h]=c2Rango(s.anio,s.se); const f=x=>x.slice(8,10)+"/"+x.slice(5,7);
    return [el("p",{},el("b",{},"Estamos en la SE "+s.se+"/"+s.anio+" (del "+f(d)+" al "+f(h)+").")),el("p",{class:"small muted"},"En Salta la SE 1 es la semana, de domingo a sábado, que contiene el 4 de enero. La planilla C2 de una semana vence el martes siguiente."),btn("📋 Abrir planilla C2",()=>{ try{ abrirC2(); }catch(e){} })]; }
  const pat=vigPatDe(n); const pide=/(notific\w*|ficha|plazo|definicion|criterio|caso sospechoso|caso probable|que (tengo|hay|debo) que|cuando (se )?notific|que hago|que datos|como (se )?(completa|carga|llena))/.test(n);
  if(pat.length&&pide){ const out=[]; pat.slice(0,2).forEach(x=>{ out.push(el("p",{},el("b",{},x.n+" · cómo se notifica")),el("p",{},el("b",{},"Plazo: "),x.plazo),x.def?el("p",{},el("b",{},"Caso sospechoso/definición: "),x.def):null); }); out.push(el("p",{class:"small muted"},"Resumen de las normas de la Biblioteca (Manual de ENO y fichas). Verificá si hay una norma más nueva."),btn("🩺 Abrir Vigilancia y cargar un caso",abrirVigilancia)); return out; }
  if(/(que|cuales) (eventos|enfermedades|patologias|cosas)/.test(n)&&/(notific|vigil|c2|semanal|obligator)/.test(n)){ return [el("p",{},el("b",{},"Eventos que el vacunatorio registra en Vigilancia:")),el("ul",{},VIG_PAT.filter(x=>x.id!=="otra").map(x=>el("li",{},el("b",{},x.n+": "),x.plazo.split(/(?<=\.)\s/)[0]))),el("p",{class:"small muted"},"Además se cuentan por semana en la planilla C2 (los eventos de notificación agrupada)."),btn("🩺 Abrir Vigilancia",abrirVigilancia)]; }
  return null; }
function conteosHark(q,n){
  const pl=(k,u,m)=>k+" "+(k===1?u:m);
  const nodoBtn=(t,f)=>el("button",{class:"btn ghost sm",type:"button",style:"min-height:44px",onclick:f},t);
  { const iv=vigInfoHark(q,n); if(iv) return iv; }
  // 1) Vigilancia
  if(/\b(casos?|vigilancia|notific\w*|sospechos\w*|confirmad\w*)\b/.test(n)&&!/\b(dosis|stock|lote)\b/.test(n)){
    const pat=VIG_PAT.filter(x=>x.id!=="otra"&&[norm(x.n).split(/[ \/(]/)[0].slice(0,6),x.id==="tbc"?"tuberc":"",x.id==="sarampion"?"rubeola":"",x.id==="diarrea"?"eta":"",x.id==="hepa"?"hepatitis":""].filter(Boolean).some(k=>new RegExp("\\b"+k).test(n)));
    const hayPat=pat.length>0; if(!hayPat&&!/\b(vigilancia|casos|notificad\w*|sin notificar)\b/.test(n)) return null;
    let L=vigCasos(); if(hayPat) L=L.filter(c=>pat.some(x=>x.id===c.patologia));
    const sem=semanaEpi(iso(hoy)); const seAct=sem.anio+"-"+String(sem.se).padStart(2,"0"); const prev=semanaEpi(iso(new Date(hoy.getTime()-7*86400000))); const sePrev=prev.anio+"-"+String(prev.se).padStart(2,"0");
    let cual="en total"; if(/(esta semana|semana actual)/.test(n)){ L=L.filter(c=>vigSE(c)===seAct); cual="en la "+vigSEtxt(seAct); } else if(/(semana pasada|anterior)/.test(n)){ L=L.filter(c=>vigSE(c)===sePrev); cual="en la "+vigSEtxt(sePrev); }
    const act=L.filter(c=>c.estado!=="descartado"); const sin=act.filter(c=>!c.notificado); const R=vigResumen(L);
    const nom=hayPat?pat.map(x=>x.n).join(" / "):"todas las patologías";
    return [el("p",{},el("b",{},"Vigilancia · "+nom+" · "+cual+": "+pl(L.length,"caso","casos"))),
      L.length?el("ul",{},el("li",{},"Por estado: "+R.estado.map(([k,v])=>k+" "+v).join(", ")),el("li",{},"Sin notificar al SNVS: "+sin.length),R.barrio.length?el("li",{},"Por barrio: "+R.barrio.slice(0,6).map(([k,v])=>k+" "+v).join(", ")):null,!hayPat?el("li",{},"Por patología: "+R.pat.slice(0,6).map(([k,v])=>k+" "+v).join(", ")):null):el("p",{class:"muted"},"No hay casos cargados con ese criterio."),
      el("p",{class:"small muted"},"Es el registro del vacunatorio: no reemplaza al SNVS 2.0."),nodoBtn("🩺 Abrir Vigilancia",abrirVigilancia)]; }
  // 2) Padrones y control
  if(/(padron|cuant[oa]s|controlad|control\b|controlaron|visitar|a quienes?)/.test(n)&&!/\b(dosis|stock|lote)\b/.test(n)&&!/vacunas? (tiene|le toca|corresponde|se da|se aplica)/.test(n)){
    const G=gruposPadron().filter(g=>g.k!=="t:otra"&&norm(g.n).slice(0,6)&&n.includes(norm(g.n).slice(0,6)));
    if(!G.length) return null;
    return G.flatMap(g=>{ const L=g.L, ctl=L.filter(p=>controlInfo(p).vigente).length, sin=L.length-ctl, vis=L.filter(p=>controlInfo(p).visita).length; const e=estadoGrupo(L);
      return [el("p",{},el("b",{},g.n+": "+pl(L.length,"persona","personas")+" en el padrón")),
        L.length?el("ul",{},el("li",{},"Controlados en los últimos "+controlMeses()+" meses: "+ctl),el("li",{},"Sin control reciente: "+sin),el("li",{},"Necesitan visita: "+vis),el("li",{},"Con vacunas atrasadas: "+e.atr+" · con vacunas por aplicar: "+e.fal)):el("p",{class:"muted"},"Todavía no hay personas con esta etiqueta."),
        L.length?nodoBtn("📋 Ver quiénes son",()=>detallePadron(g)):null].filter(Boolean); }); }
  return null; }
function responder(q){
  const n=norm(q); if(!n) return [el("p",{class:"muted"},"Escribí una pregunta o tocá una de las de abajo.")];
  // 1) Paciente cargado (DNI o apellido)
  const dni=(q.match(/\b\d{7,8}\b/)||[])[0];
  let pac=dni?S.pacientes.find(p=>p.dni===dni):null;
  if(!pac&&/(paciente|falta|le toca|ficha|alumno|de )/.test(n)){ const ws=n.split(" ").filter(w=>w.length>=4&&!["vacunas","vacuna","falta","faltan","paciente","tiene","toca","alumno","ficha","cuales","quien","sobre","para"].includes(w));
    const ap=p=>norm(p.apellido||"").split(" "); pac=S.pacientes.find(p=>!p.ejemplo&&ws.some(w=>ap(p).includes(w)))||S.pacientes.find(p=>ws.some(w=>ap(p).includes(w))); }
  if(pac) return respuestaPaciente(pac);
  { const cc=conteosHark(q,n); if(cc) return cc; }
  { const tt=todoRespuesta(q,n); if(tt) return tt; }
  { const cm=comandosHark(q,n); if(cm) return cm; const cr=cruceHark(q,n); if(cr) return cr; const hk=herramientasHark(q,n); if(hk) return hk; }
  // 1b) Normativas y circulares (lo más nuevo primero)
  if(/^(novedades?|normativas?|circulares?|que cambio|que hay de nuevo)\b/.test(n)||/novedades? 2026|novedades de las circulares|normativas y circulares|circulares nuevas/.test(n)) return [el("p",{},el("b",{},"Novedades de las circulares (2025-2026):")),el("ul",{},NORMAS.filter(x=>x.f>="2025-06-01").sort((a,b)=>b.f.localeCompare(a.f)).map(x=>el("li",{},el("b",{},x.t+": "),(x.nov||x.p[0])))),el("button",{class:"btn ghost sm",type:"button",onclick:abrirNormas},"📚 Ver todas las normativas")];
  { const nl=normasDe(n); if(nl.length&&NORMA_FORZAR.test(n)) return respuestaNormas(nl); }
  const vs=vacunasEnTexto(q); const A=edadEnTexto(q);
  { const fn=fechaDeVoz((q.match(/\b\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}\b/)||[""])[0].replace(/[.]/g,"/")); if(fn&&fn<=iso(hoy)&&/(nacio|nacid|nac\b|fecha)/.test(n)||(fn&&fn<=iso(hoy)&&/(falta|toca|corresponde|atras)/.test(n))){
      const fake={id:"_",nac:fn,apellido:"Consulta",nombre:"",aplicadas:{},historial:[],grupos:[],riesgos:[],embarazada:/embaraz/.test(n)};
      return [...respuestaPaciente(fake).filter(x=>x&&!(x.tagName==="DIV"&&x.className==="toolbar")),el("p",{class:"small muted"},"Calculado sin ninguna vacuna aplicada. Para descontar las que ya tiene, usá la 🧮 calculadora de esquema.")]; } }
  // 2) Temas generales
  const gen=k=>{ const s=GUIA_GENERAL.find(x=>x[0].startsWith(k)); return [el("p",{},el("b",{},s[0])),el("ul",{},s[1].map(x=>el("li",{},x))),cita("Manual de Vacunación Salta 2025 · "+s[0]+".")]; };
  if(/anafilaxia|anafilactic|adrenalina|shock/.test(n)) return gen("Anafilaxia");
  if(/falsa.? contraindic|se puede vacunar (con|si)|puedo vacunar (con|si)|resfrio|antibiotic|fiebre leve|convulsion/.test(n)&&!vs.length) return gen("Falsas");
  if(/prematur|lactancia|amamant|inmunocomprom|inmunodepri|coagulacion|hemofilia|gammaglobulina|convivient|personal de salud/.test(n)&&!vs.length) return gen("Situaciones");
  if(/corte de energia|sin luz|heladera rota|plan de contingencia/.test(n)) return gen("Corte");
  if(/como actuan|tipos de vacuna|vivas|inactivada|toxoide|inmunidad de rebano|ley 27/.test(n)&&!vs.length) return gen("Cómo actúan");
  if(/esavi|efecto adverso|reaccion|notific/.test(n)&&!vs.length) return gen("ESAVI");
  if(/cadena de frio|heladera|temperatura|corte de luz|se corto la luz|termometro|conservadora|termo|congel/.test(n)) return gen("Cadena");
  if(/frasco|vial|multidosis|reconstitu|abiert/.test(n)&&!vs.length) return gen("Frascos");
  if(/via|sitio|aguja|calibre|donde se aplica|intramuscular|subcutanea|intradermica/.test(n)&&!vs.length) return gen("Vías");
  // 3) Embarazo
  if(/embaraz|gestante|gestacion/.test(n)&&!vs.length){ const sem=(/(\d{1,2})\s*sem/.exec(n)||[])[1];
    const out=[el("p",{},el("b",{},"Embarazadas (calendario):")),el("ul",{},[
      "Antigripal: en cualquier trimestre (y puérpera hasta 10 días si no la recibió).","dTpa (triple bacteriana acelular): 1 dosis en cada embarazo, desde la semana 20.","VSR: dosis única entre la semana 32 y la 36,6.","Hepatitis B: iniciar o completar esquema (0-1-6 meses).","dT si le falta el esquema o el refuerzo."].map(x=>el("li",{},x))),
      el("p",{class:"small"},el("b",{},"NO se aplican en el embarazo: "),"triple viral, doble viral, varicela, fiebre amarilla y dengue (virus vivos).")];
    if(sem){ const s=+sem; out.push(el("p",{class:"small"},"Con "+s+" semanas: "+[s>=20?"dTpa sí":"dTpa a partir de la semana 20",(s>=32&&s<37)?"VSR sí (está en la ventana 32-36,6)":s<32?"VSR desde la semana 32":"VSR ya no (pasó la semana 36,6)","antigripal sí"].join(" · ")+".")); }
    out.push(cita("Manual 2025 · dTpa, antigripal, VSR, hepatitis B y contraindicaciones de vacunas vivas.")); return out; }
  // 4) Intervalo entre dos vacunas
  if(vs.length>=2&&/interval|separ|junt|mismo dia|entre|despues/.test(n)){ const [a,b]=vs; const va=VIVAS_INY.includes(a), vb=VIVAS_INY.includes(b);
    return [el("p",{},el("b",{},a+" y "+b)),el("p",{},va&&vb?"Las dos son a virus vivos inyectables: se aplican el MISMO DÍA (en sitios distintos) o separadas AL MENOS 28 DÍAS.":"Se pueden aplicar juntas (sitios distintos, a 2,5 cm) o con cualquier intervalo entre ellas."+((a.includes("Rotavirus")||b.includes("Rotavirus"))?" El rotavirus (oral) no requiere intervalo con ninguna.":"")),
      cita("Manual 2025 · Recomendaciones para el intervalo de administración de vacunas.")]; }
  // 5) Atraso / esquema interrumpido
  if(/atras|interrump|se paso|perdio|no vino|reinici|olvid|recuper/.test(n)){ const out=[el("p",{},el("b",{},"Esquema atrasado o interrumpido:")),el("ul",{},["NO se reinicia: se aplican las dosis que faltan, sin importar cuánto tiempo pasó.","Respetar la edad mínima y el intervalo mínimo entre dosis.","Revisar edades máximas: rotavirus (1ª hasta 14 sem 6 días, última hasta 6 meses), pentavalente hasta 4 años 11 meses, DTP hasta 6 años 11 meses, BCG hasta 6 años 11 meses."].map(x=>el("li",{},x)))];
    vs.forEach(g=>{ const x=guiaDe(g); if(x) out.push(el("div",{class:"card",style:"padding:10px"},el("b",{},x.n),x.inter?el("p",{class:"small",style:"margin:4px 0"},x.inter):null,el("ul",{class:"small"},x.esq.map(s=>el("li",{},s))))); });
    if(!vs.length) out.push(el("p",{class:"small muted"},"Decime qué vacuna (por ejemplo «se atrasó la 2ª de neumococo») y te paso su intervalo."));
    out.push(cita("Manual 2025 · Recupero de esquemas e intervalos mínimos.")); return out; }
  // 6) Pregunta por edad
  if(A!=null&&/(toca|corresponde|vacuna|recibe|aplica|lleva|calendario|nene|nena|chico|bebe|nino|nina|adulto|anos|meses)/.test(n)&&!vs.length) return respuestaEdad(A,q);
  // 7) Una vacuna: según el tema
  if(vs.length){ const x=guiaDe(vs[0]); if(x){ const pick=[];
      const tema=/contraind|no se puede|no puede/.test(n)?"contra":/cuando (va|se da|se aplica|le toca|toca)|a que edad|que edad|cuantas dosis|esquema/.test(n)?"esq":/precauc|cuidado/.test(n)?"prec":/interval|cuanto tiempo|separ|minimo/.test(n)?"inter":/via|sitio|donde|aguja|dosis|ml|cuanto se pone/.test(n)?"via":/conserv|frio|heladera|frasco|dura/.test(n)?"cons":/efecto|reaccion|fiebre|esavi/.test(n)?"efectos":/esquema|cuando|edad|toca|cuantas/.test(n)?"esq":"";
      if(tema==="contra") pick.push(el("b",{},"Contraindicaciones: "),el("ul",{},(x.contra||["No figura."]).map(s=>el("li",{},s))),x.prec?el("div",{},el("b",{},"Precauciones: "),el("ul",{},x.prec.map(s=>el("li",{},s)))):null);
      else if(tema==="prec") pick.push(el("b",{},"Precauciones: "),el("ul",{},(x.prec||["No figuran precauciones especiales."]).map(s=>el("li",{},s))));
      else if(tema==="inter") pick.push(el("p",{},x.inter||"El manual no fija un intervalo especial: usar el del esquema."),el("ul",{},x.esq.map(s=>el("li",{},s))));
      else if(tema==="via") pick.push(el("p",{},el("b",{},"Vía: "),x.via,el("br"),el("b",{},"Sitio: "),x.sitio,el("br"),el("b",{},"Dosis: "),x.dosis,el("br"),el("b",{},"Aguja: "),x.aguja));
      else if(tema==="cons") pick.push(el("p",{},x.cons||"Entre 2 y 8 °C."));
      else if(tema==="efectos") pick.push(el("p",{},x.efectos||"Ver ficha."),el("p",{class:"small"},"Si hay un evento grave, notificalo como ESAVI en SISA dentro de 48 h."));
      else if(tema==="esq") pick.push(el("ul",{},x.esq.map(s=>el("li",{},s))),x.inter?el("p",{class:"small"},el("b",{},"Intervalos y edades límite: "),x.inter):null);
      if(pick.length) return [el("p",{},el("b",{},x.n)),...pick,cita("Manual de Vacunación Salta 2025 · "+x.n+"."),novedadDe(x.g),el("button",{class:"btn ghost sm",type:"button",onclick:()=>abrirGuia(x.g)},"Ver ficha completa")].filter(Boolean);
      return [fichaGuia(x),cita("Manual de Vacunación Salta 2025 · "+x.n+"."),novedadDe(x.g)].filter(Boolean); } }
  { const nl=normasDe(n); if(nl.length) return respuestaNormas(nl); }
  // 8) Búsqueda libre en toda la base de normativas (baseNormativas.js), con la fuente de cada dato
  { const hits=buscarBase(q,5); if(hits.length) return [el("p",{class:"busq-libre"},"Esto es lo que encontré en la base de normativas:"),el("ul",{},hits.map(h=>el("li",{},el("b",{},h.titulo+": "),h.texto,el("div",{class:"small muted"},"📖 "+h.fuente)))),el("button",{class:"btn ghost sm",type:"button",onclick:abrirNormas},"📚 Ver normativas")]; }
  try{ const L=S.ajustes.sinRespuesta||[]; if(!L.some(x=>x.q===q.slice(0,200))){ S.ajustes.sinRespuesta=[...L,{f:iso(hoy),q:q.slice(0,200)}].slice(-60); save(true); } }catch(e){}
  return [el("p",{class:"sin-resp"},"No encontré una respuesta para eso en mis reglas. Probá con el nombre de la vacuna, una edad («6 meses»), «embarazada», «intervalo», «cadena de frío» o el DNI de un paciente."),el("p",{class:"small muted"},"Esta ayuda funciona sin internet y no reemplaza al manual ni al criterio del equipo de salud.")];
}
function calculadoraEsquema(){
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"}); const res=el("div",{class:"card"}); let grid=null;
  const nac=el("input",{id:"ce-nac",inputmode:"numeric",placeholder:"dd/mm/aaaa",oninput:e=>{ fechaTexto(e.target); pintar(); }});
  const fap=el("input",{type:"date",id:"ce-fap",value:iso(hoy),max:iso(hoy)}); const emb=el("input",{type:"checkbox",id:"ce-emb",onchange:()=>pintar()});
  const box=el("div"); const out=el("div");
  function fake(){ const f=fechaDesde(nac.value); if(!f||nac.value.length<10||f>iso(hoy)) return null; const p={id:"_",apellido:"Consulta",nombre:"",nac:f,aplicadas:{},historial:[],grupos:[],riesgos:[],embarazada:emb.checked};
    if(grid) grid.seleccion().forEach(x=>{ p.aplicadas[x.rule.id]=fap.value||iso(hoy); }); return p; }
  function pintar(){ const p0=fake(); if(!p0){ box.replaceChildren(el("p",{class:"small muted"},"Escribí la fecha de nacimiento.")); out.replaceChildren(); grid=null; return; }
    if(!grid){ grid=gridVacunas(p0,{fecha:()=>fap.value}); box.replaceChildren(grid.node); grid.node.addEventListener("change",calcular); } calcular(); }
  function calcular(){ const p=fake(); if(!p) return; out.replaceChildren(...respuestaPaciente(p).filter(x=>x&&!(x.tagName==="DIV"&&x.className==="toolbar"))); }
  fap.addEventListener("change",calcular);
  c.append(el("p",{class:"small muted",style:"margin:0"},"No guarda nada. Poné la fecha de nacimiento y agregá de las listas las dosis que ya tiene: te dice cuáles están atrasadas y cuáles le tocan, con las reglas del calendario 2025."),
    el("label",{},"Fecha de nacimiento",nac),el("label",{class:"check"},emb,"Embarazada"),el("label",{},"Fecha en que se aplicaron las tildadas (aprox.)",fap),box,res,out);
  pintar(); abrirOverlay("Calculadora de esquema",c);
}

// Cuando el bot de reglas no sabe (o solo encontró algo parecido), pasa la duda a la IA (Gemini) SIN datos de personas y la muestra acá mismo, en vivo.
function iaEnBot(texto,caja,auto){
  const c=gemConfig(); const motivo=datosPersonales(texto);
  const bloque=el("div",{class:"card",style:"display:flex;flex-direction:column;gap:8px;margin-top:6px"}); caja.append(bloque);
  if(motivo){ bloque.append(el("div",{class:"note bad"},"No se la mandé a la IA: "+motivo+". Reescribila sin datos de personas (por ejemplo «una nena de 6 años».)")); return; }
  if(!c.key){ bloque.append(el("p",{class:"small muted"},"Para que la IA responda estas dudas, cargá la clave de Gemini en Registro → Consulta con IA."),el("button",{class:"btn ghost sm",type:"button",onclick:()=>{ cerrarOverlay(); setTab("datos"); setTimeout(()=>document.querySelector("#gem-card")?.scrollIntoView(),80); }},"Cargar la clave")); return; }
  const salida=el("div",{style:"white-space:pre-wrap"}); const est=el("div",{class:"small muted"});
  const lanzar=async()=>{ bloque.replaceChildren(salida,est); salida.textContent="Consultando a la IA…"; const t0=Date.now(); let mod=""; const pint=()=>{ est.textContent="✨ IA"+(mod?" ("+mod+")":"")+" · "+Math.round((Date.now()-t0)/1000)+" s"; }; pint(); const rl=setInterval(pint,1000);
    try{ const op={estado:(m,w)=>{ mod=m; pint(); },progreso:tx=>{ salida.textContent=tx.replace(/\*\*/g,"").replace(/^\s*\*\s/gm,"• "); }}; const a=await preguntarIA(texto,op); salida.textContent=(op.aviso?"("+op.aviso+")\n\n":"")+a.replace(/\*\*/g,"").replace(/^\s*\*\s/gm,"• "); est.textContent="✨ Respuesta de IA. Puede equivocarse: confirmá en el Manual de Vacunación 2025. No se envió ningún dato de personas."; }
    catch(e){ salida.textContent="⚠ "+((e&&e.message)||"No pude consultar a la IA."); est.textContent=""; }
    finally{ clearInterval(rl); } };
  if(auto&&navigator.onLine!==false){ lanzar(); } else bloque.append(el("button",{class:"btn",type:"button",style:"min-height:48px",onclick:lanzar},"✨ Preguntarle a la IA (sin datos de personas)")); }
/* ===== Gerónimo: chat conversacional =====
   - chatHistory: mensajes en memoria (sigue aunque cierres la ventana y navegues por la app) y en localStorage SOLO los anónimos.
   - Preguntas por un paciente / visitas / cruces: se resuelven 100% en este celular y se marcan "loc": NO van a Gemini ni al localStorage.
   - Preguntas generales: Gemini recibe la pregunta + los últimos 10 mensajes anónimos + fragmentos de baseNormativas.js + conteos anónimos. */
const HARK_CHAT_KEY="vacunatorio_hark_chat_v1";
let chatHistory=[];
function chatCargar(){ let a=S.ajustes.hchat; if(a===undefined){ try{ a=JSON.parse(localStorage.getItem(HARK_CHAT_KEY)||"[]"); localStorage.removeItem(HARK_CHAT_KEY); }catch(e){ a=[]; } } chatHistory=(Array.isArray(a)?a:[]).filter(m=>m&&(m.r==="u"||m.r==="a")&&typeof m.t==="string").map(m=>({r:m.r,t:m.t,id:uid()})); }
let casoAnonimo=""; let chatVista=null; let chatOcupado=false;
function chatGuardar(){ S.ajustes.hchat=chatHistory.filter(m=>!m.loc&&!m.pend&&m.t).slice(-40).map(m=>({r:m.r,t:m.t.slice(0,1500)})); save(true); }
function chatBorrar(){ chatHistory=[]; casoAnonimo=""; S.ajustes.hchat=[]; save(true); }
const STOCK_RE=/\b(stock|lotes?|disponibilidad|disponibles?|vencid\w*|vencen|por vencer|vencimiento|cuantas dosis|dosis (hay|quedan|tengo))\b/, TURNOS_RE=/\b(turnos?|agendar|agenda|citas?|sacar turno|reservar)\b/;
// Datos del caso SIN identidad: edad aproximada y vacunas que faltan. Sirve para que luego la IA responda una duda técnica sobre ese caso.
function anonCaso(p){ try{ const r=resumen(p); const m=edadMeses(p.nac,hoy); const ed=m<24?m+" meses":Math.floor(m/12)+" años"; const f=a=>a.slice(0,12).map(d=>d.vac.split(" (")[0]+" "+d.dosis.split(" (")[0]).join(", ");
  return "persona de "+ed+(p.embarazada?", embarazada":"")+". Atrasadas: "+(r.atrasada.length?f(r.atrasada):"ninguna")+". Le tocan ahora: "+(r.pendiente.length?f(r.pendiente):"ninguna")+"."; }catch(e){ return ""; } }
// Resuelve en el celular lo que es de personas o de gestión. Devuelve {nodos,loc} o null si es una duda general (va a la IA).

/* ===================== ASISTENTE: índice de la Biblioteca + búsqueda por relevancia ===================== */

/* ===================== DOCUMENTOS POR CATEGORÍA (vincula la Biblioteca con las secciones) ===================== */
const CATS=[["normativas","Normativas y esquema"],["stock","Stock y remitos"],["escuelas","Escuelas"],["frio","Cadena de frío"],["informes","Informes y reportes"],["turnos","Turnos"],["pacientes","Pacientes (guías)"],["contacto","Contacto"],["vigilancia","Vigilancia y Sala de situación"]];
const catNombre=id=>(CATS.find(c=>c[0]===id)||[0,id])[1];
let CAT_CTX="";
// Carpetas y archivos con datos de pacientes: nunca se bajan, ni se leen para Gerónimo.
function bibSensible(path,nombre){ if(/\b(carnets?|sisa|acuario|respaldos?|pacientes?|padron|nominal|nomivac|backup)\b/.test(normBase(path||""))) return true; return nombre?/(carnet|respaldo|padron|nominal|copia antes|backup)/.test(normBase(nombre)):false; }
const bibBloq=(C,f)=>bibExcluida(C,f.p||"")||bibSensible("",f.n);
const CAT_RE=[["vigilancia",/\b(vigilancia|sala de situ\w*|situcion|boletin(es)? epidemiolog\w*|boletin\s*\d+|epidemiolog\w*|fichas?|notificacion\w*|c2|sfai?|sfa|zika|dengue|chikungunya|coqueluche|tuberculosis|tbc|zoonosis|chagas|hantavirus|leptospirosis|rabia|mpox|esporotricosis|trichinellosis|cisticercosis|intoxicacion\w*|indicadores|plan quinquenal|eventos? de notificacion)\b/],["stock",/\b(stock|remitos?|pedidos?|f4|formulario 4|lotes?|vencimientos?|insumos)\b/],["escuelas",/\b(escuelas?|escolar|colegios?|alumnos?|docentes?|aulas?)\b/],["frio",/\b(frio|heladeras?|termometros?|temperatura|contingencia)\b/],["informes",/\b(informes?|reportes?|estadisticas?|coberturas?|mensual|indicadores)\b/],["turnos",/\b(turnos?|agenda)\b/],["contacto",/\b(contactos?|directorio|telefonos?|autoridades)\b/],["pacientes",/\b(guias?|afiches?|folletos?|flyers?|material|educativ\w+|consentimientos?)\b/],["normativas",/\b(normativ\w*|circulares?|manuales?|calendario|esquemas?|lineamientos?|radiogramas?|memorandos?|resoluciones?|disposicion|vacunacion|boletin)\b/]];
function bibCatsAuto(f){ const t=normBase((f.p||"")+" "+f.n); const out=CAT_RE.filter(([c,re])=>re.test(t)).map(x=>x[0]); if(f.catTxt&&!out.includes(f.catTxt)) out.push(f.catTxt); return out; }
const bibCats=f=>{ const C=bibCfg(); return (C.cat&&(C.cat[f.id]||(f.src&&C.cat[f.src])))||bibCatsAuto(f); };
const bibEsLocal=(C,x)=>(C.loc||[]).some(f=>f.src===x.id||(f.n===x.n&&f.p===x.p));
const bibNubeCats=x=>{ const C=bibCfg(); return (C.cat&&C.cat[x.id])||bibCatsAuto({n:x.n,p:x.p}); };
const nubeSolo=(C,cat)=>(C.nube||[]).filter(x=>!bibEsLocal(C,x)&&!bibExcluida(C,x.p)&&!bibSensible("",x.n)&&(!cat||bibNubeCats(x).includes(cat)));
const nuevosPend=(C,cat)=>nubeSolo(C,cat).filter(x=>(C.nuevos||[]).includes(x.id));
function catPorTexto(txt){ const t=normBase(txt); const R={stock:/\b(remito|lote|stock|insumos|pedido de vacunas)\b/g,frio:/\b(cadena de frio|heladera|termometro)\b/g,escuelas:/\b(escuela|alumno|docente|campana escolar)\b/g,informes:/\b(informe|cobertura|estadistica)\b/g,normativas:/\b(circular|radiograma|calendario|esquema|manual de vacunacion|resolucion)\b/g}; let best="",n=0; for(const [c,re] of Object.entries(R)){ const k=(t.match(re)||[]).length; if(k>n){ n=k; best=c; } } return n>=3?best:""; }
function categoriaActual(){ try{ const o=document.querySelector("#overlay:not([hidden]) .bar h2"); const t=normBase(o?o.textContent:""); if(t){ if(/stock|lote/.test(t)) return "stock"; if(/frio/.test(t)) return "frio"; if(/turno/.test(t)) return "turnos"; if(/informe|report/.test(t)) return "informes"; if(/contacto/.test(t)) return "contacto"; if(/normativ|circular/.test(t)) return "normativas"; if(/escuela/.test(t)) return "escuelas"; }
  return ({escuelas:"escuelas",pacientes:"pacientes",calendario:"normativas"})[TAB]||""; }catch(e){ return ""; } }
const VIG_Q=/\b(vigilancia|notificar|notificacion\w*|notificado|notificada|sala de situacion|boletin epidemiologico|boletin de salta|ficha de|fichas de|informe epidemiologico|snvs|caso sospechoso|caso probable|evento de notificacion|c2 semanal|semana epidemiologica|brote|bloqueo|corredor endemico|sfai?|esporotricosis|leptospirosis|hantavirus|trichinellosis|cisticercosis|mpox|viruela simica|zoonosis|chagas|chikungunya|zika)\b/;
function catDePregunta(q){ const n=normBase(q); const m=/\b(?:dentro de|en la seccion de|en la seccion|en el apartado de|en)\s+(?:la\s+|el\s+|los\s+|las\s+)?(stock|remitos?|escuelas?|normativas?|circulares?|cadena de frio|heladera|informes?|reportes?|turnos?|contacto|guias?)\b/.exec(n); if(!m) return ""; const w=m[1]; if(/^(stock|remito)/.test(w)) return "stock"; if(/^escuela/.test(w)) return "escuelas"; if(/^(normativ|circular)/.test(w)) return "normativas"; if(/frio|heladera/.test(w)) return "frio"; if(/^(informe|reporte)/.test(w)) return "informes"; if(/^turno/.test(w)) return "turnos"; if(/^contacto/.test(w)) return "contacto"; if(/^guia/.test(w)) return "pacientes"; return ""; }
const docsDeCat=cat=>{ const C=bibCfg(); return (C.loc||[]).filter(f=>!bibBloq(C,f)&&bibCats(f).includes(cat)); };
function btnDocs(cat){ const C=bibCfg(); const nv=nuevosPend(C,cat).length; const b=el("button",{class:"btn ghost sm",type:"button",style:"align-self:flex-start",onclick:()=>abrirDocs(cat)},"📎 Documentos ("+docsDeCat(cat).length+")"+(nv?" · 🆕 "+nv:"")); bibRevisarNuevos().then(n=>{ if(n>=0&&b.isConnected){ const k=nuevosPend(C,cat).length; b.textContent="📎 Documentos ("+docsDeCat(cat).length+")"+(k?" · 🆕 "+k:""); } }); return b; }
function asignarA(f,despues){ const C=bibCfg(); C.cat=C.cat||{}; const act=new Set(bibCats(f)); const cb=CATS.map(([id,n])=>{ const i=el("input",{type:"checkbox",checked:act.has(id)}); i.dataset.id=id; return [i,n]; });
  const form=el("div",{class:"form"},el("p",{class:"small muted",style:"margin:0"},f.n),...cb.map(([i,n])=>el("label",{class:"check",style:"min-height:44px"},i,n)),el("div",{class:"toolbar"},el("button",{class:"btn",type:"button",onclick:()=>{ C.cat[f.id]=cb.filter(([i])=>i.checked).map(([i])=>i.dataset.id); save(); BIBIX.sucio=true; BUSC.cache=null; cerrarSheet(); toast("Guardado"); despues&&despues(); }},"Guardar"),el("button",{class:"btn ghost",type:"button",onclick:()=>{ delete C.cat[f.id]; save(); BIBIX.sucio=true; BUSC.cache=null; cerrarSheet(); toast("Vuelve a la categoría automática"); despues&&despues(); }},"Volver a automático")));
  abrirSheet("Asignar a…",form); }
function abrirDocs(cat){ const C=bibCfg(); let q=""; const zona=el("div",{});
  const inp=el("input",{type:"search",placeholder:"Buscar en estos documentos…",style:"min-height:46px;width:100%;box-sizing:border-box"}); inp.addEventListener("input",()=>{ q=inp.value; pintar(); });
  function fila(f,extra){ return el("div",{class:"row"},el("div",{class:"main"},el("div",{class:"name"},f.n),el("div",{class:"small muted"},(f.p?"📁 "+f.p+" · ":"")+bibTam(f.s)),el("div",{class:"toolbar",style:"margin-top:6px"},extra||[el("button",{class:"btn sm",type:"button",onclick:()=>bibLocalAbrir(f)},"Abrir"),el("button",{class:"btn ghost sm",type:"button",onclick:()=>asignarA(f,()=>abrirDocs(cat))},"Asignar a…"),el("button",{class:"btn ghost sm",type:"button",onclick:()=>{ C.cat=C.cat||{}; C.cat[f.id]=bibCats(f).filter(x=>x!==cat); save(); BIBIX.sucio=true; BUSC.cache=null; pintar(); toast("Quitado de esta categoría (sigue en la Biblioteca)"); }},"Quitar")]))); }
  function pintar(){ const t=normBase(q); const L=docsDeCat(cat).filter(f=>!t||normBase(f.n+" "+f.p).includes(t)).sort((a,b)=>a.n.localeCompare(b.n,"es",{numeric:true}));
    const N=nubeSolo(C,cat).filter(x=>!t||normBase(x.n+" "+x.p).includes(t)).sort((a,b)=>((C.nuevos||[]).includes(b.id)-(C.nuevos||[]).includes(a.id))||a.n.localeCompare(b.n,"es",{numeric:true})); const nv=nuevosPend(C,cat);
    const filaN=x=>el("div",{class:"row"},el("div",{class:"main"},el("div",{class:"name"},x.n),el("div",{class:"small muted"},((C.nuevos||[]).includes(x.id)?"🆕 Nuevo · ":"")+(x.p?"📁 "+x.p+" · ":"")+bibTam(x.s)+" · ☁ solo en el Drive"),el("div",{class:"toolbar",style:"margin-top:6px"},el("button",{class:"btn sm",type:"button",onclick:async()=>{ try{ toast("Bajando…"); const r=await bibWebBajar(x); save(); pintar(); bibLocalAbrir(r); }catch(e){ toast(e.message); } }},"⬇ Bajar y abrir"))));
    zona.replaceChildren(...[nv.length?el("div",{class:"note",style:"display:flex;flex-direction:column;gap:6px"},"🆕 "+nv.length+" archivos nuevos en el Drive para esta categoría",el("button",{class:"btn",type:"button",onclick:async()=>{ let k=0; for(const x of nv){ try{ toast("Bajando "+(k+1)+" de "+nv.length+"…"); await bibWebBajar(x); k++; }catch(e){ toast(e.message); break; } } save(); pintar(); toast(k+" archivos bajados"); }},"⬇ Bajar los nuevos")):null,N.length?el("div",{class:"list"},...N.map(filaN)):null,L.length?el("div",{class:"list"},...L.map(f=>fila(f))):(N.length?null:el("div",{class:"note"},C.loc&&C.loc.length?"Todavía no hay documentos en esta categoría. Se asignan solos por el nombre de la carpeta o del archivo; también podés agregarlos a mano.":"Todavía no bajaste archivos: andá a Más → Biblioteca → Sincronizar todo."))]); }
  function agregar(){ let qq=""; const z=el("div",{class:"list"}); const i2=el("input",{type:"search",placeholder:"Buscar en la Biblioteca…",style:"min-height:46px;width:100%;box-sizing:border-box"}); const pz=()=>{ const t=normBase(qq); const L=(C.loc||[]).filter(f=>!bibBloq(C,f)&&!bibCats(f).includes(cat)&&(!t||normBase(f.n+" "+f.p).includes(t))).slice(0,40); z.replaceChildren(...(L.length?L:[null]).map(f=>f?el("div",{class:"row"},el("div",{class:"main"},el("div",{class:"name"},f.n),el("div",{class:"small muted"},f.p||"")),el("button",{class:"btn sm",type:"button",onclick:()=>{ C.cat=C.cat||{}; C.cat[f.id]=[...bibCats(f),cat]; save(); BIBIX.sucio=true; BUSC.cache=null; abrirDocs(cat); }},"Agregar")):el("div",{class:"note"},"No hay más archivos para agregar."))); }; i2.addEventListener("input",()=>{ qq=i2.value; pz(); }); pz(); abrirSheet("Agregar a «"+catNombre(cat)+"»",el("div",{style:"display:flex;flex-direction:column;gap:10px"},i2,z)); }
  const cuerpo=el("div",{style:"display:flex;flex-direction:column;gap:10px"},el("div",{class:"toolbar"},el("button",{class:"btn sm",type:"button",onclick:agregar},"➕ Agregar de la Biblioteca"),el("button",{class:"btn ghost sm",type:"button",onclick:()=>abrirAsistente("",cat)},"💬 Preguntarle a Gerónimo")),inp,zona);
  pintar(); abrirSheet("📎 Documentos · "+catNombre(cat),cuerpo); bibRevisarNuevos().then(n=>{ if(n>=0&&zona.isConnected) pintar(); }); }
const BIBIX={lista:null,sucio:true};
function chunkLimpio(t){ t=String(t||""); if(t.length<80) return false; const letras=(t.match(/[a-záéíóúñüA-ZÁÉÍÓÚÑÜ]/g)||[]).length; if(letras/t.length<0.62) return false; const ws=t.split(/\s+/).filter(Boolean); if(ws.length<12) return false; const cortas=ws.filter(w=>w.length===1).length/ws.length; if(cortas>0.22) return false; const prom=ws.reduce((a,w)=>a+w.length,0)/ws.length; if(prom<3.2||prom>11) return false; if(/(.)\1{6,}/.test(t)) return false; const vocales=(t.match(/[aeiouáéíóú]/gi)||[]).length; if(vocales/letras<0.28||vocales/letras>0.7) return false; return true; }
function bibChunks(texto,pg){ const out=[]; const pars=String(texto).replace(/\r/g,"").split(/\n{2,}|(?<=[.!?:])\s*\n/).map(x=>x.replace(/\s+/g," ").trim()).filter(x=>x.length>2); let cur="";
  const empuja=()=>{ if(chunkLimpio(cur.trim())) out.push({t:cur.trim(),pg}); cur=""; };
  for(const x of pars){ if(cur.length+x.length>750){ empuja(); } if(x.length>900){ for(let i=0;i<x.length;i+=700){ const z=x.slice(i,i+800); if(chunkLimpio(z)) out.push({t:z,pg}); } } else cur+=(cur?" ":"")+x; } empuja(); return out; }
async function bibExtraer(reg,blob){
  const ext=(reg.n.split(".").pop()||"").toLowerCase(); let ch=[];
  if(ext==="pdf"){ await cargarPDFJS(); const pdf=await pdfjsLib.getDocument({isEvalSupported:false,data:new Uint8Array(await blob.arrayBuffer())}).promise;
    for(let n=1;n<=pdf.numPages&&ch.length<4000;n++){ const pg=await pdf.getPage(n); const tc=await pg.getTextContent(); const por={}; tc.items.filter(i=>i.str.trim()).forEach(i=>{ const y=Math.round(i.transform[5]/4); (por[y]=por[y]||[]).push({t:i.str,x:i.transform[4]}); });
      let txt=""; Object.keys(por).map(Number).sort((a,b)=>b-a).forEach(y=>{ txt+=por[y].sort((a,b)=>a.x-b.x).map(c=>c.t).join(" ")+"\n"; }); ch.push(...bibChunks(txt,n)); } }
  else if(ext==="docx"){ let xml=""; await leerZip(blob,async(nom,b)=>{ xml=await b.text(); },nom=>nom==="word/document.xml"); xml=xml.replace(/<\/w:p>/g,"\n\n").replace(/<w:tab\/>/g," ").replace(/<[^>]+>/g,"").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"'); ch=bibChunks(xml,0); }
  else if(ext==="xlsx"||ext==="xls"||ext==="csv"){ await cargarXLSX(); const u8=new Uint8Array(await blob.arrayBuffer()); const wb=ext==="csv"?XLSX.read(new TextDecoder("utf-8").decode(u8),{type:"string"}):XLSX.read(u8,{type:"array"}); for(const sn of wb.SheetNames){ const t=XLSX.utils.sheet_to_csv(wb.Sheets[sn],{FS:" | "}); ch.push(...bibChunks("Hoja "+sn+"\n\n"+t.split("\n").join("\n\n"),0).slice(0,800)); } }
  else if(/^(txt|md|kml|json)$/.test(ext)){ ch=bibChunks(await blob.text(),0); }
  else return null; return ch.slice(0,4000); }
async function bibIndexar(reg,blob){ try{ if(!blob){ const d=await ADJ.get("bl_"+reg.id); if(!d) return; blob=dataURLaBlob(d); } const ch=await bibExtraer(reg,blob); if(ch===null){ reg.ix=-2; return; }
    if(!ch.length){ reg.ix=-1; return; } await ADJ.put("bi_"+reg.id,JSON.stringify(ch)); reg.ix=ch.length; reg.catTxt=catPorTexto(ch.slice(0,5).map(c=>c.t).join(" ")); BIBIX.sucio=true; }catch(e){ reg.ix=undefined; } }
async function bibIndexarPendientes(prog){ const C=bibCfg(); let n=0; const L=(C.loc||[]).filter(f=>f.ix===undefined&&!bibBloq(C,f)); for(const f of L){ prog&&prog("Leyendo "+f.n+" ("+(++n)+" de "+L.length+")…"); await bibIndexar(f); } save(); return L.filter(f=>f.ix>0).length; }
async function bibIxCargar(){ if(BIBIX.lista&&!BIBIX.sucio) return BIBIX.lista; const out=[]; const vistosIx=new Set(); for(const f of (bibCfg().loc||[])){ if(!(f.ix>0)||bibBloq(bibCfg(),f)) continue; try{ const raw=await ADJ.get("bi_"+f.id); if(!raw) continue; JSON.parse(raw).filter(c=>chunkLimpio(c.t)&&!vistosIx.has(c.t.slice(0,120))&&vistosIx.add(c.t.slice(0,120))).forEach(c=>out.push({cats:bibCats(f),titulo:f.n+(c.pg?" · pág. "+c.pg:""),texto:c.t,fuente:(f.p?f.p+"/":"")+f.n+(c.pg?", pág. "+c.pg:""),tipo:"biblioteca",ref:f.id})); }catch(e){} } BIBIX.lista=out; BIBIX.sucio=false; BUSC.cache=null; return out; }

const BUSC={cache:null,SW:new Set("para como cual cuales cuando donde tiene tienen hace hacer hago hay esta este esto estos entre sobre desde hasta que una uno unos unas los las del con por segun puede pueden puedo debe deben debo hacerle quiero quiere pasa pasar siempre solo solamente despues antes todos todas algun alguna alguno ahora este esta ese esos tambien muy mas menos otra otro otros cada como son era fue ser estar tener dar dan dio dame decime decir ver vez veces cosa cosas".split(" ")),
  canon(t){ t=normBase(t); return t.replace(/\btriple viral\b|\bsrp\b|\bsarampion rubeola paperas\b/g,"tripleviral").replace(/\bhepatitis ([ab])\b/g,"hepatitis$1").replace(/\bfiebre amarilla\b/g,"fiebreamarilla").replace(/\bdoble viral\b/g,"dobleviral").replace(/\bcadena de frio\b/g,"cadenafrio").replace(/\b(salk)\b/g,"ipv").replace(/\b(antigripal|influenza|gripal)\b/g,"gripe").replace(/\b(embarazada|embarazadas|embarazo|embarazos|gestante|gestantes|gestacion|gravida)\b/g,"embarazo").replace(/\b(heladera|heladeras|refrigerador|nevera|freezer)\b/g,"heladera").replace(/\b(papiloma|hpv|vph)\b/g,"vph").replace(/\b(pentavalente|quintuple|quintuples)\b/g,"pentavalente").replace(/\b(neumococo|neumococica|neumococos|prevenar|vcn13|vcn20|vcn)\b/g,"neumococo").replace(/\b(esavi|eventos adversos|evento adverso|efecto adverso|efectos adversos|reaccion adversa)\b/g,"esavi").replace(/\b(dtpa|tdap|triple bacteriana acelular)\b/g,"dtpa"); },
  expandir(c){ const add=[]; if(/\b(perdida|perdio|atrasad\w*|atraso|retraso|plazo|recomenz\w*|reiniciar|empezar|nuevo|vencio|olvido|tarde|incompleto|incompleta|completar|solo le)\b/.test(c)) add.push("atrasado","esquema","puesta","dia","intervalo","reiniciar"); if(/\b(corte|luz|apagon|energia|temperatura|grados)\b/.test(c)) add.push("heladera","cadenafrio","corte","energia"); if(/\b(fiebre|resfrio|tos|moquita|enfermo)\b/.test(c)) add.push("falsa","contraindicacion","fiebre"); if(/\b(frasco|abierto|multidosis)\b/.test(c)) add.push("frascos","abiertos","multidosis"); return add; },
  toks(t){ const out=[]; this.canon(t).split(" ").forEach(w=>{ if(!w||this.SW.has(w)) return; if(w.length<3&&!/\d/.test(w)) return; if(w.length>5&&w.endsWith("es")) w=w.slice(0,-2); else if(w.length>3&&w.endsWith("s")&&!/\d/.test(w)) w=w.slice(0,-1); out.push(w); }); return out; },
  corpus(lib){ const base=[]; const push=(titulo,texto,fuente,tipo,bonus)=>base.push({titulo,texto,fuente,tipo,bonus:bonus||1});
    GUIA.forEach(x=>{ [["Esquema",x.esq],["Contraindicaciones",x.contra],["Precauciones",x.prec],["Intervalos",[x.inter]],["Efectos",[x.efectos]],["Notas",[x.notas]],["Conservación",[x.cons]],["Vía",[x.via&&("Vía "+x.via+". Sitio: "+x.sitio+". Dosis: "+x.dosis+". Aguja: "+x.aguja)]]].forEach(([c,arr])=>(arr||[]).filter(Boolean).forEach(t=>push(x.n+" · "+c+" ("+x.g+")",t,FUENTE_GUIA,"vacuna",1))); });
    GUIA_GENERAL.forEach(([ti,arr])=>arr.forEach(t=>push(ti,t,FUENTE_GUIA+" · "+ti,"tema",1)));
    NORMAS.forEach(x=>x.p.forEach(t=>push(x.t,t,x.fte+(x.f?" ("+x.f.split("-").reverse().join("/")+")":""),"norma",x.f>="2025"?1.12:1)));
    const all=base.concat(lib||[]); let tot=0; const df=new Map();
    all.forEach(d=>{ const tt=this.toks(d.titulo), tx=this.toks(d.texto); d.tf=new Map(); [...tt,...tt,...tx].forEach(w=>d.tf.set(w,(d.tf.get(w)||0)+1)); d.len=tt.length*2+tx.length; tot+=d.len; d.tf.forEach((_,w)=>df.set(w,(df.get(w)||0)+1)); });
    return {docs:all,df,N:all.length,avg:tot/Math.max(1,all.length)}; },
  async buscar(q,max,opt){ opt=opt||{}; const lib=await bibIxCargar(); if(!this.cache) this.cache=this.corpus(lib); const C=this.cache; const qs=[...new Set([...this.toks(q),...this.expandir(this.canon(q))])]; if(!qs.length) return [];
    const k1=1.3,b=.6; const sc=[]; C.docs.forEach(d=>{ let s=0,m=0; qs.forEach(w=>{ const f=d.tf.get(w); if(!f) return; m++; const idf=Math.log(1+(C.N-C.df.get(w)+.5)/(C.df.get(w)+.5)); s+=idf*(f*(k1+1))/(f+k1*(1-b+b*d.len/C.avg)); }); if(s>0){ let bo=d.bonus||1; if(opt.cat){ if(d.tipo==="biblioteca"){ if((d.cats||[]).includes(opt.cat)) bo*=1.7; else if(opt.estricto) return; } else if(opt.estricto) return; } sc.push({d,puntos:s*(1+m/qs.length)*bo}); } });
    sc.sort((a,b)=>b.puntos-a.puntos); const tope=sc.length?sc[0].puntos*0.4:0; const out=[],porTit={},vistos=new Set(); for(const x of sc){ if(x.puntos<tope) break; const k=x.d.texto.slice(0,60); if(vistos.has(k)) continue; if((porTit[x.d.titulo]||0)>=2) continue; vistos.add(k); porTit[x.d.titulo]=(porTit[x.d.titulo]||0)+1; out.push({puntos:Math.round(x.puntos*10)/10,titulo:x.d.titulo,texto:x.d.texto,fuente:x.d.fuente,tipo:x.d.tipo,enCat:!!(opt.cat&&(x.d.cats||[]).includes(opt.cat))}); if(out.length>=(max||8)) break; } return out; }
};
// Pregunta informal con un caso (edad + "solo le dieron las de los N meses"): la app calcula con su calendario qué falta, sin ningún dato de persona.
function casoDeTexto(q){ const n=normBase(q); if(!/\b(nen[ea]|nino|nina|ninos|chic[oa]|bebe|hij[oa]|pibe|adolescente|persona|paciente|adult[oa]|joven)\b/.test(n)) return null;
  let edM=null,m; const reSchedM=/\b(?:de|a|del)\s+los\s+(\d{1,2})\s*mes/; const sched=reSchedM.exec(n);
  m=/\b(?:de|tiene|con|un|una|tenia)\s+(\d{1,2})\s*an[oa]s?\b/.exec(n)||/\b(\d{1,2})\s*an[oa]s?\b/.exec(n); if(m) edM=+m[1]*12+2;
  else { m=/\b(?:de|tiene|con|tenia)\s+(\d{1,3})\s*mes/.exec(n.replace(reSchedM,"")); if(m) edM=+m[1]; }
  if(edM==null) return null; const solo=/\b(solo|solamente|unicamente|nada mas|nomas)\b/.test(n); const ninguna=/\b(ninguna|ninguno|sin vacunas|no tiene vacunas|no recibio|nunca se vacuno|nunca recibio)\b/.test(n);
  if(!ninguna&&!solo&&!sched&&/\b(incompleto|incompleta|atrasad[oa]s?|le faltan|completar|no tiene todas|esquema (?:atrasado|incompleto))\b/.test(n)){ const dd=new Date(hoy); dd.setMonth(dd.getMonth()-edM); const pc={id:"_",apellido:"",nombre:"",nac:iso(dd),aplicadas:{},historial:[],grupos:[],riesgos:[],embarazada:false}; const rr=resumen(pc); const nm=x=>x.vac+" "+x.dosis.split(" (")[0]; const ed1=edM<24?edM+" meses":Math.floor((edM-2)/12)+" años";
    return {pac:null,edad:ed1,hasta:null,txt:"Cálculo del calendario de la app: a los "+ed1+" una persona debería tener aplicadas (si no hay datos de lo que recibió, hay que preguntar): "+(rr.atrasada.concat(rr.pendiente).slice(0,40).map(nm).join("; ")||"todo al día")+". NO se sabe qué recibió: pedí ese dato (carnet) antes de decidir.",lista:[]}; }
  if(!ninguna&&!solo&&!sched&&/\b(que vacunas?|vacunas?\b.*\b(toca|tocan|corresponde|corresponden|ponen|aplican|dan)|calendario)\b/.test(n)){ const rs=CAL.filter(r=>!r.cond&&!r.zona&&r.edad!=null&&(edM<24?r.edad===edM:(r.edad>=Math.floor((edM-2)/12)*12&&r.edad<Math.floor((edM-2)/12)*12+12))); const ed0=edM<24?edM+" meses":Math.floor((edM-2)/12)+" años"; return {pac:null,edad:ed0,hasta:null,txt:"Cálculo del calendario de la app: a los "+ed0+" corresponde: "+(rs.length?rs.map(r=>r.vac+" "+r.dosis.split(" (")[0]).join("; "):"ninguna dosis nueva según las reglas de la app (revisá el calendario por edad)")+".",lista:rs.map(r=>r.vac+" "+r.dosis.split(" (")[0])}; }
  if(!(ninguna||(solo&&sched)||(sched&&/\b(aplicaron|aplico|dieron|recibio|puso|pusieron|vacunaron)\b/.test(n)))) return null;
  const d=new Date(hoy); d.setMonth(d.getMonth()-edM); const pac={id:"_",apellido:"",nombre:"",nac:iso(d),aplicadas:{},historial:[],grupos:[],riesgos:[],embarazada:false};
  const hastaM=ninguna?-1:sched?+sched[1]:null; if(hastaM!=null&&hastaM>=0) CAL.forEach(r=>{ if(r.edad!=null&&r.edad<=hastaM&&!r.cond&&!r.zona){ const f=new Date(d); f.setMonth(f.getMonth()+r.edad); f.setDate(f.getDate()+5); pac.aplicadas[r.id]=iso(f); } });
  const r=resumen(pac); const nom=x=>x.vac+" "+x.dosis.split(" (")[0]; const ed=edM<24?edM+" meses":Math.floor(edM/12)+" años";
  const txt="Cálculo del calendario de la app para el caso: persona de "+ed+", "+(hastaM>=0?"con aplicadas las dosis del calendario hasta los "+hastaM+" meses":"sin ninguna dosis registrada")+". ATRASADAS: "+(r.atrasada.length?r.atrasada.slice(0,30).map(nom).join("; "):"ninguna")+". LE TOCAN AHORA: "+(r.pendiente.length?r.pendiente.slice(0,30).map(nom).join("; "):"ninguna")+".";
  return {pac,txt,edad:ed,hasta:hastaM}; }
function chatLocal(q,n){
  const dni=(q.match(/\b\d{7,8}\b/)||[])[0]; let pac=dni?S.pacientes.find(p=>p.dni===dni):null;
  if(!pac&&/(paciente|falta|le toca|ficha|alumno|de )/.test(n)){ const ws=n.split(" ").filter(w=>w.length>=4&&!["vacunas","vacuna","falta","faltan","paciente","tiene","toca","alumno","ficha","cuales","quien","sobre","para"].includes(w));
    const ap=p=>norm(p.apellido||"").split(" "); pac=S.pacientes.find(p=>!p.ejemplo&&ws.some(w=>ap(p).includes(w)))||S.pacientes.find(p=>ws.some(w=>ap(p).includes(w))); }
  if(pac){ casoAnonimo=anonCaso(pac); return {nodos:respuestaPaciente(pac),loc:true,caso:true}; }
  const cm=comandosHark(q,n); if(cm) return {nodos:cm,loc:true};
  const cr=cruceHark(q,n); if(cr) return {nodos:cr,loc:true};
  const hk=herramientasHark(q,n); if(hk) return {nodos:hk,loc:!(STOCK_RE.test(n)||/\bcampan\w*/.test(n)||TURNOS_RE.test(n))};
  return null; }
function historialParaIA(ex){ const out=[]; chatHistory.filter(m=>m!==ex&&!m.loc&&!m.pend&&m.t&&!datosPersonales(m.t)).slice(-6).forEach(m=>{ const t=m.t.slice(0,700); const u=out[out.length-1]; if(u&&u.r===m.r) u.t+="\n"+t; else out.push({r:m.r,t}); }); while(out.length&&out[0].r!=="u") out.shift(); return out; }
async function fragmentosPara(q){ const ult=[...chatHistory].reverse().find(m=>m.r==="u"&&!m.loc); const ampliada=q.split(/\s+/).length<6&&ult?q+" "+ult.t:q; const catQ=catDePregunta(q), vigQ=!catQ&&VIG_Q.test(normBase(q)), cat=catQ||(vigQ?"vigilancia":CAT_CTX); let cand=[]; try{ if(catQ){ cand=await BUSC.buscar(ampliada,40,{cat:catQ,estricto:true}); } if(!cand.length) cand=await BUSC.buscar(ampliada,40,{cat}); }catch(e){ return buscarBase(ampliada,6); }
  const base=cand.filter(x=>x.tipo!=="biblioteca"), lib=cand.filter(x=>x.tipo==="biblioteca"); const topB=base.length?base[0].puntos:0;
  const out=base.slice(0,(catQ||vigQ)&&lib.length?2:4); const minLib=Math.max(topB*(cat?0.45:0.7),6); const porDoc={}; for(const x of lib){ if(out.length>=(cat?8:7)) break; if(x.puntos<minLib) break; const d=x.fuente.split(", pág")[0]; if((porDoc[d]||0)>=(x.enCat?2:1)) continue; porDoc[d]=(porDoc[d]||0)+1; out.push(x); }
  let tot=0; return out.filter(x=>{ x.texto=x.texto.slice(0,600); tot+=x.texto.length; return tot<=3800; }); }
function burbuja(m){ const d=el("div",{class:"hk-m "+(m.r==="u"?"hk-u":"hk-a")+(m.loc?" hk-loc":"")});
  if(m.pend){ d.append(el("div",{class:"hk-pens"},"Pensando",el("span",{class:"hk-pt"},"."),el("span",{class:"hk-pt"},"."),el("span",{class:"hk-pt"},".")),m.t?el("div",{class:"hk-txt"},m.t):null,el("button",{class:"btn ghost sm",type:"button",onclick:()=>{ try{ if(GEM_AC){ GEM_AC.cancelado=true; GEM_AC.abort(); } }catch(e){} }},"Parar")); return d; }
  if(m.nodos) d.append(...m.nodos.filter(Boolean)); else d.append(el("div",{class:"hk-txt"},m.t));
  if(m.pie) d.append(el("div",{class:"small muted",style:"margin-top:6px"},m.pie));
  if(m.contrastar&&m.r==="a"&&!m.pend){ const w=m.web; d.append(!w?el("button",{class:"btn ghost sm",type:"button",style:"margin-top:8px;min-height:44px",title:"Hace 1 consulta extra a Google",onclick:()=>contrastarWeb(m)},"🌐 Contrastar con la web (SAVE, Ministerio, OPS, CDC)"):w.pend?el("div",{class:"small muted",style:"margin-top:8px"},"🌐 Buscando en la web…"):w.err?el("div",{class:"note",style:"margin-top:8px"},el("div",{style:"white-space:pre-wrap"},w.err),el("div",{class:"small",style:"margin-top:6px"},"Para contrastar a mano: ",...[["SAVE","https://save.org.ar/"],["Ministerio de Salud de la Nación","https://www.argentina.gob.ar/salud"],["Marco Vacunas","https://www.marco.care/"],["OPS","https://www.paho.org/es"]].flatMap(([t,u],i)=>[i?" · ":"",el("a",{href:u,target:"_blank",rel:"noopener noreferrer"},t+" ↗")]))):el("div",{class:"card",style:"margin-top:8px"},el("b",{},"🌐 Contraste con la web"),el("div",{class:"hk-txt",style:"white-space:pre-wrap;margin-top:4px"},w.t),w.fuentes&&w.fuentes.length?el("div",{class:"small",style:"margin-top:6px"},"Fuentes que encontró Google: ",...w.fuentes.slice(0,5).flatMap((f,i)=>[i?" · ":"",el("a",{href:f.uri,target:"_blank",rel:"noopener noreferrer"},f.title||"enlace")])):el("div",{class:"small muted",style:"margin-top:6px"},"Google no devolvió enlaces de fuentes: confirmá en el manual."),el("div",{class:"small muted",style:"margin-top:6px"},w.pie))); }
  if(m.loc&&m.r==="a") d.append(el("div",{class:"small muted",style:"margin-top:4px"},"🔒 Resuelto en este celular. No se manda a la IA ni queda guardado en el historial."));
  return d; }
async function contrastarWeb(m){ if(chatOcupado){ toast("Esperá que termine la respuesta"); return; } const ctx=m.contrastar||{}; m.web={pend:true}; chatActualizar(m); chatOcupado=true;
  const op={razonar:true,web:true,soloWeb:true,max:1200,sistema:SIS_WEB,extra:"",revisar:[ctx.q]}; /* el filtro de fechas/números se aplica a lo que escribió la persona; la respuesta de la IA lleva fechas de circulares (no son de pacientes), pero igual pasa por el escudo de nombres, DNI, domicilio y fechas de nacimiento cargados en la app */ const pre="PREGUNTA DEL VACUNADOR: "+ctx.q+"\n\nRESPUESTA BASADA EN LAS NORMATIVAS Y CIRCULARES LOCALES (a contrastar):\n"+String(m.t||"").slice(0,1800)+"\n\nBuscá en la web y contrastá.";
  try{ const a=await preguntarIA(pre,op); m.web={t:a.replace(/\*\*/g,"").replace(/^\s*\*\s/gm,"• ").trim(),fuentes:op.fuentes||[],pie:"⚙ Motor: Gemini «"+(op.usado||"?")+"» con búsqueda web · Puede equivocarse: lo médico lo confirma un profesional."}; }
  catch(e){ m.web={err:(e&&(e.web||/privacidad/.test(e.message))?e.message:"La búsqueda en la web no está disponible ahora"+(e&&e.local?" ("+String(e.message).split("Motivo:")[1].trim().split("\n")[0]+")":"")+". Te dejo la respuesta de arriba, basada en las normativas.")}; }
  chatOcupado=false; chatActualizar(m); gemEstadoPintar(); }
function chatPintar(){ if(!chatVista||!chatVista.isConnected&&!chatVista.parentNode) return; chatVista.replaceChildren(...chatHistory.map(m=>{ m.vista=burbuja(m); return m.vista; })); chatBajar(); }
function chatBajar(){ const l=chatVista&&chatVista.lastElementChild; if(l){ try{ l.scrollIntoView({block:"end",behavior:"smooth"}); }catch(e){ l.scrollIntoView(); } } }
function chatAgregar(m){ m.id=uid(); chatHistory.push(m); if(chatVista){ m.vista=burbuja(m); chatVista.append(m.vista); chatBajar(); } return m; }
function chatActualizar(m){ if(m.vista&&chatVista&&chatVista.contains(m.vista)){ const nv=burbuja(m); m.vista.replaceWith(nv); m.vista=nv; chatBajar(); } }
function textoDeNodos(ns){ return ns.filter(Boolean).map(x=>(x.textContent||"").replace(/\s+\n/g,"\n").trim()).filter(Boolean).join("\n").slice(0,1400); }

function calendarioTexto(){ const nom=id=>{ const r=CAL.find(x=>x.id===id); return r?r.vac+" "+r.dosis.split(" (")[0]:id; };
  return "CALENDARIO DE LA APP (reglas con las que se calcula lo atrasado; edades en meses cumplidos):\n"+CAL.map(r=>"- "+r.vac+" "+r.dosis+": recomendada a los "+r.edad+" m"+(r.max!=null?", hasta "+r.max+" m":"")+(r.maxDias!=null?", hasta "+r.maxDias+" días de vida":"")+(r.tras?"; mínimo "+r.tras.map(([id,d])=>d+" días después de "+nom(id)).join(" y "):"")+(r.minDias?"; edad mínima "+r.minDias+" días":"")+(r.cond?"; solo si "+r.cond:"")+(r.nacidoDesde?"; nacidos desde "+r.nacidoDesde:"")).join("\n"); }
const REGLAS_ATRASO="REGLAS GENERALES DE ESQUEMAS ATRASADOS (Manual 2025): un esquema interrumpido NO se reinicia: se completa con las dosis que faltan respetando los intervalos mínimos entre dosis; no hay intervalo máximo. Se pueden aplicar varias vacunas el mismo día en sitios distintos (las vivas atenuadas inyectables el mismo día o separadas por 28 días). Las dosis aplicadas antes de la edad mínima o con intervalo menor al mínimo no cuentan. Lo que no esté en el calendario o en los fragmentos hay que confirmarlo.";
async function chatEnviar(q){
  q=String(q||"").trim(); if(!q) return; const n=norm(q);
  const loc0=chatLocal(q,n);
  // 1) Persona / visita / cruce / comando: solo local
  if(loc0){ chatAgregar({r:"u",t:q,loc:loc0.loc}); const nodos=loc0.nodos.filter(Boolean);
    chatAgregar({r:"a",t:loc0.loc?"":textoDeNodos(nodos),nodos,loc:loc0.loc,pie:loc0.caso&&casoAnonimo?"Si querés, ahora preguntame algo técnico sobre este caso (por ejemplo «¿qué contraindicaciones tiene la primera dosis que le falta?»): a la IA solo le paso la edad y las vacunas que faltan, sin nombre ni DNI.":""}); chatGuardar(); return; }
  // 2) Duda general: la IA razona con el calendario de la app + fragmentos de la base y la Biblioteca; si no se puede, respondo con lo que encuentro
  const motivo=datosPersonales(q); const c=gemConfig(); const um=chatAgregar({r:"u",t:q,loc:!!motivo});
  const caso=motivo?null:casoDeTexto(q); const rapido=()=>{ const nodos=(caso&&caso.pac?respuestaPaciente(caso.pac).filter(x=>x&&!(x.tagName==="DIV"&&x.className==="toolbar")):caso?[el("div",{class:"hk-txt"},caso.txt.replace("Cálculo del calendario de la app: ",""))]:responder(q)).filter(Boolean); return nodos; };
  let frag0=motivo?[]:await fragmentosPara(q).catch(()=>[]); if(caso&&caso.lista) frag0=frag0.filter(f=>f.tipo==="biblioteca"||/atrasad|puesta al d|reinici|interrump/i.test(f.titulo+" "+f.texto));
  const nodosFrag0=()=>{ if(!frag0.length) return el("div",{class:"note"},"No encontré documentos relacionados."); return el("div",{class:"card",style:"margin-top:6px"},el("div",{class:"small muted"},"Son textos sueltos de las normas y de la Biblioteca que se parecen a tu pregunta; pueden no responderla."),...frag0.slice(0,4).map(f=>el("div",{style:"margin-top:6px"},el("div",{class:"hk-txt"},f.texto),el("div",{class:"small muted"},"📖 "+f.fuente)))); };
  const nodosFrag=()=>{ if(!frag0.length||caso) return null; return el("div",{class:"card",style:"margin-top:6px"},el("b",{},"Esto encontré en los documentos:"),...frag0.slice(0,4).map(f=>el("div",{style:"margin-top:6px"},el("div",{class:"hk-txt"},f.texto),el("div",{class:"small muted"},"📖 "+f.fuente)))); };
  const botonDocs=()=>{ if(!frag0.length) return null; const caja=el("div",{}); const b=el("button",{class:"btn ghost sm",type:"button",style:"margin-top:6px",onclick:()=>{ if(caja.childElementCount){ caja.replaceChildren(); b.textContent="📖 Ver documentos relacionados"; return; } const n=nodosFrag0(); caja.append(n); b.textContent="Ocultar documentos"; }},"📖 Ver documentos relacionados"); return el("div",{},b,caja); };
  const claveFalta=()=>el("div",{class:"note bad"},"⚠ Falta la clave de Gemini: por eso no puedo razonar la respuesta y te muestro lo que encuentro en los documentos y en las reglas. ",el("button",{class:"btn sm",type:"button",onclick:()=>{ cerrarSheet(); setTab("datos"); setTimeout(()=>document.querySelector("#gem-card")?.scrollIntoView(),80); }},"Cargar la clave de Gemini"));
  const local=(aviso,nodosAviso,motor)=>{ const nodos=rapido(); const nf=botonDocs(); const base=caso||!frag0.length?nodos:[]; chatAgregar({r:"a",pie:"⚙ Motor: BOT SIN IA — "+(motor||"sin motivo"),t:textoDeNodos(base)||(frag0[0]?frag0[0].texto:""),nodos:[nodosAviso||(aviso?el("div",{class:"note"},aviso):null),...(caso?[el("div",{class:"note"},"Esto calcula el calendario de la app para el caso ("+caso.edad+"):")]:[]),...base,nf].filter(Boolean),loc:!!motivo}); if(!caso&&!frag0.length&&!motivo){ try{ const L=S.ajustes.sinRespuesta||[]; if(!L.some(x=>x.q===q.slice(0,200))){ S.ajustes.sinRespuesta=[...L,{f:iso(hoy),q:q.slice(0,200)}].slice(-60); save(true); } }catch(e){} } chatGuardar(); };
  if(motivo){ local("No se la mandé a la IA: "+motivo+". Respondo con lo que tengo en el celular.",null,"bloqueo de privacidad ("+motivo+")"); return; }
  if(!c.key){ local("",claveFalta(),"falta la clave de Gemini en este celular"); return; }
  if(navigator.onLine===false){ local("Sin internet: respondo con las reglas y los documentos del celular.",null,"sin internet"); return; }
  const frag=frag0.slice(0,4).map(f=>Object.assign({},f,{texto:String(f.texto||"").slice(0,800)})); const hist=historialParaIA(um); const sinHist=hist;
  const catP=catDePregunta(q)||CAT_CTX; const prompt="PREGUNTA ACTUAL DEL VACUNADOR (puede ser informal o tener errores de tipeo): "+q+"\n\n"+(catP?"El vacunador consulta desde la sección «"+catNombre(catP)+"»: priorizá los fragmentos de documentos de esa sección.\n\n":"")+(caso?caso.txt+"\n\n":"")+calendarioTexto()+"\n\n"+REGLAS_ATRASO+"\n\n"+(frag.length?"FRAGMENTOS DE LOS DOCUMENTOS (base de normativas del vacunatorio y Biblioteca; citá la fuente de lo que uses):\n"+frag.map((f,i)=>"["+(i+1)+"] "+f.titulo+": "+f.texto+" (Fuente: "+f.fuente+")").join("\n"):"No hay fragmentos de los documentos para esta pregunta: usá solo el calendario y las reglas de arriba y decí claramente qué no podés confirmar.")+(casoAnonimo&&!caso?"\n\nCaso anónimo consultado antes en el celular (sin identidad): "+casoAnonimo:"");
  const extra="\n\nSos un asistente que RAZONA para un vacunador. Pensá paso a paso: 1) edad o grupo de la persona; 2) qué corresponde a esa edad según el calendario de arriba; 3) qué recibió (lo que dice la pregunta y el cálculo de la app); 4) qué falta o está atrasado; 5) cómo completar: dosis, intervalos mínimos, qué se puede dar el mismo día, sin reiniciar el esquema; 6) excepciones o precauciones de los fragmentos. FORMATO de la respuesta, en español simple y corto: empezá con «Conclusión:» (1 a 3 líneas con lo que hay que hacer), después «Detalle:» con una lista corta (vacuna, dosis, intervalo) y al final «Fuente:» con los documentos usados (ej.: Manual 2025, Circular N° 7/2026). Si falta un dato clave para decidir (por ejemplo qué vacunas ya recibió, la edad exacta, si está embarazada o inmunosuprimida), hacé UNA repregunta corta y mientras tanto decí lo que sí se puede afirmar. Basate solo en el calendario, las reglas y los fragmentos; si algo no está, escribí «No lo encuentro en los documentos cargados» y sugerí confirmarlo en el Manual 2025 o con el nivel superior. No inventes dosis, edades ni intervalos. Tené en cuenta la charla anterior. Nunca pidas ni uses nombres, DNI ni datos de personas.";
  const am=chatAgregar({r:"a",t:"",pend:true}); chatOcupado=true;
  try{ const op={razonar:true,web:false,preguntaMin:"PREGUNTA DEL VACUNADOR: "+q+(caso?"\n\n"+caso.txt:""),sistemaMin:"Sos Gerónimo, asistente del vacunatorio del Centro de Salud N° 41 (Tres Cerritos, Salta, Argentina). Respondé en español rioplatense, corto y claro, para un vacunador. Basate en el Manual de Vacunación de Salta 2025 y el Calendario Nacional; si te dan un cálculo del calendario de la app, usalo. Formato: «Conclusión:» (1 a 3 líneas), «Detalle:» (lista corta) y «Fuente:». Si no estás seguro, decilo y recomendá confirmar en el manual. No des diagnósticos individuales.",max:(caso?1500:900),sistema:undefined,extra,historial:sinHist,libre:[calendarioTexto(),REGLAS_ATRASO,caso?caso.txt:"",...frag.filter(f=>f.tipo!=="biblioteca").map((f,i)=>"["+(frag.indexOf(f)+1)+"] "+f.titulo+": "+f.texto+" (Fuente: "+f.fuente+")")],progreso:tx=>{ am.t=tx.replace(/\*\*/g,"").replace(/^\s*\*\s/gm,"• "); chatActualizar(am); }};
    op.revisar=[q,...sinHist.map(h=>h.t)]; const a=await preguntarIA(prompt,op); am.pend=false; am.t=a.replace(/\*\*/g,"").replace(/^\s*\*\s/gm,"• ").trim();
    const fuentes=[...new Set(frag.map(f=>f.fuente.replace(/, pág\. \d+/,"")))].slice(0,4);
    am.pie="⚙ Motor: Gemini «"+(op.usado||"?")+"» · 🧠 razonó con el calendario de la app"+(frag.length?" y "+frag.length+" fragmentos":"")+(op.aviso?" · "+op.aviso:"")+(fuentes.length?" · 📖 "+fuentes.join(" · "):"")+" · Lo médico lo confirma un profesional."; am.contrastar={q:q};
    if(caso&&caso.pac) am.nodos=[el("div",{class:"hk-txt"},am.t),el("details",{},el("summary",{class:"small",style:"cursor:pointer;padding:6px 0"},"Ver el cálculo del calendario"),...respuestaPaciente(caso.pac).filter(x=>x&&!(x.tagName==="DIV"&&x.className==="toolbar")).filter(Boolean))];
  }catch(e){ am.pend=false; am.pie="⚙ BOT LOCAL (sin IA) — "+(e&&e.local?"Gemini no disponible ("+e.tipo+")":"falló Gemini"+(e&&e.tecnico?" ("+e.tecnico+")":"")); const nodos=rapido(); am.nodos=[el("div",{class:e&&e.local?"note":"note bad",style:"white-space:pre-wrap"},(e&&e.local?"":"⚠ ")+((e&&e.message)||"No pude consultar a la IA.")),...(caso?[el("div",{class:"note"},"Esto calcula el calendario de la app para el caso ("+caso.edad+"):"),...nodos]:[botonDocs()])].filter(Boolean); am.t=textoDeNodos(am.nodos); }
  chatOcupado=false; gemEstadoPintar(); chatActualizar(am); chatGuardar(); }
function abrirAsistente(pre,cat){ CAT_CTX=cat||categoriaActual();
  const c=el("div",{style:"display:flex;flex-direction:column;gap:10px"});
  const q=el("input",{type:"text",id:"as-q",placeholder:"Escribí tu pregunta…",style:"min-height:48px;flex:1",enterkeyhint:"send",autocomplete:"off"});
  const msgs=el("div",{class:"hk-msgs",id:"as-res"}); chatVista=msgs;
  const enviar=t=>{ const v=String(t==null?q.value:t).trim(); if(!v) return; if(chatOcupado){ toast("Esperá que termine la respuesta (o tocá Parar)"); return; } q.value=""; chatEnviar(v); };
  const form=el("form",{class:"hk-form"},q,el("button",{class:"btn",type:"submit"},"Enviar"));
  form.addEventListener("submit",e=>{ e.preventDefault(); enviar(); });
  const rap=(t,txt)=>el("button",{class:"btn ghost sm",type:"button",style:"min-height:44px",onclick:()=>enviar(txt)},t);
  const caso=()=>casoAnonimo?el("div",{class:"small muted"},"🧩 Caso anónimo listo para la IA: "+casoAnonimo+" ",el("button",{class:"btn ghost sm",type:"button",onclick:()=>{ casoAnonimo=""; toast("Caso borrado"); }},"Quitar")):null;
  c.append(el("div",{class:"small gem-estado",style:"font-weight:700"},gemEstado().t),el("p",{class:"small muted",style:"margin:0"},"Soy Gerónimo. Charlá conmigo como en un chat: preguntame lo que quieras y repreguntá. Para dudas de vacunas uso la IA (Gemini) con el manual y las circulares; si preguntás por un paciente o una visita lo resuelvo solo en este celular, sin mandar nada a internet."),
    el("div",{class:"toolbar"},rap("📋 Resumen del día","resumen del día"),rap("📉 Qué falta en stock","qué falta en stock"),rap("📝 Pendientes de hoy","pendientes de hoy"),el("button",{class:"btn ghost sm",type:"button",style:"min-height:44px",onclick:abrirReglasHark},"⚙ Reglas / Memoria")),
    el("details",{},el("summary",{class:"small",style:"cursor:pointer;padding:6px 0"},"Más herramientas y preguntas frecuentes"),el("div",{style:"display:flex;flex-direction:column;gap:8px;margin-top:6px"},
      el("div",{class:"chips"},PREG_FREC.map(t=>el("button",{class:"chip",type:"button",style:"cursor:pointer;border:0;background:var(--accent-soft);color:var(--accent);padding:6px 10px;white-space:normal;text-align:left",onclick:()=>{ if(t.includes("(escribí")){ q.value="¿Qué le falta a "; q.focus(); return; } enviar(t); }},t))),
      el("button",{class:"btn ghost",type:"button",onclick:calculadoraEsquema},"🧮 Calculadora de esquema (qué está atrasado)"),el("button",{class:"btn ghost",type:"button",style:"min-height:48px",onclick:abrirNormas},"📚 Normativas y circulares ("+NORMAS.length+")"),el("button",{class:"btn ghost",type:"button",style:"min-height:48px",onclick:abrirGemini},"✨ Consulta con IA (Gemini)"),el("button",{class:"btn ghost",type:"button",onclick:()=>abrirGuia()},"📖 Ver la Guía de vacunas completa"),
      (S.ajustes.sinRespuesta||[]).length?el("button",{class:"btn ghost sm",type:"button",onclick:async()=>{ const t=S.ajustes.sinRespuesta.map(x=>x.f+" · "+x.q).join("\n"); try{ await navigator.clipboard.writeText(t); toast("Copiado. Pegalo en el chat para que lo aprenda"); }catch(e){ guardarArchivo("preguntas_sin_respuesta.txt",t,"text/plain"); } }},"Copiar las "+S.ajustes.sinRespuesta.length+" preguntas que no supe responder"):null,
      el("button",{class:"btn ghost sm",type:"button",onclick:()=>{ if(chatOcupado){ toast("Esperá que termine la respuesta"); return; } chatBorrar(); chatPintar(); toast("Charla borrada"); }},"🗑 Borrar la charla"))),
    el("div",{class:"toolbar",style:"justify-content:flex-end"},(()=>{ const b=el("button",{class:"btn ghost sm",type:"button",style:"min-height:44px"},"🗑 Nueva conversación"); let t=null; b.onclick=()=>{ if(chatOcupado){ toast("Esperá que termine la respuesta (o tocá Parar)"); return; } if(!b.dataset.s){ b.dataset.s="1"; b.textContent="Tocá de nuevo para borrar todo"; t=setTimeout(()=>{ delete b.dataset.s; b.textContent="🗑 Nueva conversación"; },3500); return; } clearTimeout(t); chatBorrar(); chatHistory.push({id:uid(),r:"a",t:"",nodos:resumenDiaNodos().filter(Boolean),loc:true}); chatPintar(); delete b.dataset.s; b.textContent="🗑 Nueva conversación"; toast("Conversación nueva: se borró lo anterior"); }; return b; })()),
    CAT_CTX?el("div",{class:"small muted",id:"cat-chip"},"📎 Priorizo los documentos de «"+catNombre(CAT_CTX)+"». Escribí «dentro de stock…» para usar solo esa sección. ",el("button",{class:"btn ghost sm",type:"button",onclick:()=>{ CAT_CTX=""; $("#cat-chip")?.remove(); }},"Quitar")):null,
    msgs,...(casoAnonimo?[caso()]:[]),form);
  [...c.childNodes].forEach(n=>{ if(n.nodeType===3&&n.textContent==="null") n.remove(); });
  if(!chatHistory.length){ const nd=resumenDiaNodos().filter(Boolean); chatHistory.push({id:uid(),r:"a",t:"",nodos:nd,loc:true}); }
  abrirSheet("🪶 Gerónimo · asistente del vacunatorio",c); chatPintar();
  if(pre) enviar(pre); else setTimeout(()=>{ q.focus(); },100);
}

function verGuiaRapida(g){ const x=guiaDe(g); if(!x){ toast("No hay ficha para esa vacuna"); return; }
  const fondo=el("div",{class:"hoja-fondo"}); const cerrar=()=>fondo.remove();
  fondo.append(el("div",{class:"hoja",style:"max-height:85vh;overflow:auto"},fichaGuia(x),el("button",{class:"btn",type:"button",onclick:cerrar},"Cerrar")));
  fondo.addEventListener("click",e=>{ if(e.target===fondo) cerrar(); }); document.body.append(fondo); }
function faltaPrevia(p,rule){ if(rule.tipo||rule.cond) return null; const idx=CAL.indexOf(rule); const ap=p.aplicadas||{};
  const prev=CAL.slice(0,idx).filter(r=>r.vac===rule.vac&&!r.tipo&&!r.cond&&!r.zona&&!ap[r.id]&&!(r.cubiertoPor&&r.cubiertoPor.some(k=>ap[k]))&&["atrasada","pendiente"].includes(estadoDosis(p,r).e));
  return prev.length?prev.map(r=>r.dosis).join(", "):null; }
function ultimoRegistro(p,id){ const h=(p.historial||[]).filter(x=>x.dosis===id).sort((a,b)=>a.fecha<b.fecha?1:-1); return h[0]||null; }
function recalcular(p,id){ const h=(p.historial||[]).filter(x=>x.dosis===id).sort((a,b)=>a.fecha<b.fecha?1:-1); p.aplicadas=p.aplicadas||{}; if(h[0]) p.aplicadas[id]=h[0].fecha; else delete p.aplicadas[id]; }
function registrarAplicacion(p,rule){
  p.historial=p.historial||[];
  const editando = !rule.tipo && (p.aplicadas||{})[rule.id];
  let r = editando ? ultimoRegistro(p,rule.id) : null;
  if(editando && !r){ r={rid:uid(),dosis:rule.id,fecha:p.aplicadas[rule.id],lote:"",vacunador:"",lugar:"",obs:"",esavi:false}; p.historial.push(r); }
  const v=r||{fecha:iso(hoy),lote:"",vacunador:quienAplicaDef(),lugar:S.ajustes.lugar||"Vacunatorio",establecimiento:S.ajustes.establecimiento||estDefault(),condicion:condSugerida(p,rule),obs:"",esavi:false};
  const previa=faltaPrevia(p,rule);
  const act=lotesActivos(rule.vac,v.fecha);
  const lotes=[...new Set([...act.map(x=>x.l.lote),...S.pacientes.flatMap(x=>(x.historial||[])).filter(h=>{const rr=regla(h.dosis); return rr&&rr.vac===rule.vac&&h.lote;}).map(h=>h.lote)])];
  if(!r && !v.lote && act.length) v.lote=act[0].l.lote;
  const form=el("form",{class:"form card"},
    el("div",{class:"full"},el("b",{},rule.vac)," · "+rule.dosis,el("div",{class:"small muted"},nombreCompleto(p)+(docTxt(p)?" · "+docTxt(p):""))),
    previa? el("div",{class:"full note",style:"background:var(--warn-soft);color:var(--warn)"},"Atención: no figura aplicada la dosis anterior ("+previa+"). Revisá el carnet antes de registrar."):null,
    el("div",{class:"full note",id:"a-temprano",hidden:true,style:"background:var(--bad-soft);color:var(--bad)"}),
    el("label",{},"Fecha de aplicación",el("input",{type:"date",id:"a-fecha",required:true,max:iso(hoy),value:v.fecha,oninput:e=>{form.querySelector("#a-edad").textContent="Edad a esa fecha: "+edadTexto(edadMeses(p.nac,parseISO(e.target.value)||hoy));}}),el("span",{id:"a-edad",class:"small"},"Edad a esa fecha: "+edadTexto(edadMeses(p.nac,parseISO(v.fecha)||hoy)))),
    el("label",{},"Condición / motivo",selCondicion("a-condicion",v.condicion||condSugerida(p,rule),p)),
    el("label",{class:"full"},"Establecimiento",el("input",{id:"a-establecimiento",value:v.establecimiento||S.ajustes.establecimiento||estDefault()})),
    el("label",{},"Lote",el("input",{id:"a-lote",value:v.lote,list:"lotes-list",autocapitalize:"characters"})),
    el("datalist",{id:"lotes-list"},lotes.map(l=>el("option",{value:l}))),
    act.length? el("div",{class:"full small muted"},"En stock: "+act.map(x=>x.l.lote+" ("+x.e.st+" dosis, vence "+fmt(x.l.vence)+")").join(" · ")) : ((S.lotes||[]).length? el("div",{class:"full small",style:"color:var(--warn)"},"No hay lotes de "+rule.vac+" con stock cargado."):null),
    el("label",{},"Vacunador/a",el("input",{id:"a-vacunador",value:v.vacunador})),
    el("label",{},"Lugar",el("select",{id:"a-lugar"},LUGARES.map(l=>el("option",{value:l,selected:v.lugar===l},l)))),
    el("label",{class:"full"},"Observaciones",el("textarea",{id:"a-obs",rows:2},v.obs||"")),
    el("label",{class:"check full"},el("input",{type:"checkbox",id:"a-esavi",checked:!!v.esavi}),"Hubo un efecto adverso (ESAVI). Recordá notificarlo por la vía oficial."),
    el("div",{class:"full toolbar"},
      el("button",{class:"btn",type:"submit"},"Guardar"),
      editando? el("button",{class:"btn danger",type:"button",onclick:()=>{ if(!soloAdmin("quitar vacunas ya registradas")) return; p.historial=p.historial.filter(x=>x!==r); recalcular(p,rule.id); save(); toast("Registro quitado"); abrirPaciente(p.id); }},"Quitar esta vacuna") : null));
  form.addEventListener("submit",e=>{
    e.preventDefault();
    const g=k=>form.querySelector("#a-"+k);
    const nuevo={rid:r?r.rid:uid(),dosis:rule.id,fecha:g("fecha").value,lote:g("lote").value.trim().toUpperCase(),vacunador:g("vacunador").value.trim(),lugar:g("lugar").value,establecimiento:g("establecimiento").value.trim(),condicion:g("condicion").value,obs:g("obs").value.trim(),esavi:g("esavi").checked};
    if(!nuevo.fecha){ toast("Poné la fecha"); return; }
    const temprano=avisoTemprano(p,rule,nuevo.fecha);
    if(temprano&&!form.dataset.okTemprano){ form.dataset.okTemprano="1"; const box=form.querySelector("#a-temprano"); if(box){ box.hidden=false; box.textContent=temprano+" Revisalo. Si es correcto, tocá Guardar otra vez."; } toast("Atención: revisá el aviso en rojo"); return; }
    const lt=(S.lotes||[]).find(l=>l.vacuna===rule.vac&&l.lote===nuevo.lote);
    if(lt&&lt.vence&&lt.vence<nuevo.fecha&&!form.dataset.okVencido){ form.dataset.okVencido="1"; toast("Atención: ese lote estaba VENCIDO en esa fecha. Tocá Guardar otra vez para confirmar."); return; }
    if(r) Object.assign(r,nuevo); else p.historial.push(nuevo);
    recalcular(p,rule.id);
    S.ajustes.vacunador=nuevo.vacunador; S.ajustes.lugar=nuevo.lugar; S.ajustes.establecimiento=nuevo.establecimiento;
    save(); toast("Vacuna registrada"); abrirPaciente(p.id);
  });
  if(!editando) form.prepend(botonCarga({paciente:p.id,alTerminar:()=>abrirPaciente(p.id)},"📥 Cargar vacunas de este paciente desde foto o archivo"));
  abrirOverlay(editando?"Editar aplicación":"Registrar aplicación",form);
}
let FECHA_REG=null;
function cardRegistroDia(v){
  FECHA_REG=FECHA_REG||iso(hoy);
  const filas=[];
  S.pacientes.forEach(p=>(p.historial||[]).forEach(h=>{ if(h.fecha===FECHA_REG){ const r=regla(h.dosis); filas.push({p,h,r}); } }));
  filas.sort((a,b)=>nombreCompleto(a.p).localeCompare(nombreCompleto(b.p)));
  const porVac={}; filas.forEach(f=>{ const k=f.r?f.r.vac:f.h.dosis; porVac[k]=(porVac[k]||0)+1; });
  const card=el("div",{class:"card",id:"reg-dia"},el("h3",{},"Registro del día"),
    el("label",{class:"small muted",style:"display:flex;flex-direction:column;gap:4px"},"Día",el("input",{type:"date",id:"reg-fecha",value:FECHA_REG,max:iso(hoy),onchange:e=>{FECHA_REG=e.target.value||iso(hoy);render();}})),
    el("div",{class:"chips"},el("span",{class:"chip ex"},filas.length+" dosis aplicadas"),Object.entries(porVac).map(([k,n])=>el("span",{class:"chip"},k+": "+n))));
  if(filas.length){
    card.append(el("div",{class:"tbl-wrap"},el("table",{},el("tr",{},["Paciente","DNI","Vacuna","Dosis","Lote","Vacunador/a","Lugar"].map(h=>el("th",{},h))),
      filas.map(f=>el("tr",{},[nombreCompleto(f.p),f.p.dni,f.r?f.r.vac:f.h.dosis,f.r?f.r.dosis:"",f.h.lote,f.h.vacunador,f.h.lugar].map(x=>el("td",{},x||"—")))))));
    card.append(el("div",{class:"toolbar"},el("button",{class:"btn ghost sm",onclick:()=>exportarFilas(filas.map(f=>({Fecha:fmt(f.h.fecha),Apellido:f.p.apellido,Nombre:f.p.nombre,DNI:f.p.dni,"Fecha nac.":fmt(f.p.nac),Vacuna:f.r?f.r.vac:f.h.dosis,Dosis:f.r?f.r.dosis:"","Edad a la aplicación":edadTexto(edadMeses(f.p.nac,parseISO(f.h.fecha))),"Condición":f.h.condicion||"",Lote:f.h.lote,"Vacunador/a":f.h.vacunador,Establecimiento:f.h.establecimiento||"",Lugar:f.h.lugar,ESAVI:f.h.esavi?"Sí":"",Observaciones:f.h.obs})),"Excel_registro_"+FECHA_REG)},"Descargar en Excel")));
  } else card.append(el("p",{class:"small muted"},"No hay vacunas registradas ese día. Se registran desde la ficha de cada paciente, con el botón Registrar."));
  v.append(card);
}

