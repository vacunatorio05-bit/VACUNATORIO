/* ===================== PESTAÑA: ESCUELAS ===================== */
const VERIF=["","Presentó carnet","No tiene carnet","Revisado en SISA / NomiVac","Revisado en Acuario","Revisado en SAFESA"];
const CAMP={5:["tv2","tv_esc","dtp_esc","ipv_esc","varic2"],11:["dtpa11","vph","mening11"]};
const ESC={vista:"alumnos",escuela:"",cohorte:"",estado:"",q:"",anio:null};
const anioNac=p=>p.nac?+p.nac.slice(0,4):null;
function listaEscuelas(){ return [...new Set([...S.pacientes.map(x=>x.escuela),...(S.adjuntos||[]).map(x=>x.escuela)].filter(Boolean))].sort(); }
function anioCampania(){ return ESC.anio || (hoy.getMonth()>=9? hoy.getFullYear()+1 : hoy.getFullYear()); }
function faltanCampania(p,edad){ const ap=p.aplicadas||{}; return CAL.filter(r=>CAMP[edad].includes(r.id)&&!ap[r.id]&&!["ok","nocorresponde","fuera"].includes(estadoDosis(p,r).e)); }
function edadCampania(p){ const y=anioNac(p), a=anioCampania(); return y===a-5?5:y===a-11?11:null; }
function filaAlumno(p,c){
  const ed=edadCampania(p); const fc=ed?faltanCampania(p,ed):[]; const ap=p.aplicadas||{}; const r=resumen(p);
  const est=p.esquema==="completo"?["ok","Esquema completo"]:p.esquema==="incompleto"?["bad","Faltan"+(p.faltanTxt?": "+p.faltanTxt:"")]:r.faltan?["bad","Le faltan "+r.faltan]:["ok","Al día"];
  const au=(p.autorizacion||{}).estado; const fotos=(S.adjuntos||[]).filter(a=>a.pacienteId===p.id).length;
  return el("button",{class:"row",onclick:()=>formAlumno(p.id)},el("div",{class:"main"},
    el("div",{class:"name"},nombreCompleto(p)),
    el("div",{class:"small muted"},[docTxt(p),p.nac?fmt(p.nac)+" ("+edadTexto(edadMeses(p.nac))+")":"sin fecha de nac.",p.domicilio,p.barrio&&"B° "+p.barrio,p.telefono&&"Tel. "+p.telefono,p.tutor&&"Tutor: "+p.tutor].filter(Boolean).join(" · ")),
    el("div",{class:"chips"},el("span",{class:"chip "+est[0]},est[1]),
      ed?CAL.filter(x=>CAMP[ed].includes(x.id)).map(x=>el("span",{class:"chip "+(ap[x.id]?"ok":"warn")},(ap[x.id]?"✓ ":"✗ ")+x.vac.split(" (")[0])):null,
      el("span",{class:"chip "+(au==="si"?"ok":au==="no"?"bad":"")},au==="si"?"Autorizó":au==="no"?"No autorizó":"Autorización pendiente"),fotos?el("span",{class:"chip ex"},"📷 "+fotos):null,
      el("span",{class:"chip "+(p.verif?"ex":"")},p.verif||"Sin revisar carnet"))),
    el("span",{class:"badge "+(est[0]==="ok"?"ok":"bad")},est[0]==="ok"?"✓":(fc.length||r.faltan||"!")));
}
function faltaAlumno(p){ if(p.esquema==="completo") return false; if(p.esquema==="incompleto") return true; const e=edadCampania(p); return resumen(p).faltan>0 || (e?faltanCampania(p,e).length>0:false); }

function vEscuelas(v){
  const docs=S.pacientes.filter(p=>p.docente&&p.escuela!==undefined);
  v.append(el("div",{class:"n4-hdr"},el("div",{class:"n4-lg"},luc("school")),el("div",{class:"n4-hd"},el("b",{},"Escuelas"),el("small",{},"Alumnos y docentes"))));v.append(el("div",{class:"toolbar"},btnDocs("escuelas")));
  v.append(el("input",{id:"esc-f-q",type:"search",value:ESC.q,placeholder:"Buscar alumno o docente: apellido, nombre o DNI","aria-label":"Buscar en escuelas",oninput:e=>{ESC.q=e.target.value;clearTimeout(ESC._t);ESC._t=setTimeout(()=>{render();const x=$("#esc-f-q");if(x){x.focus();x.setSelectionRange(x.value.length,x.value.length);}},300);}}));
  v.append(barraRapida({escuela:ESC.escuela}));
  v.append(el("div",{class:"toolbar"},
    el("button",{class:"btn",onclick:()=>formAlumno(null,ESC.escuela)},"+ Alumno"),
    el("button",{class:"btn ghost",onclick:()=>cargarLista(ESC.escuela||"")},"+ Lista de alumnos (pegar)"),el("button",{class:"btn ghost",onclick:()=>cargarLista(ESC.escuela||"","",{abrir:true})},"📥 Lista desde foto o archivo"),
    el("button",{class:"btn ghost",onclick:()=>formDocente(null)},"+ Docente"),
    el("button",{class:"btn ghost",onclick:()=>formAdjuntar(ESC.escuela,"",false)},"Subir planilla PDF")));
  avisoEjemplos(v);
  // Campaña del año
  const A=anioCampania();
  const alumnos=S.pacientes.filter(p=>p.escuela&&!p.docente);
  const camp=[5,11].map(ed=>{ const l=alumnos.filter(p=>anioNac(p)===A-ed); const f=l.filter(p=>faltanCampania(p,ed).length); return {ed,l,f}; });
  v.append(el("div",{class:"card"},
    el("div",{class:"toolbar"},el("h3",{style:"flex:1"},"Campaña escolar"),el("select",{id:"esc-anio",onchange:e=>{ESC.anio=+e.target.value; render();}},[hoy.getFullYear(),hoy.getFullYear()+1].map(y=>el("option",{value:y,selected:y===A},"Año "+y)))),
    el("div",{class:"stats"},camp.map(c=>el("button",{class:"stat",style:"cursor:pointer;text-align:left",onclick:()=>{ESC.vista="alumnos";ESC.cohorte=String(A-c.ed);ESC.estado="faltan";render();}},
      el("b",{},c.f.length+" de "+c.l.length),el("span",{},(c.ed===5?"Ingreso escolar":"11 años")+": nacidos en "+(A-c.ed)+" a los que les falta vacunar")))),
    el("p",{class:"small muted"},el("b",{},"Ingreso escolar, 4 vacunas")," (nacidos en "+(A-5)+"): triple viral, triple bacteriana (DTP), IPV y varicela. ",el("b",{},"11 años, 3 vacunas")," (nacidos en "+(A-11)+"): dTpa, VPH y meningococo. Tocá un número para ver la lista con nombres. En la ficha de cada chico, «Vacunar varias juntas» las carga todas en un paso.")));
  // Avisos
  const pendTrans=(S.adjuntos||[]).filter(a=>!a.transcripta&&!a.pacienteId).length, docInc=docs.filter(p=>p.esquema==="incompleto"||(!p.esquema&&resumen(p).faltan)).length, sinNac=alumnos.filter(p=>!p.nac).length, sinVer=alumnos.filter(p=>!p.verif).length;
  const avisos=[pendTrans&&[pendTrans+(pendTrans===1?" planilla (foto o PDF) sin pasar a la app":" planillas (fotos o PDF) sin pasar a la app"),"planillas"],docInc&&[docInc+" docentes con esquema incompleto","docentes"],sinNac&&[sinNac+" alumnos sin fecha de nacimiento (no se puede calcular qué les falta)","alumnos"],sinVer&&alumnos.length&&[sinVer+" alumnos sin revisar carnet o sistema","alumnos"]].filter(Boolean);
  if(avisos.length) v.append(el("div",{class:"card"},el("h3",{},"Avisos"),el("div",{class:"chips"},avisos.map(([t,vi])=>el("button",{class:"chip warn",style:"border:0;cursor:pointer",onclick:()=>{ESC.vista=vi;render();}},t)))));
  // Sub-pestañas
  const seg=[["alumnos","Alumnos ("+alumnos.length+")"],["docentes","Docentes ("+docs.length+")"],["planillas","Planillas ("+(S.adjuntos||[]).length+")"],["enlaces","SISA / Acuario"]];
  v.append(el("div",{class:"chips",role:"tablist",style:"margin:6px 0"},seg.map(([k,t])=>el("button",{class:"chip"+(ESC.vista===k?" ex":""),role:"tab","aria-selected":ESC.vista===k?"true":"false",style:"border:0;cursor:pointer;font-size:.9rem;padding:8px 14px",onclick:()=>{ESC.vista=k;render();}},t))));
  if(ESC.vista==="enlaces"){ cardEnlaces(v); return; }
  if(ESC.vista==="planillas"){ vPlanillas(v); return; }
  // Filtros
  const escs=listaEscuelas();
  const base=ESC.vista==="docentes"?docs:alumnos;
  const anios=[...new Set(base.map(anioNac).filter(Boolean))].sort((a,b)=>b-a);
  [A-5,A-11].forEach(y=>{ if(ESC.vista==="alumnos"&&!anios.includes(y)) anios.push(y); }); anios.sort((a,b)=>b-a);
  v.append(el("div",{class:"form card"},
    el("label",{},"Escuela",el("select",{id:"esc-f-esc",onchange:e=>{ESC.escuela=e.target.value;render();}},el("option",{value:""},"Todas"),escs.map(x=>el("option",{value:x,selected:ESC.escuela===x},x)))),
    ESC.vista==="alumnos"? el("label",{},"Año de nacimiento",el("select",{id:"esc-f-coh",onchange:e=>{ESC.cohorte=e.target.value;render();}},el("option",{value:""},"Todos"),anios.map(y=>el("option",{value:y,selected:ESC.cohorte===String(y)},y+(y===A-5?" (ingreso escolar "+A+")":y===A-11?" (11 años en "+A+")":""))))):null,
    el("label",{},"Estado",el("select",{id:"esc-f-est",onchange:e=>{ESC.estado=e.target.value;render();}},[["","Todos"],["faltan","Les falta vacunar"],["completos","Al día"]].map(([k,t])=>el("option",{value:k,selected:ESC.estado===k},t)))),
));
  const q=norm(ESC.q);
  const falta=p=>ESC.vista==="docentes"?(p.esquema==="incompleto"||(!p.esquema&&resumen(p).faltan>0)):faltaAlumno(p);
  const lista=base.filter(p=>(!ESC.escuela||p.escuela===ESC.escuela)&&(!ESC.cohorte||String(anioNac(p))===ESC.cohorte)&&(!ESC.estado||(ESC.estado==="faltan"?falta(p):!falta(p)))&&(!q||norm(nombreCompleto(p)+" "+(p.dni||"")).includes(q)));
  if(!base.length){ v.append(el("div",{class:"card"},el("p",{},ESC.vista==="docentes"?"Todavía no cargaste docentes. Tocá «+ Docente».":"Todavía no hay alumnos. Tocá «Cargar lista de alumnos», «Importar Excel» o sacá una foto de la planilla para pasarla después."))); return; }
  if(ESC.vista==="docentes"){ vDocentes(v,lista); return; }
  const esc={}; lista.forEach(p=>{ (esc[p.escuela]=esc[p.escuela]||{})[p.curso||"Sin curso"]=(esc[p.escuela][p.curso||"Sin curso"]||[]).concat(p); });
  if(!lista.length) v.append(el("div",{class:"card"},el("p",{},"Ningún alumno coincide con el filtro.")));
  Object.keys(esc).sort().forEach(e=>{
    const cursos=esc[e]; const todos=Object.values(cursos).flat(); const f=todos.filter(faltaAlumno);
    const card=el("div",{class:"card"},el("h3",{},e),
      el("div",{class:"chips"},el("span",{class:"chip"},todos.length+" alumnos"),el("span",{class:"chip ok"},(todos.length-f.length)+" al día"),el("span",{class:"chip bad"},f.length+" con faltantes"),
        el("span",{class:"chip"},todos.filter(p=>p.verif==="Presentó carnet").length+" con carnet"),el("span",{class:"chip"},todos.filter(p=>/^Revisado/.test(p.verif||"")).length+" revisados en sistema")));
    Object.keys(cursos).sort().forEach(c=>{
      const al=cursos[c].sort((a,b)=>nombreCompleto(a).localeCompare(nombreCompleto(b))); const ff=al.filter(faltaAlumno); const pc=Math.round(100*(al.length-ff.length)/al.length);
      card.append(el("details",{open:ff.length>0&&lista.length<=60},
        el("summary",{},c+" · "+(al.length-ff.length)+" de "+al.length+" al día ("+pc+"%)"),
        el("div",{class:"bar-cob",style:"margin-top:6px","aria-hidden":"true"},el("span",{style:"width:"+pc+"%"})),
        ff.length? el("div",{class:"small",style:"margin-top:8px"},el("b",{},"Faltan vacunar: "),ff.map(p=>{ const ed=edadCampania(p); const fc=ed?faltanCampania(p,ed):[]; return nombreCompleto(p)+(fc.length?" ("+fc.map(x=>x.vac.split(" (")[0]).join(", ")+")":""); }).join(" · ")):null,
        el("div",{class:"toolbar",style:"margin-top:8px"},el("button",{class:"btn ghost sm",onclick:()=>cargarLista(e,c)},"+ Alumnos a este curso"),el("button",{class:"btn ghost sm",onclick:()=>cargarLista(e,c,{abrir:true})},"📥 Lista desde foto o archivo"),el("button",{class:"btn ghost sm",onclick:()=>formAdjuntar(e,c,true)},"📷 Foto de la lista"),el("button",{class:"btn ghost sm",onclick:()=>certificadosEscuela(e,c)},"📄 Certificados")),
        el("div",{class:"chips",style:"margin-top:8px"},el("span",{class:"chip ok"},al.filter(p=>(p.autorizacion||{}).estado==="si").length+" autorizados"),el("span",{class:"chip bad"},al.filter(p=>(p.autorizacion||{}).estado==="no").length+" no autorizaron"),el("span",{class:"chip"},al.filter(p=>!(p.autorizacion||{}).estado||(p.autorizacion||{}).estado==="pendiente").length+" sin autorización")),
        el("div",{class:"list",style:"margin-top:8px"},al.map(p=>filaAlumno(p,c)))));
    });
    card.append(el("div",{class:"toolbar"},el("button",{class:"btn sm",onclick:()=>cargarLista(e,"")},"+ Agregar curso"),
      el("button",{class:"btn ghost sm",onclick:()=>certificadosEscuela(e,"")},"📄 Certificados de los vacunados"),
      el("label",{class:"btn ghost sm"},"⬆ Subir lista (Excel o PDF) a esta escuela",el("input",{type:"file",accept:".xlsx,.xls,.csv,.txt,.pdf,application/pdf",hidden:true,onchange:ev=>{ if(ev.target.files[0]){ IMPORT_FORZAR={escuela:e}; leerArchivo(ev.target.files[0]); } ev.target.value=""; }})),
      el("button",{class:"btn ghost sm",onclick:()=>exportarEscuela(e,cursos)},"Descargar planilla"),
      f.length? el("button",{class:"btn ghost sm",onclick:()=>exportarFilas(f.map(p=>Object.assign(filaExport(p),{"Falta para la campaña":(edadCampania(p)?faltanCampania(p,edadCampania(p)).map(corto).join(", "):"")})),("faltan_"+e).replace(/[^\wáéíóúñÁÉÍÓÚÑ ]+/g,"").replace(/\s+/g,"_"))},"Descargar lista de faltantes"):null));
    v.append(card);
  });
}
function certificadosEscuela(e,c){
  const al=S.pacientes.filter(p=>!p.docente&&p.escuela===e&&(!c||(p.curso||"Sin curso")===c));
  const hoyV=vacunadosEn(al,iso(hoy),iso(hoy)), conVac=vacunadosEn(al,"","");
  const cu=el("div",{style:"display:flex;flex-direction:column;gap:12px"},
    el("p",{},"Se arma un solo PDF con una hoja por alumno, con las vacunas como figuran en SISA. Después lo mandás por WhatsApp, Drive o lo imprimís."),
    el("button",{class:"btn big",disabled:!hoyV.length,onclick:()=>{ cerrarOverlay(); certificadosPDF(hoyV.sort((a,b)=>nombreCompleto(a).localeCompare(nombreCompleto(b))),"Certificados_"+slug(e)+(c?"_"+slug(c):"")+"_hoy",{desde:iso(hoy),hasta:iso(hoy),pendientes:false}); }},"Vacunados hoy ("+hoyV.length+")"),
    el("button",{class:"btn ghost",disabled:!conVac.length,onclick:()=>{ cerrarOverlay(); certificadosPDF(conVac.sort((a,b)=>nombreCompleto(a).localeCompare(nombreCompleto(b))),"Certificados_"+slug(e)+(c?"_"+slug(c):""),{pendientes:false}); }},"Todos los que tienen vacunas ("+conVac.length+")"),
    el("p",{class:"small muted"},"Si alguien no aparece, no tiene vacunas registradas todavía. No se envían solos: los compartís vos."));
  abrirOverlay("Certificados · "+e+(c?" · "+c:""),cu); }
function vPlanillas(v){
  const ads=(S.adjuntos||[]).filter(a=>!ESC.escuela||a.escuela===ESC.escuela).sort((a,b)=>a.fecha<b.fecha?1:-1);
  v.append(el("div",{class:"card"},el("h3",{},"Fotos y PDF de planillas"),
    el("p",{class:"small muted"},"Guardá la planilla tal como te la dan (foto con la cámara o PDF) y pasala a la app más tranquilo en el centro de salud."),
    el("div",{class:"toolbar"},el("button",{class:"btn",onclick:()=>formAdjuntar(ESC.escuela,"",true)},"📷 Sacar foto"),el("button",{class:"btn ghost",onclick:()=>formAdjuntar(ESC.escuela,"",false)},"Subir PDF o foto"))));
  if(!ads.length){ v.append(el("div",{class:"card"},el("p",{class:"muted"},"Todavía no guardaste planillas."))); return; }
  const l=el("div",{class:"list"});
  ads.forEach(a=>{ const th=el("div",{style:"width:56px;height:56px;border-radius:10px;background:var(--gray-soft);display:grid;place-items:center;font-weight:800;flex:none;overflow:hidden"},a.tipo==="pdf"?"PDF":"📷");
    if(a.tipo==="foto") ADJ.get(a.id).then(d=>{ if(d) th.replaceChildren(el("img",{src:d,alt:"",style:"width:100%;height:100%;object-fit:cover"})); }).catch(()=>{});
    l.append(el("button",{class:"row",onclick:()=>verAdjunto(a)},el("div",{class:"main",style:"display:flex;gap:12px;align-items:center"},th,el("div",{},el("div",{class:"name"},a.pacienteId?(a.nota||"Documento"):([a.escuela,a.curso].filter(Boolean).join(" · ")||a.nombre)),el("div",{class:"small muted"},fmt(a.fecha)+" · "+a.nombre+(a.nota?" · "+a.nota:"")))),
      el("span",{class:"chip "+(a.pacienteId?"ex":a.transcripta?"ok":"warn")},a.pacienteId?"Ficha":a.transcripta?"Pasada":"Sin pasar"))); });
  v.append(l);
}

/* ===================== FICHA DE ALUMNO (todos los campos a la vista) ===================== */
function formAlumno(id,escuela,curso){
  const existe=id&&S.pacientes.find(x=>x.id===id);
  const p=existe||{id:uid(),apellido:"",nombre:"",dni:"",nac:"",sexo:"",domicilio:"",barrio:"",telefono:"",tutor:"",escuela:escuela||ESC.escuela||"",curso:curso||"",embarazada:false,aplicadas:{},historial:[],grupos:[],riesgos:[]};
  const au=p.autorizacion||{};
  const inp=(k,t,attrs={},req)=>el("label",{},t+(req?" *":""),el("input",Object.assign({id:"al-"+k,value:p[k]||""},attrs)));
  const fechaIn=el("input",{id:"al-nac",inputmode:"numeric",placeholder:"dd/mm/aaaa",autocomplete:"off",value:p.nac?fmt(p.nac):"",oninput:e=>{ fechaTexto(e.target); pintarVac(); }});
  const vacBox=el("div",{class:"full"}); const fap=el("input",{type:"date",id:"al-fap",value:iso(hoy),max:iso(hoy)});
  let grid=null;
  function pintarVac(){
    const nac=fechaDesde(fechaIn.value); if(!nac||fechaIn.value.length<10){ grid=null; vacBox.replaceChildren(el("p",{class:"small muted"},"Escribí la fecha de nacimiento y acá elegís condición, vacuna y dosis de las listas.")); return; }
    const t=Object.assign({},p,{nac}); const ed=edadCampania(t); const ap=t.aplicadas||{};
    const pre=new Set(ed?CAL.filter(x=>CAMP[ed].includes(x.id)&&!ap[x.id]&&!["ok","nocorresponde","fuera"].includes(estadoDosis(t,x).e)).map(x=>x.id):[]);
    grid=gridVacunas(t,{preMarcar:pre,fecha:()=>fap.value});
    vacBox.replaceChildren(
      el("div",{class:"small",style:"font-weight:800;margin-bottom:6px"},ed?(ed===5?"Ingreso escolar (nacido en "+anioNac(t)+"): le tocan 4 vacunas":"11 años (nacido en "+anioNac(t)+"): le tocan 3 vacunas"):"Edad: "+edadTexto(edadMeses(nac))),
      el("label",{class:"small",style:"display:flex;flex-direction:column;max-width:14em;margin-bottom:8px"},"Fecha de aplicación",fap),
      grid.node);
    grid.revisar();
  }
  fap.addEventListener("change",()=>grid&&grid.revisar());
  const form=el("form",{class:"form card"},
    el("div",{class:"full sec-h"},"1 · Datos principales"),
    inp("apellido","Apellido",{required:true,autocapitalize:"characters",autocomplete:"off"},true), inp("nombre","Nombre",{required:true,autocomplete:"off"},true),
    inp("dni","DNI",{inputmode:"numeric",oninput:e=>{e.target.value=e.target.value.replace(/\D/g,"");}},true),
    el("label",{},"Fecha de nacimiento *",fechaIn), inp("domicilio","Domicilio",{placeholder:"Calle y número"},true),
    el("div",{class:"full sec-h"},"2 · Más datos (podés completarlos después)"),
    el("label",{},"Sexo",el("select",{id:"al-sexo"},[["","—"],["F","Femenino"],["M","Masculino"],["X","X / otro"]].map(([k,t])=>el("option",{value:k,selected:p.sexo===k},t)))),
    inp("barrio","Barrio donde vive"), inp("telefono","Teléfono",{inputmode:"tel"}), inp("tutor","Madre, padre o tutor"),
    selInstitucion("al-escuela","escuela",p.escuela||"","Escuela","escuelas",true).nodo, inp("curso","Curso / grado",{placeholder:"Ej.: Sala de 5 A, 6° grado B"}),
    el("div",{class:"full sec-h"},"3 · Vacunas"),
    vacBox,
    el("label",{},"Esquema",el("select",{id:"al-esquema"},[["","Que lo calcule la app"],["completo","Esquema completo"],["incompleto","Faltan vacunas"]].map(([k,t])=>el("option",{value:k,selected:(p.esquema||"")===k},t)))),
    inp("faltanTxt","¿Qué le falta?",{placeholder:"Opcional"}),
    el("label",{class:"full"},"¿Cómo se verificó?",el("select",{id:"al-verif"},VERIF.map(x=>el("option",{value:x,selected:(p.verif||"")===x},x||"— elegir —")))),
    el("div",{class:"full"},el("div",{class:"small muted",style:"margin-bottom:6px"},"Revisalo en el sistema mientras cargás:"),botonesSistemas()),
    el("div",{class:"full sec-h"},"4 · Autorización de madre, padre o tutor"),
    el("label",{},"Autorización",el("select",{id:"al-aut"},AUTORIZ.map(([k,t])=>el("option",{value:k,selected:(au.estado||"")===k},t)))),
    el("label",{},"Quién firmó",el("input",{id:"al-firmo",value:au.firmo||p.tutor||""})),
    el("div",{class:"full toolbar"},el("label",{class:"btn ghost sm"},"📷 Foto de la autorización",el("input",{type:"file",id:"al-cam",accept:"image/*",capture:"environment",hidden:true,onchange:async e=>{ const f=e.target.files[0]; e.target.value=""; if(!f) return; const a=await guardarAdjunto(f,p.escuela||"",p.curso||"","Autorización de "+(form.querySelector("#al-apellido").value||"alumno"),{clase:"autorizacion",pacienteId:p.id}); if(a){ const s=form.querySelector("#al-aut"); if(!s.value) s.value="si"; fotoInfo.textContent="✓ Foto guardada ("+((S.adjuntos||[]).filter(x=>x.pacienteId===p.id).length)+")"; } }})),
      el("span",{class:"small",id:"al-fotoinfo"},(S.adjuntos||[]).some(x=>x.pacienteId===p.id)?"✓ Tiene "+(S.adjuntos||[]).filter(x=>x.pacienteId===p.id).length+" foto(s)":"")),
    el("label",{class:"full"},"Observaciones",el("input",{id:"al-obs",value:p.obs||""})),
    el("div",{class:"full toolbar"},el("button",{class:"btn",type:"submit",onclick:()=>{otro=false;}},"Guardar alumno"),el("button",{class:"btn ghost",type:"submit",onclick:()=>{otro=true;}},"Guardar y cargar otro"),
      existe?el("button",{class:"btn ghost",type:"button",onclick:()=>abrirPaciente(p.id)},"Ver ficha completa"):null));
  const fotoInfo=form.querySelector("#al-fotoinfo"); let otro=false;
  pintarVac();
  form.addEventListener("submit",e=>{ e.preventDefault();
    const g=k=>form.querySelector("#al-"+k).value.trim();
    const nac=fechaDesde(fechaIn.value); if(!nac||nac>iso(hoy)){ toast("Revisá la fecha de nacimiento (dd/mm/aaaa)"); fechaIn.focus(); return; }
    let obj=existe; const dni=g("dni");
    if(!obj&&dni){ obj=S.pacientes.find(x=>x.dni===dni); if(obj){ (S.adjuntos||[]).forEach(a=>{ if(a.pacienteId===p.id) a.pacienteId=obj.id; }); toast("Ese DNI ya estaba cargado: se actualizó su ficha"); } }
    const nuevo=!obj; if(nuevo) obj=p;
    ["apellido","nombre","dni","domicilio","sexo","barrio","telefono","tutor","escuela","curso","esquema","faltanTxt","verif","obs"].forEach(k=>obj[k]=g(k));
    obj.apellido=obj.apellido.toUpperCase(); obj.nac=nac;
    obj.autorizacion=Object.assign({},obj.autorizacion||{},{estado:g("aut"),firmo:g("firmo")}); if(obj.autorizacion.estado&&!obj.autorizacion.fecha) obj.autorizacion.fecha=iso(hoy);
    const f=fap.value||iso(hoy); obj.historial=obj.historial||[]; obj.aplicadas=obj.aplicadas||{}; let n=0;
    (grid?grid.seleccion():[]).forEach(x=>{ if(obj.historial.some(h=>h.dosis===x.rule.id&&h.fecha===f)) return;
      obj.historial.push(registroDe(obj,x,f,{lugar:"Escuela",obs:obj.escuela?"Vacunación en "+obj.escuela:""})); recalcular(obj,x.rule.id); n++; });
    if(nuevo) Almacen.alta("pacientes",obj); save();
    toast("Alumno guardado"+(n?" con "+n+(n===1?" vacuna":" vacunas"):""));
    if(otro){ formAlumno(null,obj.escuela,obj.curso); setTimeout(()=>{ const x=$("#al-apellido"); if(x) x.focus(); },60); }
    else { cerrarOverlay(); ESC.vista="alumnos"; setTab("escuelas"); }
  });
  abrirOverlay(existe?"Alumno":"Nuevo alumno",existe?form:el("div",{style:"display:flex;flex-direction:column;gap:12px"},botonCarga({escuela:p.escuela,curso:p.curso},"📥 Cargar el alumno desde foto, captura, Excel, Word o PDF"),form));
}

/* ===================== DOCENTES ===================== */
const VAC_DOCENTE=["dt","hb_adol","hb2","hb3","tv1","tv2","gripe_estr"];
function vDocentes(v,lista){
  const porEsc={}; lista.forEach(p=>(porEsc[p.escuela||"Sin escuela"]=porEsc[p.escuela||"Sin escuela"]||[]).push(p));
  if(!lista.length) v.append(el("div",{class:"card"},el("p",{},"Ningún docente coincide con el filtro.")));
  Object.keys(porEsc).sort().forEach(e=>{ const ds=porEsc[e].sort((a,b)=>nombreCompleto(a).localeCompare(nombreCompleto(b)));
    const inc=ds.filter(p=>p.esquema==="incompleto"||(!p.esquema&&resumen(p).faltan>0)).length;
    v.append(el("div",{class:"card"},el("h3",{},e),el("div",{class:"chips"},el("span",{class:"chip"},ds.length+" docentes"),el("span",{class:"chip ok"},(ds.length-inc)+" completos"),el("span",{class:"chip bad"},inc+" incompletos")),
      el("div",{class:"list"},ds.map(p=>{ const hoyV=(p.historial||[]).filter(h=>h.lugar==="Escuela").map(h=>(regla(h.dosis)||{vac:h.dosis}).vac.split(" (")[0]+" "+fmt(h.fecha));
        const est=p.esquema==="completo"?["ok","Esquema completo"]:p.esquema==="incompleto"?["bad","Faltan"+(p.faltanTxt?": "+p.faltanTxt:"")]:resumen(p).faltan?["warn","Según la app le faltan "+resumen(p).faltan]:["ok","Al día según la app"];
        return el("button",{class:"row",onclick:()=>formDocente(p.id)},el("div",{class:"main"},el("div",{class:"name"},nombreCompleto(p)),
          el("div",{class:"small muted"},[docTxt(p),p.nac&&edadTexto(edadMeses(p.nac)),p.cargo,p.domicilio].filter(Boolean).join(" · ")),
          el("div",{class:"chips"},el("span",{class:"chip "+est[0]},est[1]),p.verif?el("span",{class:"chip ex"},p.verif):el("span",{class:"chip"},"Sin revisar carnet"),hoyV.slice(0,4).map(t=>el("span",{class:"chip"},"✓ "+t)))),
          el("span",{class:"badge "+(est[0]==="ok"?"ok":est[0])},est[0]==="ok"?"✓":"!")); })),
      el("div",{class:"toolbar"},el("button",{class:"btn sm",onclick:()=>formDocente(null,e==="Sin escuela"?"":e)},"+ Docente en esta escuela"),
        el("button",{class:"btn ghost sm",onclick:()=>exportarFilas(ds.map(p=>({Apellido:p.apellido,Nombre:p.nombre,DNI:p.dni,"Fecha nac.":fmt(p.nac),Domicilio:p.domicilio,Barrio:p.barrio||"","Teléfono":p.telefono,Escuela:p.escuela,Cargo:p.cargo||"",Esquema:p.esquema==="completo"?"Completo":p.esquema==="incompleto"?"Incompleto":"",Faltan:p.faltanTxt||"","Vacunas aplicadas en la escuela":(p.historial||[]).filter(h=>h.lugar==="Escuela").map(h=>{const r=regla(h.dosis)||{vac:h.dosis,dosis:""}; return r.vac+" "+r.dosis+" ("+fmt(h.fecha)+")";}).join(", "),"Verificación":p.verif||""})),("Escuelas_docentes_"+e).replace(/[^\wáéíóúñÁÉÍÓÚÑ ]+/g,"").replace(/\s+/g,"_"))},"Descargar lista"))));
  });
}
function formDocente(id,escuela){
  const p=id? S.pacientes.find(x=>x.id===id) : {id:uid(),apellido:"",nombre:"",dni:"",nac:"",sexo:"",domicilio:"",barrio:"",telefono:"",escuela:escuela||ESC.escuela||"",curso:"",cargo:"",embarazada:false,aplicadas:{},historial:[],docente:true,grupos:[],riesgos:[]};
  const inp=(k,t,attrs={},req)=>el("label",{},t+(req?" *":""),el("input",Object.assign({id:"d-"+k,value:p[k]||"",required:!!req},attrs)));
  const fechaIn=el("input",{id:"d-nac",inputmode:"numeric",placeholder:"dd/mm/aaaa",required:true,value:p.nac?fmt(p.nac):"",oninput:e=>fechaTexto(e.target)});
  const dfap=el("input",{type:"date",id:"d-fap",value:iso(hoy),max:iso(hoy)});
  const dgrid=gridVacunas(p.nac?p:Object.assign({},p,{nac:""}),{fecha:()=>dfap.value}); const vacs=dgrid.node;
  const form=el("form",{class:"form card"},
    inp("apellido","Apellido",{autocapitalize:"characters",autocomplete:"off"},true), inp("nombre","Nombre",{autocomplete:"off"},true),
    inp("dni","DNI",{inputmode:"numeric",oninput:e=>{e.target.value=e.target.value.replace(/\D/g,"");}},true),
    el("label",{},"Fecha de nacimiento *",fechaIn), inp("domicilio","Domicilio",{},true), selInstitucion("d-escuela","escuela",p.escuela||"","Escuela","escuelas",true).nodo,
    el("details",{class:"full",open:!!id},el("summary",{},"Más datos (opcional)"),el("div",{class:"form",style:"margin-top:10px"},
      inp("barrio","Barrio"), inp("telefono","Teléfono",{inputmode:"tel"}), inp("cargo","Cargo",{placeholder:"Ej.: maestra de 1° grado, portero"}),
      el("label",{},"Sexo",el("select",{id:"d-sexo"},[["","—"],["F","Femenino"],["M","Masculino"],["X","X / otro"]].map(([k,t])=>el("option",{value:k,selected:p.sexo===k},t)))))),
    el("div",{class:"full"},el("b",{},"Vacunas que se aplicó hoy"),el("div",{class:"small muted"},"Elegí de las listas las dosis que le pusiste, con su lote y condición. Se registran en su ficha y descuentan del stock.")),
    el("div",{class:"full"},vacs),
    el("label",{},"Fecha de aplicación",dfap),
    el("label",{},"Esquema",el("select",{id:"d-esquema"},[["","Que lo calcule la app"],["completo","Esquema completo"],["incompleto","Faltan vacunas"]].map(([k,t])=>el("option",{value:k,selected:(p.esquema||"")===k},t)))),
    el("label",{},"¿Qué le falta?",el("input",{id:"d-faltan",value:p.faltanTxt||"",placeholder:"Ej.: 3ª hepatitis B"})),
    el("label",{class:"full"},"¿Cómo se verificó?",el("select",{id:"d-verif"},VERIF.map(x=>el("option",{value:x,selected:(p.verif||"")===x},x||"— elegir —")))),
    el("div",{class:"full"},el("div",{class:"small muted",style:"margin-bottom:6px"},"Revisar en el sistema:"),botonesSistemas()),
    el("div",{class:"full toolbar"},el("button",{class:"btn",type:"submit"},"Guardar docente"),id?el("button",{class:"btn ghost",type:"button",onclick:()=>abrirPaciente(p.id)},"Ver ficha completa"):null));
  form.addEventListener("submit",e=>{ e.preventDefault();
    const nac=fechaDesde(fechaIn.value); if(!nac||nac>iso(hoy)){ toast("Revisá la fecha de nacimiento (dd/mm/aaaa)"); return; }
    const g=k=>form.querySelector("#d-"+k).value.trim();
    const dni=g("dni"); let yaEstaba=false; if(!id&&dni){ const ex=S.pacientes.find(x=>x.dni===dni); if(ex){ p.id=ex.id; yaEstaba=true; } }
    let obj=S.pacientes.find(x=>x.id===p.id); const nuevo=!obj; if(nuevo){ obj=p; }
    ["apellido","nombre","dni","domicilio","barrio","telefono","escuela","cargo","sexo"].forEach(k=>obj[k]=g(k)); obj.apellido=obj.apellido.toUpperCase(); obj.nac=nac; obj.docente=true;
    obj.esquema=g("esquema"); obj.faltanTxt=g("faltan"); obj.verif=g("verif");
    const fap=g("fap")||iso(hoy); obj.historial=obj.historial||[]; obj.aplicadas=obj.aplicadas||{};
    let n=0; dgrid.seleccion().forEach(x=>{ if(!obj.historial.some(h=>h.dosis===x.rule.id&&h.fecha===fap)){ obj.historial.push(registroDe(obj,x,fap,{lugar:"Escuela",obs:obj.escuela?"Vacunación en "+obj.escuela:""})); recalcular(obj,x.rule.id); n++; } });
    if(nuevo) Almacen.alta("pacientes",obj); save(); cerrarOverlay(); ESC.vista="docentes"; setTab("escuelas"); toast((yaEstaba?"Ese DNI ya estaba: se actualizó su ficha":"Docente guardado")+(n?" con "+n+(n===1?" vacuna":" vacunas"):""));
  });
  abrirOverlay(id?"Docente":"Nuevo docente",form);
}

/* ===================== CARGA DE LISTAS DE ALUMNOS ===================== */
function parsearLinea(l){
  let t=l.replace(/^\s*\d{1,3}[\).\-]\s+/,"").trim(); if(!t) return null; // quita "1) " o "1. "
  let nac="", dni="";
  const fm=/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/.exec(t); if(fm){ nac=fechaDesde(fm[0]); t=t.replace(fm[0]," "); }
  const dm=/\b(\d{1,2}\.?\d{3}\.?\d{3})\b/.exec(t); if(dm){ dni=dm[1].replace(/\D/g,""); t=t.replace(dm[0]," "); }
  t=t.replace(/\s+/g," ").replace(/^[,;\-\s]+|[,;\-\s]+$/g,"").trim(); if(!t) return null;
  let ap="", no="";
  if(t.includes(",")){ [ap,no]=t.split(",").map(x=>x.trim()); }
  else { const w=t.split(" "); const mayus=w.filter(x=>x.length>1&&x===x.toUpperCase()&&/[A-ZÁÉÍÓÚÑ]/.test(x));
    if(mayus.length&&mayus.length<w.length){ ap=mayus.join(" "); no=w.filter(x=>!mayus.includes(x)).join(" "); } else { ap=w.shift(); no=w.join(" "); } }
  const cap=x=>x.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());
  return {apellido:ap.toUpperCase(),nombre:cap(no),dni,nac};
}
async function textoListaArchivo(file,prog){ const nom=file.name||"", ext=(nom.split(".").pop()||"").toLowerCase();
  if(/^image\//.test(file.type)||/^(jpe?g|png|webp|heic)$/.test(ext)){ const cv=await imagenACanvas(file); prog("Leyendo el texto de la imagen (puede tardar)…"); return await ocrDe(cv); }
  if(ext==="pdf"){ const r=await textoDePDF(file,prog); return r.texto; } if(ext==="docx") return await textoDeDocx(file); if(ext==="txt") return await file.text();
  if(/^(xlsx|xls|csv)$/.test(ext)){ await cargarXLSX(); const u8=new Uint8Array(await file.arrayBuffer()); let wb; if(ext==="csv"){ let tx; try{ tx=new TextDecoder("utf-8",{fatal:true}).decode(u8); }catch(_){ tx=new TextDecoder("windows-1252").decode(u8); } wb=XLSX.read(tx,{type:"string",cellDates:true}); } else wb=XLSX.read(u8,{type:"array",cellDates:true}); const out=[];
    for(const sn of wb.SheetNames){ arreglarRango(wb.Sheets[sn]); const A=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:"",raw:true}); let hi=-1; for(let i=0;i<Math.min(A.length,15);i++){ const r=A[i].map(x=>norm(String(x))); const n=Object.values(CLAVES_XLS).filter(al=>r.some(x=>al.includes(x))).length; if(n>=2){ hi=i; break; } }
      if(hi>=0){ const cab=A[hi].map(x=>String(x).trim()); const filas=A.slice(hi+1).filter(r=>r.some(c=>c!=="")).map(r=>{ const o={}; cab.forEach((c,j)=>{ if(c) o[c]=r[j]; }); return o; }); personasDeFilas(filas,cab).forEach(q=>{ const c=q.campos; out.push([c.apellido+(c.nombre?", "+c.nombre:""),c.dni,c.nac?fmt(c.nac):""].filter(Boolean).join(" ")); }); }
      else A.forEach(r=>{ const t=r.filter(c=>c!=="").map(c=>c instanceof Date?fmt(iso(c)):String(c)).join(" "); if(t.trim()) out.push(t); }); }
    return out.join("\n"); }
  throw new Error("no sé leer archivos «."+ext+"»"); }
function cargarLista(escuela,curso,op){ op=op||{};
  const escs=[...new Set(S.pacientes.map(x=>x.escuela).filter(Boolean))];
  const c=el("div",{style:"display:flex;flex-direction:column;gap:14px"});
  const estL=el("div",{class:"small muted"}); const alElegirL=async e=>{ const fs=[...e.target.files]; e.target.value=""; if(!fs.length) return; const partes=[]; for(let i=0;i<fs.length;i++){ try{ estL.textContent="Archivo "+(i+1)+" de "+fs.length+": leyendo…"; partes.push(await textoListaArchivo(fs[i],t=>{ estL.textContent=t; })); }catch(err){ toast("No pude leer "+fs[i].name+": "+err.message); } }
    const ta=c.querySelector("#cl-txt"), nuevo=partes.join("\n").split(/\r?\n/).map(x=>x.trim()).filter(Boolean).join("\n"); if(!nuevo){ estL.textContent="No encontré texto para cargar. Probá con una foto más derecha y con buena luz."; return; } ta.value=(ta.value.trim()?ta.value.trim()+"\n":"")+nuevo; estL.textContent="Listo: revisá lo leído abajo (corregí lo que haga falta) y tocá «Revisar lista»."; ta.scrollIntoView({behavior:"smooth"}); };
  const inpL=el("input",{type:"file",hidden:true,multiple:true,onchange:alElegirL});
  const form=el("div",{class:"form card"},
    el("label",{},"Escuela",el("input",{id:"cl-esc",list:"cl-escs",value:escuela||"",placeholder:"Ej.: Escuela N° 4.123"})),
    el("datalist",{id:"cl-escs"},escs.map(e=>el("option",{value:e}))),
    el("label",{},"Curso / grado",el("input",{id:"cl-curso",value:curso||"",placeholder:"Ej.: 1° grado A"})),
    el("div",{class:"full card",style:"gap:8px"},el("b",{},"📥 Subir la lista ya hecha"),el("div",{class:"small muted"},"Foto de la planilla, captura, Excel, Word o PDF. Se lee en este celular y queda abajo para que la revises antes de guardar. Los alumnos se cargan con la escuela y el curso de arriba."),
      el("button",{class:"btn",type:"button",onclick:()=>inpL.click()},"📎 Elegir archivos (foto, Excel, Word, PDF)"),estL,inpL),
    el("label",{class:"full"},"Alumnos: uno por renglón",el("textarea",{id:"cl-txt",rows:9,placeholder:"PÉREZ Juan 45123456 15/03/2019\nGÓMEZ, Ana Belén 46222333\nRÍOS Mateo",style:"font-family:inherit"})),
    el("p",{class:"full small muted"},"Escribí o pegá la lista. En cada renglón: apellido y nombre, y si lo tenés, DNI y fecha de nacimiento. Podés copiar la lista desde WhatsApp, un Word o un Excel. En el paso siguiente podés completar domicilio, barrio y teléfono."),
    el("div",{class:"full toolbar"},el("button",{class:"btn",type:"button",onclick:revisar},"Revisar lista")));
  const rev=el("div"); c.append(form,rev);
  function revisar(){
    const esc=c.querySelector("#cl-esc").value.trim(), cur=c.querySelector("#cl-curso").value.trim();
    if(!esc||!cur){ toast("Completá escuela y curso"); return; }
    const filas=c.querySelector("#cl-txt").value.split(/\r?\n/).map(parsearLinea).filter(Boolean);
    if(!filas.length){ toast("Escribí al menos un alumno"); return; }
    const tb=el("table",{},el("tr",{},["Apellido","Nombre","DNI","Nacimiento","Domicilio","Barrio","Teléfono",""].map(h=>el("th",{},h))));
    filas.forEach((f,i)=>{ const ex=S.pacientes.find(p=>(f.dni&&p.dni===f.dni)||(norm(p.apellido)===norm(f.apellido)&&norm(p.nombre)===norm(f.nombre)));
      f.ex=ex; const inp=(k,w,attrs={})=>el("input",Object.assign({value:k==="nac"?(f.nac?fmt(f.nac):""):f[k],style:"min-height:40px;padding:6px 8px;width:"+w,oninput:e=>{ if(k==="nac"){ fechaTexto(e.target); f.nac=fechaDesde(e.target.value)||""; } else f[k]=e.target.value.trim(); }},attrs));
      tb.append(el("tr",{},el("td",{},inp("apellido","9em")),el("td",{},inp("nombre","9em")),el("td",{},inp("dni","7em",{inputmode:"numeric"})),el("td",{},inp("nac","7em",{inputmode:"numeric",placeholder:"dd/mm/aaaa"})),el("td",{},inp("domicilio","9em")),el("td",{},inp("barrio","7em")),el("td",{},inp("telefono","7em",{inputmode:"tel"})),
        el("td",{},ex?el("span",{class:"chip ex"},"Ya cargado"):el("span",{class:"chip ok"},"Nuevo")))); });
    const sinF=filas.filter(f=>!f.nac&&!(f.ex&&f.ex.nac)).length;
    rev.replaceChildren(el("div",{class:"card"},el("h3",{},filas.length+" alumnos para "+cur),el("p",{class:"small muted"},"Corregí lo que haga falta antes de guardar."),el("div",{class:"tbl-wrap"},tb),
      sinF?el("p",{class:"small",style:"color:var(--warn);font-weight:700"},sinF+" sin fecha de nacimiento: se guardan igual, pero hasta que la cargues no se calcula qué vacunas les faltan."):null,
      el("div",{class:"toolbar"},el("button",{class:"btn",type:"button",onclick:()=>{ let n=0,a=0;
        filas.forEach(f=>{ if(!f.apellido) return; if(f.ex){ f.ex.escuela=esc; f.ex.curso=cur; if(f.dni&&!f.ex.dni) f.ex.dni=f.dni; if(f.nac&&!f.ex.nac) f.ex.nac=f.nac; ["domicilio","barrio","telefono"].forEach(k=>{ if(f[k]&&!f.ex[k]) f.ex[k]=f[k]; }); a++; }
          else { S.pacientes.push({id:uid(),apellido:f.apellido,nombre:f.nombre,dni:f.dni,nac:f.nac,sexo:"",domicilio:f.domicilio||"",barrio:f.barrio||"",telefono:f.telefono||"",escuela:esc,curso:cur,embarazada:false,aplicadas:{},historial:[]}); n++; } });
        save(); cerrarOverlay(); setTab("escuelas"); toast(n+" alumnos nuevos, "+a+" ya estaban (actualizados)"); }},"Guardar "+filas.length+" alumnos"))));
    rev.scrollIntoView({behavior:"smooth"});
  }
  abrirOverlay("Cargar lista del curso",c); 
}
/* ===================== EXCEL / COPIAS ===================== */
let downloads=null;
(async()=>{ try{ downloads = window.claude?.use ? await window.claude.use("downloads") : null; }catch(e){ downloads=null; } })();

function tipoDe(nombre,tipo){ return tipo||(/\.csv$/i.test(nombre)?"text/csv":/\.json$/i.test(nombre)?"application/json":/\.xlsx$/i.test(nombre)?"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":/\.pdf$/i.test(nombre)?"application/pdf":/\.jpe?g$/i.test(nombre)?"image/jpeg":/\.png$/i.test(nombre)?"image/png":"text/plain"); }
function puedeCompartir(nombre,data,tipo){ try{ if(!navigator.canShare||!navigator.share) return null; const f=new File([data instanceof Blob?data:new Blob([data],{type:tipoDe(nombre,tipo)})],nombre,{type:tipoDe(nombre,tipo)}); return navigator.canShare({files:[f]})?f:null; }catch(e){ return null; } }
async function compartirArchivo(f){ try{ await navigator.share({files:[f],title:f.name}); toast("Elegí Drive para guardarlo en la nube"); return true; }catch(e){ if(e&&e.name==="AbortError"){ toast("No se compartió"); return false; } toast("No se pudo abrir Drive. Se descarga al celular."); return null; } }
// Pregunta dónde guardar: Drive (compartir), el celular (descarga) o las dos cosas.
function guardarArchivo(nombre, data, tipo){
  const f=puedeCompartir(nombre,data,tipo); if(!f) return descargarArchivo(nombre,data,tipo);
  return new Promise(res=>{
    const fondo=el("div",{class:"hoja-fondo"}); const cerrar=()=>{ fondo.remove(); res(); };
    const accion=(fn)=>async()=>{ fondo.remove(); await fn(); res(); };
    fondo.append(el("div",{class:"hoja",role:"dialog","aria-label":"Guardar archivo"},
      el("b",{},"¿Dónde lo guardo?"),el("div",{class:"small muted",style:"word-break:break-all"},nombre),
      el("button",{class:"btn big",onclick:accion(async()=>{ if(await compartirArchivo(f)===null) await descargarArchivo(nombre,data,tipo); })},"☁ Guardar en Drive"),
      el("button",{class:"btn ghost",onclick:accion(()=>descargarArchivo(nombre,data,tipo))},"⬇ Descargar al celular"),
      el("button",{class:"btn ghost",onclick:accion(async()=>{ await descargarArchivo(nombre,data,tipo); await compartirArchivo(f); })},"Las dos cosas"),
      el("button",{class:"btn ghost sm",onclick:cerrar},"Cancelar")));
    fondo.addEventListener("click",e=>{ if(e.target===fondo) cerrar(); });
    document.body.append(fondo);
  });
}
async function descargarArchivo(nombre, data, tipo){
  if(downloads){ try{ await downloads.save({filename:nombre, data}); toast("Archivo listo: "+nombre); return; }catch(e){ if(e&&e.code==="dismissed"||e&&e.code==="declined"){toast("Descarga cancelada");return;} } }
  // Descarga normal del navegador (app instalada, Chrome, Samsung Internet)
  try{ const blob=data instanceof Blob?data:new Blob([data],{type:tipo||(/\.csv$/i.test(nombre)?"text/csv;charset=utf-8":/\.json$/i.test(nombre)?"application/json":"text/plain;charset=utf-8")});
    if(document.querySelector('link[rel="manifest"]')){ const u=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=u; a.download=nombre; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),4000); toast("Descargando "+nombre); return; } }catch(e){}
  // Alternativa: mostrar el contenido para copiar
  const txt = typeof data==="string"? data : null;
  const box=el("div",{class:"card"},el("p",{},"Este navegador no permite descargar el archivo. Copiá el texto y pegalo en un archivo nuevo."),
    txt? el("textarea",{id:"copia-txt",rows:12,readonly:true},txt) : el("p",{class:"muted"},"No disponible."),
    txt? el("button",{class:"btn",onclick:async()=>{ try{ await navigator.clipboard.writeText(txt); toast("Copiado"); }catch(e){ $("#copia-txt").select(); toast("Seleccioná y copiá"); } }},"Copiar") : null);
  abrirOverlay(nombre, box);
}
async function hojaXLSX(filas, nombreHoja){ try{ await cargarXLSX(); }catch(e){}
  if(!window.XLSX) return null;
  const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(filas), nombreHoja.slice(0,30));
  const out=XLSX.write(wb,{bookType:"xlsx",type:"array"});
  return new Blob([out],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}
function aCSVcoma(filas){ if(!filas.length) return ""; const h=Object.keys(filas[0]); const q=v=>'"'+String(v??"").replace(/"/g,'""')+'"'; return [h.map(q).join(","),...filas.map(f=>h.map(k=>q(f[k])).join(","))].join("\n"); }
function aCSV(filas){ if(!filas.length) return ""; const h=Object.keys(filas[0]); const q=v=>'"'+String(v??"").replace(/"/g,'""')+'"'; return [h.map(q).join(";"),...filas.map(f=>h.map(k=>q(f[k])).join(";"))].join("\n"); }
function filaExport(p){ const r=resumen(p); return {Apellido:p.apellido,Nombre:p.nombre,DNI:p.dni,"ID sin DNI":p.idInt||"","Fecha nac.":fmt(p.nac),Edad:edadTexto(edadMeses(p.nac)),Domicilio:p.domicilio,Barrio:p.barrio||"","Teléfono":p.telefono,Tutor:p.tutor||"",Escuela:p.escuela,Curso:p.curso,"Verificación":p.verif||"",Atrasadas:r.atrasada.map(corto).join(", "),"Le tocan ahora":r.pendiente.map(corto).join(", ")}; }
async function exportarFilas(filas,base){ const b=await hojaXLSX(filas,base); if(b) return guardarArchivo(base+".xlsx",b); return guardarArchivo(base+".csv",aCSV(filas)); }
function exportarPendientes(lista){ exportarFilas(lista.map(x=>filaExport(x.p)),"Excel_faltantes_"+iso(hoy)); }
function exportarEscuela(e,cursos){ const filas=[]; Object.keys(cursos).sort().forEach(c=>cursos[c].forEach(p=>filas.push(Object.assign({Curso:c},filaExport(p),{Estado:resumen(p).faltan?"Faltan vacunas":"Al día"})))); exportarFilas(filas,("Escuelas_"+e).replace(/[^\wáéíóúñÁÉÍÓÚÑ ]+/g,"").replace(/\s+/g,"_")); }

const ALIAS={
  apellido:["apellido","apellidos","ape"],
  nombre:["nombre","nombres"],
  padron:["padron","padrones","condicion","condiciones","padron de riesgo","condicion cronica","condiciones cronicas","patologia","patologias","diagnostico","etiqueta","etiquetas"],
  nombrecompleto:["apellido y nombre","apellidoynombre","nombre y apellido","nombre completo","paciente"],
  dni:["dni","documento","nro documento","nro_doc","numero documento","n documento","doc"],
  nac:["fecha nacimiento","fecha de nacimiento","fec nac","fecha_nac","fechanac","nacimiento","f nac","fnac"],
  sexo:["sexo","genero","género"],
  domicilio:["domicilio","direccion","dirección","calle"],
  barrio:["barrio","b°","localidad barrio"],
  telefono:["telefono","teléfono","tel","celular"],
  escuela:["escuela","establecimiento educativo","colegio","institucion","institución"],
  curso:["curso","grado","año","division","división","sala"],
  centro:["centro","centro de salud","cs","establecimiento de salud"],
  vacuna:["vacuna","vacunas","biologico","biológico","nombre vacuna","inmunobiologico"],
  dosis:["dosis","nro dosis","numero dosis","orden dosis","dosis aplicada"],
  fechaap:["fecha aplicacion","fecha de aplicacion","fecha vacunacion","fecha de vacunacion","fecha aplicación","fecha"],
  lote:["lote","nro lote","numero lote"],
  establecimiento:["establecimiento","efector","centro de salud","establecimiento aplicacion"],
};
const VAC_CLAVES=[["bcg","BCG"],["hepatitis b|hbv|hepatitis_b|hep b","Hepatitis B"],["hepatitis a|hav|hep a","Hepatitis A"],["neumo","Neumococo"],["quintuple|pentavalente|cuadruple","Quíntuple"],["ipv|salk|polio","IPV"],["rota","Rotavirus"],["mening","Meningococo"],["gripe|antigripal|influenza","Antigripal"],["triple viral|srp|sarampion","Triple viral"],["varicela","Varicela"],["fiebre amarilla|fa ","Fiebre amarilla"],["dtpa|acelular","Triple bacteriana acelular"],["triple bacteriana celular|dtp","Triple bacteriana celular"],["vph|hpv|papiloma","VPH"],["doble adult|dt ","Doble adultos"],["dengue","Dengue"],["vsr|sincicial","VSR"]];
function reglaDesde(p,vacTxt,dosisTxt){
  const v=" "+norm(vacTxt)+" "; const par=VAC_CLAVES.find(([k])=>k.split("|").some(x=>v.includes(x))); if(!par) return null;
  let cands=CAL.filter(r=>r.vac.startsWith(par[1])); if(!cands.length) return null;
  const d=norm(dosisTxt||"");
  const num=(/(\d)/.exec(d)||[])[1] || (/primera/.test(d)?"1":/segunda/.test(d)?"2":/tercera/.test(d)?"3":"");
  const pref = /ref/.test(d)?"refuerzo": /unica/.test(d)?"unica": num?num:"";
  const okEdad=cands.filter(r=>estadoDosis(p,r).e!=="nocorresponde");
  if(okEdad.length) cands=okEdad;
  if(pref){ const m=cands.find(r=>norm(r.dosis).startsWith(pref)); if(m) return m; }
  return cands.find(r=>!(p.aplicadas||{})[r.id]) || cands[0];
}
const norm=s=>String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[_.\-°º]+/g," ").replace(/\s+/g," ").trim();
function mapear(headers){ const map={}; headers.forEach(h=>{ const n=norm(h); for(const[k,al] of Object.entries(ALIAS)){ if(!map[k] && al.some(a=>norm(a)===n)) map[k]=h; } }); return map; }

let IMPORT=null, IMPORT_FORZAR=null;
const PDFJS_URL="lib/pdf.min.mjs", PDFJS_WORKER="lib/pdf.worker.min.mjs";
let _pdfjsP=null;
function cargarPDFJS(){ if(window.pdfjsLib) return Promise.resolve(); if(_pdfjsP) return _pdfjsP; _pdfjsP=import("./"+PDFJS_URL).then(m=>{ const L=m.default&&m.default.getDocument?m.default:m; window.pdfjsLib=L; L.GlobalWorkerOptions.workerSrc=new URL(PDFJS_WORKER,location.href).href; }).catch(e=>{ _pdfjsP=null; throw new Error("No pude abrir el lector de PDF"); }); return _pdfjsP; }
// Lee un PDF con texto (no escaneado): arma filas agrupando por renglón y asignando cada texto a la columna del título más cercana.
async function filasDePDF(file){
  await cargarPDFJS();
  const pdf=await pdfjsLib.getDocument({isEvalSupported:false,data:new Uint8Array(await file.arrayBuffer())}).promise; const renglones=[];
  for(let n=1;n<=pdf.numPages;n++){ const pg=await pdf.getPage(n); const tc=await pg.getTextContent(); const items=tc.items.filter(i=>i.str.trim()).map(i=>({t:i.str.trim(),x:i.transform[4],y:Math.round(i.transform[5]/3)*3}));
    const por={}; items.forEach(i=>{ (por[i.y]=por[i.y]||[]).push(i); }); Object.keys(por).map(Number).sort((a,b)=>b-a).forEach(y=>renglones.push(por[y].sort((a,b)=>a.x-b.x))); }
  if(!renglones.length) return {filas:[],sinTexto:true};
  // título = primer renglón donde se reconocen 2 o más columnas
  let hi=-1; for(let i=0;i<renglones.length&&i<40;i++){ if(Object.keys(mapear(renglones[i].map(c=>c.t))).length>=2){ hi=i; break; } }
  if(hi<0) return {filas:[],sinTitulos:true};
  const cols=renglones[hi].map(c=>({t:c.t,x:c.x})); const filas=[];
  renglones.slice(hi+1).forEach(r=>{ if(Object.keys(mapear(r.map(c=>c.t))).length>=2) return; const o={}; cols.forEach(c=>o[c.t]="");
    r.forEach(c=>{ let best=cols[0],d=1e9; cols.forEach(k=>{ const dd=Math.abs(k.x-c.x); if(dd<d){ d=dd; best=k; } }); o[best.t]=(o[best.t]?o[best.t]+" ":"")+c.t; });
    if(Object.values(o).filter(Boolean).length>=2) filas.push(o); });
  return {filas};
}
function filasConTitulos(ws){ try{ arreglarRango(ws); }catch(e){}
  const A=XLSX.utils.sheet_to_json(ws,{header:1,defval:"",raw:true}); let hi=-1;
  for(let i=0;i<Math.min(A.length,40);i++){ if(Object.keys(mapear(A[i].map(c=>String(c==null?"":c).trim()).filter(Boolean))).length>=2){ hi=i; break; } }
  if(hi<=0) return XLSX.utils.sheet_to_json(ws,{defval:"",raw:true});
  const vistos={}; const H=A[hi].map((c,j)=>{ let t=String(c==null?"":c).trim()||("col"+(j+1)); if(vistos[t]){ vistos[t]++; t=t+" ("+vistos[t]+")"; } else vistos[t]=1; return t; });
  return A.slice(hi+1).filter(f=>f.some(c=>String(c==null?"":c).trim())).map(f=>{ const o={}; H.forEach((h,j)=>{ o[h]=f[j]==null?"":f[j]; }); return o; }); }
function abrirImportarPacientes(){ if(!soloAdmin("importar pacientes")) return; const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  c.append(el("p",{class:"muted"},"Cargá varios pacientes de una vez desde un Excel o CSV (también PDF con texto) o pegando texto. Antes de guardar ves una lista para revisar: no se guarda nada solo, y si un DNI ya existe solo se completan los campos vacíos."),
    el("p",{class:"small muted"},"Columnas: "+PLANILLA_COLS.join(", ")+"."),
    el("button",{class:"btn ghost",type:"button",onclick:()=>exportarFilas([{Apellido:"EJEMPLO (borrar esta fila)",Nombre:"Juan",DNI:"00000000","Fecha de nacimiento":"15/03/2019",Sexo:"M",Domicilio:"Calle Ejemplo 123",Barrio:"Barrio Ejemplo",Teléfono:"",Escuela:"",Curso:""}],"modelo_planilla_pacientes")},"⬇ 1) Bajar la planilla modelo"),
    el("label",{class:"btn"},"⬆ 2) Elegir mi planilla (Excel, CSV o PDF)",el("input",{type:"file",accept:".xlsx,.xls,.csv,.txt,.pdf,application/pdf",hidden:true,onchange:e=>{ const f=e.target.files[0]; e.target.value=""; if(!f) return; IMPORT_FORZAR=null; cerrarOverlay(); leerArchivo(f); }})),
    el("button",{class:"btn ghost",type:"button",onclick:()=>{ cerrarOverlay(); pegarPacientes(); }},"📋 O pegar texto"),
    el("div",{class:"sec-h",style:"margin-top:6px"},"¿Tenés una copia de otro celular?"),
    el("p",{class:"small muted"},"Es el archivo que se baja con «Copia sin cifrar (planilla)» (.json) o «Copia cifrada» (.vtc). Antes de unir ves un resumen y podés destildar lo que no quieras."),
    el("label",{class:"btn"},"🔀 Unir copia de otro celular",el("input",{type:"file",accept:".json,.vtc,application/json,*/*",hidden:true,onchange:async e=>{ const f=e.target.files[0]; e.target.value=""; if(!f) return; try{ const d=await leerCopiaArchivo(f); if(!Array.isArray(d.pacientes)) throw 0; cerrarOverlay(); abrirUnirCopia(d,f.name); }catch(_){ toast("Ese archivo no es una copia válida (o la contraseña no era)"); } }})));
  abrirOverlay("Importar o unir pacientes",c); }
const PLANILLA_COLS=["Apellido","Nombre","DNI","Fecha de nacimiento","Sexo","Domicilio","Barrio","Teléfono","Escuela","Curso"];
function partirLinea(l,sep){ const out=[]; let cur="", q=false; for(let i=0;i<l.length;i++){ const ch=l[i];
    if(q){ if(ch==='"'){ if(l[i+1]==='"'){ cur+='"'; i++; } else q=false; } else cur+=ch; }
    else if(ch==='"'&&!cur.trim()) q=true; else if(ch===sep){ out.push(cur.trim()); cur=""; } else cur+=ch; }
  out.push(cur.trim()); return out; }
function detectarSeparador(lineas){ const m=lineas.slice(0,15); const cuenta=ch=>m.reduce((a,l)=>a+(l.split(ch).length-1),0);
  // barra vertical y tabulación mandan; después punto y coma; la coma es el último recurso (también aparece dentro de direcciones)
  for(const ch of ["|","\t",";"]){ if(cuenta(ch)>=m.length) return ch; }
  return cuenta(",")>0?",":"|"; }
function pegarPacientes(){ const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  const ta=el("textarea",{rows:10,placeholder:PLANILLA_COLS.join(" | ")+"\nEJEMPLO PEREZ | Ana | 00000000 | 15/03/2019 | F | Calle Ejemplo 1 | Barrio | | Escuela Ejemplo | 1° A",style:"width:100%;font-size:.85rem"});
  c.append(el("p",{class:"muted"},"Pegá una fila por paciente, con las mismas columnas que la planilla modelo, separadas por barra vertical ( | ), tabulación, punto y coma o coma (la app detecta cuál usaste). Si pegás la fila de títulos, la app la reconoce; si no, usa este orden: "+PLANILLA_COLS.join(", ")+". Después ves la lista de revisión antes de guardar."),ta,
    el("div",{class:"toolbar"},el("button",{class:"btn",type:"button",onclick:()=>{ const L=String(ta.value||"").split(/\r?\n/).map(l=>l.trim()).filter(Boolean); const sep=detectarSeparador(L); const A=L.map(l=>partirLinea(l,sep)); if(!A.length){ toast("Pegá al menos una fila"); return; }
      const conT=Object.keys(mapear(A[0])).length>=2; const H=conT?A[0].map((h,j)=>h||("col"+(j+1))):PLANILLA_COLS.slice(0,Math.max(...A.map(f=>f.length))); const filas=(conT?A.slice(1):A).map(f=>{ const o={}; H.forEach((h,j)=>{ o[h]=f[j]||""; }); return o; });
      if(!filas.length){ toast("No encontré filas con datos"); return; } IMPORT_FORZAR=null; IMPORT={filas,headers:H,map:mapear(H),nombre:"texto pegado"}; vistaImport(); }},"Revisar"),el("button",{class:"btn ghost",type:"button",onclick:cerrarOverlay},"Cancelar")));
  abrirOverlay("Pegar pacientes",c); }
function leerArchivo(file){
  if(/\.(kml|kmz)$/i.test(file.name)){ leerMapa(file); return; }
  if(/\.pdf$/i.test(file.name)||file.type==="application/pdf"){
    toast("Leyendo el PDF…");
    filasDePDF(file).then(r=>{ if(r.sinTexto){ toast("Este PDF es una foto o está escaneado: no tiene texto para leer. Subilo como foto en Escuelas y yo lo transcribo."); return; }
      if(r.sinTitulos||!r.filas.length){ toast("No encontré una tabla con títulos (Apellido, Nombre, DNI…) en el PDF. Probá con Excel."); return; }
      IMPORT={filas:r.filas,headers:Object.keys(r.filas[0]),map:mapear(Object.keys(r.filas[0])),nombre:file.name}; vistaImport(); })
      .catch(e=>{ toast("Para leer PDF hace falta internet la primera vez."); });
    return; }
  const rd=new FileReader();
  const esCSV=/\.(csv|txt)$/i.test(file.name);
  rd.onload=async()=>{
    try{
      let filas; try{ await cargarXLSX(); }catch(e){}
      if(window.XLSX){
        let wb;
        if(esCSV) wb=XLSX.read(rd.result,{type:"string",raw:true}); // raw: las fechas dd/mm/aaaa quedan como texto (si no, se leen al revés, mes/día)
        else { const u8=new Uint8Array(rd.result); let k=0; while(k<u8.length&&k<64&&u8[k]<=32) k++;
          if(u8[k]===60){ let txt; try{ txt=new TextDecoder("utf-8",{fatal:true}).decode(u8); }catch(_){ txt=new TextDecoder("windows-1252").decode(u8); } wb=XLSX.read(txt,{type:"string",raw:true}); }
          else wb=XLSX.read(u8,{type:"array",cellDates:true}); }
        if(wb.SheetNames.includes("Pacientes")&&wb.SheetNames.includes("Vacunas")){ const hj={}; ["Pacientes","Vacunas","Visitas"].forEach(k=>{ if(wb.Sheets[k]) hj[k]=XLSX.utils.sheet_to_json(wb.Sheets[k],{defval:"",raw:true}); }); IMPORT_FORZAR=null; cerrarOverlay(); importarLibroCompleto(hj,file.name); return; }
        { const hv=wb.SheetNames.includes("Visitas")?wb.SheetNames.indexOf("Visitas"):0; const fv=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[hv]],{defval:"",raw:true}); const ks=fv[0]?Object.keys(fv[0]).map(k=>norm(k)):[];
          if(!wb.SheetNames.includes("Pacientes")&&ks.includes("fecha")&&(ks.includes("direccion")||ks.includes("latitud"))&&(ks.includes("resultado")||ks.includes("tipo"))&&!ks.includes("dni")){ IMPORT_FORZAR=null; cerrarOverlay(); importarLibroCompleto({Visitas:fv},file.name); return; } }
        const ext=detectarExterno(wb); if(ext){ IMPORT_FORZAR=null; cerrarOverlay(); importarExterno(ext.tipo,ext.filas,file.name); return; }
        filas=filasConTitulos(wb.Sheets[wb.SheetNames[0]]);
      } else if(esCSV){
        const lines=rd.result.split(/\r?\n/).filter(l=>l.trim()); const sep=(lines[0].match(/;/g)||[]).length>=(lines[0].match(/,/g)||[]).length?";":",";
        const sp=l=>partirLinea(l,sep); const h=sp(lines[0]);
        filas=lines.slice(1).map(l=>{const c=sp(l),o={}; h.forEach((k,i)=>o[k]=c[i]||""); return o;});
      } else { toast("Para leer Excel hace falta internet la primera vez. Probá con un archivo CSV."); return; }
      if(!filas.length){ toast("La planilla está vacía"); return; }
      if(filas[0]&&("ID interno" in filas[0])){ importarLibroCompleto({Pacientes:filas},file.name); return; }
      if(filas[0]&&("Código" in filas[0])&&("Fecha de aplicación" in filas[0])){ importarLibroCompleto({Vacunas:filas},file.name); return; }
      if(filas[0]&&("ID visita" in filas[0])){ importarLibroCompleto({Visitas:filas},file.name); return; }
      IMPORT={filas, headers:Object.keys(filas[0]), map:mapear(Object.keys(filas[0])), nombre:file.name};
      vistaImport();
    }catch(e){ toast("No pude leer el archivo. ¿Es un Excel o CSV?"); }
  };
  if(esCSV) rd.readAsText(file,"utf-8"); else rd.readAsArrayBuffer(file);
}
function vistaImport(){
  if(!soloAdmin("importar planillas que actualizan pacientes")) return;
  const I=IMPORT; const c=el("div",{style:"display:flex;flex-direction:column;gap:14px"});
  c.append(el("p",{},I.filas.length+" filas en «"+I.nombre+"». Revisá qué columna corresponde a cada dato:"));
  const form=el("div",{class:"form card"});
  const etiquetas={apellido:"Apellido",nombre:"Nombre",nombrecompleto:"Apellido y nombre juntos",dni:"DNI",nac:"Fecha de nacimiento",sexo:"Sexo",domicilio:"Domicilio",barrio:"Barrio",telefono:"Teléfono",escuela:"Escuela",curso:"Curso / grado",centro:"Centro de salud",padron:"Padrón / condición (opcional)",vacuna:"Vacuna aplicada (opcional)",dosis:"Dosis (opcional)",fechaap:"Fecha de aplicación (opcional)",lote:"Lote (opcional)",establecimiento:"Establecimiento (opcional)"};
  if(I.map.fechaap && I.map.fechaap===I.map.nac) delete I.map.fechaap;
  Object.entries(etiquetas).forEach(([k,t])=>{
    form.append(el("label",{},t,el("select",{id:"m-"+k,onchange:e=>{I.map[k]=e.target.value||undefined; prev();}},el("option",{value:""},"— no está —"),...I.headers.map(h=>el("option",{value:h,selected:I.map[k]===h},h)))));
  });
  c.append(form);
  const padSel=new Set(); const padCaja=el("div",{class:"chips",style:"gap:6px"});
  function pintarPadSel(){ padCaja.replaceChildren(...padronCatalogo().filter(t=>t.id!=="otra").map(t=>{ const on=padSel.has(t.id); return el("button",{type:"button",class:"chip"+(on?" ex":""),style:"min-height:36px;cursor:pointer;border:1px solid var(--line,#8884)","aria-pressed":on?"true":"false",onclick:()=>{ if(padSel.has(t.id)) padSel.delete(t.id); else padSel.add(t.id); pintarPadSel(); prev(); }},(on?"✔ ":"")+t.n); })); }
  c.append(el("div",{class:"card",style:"display:flex;flex-direction:column;gap:8px"},el("b",{},"📋 ¿Esta planilla es un padrón?"),el("div",{class:"small muted"},"Tocá la etiqueta que corresponde a TODAS las personas de la planilla (por ejemplo «Hipertensión»). Si ya están en la app, solo se les agrega la etiqueta. Si la planilla trae una columna con la condición de cada una, elegila arriba en «Padrón / condición»."),padCaja)); pintarPadSel();
  const pv=el("div",{class:"card"}); c.append(pv);
  const padDeFila=f=>{ const out=new Set(); if(!I.map.padron) return out; const t=norm(String(f[I.map.padron]??"")); if(!t) return out; padronCatalogo().forEach(x=>{ if(x.id==="otra") return; const n=norm(x.n); if(n&&(t===n||t.includes(n))) out.add(x.id); }); return out; };
  function convertir(f){
    const g=k=>I.map[k]?String(f[I.map[k]]??"").trim():"";
    let ap=g("apellido"), no=g("nombre");
    if(!ap && g("nombrecompleto")){ const t=g("nombrecompleto"); if(t.includes(",")){[ap,no]=t.split(",").map(s=>s.trim());} else { const w=t.split(/\s+/); ap=w.shift()||""; no=w.join(" "); } }
    return {apellido:ap.toUpperCase(),nombre:no,dni:g("dni").replace(/\D/g,""),nac:I.map.nac?fechaDesde(f[I.map.nac]):"",sexo:g("sexo").slice(0,1).toUpperCase(),domicilio:g("domicilio"),barrio:g("barrio"),telefono:g("telefono"),escuela:g("escuela")||(IMPORT_FORZAR&&IMPORT_FORZAR.escuela)||"",curso:g("curso"),centro:g("centro")};
  }
  const IMP_CAMPOS=[["apellido","apellido"],["nombre","nombre"],["dni","DNI"],["nac","fecha de nacimiento"],["sexo","sexo"],["domicilio","domicilio"],["barrio","barrio"],["telefono","teléfono"],["escuela","escuela"],["curso","curso"]];
  function armar(conv){ const items=[]; const porDni=new Map(); const clave=p=>norm((p.apellido||"")+"|"+(p.nombre||"")+"|"+(p.nac||""));
    conv.forEach((p,i)=>{ if(/^ejemplo/i.test(p.apellido||"")||/^(apellidos?|apellido y nombre)$/i.test(norm(p.apellido||"").trim())) return; let ex=p.dni&&S.pacientes.find(x=>x.dni===p.dni);
      if(!ex&&!p.apellido&&!p.nombre) return;
      const datos={}; IMP_CAMPOS.forEach(([k])=>{ if(p[k]) datos[k]=p[k]; }); const cTxt=centroDeTexto(p.centro);
      if(p.dni&&porDni.has(p.dni)){ const it=porDni.get(p.dni); it.filas.push(i); it.juntadas++; Object.keys(datos).forEach(k=>{ if(!it.datos[k]) it.datos[k]=datos[k]; }); return; }
      const it={datos,filas:[i],ex,juntadas:0,estado:"nuevo",completa:[],difiere:[],centroId:cTxt}; if(p.dni) porDni.set(p.dni,it);
      if(ex){ it.estado="ya"; IMP_CAMPOS.forEach(([k,t])=>{ if(!datos[k]||k==="dni") return; if(!String(ex[k]||"").trim()) it.completa.push(k); else if(norm(String(ex[k]))!==norm(String(datos[k]))) it.difiere.push(t+": en la app «"+ex[k]+"», en la planilla «"+datos[k]+"»"); }); }
      else if(!p.dni){ const ck=clave(p); const dupApp=S.pacientes.find(x=>!x.ejemplo&&clave(x)===ck&&ck!=="||")||items.find(y=>!y.ex&&!y.datos.dni&&clave(y.datos)===ck); if(dupApp) it.estado="dup"; }
      items.push(it); });
    return items; }
  function prev(){
    const conv=I.filas.map(convertir); const items=armar(conv); const sinFecha=items.filter(it=>!it.datos.nac&&!it.ex).length; const conVac=!!I.map.vacuna;
    items.forEach(it=>{ const hayVac=conVac&&it.filas.some(ix=>String(I.filas[ix][I.map.vacuna]??"").trim()); const hayPad=padSel.size>0||it.filas.some(ix=>padDeFila(I.filas[ix]).size>0); it.chk=el("input",{type:"checkbox",checked:it.estado==="nuevo"||(it.estado==="ya"&&(it.completa.length>0||hayVac||hayPad)),"aria-label":"Importar esta fila"}); it.chk.addEventListener("change",act);
      const etiq=it.estado==="nuevo"?(it.datos.dni?"🆕 Nuevo":"🆕 Nuevo sin DNI: recibe ID propio (SD-)"):it.estado==="ya"?"✔ Ya está":"⚠ Posible duplicado: mismo apellido, nombre y fecha; destildado, tildalo si es otra persona";
      it.nodo=el("div",{class:"card",style:"padding:10px"},el("label",{class:"check",style:"font-weight:800"},it.chk,((it.datos.apellido||"")+" "+(it.datos.nombre||"")).trim()||("DNI "+it.datos.dni)),
        el("div",{class:"small muted"},["DNI "+(it.datos.dni||"—"),it.datos.nac?fmt(it.datos.nac):"sin fecha",it.datos.escuela,it.datos.curso].filter(Boolean).join(" · ")),
        el("div",{class:"small",style:it.estado==="dup"?"color:var(--warn);font-weight:700":""},etiq),
        it.estado==="ya"?el("div",{class:"small"},it.completa.length?"Se completa: "+it.completa.map(k=>IMP_CAMPOS.find(x=>x[0]===k)[1]).join(", ")+".":(hayPad?"Se le agrega la etiqueta de padrón.":"No hay datos nuevos para completar.")):null,hayPad?el("div",{class:"small",style:"color:var(--accent)"},"Padrón: "+[...new Set([...padSel,...it.filas.flatMap(ix=>[...padDeFila(I.filas[ix])])])].map(padronNombre).join(", ")):null,
        it.difiere.length?el("div",{class:"small",style:"color:var(--warn)"},"No se cambia (distinto en la app): "+it.difiere.join("; ")):null,
        it.juntadas?el("div",{class:"small muted"},"Se juntaron "+(it.juntadas+1)+" filas con el mismo DNI."):null); });
    const btn=el("button",{class:"btn",type:"button"},""); const resumen=el("p",{class:"small muted"},"");
    function act(){ const sel=items.filter(it=>it.chk.checked); const nn=sel.filter(it=>!it.ex).length, cc=sel.length-nn; btn.disabled=!sel.length; btn.textContent=sel.length?"Guardar "+nn+" nuevos"+(cc?" y completar "+cc:""):"Marcá al menos uno"; }
    const nNu=items.filter(it=>it.estado==="nuevo").length, nYa=items.filter(it=>it.estado==="ya").length, nDup=items.filter(it=>it.estado==="dup").length;
    resumen.textContent=conv.length+" filas leídas: "+nNu+" nuevos, "+nYa+" que ya están, "+nDup+" posibles duplicados"+(conv.length-items.length-items.reduce((a,it)=>a+it.juntadas,0)>0?", "+(conv.length-items.length-items.reduce((a,it)=>a+it.juntadas,0))+" sin nombre o de ejemplo (no se importan)":"")+". No se guarda nada hasta que toques Guardar.";
    btn.onclick=()=>{ let nuevos=0, act2=0, vacs=0, sinVac=0, etiq=0;
      const vacunar=(ex,fila)=>{ if(!I.map.vacuna) return; const vt=String(fila[I.map.vacuna]??"").trim(); if(!vt) return;
        const fa=I.map.fechaap?fechaDesde(fila[I.map.fechaap]):""; const r=ex.nac?reglaDesde(ex,vt,I.map.dosis?String(fila[I.map.dosis]??""):""):null;
        if(!r||!fa){ sinVac++; return; }
        ex.historial=ex.historial||[];
        if(!ex.historial.some(h=>h.dosis===r.id&&h.fecha===fa)){ ex.historial.push({rid:uid(),dosis:r.id,fecha:fa,lote:I.map.lote?String(fila[I.map.lote]??"").trim().toUpperCase():"",vacunador:"",lugar:"",establecimiento:I.map.establecimiento?String(fila[I.map.establecimiento]??"").trim():"",condicion:"",obs:"Importado de "+I.nombre,esavi:false}); recalcular(ex,r.id); vacs++; } };
      items.forEach(it=>{ if(!it.chk.checked) return; let ex=it.ex;
        const tagsIt=new Set(padSel); it.filas.forEach(ix=>padDeFila(I.filas[ix]).forEach(t=>tagsIt.add(t)));
        if(ex){ it.completa.forEach(k=>{ ex[k]=it.datos[k]; }); if(it.completa.length){ ex.updated_at=Date.now(); act2++; } }
        else { ex=Object.assign({id:uid(),embarazada:false,aplicadas:{},historial:[]},it.datos); if(it.centroId) ex.centroId=it.centroId; Almacen.alta("pacientes",ex); nuevos++; }
        if(tagsIt.size){ const antes=(ex.padrones||[]).length; ex.padrones=[...new Set([...(ex.padrones||[]),...tagsIt])]; if(ex.padrones.length>antes){ ex.updated_at=Date.now(); etiq++; if(it.ex&&!it.completa.length) act2++; } }
        it.filas.forEach(ix=>vacunar(ex,I.filas[ix])); });
      normalizarIds(); save(); IMPORT=null; const fz=IMPORT_FORZAR; IMPORT_FORZAR=null; cerrarOverlay(); setTab(fz?"escuelas":"pacientes"); toast(nuevos+" nuevos, "+act2+" completados"+(etiq?", "+etiq+" con etiqueta de padrón":"")+(I.map.vacuna?", "+vacs+" vacunas cargadas"+(sinVac?" ("+sinVac+" sin reconocer)":""):"")); };
    act();
    pv.replaceChildren(el("h3",{},"Revisá antes de guardar"),resumen,
      sinFecha?el("p",{class:"small",style:"color:var(--warn)"},sinFecha+" nuevos sin fecha de nacimiento válida: se importan igual, pero no se puede calcular qué vacunas les faltan."):null,
      el("div",{style:"max-height:55vh;overflow:auto;display:flex;flex-direction:column;gap:8px"},items.map(it=>it.nodo)),el("div",{class:"toolbar"},btn)); }
  prev();
  abrirOverlay("Importar planilla",c);
}

