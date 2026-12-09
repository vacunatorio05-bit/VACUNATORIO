/* ===================== CENTRO DE SALUD (41, 55…) ===================== */
const CENTROS_BASE=[{id:"c41",corto:"Centro 41",nombre:"Centro de Salud N° 41",lugar:"B° Tres Cerritos"},{id:"c55",corto:"Centro 55",nombre:"Centro de Salud N° 55",lugar:"B° 17 de Octubre"}];
function centros(){ const a=S&&S.ajustes; return a&&Array.isArray(a.centros)&&a.centros.length?a.centros:CENTROS_BASE; }
function centroActualId(){ const a=(S&&S.ajustes)||{}; return a.centroActual||"c41"; }
function centroPorId(id){ return centros().find(c=>c.id===id)||CENTROS_BASE.find(c=>c.id===id)||{id,corto:"Centro "+id,nombre:"Centro "+id,lugar:""}; }
function quienAplicaDef(){ return (S&&S.ajustes&&S.ajustes.vacunador)||("Centro de Salud "+(centroActualId()==="c55"?"55":"41")); }
function estDefault(id){ const c=centroPorId(id||centroActualId()); return c.nombre+(c.lugar?" "+c.lugar:""); }
function centroDeTexto(t){ t=String(t||"").trim(); if(!t) return ""; const n=(/(\d+)/.exec(t)||[])[1]; return (centros().find(c=>c.id===t||norm(c.corto)===norm(t)||norm(c.nombre)===norm(t))||centros().find(c=>n&&(/(\d+)/.exec(c.corto)||[])[0]===n)||{}).id||""; }
(function(){ const h=document.getElementById("cab-centro"); if(h){ h.addEventListener("click",()=>abrirCentro(false)); h.addEventListener("keydown",e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); abrirCentro(false); } }); } })();
function pintarCentro(){ const h=document.getElementById("cab-centro"); if(!h) return; const c=centroPorId(centroActualId()); h.textContent=c.corto+(c.lugar?" "+c.lugar:""); document.title="Vacunatorio "+(c.lugar||c.corto); }
function centroMigrar(){ try{ if(!S||ROL!=="admin") return; S.ajustes=S.ajustes||{}; if(S.ajustes.centroMigrado) return; (S.pacientes||[]).forEach(p=>{ if(p&&!p.centroId) p.centroId="c41"; }); S.ajustes.centroMigrado=iso(new Date()); }catch(e){} }
function abrirCentro(primera){ const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"}); const act=centroActualId();
  c.append(el("p",{class:"muted"},primera?"¿En qué centro de salud estás? Elegilo una vez. Los pacientes que cargues desde ahora quedan con ese centro. Después lo cambiás tocando el título de arriba, o en Más.":"Los pacientes que cargues desde ahora quedan con el centro elegido. Los que ya estaban no cambian."));
  if(!esAdmin()){ c.append(el("p",{class:"small"},"Estás en: "+estDefault()+". El administrador puede cambiarlo.")); abrirOverlay("Centro de salud",c); return; }
  centros().forEach(ce=>{ c.append(el("button",{class:"btn"+(ce.id===act&&!primera?"":" ghost"),type:"button",style:"min-height:56px;text-align:left",onclick:()=>{ const ant=estDefault(); S.ajustes.centroActual=ce.id; S.ajustes.centroElegido=iso(new Date()); const ua=S.ajustes.establecimiento; if(!ua||ua===ant) { if(ua) S.ajustes.establecimiento=estDefault(ce.id); } save(); pintarCentro(); cerrarOverlay(); render(); toast("Centro: "+ce.corto); }},(ce.id===act?"✔ ":"")+ce.corto+(ce.lugar?" · "+ce.lugar:""))); });
  c.append(el("details",{},el("summary",{class:"small"},"✎ Cambiar nombres de los centros"),el("div",{class:"form",style:"margin-top:8px"},centros().map(ce=>el("div",{class:"full card",style:"padding:8px"},
    el("label",{},"Nombre corto",el("input",{value:ce.corto,onchange:e=>{ ce.corto=e.target.value.trim()||ce.corto; }})),el("label",{},"Nombre completo",el("input",{value:ce.nombre,onchange:e=>{ ce.nombre=e.target.value.trim()||ce.nombre; }})),el("label",{},"Lugar / barrio",el("input",{value:ce.lugar||"",onchange:e=>{ ce.lugar=e.target.value.trim(); }})))),
    el("button",{class:"btn ghost",type:"button",onclick:()=>{ S.ajustes.centros=centros().map(x=>Object.assign({},x)); save(); pintarCentro(); cerrarOverlay(); toast("Nombres guardados"); }},"Guardar nombres"))));
  abrirOverlay(primera?"¿En qué centro estás?":"Centro de salud",c); }
let FILTRO_CENTRO="todos";
function vPacientes(v){
  v.append(el("div",{class:"n4-hdr"},el("div",{class:"n4-lg"},luc("users")),el("div",{class:"n4-hd"},el("b",{},"Pacientes"),el("small",{},S.pacientes.length+" cargados"+(S.pacientes.some(p=>p.ejemplo)?" · incluye ejemplos":"")))));
  const bq=el("input",{id:"buscar",type:"search",placeholder:"Apellido, nombre o DNI",value:filtro,oninput:e=>{filtro=e.target.value; pintar();}});
  v.append(el("div",{class:"n4-bus"},el("label",{class:"n4-in"},luc("search"),bq),el("button",{class:"n4-pri",type:"button",onclick:()=>editarPaciente(null)},luc("user-plus"),el("span",{},"Nuevo"))));
  { const nd=docsDeCat("pacientes").length; const hs=[n4Tile("file-text","Documentos"+(nd?" ("+nd+")":""),()=>abrirDocs("pacientes")),n4Tile("scan-text","Desde foto",()=>dialogoCargaArchivo())];
    if(esAdmin()) hs.push(n4Tile("file-spreadsheet","Importar planilla",abrirImportarPacientes));
    if(esAdmin()&&S.pacientes.some(p=>p.ejemplo)){ const t=n4Tile("eraser","Borrar ejemplos",borrarEjemplos); t.classList.add("n4-peligro"); hs.push(t); }
    if(esAdmin()){ const t=n4Tile("trash-2","Borrar",borrarPacientes); t.classList.add("n4-peligro"); hs.push(t); }
    v.append(n4Grupo("Cargar y ordenar",el("div",{class:"n4-tg"},...hs))); }
  { const pc=panelCompletar(); if(pc) v.append(pc); }
  if(centros().length>1){ const sc=el("select",{id:"f-centro","aria-label":"Ver pacientes de",onchange:e=>{ FILTRO_CENTRO=e.target.value; pintar(); }},el("option",{value:"todos"},"Ver: todos los centros"),...centros().map(ce=>el("option",{value:ce.id,selected:FILTRO_CENTRO===ce.id},"Ver: "+ce.corto+" ("+S.pacientes.filter(x=>(x.centroId||"c41")===ce.id).length+")"))); sc.value=FILTRO_CENTRO; v.append(sc); }
  const cont=el("div"); v.append(cont);
  function pintar(){
    const f=filtro.trim().toLowerCase();
    const pal=norm(f).split(" ").filter(Boolean), fd=f.replace(/[.\s]/g,"");
    const l=S.pacientes.filter(p=>(FILTRO_CENTRO==="todos"||(p.centroId||"c41")===FILTRO_CENTRO)&&(!f)||(FILTRO_CENTRO==="todos"||(p.centroId||"c41")===FILTRO_CENTRO)&&(()=>{ const t=norm((p.apellido||"")+" "+(p.nombre||"")+" "+(p.dni||"")+" "+idBusq(p)); return pal.every(w=>t.includes(w))||(fd.length>=3&&/^\d+$/.test(fd)&&String(p.dni||"").replace(/\D/g,"").includes(fd)); })()).sort((a,b)=>nombreCompleto(a).localeCompare(nombreCompleto(b)));
    cont.replaceChildren(...(f?[respuestaVacunacion(l,f)]:[]), l.length? el("div",{class:"list"},l.slice(0,300).map(p=>filaPaciente(p,p.escuela?p.escuela+" "+p.curso:p.domicilio))) : (f?el("p",{class:"muted"},"No hay pacientes que coincidan."):vacioPacientes()));
    if(l.length>300) cont.append(el("p",{class:"small muted"},"Mostrando 300 de "+l.length+". Usá el buscador."));
  }
  pintar();
}

function abrirOverlay(titulo, cuerpo, acciones=[]){
  const o=$("#overlay"); o.replaceChildren(
    el("div",{class:"bar"},el("button",{class:"btn ghost sm",onclick:cerrarOverlay},"← Volver"),el("h2",{},titulo),...acciones),
    el("main",{},cuerpo));
  o.hidden=false; o.scrollTop=0; document.body.style.overflow="hidden";
  try{ agregarMicrofonos(o); }catch(e){}
  try{ tablasATarjetas(o); }catch(e){}
}
/* ---- Dictado por voz (reconocimiento de voz del navegador; en Chrome usa los servidores de Google) ---- */
const MESES_VOZ=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
function fechaDeVoz(t){ t=norm(t).replace(/ de /g," "); let d,mes,a,m=/\b(\d{1,2})\s*[\/\-\s]\s*(\d{1,2})\s*[\/\-\s]\s*(\d{4}|\d{2})\b/.exec(t);
  if(m){ d=+m[1]; mes=+m[2]; a=+m[3]; }
  else { m=/\b(\d{1,2})\s+([a-z]+)\s+(\d{4})\b/.exec(t); if(!m) return ""; d=+m[1]; mes=MESES_VOZ.findIndex(x=>norm(x)===m[2].replace("setiembre","septiembre"))+1; a=+m[3]; if(!mes) return ""; }
  if(a<100) a+=a>40?1900:2000; if(d<1||d>31||mes<1||mes>12) return ""; return a+"-"+String(mes).padStart(2,"0")+"-"+String(d).padStart(2,"0"); }
/* Dictado: pasa «cuatro tres siete» o «treinta y siete» a números y pone mayúsculas en nombres y calles. */
const VOZ_UN={cero:0,uno:1,una:1,un:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9};
const VOZ_DIEZ={diez:10,once:11,doce:12,trece:13,catorce:14,quince:15,dieciseis:16,diecisiete:17,dieciocho:18,diecinueve:19,veinte:20,veintiuno:21,veintidos:22,veintitres:23,veinticuatro:24,veinticinco:25,veintiseis:26,veintisiete:27,veintiocho:28,veintinueve:29};
const VOZ_DEC={treinta:30,cuarenta:40,cincuenta:50,sesenta:60,setenta:70,ochenta:80,noventa:90};
function numerosDeVoz(txt){ const t=norm(String(txt)).split(/\s+/).filter(x=>x&&x!=="con"&&x!=="guion"); let out=""; for(let i=0;i<t.length;i++){ const w=t[i];
    if(/^\d+$/.test(w)) out+=w; else if(w in VOZ_DEC){ if(t[i+1]==="y"&&t[i+2] in VOZ_UN){ out+=String(VOZ_DEC[w]+VOZ_UN[t[i+2]]); i+=2; } else out+=String(VOZ_DEC[w]); }
    else if(w in VOZ_DIEZ) out+=String(VOZ_DIEZ[w]); else if(w in VOZ_UN) out+=String(VOZ_UN[w]); }
  return out||String(txt).replace(/\D/g,""); }
function mayusculasDeVoz(txt){ return String(txt).replace(/(^|\s)([a-záéíóúñü])/g,(m,a,b)=>a+b.toUpperCase()); }
function agregarMicrofonos(raiz){
  if(!(S&&S.ajustes&&S.ajustes.micros)) return; // Apagado de fábrica (tapaban el texto). Se enciende en Más → «Mostrar micrófonos de dictado».
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition; if(!SR) return;
  raiz.querySelectorAll("input,textarea").forEach(inp=>{
    const t=(inp.getAttribute("type")||"text").toLowerCase(); if(!["text","search","tel","number",""].includes(t)||inp.closest(".voz-ok")||inp.id==="lock-pin"||inp.type==="password") return;
    const host=inp.parentElement; if(!host||host.classList.contains("vozwrap")||inp.hidden||inp.list&&false) return;
    const b=el("button",{type:"button",class:"mic","aria-label":"Dictar por voz",title:"Dictar por voz",onclick:ev=>{ ev.preventDefault(); ev.stopPropagation();
      const r=new SR(); r.lang="es-AR"; r.interimResults=false; r.maxAlternatives=1; r.continuous=false; b.classList.add("on"); b.textContent="⏺";
      const fin=()=>{ b.classList.remove("on"); b.textContent="🎤"; };
      r.onresult=e=>{ const txt=e.results[0][0].transcript.trim(); let val=txt;
        if(t==="date"||/nac|fecha/i.test(inp.id)||/dd\/mm/.test(inp.placeholder||"")){ const f=fechaDeVoz(txt); val=f?(t==="date"?f:fmt(f)):""; } else if(inp.inputMode==="numeric"||t==="tel"||t==="number"||/dni|tel/i.test(inp.id)) val=numerosDeVoz(txt);
        else if(inp.tagName==="TEXTAREA"&&inp.value) val=inp.value+" "+txt; else if(/apellido/i.test(inp.id)) val=txt.toUpperCase(); else if(/nombre|domicilio|calle|barrio|localidad|direccion|paciente/i.test(inp.id+" "+(inp.placeholder||"")+" "+(inp.getAttribute("aria-label")||""))) val=mayusculasDeVoz(txt);
        if(!val){ toast("No entendí «"+txt+"». Probá de nuevo."); return; } inp.value=val; inp.dispatchEvent(new Event("input",{bubbles:true})); inp.dispatchEvent(new Event("change",{bubbles:true})); toast("Dictado: "+val); };
      r.onerror=e=>{ fin(); toast(e.error==="not-allowed"?"Dale permiso al micrófono en el navegador":"No pude escuchar. Probá de nuevo."); }; r.onend=fin;
      try{ r.start(); }catch(_){ fin(); } }},"🎤");
    const w=el("span",{class:"vozwrap"}); inp.replaceWith(w); w.append(inp,b); });
}
function cerrarOverlay(){ $("#overlay").hidden=true; document.body.style.overflow=""; render(); }

function abrirPaciente(id){
  const p=S.pacientes.find(x=>x.id===id); if(!p) return;
  const r=resumen(p);
  const cuerpo=el("div",{style:"display:flex;flex-direction:column;gap:14px"});
  cuerpo.append(el("div",{class:"n4-hdr"},el("div",{class:"n4-lg"},luc("users")),el("div",{class:"n4-hd"},el("b",{},nombreCompleto(p)),el("small",{},[docTxt(p),edadTexto(edadMeses(p.nac))].filter(Boolean).join(" · ")))));
  cuerpo.append(el("div",{class:"card"},
    el("div",{},el("b",{},edadTexto(edadMeses(p.nac)))," · nació el "+fmt(p.nac)),
    el("div",{class:"small muted"},[docTxt(p),p.domicilio,p.barrio&&"B° "+p.barrio,p.telefono&&"Tel. "+p.telefono,p.tutor&&"Tutor: "+p.tutor,p.escuela&&(p.escuela+" "+(p.curso||"")),p.docente&&"Docente",p.verif].filter(Boolean).join(" · ")),
    etiquetasCond(p).length?el("div",{class:"chips"},etiquetasCond(p).map(t=>el("span",{class:"chip ex"},t))):el("div",{class:"small muted"},"Sin factores de riesgo cargados"),
    padronesDe(p).length?el("div",{class:"small",style:"margin-top:6px"},el("b",{},"Padrones: "),padronesDe(p).join(" · ")):null,
    (p.padrones||[]).length||p.control?el("div",{class:"small",style:"margin-top:6px"},el("b",{},"Control: "),controlTxt(p)," ",el("button",{type:"button",class:"btn ghost sm",onclick:()=>registrarControl(p,()=>abrirPaciente(p.id))},"✎ Anotar control")):null,
    el("div",{class:"chips"},
      el("span",{class:"chip bad"},r.atrasada.length+" atrasadas"),
      el("span",{class:"chip warn"},r.pendiente.length+" le tocan ahora"),
      el("span",{class:"chip ok"},r.ok+" aplicadas"))));
  cuerpo.append(el("div",{class:"small muted"},"Centro de salud: "+centroPorId(p.centroId||"c41").corto)); cuerpo.append(barraRapida({paciente:p}));
  cuerpo.append(el("button",{class:"btn big",onclick:()=>vacunarVarias(p)},"💉 Registrar vacuna"+(edadCampania(p)?" ("+(edadCampania(p)===5?"ingreso escolar: 4":"11 años: 3")+")":"")));
  if(p.escuela||p.autorizacion||(S.adjuntos||[]).some(a=>a.pacienteId===p.id)) cuerpo.append(cardAutorizacion(p));
  else cuerpo.append(el("details",{class:"card"},el("summary",{},"Autorización y documentos (foto)"),cardAutorizacion(p)));
  cuerpo.append(el("p",{class:"small muted"},"«Registrar vacuna» muestra todas las vacunas con sus listas desplegables de vacuna, dosis, lote y condición como en SISA. Abajo, «Registrar» carga una sola."));
  const lista=el("div",{class:"list"});
  let grupo=null;
  CAL.forEach(rule=>{
    const s=estadoDosis(p,rule);
    if(s.e==="nocorresponde") return;
    if(rule.grupo!==grupo){ grupo=rule.grupo; lista.append(el("div",{class:"group-h"},grupo)); }
    const etiqueta={ok:["ok","Aplicada"],atrasada:["bad","Atrasada"],pendiente:["warn","Le toca"],proxima:["","Pronto"],futura:["","Más adelante"],fuera:["","Pasó la edad"]}[s.e];
    let detalle = s.e==="ok" ? (s.cubierto?"Cubierta por la quíntuple": "El "+fmt(s.f)+(s.vence?" · vence "+fmt(s.vence):"")) : s.due? "Desde el "+fmt(s.due) : "";
    const reg=ultimoRegistro(p,rule.id);
    if(s.e==="ok" && reg && (reg.lote||reg.vacunador)) detalle+=" · "+[reg.lote&&"Lote "+reg.lote,reg.vacunador].filter(Boolean).join(" · ");
    const aplicada=!!(p.aplicadas||{})[rule.id];
    const btn=el("button",{class:"btn sm "+(aplicada?"ghost":""),onclick:()=>registrarAplicacion(p,rule)},aplicada?(rule.tipo?"Nueva dosis":"Ver / editar"):"Registrar");
    lista.append(el("div",{class:"dose"},
      el("div",{},el("div",{},el("b",{},rule.vac)," · "+rule.dosis),el("div",{class:"when"},el("span",{class:"chip "+etiqueta[0]},etiqueta[1])," ",detalle)),
      btn));
  });
  cuerpo.append(lista);
  cuerpo.append(el("details",{class:"card"},el("summary",{},"Revisar sus vacunas en SISA / NomiVac, Acuario o SAFESA"),el("p",{class:"small muted"},"Abre la página oficial; entrás con tu usuario. La app no guarda claves."),botonesSistemas()));
  const hist=(p.historial||[]).slice().sort((a,b)=>a.fecha<b.fecha?1:-1);
  cuerpo.append(el("details",{class:"card"},el("summary",{},"Aplicaciones previas ("+hist.length+" con detalle)"),
    hist.length? el("div",{class:"tbl-wrap"},el("table",{},el("tr",{},["Fecha","Vacuna (SISA)","Dosis","Esquema / condición","Lote","SISA","Acuario","Vacunador/a"].map(h=>el("th",{},h))),
      hist.map(h=>{const r=regla(h.dosis)||{id:h.dosis,vac:h.dosis,dosis:""}; return el("tr",{},[fmt(h.fecha),nombreSisa(r,p,h.fecha),dosisSisa(r)+(h.nDosis?" · N° "+(h.nDosis==="R"?"refuerzo":h.nDosis):""),condNueva(h.condicion),h.lote,h.pasado?"✓":"falta",h.pasadoAcu?"✓":"falta",h.vacunador].map(x=>el("td",{},x||"—")));})))
    : el("p",{class:"small muted"},"Todavía no hay aplicaciones registradas con lote y vacunador.")));
  { const pe=(p.historial||[]).filter(h=>(!h.pasado||!h.pasadoAcu)&&!(h.obs||"").startsWith("Importado")).sort((x,y)=>x.fecha<y.fecha?1:-1)[0];
    cuerpo.append(n4Grupo("Carnet y constancia",
      n4Row("scroll-text","Carnet de vacunación","Se genera en PDF para compartir o imprimir",()=>carnetPDF(p)),
      n4Row("file-text","Constancia de vacunación","PDF o texto por WhatsApp o mail",()=>constanciaDialogo(p))));
    cuerpo.append(n4Grupo("Datos y control",
      n4Row("user-plus","Editar datos","Nombre, DNI, domicilio, factores de riesgo",()=>editarPaciente(p.id)),
      n4Row("map-pin","Registrar visita","Domicilio, motivo y resultado",()=>nuevaVisita(null,p)),
      n4Row("search","Revisar y cruzar datos","Compara con lo que cargaste en otros lados",()=>revisionPaciente(p)),
      n4Row("clipboard-list","Datos para NomiVac","Para copiar y pegar en el sistema oficial",()=>guiaPacienteSisa(p)),
      pe?n4Row("database-backup","Cargar en NomiVac / Acuario","Hay aplicaciones sin pasar",()=>guiaCarga(p,pe.fecha,pe.pasado?"acu":"sisa"),{t:"falta",c:"a"}):null,
      p.telefono&&r.faltan?n4RowA("phone","Avisar por WhatsApp","Le faltan vacunas",linkWhatsApp(p,r)):null,
      p.lat!=null?n4RowA("map-pin","Cómo llegar","Abre el mapa","https://www.google.com/maps/dir/?api=1&destination="+p.lat+","+p.lng):null));
    cuerpo.append(el("div",{class:"toolbar"},el("button",{class:"btn danger",onclick:()=>confirmarBorrar(p)},"Borrar paciente"))); }
  abrirOverlay(nombreCompleto(p), cuerpo);
}

// Borrar pacientes eligiéndolos de una lista con buscador (solo administrador, con confirmación y PIN)
function borrarPacientes(sel){
  if(!soloAdmin("borrar pacientes")) return;
  sel=sel||new Set(); let f="", soloCarga=false;
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"}); const cont=el("div"); const btn=el("button",{class:"btn danger",disabled:true}); const hay=el("p",{class:"small muted"});
  const lista=()=>{ const q=norm(f), qd=f.replace(/\D/g,""); return S.pacientes.filter(p=>(!soloCarga||p.cargaRapida)&&(!f||norm(p.apellido+" "+p.nombre+" "+idBusq(p)).includes(q)||(qd.length>=3&&(p.dni||"").includes(qd)))).sort((a,b)=>nombreCompleto(a).localeCompare(nombreCompleto(b))); };
  const cuenta=()=>{ btn.disabled=!sel.size; btn.textContent=sel.size?"Borrar "+sel.size+(sel.size===1?" paciente":" pacientes"):"Marcá los que querés borrar"; };
  function pintar(){ const l=lista(); const vis=l.slice(0,200);
    cont.replaceChildren(vis.length?el("div",{class:"list"},vis.map(p=>el("label",{class:"row check",style:"cursor:pointer"},el("input",{type:"checkbox",checked:sel.has(p.id),onchange:e=>{ e.target.checked?sel.add(p.id):sel.delete(p.id); cuenta(); }}),el("div",{class:"main"},el("div",{class:"name"},nombreCompleto(p).trim()||"(sin nombre)"),el("div",{class:"small muted"},"DNI "+(p.dni||"—")+(p.nac?" · nac. "+fmt(p.nac):"")+(p.escuela?" · "+p.escuela:"")+(p.cargaRapida?" · cargado por archivo el "+fmt(p.cargaRapida):"")))))):el("p",{class:"muted"},"No hay pacientes que coincidan."));
    hay.textContent=l.length>200?"Mostrando 200 de "+l.length+". Escribí más letras para achicar la lista.":l.length+" pacientes en la lista"; return l; }
  const buscador=el("input",{type:"search",placeholder:"Buscar por apellido, nombre o DNI",oninput:e=>{ f=e.target.value; pintar(); }});
  btn.onclick=()=>{ const quienes=S.pacientes.filter(p=>sel.has(p.id)); const c2=el("div",{class:"card"},el("p",{},"¿Seguro que querés borrar "+(quienes.length===1?"a ":"a estos "+quienes.length+" pacientes? ")+(quienes.length===1?nombreCompleto(quienes[0])+". ":"")+"Van a la papelera de la app, con sus vacunas: no se pierden."),
      quienes.length>1?el("ul",{class:"small"},quienes.slice(0,10).map(p=>el("li",{},nombreCompleto(p)+" · "+(docTxt(p)||"DNI —"))),quienes.length>10?el("li",{},"y "+(quienes.length-10)+" más"):null):null,
      el("div",{class:"toolbar"},el("button",{class:"btn danger",onclick:()=>pedirPinAdmin(()=>{ Almacen.deleteMany("pacientes",[...sel]); cerrarOverlay(); toast(quienes.length+(quienes.length===1?" paciente borrado":" pacientes borrados")+" (van a la papelera)"); },"Borrar pacientes")},"Sí, borrar"),el("button",{class:"btn ghost",onclick:()=>borrarPacientes(sel)},"Cancelar")));
    abrirOverlay("Confirmar borrado",c2); };
  c.append(el("p",{class:"muted"},"Buscá y marcá los pacientes que querés borrar. Antes de borrar te pido confirmar."),buscador,
    el("label",{class:"check"},el("input",{type:"checkbox",onchange:e=>{ soloCarga=e.target.checked; pintar(); }}),"Mostrar solo los que cargué desde foto, captura o archivo"),
    el("div",{class:"toolbar"},el("button",{class:"btn ghost sm",onclick:()=>{ lista().slice(0,200).forEach(p=>sel.add(p.id)); pintar(); cuenta(); }},"Marcar todos los que se ven"),el("button",{class:"btn ghost sm",onclick:()=>{ sel.clear(); pintar(); cuenta(); }},"Desmarcar todos")),
    hay,cont,btn);
  pintar(); cuenta(); abrirOverlay("Borrar pacientes",c);
}
function confirmarBorrar(p){
  if(!soloAdmin("borrar pacientes")) return;
  const c=el("div",{class:"card"},el("p",{},"¿Seguro que querés borrar a "+nombreCompleto(p)+"? Va a la papelera de la app (con sus vacunas), no se pierde."),
    el("div",{class:"toolbar"},el("button",{class:"btn danger",onclick:()=>pedirPinAdmin(()=>{Almacen.delete("pacientes",p.id); cerrarOverlay(); toast("Paciente borrado (va a la papelera)");},"Borrar paciente")},"Sí, borrar"),el("button",{class:"btn ghost",onclick:()=>abrirPaciente(p.id)},"Cancelar")));
  abrirOverlay("Borrar paciente",c);
}
function fechaTexto(inp){ // escribe 15032019 y queda 15/03/2019
  const d=inp.value.replace(/\D/g,"").slice(0,8); let t=d; if(d.length>4) t=d.slice(0,2)+"/"+d.slice(2,4)+"/"+d.slice(4); else if(d.length>2) t=d.slice(0,2)+"/"+d.slice(2); inp.value=t; }
/* ===================== PADRONES (A1): etiquetas por persona. Lista editable en Ajustes (S.ajustes.padronEtiquetas); en cada paciente: p.padrones (ids) y p.padronOtro ===================== */
const PADRON_BASE=[{id:"hipertension",n:"Hipertensión"},{id:"diabetes",n:"Diabetes"},{id:"asma",n:"Asma"},{id:"epoc",n:"EPOC"},{id:"obesidad",n:"Obesidad"},{id:"embarazo",n:"Embarazo"},{id:"puerperio",n:"Puérpera"},{id:"inmunosuprimido",n:"Inmunosuprimido"},{id:"otra",n:"Otra (especificar)"}];
function padronCatalogo(){ const a=S.ajustes=S.ajustes||{}; if(!Array.isArray(a.padronEtiquetas)||!a.padronEtiquetas.length) a.padronEtiquetas=PADRON_BASE.map(x=>Object.assign({},x)); if(!a.padronPuerperio){ a.padronPuerperio=1; if(!a.padronEtiquetas.some(x=>x.id==="puerperio")){ const i=a.padronEtiquetas.findIndex(x=>x.id==="otra"); a.padronEtiquetas.splice(i<0?a.padronEtiquetas.length:i,0,{id:"puerperio",n:"Puérpera"}); } } return a.padronEtiquetas; }
function padronNombre(id){ const t=padronCatalogo().find(x=>x.id===id); return t?t.n:id; }
function padronesAuto(p){ const out=[]; if(p.tipoPac==="alumno"||(!p.tipoPac&&p.escuela&&!p.docente)) out.push("Alumno"+(p.escuela?" · "+p.escuela:"")); if(p.tipoPac==="docente"||p.tipoPac==="personal") out.push((p.tipoPac==="docente"?"Docente":"Personal de escuela")+(p.escuela?" · "+p.escuela:"")); if(p.tipoPac==="adulto") out.push("Adulto mayor"+(p.geriatrico?" · "+p.geriatrico:"")); return out; }
function padronesDe(p){ const out=padronesAuto(p); (p.padrones||[]).forEach(id=>{ out.push(id==="otra"&&p.padronOtro?"Otra: "+p.padronOtro:padronNombre(id)); }); return out; }
function padronUI(sel,p){
  const caja=el("div",{class:"chips",style:"gap:6px"}); const otroIn=el("input",{id:"p-padronOtro",placeholder:"Especificar cuál",value:p.padronOtro||"",autocomplete:"off"}); const otroLab=el("label",{class:"full",hidden:true},"Especificar",otroIn,el("span",{class:"small muted"},"Escribí cuál es el padrón. Ej.: celíaco, trasplantado, hemodiálisis."));
  function pintar(){ caja.replaceChildren(...padronCatalogo().map(t=>{ const on=sel.has(t.id); return el("button",{type:"button",class:"chip"+(on?" ex":""),style:"min-height:36px;cursor:pointer;border:1px solid var(--line,#8884)","aria-pressed":on?"true":"false",onclick:()=>{ if(sel.has(t.id)) sel.delete(t.id); else sel.add(t.id); pintar(); }},(on?"✔ ":"")+t.n); })); otroLab.hidden=!sel.has("otra"); }
  function editar(){ const L=padronCatalogo(); const cuerpo=el("div",{style:"display:flex;flex-direction:column;gap:8px"}); const nuevo=el("input",{placeholder:"Nueva etiqueta (ej.: Celíaco)",autocomplete:"off"});
    const lista=el("div",{style:"display:flex;flex-direction:column;gap:6px"});
    function rep(){ lista.replaceChildren(...L.map(t=>el("div",{class:"row",style:"align-items:center"},el("div",{class:"main"},t.n),t.id==="otra"?el("span",{class:"small muted"},"fija"):el("button",{type:"button",class:"btn ghost sm",onclick:()=>{ const i=L.findIndex(x=>x.id===t.id); if(i>=0) L.splice(i,1); sel.delete(t.id); save(); rep(); pintar(); }},"Sacar")))); }
    rep(); cuerpo.append(el("p",{class:"small muted"},"Agregá o sacá etiquetas. Sacar una de la lista no se la quita a quien ya la tiene cargada."),lista,el("div",{class:"toolbar"},nuevo,el("button",{type:"button",class:"btn",onclick:()=>{ const n=nuevo.value.trim(); if(!n) return; if(L.some(x=>x.n.toLowerCase()===n.toLowerCase())){ toast("Esa etiqueta ya está"); return; } let id="e"+Date.now().toString(36); L.splice(Math.max(0,L.findIndex(x=>x.id==="otra")),0,{id,n}); save(); nuevo.value=""; rep(); pintar(); }},"Agregar"))); abrirSheet("Etiquetas de padrón",cuerpo); }
  pintar(); const auto=padronesAuto(p);
  return {nodo:el("details",{class:"full",open:sel.size>0},el("summary",{},"📋 Padrones (etiquetas)"),el("div",{class:"form",style:"margin-top:10px"},auto.length?el("div",{class:"full small muted"},"Según el tipo de paciente: "+auto.join(", ")+"."):null,el("div",{class:"full small muted"},"Tocá las que correspondan."),caja,otroLab,el("button",{type:"button",class:"btn ghost sm",style:"align-self:flex-start",onclick:editar},"✎ Editar la lista de etiquetas"))),otroIn:()=>otroIn.value.trim()}; }
/* Condición del paciente en listas desplegables (reemplaza las casillas): tipo → detalle → «Agregar». Guarda en p.embarazada / p.grupos / p.riesgos / p.calendario */
function condPacienteUI(ce,p,alCambiar){
  const TIPOS=[["calendario","Calendario"],["riesgo","Factor de riesgo"],["embarazada","Embarazada"],["puerpera","Puérpera"],["personal","Personal"],["otros","Otros"]];
  const det=t=>t==="riesgo"?RIESGOS.map(r=>["r:"+r[0],r[1].split(" (")[0]+(r[2]?"":" (se anota, no suma vacunas)")]):t==="personal"?[["g:personal_salud","Personal de salud"],["g:ps_lactantes","Personal de salud que atiende menores de 1 año"],["g:estrategico","Personal esencial / estratégico / seguridad"]]:t==="otros"?[["g:manipula","Manipula alimentos, limpieza en salud/educación o cloacas"],["g:conv_prematuro","Conviviente de prematuro menor de 1500 g (hasta 6 meses)"]]:[];
  const nombre=k=>{ if(k==="emb") return "Embarazada"; if(k[0]==="r") return ((RIESGOS.find(r=>r[0]===k.slice(2))||[0,k])[1]).split(" (")[0]; return ((GRUPOS_P.find(g=>g[0]===k.slice(2))||[0,k])[1]); };
  const tsel=el("select",{"aria-label":"Tipo de condición"},el("option",{value:""},"Elegí el tipo…"),TIPOS.map(([k,t])=>el("option",{value:k},t)));
  const dsel=el("select",{"aria-label":"Detalle de la condición",hidden:true});
  const csel=el("select",{"aria-label":"Calendario regular o atrasado",hidden:true},el("option",{value:"Regular"},"Regular (se coloca según su edad)"),el("option",{value:"Atrasado"},"Atrasado (fuera de su edad de administración)"));
  csel.value=ce.cal; csel.addEventListener("change",()=>{ ce.cal=csel.value; alCambiar(); });
  const btn=el("button",{type:"button",class:"btn ghost sm",hidden:true},"➕ Agregar");
  const chips=el("div",{class:"chips"}); const ayuda=el("div",{class:"small muted"});
  const claves=()=>[...(ce.emb?["emb"]:[]),...[...ce.grupos].map(k=>"g:"+k),...[...ce.riesgos].map(k=>"r:"+k)];
  const quitar=k=>{ if(k==="emb") ce.emb=false; else if(k[0]==="g") ce.grupos.delete(k.slice(2)); else ce.riesgos.delete(k.slice(2)); pintar(); alCambiar(); };
  const pintar=()=>{ chips.replaceChildren(...claves().map(k=>el("span",{class:"chip ex"},nombre(k)+" ",el("button",{type:"button",class:"btn ghost sm","aria-label":"Quitar",onclick:()=>quitar(k)},"✕")))); };
  const poner=k=>{ if(k==="emb") ce.emb=true; else if(k[0]==="g") ce.grupos.add(k.slice(2)); else ce.riesgos.add(k.slice(2)); pintar(); alCambiar(); };
  tsel.addEventListener("change",()=>{ const t=tsel.value; csel.hidden=t!=="calendario";
    if(t==="embarazada"){ poner("emb"); tsel.value=""; ayuda.textContent=""; dsel.hidden=true; btn.hidden=true; return; }
    if(t==="puerpera"){ poner("g:puerpera"); tsel.value=""; ayuda.textContent=""; dsel.hidden=true; btn.hidden=true; return; }
    const ops=det(t); dsel.hidden=!ops.length; btn.hidden=!ops.length; dsel.replaceChildren(el("option",{value:""},"Elegí…"),...ops.map(([v,l])=>el("option",{value:v},l)));
    ayuda.textContent=t==="calendario"?"Regular: se vacuna a la edad que le toca. Atrasado: se vacuna fuera de su edad de administración.":t==="riesgo"?"Podés agregar varios factores.":""; });
  btn.addEventListener("click",()=>{ if(!dsel.value){ toast("Elegí una opción de la lista"); return; } poner(dsel.value); dsel.value=""; });
  pintar();
  return el("div",{class:"full card",style:"display:flex;flex-direction:column;gap:8px"},el("b",{},"Condición del paciente"),
    el("label",{},"Tipo",tsel),csel,el("label",{hidden:false,style:"display:contents"},dsel),btn,ayuda,chips,
    el("input",{id:"p-riesgoOtro",placeholder:"Otra enfermedad (opcional)",value:p.riesgoOtro||""}));
}
function editarPaciente(id, base){
  if(id&&!soloAdmin("modificar los datos de un paciente ya cargado")) return;
  const p = id? S.pacientes.find(x=>x.id===id) : Object.assign({id:uid(),apellido:"",nombre:"",dni:"",nac:"",sexo:"",domicilio:"",telefono:"",escuela:"",curso:"",embarazada:false,aplicadas:{}},base||{});
  const campo=(k,t,attrs={},full)=>el("label",{class:full?"full":""},t,el("input",Object.assign({id:"p-"+k,value:p[k]||""},attrs)));
  const edadInfo=el("span",{class:"small muted",id:"p-edad"});
  const fechaIn=el("input",{id:"p-nac",inputmode:"numeric",placeholder:"dd/mm/aaaa",autocomplete:"off",value:p.nac?fmt(p.nac):"",required:true,
    oninput:e=>{ fechaTexto(e.target); try{ if(e.target.value.length===10||e.target.value.length<10) pintarVac(); }catch(_){} const f=fechaDesde(e.target.value); edadInfo.textContent= (e.target.value.length===10&&f&&f<=iso(hoy))? "Edad: "+edadTexto(edadMeses(f)) : ""; edadInfo.className=edadInfo.textContent?"small fecha-ok":"small muted"; }});
  const dniIn=el("input",{id:"p-dni",inputmode:"numeric",value:p.dni||"",placeholder:"Solo números",autocomplete:"off",oninput:e=>{ e.target.value=e.target.value.replace(/\D/g,""); const ex=!id&&e.target.value.length>=7&&S.pacientes.find(x=>x.dni===e.target.value); aviso.hidden=!ex; if(ex){ aviso.replaceChildren("Ya está cargado: "+nombreCompleto(ex)+". ",el("button",{class:"btn sm",type:"button",onclick:()=>abrirPaciente(ex.id)},"Abrir ficha")); } }});
  const aviso=el("div",{class:"full note",hidden:true});
  const mas=el("details",{class:"full",open:!!id||!!p.escuela},el("summary",{},"Más datos (opcional)"),el("div",{class:"form",style:"margin-top:10px"},
    el("label",{},"Tipo de documento",el("select",{id:"p-tipodoc"},["DNI","Pasaporte","Cédula extranjera","Sin documento"].map(t=>el("option",{value:t,selected:(p.tipodoc||"DNI")===t},t)))),
    el("label",{},"Sexo",el("select",{id:"p-sexo"},...[["","—"],["F","Femenino"],["M","Masculino"],["X","X / otro"]].map(([k,t])=>el("option",{value:k,selected:p.sexo===k},t)))),
    campo("telefono","Teléfono",{inputmode:"tel"}),
    el("label",{class:"full"},"Domicilio y barrio",el("input",{id:"p-domicilio",value:[p.domicilio,(p.barrio&&!String(p.domicilio||"").toLowerCase().includes(String(p.barrio).toLowerCase()))?"B° "+p.barrio:""].filter(Boolean).join(", "),placeholder:"Calle, número y barrio. Ej.: Pasaje La Tablada 167, B° Villa Belgrano",autocomplete:"off"})),
    campo("tutor","Madre, padre o tutor",{}),
    campo("curso","Curso / grado",{placeholder:"Ej.: 1° grado A"}),
    el("label",{},"¿Cómo se verificaron sus vacunas?",el("select",{id:"p-verif"},VERIF.map(x=>el("option",{value:x,selected:(p.verif||"")===x},x||"— sin revisar —")))),
    el("datalist",{id:"escuelas-list"},[...new Set(S.pacientes.map(x=>x.escuela).filter(Boolean))].map(e=>el("option",{value:e})))));
  const TIPOS_PAC=[["alumno","Alumno"],["area","Paciente del área de responsabilidad (visita domiciliaria)"],["docente","Docente"],["personal","Personal de escuela"],["adulto","Adulto mayor (geriátrico / residencia)"],["otro","Otro"]];
  const tipoIni=p.tipoPac||(id||p.escuela||p.docente?(p.docente?"docente":p.escuela?"alumno":"area"):"");
  const escSel=selInstitucion("p-escuela","escuela",p.escuela||"","Escuela","escuelas"), geriSel=selInstitucion("p-geriatrico","geriatrico",p.geriatrico||"","Geriátrico","geriátricos"); const escIn=escSel.sel;
  const espIn=el("input",{id:"p-tipoOtro",placeholder:"Especificar",value:p.tipoOtro||"",autocomplete:"off"});
  const escLab=escSel.nodo, geriLab=geriSel.nodo; escLab.hidden=true; geriLab.hidden=true; const espLab=el("label",{class:"full",hidden:true},"Especificar",espIn,el("span",{class:"small muted"},"Escribí qué tipo de paciente es. Ej.: personal de salud, embarazada, trabajador de un comedor, persona en situación de calle."));
  const tipoSel=el("select",{id:"p-tipopac",required:true,onchange:()=>cond()},el("option",{value:""},"— Elegí el tipo de paciente —"),...TIPOS_PAC.map(([k,t])=>el("option",{value:k,selected:tipoIni===k},t)));
  function cond(){ const t=tipoSel.value; const conEsc=["alumno","docente","personal"].includes(t); escLab.hidden=!conEsc; escIn.required=conEsc; const conGeri=t==="adulto"; geriLab.hidden=!conGeri; geriSel.sel.required=conGeri; espLab.hidden=t!=="otro"; espIn.required=t==="otro"; }
  let otro=false;
  const ce={emb:!!p.embarazada,grupos:new Set(p.grupos||[]),riesgos:new Set(p.riesgos||[]),cal:p.calendario||"Regular"};
  const vacBox=el("div",{style:"margin-top:10px"}); const fap=el("input",{type:"date",id:"p-fap",value:iso(hoy),max:iso(hoy)}); let grid=null;
  function pintarVac(){ const nac=fechaDesde(fechaIn.value);
    if(!nac||fechaIn.value.length<10){ grid=null; vacBox.replaceChildren(el("p",{class:"small muted"},"Escribí la fecha de nacimiento y acá elegís condición, vacuna y dosis de las listas.")); return; }
    const t=Object.assign({},p,{nac,aplicadas:p.aplicadas||{},embarazada:ce.emb,grupos:[...ce.grupos],riesgos:[...ce.riesgos],calendario:ce.cal});
    grid=gridVacunas(t,{fecha:()=>fap.value});
    vacBox.replaceChildren(el("label",{class:"small",style:"display:flex;flex-direction:column;max-width:14em;margin-bottom:8px"},"Fecha de aplicación",fap),grid.node); grid.revisar(); }
  fap.addEventListener("change",()=>grid&&grid.revisar());
  const padSel=new Set(p.padrones||[]); const padUI=padronUI(padSel,p);
  const form=el("form",{class:"form card"},
    el("label",{class:"full"},"Tipo de paciente *",tipoSel), el("label",{class:"full"},"Centro de salud",el("select",{id:"p-centro"},centros().map(ce=>el("option",{value:ce.id,selected:(p.centroId||centroActualId())===ce.id},ce.corto+(ce.lugar?" · "+ce.lugar:""))))), escLab, geriLab, espLab,
    el("label",{},"DNI (si no tiene, dejalo vacío)",dniIn), aviso,
    el("div",{class:"full small muted",id:"p-idnota"},p.idInt?("ID propio: "+p.idInt+(p.dni?" (antes de tener DNI). El historial se mantiene.":". Cuando tenga DNI, escribilo arriba: se conserva todo el historial.")):"Sin DNI: al guardar se le asigna un ID propio (por ejemplo SD-0001)."),
    campo("apellido","Apellido",{required:true,autocapitalize:"characters",autocomplete:"off"}),
    campo("nombre","Nombre",{required:true,autocapitalize:"words",autocomplete:"off"}),
    el("label",{},"Fecha de nacimiento",fechaIn,edadInfo),
    condPacienteUI(ce,p,()=>{ if(grid&&!grid.seleccion().length) pintarVac(); }),
    padUI.nodo,
    mas,
    el("details",{class:"full",id:"p-vacdet"},el("summary",{},"💉 Registrar vacunas aplicadas ahora (opcional)"),vacBox),
    el("div",{class:"full toolbar"},el("button",{class:"btn",type:"submit",onclick:()=>{otro=false;}},"Guardar"),
      !id?el("button",{class:"btn ghost",type:"submit",onclick:()=>{otro=true;}},"Guardar y cargar otro"):null));
  form.addEventListener("submit",e=>{
    e.preventDefault();
    const nac=fechaDesde(fechaIn.value); if(!nac||nac>iso(hoy)){ toast("Revisá la fecha de nacimiento (dd/mm/aaaa)"); fechaIn.focus(); return; }
    ["apellido","nombre","tipodoc","dni","sexo","telefono","domicilio","tutor","escuela","curso","verif"].forEach(k=>p[k]=form.querySelector("#p-"+k).value.trim()); p.barrio=""; p.tipoPac=tipoSel.value; p.centroId=form.querySelector("#p-centro").value||centroActualId(); p.geriatrico=p.tipoPac==="adulto"?form.querySelector("#p-geriatrico").value.trim():""; p.docente=p.tipoPac==="docente"||p.tipoPac==="personal"; p.tipoOtro=p.tipoPac==="otro"?espIn.value.trim():""; if(!["alumno","docente","personal"].includes(p.tipoPac)) p.escuela=p.escuela||"";
    p.apellido=p.apellido.toUpperCase(); p.nac=nac;
    p.embarazada=ce.emb; p.calendario=ce.cal;
    p.grupos=[...ce.grupos];
    p.riesgos=[...ce.riesgos];
    p.riesgoOtro=form.querySelector("#p-riesgoOtro").value.trim();
    p.padrones=[...padSel]; p.padronOtro=padSel.has("otra")?padUI.otroIn():"";
    if(!id){ const dup=p.dni&&S.pacientes.find(x=>x.dni===p.dni); if(dup){ toast("Ya hay un paciente con ese DNI"); return; } Almacen.alta("pacientes",p); }
    let nv=0; if(grid){ const f=fap.value||iso(hoy); p.historial=p.historial||[]; p.aplicadas=p.aplicadas||{};
      grid.seleccion().forEach(x=>{ if(p.historial.some(h=>h.dosis===x.rule.id&&h.fecha===f)) return; p.historial.push(registroDe(p,x,f,{})); recalcular(p,x.rule.id); nv++; }); }
    save();
    if(nv) toast("Guardado con "+nv+" vacuna(s) registradas. Acordate de cargarlas en SISA y Acuario.");
    if(otro){ toast("Guardado: "+nombreCompleto(p)); editarPaciente(null,{escuela:p.escuela,curso:p.curso,domicilio:""}); return; }
    toast("Guardado"); if(base&&base.alGuardar){ base.alGuardar(p); return; } abrirPaciente(p.id);
  });
  abrirOverlay(id?"Editar paciente":"Nuevo paciente",id?form:el("div",{style:"display:flex;flex-direction:column;gap:12px"},botonCarga({escuela:base&&base.escuela||"",curso:base&&base.curso||"",alTerminar:base&&base.alGuardar},"📥 Cargar los datos desde foto, captura, Excel, Word o PDF"),form));
  if(!id) setTimeout(()=>dniIn.focus(),60);
  cond(); if(p.nac) fechaIn.dispatchEvent(new Event("input")); else pintarVac();
}

function linkWhatsApp(p,r){
  let t=String(p.telefono).replace(/\D/g,""); if(t.startsWith("0")) t=t.slice(1); if(t.startsWith("54")) t=t.slice(2); if(t.startsWith("9")) t=t.slice(1);
  t=t.replace(/^(\d{3,4})15/,"$1"); // quita el 15 del celular
  const lista=[...r.atrasada,...r.pendiente].map(x=>x.vac+" ("+x.dosis+")").join(", ");
  const msg="Hola, le escribimos del Vacunatorio del "+(S.ajustes.establecimiento||estDefault())+". "+(p.nombre||"")+" "+(p.apellido||"")+" tiene vacunas pendientes: "+lista+". Puede acercarse con el carnet y el DNI. ¡Gracias!";
  return "https://wa.me/549"+t+"?text="+encodeURIComponent(msg);
}

