/* ===================== GERÓNIMO ATENTO A TODA LA APP =====================
   Turnos, cadena de frío, aplicaciones del mes, escuelas, visitas y resumen general.
   Todo se resuelve en el celular. Estas respuestas no salen a internet ni a la IA. */
const hnFrio=id=>{ const h=((S.ajustes&&S.ajustes.heladeras)||[]).find(x=>x.id===id); return h?h.nombre:"Heladera"; };
const mas=d=>iso(new Date(hoy.getTime()+d*86400000));
function periodoEnTexto(n){ if(/\bhoy\b/.test(n)) return ["hoy",iso(hoy),iso(hoy)]; if(/\bayer\b/.test(n)) return ["ayer",mas(-1),mas(-1)]; if(/(esta semana|semana actual)/.test(n)) return ["esta semana",mas(-((hoy.getDay()+6)%7)),iso(hoy)];
  if(/(este ano|en el ano|en 2026|ano actual)/.test(n)) return ["este año",hoy.getFullYear()+"-01-01",iso(hoy)]; if(/(mes pasado|ultimo mes)/.test(n)){ const d=new Date(hoy.getFullYear(),hoy.getMonth()-1,1); const m=iso(d).slice(0,7); return ["el mes pasado",m+"-01",m+"-31"]; }
  return ["este mes",iso(hoy).slice(0,7)+"-01",iso(hoy)]; }
function respTurnos(n,b){ S.turnos=S.turnos||[]; const T=S.turnos.filter(t=>!t.deleted).sort((a,c)=>(a.fecha+(a.hora||""))<(c.fecha+(c.hora||""))?-1:1);
  let cual="próximos", L; if(/\bhoy\b/.test(n)){ cual="de hoy"; L=T.filter(t=>t.fecha===iso(hoy)); } else if(/manana/.test(n)){ cual="de mañana"; L=T.filter(t=>t.fecha===mas(1)); } else if(/semana/.test(n)){ cual="de los próximos 7 días"; L=T.filter(t=>t.fecha>=iso(hoy)&&t.fecha<=mas(7)); } else if(/(atrasad|sin (marcar|estado)|no vino|faltaron)/.test(n)){ cual="pasados sin marcar"; L=T.filter(t=>t.fecha<iso(hoy)&&!t.estado); } else L=T.filter(t=>t.fecha>=iso(hoy));
  const out=[el("p",{},el("b",{},"Turnos "+cual+": "+L.length))]; if(L.length) out.push(el("ul",{},L.slice(0,12).map(t=>el("li",{},(t.fecha!==iso(hoy)?fmt(t.fecha)+" ":"")+(t.hora||"")+" · "+t.paciente+(t.vacuna?" · "+t.vacuna:""))))); if(L.length>12) out.push(el("p",{class:"small muted"},"Y "+(L.length-12)+" más."));
  const sin=T.filter(t=>t.fecha<iso(hoy)&&!t.estado).length; if(sin&&cual!=="pasados sin marcar") out.push(el("p",{class:"small muted"},sin+" turnos pasados sin marcar si vinieron."));
  out.push(b("📅 Abrir Turnos",abrirTurnos)); return out; }
function respFrio(n,b){ const R=(S.frio||[]).filter(x=>x&&!x.deleted); const HL=((S.ajustes&&S.ajustes.heladeras)||[{id:"h1",nombre:"Heladera 1"},{id:"h2",nombre:"Heladera 2"}]);
  const fu=x=>x.temp<2||x.temp>8; const d7=mas(-7); const orden=(a,c)=>(c.fecha+(c.turno==="tarde"?"1":"0")).localeCompare(a.fecha+(a.turno==="tarde"?"1":"0"));
  const out=[el("p",{},el("b",{},"Cadena de frío (rango 2 a 8 °C):"))];
  if(!R.length) return [...out,el("p",{},"Todavía no hay temperaturas cargadas."),b("❄️ Abrir Cadena de frío",abrirFrio)];
  out.push(el("ul",{},HL.map(h=>{ const u=R.filter(x=>x.heladeraId===h.id).sort(orden)[0]; return el("li",{},h.nombre+": "+(u?u.temp+" °C ("+fmt(u.fecha)+" "+u.turno+")"+(fu(u)?" ⚠ FUERA DE RANGO":""):"sin lecturas")); })));
  const f7=R.filter(x=>x.fecha>=d7&&fu(x)); out.push(el("p",{},f7.length?"⚠ "+f7.length+" lecturas fuera de rango en los últimos 7 días ("+[...new Set(f7.map(x=>hnFrio(x.heladeraId)))].join(", ")+").":"✅ Ninguna lectura fuera de rango en los últimos 7 días."));
  const hr=R.filter(x=>x.fecha===iso(hoy)); const fal=[]; HL.forEach(h=>["mañana","tarde"].forEach(m=>{ if(!hr.some(x=>x.turno===m&&x.heladeraId===h.id)&&(m==="mañana"||hoy.getHours()>=14)) fal.push(h.nombre+" "+m); })); if(fal.length) out.push(el("p",{},"🕒 Falta cargar hoy: "+fal.join(", ")+"."));
  out.push(b("❄️ Abrir Cadena de frío",abrirFrio)); return out; }
function respAplicadas(n,b){ const [nom,d,h]=periodoEnTexto(n); const vac=vacDeTextoStock(n).vac; let tot=0; const pers=new Set(), por={};
  (S.pacientes||[]).filter(p=>p&&!p.deleted&&!p.ejemplo).forEach(p=>(p.historial||[]).forEach(x=>{ if(!x.fecha||x.fecha<d||x.fecha>h) return; const r=CAL.find(c=>c.id===x.dosis); const k=r?r.vac:"Otra"; if(vac&&k!==vac) return; tot++; pers.add(p.id); por[k]=(por[k]||0)+1; }));
  const top=Object.entries(por).sort((a,c)=>c[1]-a[1]).slice(0,8); return [el("p",{},el("b",{},"Aplicaciones "+(vac?"de "+vac+" ":"")+nom+": "+tot+(tot?" dosis a "+pers.size+" personas":""))),top.length&&!vac?el("ul",{},top.map(([k,v])=>el("li",{},k+": "+v))):null,el("p",{class:"small muted"},"Son las cargadas en la app; lo legal sigue siendo NomiVac."),b("📊 Abrir Informe mensual",abrirInforme)].filter(Boolean); }
function respEscuelas(n,b){ const ps=(S.pacientes||[]).filter(p=>p&&!p.deleted&&!p.ejemplo&&p.escuela); const por={}; ps.forEach(p=>{ const k=p.escuela; const o=por[k]=por[k]||{n:0,atr:0}; o.n++; try{ if(resumen(p).atrasada.length) o.atr++; }catch(e){} });
  let ks=Object.keys(por); const hit=ks.filter(k=>n.includes(norm(k))||norm(k).split(" ").filter(w=>w.length>=4).some(w=>n.includes(w)&&w!=="escuela")); if(hit.length) ks=hit;
  if(!ks.length) return [el("p",{},"Todavía no hay alumnos ni docentes cargados en Escuelas."),b("🏫 Abrir Escuelas",()=>setTab("escuelas"))];
  const totA=ks.reduce((t,k)=>t+por[k].atr,0), tot=ks.reduce((t,k)=>t+por[k].n,0);
  return [el("p",{},el("b",{},"Escuelas: "+tot+" personas cargadas, "+totA+" con vacunas atrasadas")),el("ul",{},ks.sort((a,c)=>por[c].atr-por[a].atr).slice(0,10).map(k=>el("li",{},k+": "+por[k].n+" personas · "+por[k].atr+" atrasadas"))),b("🏫 Abrir Escuelas",()=>setTab("escuelas"))]; }
function respVisitas(n,b){ const V=(S.visitas||[]).filter(x=>x&&!x.deleted&&!x.ejemplo); const [nom,d,h]=periodoEnTexto(n); const L=V.filter(x=>x.fecha>=d&&x.fecha<=h); const res={}; L.forEach(x=>{ const k=x.resultado||"sin resultado"; res[k]=(res[k]||0)+1; });
  const vol=V.filter(x=>x.resultado==="volver").length; return [el("p",{},el("b",{},"Visitas "+nom+": "+L.length)),Object.keys(res).length?el("ul",{},Object.entries(res).map(([k,v])=>el("li",{},k+": "+v))):null,el("p",{},vol+" domicilios quedaron para volver."),b("📍 Abrir Visitas",()=>setTab("visitas"))].filter(Boolean); }
function respSala(n,b){ const per=/(ano|año)/.test(n)?"anio":/3 meses|trimestre/.test(n)?"3m":"mes"; const D=salaDatos(per);
  return [el("p",{},el("b",{},"Situación del Centro · "+D.periodo)),el("ul",{},
    el("li",{},"Vacunación: "+D.dosis+" dosis a "+D.vacunados+" personas; "+(D.pctAldia!=null?D.pctAldia+"% con esquema al día":"sin datos")+" ("+D.atrasados+" atrasados)."),
    el("li",{},"Vigilancia: "+D.casos+" casos, "+D.casosSinNotif+" sin notificar."),
    el("li",{},"Visitas: "+D.visitas+" · a volver "+D.visitasVolver+"."),
    el("li",{},"Stock de vacunas bajo: "+D.stockBajo.length+" · vencidos "+D.vencidos.length+" · por vencer "+D.porVencer.length+"."),
    el("li",{},"Cadena de frío: "+D.frioLecturas+" lecturas, "+D.frioFuera+" fuera de rango.")),
    el("p",{class:"small muted"},"Solo números, sin nombres."),b("📈 Abrir Sala de situación",abrirSala)]; }
function respC2(n,b){ const p=c2Pendiente(); const r=c2Semana(c2SemanaAnterior().id); const tot=r?C2_FILAS.reduce((t,_,i)=>t+c2Total(r.filas&&r.filas[i]),0):0;
  return [el("p",{},el("b",{},"Planilla C2: "+(p?(p.atrasada?"la de la SE "+p.se+" está ATRASADA (debía mandarse hasta el "+fmt(p.vence)+")":"la de la SE "+p.se+" está pendiente (se manda hasta el "+fmt(p.vence)+")"):"la última semana ya figura como enviada"))),el("p",{class:"small muted"},"Casos cargados en esa semana: "+tot+(r&&r.negativa?" (marcada sin casos)":"")+"."),b("📋 Abrir planilla C2",()=>abrirC2())]; }
function respAlertasEpi(n,b){ const L=alertasEpi().slice(0,6); return [el("p",{},el("b",{},"Alertas y comunicaciones epidemiológicas: "+alertasEpi().length)),L.length?el("ul",{},L.map(a=>el("li",{},fmt(a.fecha)+" · "+a.titulo+(a.fuente?" ("+a.fuente+")":"")))):el("p",{},"No cargaste ninguna todavía."),b("🚨 Abrir alertas",abrirAlertasEpi)]; }
function respGripe(n,b){ const G=salaGripe(); return [el("p",{},el("b",{},"Campaña antigripal "+G.anio+": "+G.dosis+" dosis a "+G.personas+" personas")),G.porGrupo.length?el("ul",{},G.porGrupo.map(([k,v])=>el("li",{},k+": "+v))):null,el("p",{},G.faltan+" personas del padrón todavía sin la antigripal."),b("📈 Abrir Sala de situación",abrirSala)].filter(Boolean); }
function todoRespuesta(q,n){
  const b=(t,f)=>el("button",{class:"btn ghost sm",type:"button",style:"min-height:44px",onclick:f},t);
  try{
    if(/\b(alertas?|comunicaciones?) (epidemiolog\w*|de epidemiologia|recibid\w*)|alertas? epi/.test(n)) return respAlertasEpi(n,b);
    if(/\b(antigripal\w*|gripe|campana de gripe)\b/.test(n)&&/(campana|cuantas?|cuantos|faltan|tablero|como vamos|avance|cobertura)/.test(n)&&!/\b(stock|lote|quedan|vence\w*)\b/.test(n)) return respGripe(n,b);
    if(/\b(c2|planilla semanal|planilla c 2)\b/.test(n)) return respC2(n,b);
    if(/\bturnos?\b/.test(n)&&!/(dosis|stock|lote)/.test(n)) return respTurnos(n,b);
    if(/\b(heladeras?|temperaturas?|cadena de frio)\b/.test(n)&&/(hoy|fuera|ultim\w*|falta\w*|cargu\w*|lectur\w*|registr\w*|como (esta|estan|anda)|estado|rango|cuanto|cuantas)/.test(n)&&!/(corte|sin luz|rota|plan de contingencia|que hago|que se hace)/.test(n)) return respFrio(n,b);
    if(/\b(cuantas?|cuantos)\b.*\b(dosis|vacunas?|aplicaciones|aplicadas|vacunados|personas)\b.*\b(aplic\w*|vacun\w*|pusimos|pusieron|se dieron|este mes|hoy|semana|ano)\b|\b(se aplicaron|aplicamos|vacunamos|aplicaciones (de|del) (hoy|mes|ano))\b/.test(n)&&!/\b(stock|lote|quedan|hay en)\b/.test(n)) return respAplicadas(n,b);
    if(/\b(escuelas?|alumnos?|docentes?|colegios?|jardin(es)?)\b/.test(n)&&/(cuant|atrasad|falta|cobertura|resumen|estado|como)/.test(n)) return respEscuelas(n,b);
    if(/\bvisitas?\b/.test(n)&&/(cuant|resumen|este mes|hoy|semana|a volver|resultado)/.test(n)&&!/(a quien|necesitan|cruce|domiciliaria)/.test(n)) return respVisitas(n,b);
    if(/(sala de situacion|situacion del centro|como estamos|resumen general|cobertura|indicadores)/.test(n)&&!/(dia)/.test(n)) return respSala(n,b);
  }catch(e){ return null; }
  return null; }
