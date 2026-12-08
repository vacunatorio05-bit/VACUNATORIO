/* ===================== PLANILLA SEMANAL C2 (notificación colectiva, Ley 15.465) =====================
   Una planilla por semana epidemiológica con los casos del Centro por diagnóstico y grupo de edad. Solo números, sin nombres.
   La planilla se manda dentro de los 3 primeros días siguientes a la semana. Datos: S.c2 = [{id:"2026-49",anio,se,filas:{n:{g:[..],t}},negativa,enviada}]. */
const C2_FILAS=[["Accidentes sin especificar","E.70"],["Accidentes de tránsito vial","E.70.1"],["Accidentes por ahogamiento","E.70.2"],["Accidentes por electricidad","E.70.3"],["Accidentes por armas de fuego","E.70.4"],["Accidentes por quemaduras","E.70.5"],["Accidentes por aplastamiento","E.70.6"],["Accidentes por elemento punzante","E.70.7"],["Accidentes domésticos","E.70.8"],
 ["Bronquiolitis < 2 años","C.45.1"],["Diarreas","C.36"],["ETI (enfermedad tipo influenza)","C.39"],["Hipertensión arterial","E.80.1"],["IAM 1ª vez","E.80.2"],
 ["Intoxicación por pesticidas clorados","E.90.1"],["Intoxicación por pesticidas fosforados","E.90.2"],["Intoxicación por monóxido de carbono","E.90.3"],["Intoxicación medicamentosa","E.90.4"],["Intoxicación por hidrocarburos","E.90.5"],["Intoxicación por raticidas","E.90.6"],["Intoxicación por hierbas","E.90.7"],["Intoxicación por cáusticos","E.90.8"],["Intoxicación por otros tóxicos","E.90.9"],
 ["IRA (infección respiratoria aguda)","C.62.1"],["Neumonía","C.62.2"],["IRAG internado","C.62.3"],["Mononucleosis infecciosa","C.59"],["Mordedura (por animal no rabioso)","C.50.2"],
 ["Parasitosis: uncinariasis","C.44.1"],["Parasitosis: ascariasis","C.44.2"],["Parasitosis: oxiuriasis","C.44.3"],["Parasitosis: protozoarios (giardia, ameba)","C.44.4"],["Parasitosis: estrongiloidiasis","C.44.5"],["Parasitosis intestinales: otras","C.44.6"],
 ["Polirradiculoneuritis > 15 años","C.48"],["Secreción genital en mujeres","C.56"],["Secreción genital purulenta en varones","C.56"],["Secreción genital sin especificar en varones","C.60"],
 ["Sífilis temprana en mujeres","B.19.1"],["Sífilis temprana en varones","B.19.1"],["Sífilis sin especificar en varones","B.19"],["Sífilis sin especificar en mujeres","B.19"],
 ["Varicela","C.55"],["Parotiditis","C.47"],["Toxoinfecciones alimentarias (con ficha ETA)","C.40"],["Rabia animal","C.50.1"]];
const C2_GRUPOS=["≤6 m","6-11 m","12-23 m","2-4","5-9","10-14","15-19","20-24","25-34","35-44","45-64","65-74","≥75","s/esp"];
const C2_DESDE_VIG={10:["diarrea"],42:["varicela"],44:["salmonelosis"]};
function c2Ini(y){ const e=new Date(Date.UTC(y,0,4)); return new Date(e.getTime()-e.getUTCDay()*86400000); }
function c2Rango(anio,se){ const d=new Date(c2Ini(anio).getTime()+(se-1)*604800000); return [d.toISOString().slice(0,10),new Date(d.getTime()+6*86400000).toISOString().slice(0,10)]; }
function c2Id(anio,se){ return anio+"-"+String(se).padStart(2,"0"); }
function c2Semana(id){ S.c2=Array.isArray(S.c2)?S.c2:[]; return S.c2.find(x=>x.id===id); }
function c2Total(r){ if(!r) return 0; const s=(r.g||[]).reduce((t,v)=>t+(+v||0),0); return s||(+r.t||0); }
function c2SemanaAnterior(){ const s=semanaEpi(iso(hoy)); let a=s.anio,n=s.se-1; if(n<1){ a--; const f=semanaEpi(iso(new Date(Date.UTC(a,11,28)))); n=f.se; } return {anio:a,se:n,id:c2Id(a,n)}; }
// Vence el martes siguiente (3 primeros días después del sábado). Devuelve null si no hay nada pendiente.
function c2Pendiente(){ try{ const sa=c2SemanaAnterior(); const r=c2Semana(sa.id); if(r&&r.enviada) return null; const [,fin]=c2Rango(sa.anio,sa.se); const lim=new Date(new Date(fin+"T00:00:00Z").getTime()+3*86400000).toISOString().slice(0,10);
    return {id:sa.id,se:sa.se,anio:sa.anio,vence:lim,atrasada:iso(hoy)>lim}; }catch(e){ return null; } }
function c2PDFfilas(id){ const r=c2Semana(id)||{filas:{}}; return C2_FILAS.map(([n,c],i)=>{ const f=r.filas&&r.filas[i]; const o={Diagnóstico:n,Código:c}; C2_GRUPOS.forEach((g,k)=>{ o[g]=f&&f.g&&f.g[k]?f.g[k]:""; }); o.Total=f?(c2Total(f)||""):""; return o; }); }
function c2Excel(id){ const [anio,se]=id.split("-").map(Number); const c=centroPorId(centroActualId()); const base=[{Diagnóstico:"NOTIFICACIÓN MÉDICA OBLIGATORIA (Ley 15.465) · Planilla C2",Código:"",Total:""},{Diagnóstico:"Establecimiento: "+c.nombre+(c.lugar?" "+c.lugar:""),Código:"",Total:""},{Diagnóstico:"Semana epidemiológica "+se+" · año "+anio+" ("+fmt(c2Rango(anio,se)[0])+" al "+fmt(c2Rango(anio,se)[1])+")",Código:"",Total:""}];
  exportarFilas([...base,...c2PDFfilas(id)],"C2_SE"+String(se).padStart(2,"0")+"_"+anio); }
function abrirC2(idSel){ S.c2=Array.isArray(S.c2)?S.c2:[]; const sa=c2SemanaAnterior(); const actual=semanaEpi(iso(hoy)); let id=idSel||sa.id;
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"}); const opciones=[]; for(let k=0;k<10;k++){ let a=actual.anio,n=actual.se-k; while(n<1){ a--; n+=semanaEpi(iso(new Date(Date.UTC(a,11,28)))).se; } opciones.push(c2Id(a,n)); }
  const sel=el("select",{"aria-label":"Semana epidemiológica",onchange:e=>abrirC2(e.target.value)},opciones.map(o=>{ const [a,n]=o.split("-").map(Number); const [i,f]=c2Rango(a,n); return el("option",{value:o,selected:o===id},"SE "+n+"/"+a+" · "+fmt(i).slice(0,5)+" al "+fmt(f).slice(0,5)+(o===sa.id?" (la que hay que mandar)":o===c2Id(actual.anio,actual.se)?" (en curso)":"")); }));
  const [anio,se]=id.split("-").map(Number); const r=c2Semana(id); const [,fin]=c2Rango(anio,se); const lim=new Date(new Date(fin+"T00:00:00Z").getTime()+3*86400000).toISOString().slice(0,10);
  const estado=r&&r.enviada?["ok","Enviada el "+fmt(r.enviada)]:iso(hoy)>lim?["bad","Atrasada: debía mandarse hasta el "+fmt(lim)]:["warn","Pendiente: se manda hasta el "+fmt(lim)];
  c.append(el("p",{class:"small muted"},"Planilla semanal de notificación colectiva (casos por diagnóstico y grupo de edad). Solo números. Se manda dentro de los 3 primeros días después de la semana. Cargarla acá no reemplaza el envío oficial."),
    el("label",{class:"small muted",style:"display:flex;flex-direction:column;gap:4px"},"Semana",sel),el("div",{class:"chips"},el("span",{class:"chip "+estado[0]},estado[1])));
  const total=C2_FILAS.reduce((t,_,i)=>t+c2Total(r&&r.filas&&r.filas[i]),0);
  c.append(el("div",{class:"card small"},"Total de casos cargados esta semana: ",el("b",{},String(total)),r&&r.negativa?" · semana marcada SIN CASOS (negativa)":""));
  c.append(el("div",{class:"toolbar"},el("button",{class:"btn ghost sm",onclick:()=>{ const x=c2Semana(id)||(S.c2.push({id,anio,se,filas:{}}),c2Semana(id)); x.negativa=!x.negativa; save(); abrirC2(id); }},r&&r.negativa?"Quitar «sin casos»":"Semana sin casos (negativa)"),
    el("button",{class:"btn ghost sm",onclick:()=>{ let n=0; const x=c2Semana(id)||(S.c2.push({id,anio,se,filas:{}}),c2Semana(id)); const [i0,f0]=c2Rango(anio,se); Object.entries(C2_DESDE_VIG).forEach(([i,pats])=>{ const k=vigCasos().filter(v=>pats.includes(v.patologia)&&v.estado!=="descartado"&&vigSE(v)===id).length; if(k&&!c2Total(x.filas[i])){ x.filas[i]={g:[],t:k}; n++; } }); save(); toast(n?"Traje "+n+" diagnósticos desde Vigilancia":"No hay casos de Vigilancia para traer"); abrirC2(id); }},"Traer de Vigilancia"),
    el("button",{class:"btn ghost sm",onclick:()=>c2Excel(id)},"Bajar Excel"),
    el("button",{class:r&&r.enviada?"btn ghost sm":"btn sm",onclick:()=>{ const x=c2Semana(id)||(S.c2.push({id,anio,se,filas:{}}),c2Semana(id)); x.enviada=x.enviada?"":iso(hoy); save(); abrirC2(id); }},r&&r.enviada?"Quitar «enviada»":"Marcar como enviada")));
  const lista=el("div",{class:"list"}); C2_FILAS.forEach(([n,cod],i)=>{ const f=r&&r.filas&&r.filas[i]; const t=c2Total(f); lista.append(el("button",{class:"row",type:"button",onclick:()=>c2Fila(id,i)},el("div",{class:"main"},el("div",{class:"name"},n),el("div",{class:"small muted"},cod)),el("span",{class:"badge "+(t?"warn":"ok")},t))); });
  c.append(lista); abrirOverlay("Planilla C2 · SE "+se+"/"+anio,c); }
function c2Fila(id,i){ const [anio,se]=id.split("-").map(Number); const r=c2Semana(id)||(S.c2.push({id,anio,se,filas:{}}),c2Semana(id)); const f=r.filas[i]||{g:[],t:0};
  const inT=el("input",{type:"number",min:0,inputmode:"numeric",value:c2Total(f)||"",style:"width:100%"}); const ins=C2_GRUPOS.map((g,k)=>el("label",{class:"small"},g,el("input",{type:"number",min:0,inputmode:"numeric",value:f.g&&f.g[k]||"",style:"width:100%"})));
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"},el("p",{class:"small muted"},C2_FILAS[i][0]+" · "+C2_FILAS[i][1]+" · SE "+se+"/"+anio),
    el("label",{},"Total de casos",inT),el("p",{class:"small muted"},"Si querés, cargá también por grupo de edad: el total se calcula solo."),el("div",{class:"form"},ins),
    el("div",{class:"toolbar"},el("button",{class:"btn",onclick:()=>{ const g=ins.map(l=>parseInt(l.querySelector("input").value,10)||0); const t=parseInt(inT.value,10)||0; const suma=g.reduce((a,b)=>a+b,0); if(suma||t){ r.filas[i]={g:suma?g:[],t:suma?suma:t}; r.negativa=false; } else delete r.filas[i]; save(); abrirC2(id); }},"Guardar"),el("button",{class:"btn ghost",onclick:()=>abrirC2(id)},"Cancelar")));
  abrirOverlay(C2_FILAS[i][0],c); }
