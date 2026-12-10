// Asistente de «Revisar lo leído»: pregunta de a una cosa dudosa y aplica la respuesta en los campos.
function preguntasRevision(vistas,saltadas){ saltadas=saltadas||new Set(); const Q=[];
  vistas.forEach((V,pi)=>{ const quien=vistas.length>1?"Persona "+(pi+1)+": ":"";
    const add=(id,o)=>{ if(!saltadas.has(id)) Q.push(Object.assign({id,quien},o)); };
    const val=k=>String((V.campoEls[k]&&V.campoEls[k].value)||"").trim();
    const ce=k=>()=>V.campoEls[k];
    if(!val("apellido")) add(pi+"ap",{texto:"No se leyó el apellido. ¿Cuál es?",campo:ce("apellido"),k:"apellido"});
    if(!val("nombre")) add(pi+"no",{texto:"No se leyó el nombre. ¿Cuál es?",campo:ce("nombre"),k:"nombre"});
    const dni=val("dni").replace(/\D/g,"");
    if(!dni) add(pi+"dni",{texto:"No se leyó el DNI. ¿Cuál es? (sin puntos)",campo:ce("dni"),k:"dni"});
    else if(dni.length<7||dni.length>8) add(pi+"dni",{texto:"El DNI «"+dni+"» tiene "+dni.length+" números y debería tener 7 u 8. ¿Cuál es el correcto?",campo:ce("dni"),k:"dni",actual:dni});
    const nac=val("nac");
    if(!nac) add(pi+"nac",{texto:"Falta la fecha de nacimiento (dd/mm/aaaa).",campo:ce("nac"),k:"nac",fecha:true});
    else if(!fechaDesde(nac)) add(pi+"nac",{texto:"No entiendo la fecha de nacimiento «"+nac+"». Escribila como dd/mm/aaaa.",campo:ce("nac"),k:"nac",fecha:true,actual:nac});
    const tel=val("telefono").replace(/\D/g,"");
    if(!tel) add(pi+"tel",{texto:"No se leyó el teléfono. ¿Lo escribís?",campo:ce("telefono"),k:"telefono",opcional:true});
    else if(tel.length<8||tel.length>13) add(pi+"tel",{texto:"El teléfono «"+tel+"» tiene "+tel.length+" números, parece incompleto o con sobras. ¿Cuál es?",campo:ce("telefono"),k:"telefono",actual:tel,opcional:true});
    if(!val("domicilio")) add(pi+"dom",{texto:"No se leyó el domicilio. ¿Lo escribís?",campo:ce("domicilio"),k:"domicilio",opcional:true});
    V.vs.forEach(r=>{ if(!r._ui||!r._ui.vSel) return; r._aid=r._aid||("r"+(++preguntasRevision.n)); const rid=pi+r._aid; const nom=r.vac||(r.raw?"«"+r.raw.slice(0,40)+"»":"una vacuna");
      if(!r.vac) add(rid+"v",{texto:"No reconocí la vacuna "+nom+". ¿Cuál es?",fila:r,tipo:"vacuna"});
      if(!r.fecha) add(rid+"f",{texto:nom+": falta la fecha. ¿Cuál es? (dd/mm/aaaa)",fila:r,tipo:"fecha",fecha:true});
      else { const d=parseISO(r.fecha); if(d&&(d>new Date()||d.getFullYear()<1990)) add(rid+"f",{texto:nom+": la fecha "+fmt(r.fecha)+" parece imposible. ¿Cuál es?",fila:r,tipo:"fecha",fecha:true,actual:fmt(r.fecha)}); }
      if(r.vac&&!r.lote) add(rid+"l",{texto:nom+(r.fecha?" del "+fmt(r.fecha):"")+": no se leyó el lote. ¿Cuál es? (o dejalo sin lote)",fila:r,tipo:"lote",opcional:true});
      else if(r.lote&&(r.lote.length<3||/[^A-Z0-9\-/ ]/i.test(r.lote))) add(rid+"l",{texto:nom+": el lote «"+r.lote+"» se ve raro. ¿Cuál es el correcto?",fila:r,tipo:"lote",actual:r.lote,opcional:true});
    }); });
  return Q; }
preguntasRevision.n=0;
function asistenteRevision(vistas){ const saltadas=new Set(); const box=el("div",{class:"card",style:"display:flex;flex-direction:column;gap:8px;border:2px solid var(--accent)"});
  const disparar=inp=>{ inp.dispatchEvent(new Event("input",{bubbles:true})); inp.dispatchEvent(new Event("change",{bubbles:true})); };
  function pintar(){ const Q=preguntasRevision(vistas,saltadas); box.replaceChildren(); box.append(el("b",{},"🤖 Asistente de revisión"));
    if(!Q.length){ box.append(el("div",{class:"small"},"Todo lo importante está completo. Revisá igual y confirmá.")); return; }
    const q=Q[0]; box.append(el("div",{class:"small muted"},"Quedan "+Q.length+" cosas por revisar"),el("div",{style:"font-weight:700;overflow-wrap:anywhere"},q.quien+q.texto));
    const inp=q.tipo==="vacuna"?el("select",{"aria-label":"Vacuna"},el("option",{value:""},"Elegí la vacuna…"),GRILLA.map(g=>g[0]).map(n=>el("option",{value:n},n)))
      :el("input",{value:"",placeholder:q.fecha?"dd/mm/aaaa":(q.tipo==="lote"?"Lote":""),inputmode:(q.k==="dni"||q.k==="telefono"||q.fecha)?"numeric":"text","aria-label":"Respuesta"});
    const aplicar=()=>{ const v=String(inp.value||"").trim(); if(!v) return;
      if(q.fecha&&!fechaDesde(v)){ toast("Esa fecha no se entiende. Escribila como dd/mm/aaaa."); return; }
      if(q.k){ const c=q.campo(); c.value=(q.k==="dni"||q.k==="telefono")?v.replace(/\D/g,""):v; c.style.outline=""; disparar(c); }
      else { const u=q.fila._ui;
        if(q.tipo==="vacuna"){ u.vSel.value=v; disparar(u.vSel); }
        else if(q.tipo==="fecha"){ u.fIn.value=v; disparar(u.fIn); }
        else if(q.tipo==="lote"){ u.lIn.value=v; disparar(u.lIn); } }
      pintar(); };
    inp.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); aplicar(); } });
    const saltar=()=>{ saltadas.add(q.id); pintar(); };
    const bs=[el("button",{type:"button",class:"btn sm",onclick:aplicar},"Aplicar")];
    if(q.actual) bs.push(el("button",{type:"button",class:"btn ghost sm",onclick:saltar},"Está bien así"));
    bs.push(el("button",{type:"button",class:"btn ghost sm",onclick:saltar},"Dejar para después"));
    if(q.tipo==="vacuna") bs.push(el("button",{type:"button",class:"btn ghost sm",onclick:()=>{ const vv=vistas.find(V=>V.vs.includes(q.fila)); vv.vs.splice(vv.vs.indexOf(q.fila),1); const fila=q.fila._ui.vSel.closest(".card"); if(fila) fila.remove(); pintar(); }},"Quitar esta línea"));
    if(q.tipo==="lote") bs.push(el("button",{type:"button",class:"btn ghost sm",onclick:()=>{ q.fila.lote=""; q.fila._ui.lIn.value=""; saltar(); }},"Sin lote"));
    box.append(inp,el("div",{style:"display:flex;gap:6px;flex-wrap:wrap"},...bs)); }
  pintar(); return box; }
