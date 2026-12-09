/* ===================== CRUZAR ACUARIO Y SISA =====================
   Nelson pasa fotos, capturas, PDF o Excel de las dos plataformas (primero Acuario, después SISA).
   La app lee cada una con el mismo motor de «Cargar desde foto o archivo», cruza los datos de cada persona
   (DNI, nombre, nacimiento, dirección, teléfono, vacunas, lotes) y le avisa cuál está completo y cuál no.
   Después, un asistente tipo chat le va sugiriendo qué revisar, y al final pasa a la pantalla «Revisar lo leído» para guardar.
   Todo se lee y se guarda en este celular. */
const CRUCE={A:{files:[],pers:null},S:{files:[],pers:null}};
const CRUCE_NOM={A:"Acuario",S:"SISA"};
const CRUCE_CAMPOS=[["apellido","el apellido"],["nombre","el nombre"],["dni","el DNI"],["nac","la fecha de nacimiento"],["sexo","el sexo"],["domicilio","la dirección"],["telefono","el teléfono"]];
const CRUCE_OBLIG=["apellido","nombre","dni","nac","domicilio","telefono"]; // sexo no se exige: Acuario no lo trae
function cruceNorm(k,v){ v=String(v==null?"":v).trim(); if(!v) return "";
  if(k==="dni") return v.replace(/\D/g,"");
  if(k==="telefono") return v.replace(/\D/g,"").slice(-7);
  if(k==="nac"){ let f=""; try{ f=fechaDesde(v)||""; }catch(e){} return f||v; }
  if(k==="sexo") return v[0].toUpperCase();
  return norm(v).replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim(); }
function cruceIgual(k,a,b){ if(a===b) return true;
  if(k==="dni"||k==="telefono"||k==="nac"||k==="sexo") return false;
  const A=new Set(a.split(" ").filter(w=>w.length>1)), B=new Set(b.split(" ").filter(w=>w.length>1)); if(!A.size||!B.size) return false;
  let c=0; A.forEach(w=>{ if(B.has(w)) c++; }); return c/Math.max(A.size,B.size)>=0.75; }
function cruceMostrar(k,v){ if(!v) return ""; if(k==="nac"){ try{ const f=fechaDesde(v); if(f) return fmt(f); }catch(e){} } return String(v); }
function cruceClave(p){ const d=String(p.campos.dni||"").replace(/\D/g,""); if(d.length>=7) return "d"+d; const n=norm(((p.campos.apellido||"")+" "+(p.campos.nombre||"")).replace(/,/g," ")).split(" ").filter(Boolean).sort().join(" "); return n?"n"+n:""; }
function cruceNombreClave(p){ const n=norm(((p.campos.apellido||"")+" "+(p.campos.nombre||"")).replace(/,/g," ")).split(" ").filter(Boolean).sort().join(" "); return n; }
function crucePares(A,S){ const pares=[]; const usados=new Set();
  (A||[]).forEach(a=>{ const k=cruceClave(a); let s=S.find((x,i)=>!usados.has(i)&&k&&cruceClave(x)===k); if(!s){ const nk=cruceNombreClave(a); if(nk) s=S.find((x,i)=>!usados.has(i)&&cruceNombreClave(x)===nk); }
    if(s) usados.add(S.indexOf(s)); pares.push({a,s:s||null}); });
  (S||[]).forEach((s,i)=>{ if(!usados.has(i)) pares.push({a:null,s}); });
  return pares; }
// Qué le falta a cada plataforma (con los datos tal como se leyeron)
function cruceFaltan(p){ if(!p) return null; return CRUCE_OBLIG.filter(k=>!cruceNorm(k,p.campos[k])).map(k=>CRUCE_CAMPOS.find(c=>c[0]===k)[1].replace(/^(el|la) /,"")); }
function cruceVacKey(v){ return (v.vac||norm(v.raw||"")||"?")+"|"+(v.fecha||""); }
function cruceNomPersona(par){ const c=(par.a||par.s).campos; return [c.apellido,c.nombre].filter(Boolean).join(" ")||("DNI "+(c.dni||"sin dato")); }

async function cruceLeerArchivos(files,prog){ const listas=[]; const av=[];
  for(let i=0;i<files.length;i++){ const f=files[i]; prog("Archivo "+(i+1)+" de "+files.length+": "+f.name);
    try{ const r=await leerArchivoCarga(f,t=>prog("Archivo "+(i+1)+" de "+files.length+": "+t)); if(r.externo){ av.push(f.name+": es un Excel de otro tipo, usá «Cargar desde foto o archivo»."); continue; } (r.avisos||[]).forEach(a=>{ if(/cancelaste/i.test(a)) av.push(a); }); r.personas.forEach(p=>{ p.fuentes=p.fuentes&&p.fuentes.length?p.fuentes:[f.name]; }); listas.push(r.personas); }catch(e){ av.push("No pude leer "+f.name+"."); } }
  return {personas:unirPersonas(listas),avisos:av}; }

function abrirCruce(){
  const estado=el("div",{class:"small muted"}); const barra=el("progress",{max:1,value:0,hidden:true,style:"width:100%"});
  const resumen=el("div",{style:"display:flex;flex-direction:column;gap:10px"});
  const tarjeta=(k,tit,sub)=>{ const lista=el("div",{style:"display:flex;flex-direction:column;gap:6px"});
    const inp=el("input",{type:"file",hidden:true,multiple:true,onchange:e=>{ const fs=[...e.target.files]; e.target.value=""; if(!fs.length) return; CRUCE[k].files.push(...fs); CRUCE[k].pers=null; pintar(); resumen.replaceChildren(); }});
    const pintar=()=>{ lista.replaceChildren(...CRUCE[k].files.map((f,i)=>el("div",{style:"display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:10px;padding:6px 8px;background:var(--surface)"},el("span",{style:"flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"},f.name),el("button",{type:"button",class:"btn ghost sm","aria-label":"Quitar "+f.name,onclick:()=>{ CRUCE[k].files.splice(i,1); CRUCE[k].pers=null; pintar(); resumen.replaceChildren(); }},"✕")))); };
    pintar();
    return el("div",{class:"card"},el("h3",{},tit),el("p",{class:"small"},sub),
      el("div",{style:"display:flex;flex-direction:column;gap:8px"},
        el("button",{type:"button",class:"btn ghost big",onclick:()=>abrirCamaraGuia(f=>{ CRUCE[k].files.push(f); CRUCE[k].pers=null; pintar(); toast("Foto agregada"); },m=>toast(m))},"📷 Sacar foto con guía"),
        el("button",{type:"button",class:"btn ghost big",onclick:()=>inp.click()},"📎 Agregar capturas, PDF o Excel"),lista,inp)); };
  const btnCruzar=el("button",{type:"button",class:"btn big",onclick:async()=>{
    if(!CRUCE.A.files.length&&!CRUCE.S.files.length){ toast("Agregá al menos un archivo de Acuario o de SISA"); return; }
    btnCruzar.disabled=true; barra.hidden=false; window._ocrProg=p=>{ barra.value=p; }; const av=[];
    try{ for(const k of ["A","S"]){ if(!CRUCE[k].files.length){ CRUCE[k].pers=[]; continue; } if(CRUCE[k].pers) continue; estado.textContent="Leyendo "+CRUCE_NOM[k]+"…"; const r=await cruceLeerArchivos(CRUCE[k].files,t=>{ estado.textContent=CRUCE_NOM[k]+" · "+t; }); CRUCE[k].pers=r.personas; av.push(...r.avisos); }
    }catch(e){ av.push("Se cortó la lectura. Probá de nuevo."); }
    barra.hidden=true; window._ocrProg=null; estado.textContent=""; btnCruzar.disabled=false; pintarResumen(av); }},"🔀 Leer y cruzar");
  function pintarResumen(av){ const pares=crucePares(CRUCE.A.pers||[],CRUCE.S.pers||[]); resumen.replaceChildren();
    if(!pares.length){ resumen.append(el("div",{class:"note",style:"background:var(--warn-soft);color:var(--warn)"},"No encontré personas en lo que pasaste. Probá con capturas más derechas o con un Excel."),...(av||[]).map(t=>el("div",{class:"small muted"},t))); return; }
    const ambas=pares.filter(p=>p.a&&p.s).length;
    resumen.append(el("div",{class:"card"},el("b",{},pares.length+(pares.length===1?" persona":" personas")),el("div",{class:"small"},ambas+" en las dos plataformas · "+pares.filter(p=>p.a&&!p.s).length+" solo en Acuario · "+pares.filter(p=>!p.a&&p.s).length+" solo en SISA")),...(av||[]).map(t=>el("div",{class:"note",style:"background:var(--warn-soft);color:var(--warn)"},t)));
    pares.forEach(par=>{ const fa=cruceFaltan(par.a), fs=cruceFaltan(par.s); const chip=(nom,f,existe)=>!existe?el("div",{class:"small",style:"color:var(--warn)"},"⚠ "+nom+": no la encontré"):(f.length?el("div",{class:"small",style:"color:var(--warn)"},"⚠ "+nom+": falta "+f.join(", ")):el("div",{class:"small",style:"color:var(--ok)"},"✔ "+nom+": completo"));
      resumen.append(el("div",{class:"card"},el("b",{},cruceNomPersona(par)),el("div",{class:"small muted"},"DNI "+((par.a||par.s).campos.dni||"sin dato")),chip("Acuario",fa,!!par.a),chip("SISA",fs,!!par.s),el("button",{type:"button",class:"btn big",style:"margin-top:8px",onclick:()=>chatCruce(par,()=>abrirCruce())},"💬 Revisar con el asistente"))); }); }
  abrirOverlay("Cruzar Acuario y SISA",el("div",{style:"display:flex;flex-direction:column;gap:12px"},
    el("div",{class:"card"},el("h3",{},"🔀 Cruzar Acuario y SISA"),el("p",{},"Pasá primero lo de Acuario y después lo de SISA (fotos, capturas, PDF o Excel). La app lee las dos, las compara persona por persona y te avisa qué está completo y qué falta. Después un asistente te va preguntando lo dudoso."),el("p",{class:"small"},el("b",{},"Todo se lee en este celular.")," Para las vacunas desplegá todas las categorías antes de sacar la captura.")),
    tarjeta("A","1. Acuario","Captura de «Vacunas» con los datos de la persona, o Excel de Acuario."),
    tarjeta("S","2. SISA","Captura o Excel de SISA de las mismas personas."),
    btnCruzar,estado,barra,resumen));
  if(CRUCE.A.pers||CRUCE.S.pers) pintarResumen([]); }

/* ---------- Asistente tipo chat para UNA persona ---------- */
function crucePreguntas(par,res){ const a=par.a,s=par.s,Q=[]; const ambas=!!(a&&s);
  const val=(p,k)=>p?String(p.campos[k]||"").trim():"";
  const duda=(p,k)=>!!(p&&p.dudas&&p.dudas.has(k)&&val(p,k));
  for(const [k,tx] of CRUCE_CAMPOS){ const va=val(a,k), vs=val(s,k), na=cruceNorm(k,va), ns=cruceNorm(k,vs);
    if(!na&&!ns){ if(k==="sexo"){ res.campos[k]=""; continue; } res.campos[k]=""; Q.push({k,tipo:"escribir",txt:"No encuentro "+tx+" en "+(ambas?"ninguna de las dos plataformas":CRUCE_NOM[a?"A":"S"])+". ¿Lo escribís? Si no lo tenés, dejalo en blanco.",ph:tx}); continue; }
    if(na&&ns&&cruceIgual(k,na,ns)){ res.campos[k]=va; if(duda(a,k)&&duda(s,k)) Q.push({k,tipo:"confirmar",val:va,txt:"En las dos plataformas "+tx+" se leyó con dudas y coincide: «"+cruceMostrar(k,va)+"». ¿Está bien?"}); continue; }
    if(na&&ns){ res.campos[k]=va; Q.push({k,tipo:"elegir",va,vs,txt:"No coincide "+tx+".\nAcuario: «"+cruceMostrar(k,va)+"»\nSISA: «"+cruceMostrar(k,vs)+"»\n¿Cuál es el correcto?"}); continue; }
    const src=na?"A":"S", v=na?va:vs, dd=duda(na?a:s,k), otro=src==="A"?"S":"A";
    res.campos[k]=v;
    if(ambas) Q.push({k,tipo:"unico",val:v,src,txt:"Falta "+tx+" en "+CRUCE_NOM[otro]+". En "+CRUCE_NOM[src]+" dice «"+cruceMostrar(k,v)+"»"+(dd?" (no se leyó del todo seguro)":"")+". ¿Está bien y lo uso?"});
    else if(dd) Q.push({k,tipo:"confirmar",val:v,txt:"En "+CRUCE_NOM[src]+" "+tx+" no se nota bien: «"+cruceMostrar(k,v)+"». ¿Está bien?"}); }
  // Vacunas
  const mapa=p=>{ const m=new Map(); ((p&&p.vacunas)||[]).forEach(v=>{ const kk=cruceVacKey(v); if(!m.has(kk)) m.set(kk,v); }); return m; };
  const mA=mapa(a), mS=mapa(s), claves=[...new Set([...mA.keys(),...mS.keys()])].sort((x,y)=>String(x.split("|")[1]).localeCompare(String(y.split("|")[1])));
  res.vacunas=[];
  claves.forEach(kk=>{ const va=mA.get(kk), vs=mS.get(kk), nom=(va||vs).vac||(va||vs).raw||"vacuna sin nombre", f=(va||vs).fecha?fmt((va||vs).fecha):"sin fecha";
    if(va&&vs){ const x=Object.assign({},va); if(!x.lote&&vs.lote) x.lote=vs.lote; if(!x.dosis&&vs.dosis) x.dosis=vs.dosis; x.duda=[]; res.vacunas.push(x);
      const la=String(va.lote||"").toUpperCase().replace(/[^A-Z0-9]/g,""), ls=String(vs.lote||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
      if(la&&ls&&la!==ls) Q.push({k:"lote",x,tipo:"lote",va:va.lote,vs:vs.lote,txt:nom+" del "+f+": el lote no coincide.\nAcuario: «"+va.lote+"»\nSISA: «"+vs.lote+"»\n¿Cuál es el correcto?"});
      else if(!x.lote) Q.push({k:"lote",x,tipo:"loteFalta",txt:nom+" del "+f+": no hay lote en ninguna de las dos. ¿Lo escribís?"});
      if(va.dosis&&vs.dosis&&norm(va.dosis)!==norm(vs.dosis)) Q.push({k:"dosis",x,tipo:"dosis",va:va.dosis,vs:vs.dosis,txt:nom+" del "+f+": la dosis no coincide.\nAcuario: «"+va.dosis+"»\nSISA: «"+vs.dosis+"»\n¿Cuál es?"}); return; }
    const src=va?"A":"S", v=va||vs, x=Object.assign({},v); x.duda=(x.duda||[]).filter(d=>!/no leí el lote|revis[aá] el lote/.test(d));
    if(ambas){ Q.push({k:"vac",x,tipo:"vacSola",src,txt:nom+" del "+f+(v.dosis?" ("+v.dosis+")":"")+(v.lote?", lote "+v.lote:"")+" está en "+CRUCE_NOM[src]+" pero no en "+CRUCE_NOM[src==="A"?"S":"A"]+". ¿La sumo al paciente?"}); }
    else { res.vacunas.push(x); if(!x.lote) Q.push({k:"lote",x,tipo:"loteFalta",txt:nom+" del "+f+": no se leyó el lote. ¿Lo escribís?"}); } });
  return Q; }

function chatCruce(par,volver){
  const res={campos:{},vacunas:[]}; const Q=crucePreguntas(par,res); const chat=el("div",{style:"display:flex;flex-direction:column;gap:10px"}); let i=0;
  const burbuja=(t,mio)=>el("div",{style:"max-width:92%;padding:10px 12px;border-radius:14px;white-space:pre-wrap;line-height:1.35;"+(mio?"align-self:flex-end;background:var(--accent);color:#fff;":"align-self:flex-start;background:var(--surface);border:1px solid var(--line);")},t);
  const decir=t=>{ chat.append(burbuja(t,false)); }; const yo=t=>{ chat.append(burbuja(t,true)); };
  const btn=(t,fn,gh)=>el("button",{type:"button",class:"btn "+(gh?"ghost ":"")+"big",style:"min-height:48px",onclick:fn},t);
  const opciones=(q,defs)=>{ const caja=el("div",{style:"display:flex;flex-direction:column;gap:8px;align-self:stretch"}); defs.forEach(([t,fn,gh])=>caja.append(btn(t,()=>{ caja.remove(); yo(t); fn(); sig(); },gh))); chat.append(caja); caja.scrollIntoView({block:"nearest"}); };
  const escribir=(ph,alOk,ini)=>{ const inp=el("input",{type:"text",placeholder:ph,value:ini||"",style:"flex:1;min-height:48px"}); const caja=el("div",{style:"display:flex;gap:8px;align-self:stretch"},inp,btn("OK",()=>{ const v=inp.value.trim(); caja.remove(); yo(v||"(en blanco)"); alOk(v); sig(); })); chat.append(caja); try{ agregarMicrofonos(caja); }catch(e){} inp.focus(); };
  function sig(){ if(i>=Q.length){ fin(); return; } const q=Q[i++]; decir(q.txt); const k=q.k;
    if(q.tipo==="escribir") escribir(q.ph,v=>{ res.campos[k]=v; });
    else if(q.tipo==="confirmar") opciones(q,[["Sí, está bien",()=>{}],["Corregir",()=>{ i--; Q[i]={k,tipo:"escribir",ph:"el valor correcto",txt:"Escribí el valor correcto:"}; Q[i].ini=q.val; }, true]]);
    else if(q.tipo==="elegir") opciones(q,[["Acuario: "+cruceMostrar(k,q.va),()=>{ res.campos[k]=q.va; }],["SISA: "+cruceMostrar(k,q.vs),()=>{ res.campos[k]=q.vs; }],["Escribir otro",()=>{ i--; Q[i]={k,tipo:"escribir",ph:"el valor correcto",txt:"Escribí el valor correcto:"}; },true]]);
    else if(q.tipo==="unico") opciones(q,[["Sí, usarlo",()=>{ res.campos[k]=q.val; }],["Escribir otro",()=>{ i--; Q[i]={k,tipo:"escribir",ph:"el valor correcto",txt:"Escribí el valor correcto:"}; },true],["Dejar en blanco",()=>{ res.campos[k]=""; },true]]);
    else if(q.tipo==="lote") opciones(q,[["Acuario: "+q.va,()=>{ q.x.lote=q.va; }],["SISA: "+q.vs,()=>{ q.x.lote=q.vs; }],["Escribir otro",()=>{ i--; Q[i]={k:"lote",x:q.x,tipo:"escribirLote",txt:"Escribí el lote correcto:"}; },true]]);
    else if(q.tipo==="loteFalta") opciones(q,[["Escribir el lote",()=>{ i--; Q[i]={k:"lote",x:q.x,tipo:"escribirLote",txt:"Escribí el lote:"}; }],["Dejar sin lote",()=>{ q.x.lote=""; },true]]);
    else if(q.tipo==="escribirLote") escribir("lote",v=>{ q.x.lote=v.toUpperCase(); });
    else if(q.tipo==="dosis") opciones(q,[["Acuario: "+q.va,()=>{ q.x.dosis=q.va; }],["SISA: "+q.vs,()=>{ q.x.dosis=q.vs; }]]);
    else if(q.tipo==="vacSola") opciones(q,[["Sí, sumarla",()=>{ res.vacunas.push(q.x); if(!q.x.lote){ Q.splice(i,0,{k:"lote",x:q.x,tipo:"loteFalta",txt:"¿Tenés el lote de esa vacuna?"}); } }],["No, dejarla afuera",()=>{},true]]);
    chat.scrollIntoView({block:"end"}); }
  // «Escribir otro» agrega una pregunta nueva en la misma posición: se ajusta con un pequeño truco
  const sigOrig=sig;
  function fin(){ const nV=res.vacunas.length; const falt=CRUCE_OBLIG.filter(k=>!cruceNorm(k,res.campos[k])).map(k=>CRUCE_CAMPOS.find(c=>c[0]===k)[1].replace(/^(el|la) /,""));
    decir("Listo. Quedaron "+nV+(nV===1?" vacuna":" vacunas")+" y "+(falt.length?"todavía falta: "+falt.join(", ")+".":"todos los datos están completos.")+"\nAhora pasamos a la pantalla de revisión para guardar en la ficha. Ahí podés ajustar lo que quieras.");
    chat.append(btn("✓ Revisar y guardar",()=>{ const U={campos:Object.assign({},res.campos),dudas:new Set(),vacunas:res.vacunas.map(v=>Object.assign({},v,{duda:(v.duda||[]).filter(d=>!/no leí el lote/.test(d))})),sueltas:[],fuentes:[...new Set([...(par.a?par.a.fuentes||[]:[]),...(par.s?par.s.fuentes||[]:[])])],codigo:false,deCodigo:[],texto:""}; pantallaRevision([U],["Datos cruzados entre Acuario y SISA. Revisá y guardá."],[],{}); }),btn("← Volver al cruce",()=>volver(),true)); chat.scrollIntoView({block:"end"}); }
  const encab=el("div",{class:"card"},el("b",{},cruceNomPersona(par)),el("div",{class:"small muted"},par.a&&par.s?"Está en Acuario y en SISA.":"Solo la encontré en "+(par.a?"Acuario":"SISA")+"."));
  abrirOverlay("Revisar con el asistente",el("div",{style:"display:flex;flex-direction:column;gap:12px"},encab,chat));
  decir(Q.length?"Cruzé los datos de "+cruceNomPersona(par)+" y tengo "+Q.length+(Q.length===1?" cosa":" cosas")+" para confirmar con vos. Vamos de a una.":"Los datos coinciden y no veo nada dudoso.");
  sig(); }
