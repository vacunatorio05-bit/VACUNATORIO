/* ===================== PANTALLA DE PADRONES (A3): grupos por etiqueta, con quién tiene vacunas faltantes ===================== */
/* ===================== VIGILANCIA EPIDEMIOLÓGICA =====================
   Registro LOCAL de casos (cifrado en el celular). NO reemplaza la notificación al SNVS 2.0: el caso solo está notificado cuando se cargó allá.
   Definiciones tomadas de las guías y circulares del Ministerio (ver ficha_vigilancia.md); lo marcado «provisorio» no está confirmado con el texto oficial. */
const VIG_ESTADOS=[["sospechoso","Sospechoso"],["probable","Probable"],["confirmado","Confirmado"],["descartado","Descartado"]];
const VIG_PAT=[
 {id:"dengue",n:"Dengue",plazo:"Notificación inmediata y nominal (24 h) por SNVS 2.0. Todo sospechoso se notifica.",def:"Vive o viajó en los últimos 14 días a zona con transmisión, fiebre aguda y 2 o más de: náuseas/vómitos, exantema, cefalea o dolor retroocular, mialgia/artralgia, petequias o prueba del lazo, leucopenia.",extra:[["sitio","Sitio de adquisición",["Autóctono","Importado","En investigación"]],["gravedad","Gravedad",["Sin signos de alarma","Con signos de alarma","Grave"]],["viaje","Viajes en los últimos 14 días (lugar)"],["vacDengue","Vacuna contra dengue o fiebre amarilla y fecha"]]},
 {id:"coqueluche",n:"Coqueluche",plazo:"Notificación inmediata ante la sospecha, nominal.",def:"Menor de 6 meses con infección respiratoria aguda y apnea, cianosis, estridor o vómitos post-tos o tos paroxística; de 6 meses a 11 años con tos de 14 o más días más tos paroxística, estridor o vómitos post-tos; mayor de 11 con tos persistente de 14 o más días sin otra causa.",extra:[["dosis","Dosis de pentavalente / DTP / dTpa y fechas"],["dtpaMadre","dTpa de la madre en el embarazo (desde semana 20)",["Sí","No","No sabe"]],["contactos","Contactos estrechos (cantidad y si hay de alto riesgo)"],["profilaxis","Quimioprofilaxis a contactos",["Sí","No","En curso"]],["tratamiento","Tratamiento con macrólido",["Sí","No"]]]},
 {id:"tbc",n:"Tuberculosis",plazo:"Se completa la «Ficha de notificación y tratamiento» y la ficha de contactos, y se avisa al referente de TB del área operativa para enviarlas al Programa Provincial (Tel 4953598, tbsalta2024@gmail.com). También es evento individual en el SNVS 2.0. El plazo en días no figura en los papeles del Programa. Meningitis tuberculosa en menores de 5: inmediata.",def:"Sospecha. Adolescentes y adultos: tos y expectoración de más de 15 días, con o sin hemoptisis; puede haber fiebre, pérdida de peso y de apetito, sudoración nocturna. Niños: tos, fiebre, falta de apetito, pérdida o falta de aumento de peso, cansancio, por más de 2 semanas sin mejoría con los tratamientos habituales; o contacto de un caso de TB. Fuente: tríptico del Programa Provincial de TB, Salta.",extra:[
  ["fdiag","Fecha de diagnóstico"],["instDiag","Institución de diagnóstico"],["instTrat","Institución de tratamiento"],["ao","Área operativa (A.O.)"],["zona","Zona sanitaria"],["hc","N° de historia clínica"],["originaria","Población originaria",["Sí","No"]],["educ","Nivel educativo"],["otroDom","Otro domicilio (laboral, familiar, educativo)"],
  ["motivo","Motivo de consulta",["Sintomático respiratorio","Contacto","Examen de salud","Traslado","Contacto TB MDR","Otros"]],
  ["bk","BK (baciloscopía): fecha y resultado"],["cultivo","Cultivo: fecha y resultado"],["psd","PSD (prueba de sensibilidad): fecha y resultado"],["xpert","Gene-Xpert: fecha y resultado"],["ppd","PPD (mm) y fecha"],["otrosEx","Otros exámenes"],
  ["forma","Localización",["Pulmonar","Extrapulmonar"]],["extraEsp","Extrapulmonar: especificar"],["rx","Informe de radiología",["USC","UCC","BSC","BCC","Otro"]],
  ["ingreso","Tipo de paciente",["Nuevo","Traslado","Fracaso","Recaída","Pérdida de seguimiento","Otros"]],
  ["riesgos","Factores de riesgo",["Alcoholismo","Hepatopatía","Insuficiencia renal","Trabajador de salud","Desnutrición","Diabetes","Persona privada de libertad","Embarazo / puerperio","Otros"],true],["glucemia","Valor de glucemia"],
  ["bcg","Antecedentes de BCG",["Sí","No"]],["peso","Peso (kg)"],["talla","Talla (m)"],["contMen","Contactos menores (cantidad)"],["contMay","Contactos mayores (cantidad)"],
  ["vih","Examen de VIH",["Positivo","Negativo","Rechazado"]],["arv","Tratamiento ARV",["Sí","No"]],
  ["modalidad","Modalidad de tratamiento",["Supervisado","Autoadministrado","Mixto"]],["esquema","Esquema",["TAD (pediátrico)","DAD (pediátrico)","CA cuádruple asociación (adultos)","DA doble asociación (adultos)","Otro"]],["fase1","Fecha de inicio 1ª fase"],["fase2","Fecha de inicio 2ª fase"],
  ["egreso","Evaluación de tratamiento",["Curado","Tratamiento completo","Fracaso","Fallecido","Pérdida de seguimiento","Traslado"]],["fegreso","Fecha de egreso"],["lugarTraslado","Lugar de traslado"]]},
 {id:"sarampion",n:"Sarampión / rubéola (EFE)",plazo:"Notificación inmediata y nominal (SNVS 2.0, grupo Enfermedad Febril Exantemática) ante la sola sospecha, sin esperar laboratorio.",def:"Persona de cualquier edad con fiebre (axilar mayor de 38 °C) y exantema, sin importar el antecedente de vacuna, o sospecha del profesional. Fuente: alerta del 6/12/2025, verificar si hay norma posterior.",extra:[["exantema","Fecha de inicio del exantema"],["triple","Dosis de triple viral y fechas"],["viajes","Viajes y lugares de exposición (7 a 21 días antes del exantema)"],["contactos","Contactos (nombre y celular del responsable)"],["aislamiento","Aislamiento hasta 7 días desde el exantema",["Sí","No"]],["bloqueo","Bloqueo vacunal hecho (dentro de las 48 h)",["Sí","No","En curso"]]]},
 {id:"hepa",n:"Hepatitis A",plazo:"Notificación inmediata ante caso positivo con identificación del agente.",def:"Ictericia o transaminasas mayores de 2,5 veces lo normal, sin otra causa, más malestar, dolores, astenia, náuseas, vómitos o fiebre. Confirmado: IgM anti-VHA positiva. Fuente: comunicación del 19/2/2025.",extra:[["igm","IgM anti-VHA y fecha"],["manipulador","Manipulador de alimentos",["Sí","No"]],["jardin","Jardín o escuela (cuál)"],["contactos","Contactos y profilaxis post-exposición"],["vacHepA","Vacuna de hepatitis A",["Sí","No","No sabe"]]]},
 {id:"meningitis",n:"Meningitis / meningoencefalitis",plazo:"Notificación inmediata y nominal (SNVS 2.0, evento Meningoencefalitis) ante el caso probable; un caso notificado no puede descartarse porque se activan las medidas de control. Unicidad 30 días. Fuente: Manual de Normas ENO 2026.",def:"Bacteriana, caso probable: fiebre súbita de 38 °C o más y cefalea, más uno o más de: rigidez de nuca, signos meníngeos (Kernig, Brudzinski), alteración de conciencia, alteraciones motoras o de pares craneales, petequias o rash purpúrico, convulsiones, vómitos incoercibles, fotofobia, signos de sepsis; más LCR turbio, más de 100 leucocitos/mm3 con más de 80% neutrófilos, proteínas mayores de 100 mg/dl, glucorraquia menor de 40 mg/dl, o gérmenes en el directo. Menores de 1 año: fiebre o hipotermia con irritabilidad, letargo, convulsiones, rechazo del alimento o fontanela abombada. Confirmado: cultivo o PCR de meningococo, neumococo o Haemophilus en LCR. Viral probable: fiebre repentina con signos meníngeos, pleocitosis en LCR y bacteriológico negativo.",extra:[["tipo","Tipo",["Bacteriana","Viral","Parasitaria","Fúngica","Sin clasificar"]],["agente","Agente (meningococo, neumococo, Haemophilus, enterovirus, otro)"],["serogrupo","Serogrupo o serotipo (si se sabe)"],["lcr","LCR: aspecto, leucocitos, proteínas, glucorraquia, directo"],["cultivo","Cultivo o PCR en LCR y fecha"],["vacunas","Vacunas: neumococo, meningococo, Hib (dosis y fechas)"],["contactos","Contactos cercanos (cantidad) y quimioprofilaxis",["Indicada","No indicada","En curso"]],["aislamiento","Precauciones de gota (hasta 24 h de antibiótico efectivo)",["Sí","No"]]]},
 {id:"varicela",n:"Varicela",plazo:"Notificación agrupada, universal, inmediata (SNVS 2.0). Se notifica el caso confirmado. Brotes: formulario de brotes. Fuente: Manual de Normas ENO 2026.",def:"Confirmado por clínica: persona con exantema máculo-pápulo-vesicular diseminado de comienzo repentino, con o sin fiebre o malestar, sin otra causa aparente (suele haber contacto con un caso 10 a 21 días antes). Confirmado por laboratorio: lo mismo más aislamiento o detección del virus en líquido vesicular, o seroconversión. El diagnóstico es clínico y no requiere laboratorio de rutina. Contagia desde 1 a 2 días antes del exantema hasta que todas las lesiones están en costra.",extra:[["dosis","Dosis de vacuna contra varicela y fechas"],["grupoRiesgo","Grupo de riesgo",["Ninguno","Inmunocomprometido","Embarazada","Recién nacido de madre con varicela","Adolescente o adulto"]],["complicacion","Complicaciones (sobreinfección, neumonía, otra)"],["zoster","¿Es herpes zóster?",["No","Sí"]],["contactos","Contactos susceptibles (cantidad)"],["profilaxis","Profilaxis post-exposición",["Vacuna (antes del día 5)","Gammaglobulina (hasta 10 días)","No corresponde"]],["entorno","Institución o escuela (brote)"]]},
 {id:"sfai",n:"Síndrome febril agudo inespecífico (SFAI)",plazo:"Es el marco de la vigilancia de dengue y otros arbovirus: cada sospechoso se estudia y se notifica según el evento específico (ver Dengue). Fuente: Manual de Normas ENO 2026.",def:"Persona que en la consulta, o en los últimos 15 días, presenta fiebre aguda de menos de 7 días de duración, con mialgias o cefalea, sin afección de las vías aéreas superiores y sin etiología definida.",extra:[["viaje","Viajes o exposición en los últimos 15 días (lugar)"],["estudio","Estudios pedidos (dengue, zika, chikungunya, otros)"],["agente","Agente o diagnóstico final"]]},
 {id:"salmonelosis",n:"Salmonelosis",plazo:"Individual si hay aislamiento; el brote es inmediato.",def:"Diarrea con aislamiento de Salmonella, o brote asociado a un alimento.",extra:[["agente","Agente aislado"],["alimento","Alimento sospechoso y lugar"],["afectados","Otros afectados (brote)"]]},
 {id:"diarrea",n:"Diarrea aguda / sanguinolenta / ETA",plazo:"Diarrea aguda: conteo semanal. Sanguinolenta y ETA: individual e inmediata.",def:"Diarrea aguda; la sanguinolenta y la toxiinfección alimentaria se notifican de forma individual.",extra:[["agente","Agente aislado"],["alimento","Alimento sospechoso y lugar"],["afectados","Otros afectados (brote)"]]},
 {id:"otra",n:"Otra patología",plazo:"Según corresponda.",def:"",extra:[["cual","¿Cuál?"]]}];
const VIG_DONDE=[["","—"],["Ambulatorio","Ambulatorio"],["Internado","Internado"],["Derivado","Derivado a hospital"],["Falleció","Falleció"],["Recuperado","Recuperado"]];
function vigPat(id){ return VIG_PAT.find(x=>x.id===id)||VIG_PAT[VIG_PAT.length-1]; }
function vigNombrePat(c){ const p=vigPat(c.patologia); return c.patologia==="otra"&&c.extra&&c.extra.cual?"Otra: "+c.extra.cual:p.n; }
// Semana epidemiológica (domingo a sábado; la SE 1 es la semana que contiene el 4 de enero)
function semanaEpi(iso8){ if(!iso8) return null; const d=new Date(iso8+"T00:00:00Z"); if(isNaN(d)) return null; const ini=y=>{ const e=new Date(Date.UTC(y,0,4)); return new Date(e.getTime()-e.getUTCDay()*86400000); };
  let y=d.getUTCFullYear(); if(d<ini(y)) y--; else if(d>=ini(y+1)) y++; return {anio:y,se:Math.floor((d-ini(y))/604800000)+1}; }
function vigFechaBase(c){ return c.inicio||c.consulta||c.fechaCarga||""; }
function vigSE(c){ const s=semanaEpi(vigFechaBase(c)); return s?s.anio+"-"+String(s.se).padStart(2,"0"):""; }
function vigSEtxt(k){ return k?"SE "+(+k.split("-")[1])+"/"+k.split("-")[0]:"Sin fecha"; }
function vigCasos(){ return (S.casos||[]).filter(c=>c&&c.deleted!==true); }
function vigAlertas(){ const out=[]; const act=vigCasos().filter(c=>c.estado!=="descartado"); const c2=c2Pendiente(); if(c2) out.push({n:c2.atrasada?"bad":"warn",t:"Planilla C2 de la SE "+c2.se+(c2.atrasada?" atrasada":" pendiente"),s:"Se manda hasta el "+fmt(c2.vence)+". Abrila desde «Planilla C2»"});
  const sin=act.filter(c=>!c.notificado); if(sin.length) out.push({n:"warn",t:sin.length+(sin.length===1?" caso sin notificar":" casos sin notificar")+" al SNVS",s:"Vigilancia: cargalo en el SNVS 2.0 y tildá «Notificado»"});
  const g={}; act.forEach(c=>{ const b=norm(c.barrio||""); if(!b) return; const k=c.patologia+"|"+b+"|"+vigSE(c); (g[k]=g[k]||[]).push(c); });
  Object.values(g).forEach(L=>{ if(L.length>=2&&vigSE(L[0])) out.push({n:"bad",t:L.length+" casos de "+vigNombrePat(L[0])+" en B° "+L[0].barrio+" en la "+vigSEtxt(vigSE(L[0])),s:"Posible agrupamiento: avisá a Epidemiología"}); });
  return out; }
function vigResumen(L){ const cnt=f=>{ const o={}; L.forEach(c=>{ const k=f(c)||"Sin dato"; o[k]=(o[k]||0)+1; }); return Object.entries(o).sort((a,b)=>b[1]-a[1]); }; return {total:L.length,estado:cnt(c=>(VIG_ESTADOS.find(e=>e[0]===c.estado)||[0,""])[1]),pat:cnt(vigNombrePat),barrio:cnt(c=>c.barrio),se:cnt(c=>vigSEtxt(vigSE(c)))}; }
const VIGF={pat:"todas",est:"todos",se:"todas",q:""};
function abrirVigilancia(){
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"}); const alertas=el("div"); const resum=el("div",{class:"card"}); const lista=el("div",{class:"list"});
  const selPat=el("select",{"aria-label":"Patología",onchange:e=>{ VIGF.pat=e.target.value; pintar(); }},el("option",{value:"todas"},"Todas las patologías"),VIG_PAT.map(p=>el("option",{value:p.id},p.n)));
  const selEst=el("select",{"aria-label":"Estado",onchange:e=>{ VIGF.est=e.target.value; pintar(); }},el("option",{value:"todos"},"Todos los estados"),VIG_ESTADOS.map(e=>el("option",{value:e[0]},e[1])),el("option",{value:"sinnot"},"Sin notificar al SNVS"));
  const selSE=el("select",{"aria-label":"Semana epidemiológica",onchange:e=>{ VIGF.se=e.target.value; pintar(); }});
  const q=el("input",{type:"search",placeholder:"Buscar por nombre, DNI o barrio",value:VIGF.q,oninput:e=>{ VIGF.q=e.target.value; pintar(); }});
  function pintar(){ const todos=vigCasos(); const ses=[...new Set(todos.map(vigSE))].sort().reverse(); const prev=VIGF.se; selSE.replaceChildren(el("option",{value:"todas"},"Todas las semanas"),...ses.map(k=>el("option",{value:k},vigSEtxt(k)))); selSE.value=ses.includes(prev)||prev==="todas"?prev:"todas"; VIGF.se=selSE.value; selPat.value=VIGF.pat; selEst.value=VIGF.est;
    const f=norm(VIGF.q||""); const L=todos.filter(x=>(VIGF.pat==="todas"||x.patologia===VIGF.pat)&&(VIGF.est==="todos"||(VIGF.est==="sinnot"?(!x.notificado&&x.estado!=="descartado"):x.estado===VIGF.est))&&(VIGF.se==="todas"||vigSE(x)===VIGF.se)&&(!f||norm([x.nombre,x.dni,x.barrio,x.domicilio].join(" ")).includes(f))).sort((a,b)=>vigFechaBase(b).localeCompare(vigFechaBase(a)));
    alertas.replaceChildren(...vigAlertas().map(a=>el("div",{class:"note",style:"background:"+(a.n==="bad"?"#fde8e8":"#fff4d6")+";color:#222"},el("b",{},a.t),el("div",{class:"small"},a.s))));
    const R=vigResumen(L); const fila=(t,l)=>l.length?el("div",{class:"small"},el("b",{},t+": "),l.slice(0,6).map(([k,n])=>k+" "+n).join(" · ")):null;
    resum.replaceChildren(el("b",{},L.length+(L.length===1?" caso":" casos")+(L.length!==todos.length?" (de "+todos.length+")":"")),fila("Por estado",R.estado),fila("Por patología",R.pat),fila("Por barrio",R.barrio),fila("Por semana",R.se));
    lista.replaceChildren(...(L.length?L.map(x=>el("button",{class:"row",type:"button",onclick:()=>abrirCaso(x.id,pintar)},el("div",{class:"main"},el("div",{class:"name"},(x.nombre||"Sin nombre")+" · "+vigNombrePat(x)),el("div",{class:"small muted"},[(VIG_ESTADOS.find(e=>e[0]===x.estado)||[0,""])[1],vigSEtxt(vigSE(x)),x.barrio&&"B° "+x.barrio,x.dni&&"DNI "+x.dni].filter(Boolean).join(" · ")),x.estado!=="descartado"&&!x.notificado?el("div",{class:"small",style:"color:#b42318"},"● Sin notificar al SNVS"):null),el("span",{class:"muted","aria-hidden":"true"},"›"))):[el("div",{class:"card"},todos.length?"Ningún caso con esos filtros.":"Todavía no hay casos. Tocá «Nuevo caso».")])); }
  c.append(el("p",{class:"small muted"},"Registro del vacunatorio, guardado cifrado en el celular. NO reemplaza la notificación al SNVS 2.0: un caso se considera notificado solo cuando ya lo cargaste allá."),alertas,
    el("div",{class:"toolbar"},el("button",{class:"btn",type:"button",onclick:()=>abrirCaso(null,pintar)},"➕ Nuevo caso"),el("button",{class:"btn ghost",type:"button",onclick:()=>abrirC2()},"📋 Planilla C2 semanal"),el("button",{class:"btn ghost",type:"button",onclick:()=>{ const L=vigCasos(); exportarFilas(L.map(x=>Object.assign({Patología:vigNombrePat(x),Estado:(VIG_ESTADOS.find(e=>e[0]===x.estado)||[0,""])[1],Semana:vigSEtxt(vigSE(x)),Nombre:x.nombre||"",DNI:x.dni||"",Edad:x.edad||"",Sexo:x.sexo||"",Domicilio:x.domicilio||"",Barrio:x.barrio||"",Teléfono:x.telefono||"","Inicio de síntomas":x.inicio?fmt(x.inicio):"","Fecha de consulta":x.consulta?fmt(x.consulta):"","Muestra":x.muestra||"","Fecha de muestra":x.fmuestra?fmt(x.fmuestra):"",Resultado:x.resultado||"",Evolución:x.evolucion||"","Notificado al SNVS":x.notificado?"Sí":"No","Fecha de notificación":x.fnotif?fmt(x.fnotif):"",Observaciones:x.obs||""},Object.fromEntries(vigPat(x.patologia).extra.map(([k,t])=>[t,(x.extra||{})[k]||""])))),"vigilancia_"+iso(hoy)); }},"⬇ Excel")),
    el("div",{class:"form"},el("label",{},"Patología",selPat),el("label",{},"Estado",selEst),el("label",{},"Semana",selSE),el("label",{},"Buscar",q)),resum,lista);
  pintar(); abrirOverlay("Vigilancia epidemiológica",c); }
function abrirCaso(id,alVolver){
  const x=id?(S.casos||[]).find(y=>y.id===id):null; const cs=x?JSON.parse(JSON.stringify(x)):{id:uid(),patologia:"dengue",estado:"sospechoso",estados:[],extra:{},notificado:false,fechaCarga:iso(hoy),centroId:centroActualId()}; cs.extra=cs.extra||{};
  const estadoAntes=x?x.estado:null; const volver=()=>{ cerrarOverlay(); abrirVigilancia(); };
  const inp=(k,t,at={})=>el("label",{class:at.full?"full":""},t,el("input",Object.assign({id:"c-"+k,value:cs[k]||""},at.attrs||{})));
  const pacIn=el("input",{id:"c-pac",list:"c-pacs",placeholder:"Buscá por apellido o DNI",autocomplete:"off",onchange:e=>{ const p=S.pacientes.find(y=>nombreCompleto(y)+(y.dni?" · DNI "+y.dni:"")===e.target.value); if(!p) return; cs.pacienteId=p.id; const set=(k,v)=>{ const i=form.querySelector("#c-"+k); if(i&&v&&!i.value) i.value=v; }; set("nombre",nombreCompleto(p)); set("dni",p.dni||""); set("edad",p.nac?edadTexto(edadMeses(p.nac)):""); set("sexo",p.sexo||""); set("domicilio",p.domicilio||""); set("barrio",p.barrio||""); set("telefono",p.telefono||""); }});
  const barrios=[...new Set([...(S.pacientes||[]).map(p=>p.barrio),...vigCasos().map(c=>c.barrio)].filter(Boolean))].sort();
  const selPat=el("select",{id:"c-patologia",onchange:e=>{ cs.patologia=e.target.value; pintarPat(); }},VIG_PAT.map(p=>el("option",{value:p.id,selected:cs.patologia===p.id},p.n+(p.prov?" (provisorio)":""))));
  const selEst=el("select",{id:"c-estado"},VIG_ESTADOS.map(e=>el("option",{value:e[0],selected:cs.estado===e[0]},e[1])));
  const pat=el("div",{class:"full",style:"display:flex;flex-direction:column;gap:8px"});
  function pintarPat(){ const p=vigPat(cs.patologia); pat.replaceChildren(el("div",{class:"note"},el("b",{},p.n+(p.prov?" · PROVISORIO":"")),el("div",{class:"small"},p.plazo),p.def?el("div",{class:"small",style:"margin-top:4px"},p.def):null),
    ...p.extra.map(([k,t,ops,multi])=>multi?multiVig(k,t,ops):el("label",{},t,ops?el("select",{"data-x":k},el("option",{value:""},"—"),ops.map(o=>el("option",{value:o,selected:cs.extra[k]===o},o))):el("input",{"data-x":k,value:cs.extra[k]||""})))); }
  function multiVig(k,t,ops){ const sel=new Set(String(cs.extra[k]||"").split("; ").filter(Boolean)); const hid=el("input",{type:"hidden","data-x":k,value:[...sel].join("; ")}); const caja=el("div",{class:"chips",style:"gap:6px"});
    const pintar=()=>{ hid.value=[...sel].join("; "); caja.replaceChildren(...ops.map(o=>{ const on=sel.has(o); return el("button",{type:"button",class:"chip"+(on?" ex":""),style:"min-height:36px;cursor:pointer;border:1px solid var(--line,#8884)","aria-pressed":on?"true":"false",onclick:()=>{ if(sel.has(o)) sel.delete(o); else sel.add(o); pintar(); }},(on?"✔ ":"")+o); })); }; pintar();
    return el("div",{},el("div",{class:"small muted"},t+" (podés marcar varios)"),caja,hid); }
  function leer(){ ["nombre","dni","edad","sexo","domicilio","barrio","telefono","inicio","consulta","muestra","fmuestra","resultado","evolucion","fnotif","obs"].forEach(k=>{ const i=form.querySelector("#c-"+k); if(i) cs[k]=i.value.trim(); }); cs.patologia=selPat.value; cs.estado=selEst.value; cs.notificado=form.querySelector("#c-notificado").checked; cs.extra={}; pat.querySelectorAll("[data-x]").forEach(i=>{ if(i.value.trim()) cs.extra[i.dataset.x]=i.value.trim(); }); }
  const form=el("form",{class:"form card"},
    el("label",{class:"full"},"Persona del padrón (opcional)",pacIn,el("datalist",{id:"c-pacs"},(S.pacientes||[]).map(p=>el("option",{value:nombreCompleto(p)+(p.dni?" · DNI "+p.dni:"")})))),
    el("label",{class:"full"},"Patología",selPat),el("label",{class:"full"},"Estado del caso",selEst),pat,
    inp("nombre","Apellido y nombre",{full:true}),inp("dni","DNI",{attrs:{inputmode:"numeric"}}),inp("edad","Edad"),
    el("label",{},"Sexo",el("select",{id:"c-sexo"},["","F","M","X"].map(v=>el("option",{value:v,selected:(cs.sexo||"")===v},v||"—")))),
    inp("domicilio","Domicilio",{full:true}),el("label",{},"Barrio",el("input",{id:"c-barrio",list:"c-barrios",value:cs.barrio||""}),el("datalist",{id:"c-barrios"},barrios.map(b=>el("option",{value:b})))),inp("telefono","Teléfono",{attrs:{inputmode:"tel"}}),
    inp("inicio","Inicio de síntomas",{attrs:{type:"date",max:iso(hoy)}}),inp("consulta","Fecha de consulta",{attrs:{type:"date",max:iso(hoy)}}),
    inp("muestra","Muestra tomada (tipo)"),inp("fmuestra","Fecha de la muestra",{attrs:{type:"date",max:iso(hoy)}}),inp("resultado","Resultado del estudio",{full:true}),
    el("label",{class:"full"},"Evolución",el("select",{id:"c-evolucion"},VIG_DONDE.map(([v,t])=>el("option",{value:v,selected:(cs.evolucion||"")===v},t)))),
    el("label",{class:"check full"},el("input",{id:"c-notificado",type:"checkbox",checked:!!cs.notificado})," Ya lo notifiqué en el SNVS 2.0"),inp("fnotif","Fecha de notificación",{attrs:{type:"date",max:iso(hoy)}}),
    el("label",{class:"full"},"Observaciones",el("textarea",{id:"c-obs",rows:2},cs.obs||"")),
    cs.estados&&cs.estados.length?el("div",{class:"full small muted"},"Cambios de estado: "+cs.estados.map(e=>(VIG_ESTADOS.find(v=>v[0]===e.estado)||[0,e.estado])[1]+" ("+fmt(e.fecha)+")").join(" → ")):null,
    el("div",{class:"full toolbar"},el("button",{class:"btn",type:"submit"},"Guardar caso"),x?el("button",{class:"btn danger",type:"button",onclick:()=>{ Almacen.delete("casos",x.id); cerrarOverlay(); toast("Caso borrado (va a la papelera)"); abrirVigilancia(); }},"Borrar"):null,el("button",{class:"btn ghost",type:"button",onclick:volver},"Volver")));
  form.addEventListener("submit",e=>{ e.preventDefault(); leer(); if(!cs.nombre&&!cs.dni){ toast("Escribí al menos el nombre o el DNI"); return; } if(cs.estado!==estadoAntes){ cs.estados=[...(cs.estados||[]),{estado:cs.estado,fecha:iso(hoy)}]; } if(cs.notificado&&!cs.fnotif) cs.fnotif=iso(hoy);
    Almacen.save("casos",cs); toast("Caso guardado"); volver(); });
  form.prepend(botonFotoCampos(form,"Sacá foto o subí la ficha: completo los campos vacíos que pueda leer."));
  pintarPat(); abrirOverlay(x?"Caso":"Nuevo caso",form); }
/* Control de padrones (solo el estado, nunca la historia clínica): fecha del último control, dónde y si necesita visita */
const CONTROL_DONDE=[["aca","Se controló acá"],["visita","En una visita domiciliaria"],["otro","Se controló en otro servicio"],["sindato","Sin dato"]];
function controlMeses(){ const m=+((S.ajustes||{}).controlMeses); return m>0?m:6; }
function controlInfo(p){ const c=p&&p.control; if(!c||!c.fecha) return {hay:false,vigente:false,visita:!!(c&&c.visita)}; const lim=new Date(hoy); lim.setMonth(lim.getMonth()-controlMeses()); return {hay:true,fecha:c.fecha,donde:c.donde||"sindato",vigente:parseISO(c.fecha)>=lim,visita:!!c.visita}; }
function controlTxt(p){ const i=controlInfo(p); const d=n=>(CONTROL_DONDE.find(x=>x[0]===n)||[0,n])[1]; if(!i.hay) return "Sin control registrado"+(i.visita?" · necesita visita":""); return "Último control "+fmt(i.fecha)+" · "+d(i.donde)+(i.vigente?" · al día":" · pasaron más de "+controlMeses()+" meses")+(i.visita?" · necesita visita":""); }
function registrarControl(p,alTerminar){ const c=Object.assign({fecha:iso(hoy),donde:"aca",visita:false},p.control||{}); if(!c.fecha) c.fecha=iso(hoy);
  const f=el("input",{type:"date",max:iso(hoy),value:c.fecha}); const d=el("select",{},CONTROL_DONDE.map(x=>el("option",{value:x[0],selected:c.donde===x[0]},x[1]))); const v=el("input",{type:"checkbox",checked:!!c.visita});
  const cuerpo=el("div",{style:"display:flex;flex-direction:column;gap:10px"},el("p",{class:"small muted"},"Se anota solo el estado del control, no la historia clínica."),el("label",{},"Fecha del último control",f),el("label",{},"Dónde",d),el("label",{class:"check"},v," Necesita visita"),
    el("div",{class:"toolbar"},el("button",{class:"btn",type:"button",onclick:()=>{ p.control={fecha:f.value||"",donde:d.value,visita:v.checked}; Almacen.save("pacientes",p); cerrarSheet(); toast("Control anotado"); if(alTerminar) alTerminar(); }},"Guardar"),el("button",{class:"btn ghost",type:"button",onclick:()=>{ delete p.control; Almacen.save("pacientes",p); cerrarSheet(); if(alTerminar) alTerminar(); }},"Borrar el control")));
  abrirSheet("Control de "+nombreCompleto(p),cuerpo); }
function gruposPadron(){ const G=[]; const vivos=S.pacientes.filter(x=>x&&x.deleted!==true&&!x.ejemplo);
  padronCatalogo().forEach(t=>{ const L=vivos.filter(p=>(p.padrones||[]).includes(t.id)||(t.id==="embarazo"&&p.embarazada)||(t.id==="puerperio"&&(p.grupos||[]).includes("puerpera"))); G.push({k:"t:"+t.id,n:t.id==="otra"?"Otra (especificada)":t.n,L}); });
  const auto=[["a:alumno","Alumnos",p=>padronesAuto(p).some(x=>/^Alumno/.test(x))],["a:docente","Docentes y personal de escuela",p=>padronesAuto(p).some(x=>/^(Docente|Personal)/.test(x))],["a:adulto","Adultos mayores (geriátricos)",p=>padronesAuto(p).some(x=>/^Adulto mayor/.test(x))]];
  auto.forEach(([k,n,f])=>G.push({k,n,L:vivos.filter(f)}));
  return G; }
function estadoGrupo(L){ let atr=0,fal=0; L.forEach(p=>{ try{ const r=resumen(p); if(r.atrasada.length) atr++; if(r.faltan) fal++; }catch(e){} }); return {atr,fal}; }
/* ===================== SALA DE SITUACIÓN DEL CENTRO =====================
   Resumen en una pantalla de cómo viene el área. Se calcula en el celular, solo con números (sin nombres de pacientes). */
const SALA_PERIODOS=[["mes","Este mes"],["3m","Últimos 3 meses"],["anio","Este año"]];
let SALA_P="mes";
function salaDesde(per){ const d=new Date(hoy); if(per==="mes") d.setDate(1); else if(per==="3m") d.setMonth(d.getMonth()-3); else { d.setMonth(0); d.setDate(1); } return iso(d); }
function salaDatos(per){
  const desde=salaDesde(per), hasta=iso(hoy); const en=f=>f&&f>=desde&&f<=hasta;
  const vivos=(S.pacientes||[]).filter(p=>p&&p.deleted!==true&&!p.ejemplo);
  const D={periodo:(SALA_PERIODOS.find(x=>x[0]===per)||[0,per])[1],desde,hasta,pacientes:vivos.length};
  // Vacunación
  const porVac={}; let dosis=0; const quienes=new Set();
  vivos.forEach(p=>(p.historial||[]).forEach(h=>{ if(!en(h.fecha)) return; const r=CAL.find(x=>x.id===h.dosis); const k=r?r.vac:"Otra"; porVac[k]=(porVac[k]||0)+1; dosis++; quienes.add(p.id); }));
  D.dosis=dosis; D.vacunados=quienes.size; D.porVac=Object.entries(porVac).sort((a,b)=>b[1]-a[1]);
  let aldia=0,atr=0; vivos.forEach(p=>{ try{ const r=resumen(p); if(r.atrasada.length) atr++; else aldia++; }catch(e){} }); D.aldia=aldia; D.atrasados=atr; D.pctAldia=(aldia+atr)?Math.round(100*aldia/(aldia+atr)):null;
  // Padrones y crónicos
  D.padrones=gruposPadron().filter(g=>g.L.length).map(g=>{ const e=estadoGrupo(g.L); return {n:g.n,total:g.L.length,atrasados:e.atr,controlados:g.k[0]==="t"?g.L.filter(p=>controlInfo(p).vigente).length:null,sinControl:g.k[0]==="t"?g.L.filter(p=>!controlInfo(p).vigente).length:null,visita:g.k[0]==="t"?g.L.filter(p=>controlInfo(p).visita).length:null}; });
  const CRON=["hipertension","diabetes","asma","epoc","obesidad"]; const cr=vivos.filter(p=>(p.padrones||[]).some(i=>CRON.includes(i)));
  D.cronicos=cr.length; D.cronicosSin=cr.filter(p=>!controlInfo(p).vigente).length;
  // Vigilancia
  const cs=vigCasos().filter(c=>en(vigFechaBase(c))); D.casos=cs.length; D.casosSinNotif=cs.filter(c=>c.estado!=="descartado"&&!c.notificado).length;
  const R=vigResumen(cs); D.casosPat=R.pat; D.casosBarrio=R.barrio.filter(x=>x[0]!=="Sin dato"); D.casosSE=R.se.sort((a,b)=>a[0].localeCompare(b[0]));
  D.alertas=vigAlertas().filter(a=>a.n==="bad").map(a=>a.t);
  // Visitas
  const vs=(S.visitas||[]).filter(v=>!v.ejemplo&&v.deleted!==true&&en(v.fecha)); const rs={}; vs.forEach(v=>{ const k=(resInfo(v.resultado)||[0,"Otro"])[1]; rs[k]=(rs[k]||0)+1; });
  D.visitas=vs.length; D.visitasRes=Object.entries(rs).sort((a,b)=>b[1]-a[1]); D.visitasVolver=vs.filter(v=>v.resultado==="volver"||v.resultado==="nadie").length; D.visitasConMotivo=vs.filter(v=>(v.motivos||[]).length).length;
  // Stock
  const sp=stockPorVacuna(), mn=harkMin(); const bajos=Object.entries(sp).filter(([v,x])=>x.t<=mn).map(([v,x])=>v+" ("+x.t+")"); D.stockBajo=bajos; D.stockMin=mn; D.vencidos=Object.entries(sp).filter(([,x])=>x.venc>0).map(([v,x])=>v+" ("+x.venc+")"); D.porVencer=Object.entries(sp).filter(([,x])=>x.porv>0).map(([v,x])=>v+" ("+x.porv+")");
  // Cadena de frío
  const fr=(S.frio||[]).filter(x=>x&&x.deleted!==true&&en(x.fecha)); const fuera=fr.filter(x=>x.temp<2||x.temp>8); D.frioLecturas=fr.length; D.frioFuera=fuera.length; D.frioDias=new Set(fuera.map(x=>x.fecha)).size;
  return D; }
function salaFilas(D){ const f=[]; const add=(s,i,v)=>f.push({Sección:s,Indicador:i,Valor:v});
  add("General","Período",D.periodo+" ("+fmt(D.desde)+" al "+fmt(D.hasta)+")"); add("General","Personas en el padrón de la app",D.pacientes);
  add("Vacunación","Dosis aplicadas",D.dosis); add("Vacunación","Personas vacunadas",D.vacunados); D.porVac.forEach(([k,v])=>add("Vacunación","Dosis de "+k,v));
  add("Esquemas","Personas con esquema al día",D.aldia); add("Esquemas","Personas con vacunas atrasadas",D.atrasados); if(D.pctAldia!=null) add("Esquemas","% al día (del padrón cargado)",D.pctAldia+"%");
  D.padrones.forEach(g=>{ add("Padrones",g.n+": personas",g.total); add("Padrones",g.n+": con vacunas atrasadas",g.atrasados); if(g.controlados!=null){ add("Padrones",g.n+": controlados",g.controlados); add("Padrones",g.n+": sin control reciente",g.sinControl); } });
  add("Crónicos","Con alguna etiqueta crónica",D.cronicos); add("Crónicos","Sin control reciente",D.cronicosSin);
  add("Vigilancia","Casos en el período",D.casos); add("Vigilancia","Casos sin notificar al SNVS",D.casosSinNotif); D.casosPat.forEach(([k,v])=>add("Vigilancia","Casos de "+k,v)); D.casosBarrio.forEach(([k,v])=>add("Vigilancia","Casos en B° "+k,v)); D.casosSE.forEach(([k,v])=>add("Vigilancia",k,v)); D.alertas.forEach(a=>add("Vigilancia","Alerta",a));
  add("Visitas","Visitas hechas",D.visitas); add("Visitas","Para volver o sin encontrar a nadie",D.visitasVolver); D.visitasRes.forEach(([k,v])=>add("Visitas",k,v));
  add("Stock","Vacunas con stock bajo (≤ "+D.stockMin+")",D.stockBajo.join("; ")||"ninguna"); add("Stock","Dosis vencidas",D.vencidos.join("; ")||"ninguna"); add("Stock","Por vencer",D.porVencer.join("; ")||"ninguna");
  add("Cadena de frío","Lecturas registradas",D.frioLecturas); add("Cadena de frío","Lecturas fuera de 2–8 °C",D.frioFuera); add("Cadena de frío","Días con temperatura fuera de rango",D.frioDias);
  return f; }
async function salaPDF(D){ try{ await cargarJsPDF(); }catch(e){ toast(e.message); return; }
  const doc=new window.jspdf.jsPDF({unit:"mm",format:"a4"}); let y=16; const W=190; const L=(t,o={})=>{ doc.setFont("helvetica",o.b?"bold":"normal"); doc.setFontSize(o.s||10); const ls=doc.splitTextToSize(String(t),W-(o.x||0)); ls.forEach(l=>{ if(y>282){ doc.addPage(); y=16; } doc.text(l,10+(o.x||0),y); y+=(o.s||10)*0.42+1.6; }); };
  L("Sala de situación · "+centroPorId(centroActualId()).corto,{b:1,s:15}); L(D.periodo+": "+fmt(D.desde)+" al "+fmt(D.hasta)+" · generado el "+fmt(iso(hoy)),{s:9}); y+=2;
  const sec=(t,filas)=>{ y+=2; L(t,{b:1,s:12}); filas.filter(Boolean).forEach(x=>L("• "+x,{x:3})); };
  sec("Vacunación",["Dosis aplicadas: "+D.dosis+" · personas vacunadas: "+D.vacunados,D.porVac.length?"Por vacuna: "+D.porVac.slice(0,10).map(([k,v])=>k+" "+v).join(", "):"",D.pctAldia!=null?"Esquema al día en el padrón cargado: "+D.pctAldia+"% ("+D.aldia+" al día, "+D.atrasados+" con vacunas atrasadas)":""]);
  sec("Padrones",D.padrones.length?D.padrones.map(g=>g.n+": "+g.total+" personas, "+g.atrasados+" con vacunas atrasadas"+(g.controlados!=null?", "+g.controlados+" controlados, "+g.sinControl+" sin control reciente":"")):["Todavía no hay padrones cargados."]);
  sec("Crónicos",["Con etiqueta crónica: "+D.cronicos+" · sin control reciente: "+D.cronicosSin]);
  sec("Vigilancia epidemiológica",["Casos en el período: "+D.casos+" · sin notificar al SNVS: "+D.casosSinNotif,D.casosPat.length?"Por patología: "+D.casosPat.map(([k,v])=>k+" "+v).join(", "):"",D.casosBarrio.length?"Por barrio: "+D.casosBarrio.slice(0,8).map(([k,v])=>k+" "+v).join(", "):"",D.casosSE.length?"Por semana: "+D.casosSE.map(([k,v])=>k+" "+v).join(", "):"",...D.alertas.map(a=>"ALERTA: "+a)]);
  sec("Visitas domiciliarias",["Hechas: "+D.visitas+" · para volver o sin encontrar a nadie: "+D.visitasVolver,D.visitasRes.length?"Resultados: "+D.visitasRes.map(([k,v])=>k+" "+v).join(", "):""]);
  sec("Stock",["Stock bajo (hasta "+D.stockMin+" dosis): "+(D.stockBajo.join(", ")||"ninguna"),"Vencidas: "+(D.vencidos.join(", ")||"ninguna"),"Por vencer: "+(D.porVencer.join(", ")||"ninguna")]);
  sec("Cadena de frío",["Lecturas: "+D.frioLecturas+" · fuera de 2–8 °C: "+D.frioFuera+" · días con alerta: "+D.frioDias]);
  y+=4; L("Resumen calculado con los datos cargados en la app del vacunatorio. Los casos de vigilancia son un registro local: no reemplazan la notificación al SNVS 2.0.",{s:8});
  return guardarArchivo("Sala_de_situacion_"+D.periodo.replace(/\W+/g,"_")+"_"+iso(hoy)+".pdf",doc.output("blob"),"application/pdf"); }
function abrirSala(){
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"}); const cuerpo=el("div",{style:"display:flex;flex-direction:column;gap:10px"}); let D=null;
  const sel=el("select",{"aria-label":"Período",onchange:e=>{ SALA_P=e.target.value; pintar(); }},SALA_PERIODOS.map(x=>el("option",{value:x[0],selected:SALA_P===x[0]},x[1])));
  const num=(n,t,cls)=>el("div",{class:"card",style:"padding:10px;flex:1;min-width:130px"},el("div",{style:"font-size:26px;font-weight:800"+(cls?";color:"+cls:"")},String(n)),el("div",{class:"small muted"},t));
  const tarjeta=(tit,...hijos)=>el("div",{class:"card",style:"display:flex;flex-direction:column;gap:8px"},el("b",{},tit),...hijos.filter(Boolean));
  const fila=(...n)=>el("div",{style:"display:flex;gap:8px;flex-wrap:wrap"},...n);
  const lista=(l,vacio)=>l.length?el("div",{class:"small"},l.slice(0,8).map(([k,v])=>k+" "+v).join(" · ")):el("div",{class:"small muted"},vacio||"Sin datos en este período.");
  function pintar(){ D=salaDatos(SALA_P); const rojo="#b42318";
    cuerpo.replaceChildren(
      el("div",{class:"small muted"},fmt(D.desde)+" al "+fmt(D.hasta)+" · "+D.pacientes+" personas en el padrón de la app"),
      tarjeta("💉 Vacunación",fila(num(D.dosis,"dosis aplicadas"),num(D.vacunados,"personas vacunadas"),num(D.pctAldia!=null?D.pctAldia+"%":"—","con esquema al día (padrón cargado)")),lista(D.porVac)),
      tarjeta("📋 Padrones y crónicos",fila(num(D.cronicos,"crónicos en padrón"),num(D.cronicosSin,"sin control reciente",D.cronicosSin?rojo:"")),D.padrones.length?el("div",{class:"small"},D.padrones.map(g=>g.n+": "+g.total+(g.controlados!=null?" ("+g.controlados+" controlados)":"")+(g.atrasados?" · "+g.atrasados+" atrasados":"")).join(" · ")):el("div",{class:"small muted"},"Todavía no hay padrones cargados."),el("button",{class:"btn ghost sm",type:"button",onclick:abrirPadrones},"Abrir Padrones")),
      tarjeta("🩺 Vigilancia",fila(num(D.casos,"casos"),num(D.casosSinNotif,"sin notificar al SNVS",D.casosSinNotif?rojo:"")),...D.alertas.map(a=>el("div",{class:"note",style:"background:#fde8e8;color:#222"},"⚠ "+a)),lista(D.casosPat),D.casosBarrio.length?el("div",{class:"small"},"Por barrio: "+D.casosBarrio.slice(0,6).map(([k,v])=>k+" "+v).join(" · ")):null,D.casosSE.length?el("div",{class:"small"},"Por semana: "+D.casosSE.map(([k,v])=>k+" "+v).join(" · ")):null,el("button",{class:"btn ghost sm",type:"button",onclick:abrirVigilancia},"Abrir Vigilancia")),
      salaTarjetaAlertas(),
      salaTarjetaTendencia(SALA_P),
      salaTarjetaTasas(SALA_P),
      salaTarjetaSemanas(),
      salaTarjetaGripe(),
      tarjeta("📍 Visitas",fila(num(D.visitas,"visitas hechas"),num(D.visitasVolver,"para volver o sin encontrar")),lista(D.visitasRes)),
      tarjeta("📦 Stock",fila(num(D.stockBajo.length,"vacunas con stock bajo",D.stockBajo.length?rojo:""),num(D.vencidos.length,"con dosis vencidas",D.vencidos.length?rojo:""),num(D.porVencer.length,"por vencer")),D.stockBajo.length?el("div",{class:"small"},"Stock bajo: "+D.stockBajo.join(", ")):null,D.porVencer.length?el("div",{class:"small"},"Por vencer: "+D.porVencer.join(", ")):null),
      tarjeta("❄️ Cadena de frío",fila(num(D.frioLecturas,"lecturas"),num(D.frioFuera,"fuera de 2–8 °C",D.frioFuera?rojo:""),num(D.frioDias,"días con alerta",D.frioDias?rojo:"")))); }
  c.append(el("p",{class:"small muted"},"Todo se calcula en este celular y solo muestra números, sin nombres de pacientes."),el("label",{},"Período",sel),
    el("div",{class:"toolbar"},el("button",{class:"btn",type:"button",onclick:()=>salaPDF(D)},"📄 Bajar PDF"),el("button",{class:"btn ghost",type:"button",onclick:()=>exportarFilas([...salaFilas(D),...salaFilasTend(SALA_P),...salaFilasTasas(SALA_P)],"sala_de_situacion_"+SALA_P+"_"+iso(hoy))},"⬇ Excel")),cuerpo);
  pintar(); abrirOverlay("Sala de situación",c); }
function cargarPadronDesdeArchivo(){
  const sel=new Set(); const caja=el("div",{class:"chips",style:"gap:6px"}); const btn=el("div");
  const pintar=()=>{ caja.replaceChildren(...padronCatalogo().filter(t=>t.id!=="otra").map(t=>{ const on=sel.has(t.id); return el("button",{type:"button",class:"chip"+(on?" ex":""),style:"min-height:36px;cursor:pointer;border:1px solid var(--line,#8884)","aria-pressed":on?"true":"false",onclick:()=>{ if(sel.has(t.id)) sel.delete(t.id); else sel.add(t.id); pintar(); }},(on?"✔ ":"")+t.n); }));
    btn.replaceChildren(sel.size?botonCarga({padrones:[...sel],alTerminar:()=>{ cerrarOverlay(); abrirPadrones(); }},"📷 Elegir foto, PDF, Word o Excel del padrón"):el("div",{class:"small muted"},"Elegí primero la etiqueta para ver el botón.")); };
  pintar(); abrirOverlay("Cargar un padrón",el("div",{style:"display:flex;flex-direction:column;gap:12px"},el("p",{class:"small muted"},"1) Tocá la etiqueta del padrón (ej. Hipertensión). 2) Sacá una foto de la lista, o subí un PDF, Word o planilla. 3) Revisás lo que leyó y confirmás: a cada persona se le agrega la etiqueta. Quien ya está cargado no se duplica."),caja,btn)); }
function abrirPadrones(){
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"}); const G=gruposPadron();
  c.append(el("button",{class:"btn",type:"button",onclick:cargarPadronDesdeArchivo},"📥 Cargar un padrón desde foto, PDF o planilla"));
  c.append(el("p",{class:"small muted"},"Cada grupo muestra cuántas personas hay y cuántas tienen vacunas atrasadas o por aplicar. Tocá un grupo para ver quiénes son. Las etiquetas se cargan en la ficha de cada paciente o al importar una planilla."));
  const con=G.filter(g=>g.L.length), sin=G.filter(g=>!g.L.length);
  if(!con.length) c.append(el("div",{class:"card"},"Todavía no hay personas con etiquetas de padrón. Probá: Pacientes → Nuevo paciente → «Padrones (etiquetas)», o Importar planilla."));
  con.forEach(g=>{ const e=estadoGrupo(g.L); c.append(el("button",{class:"row",type:"button",onclick:()=>detallePadron(g)},el("div",{class:"main"},el("div",{class:"name"},g.n),el("div",{class:"small muted"},g.L.length+" "+(g.L.length===1?"persona":"personas")+" · "+e.atr+" con vacunas atrasadas · "+e.fal+" con vacunas por aplicar"+(g.k[0]==="t"?" · "+g.L.filter(p=>controlInfo(p).vigente).length+" controlados (últimos "+controlMeses()+" meses)":""))),el("span",{class:"muted","aria-hidden":"true"},"›"))); });
  if(sin.length) c.append(el("div",{class:"small muted"},"Sin personas todavía: "+sin.map(g=>g.n).join(", ")+"."));
  abrirOverlay("Padrones",c); }
function detallePadron(g){
  let solo="todos"; const c=el("div",{style:"display:flex;flex-direction:column;gap:10px"}); const lista=el("div",{class:"list"}); const sel=el("select",{"aria-label":"Mostrar",onchange:e=>{ solo=e.target.value; pintar(); }},el("option",{value:"todos"},"Todas las personas"),el("option",{value:"fal"},"Solo con vacunas por aplicar o atrasadas"),el("option",{value:"atr"},"Solo con vacunas atrasadas"),el("option",{value:"sinctl"},"Sin control reciente"),el("option",{value:"vis"},"Necesitan visita"));
  const cont=el("p",{class:"small muted"}); let vistos=[];
  function pintar(){ vistos=g.L.filter(p=>{ if(solo==="todos") return true; if(solo==="sinctl") return !controlInfo(p).vigente; if(solo==="vis") return controlInfo(p).visita; try{ const r=resumen(p); return solo==="atr"?r.atrasada.length>0:r.faltan>0; }catch(e){ return false; } }).sort((a,b)=>nombreCompleto(a).localeCompare(nombreCompleto(b))); cont.textContent=vistos.length+" de "+g.L.length+" personas. Controlados en los últimos "+controlMeses()+" meses: "+g.L.filter(p=>controlInfo(p).vigente).length+".";
    lista.replaceChildren(...(vistos.length?vistos.map(p=>filaPaciente(p)):[el("div",{class:"card"},"Nadie en esta lista.")])); }
  const xl=el("button",{class:"btn ghost",type:"button",onclick:()=>exportarFilas(vistos.map(p=>{ let f=""; try{ const r=resumen(p); f=[...r.atrasada,...r.pendiente].map(corto).join("; "); }catch(e){} return {Apellido:(p.apellido||"").toUpperCase(),Nombre:p.nombre||"",DNI:p.dni||"",Edad:edadTexto(edadMeses(p.nac)),Teléfono:p.telefono||"",Domicilio:p.domicilio||"",Escuela:p.escuela||"","Vacunas atrasadas o por aplicar":f,"Último control":controlInfo(p).hay?fmt(controlInfo(p).fecha):"","Dónde se controló":controlInfo(p).hay?(CONTROL_DONDE.find(x=>x[0]===controlInfo(p).donde)||[0,""])[1]:"","Necesita visita":controlInfo(p).visita?"Sí":""}; }),"padron_"+g.k.replace(/\W+/g,"_")+"_"+iso(hoy))},"⬇ Bajar esta lista en Excel");
  c.append(el("div",{class:"toolbar"},el("button",{class:"btn ghost sm",type:"button",onclick:abrirPadrones},"← Padrones")),el("h3",{},g.n),el("label",{},"Mostrar",sel),cont,lista,xl); pintar(); abrirOverlay(g.n,c); }
function vMas(v){
  const hd=el("div",{class:"n4-hdr"},el("div",{class:"n4-lg"},luc("syringe")),el("div",{class:"n4-hd"},el("b",{},"Más"),el("small",{},"Todo lo demás, en orden")));
  const L=logoActual(); if(L){ const im=el("img",{src:L,alt:"Logo"}); hd.firstChild.replaceChildren(im); }
  v.append(hd);
  const camp=S.pacientes.filter(p=>p.escuela&&!p.docente&&edadCampania(p)&&faltanCampania(p,edadCampania(p)).length).length;
  let nal=0; try{ nal=vigAlertas().length; }catch(e){}
  v.append(n4Grupo("Trabajo del día",el("div",{class:"n4-grp"},
    n4Row("scroll-text","Carnet rápido","Foto, captura, PDF, Excel o Word",carnetRapido),
    n4Row("circle-check","Cruzar Acuario y SISA","Qué está completo y qué falta",abrirCruce),
    n4Row("chart-column","Informes","Todo lo que tiene la app",abrirInformes),
    n4Row("file-spreadsheet","Reportes","Excel y PDF",exportarTodo),
    n4Row("school","Escuelas","Campaña escolar",()=>setTab("escuelas"),camp?{t:camp+" faltan",c:"a"}:null),
    n4Row("list-checks","Padrones","Crónicos, escuelas y visitados",abrirPadrones),
    n4Row("building-2","Organismos","Instituciones y contactos",abrirOrganismos),
    n4Row("phone","Contacto","Datos del Centro",abrirContacto),
    n4Row("calculator","Calculadora de esquema","Qué le toca a una edad",calculadoraEsquema))));
  v.append(n4Grupo("Vigilancia y Centro",el("div",{class:"n4-grp"},
    n4Row("activity","Vigilancia","Casos y notificación",abrirVigilancia,nal?{t:nal+(nal===1?" alerta":" alertas"),c:"r"}:null),
    n4Row("layout-dashboard","Sala de situación","Resumen del Centro",abrirSala),
    n4Row("hospital",centroPorId(centroActualId()).corto,"Cambiar de Centro",()=>abrirCentro(false)),
    n4Row("calendar-range","Esquema","Calendario de vacunación",()=>setTab("calendario")))));
  v.append(n4Grupo("Consulta",el("div",{class:"n4-grp"},
    n4Row("scroll-text","Normativas","Circulares y normas",()=>abrirNormas()),
    n4Row("book-marked","Guía de vacunas","Esquemas e intervalos",()=>abrirGuia()),
    n4Row("book-open","Biblioteca (Drive)","Documentos y manuales",abrirBiblioteca),
    n4Row("messages-square","Marco (WhatsApp)","No escribas datos de pacientes",abrirMarcoWA),
    n4RowA("external-link","SISA NomiVac","Registro oficial",ENLACES_FIJOS[0][1]),
    n4RowA("external-link","Acuario SAFESA","Registro oficial",ENLACES_FIJOS[1][1]))));
  v.append(n4Grupo("Aplicación",el("div",{class:"n4-grp"},
    n4Row("database-backup","Respaldos","Copias de seguridad",()=>irADatos("Copia de seguridad")),
    n4Row("shield-check","Seguridad","PIN, huella y usuarios",()=>irADatos("Seguridad y usuarios")),
    n4Row("settings","Configuración","Datos y ajustes",()=>setTab("datos")),
    n4Row("sun-moon","Aspecto","Tocá para cambiar",alternarTema,{t:({auto:"Automático",light:"Claro",dark:"Oscuro",alto:"Alto contraste"})[S.ajustes.tema||"auto"]}),
    n4Row("mic","Micrófonos de dictado",S.ajustes.micros?"Tocá para apagarlos":"Un micrófono en cada campo",()=>{ S.ajustes.micros=!S.ajustes.micros; save(true); toast(S.ajustes.micros?"Micrófonos encendidos: se ven al abrir cada pantalla":"Micrófonos apagados"); document.querySelectorAll(".vozwrap").forEach(w=>{ const i=w.querySelector("input,textarea"); if(i){ w.replaceWith(i); } }); render(); },{t:S.ajustes.micros?"Encendidos":"Apagados"}),
    n4Row("trash-2","Limpiar y papelera","Vaciar por sección y recuperar",abrirLimpieza),
    n4Row("lock","Bloquear ahora","Pide el PIN de nuevo",()=>bloquear()))));
  v.append(el("p",{class:"small muted"},"Versión "+(window.APP_VER||"")+" ",el("button",{class:"btn ghost sm",type:"button",onclick:buscarActualizacion},"Buscar actualización")," · Lo que se registra acá hay que cargarlo también en NomiVac (registro legal)."));
}
function actualizarRed(){ const e=$("#estado-red"); if(!e) return; const on=navigator.onLine!==false; e.className="net "+(on?"on":"off"); e.querySelector("b").textContent=on?"Online":"Offline"; }
addEventListener("online",actualizarRed); addEventListener("offline",actualizarRed);
function actualizarFab(){ const b=$("#fab-badge"); if(!b) return; let n=0; try{ if(VAULT.dk){ const a=alertasStock(); n+=(a.vencidos?1:0)+(a.porvencer?1:0)+(a.poco?1:0); n+=tareasHark().filter(x=>!x.hecho).length; if(paraPasar().length) n++; } }catch(e){} b.hidden=!n; b.textContent=n>9?"9+":String(n); }
function cerrarSheet(){ const sh=$("#sheet"); if(sh) sh.remove(); }
function abrirSheet(titulo,cuerpo){ cerrarSheet();
  const panel=el("div",{class:"sheet-panel",role:"dialog","aria-modal":"true","aria-label":titulo});
  const bar=el("div",{class:"sheet-bar"},el("b",{style:"flex:1;min-width:0"},titulo),el("button",{class:"btn ghost sm",type:"button","aria-label":"Cerrar",onclick:cerrarSheet},"✕"));
  const body=el("div",{class:"sheet-body"},cuerpo);
  panel.append(el("div",{class:"sheet-grab"}),bar,body);
  const sh=el("div",{id:"sheet",class:"sheet"},panel); sh.addEventListener("click",e=>{ if(e.target===sh) cerrarSheet(); });
  let y0=null; bar.addEventListener("touchstart",e=>{ y0=e.touches[0].clientY; },{passive:true}); bar.addEventListener("touchmove",e=>{ if(y0!=null&&e.touches[0].clientY-y0>90){ y0=null; cerrarSheet(); } },{passive:true});
  document.body.append(sh); try{ agregarMicrofonos(sh); }catch(e){} return body; }
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&$("#sheet")&&$("#overlay").hidden) cerrarSheet(); });
function tablasATarjetas(root){ (root||document).querySelectorAll("table").forEach(t=>{ if(t.dataset.tc) return; t.dataset.tc="1"; const ths=[...(t.querySelector("tr")||{children:[]}).children].filter(x=>x.tagName==="TH").map(x=>x.textContent.trim()); if(!ths.length) return; t.classList.add("t-card"); t.querySelectorAll("tr").forEach(tr=>{ [...tr.children].forEach((c,i)=>{ if(c.tagName==="TD"&&ths[i]) c.setAttribute("data-l",ths[i]); }); }); }); }
