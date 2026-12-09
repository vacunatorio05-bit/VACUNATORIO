/* ===================== LIMPIEZA POR SECCIÓN Y PAPELERA ===================== */
const LIMPIEZA_SECC=[["pacientes","Pacientes","users"],["visitas","Visitas","map-pin"],["lotes","Stock (lotes)","package"],["turnos","Turnos","calendar-range"],["frio","Cadena de frío","thermometer-snowflake"],["organismos","Organismos","building-2"],["casos","Casos de Vigilancia","activity"]];
function etiquetaPapelera(x){ const e=x._ent; try{
  if(e==="pacientes") return nombreCompleto(x)+(x.dni?" · "+x.dni:"");
  if(e==="lotes") return (x.vacuna||"Lote")+(x.lote?" · "+x.lote:"");
  if(e==="visitas") return (x.fecha?fmt(x.fecha)+" · ":"")+(x.domicilio||x.direccion||x.nombre||"Visita");
  if(e==="turnos") return (x.fecha?fmt(x.fecha)+" · ":"")+(x.nombre||x.paciente||x.motivo||"Turno");
  if(e==="organismos") return x.nombre||"Organismo";
  if(e==="casos") return (x.patologia||"Caso")+(x.fecha?" · "+fmt(x.fecha):"");
  if(e==="frio") return (x.fecha?fmt(x.fecha)+" · ":"")+"Registro de frío";
 }catch(err){} return e+" "+(x.id||""); }
function fechaHoraCorta(t){ const d=new Date(t),p=n=>String(n).padStart(2,"0"); return p(d.getDate())+"/"+p(d.getMonth()+1)+" "+p(d.getHours())+":"+p(d.getMinutes()); }
function abrirLimpieza(){ if(!soloAdmin("limpiar datos")) return;
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  c.append(el("p",{class:"small muted"},"Cada sección se puede vaciar por separado. Lo que borrás va a la papelera: desde ahí lo podés recuperar si te equivocás. Pide el PIN."));
  const lista=el("div",{class:"list"});
  LIMPIEZA_SECC.forEach(([k,n,ic])=>{ const arr=S[k]||[]; lista.append(el("div",{class:"row"},el("div",{class:"main"},el("div",{class:"name"},n),el("div",{class:"small muted"},arr.length+" cargados · "+Almacen.papelera(k).length+" en la papelera")),
    el("button",{class:"btn danger sm",type:"button",disabled:!arr.length,onclick:()=>{ const cc=el("div",{class:"card"},el("p",{},"¿Mandar a la papelera los "+arr.length+" registros de «"+n+"»? Los podés recuperar después."),el("div",{class:"toolbar"},el("button",{class:"btn danger",onclick:()=>pedirPinAdmin(()=>{ const m=Almacen.deleteMany(k,arr.slice()); cerrarOverlay(); toast(m+" registros a la papelera"); abrirLimpieza(); },"Vaciar "+n)},"Sí, vaciar"),el("button",{class:"btn ghost",onclick:abrirLimpieza},"Cancelar"))); abrirOverlay("Vaciar "+n,cc); }},"Vaciar"))); });
  c.append(lista,el("div",{class:"toolbar"},el("button",{class:"btn",type:"button",onclick:abrirPapelera},"🗑️ Ver la papelera ("+Almacen.papelera().length+")")));
  abrirOverlay("Limpiar y papelera",c); }
function abrirPapelera(){ if(!soloAdmin("ver la papelera")) return;
  const P=Almacen.papelera(); const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  if(!P.length) c.append(el("div",{class:"card"},el("p",{},"La papelera está vacía.")));
  else { c.append(el("p",{class:"small muted"},"Tocá «Recuperar» para devolverlo a su sección. «Vaciar papelera» lo borra para siempre."));
    const nom=Object.fromEntries(LIMPIEZA_SECC.map(x=>[x[0],x[1]]));
    const l=el("div",{class:"list"}); P.slice().sort((a,b)=>(b.updated_at||0)-(a.updated_at||0)).forEach(x=>l.append(el("div",{class:"row"},el("div",{class:"main"},el("div",{class:"name"},etiquetaPapelera(x)),el("div",{class:"small muted"},(nom[x._ent]||x._ent)+(x.updated_at?" · borrado "+fechaHoraCorta(x.updated_at):""))),
      el("button",{class:"btn sm",type:"button",onclick:()=>{ const ok=Almacen.restore(x._ent,x.id); toast(ok?"Recuperado":(Almacen.motivo==="dni-repetido"?"Ya hay un paciente con ese DNI":"No se pudo recuperar")); abrirPapelera(); }},"Recuperar")))); c.append(l);
    c.append(el("div",{class:"toolbar"},el("button",{class:"btn danger",type:"button",onclick:()=>pedirPinAdmin(()=>{ S.papelera=[]; save(); toast("Papelera vaciada"); abrirPapelera(); },"Vaciar papelera")},"Vaciar papelera para siempre"))); }
  c.append(el("div",{class:"toolbar"},el("button",{class:"btn ghost",type:"button",onclick:abrirLimpieza},"← Volver")));
  abrirOverlay("Papelera",c); }
