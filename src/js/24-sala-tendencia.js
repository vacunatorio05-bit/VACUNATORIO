/* ===================== SALA DE SITUACIÓN: TENDENCIA (comparación con otros períodos) =====================
   Compara el período elegido con el período inmediato anterior (misma duración) y con el mismo período del año anterior.
   Semáforo como el Boletín Epidemiológico Nacional: por encima (>+40 %), en aumento (+20 a +40 %), dentro de lo esperado (±20 %), por debajo (<−20 %);
   «poca cantidad» cuando hay menos de 30 casos. Solo números, sin nombres. */
function salaRangos(per){ const d=salaDesde(per), h=iso(hoy); const A=new Date(d+"T00:00:00Z"), B=new Date(h+"T00:00:00Z"); const dias=Math.round((B-A)/86400000)+1;
  const finAnt=new Date(A.getTime()-86400000), iniAnt=new Date(finAnt.getTime()-(dias-1)*86400000);
  const yy=s=>{ const x=new Date(s+"T00:00:00Z"); x.setUTCFullYear(x.getUTCFullYear()-1); return x.toISOString().slice(0,10); };
  return {act:[d,h],ant:[iniAnt.toISOString().slice(0,10),finAnt.toISOString().slice(0,10)],aa:[yy(d),yy(h)],dias}; }
function salaConteos(r){ const en=f=>f&&f>=r[0]&&f<=r[1]; const o={dosis:0,casos:0,visitas:0,frioFuera:0,pat:{}};
  (S.pacientes||[]).filter(p=>p&&p.deleted!==true&&!p.ejemplo).forEach(p=>(p.historial||[]).forEach(h=>{ if(en(h.fecha)) o.dosis++; }));
  vigCasos().filter(c=>c.estado!=="descartado"&&en(vigFechaBase(c))).forEach(c=>{ o.casos++; o.pat[c.patologia]=(o.pat[c.patologia]||0)+1; });
  o.visitas=(S.visitas||[]).filter(v=>!v.ejemplo&&v.deleted!==true&&en(v.fecha)).length;
  o.frioFuera=(S.frio||[]).filter(x=>x&&x.deleted!==true&&en(x.fecha)&&(x.temp<2||x.temp>8)).length; return o; }
function salaSemaforo(a,ref){ if(a<30&&ref<30) return {k:"poca",t:"Poca cantidad (menos de 30)",c:""};
  if(ref===0) return a>0?{k:"aumento",t:"En aumento (antes no había)",c:"warn"}:{k:"esperado",t:"Sin casos",c:"ok"};
  const p=Math.round((a-ref)/ref*100); if(p>40) return {k:"alto",t:"Por encima de lo esperado (+"+p+"%)",c:"bad"}; if(p>20) return {k:"aumento",t:"En aumento (+"+p+"%)",c:"warn"}; if(p<-20) return {k:"bajo",t:"Por debajo ("+p+"%)",c:"ok"}; return {k:"esperado",t:"Dentro de lo esperado ("+(p>0?"+":"")+p+"%)",c:"ok"}; }
function salaTendencia(per){ const R=salaRangos(per); const A=salaConteos(R.act), P=salaConteos(R.ant), Y=salaConteos(R.aa); const hayAA=(Y.dosis+Y.casos+Y.visitas+Y.frioFuera)>0;
  const ids=[...new Set([...Object.keys(A.pat),...Object.keys(P.pat),...Object.keys(Y.pat)])]; const nom=id=>((VIG_PAT.find(x=>x.id===id)||{}).n)||id;
  const filas=[{n:"Dosis aplicadas",a:A.dosis,p:P.dosis,y:Y.dosis,sem:false},{n:"Visitas hechas",a:A.visitas,p:P.visitas,y:Y.visitas,sem:false},{n:"Casos de vigilancia (total)",a:A.casos,p:P.casos,y:Y.casos,sem:true},
    ...ids.map(id=>({n:"· "+nom(id),a:A.pat[id]||0,p:P.pat[id]||0,y:Y.pat[id]||0,sem:true})),{n:"Lecturas de frío fuera de 2–8 °C",a:A.frioFuera,p:P.frioFuera,y:Y.frioFuera,sem:true}];
  filas.forEach(f=>{ f.ref=hayAA?f.y:f.p; f.sf=f.sem?salaSemaforo(f.a,f.ref):null; });
  return {R,filas,hayAA}; }
function salaTarjetaTendencia(per){ const T=salaTendencia(per); const fm=r=>fmt(r[0]).slice(0,5)+" al "+fmt(r[1]).slice(0,5);
  const flecha=f=>{ const r=f.ref; if(r===0&&f.a===0) return "="; if(r===0) return "↑ nuevo"; const p=Math.round((f.a-r)/r*100); return (p>0?"↑ +":p<0?"↓ ":"= ")+p+"%"; };
  const filas=T.filas.map(f=>el("div",{style:"display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;border-top:1px solid var(--line,#8884);padding-top:6px"},
    el("div",{style:"flex:1;min-width:150px"},el("b",{},f.n),el("div",{class:"small muted"},"ahora "+f.a+" · "+(T.hayAA?"mismo período del año pasado ":"período anterior ")+f.ref)),
    f.sf?el("span",{class:"chip "+f.sf.c},f.sf.t):el("span",{class:"chip"},flecha(f))));
  return el("div",{class:"card",style:"display:flex;flex-direction:column;gap:8px"},el("b",{},"📈 Comparación"),
    el("div",{class:"small muted"},"Período actual "+fm(T.R.act)+" contra "+(T.hayAA?"el mismo período del año anterior ("+fm(T.R.aa)+").":"el período anterior de igual duración ("+fm(T.R.ant)+"). Todavía no hay datos del año pasado.")),
    ...filas,el("div",{class:"small muted"},"Semáforo como el Boletín Epidemiológico Nacional: por encima (más de +40 %), en aumento (+20 a +40 %), dentro de lo esperado (±20 %), por debajo (menos de −20 %). Con menos de 30 casos se marca «poca cantidad»: con pocos números, las variaciones engañan.")); }
function salaFilasTend(per){ const T=salaTendencia(per); return T.filas.map(f=>({Sección:"Comparación",Indicador:f.n.replace("· ","")+" (ahora / "+(T.hayAA?"año anterior":"período anterior")+")",Valor:f.a+" / "+f.ref+(f.sf?" · "+f.sf.t:"")})); }

/* ---- Gráficos por semana epidemiológica (últimas 12 semanas) ---- */
function salaSeries(n){ n=n||12; const s0=semanaEpi(iso(hoy)); const sem=[]; let a=s0.anio,k=s0.se;
  for(let i=0;i<n;i++){ sem.unshift({anio:a,se:k,id:c2Id(a,k)}); k--; if(k<1){ a--; k=semanaEpi(iso(new Date(Date.UTC(a,11,28)))).se; } }
  const idx={}; sem.forEach((x,i)=>{ x.casos=0; x.dosis=0; idx[x.id]=i; });
  vigCasos().filter(c=>c.estado!=="descartado").forEach(c=>{ const i=idx[vigSE(c)]; if(i!=null) sem[i].casos++; });
  (S.pacientes||[]).filter(p=>p&&p.deleted!==true&&!p.ejemplo).forEach(p=>(p.historial||[]).forEach(h=>{ const q=semanaEpi(h.fecha); if(!q) return; const i=idx[c2Id(q.anio,q.se)]; if(i!=null) sem[i].dosis++; }));
  return sem; }
function salaBarras(sem,campo,titulo,color){ const max=Math.max(1,...sem.map(x=>x[campo])); const W=300,H=110,bw=W/sem.length;
  const ns="http://www.w3.org/2000/svg"; const mk=(t,a)=>{ const e=document.createElementNS(ns,t); Object.entries(a).forEach(([k,v])=>e.setAttribute(k,v)); return e; };
  const svg=mk("svg",{viewBox:"0 0 "+W+" "+(H+22),width:"100%",role:"img","aria-label":titulo+": "+sem.map(x=>"SE "+x.se+" "+x[campo]).join(", ")});
  sem.forEach((x,i)=>{ const h=Math.round((x[campo]/max)*(H-16)); const bx=i*bw+3; svg.append(mk("rect",{x:bx,y:H-h,width:bw-6,height:h,rx:2,fill:color}));
    const t1=mk("text",{x:bx+(bw-6)/2,y:H-h-3,"text-anchor":"middle","font-size":"9",fill:"currentColor"}); t1.textContent=x[campo]; svg.append(t1);
    const t2=mk("text",{x:bx+(bw-6)/2,y:H+12,"text-anchor":"middle","font-size":"9",fill:"currentColor"}); t2.textContent=x.se; svg.append(t2); });
  return el("div",{},el("div",{class:"small"},el("b",{},titulo)),svg); }
function salaTarjetaSemanas(){ const sem=salaSeries(12); const hay=sem.some(x=>x.casos||x.dosis);
  return el("div",{class:"card",style:"display:flex;flex-direction:column;gap:10px"},el("b",{},"📊 Por semana epidemiológica (últimas 12)"),
    hay?salaBarras(sem,"dosis","Dosis aplicadas por semana","var(--accent,#1D6FA5)"):null,hay?salaBarras(sem,"casos","Casos de vigilancia por semana","#b42318"):null,
    hay?null:el("div",{class:"small muted"},"Todavía no hay datos para graficar."),el("div",{class:"small muted"},"El número de abajo es la semana epidemiológica (SE).")); }

/* ---- Campaña antigripal (tablero) ---- */
function salaGripe(){ const y=String(hoy.getFullYear()); const porGrupo={}, porMes={}; let dosis=0; const quienes=new Set();
  const vivos=(S.pacientes||[]).filter(p=>p&&p.deleted!==true&&!p.ejemplo);
  vivos.forEach(p=>(p.historial||[]).forEach(h=>{ if(!h.fecha||h.fecha.slice(0,4)!==y) return; const r=CAL.find(x=>x.id===h.dosis); if(!r||r.familia!=="gripe") return; dosis++; quienes.add(p.id); const g=r.grupo||"Otros"; porGrupo[g]=(porGrupo[g]||0)+1; const m=h.fecha.slice(5,7); porMes[m]=(porMes[m]||0)+1; }));
  let faltan=0; vivos.forEach(p=>{ try{ const r=resumen(p); if([...r.atrasada,...r.pendiente].some(x=>x.vac==="Antigripal")) faltan++; }catch(e){} });
  return {anio:y,dosis,personas:quienes.size,faltan,porGrupo:Object.entries(porGrupo).sort((a,b)=>b[1]-a[1]),porMes}; }
function salaTarjetaGripe(){ const G=salaGripe(); const meses=["01","02","03","04","05","06","07","08","09","10","11","12"].map(m=>({se:["E","F","M","A","M","J","J","A","S","O","N","D"][+m-1],v:G.porMes[m]||0})); const hay=G.dosis>0;
  return el("div",{class:"card",style:"display:flex;flex-direction:column;gap:8px"},el("b",{},"🤧 Campaña antigripal "+G.anio),
    el("div",{style:"display:flex;gap:8px;flex-wrap:wrap"},el("div",{class:"card",style:"padding:10px;flex:1;min-width:120px"},el("div",{style:"font-size:26px;font-weight:800"},String(G.dosis)),el("div",{class:"small muted"},"dosis aplicadas")),el("div",{class:"card",style:"padding:10px;flex:1;min-width:120px"},el("div",{style:"font-size:26px;font-weight:800"},String(G.personas)),el("div",{class:"small muted"},"personas vacunadas")),el("div",{class:"card",style:"padding:10px;flex:1;min-width:120px"},el("div",{style:"font-size:26px;font-weight:800;color:"+(G.faltan?"#b42318":"inherit")},String(G.faltan)),el("div",{class:"small muted"},"del padrón aún sin vacunar"))),
    G.porGrupo.length?el("div",{class:"small"},"Por grupo: "+G.porGrupo.map(([k,v])=>k+" "+v).join(" · ")):el("div",{class:"small muted"},"Todavía no hay antigripales cargadas este año."),
    hay?salaBarras(meses.map(m=>({se:m.se,v:m.v})).map(x=>({se:x.se,v:x.v,dosis:x.v})),"dosis","Dosis por mes","var(--accent,#1D6FA5)"):null); }

/* ---- Alertas y comunicaciones epidemiológicas con fecha (las que recibís de Epidemiología) ---- */
function alertasEpi(){ S.alertasEpi=Array.isArray(S.alertasEpi)?S.alertasEpi:[]; return S.alertasEpi.filter(x=>x&&!x.deleted).sort((a,b)=>(b.fecha||"").localeCompare(a.fecha||"")); }
function abrirAlertasEpi(){ const L=alertasEpi(); const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"},
  el("p",{class:"small muted"},"Anotá acá las alertas y comunicaciones que recibís (por ejemplo «Sarampión 18/11», «IRA», «Dengue»). Quedan con su fecha para la Sala de situación y Gerónimo."),
  el("div",{class:"toolbar"},el("button",{class:"btn",onclick:()=>formAlertaEpi(null)},"➕ Nueva alerta")));
  if(!L.length) c.append(el("div",{class:"card"},el("p",{},"Todavía no cargaste alertas.")));
  else c.append(el("div",{class:"list"},L.map(a=>el("button",{class:"row",type:"button",onclick:()=>formAlertaEpi(a)},el("div",{class:"main"},el("div",{class:"name"},a.titulo),el("div",{class:"small muted"},fmt(a.fecha)+(a.fuente?" · "+a.fuente:"")+(a.nota?" · "+a.nota:"")))))));
  abrirOverlay("Alertas epidemiológicas",c); }
function formAlertaEpi(a){ const nuevo=!a; const d=a||{id:uid(),fecha:iso(hoy),titulo:"",fuente:"",nota:""};
  const f=el("form",{class:"form card"},el("label",{class:"full"},"Título",el("input",{id:"ae-t",required:true,value:d.titulo,placeholder:"Ej.: Alerta sarampión"})),el("label",{},"Fecha",el("input",{id:"ae-f",type:"date",value:d.fecha,required:true})),el("label",{},"Quién la mandó",el("input",{id:"ae-s",value:d.fuente,placeholder:"Ej.: Epidemiología de Salta"})),el("label",{class:"full"},"Nota",el("input",{id:"ae-n",value:d.nota})),
    el("div",{class:"full toolbar"},el("button",{class:"btn",type:"submit"},"Guardar"),nuevo?null:el("button",{class:"btn danger",type:"button",onclick:()=>{ pedirPinAdmin(()=>{ d.deleted=true; save(); abrirAlertasEpi(); },"Borrar alerta"); }},"Borrar")));
  f.addEventListener("submit",e=>{ e.preventDefault(); d.titulo=f.querySelector("#ae-t").value.trim(); d.fecha=f.querySelector("#ae-f").value; d.fuente=f.querySelector("#ae-s").value.trim(); d.nota=f.querySelector("#ae-n").value.trim(); if(nuevo){ S.alertasEpi=S.alertasEpi||[]; S.alertasEpi.push(d); } save(); abrirAlertasEpi(); });
  f.prepend(botonFotoCampos(f,"Foto, captura o PDF de la alerta: completo título, fecha y nota."));
  abrirOverlay(nuevo?"Nueva alerta":"Alerta",f); }
function salaTarjetaAlertas(){ const L=alertasEpi().slice(0,4); return el("div",{class:"card",style:"display:flex;flex-direction:column;gap:6px"},el("b",{},"🚨 Alertas y comunicaciones"),
  L.length?el("div",{class:"small"},L.map(a=>fmt(a.fecha)+" · "+a.titulo+(a.fuente?" ("+a.fuente+")":"")).join("  |  ")):el("div",{class:"small muted"},"Sin alertas cargadas."),
  el("button",{class:"btn ghost sm",type:"button",onclick:abrirAlertasEpi},"Ver y cargar alertas")); }

/* ---- Población ESTIMADA del área y tasas por 100.000 ----
   Fuente: planilla «Población estimada 2026» del Nodo Castañares. Es una ESTIMACIÓN, no un dato real: se puede corregir desde la Sala. */
const POB_GRUPOS=["< 1 año","1 año","2 a 4","5 a 9","10 a 14","15 a 19","20 a 49","50 a 64","65 y más"];
const POB_EST_2026={c41:{g:[389,372,1074,1890,1968,2092,8656,2508,1615],total:20564,mef:5758},c55:{g:[129,159,645,1429,1687,1498,8281,2265,1166],total:17259,mef:4833}};
function poblacionCentro(){ const id=centroActualId(); const a=(S.ajustes=S.ajustes||{}); const o=a.poblacion&&a.poblacion[id]; if(o&&o.total>0) return {...o,id,editada:true}; const d=POB_EST_2026[id]; return d?{...d,id,editada:false}:{g:[],total:0,mef:0,id,editada:false}; }
function tasa100k(casos,pob){ return pob>0?Math.round(casos/pob*100000*10)/10:null; }
function salaTasas(per){ const R=salaRangos(per); const A=salaConteos(R.act); const P=poblacionCentro(); const vivos=(S.pacientes||[]).filter(p=>p&&p.deleted!==true&&!p.ejemplo);
  const ids=Object.keys(A.pat); const nom=id=>((VIG_PAT.find(x=>x.id===id)||{}).n)||id; const quienes=new Set();
  vivos.forEach(p=>(p.historial||[]).forEach(h=>{ if(h.fecha&&h.fecha>=R.act[0]&&h.fecha<=R.act[1]) quienes.add(p.id); }));
  return {P,casos:A.casos,tasa:tasa100k(A.casos,P.total),porPat:ids.map(id=>({n:nom(id),casos:A.pat[id],tasa:tasa100k(A.pat[id],P.total)})).sort((a,b)=>b.casos-a.casos),
    dosisPor1000:P.total>0?Math.round(A.dosis/P.total*10000)/10:null,vacunadosPct:P.total>0?Math.round(quienes.size/P.total*1000)/10:null,padronPct:P.total>0?Math.round(vivos.length/P.total*1000)/10:null,vivos:vivos.length,dosis:A.dosis,vacunados:quienes.size}; }
function salaTarjetaTasas(per){ const T=salaTasas(per); const c=centroPorId(centroActualId());
  return el("div",{class:"card",style:"display:flex;flex-direction:column;gap:8px"},el("b",{},"👥 Población estimada y tasas"),
    el("div",{class:"small"},c.corto+": población estimada "+T.P.total.toLocaleString("es-AR")+" habitantes"+(T.P.editada?" (corregida por vos)":" (planilla 2026 del Nodo Castañares)")+". ",el("b",{},"Es una estimación, no un dato real.")),
    T.P.total>0?el("div",{class:"small"},"Tasa de casos en el período: "+(T.tasa!=null?T.tasa+" cada 100.000 habitantes":"—")+" ("+T.casos+" casos)."+(T.porPat.length?" Por enfermedad: "+T.porPat.slice(0,6).map(x=>x.n+" "+x.tasa).join(" · ")+".":"")):el("div",{class:"small muted"},"Cargá la población estimada para ver las tasas."),
    T.P.total>0?el("div",{class:"small"},"Dosis aplicadas: "+T.dosisPor1000+" cada 1.000 habitantes · personas vacunadas: "+T.vacunadosPct+"% de la población estimada · padrón cargado en la app: "+T.vivos+" personas ("+T.padronPct+"%)."):null,
    el("div",{class:"small muted"},"Con pocos casos la tasa salta mucho (un caso más cambia el número). Tomala como orientación."),
    el("button",{class:"btn ghost sm",type:"button",onclick:()=>editarPoblacion()},"Editar población estimada")); }
function editarPoblacion(){ const P=poblacionCentro(); const c=centroPorId(centroActualId());
  const inT=el("input",{type:"number",min:0,inputmode:"numeric",value:P.total||"",style:"width:100%"}); const ins=POB_GRUPOS.map((g,k)=>el("label",{class:"small"},g,el("input",{type:"number",min:0,inputmode:"numeric",value:P.g[k]||"",style:"width:100%"})));
  const f=el("div",{style:"display:flex;flex-direction:column;gap:12px"},el("p",{class:"small muted"},"Población ESTIMADA del área de "+c.corto+". Si tenés un dato mejor, escribilo acá. Si dejás vacío el total, se suman los grupos."),
    el("label",{},"Población total estimada",inT),el("div",{class:"form"},ins),
    el("div",{class:"toolbar"},el("button",{class:"btn",onclick:()=>{ const g=ins.map(l=>parseInt(l.querySelector("input").value,10)||0); const suma=g.reduce((a,b)=>a+b,0); const t=parseInt(inT.value,10)||suma; const a=(S.ajustes=S.ajustes||{}); a.poblacion=a.poblacion||{}; a.poblacion[centroActualId()]={g,total:t,mef:P.mef||0}; save(); toast("Población estimada guardada"); abrirSala(); }},"Guardar"),
      el("button",{class:"btn ghost",onclick:()=>{ const a=(S.ajustes=S.ajustes||{}); if(a.poblacion) delete a.poblacion[centroActualId()]; save(); toast("Volvió a la planilla 2026"); abrirSala(); }},"Volver a la planilla 2026"),el("button",{class:"btn ghost",onclick:()=>abrirSala()},"Cancelar")));
  abrirOverlay("Población estimada · "+c.corto,f); }

function salaFilasTasas(per){ const T=salaTasas(per); const f=[{Sección:"Población",Indicador:"Población estimada (no es un dato real)",Valor:T.P.total}]; if(T.tasa!=null){ f.push({Sección:"Población",Indicador:"Casos por 100.000 habitantes (período)",Valor:T.tasa}); T.porPat.forEach(x=>f.push({Sección:"Población",Indicador:"Tasa por 100.000: "+x.n,Valor:x.tasa})); f.push({Sección:"Población",Indicador:"Dosis cada 1.000 habitantes",Valor:T.dosisPor1000}); } return f; }
