
/* ===================== LECTURA POR FOTO EN OTRAS CATEGORÍAS (Turnos, Organismos, Stock) =====================
   Mismo motor que Pacientes y Cadena de frío: cámara con guía → lectura en el celular → pantalla de revisión → guardar. */
function fotoPlanilla(titulo,ayuda,alTexto){
  const estado=el("div",{class:"small muted"}); const barra=el("progress",{max:1,value:0,hidden:true,style:"width:100%"});
  async function procesar(f){ barra.hidden=false; estado.textContent="Leyendo la foto… (puede tardar un poco)"; window._ocrProg=p=>{ barra.value=p; };
    try{ const cv=await imagenACanvas(f); const txt=await ocrDe(cv); window._ocrProg=null; barra.hidden=true; const r=alTexto(txt); if(r===false) estado.textContent="No encontré datos en la foto. Probá con otra más derecha y con buena luz, o cargalo a mano."; }
    catch(e){ window._ocrProg=null; barra.hidden=true; estado.textContent="No pude leer la foto: "+(e&&e.message||e); } }
  const inp=el("input",{type:"file",accept:"image/*",hidden:true,onchange:e=>{ const f=e.target.files[0]; e.target.value=""; if(f) procesar(f); }});
  abrirSheet(titulo,el("div",{style:"display:flex;flex-direction:column;gap:10px"},el("p",{class:"small muted"},ayuda+" Se lee en este celular y antes de guardar revisás todo."),el("button",{class:"btn big",type:"button",onclick:()=>abrirCamaraGuia(f=>procesar(f),m=>toast(m))},"📷 Sacar foto con guía"),el("button",{class:"btn ghost",type:"button",onclick:()=>inp.click()},"📎 Elegir una foto"),estado,barra,inp)); }

/* Turnos: un renglón por persona, con hora (9:30), nombre y, si se ve, la vacuna y el DNI */
function turnosParse(texto){ const out=[]; const vacs=VACUNAS.map(v=>[v,norm(v)]);
  String(texto||"").split(/\r?\n/).forEach(l=>{ l=l.replace(/[|_]+/g," ").trim(); if(l.length<4) return;
    let fecha=""; const fm=/\b(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?\b/.exec(l); if(fm){ const y=fm[3]?(+fm[3]<100?2000+ +fm[3]:+fm[3]):hoy.getFullYear(); const f=y+"-"+String(+fm[2]).padStart(2,"0")+"-"+String(+fm[1]).padStart(2,"0"); if(+fm[1]>=1&&+fm[1]<=31&&+fm[2]>=1&&+fm[2]<=12&&!isNaN(parseISO(f))){ fecha=f; l=l.replace(fm[0]," "); } }
    let hora=""; const hm=/\b([01]?\d|2[0-3])\s*[:.hH]\s*([0-5]\d)\b/.exec(l); if(hm){ hora=String(+hm[1]).padStart(2,"0")+":"+hm[2]; l=l.replace(hm[0]," "); }
    const dm=/\b\d{7,8}\b/.exec(l); const dni=dm?dm[0]:""; if(dni) l=l.replace(dni," ");
    const n=norm(l); const vac=(vacs.find(([v,nv])=>nv.length>=4&&n.includes(nv))||[""])[0];
    let nombre=l.replace(/[^\p{L}\s'.-]/gu," ").replace(/\s+/g," ").trim(); if(vac) nombre=nombre.replace(new RegExp(vac.split(/[\s(]/)[0],"i"),"").trim();
    if(nombre.length<3&&!dni) return; if(!hora&&!dni&&(nombre.split(" ").length<2||(nombre.split(" ").length>=3&&nombre===nombre.toUpperCase()))) return;
    const pac=dni?S.pacientes.find(p=>p.dni===dni):null; out.push({fecha,hora,nombre:pac?nombreCompleto(pac):nombre,vacuna:vac,pacId:pac?pac.id:"",dni}); });
  return out; }
function revisarTurnos(filas){
  const hoyS=iso(hoy); const comun=el("input",{type:"date",value:hoyS,"aria-label":"Fecha de los turnos"});
  const R=filas.map(r=>({r,chk:el("input",{type:"checkbox",checked:true}),f:el("input",{type:"date",value:r.fecha||""}),h:el("input",{type:"time",value:r.hora||"09:00"}),n:el("input",{value:r.nombre,"aria-label":"Nombre"}),v:el("select",{"aria-label":"Vacuna"},el("option",{value:""},"— vacuna —"),...VACUNAS.map(v=>el("option",{value:v,selected:r.vacuna===v},v)))}));
  const fila=x=>el("div",{class:"card",style:"display:flex;flex-direction:column;gap:6px"},el("div",{style:"display:flex;gap:8px;align-items:center"},x.chk,x.n),el("div",{style:"display:flex;gap:6px;flex-wrap:wrap"},x.f,x.h),x.v);
  const btn=el("button",{class:"btn",type:"button",onclick:()=>{ let n=0; R.forEach(x=>{ if(!x.chk.checked||!x.n.value.trim()) return; const fecha=x.f.value||comun.value; if(!fecha) return; Almacen.save("turnos",{id:uid(),fecha,hora:x.h.value,pacId:x.r.pacId||"",paciente:x.n.value.trim(),vacuna:x.v.value,nota:"Cargado desde foto; revisar",estado:""}); n++; }); save(); cerrarSheet(); toast(n+" turnos guardados"); cerrarOverlay(); abrirTurnos(); }},"Guardar lo tildado");
  abrirSheet("Revisá lo leído",el("div",{style:"display:flex;flex-direction:column;gap:10px"},el("div",{class:"note"},"Se leyeron "+filas.length+" renglones. Corregí nombre, hora y vacuna; destildá lo que no sirva."),el("label",{},"Fecha para los renglones que no la traen",comun),...R.map(fila),btn)); }
function turnosDeFoto(){ fotoPlanilla("Cargar turnos desde foto","Sacale foto a la lista de turnos: un renglón por persona, con la hora y el nombre.",t=>{ const f=turnosParse(t); if(!f.length) return false; cerrarSheet(); revisarTurnos(f); return true; }); }

/* Organismos: un renglón por organismo; el nombre primero, y si se ve, dirección y teléfono */
function organismosFotoTexto(t){ return String(t||"").split(/\r?\n/).map(l=>l.trim()).filter(l=>l.length>=4).map(l=>{ const tel=(/(\+?\d[\d\s()-]{6,}\d)/.exec(l)||[""])[0]; let r=tel?l.replace(tel," "):l; const p=r.split(/\t|\s{2,}|\s[-–—]\s|;|,/).map(x=>x.trim()).filter(Boolean); const cat=((ORG_CATS.find(c=>c[0]===ORG.cat)||[0,""])[1]); return [p[0]||"",cat,"",p.slice(1).join(", "),tel.trim()].join(" | "); }).join("\n"); }
function organismosDeFoto(){ fotoPlanilla("Cargar organismos desde foto","Sacale foto a la lista: un renglón por organismo, con el nombre primero y, si está, la dirección y el teléfono.",t=>{ const l=orgLeerTexto(organismosFotoTexto(t)); if(!l.length) return false; cerrarSheet(); orgRevisarImport(l,()=>abrirOrganismos()); return true; }); }

/* Visitas: una planilla de recorrida; un renglón por domicilio, con la dirección y, si se ve, las personas */
function visitasParse(texto){ const out=[];
  String(texto||"").split(/\r?\n/).forEach(l=>{ l=l.replace(/[|_]+/g," ").replace(/\s+/g," ").trim(); if(l.length<5) return; if(!/\d/.test(l)&&l.split(" ").length<3) return; if(l===l.toUpperCase()&&!/\d/.test(l)) return;
    const m=/^(.*?\d+[^,;-]*)(?:[,;-]\s*(.*))?$/.exec(l); const dir=(m?m[1]:l).trim(); const pers=(m&&m[2]||"").trim(); if(dir.length<4) return; out.push({direccion:dir,personas:pers}); });
  return out; }
function revisarVisitas(filas){
  const comun=el("input",{type:"date",value:iso(hoy),max:iso(hoy),"aria-label":"Fecha de la recorrida"}); const res=el("select",{"aria-label":"Resultado"},RESULTADOS.map(r=>el("option",{value:r[0],selected:r[0]==="nadie"},r[1])));
  const R=filas.map(r=>({chk:el("input",{type:"checkbox",checked:true}),d:el("input",{value:r.direccion,"aria-label":"Dirección"}),p:el("input",{value:r.personas,placeholder:"Personas visitadas (opcional)","aria-label":"Personas"})}));
  const fila=x=>el("div",{class:"card",style:"display:flex;flex-direction:column;gap:6px"},el("div",{style:"display:flex;gap:8px;align-items:center"},x.chk,x.d),x.p);
  const btn=el("button",{class:"btn",type:"button",onclick:()=>{ let n=0; R.forEach(x=>{ if(!x.chk.checked||!x.d.value.trim()) return; Almacen.save("visitas",{id:uid(),tipo:"vacunacion",fecha:comun.value||iso(hoy),hora:"",lat:null,lng:null,precision:null,direccion:x.d.value.trim(),resultado:res.value,personas:x.p.value.trim(),vacunas:"",vacunador:S.ajustes.vacunador||"",obs:"Cargado desde foto; revisar"}); n++; }); save(); cerrarSheet(); toast(n+" visitas guardadas (sin ubicación: ubicalas por dirección o con el GPS)"); setTab("visitas"); render(); }},"Guardar lo tildado");
  abrirSheet("Revisá lo leído",el("div",{style:"display:flex;flex-direction:column;gap:10px"},el("div",{class:"note"},"Se leyeron "+filas.length+" domicilios. Corregí lo que esté mal y destildá lo que no sirva."),el("label",{},"Fecha de la recorrida",comun),el("label",{},"Resultado para todos",res),...R.map(fila),btn)); }
function visitasDeFoto(){ fotoPlanilla("Cargar visitas desde foto","Sacale foto a la planilla de la recorrida: un renglón por domicilio, con la calle y número y, si está, las personas.",t=>{ const f=visitasParse(t); if(!f.length) return false; cerrarSheet(); revisarVisitas(f); return true; }); }
