/* ===================== BASE NUEVA (IndexedDB con Dexie) — Etapa 2.2: se crea en paralelo, todavía no se usa ===================== */
const DB_NOMBRE="vacunatorio_v3", DB_TABLAS=["pacientes","visitas","lotes","turnos","frio","organismos"];
let _dexieP=null, _db=null;
function cargarDexie(){ if(window.Dexie) return Promise.resolve(); if(_dexieP) return _dexieP; _dexieP=new Promise((ok,mal)=>{ const sc=document.createElement("script"); sc.src="lib/dexie.min.js"; sc.onload=()=>window.Dexie?ok():mal(new Error("x")); sc.onerror=()=>mal(new Error("x")); document.head.append(sc); }).catch(e=>{ _dexieP=null; throw e; }); return _dexieP; }
async function dbNueva(){ if(_db) return _db; await cargarDexie(); const d=new Dexie(DB_NOMBRE); const esq={}; DB_TABLAS.forEach(t=>{ esq[t]="id,updated_at"; }); esq.ajustes="id"; esq.meta="clave"; d.version(1).stores(esq); await d.open(); _db=d; return d; }
async function dbEstado(){ try{ const d=await dbNueva(); const n={}; for(const t of DB_TABLAS) n[t]=await d.table(t).count(); return {ok:true,n,total:Object.values(n).reduce((a,b)=>a+b,0)}; }catch(e){ return {ok:false,error:(e&&e.message)||String(e)}; } }
/* Etapa 2.3: copia CIFRADA (misma llave de la bóveda) de todos los registros a la base nueva, verificada de a uno. NO borra ni cambia el guardado original. */
/* Etapa 2.4: cada guardado también se escribe (cifrado, solo lo que cambió) en la base nueva. Al abrir, si la base nueva tiene datos MÁS NUEVOS que el bloque viejo, se usan esos. El bloque viejo sigue guardándose como respaldo. */
const _cache={}; let _espejando=Promise.resolve();
function dbEspejo(txt){ const t=_espejando.then(()=>dbEspejoHacer(txt)); _espejando=t.catch(()=>{}); return t; }
async function dbEspejoHacer(txt){ try{ const d=await dbNueva(); const o=JSON.parse(txt); const dk=VAULT.dk; if(!dk) return false;
    for(const t of DB_TABLAS){ const lista=(Array.isArray(o[t])?o[t]:[]).filter(x=>x&&x.id!=null); const c=_cache[t]=_cache[t]||{}; const vistos=new Set(); const filas=[];
      for(const r of lista){ const id=String(r.id); vistos.add(id); const s=JSON.stringify(r); if(c[id]!==s){ filas.push({id:id,updated_at:r.updated_at||"",c:await cifrarTxt(s,dk),_s:s}); } }
      const sobran=Object.keys(c).filter(k=>!vistos.has(k));
      if(!Object.keys(c).length){ const ex=(await d.table(t).toCollection().primaryKeys()).filter(k=>!vistos.has(k)); sobran.push(...ex); }
      if(sobran.length) await d.table(t).bulkDelete(sobran);
      if(filas.length) await d.table(t).bulkPut(filas.map(f=>({id:f.id,updated_at:f.updated_at,c:f.c})));
      sobran.forEach(k=>{ delete c[k]; }); filas.forEach(f=>{ c[f.id]=f._s; }); }
    const resto={}; Object.keys(o).forEach(k=>{ if(DB_TABLAS.indexOf(k)<0&&k!=="ajustes"&&k!=="guardadoEn") resto[k]=o[k]; });
    const tA=JSON.stringify(o.ajustes||{}), tR=JSON.stringify(resto);
    if(_cache.__a!==tA){ await d.table("ajustes").put({id:"ajustes",updated_at:"",c:await cifrarTxt(tA,dk)}); _cache.__a=tA; }
    if(_cache.__r!==tR){ await d.table("meta").put({clave:"resto",c:await cifrarTxt(tR,dk)}); _cache.__r=tR; }
    await d.table("meta").put({clave:"stamp",v:o.guardadoEn||0}); return true;
  }catch(e){ Object.keys(_cache).forEach(k=>{ delete _cache[k]; }); return false; } }
async function dbSiMasNueva(dk){ const d=await dbNueva(); const m=await d.table("meta").get("stamp"); if(!m||!(m.v>(S.guardadoEn||0))) return false;
  const nuevo={}; for(const t of DB_TABLAS){ const f=await d.table(t).toArray(); nuevo[t]=[]; for(const x of f) nuevo[t].push(JSON.parse(await descifrarTxt(x.c,dk))); }
  const a=await d.table("ajustes").get("ajustes"), r=await d.table("meta").get("resto"); if(!a||!r) return false;
  const aj=JSON.parse(await descifrarTxt(a.c,dk)), resto=JSON.parse(await descifrarTxt(r.c,dk));
  Object.assign(S,resto); DB_TABLAS.forEach(t=>{ S[t]=nuevo[t]; }); S.ajustes=aj; S.guardadoEn=m.v; window.__desdeBaseNueva=true; return true; }
let _copiando=false;
async function dbCopiar(){ if(_copiando||ROL!=="admin"||!VAULT.dk) return null; _copiando=true;
  try{ const d=await dbNueva(); const fuente={}; let total=0;
    for(const t of DB_TABLAS){ fuente[t]=(Array.isArray(S[t])?S[t]:[]).filter(x=>x&&x.id!=null); total+=fuente[t].length; }
    const aj=S.ajustes||{}; const resto={}; Object.keys(S).forEach(k=>{ if(DB_TABLAS.indexOf(k)<0&&k!=="ajustes") resto[k]=S[k]; });
    const guardados={}; // texto exacto que se cifró, para verificar
    for(const t of DB_TABLAS){ const filas=[]; for(const r of fuente[t]){ const txt=JSON.stringify(r); guardados[t+"|"+r.id]=txt; filas.push({id:String(r.id),updated_at:r.updated_at||"",c:await cifrarTxt(txt)}); }
      const ids=new Set(filas.map(f=>f.id)); const viejos=(await d.table(t).toCollection().primaryKeys()).filter(k=>!ids.has(k));
      if(viejos.length) await d.table(t).bulkDelete(viejos); if(filas.length) await d.table(t).bulkPut(filas); }
    const tA=JSON.stringify(aj), tR=JSON.stringify(resto);
    await d.table("ajustes").put({id:"ajustes",updated_at:"",c:await cifrarTxt(tA)});
    await d.table("meta").put({clave:"resto",c:await cifrarTxt(tR)});
    // verificar de a uno: leer, descifrar y comparar con lo que se cifró
    let mal=0, vistos=0;
    for(const t of DB_TABLAS){ const filas=await d.table(t).toArray(); const n=fuente[t].length; if(filas.length!==n) mal+=Math.abs(filas.length-n);
      for(const f of filas){ vistos++; try{ if((await descifrarTxt(f.c))!==guardados[t+"|"+f.id]) mal++; }catch(e){ mal++; } } }
    try{ const a=await d.table("ajustes").get("ajustes"); if(!a||(await descifrarTxt(a.c))!==tA) mal++; const r=await d.table("meta").get("resto"); if(!r||(await descifrarTxt(r.c))!==tR) mal++; }catch(e){ mal++; }
    const res={fecha:iso(new Date())+" "+new Date().toTimeString().slice(0,5),total:total,vistos:vistos,mal:mal,ok:mal===0&&vistos===total};
    await d.table("meta").put({clave:"copia",res:res}); return res;
  }catch(e){ const r={ok:false,error:(e&&e.message)||String(e)}; try{ const d=await dbNueva(); await d.table("meta").put({clave:"copia",res:r}); }catch(_){} return r; } finally{ _copiando=false; } }
async function dbUltimaCopia(){ try{ const d=await dbNueva(); const m=await d.table("meta").get("copia"); return m?m.res:null; }catch(e){ return null; } }
function mb(n){ return n>=1048576?(n/1048576).toFixed(n>=10485760?0:1)+" MB":Math.max(1,Math.round(n/1024))+" KB"; }
function cardEspacio(){ const c=el("div",{class:"card"},el("h3",{},"Espacio del celular"),el("p",{class:"small muted"},"Calculando…")); const p=c.querySelector("p"); const dbLinea=el("div",{class:"small muted"},"Base nueva: revisando…"); const cpLinea=el("div",{class:"small muted"},"Copia de seguridad en la base nueva: revisando…"); const pintaCp=r=>{ cpLinea.textContent=!r?"Copia en la base nueva: todavía no se hizo.":(r.ok?"✔ Copia cifrada en la base nueva: "+r.total+" registros verificados uno por uno ("+r.fecha+").":"⚠ Copia en la base nueva con diferencias ("+(r.mal||r.error)+"). Tus datos originales están bien."); }; dbUltimaCopia().then(pintaCp); const cpBtn=el("button",{class:"btn sec",type:"button",onclick:async()=>{ if(ROL!=="admin"||!VAULT.dk){ toast("Entrá con el PIN de administrador."); return; } cpLinea.textContent="Copiando y verificando…"; const r=await dbCopiar(); if(!r) toast("Ya hay una copia en curso. Probá en unos segundos."); else { pintaCp(r); dbEstado().then(e=>{ if(e.ok) dbLinea.textContent="Base nueva del celular: lista, "+e.total+" registros."; }); } }},"Copiar y verificar ahora"); dbEstado().then(e=>{ dbLinea.textContent=e.ok?"Base nueva del celular: lista, "+e.total+" registros.":"Base nueva: no pudo abrirse en este celular ("+e.error+"). No afecta tus datos."; });
  (async()=>{ try{ const st=navigator.storage; if(!st||!st.estimate){ p.textContent="Este navegador no informa el espacio."; return; }
      const e=await st.estimate(); let pers=null; try{ if(st.persisted) pers=await st.persisted(); if(pers===false&&st.persist) pers=await st.persist(); }catch(_){}
      let datos=0; try{ datos=(localStorage.getItem(KEYV2)||"").length+(localStorage.getItem(KEYPREV)||"").length; }catch(_){}
      const usado=e.usage||0, cupo=e.quota||0, pc=cupo?Math.round(usado*1000/cupo)/10:0;
      p.replaceChildren(el("div",{},"Usado por la app: ",el("b",{},mb(usado)),cupo?" de "+mb(cupo)+" ("+pc+"%)":""),
        el("div",{class:"small muted"},"Datos de pacientes (con su copia previa): "+mb(datos)),dbLinea,cpLinea,cpBtn,
        el("div",{class:"small",style:pers?"":"color:var(--warn);font-weight:700"},pers?"✔ El celular protege los datos: no los borra solo si falta lugar.":"⚠ El celular puede borrar los datos de la app si se queda sin lugar. Instalá la app (Agregar a pantalla de inicio) y hacé copias seguido."),
        ...(pc>=70?[el("div",{class:"small",style:"color:var(--warn);font-weight:700"},"Queda poco lugar. Hacé una copia y liberá espacio.")]:[])); }catch(_){ p.textContent="No pude calcular el espacio."; } })(); return c; }
function vDatos(v){
  v.append(el("div",{class:"n4-hdr"},el("div",{class:"n4-lg"},luc("clipboard-list")),el("div",{class:"n4-hd"},el("b",{},"Registro, Excel y copias"),el("small",{},"Versión "+(window.APP_VER||"vista previa")+" · se actualiza sola con internet"))));
  if(!INSTALADA && document.querySelector('link[rel="manifest"]')) v.append(el("div",{class:"card"},el("h3",{},"Instalar la app en el celular"),
    PROMPT_INSTALAR? el("button",{class:"btn",onclick:()=>document.getElementById("btn-instalar").click()},"Instalar ahora"):null,
    el("p",{class:"small"},el("b",{},"Samsung Internet: "),"tocá el menú ☰ (abajo a la derecha) → «Agregar página a» → «Pantalla de inicio». Si aparece un ícono de descarga en la barra de direcciones, tocalo y elegí «Instalar»."),
    el("p",{class:"small"},el("b",{},"Chrome: "),"tocá el menú ⋮ (arriba a la derecha) → «Instalar app» o «Agregar a la pantalla principal»."),
    el("p",{class:"small muted"},"Abrí la app una vez con internet para que quede guardada. Después funciona sin señal.")));
  v.append(el("div",{class:"card"},el("h3",{},"Stock de vacunas"),el("p",{class:"small muted"},(S.lotes||[]).length?(S.lotes.length+" lotes cargados. "+VACUNAS.filter(x=>(S.lotes||[]).some(l=>l.vacuna===x)).map(x=>x+": "+(S.lotes||[]).filter(l=>l.vacuna===x).reduce((t,l)=>t+Math.max(0,estadoLote(l).st),0)).join(" · ")):"Cargá los lotes que recibís y el stock baja solo con cada aplicación."),
    el("div",{class:"toolbar"},el("button",{class:"btn",onclick:abrirStock},"Ver stock y lotes"))));
  cardRegistroDia(v);
  v.append(el("div",{class:"card"},el("h3",{},"Informe mensual"),el("p",{class:"small muted"},"Dosis aplicadas en el mes por vacuna, dosis y grupo de edad. Se puede bajar en Excel."),el("div",{class:"toolbar"},el("button",{class:"btn",onclick:abrirInforme},"Ver informe"))));
  v.append(el("h2",{style:"margin-top:8px"},"⬇ EXPORTAR (sacar datos de la app)"));
  v.append(el("div",{class:"card"},el("h3",{},"Excel completo (para la PC)"),
    el("p",{class:"small muted"},"Baja todo en un Excel: Pacientes, Vacunas, Visitas, Docentes y las hojas en formato SISA y Acuario."),
    el("div",{class:"toolbar"},el("button",{class:"btn",onclick:exportarTodo},"⬇ Exportar todo"))));
  v.append(el("div",{class:"card"},el("h3",{},"Formato SISA y Acuario"),
    el("p",{class:"small muted"},"Tus vacunas con las mismas columnas y nombres de SISA y de Acuario, para cargar o controlar."),
    el("div",{class:"toolbar"},el("button",{class:"btn ghost",onclick:()=>exportarFormato("sisa")},"⬇ Formato SISA"),el("button",{class:"btn ghost",onclick:()=>exportarFormato("acuario")},"⬇ Formato Acuario"))));
  v.append(el("div",{class:"card"},el("h3",{},"Mapas y certificados"),
    el("p",{class:"small muted"},"Los mapas (KML / CSV para Google My Maps) se sacan desde la pestaña Visitas. Los certificados y carnets, desde la ficha del paciente o de la escuela.")));
  v.append(el("h2",{style:"margin-top:14px"},"⬆ IMPORTAR (meter datos a la app)"));
  v.append(el("div",{class:"card"},el("h3",{},"Excel completo de esta app"),
    el("p",{class:"small muted"},"Un Excel que bajaste con «Exportar todo» (lo podés corregir en la PC). Suma lo nuevo y actualiza lo que ya está."),
    el("div",{class:"toolbar"},el("label",{class:"btn ghost"},"⬆ Importar Excel completo",el("input",{type:"file",accept:".xlsx,.xls,.csv",hidden:true,onchange:e=>{ if(e.target.files[0]) leerArchivo(e.target.files[0]); e.target.value=""; }})))));
  v.append(el("div",{class:"card"},el("h3",{},"Listado de SISA o de Acuario"),
    el("p",{class:"small muted"},"El listado tal como lo bajás de SISA o de Acuario. La app lo reconoce, carga lo que falta, marca lo que ya está cargado en cada sistema y te muestra lo que no figura en el listado."),
    el("div",{class:"toolbar"},el("label",{class:"btn"},"⬆ Importar listado de SISA o Acuario",el("input",{type:"file",accept:".xlsx,.xls,.csv,.html",hidden:true,multiple:true,onchange:e=>{ const fs=[...e.target.files]; e.target.value=""; if(fs[0]) leerArchivo(fs[0]); }})))));
  v.append(el("div",{class:"card"},el("h3",{},"Planilla de pacientes (Excel, CSV o PDF con texto)"),
    el("p",{class:"small muted"},"Necesita una fila de títulos: Apellido, Nombre, DNI, Fecha de nacimiento, Domicilio, Escuela, Curso. Si trae Vacuna, Dosis y Fecha de aplicación, también carga las vacunas. Si un DNI ya existe, solo se completan los campos vacíos: nunca se pisa lo que ya cargaste. Antes de guardar ves la lista de revisión."),
    el("input",{type:"file",id:"f-import",accept:".xlsx,.xls,.csv,.txt,.pdf,application/pdf",onchange:e=>{ if(e.target.files[0]) leerArchivo(e.target.files[0]); e.target.value=""; }}),
    el("button",{class:"btn ghost sm",onclick:()=>exportarFilas([{Apellido:"EJEMPLO (borrar esta fila)",Nombre:"Juan",DNI:"00000000","Fecha de nacimiento":"15/03/2019",Sexo:"M",Domicilio:"Calle Ejemplo 123",Barrio:"Barrio Ejemplo",Teléfono:"",Escuela:"",Curso:""}],"modelo_planilla_pacientes")},"Descargar planilla modelo"),el("button",{class:"btn ghost sm",onclick:()=>pegarPacientes()},"📋 Pegar texto")));
  v.append(el("div",{class:"card"},el("h3",{},"Visitas"),el("p",{class:"small muted"},"El Excel de visitas se sube desde la pestaña Visitas («Subir visitas»).")));
  v.append(cardGemini());
  v.append(el("div",{class:"card"},el("h3",{},"Entrenar bot"),
    el("p",{class:"small muted"},"El bot responde con el manual 2025 y las reglas del calendario, sin internet y sin enviar datos a ninguna IA externa. Las preguntas que no supo responder se guardan acá para que las revises y se las pases al equipo técnico."),
    el("div",{class:"toolbar"},el("button",{class:"btn ghost",style:"min-height:48px",onclick:()=>{ const L=S.ajustes.sinRespuesta||[]; if(!L.length){ toast("Todavía no hay preguntas sin respuesta"); return; } const t=L.map(x=>x.f+" · "+x.q).join("\n"); guardarArchivo("preguntas_sin_respuesta_"+iso(hoy)+".txt",t,"text/plain"); }},"Ver / guardar preguntas sin respuesta ("+(S.ajustes.sinRespuesta||[]).length+")"),
      el("button",{class:"btn ghost",style:"min-height:48px",disabled:true},"Entrenar con nuevos manuales (próximamente)"))));
  v.append(el("div",{class:"card"},el("h3",{},"Copia de seguridad"),
    el("p",{class:"small muted"},"Los datos se guardan solo en este celular. Hacé una copia seguido y guardala en un lugar seguro. «Unir copia de otro celular» suma los datos de otro equipo sin borrar nada de este. «Restaurar copia» reemplaza todo lo de este celular."),
    el("div",{class:"toolbar"},
      !esAdmin()?el("p",{class:"small muted"},"Las copias, unir y restaurar las hace el administrador."):el("button",{class:"btn",style:"min-height:48px",onclick:()=>pedirPinAdmin(async()=>{ const pw=await pedirTexto("Copia cifrada","Elegí una contraseña para la copia (mínimo 8 caracteres). Sin ella no se puede abrir. Guardala aparte.",{repetir:true,min:8}); if(pw==null) return; cerrarOverlay(); const txt=await cifrarCopia(await armarCopia(),pw); await guardarArchivo("Copia_cifrada_"+iso(hoy)+".vtc",txt,"application/octet-stream"); S.ultimaCopia=iso(hoy); save(); toast("Copia cifrada lista"); },"Confirmá tu PIN para hacer la copia")},"🔐 Hacer copia cifrada"),
      !esAdmin()?null:(()=>{ const ln=el("div",{class:"small muted",style:"width:100%"},driveLinea()); const bt=el("button",{class:"btn",style:"min-height:48px",onclick:()=>pedirPinAdmin(async()=>{ cerrarOverlay(); ln.textContent="Subiendo a Drive…"; try{ const r=await driveCopiar(); ln.textContent=driveLinea(); if(r) toast("Copia cifrada subida a tu Drive"); }catch(e){ ln.textContent=driveLinea(); toast("No se pudo subir a Drive: "+((e&&e.message)||e)); } },"Confirmá tu PIN para subir la copia a Drive")},"☁ Copia cifrada a Drive"); return el("div",{style:"display:flex;flex-direction:column;gap:6px;width:100%"},bt,ln,el("button",{class:"btn ghost sm",type:"button",style:"align-self:flex-start",onclick:driveAyuda},"Cómo activarlo")); })(),
      !esAdmin()?null:el("button",{class:"btn ghost",style:"min-height:48px",onclick:()=>pedirPinAdmin(async()=>{ cerrarOverlay(); await guardarArchivo("Copias_"+iso(hoy)+".json",await armarCopia()); S.ultimaCopia=iso(hoy); save(); },"Confirmá tu PIN para hacer la copia")},"Copia sin cifrar (planilla)"),
      !esAdmin()?null:el("label",{class:"btn ghost",style:"display:inline-block"},"Unir copia de otro celular",el("input",{type:"file",id:"f-unir",accept:".json,.vtc,application/json",hidden:true,onchange:async e=>{ const f=e.target.files[0]; e.target.value=""; if(!f) return; try{ const d=await leerCopiaArchivo(f); if(!Array.isArray(d.pacientes)) throw 0; abrirUnirCopia(d,f.name);}catch(_){ render(); toast("Ese archivo no es una copia válida (o la contraseña no era)"); } }})),
      !esAdmin()?null:el("label",{class:"btn ghost",style:"display:inline-block"},"Restaurar copia",el("input",{type:"file",id:"f-restore",accept:".json,.vtc,application/json",hidden:true,onchange:e=>{ const f=e.target.files[0]; e.target.value=""; if(!f) return; pedirPinAdmin(async()=>{ try{ const d=await leerCopiaArchivo(f); if(!Array.isArray(d.pacientes)) throw 0; S.pacientes=d.pacientes; if(Array.isArray(d.visitas)) S.visitas=d.visitas; if(Array.isArray(d.lotes)) S.lotes=d.lotes; if(Array.isArray(d.adjuntos)){ S.adjuntos=d.adjuntos; guardarArchivosDeCopia(d); } if(d.logo) S.ajustes.logo=d.logo; save(); pintarLogo(); cerrarOverlay(); toast(d.pacientes.length+" pacientes restaurados"); }catch(_){ cerrarOverlay(); toast("Ese archivo no es una copia válida (o la contraseña no era)"); } },"Confirmá tu PIN para restaurar"); }})))));
  v.append(cardEspacio());
  const nEj=S.pacientes.filter(p=>p.ejemplo).length;
  if(nEj&&esAdmin()) v.append(el("div",{class:"card"},el("h3",{},"Pacientes de ejemplo"),el("p",{class:"small muted"},"Hay "+nEj+" pacientes inventados para mostrar la app."),el("div",{class:"toolbar"},el("button",{class:"btn danger",onclick:borrarEjemplos},"Borrar ejemplos"))));
  if(!esAdmin()) v.append(el("div",{class:"card"},el("h3",{},"Sesión: Invitado"),el("p",{class:"small muted"},"Podés registrar dosis, cargar pacientes nuevos y consultar. No podés borrar ni modificar lo que ya estaba cargado, ni tocar el stock: eso lo hace el administrador."),cardHuellaInvitado(),el("button",{class:"btn ghost",style:"min-height:48px",onclick:()=>bloquear()},"🔒 Bloquear ahora")));
  if(esAdmin()) v.append(cardUsuarios());
  if(esAdmin()) v.append(el("div",{class:"card"},el("h3",{},"Logo del centro de salud"),
    logoActual()?el("img",{src:logoActual(),alt:"Logo actual",style:"max-width:120px;max-height:120px;border-radius:12px;background:#fff;padding:4px;border:1px solid var(--line)"}):el("p",{class:"small muted"},"Subí una foto o imagen del logo. Aparece arriba en la app y en el carnet PDF."),
    el("div",{class:"toolbar"},el("label",{class:"btn"},logoActual()?"Cambiar logo":"Subir logo",el("input",{type:"file",id:"f-logo",accept:"image/*",hidden:true,onchange:e=>{ if(e.target.files[0]) subirLogo(e.target.files[0]); e.target.value=""; }})),
      S.ajustes.logo&&esAdmin()?el("button",{class:"btn ghost",onclick:()=>{ delete S.ajustes.logo; save(); pintarLogo(); render(); }},"Quitar logo"):null)));
  if("Notification" in window){ const st=Notification.permission;
    v.append(el("div",{class:"card"},el("h3",{},"Avisos en el celular"),
      el("p",{class:"small muted"},st==="granted"?"Activados: una vez por día, al abrir la app, te avisa cuántos pacientes tienen vacunas atrasadas.":st==="denied"?"Los avisos están bloqueados. Activalos en los ajustes del navegador para esta página.":"Recibí un aviso por día con la cantidad de pacientes con vacunas atrasadas."),
      st==="default"?el("div",{class:"toolbar"},el("button",{class:"btn",onclick:async()=>{ try{ await Notification.requestPermission(); }catch(e){} S.ultimoAviso=null; render(); avisoDiario(); }},"Activar avisos")):null)); }
  v.append(el("div",{class:"note"},"Privacidad (Ley 25.326 de datos personales y Ley 26.529 de derechos del paciente): estos datos no se envían a ningún servidor. No compartas las copias por WhatsApp ni redes; guardalas en un lugar con clave."));
}
async function hash(t){ try{ const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("vtc:"+t)); return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join(""); }catch(e){ return "p:"+t.split("").reverse().join(""); } }

/* ===================== PESTAÑA: CALENDARIO ===================== */
function vCalendario(v){
  v.append(el("div",{class:"n4-hdr"},el("div",{class:"n4-lg"},luc("calendar-range")),el("div",{class:"n4-hd"},el("b",{},"Calendario que usa la app"),el("small",{},"Manual 2025 de Salta"))),btnDocs("normativas"));
  v.append(el("div",{class:"toolbar"},el("button",{class:"btn",onclick:()=>abrirGuia()},"📖 Guía de vacunas"),el("button",{class:"btn ghost",onclick:()=>abrirAsistente()},"💬 Consultas")));
  v.append(el("div",{class:"note"},"Basado primero en el Manual de Vacunación 2025 de la Provincia de Salta (edades, intervalos mínimos, recupero de esquemas y grupos de riesgo); después en los calendarios y carnets unificados 2026 donde actualizan o completan; y solo si ninguno dice nada, en los manuales 2013, 2011 y 2008. Revisalo con el documento oficial y avisame si algo cambió, así lo corrijo."));
  v.append(el("div",{class:"card"},el("h3",{},"Vacunas según la zona"),
    el("label",{class:"check"},el("input",{type:"checkbox",id:"z-fa",checked:S.ajustes.fa,onchange:e=>{S.ajustes.fa=e.target.checked;save();}})," Fiebre amarilla (en Salta: Orán, San Martín, Anta y Rivadavia)"),
    el("label",{class:"check"},el("input",{type:"checkbox",id:"z-dengue",checked:S.ajustes.dengue,onchange:e=>{S.ajustes.dengue=e.target.checked;save();}})," Dengue (15 a 39 años en San Martín, Orán, Rivadavia, Anta, Gral. Güemes, Rosario de la Frontera y Metán)"),
    el("p",{class:"small muted"},"Activalas solo si en tu centro de salud corresponde aplicarlas.")));
  const l=el("div",{class:"list"}); let g=null;
  CAL.forEach(r=>{ if(r.grupo!==g){g=r.grupo; l.append(el("div",{class:"group-h"},g));} l.append(el("div",{class:"dose"},el("div",{},el("b",{},r.vac)," · "+r.dosis), el("span",{class:"small muted"},r.tipo==="anual"?"cada año":r.tipo==="cada10"?"cada "+((r.meses||120)/12)+" años":r.zona?"según zona":r.cond?"según condición":""))); });
  v.append(l);
  v.append(el("p",{class:"small"},el("a",{href:"https://www.argentina.gob.ar/sites/default/files/2025-12-23_calendario_nacional_vacunacion.pdf",target:"_blank",rel:"noopener"},"Ver el Calendario Nacional oficial (PDF)")));
}

/* ===================== INICIO ===================== */
let PROMPT_INSTALAR=null;
window.addEventListener("beforeinstallprompt",e=>{ e.preventDefault(); PROMPT_INSTALAR=e; const b=document.getElementById("btn-instalar"); if(b) b.hidden=false; });
window.addEventListener("appinstalled",()=>{ PROMPT_INSTALAR=null; const b=document.getElementById("btn-instalar"); if(b) b.hidden=true; toast("App instalada. Buscala en la pantalla de inicio."); });
document.getElementById("btn-instalar").addEventListener("click",async()=>{ if(!PROMPT_INSTALAR){ setTab("datos"); return; } PROMPT_INSTALAR.prompt(); try{ await PROMPT_INSTALAR.userChoice; }catch(e){} PROMPT_INSTALAR=null; document.getElementById("btn-instalar").hidden=true; });
const INSTALADA = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches;
const LOGO_DEFECTO=null; // la versión privada lo trae cargado; la pública lo pide (el logo no va al repositorio)
const EMBLEMA=`<svg aria-hidden="true" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#2E2483"/><g transform="translate(256 256) scale(1) translate(-256 -256)" fill="none" stroke="#fff" stroke-width="22" stroke-linecap="round" stroke-linejoin="round">
 <g transform="translate(-26 -40) rotate(-40 256 256)">
  <rect x="196" y="150" width="120" height="190" rx="22"/>
  <path d="M226 205h60M226 250h60M226 295h60" stroke-width="16"/>
  <path d="M256 340v52"/><path d="M256 392v34" stroke-width="12"/>
  <path d="M226 150V112h60v38"/><path d="M196 112h120"/>
  <path d="M256 112V84"/>
 </g>
 <path transform="translate(8 238)" d="M386 112c-26 34-40 56-40 76a40 40 0 0 0 80 0c0-20-14-42-40-76z" fill="#fff" stroke="none"/>
</g></svg>`;
const APP_LOGO=`<svg aria-hidden="true" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#2E2483"/><g transform="translate(256 256) scale(1) translate(-256 -256)" fill="none" stroke="#fff" stroke-width="22" stroke-linecap="round" stroke-linejoin="round">
 <g transform="translate(-26 -40) rotate(-40 256 256)">
  <rect x="196" y="150" width="120" height="190" rx="22"/>
  <path d="M226 205h60M226 250h60M226 295h60" stroke-width="16"/>
  <path d="M256 340v52"/><path d="M256 392v34" stroke-width="12"/>
  <path d="M226 150V112h60v38"/><path d="M196 112h120"/>
  <path d="M256 112V84"/>
 </g>
 <path transform="translate(8 238)" d="M386 112c-26 34-40 56-40 76a40 40 0 0 0 80 0c0-20-14-42-40-76z" fill="#fff" stroke="none"/>
</g></svg>`;
function verLogo(src){ const L=src||logoActual(); abrirSheet("Logo del Centro",el("div",{style:"display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center"},el("img",{src:L,alt:"Logo del Centro",style:"width:min(70vw,340px);height:min(70vw,340px);object-fit:contain;border-radius:20px;background:#fff;padding:6px;box-shadow:0 2px 10px rgba(11,42,71,.2)"}),el("div",{class:"small muted"},(S.ajustes&&S.ajustes.establecimiento)||estDefault()),el("div",{class:"toolbar",style:"justify-content:center"},el("button",{class:"btn ghost",type:"button",onclick:()=>{ cerrarSheet(); pedirLogo(); }},"Cambiar logo del Centro"),el("button",{class:"btn ghost",type:"button",onclick:cerrarSheet},"Cerrar")))); }
const logoActual=()=>(S.ajustes&&S.ajustes.logo)||LOGO_DEFECTO;
function pedirLogo(){ const i=el("input",{type:"file",accept:"image/*",hidden:true,onchange:e=>{ if(e.target.files[0]) subirLogo(e.target.files[0]); i.remove(); }}); document.body.append(i); i.click(); }
function pintarLogo(){ const L0=logoActual(); const sl=document.getElementById("splash-logo"); if(sl&&L0) sl.replaceChildren(el("img",{src:L0,alt:"Logo del centro de salud"}));
  const box=document.getElementById("logo-box"); if(!box) return; const L=L0;
  if(L){ const img=el("img",{id:"logo-hdr",src:L,alt:"Logo"}); box.replaceWith(img); img.id="logo-box"; img.className=""; img.style.cssText="width:56px;height:56px;border-radius:14px;background:#fff;object-fit:contain;padding:3px;flex:none"; }
  else if(box.tagName==="IMG"){ const ph=el("span",{id:"logo-box",class:"logo-ph"}); ph.innerHTML=EMBLEMA; box.replaceWith(ph); } }
function subirLogo(file){ const rd=new FileReader(); rd.onload=()=>{ const im=new Image(); im.onload=()=>{ const m=256, k=Math.min(1,m/Math.max(im.width,im.height)); const cv=document.createElement("canvas"); cv.width=Math.round(im.width*k); cv.height=Math.round(im.height*k);
  const cx=cv.getContext("2d"); cx.fillStyle="#fff"; cx.fillRect(0,0,cv.width,cv.height); cx.drawImage(im,0,0,cv.width,cv.height); S.ajustes.logo=cv.toDataURL("image/png"); save(); pintarLogo(); render(); toast("Logo guardado"); }; im.onerror=()=>toast("No pude abrir esa imagen"); im.src=rd.result; }; rd.readAsDataURL(file); }
async function avisoDiario(){
  try{
    if(!("Notification" in window) || Notification.permission!=="granted") return;
    if(S.ultimoAviso===iso(hoy)) return;
    const n=S.pacientes.filter(p=>!p.ejemplo&&resumen(p).atrasada.length).length;
    const ne=S.pacientes.filter(p=>!p.ejemplo&&p.escuela&&!p.docente&&edadCampania(p)&&faltanCampania(p,edadCampania(p)).length).length; const np=paraPasar().length; if(!n&&!ne&&!np) return;
    S.ultimoAviso=iso(hoy); save(true);
    const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();
    const txt=[n&&(n+(n===1?" paciente tiene":" pacientes tienen")+" vacunas atrasadas."),ne&&(ne+" alumnos de la campaña escolar "+anioCampania()+" todavía no tienen las vacunas de la escuela."),np&&(np+" aplicaciones faltan cargar en SISA o Acuario.")].filter(Boolean).join(" ")+" Tocá para ver.";
    if(reg) reg.showNotification("Vacunatorio Tres Cerritos",{body:txt,icon:"icon-192.png",tag:"atrasados"}); else new Notification("Vacunatorio Tres Cerritos",{body:txt});
  }catch(e){}
}
function aplicarTema(){ const t=S.ajustes.tema||"auto"; if(t==="auto") document.documentElement.removeAttribute("data-theme"); else document.documentElement.setAttribute("data-theme",t); const b=$("#btn-tema"); if(b){ const nom=({auto:"automático",light:"claro",dark:"oscuro",alto:"alto contraste"})[t]; b.hidden=false; b.replaceChildren(luc(({auto:"sun-moon",light:"sun",dark:"moon",alto:"contrast"})[t])); b.title="Aspecto: "+nom+". Tocá para cambiar"; b.setAttribute("aria-label","Aspecto: "+nom+". Tocá para cambiar"); } }
async function iniciar(){
  { const al=document.getElementById("app-logo"); if(al){ al.setAttribute("role","button"); al.setAttribute("tabindex","0"); al.setAttribute("aria-label","Ver el logo del vacunatorio"); al.onclick=()=>{ if(VAULT.dk) verLogo("icon-512.png"); }; } }
  { const hf=document.getElementById("hark-fab"); if(hf) hf.onclick=()=>abrirAsistente(); }
  { const mf=document.getElementById("marco-fab"); if(mf) mf.onclick=()=>abrirMarcoWA(); }
  try{ if(navigator.storage&&navigator.storage.persist) navigator.storage.persist(); }catch(e){}
  $("#btn-tema").onclick=alternarTema; $("#btn-lock").onclick=()=>{ if(VAULT.dk) bloquear(); }; actualizarRed();
  document.addEventListener("click",e=>{ if(VAULT.dk&&e.target.closest&&e.target.closest("#logo-box")){ if(logoActual()) verLogo(); else pedirLogo(); } });
  const est=bovedaEstado();
  if(est==="v2"){ lkEntrar(); }
  else if(est==="v1"){ let v1=null; try{ v1=JSON.parse(localStorage.getItem(KEY)); }catch(e){}
    if(v1&&typeof v1==="object"){ Object.assign(S,v1); const viejo=S.pinHash;
      if(viejo){ lkTeclado({titulo:"Ingresá tu PIN",sub:"Primero vamos a proteger tus datos con cifrado. Se baja una copia de seguridad antes.",aceptar:async pin=>{ if(esperaSeg()>0) return "Esperá."; if(!(await pinOk(pin,viejo))){ falloPin(); return "PIN incorrecto"; } okPin(); pantallaCopia(pin); }}); }
      else lkCrearPin("Creá tu PIN nuevo",pin=>pantallaCopia(pin),"Todavía no tenés PIN: inventá uno nuevo de 4 a 8 números (mejor 6) y anotalo. No hace falta ninguno anterior. Te lo pido dos veces."); }
    else lkCrearPin("Creá tu PIN nuevo",pin=>migrarYEntrar(pin,false),"Todavía no tenés PIN: inventá uno nuevo de 4 a 8 números (mejor 6) y anotalo. No hace falta ninguno anterior. Te lo pido dos veces."); }
  else lkCrearPin("Creá tu PIN nuevo",pin=>migrarYEntrar(pin,false),"Todavía no tenés PIN: inventá uno nuevo de 4 a 8 números (mejor 6) y anotalo. No hace falta ninguno anterior. Te lo pido dos veces.");
}
iniciar();
