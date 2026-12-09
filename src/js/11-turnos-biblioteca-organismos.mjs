/* ===== TURNOS, CADENA DE FRÍO, AVISOS, CONTACTO (simples y locales) ===== */
const horaAhora=()=>{ const d=new Date(); return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"); };
const MOTIVOS_TURNO={vacuna:"Vacunación",notificacion:"Por notificación de enfermedad",especialidad:"Especialidad del Centro"};
const ESPECIALIDADES_CENTRO=["Medicina general","Pediatría","Enfermería","Obstetricia / ginecología","Odontología","Nutrición","Salud mental / psicología","Trabajo social","Laboratorio","Otra"];
const ORIGENES_TURNO=["Visita domiciliaria","Escuela","Demanda espontánea","Derivación","Otro"];
function abrirTurnos(){
  S.turnos=S.turnos||[]; const hoyS=iso(new Date()); let ver="proximos";
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  const pintar=()=>{
    const T=S.turnos.slice().sort((a,b)=>(a.fecha+(a.hora||""))<(b.fecha+(b.hora||""))?-1:1);
    const hoy=T.filter(t=>t.fecha===hoyS);
    const lista=ver==="hoy"?hoy:ver==="proximos"?T.filter(t=>t.fecha>=hoyS):T.filter(t=>t.fecha<hoyS).reverse();
    const sin=T.filter(t=>t.fecha<hoyS&&!t.estado).length;
    const fila=t=>el("div",{class:"row"},el("div",{class:"main"},el("div",{class:"name"},(t.hora||"")+" · "+t.paciente),el("div",{class:"small muted"},fmt(t.fecha)+(t.motivo&&t.motivo!=="vacuna"?" · "+(MOTIVOS_TURNO[t.motivo]||t.motivo):"")+(t.especialidad?" · "+t.especialidad:"")+(t.vacuna?" · "+t.vacuna:"")+(t.origen?" · desde "+t.origen:"")+(t.dni?" · DNI "+t.dni:"")+(t.tel?" · tel "+t.tel:"")+(t.nota?" · "+t.nota:"")),
      el("div",{class:"toolbar",style:"margin-top:6px"},
        el("button",{class:"btn sm"+(t.estado==="asistio"?"":" ghost"),onclick:()=>{ t.estado=t.estado==="asistio"?"":"asistio"; save(); pintar(); }},"✔ Asistió"),
        el("button",{class:"btn sm"+(t.estado==="falto"?" danger":" ghost"),onclick:()=>{ t.estado=t.estado==="falto"?"":"falto"; save(); pintar(); }},"✖ No asistió"),
        t.pacId&&S.pacientes.some(p=>p.id===t.pacId)?el("button",{class:"btn ghost sm",onclick:()=>{ cerrarOverlay(); flujoRegistro(S.pacientes.find(p=>p.id===t.pacId)); }},"💉 Aplicar"):null,
        el("button",{class:"btn ghost sm",onclick:()=>{ if(confirm("¿Borrar este turno?")){ Almacen.delete("turnos",t); pintar(); } }},"Borrar"))));
    c.replaceChildren(btnDocs("turnos"),
      el("div",{class:"chips"},el("span",{class:"chip ex"},"Hoy: "+hoy.length+" turnos"),sin?el("span",{class:"chip warn"},sin+" pasados sin marcar"):null),
      el("div",{class:"toolbar"},...[["hoy","Hoy"],["proximos","Próximos"],["pasados","Pasados"]].map(([k,t])=>el("button",{class:"btn sm"+(ver===k?"":" ghost"),onclick:()=>{ ver=k; pintar(); }},t)),el("button",{class:"btn sm",style:"margin-left:auto",onclick:()=>nuevo()},"+ Nuevo turno"),el("button",{class:"btn ghost sm",type:"button",onclick:()=>turnosDeFoto()},"📷 Desde foto")),
      lista.length?el("div",{class:"list"},...lista.map(fila)):el("div",{class:"note"},"No hay turnos en esta lista."));
  };
  const nuevo=()=>{
    const q=el("input",{type:"search",placeholder:"Buscar paciente (DNI o apellido) o escribir un nombre",autocomplete:"off"});
    const sel=el("select",{},el("option",{value:""},"— elegir del padrón —"));
    const fecha=el("input",{type:"date",value:hoyS}), hora=el("input",{type:"time",value:"09:00"});
    const vac=el("select",{},el("option",{value:""},"— vacuna (opcional) —"),...VACUNAS.map(v=>el("option",{value:v},v)));
    const nota=el("input",{type:"text",placeholder:"Nota (opcional)"});
    const motivo=el("select",{},Object.entries(MOTIVOS_TURNO).map(([k,n])=>el("option",{value:k},n)));
    const esp=el("select",{},el("option",{value:""},"— especialidad —"),...ESPECIALIDADES_CENTRO.map(x=>el("option",{value:x},x)));
    const enf=el("input",{type:"text",placeholder:"Enfermedad o afección (ej.: sarampión, coqueluche)"});
    const origen=el("select",{},el("option",{value:""},"— de dónde viene —"),...ORIGENES_TURNO.map(x=>el("option",{value:x},x)));
    const dniI=el("input",{type:"text",inputmode:"numeric",placeholder:"DNI"}), telI=el("input",{type:"tel",placeholder:"Teléfono"});
    const filaEsp=el("label",{hidden:true},"Especialidad",esp), filaEnf=el("label",{hidden:true},"Afección",enf), filaVac=el("label",{},"Vacuna",vac);
    motivo.addEventListener("change",()=>{ filaVac.hidden=motivo.value!=="vacuna"; filaEsp.hidden=motivo.value==="vacuna"; filaEnf.hidden=motivo.value!=="notificacion"; });
    sel.addEventListener("change",()=>{ const p=S.pacientes.find(x=>x.id===sel.value); if(p){ if(p.dni&&!dniI.value) dniI.value=p.dni; if(p.telefono&&!telI.value) telI.value=p.telefono; } });
    q.addEventListener("input",()=>{ const t=norm(q.value), d=q.value.replace(/\D/g,""); sel.replaceChildren(el("option",{value:""},"— elegir del padrón —")); if(t.length<2) return;
      S.pacientes.filter(p=>!p.ejemplo&&(norm(p.apellido+" "+p.nombre).includes(t)||(d.length>=3&&(p.dni||"").includes(d)))).slice(0,15).forEach(p=>sel.append(el("option",{value:p.id},nombreCompleto(p)+(p.dni?" · "+p.dni:"")))); });
    const f=el("form",{class:"form"},el("label",{},"Paciente",q,sel),el("label",{},"Fecha",fecha),el("label",{},"Hora",hora),el("label",{},"Motivo del turno",motivo),filaVac,filaEsp,filaEnf,el("label",{},"Viene de",origen),el("label",{},"DNI",dniI),el("label",{},"Teléfono",telI),el("label",{},"Nota",nota),
      el("div",{class:"toolbar"},el("button",{class:"btn",type:"submit"},"Guardar turno"),el("button",{class:"btn ghost",type:"button",onclick:()=>cerrarSheet()},"Cancelar")));
    f.prepend(botonFotoCampos(f,"Leo DNI, teléfono, nombre y fecha de una foto de su DNI o ficha."));
    f.addEventListener("submit",e=>{ e.preventDefault(); const p=S.pacientes.find(x=>x.id===sel.value); const nombre=p?nombreCompleto(p):q.value.trim(); if(!nombre){ toast("Elegí o escribí el paciente"); return; } if(!fecha.value){ toast("Falta la fecha"); return; }
      Almacen.save("turnos",{id:uid(),fecha:fecha.value,hora:hora.value,pacId:p?p.id:"",paciente:nombre,motivo:motivo.value,vacuna:motivo.value==="vacuna"?vac.value:"",especialidad:motivo.value==="vacuna"?"":esp.value,afeccion:enf.value.trim(),origen:origen.value,dni:dniI.value.replace(/\D/g,""),tel:telI.value.trim(),nota:(enf.value.trim()&&motivo.value==="notificacion"?enf.value.trim()+(nota.value.trim()?" · ":""):"")+nota.value.trim(),estado:""}); cerrarSheet(); pintar(); toast("Turno guardado"); });
    abrirSheet("Nuevo turno",f); };
  pintar(); abrirOverlay("Turnos",c);
}
function heladerasLista(){ const a=S.ajustes=S.ajustes||{}; if(!Array.isArray(a.heladeras)||!a.heladeras.length) a.heladeras=[{id:"h1",nombre:"Heladera 1"},{id:"h2",nombre:"Heladera 2"}]; return a.heladeras; }
function nombreHeladera(id){ const h=heladerasLista().find(x=>x.id===id); return h?h.nombre:"Sin especificar"; }
function editarHeladeras(volver){ const HL=heladerasLista(); const filas=el("div",{style:"display:flex;flex-direction:column;gap:8px"});
  const campos=[]; const pintarF=()=>{ filas.replaceChildren(...HL.map((h,i)=>{ const inp=el("input",{value:h.nombre,"aria-label":"Nombre de la heladera "+(i+1),placeholder:"Nombre del equipo"}); campos[i]=inp; return el("label",{},"Heladera "+(i+1),inp); })); };
  pintarF(); const msg=el("div",{class:"small muted"},"Podés poner el nombre real del equipo (por ejemplo «Heladera 1 - Vacunatorio»). Los registros ya cargados no se pierden aunque cambies el nombre.");
  const guardar=()=>{ HL.forEach((h,i)=>{ const v=(campos[i].value||"").trim(); if(v) h.nombre=v; }); S.ajustes.heladeras=HL; save(); cerrarSheet(); if(volver) volver(); toast("Heladeras guardadas"); };
  const f=el("div",{class:"form"},msg,filas,el("div",{class:"toolbar"},el("button",{class:"btn",type:"button",onclick:guardar},"Guardar"),el("button",{class:"btn ghost",type:"button",onclick:()=>{ HL.forEach((h,i)=>{ const v=(campos[i].value||"").trim(); if(v) h.nombre=v; }); HL.push({id:uid(),nombre:"Heladera "+(HL.length+1)}); pintarF(); }},"+ Agregar heladera"),el("button",{class:"btn ghost",type:"button",onclick:()=>cerrarSheet()},"Cancelar")));
  abrirSheet("Heladeras",f); }
/* Cadena de frío por foto: se lee la planilla de temperaturas (fecha y una o dos temperaturas por renglón: mañana y tarde) y se revisa antes de guardar */
function frioParse(texto){ const out=[]; const y0=hoy.getFullYear();
  String(texto||"").split(/\r?\n/).forEach(l=>{ const m=/(^|[^\d])(\d{1,2})\s*[\/\-.]\s*(\d{1,2})(?:\s*[\/\-.]\s*(\d{2,4}))?(?!\d)/.exec(l); if(!m) return; const d=+m[2], mo=+m[3]; if(d<1||d>31||mo<1||mo>12) return;
    let y=m[4]?(+m[4]<100?2000+ +m[4]:+m[4]):y0; let f=y+"-"+String(mo).padStart(2,"0")+"-"+String(d).padStart(2,"0"); if(!m[4]&&f>iso(hoy)) f=(y0-1)+f.slice(4); if(isNaN(parseISO(f))||parseISO(f).getDate()!==d) return;
    const resto=l.slice(m.index+m[0].length); const t=[]; String(resto).replace(/(-?\d{1,2})\s*[.,]\s*(\d)(?!\d)/g,(a,i,dec)=>{ const v=parseFloat(i+"."+dec); if(v>=-15&&v<=30) t.push(v); return a; });
    if(!t.length) String(resto).replace(/(?:^|[^\d.,])(\d{1,2})(?![\d.,])/g,(a,i)=>{ const v=+i; if(v>=0&&v<=15) t.push(v); return a; });
    t.slice(0,2).forEach((v,i)=>out.push({fecha:f,turno:i===0?"mañana":"tarde",temp:v})); });
  return out; }
function leerFrioDeFoto(volver){
  const estado=el("div",{class:"small muted"}); const barra=el("progress",{max:1,value:0,hidden:true,style:"width:100%"});
  async function procesar(f){ barra.hidden=false; estado.textContent="Leyendo la planilla… (puede tardar un poco)"; window._ocrProg=p=>{ barra.value=p; };
    try{ const cv=await imagenACanvas(f); const txt=await ocrDe(cv); window._ocrProg=null; barra.hidden=true; const filas=frioParse(txt); if(!filas.length){ estado.textContent="No encontré renglones con fecha y temperatura. Probá con otra foto más derecha y con buena luz, o cargalo a mano."; return; } revisarFrio(filas,[f]); }
    catch(e){ window._ocrProg=null; barra.hidden=true; estado.textContent="No pude leer la foto: "+(e&&e.message||e); } }
  const inp=el("input",{type:"file",accept:"image/*",hidden:true,onchange:e=>{ const f=e.target.files[0]; e.target.value=""; if(f) procesar(f); }});
  abrirSheet("Cargar temperaturas desde foto",el("div",{style:"display:flex;flex-direction:column;gap:10px"},el("p",{class:"small muted"},"Sacale una foto a la planilla de temperaturas: un renglón por día, con la fecha y la temperatura de la mañana y de la tarde. Se lee en este celular y antes de guardar revisás todo."),el("button",{class:"btn big",type:"button",onclick:()=>abrirCamaraGuia(f=>procesar(f),m=>toast(m))},"📷 Sacar foto con guía"),el("button",{class:"btn ghost",type:"button",onclick:()=>inp.click()},"📎 Elegir una foto"),estado,barra,inp)); }
function revisarFrio(filas,fotos){
  const HL=heladerasLista(); const he=el("select",{"aria-label":"Heladera"},HL.map(h=>el("option",{value:h.id},h.nombre))); he.value=(S.ajustes.heladeraUlt&&HL.some(h=>h.id===S.ajustes.heladeraUlt))?S.ajustes.heladeraUlt:HL[0].id;
  const R=filas.map(r=>{ const chk=el("input",{type:"checkbox",checked:true}); const f=el("input",{type:"date",value:r.fecha,max:iso(hoy)}); const tn=el("select",{},["mañana","tarde"].map(x=>el("option",{value:x,selected:r.turno===x},x))); const t=el("input",{type:"number",step:"0.1",inputmode:"decimal",value:r.temp,style:"width:80px"}); return {chk,f,tn,t}; });
  const fila=x=>el("div",{class:"row",style:"gap:6px;flex-wrap:wrap;align-items:center"},x.chk,x.f,x.tn,x.t,el("span",{class:"small muted"},"°C"));
  const btn=el("button",{class:"btn",type:"button",onclick:()=>{ let n=0,dup=0,fu=0; const ya=new Set((S.frio||[]).filter(z=>z.heladeraId===he.value).map(z=>z.fecha+"|"+z.turno));
    R.forEach(x=>{ if(!x.chk.checked) return; const v=parseFloat(String(x.t.value).replace(",",".")); if(isNaN(v)||!x.f.value) return; const k=x.f.value+"|"+x.tn.value; if(ya.has(k)){ dup++; return; } ya.add(k); Almacen.save("frio",{id:uid(),heladeraId:he.value,fecha:x.f.value,turno:x.tn.value,temp:v,nota:"Cargado desde foto; revisar"}); n++; if(v<2||v>8) fu++; });
    S.ajustes.heladeraUlt=he.value; save(); cerrarSheet(); cerrarOverlay(); toast(n+" registros guardados"+(dup?", "+dup+" ya estaban":"")+(fu?" · ⚠ "+fu+" fuera de 2–8 °C":"")); abrirFrio(); }},"Guardar lo tildado");
  abrirSheet("Revisá lo leído",el("div",{style:"display:flex;flex-direction:column;gap:10px"},el("div",{class:"note"},"Se leyeron "+filas.length+" temperaturas. Corregí lo que esté mal y destildá lo que no sirva."),el("label",{},"Heladera",he),...R.map(fila),btn)); }
function abrirFrio(){
  S.frio=S.frio||[]; const hoyS=iso(new Date()); const turnoAhora=new Date().getHours()<14?"mañana":"tarde";
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  const fuera=t=>t<2||t>8; let filtroH="todas";
  const pintar=()=>{ const HL=heladerasLista();
    const R=S.frio.filter(x=>filtroH==="todas"||(filtroH==="sin"?!x.heladeraId||!HL.some(h=>h.id===x.heladeraId):x.heladeraId===filtroH)).sort((a,b)=>(a.fecha+(a.turno==="tarde"?"1":"0"))<(b.fecha+(b.turno==="tarde"?"1":"0"))?1:-1);
    const t=el("input",{type:"number",step:"0.1",inputmode:"decimal",placeholder:"Ej: 4.5",style:"font-size:1.4rem;font-weight:800"});
    const tn=el("select",{},el("option",{value:"mañana"},"Mañana"),el("option",{value:"tarde"}," Tarde")); tn.value=turnoAhora;
    const fe=el("input",{type:"date",value:hoyS}); const no=el("input",{type:"text",placeholder:"Nota (opcional)"});
    const he=el("select",{},HL.map(h=>el("option",{value:h.id},h.nombre))); he.value=(S.ajustes.heladeraUlt&&HL.some(h=>h.id===S.ajustes.heladeraUlt))?S.ajustes.heladeraUlt:HL[0].id;
    const aviso=el("div",{});
    const f=el("form",{class:"card form"},el("h3",{style:"margin:0"},"🌡️ Registrar temperatura de la heladera"),el("label",{},"Heladera",he),el("label",{},"Temperatura (°C)",t),el("label",{},"Momento",tn),el("label",{},"Fecha",fe),el("label",{},"Nota",no),aviso,el("button",{class:"btn",type:"submit"},"Guardar registro"),el("button",{class:"btn ghost",type:"button",onclick:()=>leerFrioDeFoto()},"📷 Cargar temperaturas desde foto de la planilla"));
    f.addEventListener("submit",e=>{ e.preventDefault(); const v=parseFloat(String(t.value).replace(",",".")); if(isNaN(v)||v<-40||v>40){ toast("Escribí una temperatura válida"); return; }
      S.ajustes.heladeraUlt=he.value; Almacen.save("frio",{id:uid(),heladeraId:he.value,fecha:fe.value||hoyS,turno:tn.value,temp:v,nota:no.value.trim()}); pintar(); toast(fuera(v)?"⚠️ Fuera de 2–8 °C en "+nombreHeladera(he.value):"Registro guardado en "+nombreHeladera(he.value)); });
    const hoyR=S.frio.filter(x=>x.fecha===hoyS); const fal=[]; HL.forEach(h=>["mañana","tarde"].forEach(m=>{ if(!hoyR.some(x=>x.turno===m&&x.heladeraId===h.id)&&(m==="mañana"||new Date().getHours()>=14)) fal.push((HL.length>1?h.nombre+" ":"")+m); }));
    const ult=R[0]; const fuera_hoy=hoyR.filter(x=>fuera(x.temp)); const alertaHoy=fuera_hoy.length>0; const nomFuera=[...new Set(fuera_hoy.map(x=>nombreHeladera(x.heladeraId)))].join(", ");
    c.replaceChildren(btnDocs("frio"),
      el("div",{class:"note",style:alertaHoy?"background:var(--bad-soft,#fde8e8);color:var(--bad,#a11)":""},alertaHoy?"⚠️ Hoy hubo una temperatura fuera de 2–8 °C en: "+nomFuera+". No uses las vacunas hasta confirmar con el responsable de cadena de frío y seguir lo que indica el Manual.":(fal.length?"Falta el registro de hoy ("+fal.join(", ")+").":"Hoy está al día. Rango correcto: entre 2 y 8 °C.")),
      f,
      el("div",{class:"card small"},el("b",{},"Última temperatura por heladera"),...HL.map(h=>{ const u=S.frio.filter(x=>x.heladeraId===h.id).sort((a,b)=>(a.fecha+(a.turno==="tarde"?"1":"0"))<(b.fecha+(b.turno==="tarde"?"1":"0"))?1:-1)[0]; return el("div",{style:u&&fuera(u.temp)?"color:var(--bad,#b00)":""},h.nombre+": "+(u?u.temp.toFixed(1)+" °C · "+fmt(u.fecha)+" "+u.turno+(fuera(u.temp)?" ⚠️":""):"sin registros")); }),el("div",{class:"toolbar",style:"margin-top:6px"},el("button",{class:"btn ghost sm",type:"button",onclick:()=>editarHeladeras(pintar)},"⚙ Nombres de heladeras"))),
      el("h3",{style:"margin:4px 0"},"Historial"),
      el("label",{class:"small"},"Ver: ",(()=>{ const sel=el("select",{"aria-label":"Filtrar por heladera"},el("option",{value:"todas"},"Todas las heladeras"),...HL.map(h=>el("option",{value:h.id},h.nombre)),el("option",{value:"sin"},"Sin especificar")); sel.value=filtroH; sel.addEventListener("change",()=>{ filtroH=sel.value; pintar(); }); return sel; })()),
      R.length?el("div",{class:"list"},...R.slice(0,60).map(x=>el("div",{class:"row"},el("div",{class:"main"},el("div",{class:"name",style:fuera(x.temp)?"color:var(--bad,#b00)":""},x.temp.toFixed(1)+" °C"+(fuera(x.temp)?" ⚠️ fuera de rango":"")),el("div",{class:"small muted"},nombreHeladera(x.heladeraId)+" · "+fmt(x.fecha)+" · "+x.turno+(x.nota?" · "+x.nota:"")),(!x.heladeraId||!HL.some(h=>h.id===x.heladeraId))?el("select",{"aria-label":"Asignar heladera",onchange:e=>{ if(e.target.value){ x.heladeraId=e.target.value; Almacen.save("frio",x); pintar(); } }},el("option",{value:""},"Asignar a una heladera…"),...HL.map(h=>el("option",{value:h.id},h.nombre))):null),el("button",{class:"btn ghost sm",onclick:()=>{ if(confirm("¿Borrar este registro?")){ Almacen.delete("frio",x); pintar(); } }},"Borrar")))):el("div",{class:"note"},"Todavía no hay registros."));
  };
  pintar(); abrirOverlay("Cadena de frío",c);
}
function avisosApp(){
  const L=[]; const hoyS=iso(new Date());
  try{ const a=alertasStock(); if(a.vencidos) L.push({n:"bad",t:a.vencidos+" lotes vencidos con dosis",s:"Revisá Stock",f:abrirStock}); if(a.porvencer) L.push({n:"warn",t:a.porvencer+" lotes vencen en 30 días",s:"Revisá Stock",f:abrirStock}); if(a.poco) L.push({n:"warn",t:a.poco+" lotes con poco stock",s:"Revisá Stock",f:abrirStock}); }catch(e){}
  try{ const n=paraPasar().length; if(n) L.push({n:"warn",t:n+" aplicaciones por cargar en SISA / Acuario",s:"Lo registrado acá hay que cargarlo también en NomiVac",f:abrirParaPasar}); }catch(e){}
  (S.turnos||[]).filter(t=>t.fecha===hoyS).length&&L.push({n:"",t:(S.turnos||[]).filter(t=>t.fecha===hoyS).length+" turnos para hoy",s:"Abrí Turnos",f:abrirTurnos});
  const sinMarcar=(S.turnos||[]).filter(t=>t.fecha<hoyS&&!t.estado).length; if(sinMarcar) L.push({n:"warn",t:sinMarcar+" turnos pasados sin marcar",s:"Marcá si asistieron o no",f:abrirTurnos});
  try{ vigAlertas().forEach(a=>L.push({n:a.n,t:a.t,s:a.s,f:abrirVigilancia})); }catch(e){}
  const fr=S.frio||[]; const frF=fr.filter(x=>x.fecha===hoyS&&(x.temp<2||x.temp>8)); if(frF.length) L.push({n:"bad",t:"Heladera fuera de 2–8 °C hoy: "+[...new Set(frF.map(x=>nombreHeladera(x.heladeraId)))].join(", "),s:"Cadena de frío",f:abrirFrio}); else { const sinH=heladerasLista().filter(h=>!fr.some(x=>x.fecha===hoyS&&x.heladeraId===h.id)); if(sinH.length) L.push({n:"warn",t:"Falta registrar la temperatura de hoy: "+sinH.map(h=>h.nombre).join(", "),s:"Cadena de frío",f:abrirFrio}); }
  try{ tareasHark().filter(x=>!x.hecho).forEach(x=>L.push({n:"",t:"Tarea: "+x.t,s:"Pendiente",f:()=>abrirAsistente()})); }catch(e){}
  const reales=S.pacientes.filter(p=>!p.ejemplo).length; const dias=S.ultimaCopia?Math.floor((new Date()-parseISO(S.ultimaCopia))/86400000):null;
  if(reales&&(dias==null||dias>=7)) L.push({n:"warn",t:dias==null?"Todavía no hiciste copia de seguridad":"Última copia de seguridad: hace "+dias+" días",s:"Respaldos",f:()=>{ cerrarOverlay(); irADatos("Copia de seguridad"); }});
  return L;
}
function abrirAvisos(){
  const L=avisosApp();
  abrirOverlay("Avisos",el("div",{style:"display:flex;flex-direction:column;gap:12px"},
    L.length?el("div",{class:"list"},...L.map(a=>el("button",{class:"row",type:"button",onclick:a.f},el("span",{class:"qa-ic",style:"background:"+(a.n==="bad"?"#c0392b":a.n==="warn"?"#f29a1f":"#0F5C6E")},a.n==="bad"?"!":a.n==="warn"?"⚠":"i"),el("div",{class:"main"},el("div",{class:"name"},a.t),el("div",{class:"small muted"},a.s)),el("span",{class:"muted"},"›")))):el("div",{class:"note"},"✅ No hay avisos. Todo en orden.")));
}
function abrirContacto(){
  S.ajustes.contacto=S.ajustes.contacto||{}; const C=S.ajustes.contacto;
  const campos=[["tel","Teléfono del Centro"],["dir","Dirección"],["hor","Horario del vacunatorio"],["resp","Responsable"],["mail","Correo"]];
  const ins=campos.map(([k,t])=>[k,el("input",{type:"text",value:C[k]||"",placeholder:t})]);
  const f=el("form",{class:"card form"},el("h3",{style:"margin:0"},"Datos del Centro (se guardan solo en este celular)"),...ins.map(([k,i],n)=>el("label",{},campos[n][1],i)),el("button",{class:"btn",type:"submit"},"Guardar"));
  f.prepend(botonFotoCampos(f,"Foto o archivo con los datos del Centro."));
  f.addEventListener("submit",e=>{ e.preventDefault(); ins.forEach(([k,i])=>{ C[k]=i.value.trim(); }); save(); toast("Datos guardados"); });
  const link=(t,u)=>el("a",{class:"btn",href:u,target:"_blank",rel:"noopener noreferrer"},t);
  const ver=[["tel","📞","tel:"],["mail","✉️","mailto:"]].filter(([k])=>C[k]).map(([k,ic,p])=>el("a",{class:"btn ghost",href:p+C[k].replace(/\s/g,"")},ic+" "+C[k]));
  abrirOverlay("Contacto",el("div",{style:"display:flex;flex-direction:column;gap:12px"},btnDocs("contacto"),
    el("div",{class:"card"},el("h3",{style:"margin:0 0 4px"},"Vacunatorio · C.S. N° 41 Gerónimo Angeletti"),el("p",{class:"small muted",style:"margin:0 0 8px"},"Tres Cerritos · Salta"+(C.dir?" · "+C.dir:"")+(C.hor?" · "+C.hor:"")+(C.resp?" · Responsable: "+C.resp:"")),el("div",{class:"toolbar"},...ver)),
    el("div",{class:"card"},el("h3",{style:"margin:0 0 8px"},"Sistemas"),el("div",{class:"toolbar"},link("SISA / NomiVac",ENLACES_FIJOS[0][1]),link("Acuario SAFESA",ENLACES_FIJOS[1][1])),el("p",{class:"small muted",style:"margin:8px 0 0"},"Entrás con tu propio usuario; la app nunca pide ni guarda claves.")),
    f));
}

/* ===================== BIBLIOTECA (Google Drive, solo lectura) ===================== */
// Usa Google Identity Services (token en memoria, nunca se guarda). Solo LEE la carpeta elegida; no escribe ni borra nada en Drive.
// La lista de archivos y las copias bajadas quedan cifradas en este celular y funcionan sin internet.
const BIB={tok:null,exp:0,cli:null};
const bibCfg=()=>{ S.ajustes.bib=S.ajustes.bib||{}; return S.ajustes.bib; };
const MIME_CARPETA="application/vnd.google-apps.folder";
function bibCargarGIS(){ return new Promise((ok,mal)=>{ if(window.google&&google.accounts&&google.accounts.oauth2) return ok(); if(navigator.onLine===false) return mal(new Error("Sin internet: no se puede conectar con Google ahora.")); const s=document.createElement("script"); s.src="https://accounts.google.com/gsi/client"; s.async=true; s.onload=()=>ok(); s.onerror=()=>mal(new Error("No se pudo cargar el inicio de sesión de Google.")); document.head.append(s); }); }
async function bibToken(forzar){
  if(!forzar&&BIB.tok&&Date.now()<BIB.exp-60000) return BIB.tok;
  const C=bibCfg(); if(!C.clientId) throw new Error("Falta el ID de cliente de Google (ver «Cómo configurarlo»).");
  await bibCargarGIS();
  return new Promise((ok,mal)=>{ try{
    BIB.cli=google.accounts.oauth2.initTokenClient({client_id:C.clientId,scope:"https://www.googleapis.com/auth/drive.readonly",callback:r=>{ if(r&&r.access_token){ BIB.tok=r.access_token; BIB.exp=Date.now()+(+r.expires_in||3600)*1000; ok(BIB.tok); } else mal(new Error((r&&r.error_description)||(r&&r.error)||"Google no dio permiso.")); },error_callback:e=>mal(new Error((e&&e.message)||"Se canceló el permiso de Google."))});
    BIB.cli.requestAccessToken({prompt:BIB.tok?"":"consent"}); }catch(e){ mal(e); } });
}
async function bibApi(url,opts){ let t=await bibToken(); let r=await fetch(url,Object.assign({headers:{Authorization:"Bearer "+t}},opts||{})); if(r.status===401){ BIB.tok=null; t=await bibToken(true); r=await fetch(url,Object.assign({headers:{Authorization:"Bearer "+t}},opts||{})); } if(!r.ok){ let m=""; try{ m=(await r.json()).error.message; }catch(e){} throw new Error("Drive respondió "+r.status+(m?": "+m:"")); } return r; }
async function bibListar(padre){ const out=[]; let pg=""; do{ const q=encodeURIComponent("'"+padre+"' in parents and trashed=false"); const r=await bibApi("https://www.googleapis.com/drive/v3/files?q="+q+"&pageSize=200&fields="+encodeURIComponent("nextPageToken,files(id,name,mimeType,size,modifiedTime)")+(pg?"&pageToken="+pg:"")); const j=await r.json(); out.push(...(j.files||[])); pg=j.nextPageToken||""; }while(pg); return out; }
function bibIdDeLink(t){ t=(t||"").trim(); const m=/folders\/([A-Za-z0-9_-]{10,})/.exec(t)||/[?&]id=([A-Za-z0-9_-]{10,})/.exec(t); return m?m[1]:(/^[A-Za-z0-9_-]{15,}$/.test(t)?t:""); }
async function bibBuscarRaiz(){ const q=encodeURIComponent("name='Vacunatorio Tres Cerritos' and mimeType='"+MIME_CARPETA+"' and trashed=false"); const r=await bibApi("https://www.googleapis.com/drive/v3/files?q="+q+"&fields="+encodeURIComponent("files(id,name)")); return (await r.json()).files||[]; }
async function bibSincronizar(prog){
  const C=bibCfg(); if(!C.raiz){ const f=await bibBuscarRaiz(); if(f.length!==1) throw new Error(f.length?"Hay varias carpetas con ese nombre: pegá el enlace de la correcta.":"No encontré la carpeta «Vacunatorio Tres Cerritos» en esta cuenta de Google. Pegá el enlace de la carpeta."); C.raiz={id:f[0].id,name:f[0].name}; }
  const idx=[]; const cola=[C.raiz.id]; let n=0;
  while(cola.length&&n<400){ const pid=cola.shift(); n++; const L=await bibListar(pid); for(const f of L){ idx.push({id:f.id,n:f.name,m:f.mimeType,s:+f.size||0,f:(f.modifiedTime||"").slice(0,10),p:pid}); if(f.mimeType===MIME_CARPETA) cola.push(f.id); } if(prog) prog(idx.length); }
  C.idx=idx; C.fecha=iso(new Date()); save(); return idx.length;
}
const bibEsNativo=m=>/^application\/vnd\.google-apps\./.test(m)&&m!==MIME_CARPETA;
function bibExport(m){ if(m==="application/vnd.google-apps.spreadsheet") return {mime:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",ext:".xlsx"}; return {mime:"application/pdf",ext:".pdf"}; }
function bibTipoNombre(f){ if(bibEsNativo(f.m)){ const e=bibExport(f.m); return {mime:e.mime,nombre:f.n+(f.n.toLowerCase().endsWith(e.ext)?"":e.ext)}; } return {mime:f.m,nombre:f.n}; }
async function bibBajarBlob(f){ const url=bibEsNativo(f.m)?"https://www.googleapis.com/drive/v3/files/"+f.id+"/export?mimeType="+encodeURIComponent(bibExport(f.m).mime):"https://www.googleapis.com/drive/v3/files/"+f.id+"?alt=media"; const r=await bibApi(url); return await r.blob(); }
const BIB_MAX=60*1024*1024;
async function bibGuardarOffline(f){ const C=bibCfg(); C.off=C.off||{}; if(f.s>BIB_MAX) throw new Error("«"+f.n+"» pesa más de 60 MB: no se baja."); const b=await bibBajarBlob(f); const d=await leerComoDataURL(b); await ADJ.put("bib_"+f.id,d); C.off[f.id]={tam:b.size,fecha:iso(new Date()),f:f.f}; save(); return d; }
async function bibAbrir(f){
  const C=bibCfg(); let d=null; if(C.off&&C.off[f.id]){ try{ d=await ADJ.get("bib_"+f.id); }catch(e){} }
  let blob; const t=bibTipoNombre(f);
  if(d) blob=dataURLaBlob(d); else { toast("Descargando…"); try{ blob=await bibBajarBlob(f); }catch(e){ toast(navigator.onLine===false?"Sin internet y todavía no la bajaste al celular":e.message); return; } }
  if(blob.type!==t.mime&&t.mime) blob=new Blob([blob],{type:t.mime});
  if(/pdf$|^image\//.test(t.mime)){ const u=URL.createObjectURL(blob); const w=window.open(u,"_blank"); if(!w) guardarArchivo(t.nombre,blob); } else guardarArchivo(t.nombre,blob);
}
function bibTam(n){ return n>=1048576?(n/1048576).toFixed(1)+" MB":n>=1024?Math.round(n/1024)+" KB":(n||0)+" B"; }
function abrirBibliotecaDrive(){
  const C=bibCfg(); let carpeta=C.raiz?C.raiz.id:null, q=""; const ruta=[];
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"}); const msg=el("div",{class:"note",hidden:true});
  const decir=t=>{ msg.hidden=!t; msg.textContent=t||""; };
  const mic=el("input",{type:"search",placeholder:"Buscar por nombre…",style:"flex:1;min-height:46px"}); mic.addEventListener("input",()=>{ q=mic.value; lista(); });
  const zona=el("div",{});
  async function conectar(){ try{ decir("Abriendo Google…"); await bibToken(); decir("Conectado. Buscando archivos…"); const n=await bibSincronizar(k=>decir("Leyendo la carpeta… "+k+" archivos")); carpeta=bibCfg().raiz.id; decir(""); toast(n+" archivos en la Biblioteca"); pintar(); }catch(e){ decir(e.message); } }
  async function bajarTodo(){ const I=(C.idx||[]).filter(f=>f.m!==MIME_CARPETA&&!(C.off&&C.off[f.id])); if(!I.length){ toast("Ya está todo bajado"); return; } let ok=0,mal=0; for(const f of I){ decir("Bajando "+(ok+mal+1)+" de "+I.length+": "+f.n); try{ await bibGuardarOffline(f); ok++; }catch(e){ mal++; if(/Falta|permiso|cancel/i.test(e.message)){ decir(e.message); return; } } } decir(""); toast(ok+" bajados"+(mal?" · "+mal+" no se pudieron":"")); lista(); }
  function fila(f){ const es=f.m===MIME_CARPETA, off=C.off&&C.off[f.id];
    if(es) return el("button",{class:"row",type:"button",onclick:()=>{ ruta.push(carpeta); carpeta=f.id; q=""; mic.value=""; lista(); }},el("span",{class:"qa-ic",style:"background:#f29a1f"},"📁"),el("div",{class:"main"},el("div",{class:"name"},f.n),el("div",{class:"small muted"},(C.idx.filter(x=>x.p===f.id).length)+" elementos")),el("span",{class:"muted"},"›"));
    return el("div",{class:"row"},el("div",{class:"main"},el("div",{class:"name"},f.n),el("div",{class:"small muted"},(f.s?bibTam(f.s)+" · ":"")+(f.f?fmt(f.f)+" · ":"")+(off?"✅ en el celular":"☁ solo en Drive")),
      el("div",{class:"toolbar",style:"margin-top:6px"},el("button",{class:"btn sm",onclick:()=>bibAbrir(f)},"Abrir"),
        off?el("button",{class:"btn ghost sm",onclick:async()=>{ try{ await ADJ.del("bib_"+f.id); }catch(e){} delete C.off[f.id]; save(); lista(); }},"Quitar del celular"):el("button",{class:"btn ghost sm",onclick:async()=>{ try{ decir("Bajando…"); await bibGuardarOffline(f); decir(""); toast("Guardado para usar sin internet"); lista(); }catch(e){ decir(e.message); } }},"⬇ Bajar al celular")))); }
  function lista(){ const I=C.idx||[]; const nom=id=>(I.find(x=>x.id===id)||{n:C.raiz&&C.raiz.name}).n;
    let L; if(q.trim()){ const t=norm(q); L=I.filter(f=>norm(f.n).includes(t)).slice(0,100); } else L=I.filter(f=>f.p===carpeta).sort((a,b)=>(a.m===MIME_CARPETA?0:1)-(b.m===MIME_CARPETA?0:1)||a.n.localeCompare(b.n,"es",{numeric:true}));
    zona.replaceChildren(...[
      !q.trim()&&ruta.length?el("button",{class:"btn ghost sm",type:"button",onclick:()=>{ carpeta=ruta.pop(); lista(); }},"← "+nom(ruta[ruta.length-1]||carpeta)+" (subir)"):null,
      !q.trim()?el("div",{class:"small muted",style:"margin:4px 0"},"📁 "+nom(carpeta)):el("div",{class:"small muted",style:"margin:4px 0"},L.length+" resultados"),
      L.length?el("div",{class:"list"},...L.map(fila)):el("div",{class:"note"},"No hay nada acá.")].filter(Boolean)); const cnt=c.querySelector("#bib-cnt"); if(cnt) cnt.textContent=Object.keys(C.off||{}).length+" en el celular"; }
  function pintar(){ const hay=!!(C.idx&&C.idx.length);
    c.replaceChildren(...[msg,
      !C.clientId?el("div",{class:"card"},el("h3",{style:"margin:0 0 6px"},"Google Drive (avanzado)"),el("p",{class:"small muted"},"Necesita un ID de cliente de Google. Si no lo tenés, usá «Agregar archivos» en la Biblioteca."),el("button",{class:"btn",onclick:config},"Pegar el ID de cliente")):null,
      C.clientId?el("div",{class:"toolbar"},el("button",{class:"btn",onclick:conectar},hay?"🔄 Actualizar desde Drive":"🔗 Conectar con Google Drive"),hay?el("button",{class:"btn ghost",onclick:bajarTodo},"⬇ Bajar todo"):null,el("button",{class:"btn ghost sm",onclick:config},"⚙")):null,
      hay?el("div",{class:"small muted"},"Lista del "+fmt(C.fecha)+" · "+C.idx.filter(f=>f.m!==MIME_CARPETA).length+" archivos · ",el("span",{id:"bib-cnt"},Object.keys(C.off||{}).length+" en el celular")):null,
      hay?el("div",{class:"toolbar",style:"flex-wrap:nowrap"},mic):null, hay?zona:null,
      !hay&&C.clientId?el("div",{class:"note"},"Tocá «Conectar con Google Drive», elegí la cuenta del Centro y aceptá. Después podés buscar y bajar archivos para usarlos sin internet."):null,
      el("p",{class:"small muted"},"🔒 Solo lee archivos (no escribe ni borra nada en Drive). El permiso de Google no se guarda: se pide cada vez. Los archivos bajados quedan cifrados en este celular. No se manda ningún dato de pacientes a Google.")].filter(Boolean));
    if(hay) lista(); }
  function config(){
    const ci=el("input",{type:"text",value:C.clientId||"",placeholder:"Pegá acá el ID de cliente (termina en .apps.googleusercontent.com)"}); const li=el("input",{type:"text",value:"",placeholder:"(Opcional) enlace de la carpeta de Drive"});
    const f=el("form",{class:"form"},
      el("p",{class:"small muted",style:"margin:0"},"Opción avanzada: solo para quien ya tenga un ID de cliente de Google. No hace falta para usar la Biblioteca."),
      el("label",{},"ID de cliente",ci),el("label",{},"Enlace de la carpeta (solo si no la encuentra sola)",li),
      el("div",{class:"toolbar"},el("button",{class:"btn",type:"submit"},"Guardar"),C.clientId?el("button",{class:"btn ghost",type:"button",onclick:()=>{ BIB.tok=null; delete C.clientId; save(); cerrarSheet(); pintar(); }},"Quitar"):null));
    f.addEventListener("submit",e=>{ e.preventDefault(); const v=ci.value.trim(); if(v&&!/\.apps\.googleusercontent\.com$/.test(v)){ toast("Ese ID no parece correcto"); return; } C.clientId=v; const id=bibIdDeLink(li.value); if(li.value.trim()&&!id){ toast("No entendí el enlace de la carpeta"); return; } if(id){ C.raiz={id,name:"Vacunatorio Tres Cerritos"}; C.idx=[]; carpeta=id; } save(); cerrarSheet(); pintar(); toast("Guardado"); });
    abrirSheet("Conectar Google Drive",f); }
  pintar(); abrirOverlay("Biblioteca · Drive",c);
}

/* ===================== BIBLIOTECA LOCAL: archivos y ZIP, cifrados en el celular ===================== */
const MIME_EXT={pdf:"application/pdf",jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp",gif:"image/gif",txt:"text/plain",csv:"text/csv",xlsx:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",xls:"application/vnd.ms-excel",docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",doc:"application/msword",pptx:"application/vnd.openxmlformats-officedocument.presentationml.presentation",kml:"application/vnd.google-earth.kml+xml",json:"application/json",rar:"application/vnd.rar"};
const mimeDeNombre=n=>MIME_EXT[(n.split(".").pop()||"").toLowerCase()]||"application/octet-stream";
const rd16=(d,o)=>d[o]|d[o+1]<<8, rd32=(d,o)=>(d[o]|d[o+1]<<8|d[o+2]<<16|d[o+3]<<24)>>>0;
function nombreZip(b,utf8){ let t=new TextDecoder("utf-8").decode(b); if(!utf8&&t.includes("�")) t=new TextDecoder("latin1").decode(b); return t; }
async function descomprimirRaw(datos){ const ds=new DecompressionStream("deflate-raw"); const w=ds.writable.getWriter(); w.write(datos); w.close(); return new Uint8Array(await new Response(ds.readable).arrayBuffer()); }
async function leerZip(file,alArchivo,filtro){
  const buf=new Uint8Array(await file.arrayBuffer()); let e=-1; for(let i=buf.length-22;i>=Math.max(0,buf.length-65600);i--){ if(rd32(buf,i)===0x06054b50){ e=i; break; } }
  if(e<0) throw new Error("No parece un ZIP válido."); const n=rd16(buf,e+10); let o=rd32(buf,e+16); if(n===0xFFFF||o===0xFFFFFFFF) throw new Error("ZIP demasiado grande (formato ZIP64). Dividilo en partes.");
  const ents=[]; for(let k=0;k<n;k++){ if(rd32(buf,o)!==0x02014b50) throw new Error("ZIP dañado."); const fl=rd16(buf,o+8),met=rd16(buf,o+10),cs=rd32(buf,o+20),us=rd32(buf,o+24),nl=rd16(buf,o+28),el_=rd16(buf,o+30),cl=rd16(buf,o+32),lo=rd32(buf,o+42); const nom=nombreZip(buf.subarray(o+46,o+46+nl),!!(fl&2048)); ents.push({nom,met,cs,us,lo,enc:fl&1}); o+=46+nl+el_+cl; }
  let hechos=0,omit=0; const lista=ents.filter(x=>(!filtro||filtro(x.nom))&&!x.nom.endsWith("/")&&!/(^|\/)(__MACOSX\/|\.DS_Store$|Thumbs\.db$)/.test(x.nom));
  for(const x of lista){ try{ if(x.enc||x.us>BIB_MAX||(x.met!==0&&x.met!==8)){ omit++; continue; } const l=x.lo; const dat=buf.subarray(l+30+rd16(buf,l+26)+rd16(buf,l+28),l+30+rd16(buf,l+26)+rd16(buf,l+28)+x.cs); const out=x.met===0?dat:await descomprimirRaw(dat); await alArchivo(x.nom,new Blob([out],{type:mimeDeNombre(x.nom)}),hechos+1,lista.length); hechos++; }catch(err){ omit++; } }
  return {hechos,omit};
}
async function bibLocalGuardar(ruta,blob,fecha){ const C=bibCfg(); C.loc=C.loc||[]; const partes=ruta.replace(/\\/g,"/").split("/").filter(Boolean); const nombre=partes.pop(); const p=partes.join("/");
  if(blob.size>BIB_MAX) throw new Error("«"+nombre+"» pesa más de 60 MB."); const ex=C.loc.find(f=>f.n===nombre&&f.p===p); const id=ex?ex.id:uid(); const d=await leerComoDataURL(blob); await ADJ.put("bl_"+id,d);
  const reg={id,n:nombre,p,s:blob.size,m:mimeDeNombre(nombre),f:fecha||iso(new Date())}; if(ex){ Object.assign(ex,reg); ex.ix=undefined; } else C.loc.push(reg); const fin=ex||reg; await bibIndexar(fin,blob); BIBIX.sucio=true; return fin; }
async function bibLocalAbrir(f){ let d=null; try{ d=await ADJ.get("bl_"+f.id); }catch(e){} if(!d){ toast("No se encontró el archivo en este celular"); return; } let blob=dataURLaBlob(d); if(f.m&&blob.type!==f.m) blob=new Blob([blob],{type:f.m});
  if(/pdf$|^image\/|^text\//.test(f.m)){ const u=URL.createObjectURL(blob); const w=window.open(u,"_blank"); if(!w) guardarArchivo(f.n,blob); } else guardarArchivo(f.n,blob); }

const bibWeb=()=>{ const C=bibCfg(); return C.web||(C.web={}); };
async function bibWebLlamar(par){ const W=bibWeb(); if(!W.url||!W.clave) throw new Error("Falta pegar la dirección y la clave del Drive del Centro."); if(navigator.onLine===false) throw new Error("Sin internet.");
  const u=W.url+(W.url.includes("?")?"&":"?")+new URLSearchParams(Object.assign({k:W.clave},par)).toString(); let r; try{ r=await fetch(u); }catch(e){ throw new Error("No se pudo conectar. Revisá la dirección pegada."); }
  let j; try{ j=await r.json(); }catch(e){ throw new Error("La dirección no responde como corresponde (¿se publicó como «Cualquier persona»?)."); }
  if(!j.ok) throw new Error(j.error==="clave"?"La clave no coincide con la del script.":j.error==="carpeta"?"No se encontró la carpeta «Vacunatorio Tres Cerritos» en ese Drive.":j.error==="grande"?"El archivo es muy grande (más de 25 MB).":"Error: "+j.error); return j; }
function b64ABlob(b64,mime){ const bin=atob(b64); const u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); return new Blob([u],{type:mime||"application/octet-stream"}); }
async function bibWebSincronizar(){ const j=await bibWebLlamar({a:"lista"}); const C=bibCfg(); const prev=C.nubeIds||(C.nube?C.nube.map(x=>x.id):null); const lista=(j.archivos||[]).map(x=>({id:x.id,n:x.n,p:x.p||"",m:x.m,s:x.s||0,f:x.f||""}));
  if(prev){ const ps=new Set(prev); C.nuevos=[...new Set([...(C.nuevos||[]),...lista.filter(x=>!ps.has(x.id)).map(x=>x.id)])]; } C.nubeIds=lista.map(x=>x.id); C.nube=lista; C.nubeFecha=iso(new Date()); save(); return C.nube.length; }
async function bibRevisarNuevos(){ const C=bibCfg(); if(!(C.web&&C.web.url)||navigator.onLine===false) return -1; if(Date.now()-(C.chequeo||0)<600000) return -1; C.chequeo=Date.now(); try{ await bibWebSincronizar(); }catch(e){ C.chequeo=0; return -1; } return nuevosPend(C).length; }
async function bibWebBajar(x){ const C=bibCfg(); const j=await bibWebLlamar({a:"archivo",id:x.id}); const blob=b64ABlob(j.b64,j.mime); const reg=await bibLocalGuardar((x.p?x.p+"/":"")+j.nombre,blob,x.f); reg.src=x.id; reg.mod=x.f; C.nuevos=(C.nuevos||[]).filter(i=>i!==x.id); return reg; }
async function buscarActualizacion(){ try{ const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration(); if(!reg){ toast("Abrí la app con internet para actualizar"); return; } toast("Buscando actualización…"); const v0=window.APP_VER; await reg.update(); await new Promise(r=>setTimeout(r,2500)); let nueva=null; try{ const r=await fetch("index.html?v="+Date.now(),{cache:"no-store"}); const t=await r.text(); nueva=(/APP_VER\s*=\s*"([0-9a-f]+)"/.exec(t)||[])[1]; }catch(e){}
  if(nueva&&nueva!==v0){ await bovedaFlush().catch(()=>{}); toast("Hay una versión nueva: se reinicia la app"); setTimeout(()=>location.reload(),900); } else toast(nueva?"Ya tenés la última versión":"No pude consultar: revisá tu internet"); }catch(e){ toast("No pude buscar la actualización"); } }
navigator.serviceWorker&&navigator.serviceWorker.addEventListener&&navigator.serviceWorker.addEventListener("controllerchange",()=>{ if(window.__swPrevio){ try{ toast("Se actualizó la app. Cerrala y abrila para usar la versión nueva (Más → Biblioteca muestra la versión)."); }catch(e){} } });
window.__swPrevio=!!(navigator.serviceWorker&&navigator.serviceWorker.controller);

const bibExcluida=(C,path)=>bibSensible(path)||(C.excl||[]).some(e=>path===e||path.startsWith(e+"/"));
const espera_=ms=>new Promise(r=>setTimeout(r,ms));
async function bibSyncCompleto(opts,prog){ const C=bibCfg(); const R={bajados:0,saltados:[],errores:0,cortado:false,listados:0,excluidos:0};
  try{
    if(opts.lista!==false){ prog("Leyendo la lista del Drive del Centro…",0,0); let ok=false; for(let t=0;t<3&&!ok;t++){ try{ await bibWebSincronizar(); ok=true; }catch(e){ if(/clave|carpeta|dirección/i.test(e.message)||t===2) throw e; await espera_(1500*(t+1)); } } }
    const pre=opts.prefijo||"";
    const enRuta=x=>!pre||x.p===pre||x.p.startsWith(pre+"/");
    const todosN=(C.nube||[]).filter(enRuta); R.listados=todosN.length; R.excluidos=todosN.filter(x=>bibExcluida(C,x.p)).length;
    R.sensibles=todosN.filter(x=>bibSensible(x.p,x.n)).length; const pend=todosN.filter(x=>!bibExcluida(C,x.p)&&!bibSensible("",x.n)).filter(x=>!opts.soloNuevos||(C.nuevos||[]).includes(x.id)).filter(x=>{ const l=(C.loc||[]).find(f=>f.src===x.id||(f.n===x.n&&f.p===x.p)); return !l||(l.src&&l.mod!==x.f); });
    for(let i=0;i<pend.length;i++){ const x=pend[i]; prog("Bajando "+(i+1)+" de "+pend.length+": "+x.n,i,pend.length); let hecho=false;
      for(let t=0;t<3&&!hecho;t++){ try{ await bibWebBajar(x); R.bajados++; hecho=true; }catch(e){ const m=e.message||"";
          if(/muy grande|pesa más/.test(m)){ R.saltados.push({n:(x.p?x.p+"/":"")+x.n,m:"muy grande"}); hecho=true; }
          else if(/clave|dirección|carpeta/i.test(m)&&!/conectar/i.test(m)) throw e;
          else if(t<2) await espera_(1500*(t+1)); else { R.errores++; if(/conectar|Sin internet/i.test(m)){ R.cortado=true; } } } }
      if(R.cortado) break; if(i%4===3) save(); }
    save();
    if(!R.cortado){ const pI=(C.loc||[]).filter(f=>f.ix===undefined&&!bibBloq(C,f)); for(let i=0;i<pI.length;i++){ prog("Preparando para Gerónimo "+(i+1)+" de "+pI.length+": "+pI[i].n,i,pI.length); await bibIndexar(pI[i]); } save(); }
  }catch(e){ R.fatal=e.message; }
  R.listos=(C.loc||[]).filter(f=>f.ix>0).length; R.sinTexto=(C.loc||[]).filter(f=>f.ix===-1).length; R.pendIx=(C.loc||[]).filter(f=>f.ix===undefined).length; R.total=(C.loc||[]).length; return R; }
function abrirBiblioteca(){
  const C=bibCfg(); C.loc=C.loc||[]; let ruta="", q="";
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"}); const msg=el("div",{class:"note",hidden:true}); const decir=t=>{ msg.hidden=!t; msg.textContent=t||""; };
  const mic=el("input",{type:"search",placeholder:"Buscar por nombre…",style:"flex:1;min-height:46px"}); mic.addEventListener("input",()=>{ q=mic.value; lista(); });
  const zona=el("div",{}), cabeza=el("div",{});
  async function agregar(files){ files=[...files]; if(!files.length) return; let ok=0,mal=0,omit=0;
    for(const f of files){ try{
      if(/\.zip$/i.test(f.name)){ const r=await leerZip(f,async(nom,blob,i,t)=>{ decir("Descomprimiendo "+f.name+": "+i+" de "+t); await bibLocalGuardar((ruta?ruta+"/":"")+nom,blob,iso(new Date(f.lastModified||Date.now()))); }); ok+=r.hechos; omit+=r.omit; }
      else { decir("Guardando "+f.name+"…"); await bibLocalGuardar((ruta?ruta+"/":"")+(f.webkitRelativePath||f.name),f,iso(new Date(f.lastModified||Date.now()))); ok++; }
    }catch(e){ mal++; decir(e.message); } }
    save(); decir(""); toast(ok+" archivos guardados"+(mal||omit?" · "+(mal+omit)+" no se pudieron (cifrados, muy grandes o dañados)":"")); pintar(); }
  const sel=(attrs,txt,cls)=>el("label",{class:"btn "+(cls||"")},txt,el("input",Object.assign({type:"file",hidden:true,onchange:e=>{ const fs=e.target.files; agregar(fs).then(()=>{ e.target.value=""; }); }},attrs)));
  function fila(f){ if(f.nube) return el("div",{class:"row"},el("div",{class:"main"},el("div",{class:"name"},f.n),el("div",{class:"small muted"},((C.nuevos||[]).includes(f.id)?"🆕 Nuevo · ":"")+(q.trim()&&f.p?"📁 "+f.p+" · ":"")+bibTam(f.s)+" · "+fmt(f.f)+" · ☁ en el Drive del Centro"),el("div",{class:"toolbar",style:"margin-top:6px"},el("button",{class:"btn sm",onclick:async()=>{ try{ decir("Bajando "+f.n+"…"); const r=await bibWebBajar(f); save(); decir(""); pintar(); bibLocalAbrir(r); }catch(e){ decir(e.message); } }},"⬇ Bajar y abrir"))));
    return el("div",{class:"row"},el("div",{class:"main"},el("div",{class:"name"},f.n),el("div",{class:"small muted"},(q.trim()&&f.p?"📁 "+f.p+" · ":"")+bibTam(f.s)+" · "+fmt(f.f)+(f.src?" · ✅ en el celular":"")+(f.ix>0?" · 🧠 lo lee Gerónimo":f.ix===-1?" · sin texto (escaneado)":f.ix===-2?"":" · ⏳ falta prepararlo para Gerónimo")),
      el("div",{class:"toolbar",style:"margin-top:6px"},el("button",{class:"btn sm",onclick:()=>bibLocalAbrir(f)},"Abrir"),
        el("button",{class:"btn ghost sm",onclick:async ev=>{ if(!ev.target.dataset.s){ ev.target.dataset.s="1"; ev.target.textContent="Tocá de nuevo para borrar"; return; } try{ await ADJ.del("bl_"+f.id); await ADJ.del("bi_"+f.id); }catch(e){} BIBIX.sucio=true; C.loc=C.loc.filter(x=>x!==f); save(); pintar(); }},"Borrar")))); }
  const todos=()=>{ const loc=C.loc; return loc.concat((C.nube||[]).filter(x=>!bibExcluida(C,x.p)&&!loc.some(f=>(f.src===x.id)||(f.n===x.n&&f.p===x.p))).map(x=>Object.assign({},x,{nube:true}))); };
  function lista(){ const I=todos(); let L,carp=[];
    if(q.trim()){ const t=norm(q); L=I.filter(f=>norm(f.n+" "+f.p).includes(t)).slice(0,100); }
    else { L=I.filter(f=>f.p===ruta).sort((a,b)=>a.n.localeCompare(b.n,"es",{numeric:true})); const pre=ruta?ruta+"/":""; carp=[...new Set(I.filter(f=>f.p.startsWith(pre)&&f.p!==ruta).map(f=>f.p.slice(pre.length).split("/")[0]).concat((C.excl||[]).filter(e=>e.startsWith(pre)&&e!==ruta).map(e=>e.slice(pre.length).split("/")[0])))].sort((a,b)=>a.localeCompare(b,"es",{numeric:true})); }
    zona.replaceChildren(...[
      !q.trim()&&ruta?el("button",{class:"btn ghost sm",type:"button",onclick:()=>{ ruta=ruta.split("/").slice(0,-1).join("/"); lista(); }},"← Subir ("+ruta+")"):null,
      !q.trim()&&ruta?el("div",{class:"toolbar"},(C.web&&C.web.url&&!bibExcluida(C,ruta))?el("button",{class:"btn sm",type:"button",onclick:()=>sincronizar({prefijo:ruta,lista:false})},"⬇ Bajar esta carpeta"):null,el("button",{class:"btn ghost sm",type:"button",onclick:()=>excluirCarpeta(ruta)},bibExcluida(C,ruta)?"✅ Volver a incluir esta carpeta":"🚫 Excluir esta carpeta (datos de pacientes)")):null,
      q.trim()?el("div",{class:"small muted"},L.length+" resultados"):null,
      (carp.length||L.length)?el("div",{class:"list"},...carp.map(n=>el("button",{class:"row",type:"button",onclick:()=>{ ruta=(ruta?ruta+"/":"")+n; lista(); }},el("span",{class:"qa-ic",style:"background:#f29a1f"},"📁"),el("div",{class:"main"},el("div",{class:"name"},n),bibExcluida(C,(ruta?ruta+"/":"")+n)?el("div",{class:"small muted"},"🚫 excluida (no se baja ni la lee Gerónimo)"):null),el("span",{class:"muted"},"›"))),...L.map(fila)):el("div",{class:"note"},"No hay nada acá.")].filter(Boolean)); }
  const barra=el("progress",{max:100,value:0,hidden:true,style:"width:100%;height:14px"}); const informe=el("div",{class:"note",hidden:true,style:"white-space:pre-wrap"}); let ocupado=false;
  async function sincronizar(opts){ opts=opts||{}; if(ocupado) return; if(!(C.web&&C.web.url)){ configWeb(); return; } ocupado=true; informe.hidden=true; barra.hidden=false; barra.value=0;
    const R=await bibSyncCompleto(opts,(t,i,n)=>{ decir(t); barra.value=n?Math.round(100*i/n):0; }); ocupado=false; barra.hidden=true; decir("");
    let m; if(R.fatal) m="⚠ "+R.fatal; else if(R.cortado) m="⚠ Se cortó la conexión. Ya quedó guardado lo que se bajó ("+R.bajados+"). Tocá el botón de nuevo y sigue desde donde quedó.";
    else m="✅ Listo: "+R.total+" documentos en el celular"+(R.bajados?" ("+R.bajados+" nuevos)":"")+". Gerónimo ya conoce "+R.listos+(R.sinTexto?"; "+R.sinTexto+" son escaneados y no se pueden leer":"")+(R.pendIx?"; "+R.pendIx+" quedaron sin preparar (hace falta internet)":"")+".";
    if(R.saltados.length) m+="\n⚠ Salteé por tamaño (más de 25 MB): "+R.saltados.map(x=>x.n).join(", ")+". Esos se traen con «Agregar archivos».";
    if(R.sensibles) m+="\n🔒 "+R.sensibles+" archivos de carpetas con datos de pacientes (carnets, SISA, Acuario, respaldos) no se bajan ni se leen.";
    if(R.excluidos-R.sensibles>0) m+="\n🚫 "+(R.excluidos-R.sensibles)+" archivos de carpetas excluidas no se bajaron.";
    { const cs=CATS.map(([id,n])=>[n,docsDeCat(id).length]).filter(x=>x[1]); if(cs.length) m+="\n📎 Por categoría: "+cs.map(x=>x[0]+" "+x[1]).join(" · ")+"."; }
    if(R.errores&&!R.cortado) m+="\n"+R.errores+" archivos no se pudieron bajar; tocá de nuevo para reintentar.";
    informe.textContent=m; informe.hidden=false; if(!R.fatal) toast(R.cortado?"Se cortó, tocá de nuevo para seguir":"Listo"); pintar(); }
  function excluirCarpeta(pr){ const ya=bibExcluida(C,pr); if(ya){ C.excl=(C.excl||[]).filter(e=>e!==pr); save(); toast("Carpeta incluida de nuevo"); pintar(); return; }
    const hay=C.loc.filter(f=>f.p===pr||f.p.startsWith(pr+"/")); const borrar=hay.length&&confirm("¿Borrar también del celular los "+hay.length+" archivos que ya bajaste de «"+pr+"»?\nAceptar = borrarlos. Cancelar = dejarlos pero no bajar más."); 
    C.excl=[...(C.excl||[]),pr]; (async()=>{ if(borrar){ for(const f of hay){ try{ await ADJ.del("bl_"+f.id); await ADJ.del("bi_"+f.id); }catch(e){} } C.loc=C.loc.filter(f=>!hay.includes(f)); BIBIX.sucio=true; } save(); toast("Carpeta excluida"); pintar(); })(); }
  function configWeb(){ const W=bibWeb(); const ui=el("input",{type:"text",value:W.url||"",placeholder:"Dirección del script (https://script.google.com/macros/s/…/exec)"}); const ci=el("input",{type:"text",value:W.clave||"",placeholder:"La clave que pusiste en el script"});
    const f=el("form",{class:"form"},el("label",{},"Dirección (URL de la aplicación web)",ui),el("label",{},"Clave",ci),el("div",{class:"toolbar"},el("button",{class:"btn",type:"submit"},"Guardar y conectar"),W.url?el("button",{class:"btn ghost",type:"button",onclick:()=>{ C.web={}; C.nube=[]; save(); cerrarSheet(); pintar(); }},"Quitar"):null));
    f.addEventListener("submit",e=>{ e.preventDefault(); const u=ui.value.trim(); if(!/^https:\/\/script\.google(usercontent)?\.com\//.test(u)){ toast("La dirección tiene que empezar con https://script.google.com/"); return; } if(ci.value.trim().length<8){ toast("La clave es muy corta"); return; } C.web={url:u,clave:ci.value.trim()}; save(); cerrarSheet(); sincronizar(false); }); abrirSheet("Drive del Centro",f); }
  function pintar(){ const hay=C.loc.length+(C.nube||[]).length; const W=C.web&&C.web.url;
    c.replaceChildren(...[msg,
      (C.loc.filter(f=>bibBloq(C,f)&&bibSensible(f.p,f.n)).length?el("button",{class:"btn danger sm",type:"button",style:"align-self:flex-start",onclick:async()=>{ const L=C.loc.filter(f=>bibBloq(C,f)&&bibSensible(f.p,f.n)); if(!confirm("Hay "+L.length+" archivos de carpetas con datos de pacientes (carnets, SISA, Acuario, respaldos). ¿Borrarlos de este celular? En el Drive no se toca nada.")) return; for(const f of L){ try{ await ADJ.del("bl_"+f.id); await ADJ.del("bi_"+f.id); }catch(e){} } C.loc=C.loc.filter(f=>!L.includes(f)); BIBIX.sucio=true; BUSC.cache=null; save(); toast(L.length+" borrados del celular"); pintar(); }},"🔒 Borrar del celular "+C.loc.filter(f=>bibBloq(C,f)&&bibSensible(f.p,f.n)).length+" archivos con datos de pacientes"):null),
      (nuevosPend(C).length?el("div",{class:"note",style:"display:flex;flex-direction:column;gap:6px"},"🆕 "+nuevosPend(C).length+" archivos nuevos en el Drive",el("button",{class:"btn",type:"button",onclick:()=>sincronizar({lista:false,soloNuevos:true})},"⬇ Bajar los nuevos")):null),
      (()=>{ const pend=C.loc.filter(f=>f.ix===undefined).length, listos=C.loc.filter(f=>f.ix>0).length; const b=el("button",{class:"btn",style:"align-self:flex-start",type:"button"},!C.loc.length?"🧠 Preparar documentos (primero bajá o agregá archivos)":pend?"🧠 Preparar "+pend+" documentos para Gerónimo (necesita internet)":"🧠 Volver a preparar todo ("+listos+" listos)");
        if(!C.loc.length) b.disabled=true; else b.onclick=async()=>{ try{ if(!pend) C.loc.forEach(f=>{ if(f.ix!==-2) f.ix=undefined; }); const n=await bibIndexarPendientes(decir); decir(""); toast(n+" documentos listos para Gerónimo"); pintar(); }catch(e){ decir(e.message); } };
        return el("div",{style:"display:flex;flex-direction:column;gap:4px"},b,el("div",{class:"small muted"},C.loc.length?"Los Word, Excel y de texto se preparan solos al agregarlos; los PDF necesitan este botón una vez, con internet. "+listos+" de "+C.loc.length+" listos.":"Bajá los archivos del Drive del Centro o agregalos y después tocá este botón.")); })(),
      el("div",{style:"display:flex;flex-direction:column;gap:6px"},el("button",{class:"btn big",type:"button",style:"min-height:60px;font-size:1.05rem",onclick:()=>sincronizar({})},W?"🔄 Sincronizar todo":"☁ Conectar el Drive del Centro"),W?el("div",{class:"small muted"},"Baja la carpeta entera (circulares y manuales) y la deja lista para Gerónimo. Si se corta, volvé a tocar y sigue."):el("div",{class:"small muted"},"Se hace una sola vez. Después queda el botón «Sincronizar todo»."),barra,informe,W?el("button",{class:"btn ghost sm",style:"align-self:flex-start",type:"button",onclick:configWeb},"⚙ Cambiar dirección o clave"):null),
      el("div",{class:"toolbar"},sel({multiple:true},"➕ Agregar archivos"),sel({accept:".zip,application/zip,application/x-zip-compressed"},"📦 Agregar ZIP","ghost"),sel({multiple:true,webkitdirectory:true},"📁 Carpeta","ghost")),
      el("p",{class:"small muted",style:"margin:0"},"Tip: en el selector de archivos del celular podés elegir «Drive» y traer los archivos de tu carpeta. Un ZIP se abre solo y conserva las carpetas."+(ruta?" Se agregan dentro de «"+ruta+"».":"")),
      hay?el("div",{class:"small muted"},C.loc.length+" en el celular ("+bibTam(C.loc.reduce((a,f)=>a+f.s,0))+", cifrados)"+(C.nubeFecha?" · lista del Drive: "+fmt(C.nubeFecha):"")):null,
      hay?el("div",{class:"toolbar",style:"flex-wrap:nowrap"},mic):null, hay?zona:el("div",{class:"note"},"Todavía no hay archivos. Conectá el Drive del Centro o tocá «Agregar archivos» / «Agregar ZIP»."),
      el("button",{class:"btn ghost sm",style:"align-self:flex-start",onclick:abrirBibliotecaDrive},"Avanzado: Google Drive (con ID de cliente)"),
      el("p",{class:"small muted"},"🔒 Los archivos quedan cifrados en este celular, funcionan sin internet y no se suben a ningún lado."),
      el("div",{class:"small muted"},"Versión de la app: "+(window.APP_VER||"?")+" ",el("button",{class:"btn ghost sm",type:"button",onclick:buscarActualizacion},"Buscar actualización"))].filter(Boolean));
    if(hay) lista(); }
  pintar(); abrirOverlay("Biblioteca",c);
  bibRevisarNuevos().then(n=>{ if(n>=0&&document.querySelector("#overlay .bar h2")?.textContent==="Biblioteca") pintar(); });
}
/* ===================== ORGANISMOS (geriátricos, escuelas, hogares, otros) =====================
   Datos solo en el celular (S.organismos, S.adjOrg + archivos en IndexedDB). No van al repo ni a Gemini. */
const ORG_CATS=[["geriatrico","Geriátricos","🧓"],["escuela","Escuelas","🏫"],["hogar","Hogares y niños","🧒"],["otro","Otros","🏢"]];
let ORG={cat:"geriatrico",q:""};
MASICO.marco='<defs><linearGradient id="mg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7be495"/><stop offset="1" stop-color="#25a244"/></linearGradient></defs><path d="M32 8C18 8 8 18 8 30c0 5 2 10 5 14l-3 11 12-3c4 2 8 3 10 3 14 0 24-10 24-25S46 8 32 8z" fill="url(#mg)" stroke="#0F5C6E" stroke-width="2.5" stroke-linejoin="round"/><path d="M23 22c-1 3 1 9 6 14s11 7 14 6c2-1 2-3 1-4l-4-2c-1-1-2 0-3 1l-1 1c-2-1-6-4-7-7l1-1c1-1 1-2 0-3l-2-4c-1-1-3-1-5 0z" fill="#fff"/>';
MASICO.org='<defs><linearGradient id="og" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfe6ec"/></linearGradient></defs><rect x="10" y="22" width="44" height="32" rx="3" fill="url(#og)" stroke="#0F5C6E" stroke-width="2.5"/><path d="M6 24 32 8l26 16z" fill="#0F5C6E"/><rect x="26" y="38" width="12" height="16" rx="1.5" fill="#0F5C6E"/><rect x="15" y="28" width="8" height="7" fill="#7dd3e8" stroke="#0F5C6E" stroke-width="1.5"/><rect x="41" y="28" width="8" height="7" fill="#7dd3e8" stroke="#0F5C6E" stroke-width="1.5"/>';
function orgClasificar(t){ t=norm(t||""); if(/tercera edad|geriatr|ancianos|adultos mayores/.test(t)) return "geriatrico"; if(/ninos|infantil|casita|hogar/.test(t)&&!/\bnivel\b|escuela|colegio/.test(t)) return "hogar"; if(/\bnivel\b|\besc\b|escuela|colegio|primari|secundari|inicial/.test(t)) return "escuela"; return "otro"; }
const orgEsTel=c=>{ const t=String(c); return /^[\d\s\-().+ ]+$/.test(t)&&t.replace(/\D/g,"").length>=7; };
function orgDeFilas(A){ const out=[];
  for(const row of A){ const cs=row.map(c=>String(c==null?"":c).replace(/ /g," ").trim()).filter(Boolean); if(cs.length<3||!/^\d{1,3}$/.test(cs[0])) continue; const r=cs.slice(1);
    const nombre=r[0].replace(/\s+/g," "); let rest=r.slice(1); const detalle=rest.shift()||"";
    const notas=rest.filter(c=>/no funciona|nadie|autoridades nuevas|en venta|nuevas/i.test(c)); rest=rest.filter(c=>!notas.includes(c));
    const tel=rest.find(orgEsTel)||""; rest=rest.filter(c=>c!==tel); const dir=rest.find(c=>/\d|s\/n/i.test(c))||""; rest=rest.filter(c=>c!==dir);
    out.push({nombre,detalle,cat:orgClasificar(nombre+" "+detalle),resp:rest.join(" · "),dir,tel,nota:notas.join(" · "),estado:/no funciona/i.test(notas.join(" "))?"no funciona":"activo"}); }
  return out; }
const ORG_SEMILLA=[["HOGAR MUNAY", "Niños Judicializados", "hogar", "LOS PINOS 198"], ["HOGAR MANANTIAL", "Residencia de la Tercera Edad (Privado)", "geriatrico", "LOS CARDONES 499"], ["HOGAR RESIDENCIA VICTORIA", "Residencia de la Tercera Edad (Privado)", "geriatrico", "LOS CARDONES 413"], ["HOGAR CASA LINDA", "Residencia de la Tercera Edad (Privado)", "geriatrico", "LOS CEIBOS 249"], ["HOGAR CRISTO REY DE REYES", "Residencia de la Tercera Edad (Privado)", "geriatrico", "LOS PERALES 247"], ["ESC DR DAVALOS Y AVILES N°4027", "Escuela Primaria Pública", "escuela", "LOS MANDARINOS 499"], ["ESC DR JOAQUIN CASTELLANOS N°4643", "Escuela Nivel Inicial Pública", "escuela", "AV BICENTENARIO 1580"], ["ESC DR JOAQUIN CASTELLANOS N°4644", "Escuela Nivel Inicial Pública", "escuela", "AV BICENTENARIO 1581"], ["ESC DR JOAQUIN CASTELLANOS N°4644", "Escuela Primaria Pública", "escuela", "AV BICENTENARIO 1580"], ["ESC DR JOAQUIN CASTELLANOS N°4645", "Escuela Primaria Pública", "escuela", "AV BICENTENARIO 1581"], ["COLEGIO DEL CERRO N°8025", "Colegio Primario Privado", "escuela", "AV DEL GOLF 196"], ["COLEGIO REYES CATOLICOS N°5028", "Colegio Secundario Público", "escuela", "LAS ROSAS 253"], ["CENTRO DE DESARROLLO INFANTIL Y COMUNITARIO PADRES ANTONIO MALLEA", "Nexo Iglesia Medalla Milagrosa", "hogar", "LOS PINOS 116"], ["CASITA DE BELEN", "Alberga Niños (Público)", "hogar", "LOS AZAHARES 36"], ["IGLESIA MEDALLA MILAGROSA", "Iglesia Católica", "otro", "AV BICENTENARIO 1600"], ["POLICIA SECCIONAL 3°", "Ministerio de Seguridad", "otro", "LOS GUAYACANOS 244"], ["FUNDACION SI", "Residencia Universitaria", "otro", "LOS CAROLINOS 407"], ["CENTRO VECINAL", "Barrio Tres Cerritos", "otro", "LOS TILOS 72"], ["FUNDACION OBLIGADO", "Rehabilitación Parálisis Cerebral", "otro", "LOS ONBUES 241"], ["GENDARMERIA ESCUADRON 45 SALTA", "Gendarmería Nacional", "otro", "LOS LAMOS S/N"], ["HOGAR ALIVIAR", "Hogar de la Tercera Edad (Privado)", "geriatrico", "LOS ACERES 29"]]; // solo institución: nombre, categoría, rubro y dirección (sin personas ni teléfonos)
function orgSembrar(){ try{ if(!S||S.semillaOrg) return; S.organismos=Array.isArray(S.organismos)?S.organismos:[]; let n=0;
    for(const [nombre,detalle,cat,dir] of ORG_SEMILLA){ const ya=S.organismos.some(x=>x&&!x.deleted&&norm(x.nombre)===norm(nombre)&&norm(x.detalle||"")===norm(detalle)); if(ya) continue;
      Almacen.alta("organismos",{nombre,detalle,cat,resp:"",dir,tel:"",nota:"",estado:"activo",semilla:true}); n++; }
    S.semillaOrg=iso(new Date()); S.semillaOrgN=n; }catch(e){} }
function orgDeFilasLimpia(A){ const out=[]; // estructura limpia: Nombre | Categoría | A cargo | Dirección | Teléfono (tolera filas vacías, títulos y columnas vacías a la izquierda)
  const sd=t=>{ t=String(t==null?"":t).replace(/\u00a0/g," ").replace(/\s+/g," ").trim(); return /^\(?\s*sin datos\s*\)?$/i.test(t)?"":t; };
  for(const row of A){ let c=row.map(x=>String(x==null?"":x).replace(/\u00a0/g," ").trim()); while(c.length&&!c[0]) c.shift(); const llenas=c.filter(Boolean).length; if(llenas<2||!c[0]) continue;
    if(/^(organi[sz]mos?|nombre)$/i.test(c[0])||/^#?\d{1,3}$/.test(c[0])) continue;
    const nombre=sd(c[0]); if(!nombre) continue; const detalle=sd(c[1]), resp=sd(c[2]), dir=sd(c[3]), tel=sd(c[4]);
    out.push({nombre,detalle,cat:orgClasificar(nombre+" "+detalle),resp,dir,tel,nota:"",estado:"activo"}); }
  return out; }
function orgFilasDeTexto(txt){ return String(txt||"").split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>l.split(l.includes("|")?"|":"\t")); }
function orgMarcarYa(lista){ S.organismos=S.organismos||[]; lista.forEach(o=>{ const ex=S.organismos.find(x=>!x.deleted&&norm(x.nombre)===norm(o.nombre)&&norm(x.detalle||"")===norm(o.detalle)); o.ya=!!ex; o.faltan=[]; if(ex){ o.exId=ex.id; [["resp","a cargo"],["tel","teléfono"],["dir","dirección"]].forEach(([k,t])=>{ if(o[k]&&!String(ex[k]||"").trim()) o.faltan.push([k,t]); }); } }); return lista; }
function orgLeerTexto(txt){ const A=orgFilasDeTexto(txt); let l=orgDeFilasLimpia(A); return orgMarcarYa(l); }
function orgPegarTexto(){ const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"}); const ta=el("textarea",{rows:10,placeholder:"ESC EJEMPLO N°1 | Escuela Primaria Pública | NOMBRE DE LA DIRECTORA | CALLE EJEMPLO 100 | 387-0000000",style:"width:100%;font-size:.85rem"});
  c.append(el("p",{class:"muted"},"Pegá una fila por organismo, con 5 datos separados por barra vertical ( | ) o por tabulación: Nombre | Categoría | A cargo | Dirección | Teléfono. Después ves la lista para revisar antes de guardar."),ta,
    el("div",{class:"toolbar"},el("button",{class:"btn",type:"button",onclick:()=>{ const l=orgLeerTexto(ta.value); if(!l.length){ toast("No encontré organismos en ese texto"); return; } orgRevisarImport(l,()=>abrirOrganismos()); }},"Revisar"),el("button",{class:"btn ghost",type:"button",onclick:()=>abrirOrganismos()},"Cancelar")));
  abrirOverlay("Pegar organismos",c); }
async function orgLeerArchivo(file){
  await cargarXLSX(); const u8=new Uint8Array(await file.arrayBuffer()); const wb=XLSX.read(u8,{type:"array"}); const out=[]; S.organismos=S.organismos||[];
  for(const sn of wb.SheetNames){ arreglarRango(wb.Sheets[sn]); const A=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:"",raw:true});
    let l=orgDeFilas(A); if(!l.length) l=orgDeFilasLimpia(A); for(const o of l) out.push(o); }
  return orgMarcarYa(out); }
function orgRevisarImport(lista,despues){
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  const filas=lista.map(o=>{ const comp=o.ya&&o.faltan&&o.faltan.length; const chk=el("input",{type:"checkbox",checked:!o.ya||comp,disabled:o.ya&&!comp}); const sel=el("select",{"aria-label":"Categoría de "+o.nombre},ORG_CATS.map(([k,t,i])=>el("option",{value:k,selected:o.cat===k},i+" "+t)));
    return {o,chk,sel,nodo:el("div",{class:"card",style:"padding:10px"},el("label",{class:"check",style:"font-weight:800"},chk,o.nombre),el("div",{class:"small muted"},[o.detalle,o.resp,o.dir].filter(Boolean).join(" · ")),o.ya?el("div",{class:"small"},comp?"Ya estaba cargado: se completa con "+o.faltan.map(x=>x[1]).join(", ")+" (no se duplica).":"Ya estaba cargado: no se vuelve a cargar."):sel)}; });
  const nSel=()=>filas.filter(f=>f.chk.checked&&(!f.o.ya||(f.o.faltan||[]).length)).length; const btn=el("button",{class:"btn",type:"button"},""); const act=()=>{ const nn=filas.filter(f=>f.chk.checked&&!f.o.ya).length, cc=nSel()-nn; btn.textContent="Guardar "+nn+" organismos"+(cc?" y completar "+cc:""); btn.disabled=!nSel(); };
  filas.forEach(f=>f.chk.addEventListener("change",act)); act();
  btn.onclick=()=>{ let n=0; S.organismos=S.organismos||[]; let comp=0; for(const f of filas){ if(!f.chk.checked) continue; if(f.o.ya){ const ex=(S.organismos||[]).find(x=>x.id===f.o.exId); if(ex&&(f.o.faltan||[]).length){ f.o.faltan.forEach(([k])=>{ ex[k]=f.o[k]; }); ex.updated_at=Date.now(); comp++; } continue; } const {ya,faltan,exId,...o}=f.o; o.cat=f.sel.value; Almacen.alta("organismos",o); n++; } save(); cerrarOverlay(); toast(n+" organismos guardados"+(comp?" y "+comp+" completados":"")); despues&&despues(); };
  c.append(el("p",{class:"muted"},"Revisá cada organismo: destildá los que no quieras y corregí la categoría. Recién al tocar Guardar se cargan."),...filas.map(f=>f.nodo),el("div",{class:"toolbar"},btn,el("button",{class:"btn ghost",type:"button",onclick:()=>abrirOrganismos()},"Cancelar")));
  abrirOverlay("Revisar organismos",c); }
function orgAdjuntos(id){ return (S.adjOrg||[]).filter(a=>a.orgId===id); }
async function orgAdjuntar(file,o){
  if(file.size>20*1024*1024){ toast("El archivo es muy grande (más de 20 MB)"); return null; }
  const esImg=/^image\//.test(file.type); let data=await leerComoDataURL(file); if(esImg) data=await achicarFoto(data);
  const ext=((file.name||"").split(".").pop()||"").toLowerCase();
  const a={id:uid(),orgId:o.id,nombre:file.name||("foto_"+iso(hoy)+".jpg"),tipo:esImg?"foto":(ext||"archivo"),fecha:iso(hoy),tam:Math.round(data.length*0.75)};
  try{ await ADJ.put(a.id,data); }catch(e){ toast("No se pudo guardar el archivo en este celular"); return null; }
  S.adjOrg=S.adjOrg||[]; S.adjOrg.push(a); save(); return a; }
async function orgVerAdjunto(a){ let d=null; try{ d=await ADJ.get(a.id); }catch(e){} if(!d){ toast("El archivo no está en este celular"); return; }
  if(a.tipo==="foto"){ abrirSheet(a.nombre,el("div",{},el("img",{src:d,alt:a.nombre,style:"width:100%;border-radius:12px;border:1px solid var(--line);background:#fff"}),el("div",{class:"toolbar",style:"margin-top:8px"},el("button",{class:"btn ghost",onclick:()=>guardarArchivo(a.nombre.replace(/\.(heic|png|webp)$/i,".jpg"),dataURLaBlob(d))},"Descargar")))); return; }
  const bl=dataURLaBlob(d); if(a.tipo==="pdf"){ const w=window.open(URL.createObjectURL(bl),"_blank"); if(!w) guardarArchivo(a.nombre,bl); } else guardarArchivo(a.nombre,bl); }
function selInstitucion(id,cat,valor,titulo,tituloPl,req){ // desplegable de instituciones cargadas en Organismos (solo visual)
  const sel=el("select",{id,required:!!req}); const aviso=el("div",{class:"small muted"}); const nom=el("input",{placeholder:"Nombre de "+titulo.toLowerCase()+" nueva",autocomplete:"off",style:"flex:1;min-width:0"});
  const pintar=(elegir)=>{ const v=elegir!==undefined?elegir:(sel.value||valor||""); const nombres=[...new Set((S.organismos||[]).filter(o=>o.cat===cat&&!o.deleted).map(o=>(o.nombre||"").trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
    const ops=[el("option",{value:""},"— Elegí "+(cat==="escuela"?"la escuela":"el geriátrico")+" —"),...nombres.map(n=>el("option",{value:n,selected:n===v},n))];
    if(v&&!nombres.includes(v)) ops.push(el("option",{value:v,selected:true},v+" (no está en Organismos)"));
    sel.replaceChildren(...ops); sel.value=v||"";
    aviso.textContent=nombres.length?"":"Todavía no cargaste "+tituloPl+" en Organismos. Agregala acá abajo y queda en la lista."; };
  const agregar=el("button",{type:"button",class:"btn ghost sm",onclick:()=>{ const n=nom.value.trim(); if(!n){ toast("Escribí el nombre"); return; } if((S.organismos||[]).some(o=>!o.deleted&&o.cat===cat&&norm(o.nombre)===norm(n))){ pintar((S.organismos.find(o=>!o.deleted&&o.cat===cat&&norm(o.nombre)===norm(n))||{}).nombre); toast("Ya estaba en la lista"); nom.value=""; return; }
    Almacen.save("organismos",{nombre:n,detalle:"",cat,resp:"",dir:"",tel:"",nota:"",estado:"activo"}); nom.value=""; pintar(n); toast(titulo+" agregada a Organismos"); }},"＋ Agregar");
  pintar(valor||"");
  const nodo=el("div",{class:"full",style:"display:flex;flex-direction:column;gap:6px"},el("label",{},titulo+" *",sel),aviso,el("details",{},el("summary",{class:"small"},"¿No está en la lista? Agregala"),el("div",{style:"display:flex;gap:8px;margin-top:6px"},nom,agregar)));
  return {nodo,sel}; }
function abrirOrganismos(){
  S.organismos=S.organismos||[]; const cuerpo=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  const imp=el("input",{type:"file",accept:".xlsx,.xls,.csv",hidden:true,onchange:async e=>{ const f=e.target.files[0]; e.target.value=""; if(!f) return; try{ const l=await orgLeerArchivo(f); if(!l.length){ toast("No encontré organismos en esa planilla"); return; } orgRevisarImport(l,()=>abrirOrganismos()); }catch(err){ toast("No pude leer esa planilla"); } }});
  const tabs=el("div",{class:"chips",role:"tablist"}); const q=el("input",{type:"search",placeholder:"Buscar organismo, responsable o dirección",value:ORG.q,oninput:e=>{ ORG.q=e.target.value; pintarLista(); }});
  const lista=el("div");
  function pintarTabs(){ tabs.replaceChildren(...ORG_CATS.map(([k,t,i])=>el("button",{type:"button",role:"tab",class:"chip"+(ORG.cat===k?" ok":""),style:"min-height:44px;border:1px solid var(--line);cursor:pointer","aria-selected":ORG.cat===k?"true":"false",onclick:()=>{ ORG.cat=k; pintar(); }},i+" "+t+" ("+S.organismos.filter(o=>o.cat===k).length+")"))); }
  function pintarLista(){ const f=norm(ORG.q||""); const l=S.organismos.filter(o=>o.cat===ORG.cat&&(!f||norm([o.nombre,o.detalle,o.resp,o.dir].join(" ")).includes(f))).sort((a,b)=>a.nombre.localeCompare(b.nombre));
    lista.replaceChildren(l.length?el("div",{class:"list"},l.map(o=>el("button",{class:"row",type:"button",onclick:()=>abrirOrganismo(o.id)},el("div",{class:"main"},el("div",{class:"name"},o.nombre),el("div",{class:"small muted"},[o.detalle,o.resp,o.dir].filter(Boolean).join(" · ")),o.nota||o.estado==="no funciona"?el("div",{class:"small"},"⚠ "+(o.nota||"No funciona")):null),el("span",{class:"small muted","aria-hidden":"true"},orgAdjuntos(o.id).length?"📎"+orgAdjuntos(o.id).length:"")))):el("p",{class:"muted"},S.organismos.length?"No hay organismos en esta categoría.":"Todavía no cargaste organismos. Tocá «Importar planilla» o «+ Nuevo organismo."+"»")); }
  function pintar(){ pintarTabs(); pintarLista(); }
  cuerpo.append(el("div",{class:"toolbar"},el("button",{class:"btn",type:"button",onclick:()=>imp.click()},"📥 Importar planilla (Excel)"),imp,el("button",{class:"btn ghost",type:"button",onclick:()=>orgPegarTexto()},"📋 Pegar texto"),el("button",{class:"btn ghost",type:"button",onclick:()=>organismosDeFoto()},"📷 Desde foto"),el("button",{class:"btn ghost",type:"button",onclick:()=>abrirOrganismo(null)},"+ Nuevo organismo")),
    el("p",{class:"small muted"},"Los datos quedan solo en este celular: no se mandan a Gemini ni a internet."),tabs,q,lista); pintar();
  abrirOverlay("Organismos",cuerpo); }
function abrirOrganismo(id){
  S.organismos=S.organismos||[]; let o=id?S.organismos.find(x=>x.id===id):null; const nuevo=!o; if(nuevo) o={id:uid(),nombre:"",detalle:"",cat:ORG.cat,resp:"",dir:"",tel:"",nota:"",estado:"activo"};
  const inp=(k,et,extra)=>el("label",{class:"small"},et,el("input",Object.assign({type:"text",value:o[k]||"",oninput:e=>{ o[k]=e.target.value; }},extra||{})));
  const sel=el("select",{onchange:e=>{ o.cat=e.target.value; }},ORG_CATS.map(([k,t])=>el("option",{value:k,selected:o.cat===k},t)));
  const sEst=el("select",{onchange:e=>{ o.estado=e.target.value; }},["activo","no funciona","sin respuesta"].map(t=>el("option",{value:t,selected:o.estado===t},t)));
  const adj=el("div"); const pintarAdj=()=>{ const l=orgAdjuntos(o.id); adj.replaceChildren(l.length?el("div",{class:"list"},l.map(a=>el("div",{class:"row"},el("button",{type:"button",class:"main",style:"text-align:left;background:none;border:0;color:inherit;font:inherit;cursor:pointer;min-height:44px",onclick:()=>orgVerAdjunto(a)},el("div",{class:"name"},({foto:"📷",pdf:"📄",xlsx:"📊",xls:"📊",csv:"📊"}[a.tipo]||"📎")+" "+a.nombre),el("div",{class:"small muted"},"Cargado el "+fmt(a.fecha))),el("button",{type:"button",class:"btn ghost sm","aria-label":"Quitar archivo",onclick:async ev=>{ if(!ev.target.dataset.seguro){ ev.target.dataset.seguro="1"; ev.target.textContent="¿Seguro?"; return; } try{ await ADJ.del(a.id); }catch(e){} S.adjOrg=(S.adjOrg||[]).filter(x=>x.id!==a.id); save(); pintarAdj(); }},"🗑")))):el("p",{class:"small muted"},"Sin archivos todavía.")); };
  const subir=async e=>{ if(nuevo&&!S.organismos.includes(o)){ if(!o.nombre.trim()){ toast("Primero escribí el nombre del organismo"); e.target.value=""; return; } Almacen.save("organismos",o); } for(const f of e.target.files) await orgAdjuntar(f,o); e.target.value=""; pintarAdj(); toast("Archivo guardado en este celular"); };
  const cuerpo=el("div",{style:"display:flex;flex-direction:column;gap:10px"},
    (!nuevo&&(S.pacientes||[]).some(x=>x.orgId===o.id))?el("div",{class:"note"},"👥 Personas cargadas en este organismo: "+(S.pacientes||[]).filter(x=>x.orgId===o.id).length):null,
    inp("nombre","Nombre"),inp("detalle","Tipo / detalle"),el("label",{class:"small"},"Categoría",sel),inp("resp","A cargo"),inp("dir","Dirección"),inp("tel","Teléfono",{inputmode:"tel"}),inp("nota","Observaciones"),el("label",{class:"small"},"Estado",sEst),
    el("div",{class:"toolbar"},el("button",{class:"btn",type:"button",onclick:()=>{ if(!o.nombre.trim()){ toast("Escribí el nombre"); return; } Almacen.save("organismos",o); toast("Guardado"); abrirOrganismos(); }},"Guardar"),
      o.tel?el("a",{class:"btn ghost",href:"tel:"+o.tel.replace(/[^\d+]/g,"")},"📞 Llamar"):null,
      o.dir?el("a",{class:"btn ghost",target:"_blank",rel:"noopener noreferrer",href:"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(o.dir+", Salta, Argentina")},"🗺 Mapa ↗"):null),
    el("h3",{},"Archivos de este organismo"),el("p",{class:"small muted"},"Excel, PDF, fotos o capturas (listas, autorizaciones, imágenes que te manden). Se guardan solo en este celular."),
    el("div",{class:"toolbar"},el("label",{class:"btn ghost"},"📎 Elegir archivo",el("input",{type:"file",multiple:true,accept:"image/*,.pdf,.xlsx,.xls,.csv,.doc,.docx",hidden:true,onchange:subir})),el("label",{class:"btn ghost"},"📷 Sacar foto",el("input",{type:"file",accept:"image/*",capture:"environment",hidden:true,onchange:subir}))),adj,
    nuevo?null:el("button",{class:"btn danger",type:"button",onclick:async ev=>{ if(!ev.target.dataset.seguro){ ev.target.dataset.seguro="1"; ev.target.textContent="Tocá de nuevo para mandar el organismo a la papelera"; return; } Almacen.delete("organismos",o.id); toast("Organismo borrado (va a la papelera; sus archivos se conservan)"); abrirOrganismos(); }},"🗑 Borrar organismo"));
  cuerpo.prepend(botonFotoCampos(cuerpo,"Foto o archivo con los datos del organismo (nombre, dirección, teléfono)."));
  pintarAdj(); abrirOverlay(nuevo?"Nuevo organismo":o.nombre,cuerpo,[el("button",{class:"btn ghost sm",type:"button",onclick:abrirOrganismos},"Lista")]); }


export { horaAhora, abrirTurnos, heladerasLista, nombreHeladera, editarHeladeras, frioParse, leerFrioDeFoto, revisarFrio, abrirFrio, avisosApp, abrirAvisos, abrirContacto, BIB, bibCfg, MIME_CARPETA, bibCargarGIS, bibToken, bibApi, bibListar, bibIdDeLink, bibBuscarRaiz, bibSincronizar, bibEsNativo, bibExport, bibTipoNombre, bibBajarBlob, BIB_MAX, bibGuardarOffline, bibAbrir, bibTam, abrirBibliotecaDrive, MIME_EXT, mimeDeNombre, rd16, nombreZip, descomprimirRaw, leerZip, bibLocalGuardar, bibLocalAbrir, bibWeb, bibWebLlamar, b64ABlob, bibWebSincronizar, bibRevisarNuevos, bibWebBajar, buscarActualizacion, bibExcluida, espera_, bibSyncCompleto, abrirBiblioteca, ORG_CATS, ORG, orgClasificar, orgEsTel, orgDeFilas, ORG_SEMILLA, orgSembrar, orgDeFilasLimpia, orgFilasDeTexto, orgMarcarYa, orgLeerTexto, orgPegarTexto, orgLeerArchivo, orgRevisarImport, orgAdjuntos, orgAdjuntar, orgVerAdjunto, selInstitucion, abrirOrganismos, abrirOrganismo };
