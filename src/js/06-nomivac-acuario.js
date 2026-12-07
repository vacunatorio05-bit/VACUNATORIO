/* ===================== CARGA GUIADA EN NOMIVAC (SISA) Y ACUARIO =====================
   Muestra, en el MISMO ORDEN que piden los formularios, cada dato con su botón «Copiar». No usa claves ni toca esos sistemas: vos entrás con tu usuario y pegás. */
function copiarTexto(t){ return (navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t):Promise.reject()).then(()=>true).catch(()=>{ try{ const a=document.createElement("textarea"); a.value=t; a.style.cssText="position:fixed;opacity:0"; document.body.appendChild(a); a.select(); const ok=document.execCommand("copy"); a.remove(); return ok; }catch(e){ return false; } }); }
const fechaGuion=f=>fmt(f).replace(/\//g,"-");
function filaCopiar(etq,valor,nota){ const v=valor==null?"":String(valor); return el("div",{class:"row",style:"cursor:default;align-items:center;gap:8px;padding:8px 4px"},
  el("div",{class:"main",style:"min-width:0"},el("div",{class:"small muted"},etq),el("div",{style:"font-weight:700;word-break:break-word"},v||"—"),nota?el("div",{class:"small muted"},nota):null),
  v?el("button",{class:"btn ghost sm",type:"button",style:"min-height:44px;min-width:84px",onclick:async e=>{ const b=e.currentTarget; const ok=await copiarTexto(v); b.textContent=ok?"✓ Copiado":"Copiá a mano"; setTimeout(()=>{ b.textContent="Copiar"; },1500); }},"Copiar"):null); }
function guiaCarga(p,fecha,sistema){ sistema=sistema||"sisa";
  const grupo=(p.historial||[]).filter(h=>h.fecha===fecha&&!(h.obs||"").startsWith("Importado"));
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  const pend=sistema==="sisa"?grupo.filter(h=>!h.pasado):grupo.filter(h=>!h.pasadoAcu);
  c.append(el("div",{class:"card"},el("b",{},nombreCompleto(p)),el("div",{class:"small muted"},"Aplicación del "+fmt(fecha)+" · "+grupo.length+(grupo.length===1?" vacuna":" vacunas"))));
  c.append(el("div",{class:"toolbar"},el("button",{class:"btn "+(sistema==="sisa"?"":"ghost")+" sm",onclick:()=>guiaCarga(p,fecha,"sisa")},"1 · NomiVac (SISA)"),el("button",{class:"btn "+(sistema==="acu"?"":"ghost")+" sm",onclick:()=>guiaCarga(p,fecha,"acu")},"2 · Acuario")));
  const est=h=>h.establecimiento||S.ajustes.establecimiento||"CENTRO DE SALUD Nº 41 - BARRIO TRES CERRITOS";
  if(sistema==="sisa"){
    c.append(el("div",{class:"note"},el("b",{},"Pasos en NomiVac: "),"① entrá a SISA con tu usuario (botón de abajo) → Registros → Registro Federal de Vacunación Nominalizado → «+ Agregar». ② Pegá el DNI en «Número de documento» y «Buscar». ③ Tocá la flecha verde del ciudadano → pestaña «Aplicación de vacuna». ④ Completá cada campo con lo de abajo, en este orden."));
    c.append(el("a",{class:"btn ghost",href:ENLACES_FIJOS[0][1],target:"_blank",rel:"noopener"},"Abrir SISA / NomiVac ↗"));
    c.append(el("button",{class:"btn ghost sm",onclick:()=>guiaPacienteSisa(p)},"👤 Datos del paciente para crear o corregir su ficha"));
    c.append(el("div",{class:"card"},el("b",{},"Paso ②: buscar al ciudadano"),filaCopiar("Número de documento",p.dni||""),filaCopiar("Apellido y nombre (para controlar)",[(p.apellido||"").toUpperCase(),(p.nombre||"").toUpperCase()].filter(Boolean).join(" ")),filaCopiar("Fecha de nacimiento (para controlar)",p.nac?fechaGuion(p.nac):"")));
    grupo.forEach((h,i)=>{ const r=regla(h.dosis)||{id:h.dosis,vac:h.dosis,dosis:""}; const lt=(S.lotes||[]).find(l=>l.lote===h.lote&&l.vacuna===vacDe(h.dosis));
      c.append(el("div",{class:"card"},el("div",{class:"toolbar",style:"justify-content:space-between"},el("b",{},"Paso ④ · Vacuna "+(i+1)+" de "+grupo.length+": "+nombreSisa(r,p,h.fecha)),el("span",{class:"chip "+(h.pasado?"ok":"warn")},h.pasado?"Ya cargada":"Falta")),
        filaCopiar("Establecimiento",est(h)),filaCopiar("Vacunador",h.vacunador||S.ajustes.vacunador||"","Si no figura, elegí el tuyo en la lista"),filaCopiar("Fecha de aplicación (DD-MM-AAAA)",fechaGuion(h.fecha)),
        filaCopiar("Vacunas u otros biológicos",nombreSisa(r,p,h.fecha)),filaCopiar("Condición o motivo",grupoCond(h.condicion)||"Calendario regular","Sugerido: si el desplegable no lo tiene, elegí el más parecido"),filaCopiar("Esquema",condNueva(h.condicion)||"Regular"),filaCopiar("Dosis",dosisSisa(r)),
        filaCopiar("Lote",h.lote||""),filaCopiar("Fecha de vencimiento (DD-MM-AAAA)",lt&&lt.vence?fechaGuion(lt.vence):"","Sale del stock cargado en la app; si no está, mirá el frasco"),
        el("p",{class:"small muted"},"Categoría de la aplicación y Laboratorio: los elegís vos en la pantalla."),
        h.pasado?null:el("button",{class:"btn sm",onclick:()=>{ h.pasado=iso(hoy); save(); guiaCarga(p,fecha,"sisa"); toast("Marcada como cargada en SISA"); }},"✓ Ya la cargué en SISA"))); }); }
  else {
    c.append(el("div",{class:"note"},el("b",{},"Pasos en Acuario: "),"① entrá a Acuario con tu usuario (botón de abajo) y abrí al paciente por DNI. ② Tildá «Inmunizaciones»: se abren hasta 4 renglones de vacuna. ③ Completá cada renglón con lo de abajo."));
    c.append(el("a",{class:"btn ghost",href:ENLACES_FIJOS[1][1],target:"_blank",rel:"noopener"},"Abrir Acuario ↗"));
    c.append(el("div",{class:"card"},el("b",{},"Paciente"),filaCopiar("Documento",p.dni||""),filaCopiar("Apellido y nombre (para controlar)",[(p.apellido||"").toUpperCase(),(p.nombre||"").toUpperCase()].filter(Boolean).join(" ")),filaCopiar("Fecha de nacimiento (para controlar)",p.nac?fmt(p.nac):"")));
    grupo.forEach((h,i)=>{ const f=filaAcuario(p,h);
      c.append(el("div",{class:"card"},el("div",{class:"toolbar",style:"justify-content:space-between"},el("b",{},"Renglón "+(i+1)+" de "+grupo.length+": "+(f.Sigla||f.Vacuna)),el("span",{class:"chip "+(h.pasadoAcu?"ok":"warn")},h.pasadoAcu?"Ya cargada":"Falta")),
        filaCopiar("Vacuna (como figura en la lista «seleccione la vacuna»)",f.Sigla?f.Sigla+" ("+f.Vacuna+")":f.Vacuna),filaCopiar("Tipo de dosis",f.Dosis),filaCopiar("Lote",f.Lote),filaCopiar("Motivo",f.Motivo),filaCopiar("Oportuna",f.Oportuna==="sí"?"Tildar «oportuna»":"No tildar «oportuna»"),
        h.pasadoAcu?null:el("button",{class:"btn sm",onclick:()=>{ h.pasadoAcu=iso(hoy); save(); guiaCarga(p,fecha,"acu"); toast("Marcada como cargada en Acuario"); }},"✓ Ya la cargué en Acuario"))); });
    if(grupo.length>4) c.append(el("div",{class:"note"},"Acuario tiene 4 renglones por vez: cargá los primeros 4, guardá y volvé a entrar para el resto."));
  }
  c.append(el("div",{class:"toolbar"},pend.length>1?el("button",{class:"btn",onclick:()=>{ pend.forEach(h=>{ if(sistema==="sisa") h.pasado=iso(hoy); else h.pasadoAcu=iso(hoy); }); save(); guiaCarga(p,fecha,sistema); toast("Todas marcadas"); }},"✓ Ya cargué todas en "+(sistema==="sisa"?"SISA":"Acuario")):null,el("button",{class:"btn ghost",onclick:abrirParaPasar},"Volver a pendientes")));
  c.append(el("p",{class:"small muted"},"Lo que cargás en la app también hay que cargarlo en NomiVac (es el registro legal). Esta pantalla solo te muestra los datos para copiar: no entra a SISA ni a Acuario por vos."));
  abrirOverlay("Cargar en "+(sistema==="sisa"?"NomiVac":"Acuario"),c);
}
/* ===== Visita domiciliaria en Acuario y datos del paciente para NomiVac (datos para copiar, en el orden de cada pantalla) ===== */
function guiaVisitaAcuario(v){
  const t=tipoInfo(v.tipo), r=resInfo(v.resultado);
  const sug=v.tipo==="riesgo"?"Visita Flia. Riesgo":(v.tipo==="vacunacion"?"Cobertura Ext.":"Busqueda Activa");
  const txt=["Visita del "+fmt(v.fecha)+(v.hora?" "+v.hora:""),"Resultado: "+r[1],v.direccion?"Domicilio: "+v.direccion:"",v.personas?"Personas: "+v.personas:"",v.vacunas?"Vacunas: "+v.vacunas:"",v.detalle&&v.tipo!=="vacunacion"?"Tipo: "+t[3]:"",v.obs?"Obs.: "+v.obs:""].filter(Boolean).join(". ");
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  c.append(el("div",{class:"note"},el("b",{},"Pasos en Acuario: "),"① entrá a Acuario con tu usuario (botón de abajo) y abrí al paciente por DNI. ② Tildá «Visita Domiciliaria». ③ Elegí una opción (Visita Flia. Riesgo, Búsqueda Activa o Cobertura Ext.). ④ Pegá el texto en «Datos Comunidad Médica» y guardá."));
  c.append(el("a",{class:"btn ghost",href:ENLACES_FIJOS[1][1],target:"_blank",rel:"noopener"},"Abrir Acuario ↗"));
  c.append(el("div",{class:"card"},el("div",{class:"toolbar",style:"justify-content:space-between"},el("b",{},"Visita del "+fmt(v.fecha)),el("span",{class:"chip "+(v.pasadoAcu?"ok":"warn")},v.pasadoAcu?"Ya cargada":"Falta")),
    filaCopiar("Documento de la persona",v.dni||"","Si la visita es a una familia, usá el DNI de quien figure en Acuario"),
    filaCopiar("Opción a elegir",sug,"Sugerida según el tipo de visita: elegí la que corresponda"),
    filaCopiar("Datos Comunidad Médica (texto)",txt),
    v.pasadoAcu?null:el("button",{class:"btn sm",onclick:()=>{ v.pasadoAcu=iso(hoy); save(); guiaVisitaAcuario(v); toast("Marcada como cargada en Acuario"); }},"✓ Ya la cargué en Acuario")));
  c.append(el("p",{class:"small muted"},"Esta pantalla solo te muestra los datos para copiar: no entra a Acuario por vos."));
  abrirOverlay("Visita para Acuario",c); }
function guiaPacienteSisa(p){
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  c.append(el("div",{class:"note"},el("b",{},"Si el DNI no aparece en NomiVac: "),"en «Alta de prestación» buscá por «Número de documento». Si no lo encuentra, tocá «Crear nueva ficha de ciudadano». Si lo encuentra pero hay datos para corregir, entrá a la ficha (flecha verde) y modificá. Copiá los datos de acá, en este orden."));
  c.append(el("a",{class:"btn ghost",href:ENLACES_FIJOS[0][1],target:"_blank",rel:"noopener"},"Abrir SISA / NomiVac ↗"));
  c.append(el("div",{class:"card"},el("b",{},"Datos personales"),
    filaCopiar("Nombre",(p.nombre||"").toUpperCase()),filaCopiar("Apellido",(p.apellido||"").toUpperCase()),filaCopiar("Documento (número)",p.dni||"","Tipo: "+(p.tipodoc||"DNI")),
    filaCopiar("Sexo legal",p.sexo||"","M, F o X"),filaCopiar("Fecha de nacimiento (DD-MM-AAAA)",p.nac?fechaGuion(p.nac):"")));
  c.append(el("div",{class:"card"},el("b",{},"Información de contacto personal"),filaCopiar("Teléfono celular",p.telefono||"","Con código de área, sin el 15")));
  c.append(el("div",{class:"card"},el("b",{},"Domicilio"),filaCopiar("Domicilio",[p.domicilio,p.barrio&&!String(p.domicilio||"").toLowerCase().includes(String(p.barrio).toLowerCase())?"B° "+p.barrio:""].filter(Boolean).join(" · "),"Provincia: Salta · Localidad: la que corresponda")));
  c.append(el("p",{class:"small muted"},"Solo van los datos más importantes. Esta pantalla no entra a SISA por vos."));
  abrirOverlay("Datos del paciente para NomiVac",c); }
function nombreSisa(rule,p,fecha){ const x=GR_DE[rule.id]; if(!x) return rule.vac;
  if(x.g[0]==="Antigripal"){ const m=p&&p.nac?edadMeses(p.nac,parseISO(fecha||iso(hoy))):null; if(m!=null&&m<36) return "Antigripal Trivalente Pediátrica"; if(m!=null&&m>=780) return "Antigripal Adyuvantada"; return "Antigripal Trivalente Adultos"; }
  return x.g[0]; }
const dosisSisa=rule=>(GR_DE[rule.id]||{}).d||rule.dosis;
function dosisAcuario(rule,p,fecha){ const d=dosisSisa(rule); const n=(/^(\d)/.exec(d)||[])[1];
  if(n) return n+["","ra","da","ra","ta","ta"][+n]+" Dosis"; if(/Refuerzo/.test(d)) return "Refuerzo";
  const prev=((p&&p.historial)||[]).some(h=>h.fecha<fecha&&mismaVacuna(h.dosis,rule.id)); return prev?"Refuerzo":"1ra Dosis"; }
const ESQUEMAS=[["Calendario regular",["Regular","Regular Lactantes","Regular Adolescentes","Calendario Nacional","Adultos","65 años o más","Mayores de 65 Años"]],
  ["Calendario atrasado",["Atrasado","Atrasado Lactantes","Atrasado Adolescente"]],
  ["Factor de riesgo",["Otros Factores de Riesgo","Respiratorio","Diabético","Cardiológico","Obesidad Mórbida","Inmunocomprometido","Inmunodeficiencia","Conviviente Inmunocomprometido","Mayores de 5 años con Factores de Riesgo","Personas con factores de riesgo","Déficit de complemento mayor de 5 años"]],
  ["Embarazo y puerperio",["Embarazo","Puerperio"]],
  ["Personal",["Personal de Salud","Personal Esencial"]],
  ["Otros",["Esquema de Excepción","Prescripción Medica","Campaña"]]];
const CONDICIONES=ESQUEMAS.flatMap(x=>x[1]);
const COND_VIEJA={"Calendario nacional":"Regular","Embarazo / puerperio":"Embarazo","Factor de riesgo":"Otros Factores de Riesgo","Mayor de 65 años":"Mayores de 65 Años","Personal de salud":"Personal de Salud","Personal estratégico":"Personal Esencial","Sin factor de riesgo":"Regular","Viajero":"Prescripción Medica","Otra":"Esquema de Excepción"};
function condNueva(c){ c=String(c||"").trim(); if(!c) return ""; if(COND_VIEJA[c]) return COND_VIEJA[c]; const n=norm(c); return CONDICIONES.find(x=>norm(x)===n)||c; }
function grupoCond(c){ c=condNueva(c); const g=ESQUEMAS.find(x=>x[1].includes(c)); return g?g[0]:""; }
function motivoAcuario(c){ c=condNueva(c); if(!c) return "sin especificar"; if(c==="Embarazo") return "Embarazo"; if(c==="Puerperio") return "Puerperio"; if(c==="Personal de Salud") return "Personal de salud"; if(c==="Campaña") return "Campaña";
  if(grupoCond(c)==="Factor de riesgo"||c==="Personal Esencial"||c==="Prescripción Medica") return "Población de Riesgo"; return "Calendario Nacional"; }
const DESDE_ACUARIO={"calendario nacional":"Regular","poblacion de riesgo":"Otros Factores de Riesgo","embarazo":"Embarazo","puerperio":"Puerperio","personal de salud":"Personal de Salud","campana":"Campaña"};
// Condición en cascada: 1) tipo (Calendario / Factor de riesgo / Embarazada / Puérpera / Personal / Otros) 2) detalle. Nada tildado.
const COND_TIPOS=[["calendario","Calendario"],["riesgo","Factor de riesgo"],["embarazada","Embarazada"],["puerpera","Puérpera"],["personal","Personal"],["otros","Otros"]];
const COND_CAL_ESP=["Calendario Nacional","Adultos","65 años o más","Mayores de 65 Años"];
const FACTORES=(ESQUEMAS.find(x=>x[0]==="Factor de riesgo")||[,[]])[1];
function tipoDeCond(v){ v=condNueva(v); if(/^(Regular|Atrasado)/.test(v)||COND_CAL_ESP.includes(v)) return "calendario"; if(FACTORES.includes(v)) return "riesgo"; if(v==="Embarazo") return "embarazada"; if(v==="Puerperio") return "puerpera"; if(/^Personal/.test(v)) return "personal"; if(["Esquema de Excepción","Prescripción Medica","Campaña"].includes(v)) return "otros"; return "calendario"; }
function esquemaCalendario(p,que){ const m=p&&p.nac?edadMeses(p.nac):null; const lact=m!=null&&m<24, adol=m!=null&&m>=120&&m<228;
  if(que==="Atrasado") return lact?"Atrasado Lactantes":adol?"Atrasado Adolescente":"Atrasado"; return lact?"Regular Lactantes":adol?"Regular Adolescentes":"Regular"; }
function ayudaCond(p,tipo,que){ if(!p) return ""; const nm=r=>(GR_DE[r.id]?GR_DE[r.id].g[0]:r.vac)+" ("+dosisSisa(r)+")";
  try{ if(tipo==="calendario"){ const r=resumen(p); if(que==="Atrasado"){ const l=r.atrasada||[]; return l.length?"Atrasadas: "+l.map(nm).join(", ")+".":"No tiene vacunas atrasadas."; } const l=r.pendiente||[]; return l.length?"Le tocan por edad: "+l.map(nm).join(", ")+".":"Por edad no tiene ninguna pendiente."; }
    if(tipo==="riesgo"){ const l=CAL.filter(r=>/riesgo|inmuno/.test(r.cond||"")); return "Con factor de riesgo corresponden: "+[...new Set(l.map(nm))].slice(0,10).join(", ")+"."; }
    if(tipo==="embarazada") return "Embarazo: antigripal (cualquier trimestre), dTpa (desde la semana 20), VSR (semana 32 a 36), hepatitis B.";
    if(tipo==="puerpera") return "Puerperio: antigripal hasta 10 días después del parto (si no la recibió embarazada) y una dosis de triple viral o doble viral antes del alta, si no tiene 2 dosis contra sarampión y rubéola.";
    if(tipo==="personal") return "Personal de salud: hepatitis B (3 dosis), triple viral o doble viral (2 dosis contra sarampión y rubéola), antigripal anual, dTpa."; }catch(e){}
  return ""; }
function selCondicion(id,valor,paciente){ valor=condNueva(valor); let raw=null;
  const tsel=el("select",{"aria-label":"Condición: tipo"},COND_TIPOS.map(([k,t])=>el("option",{value:k},t)));
  const nsel=el("select",{"aria-label":"Condición: detalle"});
  const ayuda=el("div",{class:"small muted"}), sisa=el("div",{class:"small",style:"font-weight:600"});
  const opciones=t=>t==="calendario"?[["Regular","Regular (se coloca según su edad)"],["Atrasado","Atrasado (fuera de su edad de administración)"],...COND_CAL_ESP.map(x=>[x,x])]:t==="riesgo"?FACTORES.map(x=>[x,x]):t==="personal"?[["Personal de Salud","Personal de Salud"],["Personal Esencial","Personal Esencial"]]:t==="otros"?[["Esquema de Excepción","Esquema de Excepción"],["Prescripción Medica","Prescripción Médica"],["Campaña","Campaña"]]:[];
  const leer=()=>{ const t=tsel.value; if(t==="embarazada") return "Embarazo"; if(t==="puerpera") return "Puerperio"; if(t==="calendario"&&(nsel.value==="Regular"||nsel.value==="Atrasado")) return raw||esquemaCalendario(paciente,nsel.value); return nsel.value; };
  const pintar=()=>{ nsel.hidden=!opciones(tsel.value).length; const q=tsel.value==="calendario"?nsel.value:""; ayuda.textContent=ayudaCond(paciente,tsel.value,q); sisa.textContent="En SISA: "+leer(); };
  const llenar=(t,sel)=>{ tsel.value=t; const ops=opciones(t); nsel.replaceChildren(...ops.map(([v,l])=>el("option",{value:v},l))); if(sel&&ops.some(o=>o[0]===sel)) nsel.value=sel; pintar(); };
  const poner=v=>{ v=condNueva(v)||"Regular"; const t=tipoDeCond(v); raw=null; if(t==="calendario"){ if(/^Regular/.test(v)){ raw=v; llenar(t,"Regular"); } else if(/^Atrasado/.test(v)){ raw=v; llenar(t,"Atrasado"); } else llenar(t,v); } else llenar(t,v); };
  const w=el("div",{id,class:"cond2",style:"display:flex;flex-direction:column;gap:6px"},tsel,nsel,ayuda,sisa);
  poner(valor||"Regular");
  tsel.addEventListener("change",e=>{ e.stopPropagation(); raw=null; llenar(tsel.value,null); w.dispatchEvent(new Event("change")); });
  nsel.addEventListener("change",e=>{ e.stopPropagation(); raw=null; pintar(); w.dispatchEvent(new Event("change")); });
  Object.defineProperty(w,"value",{get:leer,set:poner});
  return w; }
function condSugerida(p,rule){
  if(!rule){ if(p.embarazada) return "Embarazo"; if(p.calendario==="Atrasado") return esquemaCalendario(p,"Atrasado"); const g=p.grupos||[]; if(g.includes("puerpera")) return "Puerperio";
    if((p.riesgos||[]).some(k=>(RIESGOS.find(r=>r[0]===k)||[0,0,""])[2])) return condSugerida(p,{cond:"riesgo"});
    if(g.includes("personal_salud")||g.includes("ps_lactantes")) return "Personal de Salud"; if(g.includes("estrategico")) return "Personal Esencial"; return esquemaCalendario(p,"Regular"); }
  const c=rule.cond||"", id=rule.id;
  if(c==="embarazada") return "Embarazo"; if(c==="puerpera") return "Puerperio";
  if(c==="personal_salud"||c==="ps_lactantes") return "Personal de Salud"; if(c==="estrategico") return "Personal Esencial";
  if(c==="conv_prematuro") return "Otros Factores de Riesgo";
  if(id==="neumo20_r") return "Mayores de 5 años con Factores de Riesgo";
  if(["riesgo","hepa_riesgo","inmuno","riesgo_neumo"].includes(c)){ const r=p.riesgos||[]; return r.includes("inmuno")?"Inmunocomprometido":r.includes("diabetes")?"Diabético":r.includes("respiratoria")?"Respiratorio":r.includes("cardiaca")?"Cardiológico":r.includes("obesidad")?"Obesidad Mórbida":"Otros Factores de Riesgo"; }
  if(id==="gripe_65") return "Mayores de 65 Años"; if(id==="neumo_65") return "65 años o más";
  if(rule.familia==="gripe") return "Calendario Nacional";
  if(rule.libre||!p.nac) return "Regular";
  const atr=estadoDosis(p,rule).e==="atrasada";
  if(["mening1","mening2","mening_ref"].includes(id)) return atr?"Atrasado Lactantes":"Regular Lactantes";
  if(id==="mening11") return atr?"Atrasado Adolescente":"Regular Adolescentes";
  if(["tv1","tv2"].includes(id)&&edadMeses(p.nac)>=216) return "Adultos";
  return atr?"Atrasado":"Regular"; }
function resolverDosis(p,ids,pre){ const rs=ids.split(" ").map(regla).filter(Boolean); if(rs.length<2||!p.nac) return rs[0];
  if(pre){ const x=rs.find(r=>pre.has(r.id)&&!(p.aplicadas||{})[r.id]); if(x) return x; }
  const ap=p.aplicadas||{}; const st=r=>r.libre?"":estadoDosis(p,r).e; const vale=r=>!["nocorresponde","fuera"].includes(st(r));
  return rs.find(r=>!ap[r.id]&&["atrasada","pendiente"].includes(st(r)))||rs.find(r=>vale(r)&&(!ap[r.id]||r.tipo||r.vigenciaDias))||rs.find(vale)||rs[0]; }
/* Condición → vacuna → dosis → lote → «Agregar». La lista de vacunas depende de la condición y del paciente (manual 2025). Misma pantalla en registrar vacuna, nuevo paciente y nuevo alumno. Devuelve {node, revisar, seleccion} */
const COND_C_RIESGO=["riesgo","riesgo_neumo","hepa_riesgo","inmuno","conv_prematuro"];
function reglaOkCond(r,cv){ const t=tipoDeCond(cv); const c=r.cond||"";
  if(t==="calendario") return !c; if(t==="riesgo") return COND_C_RIESGO.includes(c); if(t==="embarazada") return c==="embarazada"; if(t==="puerpera") return c==="puerpera";
  if(t==="personal") return cv==="Personal Esencial"?c==="estrategico":["personal_salud","ps_lactantes"].includes(c); return true; }
function vistaVac(p,cv,pre){ const ap=p.aplicadas||{}; const t=tipoDeCond(cv), atr=/^Atrasado/.test(cv);
    return GRILLA.map(g=>{ const chips=g[3].map(([d,ids])=>{ const rs=ids.split(" ").map(regla).filter(Boolean); if(!rs.length) return null;
        const ok=rs.filter(r=>reglaOkCond(r,cv)); const rr=ok.length?resolverDosis(p,ok.map(r=>r.id).join(" "),pre):null; const rule=rr||resolverDosis(p,ids,pre);
        const hecha=ids.split(" ").map(i=>ap[i]).filter(Boolean).sort().pop()||""; const repetible=!!(rule.tipo||rule.vigenciaDias||rule.libre);
        const st=(!rule.libre&&p.nac)?estadoDosis(p,rule).e:""; const bloqueada=!!(hecha&&!repetible);
        let rel=!!rr&&!bloqueada; if(rel&&t==="calendario"&&p.nac){ rel=rule.libre?false:(atr?(st==="atrasada"||st==="pendiente"):st==="pendiente"); }
        return {d,rule,hecha,st,bloqueada,rel}; }).filter(Boolean);
      return chips.length?{g,chips,rel:chips.some(c=>c.rel)}:null; }).filter(Boolean); }
function gridVacunas(p,o={}){
  const ap=p.aplicadas||{}; const getF=()=>(o.fecha&&o.fecha())||iso(hoy); const items=[];
  const vista=cv=>vistaVac(p,cv,o.preMarcar);
  let grupos=[];
  const vSel=el("select",{"aria-label":"Vacuna"});
  const dSel=el("select",{"aria-label":"Dosis"},el("option",{value:""},"Elegí la dosis…"));
  const lote=el("input",{placeholder:"Lote",autocapitalize:"characters",autocomplete:"off",list:"vg-lotes"}); const dl=el("datalist",{id:"vg-lotes"});
  const cond=el("div"); let condEl=selCondicion("",condSugerida(p,null),p); cond.append(condEl);
  const aviso=el("div",{class:"small vg-aviso"}); const lista=el("div",{class:"chips"}); const avisos=el("div",{class:"small vg-aviso"}); const resumenCond=el("div",{class:"small muted"});
  const act=()=>grupos.find(x=>x.g[0]===vSel.value); const chipAct=()=>{ const x=act(); return x&&x.chips.find(c=>c.d===dSel.value); };
  const pintarVac=()=>{ const prev=vSel.value; grupos=vista(condEl.value); const rel=grupos.filter(x=>x.rel), otras=grupos.filter(x=>!x.rel);
    const op=x=>el("option",{value:x.g[0]},x.g[0]); const kids=[el("option",{value:""},"Elegí la vacuna…")];
    if(rel.length) kids.push(el("optgroup",{label:"✔ Le corresponden ("+condEl.value+")"},...rel.map(op)));
    kids.push(el("optgroup",{label:rel.length?"Otras vacunas":"Vacunas (ninguna le corresponde por esta condición)"},...otras.map(op)));
    vSel.replaceChildren(...kids); if(prev&&grupos.some(x=>x.g[0]===prev)) vSel.value=prev; else vSel.value="";
    resumenCond.textContent=rel.length?"Según el manual 2025, con esta condición le corresponden: "+rel.map(x=>x.g[0]).join(", ")+".":"Con esta condición no tiene vacunas pendientes. Si le faltan vacunas de edades anteriores, elegí Calendario → Atrasado. También podés elegir otra condición o una de «Otras vacunas».";
    vSel.dispatchEvent(new Event("change")); };
  vSel.addEventListener("change",()=>{ const x=act(); const libres=x?x.chips.filter(c=>!c.bloqueada):[];
    dSel.replaceChildren(el("option",{value:""},"Elegí la dosis…"),...(x?x.chips.map(c=>el("option",{value:c.d,disabled:c.bloqueada},c.d+(c.bloqueada?"  ·  ✓ ya aplicada "+fmt(c.hecha):c.rel?"  ·  le corresponde":c.st==="atrasada"?"  ·  atrasada":""))):[]));
    const prop=libres.find(c=>c.rel)||(libres.length===1?libres[0]:null); if(prop) dSel.value=prop.d;
    const la=x?lotesActivos(x.chips[0].rule.vac,getF()):[]; dl.replaceChildren(...la.map(y=>el("option",{value:y.l.lote}))); lote.value=la[0]?la[0].l.lote:""; dSel.dispatchEvent(new Event("change")); });
  dSel.addEventListener("change",()=>{ const c=chipAct(); aviso.textContent=(c&&!c.rule.libre&&p.nac)?avisoTemprano(p,c.rule,getF())||"":"";
    // Si la condición es de calendario, la marca Regular/Atrasado sigue a la dosis elegida (según su edad y el manual)
    if(c&&!c.rule.cond&&!c.rule.libre&&p.nac&&/^(Regular|Atrasado)/.test(condEl.value)){ const q=c.st==="atrasada"?"Atrasado":(c.st==="pendiente"||c.st==="proxima")?"Regular":null; if(q&&condEl.value!==esquemaCalendario(p,q)){ const keepV=vSel.value, keepD=dSel.value; condEl.value=esquemaCalendario(p,q); pintarVac(); vSel.value=keepV; vSel.dispatchEvent(new Event("change")); dSel.value=keepD; dSel.dispatchEvent(new Event("change")); } } });
  condEl.addEventListener("change",()=>{ pintarVac(); cond.dispatchEvent(new Event("change",{bubbles:true})); });
  function revisar(){ let n=0; const t=items.map(it=>{ const a=(it.rule.libre||!p.nac)?null:avisoTemprano(p,it.rule,getF()); if(a) n++; return a?it.rule.vac+": "+a:null; }).filter(Boolean); avisos.textContent=t.join(" "); return n; }
  const pintar=()=>{ lista.replaceChildren(...items.map((it,i)=>el("span",{class:"chip ex"},GR_DE[it.rule.id]?GR_DE[it.rule.id].g[0]:it.rule.vac," · ",dosisSisa(it.rule)," · ",it.condicion,it.lote?" · lote "+it.lote:""," ",el("button",{type:"button",class:"btn ghost sm","aria-label":"Quitar",onclick:()=>{ items.splice(i,1); pintar(); revisar(); }},"✕")))); revisar(); };
  const agregar=()=>{ const c=chipAct(); if(!c){ toast("Elegí la vacuna y la dosis"); return; } if(items.some(x=>x.rule.id===c.rule.id)){ toast("Esa dosis ya está en la lista"); return; }
    items.push({rule:c.rule,lote:lote.value.trim().toUpperCase(),condicion:condEl.value,oportuna:c.st!=="atrasada"}); vSel.value=""; vSel.dispatchEvent(new Event("change")); pintar(); };
  const node=el("div",{class:"card",style:"display:flex;flex-direction:column;gap:8px"},
    el("b",{},"Vacunas aplicadas"),el("div",{class:"small muted"},"1) Elegí la condición. 2) La lista de vacunas se arma sola según la edad y el manual 2025. 3) Tocá «Agregar». Podés sumar varias. No viene nada tildado."),
    el("label",{},"Condición",cond),resumenCond,
    el("label",{},"Vacuna",vSel),el("button",{type:"button",class:"btn ghost sm",onclick:()=>{ if(!vSel.value){ toast("Elegí primero la vacuna"); return; } verGuiaRapida(vSel.value); }},"ℹ Ver vía, dosis y contraindicaciones"),el("label",{},"Dosis",dSel),aviso,el("label",{},"Lote",lote,dl),
    el("button",{type:"button",class:"btn",onclick:agregar},"➕ Agregar esta vacuna"),lista,avisos);
  pintarVac();
  return {node,revisar,seleccion:()=>items.map(it=>({rule:it.rule,lote:it.lote,condicion:it.condicion,oportuna:it.oportuna}))};
}
function registroDe(p,x,f,extra){ return Object.assign({rid:uid(),dosis:x.rule.id,fecha:f,lote:x.lote||"",vacunador:S.ajustes.vacunador||"",lugar:"",establecimiento:S.ajustes.establecimiento||estDefault(),condicion:x.condicion||condSugerida(p,x.rule),oportuna:x.oportuna!==false,obs:"",esavi:false},extra||{}); }
/* Filas con las mismas columnas que los listados de SISA y de Acuario */
function edadSisa(p,f){ if(!p.nac) return ["",""]; const d=Math.round((parseISO(f)-parseISO(p.nac))/86400000); const m=edadMeses(p.nac,parseISO(f));
  if(d<=90) return ["días",d]; if(m<24) return ["meses",m]; return ["años",Math.floor(m/12)]; }
function edadAcuario(p,f){ if(!p.nac) return ""; const a=parseISO(p.nac), b=parseISO(f); let y=b.getFullYear()-a.getFullYear(), m=b.getMonth()-a.getMonth(), d=b.getDate()-a.getDate();
  if(d<0){ m--; d+=new Date(b.getFullYear(),b.getMonth(),0).getDate(); } if(m<0){ y--; m+=12; } return y+" años, "+m+" meses y "+d+" días."; }
function filaSisa(p,h){ const r=regla(h.dosis)||{id:h.dosis,vac:h.dosis,dosis:""}; const [te,ed]=edadSisa(p,h.fecha);
  return {"Fecha de aplicación":fmt(h.fecha),Vacuna:nombreSisa(r,p,h.fecha),Esquema:condNueva(h.condicion)||"Regular",Dosis:dosisSisa(r),"Apellido y nombre":[(p.apellido||"").toUpperCase(),(p.nombre||"").toUpperCase()].filter(Boolean).join(", "),Sexo:p.sexo||"",NroDoc:p.dni||"",
    Establecimiento:h.establecimiento||S.ajustes.establecimiento||"","Región sanitaria del establecimiento":S.ajustes.region||"REGION SANITARIA CENTRO","Departamento del establecimiento":S.ajustes.depto||"Capital","Tipo de Edad":te,Edad:ed,"Fecha de registro":fmt(h.fecha),"Excepción":"","Cuenta del usuario":"",Lote:h.lote||""}; }
function filaAcuario(p,h){ const r=regla(h.dosis)||{id:h.dosis,vac:h.dosis,dosis:""}; const g=(GR_DE[r.id]||{}).g;
  return {Fecha:fmt(h.fecha),Apellido:(p.apellido||"").toUpperCase(),Nombre:(p.nombre||"").toUpperCase(),"Tipo Documento":p.tipodoc||"DNI","Nro. Documento":p.dni||"",Nacimiento:p.nac?fmt(p.nac):"",Edad:edadAcuario(p,h.fecha),
    Vacuna:g?g[1]:r.vac,Sigla:g?g[2]:"",Dosis:dosisAcuario(r,p,h.fecha),Lote:h.lote||"",Oportuna:(h.oportuna===false||/^Atrasado/.test(condNueva(h.condicion)))?"no":"sí",Motivo:motivoAcuario(h.condicion),Centro:h.establecimiento||S.ajustes.establecimiento||"",Codigo:""}; }
function aplicacionesTodas(desde,hasta){ const out=[]; S.pacientes.filter(p=>!p.ejemplo).forEach(p=>(p.historial||[]).forEach(h=>{ if((!desde||h.fecha>=desde)&&(!hasta||h.fecha<=hasta)) out.push({p,h}); })); return out.sort((a,b)=>a.h.fecha<b.h.fecha?-1:1); }
function exportarFormato(tipo){ const l=aplicacionesTodas(); if(!l.length){ toast("Todavía no hay vacunas registradas"); return; }
  exportarFilas(l.map(x=>tipo==="sisa"?filaSisa(x.p,x.h):filaAcuario(x.p,x.h)),(tipo==="sisa"?"Excel_SISA_":"Excel_Acuario_")+iso(hoy)); }
/* Importar los listados que bajás de SISA (Registro Federal de Vacunación Nominalizado) y de Acuario */
function arreglarRango(ws){ let R=0,C=0; Object.keys(ws).forEach(k=>{ if(k[0]==="!") return; const a=XLSX.utils.decode_cell(k); if(a.r>R) R=a.r; if(a.c>C) C=a.c; }); ws["!ref"]=XLSX.utils.encode_range({s:{r:0,c:0},e:{r:R,c:C}}); }
function detectarExterno(wb){
  for(const nom of wb.SheetNames){ arreglarRango(wb.Sheets[nom]); const A=XLSX.utils.sheet_to_json(wb.Sheets[nom],{header:1,defval:"",raw:true});
    for(let i=0;i<Math.min(A.length,40);i++){ const r=A[i].map(x=>String(x).trim());
      const tipo=(r.includes("NroDoc")&&r.includes("Vacuna")&&r.includes("Fecha de aplicación"))?"sisa":(r.includes("Nro. Documento")&&r.includes("Sigla")&&r.includes("Motivo"))?"acuario":null;
      if(tipo){ const filas=A.slice(i+1).filter(x=>x.filter(c=>c!=="").length>=4).map(x=>{ const o={}; r.forEach((k,j)=>{ if(k) o[k]=x[j]; }); return o; }); return {tipo,filas}; } } }
  return null; }
function grillaDe(vacT,sigla){ const n=norm(vacT), s=norm(sigla||"");
  if(/antigripal|gripe/.test(n)||s==="atg") return GRILLA.find(g=>g[0]==="Antigripal");
  return GRILLA.find(g=>s&&norm(g[2])===s)||GRILLA.find(g=>norm(g[0])===n||norm(g[1])===n)||GRILLA.find(g=>(g[4]||[]).some(a=>n.includes(a)||(s&&s.includes(a))))||null; }
function reglaExterna(p,vacT,sigla,dosisT,cond,edadM,fa){
  let g=grillaDe(vacT,sigla); if(!g) return null; const ap=p.aplicadas||{};
  if(g[0]==="Doble Bacteriana"&&edadM!=null&&edadM>=84&&edadM<192) g=GRILLA.find(x=>x[0]==="Triple Bacteriana Acelular")||g; // la dT es solo de adultos: de 7 años en adelante, en chicos va dTpa
  const d=norm(dosisT||""); const num=(/(\d)/.exec(d)||[])[1]||""; const k=/ref/.test(d)?"ref":/unica/.test(d)?"uni":/anual/.test(d)?"anual":/neonat/.test(d)?"neo":num;
  const coincide=([lab])=>{ const l=norm(lab); return k==="ref"?/ref/.test(l):k==="uni"?/unica/.test(l):k==="anual"?/anual/.test(l):k==="neo"?/neonat/.test(l):k?(/(\d)/.exec(l)||[])[1]===k:false; };
  const reglas=xs=>xs.flatMap(x=>x[1].split(" ")).map(regla).filter(Boolean);
  const opc=g[3].filter(coincide); const cands=reglas(opc.length?opc:g[3]), todas=reglas(g[3]);
  const c=condNueva(cond), cg=grupoCond(c);
  const okCond=r=>{ const rc=r.cond||""; if(c==="Embarazo") return rc==="embarazada"; if(c==="Puerperio") return rc==="puerpera"||!rc; if(c==="Personal de Salud") return /personal_salud|ps_lactantes/.test(rc); if(c==="Personal Esencial") return rc==="estrategico";
    if(cg==="Factor de riesgo") return ["riesgo","riesgo_neumo","hepa_riesgo","inmuno","conv_prematuro"].includes(rc); return !rc; };
  const okEdad=r0=>{ const r=reglaPara(p,r0); return edadM==null||r.libre||((r.cohorte?(r.cohorte-1)*12:(r.edad||0)-1)<=edadM&&(r.max==null||edadM<=r.max)); };
  const enCohorte=todas.find(r=>r.cohorte&&p.nac&&fa&&(+fa.slice(0,4))-(+p.nac.slice(0,4))===r.cohorte&&okCond(r));
  if(enCohorte&&(k==="ref"||k==="uni"||!k)&&!(opc.length&&reglas(opc).includes(enCohorte)===false&&k==="uni")) return enCohorte;
  const elegir=xs=>{ let ok=xs.filter(r=>okCond(r)&&okEdad(r)); if(!ok.length) ok=xs.filter(r=>okEdad(r)&&!r.cond); if(!ok.length) ok=xs.filter(r=>okEdad(r)&&!/^(embarazada|puerpera|personal_salud|ps_lactantes|estrategico)$/.test(r.cond||"")); return ok.find(r=>!ap[r.id]||r.tipo||r.vigenciaDias||r.libre)||ok[0]; };
  return elegir(cands)||(opc.length?cands[0]:null)||elegir(todas)||cands[0]||todas[0]||null; }
// Después de importar un listado de SISA/Acuario: contrasta con lo registrado acá
function resultadoContraste(tipo,res,claves,desde,hasta,nr){
  const flag=tipo==="sisa"?"pasado":"pasadoAcu"; const sis=tipo==="sisa"?"SISA":"Acuario";
  const faltan=[]; S.pacientes.forEach(p=>(p.historial||[]).forEach(h=>{ if(!desde||h.fecha<desde||h.fecha>hasta) return; if((h.obs||"").startsWith("Importado")) return;
    const r=regla(h.dosis); const k=p.id+"|"+h.fecha+"|"+((GR_DE[h.dosis]||{g:[h.dosis]}).g[0]); if(!claves.has(k)) faltan.push({p,h,r}); }));
  faltan.forEach(x=>{ if(x.h[flag]) { delete x.h[flag]; } });
  save();
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"},
    el("div",{class:"card"},el("h3",{},"Listado de "+sis+" cargado"),
      el("p",{},res.vac+" vacunas nuevas · "+res.nuevos+" personas nuevas · "+res.act+" personas actualizadas."),
      el("p",{},el("b",{},res.rep+" coinciden con lo que ya tenías")," (quedaron marcadas como cargadas en "+sis+")."),
      nr?el("p",{class:"small",style:"color:var(--warn)"},"No reconocí estas vacunas: "+nr):null),
    el("div",{class:"card"},el("h3",{},"Contraste con lo que registraste acá"),
      faltan.length?el("div",{},el("p",{},el("b",{},faltan.length+" aplicaciones tuyas del "+fmt(desde)+" al "+fmt(hasta)+" NO figuran en "+sis+":")),
        el("div",{class:"list"},faltan.slice(0,40).map(x=>el("div",{class:"dose"},el("div",{},el("b",{},nombreCompleto(x.p))," · "+(docTxt(x.p)||"DNI —"),el("div",{class:"small muted"},fmt(x.h.fecha)+" · "+nombreSisa(x.r||{id:x.h.dosis,vac:x.h.dosis},x.p,x.h.fecha)+" · "+dosisSisa(x.r||{id:x.h.dosis,dosis:""})))))),
        faltan.length>40?el("p",{class:"small muted"},"y "+(faltan.length-40)+" más."):null,
        el("p",{class:"small muted"},"Quedan pendientes en «Para pasar a "+sis+"» para que las cargues."))
      :el("p",{class:"ok-txt"},"Todo lo que registraste en ese período está en "+sis+". ✓")),
    el("div",{class:"toolbar"},faltan.length?el("button",{class:"btn",onclick:()=>abrirParaPasar()},"Ver pendientes para pasar"):null,el("button",{class:"btn ghost",onclick:()=>{ cerrarOverlay(); setTab("pacientes"); }},"Listo")));
  abrirOverlay("Resultado de la importación",c); }
function importarExterno(tipo,filas,nombre){
  const v=(f,k)=>{ const x=f[k]; return x==null?"":(x instanceof Date?iso(x):String(x).trim()); };
  const dniDe=f=>v(f,tipo==="sisa"?"NroDoc":"Nro. Documento").replace(/\.0+$/,"").replace(/\D/g,"");
  const fechaDe=f=>fechaDesde(f[tipo==="sisa"?"Fecha de aplicación":"Fecha"]);
  const personas=new Set(filas.map(dniDe).filter(Boolean)); const yaEstan=[...personas].filter(d=>S.pacientes.some(p=>p.dni===d)).length;
  const fs=filas.map(fechaDe).filter(Boolean).sort();
  const c=el("div",{style:"display:flex;flex-direction:column;gap:14px"});
  c.append(el("div",{class:"card"},el("h3",{},tipo==="sisa"?"Listado de SISA (aplicaciones)":"Listado de Acuario"),
    el("p",{},filas.length+" vacunas aplicadas de "+personas.size+" personas"+(fs.length?", del "+fmt(fs[0])+" al "+fmt(fs[fs.length-1]):"")+"."),
    el("p",{class:"small"},yaEstan+" personas ya están en la app (se les suman las vacunas). "+(personas.size-yaEstan)+" son nuevas."),
    tipo==="sisa"?el("p",{class:"small muted"},"SISA no trae la fecha de nacimiento: a las personas nuevas completala en la ficha para que la app calcule lo que les falta."):null,
    el("p",{class:"small muted"},"Las vacunas que ya estaban cargadas el mismo día no se duplican.")));
  c.append(el("div",{class:"toolbar"},el("button",{class:"btn",onclick:()=>{
    const res={nuevos:0,act:0,vac:0,rep:0,omit:0}; const vistos=new Set(); const noRec={}; const flag=tipo==="sisa"?"pasado":"pasadoAcu"; const claves=new Set();
    filas.forEach(f=>{ const dni=dniDe(f), fa=fechaDe(f), vacT=v(f,"Vacuna"), sigla=tipo==="acuario"?v(f,"Sigla"):"";
      if(!dni||!fa||!vacT){ res.omit++; return; }
      let p=S.pacientes.find(x=>x.dni===dni);
      if(!p){ p={id:uid(),dni,aplicadas:{},historial:[],embarazada:false,grupos:[],riesgos:[]};
        if(tipo==="sisa"){ const an=v(f,"Apellido y nombre"); const i=an.indexOf(","); p.apellido=(i>=0?an.slice(0,i):an.split(" ")[0]).trim().toUpperCase(); p.nombre=(i>=0?an.slice(i+1):an.split(" ").slice(1).join(" ")).trim(); }
        else { p.apellido=v(f,"Apellido").toUpperCase(); p.nombre=v(f,"Nombre"); p.tipodoc=v(f,"Tipo Documento")||"DNI"; }
        S.pacientes.push(p); res.nuevos++; vistos.add(p.id); }
      else if(!vistos.has(p.id)){ res.act++; vistos.add(p.id); }
      if(tipo==="acuario"&&!p.nac){ const n=fechaDesde(v(f,"Nacimiento")); if(n) p.nac=n; }
      if(tipo==="sisa"&&!p.sexo){ const s=v(f,"Sexo"); if(/^[FMX]$/.test(s)) p.sexo=s; }
      let edadM=p.nac?edadMeses(p.nac,parseISO(fa)):null;
      if(edadM==null&&tipo==="sisa"){ const e=parseFloat(v(f,"Edad")), te=norm(v(f,"Tipo de Edad")); if(!isNaN(e)) edadM=te.startsWith("dia")?Math.floor(e/30.4):te.startsWith("mes")?e:e*12; }
      const cond=tipo==="sisa"?condNueva(v(f,"Esquema")):(DESDE_ACUARIO[norm(v(f,"Motivo"))]||"");
      const rule=reglaExterna(p,vacT,sigla,v(f,"Dosis"),cond,edadM,fa);
      if(!rule){ noRec[vacT]=(noRec[vacT]||0)+1; res.omit++; return; }
      p.historial=p.historial||[];
      claves.add(p.id+"|"+fa+"|"+((GR_DE[rule.id]||{g:[rule.id]}).g[0]));
      const ya=p.historial.find(h=>h.fecha===fa&&(h.dosis===rule.id||mismaVacuna(h.dosis,rule.id)));
      if(ya){ if(!ya[flag]) ya[flag]=iso(hoy); res.rep++; return; }
      p.historial.push({rid:uid(),dosis:rule.id,fecha:fa,lote:v(f,"Lote").toUpperCase(),vacunador:tipo==="sisa"?v(f,"Cuenta del usuario"):"",lugar:"",establecimiento:v(f,tipo==="sisa"?"Establecimiento":"Centro"),condicion:cond,
        oportuna:tipo==="acuario"?!/^no/i.test(v(f,"Oportuna")):!/^Atrasado/.test(cond),obs:"Importado de "+(tipo==="sisa"?"SISA":"Acuario")+" ("+nombre+")",esavi:false,[flag]:iso(hoy)});
      recalcular(p,rule.id); res.vac++; });
    save();
    const nr=Object.entries(noRec).map(([k,n])=>k+" ("+n+")").join(", ");
    resultadoContraste(tipo,res,claves,fs[0],fs[fs.length-1],nr);
  }},"Importar"),el("button",{class:"btn ghost",onclick:cerrarOverlay},"Cancelar")));
  abrirOverlay("Importar desde "+(tipo==="sisa"?"SISA":"Acuario"),c);
}
