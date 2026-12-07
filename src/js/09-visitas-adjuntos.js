/* ===================== VISITAS DOMICILIARIAS ===================== */
const CENTRO=[-24.7705,-65.3930]; // Barrio Tres Cerritos, Salta Capital (aprox.)
const RESULTADOS=[["vacunado","Se vacunó","#1f7a3a"],["nadie","No había nadie","#6b7280"],["volver","Volver otro día","#c98a00"],["rechazo","No quiso vacunarse","#b42318"],["aldia","Ya estaba al día","#0d6b6e"],["mudo","Se mudó / no vive ahí","#8a5a2b"],["nodir","No se encontró la dirección","#475569"],["atendido","Se lo atendió / se hizo el seguimiento","#0b7a9e"],["derivado","Derivado al centro o al hospital","#a21caf"],["otro","Otro","#5b4bb5"]];
const resInfo=k=>RESULTADOS.find(r=>r[0]===k)||RESULTADOS.find(r=>r[0]==="otro");
const MOTIVOS_VIS=[["vacunacion","Vacunación"],["faltantes","Búsqueda de vacunas faltantes"],["esquema","Seguimiento de esquema"],["cronico","Control de paciente crónico"],["embarazo","Control de embarazada / puérpera"],["caso","Caso sospechoso o notificado"],["contactos","Estudio de contactos / bloqueo"],["foco","Control de foco (Aedes)"],["social","Situación social"],["resultados","Entrega de resultados / derivación"],["otro","Otro motivo"]];
const SITUACIONES_VIS=[["vivienda","Vivienda precaria"],["agua","Sin agua segura"],["hacinamiento","Hacinamiento"],["solo","Adulto mayor que vive solo"],["desnutricion","Desnutrición"],["discapacidad","Discapacidad"],["sinrefrig","Sin heladera para guardar medicamentos"],["viaje","Viaje reciente a zona de riesgo"],["sinobrasocial","Sin cobertura de salud"],["otra","Otra situación"]];
const TIPOS_VIS=[["vacunacion","Visita domiciliaria / vacunación","#7CB342","VISITA DOMICILIARIA"],["dengue_pos","Dengue positivo","#A52714","DENGUE POSITIVOS"],["dengue","Caso sospechoso de dengue","#FFD600","CASO SOSPECHOSOS"],["foco","Foco de Aedes aegypti","#0288D1","FOCO DE AEDES AEGYPTI"],["notificado","Caso notificado (otra enfermedad)","#E65100","CASO NOTIFICADO"],["riesgo","Familia en riesgo social","#7a3fb5","RIESGO SOCIAL"]];
const tipoInfo=k=>TIPOS_VIS.find(t=>t[0]===k)||TIPOS_VIS[0];
let filtroTipo="todos"; let FILTRO_VIS_Q="", FILTRO_VIS_T=null;
let MAPA=null, CAPA=null, filtroVis="30";
function mapaDisponible(){ return !!(window.L && navigator.onLine!==undefined); }
function vVisitas(v){
  S.visitas=S.visitas||[];
  v.append(el("div",{class:"n4-hdr"},el("div",{class:"n4-lg"},luc("map-pin")),el("div",{class:"n4-hd"},el("b",{},"Visitas"),el("small",{},S.visitas.length+" registradas"))));
  v.append(el("div",{class:"n4-bus"},el("button",{class:"btn n4-pri",style:"flex:1;min-height:48px",onclick:()=>nuevaVisita(null)},luc("plus"),"Nueva visita"),el("button",{class:"btn ghost",style:"min-height:48px",onclick:()=>visitasDeFoto()},luc("camera"),"Desde foto")));
  v.append(el("div",{class:"toolbar"},el("label",{class:"btn ghost sm"},"⬆ Subir visitas (Excel)",el("input",{type:"file",accept:".xlsx,.xls,.csv,.kml,.kmz,application/vnd.google-earth.kml+xml",hidden:true,onchange:e=>{ const f=e.target.files[0]; e.target.value=""; if(f) leerArchivo(f); }})),botonImportarMapa(),el("button",{class:"btn ghost sm",onclick:()=>exportarMapa(S.visitas.filter(x=>!x.ejemplo))},"🗺 Bajar mapas para Google My Maps")));
  v.append(barraRapida({visita:{adjuntar:f=>{ const x=nuevaVisita(null); setTimeout(()=>x&&x.adjuntar(f),50); }}}));
  v.append(el("input",{id:"vis-q",type:"search",placeholder:"Buscar por dirección, persona, detalle o resultado",value:FILTRO_VIS_Q,"aria-label":"Buscar visitas",oninput:e=>{ FILTRO_VIS_Q=e.target.value; clearTimeout(FILTRO_VIS_T); FILTRO_VIS_T=setTimeout(()=>{ render(); const x=$("#vis-q"); if(x){ x.focus(); x.setSelectionRange(x.value.length,x.value.length); } },250); }}));
  const qv=norm(FILTRO_VIS_Q);
  const lista=S.visitas.filter(x=>(!qv||norm([x.direccion,x.personas,x.detalle,x.obs,x.dni,(resInfo(x.resultado)||[])[1],tipoInfo(x.tipo)[1]].join(" ")).includes(qv))&&(filtroVis==="todas"||(hoy-parseISO(x.fecha))/86400000<=+filtroVis)&&(filtroTipo==="todos"||(x.tipo||"vacunacion")===filtroTipo)).sort((a,b)=>(b.fecha+b.hora)<(a.fecha+a.hora)?-1:1);
  const porRes={}; lista.forEach(x=>porRes[x.resultado]=(porRes[x.resultado]||0)+1);
  v.append(el("select",{id:"f-vis","aria-label":"Período",onchange:e=>{filtroVis=e.target.value;render();}},[["7","Últimos 7 días"],["30","Últimos 30 días"],["365","Último año"],["todas","Todas"]].map(([k,t])=>el("option",{value:k,selected:filtroVis===k},t))));
  v.append(el("select",{id:"f-tipo","aria-label":"Tipo de visita",onchange:e=>{filtroTipo=e.target.value;render();}},[["todos","Todos los tipos (un mapa por tipo: elegí uno)"],...TIPOS_VIS.map(t=>[t[0],t[1]])].map(([k,t])=>el("option",{value:k,selected:filtroTipo===k},t))));
  v.append(el("div",{class:"chips"},el("span",{class:"chip ex"},lista.length+" visitas"),RESULTADOS.filter(r=>porRes[r[0]]).map(r=>el("span",{class:"chip"},r[1]+": "+porRes[r[0]]))));
  const caja=el("div",{id:"mapa",class:"mapa"}); v.append(caja);
  if(document.querySelector('link[rel="manifest"]')){
    caja.append(el("div",{class:"mapa-off"},"Cargando el mapa…"));
    cargarLeaflet().then(()=>{ if(!caja.isConnected) return; caja.replaceChildren();
      try{ if(MAPA){ MAPA.remove(); MAPA=null; } }catch(e){}
      MAPA=L.map(caja).setView(CENTRO,15);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap"}).addTo(MAPA);
      const pts=[];
      S.pacientes.forEach(p=>{ if(p.lat==null||(filtroTipo!=="todos"&&filtroTipo!=="vacunacion")) return; const r=resumen(p); if(!r.faltan) return; pts.push([p.lat,p.lng]);
        const div=document.createElement("div"); div.append(el("b",{},nombreCompleto(p)),el("div",{},"Le faltan "+r.faltan+" vacunas"),el("button",{class:"btn sm",style:"margin-top:6px",onclick:()=>abrirPaciente(p.id)},"Ver ficha"));
        L.marker([p.lat,p.lng],{icon:L.divIcon({className:"",html:'<div class="pin-pac '+(r.atrasada.length?"bad":"warn")+'">'+r.faltan+'</div>',iconSize:[26,26],iconAnchor:[13,13]})}).addTo(MAPA).bindPopup(div); });
      lista.forEach(x=>{ if(x.lat==null) return; const r=resInfo(x.resultado); pts.push([x.lat,x.lng]);
        const div=document.createElement("div"); div.append(el("b",{},fmt(x.fecha)+" "+(x.hora||"")),el("br"),tipoInfo(x.tipo)[1]+(x.detalle?": "+x.detalle:""),el("br"),r[1],x.direccion?el("div",{},x.direccion):null,x.personas?el("div",{},x.personas):null);
        L.circleMarker([x.lat,x.lng],{radius:9,color:tipoInfo(x.tipo)[2],weight:3,fillColor:r[2],fillOpacity:.95}).addTo(MAPA).bindPopup(div); });
      if(pts.length>1) MAPA.fitBounds(pts,{padding:[30,30],maxZoom:17}); else if(pts.length) MAPA.setView(pts[0],17);
    }).catch(()=>{ caja.replaceChildren(el("div",{class:"mapa-off"},"No se pudo cargar el mapa. Hace falta abrir esta pantalla una vez con internet. Igual podés anotar las visitas.")); });
  } else caja.append(el("div",{class:"mapa-off"},"El mapa y el GPS funcionan en la versión instalable de la app. Acá igual podés anotar las visitas."));
  v.append(el("div",{class:"chips"},RESULTADOS.map(r=>el("span",{class:"chip"},el("span",{style:"display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:4px;background:"+r[2]}),r[1])),el("span",{class:"chip bad"},"■ Paciente con vacunas atrasadas (número = cuántas faltan)")));
  v.append(el("div",{class:"chips"},el("span",{class:"small muted"},"Borde del círculo = tipo:"),TIPOS_VIS.map(t=>el("span",{class:"chip",style:"border:2px solid "+t[2]},t[1]))));
  if(!lista.length) v.append(el("div",{class:"card"},el("p",{},"Todavía no hay visitas en este período. Tocá «Nueva visita» cuando estés en el domicilio: se guarda la ubicación del GPS.")));
  else {
    v.append(el("div",{class:"list"},lista.map(x=>{ const r=resInfo(x.resultado); return el("button",{class:"row",onclick:()=>nuevaVisita(x)},
      el("span",{style:"flex:none;width:14px;height:14px;border-radius:50%;margin-top:4px;background:"+r[2]}),
      el("div",{class:"main"},el("div",{class:"name"},x.direccion||"Sin dirección"),el("div",{class:"small muted"},[fmt(x.fecha)+" "+(x.hora||""),tipoInfo(x.tipo)[1]+(x.detalle?" ("+x.detalle+")":""),r[1],x.personas,x.vacunador,motivosTxt(x)].filter(Boolean).join(" · ")),
        x.lat==null?el("div",{class:"chips"},el("span",{class:"chip warn"},"Sin ubicación")):null)); })));
    v.append(el("div",{class:"toolbar"},el("button",{class:"btn ghost sm",onclick:()=>exportarMapa(lista)},"🗺 Para Google My Maps"),el("button",{class:"btn ghost sm",onclick:()=>exportarFilas(lista.map(x=>({Tipo:tipoInfo(x.tipo)[1],Detalle:x.detalle,Fecha:fmt(x.fecha),Hora:x.hora,"Dirección":x.direccion,Resultado:resInfo(x.resultado)[1],Personas:x.personas,"Vacunas aplicadas":x.vacunas,"Vacunador/a":x.vacunador,Observaciones:x.obs,Latitud:x.lat,Longitud:x.lng,"Ver en mapa":x.lat!=null?"https://www.openstreetmap.org/?mlat="+x.lat+"&mlon="+x.lng+"#map=18/"+x.lat+"/"+x.lng:""})),"visitas_"+iso(hoy))},"Descargar visitas en Excel")));
  }
}
function kmlColor(h){ const m=/#?(..)(..)(..)/.exec(h); return "ff"+m[3]+m[2]+m[1]; }
const escX=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
const dato=(k,v)=>'<Data name="'+k+'"><value>'+escX(v)+'</value></Data>';
// Mismo esquema que el mapa «DENGUE 2024»: una capa por tipo, color por capa y los campos DNI, EDAD, TELEFONO, DOMICILIO, NOTIFICACION, OBSERVACION.
function armarKML(lista,titulo,o={}){
  const completa=!!o.completa;
  const est=TIPOS_VIS.map(t=>'<Style id="t_'+t[0]+'"><IconStyle><color>'+kmlColor(t[1+1])+'</color><scale>1</scale><Icon><href>https://www.gstatic.com/mapspro/images/stock/503-wht-blank_maps.png</href></Icon></IconStyle></Style>').join("")+
    '<Style id="area"><LineStyle><color>ff000000</color><width>3</width></LineStyle><PolyStyle><color>1a000000</color></PolyStyle></Style>';
  const capas=[]; const area=S.ajustes.area; if(o.area&&area&&area.length>2) capas.push('<Folder><name>AREA DE RESPONSABILIDAD</name><Placemark><name>Área de responsabilidad</name><styleUrl>#area</styleUrl><Polygon><outerBoundaryIs><LinearRing><coordinates>'+area.map(c=>c[1]+","+c[0]+",0").join(" ")+'</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Folder>');
  TIPOS_VIS.filter(t=>!o.solo||t[0]===o.solo).forEach(t=>{ const pm=lista.filter(x=>(x.tipo||"vacunacion")===t[0]&&x.lat!=null).map(x=>{ const r=resInfo(x.resultado);
    const nombre=completa?(x.personas||x.direccion||r[1]):(r[1]+" · "+fmt(x.fecha));
    const datos=[dato("DOMICILIO",x.direccion||""),dato("FECHA DE VISITA",fmt(x.fecha)),dato("RESULTADO",r[1]),dato("DETALLE",x.detalle||"")];
    if(completa) datos.push(dato("DNI",x.dni||""),dato("EDAD",x.edad||""),dato("TELEFONO",x.telefono||""),dato("NOTIFICACION",x.notificacion?fmt(x.notificacion):""),dato("OBSERVACION",x.obs||""));
    return '<Placemark><name>'+escX(nombre)+'</name><styleUrl>#t_'+t[0]+'</styleUrl><ExtendedData>'+datos.join("")+'</ExtendedData><Point><coordinates>'+x.lng+','+x.lat+',0</coordinates></Point></Placemark>'; });
    if(pm.length||o.capasVacias||o.solo) capas.push('<Folder><name>'+escX(t[3])+'</name>'+pm.join("")+'</Folder>'); });
  return '<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>'+escX(titulo)+'</name>'+est+capas.join("")+'</Document></kml>';
}
function filasMapa(l,completa){ return l.map(x=>{ const r=completa?{Nombre:x.personas||x.direccion||"",Capa:tipoInfo(x.tipo)[3],DNI:x.dni||"",Edad:x.edad||"",Teléfono:x.telefono||"",Domicilio:x.direccion||"",Notificación:x.notificacion?fmt(x.notificacion):"",Observación:x.obs||""}:{Nombre:resInfo(x.resultado)[1]+" · "+fmt(x.fecha),Capa:tipoInfo(x.tipo)[3],Domicilio:x.direccion||""};
  return Object.assign(r,{Estado:resInfo(x.resultado)[1],Fecha:fmt(x.fecha),Latitud:x.lat??"",Longitud:x.lng??""}); }); }
function exportarMapa(lista){
  let completa=false, conArea=true;
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  const cuerpo=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  const opciones=()=>[["Todas las visitas del filtro actual",lista,"visitas"],...TIPOS_VIS.map(t=>["Solo: "+t[1],(S.visitas||[]).filter(x=>(x.tipo||"vacunacion")===t[0]&&!x.ejemplo),"mapa_"+t[0]])];
  function pintar(){ cuerpo.replaceChildren(
    el("div",{class:completa?"note bad":"note"},completa?"🔒 Esta versión lleva nombre, DNI, edad, teléfono y domicilio. Usala SOLO en tu mapa de Google My Maps en PRIVADO. No la compartas por link ni por grupos de WhatsApp.":"🔒 Esta versión NO lleva nombres, DNI, edad ni teléfono: solo capa, fecha, estado y domicilio. Igual dejá el mapa en privado."),
    S.ajustes.area?el("label",{class:"check"},el("input",{type:"checkbox",checked:conArea,onchange:e=>{ conArea=e.target.checked; }}),"Incluir la capa «Área de responsabilidad»"):el("p",{class:"small muted"},"Si importás tu mapa de My Maps (KML) en Visitas, la app guarda el área de responsabilidad y la puede incluir acá."),
    el("button",{class:"btn",onclick:async()=>{ for(const t of TIPOS_VIS){ const l=(S.visitas||[]).filter(x=>(x.tipo||"vacunacion")===t[0]&&!x.ejemplo&&x.lat!=null); if(l.length) await descargarArchivo("MAPA_"+slug(t[3])+(completa?"_COMPLETO_":"_")+iso(hoy)+".kml",armarKML(l,t[3],{completa,solo:t[0],area:conArea}),"application/vnd.google-earth.kml+xml"); } toast("Listo: un archivo por cada tipo con datos"); }},"⬇ Bajar UN MAPA POR CADA TIPO (todos juntos)"),
    ...opciones().map(([tit,l,base],ix)=>el("div",{class:"card"},el("b",{},tit+" ("+l.length+")"),el("div",{class:"small muted"},l.filter(x=>x.lat!=null).length+" con ubicación"+(l.some(x=>x.lat==null)?" · "+l.filter(x=>x.lat==null).length+" SIN ubicación (no salen en el mapa: tomales el GPS o ubicalas por dirección)":"")),
      el("div",{class:"toolbar"},
        el("button",{class:"btn sm",onclick:()=>guardarArchivo(base+(completa?"_COMPLETO_":"_")+iso(hoy)+".kml",armarKML(l,tit,ix===0?{completa,area:conArea,capasVacias:true}:{completa,area:conArea,solo:TIPOS_VIS[ix-1][0]}),"application/vnd.google-earth.kml+xml")},"KML (capas y colores)"),
        el("button",{class:"btn ghost sm",onclick:()=>guardarArchivo(base+(completa?"_COMPLETO_":"_")+iso(hoy)+".csv",aCSVcoma(filasMapa(l,completa)))},"CSV (dirección / coordenadas)"))))); }
  c.append(botonImportarMapa("ghost"),el("p",{class:"small muted"},"Para traer un mapa de My Maps: en My Maps tocá los tres puntitos del mapa → «Exportar a KML/KMZ» → acá «Importar mapa». Los puntos que ya tenés no se duplican."),el("p",{class:"muted"},"Para llevar tu mapa a Google My Maps: «Crear un mapa nuevo» → «Importar» → elegí el archivo KML. Sale con el mismo esquema que tu mapa DENGUE 2024: una capa por tipo, con su color."),
    el("div",{class:"toolbar"},el("button",{id:"mp-sin",class:"btn sm",onclick:()=>{ completa=false; pintar(); }},"Sin datos personales"),el("button",{id:"mp-comp",class:"btn ghost sm",onclick:()=>{ completa=true; pintar(); }},"Completa (para mi mapa privado)")),cuerpo);
  pintar(); abrirOverlay("Para Google My Maps",c);
}
// Importar un KML de My Maps como visitas (capa → tipo; campos DNI, EDAD, TELEFONO, DOMICILIO, NOTIFICACION, OBSERVACION)
function tipoDeCapa(n){ n=norm(n); if(/positiv/.test(n)) return "dengue_pos"; if(/sospech/.test(n)) return "dengue"; if(/foco|aedes/.test(n)) return "foco"; if(/riesgo|social/.test(n)) return "riesgo"; if(/visita|vacun/.test(n)) return "vacunacion"; return "notificado"; }

async function textoDeKMZ(file){ const buf=new Uint8Array(await file.arrayBuffer()); const dv=new DataView(buf.buffer); let p=0;
  while(p+30<buf.length&&dv.getUint32(p,true)===0x04034b50){ const flag=dv.getUint16(p+6,true), met=dv.getUint16(p+8,true); let csz=dv.getUint32(p+18,true); const nl=dv.getUint16(p+26,true), ex=dv.getUint16(p+28,true); const name=new TextDecoder().decode(buf.slice(p+30,p+30+nl)); const ini=p+30+nl+ex;
    if(flag&8&&!csz){ let q=ini; while(q+4<buf.length&&!(dv.getUint32(q,true)===0x08074b50||dv.getUint32(q,true)===0x04034b50||dv.getUint32(q,true)===0x02014b50)) q++; csz=q-ini; }
    if(/\.kml$/i.test(name)){ const data=buf.slice(ini,ini+csz); if(met===0) return new TextDecoder().decode(data); const ds=new DecompressionStream("deflate-raw"); const w=ds.writable.getWriter(); w.write(data); w.close(); return await new Response(ds.readable).text(); }
    p=ini+csz; if(flag&8) p+=(dv.getUint32(p,true)===0x08074b50?16:12); }
  throw new Error("El KMZ no tiene un mapa adentro"); }
function leerMapa(file){ if(!soloAdmin("importar mapas")) return; (/\.kmz$/i.test(file.name)?textoDeKMZ(file):file.text()).then(t=>importarKML(t,file.name)).catch(e=>toast("No pude leer el mapa: "+(e&&e.message||e))); }
function botonImportarMapa(cls){ return el("label",{class:"btn "+(cls||"ghost sm")},"⬆ Importar mapa de My Maps (KML o KMZ)",el("input",{type:"file",accept:".kml,.kmz,application/vnd.google-earth.kml+xml,application/vnd.google-earth.kmz",hidden:true,onchange:e=>{ const f=e.target.files[0]; e.target.value=""; if(f) leerMapa(f); }})); }
function importarKML(texto,nombre){
  if(!soloAdmin("importar mapas")) return;
  const doc=new DOMParser().parseFromString(texto,"application/xml"); if(doc.querySelector("parsererror")){ toast("El archivo KML no se pudo leer"); return; }
  S.visitas=S.visitas||[]; let n=0,dup=0,sin=0,area=false;
  doc.querySelectorAll("Placemark").forEach(pm=>{
    const cap=pm.closest("Folder"); const capa=cap?(cap.querySelector(":scope>name")||{}).textContent||"":""; const get=k=>{ const d=[...pm.querySelectorAll("Data")].find(x=>norm(x.getAttribute("name")||"")===norm(k)); return d?(d.textContent||"").trim():""; };
    const poly=pm.querySelector("Polygon coordinates"); if(poly){ if(/area|responsab/.test(norm(capa))||true){ S.ajustes.area=poly.textContent.trim().split(/\s+/).map(c=>c.split(",")).filter(c=>c.length>=2).map(c=>[+c[1],+c[0]]); area=true; } return; }
    const pt=pm.querySelector("Point coordinates"); if(!pt) return; const [lo,la]=pt.textContent.trim().split(",").map(parseFloat); if(isNaN(la)||isNaN(lo)){ sin++; return; }
    const nom=((pm.querySelector(":scope>name")||{}).textContent||"").trim(); const tipo=tipoDeCapa(capa);
    let nt=get("NOTIFICACION"); const fnot=fechaDesde(nt)||""; const dni=(get("N° DE DNI")||get("DNI")).replace(/\D/g,"");
    const rEt=get("RESULTADO"); const rKey=(RESULTADOS.find(r=>r[1]===rEt)||[])[0]||"otro"; const fVis=fechaDesde(get("FECHA DE VISITA")); const nomPers=/·\s*\d{2}\/\d{2}\/\d{4}$/.test(nom)&&rEt?"":nom;
    const v={id:uid(),tipo,detalle:get("DETALLE")||capa,fecha:fnot||fVis||iso(hoy),hora:"",lat:+la.toFixed(6),lng:+lo.toFixed(6),direccion:get("DOMICILIO"),resultado:rKey,personas:nomPers,vacunas:"",vacunador:"",obs:[get("OBSERVACION"),(!fnot&&nt)?"Notificación: "+nt:""].filter(Boolean).join(" · "),dni,edad:get("EDAD"),telefono:get("TELEFONO"),notificacion:fnot,importado:true};
    if(S.visitas.some(x=>x.tipo===v.tipo&&x.lat===v.lat&&x.lng===v.lng&&(x.personas||"")===v.personas)){ dup++; return; }
    S.visitas.push(v); n++; });
  save(); render(); toast("KML: "+n+" puntos importados"+(dup?", "+dup+" ya estaban":"")+(area?", área de responsabilidad guardada":"")+(sin?", "+sin+" sin coordenadas":""));
}
function motivosTxt(x){ const n=(l,ids)=>(ids||[]).map(i=>(l.find(t=>t[0]===i)||[0,i])[1]); const pn=(x.riesgosPadron||[]).map(padronNombre); const m=n(MOTIVOS_VIS,x.motivos), s=n(SITUACIONES_VIS,x.situaciones); return [m.length?"Motivo: "+m.join(", "):"",pn.length?"Riesgo: "+pn.join(", "):"",s.length?"Situación: "+s.join(", "):""].filter(Boolean).join(" · "); }
function nuevaVisita(x, paciente){
  if(x&&!soloAdmin("modificar visitas ya cargadas")) return;
  S.visitas=S.visitas||[];
  const ahora=new Date();
  const vis=x?Object.assign({},x):{id:uid(),fecha:iso(ahora),hora:String(ahora.getHours()).padStart(2,"0")+":"+String(ahora.getMinutes()).padStart(2,"0"),lat:null,lng:null,precision:null,direccion:paciente?paciente.domicilio||"":"",resultado:"vacunado",personas:paciente?nombreCompleto(paciente):"",vacunas:"",vacunador:S.ajustes.vacunador||"",obs:""};
  const ubic=el("div",{class:"note full",id:"v-ubic"});
  const pintarUbic=(msg)=>{ ubic.replaceChildren(vis.lat!=null? el("span",{},"📍 Ubicación guardada ("+vis.lat.toFixed(5)+", "+vis.lng.toFixed(5)+(vis.precision?", ±"+Math.round(vis.precision)+" m":"")+")") : el("span",{},msg||"Sin ubicación todavía."),
    el("div",{class:"toolbar",style:"margin-top:8px"},el("button",{class:"btn sm",type:"button",onclick:tomarGPS},vis.lat!=null?"Volver a tomar GPS":"📍 Usar mi ubicación (GPS)"),el("button",{class:"btn ghost sm",type:"button",onclick:ubicarPorDireccion},"🔎 Ubicar por la dirección"))); };
  async function ubicarPorDireccion(){ const dir=(form.querySelector("#v-direccion").value||"").trim(); if(dir.length<5){ toast("Escribí primero la dirección (calle y número)"); return; }
    pintarUbic("Buscando la dirección en OpenStreetMap (usa internet; solo se envía la dirección)…");
    try{ const r=await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=ar&viewbox="+[CENTRO[1]-0.12,CENTRO[0]+0.12,CENTRO[1]+0.12,CENTRO[0]-0.12].join(",")+"&q="+encodeURIComponent(dir+", Salta, Argentina")); const j=await r.json();
      if(j[0]){ vis.lat=+(+j[0].lat).toFixed(6); vis.lng=+(+j[0].lon).toFixed(6); vis.precision=null; pintarUbic("Encontrada. Revisá que sea el lugar correcto."); } else pintarUbic("No encontré esa dirección. Probá con otra forma o usá el GPS."); }
    catch(e){ pintarUbic("No pude buscar la dirección (sin internet). Usá el GPS."); } }
  function tomarGPS(){
    if(!navigator.geolocation){ pintarUbic("Este celular o navegador no permite usar el GPS aquí."); return; }
    pintarUbic("Buscando señal GPS…");
    navigator.geolocation.getCurrentPosition(pos=>{ vis.lat=+pos.coords.latitude.toFixed(6); vis.lng=+pos.coords.longitude.toFixed(6); vis.precision=pos.coords.accuracy; pintarUbic(); },
      err=>pintarUbic(err.code===1?"No diste permiso para usar la ubicación. Activalo en los ajustes del navegador.":"No se pudo obtener la ubicación. Probá al aire libre."),{enableHighAccuracy:true,timeout:20000,maximumAge:0});
  }
  pintarUbic(); if(!x) tomarGPS();
  const f=(k,t,attrs={},full)=>el("label",{class:full?"full":""},t,el("input",Object.assign({id:"v-"+k,value:vis[k]||""},attrs)));
  if(paciente) vis.pacienteId=paciente.id;
  const etiquetaP=p=>nombreCompleto(p)+(p.dni?" · DNI "+p.dni:"");
  const pacSel=()=>S.pacientes.find(y=>y.id===vis.pacienteId);
  const pacIn=el("input",{id:"v-pac",list:"v-pacs",placeholder:"Buscá por apellido o DNI",autocomplete:"off",value:pacSel()?etiquetaP(pacSel()):"",onchange:e=>{ const p=S.pacientes.find(y=>etiquetaP(y)===e.target.value); vis.pacienteId=p?p.id:undefined; nuevaCond(); if(p){ const per=form.querySelector("#v-personas"); if(!per.value) per.value=nombreCompleto(p); const dir=form.querySelector("#v-direccion"); if(!dir.value&&p.domicilio) dir.value=p.domicilio; } }});
  const fotos=el("div",{class:"chips"});
  const pintarFotos=()=>{ fotos.replaceChildren(...(S.adjuntos||[]).filter(a=>a.visitaId===vis.id).map(a=>{ const b=el("button",{type:"button",class:"thumb",onclick:()=>verAdjunto(a)},"📷"); ADJ.get(a.id).then(d=>{ if(d&&a.tipo==="foto") b.replaceChildren(el("img",{src:d,alt:"Foto de la visita"})); }).catch(()=>{}); return b; })); };
  const adjuntar=async(file)=>{ const p=pacSel(); const a=await guardarAdjunto(file,p&&p.escuela||"","", "Visita "+fmt(vis.fecha)+(vis.direccion?" · "+vis.direccion:""),{visitaId:vis.id,pacienteId:p?p.id:undefined}); if(a){ pintarFotos(); toast("Foto guardada en la visita"); } };
  pintarFotos();
  const leerForm=()=>{ ["fecha","hora","direccion","personas","vacunas","vacunador","obs","resultado","tipo","detalle","dni","edad","telefono","notificacion"].forEach(k=>vis[k]=form.querySelector("#v-"+k).value.trim()); };
  const guardarVis=()=>{ leerForm(); vis.motivos=[...selMot]; vis.situaciones=[...selSit]; vis.riesgosPadron=[...selPad]; if(vis.vacunador) S.ajustes.vacunador=vis.vacunador; const pac=pacSel(); if(pac && vis.lat!=null){ pac.lat=vis.lat; pac.lng=vis.lng; if(vis.direccion&&!pac.domicilio) pac.domicilio=vis.direccion; }
    if(pac&&vis.riesgosPadron.length){ const ya=new Set(pac.padrones||[]); const nuevos=vis.riesgosPadron.filter(id=>!ya.has(id)); if(nuevos.length){ pac.padrones=[...ya,...nuevos]; Almacen.save("pacientes",pac); } }
    if(pac&&selMot.has("cronico")&&vis.resultado!=="nadie"&&vis.resultado!=="nodir"&&vis.resultado!=="mudo"&&vis.resultado!=="rechazo"&&(!pac.control||!pac.control.fecha||pac.control.fecha<=vis.fecha)){ pac.control={fecha:vis.fecha,donde:"visita",visita:false}; Almacen.save("pacientes",pac); }
    Almacen.save("visitas",vis); };
  // Vacunas aplicadas en la visita: listas desplegables (vacuna, dosis y condición), se suman a la lista
  let itemsVac=String(vis.vacunas||"").split(/\s*,\s*/).filter(Boolean);
  const hidVac=el("input",{id:"v-vacunas",type:"hidden",value:itemsVac.join(", ")});
  const listaVac=el("div",{class:"chips"});
  const pintarVac2=()=>{ hidVac.value=itemsVac.join(", "); listaVac.replaceChildren(...itemsVac.map((t,i)=>el("span",{class:"chip ex"},t+" ",el("button",{type:"button",class:"btn ghost sm","aria-label":"Quitar",onclick:()=>{ itemsVac.splice(i,1); pintarVac2(); }},"✕")))); };
  const vSel=el("select",{id:"v-vsel"});
  let condVis=selCondicion("v-cond",pacSel()?condSugerida(pacSel(),null):"Regular",pacSel()||null); const condBox=el("div"); condBox.append(condVis);
  const llenarVac=()=>{ const prev=vSel.value, p=pacSel(); const kids=[el("option",{value:""},"Elegí la vacuna…")];
    if(p){ const v=vistaVac(p,condVis.value), rel=v.filter(x=>x.rel), otras=v.filter(x=>!x.rel); const op=x=>el("option",{value:x.g[0]},x.g[0]);
      if(rel.length) kids.push(el("optgroup",{label:"✔ Le corresponden ("+condVis.value+")"},...rel.map(op))); kids.push(el("optgroup",{label:rel.length?"Otras vacunas":"Vacunas"},...otras.map(op))); }
    else kids.push(...GRILLA.map(g=>el("option",{value:g[0]},g[0])));
    kids.push(el("option",{value:"__otra"},"Otra (escribir)")); vSel.replaceChildren(...kids); if(prev&&[...vSel.options].some(o=>o.value===prev)) vSel.value=prev; };
  const nuevaCond=()=>{ const n=selCondicion("v-cond",pacSel()?condSugerida(pacSel(),null):condVis.value,pacSel()||null); condVis.replaceWith(n); condVis=n; n.addEventListener("change",llenarVac); llenarVac(); };
  condVis.addEventListener("change",llenarVac); llenarVac();
  const dSel=el("select",{id:"v-dsel"},el("option",{value:""},"Elegí la dosis…"));
  const otraIn=el("input",{id:"v-votra",placeholder:"Nombre de la vacuna",hidden:true,autocomplete:"off"});
  vSel.addEventListener("change",()=>{ const g=GRILLA.find(x=>x[0]===vSel.value); otraIn.hidden=vSel.value!=="__otra"; dSel.replaceChildren(el("option",{value:""},"Elegí la dosis…"),...(g?g[3].map(([d])=>el("option",{value:d},d)):[])); if(g&&g[3].length===1) dSel.value=g[3][0][0]; });
  dSel.addEventListener("change",()=>{ const p=pacSel(); if(!p||!p.nac||!/^(Regular|Atrasado)/.test(condVis.value)) return; const x=vistaVac(p,condVis.value).find(g=>g.g[0]===vSel.value); const c=x&&x.chips.find(k=>k.d===dSel.value); if(!c||c.rule.cond||c.rule.libre) return;
    const q=c.st==="atrasada"?"Atrasado":(c.st==="pendiente"||c.st==="proxima")?"Regular":null; if(q&&condVis.value!==esquemaCalendario(p,q)){ const v=vSel.value, d=dSel.value; condVis.value=esquemaCalendario(p,q); llenarVac(); vSel.value=v; vSel.dispatchEvent(new Event("change")); dSel.value=d; } });
  const agregarVac=()=>{ const nombre=vSel.value==="__otra"?otraIn.value.trim():vSel.value; if(!nombre){ toast("Elegí la vacuna"); return; }
    itemsVac.push([nombre,dSel.value,condVis.value].filter(Boolean).join(" · ")); pintarVac2(); vSel.value=""; vSel.dispatchEvent(new Event("change")); otraIn.value=""; };
  pintarVac2();
  const bloqueVac=el("div",{class:"full card",style:"display:flex;flex-direction:column;gap:8px"},el("b",{},"Vacunas aplicadas"),el("div",{class:"small muted"},"Elegí de las listas y tocá «Agregar». Podés sumar varias."),
    el("label",{},"Condición",condBox),el("label",{},"Vacuna",vSel),otraIn,el("label",{},"Dosis",dSel),el("button",{type:"button",class:"btn ghost",onclick:agregarVac},"➕ Agregar esta vacuna"),listaVac,hidVac);
  // Motivo de la visita, factores de riesgo (etiquetas de padrón) y situaciones observadas
  const selMot=new Set(vis.motivos||[]), selSit=new Set(vis.situaciones||[]), selPad=new Set(vis.riesgosPadron||[]);
  const chipsDe=(lista,sel,id)=>{ const caja=el("div",{class:"chips",style:"gap:6px"}); const pintar=()=>caja.replaceChildren(...lista.map(([k,n])=>{ const on=sel.has(k); return el("button",{type:"button",class:"chip"+(on?" ex":""),style:"min-height:36px;cursor:pointer;border:1px solid var(--line,#8884)","aria-pressed":on?"true":"false",onclick:()=>{ if(sel.has(k)) sel.delete(k); else sel.add(k); pintar(); }},(on?"✔ ":"")+n); })); pintar(); caja.id=id; return caja; };
  const bloqueMotivo=el("details",{class:"full",open:selMot.size>0||selSit.size>0||selPad.size>0},el("summary",{},"🩺 Motivo y factores de riesgo"),el("div",{class:"form",style:"margin-top:10px"},
    el("div",{class:"full small muted"},"Motivo de la visita (podés marcar varios):"),el("div",{class:"full"},chipsDe(MOTIVOS_VIS,selMot,"v-motivos")),
    el("div",{class:"full small muted"},"Factores de riesgo de la persona (se anotan también en su ficha si la elegiste del padrón):"),el("div",{class:"full"},chipsDe(padronCatalogo().filter(t=>t.id!=="otra").map(t=>[t.id,t.n]),selPad,"v-riesgosPad")),
    el("div",{class:"full small muted"},"Situación de la vivienda o la familia:"),el("div",{class:"full"},chipsDe(SITUACIONES_VIS,selSit,"v-situaciones"))));
  const form=el("form",{class:"form card"},ubic,
    el("label",{class:"full"},"Paciente del padrón (opcional)",pacIn,el("datalist",{id:"v-pacs"},S.pacientes.map(p=>el("option",{value:etiquetaP(p)})))),
    el("div",{class:"full toolbar"},el("button",{type:"button",class:"btn ghost sm",onclick:()=>{ leerForm(); guardarVis(); editarPaciente(null,{domicilio:vis.direccion||"",alGuardar:np=>{ vis.pacienteId=np.id; if(!vis.personas) vis.personas=nombreCompleto(np); nuevaVisita(vis); }}); }},"➕ Paciente nuevo (cargar sus datos)"),el("span",{class:"small muted"},"Si no está en el padrón, cargalo y volvés a la visita.")),
    f("fecha","Fecha",{type:"date",max:iso(hoy),required:true}), f("hora","Hora",{type:"time"}),
    f("direccion","Dirección",{placeholder:"Calle y número, manzana, lote"},true),
    el("label",{class:"full"},"Tipo de visita",el("select",{id:"v-tipo"},TIPOS_VIS.map(t=>el("option",{value:t[0],selected:(vis.tipo||"vacunacion")===t[0]},t[1])))),
    f("detalle","Enfermedad / situación (si no es vacunación)",{placeholder:"Ej.: sospecha de dengue, tuberculosis, vivienda precaria"},true),
    el("label",{class:"full"},"Resultado",el("select",{id:"v-resultado"},RESULTADOS.map(r=>el("option",{value:r[0],selected:vis.resultado===r[0]},r[1])))),
    f("personas","Personas visitadas",{placeholder:"Apellido y nombre"},true),
    bloqueMotivo,
    bloqueVac,
    f("dni","DNI de la persona",{inputmode:"numeric",placeholder:"Opcional"}), f("edad","Edad",{placeholder:"Ej.: 34 años"}), f("telefono","Teléfono",{inputmode:"tel"}),
    f("notificacion","Fecha de notificación",{type:"date",max:iso(hoy)}),
    f("vacunador","Vacunador/a"),
    el("label",{class:"full"},"Observaciones",el("textarea",{id:"v-obs",rows:2},vis.obs||"")),
    el("div",{class:"full"},el("div",{class:"small muted",style:"margin-bottom:6px"},"Fotos de la visita (autorización, carnet, domicilio):"),fotos,
      el("div",{class:"toolbar"},el("label",{class:"btn ghost sm"},"📷 Sacar foto",el("input",{type:"file",id:"v-cam",accept:"image/*",capture:"environment",hidden:true,onchange:e=>{ const fl=e.target.files[0]; e.target.value=""; if(fl) adjuntar(fl); }})),
        el("label",{class:"btn ghost sm"},"Subir foto o PDF",el("input",{type:"file",accept:"image/*,application/pdf,.pdf",hidden:true,onchange:e=>{ const fl=e.target.files[0]; e.target.value=""; if(fl) adjuntar(fl); }})))),
    el("div",{class:"full"},el("div",{class:"small muted",style:"margin-bottom:6px"},"Revisar sus vacunas en el sistema:"),botonesSistemas()),
    el("div",{class:"full toolbar"},el("button",{class:"btn",type:"submit"},"Guardar visita"),
      el("button",{class:"btn ghost",type:"button",onclick:()=>{ const p=pacSel(); if(!p){ toast("Elegí primero el paciente del padrón (o cargalo en Pacientes)"); pacIn.focus(); return; } guardarVis();
        vacunarVarias(p,{lugar:"Visita domiciliaria",volver:()=>nuevaVisita(vis),alGuardar:nombres=>{ vis.vacunas=[vis.vacunas,...nombres].filter(Boolean).join(", "); vis.resultado="vacunado"; if(!vis.personas.includes(nombreCompleto(p))) vis.personas=[vis.personas,nombreCompleto(p)].filter(Boolean).join("; "); save(); nuevaVisita(vis); }}); }},"💉 Vacunar en la visita"),
      el("button",{class:"btn ghost",type:"button",onclick:()=>{ leerForm(); constanciaVisitaPDF(vis); }},"📄 Constancia de visita (PDF)"),
      x?el("button",{class:"btn",type:"button",onclick:()=>guiaVisitaAcuario(x)},"📋 Cargar en Acuario"):null,
      x?el("button",{class:"btn danger",type:"button",onclick:()=>{ Almacen.delete("visitas",x.id); cerrarOverlay(); toast("Visita borrada (va a la papelera)"); }},"Borrar"):null,
      vis.lat!=null&&x?el("a",{class:"btn ghost",href:"https://www.google.com/maps/dir/?api=1&destination="+vis.lat+","+vis.lng,target:"_blank",rel:"noopener"},"Cómo llegar"):null));
  form.addEventListener("submit",e=>{ e.preventDefault(); guardarVis();
    toast(vis.lat==null?"Visita guardada (sin ubicación)":"Visita guardada en el mapa"); TAB="visitas"; document.querySelectorAll("nav.tabs button").forEach(b=>b.setAttribute("aria-current",b.dataset.tab==="visitas"?"true":"false")); cerrarOverlay(); });
  if(!x&&!paciente) form.prepend(botonCarga({alTerminar:q=>{ try{ leerForm(); }catch(e){} vis.pacienteId=q.id; vis.personas=nombreCompleto(q); if(!vis.direccion) vis.direccion=q.domicilio||""; nuevaVisita(vis,q); }},"📥 Paciente nuevo: cargarlo desde foto, captura, Excel, Word o PDF"));
  abrirOverlay(x||S.visitas.some(y=>y.id===vis.id)?"Visita":"Nueva visita",form);
  return {adjuntar};
}

/* ===================== ARCHIVOS ADJUNTOS (fotos y PDF de planillas) ===================== */
// Se guardan en el celular (IndexedDB). En S.adjuntos queda solo la ficha de cada archivo.
const ADJ={ db:null,
  abrir(){ if(this.db) return Promise.resolve(this.db); return new Promise((ok,mal)=>{ try{ const r=indexedDB.open("vacunatorio_adjuntos",1); r.onupgradeneeded=()=>r.result.createObjectStore("archivos"); r.onsuccess=()=>{this.db=r.result; ok(this.db);}; r.onerror=()=>mal(r.error); }catch(e){ mal(e); } }); },
  async op(modo,fn){ const db=await this.abrir(); return new Promise((ok,mal)=>{ const tx=db.transaction("archivos",modo); const st=tx.objectStore("archivos"); const r=fn(st); tx.oncomplete=()=>ok(r&&r.result); tx.onerror=()=>mal(tx.error); }); },
  async put(id,data){ if(VAULT.dk&&typeof data==="string") data=await cifrarTxt(data); return this.op("readwrite",st=>st.put(data,id)); },
  async get(id){ const x=await this.op("readonly",st=>st.get(id)); if(x&&x.e&&VAULT.dk) return await descifrarTxt(x); return x; },
  del(id){ return this.op("readwrite",st=>st.delete(id)); }
};
function leerComoDataURL(file){ return new Promise((ok,mal)=>{ const rd=new FileReader(); rd.onload=()=>ok(rd.result); rd.onerror=()=>mal(rd.error); rd.readAsDataURL(file); }); }
function achicarFoto(dataURL,max=1600){ return new Promise(ok=>{ const im=new Image(); im.onload=()=>{ const k=Math.min(1,max/Math.max(im.width,im.height)); const c=document.createElement("canvas"); c.width=Math.round(im.width*k); c.height=Math.round(im.height*k); c.getContext("2d").drawImage(im,0,0,c.width,c.height); ok(c.toDataURL("image/jpeg",0.78)); }; im.onerror=()=>ok(dataURL); im.src=dataURL; }); }
function dataURLaBlob(d){ const [h,b]=d.split(","); const tipo=(/data:([^;]+)/.exec(h)||[])[1]||"application/octet-stream"; const bin=atob(b); const u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); return new Blob([u],{type:tipo}); }
async function guardarAdjunto(file,escuela,curso,nota,extra){
  const esPDF=/pdf$/i.test(file.type)||/\.pdf$/i.test(file.name), esImg=/^image\//.test(file.type);
  if(!esPDF&&!esImg){ toast("Solo fotos o archivos PDF"); return null; }
  if(file.size>20*1024*1024){ toast("El archivo es muy grande (más de 20 MB)"); return null; }
  let data=await leerComoDataURL(file); if(esImg) data=await achicarFoto(data);
  const a={id:uid(),escuela:escuela||"",curso:curso||"",nombre:file.name||("foto_"+iso(hoy)+".jpg"),tipo:esPDF?"pdf":"foto",fecha:iso(hoy),tam:Math.round(data.length*0.75),nota:nota||"",transcripta:false}; if(extra) Object.assign(a,extra,{transcripta:true});
  try{ await ADJ.put(a.id,data); }catch(e){ toast("No se pudo guardar el archivo en este celular"); return null; }
  S.adjuntos=S.adjuntos||[]; S.adjuntos.push(a); save(); return a;
}
async function verAdjunto(a){
  let d=null; try{ d=await ADJ.get(a.id); }catch(e){}
  if(!d){ toast("El archivo no está en este celular (puede estar en otro equipo)"); return; }
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"},
    el("div",{class:"small muted"},[a.escuela,a.curso,"Cargado el "+fmt(a.fecha),a.nota].filter(Boolean).join(" · ")),
    a.tipo==="foto"? el("img",{src:d,alt:"Planilla "+a.nombre,style:"width:100%;border-radius:12px;border:1px solid var(--line);background:#fff"})
      : el("div",{class:"card"},el("p",{},"Archivo PDF: "+a.nombre)),
    el("div",{class:"toolbar"},
      a.tipo==="pdf"? el("button",{class:"btn",onclick:()=>{ const u=URL.createObjectURL(dataURLaBlob(d)); const w=window.open(u,"_blank"); if(!w) guardarArchivo(a.nombre,dataURLaBlob(d)); }},"Abrir PDF"):null,
      el("button",{class:"btn ghost",onclick:()=>guardarArchivo("Fotos_"+(a.escuela?a.escuela.replace(/[^\wÁÉÍÓÚÑáéíóúñ]+/g,"_")+"_":"")+(a.fecha||iso(hoy))+"_"+a.nombre.replace(/\.(heic|png|webp)$/i,".jpg").replace(/^(Fotos_)+/,""),dataURLaBlob(d))},"Descargar"),
      el("button",{class:"btn ghost",onclick:()=>{ a.transcripta=!a.transcripta; save(); cerrarOverlay(); render(); toast(a.transcripta?"Marcada como ya pasada a la app":"Marcada como pendiente de pasar"); }},a.transcripta?"Marcar pendiente de pasar":"Ya la pasé a la app"),
      el("button",{class:"btn ghost",onclick:()=>{ cerrarOverlay(); cargarLista(a.escuela,a.curso); }},"Pasar alumnos a mano"),
      el("button",{class:"btn danger",onclick:async(ev)=>{ if(!ev.target.dataset.seguro){ ev.target.dataset.seguro="1"; ev.target.textContent="Tocá de nuevo para borrar"; return; } try{ await ADJ.del(a.id); }catch(e){} S.adjuntos=(S.adjuntos||[]).filter(x=>x.id!==a.id); save(); cerrarOverlay(); render(); }},"Borrar")),
    el("p",{class:"small muted"},"Las letras escritas a mano no se pueden leer bien en forma automática. Pasá los nombres con «Pasar alumnos a mano», o mandame la foto por el chat y te devuelvo la lista lista para pegar."));
  abrirOverlay(a.tipo==="foto"?"Foto de planilla":"Planilla PDF",c);
}
function formAdjuntar(escuela,curso,camara){
  const escs=listaEscuelas();
  const fEsc=el("input",{id:"ad-esc",list:"ad-escs",value:escuela||"",placeholder:"Escuela"}), fCur=el("input",{id:"ad-cur",value:curso||"",placeholder:"Ej.: 1° grado A (opcional)"}), fNota=el("input",{id:"ad-nota",placeholder:"Ej.: lista que pasó la seño (opcional)"});
  const subir=async(e)=>{ const fs=[...e.target.files]; e.target.value=""; if(!fs.length) return; if(!fEsc.value.trim()){ toast("Escribí la escuela primero"); return; } let n=0; for(const f of fs){ if(await guardarAdjunto(f,fEsc.value.trim(),fCur.value.trim(),fNota.value.trim())) n++; } if(n){ cerrarOverlay(); ESC.vista="planillas"; setTab("escuelas"); toast(n+(n===1?" archivo guardado":" archivos guardados")); } };
  const c=el("div",{class:"form card"},
    el("label",{},"Escuela",fEsc),el("datalist",{id:"ad-escs"},escs.map(x=>el("option",{value:x}))),
    el("label",{},"Curso / grado",fCur), el("label",{class:"full"},"Nota",fNota),
    el("div",{class:"full toolbar"},
      el("label",{class:"btn"+(camara?"":" ghost")},"📷 Sacar foto",el("input",{type:"file",id:"ad-cam",accept:"image/*",capture:"environment",hidden:true,onchange:subir})),
      el("label",{class:"btn"+(camara?" ghost":"")},"Subir PDF o foto",el("input",{type:"file",id:"ad-file",accept:"application/pdf,.pdf,image/*",multiple:true,hidden:true,onchange:subir}))),
    el("p",{class:"full small muted"},"El archivo queda guardado solo en este celular, dentro de la escuela. Entra en la copia de seguridad."));
  abrirOverlay("Guardar planilla (foto o PDF)",c);
}

/* ===================== ENLACES A SISTEMAS OFICIALES ===================== */
// Solo enlaces: la app nunca guarda usuarios ni claves.
const ENLACES_FIJOS=[["SISA / NomiVac","https://sisa.msal.gov.ar/sisa/#sisa","Sistema Integrado de Información Sanitaria (Ministerio de Salud de la Nación). Entrás con tu usuario."],
  ["Acuario (SAFESA)","https://acuario.safesa.gob.ar/login.asp","Sistema de la Provincia de Salta. Entrás con tu usuario."],
  ["Mi Argentina (carnet del paciente)","https://www.argentina.gob.ar/miargentina","El paciente puede ver su carnet de vacunas digital con su propia cuenta."]];
// Marco Vacunas (SAVE): solo un enlace directo a su sitio; la app no se conecta a sus servidores ni les manda nada.
const MARCO_URL="https://www.marco.care/";
function enlaceMarco(){ return el("div",{style:"margin:6px 0"},el("a",{class:"btn ghost",style:"min-height:48px;display:inline-flex;align-items:center",href:MARCO_URL,target:"_blank",rel:"noopener noreferrer"},"🌐 Marco Vacunas (SAVE) ↗"),el("div",{class:"small muted"},"IA de la Sociedad Argentina de Vacunología y Epidemiología para equipos de salud. Se abre afuera de la app: NO escribas nombres, DNI ni datos de pacientes. Si no abre, entrá a save.org.ar → «IA sobre vacunación».")); }
function botonesSistemas(){ return el("div",{class:"toolbar"},ENLACES_FIJOS.map(([t,u])=>el("a",{class:"btn ghost sm",href:u,target:"_blank",rel:"noopener noreferrer"},t.split(" (")[0]+" ↗"))); }
function cardEnlaces(v){
  v.append(el("div",{class:"card"},el("h3",{},"Revisar vacunas en los sistemas oficiales"),
    el("p",{class:"small muted"},"Tocá para abrir la página oficial. La app no guarda tus usuarios ni tus claves: entrás vos, como siempre."),
    ENLACES_FIJOS.map(([t,u,d])=>el("div",{class:"dose"},el("div",{},el("b",{},t),el("div",{class:"small muted"},d)),el("a",{class:"btn sm",href:u,target:"_blank",rel:"noopener noreferrer"},"Abrir ↗")))));
}

/* ===================== ACCESOS RÁPIDOS ===================== */
// ctx: {escuela, curso, paciente, visita}. Cámara, importar, exportar y sistemas oficiales a un toque.
function barraRapida(ctx={}){
  const cam=el("label",{class:"btn sm"},"📷 Cámara",el("input",{type:"file",accept:"image/*",capture:"environment",hidden:true,onchange:async e=>{ const f=e.target.files[0]; e.target.value=""; if(!f) return;
    if(ctx.paciente){ await adjuntarAPaciente(ctx.paciente,f,"documento"); return; }
    if(ctx.visita){ ctx.visita.adjuntar(f); return; }
    const a=await guardarAdjunto(f,ctx.escuela||ESC.escuela||"",ctx.curso||"",""); if(a){ ESC.vista="planillas"; setTab("escuelas"); toast("Foto guardada en Planillas"); } }}));
  return el("div",{class:"quick",role:"group","aria-label":"Accesos rápidos"},cam,
    el("label",{class:"btn ghost sm"},"⬆ Importar",el("input",{type:"file",accept:".xlsx,.xls,.csv,.txt",hidden:true,onchange:e=>{ const f=e.target.files[0]; e.target.value=""; if(!f) return; IMPORT_FORZAR=ctx.escuela?{escuela:ctx.escuela}:null; leerArchivo(f); }})),
    el("button",{class:"btn ghost sm",onclick:exportarTodo},"⬇ Exportar todo"),
    ENLACES_FIJOS.slice(0,2).map(([t,u])=>el("a",{class:"btn ghost sm",href:u,target:"_blank",rel:"noopener noreferrer"},t.split(" (")[0]+" ↗")));
}

/* ===================== AUTORIZACIÓN DE MADRE / PADRE / TUTOR ===================== */
const AUTORIZ=[["","Sin dato"],["pendiente","Pendiente"],["si","Autorizó"],["no","No autorizó"]];
const textoAut=p=>p.autorizacion&&p.autorizacion.estado?({pendiente:"Autorización pendiente",si:"Autorizó",no:"No autorizó"})[p.autorizacion.estado]:"";
async function adjuntarAPaciente(p,f,clase){
  const a=await guardarAdjunto(f,p.escuela||"",p.curso||"",(clase==="autorizacion"?"Autorización de ":"Documento de ")+nombreCompleto(p),{clase,pacienteId:p.id});
  if(!a) return;
  if(clase==="autorizacion"){ p.autorizacion=Object.assign({},p.autorizacion||{}); if(!p.autorizacion.estado) p.autorizacion.estado="si"; if(!p.autorizacion.fecha) p.autorizacion.fecha=iso(hoy); if(!p.autorizacion.firmo&&p.tutor) p.autorizacion.firmo=p.tutor; save(); }
  toast(clase==="autorizacion"?"Foto de la autorización guardada":"Foto guardada en la ficha"); abrirPaciente(p.id);
}
function cardAutorizacion(p){
  const au=p.autorizacion||{};
  const fotos=(S.adjuntos||[]).filter(a=>a.pacienteId===p.id);
  const thumbs=el("div",{class:"chips"});
  fotos.forEach(a=>{ const b=el("button",{class:"thumb",onclick:()=>verAdjunto(a),title:a.nota||a.nombre},a.tipo==="pdf"?"PDF":"📷"); if(a.tipo==="foto") ADJ.get(a.id).then(d=>{ if(d) b.replaceChildren(el("img",{src:d,alt:a.nota||"Foto"})); }).catch(()=>{}); thumbs.append(b); });
  const guardar=()=>{ p.autorizacion={estado:c.querySelector("#au-estado").value,firmo:c.querySelector("#au-firmo").value.trim(),fecha:c.querySelector("#au-fecha").value}; save(); toast("Autorización guardada"); };
  const c=el("div",{class:"card"},el("h3",{},"Autorización y documentos"),
    el("div",{class:"form"},
      el("label",{},"Autorización de madre/padre/tutor",el("select",{id:"au-estado",onchange:guardar},AUTORIZ.map(([k,t])=>el("option",{value:k,selected:(au.estado||"")===k},t)))),
      el("label",{},"Quién firmó",el("input",{id:"au-firmo",value:au.firmo||p.tutor||"",placeholder:"Apellido y nombre",onchange:guardar})),
      el("label",{},"Fecha",el("input",{id:"au-fecha",type:"date",value:au.fecha||"",max:iso(hoy),onchange:guardar}))),
    el("div",{class:"toolbar"},
      el("label",{class:"btn sm"},"📷 Foto de la autorización",el("input",{type:"file",id:"au-cam",accept:"image/*",capture:"environment",hidden:true,onchange:e=>{ const f=e.target.files[0]; e.target.value=""; if(f) adjuntarAPaciente(p,f,"autorizacion"); }})),
      el("label",{class:"btn ghost sm"},"Subir foto o PDF",el("input",{type:"file",accept:"image/*,application/pdf,.pdf",hidden:true,onchange:e=>{ const f=e.target.files[0]; e.target.value=""; if(f) adjuntarAPaciente(p,f,"autorizacion"); }}))),
    fotos.length?thumbs:el("p",{class:"small muted"},"Sin fotos todavía. La foto queda guardada solo en este celular y entra en la copia de seguridad."));
  return c;
}

/* ===================== VACUNAR VARIAS JUNTAS ===================== */
// Carga en un solo paso todas las vacunas que le tocan (ej.: ingreso escolar 4, 11 años 3).
function vacunarVarias(p,ctx={}){
  const ap=p.aplicadas||{}; const r=resumen(p); const ed=edadCampania(p);
  const pre=new Set();
  if(ed) CAL.filter(x=>CAMP[ed].includes(x.id)&&!ap[x.id]&&!["ok","nocorresponde","fuera"].includes(estadoDosis(p,x).e)).forEach(x=>pre.add(x.id));
  [...r.atrasada,...r.pendiente].forEach(x=>{ if(!ed||CAMP[ed].includes(x.id)) pre.add(x.id); });
  const c=el("div",{style:"display:flex;flex-direction:column;gap:14px"});
  c.append(el("div",{class:"card"},el("b",{},nombreCompleto(p)),el("div",{class:"small muted"},[docTxt(p),edadTexto(edadMeses(p.nac)),p.escuela&&(p.escuela+" "+(p.curso||"")),textoAut(p)].filter(Boolean).join(" · ")),
    ed?el("p",{class:"small",style:"margin:6px 0 0"},el("b",{},ed===5?"Ingreso escolar: 4 vacunas":"11 años: 3 vacunas")," (nacido en "+anioNac(p)+", campaña "+anioCampania()+"). Las que le tocan están marcadas en color: tildá las que aplicás."):null,
    p.autorizacion&&p.autorizacion.estado==="no"?el("div",{class:"note",style:"background:var(--bad-soft);color:var(--bad)"},"Atención: figura que NO autorizaron la vacunación."):null));
  const fecha=el("input",{type:"date",id:"vv-fecha",value:iso(hoy),max:iso(hoy),required:true});
  const grid=gridVacunas(p,{preMarcar:pre,fecha:()=>fecha.value});
  fecha.addEventListener("change",grid.revisar);
  const lugar=el("select",{id:"vv-lugar"},LUGARES.map(x=>el("option",{value:x,selected:(ctx.lugar||(p.escuela&&!ctx.visita?"Escuela":S.ajustes.lugar)||"Vacunatorio")===x},x)));
  const vac=el("input",{id:"vv-vacunador",value:S.ajustes.vacunador||""}), est=el("input",{id:"vv-est",value:S.ajustes.establecimiento||estDefault()});
  const form=el("form",{class:"form card"},
    el("div",{class:"full"},el("b",{},"Elegí las vacunas y dosis que aplicaste"),el("div",{class:"small muted"},"Se registran juntas con la misma fecha. Cada vacuna agregada tiene su lote (descuenta del stock) y su condición, con los mismos nombres que SISA.")),
    el("div",{class:"full"},grid.node),
    el("label",{},"Fecha de aplicación",fecha), el("label",{},"Lugar",lugar), el("label",{},"Vacunador/a",vac), el("label",{},"Establecimiento",est),
    el("label",{class:"full"},"Observaciones",el("input",{id:"vv-obs",placeholder:"Opcional"})),
    el("div",{class:"full"},el("div",{class:"small muted",style:"margin-bottom:6px"},"Antes de vacunar, revisá en el sistema:"),botonesSistemas()),
    el("div",{class:"full toolbar"},el("button",{class:"btn",type:"submit"},"Registrar las vacunas agregadas"),el("button",{class:"btn ghost",type:"button",onclick:()=>ctx.volver?ctx.volver():abrirPaciente(p.id)},"Cancelar")));
  grid.revisar();
  form.addEventListener("submit",e=>{ e.preventDefault();
    const sel=grid.seleccion(); if(!sel.length){ toast("Agregá al menos una vacuna con «Agregar esta vacuna»"); return; }
    if(grid.revisar() && !form.dataset.ok){ form.dataset.ok="1"; toast("Hay avisos en rojo. Revisalos y tocá Registrar otra vez."); return; }
    p.historial=p.historial||[]; const f=fecha.value||iso(hoy);
    sel.forEach(x=>{ if(p.historial.some(h=>h.dosis===x.rule.id&&h.fecha===f)) return;
      p.historial.push(registroDe(p,x,f,{vacunador:vac.value.trim(),lugar:lugar.value,establecimiento:est.value.trim(),obs:form.querySelector("#vv-obs").value.trim()}));
      recalcular(p,x.rule.id); });
    S.ajustes.vacunador=vac.value.trim(); S.ajustes.establecimiento=est.value.trim(); save();
    const nombres=sel.map(x=>nombreSisa(x.rule,p,f)+" "+dosisSisa(x.rule));
    toast(sel.length+(sel.length===1?" vacuna registrada":" vacunas registradas"));
    if(ctx.alGuardar) ctx.alGuardar(nombres); else abrirPaciente(p.id);
  });
  c.append(form); abrirOverlay("Vacunar",c);
}

/* ===================== EXCEL COMPLETO (PC ⇄ CELULAR) ===================== */
const condCodigos=p=>[p.embarazada&&"embarazada",...(p.grupos||[]).map(k=>"grupo:"+k),...(p.riesgos||[]).map(k=>"riesgo:"+k)].filter(Boolean).join(", ");
function hojasCompletas(){
  const pac=S.pacientes.filter(p=>!p.ejemplo);
  const P=pac.map(p=>({"ID interno":p.id,"Centro":centroPorId(p.centroId||"c41").corto,"ID sin DNI":p.idInt||"",Apellido:p.apellido,Nombre:p.nombre,"Tipo doc.":p.tipodoc||"DNI",DNI:p.dni,Sexo:p.sexo||"","Fecha de nacimiento":fmt(p.nac).replace("—",""),Domicilio:p.domicilio||"",Barrio:p.barrio||"","Teléfono":p.telefono||"",Tutor:p.tutor||"",Escuela:p.escuela||"",Curso:p.curso||"",Docente:p.docente?"Sí":"",Cargo:p.cargo||"",
    Condiciones:etiquetasCond(p).join(", "),"Condiciones (códigos)":condCodigos(p),"Otra enfermedad":p.riesgoOtro||"","Verificación":p.verif||"","Autorización":textoAut(p),"Autorización firmó":(p.autorizacion||{}).firmo||"","Autorización fecha":fmt((p.autorizacion||{}).fecha).replace("—",""),
    "Esquema (docente)":p.esquema||"","Le falta (docente)":p.faltanTxt||"",Latitud:p.lat??"",Longitud:p.lng??"","Vacunas que le faltan (informativo)":(()=>{const r=resumen(p); return [...r.atrasada,...r.pendiente].map(corto).join(", ");})()}));
  const V=[]; pac.forEach(p=>(p.historial||[]).forEach(h=>{ const r=regla(h.dosis)||{vac:h.dosis,dosis:""};
    V.push({"ID paciente":p.id,DNI:p.dni,Apellido:p.apellido,Nombre:p.nombre,"Fecha de nacimiento":fmt(p.nac).replace("—",""),Vacuna:r.vac,Dosis:r.dosis,"Vacuna (SISA)":nombreSisa(r,p,h.fecha),"Dosis (SISA)":dosisSisa(r),"Esquema (SISA)":condNueva(h.condicion),"Motivo (Acuario)":motivoAcuario(h.condicion),"Código":h.dosis,"Fecha de aplicación":fmt(h.fecha),Lote:h.lote||"","Vacunador/a":h.vacunador||"",Lugar:h.lugar||"",Establecimiento:h.establecimiento||"","Condición":h.condicion||"",ESAVI:h.esavi?"Sí":"","Pasado a NomiVac":h.pasado?"Sí":"",Observaciones:h.obs||"","ID registro":h.rid||""}); }));
  pac.forEach(p=>Object.entries(p.aplicadas||{}).forEach(([k,f])=>{ if((p.historial||[]).some(h=>h.dosis===k&&h.fecha===f)) return; const r=regla(k)||{vac:k,dosis:""};
    V.push({"ID paciente":p.id,DNI:p.dni,Apellido:p.apellido,Nombre:p.nombre,"Fecha de nacimiento":fmt(p.nac).replace("—",""),Vacuna:r.vac,Dosis:r.dosis,"Código":k,"Fecha de aplicación":fmt(f),Lote:"","Vacunador/a":"",Lugar:"",Establecimiento:"","Condición":"",ESAVI:"","Pasado a NomiVac":"",Observaciones:"Sin detalle (cargada solo con fecha)","ID registro":""}); }));
  const Vi=(S.visitas||[]).filter(x=>!x.ejemplo).map(x=>({"ID visita":x.id,"Tipo de visita":tipoInfo(x.tipo)[1],"Código tipo":x.tipo||"vacunacion",Detalle:x.detalle||"",DNI:x.dni||"",Edad:x.edad||"",Teléfono:x.telefono||"","Fecha de notificación":x.notificacion||"",Fecha:fmt(x.fecha),Hora:x.hora||"","Dirección":x.direccion||"",Resultado:resInfo(x.resultado)[1],"Código resultado":x.resultado,Personas:x.personas||"","Vacunas aplicadas":x.vacunas||"","Vacunador/a":x.vacunador||"",Observaciones:x.obs||"",Latitud:x.lat??"",Longitud:x.lng??"","ID paciente":x.pacienteId||"",Motivos:(x.motivos||[]).join(";"),"Factores de riesgo":(x.riesgosPadron||[]).join(";"),"Situaciones":(x.situaciones||[]).join(";")}));
  const D=P.filter(x=>x.Docente==="Sí");
  const ap=aplicacionesTodas();
  return {Pacientes:P,Vacunas:V,Visitas:Vi,Docentes:D,"Formato SISA":ap.map(x=>filaSisa(x.p,x.h)),"Formato Acuario":ap.map(x=>filaAcuario(x.p,x.h))};
}
async function exportarTodo(){
  const H=hojasCompletas(); const nombre="Excel_completo_"+iso(hoy);
  try{ await cargarXLSX(); }catch(e){}
  if(window.XLSX){ const wb=XLSX.utils.book_new(); Object.entries(H).forEach(([k,f])=>XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(f.length?f:[{}]),k));
    const out=XLSX.write(wb,{bookType:"xlsx",type:"array"}); return guardarArchivo(nombre+".xlsx",new Blob([out],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})); }
  // Sin la librería de Excel (sin internet la primera vez): tres CSV
  for(const k of ["Pacientes","Vacunas","Visitas"]) if(H[k].length) await guardarArchivo(nombre+"_"+k.toLowerCase()+".csv",aCSV(H[k]));
}
const siNo=v=>/^(s[ií]|si|x|1|true)$/i.test(String(v||"").trim());
function importarLibroCompleto(hojas,nombreArchivo){
  const res={nuevos:0,act:0,vac:0,vis:0,omit:0};
  const val=(f,k)=>{ const v=f[k]; return v==null?"":(v instanceof Date?iso(v):String(v).trim()); };
  (hojas.Pacientes||[]).forEach(f=>{ const id=val(f,"ID interno"), dni=val(f,"DNI").replace(/\D/g,"");
    let p=(id&&S.pacientes.find(x=>x.id===id))||(dni&&S.pacientes.find(x=>x.dni===dni));
    const nuevo=!p; if(nuevo){ if(!val(f,"Apellido")&&!dni) return; p={id:id||uid(),aplicadas:{},historial:[],embarazada:false}; }
    const set=(k,v)=>{ if(v!=="") p[k]=v; };
    { const cid=centroDeTexto(val(f,"Centro")); if(cid&&(nuevo||!p.centroId)) p.centroId=cid; }
    set("apellido",val(f,"Apellido").toUpperCase()); set("nombre",val(f,"Nombre")); set("tipodoc",val(f,"Tipo doc.")); set("dni",dni); if(!p.idInt) set("idInt",val(f,"ID sin DNI")); set("sexo",val(f,"Sexo").slice(0,1).toUpperCase());
    const nac=fechaDesde(f["Fecha de nacimiento"]); if(nac) p.nac=nac;
    ["Domicilio","Barrio","Teléfono","Tutor","Escuela","Curso","Cargo"].forEach(k=>set({"Teléfono":"telefono"}[k]||k.toLowerCase(),val(f,k)));
    if(val(f,"Docente")!=="") p.docente=siNo(val(f,"Docente"));
    const cc=val(f,"Condiciones (códigos)"); if(cc){ const xs=cc.split(/\s*,\s*/); p.embarazada=xs.includes("embarazada"); p.grupos=xs.filter(x=>x.startsWith("grupo:")).map(x=>x.slice(6)); p.riesgos=xs.filter(x=>x.startsWith("riesgo:")).map(x=>x.slice(7)); }
    set("riesgoOtro",val(f,"Otra enfermedad")); set("verif",val(f,"Verificación")); set("esquema",val(f,"Esquema (docente)")); set("faltanTxt",val(f,"Le falta (docente)"));
    const at=val(f,"Autorización"); if(at){ const k=/no autoriz/i.test(at)?"no":/pend/i.test(at)?"pendiente":/autoriz/i.test(at)?"si":""; p.autorizacion=Object.assign(p.autorizacion||{},{estado:k,firmo:val(f,"Autorización firmó")||(p.autorizacion||{}).firmo||"",fecha:fechaDesde(f["Autorización fecha"])||(p.autorizacion||{}).fecha||""}); }
    const la=parseFloat(val(f,"Latitud")), lo=parseFloat(val(f,"Longitud")); if(!isNaN(la)&&!isNaN(lo)){ p.lat=la; p.lng=lo; }
    if(nuevo){ S.pacientes.push(p); res.nuevos++; } else res.act++; });
  (hojas.Vacunas||[]).forEach(f=>{ const id=val(f,"ID paciente"), dni=val(f,"DNI").replace(/\D/g,"");
    const p=(id&&S.pacientes.find(x=>x.id===id))||(dni&&S.pacientes.find(x=>x.dni===dni)); if(!p){ res.omit++; return; }
    const fa=fechaDesde(f["Fecha de aplicación"]); let cod=val(f,"Código"); if(!regla(cod)){ const r=p.nac?reglaDesde(p,val(f,"Vacuna"),val(f,"Dosis")):null; cod=r?r.id:""; }
    if(!fa||!cod){ res.omit++; return; }
    p.historial=p.historial||[]; const rid=val(f,"ID registro");
    if(p.historial.some(h=>(rid&&h.rid===rid)||(h.dosis===cod&&h.fecha===fa))) return;
    p.historial.push({rid:rid||uid(),dosis:cod,fecha:fa,lote:val(f,"Lote").toUpperCase(),vacunador:val(f,"Vacunador/a"),lugar:val(f,"Lugar"),establecimiento:val(f,"Establecimiento"),condicion:condNueva(val(f,"Esquema (SISA)")||val(f,"Condición")),obs:val(f,"Observaciones")||("Importado de "+nombreArchivo),esavi:siNo(val(f,"ESAVI")),pasado:siNo(val(f,"Pasado a NomiVac"))});
    recalcular(p,cod); res.vac++; });
  S.visitas=S.visitas||[];
  (hojas.Visitas||[]).forEach(f=>{ const id=val(f,"ID visita"); if(id&&S.visitas.some(x=>x.id===id)) return; const fe=fechaDesde(f["Fecha"]); if(!fe) return;
    const la=parseFloat(val(f,"Latitud")), lo=parseFloat(val(f,"Longitud"));
    S.visitas.push({id:id||uid(),tipo:(TIPOS_VIS.find(t=>t[0]===val(f,"Código tipo")||t[1]===val(f,"Tipo de visita")||t[1]===val(f,"Tipo"))||TIPOS_VIS[0])[0],detalle:val(f,"Detalle"),dni:val(f,"DNI"),edad:val(f,"Edad"),telefono:val(f,"Teléfono"),notificacion:fechaDesde(f["Fecha de notificación"])||"",fecha:fe,hora:val(f,"Hora"),direccion:val(f,"Dirección"),resultado:val(f,"Código resultado")||(RESULTADOS.find(r=>r[1]===val(f,"Resultado")||r[0]===norm(val(f,"Resultado")))||["otro"])[0],personas:val(f,"Personas"),vacunas:val(f,"Vacunas aplicadas"),vacunador:val(f,"Vacunador/a"),obs:val(f,"Observaciones"),lat:isNaN(la)?null:la,lng:isNaN(lo)?null:lo,pacienteId:val(f,"ID paciente")||undefined,motivos:val(f,"Motivos")?val(f,"Motivos").split(";").filter(Boolean):undefined,riesgosPadron:val(f,"Factores de riesgo")?val(f,"Factores de riesgo").split(";").filter(Boolean):undefined,situaciones:val(f,"Situaciones")?val(f,"Situaciones").split(";").filter(Boolean):undefined}); res.vis++; });
  save(); render();
  toast("Importado: "+res.nuevos+" pacientes nuevos, "+res.act+" actualizados, "+res.vac+" vacunas, "+res.vis+" visitas"+(res.omit?" ("+res.omit+" filas sin reconocer)":""));
  return res;
}



