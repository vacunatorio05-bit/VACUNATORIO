/* ===================== UNIR DATOS DE OTRO CELULAR ===================== */
const UN_CAMPOS=["apellido","nombre","tipodoc","nac","sexo","domicilio","barrio","tutor","telefono","escuela","curso","cargo","verif","esquema","faltanTxt","lat","lng"];
function unClavePac(p){ return norm((p.apellido||"")+"|"+(p.nombre||"")+"|"+(p.nac||"")); }
function unSiguienteSD(extra){ let max=0; const ver=x=>{ const m=/^SD-(\d+)$/.exec(x||""); if(m) max=Math.max(max,+m[1]); }; (S.pacientes||[]).forEach(x=>ver(x.idInt)); (S.papelera||[]).forEach(x=>ver(x.idInt)); (extra||[]).forEach(ver); return "SD-"+String(max+1).padStart(4,"0"); }
function unOrgDe(q){ return (S.organismos||[]).find(x=>!x.deleted&&norm(x.nombre)===norm(q.nombre)&&norm(x.detalle||"")===norm(q.detalle||"")); }
// Mira la copia SIN tocar nada y arma el resumen
function planUnion(d){
  const plan={pac:[],visitas:[],turnos:[],frio:[],casos:[],lotes:[],orgNuevos:[],orgCompleta:[],adj:[]};
  (d.pacientes||[]).forEach(q=>{ if(!q||q.ejemplo) return;
    let ex=(q.dni&&S.pacientes.find(x=>x.dni===q.dni))||S.pacientes.find(x=>x.id===q.id); let estado="nuevo", completa=[], vacNuevas=0;
    if(ex){ estado="ya"; UN_CAMPOS.forEach(k=>{ if((ex[k]==null||ex[k]==="")&&q[k]!=null&&q[k]!=="") completa.push(k); });
      (q.historial||[]).forEach(h=>{ if(!(ex.historial||[]).some(x=>x.rid===h.rid||(x.dosis===h.dosis&&x.fecha===h.fecha))) vacNuevas++; }); }
    else { vacNuevas=(q.historial||[]).length; if(!q.dni){ const ck=unClavePac(q); if(ck!=="||"&&S.pacientes.some(x=>!x.ejemplo&&unClavePac(x)===ck)) estado="dup"; } }
    plan.pac.push({q,ex,estado,completa,vacNuevas}); });
  const nuevos=(L,K)=>(L||[]).filter(x=>x&&!x.ejemplo&&!(S[K]||[]).some(y=>y.id===x.id));
  plan.visitas=nuevos(d.visitas,"visitas"); plan.turnos=nuevos(d.turnos,"turnos"); plan.frio=nuevos(d.frio,"frio"); plan.casos=nuevos(d.casos,"casos");
  (d.lotes||[]).forEach(l=>{ const ex=(S.lotes||[]).find(x=>x.vacuna===l.vacuna&&x.lote===l.lote); if(!ex) plan.lotes.push({l,nuevo:true}); else { const m=(l.movs||[]).filter(m=>!(ex.movs||[]).some(x=>x.tipo===m.tipo&&x.cant===m.cant&&x.fecha===m.fecha&&(x.motivo||"")===(m.motivo||""))); if(m.length) plan.lotes.push({l,ex,nuevo:false,movs:m}); } });
  (d.organismos||[]).forEach(o=>{ const ex=unOrgDe(o); if(!ex) plan.orgNuevos.push(o); else { const f=["resp","tel","dir"].filter(k=>o[k]&&!String(ex[k]||"").trim()); if(f.length) plan.orgCompleta.push({o,ex,f}); } });
  plan.adj=(d.adjuntos||[]).filter(a=>!(S.adjuntos||[]).some(x=>x.id===a.id));
  return plan; }
function unirCopia(d,opt){
  if(!soloAdmin("unir copias")) throw new Error("solo admin");
  const plan=opt&&opt.plan||planUnion(d); const on=opt&&opt.on||{}; const filas=opt&&opt.filas||plan.pac.map(it=>it.estado!=="dup");
  const res={nuevos:0,actualizados:0,vacunas:0,visitas:0,lotes:0};
  const map={}; // organismos de la otra copia -> organismo de este celular (por nombre, no por código)
  const sdUsados=[];
  plan.pac.forEach((it,i)=>{ if(!filas[i]) return; const q=it.q; let p=it.ex;
    if(!p){ p=JSON.parse(JSON.stringify(q)); p.historial=p.historial||[]; delete p.deleted; delete p._ent;
      if(S.pacientes.some(x=>x.id===p.id)) p.id=uid();
      if(!p.dni&&p.idInt&&(S.pacientes.some(x=>x.idInt===p.idInt)||sdUsados.includes(p.idInt))) p.idInt=unSiguienteSD(sdUsados);
      if(p.idInt) sdUsados.push(p.idInt);
      Almacen.alta("pacientes",p); res.nuevos++; res.vacunas+=p.historial.length; return; }
    let cambio=false;
    UN_CAMPOS.forEach(k=>{ if((p[k]==null||p[k]==="")&&q[k]!=null&&q[k]!==""){ p[k]=q[k]; cambio=true; } });
    if(q.embarazada&&!p.embarazada){p.embarazada=true;cambio=true;}
    if(q.docente&&!p.docente){p.docente=true;cambio=true;}
    if(q.autorizacion&&q.autorizacion.estado&&!(p.autorizacion&&p.autorizacion.estado)){p.autorizacion=Object.assign({},q.autorizacion);cambio=true;}
    ["grupos","riesgos"].forEach(k=>{ const u=[...new Set([...(p[k]||[]),...(q[k]||[])])]; if(u.length!==(p[k]||[]).length){ p[k]=u; cambio=true; } });
    p.historial=p.historial||[];
    (q.historial||[]).forEach(h=>{ if(!p.historial.some(x=>x.rid===h.rid||(x.dosis===h.dosis&&x.fecha===h.fecha))){ p.historial.push(Object.assign({},h)); res.vacunas++; cambio=true; } });
    Object.entries(q.aplicadas||{}).forEach(([id,f])=>{ const a=p.aplicadas=p.aplicadas||{}; if(!a[id]||a[id]<f){ a[id]=f; cambio=true; } });
    [...new Set(p.historial.map(h=>h.dosis))].forEach(id=>{ const last=p.historial.filter(h=>h.dosis===id).map(h=>h.fecha).sort().pop(); if(last&&(!p.aplicadas[id]||p.aplicadas[id]<last)) p.aplicadas[id]=last; });
    if(cambio){ p.updated_at=Date.now(); res.actualizados++; } });
  const si=k=>on[k]!==false;
  if(si("visitas")){ plan.visitas.forEach(v=>{ Almacen.alta("visitas",Object.assign({},v)); res.visitas++; }); }
  if(si("turnos")){ plan.turnos.forEach(t=>Almacen.alta("turnos",Object.assign({},t))); }
  if(si("frio")){ plan.frio.forEach(t=>Almacen.alta("frio",Object.assign({},t))); }
  if(si("casos")){ plan.casos.forEach(t=>Almacen.alta("casos",Object.assign({},t))); }
  if(si("lotes")){ S.lotes=S.lotes||[]; plan.lotes.forEach(x=>{ if(x.nuevo){ Almacen.alta("lotes",JSON.parse(JSON.stringify(x.l))); res.lotes++; return; } x.movs.forEach(m=>x.ex.movs.push(Object.assign({},m))); const l=x.l,ex=x.ex; if(!ex.vence&&l.vence) ex.vence=l.vence; if(l.desde&&(!ex.desde||l.desde<ex.desde)) ex.desde=l.desde; ex.updated_at=Date.now(); }); }
  if(si("organismos")){ S.organismos=S.organismos||[];
    plan.orgNuevos.forEach(o=>{ const c=Object.assign({},o); delete c.deleted; if(S.organismos.some(x=>x.id===c.id)) c.id=uid(); Almacen.alta("organismos",c); map[o.id]=c.id; });
    plan.orgCompleta.forEach(x=>{ x.f.forEach(k=>{ x.ex[k]=x.o[k]; }); x.ex.updated_at=Date.now(); map[x.o.id]=x.ex.id; res.orgCompletados=(res.orgCompletados||0)+1; });
    (d.organismos||[]).forEach(o=>{ if(!map[o.id]){ const ex=unOrgDe(o); if(ex) map[o.id]=ex.id; } });
    S.adjOrg=S.adjOrg||[]; (d.adjOrg||[]).forEach(a=>{ if(!S.adjOrg.some(x=>x.id===a.id)){ const c=Object.assign({},a); if(map[c.orgId]) c.orgId=map[c.orgId]; S.adjOrg.push(c); } }); }
  if(si("adj")){ S.adjuntos=S.adjuntos||[]; plan.adj.forEach(a=>{ S.adjuntos.push(Object.assign({},a)); res.adjuntos=(res.adjuntos||0)+1; }); }
  if(si("adj")||si("organismos")) guardarArchivosDeCopia(d); if(d.logo&&!S.ajustes.logo){ S.ajustes.logo=d.logo; setTimeout(pintarLogo,0); }
  normalizarIds(); save(); return res;
}
// Pantalla de resumen: se ve todo y se puede destildar antes de unir
function abrirUnirCopia(d,nombre){
  const plan=planUnion(d); const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  const filas=plan.pac.map(it=>it.estado!=="dup");
  { const cn={}; plan.pac.forEach(it=>{ const k=it.q.centroId||""; if(k&&k!==centroActualId()) cn[k]=(cn[k]||0)+1; }); const ks=Object.keys(cn); if(ks.length) c.append(el("div",{class:"note",style:"background:var(--accent-soft);color:var(--accent)"},"⚠ Esta copia trae pacientes de otro centro: "+ks.map(k=>centroPorId(k).corto+" ("+cn[k]+")").join(", ")+". Quedan con su centro; vos estás en "+centroPorId(centroActualId()).corto+".")); }
  c.append(el("p",{class:"muted"},"Copia «"+nombre+"». Esto es lo que se va a sumar a este celular: no se borra ni se pisa nada de lo que ya tenés. Destildá lo que no quieras unir y tocá Unir."));
  const cats=[["visitas","Visitas nuevas",plan.visitas.length],["turnos","Turnos nuevos",plan.turnos.length],["frio","Registros de cadena de frío nuevos",plan.frio.length],["casos","Casos de vigilancia nuevos",plan.casos.length],["lotes","Lotes y movimientos de stock nuevos",plan.lotes.length],["organismos","Organismos nuevos ("+plan.orgNuevos.length+") y para completar ("+plan.orgCompleta.length+")",plan.orgNuevos.length+plan.orgCompleta.length],["adj","Planillas y archivos nuevos",plan.adj.length]];
  const cks={}; const act=()=>{ const n=filas.filter(Boolean).length+cats.filter(([k])=>cks[k].checked).length; btn.disabled=!n; };
  const btn=el("button",{class:"btn",type:"button",onclick:()=>{ try{ const on={}; cats.forEach(([k])=>{ on[k]=cks[k].checked; }); const antes=S.pacientes.length; const r=unirCopia(d,{plan,filas,on}); const nNuevos=Math.max(r.nuevos,S.pacientes.length-antes); cerrarOverlay(); render();
        const pl=(n,u,m)=>n+" "+(n===1?u:m); const partes=[pl(nNuevos,"paciente nuevo","pacientes nuevos"),pl(r.actualizados,"completado","completados"),pl(r.vacunas,"vacuna","vacunas"),pl(r.visitas,"visita","visitas"),pl(r.lotes,"lote","lotes")+(r.orgCompletados?", "+pl(r.orgCompletados,"organismo completado","organismos completados"):"")];
        toast("Se unió: "+partes.join(", ")+"."); }catch(e){ toast("No se pudo unir: "+(e&&e.message||"error")); } }},"Unir lo tildado");
  const nNu=plan.pac.filter(i=>i.estado==="nuevo").length, nYa=plan.pac.filter(i=>i.estado==="ya").length, nDup=plan.pac.filter(i=>i.estado==="dup").length;
  c.append(el("div",{class:"card"},el("h3",{},"Pacientes: "+nNu+" nuevos, "+nYa+" que ya están, "+nDup+" posibles duplicados"),
    el("div",{style:"max-height:40vh;overflow:auto;display:flex;flex-direction:column;gap:6px"},plan.pac.map((it,i)=>{ const q=it.q; const ck=el("input",{type:"checkbox",checked:filas[i],onchange:e=>{ filas[i]=e.target.checked; act(); }});
      const det=it.estado==="nuevo"?"🆕 Nuevo"+(q.dni?"":" sin DNI (si el ID SD- ya existe acá, recibe otro)")+(it.vacNuevas?" · "+it.vacNuevas+" vacunas":""):it.estado==="ya"?"✔ Ya está"+(it.completa.length?" · completa "+it.completa.join(", "):"")+(it.vacNuevas?" · suma "+it.vacNuevas+" vacunas":"")+(!it.completa.length&&!it.vacNuevas?" · sin novedades":""):"⚠ Posible duplicado: mismo apellido, nombre y fecha (destildado)";
      return el("div",{class:"card",style:"padding:8px"},el("label",{class:"check",style:"font-weight:800"},ck,(((q.apellido||"")+" "+(q.nombre||"")).trim()||"(sin nombre)")+" · "+(q.dni?"DNI "+q.dni:(q.idInt?"ID "+q.idInt:"sin DNI"))),el("div",{class:"small"+(it.estado==="dup"?"":" muted"),style:it.estado==="dup"?"color:var(--warn)":""},det)); }))));
  cats.forEach(([k,t,n])=>{ const ck=el("input",{type:"checkbox",checked:n>0,disabled:!n,onchange:act}); cks[k]=ck; c.append(el("label",{class:"check card",style:"padding:10px"},ck,t+": "+n)); });
  act(); c.append(el("div",{class:"toolbar"},btn,el("button",{class:"btn ghost",type:"button",onclick:cerrarOverlay},"Cancelar")));
  abrirOverlay("Unir copia de otro celular",c); }
async function guardarArchivosDeCopia(d){ const ar=d.archivos||{}; for(const [id,data] of Object.entries(ar)){ try{ if(!(await ADJ.get(id))) await ADJ.put(id,data); }catch(e){} } }
async function armarCopia(){ const archivos={}; for(const a of [...(S.adjuntos||[]),...(S.adjOrg||[])]){ try{ const x=await ADJ.get(a.id); if(x) archivos[a.id]=x; }catch(e){} }
  return JSON.stringify({version:3,fecha:iso(hoy),pacientes:S.pacientes,visitas:S.visitas||[],lotes:S.lotes||[],adjuntos:S.adjuntos||[],organismos:S.organismos||[],casos:S.casos||[],adjOrg:S.adjOrg||[],logo:S.ajustes.logo||null,archivos}); }


/* ===================== FLUJO RÁPIDO: REGISTRAR APLICACIÓN ===================== */
// Paso 1: buscar por DNI y sexo · Paso 2: datos de la vacuna · Paso 3: resumen para confirmar
function flujoRegistro(pre){
  const c=el("div",{style:"display:flex;flex-direction:column;gap:14px"});
  const pasos=el("div",{class:"chips"},el("span",{class:"chip ex"},"1 · Paciente"),el("span",{class:"chip"},"2 · Vacuna"),el("span",{class:"chip"},"3 · Confirmar"));
  const dni=el("input",{id:"fr-dni",placeholder:"DNI (solo números) o ID propio (SD-0001)",autocomplete:"off",value:pre&&pre.dni||"",oninput:e=>{ const v=e.target.value; e.target.value=/^\s*s/i.test(v)?v.toUpperCase().replace(/[^SD0-9\-]/g,""):v.replace(/\D/g,""); }});
  const sexo=el("select",{id:"fr-sexo"},[["","Cualquiera"],["F","Femenino"],["M","Masculino"],["X","X / otro"]].map(([k,t])=>el("option",{value:k},t)));
  const res=el("div");
  const form=el("form",{class:"form card"},el("label",{},"Número de documento o ID propio",dni),el("label",{},"Sexo",sexo),el("div",{class:"full toolbar"},el("button",{class:"btn",type:"submit"},"Buscar"),el("button",{class:"btn ghost",type:"button",onclick:()=>altaYSeguir("",sexo.value)},"Persona sin DNI: cargarla")));
  form.addEventListener("submit",e=>{ e.preventDefault(); const d=dni.value; const esId=/^SD-?\d+$/i.test(d); if(!esId&&d.length<6){ toast("Escribí el DNI o el ID propio (SD-0001)"); return; }
    const idN=esId?"SD-"+String(+d.replace(/\D/g,"")).padStart(4,"0"):"";
    const hit=S.pacientes.filter(p=>(esId?p.idInt===idN:p.dni===d)&&(!sexo.value||!p.sexo||p.sexo===sexo.value));
    if(!hit.length){ res.replaceChildren(el("div",{class:"card"},el("h3",{},"No está en tu padrón"),el("p",{class:"small muted"},"Cargalo con los datos mínimos y seguí con el registro."),
      el("div",{class:"toolbar"},el("button",{class:"btn",onclick:()=>altaYSeguir(esId?"":d,sexo.value)},"Cargar paciente nuevo")))); return; }
    const p=hit[0];
    res.replaceChildren(el("div",{class:"card"},el("div",{class:"toolbar"},el("h3",{style:"flex:1"},"Paciente encontrado"),el("span",{class:"chip ok"},"✓")),
      el("div",{class:"name",style:"font-size:1.1rem;font-weight:800"},nombreCompleto(p)),
      el("div",{class:"small"},(docTxt(p)||"DNI —")+(p.sexo?" · "+({F:"Femenino",M:"Masculino",X:"X"})[p.sexo]:"")+" · Nació el "+fmt(p.nac)+" ("+edadTexto(edadMeses(p.nac))+")"),
      p.domicilio?el("div",{class:"small muted"},"Domicilio: "+p.domicilio):null,
      (()=>{const r=resumen(p); return r.faltan?el("div",{class:"chips"},[...r.atrasada,...r.pendiente].slice(0,6).map(x=>el("span",{class:"chip "+(r.atrasada.includes(x)?"bad":"warn")},corto(x)))):el("span",{class:"chip ok"},"Al día con el calendario");})(),
      el("div",{class:"toolbar"},el("button",{class:"btn",onclick:()=>pasoVacuna(p)},"Continuar →"))));
  });
  c.append(el("div",{class:"n4-hdr"},el("div",{class:"n4-lg"},luc("syringe")),el("div",{class:"n4-hd"},el("b",{},"Registrar vacuna"),el("small",{},"Paso 1 de 3 · buscá al paciente"))),pasos,form,res,botonCarga({alTerminar:q=>pasoVacuna(q)},"📥 Paciente nuevo: cargarlo desde foto, captura, Excel, Word o PDF"));
  abrirOverlay("Registrar aplicación",c);
  setTimeout(()=>{ dni.focus(); if(pre&&pre.dni) form.requestSubmit(); },60);
}
function altaYSeguir(dniV,sexoV){
  // alta mínima y vuelve al flujo
  const tmp={id:uid(),dni:dniV,sexo:sexoV};
  editarPaciente(null,tmp);
  const f=document.querySelector("#overlay form"); if(!f) return;
  f.addEventListener("submit",()=>setTimeout(()=>{ const p=S.pacientes.find(x=>x.id===tmp.id); if(p) pasoVacuna(p); },30));
}
function pasoVacuna(p, previo){
  const r0=resumen(p); const sugerida=previo?CAL.find(x=>x.id===previo.dosis):([...r0.atrasada,...r0.pendiente][0]||null);
  const cond=selCondicion("fr-cond",previo?previo.condicion:condSugerida(p,sugerida),p); cond.addEventListener("change",llenarVac);
  let grupos=[]; const gAct=()=>grupos.find(x=>x.g[0]===vacSel.value); const vacLote=()=>{ const x=gAct(); return x?x.chips[0].rule.vac:""; };
  const vacSel=el("select",{id:"fr-vac",onchange:()=>{ llenarDosis(); llenarLote(); ajustarCal(); }});
  const dosisSel=el("select",{id:"fr-dosis",onchange:()=>{ esq.textContent=grupoDe(); llenarNDosis(); ajustarCal(); }});
  const nDosis=el("select",{id:"fr-ndosis"}); const dosisLab=el("label",{},"Dosis",dosisSel);
  const llenarNDosis=()=>{ const r=CAL.find(x=>x.id===dosisSel.value)||regla(dosisSel.value); const vac=r?r.vac:vacLote(); const gg=GRILLA.find(x=>x[3].some(d=>d[1].split(" ").includes(r&&r.id))); const max=gg?Math.min(7,DOSIS_MAX[gg[0]]||4):Math.min(7,Math.max(1,CAL.filter(x=>x.vac===vac&&!x.libre).length)); const sug=previo&&previo.nDosis?previo.nDosis:(r?nDosisDe(r.dosis||""):"");
    dosisLab.hidden=!!(gg&&gg[3].length===1&&gg[3][0][0]==="Dosis"); nDosis.replaceChildren(el("option",{value:""},"— sin indicar —"),...Array.from({length:max},(_,i)=>el("option",{value:String(i+1),selected:sug===String(i+1)},"Dosis "+(i+1))),el("option",{value:"R",selected:sug==="R"},"Refuerzo"),el("option",{value:"U",selected:sug==="U"},"Dosis única")); };
  const esq=el("div",{class:"small muted"}); const resumenCond=el("div",{class:"small muted"}); dosisLab.append(esq);
  const lote=el("input",{id:"fr-lote",list:"fr-lotes",autocapitalize:"characters",autocomplete:"off",value:previo?previo.lote:""});
  const lotesDL=el("datalist",{id:"fr-lotes"}); const stockInfo=el("div",{class:"small muted"});
  const fecha=el("input",{id:"fr-fecha",type:"date",max:iso(hoy),value:previo?previo.fecha:iso(hoy),onchange:llenarLote});
  function grupoDe(){ const r=CAL.find(x=>x.id===dosisSel.value)||regla(dosisSel.value); return r?"Esquema: "+(r.grupo||""):""; }
  function ajustarCal(){ const x=gAct(); const c=x&&x.chips.find(k=>k.rule.id===dosisSel.value); if(!c||c.rule.cond||c.rule.libre||!p.nac||!/^(Regular|Atrasado)/.test(cond.value)) return;
    const q=c.st==="atrasada"?"Atrasado":(c.st==="pendiente"||c.st==="proxima")?"Regular":null; if(q&&cond.value!==esquemaCalendario(p,q)){ const v=vacSel.value, d=dosisSel.value; cond.value=esquemaCalendario(p,q); llenarVac(); vacSel.value=v; llenarDosis(); dosisSel.value=d; esq.textContent=grupoDe(); } }
  function llenarVac(){ const first=!vacSel.dataset.t; const prev=previo&&first?(GR_DE[previo.dosis]||{g:[""]}).g[0]:vacSel.value; vacSel.dataset.t="1"; grupos=vistaVac(p,cond.value);
    const rel=grupos.filter(x=>x.rel), otras=grupos.filter(x=>!x.rel); const op=x=>el("option",{value:x.g[0]},x.g[0]);
    const kids=[]; if(rel.length) kids.push(el("optgroup",{label:"✔ Le corresponden ("+cond.value+")"},...rel.map(op))); kids.push(el("optgroup",{label:rel.length?"Otras vacunas":"Vacunas"},...otras.map(op)));
    vacSel.replaceChildren(...kids); vacSel.value=(prev&&(first&&grupos.some(x=>x.g[0]===prev)||rel.some(x=>x.g[0]===prev)))?prev:(rel[0]||grupos[0]).g[0];
    resumenCond.textContent=rel.length?"Según el manual 2025, con esta condición le corresponden: "+rel.map(x=>x.g[0]).join(", ")+".":"Con esta condición no tiene vacunas pendientes. Si le faltan vacunas de edades anteriores, elegí Calendario → Atrasado. También podés elegir otra condición o una de «Otras vacunas».";
    llenarDosis(); llenarLote(); }
  function llenarDosis(){ const x=gAct(); const cs=x?x.chips:[]; const pref=cs.find(c=>previo&&c.rule.id===previo.dosis)||cs.find(c=>c.rel&&!c.bloqueada)||cs.find(c=>!c.bloqueada)||cs[0];
    dosisSel.replaceChildren(...cs.map(c=>el("option",{value:c.rule.id,selected:c===pref},c.d+(c.bloqueada?" (ya aplicada "+fmt(c.hecha)+")":c.rel?" · le corresponde":c.st==="atrasada"?" · atrasada":"")))); esq.textContent=grupoDe(); llenarNDosis(); }
  function llenarLote(){ const act=lotesActivos(vacLote(),fecha.value); lotesDL.replaceChildren(...act.map(x=>el("option",{value:x.l.lote})));
    if(!previo&&act.length&&!lote.dataset.tocado) lote.value=act[0].l.lote; if(!act.length&&!lote.dataset.tocado&&!previo) lote.value="";
    stockInfo.textContent=act.length?"En stock: "+act.map(x=>x.l.lote+" ("+x.e.st+", vence "+fmt(x.l.vence)+")").join(" · "):""; }
  lote.addEventListener("input",()=>lote.dataset.tocado="1");
  const est=el("input",{id:"fr-est",value:previo?previo.establecimiento:(S.ajustes.establecimiento||estDefault())});
  const vacunador=el("input",{id:"fr-vacunador",value:previo?previo.vacunador:quienAplicaDef()});
  const form=el("form",{class:"form card"},
    el("div",{class:"full small"},el("b",{},nombreCompleto(p))," · "+(docTxt(p)||"DNI —")+" · "+edadTexto(edadMeses(p.nac))),
    el("label",{class:"full"},"Establecimiento",est),
    el("label",{},"Fecha",fecha),
    el("label",{class:"full"},"Condición",cond,resumenCond),
    el("label",{},"Vacuna",vacSel),
    dosisLab,el("label",{},"Dosis aplicada (1ª, 2ª, refuerzo, única…)",nDosis),
    el("label",{},"Lote",lote,lotesDL,stockInfo),
    el("label",{},"Vacunador/a",vacunador),
    el("div",{class:"full toolbar"},el("button",{class:"btn",type:"submit"},"Continuar →")));
  form.prepend(botonCarga({paciente:p.id,alTerminar:()=>abrirPaciente(p.id)},"📷 Cargar con foto, captura o archivo (PDF, Word, Excel)"));
  llenarVac();
  form.addEventListener("submit",e=>{ e.preventDefault();
    const datos={nDosis:nDosis.value,dosis:dosisSel.value,fecha:fecha.value,lote:lote.value.trim().toUpperCase(),condicion:cond.value,establecimiento:est.value.trim(),vacunador:vacunador.value.trim()};
    if(!datos.fecha){ toast("Poné la fecha"); return; }
    if(!datos.lote&&!confirmarSinLote){ confirmarSinLote=true; toast("Falta el lote. Si no lo tenés, tocá Continuar otra vez."); return; }
    pasoResumen(p,datos); });
  let confirmarSinLote=false;
  const c=el("div",{style:"display:flex;flex-direction:column;gap:14px"},el("div",{class:"n4-hdr"},el("div",{class:"n4-lg"},luc("syringe")),el("div",{class:"n4-hd"},el("b",{},nombreCompleto(p)),el("small",{},"Paso 2 de 3 · datos de la vacuna"))),el("div",{class:"chips"},el("span",{class:"chip ok"},"1 · Paciente ✓"),el("span",{class:"chip ex"},"2 · Vacuna"),el("span",{class:"chip"},"3 · Confirmar")),form);
  abrirOverlay("Registrar aplicación",c);
}
function pasoResumen(p,d){
  const rule=regla(d.dosis);
  const avisos=[]; const t=avisoTemprano(p,rule,d.fecha); if(t) avisos.push(["bad",t]);
  if(estadoDosis(p,rule).e==="ok"&&!rule.tipo) avisos.push(["warn","Esta dosis ya figura aplicada el "+fmt((p.aplicadas||{})[rule.id])+". Si confirmás, se reemplaza la fecha."]);
  const pv=faltaPrevia(p,rule); if(pv) avisos.push(["warn","No figura aplicada la dosis anterior ("+pv+")."]);
  const lt=(S.lotes||[]).find(l=>l.vacuna===rule.vac&&l.lote===d.lote); if(lt&&lt.vence&&lt.vence<d.fecha) avisos.push(["bad","El lote "+d.lote+" estaba vencido el "+fmt(d.fecha)+"."]);
  if(d.lote&&(S.lotes||[]).length&&!lt) avisos.push(["warn","El lote "+d.lote+" no está en tu stock: no se va a descontar."]);
  const fila=(k,v)=>el("div",{class:"small"},el("span",{class:"muted"},k+": "),el("b",{},v||"—"));
  const c=el("div",{style:"display:flex;flex-direction:column;gap:14px"},
    el("div",{class:"n4-hdr"},el("div",{class:"n4-lg"},luc("circle-check")),el("div",{class:"n4-hd"},el("b",{},"Confirmar"),el("small",{},"Paso 3 de 3 · revisá antes de guardar"))),
    el("div",{class:"chips"},el("span",{class:"chip ok"},"1 · Paciente ✓"),el("span",{class:"chip ok"},"2 · Vacuna ✓"),el("span",{class:"chip ex"},"3 · Confirmar")),
    el("p",{class:"muted"},"Revisá los datos antes de guardar."),
    el("div",{class:"card"},el("h3",{},"Paciente"),el("div",{style:"font-weight:800"},nombreCompleto(p)),fila("DNI",p.dni),fila("Nacimiento",fmt(p.nac)+" ("+edadTexto(edadMeses(p.nac,parseISO(d.fecha)))+" a la fecha)")),
    el("div",{class:"card"},el("h3",{},"Vacuna"),el("div",{style:"font-weight:800;font-size:1.1rem"},rule.vac),fila("Dosis",rule.dosis),(d.nDosis?fila("N° de dosis aplicada",d.nDosis==="R"?"Refuerzo":d.nDosis==="U"?"Dosis única":d.nDosis):null),fila("Esquema",rule.grupo),fila("Condición",d.condicion),fila("Lote",d.lote),fila("Fecha de aplicación",fmt(d.fecha)),fila("Establecimiento",d.establecimiento),fila("Vacunador/a",d.vacunador)),
    ...avisos.map(([k,t])=>el("div",{class:"note",style:"background:var(--"+k+"-soft);color:var(--"+k+")"},t)),
    el("div",{class:"toolbar"},
      el("button",{class:"btn",onclick:()=>{
        p.historial=p.historial||[];
        if(!rule.tipo) p.historial=p.historial.filter(h=>h.dosis!==rule.id);
        p.historial.push({rid:uid(),dosis:rule.id,nDosis:d.nDosis||undefined,fecha:d.fecha,lote:d.lote,vacunador:d.vacunador,lugar:S.ajustes.lugar||"Vacunatorio",establecimiento:d.establecimiento,condicion:d.condicion,obs:"",esavi:false});
        recalcular(p,rule.id); S.ajustes.vacunador=d.vacunador; S.ajustes.establecimiento=d.establecimiento; save();
        exito(p,rule);
      }},"✓ Registrar aplicación"),
      el("button",{class:"btn ghost",onclick:()=>pasoVacuna(p,d)},"← Corregir")));
  abrirOverlay("Confirmar registro",c);
}
function exito(p,rule){
  const c=el("div",{class:"card",style:"align-items:center;text-align:center;gap:12px;padding:28px 16px"},
    el("div",{style:"width:64px;height:64px;border-radius:50%;background:var(--ok);color:#fff;font-size:2rem;display:flex;align-items:center;justify-content:center"},"✓"),
    el("h2",{},"Aplicación registrada"),el("p",{},rule.vac+" · "+rule.dosis+" a "+nombreCompleto(p)),
    el("p",{class:"small muted"},"Acordate de cargarla también en el sistema oficial. Queda en la lista «Para pasar a NomiVac»."),
    el("div",{class:"toolbar",style:"justify-content:center"},el("button",{class:"btn",onclick:()=>pasoVacuna(p)},"Otra vacuna a este paciente"),el("button",{class:"btn ghost",onclick:()=>flujoRegistro()},"Otro paciente"),el("button",{class:"btn ghost",onclick:()=>{ cerrarOverlay(); carnetListo(p); }},"📄 Carnet"),el("button",{class:"btn ghost",onclick:cerrarOverlay},"Terminar")));
  abrirOverlay("Listo",c);
}

/* ===================== PARA PASAR A NOMIVAC ===================== */
function paraPasar(){ const l=[]; S.pacientes.forEach(p=>(p.historial||[]).forEach(h=>{ if((!h.pasado||!h.pasadoAcu)&&!(h.obs||"").startsWith("Importado")) l.push({p,h,r:regla(h.dosis)}); })); return l.sort((a,b)=>a.h.fecha<b.h.fecha?-1:1); }
function abrirParaPasar(){
  const l=paraPasar(); const nS=l.filter(x=>!x.h.pasado).length, nA=l.filter(x=>!x.h.pasadoAcu).length;
  const c=el("div",{style:"display:flex;flex-direction:column;gap:14px"},
    el("p",{class:"muted"},"Aplicaciones registradas acá que todavía faltan cargar en SISA (NomiVac) y/o en Acuario. Cuando cargues una, tocá el botón que corresponde. Si importás un listado de SISA o de Acuario, la app marca sola las que ya están."));
  if(!l.length) c.append(el("div",{class:"card"},el("p",{},"No hay nada pendiente. ¡Todo al día!")));
  else {
    c.append(el("div",{class:"chips"},el("span",{class:"chip warn"},"Faltan en SISA: "+nS),el("span",{class:"chip warn"},"Faltan en Acuario: "+nA)));
    c.append(el("div",{class:"toolbar"},el("button",{class:"btn ghost sm",onclick:()=>exportarFilas(l.map(x=>({Fecha:fmt(x.h.fecha),DNI:x.p.dni,Apellido:x.p.apellido,Nombre:x.p.nombre,Sexo:x.p.sexo,"Fecha nac.":fmt(x.p.nac),Vacuna:x.r?nombreSisa(x.r):x.h.dosis,Dosis:x.r?dosisSisa(x.r):"","Condición":x.h.condicion,Lote:x.h.lote,Establecimiento:x.h.establecimiento,"Vacunador/a":x.h.vacunador,"Falta en SISA":x.h.pasado?"":"sí","Falta en Acuario":x.h.pasadoAcu?"":"sí"})),"Pendientes_SISA_Acuario_"+iso(hoy))},"Descargar lista en Excel")));
    c.append(el("div",{class:"list"},l.map(x=>el("div",{class:"row",style:"cursor:default"},
      el("div",{class:"main"},el("div",{class:"name"},nombreCompleto(x.p)),el("div",{class:"small muted"},(docTxt(x.p)||"DNI —")+" · "+fmt(x.h.fecha)),
        el("div",{class:"chips"},el("span",{class:"chip ex"},x.r?corto(x.r):x.h.dosis),x.h.lote?el("span",{class:"chip"},"Lote "+x.h.lote):null,x.h.condicion?el("span",{class:"chip"},x.h.condicion):null,
          el("span",{class:"chip "+(x.h.pasado?"ok":"warn")},"SISA "+(x.h.pasado?"✓":"falta")),el("span",{class:"chip "+(x.h.pasadoAcu?"ok":"warn")},"Acuario "+(x.h.pasadoAcu?"✓":"falta")))),
      el("div",{style:"display:flex;flex-direction:column;gap:6px"},
        el("button",{class:"btn sm",onclick:()=>guiaCarga(x.p,x.h.fecha,x.h.pasado?"acu":"sisa")},"📋 Cargar paso a paso"),
        !x.h.pasado?el("button",{class:"btn sm",onclick:()=>{ x.h.pasado=iso(hoy); save(); abrirParaPasar(); toast("Marcada como cargada en SISA"); }},"Cargada en SISA"):null,
        !x.h.pasadoAcu?el("button",{class:"btn sm",onclick:()=>{ x.h.pasadoAcu=iso(hoy); save(); abrirParaPasar(); toast("Marcada como cargada en Acuario"); }},"Cargada en Acuario"):null,
        (!x.h.pasado&&!x.h.pasadoAcu)?el("button",{class:"btn ghost sm",onclick:()=>{ x.h.pasado=x.h.pasadoAcu=iso(hoy); save(); abrirParaPasar(); toast("Marcada en las dos"); }},"En las dos"):null)))));
    c.append(el("div",{class:"toolbar"},el("button",{class:"btn ghost sm",onclick:()=>{ cerrarOverlay(); setTab("datos"); toast("Abajo, «Importar»: elegí el listado de SISA o de Acuario para contrastar"); }},"Contrastar con un listado de SISA/Acuario")));
  }
  abrirOverlay("Pendientes de SISA y Acuario ("+l.length+")",c);
}

/* ===================== CATÁLOGO DE VACUNAS ===================== */
function abrirCatalogo(){
  const q=el("input",{id:"cat-q",type:"search",placeholder:"Buscar vacuna",autocomplete:"off",oninput:pintar});
  const lista=el("div",{style:"display:flex;flex-direction:column;gap:10px"});
  function pintar(){ let t=norm(q.value).replace("gripe","gripal").replace("hpv","vph").replace("polio","ipv"); lista.replaceChildren();
    VACUNAS.filter(v=>!t||norm(v).includes(t)).forEach(v=>{ const rs=CAL.filter(r=>r.vac===v);
      lista.append(el("details",{class:"card"},el("summary",{},v+" · "+rs.length+(rs.length===1?" dosis":" dosis/esquemas")),
        el("div",{class:"tbl-wrap"},el("table",{},el("tr",{},["Dosis","Esquema / edad","Tipo"].map(h=>el("th",{},h))),
          rs.map(r=>el("tr",{},[r.dosis,r.grupo,r.tipo==="anual"?"Anual":r.tipo==="cada10"?"Cada "+((r.meses||120)/12)+" años":r.zona?"Según zona":r.cond?"Según condición":"Calendario"].map(x=>el("td",{},x))))))));
    }); }
  pintar();
  abrirOverlay("Catálogo de vacunas",el("div",{style:"display:flex;flex-direction:column;gap:14px"},q,el("p",{class:"small muted"},"Las vacunas y dosis que la app usa para calcular faltantes, según el Calendario Nacional. Condiciones para registrar: "+CONDICIONES.join(", ")+"."),lista));
}

/* ===================== REGISTRO DE APLICACIONES ===================== */
const LUGARES=["Vacunatorio","Escuela","Visita domiciliaria","Campaña / operativo","Otro"];
/* ===================== VACUNAS, DOSIS Y CONDICIÓN COMO EN SISA / ACUARIO ===================== */
const OTRAS=[
  {id:"x_sr1",vac:"Doble viral (SR)",dosis:"1ª",libre:true,grupo:"Otras vacunas"},
  {id:"x_sr2",vac:"Doble viral (SR)",dosis:"2ª",libre:true,grupo:"Otras vacunas"},
  {id:"x_vcn13",vac:"Neumococo conjugada VCN13",dosis:"Dosis",libre:true,grupo:"Otras vacunas"},
  {id:"x_dtpa",vac:"Triple bacteriana acelular (dTpa)",dosis:"Refuerzo",libre:true,grupo:"Otras vacunas"},
  {id:"x_menb",vac:"Meningococo B",dosis:"Dosis",libre:true,grupo:"Otras vacunas"},
  {id:"x_vpn23",vac:"Neumococo polisacárida 23",dosis:"Dosis",libre:true,grupo:"Otras vacunas"},
  {id:"x_rab",vac:"Antirrábica",dosis:"Dosis",libre:true,grupo:"Otras vacunas"},
  {id:"x_covid",vac:"COVID-19",dosis:"Dosis",libre:true,grupo:"Otras vacunas"},
  {id:"x_opv",vac:"Sabín (OPV)",dosis:"Dosis",libre:true,grupo:"Otras vacunas"}];
const regla=id=>CAL.find(c=>c.id===id)||OTRAS.find(c=>c.id===id);
// [nombre en SISA, vacuna en Acuario, sigla en Acuario, [[dosis como en SISA, códigos de la app]], otros nombres para importar]
const GRILLA=[
  ["BCG","Tuberculosis","BCG",[["Unica Dosis","bcg"]]],
  ["Hepatitis B","Anti Hepatitis B","Hepatitis B",[["Dosis Neonatal","hb_rn"],["1er Dosis","hb_adol hb_ps1"],["2da Dosis","hb2 hb_ps2"],["3er Dosis","hb3 hb_ps3"]]],
  ["Quintuple","Pentavalente","PEN",[["1er Dosis","quin1"],["2da Dosis","quin2"],["3er Dosis","quin3"],["Refuerzo","quin_ref"]],["cuadruple","pentavalente","quintuple"]],
  ["IPV SALK","Salk (Antipoliomielitica)","IPV",[["1er Dosis","ipv1"],["2da Dosis","ipv2"],["3er Dosis","ipv3"],["Refuerzo","ipv_esc"]],["salk"]],
  ["Rotavirus Monovalente","Rotavirus","ROTV",[["1er Dosis","rota1"],["2da Dosis","rota2"]],["rotavirus"]],
  ["Neumococo Conjugada VCN 20","NEUMOCOCO CONJUGADA VCN 20","NEUMOCOCO CONJUGADA VCN 20",[["1ra Dosis","neumo1"],["2da Dosis","neumo2"],["Refuerzo","neumo_ref"],["Unica Dosis","neumo_65 neumo20_r"]],["vcn 20","vcn20"]],
  ["Meningocócica Tetravalente Conjugada","Antimeningococica","AMC",[["1er Dosis","mening1"],["2da Dosis","mening2"],["Refuerzo","mening_ref"],["Unica Dosis","mening11"]],["meningococ"]],
  ["Antigripal","Antigripal","ATG",[["Dosis Anual","gripe_ninos gripe_65 gripe_riesgo gripe_ps gripe_estr emb_gripe puerp_gripe"],["2da Dosis","gripe_primo"]],["antigripal","gripe"]],
  ["Hepatitis A","Anti Hepatitis A","Hepatitis A",[["Unica Dosis","hepa hepa_r1"],["2da Dosis","hepa_r2"]]],
  ["Triple Viral","Sarampión, Paperas y Rubéola","Triple Viral",[["1ra Dosis","tv1 tv_ps1"],["2da Dosis","tv2 tv_ps2"],["Refuerzo","tv_esc"],["Unica Dosis","puerp_tv"]],["srp"]],
  ["Varicela","Anti Varicela","AVC",[["1ra Dosis","varic1"],["2da Dosis","varic2"]],["varicela"]],
  ["Triple Bacteriana Celular","Difteria, Pertussis, Tétanos","DPT",[["Refuerzo","dtp_esc"]]],
  ["Triple Bacteriana Acelular","Difteria, Pertussis, Tétanos acelular","DPTace",[["Refuerzo","dtpa11 emb_dtpa dtpa_rec dtpa_ps dtpa_conv x_dtpa"]],["dtpa"]],
  ["Doble Bacteriana","Difteria, Tétanos","Doble Adulto",[["Refuerzo","dt"],["1er Dosis","dt_p1"],["2da Dosis","dt_p2"],["3er Dosis","dt_p3"]],["doble adulto"]],
  ["VPH Nonavalente","ANTI VPH","HPV",[["Unica Dosis","vph"],["2da Dosis","vph2 vph_i2"],["3er Dosis","vph_i3"]],["vph","hpv"]],
  ["Virus Sincicial Respiratorio","VIRUS SINCICIAL RESPIRATORIO","VIRUS SINCICIAL RESPIRATORIO",[["Unica Dosis","emb_vsr"]],["sincicial","vsr"]],
  ["Fiebre Amarilla","Fiebre Amarilla","FA",[["1ra Dosis","fa1"],["Refuerzo","fa_ref"]],["amarilla"]],
  ["Tetravalente contra el Dengue","TETRAVALENTE CONTRA EL DENGUE","DENGUE",[["1ra Dosis","dengue"],["2da Dosis","dengue2"]],["dengue"]],
  ["Doble Viral","Sarampión y Rubéola","Doble Viral",[["1ra Dosis","x_sr1 dv_ps1"],["2da Dosis","x_sr2 dv_ps2"],["Unica Dosis","puerp_dv"]]],
  ["Neumococo Conjugada VCN 13","Antineumocócica","VCN-13",[["Dosis","x_vcn13"]],["vcn 13","vcn13"]],
  ["Meningococo B","Antimeningococica B","MenB",[["Dosis","x_menb"]],["meningococo b","menb","bexsero"]],
  ["Neumococo Polisacárida 23","Neumococcica Polisacarida 23","NP23",[["Dosis","x_vpn23"]],["polisacarida","np23"]],
  ["Antirrábica","Antirrábica","ATR",[["Dosis","x_rab"]],["rabica"]],
  ["Sabín (OPV)","Sabín Bivalente (Poliomielitis)","bOPV",[["Dosis","x_opv"]],["sabin","bopv","poliomelitis","poliomielitis"]],
  ["COVID-19","COVID-19","COVID",[["Dosis","x_covid"]],["covid","pfizer","comirnaty","moderna","sinopharm","astrazeneca","sputnik"]]];
const GR_DE={}; GRILLA.forEach(g=>g[3].forEach(([d,ids])=>ids.split(" ").forEach(id=>{ GR_DE[id]={g,d}; })));
/* Dosis que se pueden elegir por vacuna: las del calendario + 1ª, 2ª, 3ª… hasta las que existen + Refuerzo y Dosis única. */
const DOSIS_MAX={"Neumococo Conjugada VCN 13":4,"Neumococo Conjugada VCN 20":4,"Neumococo Polisacárida 23":2,"Meningococo B":3,"Antirrábica":5,"Sabín (OPV)":5,"COVID-19":7,"Antigripal":2,"BCG":1,"Hepatitis A":2,"Varicela":2,"Fiebre Amarilla":2,"Tetravalente contra el Dengue":2,"VPH Nonavalente":3,"Rotavirus Monovalente":2,"Virus Sincicial Respiratorio":1,"Triple Viral":3,"Doble Viral":3,"Hepatitis B":4,"Quintuple":4,"IPV SALK":4,"Meningocócica Tetravalente Conjugada":3,"Doble Bacteriana":4};
const ORD_DOSIS=["1ra Dosis","2da Dosis","3ra Dosis","4ta Dosis","5ta Dosis","6ta Dosis","7ma Dosis"];
function dosisOpciones(g){ const base=g[3].map(x=>x[0]); const tiene=n=>base.some(l=>(/(\d)/.exec(l)||[])[1]===String(n)); const max=Math.min(7,DOSIS_MAX[g[0]]||4); const out=[...base.filter(l=>l!=="Dosis")];
  for(let i=1;i<=max;i++) if(!tiene(i)) out.push(ORD_DOSIS[i-1]); out.sort((a,b)=>{ const na=+((/(\d)/.exec(a)||[])[1]||99), nb=+((/(\d)/.exec(b)||[])[1]||99); return na-nb; });
  if(!out.some(l=>/ref/i.test(l))) out.push("Refuerzo"); if(!out.some(l=>/unica/i.test(l))) out.push("Unica Dosis"); return out; }
function nDosisDe(label){ const d=norm(label||""); if(/ref/.test(d)) return "R"; if(/unica/.test(d)) return "U"; const m=/(\d)/.exec(d); return m?m[1]:""; }
const mismaVacuna=(a,b)=>!!(GR_DE[a]&&GR_DE[b]&&GR_DE[a].g===GR_DE[b].g);
