/* ===================== FUENTES Y ORDEN DE PRIORIDAD (fijado) =====================
   1) Manual de Vacunación 2025 (Salta): manda siempre (edades, intervalos, recupero de esquemas, grupos de riesgo).
   2) Normativas y calendarios 2026 (carnets unificados oficiales de adultos y de niños/adolescentes, circulares): solo donde actualizan o completan al 2025.
   3) Manuales 2013 / 2011 / 2008: SOLO si el 2025 y las normas 2026 no dicen nada. Cuando se usa uno, se avisa.
   Si dos fuentes chocan, gana la de número más bajo. Cualquier cambio de regla se anota con la fuente y la página. */
const FUENTES_ORDEN="Orden de fuentes: 1) Manual de Vacunación 2025; 2) normativas y calendarios 2026 donde actualizan o completan el 2025; 3) manuales 2013, 2011 y 2008 solo si lo anterior no dice nada (y avisar cuando se use uno).";
/* ===================== CALENDARIO (edad en meses) ===================== */
// tipo: "dosis" (una vez a cierta edad), "anual" (una por año en un rango), "cada10" (refuerzo cada 10 años)
// Fuente: Manual de Vacunación 2025 (Programa de Inmunizaciones, Salta) y Calendario Nacional.
// Campos: edad (meses) · max (meses) · cohorte (le toca desde el 1/1 del año en que cumple N años)
// tras [[id,días]] (intervalo mínimo desde otra dosis) · requiere (sin esa dosis previa no corresponde)
// minDias (edad mínima en días) · maxDias (edad máxima en días) · vigenciaDias (vale solo por ese tiempo)
// omitir(p,ap) (esquema reducido según edad de inicio) · vivo (vacuna a virus vivo)
const conPrimoTetano=ap=>!!(ap.quin1||ap.quin2||ap.quin3||ap.quin_ref||ap.dtp_esc||ap.dt||ap.x_dtpa); // alguna vacuna con tétanos antes (sin registro = no vacunado)
const inicio=(p,ap,id)=>{ const f=ap[id]; return edadMeses(p.nac, f?parseISO(f):hoy); };
const CAL = [
  {id:"bcg", vac:"BCG", dosis:"Única", edad:0, max:83, grupo:"Recién nacido"},
  {id:"hb_rn", vac:"Hepatitis B", dosis:"Recién nacido (antes de las 12 hs)", edad:0, max:1, grupo:"Recién nacido"},
  {id:"neumo1", vac:"Neumococo conjugada", dosis:"1ª", edad:2, max:59, minDias:42, grupo:"2 meses"},
  {id:"quin1", vac:"Quíntuple (pentavalente)", dosis:"1ª", edad:2, max:59, minDias:42, grupo:"2 meses"},
  {id:"ipv1", vac:"IPV (Salk)", dosis:"1ª", edad:2, max:227, minDias:42, grupo:"2 meses"},
  {id:"rota1", vac:"Rotavirus", dosis:"1ª", edad:2, maxDias:104, minDias:42, vivo:"oral", grupo:"2 meses"},
  {id:"mening1", vac:"Meningococo ACWY", dosis:"1ª (o única si empieza después de los 2 años)", edad:3, max:131, minDias:60, nacidoDesde:"2016-10-01", grupo:"3 meses"},
  {id:"neumo2", vac:"Neumococo conjugada", dosis:"2ª", edad:4, max:59, tras:[["neumo1",56]], omitir:(p,ap)=>inicio(p,ap,"neumo1")>=12, grupo:"4 meses"},
  {id:"quin2", vac:"Quíntuple (pentavalente)", dosis:"2ª", edad:4, max:59, tras:[["quin1",28]], grupo:"4 meses"},
  {id:"ipv2", vac:"IPV (Salk)", dosis:"2ª", edad:4, max:227, tras:[["ipv1",28]], grupo:"4 meses"},
  {id:"rota2", vac:"Rotavirus", dosis:"2ª", edad:4, maxDias:182, tras:[["rota1",28]], requiere:"rota1", vivo:"oral", grupo:"4 meses"},
  {id:"mening2", vac:"Meningococo ACWY", dosis:"2ª", edad:5, max:23, tras:[["mening1",56]], nacidoDesde:"2016-10-01", omitir:(p,ap)=>inicio(p,ap,"mening1")>=7, grupo:"5 meses"},
  {id:"quin3", vac:"Quíntuple (pentavalente)", dosis:"3ª", edad:6, max:59, tras:[["quin2",28]], grupo:"6 meses"},
  {id:"ipv3", vac:"IPV (Salk)", dosis:"3ª", edad:6, max:83, tras:[["ipv2",28]], omitir:(p,ap)=>inicio(p,ap,"ipv1")>=84, grupo:"6 meses"},
  {id:"gripe_ninos", vac:"Antigripal", dosis:"Anual (6 a 24 meses: 2 dosis la primera vez)", tipo:"anual", familia:"gripe", edad:6, max:24, grupo:"6 meses"},
  {id:"gripe_primo", vac:"Antigripal", dosis:"2ª dosis (primera vez que se vacuna, hasta 8 años)", especial:"gripe2", familia:"gripe", edad:6, max:107, grupo:"6 meses"},
  {id:"neumo_ref", vac:"Neumococo conjugada", dosis:"Refuerzo", edad:12, max:59, minDias:365, tras:[["neumo2",56],["neumo1",56]], omitir:(p,ap)=>inicio(p,ap,"neumo1")>=24, grupo:"12 meses"},
  {id:"hepa", vac:"Hepatitis A", dosis:"Única", edad:12, minDias:365, nacidoDesde:"2004-01-01", grupo:"12 meses"},
  {id:"tv1", vac:"Triple viral (SRP)", dosis:"1ª", edad:12, minDias:365, nacidoDesde:"1965-01-01", vivo:true, grupo:"12 meses"},
  {id:"varic1", vac:"Varicela", dosis:"1ª", edad:15, minDias:365, nacidoDesde:"2013-10-01", vivo:true, grupo:"15 meses"},
  {id:"mening_ref", vac:"Meningococo ACWY", dosis:"Refuerzo", edad:15, max:131, minDias:365, tras:[["mening2",56],["mening1",56]], requiere:"mening1", nacidoDesde:"2016-10-01", omitir:(p,ap)=>inicio(p,ap,"mening1")>=24, grupo:"15 meses"},
  {id:"quin_ref", vac:"Quíntuple (pentavalente)", dosis:"Refuerzo (15 a 18 meses)", edad:15, vent:3, max:59, minDias:456, tras:[["quin3",182]], grupo:"15 a 18 meses"},
  // Circular 7/2026 (Salta, 11/05/2026): en zonas de riesgo la 1ª dosis pasa de 18 a 12 meses.
  {id:"fa1", vac:"Fiebre amarilla", dosis:"1ª (o única en adultos hasta 59 años)", edad:12, max:719, minDias:365, zona:"fa", vivo:true, grupo:"12 meses"},
  {id:"tv2", vac:"Triple viral (SRP)", dosis:"2ª", edad:60, cohorte:5, tras:[["tv1",28]], nacidoDesde:"1965-01-01", vivo:true, grupo:"Ingreso escolar (año en que cumple 5)",
   // Circular 13/2025 (Salta, 23/12/2025, vigente desde 1/1/2026): nacidos desde el 1/7/2024 reciben la 2ª dosis a los 15 meses (no al ingreso escolar).
   ajuste:p=>p.nac&&p.nac>="2024-07-01"?{edad:15, cohorte:null, minDias:456, dosis:"2ª (15 meses)", grupo:"15 meses"}:null},
  // Nacidos desde 1/7/2024: igual reciben triple viral al ingreso escolar (criterio del vacunatorio, 30/11/2026). La Circular 13/2025 no aclara qué pasa con esa cohorte al ingreso: confirmar cuando salga la norma.
  {id:"tv_esc", vac:"Triple viral (SRP)", dosis:"Ingreso escolar (nacidos desde 1/7/2024; ya tienen la 2ª a los 15 meses)", edad:60, cohorte:5, tras:[["tv2",28]], nacidoDesde:"2024-07-01", vivo:true, grupo:"Ingreso escolar (año en que cumple 5)"},
  {id:"dtp_esc", vac:"Triple bacteriana celular (DTP)", dosis:"Refuerzo", edad:60, cohorte:5, max:83, grupo:"Ingreso escolar (año en que cumple 5)"},
  {id:"ipv_esc", vac:"IPV (Salk)", dosis:"Refuerzo", edad:60, cohorte:5, max:227, tras:[["ipv3",182],["ipv2",182]], grupo:"Ingreso escolar (año en que cumple 5)"},
  {id:"varic2", vac:"Varicela", dosis:"2ª", edad:60, cohorte:5, tras:[["varic1",28]], nacidoDesde:"2013-10-01", vivo:true, grupo:"Ingreso escolar (año en que cumple 5)"},
  {id:"dtpa_rec", vac:"Triple bacteriana acelular (dTpa)", dosis:"Recupero (7 años o más sin refuerzo de ingreso escolar)", edad:84, max:131, cubiertoPor:["dtp_esc"], grupo:"7 a 10 años"},
  {id:"hb_adol", vac:"Hepatitis B", dosis:"1ª (desde 5 años, sin esquema completo)", edad:60, cubiertoPor:["quin3"], grupo:"Hepatitis B (5 años y más, embarazadas, adultos)"},
  {id:"hb2", vac:"Hepatitis B", dosis:"2ª", edad:60, tras:[["hb_adol",28]], requiere:"hb_adol", cubiertoPor:["quin3"], grupo:"Hepatitis B (5 años y más, embarazadas, adultos)"},
  {id:"hb3", vac:"Hepatitis B", dosis:"3ª", edad:60, tras:[["hb2",56],["hb_adol",182]], requiere:"hb2", cubiertoPor:["quin3"], grupo:"Hepatitis B (5 años y más, embarazadas, adultos)"},
  {id:"dtpa11", vac:"Triple bacteriana acelular (dTpa)", dosis:"Refuerzo", edad:132, cohorte:11, max:215, grupo:"11 años (año en que cumple 11)"},
  {id:"vph", vac:"VPH", dosis:"1ª (única hasta los 20 años)", edad:132, cohorte:11, max:323, minDias:3653, nacidoDesdeSexo:{F:"2000-01-01",M:"2006-01-01"}, grupo:"11 años (año en que cumple 11)"},
  {id:"vph2", vac:"VPH", dosis:"2ª (si empezó con 21 años o más)", edad:252, max:335, tras:[["vph",182]], requiere:"vph", omitir:(p,ap)=>inicio(p,ap,"vph")<252||tieneCond(p,"inmuno"), grupo:"11 años (año en que cumple 11)"},
  {id:"vph_i2", vac:"VPH", dosis:"2ª (inmunocomprometidos 10 a 26 años)", cond:"inmuno", edad:120, max:335, tras:[["vph",56]], requiere:"vph", grupo:"11 años (año en que cumple 11)"},
  {id:"vph_i3", vac:"VPH", dosis:"3ª (inmunocomprometidos 10 a 26 años)", cond:"inmuno", edad:120, max:335, tras:[["vph_i2",84],["vph",182]], requiere:"vph_i2", grupo:"11 años (año en que cumple 11)"},
  {id:"mening11", vac:"Meningococo ACWY", dosis:"Única (11 años)", edad:132, cohorte:11, nacidoDesde:"2006-01-01", grupo:"11 años (año en que cumple 11)"},
  {id:"fa_ref", vac:"Fiebre amarilla", dosis:"Refuerzo (si la 1ª fue antes de los 2 años)", edad:132, cohorte:11, max:215, zona:"fa", requiere:"fa1", omitir:(p,ap)=>inicio(p,ap,"fa1")>=24, vivo:true, grupo:"11 años (año en que cumple 11)"},
  {id:"dengue", vac:"Dengue", dosis:"1ª (departamentos priorizados)", edad:180, max:479, zona:"dengue", vivo:true, grupo:"15 a 39 años"},
  {id:"dengue2", vac:"Dengue", dosis:"2ª (3 meses después)", edad:180, zona:"dengue", tras:[["dengue",90]], requiere:"dengue", vivo:true, grupo:"15 a 39 años"},
  {id:"dt", vac:"Doble adultos (dT)", dosis:"Refuerzo cada 10 años", tipo:"cada10", edad:192, cuentan:["dtpa11","dt","dtpa_rec","dt_p1","dt_p2","dt_p3","x_dtpa"], omitir:(p,ap)=>!conPrimoTetano(ap)&&!ap.dt_p3, grupo:"Adultos"},
  {id:"dt_p1", vac:"Doble adultos (dT)", dosis:"1ª (adulto sin antecedente de vacunación)", edad:216, cubiertoPor:["dtpa11","dtpa_rec","dtpa_ps","emb_dtpa","dtpa_conv"], omitir:(p,ap)=>conPrimoTetano(ap), grupo:"Adultos"},
  {id:"dt_p2", vac:"Doble adultos (dT)", dosis:"2ª (1 mes después de la 1ª; sin antecedente de vacunación)", edad:84, tras:[["dt_p1",28],["dtpa_rec",28],["dtpa11",28],["dtpa_ps",28],["emb_dtpa",28],["dtpa_conv",28]], requiereAlguna:["dt_p1","dtpa_rec","dtpa11","dtpa_ps","emb_dtpa","dtpa_conv"], omitir:(p,ap)=>conPrimoTetano(ap), grupo:"Adultos"},
  {id:"dt_p3", vac:"Doble adultos (dT)", dosis:"3ª (6 meses después de la 1ª; sin antecedente de vacunación)", edad:84, tras:[["dt_p2",28],["dt_p1",182],["dtpa_rec",182],["dtpa11",182],["dtpa_ps",182],["emb_dtpa",182],["dtpa_conv",182]], requiere:"dt_p2", omitir:(p,ap)=>conPrimoTetano(ap), grupo:"Adultos"},
  {id:"gripe_65", vac:"Antigripal", dosis:"Anual (65 años y más)", tipo:"anual", familia:"gripe", edad:780, grupo:"65 años y más"},
  {id:"neumo_65", vac:"Neumococo conjugada", dosis:"VCN20 única (65 años y más)", edad:780, grupo:"65 años y más"},
  {id:"gripe_riesgo", vac:"Antigripal", dosis:"Anual (2 a 64 años con factor de riesgo)", tipo:"anual", familia:"gripe", cond:"riesgo", edad:24, max:779, grupo:"Factores de riesgo"},
  {id:"neumo20_r", vac:"Neumococo conjugada", dosis:"VCN20 única (5 a 64 años con factor de riesgo)", cond:"riesgo_neumo", edad:60, max:779, grupo:"Factores de riesgo"},
  {id:"hepa_r1", vac:"Hepatitis A", dosis:"1ª (grupo de riesgo)", cond:"hepa_riesgo", edad:12, cubiertoPor:["hepa"], grupo:"Factores de riesgo"},
  {id:"hepa_r2", vac:"Hepatitis A", dosis:"2ª (grupo de riesgo, 6 meses después)", cond:"hepa_riesgo", edad:12, tras:[["hepa_r1",182],["hepa",182]], requiereAlguna:["hepa","hepa_r1"], grupo:"Factores de riesgo"},
  {id:"gripe_ps", vac:"Antigripal", dosis:"Anual (personal de salud)", tipo:"anual", familia:"gripe", cond:"personal_salud", edad:192, grupo:"Personal de salud"},
  {id:"dtpa_ps", vac:"Triple bacteriana acelular (dTpa)", dosis:"Cada 5 años (personal que atiende menores de 1 año)", tipo:"cada10", meses:60, cond:"ps_lactantes", edad:192, cuentan:["dtpa_ps"], grupo:"Personal de salud"},
  {id:"gripe_estr", vac:"Antigripal", dosis:"Anual (personal estratégico / seguridad)", tipo:"anual", familia:"gripe", cond:"estrategico", edad:192, grupo:"Personal esencial / estratégico"},
  {id:"dtpa_conv", vac:"Triple bacteriana acelular (dTpa)", dosis:"Única (conviviente de prematuro menor de 1500 g)", cond:"conv_prematuro", edad:192, vigenciaDias:365, grupo:"Convivientes"},
  {id:"emb_dtpa", vac:"Triple bacteriana acelular (dTpa)", dosis:"Cada embarazo (desde sem. 20)", cond:"embarazada", edad:0, vigenciaDias:300, grupo:"Embarazo"},
  {id:"emb_gripe", vac:"Antigripal", dosis:"En el embarazo (cualquier trimestre)", cond:"embarazada", familia:"gripe", edad:0, vigenciaDias:300, grupo:"Embarazo"},
  {id:"emb_vsr", vac:"VSR (virus sincicial)", dosis:"Sem. 32 a 36,6", cond:"embarazada", edad:0, vigenciaDias:300, grupo:"Embarazo"},
  {id:"puerp_gripe", vac:"Antigripal", dosis:"Puerperio (hasta 10 días, si no la recibió embarazada)", cond:"puerpera", familia:"gripe", cubiertoPor:["emb_gripe"], edad:0, vigenciaDias:300, grupo:"Puerperio"},
  {id:"hb_ps1", vac:"Hepatitis B", dosis:"1ª (personal de salud, esquema 0-1-6 meses)", cond:"personal_salud", edad:192, cubiertoPor:["hb_adol"], grupo:"Personal de salud"},
  {id:"hb_ps2", vac:"Hepatitis B", dosis:"2ª (personal de salud, 1 mes después)", cond:"personal_salud", edad:192, tras:[["hb_ps1",28],["hb_adol",28]], requiereAlguna:["hb_ps1","hb_adol"], cubiertoPor:["hb2"], grupo:"Personal de salud"},
  {id:"hb_ps3", vac:"Hepatitis B", dosis:"3ª (personal de salud, 6 meses después de la 1ª)", cond:"personal_salud", edad:192, tras:[["hb_ps2",56],["hb2",56],["hb_ps1",182],["hb_adol",182]], requiereAlguna:["hb_ps2","hb2"], cubiertoPor:["hb3"], grupo:"Personal de salud"},
  {id:"tv_ps1", vac:"Triple viral (SRP)", dosis:"1ª (personal de salud, 2 dosis en total)", cond:"personal_salud", edad:192, cubiertoPor:["tv1"], vivo:true, grupo:"Personal de salud"},
  {id:"tv_ps2", vac:"Triple viral (SRP)", dosis:"2ª (personal de salud, 1 mes después)", cond:"personal_salud", edad:192, tras:[["tv_ps1",28],["tv1",28]], requiereAlguna:["tv_ps1","tv1"], cubiertoPor:["tv2"], vivo:true, grupo:"Personal de salud"},
  {id:"dv_ps1", vac:"Doble viral (SR)", dosis:"1ª (personal de salud, si no hay triple viral)", cond:"personal_salud", edad:192, cubiertoPor:["tv1","tv_ps1","x_sr1"], omitir:()=>true, vivo:true, grupo:"Personal de salud"},
  {id:"dv_ps2", vac:"Doble viral (SR)", dosis:"2ª (personal de salud, 1 mes después)", cond:"personal_salud", edad:192, tras:[["dv_ps1",28],["tv1",28],["tv_ps1",28],["x_sr1",28]], requiereAlguna:["dv_ps1","tv1","tv_ps1","x_sr1"], cubiertoPor:["tv2","tv_ps2","x_sr2"], omitir:()=>true, vivo:true, grupo:"Personal de salud"},
  {id:"puerp_tv", vac:"Triple viral (SRP)", dosis:"Única en puerperio o post aborto (si no tiene 2 dosis SR)", cond:"puerpera", edad:0, cubiertoPor:["tv2","tv_ps2","x_sr2"], vivo:true, grupo:"Puerperio"},
  {id:"puerp_dv", vac:"Doble viral (SR)", dosis:"Única en puerperio o post aborto (si no hay triple viral)", cond:"puerpera", edad:0, cubiertoPor:["tv2","tv_ps2","x_sr2","puerp_tv"], omitir:()=>true, vivo:true, grupo:"Puerperio"},
];

/* ===================== CONDICIONES DEL PACIENTE ===================== */
// Cada factor dice qué vacunas indica: g = antigripal (2 a 64 años), n = neumococo VCN20 (5 a 64 años), a = hepatitis A 2 dosis.
const RIESGOS=[["diabetes","Diabetes","gn"],["respiratoria","Enfermedad respiratoria crónica (EPOC, asma moderada/grave…)","gn"],["cardiaca","Enfermedad cardíaca (insuficiencia, coronaria, valvulopatía, congénita)","gn"],
  ["renal","Insuficiencia renal crónica (diálisis o próxima a diálisis)","gn"],["inmuno","Inmunodepresión (VIH, oncológico, trasplante, asplenia, corticoides altas dosis)","gna"],["obesidad","Obesidad mórbida (IMC mayor a 40)","g"],
  ["neuro","Enf. neuromuscular, retraso madurativo grave o síndrome genético","g"],["hepatica","Enfermedad hepática crónica","na"],["fistula","Fístula de LCR o implante coclear","n"],["hemofilia","Hemofilia","a"],
  ["hta","Hipertensión arterial",""],["hipotiroidismo","Hipotiroidismo",""],["hipertiroidismo","Hipertiroidismo",""],["otra","Otra enfermedad crónica",""]];
const GRUPOS_P=[["puerpera","Puérpera"],["personal_salud","Personal de salud"],["ps_lactantes","Personal de salud que atiende menores de 1 año"],["estrategico","Personal esencial / estratégico / seguridad"],
  ["manipula","Manipula alimentos, limpieza en salud/educación o cloacas"],["conv_prematuro","Conviviente de prematuro menor de 1500 g (hasta 6 meses)"]];
const riesgoIndica=(p,letra)=>(p.riesgos||[]).some(x=>{const r=RIESGOS.find(y=>y[0]===x); return r&&r[2].includes(letra);});
function tieneCond(p,k){
  if(k==="embarazada") return !!p.embarazada;
  if(k==="riesgo") return riesgoIndica(p,"g");
  if(k==="riesgo_neumo") return riesgoIndica(p,"n");
  if(k==="hepa_riesgo") return riesgoIndica(p,"a")||(p.grupos||[]).includes("manipula");
  if(k==="inmuno") return (p.riesgos||[]).includes("inmuno");
  if(k==="personal_salud") return (p.grupos||[]).includes("personal_salud")||(p.grupos||[]).includes("ps_lactantes");
  return !!(p.grupos||[]).includes(k);
}
function etiquetasCond(p){ const out=[]; if(p.embarazada) out.push("Embarazada"); (p.grupos||[]).forEach(k=>{const g=GRUPOS_P.find(x=>x[0]===k); if(g) out.push(g[1]);});
  (p.riesgos||[]).forEach(k=>{const r=RIESGOS.find(x=>x[0]===k); if(r) out.push(r[1].split(" (")[0]);}); if(p.riesgoOtro) out.push(p.riesgoOtro); return out; }

/* ===================== DATOS ===================== */
const KEY="vacunatorio_tc_v1";
let S = {pacientes:[], visitas:[], lotes:[], ajustes:{fa:false, dengue:false}, pinHash:null};
const hoy = new Date(); hoy.setHours(0,0,0,0);

/* load() y save() están en la BÓVEDA (más abajo): los datos se guardan cifrados. */
const uid=()=>{ try{ if(crypto.randomUUID) return crypto.randomUUID(); }catch(e){} return Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4)+Math.random().toString(36).slice(2,8); };

function ejemplos(){
  const y=hoy.getFullYear();
  const d=(meses)=>{const x=new Date(hoy); x.setMonth(x.getMonth()-meses); return iso(x);};
  const p=(ap,no,dni,meses,extra={})=>Object.assign({id:uid(),apellido:ap,nombre:no,dni,nac:d(meses),sexo:"",domicilio:"Tres Cerritos",telefono:"",escuela:"",curso:"",embarazada:false,aplicadas:{},ejemplo:true},extra);
  const a=(ids,meses)=>{const o={}; ids.forEach(i=>o[i]=d(meses)); return o;};
  return [
    p("EJEMPLO Gómez","Lucía","50111222",5,{aplicadas:a(["bcg","hb_rn","neumo1","quin1","ipv1","rota1","mening1"],2)}),
    p("EJEMPLO Ríos","Mateo","49888777",14,{aplicadas:a(["bcg","hb_rn","neumo1","quin1","ipv1","rota1","mening1","neumo2","quin2","ipv2","rota2","mening2","quin3","ipv3"],7)}),
    p("EJEMPLO Flores","Valentina","47555444",64,{escuela:"Escuela N° 0000 (ejemplo)",curso:"1° grado A",aplicadas:a(["bcg","hb_rn","neumo1","quin1","ipv1","rota1","mening1","neumo2","quin2","ipv2","rota2","mening2","quin3","ipv3","neumo_ref","hepa","tv1","varic1","mening_ref","quin_ref"],40)}),
    p("EJEMPLO Cruz","Benjamín","47333222",66,{escuela:"Escuela N° 0000 (ejemplo)",curso:"1° grado A",aplicadas:Object.assign(a(["bcg","hb_rn","neumo1","quin1","ipv1","rota1","mening1","neumo2","quin2","ipv2","rota2","mening2","quin3","ipv3","neumo_ref","hepa","tv1","varic1","mening_ref","quin_ref"],40),a(["tv2","dtp_esc","ipv_esc","varic2"],2))}),
    p("EJEMPLO Mamaní","Sofía","45222111",134,{escuela:"Escuela N° 0000 (ejemplo)",curso:"6° grado B",aplicadas:a(["bcg","hb_rn","quin1","quin2","quin3","tv1","tv2"],100)}),
    p("EJEMPLO Vargas","Rosa","10999888",820,{aplicadas:{dt:d(150)}}),
    p("EJEMPLO López","Carla","38777666",360,{embarazada:true,aplicadas:{dt:d(40)}}),
  ];
}

/* ===================== FECHAS ===================== */
function iso(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function parseISO(s){ if(!s) return null; const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s); if(!m) return null; return new Date(+m[1],+m[2]-1,+m[3]); }
function fmt(s){ const d=parseISO(s); return d? String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0")+"/"+d.getFullYear() : "—"; }
function addMonths(d,n){ const x=new Date(d); x.setMonth(x.getMonth()+n); return x; }
function edadMeses(nac,ref=hoy){ const d=parseISO(nac); if(!d) return null; let m=(ref.getFullYear()-d.getFullYear())*12+(ref.getMonth()-d.getMonth()); if(ref.getDate()<d.getDate()) m--; return m; }
function edadTexto(m){ if(m==null) return "sin fecha"; if(m<24) return m+(m===1?" mes":" meses"); return Math.floor(m/12)+" años"; }
// Fecha desde Excel/CSV: dd/mm/aaaa, aaaa-mm-dd, número de serie de Excel o Date
function fechaDesde(v){
  if(v==null||v==="") return "";
  if(v instanceof Date && !isNaN(v)) return iso(v);
  if(typeof v==="number"){ const d=new Date(Math.round((v-25569)*86400000)); return iso(new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())); }
  const s=String(v).trim();
  if(/^\d{8}$/.test(s)) return iso(new Date(+s.slice(4),+s.slice(2,4)-1,+s.slice(0,2)));
  let m=/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/.exec(s);
  if(m){ let y=+m[3]; if(y<100) y+= (y>(hoy.getFullYear()%100)?1900:2000); return iso(new Date(y,+m[2]-1,+m[1])); }
  m=/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/.exec(s);
  if(m) return iso(new Date(+m[1],+m[2]-1,+m[3]));
  return "";
}

/* ===================== CÁLCULO DE FALTANTES ===================== */
// estados: ok, atrasada, pendiente, proxima, futura, fuera, nocorresponde
function addDias(d,n){ const x=new Date(d); x.setDate(x.getDate()+n); return x; }
function dosisGripe(p){ // fechas distintas de antigripal aplicadas (historial + última de cada regla)
  const ids=CAL.filter(x=>x.familia==="gripe").map(x=>x.id); const s=new Set();
  (p.historial||[]).forEach(h=>{ if(ids.includes(h.dosis)&&h.fecha) s.add(h.fecha); });
  ids.forEach(k=>{ const f=(p.aplicadas||{})[k]; if(f) s.add(f); });
  return [...s].sort();
}
// Algunas reglas cambian según la fecha de nacimiento (ej.: 2ª triple viral a los 15 meses para nacidos desde 1/7/2024).
function reglaPara(p,r){ if(!r||!r.ajuste||!p) return r; const x=r.ajuste(p); return x?Object.assign({},r,x):r; }
function estadoDosis(p,r){
  r=reglaPara(p,r);
  const m=edadMeses(p.nac); if(m==null) return {e:"nocorresponde"};
  if(r.cond && !tieneCond(p,r.cond)) return {e:"nocorresponde"};
  if(r.zona && !S.ajustes[r.zona]) return {e:"nocorresponde"};
  const nac=parseISO(p.nac), nacY=nac.getFullYear();
  if(r.nacidoDesde && p.nac<r.nacidoDesde) return {e:"nocorresponde"};
  if(r.nacidoDesdeSexo){ const lim=r.nacidoDesdeSexo[p.sexo]||r.nacidoDesdeSexo.M; if(p.nac<lim) return {e:"nocorresponde"}; }
  const ap=p.aplicadas||{};
  const vigente=(k)=>{ const f=parseISO(ap[k]); if(!f) return false; return !r.vigenciaDias || (hoy-f)/86400000<=r.vigenciaDias; };
  if(r.tipo==="anual"){
    if(m<r.edad || (r.max!=null && m>r.max)) return {e:"nocorresponde"};
    const ids=r.familia?CAL.filter(x=>x.familia===r.familia).map(x=>x.id):[r.id];
    const f=ids.map(k=>parseISO(ap[k])).filter(Boolean).sort((a,b)=>b-a)[0]; if(f && f.getFullYear()===hoy.getFullYear()) return {e:"ok",f:iso(f)};
    return {e:"pendiente"};
  }
  if(r.tipo==="cada10"){
    if(m<r.edad||(r.omitir&&r.omitir(p,ap))) return {e:"nocorresponde"};
    const meses=r.meses||120;
    const fechas=(r.cuentan||[r.id]).map(k=>parseISO(ap[k])).filter(Boolean).sort((a,b)=>b-a);
    if(fechas[0] && addMonths(fechas[0],meses)>hoy) return {e:"ok",f:iso(fechas[0]),vence:iso(addMonths(fechas[0],meses))};
    return {e:fechas[0]?"atrasada":"pendiente"};
  }
  if(r.especial==="gripe2"){ // primovacunación: 2 dosis separadas 4 semanas (6-24 meses, o hasta 8 años con factor de riesgo)
    if(ap[r.id] && parseISO(ap[r.id]).getFullYear()===hoy.getFullYear()) return {e:"ok",f:ap[r.id]};
    if(m<r.edad||m>r.max||(m>24&&!tieneCond(p,"riesgo"))) return {e:"nocorresponde"};
    const fs=dosisGripe(p); if(fs.length!==1||parseISO(fs[0]).getFullYear()!==hoy.getFullYear()) return {e:"nocorresponde"};
    const due=addDias(parseISO(fs[0]),28); if(due>hoy){ return {e:(due-hoy)/86400000<=30?"proxima":"futura",due:iso(due)}; }
    return {e:"pendiente",due:iso(due)};
  }
  if(r.cond||r.vigenciaDias){
    if(ap[r.id] && vigente(r.id)) return {e:"ok",f:ap[r.id]};
    if(r.cubiertoPor&&r.cubiertoPor.some(vigente)) return {e:"ok",cubierto:true};
  } else {
    if(ap[r.id]) return {e:"ok",f:ap[r.id]};
    if(r.cubiertoPor && r.cubiertoPor.some(k=>ap[k])) return {e:"ok",cubierto:true};
  }
  if(r.requiere && !ap[r.requiere]) return {e:"nocorresponde"};
  if(r.requiereAlguna && !r.requiereAlguna.some(k=>ap[k])) return {e:"nocorresponde"};
  if(r.omitir && r.omitir(p,ap)) return {e:"nocorresponde"};
  let due = r.cohorte!=null ? new Date(nacY+r.cohorte,0,1) : addMonths(nac,r.edad);
  if(r.minDias){ const md=addDias(nac,r.minDias); if(md>due) due=md; }
  (r.tras||[]).forEach(([k,d])=>{ const f=parseISO(ap[k]); if(f){ const x=addDias(f,d); if(x>due) due=x; } });
  if(r.maxDias!=null && (hoy-nac)/86400000>r.maxDias) return {e:"fuera"};
  if(r.max!=null && m>r.max) return {e:"fuera"};
  if(due>hoy){ const dias=(due-hoy)/86400000; return {e: dias<=30?"proxima":"futura", due:iso(due)}; }
  if(r.cond) return r.tras? {e:"pendiente",due:iso(due)} : {e:"pendiente"};
  // Oportuna (regular) hasta el final de su ventana; después es atrasada. Dosis por cohorte (ingreso escolar, 11 años): todo el año en que cumple la edad. Resto: 1 mes de margen (o r.vent meses).
  let fin=addMonths(due,r.vent!=null?r.vent:1); if(r.cohorte!=null){ const finAnio=new Date(nacY+r.cohorte+1,0,1); if(finAnio>fin) fin=finAnio; }
  return {e: fin<=hoy ? "atrasada":"pendiente", due:iso(due)};
}
function resumen(p){
  const out={atrasada:[],pendiente:[],proxima:[],ok:0};
  const fam=new Set();
  CAL.forEach(r=>{ const s=estadoDosis(p,r); if(s.e==="ok") out.ok++; else if(out[s.e]){ if(r.familia&&r.tipo==="anual"){ if(fam.has(r.familia)) return; fam.add(r.familia); } out[s.e].push(r); } });
  out.faltan=out.atrasada.length+out.pendiente.length;
  return out;
}
const nombreCompleto=p=>(p.apellido||"").toUpperCase()+", "+(p.nombre||"");
/* ID propio para quienes no tienen DNI (SD-0001, SD-0002…). Se asigna solo, no se repite y se conserva aunque después se cargue el DNI real. */
const docTxt=p=>p.dni?"DNI "+p.dni:(p.idInt?"ID "+p.idInt+" (sin DNI)":"");
const idBusq=p=>p.idInt?(p.idInt+" "+String(p.idInt).replace(/\W/g,"")):"";
function normalizarIds(){ if(!S||!S.pacientes) return 0; let max=0; const falta=[]; const b=window.__invBase;
  for(const p of S.pacientes){ const m=/^SD-(\d+)$/.exec(p.idInt||""); if(m) max=Math.max(max,+m[1]); }
  for(const p of S.pacientes){ if(p.ejemplo||p.dni||p.idInt) continue; if(b&&b.pa&&b.pa.has(p.id)) continue; falta.push(p); }
  falta.forEach(p=>{ p.idInt="SD-"+String(++max).padStart(4,"0"); }); return falta.length; }
const corto=r=>r.vac+" "+r.dosis;

/* ===================== UI GENERAL ===================== */
const $=s=>document.querySelector(s);
function el(tag,attrs={},...kids){ const e=document.createElement(tag); for(const[k,v] of Object.entries(attrs)){ if(k==="class") e.className=v; else if(k.startsWith("on")) e.addEventListener(k.slice(2),v); else if(v!==false && v!=null) e.setAttribute(k,v===true?"":v); } kids.flat().forEach(k=>{ if(k==null||k===false) return; e.append(k.nodeType?k:document.createTextNode(String(k))); }); return e; }
function toast(t){ toast._u=Date.now(); const x=$("#toast"); x.textContent=t; x.hidden=false; clearTimeout(toast._t); toast._t=setTimeout(()=>x.hidden=true,2800); }
let TAB="pendientes", filtro="", filtroPend="todos";
function setTab(t){ TAB=t; const nt=(t==="escuelas"||t==="calendario")?"mas":t; document.querySelectorAll("nav.tabs button").forEach(b=>b.setAttribute("aria-current", b.dataset.tab===nt?"true":"false")); render(); window.scrollTo(0,0); }
document.querySelectorAll("nav.tabs button").forEach(b=>b.addEventListener("click",()=>setTab(b.dataset.tab)));

let ROL="admin"; const esAdmin=()=>ROL==="admin";
function aplicarRol(){ if(ROL!=="invitado") return; document.querySelectorAll(".btn.danger").forEach(b=>b.remove()); }
new MutationObserver(()=>aplicarRol()).observe(document.documentElement,{childList:true,subtree:true});
function render(){
  const v=$("#view"); v.replaceChildren(); v.classList.remove("entra"); void v.offsetWidth; v.classList.add("entra");
  if(TAB==="escuelas"||TAB==="calendario") v.append(el("button",{class:"btn ghost sm",type:"button",style:"align-self:flex-start",onclick:()=>setTab("mas")},"← Más"));
  ({pendientes:vPendientes,pacientes:vPacientes,escuelas:vEscuelas,datos:vDatos,visitas:vVisitas,calendario:vCalendario,mas:vMas})[TAB](v);
  tablasATarjetas(v); actualizarFab();
  $("#sub").textContent = S.pacientes.length+" pacientes · Vacunatorio";
  const sp=$("#splash"); if(sp&&!sp.dataset.saliendo){ sp.dataset.saliendo="1"; setTimeout(()=>{ sp.classList.add("fuera"); setTimeout(()=>sp.remove(),600); },Math.max(0,900-performance.now())); }
}
function avisoEjemplos(v){
  if(S.pacientes.some(p=>p.ejemplo)) v.append(el("div",{class:"note"},"Estos son pacientes de EJEMPLO para que veas cómo funciona. Cuando cargues los tuyos, borralos desde la pestaña Registro."));
}

// Semáforo: 🟥 atrasada · 🟨 le toca ahora · 🟩 al día
function filaAtencion(p,r){
  r=r||resumen(p); const sem=r.atrasada.length?"🟥":r.pendiente.length?"🟨":"🟩"; const falta=[...r.atrasada,...r.pendiente][0];
  return el("div",{class:"row",style:"cursor:default;align-items:stretch;gap:10px"},
    el("button",{class:"main",style:"all:unset;flex:1;cursor:pointer;min-height:48px",onclick:()=>abrirPaciente(p.id)},
      el("div",{class:"name"},sem+" "+nombreCompleto(p)),
      el("div",{class:"small muted"},[edadTexto(edadMeses(p.nac)),docTxt(p)||null].filter(Boolean).join(" · ")),
      falta?el("div",{class:"small",style:"font-weight:700"},"Le falta: "+corto(falta)+(r.faltan>1?" y "+(r.faltan-1)+" más":"")):null),
    el("button",{class:"btn sm",style:"min-height:48px;min-width:96px;align-self:center",onclick:()=>vacunarVarias(p)},"Registrar dosis"));
}
function filaPaciente(p, sub){
  const r=resumen(p);
  const cls=r.atrasada.length?"bad":r.pendiente.length?"warn":"ok";
  const chips=[...r.atrasada.map(x=>el("span",{class:"chip bad"},corto(x))),...r.pendiente.map(x=>el("span",{class:"chip warn"},corto(x))),...r.proxima.map(x=>el("span",{class:"chip"},"Pronto: "+corto(x)))];
  return el("button",{class:"row",onclick:()=>abrirPaciente(p.id)},
    el("div",{class:"main"},
      el("div",{class:"name"},nombreCompleto(p)),
      el("div",{class:"small muted"},[edadTexto(edadMeses(p.nac)), docTxt(p)||null, sub].filter(Boolean).join(" · ")),
      chips.length?el("div",{class:"chips"},chips.slice(0,6), chips.length>6?el("span",{class:"chip"},"+"+(chips.length-6)):null):null),
    el("span",{class:"badge "+cls, title:"Vacunas que faltan"}, r.faltan||"✓"));
}

/* ===================== PESTAÑA: FALTAN ===================== */
function vPendientes(v){
  const res=S.pacientes.map(p=>({p,r:resumen(p)}));
  const atr=res.filter(x=>x.r.atrasada.length).length;
  const pen=res.filter(x=>!x.r.atrasada.length&&x.r.pendiente.length).length;
  const al=res.filter(x=>!x.r.faltan).length;
  const hoyISO=iso(hoy); let dosisHoy=0; S.pacientes.forEach(p=>(p.historial||[]).forEach(h=>{ if(h.fecha===hoyISO) dosisHoy++; }));
  const visHoy=(S.visitas||[]).filter(x=>x.fecha===hoyISO).length;
  const volver=(S.visitas||[]).filter(x=>x.resultado==="volver").length;
  const sugs=el("div",{class:"sugs"});
  const dniIn=el("input",{id:"buscar-dni",type:"search",placeholder:"DNI, apellido o nombre",autocomplete:"off",oninput:()=>{
    const q=norm(dniIn.value); sugs.replaceChildren(); if(q.length<2) return; const d=q.replace(/\D/g,"");
    const hit=S.pacientes.filter(p=>d?String(p.dni||"").startsWith(d):norm(p.apellido+" "+p.nombre+" "+p.nombre+" "+p.apellido+" "+idBusq(p)).includes(q)).slice(0,6);
    hit.forEach(p=>sugs.append(el("div",{class:"card",style:"padding:8px;display:flex;flex-direction:column;gap:6px"},filaPaciente(p),
      el("div",{class:"toolbar"},el("button",{class:"btn sm",type:"button",style:"min-height:44px",onclick:()=>vacunarVarias(p)},"💉 Vacuna"),el("button",{class:"btn ghost sm",type:"button",style:"min-height:44px",onclick:()=>nuevaVisita(null,p)},"📍 Visita"),el("button",{class:"btn ghost sm",type:"button",style:"min-height:44px",onclick:()=>abrirPaciente(p.id)},"Ver ficha")))));
    if(!hit.length) sugs.append(el("div",{class:"card",style:"display:flex;flex-direction:column;gap:8px"},el("div",{class:"name"},"No está cargado"+(d?" (DNI "+d+")":"")),el("div",{class:"toolbar"},d?el("button",{class:"btn",type:"button",style:"min-height:48px",onclick:()=>altaYSeguir(d,"")},"Cargarlo y vacunar"):null,el("button",{class:"btn ghost",type:"button",style:"min-height:48px",onclick:()=>editarPaciente(null,d?{dni:d}:{})},"Cargar solo sus datos"))));
  }});
  const buscar=e=>{ e.preventDefault(); const q=dniIn.value.trim().toLowerCase(); if(!q) return; const d=q.replace(/\D/g,"");
    const hit=S.pacientes.filter(p=>(d&&p.dni===d)||(!d&&norm(p.apellido+" "+p.nombre+" "+idBusq(p)).includes(norm(q))));
    if(hit.length===1) abrirPaciente(hit[0].id); else if(hit.length>1){ filtro=q; setTab("pacientes"); } else { editarPaciente(null,d?{dni:d}:{}); toast("No está cargado: completá sus datos"); } };
  const nPasar=paraPasar().length;
  // ---- Panel de inicio
  const L=logoActual(); const fechaLarga=hoy.toLocaleDateString("es-AR",{weekday:"long",day:"numeric",month:"long"});
  const hora=new Date().getHours(); const saludo=hora<12?"Buen día":hora<20?"Buenas tardes":"Buenas noches";
  const A=anioCampania(); const campF=S.pacientes.filter(p=>p.escuela&&!p.docente&&edadCampania(p)&&faltanCampania(p,edadCampania(p)).length).length;
  const mes=iso(hoy).slice(0,7); let dosisMes=0; S.pacientes.forEach(p=>(p.historial||[]).forEach(h=>{ if(h.fecha&&h.fecha.slice(0,7)===mes) dosisMes++; }));
  const hl=el("div",{class:"hlogo"}); if(L) hl.append(el("img",{src:L,alt:"Logo del Centro de Salud N° 41"})); else hl.innerHTML=APP_LOGO;
  v.append(el("section",{class:"hero","aria-label":"Resumen"},
    el("div",{class:"hrow"},hl,el("div",{},el("h2",{},saludo+(S.ajustes.vacunador?", "+S.ajustes.vacunador.split(" ")[0]:"")),el("p",{},fechaLarga.charAt(0).toUpperCase()+fechaLarga.slice(1)+" · Vacunatorio del CS N° 41"))),
    el("div",{class:"kpis"},
      el("button",{class:"kpi"+(atr?" alerta":""),onclick:()=>{filtroPend="todos";document.getElementById("f-pend")?.scrollIntoView({behavior:"smooth"});}},el("b",{},atr),el("span",{},"con vacunas atrasadas")),
      el("button",{class:"kpi",onclick:()=>setTab("datos")},el("b",{},dosisHoy),el("span",{},"dosis aplicadas hoy ("+dosisMes+" en el mes)")),
      el("button",{class:"kpi"+(campF?" alerta":""),onclick:()=>{ESC.vista="alumnos";ESC.estado="faltan";setTab("escuelas");}},el("b",{},campF),el("span",{},"alumnos sin vacunar (campaña "+A+")")),
      el("button",{class:"kpi",onclick:()=>setTab("pacientes")},el("b",{},S.pacientes.filter(p=>!p.ejemplo).length),el("span",{},"pacientes en el padrón")))));
  v.append(el("form",{class:"card",onsubmit:buscar},el("h3",{style:"margin:0 0 4px"},"🔎 Buscar paciente"),el("p",{class:"small muted",style:"margin:0 0 8px"},"Escribí el DNI, el apellido o el nombre. Paciente encontrado → 💉 vacuna, 📍 visita o su ficha."),el("div",{class:"toolbar",style:"flex-wrap:nowrap"},dniIn,el("button",{class:"btn",type:"submit","aria-label":"Buscar"},"Buscar"),el("button",{class:"btn ghost",type:"button",onclick:()=>editarPaciente(null),"aria-label":"Nuevo paciente"},"+ Nuevo")),sugs));
  if(!L) v.append(el("button",{class:"logo-cta",style:"font:inherit;color:var(--ink);text-align:left;cursor:pointer",onclick:pedirLogo},el("div",{},el("b",{},"Subí el logo del centro de salud"),el("div",{class:"small muted"},"Tocá acá y elegí la imagen del logo del CS N° 41. Aparece arriba, al abrir la app y en el carnet."))));
  const IC={vac:'<path d="M14 4l6 6M17 7l-9 9-3 1 1-3 9-9M10 10l4 4M4 20l2-2"/>',per:'<circle cx="10" cy="8" r="3.5"/><path d="M3 20c.8-3.6 3.6-5.5 7-5.5"/><path d="M18 14v6M15 17h6"/>',esc:'<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11.5V16c1.5 1.5 3 2 5 2s3.5-.5 5-2v-4.5"/>',map:'<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',cam:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',xls:'<path d="M12 3v12m0 0l-4-4m4 4l4-4"/><path d="M4 17v3h16v-3"/>',ext:'<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v6H4V6h6"/>',pas:'<path d="M4 12a8 8 0 0 1 14-5l2-2v6h-6l2-2a5 5 0 1 0 1 6"/>'};
  const ico=(k,bg)=>{ const sp=el("span",{class:"ti",style:"background:"+bg}); sp.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+IC[k]+'</svg>'; return sp; };
  const tile=(k,bg,t,fn)=>el("button",{class:"tile",onclick:fn},ico(k,bg),t);
  const tileA=(k,bg,t,u)=>el("a",{class:"tile",href:u,target:"_blank",rel:"noopener noreferrer"},ico(k,bg),t);
  const camIn=el("input",{type:"file",accept:"image/*",capture:"environment",hidden:true,onchange:async e=>{ const f=e.target.files[0]; e.target.value=""; if(!f) return; const a=await guardarAdjunto(f,"","","Foto desde el inicio"); if(a){ ESC.vista="planillas"; setTab("escuelas"); toast("Foto guardada en Planillas"); } }});
  v.append(el("div",{class:"pais mas"},
    tileMas("vac","Aplicar vacuna",()=>flujoRegistro()),
    tileMas("tur","Turnos",abrirTurnos),
    tileMas("pac","Pacientes",()=>setTab("pacientes")),
    tileMas("reg","Registros",()=>{ setTab("datos"); setTimeout(()=>document.querySelector("#reg-dia")?.scrollIntoView(),50); }),
    tileMas("stk","Stock",abrirStock),
    tileMas("fri","Cadena de frío",abrirFrio),
    tileMas("inf","Informes",abrirInforme),
    tileMas("rep","Reportes",exportarTodo),
    tileMas("cfg","Configuración",()=>setTab("datos")),
    tileMas("seg","Seguridad",()=>irADatos("Seguridad y usuarios")),
    tileMas("avi","Avisos",abrirAvisos),
    tileMas("con","Contacto",abrirContacto)));
  v.append(el("div",{class:"tiles"},
    tile("per","linear-gradient(135deg,#7a3fd1,#5b2bb0)","Nuevo paciente",()=>editarPaciente(null)),
    tile("xls","linear-gradient(135deg,#7a3fd1,#4b2a9c)","Cargar desde foto",()=>dialogoCargaArchivo()),
    tile("esc","linear-gradient(135deg,#0e9f8f,#0b7a6e)","Alumno",()=>formAlumno(null)),
    tile("map","linear-gradient(135deg,#e0532c,#bf3b18)","Visita",()=>nuevaVisita(null)),
    tile("cam","linear-gradient(135deg,#2a7bd6,#1a5fae)","Cámara",()=>camIn.click()),
    tile("vac","linear-gradient(135deg,#5b4bb5,#43368f)","Consultas",()=>abrirAsistente()),
    tileA("ext","linear-gradient(135deg,#334a66,#1d2f45)","SISA NomiVac",ENLACES_FIJOS[0][1]),
    tileA("ext","linear-gradient(135deg,#0b8fb0,#086f8a)","Acuario",ENLACES_FIJOS[1][1]),camIn));
  { const pc=panelCompletar(); if(pc) v.append(pc); }
  v.append(panelCohortes(),panelCampanias());
  { const qi=el("input",{type:"search",placeholder:"¿Qué le toca a un nene de 5 años?",enterkeyhint:"search",style:"flex:1;min-height:46px"});
    const fq=el("form",{class:"toolbar",style:"flex-wrap:nowrap"},qi,el("button",{class:"btn",type:"submit"},"Preguntar"));
    fq.addEventListener("submit",e=>{ e.preventDefault(); abrirAsistente(qi.value.trim()); });
    v.append(el("div",{class:"card ask"},el("div",{class:"toolbar",style:"justify-content:space-between"},el("h3",{style:"margin:0"},"💬 Consultas sobre vacunas"),el("button",{class:"btn ghost sm",onclick:()=>abrirGuia()},"📖 Guía")),
      el("p",{class:"small muted",style:"margin:4px 0 8px"},"Esquemas, intervalos, contraindicaciones, cadena de frío, ESAVI o qué le falta a un paciente. Sin internet."),fq)); }
  const accion=(ic,col,tit,sub,fn)=>el("button",{class:"row",onclick:fn},el("span",{class:"qa-ic",style:"background:"+col},ic),el("div",{class:"main"},el("div",{class:"name"},tit),el("div",{class:"small muted"},sub)),el("span",{class:"muted",style:"font-size:1.3rem"},"›"));
  v.append(el("div",{class:"list"},
    accion("+","linear-gradient(135deg,var(--hdr1),var(--hdr2))","Registrar aplicación","Buscar por DNI → vacuna → confirmar",()=>flujoRegistro()),
    accion("↻",nPasar?"#f29a1f":"#1fa356","Pendientes SISA / Acuario",nPasar?nPasar+" aplicaciones con carga pendiente":"Todo cargado",abrirParaPasar),
    accion("▤","#0e8f86","Catálogo de vacunas","Buscar vacunas, dosis y esquemas",abrirCatalogo)));
  v.append(el("div",{class:"chips"},el("span",{class:"chip ex"},"Hoy: "+dosisHoy+" dosis aplicadas"),el("span",{class:"chip ex"},visHoy+" visitas"),volver?el("button",{class:"chip warn",style:"border:0;cursor:pointer",onclick:()=>setTab("visitas")},volver+" domicilios para volver"):null));
  const reales=S.pacientes.filter(p=>!p.ejemplo).length; const dias=S.ultimaCopia?Math.floor((hoy-parseISO(S.ultimaCopia))/86400000):null;
  if(reales && (dias==null||dias>=7)) v.append(el("div",{class:"note",style:"background:var(--warn-soft);color:var(--warn)"},(dias==null?"Todavía no hiciste ninguna copia de seguridad. ":"Tu última copia de seguridad es de hace "+dias+" días. "),el("button",{class:"btn sm",onclick:()=>setTab("datos")},"Hacer copia ahora")));
  const as=alertasStock();
  if(as.vencidos||as.porvencer||as.poco) v.append(el("button",{class:"note",style:"border:0;text-align:left;cursor:pointer;background:var(--warn-soft);color:var(--warn);font:inherit",onclick:abrirStock},
    "Stock: "+[as.vencidos&&as.vencidos+" lotes vencidos con dosis",as.porvencer&&as.porvencer+" lotes vencen en 30 días",as.poco&&as.poco+" lotes con poco stock"].filter(Boolean).join(" · ")+". Tocá para ver."));
  v.append(el("h2",{},"Pacientes que necesitan atención hoy"));
  avisoEjemplos(v);
  v.append(el("div",{class:"stats"},
    el("div",{class:"stat bad"},el("b",{},atr),el("span",{},"con vacunas atrasadas")),
    el("div",{class:"stat warn"},el("b",{},pen),el("span",{},"les toca ahora")),
    el("div",{class:"stat ok"},el("b",{},al),el("span",{},"al día"))));
  const sel=el("select",{id:"f-pend","aria-label":"Filtrar por edad",onchange:e=>{filtroPend=e.target.value;render();}},
    ...[["todos","Todas las edades"],["ninos","Niños (0 a 10 años)"],["adol","Adolescentes (11 a 17)"],["adultos","Adultos (18 a 64)"],["mayores","65 años y más"],["emb","Embarazadas"],["puerp","Puérperas"],["riesgo","Con factores de riesgo"],["sinriesgo","Sin factores de riesgo"],["ps","Personal de salud"],["estr","Personal esencial / estratégico"],["pronto","Les toca en los próximos 30 días"]].map(([k,t])=>el("option",{value:k,selected:filtroPend===k},t)));
  v.append(sel);
  const okEdad=(p)=>{const m=edadMeses(p.nac)??-1; return ({todos:true,ninos:m<132,adol:m>=132&&m<216,adultos:m>=216&&m<780,mayores:m>=780,emb:!!p.embarazada,puerp:tieneCond(p,"puerpera"),riesgo:!!(p.riesgos||[]).length,sinriesgo:!(p.riesgos||[]).length,ps:tieneCond(p,"personal_salud"),estr:tieneCond(p,"estrategico"),pronto:true})[filtroPend];};
  let lista=res.filter(x=>okEdad(x.p) && (filtroPend==="pronto"? x.r.proxima.length : x.r.faltan));
  lista.sort((a,b)=>b.r.atrasada.length-a.r.atrasada.length||b.r.faltan-a.r.faltan||nombreCompleto(a.p).localeCompare(nombreCompleto(b.p)));
  if(!lista.length){ v.append(el("div",{class:"card"},el("p",{},S.pacientes.length?"Nadie en este grupo tiene vacunas pendientes.":"Todavía no hay pacientes. Cargalos en la pestaña Pacientes o importá un Excel."))); }
  else { v.append(el("div",{class:"list"},lista.slice(0,60).map(x=>filaAtencion(x.p,x.r)))); if(lista.length>60) v.append(el("p",{class:"small muted"},"Se muestran los 60 más urgentes de "+lista.length+". El Excel trae todos.")); }
  if(lista.length) v.append(el("div",{class:"toolbar"},el("button",{class:"btn ghost sm",onclick:()=>exportarPendientes(lista)},"Descargar esta lista en Excel")));
  v.append(el("p",{class:"small muted"},"🟥 atrasada (pasó más de un mes de la edad indicada) · 🟨 le toca ahora · 🟩 al día."));
}

/* ===================== PESTAÑA: PACIENTES ===================== */
/* Respuesta rápida «¿se vacunó sí o no?» al buscar por nombre o DNI. Solo lee lo que hay cargado en el celular; no envía nada. */
function respuestaVacunacion(l,f){
  if(!l.length) return el("div",{class:"card"},el("b",{},"No encontré a «"+f+"» entre los pacientes cargados."),el("div",{class:"small muted"},"Puede que no esté cargado todavía, o que esté escrito distinto. Probá solo con el apellido o con el DNI sin puntos."));
  if(l.length>5) return el("div",{class:"small muted",style:"margin:6px 0"},l.length+" coincidencias. Escribí más del nombre o el DNI para ver la respuesta «¿se vacunó?».");
  return el("div",{style:"display:flex;flex-direction:column;gap:8px;margin:8px 0"},l.map(p=>{
    const r=resumen(p), ap=p.aplicadas||{}; const ids=Object.keys(ap).filter(k=>ap[k]); const nombres=k=>{ const c=CAL.find(x=>x.id===k); return c?corto(c):k; };
    const ult=ids.map(k=>({k,f:String(ap[k])})).sort((a,b)=>b.f.localeCompare(a.f))[0];
    const si=ids.length>0;
    return el("div",{class:"card"},
      el("div",{style:"display:flex;gap:8px;align-items:center;flex-wrap:wrap"},el("b",{},nombreCompleto(p)),docTxt(p)?el("span",{class:"small muted"},docTxt(p)):null,el("span",{class:"chip "+(si?"ok":"bad")},si?"SÍ: "+ids.length+" dosis registradas":"NO: ninguna dosis registrada")),
      ult?el("div",{class:"small"},"Última registrada: "+nombres(ult.k)+" · "+fmt(ult.f)):null,
      r.atrasada.length?el("div",{class:"small"},el("b",{},"Atrasadas ("+r.atrasada.length+"): "),r.atrasada.slice(0,8).map(corto).join(", ")+(r.atrasada.length>8?"…":"")):null,
      r.pendiente.length?el("div",{class:"small"},el("b",{},"Le tocan ahora ("+r.pendiente.length+"): "),r.pendiente.slice(0,8).map(corto).join(", ")+(r.pendiente.length>8?"…":"")):null,
      !r.faltan&&si?el("div",{class:"small"},"✅ No tiene vacunas atrasadas ni pendientes."):null,
      el("div",{class:"small muted"},"Según lo cargado en esta app (si figura sin dosis, puede estar en NomiVac y no acá)."),
      el("button",{class:"btn ghost",type:"button",style:"min-height:44px",onclick:()=>abrirPaciente(p.id)},"Ver ficha completa"));
  }));
}
function vacioPacientes(){ return el("div",{class:"card",style:"text-align:center;display:flex;flex-direction:column;gap:10px;align-items:center;padding:22px 16px"},
  el("div",{style:"font-size:2.4rem","aria-hidden":"true"},"🧑‍🤝‍🧑"),el("b",{style:"font-size:1.1rem"},"Todavía no cargaste pacientes"),
  el("p",{class:"muted",style:"margin:0;max-width:30ch"},"Cargá el primero a mano, o traelos de una foto o una planilla. Todo queda solo en este celular."),
  el("div",{class:"toolbar",style:"justify-content:center"},el("button",{class:"btn",type:"button",onclick:()=>editarPaciente(null)},"+ Nuevo paciente"),el("button",{class:"btn ghost",type:"button",onclick:()=>dialogoCargaArchivo()},"📥 Desde foto"),esAdmin()?el("button",{class:"btn ghost",type:"button",onclick:abrirImportarPacientes},"📊 Importar planilla"):null)); }
function borrarEjemplos(){ if(!soloAdmin("borrar los ejemplos")) return; const nEj=(S.pacientes||[]).filter(p=>p.ejemplo).length; if(!nEj){ toast("No hay pacientes de ejemplo"); return; }
  const c=el("div",{class:"card"},el("p",{},"Se van a borrar los "+nEj+" pacientes de EJEMPLO (los inventados que trae la app) y sus visitas de ejemplo. Tus pacientes reales no se tocan. Esto no va a la papelera: son datos de mentira."),
    el("div",{class:"toolbar"},el("button",{class:"btn danger",onclick:()=>pedirPinAdmin(()=>{ S.pacientes=S.pacientes.filter(p=>!p.ejemplo); S.visitas=(S.visitas||[]).filter(x=>!x.ejemplo); save(); cerrarOverlay(); render(); toast("Ejemplos borrados"); },"Borrar ejemplos")},"Sí, borrar los "+nEj+" ejemplos"),el("button",{class:"btn ghost",onclick:cerrarOverlay},"Cancelar")));
  abrirOverlay("Borrar ejemplos",c); }
/* ===================== CENTRO DE SALUD (41, 55…) ===================== */
const CENTROS_BASE=[{id:"c41",corto:"Centro 41",nombre:"Centro de Salud N° 41",lugar:"B° Tres Cerritos"},{id:"c55",corto:"Centro 55",nombre:"Centro de Salud N° 55",lugar:"B° 17 de Octubre"}];
function centros(){ const a=S&&S.ajustes; return a&&Array.isArray(a.centros)&&a.centros.length?a.centros:CENTROS_BASE; }
function centroActualId(){ const a=(S&&S.ajustes)||{}; return a.centroActual||"c41"; }
function centroPorId(id){ return centros().find(c=>c.id===id)||CENTROS_BASE.find(c=>c.id===id)||{id,corto:"Centro "+id,nombre:"Centro "+id,lugar:""}; }
function estDefault(id){ const c=centroPorId(id||centroActualId()); return c.nombre+(c.lugar?" "+c.lugar:""); }
function centroDeTexto(t){ t=String(t||"").trim(); if(!t) return ""; const n=(/(\d+)/.exec(t)||[])[1]; return (centros().find(c=>c.id===t||norm(c.corto)===norm(t)||norm(c.nombre)===norm(t))||centros().find(c=>n&&(/(\d+)/.exec(c.corto)||[])[0]===n)||{}).id||""; }
(function(){ const h=document.getElementById("cab-centro"); if(h){ h.addEventListener("click",()=>abrirCentro(false)); h.addEventListener("keydown",e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); abrirCentro(false); } }); } })();
function pintarCentro(){ const h=document.getElementById("cab-centro"); if(!h) return; const c=centroPorId(centroActualId()); h.textContent=c.corto+(c.lugar?" "+c.lugar:""); document.title="Vacunatorio "+(c.lugar||c.corto); }
function centroMigrar(){ try{ if(!S||ROL!=="admin") return; S.ajustes=S.ajustes||{}; if(S.ajustes.centroMigrado) return; (S.pacientes||[]).forEach(p=>{ if(p&&!p.centroId) p.centroId="c41"; }); S.ajustes.centroMigrado=iso(new Date()); }catch(e){} }
function abrirCentro(primera){ const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"}); const act=centroActualId();
  c.append(el("p",{class:"muted"},primera?"¿En qué centro de salud estás? Elegilo una vez. Los pacientes que cargues desde ahora quedan con ese centro. Después lo cambiás tocando el título de arriba, o en Más.":"Los pacientes que cargues desde ahora quedan con el centro elegido. Los que ya estaban no cambian."));
  if(!esAdmin()){ c.append(el("p",{class:"small"},"Estás en: "+estDefault()+". El administrador puede cambiarlo.")); abrirOverlay("Centro de salud",c); return; }
  centros().forEach(ce=>{ c.append(el("button",{class:"btn"+(ce.id===act&&!primera?"":" ghost"),type:"button",style:"min-height:56px;text-align:left",onclick:()=>{ const ant=estDefault(); S.ajustes.centroActual=ce.id; S.ajustes.centroElegido=iso(new Date()); const ua=S.ajustes.establecimiento; if(!ua||ua===ant) { if(ua) S.ajustes.establecimiento=estDefault(ce.id); } save(); pintarCentro(); cerrarOverlay(); render(); toast("Centro: "+ce.corto); }},(ce.id===act?"✔ ":"")+ce.corto+(ce.lugar?" · "+ce.lugar:""))); });
  c.append(el("details",{},el("summary",{class:"small"},"✎ Cambiar nombres de los centros"),el("div",{class:"form",style:"margin-top:8px"},centros().map(ce=>el("div",{class:"full card",style:"padding:8px"},
    el("label",{},"Nombre corto",el("input",{value:ce.corto,onchange:e=>{ ce.corto=e.target.value.trim()||ce.corto; }})),el("label",{},"Nombre completo",el("input",{value:ce.nombre,onchange:e=>{ ce.nombre=e.target.value.trim()||ce.nombre; }})),el("label",{},"Lugar / barrio",el("input",{value:ce.lugar||"",onchange:e=>{ ce.lugar=e.target.value.trim(); }})))),
    el("button",{class:"btn ghost",type:"button",onclick:()=>{ S.ajustes.centros=centros().map(x=>Object.assign({},x)); save(); pintarCentro(); cerrarOverlay(); toast("Nombres guardados"); }},"Guardar nombres"))));
  abrirOverlay(primera?"¿En qué centro estás?":"Centro de salud",c); }
let FILTRO_CENTRO="todos";
function vPacientes(v){
  v.append(el("div",{class:"toolbar"},el("h2",{style:"flex:1"},"Pacientes"),btnDocs("pacientes"),el("button",{class:"btn ghost",onclick:()=>dialogoCargaArchivo()},"📥 Desde foto"),esAdmin()?el("button",{class:"btn ghost",onclick:abrirImportarPacientes},"📊 Importar planilla"):null,esAdmin()&&S.pacientes.some(p=>p.ejemplo)?el("button",{class:"btn danger",onclick:borrarEjemplos},"🧹 Borrar ejemplos"):null,esAdmin()?el("button",{class:"btn ghost",onclick:borrarPacientes},"🗑 Borrar"):null,el("button",{class:"btn",onclick:()=>editarPaciente(null)},"+ Nuevo")));
  { const pc=panelCompletar(); if(pc) v.append(pc); }
  const q=el("input",{id:"buscar",type:"search",placeholder:"Buscar por apellido, nombre o DNI",value:filtro,oninput:e=>{filtro=e.target.value; pintar();}});
  v.append(q);
  if(centros().length>1){ const sc=el("select",{id:"f-centro","aria-label":"Ver pacientes de",onchange:e=>{ FILTRO_CENTRO=e.target.value; pintar(); }},el("option",{value:"todos"},"Ver: todos los centros"),...centros().map(ce=>el("option",{value:ce.id,selected:FILTRO_CENTRO===ce.id},"Ver: "+ce.corto+" ("+S.pacientes.filter(x=>(x.centroId||"c41")===ce.id).length+")"))); sc.value=FILTRO_CENTRO; v.append(sc); }
  const cont=el("div"); v.append(cont);
  function pintar(){
    const f=filtro.trim().toLowerCase();
    const pal=norm(f).split(" ").filter(Boolean), fd=f.replace(/[.\s]/g,"");
    const l=S.pacientes.filter(p=>(FILTRO_CENTRO==="todos"||(p.centroId||"c41")===FILTRO_CENTRO)&&(!f)||(FILTRO_CENTRO==="todos"||(p.centroId||"c41")===FILTRO_CENTRO)&&(()=>{ const t=norm((p.apellido||"")+" "+(p.nombre||"")+" "+(p.dni||"")+" "+idBusq(p)); return pal.every(w=>t.includes(w))||(fd.length>=3&&/^\d+$/.test(fd)&&String(p.dni||"").replace(/\D/g,"").includes(fd)); })()).sort((a,b)=>nombreCompleto(a).localeCompare(nombreCompleto(b)));
    cont.replaceChildren(...(f?[respuestaVacunacion(l,f)]:[]), l.length? el("div",{class:"list"},l.slice(0,300).map(p=>filaPaciente(p,p.escuela?p.escuela+" "+p.curso:p.domicilio))) : (f?el("p",{class:"muted"},"No hay pacientes que coincidan."):vacioPacientes()));
    if(l.length>300) cont.append(el("p",{class:"small muted"},"Mostrando 300 de "+l.length+". Usá el buscador."));
  }
  pintar();
}

function abrirOverlay(titulo, cuerpo, acciones=[]){
  const o=$("#overlay"); o.replaceChildren(
    el("div",{class:"bar"},el("button",{class:"btn ghost sm",onclick:cerrarOverlay},"← Volver"),el("h2",{},titulo),...acciones),
    el("main",{},cuerpo));
  o.hidden=false; o.scrollTop=0; document.body.style.overflow="hidden";
  try{ agregarMicrofonos(o); }catch(e){}
  try{ tablasATarjetas(o); }catch(e){}
}
/* ---- Dictado por voz (reconocimiento de voz del navegador; en Chrome usa los servidores de Google) ---- */
const MESES_VOZ=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
function fechaDeVoz(t){ t=norm(t).replace(/ de /g," "); let d,mes,a,m=/\b(\d{1,2})\s*[\/\-\s]\s*(\d{1,2})\s*[\/\-\s]\s*(\d{4}|\d{2})\b/.exec(t);
  if(m){ d=+m[1]; mes=+m[2]; a=+m[3]; }
  else { m=/\b(\d{1,2})\s+([a-z]+)\s+(\d{4})\b/.exec(t); if(!m) return ""; d=+m[1]; mes=MESES_VOZ.findIndex(x=>norm(x)===m[2].replace("setiembre","septiembre"))+1; a=+m[3]; if(!mes) return ""; }
  if(a<100) a+=a>40?1900:2000; if(d<1||d>31||mes<1||mes>12) return ""; return a+"-"+String(mes).padStart(2,"0")+"-"+String(d).padStart(2,"0"); }
function agregarMicrofonos(raiz){
  if(!(S&&S.ajustes&&S.ajustes.micros)) return; // Apagado de fábrica (tapaban el texto). Se enciende en Más → «Mostrar micrófonos de dictado».
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition; if(!SR) return;
  raiz.querySelectorAll("input,textarea").forEach(inp=>{
    const t=(inp.getAttribute("type")||"text").toLowerCase(); if(!["text","search","tel","number",""].includes(t)||inp.closest(".voz-ok")||inp.id==="lock-pin"||inp.type==="password") return;
    const host=inp.parentElement; if(!host||host.classList.contains("vozwrap")||inp.hidden||inp.list&&false) return;
    const b=el("button",{type:"button",class:"mic","aria-label":"Dictar por voz",title:"Dictar por voz",onclick:ev=>{ ev.preventDefault(); ev.stopPropagation();
      const r=new SR(); r.lang="es-AR"; r.interimResults=false; r.maxAlternatives=1; b.classList.add("on"); b.textContent="⏺";
      const fin=()=>{ b.classList.remove("on"); b.textContent="🎤"; };
      r.onresult=e=>{ const txt=e.results[0][0].transcript.trim(); let val=txt;
        if(t==="date"||/nac|fecha/i.test(inp.id)||/dd\/mm/.test(inp.placeholder||"")){ const f=fechaDeVoz(txt); val=f?(t==="date"?f:fmt(f)):""; } else if(inp.inputMode==="numeric"||t==="tel"||t==="number"||/dni|tel/i.test(inp.id)) val=txt.replace(/\D/g,"");
        else if(inp.tagName==="TEXTAREA"&&inp.value) val=inp.value+" "+txt; else if(/apellido/i.test(inp.id)) val=txt.toUpperCase();
        if(!val){ toast("No entendí «"+txt+"». Probá de nuevo."); return; } inp.value=val; inp.dispatchEvent(new Event("input",{bubbles:true})); inp.dispatchEvent(new Event("change",{bubbles:true})); toast("Dictado: "+val); };
      r.onerror=e=>{ fin(); toast(e.error==="not-allowed"?"Dale permiso al micrófono en el navegador":"No pude escuchar. Probá de nuevo."); }; r.onend=fin;
      try{ r.start(); }catch(_){ fin(); } }},"🎤");
    const w=el("span",{class:"vozwrap"}); inp.replaceWith(w); w.append(inp,b); });
}
function cerrarOverlay(){ $("#overlay").hidden=true; document.body.style.overflow=""; render(); }

function abrirPaciente(id){
  const p=S.pacientes.find(x=>x.id===id); if(!p) return;
  const r=resumen(p);
  const cuerpo=el("div",{style:"display:flex;flex-direction:column;gap:14px"});
  cuerpo.append(el("div",{class:"card"},
    el("div",{},el("b",{},edadTexto(edadMeses(p.nac)))," · nació el "+fmt(p.nac)),
    el("div",{class:"small muted"},[docTxt(p),p.domicilio,p.barrio&&"B° "+p.barrio,p.telefono&&"Tel. "+p.telefono,p.tutor&&"Tutor: "+p.tutor,p.escuela&&(p.escuela+" "+(p.curso||"")),p.docente&&"Docente",p.verif].filter(Boolean).join(" · ")),
    etiquetasCond(p).length?el("div",{class:"chips"},etiquetasCond(p).map(t=>el("span",{class:"chip ex"},t))):el("div",{class:"small muted"},"Sin factores de riesgo cargados"),
    padronesDe(p).length?el("div",{class:"small",style:"margin-top:6px"},el("b",{},"Padrones: "),padronesDe(p).join(" · ")):null,
    (p.padrones||[]).length||p.control?el("div",{class:"small",style:"margin-top:6px"},el("b",{},"Control: "),controlTxt(p)," ",el("button",{type:"button",class:"btn ghost sm",onclick:()=>registrarControl(p,()=>abrirPaciente(p.id))},"✎ Anotar control")):null,
    el("div",{class:"chips"},
      el("span",{class:"chip bad"},r.atrasada.length+" atrasadas"),
      el("span",{class:"chip warn"},r.pendiente.length+" le tocan ahora"),
      el("span",{class:"chip ok"},r.ok+" aplicadas"))));
  cuerpo.append(el("div",{class:"small muted"},"Centro de salud: "+centroPorId(p.centroId||"c41").corto)); cuerpo.append(barraRapida({paciente:p}));
  cuerpo.append(el("button",{class:"btn big",onclick:()=>vacunarVarias(p)},"💉 Registrar vacuna"+(edadCampania(p)?" ("+(edadCampania(p)===5?"ingreso escolar: 4":"11 años: 3")+")":"")));
  if(p.escuela||p.autorizacion||(S.adjuntos||[]).some(a=>a.pacienteId===p.id)) cuerpo.append(cardAutorizacion(p));
  else cuerpo.append(el("details",{class:"card"},el("summary",{},"Autorización y documentos (foto)"),cardAutorizacion(p)));
  cuerpo.append(el("p",{class:"small muted"},"«Registrar vacuna» muestra todas las vacunas con sus listas desplegables de vacuna, dosis, lote y condición como en SISA. Abajo, «Registrar» carga una sola."));
  const lista=el("div",{class:"list"});
  let grupo=null;
  CAL.forEach(rule=>{
    const s=estadoDosis(p,rule);
    if(s.e==="nocorresponde") return;
    if(rule.grupo!==grupo){ grupo=rule.grupo; lista.append(el("div",{class:"group-h"},grupo)); }
    const etiqueta={ok:["ok","Aplicada"],atrasada:["bad","Atrasada"],pendiente:["warn","Le toca"],proxima:["","Pronto"],futura:["","Más adelante"],fuera:["","Pasó la edad"]}[s.e];
    let detalle = s.e==="ok" ? (s.cubierto?"Cubierta por la quíntuple": "El "+fmt(s.f)+(s.vence?" · vence "+fmt(s.vence):"")) : s.due? "Desde el "+fmt(s.due) : "";
    const reg=ultimoRegistro(p,rule.id);
    if(s.e==="ok" && reg && (reg.lote||reg.vacunador)) detalle+=" · "+[reg.lote&&"Lote "+reg.lote,reg.vacunador].filter(Boolean).join(" · ");
    const aplicada=!!(p.aplicadas||{})[rule.id];
    const btn=el("button",{class:"btn sm "+(aplicada?"ghost":""),onclick:()=>registrarAplicacion(p,rule)},aplicada?(rule.tipo?"Nueva dosis":"Ver / editar"):"Registrar");
    lista.append(el("div",{class:"dose"},
      el("div",{},el("div",{},el("b",{},rule.vac)," · "+rule.dosis),el("div",{class:"when"},el("span",{class:"chip "+etiqueta[0]},etiqueta[1])," ",detalle)),
      btn));
  });
  cuerpo.append(lista);
  cuerpo.append(el("details",{class:"card"},el("summary",{},"Revisar sus vacunas en SISA / NomiVac, Acuario o SAFESA"),el("p",{class:"small muted"},"Abre la página oficial; entrás con tu usuario. La app no guarda claves."),botonesSistemas()));
  const hist=(p.historial||[]).slice().sort((a,b)=>a.fecha<b.fecha?1:-1);
  cuerpo.append(el("details",{class:"card"},el("summary",{},"Aplicaciones previas ("+hist.length+" con detalle)"),
    hist.length? el("div",{class:"tbl-wrap"},el("table",{},el("tr",{},["Fecha","Vacuna (SISA)","Dosis","Esquema / condición","Lote","SISA","Acuario","Vacunador/a"].map(h=>el("th",{},h))),
      hist.map(h=>{const r=regla(h.dosis)||{id:h.dosis,vac:h.dosis,dosis:""}; return el("tr",{},[fmt(h.fecha),nombreSisa(r,p,h.fecha),dosisSisa(r),condNueva(h.condicion),h.lote,h.pasado?"✓":"falta",h.pasadoAcu?"✓":"falta",h.vacunador].map(x=>el("td",{},x||"—")));})))
    : el("p",{class:"small muted"},"Todavía no hay aplicaciones registradas con lote y vacunador.")));
  cuerpo.append(el("div",{class:"toolbar"},
    el("button",{class:"btn ghost",onclick:()=>editarPaciente(p.id)},"Editar datos"),
    el("button",{class:"btn ghost",onclick:()=>nuevaVisita(null,p)},"Registrar visita"),
    el("button",{class:"btn ghost",onclick:()=>guiaPacienteSisa(p)},"👤 Datos para NomiVac"),
    (()=>{ const pe=(p.historial||[]).filter(h=>(!h.pasado||!h.pasadoAcu)&&!(h.obs||"").startsWith("Importado")).sort((x,y)=>x.fecha<y.fecha?1:-1)[0]; return pe?el("button",{class:"btn",style:"min-height:48px",onclick:()=>guiaCarga(p,pe.fecha,pe.pasado?"acu":"sisa")},"📋 Cargar en NomiVac / Acuario"):null; })(),
    el("button",{class:"btn ghost",style:"min-height:48px",onclick:()=>revisionPaciente(p)},"🔎 Revisar y cruzar datos"),
    el("button",{class:"btn ghost",onclick:()=>carnetPDF(p)},"📄 Carnet de vacunación (PDF)"),
    el("button",{class:"btn ghost",onclick:()=>constanciaDialogo(p)},"🧾 Constancia de vacunación"),
    p.telefono&&r.faltan? el("a",{class:"btn ghost",href:linkWhatsApp(p,r),target:"_blank",rel:"noopener"},"Avisar por WhatsApp"):null,
    p.lat!=null? el("a",{class:"btn ghost",href:"https://www.google.com/maps/dir/?api=1&destination="+p.lat+","+p.lng,target:"_blank",rel:"noopener"},"Cómo llegar"):null,
    el("button",{class:"btn danger",onclick:()=>confirmarBorrar(p)},"Borrar paciente")));
  abrirOverlay(nombreCompleto(p), cuerpo);
}

// Borrar pacientes eligiéndolos de una lista con buscador (solo administrador, con confirmación y PIN)
function borrarPacientes(sel){
  if(!soloAdmin("borrar pacientes")) return;
  sel=sel||new Set(); let f="", soloCarga=false;
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"}); const cont=el("div"); const btn=el("button",{class:"btn danger",disabled:true}); const hay=el("p",{class:"small muted"});
  const lista=()=>{ const q=norm(f), qd=f.replace(/\D/g,""); return S.pacientes.filter(p=>(!soloCarga||p.cargaRapida)&&(!f||norm(p.apellido+" "+p.nombre+" "+idBusq(p)).includes(q)||(qd.length>=3&&(p.dni||"").includes(qd)))).sort((a,b)=>nombreCompleto(a).localeCompare(nombreCompleto(b))); };
  const cuenta=()=>{ btn.disabled=!sel.size; btn.textContent=sel.size?"Borrar "+sel.size+(sel.size===1?" paciente":" pacientes"):"Marcá los que querés borrar"; };
  function pintar(){ const l=lista(); const vis=l.slice(0,200);
    cont.replaceChildren(vis.length?el("div",{class:"list"},vis.map(p=>el("label",{class:"row check",style:"cursor:pointer"},el("input",{type:"checkbox",checked:sel.has(p.id),onchange:e=>{ e.target.checked?sel.add(p.id):sel.delete(p.id); cuenta(); }}),el("div",{class:"main"},el("div",{class:"name"},nombreCompleto(p).trim()||"(sin nombre)"),el("div",{class:"small muted"},"DNI "+(p.dni||"—")+(p.nac?" · nac. "+fmt(p.nac):"")+(p.escuela?" · "+p.escuela:"")+(p.cargaRapida?" · cargado por archivo el "+fmt(p.cargaRapida):"")))))):el("p",{class:"muted"},"No hay pacientes que coincidan."));
    hay.textContent=l.length>200?"Mostrando 200 de "+l.length+". Escribí más letras para achicar la lista.":l.length+" pacientes en la lista"; return l; }
  const buscador=el("input",{type:"search",placeholder:"Buscar por apellido, nombre o DNI",oninput:e=>{ f=e.target.value; pintar(); }});
  btn.onclick=()=>{ const quienes=S.pacientes.filter(p=>sel.has(p.id)); const c2=el("div",{class:"card"},el("p",{},"¿Seguro que querés borrar "+(quienes.length===1?"a ":"a estos "+quienes.length+" pacientes? ")+(quienes.length===1?nombreCompleto(quienes[0])+". ":"")+"Van a la papelera de la app, con sus vacunas: no se pierden."),
      quienes.length>1?el("ul",{class:"small"},quienes.slice(0,10).map(p=>el("li",{},nombreCompleto(p)+" · "+(docTxt(p)||"DNI —"))),quienes.length>10?el("li",{},"y "+(quienes.length-10)+" más"):null):null,
      el("div",{class:"toolbar"},el("button",{class:"btn danger",onclick:()=>pedirPinAdmin(()=>{ Almacen.deleteMany("pacientes",[...sel]); cerrarOverlay(); toast(quienes.length+(quienes.length===1?" paciente borrado":" pacientes borrados")+" (van a la papelera)"); },"Borrar pacientes")},"Sí, borrar"),el("button",{class:"btn ghost",onclick:()=>borrarPacientes(sel)},"Cancelar")));
    abrirOverlay("Confirmar borrado",c2); };
  c.append(el("p",{class:"muted"},"Buscá y marcá los pacientes que querés borrar. Antes de borrar te pido confirmar."),buscador,
    el("label",{class:"check"},el("input",{type:"checkbox",onchange:e=>{ soloCarga=e.target.checked; pintar(); }}),"Mostrar solo los que cargué desde foto, captura o archivo"),
    el("div",{class:"toolbar"},el("button",{class:"btn ghost sm",onclick:()=>{ lista().slice(0,200).forEach(p=>sel.add(p.id)); pintar(); cuenta(); }},"Marcar todos los que se ven"),el("button",{class:"btn ghost sm",onclick:()=>{ sel.clear(); pintar(); cuenta(); }},"Desmarcar todos")),
    hay,cont,btn);
  pintar(); cuenta(); abrirOverlay("Borrar pacientes",c);
}
function confirmarBorrar(p){
  if(!soloAdmin("borrar pacientes")) return;
  const c=el("div",{class:"card"},el("p",{},"¿Seguro que querés borrar a "+nombreCompleto(p)+"? Va a la papelera de la app (con sus vacunas), no se pierde."),
    el("div",{class:"toolbar"},el("button",{class:"btn danger",onclick:()=>pedirPinAdmin(()=>{Almacen.delete("pacientes",p.id); cerrarOverlay(); toast("Paciente borrado (va a la papelera)");},"Borrar paciente")},"Sí, borrar"),el("button",{class:"btn ghost",onclick:()=>abrirPaciente(p.id)},"Cancelar")));
  abrirOverlay("Borrar paciente",c);
}
function fechaTexto(inp){ // escribe 15032019 y queda 15/03/2019
  const d=inp.value.replace(/\D/g,"").slice(0,8); let t=d; if(d.length>4) t=d.slice(0,2)+"/"+d.slice(2,4)+"/"+d.slice(4); else if(d.length>2) t=d.slice(0,2)+"/"+d.slice(2); inp.value=t; }
/* ===================== PADRONES (A1): etiquetas por persona. Lista editable en Ajustes (S.ajustes.padronEtiquetas); en cada paciente: p.padrones (ids) y p.padronOtro ===================== */
const PADRON_BASE=[{id:"hipertension",n:"Hipertensión"},{id:"diabetes",n:"Diabetes"},{id:"asma",n:"Asma"},{id:"epoc",n:"EPOC"},{id:"obesidad",n:"Obesidad"},{id:"embarazo",n:"Embarazo"},{id:"puerperio",n:"Puérpera"},{id:"inmunosuprimido",n:"Inmunosuprimido"},{id:"otra",n:"Otra (especificar)"}];
function padronCatalogo(){ const a=S.ajustes=S.ajustes||{}; if(!Array.isArray(a.padronEtiquetas)||!a.padronEtiquetas.length) a.padronEtiquetas=PADRON_BASE.map(x=>Object.assign({},x)); if(!a.padronPuerperio){ a.padronPuerperio=1; if(!a.padronEtiquetas.some(x=>x.id==="puerperio")){ const i=a.padronEtiquetas.findIndex(x=>x.id==="otra"); a.padronEtiquetas.splice(i<0?a.padronEtiquetas.length:i,0,{id:"puerperio",n:"Puérpera"}); } } return a.padronEtiquetas; }
function padronNombre(id){ const t=padronCatalogo().find(x=>x.id===id); return t?t.n:id; }
function padronesAuto(p){ const out=[]; if(p.tipoPac==="alumno"||(!p.tipoPac&&p.escuela&&!p.docente)) out.push("Alumno"+(p.escuela?" · "+p.escuela:"")); if(p.tipoPac==="docente"||p.tipoPac==="personal") out.push((p.tipoPac==="docente"?"Docente":"Personal de escuela")+(p.escuela?" · "+p.escuela:"")); if(p.tipoPac==="adulto") out.push("Adulto mayor"+(p.geriatrico?" · "+p.geriatrico:"")); return out; }
function padronesDe(p){ const out=padronesAuto(p); (p.padrones||[]).forEach(id=>{ out.push(id==="otra"&&p.padronOtro?"Otra: "+p.padronOtro:padronNombre(id)); }); return out; }
function padronUI(sel,p){
  const caja=el("div",{class:"chips",style:"gap:6px"}); const otroIn=el("input",{id:"p-padronOtro",placeholder:"Especificar cuál",value:p.padronOtro||"",autocomplete:"off"}); const otroLab=el("label",{class:"full",hidden:true},"Especificar",otroIn,el("span",{class:"small muted"},"Escribí cuál es el padrón. Ej.: celíaco, trasplantado, hemodiálisis."));
  function pintar(){ caja.replaceChildren(...padronCatalogo().map(t=>{ const on=sel.has(t.id); return el("button",{type:"button",class:"chip"+(on?" ex":""),style:"min-height:36px;cursor:pointer;border:1px solid var(--line,#8884)","aria-pressed":on?"true":"false",onclick:()=>{ if(sel.has(t.id)) sel.delete(t.id); else sel.add(t.id); pintar(); }},(on?"✔ ":"")+t.n); })); otroLab.hidden=!sel.has("otra"); }
  function editar(){ const L=padronCatalogo(); const cuerpo=el("div",{style:"display:flex;flex-direction:column;gap:8px"}); const nuevo=el("input",{placeholder:"Nueva etiqueta (ej.: Celíaco)",autocomplete:"off"});
    const lista=el("div",{style:"display:flex;flex-direction:column;gap:6px"});
    function rep(){ lista.replaceChildren(...L.map(t=>el("div",{class:"row",style:"align-items:center"},el("div",{class:"main"},t.n),t.id==="otra"?el("span",{class:"small muted"},"fija"):el("button",{type:"button",class:"btn ghost sm",onclick:()=>{ const i=L.findIndex(x=>x.id===t.id); if(i>=0) L.splice(i,1); sel.delete(t.id); save(); rep(); pintar(); }},"Sacar")))); }
    rep(); cuerpo.append(el("p",{class:"small muted"},"Agregá o sacá etiquetas. Sacar una de la lista no se la quita a quien ya la tiene cargada."),lista,el("div",{class:"toolbar"},nuevo,el("button",{type:"button",class:"btn",onclick:()=>{ const n=nuevo.value.trim(); if(!n) return; if(L.some(x=>x.n.toLowerCase()===n.toLowerCase())){ toast("Esa etiqueta ya está"); return; } let id="e"+Date.now().toString(36); L.splice(Math.max(0,L.findIndex(x=>x.id==="otra")),0,{id,n}); save(); nuevo.value=""; rep(); pintar(); }},"Agregar"))); abrirSheet("Etiquetas de padrón",cuerpo); }
  pintar(); const auto=padronesAuto(p);
  return {nodo:el("details",{class:"full",open:sel.size>0},el("summary",{},"📋 Padrones (etiquetas)"),el("div",{class:"form",style:"margin-top:10px"},auto.length?el("div",{class:"full small muted"},"Según el tipo de paciente: "+auto.join(", ")+"."):null,el("div",{class:"full small muted"},"Tocá las que correspondan."),caja,otroLab,el("button",{type:"button",class:"btn ghost sm",style:"align-self:flex-start",onclick:editar},"✎ Editar la lista de etiquetas"))),otroIn:()=>otroIn.value.trim()}; }
/* Condición del paciente en listas desplegables (reemplaza las casillas): tipo → detalle → «Agregar». Guarda en p.embarazada / p.grupos / p.riesgos / p.calendario */
function condPacienteUI(ce,p,alCambiar){
  const TIPOS=[["calendario","Calendario"],["riesgo","Factor de riesgo"],["embarazada","Embarazada"],["puerpera","Puérpera"],["personal","Personal"],["otros","Otros"]];
  const det=t=>t==="riesgo"?RIESGOS.map(r=>["r:"+r[0],r[1].split(" (")[0]+(r[2]?"":" (se anota, no suma vacunas)")]):t==="personal"?[["g:personal_salud","Personal de salud"],["g:ps_lactantes","Personal de salud que atiende menores de 1 año"],["g:estrategico","Personal esencial / estratégico / seguridad"]]:t==="otros"?[["g:manipula","Manipula alimentos, limpieza en salud/educación o cloacas"],["g:conv_prematuro","Conviviente de prematuro menor de 1500 g (hasta 6 meses)"]]:[];
  const nombre=k=>{ if(k==="emb") return "Embarazada"; if(k[0]==="r") return ((RIESGOS.find(r=>r[0]===k.slice(2))||[0,k])[1]).split(" (")[0]; return ((GRUPOS_P.find(g=>g[0]===k.slice(2))||[0,k])[1]); };
  const tsel=el("select",{"aria-label":"Tipo de condición"},el("option",{value:""},"Elegí el tipo…"),TIPOS.map(([k,t])=>el("option",{value:k},t)));
  const dsel=el("select",{"aria-label":"Detalle de la condición",hidden:true});
  const csel=el("select",{"aria-label":"Calendario regular o atrasado",hidden:true},el("option",{value:"Regular"},"Regular (se coloca según su edad)"),el("option",{value:"Atrasado"},"Atrasado (fuera de su edad de administración)"));
  csel.value=ce.cal; csel.addEventListener("change",()=>{ ce.cal=csel.value; alCambiar(); });
  const btn=el("button",{type:"button",class:"btn ghost sm",hidden:true},"➕ Agregar");
  const chips=el("div",{class:"chips"}); const ayuda=el("div",{class:"small muted"});
  const claves=()=>[...(ce.emb?["emb"]:[]),...[...ce.grupos].map(k=>"g:"+k),...[...ce.riesgos].map(k=>"r:"+k)];
  const quitar=k=>{ if(k==="emb") ce.emb=false; else if(k[0]==="g") ce.grupos.delete(k.slice(2)); else ce.riesgos.delete(k.slice(2)); pintar(); alCambiar(); };
  const pintar=()=>{ chips.replaceChildren(...claves().map(k=>el("span",{class:"chip ex"},nombre(k)+" ",el("button",{type:"button",class:"btn ghost sm","aria-label":"Quitar",onclick:()=>quitar(k)},"✕")))); };
  const poner=k=>{ if(k==="emb") ce.emb=true; else if(k[0]==="g") ce.grupos.add(k.slice(2)); else ce.riesgos.add(k.slice(2)); pintar(); alCambiar(); };
  tsel.addEventListener("change",()=>{ const t=tsel.value; csel.hidden=t!=="calendario";
    if(t==="embarazada"){ poner("emb"); tsel.value=""; ayuda.textContent=""; dsel.hidden=true; btn.hidden=true; return; }
    if(t==="puerpera"){ poner("g:puerpera"); tsel.value=""; ayuda.textContent=""; dsel.hidden=true; btn.hidden=true; return; }
    const ops=det(t); dsel.hidden=!ops.length; btn.hidden=!ops.length; dsel.replaceChildren(el("option",{value:""},"Elegí…"),...ops.map(([v,l])=>el("option",{value:v},l)));
    ayuda.textContent=t==="calendario"?"Regular: se vacuna a la edad que le toca. Atrasado: se vacuna fuera de su edad de administración.":t==="riesgo"?"Podés agregar varios factores.":""; });
  btn.addEventListener("click",()=>{ if(!dsel.value){ toast("Elegí una opción de la lista"); return; } poner(dsel.value); dsel.value=""; });
  pintar();
  return el("div",{class:"full card",style:"display:flex;flex-direction:column;gap:8px"},el("b",{},"Condición del paciente"),
    el("label",{},"Tipo",tsel),csel,el("label",{hidden:false,style:"display:contents"},dsel),btn,ayuda,chips,
    el("input",{id:"p-riesgoOtro",placeholder:"Otra enfermedad (opcional)",value:p.riesgoOtro||""}));
}
function editarPaciente(id, base){
  if(id&&!soloAdmin("modificar los datos de un paciente ya cargado")) return;
  const p = id? S.pacientes.find(x=>x.id===id) : Object.assign({id:uid(),apellido:"",nombre:"",dni:"",nac:"",sexo:"",domicilio:"",telefono:"",escuela:"",curso:"",embarazada:false,aplicadas:{}},base||{});
  const campo=(k,t,attrs={},full)=>el("label",{class:full?"full":""},t,el("input",Object.assign({id:"p-"+k,value:p[k]||""},attrs)));
  const edadInfo=el("span",{class:"small muted",id:"p-edad"});
  const fechaIn=el("input",{id:"p-nac",inputmode:"numeric",placeholder:"dd/mm/aaaa",autocomplete:"off",value:p.nac?fmt(p.nac):"",required:true,
    oninput:e=>{ fechaTexto(e.target); try{ if(e.target.value.length===10||e.target.value.length<10) pintarVac(); }catch(_){} const f=fechaDesde(e.target.value); edadInfo.textContent= (e.target.value.length===10&&f&&f<=iso(hoy))? "Edad: "+edadTexto(edadMeses(f)) : ""; edadInfo.className=edadInfo.textContent?"small fecha-ok":"small muted"; }});
  const dniIn=el("input",{id:"p-dni",inputmode:"numeric",value:p.dni||"",placeholder:"Solo números",autocomplete:"off",oninput:e=>{ e.target.value=e.target.value.replace(/\D/g,""); const ex=!id&&e.target.value.length>=7&&S.pacientes.find(x=>x.dni===e.target.value); aviso.hidden=!ex; if(ex){ aviso.replaceChildren("Ya está cargado: "+nombreCompleto(ex)+". ",el("button",{class:"btn sm",type:"button",onclick:()=>abrirPaciente(ex.id)},"Abrir ficha")); } }});
  const aviso=el("div",{class:"full note",hidden:true});
  const mas=el("details",{class:"full",open:!!id||!!p.escuela},el("summary",{},"Más datos (opcional)"),el("div",{class:"form",style:"margin-top:10px"},
    el("label",{},"Tipo de documento",el("select",{id:"p-tipodoc"},["DNI","Pasaporte","Cédula extranjera","Sin documento"].map(t=>el("option",{value:t,selected:(p.tipodoc||"DNI")===t},t)))),
    el("label",{},"Sexo",el("select",{id:"p-sexo"},...[["","—"],["F","Femenino"],["M","Masculino"],["X","X / otro"]].map(([k,t])=>el("option",{value:k,selected:p.sexo===k},t)))),
    campo("telefono","Teléfono",{inputmode:"tel"}),
    el("label",{class:"full"},"Domicilio y barrio",el("input",{id:"p-domicilio",value:[p.domicilio,(p.barrio&&!String(p.domicilio||"").toLowerCase().includes(String(p.barrio).toLowerCase()))?"B° "+p.barrio:""].filter(Boolean).join(", "),placeholder:"Calle, número y barrio. Ej.: Pasaje La Tablada 167, B° Villa Belgrano",autocomplete:"off"})),
    campo("tutor","Madre, padre o tutor",{}),
    campo("curso","Curso / grado",{placeholder:"Ej.: 1° grado A"}),
    el("label",{},"¿Cómo se verificaron sus vacunas?",el("select",{id:"p-verif"},VERIF.map(x=>el("option",{value:x,selected:(p.verif||"")===x},x||"— sin revisar —")))),
    el("datalist",{id:"escuelas-list"},[...new Set(S.pacientes.map(x=>x.escuela).filter(Boolean))].map(e=>el("option",{value:e})))));
  const TIPOS_PAC=[["alumno","Alumno"],["area","Paciente del área de responsabilidad (visita domiciliaria)"],["docente","Docente"],["personal","Personal de escuela"],["adulto","Adulto mayor (geriátrico / residencia)"],["otro","Otro"]];
  const tipoIni=p.tipoPac||(id||p.escuela||p.docente?(p.docente?"docente":p.escuela?"alumno":"area"):"");
  const escSel=selInstitucion("p-escuela","escuela",p.escuela||"","Escuela","escuelas"), geriSel=selInstitucion("p-geriatrico","geriatrico",p.geriatrico||"","Geriátrico","geriátricos"); const escIn=escSel.sel;
  const espIn=el("input",{id:"p-tipoOtro",placeholder:"Especificar",value:p.tipoOtro||"",autocomplete:"off"});
  const escLab=escSel.nodo, geriLab=geriSel.nodo; escLab.hidden=true; geriLab.hidden=true; const espLab=el("label",{class:"full",hidden:true},"Especificar",espIn,el("span",{class:"small muted"},"Escribí qué tipo de paciente es. Ej.: personal de salud, embarazada, trabajador de un comedor, persona en situación de calle."));
  const tipoSel=el("select",{id:"p-tipopac",required:true,onchange:()=>cond()},el("option",{value:""},"— Elegí el tipo de paciente —"),...TIPOS_PAC.map(([k,t])=>el("option",{value:k,selected:tipoIni===k},t)));
  function cond(){ const t=tipoSel.value; const conEsc=["alumno","docente","personal"].includes(t); escLab.hidden=!conEsc; escIn.required=conEsc; const conGeri=t==="adulto"; geriLab.hidden=!conGeri; geriSel.sel.required=conGeri; espLab.hidden=t!=="otro"; espIn.required=t==="otro"; }
  let otro=false;
  const ce={emb:!!p.embarazada,grupos:new Set(p.grupos||[]),riesgos:new Set(p.riesgos||[]),cal:p.calendario||"Regular"};
  const vacBox=el("div",{style:"margin-top:10px"}); const fap=el("input",{type:"date",id:"p-fap",value:iso(hoy),max:iso(hoy)}); let grid=null;
  function pintarVac(){ const nac=fechaDesde(fechaIn.value);
    if(!nac||fechaIn.value.length<10){ grid=null; vacBox.replaceChildren(el("p",{class:"small muted"},"Escribí la fecha de nacimiento y acá elegís condición, vacuna y dosis de las listas.")); return; }
    const t=Object.assign({},p,{nac,aplicadas:p.aplicadas||{},embarazada:ce.emb,grupos:[...ce.grupos],riesgos:[...ce.riesgos],calendario:ce.cal});
    grid=gridVacunas(t,{fecha:()=>fap.value});
    vacBox.replaceChildren(el("label",{class:"small",style:"display:flex;flex-direction:column;max-width:14em;margin-bottom:8px"},"Fecha de aplicación",fap),grid.node); grid.revisar(); }
  fap.addEventListener("change",()=>grid&&grid.revisar());
  const padSel=new Set(p.padrones||[]); const padUI=padronUI(padSel,p);
  const form=el("form",{class:"form card"},
    el("label",{class:"full"},"Tipo de paciente *",tipoSel), el("label",{class:"full"},"Centro de salud",el("select",{id:"p-centro"},centros().map(ce=>el("option",{value:ce.id,selected:(p.centroId||centroActualId())===ce.id},ce.corto+(ce.lugar?" · "+ce.lugar:""))))), escLab, geriLab, espLab,
    el("label",{},"DNI (si no tiene, dejalo vacío)",dniIn), aviso,
    el("div",{class:"full small muted",id:"p-idnota"},p.idInt?("ID propio: "+p.idInt+(p.dni?" (antes de tener DNI). El historial se mantiene.":". Cuando tenga DNI, escribilo arriba: se conserva todo el historial.")):"Sin DNI: al guardar se le asigna un ID propio (por ejemplo SD-0001)."),
    campo("apellido","Apellido",{required:true,autocapitalize:"characters",autocomplete:"off"}),
    campo("nombre","Nombre",{required:true,autocapitalize:"words",autocomplete:"off"}),
    el("label",{},"Fecha de nacimiento",fechaIn,edadInfo),
    condPacienteUI(ce,p,()=>{ if(grid&&!grid.seleccion().length) pintarVac(); }),
    padUI.nodo,
    mas,
    el("details",{class:"full",id:"p-vacdet"},el("summary",{},"💉 Registrar vacunas aplicadas ahora (opcional)"),vacBox),
    el("div",{class:"full toolbar"},el("button",{class:"btn",type:"submit",onclick:()=>{otro=false;}},"Guardar"),
      !id?el("button",{class:"btn ghost",type:"submit",onclick:()=>{otro=true;}},"Guardar y cargar otro"):null));
  form.addEventListener("submit",e=>{
    e.preventDefault();
    const nac=fechaDesde(fechaIn.value); if(!nac||nac>iso(hoy)){ toast("Revisá la fecha de nacimiento (dd/mm/aaaa)"); fechaIn.focus(); return; }
    ["apellido","nombre","tipodoc","dni","sexo","telefono","domicilio","tutor","escuela","curso","verif"].forEach(k=>p[k]=form.querySelector("#p-"+k).value.trim()); p.barrio=""; p.tipoPac=tipoSel.value; p.centroId=form.querySelector("#p-centro").value||centroActualId(); p.geriatrico=p.tipoPac==="adulto"?form.querySelector("#p-geriatrico").value.trim():""; p.docente=p.tipoPac==="docente"||p.tipoPac==="personal"; p.tipoOtro=p.tipoPac==="otro"?espIn.value.trim():""; if(!["alumno","docente","personal"].includes(p.tipoPac)) p.escuela=p.escuela||"";
    p.apellido=p.apellido.toUpperCase(); p.nac=nac;
    p.embarazada=ce.emb; p.calendario=ce.cal;
    p.grupos=[...ce.grupos];
    p.riesgos=[...ce.riesgos];
    p.riesgoOtro=form.querySelector("#p-riesgoOtro").value.trim();
    p.padrones=[...padSel]; p.padronOtro=padSel.has("otra")?padUI.otroIn():"";
    if(!id){ const dup=p.dni&&S.pacientes.find(x=>x.dni===p.dni); if(dup){ toast("Ya hay un paciente con ese DNI"); return; } Almacen.alta("pacientes",p); }
    let nv=0; if(grid){ const f=fap.value||iso(hoy); p.historial=p.historial||[]; p.aplicadas=p.aplicadas||{};
      grid.seleccion().forEach(x=>{ if(p.historial.some(h=>h.dosis===x.rule.id&&h.fecha===f)) return; p.historial.push(registroDe(p,x,f,{})); recalcular(p,x.rule.id); nv++; }); }
    save();
    if(nv) toast("Guardado con "+nv+" vacuna(s) registradas. Acordate de cargarlas en SISA y Acuario.");
    if(otro){ toast("Guardado: "+nombreCompleto(p)); editarPaciente(null,{escuela:p.escuela,curso:p.curso,domicilio:""}); return; }
    toast("Guardado"); if(base&&base.alGuardar){ base.alGuardar(p); return; } abrirPaciente(p.id);
  });
  abrirOverlay(id?"Editar paciente":"Nuevo paciente",id?form:el("div",{style:"display:flex;flex-direction:column;gap:12px"},botonCarga({escuela:base&&base.escuela||"",curso:base&&base.curso||"",alTerminar:base&&base.alGuardar},"📥 Cargar los datos desde foto, captura, Excel, Word o PDF"),form));
  if(!id) setTimeout(()=>dniIn.focus(),60);
  cond(); if(p.nac) fechaIn.dispatchEvent(new Event("input")); else pintarVac();
}

function linkWhatsApp(p,r){
  let t=String(p.telefono).replace(/\D/g,""); if(t.startsWith("0")) t=t.slice(1); if(t.startsWith("54")) t=t.slice(2); if(t.startsWith("9")) t=t.slice(1);
  t=t.replace(/^(\d{3,4})15/,"$1"); // quita el 15 del celular
  const lista=[...r.atrasada,...r.pendiente].map(x=>x.vac+" ("+x.dosis+")").join(", ");
  const msg="Hola, le escribimos del Vacunatorio del "+(S.ajustes.establecimiento||estDefault())+". "+(p.nombre||"")+" "+(p.apellido||"")+" tiene vacunas pendientes: "+lista+". Puede acercarse con el carnet y el DNI. ¡Gracias!";
  return "https://wa.me/549"+t+"?text="+encodeURIComponent(msg);
}

/* ===================== STOCK Y LOTES ===================== */
const VACUNAS=[...new Set(CAL.map(r=>r.vac))].sort((a,b)=>a.localeCompare(b));
const MOTIVOS_BAJA=["Vencimiento","Ruptura de cadena de frío","Frasco abierto / dosis perdidas","Rotura","Envío a otro centro","Otro"];
const vacDe=id=>{const r=regla(id); return r?r.vac:"";};
function usadas(l){ let n=0; S.pacientes.forEach(p=>(p.historial||[]).forEach(h=>{ if(h.lote&&h.lote===l.lote&&vacDe(h.dosis)===l.vacuna&&(!l.desde||h.fecha>=l.desde)) n++; })); return n; }
function stockLote(l){ const ent=(l.movs||[]).filter(m=>m.tipo==="ingreso").reduce((a,m)=>a+m.cant,0); const baj=(l.movs||[]).filter(m=>m.tipo==="baja").reduce((a,m)=>a+m.cant,0); const u=usadas(l); return {ingresos:ent,bajas:baj,usadas:u,stock:ent-baj-u}; }
function estadoLote(l){ const st=stockLote(l).stock; const v=parseISO(l.vence); const dias=v?Math.round((v-hoy)/86400000):null;
  if(st<=0) return {k:"agotado",t:"Agotado",c:"",dias,st};
  if(dias!=null&&dias<0) return {k:"vencido",t:"Vencido",c:"bad",dias,st};
  if(dias!=null&&dias<=30) return {k:"porvencer",t:"Vence en "+dias+" días",c:"warn",dias,st};
  if(st<10) return {k:"poco",t:"Poco stock",c:"warn",dias,st};
  return {k:"ok",t:"En uso",c:"ok",dias,st}; }
function alertasStock(){ const a={vencidos:0,porvencer:0,poco:0}; (S.lotes||[]).forEach(l=>{ const e=estadoLote(l); if(e.k==="vencido")a.vencidos++; if(e.k==="porvencer")a.porvencer++; if(e.k==="poco")a.poco++; }); return a; }
function lotesActivos(vac,fecha){ return (S.lotes||[]).filter(l=>l.vacuna===vac).map(l=>({l,e:estadoLote(l)})).filter(x=>x.e.st>0&&(!x.l.vence||x.l.vence>=(fecha||iso(hoy)))).sort((a,b)=>(a.l.vence||"9")<(b.l.vence||"9")?-1:1); }
function abrirStock(){
  S.lotes=S.lotes||[];
  const c=el("div",{style:"display:flex;flex-direction:column;gap:14px"});
  const a=alertasStock();
  c.append(el("div",{class:"toolbar"},el("button",{class:"btn",onclick:()=>formLote(null)},"+ Ingreso de lote"),el("button",{class:"btn ghost sm",onclick:importarStock},"📥 Importar remito o Excel"),S.lotes.length?el("button",{class:"btn ghost sm",onclick:exportarStock},"Descargar stock en Excel"):null));
  if(a.vencidos||a.porvencer||a.poco) c.append(el("div",{class:"chips"},a.vencidos?el("span",{class:"chip bad"},a.vencidos+" lotes vencidos con dosis"):null,a.porvencer?el("span",{class:"chip warn"},a.porvencer+" lotes vencen en 30 días"):null,a.poco?el("span",{class:"chip warn"},a.poco+" lotes con menos de 10 dosis"):null));
  c.append(el("p",{class:"small muted"},"El stock baja solo cada vez que registrás una aplicación con ese número de lote. Las dosis perdidas o descartadas se cargan con «Dar de baja»."));
  if(!S.lotes.length){ c.append(el("div",{class:"card"},el("p",{},"Todavía no cargaste lotes. Tocá «Ingreso de lote» cuando recibas vacunas: vacuna, número de lote, vencimiento y cantidad de dosis."))); }
  const porVac={}; S.lotes.forEach(l=>(porVac[l.vacuna]=porVac[l.vacuna]||[]).push(l));
  Object.keys(porVac).sort().forEach(vac=>{
    const ls=porVac[vac].sort((x,y)=>(x.vence||"9")<(y.vence||"9")?-1:1);
    const total=ls.reduce((t,l)=>t+Math.max(0,estadoLote(l).st),0);
    const list=el("div",{class:"list"},el("div",{class:"group-h"},vac+" · "+total+" dosis"));
    ls.forEach(l=>{ const e=estadoLote(l), st=stockLote(l);
      list.append(el("button",{class:"row",onclick:()=>formLote(l)},el("div",{class:"main"},el("div",{class:"name"},"Lote "+l.lote),
        el("div",{class:"small muted"},"Vence "+fmt(l.vence)+" · ingresaron "+st.ingresos+" · aplicadas "+st.usadas+(st.bajas?" · bajas "+st.bajas:"")),
        el("div",{class:"chips"},el("span",{class:"chip "+e.c},e.t))),el("span",{class:"badge "+(e.c||"ok")},Math.max(0,e.st)))); });
    c.append(list);
  });
  c.prepend(btnDocs("stock")); abrirOverlay("Stock de vacunas",c);
}
function formLote(l){
  if(!soloAdmin("cambiar el stock")) return;
  const nuevo=!l; const d=l||{id:uid(),vacuna:VACUNAS[0],lote:"",vence:"",desde:iso(hoy),movs:[]};
  const st=nuevo?null:stockLote(d);
  const form=el("form",{class:"form card"},
    el("label",{class:"full"},"Vacuna",el("select",{id:"l-vacuna",disabled:!nuevo},VACUNAS.map(v=>el("option",{value:v,selected:d.vacuna===v},v)))),
    el("label",{},"Número de lote",el("input",{id:"l-lote",required:true,value:d.lote,autocapitalize:"characters",readonly:!nuevo})),
    el("label",{},"Vencimiento",el("input",{id:"l-vence",type:"date",required:true,value:d.vence})),
    nuevo? el("label",{},"Dosis recibidas",el("input",{id:"l-cant",type:"number",min:1,required:true,inputmode:"numeric"})):null,
    nuevo? el("label",{},"Fecha de ingreso",el("input",{id:"l-fecha",type:"date",value:iso(hoy),max:iso(hoy)})):null,
    el("div",{class:"full toolbar"},el("button",{class:"btn",type:"submit"},nuevo?"Guardar lote":"Guardar cambios")));
  form.addEventListener("submit",e=>{ e.preventDefault();
    if(nuevo){ const lote=form.querySelector("#l-lote").value.trim().toUpperCase(); const vac=form.querySelector("#l-vacuna").value;
      const cant=parseInt(form.querySelector("#l-cant").value,10); if(!(cant>0)){toast("Poné la cantidad de dosis");return;}
      const fi=form.querySelector("#l-fecha").value||iso(hoy);
      const ex=S.lotes.find(x=>x.vacuna===vac&&x.lote===lote);
      if(ex){ ex.movs.push({tipo:"ingreso",cant,fecha:fi}); toast("Se sumaron "+cant+" dosis al lote existente"); }
      else { Almacen.save("lotes",{id:d.id,vacuna:vac,lote,vence:form.querySelector("#l-vence").value,desde:fi,movs:[{tipo:"ingreso",cant,fecha:fi}]}); toast("Lote cargado"); }
    } else { d.vence=form.querySelector("#l-vence").value; toast("Guardado"); }
    save(); abrirStock(); });
  const c=el("div",{style:"display:flex;flex-direction:column;gap:14px"},form);
  if(!nuevo){
    c.append(el("div",{class:"card"},el("h3",{},"Stock actual: "+st.stock+" dosis"),el("p",{class:"small muted"},"Ingresaron "+st.ingresos+", se aplicaron "+st.usadas+" (registradas con este lote), bajas "+st.bajas+"."),
      el("div",{class:"toolbar"},el("button",{class:"btn ghost sm",onclick:()=>movLote(d,"ingreso")},"Sumar dosis"),el("button",{class:"btn danger sm",onclick:()=>movLote(d,"baja")},"Dar de baja dosis"))));
    if(d.movs.length) c.append(el("div",{class:"card"},el("h3",{},"Movimientos"),el("div",{class:"tbl-wrap"},el("table",{},el("tr",{},["Fecha","Tipo","Dosis","Motivo"].map(h=>el("th",{},h))),d.movs.slice().reverse().map(m=>el("tr",{},[fmt(m.fecha),m.tipo==="ingreso"?"Ingreso":"Baja",m.cant,m.motivo||""].map(x=>el("td",{},x)))))),
      el("div",{class:"toolbar"},el("button",{class:"btn danger sm",onclick:()=>{ if(st.usadas){toast("No se puede borrar: tiene aplicaciones registradas");return;} pedirPinAdmin(()=>{ Almacen.delete("lotes",d); abrirStock(); toast("Lote borrado (va a la papelera)"); },"Borrar lote"); }},"Borrar lote"))));
  }
  abrirOverlay(nuevo?"Ingreso de lote":d.vacuna+" · "+d.lote,c);
}
function movLote(l,tipo){
  if(!soloAdmin("cambiar el stock")) return;
  const form=el("form",{class:"form card"},
    el("label",{},"Dosis",el("input",{id:"m-cant",type:"number",min:1,required:true,inputmode:"numeric"})),
    el("label",{},"Fecha",el("input",{id:"m-fecha",type:"date",value:iso(hoy),max:iso(hoy)})),
    tipo==="baja"? el("label",{class:"full"},"Motivo",el("select",{id:"m-motivo"},MOTIVOS_BAJA.map(m=>el("option",{value:m},m)))):null,
    el("div",{class:"full toolbar"},el("button",{class:"btn",type:"submit"},"Guardar")));
  form.addEventListener("submit",e=>{ e.preventDefault(); const cant=parseInt(form.querySelector("#m-cant").value,10); if(!(cant>0)) return;
    l.movs.push({tipo,cant,fecha:form.querySelector("#m-fecha").value||iso(hoy),motivo:tipo==="baja"?form.querySelector("#m-motivo").value:""}); save(); toast(tipo==="baja"?"Baja registrada":"Dosis sumadas"); formLote(l); });
  abrirOverlay((tipo==="baja"?"Dar de baja · ":"Sumar dosis · ")+l.lote,form);
}
function exportarStock(){ exportarFilas((S.lotes||[]).map(l=>{const st=stockLote(l),e=estadoLote(l); return {Vacuna:l.vacuna,Lote:l.lote,Vencimiento:fmt(l.vence),Ingresaron:st.ingresos,Aplicadas:st.usadas,Bajas:st.bajas,Stock:st.stock,Estado:e.t};}),"stock_vacunas_"+iso(hoy)); }
// ---- Importar stock: remitos (PDF, Word, foto) y Excel del stock diario ----
const CLAVES_STOCK={vac:["vacuna","vacunas","producto","descripcion","detalle","articulo","insumo","biologico","denominacion"],lote:["lote","nro lote","n lote","numero de lote","nº lote","lote n","nro de lote"],vence:["vencimiento","vence","fecha de vencimiento","fecha vencimiento","vto","fecha vto","venc","fecha de vto"],
  ingreso:["ingreso","ingresos","ingreso dosis","recibidas","recibido","cantidad recibida","entrada","entradas","cantidad","dosis recibidas","cant","dosis","unidades"],stock:["stock","saldo","existencia","existencias","disponible","stock actual","stock final","saldo final"],fecha:["fecha","fecha de ingreso","fecha ingreso","fecha de remito","fecha remito"]};
function venceDesde(v){ if(v==null||v==="") return ""; if(v instanceof Date||typeof v==="number") return fechaDesde(v); const s=String(v).trim(); let m=/^(\d{1,2})[\/\-.](\d{4})$/.exec(s); if(m) return iso(new Date(+m[2],+m[1],0)); m=/^(\d{1,2})[\/\-.](\d{2})$/.exec(s); if(m) return iso(new Date(2000+ +m[2],+m[1],0)); return fechaDesde(s); }
const MAPA_STOCK=[[/triple viral|srp/,"Triple viral (SRP)"],[/doble viral|\bsr\b/,"Doble viral (SR)"],[/hepatitis b/,"Hepatitis B"],[/hepatitis a/,"Hepatitis A"],[/doble bacteriana|\bdt\b/,"Doble adultos (dT)"],[/triple bacteriana acelular|dtpa/,"Triple bacteriana acelular (dTpa)"],[/triple bacteriana|dtp/,"Triple bacteriana celular (DTP)"],[/quintuple|pentavalente/,"Quíntuple (pentavalente)"],[/neumo/,"Neumococo conjugada"],[/mening/,"Meningococo ACWY"],[/ipv|salk|polio/,"IPV (Salk)"],[/antigripal|gripe|influenza/,"Antigripal"],[/bcg/,"BCG"],[/rotavirus/,"Rotavirus"],[/varicela/,"Varicela"],[/dengue/,"Dengue"],[/fiebre amarilla/,"Fiebre amarilla"],[/vph|papiloma/,"VPH"],[/vsr|sincicial/,"VSR (virus sincicial)"]];
function vacDeTextoStock(n){ const rv=vacResolver(n); const base=norm(rv.vac||(rv.cands&&rv.cands[0])||""); if(!base) return {vac:"",nota:""}; const m=MAPA_STOCK.find(x=>x[0].test(base)); let v=m?m[1]:""; if(v&&!VACUNAS.includes(v)) v=""; return {vac:v,nota:rv.vac&&v?"":(v?"revisá cuál es la vacuna":"")}; }
function numeroStock(x){ const s=String(x==null?"":x).replace(/\./g,"").replace(/,/g,".").replace(/[^\d.\-]/g,""); const n=parseFloat(s); return isNaN(n)?0:Math.round(n); }
function filasStockDeTabla(A,ref){ let hi=-1,mapa;
  for(let i=0;i<Math.min(A.length,20);i++){ const r=A[i].map(x=>norm(String(x))); const m={}; Object.entries(CLAVES_STOCK).forEach(([k,al])=>{ const j=r.findIndex(h=>h&&al.some(a=>h===a||h.startsWith(a+" "))); if(j>=0) m[k]=j; }); if(m.lote!=null&&(m.vac!=null||m.ingreso!=null||m.stock!=null)){ hi=i; mapa=m; break; } }
  if(hi<0) return null; const g=new Map();
  A.slice(hi+1).forEach(r=>{ if(!r.some(c=>c!=="")) return; const lote=String(r[mapa.lote]==null?"":r[mapa.lote]).trim().toUpperCase(); const vt=mapa.vac!=null?String(r[mapa.vac]||""):""; if(!lote) return; const rv=vacDeTextoStock(norm(vt)); const k=rv.vac+"|"+lote; let o=g.get(k); if(!o){ o={vac:rv.vac,lote,vence:"",cant:0,modo:"sumar",fecha:"",nota:rv.nota||(rv.vac?"":(vt?"no reconocí «"+vt+"»":"falta la vacuna")),ref}; g.set(k,o); }
    const vc=mapa.vence!=null?venceDesde(r[mapa.vence]):""; if(vc) o.vence=vc; const fe=mapa.fecha!=null?fechaDesde(r[mapa.fecha]):""; if(fe) o.fecha=fe;
    const st=mapa.stock!=null&&r[mapa.stock]!==""&&r[mapa.stock]!=null?numeroStock(r[mapa.stock]):null; const ing=mapa.ingreso!=null&&r[mapa.ingreso]!==""?numeroStock(r[mapa.ingreso]):0;
    if(st!=null){ o.modo="ajustar"; o.cant=st; } else if(o.modo==="sumar") o.cant+=ing; });
  return [...g.values()]; }
function filasStockDeTexto(t,ref){ const L=t.split(/\n/).map(x=>x.trim()).filter(Boolean); const out=[],vistos=new Set();
  for(let i=0;i<L.length;i++){ const rv=vacDeTextoStock(norm(L[i])); if(!rv.vac) continue; const win=L[i]+" "+(L[i+1]||"");
    let lote=""; let m=/lote\s*(?:n[°ºo.]*)?\s*[:\-]?\s*([A-Za-z0-9][A-Za-z0-9\-\/]{2,})/i.exec(win); if(m) lote=m[1]; else { const tk=(L[i].match(/\b(?=[A-Za-z0-9\-]*\d)(?=[A-Za-z0-9\-]*[A-Za-z])[A-Za-z0-9\-]{4,14}\b/g)||[]).filter(x=>!/^\d+[\/\-]\d+/.test(x)); lote=tk[tk.length-1]||""; }
    lote=lote.toUpperCase(); if(!lote) continue;
    let vence=""; m=/(?:vto|venc\w*|vence|expira\w*)\.?\s*[:\-]?\s*(\d{1,2}[\/\-.]\d{2,4}(?:[\/\-.]\d{2,4})?)/i.exec(win); if(m) vence=venceDesde(m[1]);
    else { const ds=(win.match(/\b\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}\b|\b\d{1,2}[\/\-.]\d{4}\b/g)||[]).map(venceDesde).filter(Boolean); vence=ds.sort().pop()||""; }
    let cant=0; m=/(\d[\d.]*)\s*(?:dosis|dos\b|unid\w*|u\b|frascos?|viales?|jer\w*)/i.exec(win)||/(?:cantidad|cant\.?|recibid\w*)\s*[:\-]?\s*(\d[\d.]*)/i.exec(win); if(m) cant=numeroStock(m[1]);
    else { const sin=L[i].replace(lote,"").replace(/\b\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}\b|\b\d{1,2}[\/\-.]\d{4}\b/g,""); const ns=(sin.match(/\b\d{1,5}\b/g)||[]).map(Number).filter(x=>x>0); if(ns.length) cant=ns[ns.length-1]; }
    const k=rv.vac+"|"+lote; if(vistos.has(k)) continue; vistos.add(k);
    out.push({vac:rv.vac,lote,vence,cant,modo:"sumar",fecha:"",nota:(/frasco|vial/i.test(win)?"dice frascos/viales: poné la cantidad en DOSIS":"")||rv.nota||(cant?"":"no encontré la cantidad"),ref}); }
  return out; }
async function leerStockArchivo(file,prog){ const nom=file.name||"archivo"; const ext=(nom.split(".").pop()||"").toLowerCase(); const res={filas:[],avisos:[]};
  if(/^image\//.test(file.type)||/^(jpe?g|png|webp|heic)$/.test(ext)){ prog("Leyendo la foto del remito…"); const cv=await imagenACanvas(file); const t=await ocrDe(cv); res.filas=filasStockDeTexto(t,nom); res.avisos.push("Leí la foto con el lector de imágenes: revisá bien lotes, fechas y cantidades."); return res; }
  if(ext==="pdf"){ const r=await textoDePDF(file,prog); if(r.ocr) res.avisos.push("El PDF era una imagen: lo leí con el lector de imágenes, revisalo bien."); res.filas=filasStockDeTexto(r.texto,nom); return res; }
  if(ext==="docx"){ res.filas=filasStockDeTexto(await textoDeDocx(file),nom); return res; }
  if(ext==="txt"){ res.filas=filasStockDeTexto(await file.text(),nom); return res; }
  if(/^(xlsx|xls|csv)$/.test(ext)){ await cargarXLSX(); const u8=new Uint8Array(await file.arrayBuffer()); let wb; if(ext==="csv"){ let tx; try{ tx=new TextDecoder("utf-8",{fatal:true}).decode(u8); }catch(_){ tx=new TextDecoder("windows-1252").decode(u8); } wb=XLSX.read(tx,{type:"string",cellDates:true}); } else wb=XLSX.read(u8,{type:"array",cellDates:true});
    for(const sn of wb.SheetNames){ arreglarRango(wb.Sheets[sn]); const A=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:"",raw:true}); let f=filasStockDeTabla(A,nom); if(!f){ f=filasStockDeTexto(A.map(r=>r.filter(c=>c!=="").map(c=>c instanceof Date?fmt(iso(c)):String(c)).join(" ")).join("\n"),nom); } res.filas.push(...f); }
    return res; }
  res.avisos.push("No sé leer archivos «."+ext+"». Probá con Excel, PDF, Word o una foto."); return res; }
function importarStock(){
  if(!soloAdmin("cambiar el stock")) return;
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  const est=el("div",{class:"note",hidden:true});
  const inp=el("input",{type:"file",multiple:true,hidden:true,accept:".xlsx,.xls,.csv,.docx,.pdf,.txt,image/*",onchange:async e=>{ const fs=[...e.target.files]; e.target.value=""; if(!fs.length) return; const filas=[],avisos=[]; est.hidden=false;
    for(const f of fs){ try{ const r=await leerStockArchivo(f,m=>{ est.textContent=m; }); est.textContent="Leí "+f.name; filas.push(...r.filas); avisos.push(...r.avisos); if(!r.filas.length) avisos.push("No encontré lotes en "+f.name+". Para Excel necesito columnas «Vacuna», «Lote», «Vencimiento» y «Cantidad» (o «Stock»)."); }catch(err){ avisos.push("No pude leer "+f.name+": "+(err&&err.message||err)); } }
    est.hidden=true; revisarStock(filas,avisos); }});
  c.append(el("p",{},"Elegí uno o varios archivos: el remito en PDF (o Word o foto) y/o el Excel donde llevás el stock día a día. Yo leo vacuna, lote, vencimiento y cantidad, y antes de guardar vos revisás todo."),
    el("button",{class:"btn",onclick:()=>inp.click()},"📥 Elegir archivos (PDF, Excel, Word, foto)"),inp,est,
    el("p",{class:"small muted"},"Excel con columna «Stock» o «Saldo»: el stock de ese lote queda en esa cantidad. Remito o columna «Ingreso/Cantidad»: se suman esas dosis. Los archivos se leen en el celular, no se suben a ningún lado."));
  abrirOverlay("Importar stock",c);
}
function revisarStock(filas,avisos){
  S.lotes=S.lotes||[]; const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  filas.forEach(r=>{ r.on=true; const ex=S.lotes.find(x=>x.vacuna===r.vac&&x.lote===r.lote); r.ex=!!ex; if(ex&&r.modo==="sumar"&&(ex.movs||[]).some(m=>m.tipo==="ingreso"&&m.ref===r.ref&&m.cant===r.cant)){ r.on=false; r.nota="ya se cargó antes de este archivo"; } if(!r.vac||!r.lote||!(r.cant>=0)) r.on=false; });
  if(avisos.length) c.append(el("div",{class:"note"},avisos.map(a=>el("div",{},a))));
  if(!filas.length){ c.append(el("button",{class:"btn",onclick:importarStock},"Probar con otro archivo")); abrirOverlay("Importar stock",c); return; }
  const filasUI=filas.map(r=>{ const chk=el("input",{type:"checkbox",checked:r.on,onchange:e=>{ r.on=e.target.checked; cuenta(); }});
    return el("div",{class:"card",style:"display:flex;flex-direction:column;gap:6px"},
      el("label",{class:"check"},chk,el("b",{},r.ex?"Lote que ya tenés":"Lote nuevo"),r.nota?el("span",{class:"small muted"}," · "+r.nota):null),
      el("div",{class:"form"},
        el("label",{class:"full"},"Vacuna",el("select",{onchange:e=>{ r.vac=e.target.value; }},[el("option",{value:""},"— elegir —"),...VACUNAS.map(v=>el("option",{value:v,selected:r.vac===v},v))])),
        el("label",{},"Lote",el("input",{value:r.lote,autocapitalize:"characters",onchange:e=>{ r.lote=e.target.value.trim().toUpperCase(); }})),
        el("label",{},"Vencimiento",el("input",{type:"date",value:r.vence||"",onchange:e=>{ r.vence=e.target.value; }})),
        el("label",{},"Dosis",el("input",{type:"number",min:0,inputmode:"numeric",value:r.cant,onchange:e=>{ r.cant=parseInt(e.target.value,10)||0; }})),
        el("label",{},"Qué hago con esa cantidad",el("select",{onchange:e=>{ r.modo=e.target.value; }},[["sumar","Sumarla al stock (ingreso)"],["ajustar","Dejar el stock en esa cantidad"]].map(o=>el("option",{value:o[0],selected:r.modo===o[0]},o[1]))))));});
  const btn=el("button",{class:"btn"},"Guardar"); const cuenta=()=>{ btn.textContent="Guardar "+filas.filter(r=>r.on).length+" lotes"; }; cuenta();
  btn.onclick=()=>{ const ok=filas.filter(r=>r.on); const mal=ok.find(r=>!r.vac||!r.lote); if(mal){ toast("Falta la vacuna o el lote en alguna fila"); return; } const res=aplicarStock(ok); cerrarOverlay(); toast("Stock actualizado: "+res.nuevos+" lotes nuevos, "+res.sumas+" con ingreso, "+res.ajustes+" ajustados"); abrirStock(); };
  c.append(el("p",{class:"small muted"},"Revisá cada fila. Destildá las que no quieras cargar."),...filasUI,el("div",{class:"toolbar"},btn,el("button",{class:"btn ghost",onclick:abrirStock},"Cancelar")));
  abrirOverlay("Revisar stock ("+filas.length+")",c);
}
function aplicarStock(rows){ const res={nuevos:0,sumas:0,ajustes:0};
  rows.forEach(r=>{ const f=r.fecha||iso(hoy); let ex=S.lotes.find(x=>x.vacuna===r.vac&&x.lote===r.lote);
    if(!ex){ ex={id:uid(),vacuna:r.vac,lote:r.lote,vence:r.vence||"",desde:f,movs:[]}; S.lotes.push(ex); res.nuevos++; if(r.cant>0) ex.movs.push({tipo:"ingreso",cant:r.cant,fecha:f,ref:r.ref||""}); return; }
    if(r.vence&&!ex.vence) ex.vence=r.vence;
    if(r.modo==="ajustar"){ const d=r.cant-stockLote(ex).stock; if(d>0) ex.movs.push({tipo:"ingreso",cant:d,fecha:f,motivo:"Ajuste al stock del Excel",ref:r.ref||""}); else if(d<0) ex.movs.push({tipo:"baja",cant:-d,fecha:f,motivo:"Otro",ref:r.ref||""}); if(d) res.ajustes++; }
    else if(r.cant>0){ ex.movs.push({tipo:"ingreso",cant:r.cant,fecha:f,ref:r.ref||""}); res.sumas++; } });
  save(); return res; }


/* ===================== DOSIS ANTES DE TIEMPO Y CONTRAINDICACIONES ===================== */
// Edad mínima e intervalos según el Manual de Vacunación 2025 (tabla de edad mínima e intervalos mínimos).
function avisoTemprano(p,rule,fecha){
  rule=reglaPara(p,rule);
  const f=parseISO(fecha), n=parseISO(p.nac); if(!f||!n) return null;
  const ap=p.aplicadas||{}; const msgs=[];
  if(!rule.tipo && !rule.cond && !rule.especial){
    let min=null;
    if(rule.minDias) min=addDias(n,rule.minDias);
    else if(rule.edad>0){ min=addMonths(n,rule.edad); min.setDate(min.getDate()-14); }
    if(rule.cohorte!=null && !rule.minDias){ const c=new Date(n.getFullYear()+rule.cohorte,0,1); if(!min||c<min) min=c; }
    if(min && f<min) msgs.push("se aplicaría con "+edadTexto(edadMeses(p.nac,f))+" y la edad mínima es "+(rule.minDias?edadTexto(Math.round(rule.minDias/30.44))+(rule.minDias<365?" ("+Math.round(rule.minDias/7)+" semanas)":""):edadTexto(rule.edad)));
  }
  if(rule.tras){ rule.tras.forEach(([k,d])=>{ const pf=parseISO(ap[k]); if(!pf||k===rule.id) return; const dif=Math.round((f-pf)/86400000);
      if(dif<0) msgs.push("la fecha es anterior a la dosis previa ("+fmt(ap[k])+")"); else if(dif<d) msgs.push("pasaron "+dif+" días desde "+(CAL.find(x=>x.id===k)||{}).dosis+" (mínimo "+d+")"); }); }
  else if(!rule.tipo&&!rule.cond){
    const idx=CAL.findIndex(x=>x.id===rule.id);
    const prev=CAL.slice(0,idx).filter(r=>r.vac===rule.vac&&!r.tipo&&!r.cond).map(r=>ap[r.id]).filter(Boolean).sort().pop();
    if(prev){ const dif=Math.round((f-parseISO(prev))/86400000); if(dif<28 && dif>=0) msgs.push("pasaron solo "+dif+" días desde la dosis anterior (mínimo 28)"); if(dif<0) msgs.push("la fecha es anterior a la dosis previa ("+fmt(prev)+")"); }
  }
  if(rule.vivo===true){ // vacunas a virus vivos inyectables: el mismo día o separadas al menos 28 días
    CAL.filter(r=>r.vivo===true&&r.vac!==rule.vac&&ap[r.id]).forEach(r=>{ const dif=Math.abs(Math.round((f-parseISO(ap[r.id]))/86400000));
      if(dif>0&&dif<28) msgs.push("recibió "+r.vac+" hace "+dif+" días: dos vacunas a virus vivos se dan el mismo día o separadas al menos 28 días"); });
  }
  const c=contraindicacion(p,rule,f);
  const t=msgs.length? "Dosis antes de tiempo: "+msgs.join("; ")+"." : "";
  return (t||c)? [t,c].filter(Boolean).join(" ") : null;
}
function contraindicacion(p,rule,f){
  const out=[]; const m=edadMeses(p.nac,f||hoy);
  if(p.embarazada && rule.vivo===true) out.push(rule.vac+" está contraindicada en el embarazo.");
  if(tieneCond(p,"inmuno") && (rule.vivo||rule.id==="bcg")) out.push("Paciente inmunodeprimido: las vacunas a microorganismos vivos ("+rule.vac+") pueden estar contraindicadas. Consultá con el médico tratante.");
  if(rule.vac==="Fiebre amarilla"){ if(m!=null&&m>=720) out.push("Fiebre amarilla: contraindicada en mayores de 60 años."); if(m!=null&&m<9) out.push("Fiebre amarilla: no se aplica antes de los 9 meses (contraindicada antes de los 6)."); if(tieneCond(p,"puerpera")) out.push("Fiebre amarilla: no aplicar durante la lactancia exclusiva (hasta los 6 a 8 meses del bebé)."); }
  if(rule.vac==="Dengue" && tieneCond(p,"puerpera")) out.push("Dengue: contraindicada durante la lactancia.");
  return out.length? "Precaución: "+out.join(" ") : "";
}

/* ===================== INFORME MENSUAL ===================== */
const GRUPOS_EDAD=[["< 1 año",0,11],["1 año",12,23],["2 a 4 años",24,59],["5 a 10 años",60,131],["11 a 17 años",132,215],["18 a 64 años",216,779],["65 y más",780,99999]];
let MES_INF=null;
function abrirInforme(){
  MES_INF=MES_INF||iso(hoy).slice(0,7);
  const c=el("div",{style:"display:flex;flex-direction:column;gap:14px"});
  c.append(el("label",{class:"small muted",style:"display:flex;flex-direction:column;gap:4px"},"Mes",el("input",{type:"month",id:"inf-mes",value:MES_INF,max:iso(hoy).slice(0,7),onchange:e=>{MES_INF=e.target.value||iso(hoy).slice(0,7);abrirInforme();}})));
  const filas={}; let total=0, emb=0, esavi=0; const lugares={}, conds={};
  S.pacientes.forEach(p=>(p.historial||[]).forEach(h=>{ if(!h.fecha||h.fecha.slice(0,7)!==MES_INF) return;
    const r=CAL.find(x=>x.id===h.dosis); if(!r) return; const m=edadMeses(p.nac,parseISO(h.fecha)); const g=GRUPOS_EDAD.findIndex(x=>m!=null&&m>=x[1]&&m<=x[2]);
    const k=r.vac+"||"+r.dosis; filas[k]=filas[k]||{vac:r.vac,dosis:r.dosis,g:GRUPOS_EDAD.map(()=>0),sin:0,t:0};
    if(g>=0) filas[k].g[g]++; else filas[k].sin++; filas[k].t++; total++;
    if(condNueva(h.condicion)==="Embarazo"||r.cond==="embarazada") emb++; const cd=condNueva(h.condicion)||"Sin dato"; conds[cd]=(conds[cd]||0)+1; if(h.esavi) esavi++; const lg=h.lugar||"Sin dato"; lugares[lg]=(lugares[lg]||0)+1; }));
  const lista=Object.values(filas).sort((a,b)=>a.vac.localeCompare(b.vac)||a.dosis.localeCompare(b.dosis));
  const visitasMes=(S.visitas||[]).filter(x=>x.fecha&&x.fecha.slice(0,7)===MES_INF).length;
  c.append(el("div",{class:"stats"},el("div",{class:"stat"},el("b",{},total),el("span",{},"dosis aplicadas")),el("div",{class:"stat"},el("b",{},visitasMes),el("span",{},"visitas")),el("div",{class:"stat"},el("b",{},esavi),el("span",{},"ESAVI anotados"))));
  if(!lista.length){ c.append(el("div",{class:"card"},el("p",{},"No hay aplicaciones registradas en ese mes."))); }
  else {
    c.append(el("div",{class:"card"},el("h3",{},"Dosis por vacuna y edad"),el("div",{class:"tbl-wrap"},el("table",{},
      el("tr",{},["Vacuna","Dosis",...GRUPOS_EDAD.map(g=>g[0]),"Total"].map(h=>el("th",{},h))),
      lista.map(f=>el("tr",{},[f.vac,f.dosis,...f.g.map(n=>n||""),f.t].map((x,i)=>el("td",{style:i>1?"text-align:right;font-variant-numeric:tabular-nums":""},x)))),
      el("tr",{},[el("b",{},"Total"),"",...GRUPOS_EDAD.map((_,i)=>lista.reduce((t,f)=>t+f.g[i],0)||""),el("b",{},total)].map(x=>el("td",{style:"text-align:right"},x)))))));
    c.append(el("div",{class:"card"},el("h3",{},"Por condición"),el("div",{class:"chips"},Object.entries(conds).sort((a,b)=>b[1]-a[1]).map(([k,n])=>el("span",{class:"chip ex"},k+": "+n)))));
    c.append(el("div",{class:"chips"},el("span",{class:"chip"},"Embarazadas: "+emb),Object.entries(lugares).map(([k,n])=>el("span",{class:"chip"},k+": "+n))));
    c.append(el("div",{class:"toolbar"},el("button",{class:"btn",onclick:()=>exportarFilas(lista.map(f=>{const o={Vacuna:f.vac,Dosis:f.dosis}; GRUPOS_EDAD.forEach((g,i)=>o[g[0]]=f.g[i]); o.Total=f.t; return o;}).concat([{}],Object.entries(conds).map(([k,n])=>({Vacuna:"Condición: "+k,Total:n}))),"informe_"+MES_INF)},"Descargar informe en Excel")));
  }
  c.append(el("p",{class:"small muted"},"Cuenta las aplicaciones registradas en esta app (con fecha en el mes elegido). La edad es la que tenía el paciente el día de la aplicación."));
  c.prepend(btnDocs("informes")); abrirOverlay("Informe mensual",c);
}

/* ===================== CARNET PDF ===================== */
function aplicacionesDe(p){
  const out=[]; const vistos=new Set();
  (p.historial||[]).forEach(h=>{ out.push(h); vistos.add(h.dosis+"|"+h.fecha); });
  Object.entries(p.aplicadas||{}).forEach(([k,f])=>{ if(!vistos.has(k+"|"+f)) out.push({dosis:k,fecha:f,lote:"",vacunador:"",condicion:"",sinDetalle:true}); });
  return out.sort((a,b)=>a.fecha<b.fecha?-1:1); }
function dibujarCarnet(doc,p,opt={}){
  const W=210; let y=18; marcaDeAgua(doc,W,297,120);
  doc.setFillColor(13,107,110); doc.rect(0,0,W,12,"F"); doc.setTextColor(255); doc.setFontSize(11); doc.setFont("helvetica","bold"); doc.text(opt.titulo||"Certificado de vacunación",14,8);
  doc.setFontSize(8); doc.setFont("helvetica","normal"); doc.text(S.ajustes.establecimiento||estDefault(),W-14,8,{align:"right"});
  if(logoActual()){ try{ doc.addImage(logoActual(),"PNG",W-34,15,20,20); }catch(e){} }
  doc.setTextColor(20); doc.setFontSize(14); doc.setFont("helvetica","bold"); doc.text(((p.apellido||"").toUpperCase()+", "+(p.nombre||"")),14,y+4); y+=10; doc.setFont("helvetica","normal");
  const dat=[(p.dni?(p.tipodoc||"DNI"):(p.idInt?"ID propio (sin DNI)":(p.tipodoc||"DNI")))+": "+(p.dni||p.idInt||"—"),"Nacimiento: "+fmt(p.nac)+"   Edad: "+(p.nac?edadTexto(edadMeses(p.nac)):"—")];
  if(p.escuela) dat.push("Escuela: "+p.escuela+(p.curso?" · "+p.curso:"")); else if(p.domicilio) dat.push("Domicilio: "+p.domicilio);
  doc.setFontSize(9); doc.text(dat,14,y); y+=dat.length*5+6;
  const cols=[14,36,92,122,168]; const head=["Fecha","Vacuna","Dosis","Esquema","Lote"];
  const fila=(arr,bold)=>{ if(y>272){ doc.addPage(); y=18; } doc.setFont("helvetica",bold?"bold":"normal"); arr.forEach((t,i)=>doc.text(doc.splitTextToSize(String(t||"—"),(cols[i+1]||200)-cols[i]-2)[0],cols[i],y)); y+=6; doc.setDrawColor(220); doc.line(14,y-4,196,y-4); };
  doc.setFontSize(8.5); fila(head,true);
  let regs=aplicacionesDe(p); if(opt.desde) regs=regs.filter(h=>h.fecha>=opt.desde); if(opt.hasta) regs=regs.filter(h=>h.fecha<=opt.hasta);
  regs.forEach(h=>{ const r=regla(h.dosis)||{id:h.dosis,vac:h.dosis,dosis:""}; fila([fmt(h.fecha),nombreSisa(r,p,h.fecha),dosisSisa(r),condNueva(h.condicion)||"",h.lote||""]); });
  if(!regs.length) fila(["","Sin vacunas registradas","","",""]);
  if(opt.pendientes!==false&&p.nac){ const res=resumen(p); y+=4; if(y>255){doc.addPage(); y=18;}
    doc.setFont("helvetica","bold"); doc.text("Vacunas pendientes según el calendario:",14,y); y+=5; doc.setFont("helvetica","normal");
    const pend=[...res.atrasada,...res.pendiente].map(r=>nombreSisa(r,p)+" ("+dosisSisa(r)+")").join(", ")||"Ninguna.";
    doc.splitTextToSize(pend,180).forEach(l=>{ doc.text(l,14,y); y+=5; }); }
  y+=6; doc.setFontSize(7); doc.setTextColor(110);
  doc.splitTextToSize("Constancia emitida el "+fmt(iso(hoy))+" a partir de los registros del vacunatorio. No reemplaza el carnet oficial ni el registro nominal en NomiVac/SISA."+(S.ajustes.vacunador?" Vacunador/a: "+S.ajustes.vacunador+".":""),180).forEach(l=>{ doc.text(l,14,y); y+=4; });
}
const slug=t=>String(t||"").replace(/[^\wÁÉÍÓÚÑáéíóúñ]+/g,"_").replace(/^_+|_+$/g,"");

/* ===================== CONSTANCIA DE VACUNACIÓN (para entregar o compartir) ===================== */
function telWA(p){ let t=String(p.telefono||"").replace(/\D/g,""); if(t.startsWith("0")) t=t.slice(1); if(t.startsWith("54")) t=t.slice(2); if(t.startsWith("9")) t=t.slice(1); return t.replace(/^(\d{3,4})15/,"$1"); }
function registrosConstancia(p,alc){ let regs=aplicacionesDe(p); if(alc==="hoy") regs=regs.filter(h=>h.fecha===iso(hoy)); return regs; }
function textoConstancia(p,regs){
  const l=regs.map(h=>{ const r=regla(h.dosis)||{vac:h.dosis,dosis:""}; return "• "+fmt(h.fecha)+" · "+nombreSisa(r,p,h.fecha)+" · "+dosisSisa(r)+(h.lote?" · lote "+h.lote:""); });
  return "Constancia de vacunación — "+(S.ajustes.establecimiento||estDefault())+"\n"+((p.nombre||"")+" "+(p.apellido||"")).trim()+(p.dni?" · "+(p.tipodoc||"DNI")+" "+p.dni:"")+"\n\nVacunas aplicadas:\n"+(l.join("\n")||"(ninguna registrada)")+"\n\nGuardá este mensaje o el PDF: sirve como constancia. Traé siempre el carnet y el DNI al vacunatorio."; }
function dibujarConstancia(doc,p,regs,opt){
  const W=210; let y=42; marcaDeAgua(doc,W,297,120); const est=S.ajustes.establecimiento||estDefault();
  doc.setFillColor(0,91,159); doc.rect(0,0,W,12,"F"); doc.setTextColor(255); doc.setFontSize(11); doc.setFont("helvetica","bold"); doc.text("Constancia de vacunación",14,8);
  doc.setFontSize(8); doc.setFont("helvetica","normal"); doc.text(est,W-14,8,{align:"right"});
  if(logoActual()){ try{ doc.addImage(logoActual(),"PNG",W-34,15,20,20); }catch(e){} }
  doc.setTextColor(20); doc.setFontSize(10.5);
  const nom=((p.apellido||"").toUpperCase()+", "+(p.nombre||"")).trim();
  const parrafo="Se deja constancia de que "+nom+", "+(p.dni?(p.tipodoc||"DNI"):(p.idInt?"ID propio (sin DNI)":(p.tipodoc||"DNI")))+" N° "+(p.dni||p.idInt||"—")+(p.nac?", nacido/a el "+fmt(p.nac):"")+", recibió en el "+est+" ("+(S.ajustes.lugar||"Vacunatorio")+") las vacunas que se detallan a continuación:";
  doc.splitTextToSize(parrafo,175).forEach(l=>{ doc.text(l,14,y); y+=6; }); y+=3;
  const cols=[14,36,96,128,156]; const fila=(arr,b)=>{ if(y>240){ doc.addPage(); y=20; } doc.setFont("helvetica",b?"bold":"normal"); doc.setFontSize(9); arr.forEach((t,i)=>doc.text(doc.splitTextToSize(String(t||"—"),(cols[i+1]||198)-cols[i]-2)[0],cols[i],y)); y+=6.5; doc.setDrawColor(200); doc.line(14,y-4.5,196,y-4.5); };
  fila(["Fecha","Vacuna","Dosis","Lote","Vacunador/a"],true);
  regs.forEach(h=>{ const r=regla(h.dosis)||{vac:h.dosis,dosis:""}; fila([fmt(h.fecha),nombreSisa(r,p,h.fecha),dosisSisa(r),h.lote||"",h.vacunador||opt.vacunador||""]); });
  if(!regs.length) fila(["","Sin vacunas registradas para el período elegido","","",""]);
  y+=8; doc.setFont("helvetica","normal"); doc.setFontSize(10);
  doc.splitTextToSize("Se extiende la presente a pedido del/la interesado/a, para ser presentada ante quien corresponda, en Salta, a "+fmt(iso(hoy))+".",175).forEach(l=>{ if(y>262){doc.addPage();y=20;} doc.text(l,14,y); y+=6; });
  y=Math.max(y+22,236); if(y>262){ doc.addPage(); y=60; }
  doc.setDrawColor(40); doc.line(20,y,90,y); doc.line(120,y,190,y); doc.setFontSize(8.5);
  doc.text("Firma y sello del vacunador/a",55,y+5,{align:"center"}); doc.text("Sello del Centro de Salud",155,y+5,{align:"center"});
  if(opt.vacunador) doc.text(opt.vacunador+(opt.matricula?" · Mat./Legajo "+opt.matricula:""),55,y+10,{align:"center"});
  doc.setFontSize(7); doc.setTextColor(110);
  doc.splitTextToSize("Documento emitido por el vacunatorio a partir de sus registros. Las dosis también se cargan en el registro nominal oficial (NomiVac/SISA). Ante cualquier duda, consultar en el Centro de Salud.",180).forEach((l,i)=>doc.text(l,14,280+i*3.5)); }
function constanciaDialogo(p){
  const alc=el("select",{id:"cn-alc"},[["hoy","Solo lo aplicado hoy"],["todo","Todo el historial"]].map(([k,t])=>el("option",{value:k},t)));
  const vac=el("input",{id:"cn-vac",value:S.ajustes.vacunador||"",placeholder:"Nombre y apellido",autocomplete:"off",style:"width:100%;box-sizing:border-box"});
  const mat=el("input",{id:"cn-mat",value:S.ajustes.matricula||"",placeholder:"Matrícula o legajo (opcional)",autocomplete:"off",style:"width:100%;box-sizing:border-box"});
  const guardarAj=()=>{ S.ajustes.vacunador=vac.value.trim(); S.ajustes.matricula=mat.value.trim(); save(); };
  const armar=async()=>{ try{ await cargarJsPDF(); }catch(e){ toast(e.message); return null; }
    guardarAj(); const regs=registrosConstancia(p,alc.value); const doc=new window.jspdf.jsPDF({unit:"mm",format:"a4"}); dibujarConstancia(doc,p,regs,{vacunador:vac.value.trim(),matricula:mat.value.trim()});
    return {regs,blob:doc.output("blob"),nombre:"Constancia_"+slug(p.apellido||"paciente")+"_"+(p.dni||"")+"_"+iso(hoy)+".pdf"}; };
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"},
    el("p",{class:"small muted"},"Arma una constancia con texto formal, la fecha de hoy y lugar para firma y sello. Después la compartís por WhatsApp, mail o la imprimís."),
    el("label",{},"¿Qué vacunas incluye?",alc),el("label",{},"Vacunador/a que firma",vac),el("label",{},"Matrícula o legajo",mat),
    el("button",{class:"btn big",onclick:async()=>{ const a=await armar(); if(!a) return; const f=puedeCompartir(a.nombre,a.blob,"application/pdf");
        if(f){ try{ await navigator.share({files:[f],title:a.nombre,text:textoConstancia(p,a.regs)}); }catch(e){ if(!e||e.name!=="AbortError") await descargarArchivo(a.nombre,a.blob,"application/pdf"); } }
        else { await descargarArchivo(a.nombre,a.blob,"application/pdf"); toast("Se descargó el PDF. Adjuntalo en WhatsApp o en el mail."); } }},"📤 Compartir el PDF (WhatsApp, mail…)"),
    el("button",{class:"btn ghost",onclick:async()=>{ const a=await armar(); if(a) descargarArchivo(a.nombre,a.blob,"application/pdf"); }},"⬇ Descargar / imprimir"),
    p.telefono?el("button",{class:"btn ghost",onclick:()=>{ guardarAj(); const t=telWA(p); window.open("https://wa.me/549"+t+"?text="+encodeURIComponent(textoConstancia(p,registrosConstancia(p,alc.value))),"_blank","noopener"); }},"💬 Mandar el detalle en texto por WhatsApp"):null,
    el("button",{class:"btn ghost",onclick:()=>{ guardarAj(); const regs=registrosConstancia(p,alc.value); location.href="mailto:?subject="+encodeURIComponent("Constancia de vacunación")+"&body="+encodeURIComponent(textoConstancia(p,regs)); }},"✉ Mandar el detalle en texto por mail"),
    el("p",{class:"small muted"},"Escribí la dirección o el número solo si la persona te lo pide. Lo aplicado también hay que cargarlo en NomiVac."));
  abrirOverlay("Constancia de vacunación",c); }

/* ===================== CARNET DE VACUNACIÓN (frente: datos · dorso: tabla enmarcada) y MARCA DE AGUA ===================== */
// Marca de agua: usa SOLO el logo que Nelson subió en Registro → Logo (queda en el celular; no está en el repo)
function marcaDeAgua(doc,W,H,tam){ const L=S.ajustes&&S.ajustes.logo; if(!L) return;
  try{ const fmtImg=/^data:image\/jpe?g/i.test(L)?"JPEG":"PNG"; const t=tam||Math.min(W,H)*0.62;
    if(doc.GState&&doc.setGState){ doc.saveGraphicsState(); doc.setGState(new doc.GState({opacity:0.08})); doc.addImage(L,fmtImg,(W-t)/2,(H-t)/2,t,t); doc.restoreGraphicsState(); }
    else doc.addImage(L,fmtImg,(W-t)/2,(H-t)/2,t,t,undefined,"NONE"); }catch(e){} }
const ORDEN_VAC=[/bcg/,/hepatitis b/,/quintuple|pentavalente|quíntuple/,/salk|ipv|polio/,/rotavirus/,/neumococo/,/meningo/,/gripe|antigripal|influenza/,/hepatitis a/,/triple viral|doble viral|sarampion|sarampión/,/varicela/,/celular|dpt/,/acelular|dtpa/,/doble|dt\b/,/vph|papiloma/,/fiebre amarilla/,/dengue/,/vsr|sincicial/,/rabia|antirr/];
const rangoVac=n=>{ n=norm(n); const i=ORDEN_VAC.findIndex(r=>r.test(n)); return i<0?99:i; };
// Formato del Centro: libreta A5 apaisada de 2 caras. Cara 1: calendario (izquierda) + tapa con datos (derecha). Cara 2: grilla fija vacuna/dosis con fecha, lote y firma y sello.
const CARNET_NINOS={titulo:"NIÑOS Y ADOLESCENTES",
 izq:[["HEPATITIS B (HB)",[["Neonatal","neo"]],/hepatitis b/],["BCG",[["Única dosis","u"]],/bcg/],["ROTAVIRUS",[["1ª dosis","1"],["2ª dosis","2"]],/rotavirus/],["NEUMOCOCO CONJUGADA",[["1ª dosis","1"],["2ª dosis","2"],["Refuerzo","r"]],/neumococo/],["QUÍNTUPLE (DTP-HB-Hib)",[["1ª dosis","1"],["2ª dosis","2"],["3ª dosis","3"],["1º Refuerzo","r"]],/quintuple|pentavalente/],["ANTIPOLIOMIELÍTICA INACTIVADA (IPV)",[["1ª dosis","1"],["2ª dosis","2"],["3ª dosis","3"],["Refuerzo","r"]],/salk|ipv|polio/],["MENINGOCOCO (ACYW)",[["1ª dosis","1"],["2ª dosis","2"],["Refuerzo","r"],["Única dosis","u"]],/meningo/]],
 der:[["ANTIGRIPAL",[["1ª dosis","1"],["2ª dosis","2"]],/gripe|antigripal|influenza/],["HEPATITIS A (HA)",[["Única dosis","u"]],/hepatitis a/],["TRIPLE VIRAL (SRP)",[["1ª dosis","1"],["2ª dosis","2"]],/triple viral|sarampion|sarampión/],["VARICELA",[["1ª dosis","1"],["2ª dosis","2"]],/varicela/],["TRIPLE BACTERIANA CELULAR (DTP)",[["2º Refuerzo","r"]],/celular|dpt/],["TRIPLE BACTERIANA ACELULAR (dTpa)",[["Refuerzo","r"]],/acelular|dtpa/],["VIRUS PAPILOMA HUMANO (VPH)",[["Única dosis","u"]],/vph|papiloma/],["FIEBRE AMARILLA (FA)",[["1ª dosis","1"],["Refuerzo","r"]],/fiebre amarilla/]],
 cal:[["Recién nacido","BCG · Hepatitis B (primeras 12 horas)"],["2 meses","Neumococo · Quíntuple · IPV · Rotavirus (1ª)"],["3 meses","Meningococo (1ª)"],["4 meses","Neumococo · Quíntuple · IPV · Rotavirus (2ª)"],["5 meses","Meningococo (2ª)"],["6 meses","Quíntuple · IPV (3ª) · Antigripal anual"],["12 meses","Neumococo (refuerzo) · Hepatitis A · Triple viral (1ª)"],["15 meses","Meningococo (refuerzo) · Varicela (1ª)"],["18 meses","Quíntuple (refuerzo) · Fiebre amarilla*"],["5 años","IPV · Triple viral · Varicela · Triple bacteriana celular"],["11 años","VPH · dTpa · Meningococo · Hepatitis B (completar) · Fiebre amarilla*"]],
 nota:"* Fiebre amarilla: solo en zona de riesgo. Consultá siempre con el equipo de salud."};
const CARNET_ADULTOS={titulo:"ADULTOS",
 izq:[["HEPATITIS B (HB)",[["1ª dosis","1"],["2ª dosis","2"],["3ª dosis","3"]],/hepatitis b/],["ANTIGRIPAL",[["Dosis anual","1"],["Dosis anual","2"],["Dosis anual","3"]],/gripe|antigripal|influenza/],["NEUMOCOCO CONJUGADA",[["Única dosis","u"]],/neumococo/],["TRIPLE BACTERIANA ACELULAR (dTpa)",[["Una dosis","u"],["Refuerzo","r"]],/acelular|dtpa/]],
 der:[["DOBLE BACTERIANA (dT)",[["1ª dosis","1"],["2ª dosis","2"],["3ª dosis","3"],["Refuerzo","r"]],/doble bacteriana|\bdt\b/],["DOBLE / TRIPLE VIRAL (SR / SRP)",[["1ª dosis","1"],["2ª dosis","2"]],/triple viral|doble viral|sarampion|sarampión/],["VIRUS SINCICIAL RESPIRATORIO (VSR)",[["Única dosis","u"]],/vsr|sincicial/],["FIEBRE AMARILLA (FA)",[["Única dosis","u"]],/fiebre amarilla/],["HEPATITIS A (HA)",[["Única dosis","u"]],/hepatitis a/]],
 cal:[["Desde los 15 años","Triple viral · dT (refuerzo cada 10 años) · Hepatitis B (completar)"],["Adultos","Antigripal anual (riesgo) · Neumococo (riesgo) · dT cada 10 años"],["Embarazadas","Antigripal · dTpa (desde la semana 20) · VSR (semana 32 a 36) · Hepatitis B"],["Puérperas","Antigripal (hasta 10 días, si no la recibió)"],["Personal de salud","Antigripal anual · Hepatitis B · Triple viral · dTpa cada 5 años*"],["65 años y más","Antigripal anual · Neumococo conjugada"]],
 nota:"* dTpa cada 5 años: personal que atiende menores de 12 meses."};
function claveDosis(t){ t=norm(t||""); if(/neonat/.test(t)) return "neo"; if(/unica|unico/.test(t)) return "u"; if(/ref/.test(t)) return "r"; const m=/(\d)\s*(er|ra|da|ro|°|º)?\s*dosis|^(\d)/.exec(t)||/(\d)/.exec(t); return m?(m[1]||m[3]):""; }
function dibujarCarnetNuevo(doc,p){
  const W=220,H=150, est="Centro de Salud N° 41", azul=[0,91,159], gris=[225,225,225];
  const adulto=p.nac&&edadMeses(p.nac)>=18*12; const T=adulto?CARNET_ADULTOS:CARNET_NINOS;
  const nom=((p.nombre||"")+" "+(p.apellido||"")).trim();
  // ---- CARA 1: calendario (izq) + tapa con datos (der) ----
  marcaDeAgua(doc,W,H,100);
  doc.setDrawColor(90); doc.setLineWidth(0.4); doc.rect(6,6,W-12,H-12);
  doc.setTextColor(20); doc.setFont("helvetica","bold"); doc.setFontSize(11); doc.text("Calendario de Vacunación",10,14);
  doc.setFont("helvetica","normal"); doc.setFontSize(7); doc.text("Este documento es importante, cuidalo.",10,18.5);
  let y=25; doc.setFontSize(7.2);
  T.cal.forEach(([ed,vs],i)=>{ const l=doc.splitTextToSize(vs,66); const h=Math.max(1,l.length)*3.4+2.4; if(i%2===0){ doc.setFillColor(...gris); doc.rect(9,y-3.6,96,h,"F"); }
    doc.setFont("helvetica","bold"); doc.text(ed,10.5,y); doc.setFont("helvetica","normal"); doc.text(l,36,y); y+=h; });
  doc.setFontSize(6.2); doc.setTextColor(90); doc.splitTextToSize(T.nota,94).forEach(l=>{ doc.text(l,10.5,y+2); y+=3; });
  doc.setDrawColor(150); doc.line(108,10,108,H-10);
  // tapa
  const X=114, Wd=W-X-10; doc.setTextColor(20); doc.setFont("helvetica","bold"); doc.setFontSize(15); doc.text("Carnet de Vacunación",X,19); doc.setFontSize(10); doc.text(T.titulo,X,26);
  doc.setFont("helvetica","normal"); doc.setFontSize(8); doc.text("Las vacunas son obligatorias.",X,32);
  const campos=[["Nombre y Apellido",nom.toUpperCase()],["Fecha de Nacimiento",p.nac?fmt(p.nac):""],[(p.tipodoc||"DNI"),p.dni||""],["Teléfono",p.telefono||""],["Domicilio",[p.domicilio,p.barrio?("B° "+p.barrio):""].filter(Boolean).join(" · ")],["Localidad","Tres Cerritos"],["Provincia","Salta"]];
  campos.forEach(([et,v],i)=>{ const yy=38+i*11.5; if(i%2===0){ doc.setFillColor(...gris); doc.rect(X-2,yy-1,Wd+4,10.5,"F"); } doc.setDrawColor(120); doc.setLineWidth(0.2); doc.line(X-2,yy+9.5,X+Wd+2,yy+9.5);
    doc.setFont("helvetica","normal"); doc.setFontSize(6.5); doc.setTextColor(90); doc.text(et,X,yy+2.8); doc.setFont("helvetica","bold"); doc.setFontSize(10); doc.setTextColor(20); doc.text(doc.splitTextToSize(String(v||""),Wd-2)[0]||"",X,yy+7.8); });
  doc.setFont("helvetica","normal"); doc.setFontSize(7); doc.setTextColor(90); doc.text("Centro de Salud N° 41 Gerónimo Angeletti · Tres Cerritos · Salta",X,H-12);
  if(p.tutor){ doc.setFontSize(6.5); doc.text("Madre, padre o tutor: "+p.tutor,X,H-16); }
  // ---- CARA 2: grilla fija ----
  doc.addPage(); marcaDeAgua(doc,W,H,100);
  const regs=aplicacionesDe(p).map(h=>{ const r=regla(h.dosis)||{vac:h.dosis,dosis:""}; return {h,vac:nombreSisa(r,p,h.fecha),dosis:dosisSisa(r)}; }).sort((a,b)=>a.h.fecha<b.h.fecha?-1:1);
  const grupos=[...T.izq,...T.der]; const asign=new Map(); const otras=[];
  regs.forEach(r=>{ const n=norm(r.vac); const g=grupos.find(x=>x[2].test(n)); if(!g){ otras.push(r); return; }
    const sl=g[1]; const k=claveDosis(r.dosis); let idx=sl.findIndex((x,i)=>x[1]===k&&!asign.has(g[0]+i));
    if(idx<0&&k==="r") idx=sl.findIndex((x,i)=>x[1]==="r"&&!asign.has(g[0]+i));
    if(idx<0) idx=sl.findIndex((x,i)=>!asign.has(g[0]+i)&&(x[1]==="1"||x[1]==="2"||x[1]==="3"||x[1]==="u"||x[1]==="r")&&!regs.some(o=>o!==r&&grupos.find(z=>z[2].test(norm(o.vac)))===g&&claveDosis(o.dosis)===x[1]));
    if(idx<0) otras.push(r); else asign.set(g[0]+idx,r); });
  const cols=[0,27,44,60,76,100]; // relativo: vacuna, dosis, fecha, lote, firma
  const tabla=(x0,lista,filasExtra,y0,alto,off)=>{ const w=cols[5]; doc.setFont("helvetica","bold"); doc.setFontSize(6.4); doc.setTextColor(20); doc.setFillColor(...gris); doc.rect(x0,y0,w,8,"F");
    doc.text("Vacuna",x0+cols[0]+13.5,y0+5,{align:"center"}); doc.text("Dosis",x0+cols[1]+8.5,y0+5,{align:"center"}); doc.text("Fecha",x0+cols[2]+8,y0+5,{align:"center"}); doc.text("Lote",x0+cols[3]+8,y0+5,{align:"center"}); doc.text("Vacunatorio",x0+cols[4]+12,y0+3.4,{align:"center"}); doc.text("Firma y Sello",x0+cols[4]+12,y0+6.5,{align:"center"});
    let y=y0+8; doc.setDrawColor(110); doc.setLineWidth(0.25);
    lista.forEach(g=>{ const h=g[1].length*alto; doc.setFont("helvetica","bold"); doc.setFontSize(6); const nl=doc.splitTextToSize(g[0],cols[1]-3); doc.text(nl,x0+cols[0]+13.5,y+h/2-(nl.length-1)*1.2+0.8,{align:"center"});
      g[1].forEach(([lab],i)=>{ const r=asign.get(g[0]+i); const yy=y+i*alto; doc.setFont("helvetica","normal"); doc.setFontSize(6.2); doc.text(lab,x0+cols[1]+8.5,yy+alto/2+1,{align:"center"});
        if(r){ doc.setFont("helvetica","bold"); doc.setFontSize(6.2); doc.text(fmt(r.h.fecha),x0+cols[2]+8,yy+alto/2+1,{align:"center"}); doc.text(doc.splitTextToSize(String(r.h.lote||""),cols[4]-cols[3]-1)[0]||"",x0+cols[3]+8,yy+alto/2+1,{align:"center"}); doc.setFontSize(5.4); doc.text(["Centro de Salud","N° 41"],x0+cols[4]+12,yy+alto/2-0.2,{align:"center"}); }
        doc.line(x0+cols[1],yy+alto,x0+w,yy+alto); });
      doc.setLineWidth(0.45); doc.line(x0,y+h,x0+w,y+h); doc.setLineWidth(0.25); y+=h; });
    if(filasExtra){ doc.setFont("helvetica","bold"); doc.setFontSize(6.4); doc.text("OTRAS",x0+cols[0]+13.5,y+filasExtra*alto/2+1,{align:"center"});
      for(let i=0;i<filasExtra;i++){ const yy=y+i*alto; const r=otras[i+(off||0)];
        if(r){ doc.setFont("helvetica","normal"); doc.setFontSize(5.4); doc.text(doc.splitTextToSize(r.vac+" "+r.dosis,cols[2]-cols[1]-1).slice(0,2),x0+cols[1]+1,yy+alto/2-0.4); doc.setFont("helvetica","bold"); doc.setFontSize(6.2); doc.text(fmt(r.h.fecha),x0+cols[2]+8,yy+alto/2+1,{align:"center"}); doc.text(String(r.h.lote||""),x0+cols[3]+8,yy+alto/2+1,{align:"center"}); doc.setFontSize(5.4); doc.text(["Centro de Salud","N° 41"],x0+cols[4]+12,yy+alto/2-0.2,{align:"center"}); }
        doc.line(x0+cols[1],yy+alto,x0+w,yy+alto); } y+=filasExtra*alto; }
    doc.setLineWidth(0.5); doc.rect(x0,y0,w,y-y0); doc.setLineWidth(0.25); [1,2,3,4].forEach(i=>doc.line(x0+cols[i],y0+8,x0+cols[i],y)); };
  const nIzq=T.izq.reduce((t,g)=>t+g[1].length,0), nDer=T.der.reduce((t,g)=>t+g[1].length,0), tot=Math.max(nIzq,nDer+4);
  const alto=Math.min(6.9,(H-12-8-14)/tot); const yTab=10;
  const exI=Math.max(0,tot-nIzq); tabla(8,T.izq,exI,yTab,alto,0); tabla(W-8-cols[5],T.der,Math.max(0,tot-nDer),yTab,alto,exI);
  doc.setFont("helvetica","normal"); doc.setFontSize(6); doc.setTextColor(90); doc.text("Carnet de vacunación · "+nom.toUpperCase()+" · emitido el "+fmt(iso(hoy))+" · Centro de Salud N° 41 Gerónimo Angeletti · Tres Cerritos",W/2,H-6.5,{align:"center"});
}

/* ===================== CARNET SOBRE LA PLANTILLA OFICIAL (CUV en blanco, incluida en la app) ===================== */
// Se dibujan encima de las imágenes del carnet en blanco: datos del paciente, dosis, fechas, lotes y sello. Medidas en puntos (623,6 x 425,2).
const R=(...a)=>a;
const CPL={
 ninos:{img:"carnet/ninos",
  xL:{dosis:[109,163],fecha:[163,200],lote:[200,239],firma:[239,307]}, xR:{dosis:[385.2,438.1],fecha:[438.1,475.9],lote:[475.9,514.3],firma:[514.3,582]},
  izq:[{re:/hepatitis b/,rows:[["neo",43,71]]},{re:/bcg/,rows:[["u",71,99]]},{re:/rotavirus/,rows:[["1",99,117.5],["2",117.5,135.7]]},{re:/neumococo/,rows:[["1",135.7,154.1],["2",154.1,171.8],["r",171.8,190.2]]},{re:/quintuple|pentavalente/,rows:[["1",190.2,208.7],["2",208.7,226.6],["3",226.6,244.8],["r",244.8,263.6]]},{re:/salk|ipv|polio/,rows:[["1",263.6,281],["2",281,299.4],["3",299.4,317.9],["r",317.9,336.1]]},{re:/meningo/,rows:[["1",336.1,353.8],["2",353.8,372.2],["r",372.2,390.2],["u",390.2,408.3]]}],
  der:[{re:/gripe|antigripal|influenza/,rows:[["1",43,61.2],["2",61.2,79.9],["3",79.9,97.7]]},{re:/hepatitis a/,rows:[["u",97.7,126.3]]},{re:/triple viral|sarampion|sarampión/,rows:[["1",126.3,144.5],["2",144.5,162.7]]},{re:/varicela/,rows:[["1",162.7,180.9],["2",180.9,199.1]]},{re:/celular|dpt/,rows:[["r",199.1,233]]},{re:/acelular|dtpa/,rows:[["r",233,267.4]]},{re:/vph|papiloma/,rows:[["u",267.4,305.1]]},{re:/fiebre amarilla/,rows:[["1",305.1,322.2],["r",322.2,340]]}],
  otrasL:[], otrasR:[R(340,357.2),R(357.2,375.4),R(375.4,392.5),R(392.5,408.3)], dosisImpresa:true},
 adultos:{img:"carnet/adultos",
  xL:{dosis:[102,145.4],fecha:[145.4,187.4],lote:[187.4,228.8],firma:[228.8,290]}, xR:{dosis:[412,455.4],fecha:[455.4,497.4],lote:[497.4,538.8],firma:[538.8,600]},
  izq:[{re:/doble bacteriana|\bdt\b/,rows:[["s",60,81.6],["s",81.6,103.8],["s",103.8,124.3],["s",124.3,146.5]]},{re:/acelular|dtpa/,rows:[["s",146.5,168.6],["s",168.6,190.8],["s",190.8,212.4],["s",212.4,233.6]]},{re:/triple viral|doble viral|sarampion|sarampión/,rows:[["s",233.6,255.2],["s",255.2,276.7]]},{re:/neumococo/,rows:[["s",276.7,298.3],["s",298.3,319.4],["s",319.4,340]]},{re:/hepatitis b/,rows:[["1",340,364.4],["2",364.4,386.5],["3",386.5,408.3]],impresa:true}],
  der:[{re:/gripe|antigripal|influenza/,rows:[["s",60,81.6],["s",81.6,103.8],["s",103.8,124.3],["s",124.3,146.5],["s",146.5,168.6],["s",168.6,190.8],["s",190.8,214.4]]},{re:/vsr|sincicial/,rows:[["s",214.4,253.2]]}],
  otrasL:[], otrasR:[R(253.2,275.2),R(275.2,299),R(299,321.5),R(321.5,342.6),R(342.6,364.4),R(364.4,386.5),R(386.5,408.3)], dosisImpresa:false}};
const COVER_Y=[154.6,186,218,247.3,277.6,313.8,345.5], COVER_X=[407.6,414.6,363.6,377.4,380.8,380.4,380.3];
const _imgsCarnet={};
async function imgCarnet(base,n){ const k=base+"-"+n; if(_imgsCarnet[k]) return _imgsCarnet[k];
  const r=await fetch(k+".jpg"); if(!r.ok) throw new Error("sin plantilla"); const b=await r.blob();
  return _imgsCarnet[k]=await new Promise((ok,no)=>{ const f=new FileReader(); f.onload=()=>ok(f.result); f.onerror=no; f.readAsDataURL(b); }); }
function asignarCarnet(regs,grupos){ const asign=new Map(), otras=[]; const grupoDe=r=>grupos.find(g=>g.re.test(norm(r.vac)));
  regs.forEach(r=>{ const g=grupoDe(r); if(!g){ otras.push(r); return; } const k=claveDosis(r.dosis); const rows=g.rows; const libre=i=>!asign.has(g.re.source+i);
    let i=rows.findIndex((x,j)=>x[0]===k&&libre(j)); if(i<0&&k==="r") i=rows.findIndex((x,j)=>x[0]==="r"&&libre(j));
    if(i<0) i=rows.findIndex((x,j)=>x[0]==="s"&&libre(j));
    if(i<0) i=rows.findIndex((x,j)=>libre(j)&&!regs.some(o=>o!==r&&grupoDe(o)===g&&claveDosis(o.dosis)===x[0]));
    if(i<0) otras.push(r); else asign.set(g.re.source+i,r); });
  return {asign,otras}; }
function dibujarCarnetPlantilla(doc,p,img1,img2,C){
  const W=623.622,H=425.197; const adulto=C===CPL.adultos;
  const sello=(x,y,w,h)=>{ doc.setFont("helvetica","bold"); doc.setFontSize(6.2); doc.setTextColor(20); doc.text("Centro de Salud",x+w/2,y+h/2-0.6,{align:"center"}); doc.text("N° 41",x+w/2,y+h/2+6.4,{align:"center"}); };
  const mark=()=>{ const L=S.ajustes&&S.ajustes.logo; if(!L) return; try{ const f=/^data:image\/jpe?g/i.test(L)?"JPEG":"PNG"; const t=300; if(doc.GState&&doc.setGState){ doc.saveGraphicsState(); doc.setGState(new doc.GState({opacity:0.12})); doc.addImage(L,f,(W-t)/2,(H-t)/2,t,t); doc.restoreGraphicsState(); } }catch(e){} };
  // CARA 1
  doc.addImage(img1,"JPEG",0,0,W,H); mark();
  const nom=((p.nombre||"")+" "+(p.apellido||"")).trim().toUpperCase();
  const dom=[p.domicilio,p.barrio?("B° "+p.barrio):""].filter(Boolean).join(" · ");
  const vals=[nom,p.nac?fmt(p.nac):"",p.dni||"",p.telefono||"",dom,"Tres Cerritos, Salta","Salta"];
  doc.setFont("helvetica","bold"); doc.setTextColor(0);
  vals.forEach((v,i)=>{ let sz=i===4?9.2:10.5; const maxW=594-COVER_X[i]; doc.setFontSize(sz); while(sz>6&&doc.getTextWidth(v)>maxW){ sz-=0.4; doc.setFontSize(sz); } doc.text(String(v),COVER_X[i],COVER_Y[i]); });
  // CARA 2
  doc.addPage(); doc.addImage(img2,"JPEG",0,0,W,H); mark();
  const regs=aplicacionesDe(p).map(h=>{ const r=regla(h.dosis)||{vac:h.dosis,dosis:""}; return {h,vac:nombreSisa(r,p,h.fecha),dosis:dosisSisa(r)}; }).sort((a,b)=>a.h.fecha<b.h.fecha?-1:1);
  const {asign,otras}=asignarCarnet(regs,[...C.izq,...C.der]);
  const celda=(r,xs,a,b,etDosis)=>{ const cy=(a+b)/2; doc.setTextColor(0); doc.setFont("helvetica","bold");
    if(etDosis){ doc.setFont("helvetica","normal"); doc.setFontSize(5.4); const t=doc.splitTextToSize(r.dosis||"",xs.dosis[1]-xs.dosis[0]-3).slice(0,2); doc.text(t,(xs.dosis[0]+xs.dosis[1])/2,cy-(t.length-1)*2.5+1.5,{align:"center"}); doc.setFont("helvetica","bold"); }
    doc.setFontSize(5.8); doc.text(fmt(r.h.fecha),(xs.fecha[0]+xs.fecha[1])/2,cy+2,{align:"center"});
    const lt=String(r.h.lote||""); if(lt){ let sz=lt.length<=6?8.5:6; doc.setFontSize(sz); const mw=xs.lote[1]-xs.lote[0]-3; while(sz>4&&doc.getTextWidth(lt)>mw){ sz-=0.3; doc.setFontSize(sz); } doc.text(lt,(xs.lote[0]+xs.lote[1])/2,cy+2.4,{align:"center"}); }
    sello(xs.firma[0],a,xs.firma[1]-xs.firma[0],b-a); };
  [[C.izq,C.xL],[C.der,C.xR]].forEach(([gs,xs])=>gs.forEach(g=>g.rows.forEach(([k,a,b],i)=>{ const r=asign.get(g.re.source+i); if(r) celda(r,xs,a,b,!C.dosisImpresa&&!g.impresa); })));
  let oi=0; [[C.otrasL,C.xL],[C.otrasR,C.xR]].forEach(([rows,xs])=>rows.forEach(([a,b])=>{ const r=otras[oi++]; if(!r) return;
    doc.setFont("helvetica","normal"); doc.setFontSize(5); doc.setTextColor(0); const t=doc.splitTextToSize((r.vac+" "+(r.dosis||"")).trim(),xs.dosis[1]-xs.dosis[0]-3).slice(0,3); doc.text(t,xs.dosis[0]+1.5,(a+b)/2-(t.length-1)*2.4+1.4);
    celda(r,xs,a,b,false); }));
  // Si hay más vacunas «otras» que renglones en el carnet, siguen en una hoja de continuación: nada aplicado queda sin salir
  const resto=otras.slice(oi); if(resto.length){ const L=[...resto]; while(L.length){ doc.addPage(); doc.setFillColor(255); doc.rect(0,0,W,H,"F"); mark(); doc.setTextColor(0); doc.setFont("helvetica","bold"); doc.setFontSize(10); doc.text("Carnet Unificado de Vacunación — Otras vacunas (continuación)",20,24); doc.setFontSize(8); doc.setFont("helvetica","normal"); doc.text(nom+(docTxt(p)?" · "+docTxt(p):""),20,36);
    const cols=[20,230,300,370,440,604]; const hs=["Vacuna","Dosis","Fecha","Lote","Firma y sello"]; doc.setDrawColor(60); doc.setFont("helvetica","bold"); doc.setFontSize(8); hs.forEach((t,i)=>{ doc.text(t,(cols[i]+cols[i+1])/2,50,{align:"center"}); }); let y=56;
    L.splice(0,14).forEach(r=>{ doc.rect(cols[0],y,cols[5]-cols[0],22); cols.slice(1,5).forEach(x=>doc.line(x,y,x,y+22)); doc.setFont("helvetica","normal"); doc.setFontSize(7); const t=doc.splitTextToSize(r.vac||"",200).slice(0,2); doc.text(t,cols[0]+3,y+9); doc.setFontSize(6.5); doc.text(doc.splitTextToSize(r.dosis||"",64).slice(0,2),(cols[1]+cols[2])/2,y+9,{align:"center"}); doc.text(fmt(r.h.fecha),(cols[2]+cols[3])/2,y+13,{align:"center"}); doc.text(String(r.h.lote||""),(cols[3]+cols[4])/2,y+13,{align:"center"}); sello(cols[4],y,cols[5]-cols[4],22); y+=22; }); } }
}

/* ===================== CONSTANCIA DE VISITA (PDF con logo) ===================== */
function dibujarConstanciaVisita(doc,v,opt){
  const W=210; let y=42; const est=S.ajustes.establecimiento||estDefault(); marcaDeAgua(doc,W,297,120);
  doc.setFillColor(0,91,159); doc.rect(0,0,W,12,"F"); doc.setTextColor(255); doc.setFont("helvetica","bold"); doc.setFontSize(11); doc.text("Constancia de visita",14,8);
  doc.setFontSize(8); doc.setFont("helvetica","normal"); doc.text(est,W-14,8,{align:"right"});
  if(logoActual()){ try{ doc.addImage(logoActual(),/^data:image\/jpe?g/i.test(logoActual())?"JPEG":"PNG",W-34,15,20,20); }catch(e){} }
  const tipo=(TIPOS_VIS.find(t=>t[0]===(v.tipo||"vacunacion"))||[])[1]||"Visita"; const res=(RESULTADOS.find(r=>r[0]===v.resultado)||[])[1]||v.resultado||"";
  doc.setTextColor(20); doc.setFont("helvetica","normal"); doc.setFontSize(10.5);
  const parr="Se deja constancia de que el día "+fmt(v.fecha)+(v.hora?" a las "+v.hora+" hs":"")+", personal del "+est+" realizó una visita de tipo «"+tipo+"»"+(v.direccion?" en "+v.direccion:"")+(v.personas?", a: "+v.personas:"")+".";
  doc.splitTextToSize(parr,175).forEach(l=>{ doc.text(l,14,y); y+=6; }); y+=4;
  const fila=(et,val)=>{ if(!val) return; doc.setFont("helvetica","bold"); doc.setFontSize(9.5); doc.text(et,14,y); doc.setFont("helvetica","normal"); const l=doc.splitTextToSize(String(val),135); doc.text(l,58,y); y+=Math.max(1,l.length)*5.2+2; };
  fila("Tipo de visita",tipo); fila("Situación / enfermedad",v.detalle); fila("Resultado",res); fila("Personas visitadas",v.personas); fila("DNI",v.dni); fila("Vacunas aplicadas",v.vacunas); fila("Fecha de notificación",v.notificacion?fmt(v.notificacion):"");
  fila("Dirección",v.direccion); if(v.lat!=null) fila("Ubicación (GPS)",v.lat+", "+v.lng); fila("Observaciones",v.obs);
  y=Math.max(y+24,236); if(y>262){ doc.addPage(); marcaDeAgua(doc,W,297,120); y=60; }
  doc.setDrawColor(40); doc.line(20,y,90,y); doc.line(120,y,190,y); doc.setFontSize(8.5); doc.setFont("helvetica","normal");
  doc.text("Firma y sello del vacunador/a",55,y+5,{align:"center"}); doc.text("Sello del Centro de Salud N° 41",155,y+5,{align:"center"});
  const vn=v.vacunador||S.ajustes.vacunador||""; if(vn) doc.text(vn+(S.ajustes.matricula?" · Mat./Legajo "+S.ajustes.matricula:""),55,y+10,{align:"center"});
  doc.setFontSize(7); doc.setTextColor(110); doc.text("Emitida el "+fmt(iso(hoy))+" a partir de los registros del vacunatorio.",14,282); }
async function constanciaVisitaPDF(v){
  try{ await cargarJsPDF(); }catch(e){ toast(e.message); return; }
  const doc=new window.jspdf.jsPDF({unit:"mm",format:"a4"}); dibujarConstanciaVisita(doc,v);
  return guardarArchivo("Constancia_visita_"+(v.fecha||iso(hoy))+"_"+slug((v.personas||v.direccion||"visita").slice(0,30))+".pdf",doc.output("blob"),"application/pdf"); }
async function carnetPDF(p){
  try{ await cargarJsPDF(); }catch(e){ toast(e.message); return; }
  const nombre="Carnet_"+slug(p.apellido||"paciente")+"_"+(p.dni||"")+"_"+iso(hoy)+".pdf";
  try{ const adulto=p.nac&&edadMeses(p.nac)>=18*12; const C=adulto?CPL.adultos:CPL.ninos;
    const [i1,i2]=await Promise.all([imgCarnet(C.img,1),imgCarnet(C.img,2)]);
    const doc=new window.jspdf.jsPDF({unit:"pt",format:[623.622,425.197],orientation:"landscape"}); dibujarCarnetPlantilla(doc,p,i1,i2,C);
    return guardarArchivo(nombre,doc.output("blob"),"application/pdf");
  }catch(e){ // sin la plantilla (por ejemplo, sin haber abierto nunca la app con internet): diseño propio
    const doc=new window.jspdf.jsPDF({unit:"mm",format:[220,150],orientation:"landscape"}); dibujarCarnetNuevo(doc,p);
    return guardarArchivo(nombre,doc.output("blob"),"application/pdf"); } }
// Un solo PDF con una hoja por persona (para imprimir o compartir por WhatsApp)
async function certificadosPDF(lista,nombre,opt){
  try{ await cargarJsPDF(); }catch(e){ toast(e.message); return; }
  if(!lista.length){ toast("No hay nadie para el certificado"); return; }
  const doc=new window.jspdf.jsPDF({unit:"mm",format:"a4"});
  lista.forEach((p,i)=>{ if(i) doc.addPage(); dibujarCarnet(doc,p,opt||{}); });
  return guardarArchivo(nombre+"_"+iso(hoy)+".pdf",doc.output("blob"),"application/pdf"); }
function vacunadosEn(lista,desde,hasta){ return lista.filter(p=>(p.historial||[]).some(h=>(!desde||h.fecha>=desde)&&(!hasta||h.fecha<=hasta))); }

/* ===================== UNIR DATOS DE OTRO CELULAR ===================== */
const UN_CAMPOS=["apellido","nombre","tipodoc","nac","sexo","domicilio","barrio","tutor","telefono","escuela","curso","cargo","verif","esquema","faltanTxt","lat","lng"];
function unClavePac(p){ return norm((p.apellido||"")+"|"+(p.nombre||"")+"|"+(p.nac||"")); }
function unSiguienteSD(extra){ let max=0; const ver=x=>{ const m=/^SD-(\d+)$/.exec(x||""); if(m) max=Math.max(max,+m[1]); }; (S.pacientes||[]).forEach(x=>ver(x.idInt)); (S.papelera||[]).forEach(x=>ver(x.idInt)); (extra||[]).forEach(ver); return "SD-"+String(max+1).padStart(4,"0"); }
function unOrgDe(q){ return (S.organismos||[]).find(x=>!x.deleted&&norm(x.nombre)===norm(q.nombre)&&norm(x.detalle||"")===norm(q.detalle||"")); }
// Mira la copia SIN tocar nada y arma el resumen
function planUnion(d){
  const plan={pac:[],visitas:[],turnos:[],frio:[],casos:[],lotes:[],orgNuevos:[],orgCompleta:[],adj:[]};
  (d.pacientes||[]).forEach(q=>{ if(!q||q.ejemplo) return;
    let ex=(q.dni&&S.pacientes.find(x=>x.dni===q.dni))||S.pacientes.find(x=>x.id===q.id); let estado="nuevo", completa=[], vacNuevas=0;
    if(ex){ estado="ya"; UN_CAMPOS.forEach(k=>{ if((ex[k]==null||ex[k]==="")&&q[k]!=null&&q[k]!=="") completa.push(k); });
      (q.historial||[]).forEach(h=>{ if(!(ex.historial||[]).some(x=>x.rid===h.rid||(x.dosis===h.dosis&&x.fecha===h.fecha))) vacNuevas++; }); }
    else { vacNuevas=(q.historial||[]).length; if(!q.dni){ const ck=unClavePac(q); if(ck!=="||"&&S.pacientes.some(x=>!x.ejemplo&&unClavePac(x)===ck)) estado="dup"; } }
    plan.pac.push({q,ex,estado,completa,vacNuevas}); });
  const nuevos=(L,K)=>(L||[]).filter(x=>x&&!x.ejemplo&&!(S[K]||[]).some(y=>y.id===x.id));
  plan.visitas=nuevos(d.visitas,"visitas"); plan.turnos=nuevos(d.turnos,"turnos"); plan.frio=nuevos(d.frio,"frio"); plan.casos=nuevos(d.casos,"casos");
  (d.lotes||[]).forEach(l=>{ const ex=(S.lotes||[]).find(x=>x.vacuna===l.vacuna&&x.lote===l.lote); if(!ex) plan.lotes.push({l,nuevo:true}); else { const m=(l.movs||[]).filter(m=>!(ex.movs||[]).some(x=>x.tipo===m.tipo&&x.cant===m.cant&&x.fecha===m.fecha&&(x.motivo||"")===(m.motivo||""))); if(m.length) plan.lotes.push({l,ex,nuevo:false,movs:m}); } });
  (d.organismos||[]).forEach(o=>{ const ex=unOrgDe(o); if(!ex) plan.orgNuevos.push(o); else { const f=["resp","tel","dir"].filter(k=>o[k]&&!String(ex[k]||"").trim()); if(f.length) plan.orgCompleta.push({o,ex,f}); } });
  plan.adj=(d.adjuntos||[]).filter(a=>!(S.adjuntos||[]).some(x=>x.id===a.id));
  return plan; }
function unirCopia(d,opt){
  if(!soloAdmin("unir copias")) throw new Error("solo admin");
  const plan=opt&&opt.plan||planUnion(d); const on=opt&&opt.on||{}; const filas=opt&&opt.filas||plan.pac.map(it=>it.estado!=="dup");
  const res={nuevos:0,actualizados:0,vacunas:0,visitas:0,lotes:0};
  const map={}; // organismos de la otra copia -> organismo de este celular (por nombre, no por código)
  const sdUsados=[];
  plan.pac.forEach((it,i)=>{ if(!filas[i]) return; const q=it.q; let p=it.ex;
    if(!p){ p=JSON.parse(JSON.stringify(q)); p.historial=p.historial||[]; delete p.deleted; delete p._ent;
      if(S.pacientes.some(x=>x.id===p.id)) p.id=uid();
      if(!p.dni&&p.idInt&&(S.pacientes.some(x=>x.idInt===p.idInt)||sdUsados.includes(p.idInt))) p.idInt=unSiguienteSD(sdUsados);
      if(p.idInt) sdUsados.push(p.idInt);
      Almacen.alta("pacientes",p); res.nuevos++; res.vacunas+=p.historial.length; return; }
    let cambio=false;
    UN_CAMPOS.forEach(k=>{ if((p[k]==null||p[k]==="")&&q[k]!=null&&q[k]!==""){ p[k]=q[k]; cambio=true; } });
    if(q.embarazada&&!p.embarazada){p.embarazada=true;cambio=true;}
    if(q.docente&&!p.docente){p.docente=true;cambio=true;}
    if(q.autorizacion&&q.autorizacion.estado&&!(p.autorizacion&&p.autorizacion.estado)){p.autorizacion=Object.assign({},q.autorizacion);cambio=true;}
    ["grupos","riesgos"].forEach(k=>{ const u=[...new Set([...(p[k]||[]),...(q[k]||[])])]; if(u.length!==(p[k]||[]).length){ p[k]=u; cambio=true; } });
    p.historial=p.historial||[];
    (q.historial||[]).forEach(h=>{ if(!p.historial.some(x=>x.rid===h.rid||(x.dosis===h.dosis&&x.fecha===h.fecha))){ p.historial.push(Object.assign({},h)); res.vacunas++; cambio=true; } });
    Object.entries(q.aplicadas||{}).forEach(([id,f])=>{ const a=p.aplicadas=p.aplicadas||{}; if(!a[id]||a[id]<f){ a[id]=f; cambio=true; } });
    [...new Set(p.historial.map(h=>h.dosis))].forEach(id=>{ const last=p.historial.filter(h=>h.dosis===id).map(h=>h.fecha).sort().pop(); if(last&&(!p.aplicadas[id]||p.aplicadas[id]<last)) p.aplicadas[id]=last; });
    if(cambio){ p.updated_at=Date.now(); res.actualizados++; } });
  const si=k=>on[k]!==false;
  if(si("visitas")){ plan.visitas.forEach(v=>{ Almacen.alta("visitas",Object.assign({},v)); res.visitas++; }); }
  if(si("turnos")){ plan.turnos.forEach(t=>Almacen.alta("turnos",Object.assign({},t))); }
  if(si("frio")){ plan.frio.forEach(t=>Almacen.alta("frio",Object.assign({},t))); }
  if(si("casos")){ plan.casos.forEach(t=>Almacen.alta("casos",Object.assign({},t))); }
  if(si("lotes")){ S.lotes=S.lotes||[]; plan.lotes.forEach(x=>{ if(x.nuevo){ Almacen.alta("lotes",JSON.parse(JSON.stringify(x.l))); res.lotes++; return; } x.movs.forEach(m=>x.ex.movs.push(Object.assign({},m))); const l=x.l,ex=x.ex; if(!ex.vence&&l.vence) ex.vence=l.vence; if(l.desde&&(!ex.desde||l.desde<ex.desde)) ex.desde=l.desde; ex.updated_at=Date.now(); }); }
  if(si("organismos")){ S.organismos=S.organismos||[];
    plan.orgNuevos.forEach(o=>{ const c=Object.assign({},o); delete c.deleted; if(S.organismos.some(x=>x.id===c.id)) c.id=uid(); Almacen.alta("organismos",c); map[o.id]=c.id; });
    plan.orgCompleta.forEach(x=>{ x.f.forEach(k=>{ x.ex[k]=x.o[k]; }); x.ex.updated_at=Date.now(); map[x.o.id]=x.ex.id; res.orgCompletados=(res.orgCompletados||0)+1; });
    (d.organismos||[]).forEach(o=>{ if(!map[o.id]){ const ex=unOrgDe(o); if(ex) map[o.id]=ex.id; } });
    S.adjOrg=S.adjOrg||[]; (d.adjOrg||[]).forEach(a=>{ if(!S.adjOrg.some(x=>x.id===a.id)){ const c=Object.assign({},a); if(map[c.orgId]) c.orgId=map[c.orgId]; S.adjOrg.push(c); } }); }
  if(si("adj")){ S.adjuntos=S.adjuntos||[]; plan.adj.forEach(a=>{ S.adjuntos.push(Object.assign({},a)); res.adjuntos=(res.adjuntos||0)+1; }); }
  if(si("adj")||si("organismos")) guardarArchivosDeCopia(d); if(d.logo&&!S.ajustes.logo){ S.ajustes.logo=d.logo; setTimeout(pintarLogo,0); }
  normalizarIds(); save(); return res;
}
// Pantalla de resumen: se ve todo y se puede destildar antes de unir
function abrirUnirCopia(d,nombre){
  const plan=planUnion(d); const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  const filas=plan.pac.map(it=>it.estado!=="dup");
  { const cn={}; plan.pac.forEach(it=>{ const k=it.q.centroId||""; if(k&&k!==centroActualId()) cn[k]=(cn[k]||0)+1; }); const ks=Object.keys(cn); if(ks.length) c.append(el("div",{class:"note",style:"background:var(--accent-soft);color:var(--accent)"},"⚠ Esta copia trae pacientes de otro centro: "+ks.map(k=>centroPorId(k).corto+" ("+cn[k]+")").join(", ")+". Quedan con su centro; vos estás en "+centroPorId(centroActualId()).corto+".")); }
  c.append(el("p",{class:"muted"},"Copia «"+nombre+"». Esto es lo que se va a sumar a este celular: no se borra ni se pisa nada de lo que ya tenés. Destildá lo que no quieras unir y tocá Unir."));
  const cats=[["visitas","Visitas nuevas",plan.visitas.length],["turnos","Turnos nuevos",plan.turnos.length],["frio","Registros de cadena de frío nuevos",plan.frio.length],["casos","Casos de vigilancia nuevos",plan.casos.length],["lotes","Lotes y movimientos de stock nuevos",plan.lotes.length],["organismos","Organismos nuevos ("+plan.orgNuevos.length+") y para completar ("+plan.orgCompleta.length+")",plan.orgNuevos.length+plan.orgCompleta.length],["adj","Planillas y archivos nuevos",plan.adj.length]];
  const cks={}; const act=()=>{ const n=filas.filter(Boolean).length+cats.filter(([k])=>cks[k].checked).length; btn.disabled=!n; };
  const btn=el("button",{class:"btn",type:"button",onclick:()=>{ try{ const on={}; cats.forEach(([k])=>{ on[k]=cks[k].checked; }); const antes=S.pacientes.length; const r=unirCopia(d,{plan,filas,on}); const nNuevos=Math.max(r.nuevos,S.pacientes.length-antes); cerrarOverlay(); render();
        const pl=(n,u,m)=>n+" "+(n===1?u:m); const partes=[pl(nNuevos,"paciente nuevo","pacientes nuevos"),pl(r.actualizados,"completado","completados"),pl(r.vacunas,"vacuna","vacunas"),pl(r.visitas,"visita","visitas"),pl(r.lotes,"lote","lotes")+(r.orgCompletados?", "+pl(r.orgCompletados,"organismo completado","organismos completados"):"")];
        toast("Se unió: "+partes.join(", ")+"."); }catch(e){ toast("No se pudo unir: "+(e&&e.message||"error")); } }},"Unir lo tildado");
  const nNu=plan.pac.filter(i=>i.estado==="nuevo").length, nYa=plan.pac.filter(i=>i.estado==="ya").length, nDup=plan.pac.filter(i=>i.estado==="dup").length;
  c.append(el("div",{class:"card"},el("h3",{},"Pacientes: "+nNu+" nuevos, "+nYa+" que ya están, "+nDup+" posibles duplicados"),
    el("div",{style:"max-height:40vh;overflow:auto;display:flex;flex-direction:column;gap:6px"},plan.pac.map((it,i)=>{ const q=it.q; const ck=el("input",{type:"checkbox",checked:filas[i],onchange:e=>{ filas[i]=e.target.checked; act(); }});
      const det=it.estado==="nuevo"?"🆕 Nuevo"+(q.dni?"":" sin DNI (si el ID SD- ya existe acá, recibe otro)")+(it.vacNuevas?" · "+it.vacNuevas+" vacunas":""):it.estado==="ya"?"✔ Ya está"+(it.completa.length?" · completa "+it.completa.join(", "):"")+(it.vacNuevas?" · suma "+it.vacNuevas+" vacunas":"")+(!it.completa.length&&!it.vacNuevas?" · sin novedades":""):"⚠ Posible duplicado: mismo apellido, nombre y fecha (destildado)";
      return el("div",{class:"card",style:"padding:8px"},el("label",{class:"check",style:"font-weight:800"},ck,(((q.apellido||"")+" "+(q.nombre||"")).trim()||"(sin nombre)")+" · "+(q.dni?"DNI "+q.dni:(q.idInt?"ID "+q.idInt:"sin DNI"))),el("div",{class:"small"+(it.estado==="dup"?"":" muted"),style:it.estado==="dup"?"color:var(--warn)":""},det)); }))));
  cats.forEach(([k,t,n])=>{ const ck=el("input",{type:"checkbox",checked:n>0,disabled:!n,onchange:act}); cks[k]=ck; c.append(el("label",{class:"check card",style:"padding:10px"},ck,t+": "+n)); });
  act(); c.append(el("div",{class:"toolbar"},btn,el("button",{class:"btn ghost",type:"button",onclick:cerrarOverlay},"Cancelar")));
  abrirOverlay("Unir copia de otro celular",c); }
async function guardarArchivosDeCopia(d){ const ar=d.archivos||{}; for(const [id,data] of Object.entries(ar)){ try{ if(!(await ADJ.get(id))) await ADJ.put(id,data); }catch(e){} } }
async function armarCopia(){ const archivos={}; for(const a of [...(S.adjuntos||[]),...(S.adjOrg||[])]){ try{ const x=await ADJ.get(a.id); if(x) archivos[a.id]=x; }catch(e){} }
  return JSON.stringify({version:3,fecha:iso(hoy),pacientes:S.pacientes,visitas:S.visitas||[],lotes:S.lotes||[],adjuntos:S.adjuntos||[],organismos:S.organismos||[],casos:S.casos||[],adjOrg:S.adjOrg||[],logo:S.ajustes.logo||null,archivos}); }


/* ===================== FLUJO RÁPIDO: REGISTRAR APLICACIÓN ===================== */
// Paso 1: buscar por DNI y sexo · Paso 2: datos de la vacuna · Paso 3: resumen para confirmar
function flujoRegistro(pre){
  const c=el("div",{style:"display:flex;flex-direction:column;gap:14px"});
  const pasos=el("div",{class:"chips"},el("span",{class:"chip ex"},"1 · Paciente"),el("span",{class:"chip"},"2 · Vacuna"),el("span",{class:"chip"},"3 · Confirmar"));
  const dni=el("input",{id:"fr-dni",placeholder:"DNI (solo números) o ID propio (SD-0001)",autocomplete:"off",value:pre&&pre.dni||"",oninput:e=>{ const v=e.target.value; e.target.value=/^\s*s/i.test(v)?v.toUpperCase().replace(/[^SD0-9\-]/g,""):v.replace(/\D/g,""); }});
  const sexo=el("select",{id:"fr-sexo"},[["","Cualquiera"],["F","Femenino"],["M","Masculino"],["X","X / otro"]].map(([k,t])=>el("option",{value:k},t)));
  const res=el("div");
  const form=el("form",{class:"form card"},el("label",{},"Número de documento o ID propio",dni),el("label",{},"Sexo",sexo),el("div",{class:"full toolbar"},el("button",{class:"btn",type:"submit"},"Buscar"),el("button",{class:"btn ghost",type:"button",onclick:()=>altaYSeguir("",sexo.value)},"Persona sin DNI: cargarla")));
  form.addEventListener("submit",e=>{ e.preventDefault(); const d=dni.value; const esId=/^SD-?\d+$/i.test(d); if(!esId&&d.length<6){ toast("Escribí el DNI o el ID propio (SD-0001)"); return; }
    const idN=esId?"SD-"+String(+d.replace(/\D/g,"")).padStart(4,"0"):"";
    const hit=S.pacientes.filter(p=>(esId?p.idInt===idN:p.dni===d)&&(!sexo.value||!p.sexo||p.sexo===sexo.value));
    if(!hit.length){ res.replaceChildren(el("div",{class:"card"},el("h3",{},"No está en tu padrón"),el("p",{class:"small muted"},"Cargalo con los datos mínimos y seguí con el registro."),
      el("div",{class:"toolbar"},el("button",{class:"btn",onclick:()=>altaYSeguir(esId?"":d,sexo.value)},"Cargar paciente nuevo")))); return; }
    const p=hit[0];
    res.replaceChildren(el("div",{class:"card"},el("div",{class:"toolbar"},el("h3",{style:"flex:1"},"Paciente encontrado"),el("span",{class:"chip ok"},"✓")),
      el("div",{class:"name",style:"font-size:1.1rem;font-weight:800"},nombreCompleto(p)),
      el("div",{class:"small"},(docTxt(p)||"DNI —")+(p.sexo?" · "+({F:"Femenino",M:"Masculino",X:"X"})[p.sexo]:"")+" · Nació el "+fmt(p.nac)+" ("+edadTexto(edadMeses(p.nac))+")"),
      p.domicilio?el("div",{class:"small muted"},"Domicilio: "+p.domicilio):null,
      (()=>{const r=resumen(p); return r.faltan?el("div",{class:"chips"},[...r.atrasada,...r.pendiente].slice(0,6).map(x=>el("span",{class:"chip "+(r.atrasada.includes(x)?"bad":"warn")},corto(x)))):el("span",{class:"chip ok"},"Al día con el calendario");})(),
      el("div",{class:"toolbar"},el("button",{class:"btn",onclick:()=>pasoVacuna(p)},"Continuar →"))));
  });
  c.append(botonCarga({alTerminar:q=>pasoVacuna(q)},"📥 Paciente nuevo: cargarlo desde foto, captura, Excel, Word o PDF"),pasos,form,res);
  abrirOverlay("Registrar aplicación",c);
  setTimeout(()=>{ dni.focus(); if(pre&&pre.dni) form.requestSubmit(); },60);
}
function altaYSeguir(dniV,sexoV){
  // alta mínima y vuelve al flujo
  const tmp={id:uid(),dni:dniV,sexo:sexoV};
  editarPaciente(null,tmp);
  const f=document.querySelector("#overlay form"); if(!f) return;
  f.addEventListener("submit",()=>setTimeout(()=>{ const p=S.pacientes.find(x=>x.id===tmp.id); if(p) pasoVacuna(p); },30));
}
function pasoVacuna(p, previo){
  const r0=resumen(p); const sugerida=previo?CAL.find(x=>x.id===previo.dosis):([...r0.atrasada,...r0.pendiente][0]||null);
  const cond=selCondicion("fr-cond",previo?previo.condicion:condSugerida(p,sugerida),p); cond.addEventListener("change",llenarVac);
  let grupos=[]; const gAct=()=>grupos.find(x=>x.g[0]===vacSel.value); const vacLote=()=>{ const x=gAct(); return x?x.chips[0].rule.vac:""; };
  const vacSel=el("select",{id:"fr-vac",onchange:()=>{ llenarDosis(); llenarLote(); ajustarCal(); }});
  const dosisSel=el("select",{id:"fr-dosis",onchange:()=>{ esq.textContent=grupoDe(); ajustarCal(); }});
  const esq=el("div",{class:"small muted"}); const resumenCond=el("div",{class:"small muted"});
  const lote=el("input",{id:"fr-lote",list:"fr-lotes",autocapitalize:"characters",autocomplete:"off",value:previo?previo.lote:""});
  const lotesDL=el("datalist",{id:"fr-lotes"}); const stockInfo=el("div",{class:"small muted"});
  const fecha=el("input",{id:"fr-fecha",type:"date",max:iso(hoy),value:previo?previo.fecha:iso(hoy),onchange:llenarLote});
  function grupoDe(){ const r=CAL.find(x=>x.id===dosisSel.value)||regla(dosisSel.value); return r?"Esquema: "+(r.grupo||""):""; }
  function ajustarCal(){ const x=gAct(); const c=x&&x.chips.find(k=>k.rule.id===dosisSel.value); if(!c||c.rule.cond||c.rule.libre||!p.nac||!/^(Regular|Atrasado)/.test(cond.value)) return;
    const q=c.st==="atrasada"?"Atrasado":(c.st==="pendiente"||c.st==="proxima")?"Regular":null; if(q&&cond.value!==esquemaCalendario(p,q)){ const v=vacSel.value, d=dosisSel.value; cond.value=esquemaCalendario(p,q); llenarVac(); vacSel.value=v; llenarDosis(); dosisSel.value=d; esq.textContent=grupoDe(); } }
  function llenarVac(){ const first=!vacSel.dataset.t; const prev=previo&&first?(GR_DE[previo.dosis]||{g:[""]}).g[0]:vacSel.value; vacSel.dataset.t="1"; grupos=vistaVac(p,cond.value);
    const rel=grupos.filter(x=>x.rel), otras=grupos.filter(x=>!x.rel); const op=x=>el("option",{value:x.g[0]},x.g[0]);
    const kids=[]; if(rel.length) kids.push(el("optgroup",{label:"✔ Le corresponden ("+cond.value+")"},...rel.map(op))); kids.push(el("optgroup",{label:rel.length?"Otras vacunas":"Vacunas"},...otras.map(op)));
    vacSel.replaceChildren(...kids); vacSel.value=(prev&&(first&&grupos.some(x=>x.g[0]===prev)||rel.some(x=>x.g[0]===prev)))?prev:(rel[0]||grupos[0]).g[0];
    resumenCond.textContent=rel.length?"Según el manual 2025, con esta condición le corresponden: "+rel.map(x=>x.g[0]).join(", ")+".":"Con esta condición no tiene vacunas pendientes. Si le faltan vacunas de edades anteriores, elegí Calendario → Atrasado. También podés elegir otra condición o una de «Otras vacunas».";
    llenarDosis(); llenarLote(); }
  function llenarDosis(){ const x=gAct(); const cs=x?x.chips:[]; const pref=cs.find(c=>previo&&c.rule.id===previo.dosis)||cs.find(c=>c.rel&&!c.bloqueada)||cs.find(c=>!c.bloqueada)||cs[0];
    dosisSel.replaceChildren(...cs.map(c=>el("option",{value:c.rule.id,selected:c===pref},c.d+(c.bloqueada?" (ya aplicada "+fmt(c.hecha)+")":c.rel?" · le corresponde":c.st==="atrasada"?" · atrasada":"")))); esq.textContent=grupoDe(); }
  function llenarLote(){ const act=lotesActivos(vacLote(),fecha.value); lotesDL.replaceChildren(...act.map(x=>el("option",{value:x.l.lote})));
    if(!previo&&act.length&&!lote.dataset.tocado) lote.value=act[0].l.lote; if(!act.length&&!lote.dataset.tocado&&!previo) lote.value="";
    stockInfo.textContent=act.length?"En stock: "+act.map(x=>x.l.lote+" ("+x.e.st+", vence "+fmt(x.l.vence)+")").join(" · "):""; }
  lote.addEventListener("input",()=>lote.dataset.tocado="1");
  const est=el("input",{id:"fr-est",value:previo?previo.establecimiento:(S.ajustes.establecimiento||estDefault())});
  const vacunador=el("input",{id:"fr-vacunador",value:previo?previo.vacunador:(S.ajustes.vacunador||"")});
  const form=el("form",{class:"form card"},
    el("div",{class:"full small"},el("b",{},nombreCompleto(p))," · "+(docTxt(p)||"DNI —")+" · "+edadTexto(edadMeses(p.nac))),
    el("label",{class:"full"},"Establecimiento",est),
    el("label",{},"Fecha",fecha),
    el("label",{class:"full"},"Condición",cond,resumenCond),
    el("label",{},"Vacuna",vacSel),
    el("label",{},"Dosis",dosisSel,esq),
    el("label",{},"Lote",lote,lotesDL,stockInfo),
    el("label",{},"Vacunador/a",vacunador),
    el("div",{class:"full toolbar"},el("button",{class:"btn",type:"submit"},"Continuar →")));
  llenarVac();
  form.addEventListener("submit",e=>{ e.preventDefault();
    const datos={dosis:dosisSel.value,fecha:fecha.value,lote:lote.value.trim().toUpperCase(),condicion:cond.value,establecimiento:est.value.trim(),vacunador:vacunador.value.trim()};
    if(!datos.fecha){ toast("Poné la fecha"); return; }
    if(!datos.lote&&!confirmarSinLote){ confirmarSinLote=true; toast("Falta el lote. Si no lo tenés, tocá Continuar otra vez."); return; }
    pasoResumen(p,datos); });
  let confirmarSinLote=false;
  const c=el("div",{style:"display:flex;flex-direction:column;gap:14px"},el("div",{class:"chips"},el("span",{class:"chip ok"},"1 · Paciente ✓"),el("span",{class:"chip ex"},"2 · Vacuna"),el("span",{class:"chip"},"3 · Confirmar")),form);
  abrirOverlay("Registrar aplicación",c);
}
function pasoResumen(p,d){
  const rule=regla(d.dosis);
  const avisos=[]; const t=avisoTemprano(p,rule,d.fecha); if(t) avisos.push(["bad",t]);
  if(estadoDosis(p,rule).e==="ok"&&!rule.tipo) avisos.push(["warn","Esta dosis ya figura aplicada el "+fmt((p.aplicadas||{})[rule.id])+". Si confirmás, se reemplaza la fecha."]);
  const pv=faltaPrevia(p,rule); if(pv) avisos.push(["warn","No figura aplicada la dosis anterior ("+pv+")."]);
  const lt=(S.lotes||[]).find(l=>l.vacuna===rule.vac&&l.lote===d.lote); if(lt&&lt.vence&&lt.vence<d.fecha) avisos.push(["bad","El lote "+d.lote+" estaba vencido el "+fmt(d.fecha)+"."]);
  if(d.lote&&(S.lotes||[]).length&&!lt) avisos.push(["warn","El lote "+d.lote+" no está en tu stock: no se va a descontar."]);
  const fila=(k,v)=>el("div",{class:"small"},el("span",{class:"muted"},k+": "),el("b",{},v||"—"));
  const c=el("div",{style:"display:flex;flex-direction:column;gap:14px"},
    el("div",{class:"chips"},el("span",{class:"chip ok"},"1 · Paciente ✓"),el("span",{class:"chip ok"},"2 · Vacuna ✓"),el("span",{class:"chip ex"},"3 · Confirmar")),
    el("p",{class:"muted"},"Revisá los datos antes de guardar."),
    el("div",{class:"card"},el("h3",{},"Paciente"),el("div",{style:"font-weight:800"},nombreCompleto(p)),fila("DNI",p.dni),fila("Nacimiento",fmt(p.nac)+" ("+edadTexto(edadMeses(p.nac,parseISO(d.fecha)))+" a la fecha)")),
    el("div",{class:"card"},el("h3",{},"Vacuna"),el("div",{style:"font-weight:800;font-size:1.1rem"},rule.vac),fila("Dosis",rule.dosis),fila("Esquema",rule.grupo),fila("Condición",d.condicion),fila("Lote",d.lote),fila("Fecha de aplicación",fmt(d.fecha)),fila("Establecimiento",d.establecimiento),fila("Vacunador/a",d.vacunador)),
    ...avisos.map(([k,t])=>el("div",{class:"note",style:"background:var(--"+k+"-soft);color:var(--"+k+")"},t)),
    el("div",{class:"toolbar"},
      el("button",{class:"btn",onclick:()=>{
        p.historial=p.historial||[];
        if(!rule.tipo) p.historial=p.historial.filter(h=>h.dosis!==rule.id);
        p.historial.push({rid:uid(),dosis:rule.id,fecha:d.fecha,lote:d.lote,vacunador:d.vacunador,lugar:S.ajustes.lugar||"Vacunatorio",establecimiento:d.establecimiento,condicion:d.condicion,obs:"",esavi:false});
        recalcular(p,rule.id); S.ajustes.vacunador=d.vacunador; S.ajustes.establecimiento=d.establecimiento; save();
        exito(p,rule);
      }},"✓ Registrar aplicación"),
      el("button",{class:"btn ghost",onclick:()=>pasoVacuna(p,d)},"← Corregir")));
  abrirOverlay("Confirmar registro",c);
}
function exito(p,rule){
  const c=el("div",{class:"card",style:"align-items:center;text-align:center;gap:12px;padding:28px 16px"},
    el("div",{style:"width:64px;height:64px;border-radius:50%;background:var(--ok);color:#fff;font-size:2rem;display:flex;align-items:center;justify-content:center"},"✓"),
    el("h2",{},"Aplicación registrada"),el("p",{},rule.vac+" · "+rule.dosis+" a "+nombreCompleto(p)),
    el("p",{class:"small muted"},"Acordate de cargarla también en el sistema oficial. Queda en la lista «Para pasar a NomiVac»."),
    el("div",{class:"toolbar",style:"justify-content:center"},el("button",{class:"btn",onclick:()=>pasoVacuna(p)},"Otra vacuna a este paciente"),el("button",{class:"btn ghost",onclick:()=>flujoRegistro()},"Otro paciente"),el("button",{class:"btn ghost",onclick:cerrarOverlay},"Terminar")));
  abrirOverlay("Listo",c);
}

/* ===================== PARA PASAR A NOMIVAC ===================== */
function paraPasar(){ const l=[]; S.pacientes.forEach(p=>(p.historial||[]).forEach(h=>{ if((!h.pasado||!h.pasadoAcu)&&!(h.obs||"").startsWith("Importado")) l.push({p,h,r:regla(h.dosis)}); })); return l.sort((a,b)=>a.h.fecha<b.h.fecha?-1:1); }
function abrirParaPasar(){
  const l=paraPasar(); const nS=l.filter(x=>!x.h.pasado).length, nA=l.filter(x=>!x.h.pasadoAcu).length;
  const c=el("div",{style:"display:flex;flex-direction:column;gap:14px"},
    el("p",{class:"muted"},"Aplicaciones registradas acá que todavía faltan cargar en SISA (NomiVac) y/o en Acuario. Cuando cargues una, tocá el botón que corresponde. Si importás un listado de SISA o de Acuario, la app marca sola las que ya están."));
  if(!l.length) c.append(el("div",{class:"card"},el("p",{},"No hay nada pendiente. ¡Todo al día!")));
  else {
    c.append(el("div",{class:"chips"},el("span",{class:"chip warn"},"Faltan en SISA: "+nS),el("span",{class:"chip warn"},"Faltan en Acuario: "+nA)));
    c.append(el("div",{class:"toolbar"},el("button",{class:"btn ghost sm",onclick:()=>exportarFilas(l.map(x=>({Fecha:fmt(x.h.fecha),DNI:x.p.dni,Apellido:x.p.apellido,Nombre:x.p.nombre,Sexo:x.p.sexo,"Fecha nac.":fmt(x.p.nac),Vacuna:x.r?nombreSisa(x.r):x.h.dosis,Dosis:x.r?dosisSisa(x.r):"","Condición":x.h.condicion,Lote:x.h.lote,Establecimiento:x.h.establecimiento,"Vacunador/a":x.h.vacunador,"Falta en SISA":x.h.pasado?"":"sí","Falta en Acuario":x.h.pasadoAcu?"":"sí"})),"Pendientes_SISA_Acuario_"+iso(hoy))},"Descargar lista en Excel")));
    c.append(el("div",{class:"list"},l.map(x=>el("div",{class:"row",style:"cursor:default"},
      el("div",{class:"main"},el("div",{class:"name"},nombreCompleto(x.p)),el("div",{class:"small muted"},(docTxt(x.p)||"DNI —")+" · "+fmt(x.h.fecha)),
        el("div",{class:"chips"},el("span",{class:"chip ex"},x.r?corto(x.r):x.h.dosis),x.h.lote?el("span",{class:"chip"},"Lote "+x.h.lote):null,x.h.condicion?el("span",{class:"chip"},x.h.condicion):null,
          el("span",{class:"chip "+(x.h.pasado?"ok":"warn")},"SISA "+(x.h.pasado?"✓":"falta")),el("span",{class:"chip "+(x.h.pasadoAcu?"ok":"warn")},"Acuario "+(x.h.pasadoAcu?"✓":"falta")))),
      el("div",{style:"display:flex;flex-direction:column;gap:6px"},
        el("button",{class:"btn sm",onclick:()=>guiaCarga(x.p,x.h.fecha,x.h.pasado?"acu":"sisa")},"📋 Cargar paso a paso"),
        !x.h.pasado?el("button",{class:"btn sm",onclick:()=>{ x.h.pasado=iso(hoy); save(); abrirParaPasar(); toast("Marcada como cargada en SISA"); }},"Cargada en SISA"):null,
        !x.h.pasadoAcu?el("button",{class:"btn sm",onclick:()=>{ x.h.pasadoAcu=iso(hoy); save(); abrirParaPasar(); toast("Marcada como cargada en Acuario"); }},"Cargada en Acuario"):null,
        (!x.h.pasado&&!x.h.pasadoAcu)?el("button",{class:"btn ghost sm",onclick:()=>{ x.h.pasado=x.h.pasadoAcu=iso(hoy); save(); abrirParaPasar(); toast("Marcada en las dos"); }},"En las dos"):null)))));
    c.append(el("div",{class:"toolbar"},el("button",{class:"btn ghost sm",onclick:()=>{ cerrarOverlay(); setTab("datos"); toast("Abajo, «Importar»: elegí el listado de SISA o de Acuario para contrastar"); }},"Contrastar con un listado de SISA/Acuario")));
  }
  abrirOverlay("Pendientes de SISA y Acuario ("+l.length+")",c);
}

/* ===================== CATÁLOGO DE VACUNAS ===================== */
function abrirCatalogo(){
  const q=el("input",{id:"cat-q",type:"search",placeholder:"Buscar vacuna",autocomplete:"off",oninput:pintar});
  const lista=el("div",{style:"display:flex;flex-direction:column;gap:10px"});
  function pintar(){ let t=norm(q.value).replace("gripe","gripal").replace("hpv","vph").replace("polio","ipv"); lista.replaceChildren();
    VACUNAS.filter(v=>!t||norm(v).includes(t)).forEach(v=>{ const rs=CAL.filter(r=>r.vac===v);
      lista.append(el("details",{class:"card"},el("summary",{},v+" · "+rs.length+(rs.length===1?" dosis":" dosis/esquemas")),
        el("div",{class:"tbl-wrap"},el("table",{},el("tr",{},["Dosis","Esquema / edad","Tipo"].map(h=>el("th",{},h))),
          rs.map(r=>el("tr",{},[r.dosis,r.grupo,r.tipo==="anual"?"Anual":r.tipo==="cada10"?"Cada "+((r.meses||120)/12)+" años":r.zona?"Según zona":r.cond?"Según condición":"Calendario"].map(x=>el("td",{},x))))))));
    }); }
  pintar();
  abrirOverlay("Catálogo de vacunas",el("div",{style:"display:flex;flex-direction:column;gap:14px"},q,el("p",{class:"small muted"},"Las vacunas y dosis que la app usa para calcular faltantes, según el Calendario Nacional. Condiciones para registrar: "+CONDICIONES.join(", ")+"."),lista));
}

/* ===================== REGISTRO DE APLICACIONES ===================== */
const LUGARES=["Vacunatorio","Escuela","Visita domiciliaria","Campaña / operativo","Otro"];
/* ===================== VACUNAS, DOSIS Y CONDICIÓN COMO EN SISA / ACUARIO ===================== */
const OTRAS=[
  {id:"x_sr1",vac:"Doble viral (SR)",dosis:"1ª",libre:true,grupo:"Otras vacunas"},
  {id:"x_sr2",vac:"Doble viral (SR)",dosis:"2ª",libre:true,grupo:"Otras vacunas"},
  {id:"x_vcn13",vac:"Neumococo conjugada VCN13",dosis:"Dosis",libre:true,grupo:"Otras vacunas"},
  {id:"x_dtpa",vac:"Triple bacteriana acelular (dTpa)",dosis:"Refuerzo",libre:true,grupo:"Otras vacunas"},
  {id:"x_menb",vac:"Meningococo B",dosis:"Dosis",libre:true,grupo:"Otras vacunas"},
  {id:"x_vpn23",vac:"Neumococo polisacárida 23",dosis:"Dosis",libre:true,grupo:"Otras vacunas"},
  {id:"x_rab",vac:"Antirrábica",dosis:"Dosis",libre:true,grupo:"Otras vacunas"},
  {id:"x_covid",vac:"COVID-19",dosis:"Dosis",libre:true,grupo:"Otras vacunas"},
  {id:"x_opv",vac:"Sabín (OPV)",dosis:"Dosis",libre:true,grupo:"Otras vacunas"}];
const regla=id=>CAL.find(c=>c.id===id)||OTRAS.find(c=>c.id===id);
// [nombre en SISA, vacuna en Acuario, sigla en Acuario, [[dosis como en SISA, códigos de la app]], otros nombres para importar]
const GRILLA=[
  ["BCG","Tuberculosis","BCG",[["Unica Dosis","bcg"]]],
  ["Hepatitis B","Anti Hepatitis B","Hepatitis B",[["Dosis Neonatal","hb_rn"],["1er Dosis","hb_adol hb_ps1"],["2da Dosis","hb2 hb_ps2"],["3er Dosis","hb3 hb_ps3"]]],
  ["Quintuple","Pentavalente","PEN",[["1er Dosis","quin1"],["2da Dosis","quin2"],["3er Dosis","quin3"],["Refuerzo","quin_ref"]],["cuadruple","pentavalente","quintuple"]],
  ["IPV SALK","Salk (Antipoliomielitica)","IPV",[["1er Dosis","ipv1"],["2da Dosis","ipv2"],["3er Dosis","ipv3"],["Refuerzo","ipv_esc"]],["salk"]],
  ["Rotavirus Monovalente","Rotavirus","ROTV",[["1er Dosis","rota1"],["2da Dosis","rota2"]],["rotavirus"]],
  ["Neumococo Conjugada VCN 20","NEUMOCOCO CONJUGADA VCN 20","NEUMOCOCO CONJUGADA VCN 20",[["1ra Dosis","neumo1"],["2da Dosis","neumo2"],["Refuerzo","neumo_ref"],["Unica Dosis","neumo_65 neumo20_r"]],["vcn 20","vcn20"]],
  ["Meningocócica Tetravalente Conjugada","Antimeningococica","AMC",[["1er Dosis","mening1"],["2da Dosis","mening2"],["Refuerzo","mening_ref"],["Unica Dosis","mening11"]],["meningococ"]],
  ["Antigripal","Antigripal","ATG",[["Dosis Anual","gripe_ninos gripe_65 gripe_riesgo gripe_ps gripe_estr emb_gripe puerp_gripe"],["2da Dosis","gripe_primo"]],["antigripal","gripe"]],
  ["Hepatitis A","Anti Hepatitis A","Hepatitis A",[["Unica Dosis","hepa hepa_r1"],["2da Dosis","hepa_r2"]]],
  ["Triple Viral","Sarampión, Paperas y Rubéola","Triple Viral",[["1ra Dosis","tv1 tv_ps1"],["2da Dosis","tv2 tv_ps2"],["Refuerzo","tv_esc"],["Unica Dosis","puerp_tv"]],["srp"]],
  ["Varicela","Anti Varicela","AVC",[["1ra Dosis","varic1"],["2da Dosis","varic2"]],["varicela"]],
  ["Triple Bacteriana Celular","Difteria, Pertussis, Tétanos","DPT",[["Refuerzo","dtp_esc"]]],
  ["Triple Bacteriana Acelular","Difteria, Pertussis, Tétanos acelular","DPTace",[["Refuerzo","dtpa11 emb_dtpa dtpa_rec dtpa_ps dtpa_conv x_dtpa"]],["dtpa"]],
  ["Doble Bacteriana","Difteria, Tétanos","Doble Adulto",[["Refuerzo","dt"],["1er Dosis","dt_p1"],["2da Dosis","dt_p2"],["3er Dosis","dt_p3"]],["doble adulto"]],
  ["VPH Nonavalente","ANTI VPH","HPV",[["Unica Dosis","vph"],["2da Dosis","vph2 vph_i2"],["3er Dosis","vph_i3"]],["vph","hpv"]],
  ["Virus Sincicial Respiratorio","VIRUS SINCICIAL RESPIRATORIO","VIRUS SINCICIAL RESPIRATORIO",[["Unica Dosis","emb_vsr"]],["sincicial","vsr"]],
  ["Fiebre Amarilla","Fiebre Amarilla","FA",[["1ra Dosis","fa1"],["Refuerzo","fa_ref"]],["amarilla"]],
  ["Tetravalente contra el Dengue","TETRAVALENTE CONTRA EL DENGUE","DENGUE",[["1ra Dosis","dengue"],["2da Dosis","dengue2"]],["dengue"]],
  ["Doble Viral","Sarampión y Rubéola","Doble Viral",[["1ra Dosis","x_sr1 dv_ps1"],["2da Dosis","x_sr2 dv_ps2"],["Unica Dosis","puerp_dv"]]],
  ["Neumococo Conjugada VCN 13","Antineumocócica","VCN-13",[["Dosis","x_vcn13"]],["vcn 13","vcn13"]],
  ["Meningococo B","Antimeningococica B","MenB",[["Dosis","x_menb"]],["meningococo b","menb","bexsero"]],
  ["Neumococo Polisacárida 23","Neumococcica Polisacarida 23","NP23",[["Dosis","x_vpn23"]],["polisacarida","np23"]],
  ["Antirrábica","Antirrábica","ATR",[["Dosis","x_rab"]],["rabica"]],
  ["Sabín (OPV)","Sabín Bivalente (Poliomielitis)","bOPV",[["Dosis","x_opv"]],["sabin","bopv","poliomelitis","poliomielitis"]],
  ["COVID-19","COVID-19","COVID",[["Dosis","x_covid"]],["covid","pfizer","comirnaty","moderna","sinopharm","astrazeneca","sputnik"]]];
const GR_DE={}; GRILLA.forEach(g=>g[3].forEach(([d,ids])=>ids.split(" ").forEach(id=>{ GR_DE[id]={g,d}; })));
const mismaVacuna=(a,b)=>!!(GR_DE[a]&&GR_DE[b]&&GR_DE[a].g===GR_DE[b].g);
/* ===================== CARGA GUIADA EN NOMIVAC (SISA) Y ACUARIO =====================
   Muestra, en el MISMO ORDEN que piden los formularios, cada dato con su botón «Copiar». No usa claves ni toca esos sistemas: vos entrás con tu usuario y pegás. */
function copiarTexto(t){ return (navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t):Promise.reject()).then(()=>true).catch(()=>{ try{ const a=document.createElement("textarea"); a.value=t; a.style.cssText="position:fixed;opacity:0"; document.body.appendChild(a); a.select(); const ok=document.execCommand("copy"); a.remove(); return ok; }catch(e){ return false; } }); }
const fechaGuion=f=>fmt(f).replace(/\//g,"-");
function filaCopiar(etq,valor,nota){ const v=valor==null?"":String(valor); return el("div",{class:"row",style:"cursor:default;align-items:center;gap:8px;padding:8px 4px"},
  el("div",{class:"main",style:"min-width:0"},el("div",{class:"small muted"},etq),el("div",{style:"font-weight:700;word-break:break-word"},v||"—"),nota?el("div",{class:"small muted"},nota):null),
  v?el("button",{class:"btn ghost sm",type:"button",style:"min-height:44px;min-width:84px",onclick:async e=>{ const b=e.currentTarget; const ok=await copiarTexto(v); b.textContent=ok?"✓ Copiado":"Copiá a mano"; setTimeout(()=>{ b.textContent="Copiar"; },1500); }},"Copiar"):null); }
function guiaCarga(p,fecha,sistema){ sistema=sistema||"sisa";
  const grupo=(p.historial||[]).filter(h=>h.fecha===fecha&&!(h.obs||"").startsWith("Importado"));
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  const pend=sistema==="sisa"?grupo.filter(h=>!h.pasado):grupo.filter(h=>!h.pasadoAcu);
  c.append(el("div",{class:"card"},el("b",{},nombreCompleto(p)),el("div",{class:"small muted"},"Aplicación del "+fmt(fecha)+" · "+grupo.length+(grupo.length===1?" vacuna":" vacunas"))));
  c.append(el("div",{class:"toolbar"},el("button",{class:"btn "+(sistema==="sisa"?"":"ghost")+" sm",onclick:()=>guiaCarga(p,fecha,"sisa")},"1 · NomiVac (SISA)"),el("button",{class:"btn "+(sistema==="acu"?"":"ghost")+" sm",onclick:()=>guiaCarga(p,fecha,"acu")},"2 · Acuario")));
  const est=h=>h.establecimiento||S.ajustes.establecimiento||"CENTRO DE SALUD Nº 41 - BARRIO TRES CERRITOS";
  if(sistema==="sisa"){
    c.append(el("div",{class:"note"},el("b",{},"Pasos en NomiVac: "),"① entrá a SISA con tu usuario (botón de abajo) → Registros → Registro Federal de Vacunación Nominalizado → «+ Agregar». ② Pegá el DNI en «Número de documento» y «Buscar». ③ Tocá la flecha verde del ciudadano → pestaña «Aplicación de vacuna». ④ Completá cada campo con lo de abajo, en este orden."));
    c.append(el("a",{class:"btn ghost",href:ENLACES_FIJOS[0][1],target:"_blank",rel:"noopener"},"Abrir SISA / NomiVac ↗"));
    c.append(el("button",{class:"btn ghost sm",onclick:()=>guiaPacienteSisa(p)},"👤 Datos del paciente para crear o corregir su ficha"));
    c.append(el("div",{class:"card"},el("b",{},"Paso ②: buscar al ciudadano"),filaCopiar("Número de documento",p.dni||""),filaCopiar("Apellido y nombre (para controlar)",[(p.apellido||"").toUpperCase(),(p.nombre||"").toUpperCase()].filter(Boolean).join(" ")),filaCopiar("Fecha de nacimiento (para controlar)",p.nac?fechaGuion(p.nac):"")));
    grupo.forEach((h,i)=>{ const r=regla(h.dosis)||{id:h.dosis,vac:h.dosis,dosis:""}; const lt=(S.lotes||[]).find(l=>l.lote===h.lote&&l.vacuna===vacDe(h.dosis));
      c.append(el("div",{class:"card"},el("div",{class:"toolbar",style:"justify-content:space-between"},el("b",{},"Paso ④ · Vacuna "+(i+1)+" de "+grupo.length+": "+nombreSisa(r,p,h.fecha)),el("span",{class:"chip "+(h.pasado?"ok":"warn")},h.pasado?"Ya cargada":"Falta")),
        filaCopiar("Establecimiento",est(h)),filaCopiar("Vacunador",h.vacunador||S.ajustes.vacunador||"","Si no figura, elegí el tuyo en la lista"),filaCopiar("Fecha de aplicación (DD-MM-AAAA)",fechaGuion(h.fecha)),
        filaCopiar("Vacunas u otros biológicos",nombreSisa(r,p,h.fecha)),filaCopiar("Condición o motivo",grupoCond(h.condicion)||"Calendario regular","Sugerido: si el desplegable no lo tiene, elegí el más parecido"),filaCopiar("Esquema",condNueva(h.condicion)||"Regular"),filaCopiar("Dosis",dosisSisa(r)),
        filaCopiar("Lote",h.lote||""),filaCopiar("Fecha de vencimiento (DD-MM-AAAA)",lt&&lt.vence?fechaGuion(lt.vence):"","Sale del stock cargado en la app; si no está, mirá el frasco"),
        el("p",{class:"small muted"},"Categoría de la aplicación y Laboratorio: los elegís vos en la pantalla."),
        h.pasado?null:el("button",{class:"btn sm",onclick:()=>{ h.pasado=iso(hoy); save(); guiaCarga(p,fecha,"sisa"); toast("Marcada como cargada en SISA"); }},"✓ Ya la cargué en SISA"))); }); }
  else {
    c.append(el("div",{class:"note"},el("b",{},"Pasos en Acuario: "),"① entrá a Acuario con tu usuario (botón de abajo) y abrí al paciente por DNI. ② Tildá «Inmunizaciones»: se abren hasta 4 renglones de vacuna. ③ Completá cada renglón con lo de abajo."));
    c.append(el("a",{class:"btn ghost",href:ENLACES_FIJOS[1][1],target:"_blank",rel:"noopener"},"Abrir Acuario ↗"));
    c.append(el("div",{class:"card"},el("b",{},"Paciente"),filaCopiar("Documento",p.dni||""),filaCopiar("Apellido y nombre (para controlar)",[(p.apellido||"").toUpperCase(),(p.nombre||"").toUpperCase()].filter(Boolean).join(" ")),filaCopiar("Fecha de nacimiento (para controlar)",p.nac?fmt(p.nac):"")));
    grupo.forEach((h,i)=>{ const f=filaAcuario(p,h);
      c.append(el("div",{class:"card"},el("div",{class:"toolbar",style:"justify-content:space-between"},el("b",{},"Renglón "+(i+1)+" de "+grupo.length+": "+(f.Sigla||f.Vacuna)),el("span",{class:"chip "+(h.pasadoAcu?"ok":"warn")},h.pasadoAcu?"Ya cargada":"Falta")),
        filaCopiar("Vacuna (como figura en la lista «seleccione la vacuna»)",f.Sigla?f.Sigla+" ("+f.Vacuna+")":f.Vacuna),filaCopiar("Tipo de dosis",f.Dosis),filaCopiar("Lote",f.Lote),filaCopiar("Motivo",f.Motivo),filaCopiar("Oportuna",f.Oportuna==="sí"?"Tildar «oportuna»":"No tildar «oportuna»"),
        h.pasadoAcu?null:el("button",{class:"btn sm",onclick:()=>{ h.pasadoAcu=iso(hoy); save(); guiaCarga(p,fecha,"acu"); toast("Marcada como cargada en Acuario"); }},"✓ Ya la cargué en Acuario"))); });
    if(grupo.length>4) c.append(el("div",{class:"note"},"Acuario tiene 4 renglones por vez: cargá los primeros 4, guardá y volvé a entrar para el resto."));
  }
  c.append(el("div",{class:"toolbar"},pend.length>1?el("button",{class:"btn",onclick:()=>{ pend.forEach(h=>{ if(sistema==="sisa") h.pasado=iso(hoy); else h.pasadoAcu=iso(hoy); }); save(); guiaCarga(p,fecha,sistema); toast("Todas marcadas"); }},"✓ Ya cargué todas en "+(sistema==="sisa"?"SISA":"Acuario")):null,el("button",{class:"btn ghost",onclick:abrirParaPasar},"Volver a pendientes")));
  c.append(el("p",{class:"small muted"},"Lo que cargás en la app también hay que cargarlo en NomiVac (es el registro legal). Esta pantalla solo te muestra los datos para copiar: no entra a SISA ni a Acuario por vos."));
  abrirOverlay("Cargar en "+(sistema==="sisa"?"NomiVac":"Acuario"),c);
}
/* ===== Visita domiciliaria en Acuario y datos del paciente para NomiVac (datos para copiar, en el orden de cada pantalla) ===== */
function guiaVisitaAcuario(v){
  const t=tipoInfo(v.tipo), r=resInfo(v.resultado);
  const sug=v.tipo==="riesgo"?"Visita Flia. Riesgo":(v.tipo==="vacunacion"?"Cobertura Ext.":"Busqueda Activa");
  const txt=["Visita del "+fmt(v.fecha)+(v.hora?" "+v.hora:""),"Resultado: "+r[1],v.direccion?"Domicilio: "+v.direccion:"",v.personas?"Personas: "+v.personas:"",v.vacunas?"Vacunas: "+v.vacunas:"",v.detalle&&v.tipo!=="vacunacion"?"Tipo: "+t[3]:"",v.obs?"Obs.: "+v.obs:""].filter(Boolean).join(". ");
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  c.append(el("div",{class:"note"},el("b",{},"Pasos en Acuario: "),"① entrá a Acuario con tu usuario (botón de abajo) y abrí al paciente por DNI. ② Tildá «Visita Domiciliaria». ③ Elegí una opción (Visita Flia. Riesgo, Búsqueda Activa o Cobertura Ext.). ④ Pegá el texto en «Datos Comunidad Médica» y guardá."));
  c.append(el("a",{class:"btn ghost",href:ENLACES_FIJOS[1][1],target:"_blank",rel:"noopener"},"Abrir Acuario ↗"));
  c.append(el("div",{class:"card"},el("div",{class:"toolbar",style:"justify-content:space-between"},el("b",{},"Visita del "+fmt(v.fecha)),el("span",{class:"chip "+(v.pasadoAcu?"ok":"warn")},v.pasadoAcu?"Ya cargada":"Falta")),
    filaCopiar("Documento de la persona",v.dni||"","Si la visita es a una familia, usá el DNI de quien figure en Acuario"),
    filaCopiar("Opción a elegir",sug,"Sugerida según el tipo de visita: elegí la que corresponda"),
    filaCopiar("Datos Comunidad Médica (texto)",txt),
    v.pasadoAcu?null:el("button",{class:"btn sm",onclick:()=>{ v.pasadoAcu=iso(hoy); save(); guiaVisitaAcuario(v); toast("Marcada como cargada en Acuario"); }},"✓ Ya la cargué en Acuario")));
  c.append(el("p",{class:"small muted"},"Esta pantalla solo te muestra los datos para copiar: no entra a Acuario por vos."));
  abrirOverlay("Visita para Acuario",c); }
function guiaPacienteSisa(p){
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  c.append(el("div",{class:"note"},el("b",{},"Si el DNI no aparece en NomiVac: "),"en «Alta de prestación» buscá por «Número de documento». Si no lo encuentra, tocá «Crear nueva ficha de ciudadano». Si lo encuentra pero hay datos para corregir, entrá a la ficha (flecha verde) y modificá. Copiá los datos de acá, en este orden."));
  c.append(el("a",{class:"btn ghost",href:ENLACES_FIJOS[0][1],target:"_blank",rel:"noopener"},"Abrir SISA / NomiVac ↗"));
  c.append(el("div",{class:"card"},el("b",{},"Datos personales"),
    filaCopiar("Nombre",(p.nombre||"").toUpperCase()),filaCopiar("Apellido",(p.apellido||"").toUpperCase()),filaCopiar("Documento (número)",p.dni||"","Tipo: "+(p.tipodoc||"DNI")),
    filaCopiar("Sexo legal",p.sexo||"","M, F o X"),filaCopiar("Fecha de nacimiento (DD-MM-AAAA)",p.nac?fechaGuion(p.nac):"")));
  c.append(el("div",{class:"card"},el("b",{},"Información de contacto personal"),filaCopiar("Teléfono celular",p.telefono||"","Con código de área, sin el 15")));
  c.append(el("div",{class:"card"},el("b",{},"Domicilio"),filaCopiar("Domicilio",[p.domicilio,p.barrio&&!String(p.domicilio||"").toLowerCase().includes(String(p.barrio).toLowerCase())?"B° "+p.barrio:""].filter(Boolean).join(" · "),"Provincia: Salta · Localidad: la que corresponda")));
  c.append(el("p",{class:"small muted"},"Solo van los datos más importantes. Esta pantalla no entra a SISA por vos."));
  abrirOverlay("Datos del paciente para NomiVac",c); }
function nombreSisa(rule,p,fecha){ const x=GR_DE[rule.id]; if(!x) return rule.vac;
  if(x.g[0]==="Antigripal"){ const m=p&&p.nac?edadMeses(p.nac,parseISO(fecha||iso(hoy))):null; if(m!=null&&m<36) return "Antigripal Trivalente Pediátrica"; if(m!=null&&m>=780) return "Antigripal Adyuvantada"; return "Antigripal Trivalente Adultos"; }
  return x.g[0]; }
const dosisSisa=rule=>(GR_DE[rule.id]||{}).d||rule.dosis;
function dosisAcuario(rule,p,fecha){ const d=dosisSisa(rule); const n=(/^(\d)/.exec(d)||[])[1];
  if(n) return n+["","ra","da","ra","ta","ta"][+n]+" Dosis"; if(/Refuerzo/.test(d)) return "Refuerzo";
  const prev=((p&&p.historial)||[]).some(h=>h.fecha<fecha&&mismaVacuna(h.dosis,rule.id)); return prev?"Refuerzo":"1ra Dosis"; }
const ESQUEMAS=[["Calendario regular",["Regular","Regular Lactantes","Regular Adolescentes","Calendario Nacional","Adultos","65 años o más","Mayores de 65 Años"]],
  ["Calendario atrasado",["Atrasado","Atrasado Lactantes","Atrasado Adolescente"]],
  ["Factor de riesgo",["Otros Factores de Riesgo","Respiratorio","Diabético","Cardiológico","Obesidad Mórbida","Inmunocomprometido","Inmunodeficiencia","Conviviente Inmunocomprometido","Mayores de 5 años con Factores de Riesgo","Personas con factores de riesgo","Déficit de complemento mayor de 5 años"]],
  ["Embarazo y puerperio",["Embarazo","Puerperio"]],
  ["Personal",["Personal de Salud","Personal Esencial"]],
  ["Otros",["Esquema de Excepción","Prescripción Medica","Campaña"]]];
const CONDICIONES=ESQUEMAS.flatMap(x=>x[1]);
const COND_VIEJA={"Calendario nacional":"Regular","Embarazo / puerperio":"Embarazo","Factor de riesgo":"Otros Factores de Riesgo","Mayor de 65 años":"Mayores de 65 Años","Personal de salud":"Personal de Salud","Personal estratégico":"Personal Esencial","Sin factor de riesgo":"Regular","Viajero":"Prescripción Medica","Otra":"Esquema de Excepción"};
function condNueva(c){ c=String(c||"").trim(); if(!c) return ""; if(COND_VIEJA[c]) return COND_VIEJA[c]; const n=norm(c); return CONDICIONES.find(x=>norm(x)===n)||c; }
function grupoCond(c){ c=condNueva(c); const g=ESQUEMAS.find(x=>x[1].includes(c)); return g?g[0]:""; }
function motivoAcuario(c){ c=condNueva(c); if(!c) return "sin especificar"; if(c==="Embarazo") return "Embarazo"; if(c==="Puerperio") return "Puerperio"; if(c==="Personal de Salud") return "Personal de salud"; if(c==="Campaña") return "Campaña";
  if(grupoCond(c)==="Factor de riesgo"||c==="Personal Esencial"||c==="Prescripción Medica") return "Población de Riesgo"; return "Calendario Nacional"; }
const DESDE_ACUARIO={"calendario nacional":"Regular","poblacion de riesgo":"Otros Factores de Riesgo","embarazo":"Embarazo","puerperio":"Puerperio","personal de salud":"Personal de Salud","campana":"Campaña"};
// Condición en cascada: 1) tipo (Calendario / Factor de riesgo / Embarazada / Puérpera / Personal / Otros) 2) detalle. Nada tildado.
const COND_TIPOS=[["calendario","Calendario"],["riesgo","Factor de riesgo"],["embarazada","Embarazada"],["puerpera","Puérpera"],["personal","Personal"],["otros","Otros"]];
const COND_CAL_ESP=["Calendario Nacional","Adultos","65 años o más","Mayores de 65 Años"];
const FACTORES=(ESQUEMAS.find(x=>x[0]==="Factor de riesgo")||[,[]])[1];
function tipoDeCond(v){ v=condNueva(v); if(/^(Regular|Atrasado)/.test(v)||COND_CAL_ESP.includes(v)) return "calendario"; if(FACTORES.includes(v)) return "riesgo"; if(v==="Embarazo") return "embarazada"; if(v==="Puerperio") return "puerpera"; if(/^Personal/.test(v)) return "personal"; if(["Esquema de Excepción","Prescripción Medica","Campaña"].includes(v)) return "otros"; return "calendario"; }
function esquemaCalendario(p,que){ const m=p&&p.nac?edadMeses(p.nac):null; const lact=m!=null&&m<24, adol=m!=null&&m>=120&&m<228;
  if(que==="Atrasado") return lact?"Atrasado Lactantes":adol?"Atrasado Adolescente":"Atrasado"; return lact?"Regular Lactantes":adol?"Regular Adolescentes":"Regular"; }
function ayudaCond(p,tipo,que){ if(!p) return ""; const nm=r=>(GR_DE[r.id]?GR_DE[r.id].g[0]:r.vac)+" ("+dosisSisa(r)+")";
  try{ if(tipo==="calendario"){ const r=resumen(p); if(que==="Atrasado"){ const l=r.atrasada||[]; return l.length?"Atrasadas: "+l.map(nm).join(", ")+".":"No tiene vacunas atrasadas."; } const l=r.pendiente||[]; return l.length?"Le tocan por edad: "+l.map(nm).join(", ")+".":"Por edad no tiene ninguna pendiente."; }
    if(tipo==="riesgo"){ const l=CAL.filter(r=>/riesgo|inmuno/.test(r.cond||"")); return "Con factor de riesgo corresponden: "+[...new Set(l.map(nm))].slice(0,10).join(", ")+"."; }
    if(tipo==="embarazada") return "Embarazo: antigripal (cualquier trimestre), dTpa (desde la semana 20), VSR (semana 32 a 36), hepatitis B.";
    if(tipo==="puerpera") return "Puerperio: antigripal hasta 10 días después del parto (si no la recibió embarazada) y una dosis de triple viral o doble viral antes del alta, si no tiene 2 dosis contra sarampión y rubéola.";
    if(tipo==="personal") return "Personal de salud: hepatitis B (3 dosis), triple viral o doble viral (2 dosis contra sarampión y rubéola), antigripal anual, dTpa."; }catch(e){}
  return ""; }
function selCondicion(id,valor,paciente){ valor=condNueva(valor); let raw=null;
  const tsel=el("select",{"aria-label":"Condición: tipo"},COND_TIPOS.map(([k,t])=>el("option",{value:k},t)));
  const nsel=el("select",{"aria-label":"Condición: detalle"});
  const ayuda=el("div",{class:"small muted"}), sisa=el("div",{class:"small",style:"font-weight:600"});
  const opciones=t=>t==="calendario"?[["Regular","Regular (se coloca según su edad)"],["Atrasado","Atrasado (fuera de su edad de administración)"],...COND_CAL_ESP.map(x=>[x,x])]:t==="riesgo"?FACTORES.map(x=>[x,x]):t==="personal"?[["Personal de Salud","Personal de Salud"],["Personal Esencial","Personal Esencial"]]:t==="otros"?[["Esquema de Excepción","Esquema de Excepción"],["Prescripción Medica","Prescripción Médica"],["Campaña","Campaña"]]:[];
  const leer=()=>{ const t=tsel.value; if(t==="embarazada") return "Embarazo"; if(t==="puerpera") return "Puerperio"; if(t==="calendario"&&(nsel.value==="Regular"||nsel.value==="Atrasado")) return raw||esquemaCalendario(paciente,nsel.value); return nsel.value; };
  const pintar=()=>{ nsel.hidden=!opciones(tsel.value).length; const q=tsel.value==="calendario"?nsel.value:""; ayuda.textContent=ayudaCond(paciente,tsel.value,q); sisa.textContent="En SISA: "+leer(); };
  const llenar=(t,sel)=>{ tsel.value=t; const ops=opciones(t); nsel.replaceChildren(...ops.map(([v,l])=>el("option",{value:v},l))); if(sel&&ops.some(o=>o[0]===sel)) nsel.value=sel; pintar(); };
  const poner=v=>{ v=condNueva(v)||"Regular"; const t=tipoDeCond(v); raw=null; if(t==="calendario"){ if(/^Regular/.test(v)){ raw=v; llenar(t,"Regular"); } else if(/^Atrasado/.test(v)){ raw=v; llenar(t,"Atrasado"); } else llenar(t,v); } else llenar(t,v); };
  const w=el("div",{id,class:"cond2",style:"display:flex;flex-direction:column;gap:6px"},tsel,nsel,ayuda,sisa);
  poner(valor||"Regular");
  tsel.addEventListener("change",e=>{ e.stopPropagation(); raw=null; llenar(tsel.value,null); w.dispatchEvent(new Event("change")); });
  nsel.addEventListener("change",e=>{ e.stopPropagation(); raw=null; pintar(); w.dispatchEvent(new Event("change")); });
  Object.defineProperty(w,"value",{get:leer,set:poner});
  return w; }
function condSugerida(p,rule){
  if(!rule){ if(p.embarazada) return "Embarazo"; if(p.calendario==="Atrasado") return esquemaCalendario(p,"Atrasado"); const g=p.grupos||[]; if(g.includes("puerpera")) return "Puerperio";
    if((p.riesgos||[]).some(k=>(RIESGOS.find(r=>r[0]===k)||[0,0,""])[2])) return condSugerida(p,{cond:"riesgo"});
    if(g.includes("personal_salud")||g.includes("ps_lactantes")) return "Personal de Salud"; if(g.includes("estrategico")) return "Personal Esencial"; return esquemaCalendario(p,"Regular"); }
  const c=rule.cond||"", id=rule.id;
  if(c==="embarazada") return "Embarazo"; if(c==="puerpera") return "Puerperio";
  if(c==="personal_salud"||c==="ps_lactantes") return "Personal de Salud"; if(c==="estrategico") return "Personal Esencial";
  if(c==="conv_prematuro") return "Otros Factores de Riesgo";
  if(id==="neumo20_r") return "Mayores de 5 años con Factores de Riesgo";
  if(["riesgo","hepa_riesgo","inmuno","riesgo_neumo"].includes(c)){ const r=p.riesgos||[]; return r.includes("inmuno")?"Inmunocomprometido":r.includes("diabetes")?"Diabético":r.includes("respiratoria")?"Respiratorio":r.includes("cardiaca")?"Cardiológico":r.includes("obesidad")?"Obesidad Mórbida":"Otros Factores de Riesgo"; }
  if(id==="gripe_65") return "Mayores de 65 Años"; if(id==="neumo_65") return "65 años o más";
  if(rule.familia==="gripe") return "Calendario Nacional";
  if(rule.libre||!p.nac) return "Regular";
  const atr=estadoDosis(p,rule).e==="atrasada";
  if(["mening1","mening2","mening_ref"].includes(id)) return atr?"Atrasado Lactantes":"Regular Lactantes";
  if(id==="mening11") return atr?"Atrasado Adolescente":"Regular Adolescentes";
  if(["tv1","tv2"].includes(id)&&edadMeses(p.nac)>=216) return "Adultos";
  return atr?"Atrasado":"Regular"; }
function resolverDosis(p,ids,pre){ const rs=ids.split(" ").map(regla).filter(Boolean); if(rs.length<2||!p.nac) return rs[0];
  if(pre){ const x=rs.find(r=>pre.has(r.id)&&!(p.aplicadas||{})[r.id]); if(x) return x; }
  const ap=p.aplicadas||{}; const st=r=>r.libre?"":estadoDosis(p,r).e; const vale=r=>!["nocorresponde","fuera"].includes(st(r));
  return rs.find(r=>!ap[r.id]&&["atrasada","pendiente"].includes(st(r)))||rs.find(r=>vale(r)&&(!ap[r.id]||r.tipo||r.vigenciaDias))||rs.find(vale)||rs[0]; }
/* Condición → vacuna → dosis → lote → «Agregar». La lista de vacunas depende de la condición y del paciente (manual 2025). Misma pantalla en registrar vacuna, nuevo paciente y nuevo alumno. Devuelve {node, revisar, seleccion} */
const COND_C_RIESGO=["riesgo","riesgo_neumo","hepa_riesgo","inmuno","conv_prematuro"];
function reglaOkCond(r,cv){ const t=tipoDeCond(cv); const c=r.cond||"";
  if(t==="calendario") return !c; if(t==="riesgo") return COND_C_RIESGO.includes(c); if(t==="embarazada") return c==="embarazada"; if(t==="puerpera") return c==="puerpera";
  if(t==="personal") return cv==="Personal Esencial"?c==="estrategico":["personal_salud","ps_lactantes"].includes(c); return true; }
function vistaVac(p,cv,pre){ const ap=p.aplicadas||{}; const t=tipoDeCond(cv), atr=/^Atrasado/.test(cv);
    return GRILLA.map(g=>{ const chips=g[3].map(([d,ids])=>{ const rs=ids.split(" ").map(regla).filter(Boolean); if(!rs.length) return null;
        const ok=rs.filter(r=>reglaOkCond(r,cv)); const rr=ok.length?resolverDosis(p,ok.map(r=>r.id).join(" "),pre):null; const rule=rr||resolverDosis(p,ids,pre);
        const hecha=ids.split(" ").map(i=>ap[i]).filter(Boolean).sort().pop()||""; const repetible=!!(rule.tipo||rule.vigenciaDias||rule.libre);
        const st=(!rule.libre&&p.nac)?estadoDosis(p,rule).e:""; const bloqueada=!!(hecha&&!repetible);
        let rel=!!rr&&!bloqueada; if(rel&&t==="calendario"&&p.nac){ rel=rule.libre?false:(atr?(st==="atrasada"||st==="pendiente"):st==="pendiente"); }
        return {d,rule,hecha,st,bloqueada,rel}; }).filter(Boolean);
      return chips.length?{g,chips,rel:chips.some(c=>c.rel)}:null; }).filter(Boolean); }
function gridVacunas(p,o={}){
  const ap=p.aplicadas||{}; const getF=()=>(o.fecha&&o.fecha())||iso(hoy); const items=[];
  const vista=cv=>vistaVac(p,cv,o.preMarcar);
  let grupos=[];
  const vSel=el("select",{"aria-label":"Vacuna"});
  const dSel=el("select",{"aria-label":"Dosis"},el("option",{value:""},"Elegí la dosis…"));
  const lote=el("input",{placeholder:"Lote",autocapitalize:"characters",autocomplete:"off",list:"vg-lotes"}); const dl=el("datalist",{id:"vg-lotes"});
  const cond=el("div"); let condEl=selCondicion("",condSugerida(p,null),p); cond.append(condEl);
  const aviso=el("div",{class:"small vg-aviso"}); const lista=el("div",{class:"chips"}); const avisos=el("div",{class:"small vg-aviso"}); const resumenCond=el("div",{class:"small muted"});
  const act=()=>grupos.find(x=>x.g[0]===vSel.value); const chipAct=()=>{ const x=act(); return x&&x.chips.find(c=>c.d===dSel.value); };
  const pintarVac=()=>{ const prev=vSel.value; grupos=vista(condEl.value); const rel=grupos.filter(x=>x.rel), otras=grupos.filter(x=>!x.rel);
    const op=x=>el("option",{value:x.g[0]},x.g[0]); const kids=[el("option",{value:""},"Elegí la vacuna…")];
    if(rel.length) kids.push(el("optgroup",{label:"✔ Le corresponden ("+condEl.value+")"},...rel.map(op)));
    kids.push(el("optgroup",{label:rel.length?"Otras vacunas":"Vacunas (ninguna le corresponde por esta condición)"},...otras.map(op)));
    vSel.replaceChildren(...kids); if(prev&&grupos.some(x=>x.g[0]===prev)) vSel.value=prev; else vSel.value="";
    resumenCond.textContent=rel.length?"Según el manual 2025, con esta condición le corresponden: "+rel.map(x=>x.g[0]).join(", ")+".":"Con esta condición no tiene vacunas pendientes. Si le faltan vacunas de edades anteriores, elegí Calendario → Atrasado. También podés elegir otra condición o una de «Otras vacunas».";
    vSel.dispatchEvent(new Event("change")); };
  vSel.addEventListener("change",()=>{ const x=act(); const libres=x?x.chips.filter(c=>!c.bloqueada):[];
    dSel.replaceChildren(el("option",{value:""},"Elegí la dosis…"),...(x?x.chips.map(c=>el("option",{value:c.d,disabled:c.bloqueada},c.d+(c.bloqueada?"  ·  ✓ ya aplicada "+fmt(c.hecha):c.rel?"  ·  le corresponde":c.st==="atrasada"?"  ·  atrasada":""))):[]));
    const prop=libres.find(c=>c.rel)||(libres.length===1?libres[0]:null); if(prop) dSel.value=prop.d;
    const la=x?lotesActivos(x.chips[0].rule.vac,getF()):[]; dl.replaceChildren(...la.map(y=>el("option",{value:y.l.lote}))); lote.value=la[0]?la[0].l.lote:""; dSel.dispatchEvent(new Event("change")); });
  dSel.addEventListener("change",()=>{ const c=chipAct(); aviso.textContent=(c&&!c.rule.libre&&p.nac)?avisoTemprano(p,c.rule,getF())||"":"";
    // Si la condición es de calendario, la marca Regular/Atrasado sigue a la dosis elegida (según su edad y el manual)
    if(c&&!c.rule.cond&&!c.rule.libre&&p.nac&&/^(Regular|Atrasado)/.test(condEl.value)){ const q=c.st==="atrasada"?"Atrasado":(c.st==="pendiente"||c.st==="proxima")?"Regular":null; if(q&&condEl.value!==esquemaCalendario(p,q)){ const keepV=vSel.value, keepD=dSel.value; condEl.value=esquemaCalendario(p,q); pintarVac(); vSel.value=keepV; vSel.dispatchEvent(new Event("change")); dSel.value=keepD; dSel.dispatchEvent(new Event("change")); } } });
  condEl.addEventListener("change",()=>{ pintarVac(); cond.dispatchEvent(new Event("change",{bubbles:true})); });
  function revisar(){ let n=0; const t=items.map(it=>{ const a=(it.rule.libre||!p.nac)?null:avisoTemprano(p,it.rule,getF()); if(a) n++; return a?it.rule.vac+": "+a:null; }).filter(Boolean); avisos.textContent=t.join(" "); return n; }
  const pintar=()=>{ lista.replaceChildren(...items.map((it,i)=>el("span",{class:"chip ex"},GR_DE[it.rule.id]?GR_DE[it.rule.id].g[0]:it.rule.vac," · ",dosisSisa(it.rule)," · ",it.condicion,it.lote?" · lote "+it.lote:""," ",el("button",{type:"button",class:"btn ghost sm","aria-label":"Quitar",onclick:()=>{ items.splice(i,1); pintar(); revisar(); }},"✕")))); revisar(); };
  const agregar=()=>{ const c=chipAct(); if(!c){ toast("Elegí la vacuna y la dosis"); return; } if(items.some(x=>x.rule.id===c.rule.id)){ toast("Esa dosis ya está en la lista"); return; }
    items.push({rule:c.rule,lote:lote.value.trim().toUpperCase(),condicion:condEl.value,oportuna:c.st!=="atrasada"}); vSel.value=""; vSel.dispatchEvent(new Event("change")); pintar(); };
  const node=el("div",{class:"card",style:"display:flex;flex-direction:column;gap:8px"},
    el("b",{},"Vacunas aplicadas"),el("div",{class:"small muted"},"1) Elegí la condición. 2) La lista de vacunas se arma sola según la edad y el manual 2025. 3) Tocá «Agregar». Podés sumar varias. No viene nada tildado."),
    el("label",{},"Condición",cond),resumenCond,
    el("label",{},"Vacuna",vSel),el("button",{type:"button",class:"btn ghost sm",onclick:()=>{ if(!vSel.value){ toast("Elegí primero la vacuna"); return; } verGuiaRapida(vSel.value); }},"ℹ Ver vía, dosis y contraindicaciones"),el("label",{},"Dosis",dSel),aviso,el("label",{},"Lote",lote,dl),
    el("button",{type:"button",class:"btn",onclick:agregar},"➕ Agregar esta vacuna"),lista,avisos);
  pintarVac();
  return {node,revisar,seleccion:()=>items.map(it=>({rule:it.rule,lote:it.lote,condicion:it.condicion,oportuna:it.oportuna}))};
}
function registroDe(p,x,f,extra){ return Object.assign({rid:uid(),dosis:x.rule.id,fecha:f,lote:x.lote||"",vacunador:S.ajustes.vacunador||"",lugar:"",establecimiento:S.ajustes.establecimiento||estDefault(),condicion:x.condicion||condSugerida(p,x.rule),oportuna:x.oportuna!==false,obs:"",esavi:false},extra||{}); }
/* Filas con las mismas columnas que los listados de SISA y de Acuario */
function edadSisa(p,f){ if(!p.nac) return ["",""]; const d=Math.round((parseISO(f)-parseISO(p.nac))/86400000); const m=edadMeses(p.nac,parseISO(f));
  if(d<=90) return ["días",d]; if(m<24) return ["meses",m]; return ["años",Math.floor(m/12)]; }
function edadAcuario(p,f){ if(!p.nac) return ""; const a=parseISO(p.nac), b=parseISO(f); let y=b.getFullYear()-a.getFullYear(), m=b.getMonth()-a.getMonth(), d=b.getDate()-a.getDate();
  if(d<0){ m--; d+=new Date(b.getFullYear(),b.getMonth(),0).getDate(); } if(m<0){ y--; m+=12; } return y+" años, "+m+" meses y "+d+" días."; }
function filaSisa(p,h){ const r=regla(h.dosis)||{id:h.dosis,vac:h.dosis,dosis:""}; const [te,ed]=edadSisa(p,h.fecha);
  return {"Fecha de aplicación":fmt(h.fecha),Vacuna:nombreSisa(r,p,h.fecha),Esquema:condNueva(h.condicion)||"Regular",Dosis:dosisSisa(r),"Apellido y nombre":[(p.apellido||"").toUpperCase(),(p.nombre||"").toUpperCase()].filter(Boolean).join(", "),Sexo:p.sexo||"",NroDoc:p.dni||"",
    Establecimiento:h.establecimiento||S.ajustes.establecimiento||"","Región sanitaria del establecimiento":S.ajustes.region||"REGION SANITARIA CENTRO","Departamento del establecimiento":S.ajustes.depto||"Capital","Tipo de Edad":te,Edad:ed,"Fecha de registro":fmt(h.fecha),"Excepción":"","Cuenta del usuario":"",Lote:h.lote||""}; }
function filaAcuario(p,h){ const r=regla(h.dosis)||{id:h.dosis,vac:h.dosis,dosis:""}; const g=(GR_DE[r.id]||{}).g;
  return {Fecha:fmt(h.fecha),Apellido:(p.apellido||"").toUpperCase(),Nombre:(p.nombre||"").toUpperCase(),"Tipo Documento":p.tipodoc||"DNI","Nro. Documento":p.dni||"",Nacimiento:p.nac?fmt(p.nac):"",Edad:edadAcuario(p,h.fecha),
    Vacuna:g?g[1]:r.vac,Sigla:g?g[2]:"",Dosis:dosisAcuario(r,p,h.fecha),Lote:h.lote||"",Oportuna:(h.oportuna===false||/^Atrasado/.test(condNueva(h.condicion)))?"no":"sí",Motivo:motivoAcuario(h.condicion),Centro:h.establecimiento||S.ajustes.establecimiento||"",Codigo:""}; }
function aplicacionesTodas(desde,hasta){ const out=[]; S.pacientes.filter(p=>!p.ejemplo).forEach(p=>(p.historial||[]).forEach(h=>{ if((!desde||h.fecha>=desde)&&(!hasta||h.fecha<=hasta)) out.push({p,h}); })); return out.sort((a,b)=>a.h.fecha<b.h.fecha?-1:1); }
function exportarFormato(tipo){ const l=aplicacionesTodas(); if(!l.length){ toast("Todavía no hay vacunas registradas"); return; }
  exportarFilas(l.map(x=>tipo==="sisa"?filaSisa(x.p,x.h):filaAcuario(x.p,x.h)),(tipo==="sisa"?"Excel_SISA_":"Excel_Acuario_")+iso(hoy)); }
/* Importar los listados que bajás de SISA (Registro Federal de Vacunación Nominalizado) y de Acuario */
function arreglarRango(ws){ let R=0,C=0; Object.keys(ws).forEach(k=>{ if(k[0]==="!") return; const a=XLSX.utils.decode_cell(k); if(a.r>R) R=a.r; if(a.c>C) C=a.c; }); ws["!ref"]=XLSX.utils.encode_range({s:{r:0,c:0},e:{r:R,c:C}}); }
function detectarExterno(wb){
  for(const nom of wb.SheetNames){ arreglarRango(wb.Sheets[nom]); const A=XLSX.utils.sheet_to_json(wb.Sheets[nom],{header:1,defval:"",raw:true});
    for(let i=0;i<Math.min(A.length,40);i++){ const r=A[i].map(x=>String(x).trim());
      const tipo=(r.includes("NroDoc")&&r.includes("Vacuna")&&r.includes("Fecha de aplicación"))?"sisa":(r.includes("Nro. Documento")&&r.includes("Sigla")&&r.includes("Motivo"))?"acuario":null;
      if(tipo){ const filas=A.slice(i+1).filter(x=>x.filter(c=>c!=="").length>=4).map(x=>{ const o={}; r.forEach((k,j)=>{ if(k) o[k]=x[j]; }); return o; }); return {tipo,filas}; } } }
  return null; }
function grillaDe(vacT,sigla){ const n=norm(vacT), s=norm(sigla||"");
  if(/antigripal|gripe/.test(n)||s==="atg") return GRILLA.find(g=>g[0]==="Antigripal");
  return GRILLA.find(g=>s&&norm(g[2])===s)||GRILLA.find(g=>norm(g[0])===n||norm(g[1])===n)||GRILLA.find(g=>(g[4]||[]).some(a=>n.includes(a)||(s&&s.includes(a))))||null; }
function reglaExterna(p,vacT,sigla,dosisT,cond,edadM,fa){
  let g=grillaDe(vacT,sigla); if(!g) return null; const ap=p.aplicadas||{};
  if(g[0]==="Doble Bacteriana"&&edadM!=null&&edadM>=84&&edadM<192) g=GRILLA.find(x=>x[0]==="Triple Bacteriana Acelular")||g; // la dT es solo de adultos: de 7 años en adelante, en chicos va dTpa
  const d=norm(dosisT||""); const num=(/(\d)/.exec(d)||[])[1]||""; const k=/ref/.test(d)?"ref":/unica/.test(d)?"uni":/anual/.test(d)?"anual":/neonat/.test(d)?"neo":num;
  const coincide=([lab])=>{ const l=norm(lab); return k==="ref"?/ref/.test(l):k==="uni"?/unica/.test(l):k==="anual"?/anual/.test(l):k==="neo"?/neonat/.test(l):k?(/(\d)/.exec(l)||[])[1]===k:false; };
  const reglas=xs=>xs.flatMap(x=>x[1].split(" ")).map(regla).filter(Boolean);
  const opc=g[3].filter(coincide); const cands=reglas(opc.length?opc:g[3]), todas=reglas(g[3]);
  const c=condNueva(cond), cg=grupoCond(c);
  const okCond=r=>{ const rc=r.cond||""; if(c==="Embarazo") return rc==="embarazada"; if(c==="Puerperio") return rc==="puerpera"||!rc; if(c==="Personal de Salud") return /personal_salud|ps_lactantes/.test(rc); if(c==="Personal Esencial") return rc==="estrategico";
    if(cg==="Factor de riesgo") return ["riesgo","riesgo_neumo","hepa_riesgo","inmuno","conv_prematuro"].includes(rc); return !rc; };
  const okEdad=r0=>{ const r=reglaPara(p,r0); return edadM==null||r.libre||((r.cohorte?(r.cohorte-1)*12:(r.edad||0)-1)<=edadM&&(r.max==null||edadM<=r.max)); };
  const enCohorte=todas.find(r=>r.cohorte&&p.nac&&fa&&(+fa.slice(0,4))-(+p.nac.slice(0,4))===r.cohorte&&okCond(r));
  if(enCohorte&&(k==="ref"||k==="uni"||!k)&&!(opc.length&&reglas(opc).includes(enCohorte)===false&&k==="uni")) return enCohorte;
  const elegir=xs=>{ let ok=xs.filter(r=>okCond(r)&&okEdad(r)); if(!ok.length) ok=xs.filter(r=>okEdad(r)&&!r.cond); if(!ok.length) ok=xs.filter(r=>okEdad(r)&&!/^(embarazada|puerpera|personal_salud|ps_lactantes|estrategico)$/.test(r.cond||"")); return ok.find(r=>!ap[r.id]||r.tipo||r.vigenciaDias||r.libre)||ok[0]; };
  return elegir(cands)||(opc.length?cands[0]:null)||elegir(todas)||cands[0]||todas[0]||null; }
// Después de importar un listado de SISA/Acuario: contrasta con lo registrado acá
function resultadoContraste(tipo,res,claves,desde,hasta,nr){
  const flag=tipo==="sisa"?"pasado":"pasadoAcu"; const sis=tipo==="sisa"?"SISA":"Acuario";
  const faltan=[]; S.pacientes.forEach(p=>(p.historial||[]).forEach(h=>{ if(!desde||h.fecha<desde||h.fecha>hasta) return; if((h.obs||"").startsWith("Importado")) return;
    const r=regla(h.dosis); const k=p.id+"|"+h.fecha+"|"+((GR_DE[h.dosis]||{g:[h.dosis]}).g[0]); if(!claves.has(k)) faltan.push({p,h,r}); }));
  faltan.forEach(x=>{ if(x.h[flag]) { delete x.h[flag]; } });
  save();
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"},
    el("div",{class:"card"},el("h3",{},"Listado de "+sis+" cargado"),
      el("p",{},res.vac+" vacunas nuevas · "+res.nuevos+" personas nuevas · "+res.act+" personas actualizadas."),
      el("p",{},el("b",{},res.rep+" coinciden con lo que ya tenías")," (quedaron marcadas como cargadas en "+sis+")."),
      nr?el("p",{class:"small",style:"color:var(--warn)"},"No reconocí estas vacunas: "+nr):null),
    el("div",{class:"card"},el("h3",{},"Contraste con lo que registraste acá"),
      faltan.length?el("div",{},el("p",{},el("b",{},faltan.length+" aplicaciones tuyas del "+fmt(desde)+" al "+fmt(hasta)+" NO figuran en "+sis+":")),
        el("div",{class:"list"},faltan.slice(0,40).map(x=>el("div",{class:"dose"},el("div",{},el("b",{},nombreCompleto(x.p))," · "+(docTxt(x.p)||"DNI —"),el("div",{class:"small muted"},fmt(x.h.fecha)+" · "+nombreSisa(x.r||{id:x.h.dosis,vac:x.h.dosis},x.p,x.h.fecha)+" · "+dosisSisa(x.r||{id:x.h.dosis,dosis:""})))))),
        faltan.length>40?el("p",{class:"small muted"},"y "+(faltan.length-40)+" más."):null,
        el("p",{class:"small muted"},"Quedan pendientes en «Para pasar a "+sis+"» para que las cargues."))
      :el("p",{class:"ok-txt"},"Todo lo que registraste en ese período está en "+sis+". ✓")),
    el("div",{class:"toolbar"},faltan.length?el("button",{class:"btn",onclick:()=>abrirParaPasar()},"Ver pendientes para pasar"):null,el("button",{class:"btn ghost",onclick:()=>{ cerrarOverlay(); setTab("pacientes"); }},"Listo")));
  abrirOverlay("Resultado de la importación",c); }
function importarExterno(tipo,filas,nombre){
  const v=(f,k)=>{ const x=f[k]; return x==null?"":(x instanceof Date?iso(x):String(x).trim()); };
  const dniDe=f=>v(f,tipo==="sisa"?"NroDoc":"Nro. Documento").replace(/\.0+$/,"").replace(/\D/g,"");
  const fechaDe=f=>fechaDesde(f[tipo==="sisa"?"Fecha de aplicación":"Fecha"]);
  const personas=new Set(filas.map(dniDe).filter(Boolean)); const yaEstan=[...personas].filter(d=>S.pacientes.some(p=>p.dni===d)).length;
  const fs=filas.map(fechaDe).filter(Boolean).sort();
  const c=el("div",{style:"display:flex;flex-direction:column;gap:14px"});
  c.append(el("div",{class:"card"},el("h3",{},tipo==="sisa"?"Listado de SISA (aplicaciones)":"Listado de Acuario"),
    el("p",{},filas.length+" vacunas aplicadas de "+personas.size+" personas"+(fs.length?", del "+fmt(fs[0])+" al "+fmt(fs[fs.length-1]):"")+"."),
    el("p",{class:"small"},yaEstan+" personas ya están en la app (se les suman las vacunas). "+(personas.size-yaEstan)+" son nuevas."),
    tipo==="sisa"?el("p",{class:"small muted"},"SISA no trae la fecha de nacimiento: a las personas nuevas completala en la ficha para que la app calcule lo que les falta."):null,
    el("p",{class:"small muted"},"Las vacunas que ya estaban cargadas el mismo día no se duplican.")));
  c.append(el("div",{class:"toolbar"},el("button",{class:"btn",onclick:()=>{
    const res={nuevos:0,act:0,vac:0,rep:0,omit:0}; const vistos=new Set(); const noRec={}; const flag=tipo==="sisa"?"pasado":"pasadoAcu"; const claves=new Set();
    filas.forEach(f=>{ const dni=dniDe(f), fa=fechaDe(f), vacT=v(f,"Vacuna"), sigla=tipo==="acuario"?v(f,"Sigla"):"";
      if(!dni||!fa||!vacT){ res.omit++; return; }
      let p=S.pacientes.find(x=>x.dni===dni);
      if(!p){ p={id:uid(),dni,aplicadas:{},historial:[],embarazada:false,grupos:[],riesgos:[]};
        if(tipo==="sisa"){ const an=v(f,"Apellido y nombre"); const i=an.indexOf(","); p.apellido=(i>=0?an.slice(0,i):an.split(" ")[0]).trim().toUpperCase(); p.nombre=(i>=0?an.slice(i+1):an.split(" ").slice(1).join(" ")).trim(); }
        else { p.apellido=v(f,"Apellido").toUpperCase(); p.nombre=v(f,"Nombre"); p.tipodoc=v(f,"Tipo Documento")||"DNI"; }
        S.pacientes.push(p); res.nuevos++; vistos.add(p.id); }
      else if(!vistos.has(p.id)){ res.act++; vistos.add(p.id); }
      if(tipo==="acuario"&&!p.nac){ const n=fechaDesde(v(f,"Nacimiento")); if(n) p.nac=n; }
      if(tipo==="sisa"&&!p.sexo){ const s=v(f,"Sexo"); if(/^[FMX]$/.test(s)) p.sexo=s; }
      let edadM=p.nac?edadMeses(p.nac,parseISO(fa)):null;
      if(edadM==null&&tipo==="sisa"){ const e=parseFloat(v(f,"Edad")), te=norm(v(f,"Tipo de Edad")); if(!isNaN(e)) edadM=te.startsWith("dia")?Math.floor(e/30.4):te.startsWith("mes")?e:e*12; }
      const cond=tipo==="sisa"?condNueva(v(f,"Esquema")):(DESDE_ACUARIO[norm(v(f,"Motivo"))]||"");
      const rule=reglaExterna(p,vacT,sigla,v(f,"Dosis"),cond,edadM,fa);
      if(!rule){ noRec[vacT]=(noRec[vacT]||0)+1; res.omit++; return; }
      p.historial=p.historial||[];
      claves.add(p.id+"|"+fa+"|"+((GR_DE[rule.id]||{g:[rule.id]}).g[0]));
      const ya=p.historial.find(h=>h.fecha===fa&&(h.dosis===rule.id||mismaVacuna(h.dosis,rule.id)));
      if(ya){ if(!ya[flag]) ya[flag]=iso(hoy); res.rep++; return; }
      p.historial.push({rid:uid(),dosis:rule.id,fecha:fa,lote:v(f,"Lote").toUpperCase(),vacunador:tipo==="sisa"?v(f,"Cuenta del usuario"):"",lugar:"",establecimiento:v(f,tipo==="sisa"?"Establecimiento":"Centro"),condicion:cond,
        oportuna:tipo==="acuario"?!/^no/i.test(v(f,"Oportuna")):!/^Atrasado/.test(cond),obs:"Importado de "+(tipo==="sisa"?"SISA":"Acuario")+" ("+nombre+")",esavi:false,[flag]:iso(hoy)});
      recalcular(p,rule.id); res.vac++; });
    save();
    const nr=Object.entries(noRec).map(([k,n])=>k+" ("+n+")").join(", ");
    resultadoContraste(tipo,res,claves,fs[0],fs[fs.length-1],nr);
  }},"Importar"),el("button",{class:"btn ghost",onclick:cerrarOverlay},"Cancelar")));
  abrirOverlay("Importar desde "+(tipo==="sisa"?"SISA":"Acuario"),c);
}
/* ===================== CARGAR DESDE FOTO, CAPTURA O ARCHIVO (todo se lee en este celular; nada sale a internet) ===================== */
const OCR_BASE="ocr";
let _pdfP=null, _leafP=null;
function cargarJsPDF(){ if(window.jspdf) return Promise.resolve(); if(_pdfP) return _pdfP; _pdfP=cargarScript("lib/jspdf.umd.min.js").then(()=>{ if(!window.jspdf) throw new Error("x"); }).catch(()=>{ _pdfP=null; throw new Error("Para armar el PDF hace falta abrir la app una vez con internet."); }); return _pdfP; }
function cargarLeaflet(){ if(window.L) return Promise.resolve(); if(_leafP) return _leafP; if(!document.getElementById("leaflet-css")){ const l=document.createElement("link"); l.id="leaflet-css"; l.rel="stylesheet"; l.href="lib/leaflet.css"; document.head.append(l); }
  _leafP=cargarScript("lib/leaflet.js").then(()=>{ if(!window.L) throw new Error("x"); }).catch(()=>{ _leafP=null; throw new Error("mapa"); }); return _leafP; }
function cargarScript(src){ return new Promise((ok,no)=>{ const s=document.createElement("script"); s.src=src; s.onload=ok; s.onerror=()=>no(new Error("No se pudo cargar "+src+". Hace falta abrir esta opción una vez con internet.")); document.head.append(s); }); }
let _ocrW=null;
function matarOCR(){ try{ if(_ocrW){ _ocrW.terminate(); } }catch(e){} _ocrW=null; }
async function ocrWorker(){ if(!window.Tesseract) await cargarScript(OCR_BASE+"/tesseract.min.js");
  if(!_ocrW) _ocrW=await Tesseract.createWorker("spa",1,{workerPath:OCR_BASE+"/worker.min.js",corePath:OCR_BASE,langPath:OCR_BASE+"/lang",gzip:true,workerBlobURL:false,logger:m=>{ if(window._ocrProg&&m.status==="recognizing text") window._ocrProg(m.progress); }});
  return _ocrW; }
// Imagen → canvas: se agranda si es chica (capturas), se pasa a grises y, si es fondo oscuro, se invierte
async function imagenACanvas(file,min=2000,max=3000){
  const bmp=await createImageBitmap(file); let k=1; const m=Math.max(bmp.width,bmp.height); if(m<min) k=min/m; else if(m>max) k=max/m;
  const c=document.createElement("canvas"); c.width=Math.round(bmp.width*k); c.height=Math.round(bmp.height*k); const x=c.getContext("2d",{willReadFrequently:true}); x.fillStyle="#fff"; x.fillRect(0,0,c.width,c.height); x.drawImage(bmp,0,0,c.width,c.height);
  return c; }
function prepararOCR(c){ const x=c.getContext("2d",{willReadFrequently:true}); const im=x.getImageData(0,0,c.width,c.height), d=im.data; let suma=0; const g=new Uint8ClampedArray(d.length/4);
  for(let i=0,j=0;i<d.length;i+=4,j++){ g[j]=(d[i]*0.299+d[i+1]*0.587+d[i+2]*0.114); suma+=g[j]; }
  const oscuro=suma/g.length<110; if(oscuro) for(let j=0;j<g.length;j++) g[j]=255-g[j];
  const hist=new Uint32Array(256); for(let j=0;j<g.length;j++) hist[g[j]|0]++; let acum=0, fondo=255; for(let v=0;v<256;v++){ acum+=hist[v]; if(acum>=g.length*0.8){ fondo=v; break; } } const corte=Math.max(90,fondo*0.74); // fondos de color o filas alternadas: todo lo claro pasa a blanco y queda solo el texto
  for(let i=0,j=0;i<d.length;i+=4,j++){ const v=g[j]>=corte?255:g[j]*0.7; d[i]=d[i+1]=d[i+2]=v; d[i+3]=255; } x.putImageData(im,0,0); return c; }
async function ocrDe(canvas){ const w=await ocrWorker(); const r=await w.recognize(prepararOCR(enderezarCanvas(canvas))); window._ocrUltimo=r.data; return r.data.text||""; }
// Capturas de tablas (SISA, Acuario): cada fila ocupa varias líneas y la fecha queda en el medio. Se arma una fila por cada fecha con todas las palabras que están a su altura.
function filasPorFecha(d){ const W=((d&&d.words)||[]).filter(w=>w.text&&w.text.trim()&&w.bbox); if(W.length<8) return ""; const cy=w=>(w.bbox.y0+w.bbox.y1)/2, hh=w=>w.bbox.y1-w.bbox.y0;
  const anchors=W.filter(w=>/^\(?\d{1,2}\s*[\/.\-]\s*\d{1,2}\s*[\/.\-]\s*\d{2,4}/.test(w.text)).sort((a,b)=>cy(a)-cy(b)); if(anchors.length<2) return "";
  const ys=anchors.map(cy); const gaps=ys.slice(1).map((y,i)=>y-ys[i]).filter(g=>g>8).sort((a,b)=>a-b); const med=gaps.length?gaps[Math.floor(gaps.length/2)]:60;
  const filas=anchors.map((a,i)=>{ const y=ys[i], lo=i?(ys[i-1]+y)/2:y-med/2, hi=i<anchors.length-1?(y+ys[i+1])/2:y+med/2;
    const ws=W.filter(w=>cy(w)>=lo&&cy(w)<hi).sort((p,q)=>cy(p)-cy(q)); const lineas=[]; ws.forEach(w=>{ const L=lineas[lineas.length-1]; if(L&&Math.abs(cy(w)-L.y)<0.6*Math.max(hh(w),20)) L.w.push(w); else lineas.push({y:cy(w),w:[w]}); });
    return lineas.map(L=>L.w.sort((p,q)=>p.bbox.x0-q.bbox.x0).map(w=>w.text).join(" ")).join(" "); });
  return filas.join("\n"); }

// ---- DNI: lectura sin etiquetas (cuando el OCR no ve las letras chicas de «Apellido», «Nombre»…) y zona de lectura mecánica (MRZ) del dorso ----
const DNI_BASURA=/(republica|argentina|mercosur|documento|nacional|identidad|nacionalidad|nationality|apellido|surname|nombre|name|sexo|sex|fecha|date|birth|nacimiento|emision|issue|vencimiento|expiry|tramite|ejemplar|domicilio|address|lugar|place|firma|signature|pulgar|huella|policia|federal|registro|personas|ministerio|interior|renaper)/;
function parseDNISinEtiquetas(texto){ const o={}; const L=String(texto).split(/\r?\n/).map(x=>x.replace(/[|_—–~'"“”`´^*•·\[\]{}()]+/g," ").replace(/\s+/g," ").trim()).filter(Boolean);
  const nombres=[]; L.forEach(ln=>{ const n=norm(ln); if(/\d/.test(ln)||ln.length<3||ln.length>40||DNI_BASURA.test(n)) return; const letras=ln.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g,""); if(letras.length<3||letras.length<ln.replace(/\s/g,"").length*0.9) return;
    const may=letras.replace(/[^A-ZÁÉÍÓÚÜÑ]/g,"").length; if(may<letras.length*0.7) return; if(ln.split(" ").every(w=>w.length<2)) return; nombres.push(ln.replace(/\s+/g," ")); });
  if(nombres[0]) o.apellido=nombres[0].toUpperCase(); if(nombres[1]) o.nombre=nombres[1].toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());
  for(const ln of L){ if(/\d{9,}/.test(ln.replace(/[.\s]/g,""))&&!/\d{1,2}[.\-]\d{3}[.\-]\d{3}/.test(ln)) continue; const m=/(?:^|\D)(\d{1,2}[.\-]\d{3}[.\-]\d{3})(?!\d)/.exec(ln); if(m){ o.dni=m[1].replace(/\D/g,""); break; } }
  if(!o.dni){ for(const ln of L){ const m=/^\W*(\d{8})\W*$/.exec(ln); if(m){ o.dni=m[1]; break; } } }
  const fechas=[]; L.forEach(ln=>{ const re=/(\d{1,2}\s*[\/.\-]\s*\d{1,2}\s*[\/.\-]\s*\d{4})|(\d{1,2}\s*[A-Za-z]{3}[A-Za-z]*\s*(?:\/\s*[A-Za-z]{3,}\s*)?\d{4})/g; let m; while((m=re.exec(ln))){ const f=fechaTextoALibre(m[0]); if(f) fechas.push(f); } });
  if(fechas.length) o.nac=fechas.sort()[0];
  for(const ln of L){ const m=/^\W*([MFX])\W*$/.exec(ln); if(m){ o.sexo=m[1]; break; } }
  return o; }
function parseMRZ(texto){ const o={}; const L=String(texto).split(/\r?\n/).map(x=>x.replace(/\s+/g,"").toUpperCase()).filter(x=>x.length>=10);
  const nm=L.find(x=>/^[A-Z]{2,}<<[A-Z<]{2,}$/.test(x.replace(/[^A-Z<]/g,""))&&x.indexOf("<<")>0&&!/^ID/.test(x)); if(nm){ const [ap,no]=nm.replace(/[^A-Z<]/g,"").split("<<"); o.apellido=ap.replace(/</g," ").trim(); o.nombre=(no||"").replace(/</g," ").trim().toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase()); }
  const l2=L.find(x=>/\d{6}\d?[MF<]\d{6}/.test(x)); if(l2){ const m=/(\d{2})(\d{2})(\d{2})\d?([MF<])/.exec(l2); if(m){ let y=+m[1]; y=y<=((hoy.getFullYear()+1)%100)?2000+y:1900+y; const f=fechaTextoALibre(m[3]+"/"+m[2]+"/"+y); if(f) o.nac=f; if(m[4]!=="<") o.sexo=m[4]; } }
  const l1=L.find(x=>/^IDARG\d{7,8}/.test(x)); if(l1){ const m=/^IDARG(\d{7,8})/.exec(l1); if(m) o.dni=m[1]; }
  return o; }
function prepararAdaptativo(c){ const w=c.width,h=c.height,x=c.getContext("2d",{willReadFrequently:true}); const im=x.getImageData(0,0,w,h),d=im.data; const g=new Float32Array(w*h); for(let i=0,j=0;i<d.length;i+=4,j++) g[j]=d[i]*0.299+d[i+1]*0.587+d[i+2]*0.114;
  const I=new Float64Array((w+1)*(h+1)); for(let yy=0;yy<h;yy++){ let fila=0; for(let xx=0;xx<w;xx++){ fila+=g[yy*w+xx]; I[(yy+1)*(w+1)+xx+1]=I[yy*(w+1)+xx+1]+fila; } }
  const r=Math.max(12,Math.round(Math.min(w,h)/24)); for(let yy=0;yy<h;yy++){ const y0=Math.max(0,yy-r),y1=Math.min(h-1,yy+r); for(let xx=0;xx<w;xx++){ const x0=Math.max(0,xx-r),x1=Math.min(w-1,xx+r); const s=I[(y1+1)*(w+1)+x1+1]-I[y0*(w+1)+x1+1]-I[(y1+1)*(w+1)+x0]+I[y0*(w+1)+x0]; const m=s/((x1-x0+1)*(y1-y0+1)); const v=g[yy*w+xx]<m*0.9?0:255; const k=(yy*w+xx)*4; d[k]=d[k+1]=d[k+2]=v; d[k+3]=255; } }
  x.putImageData(im,0,0); return c; }
function prepararGris(c){ const x=c.getContext("2d",{willReadFrequently:true}); const im=x.getImageData(0,0,c.width,c.height),d=im.data; const hist=new Uint32Array(256); for(let i=0;i<d.length;i+=4){ const v=(d[i]*0.299+d[i+1]*0.587+d[i+2]*0.114)|0; d[i]=v; hist[v]++; }
  const tot=d.length/4; let a=0,lo=0,hi=255; for(let v=0;v<256;v++){ a+=hist[v]; if(a>=tot*0.02){ lo=v; break; } } a=0; for(let v=255;v>=0;v--){ a+=hist[v]; if(a>=tot*0.02){ hi=v; break; } }
  const k=255/Math.max(30,hi-lo); for(let i=0;i<d.length;i+=4){ const v=Math.max(0,Math.min(255,(d[i]-lo)*k)); d[i]=d[i+1]=d[i+2]=v; d[i+3]=255; } x.putImageData(im,0,0); return c; }
// Endereza fotos inclinadas (monitor, papel): busca el ángulo en que las líneas de texto quedan más "apretadas" en filas.
function anguloInclinacion(c){ const k=Math.min(1,320/c.width); const w=Math.max(40,Math.round(c.width*k)), h=Math.max(40,Math.round(c.height*k)); const s=document.createElement("canvas"); s.width=w; s.height=h; const x=s.getContext("2d",{willReadFrequently:true}); x.drawImage(c,0,0,w,h); const d=x.getImageData(0,0,w,h).data; const g=new Float32Array(w*h); let m=0; for(let i=0,j=0;i<d.length;i+=4,j++){ g[j]=d[i]*0.299+d[i+1]*0.587+d[i+2]*0.114; m+=g[j]; } m/=g.length;
  const pts=[]; for(let j=0;j<g.length;j++) if(g[j]<m*0.72) pts.push([j%w,(j/w)|0]); if(pts.length<50) return 0; let mejor=0,bs=-1; const cx=w/2,cy=h/2;
  for(let a=-25;a<=25;a+=1){ const r=a*Math.PI/180, co=Math.cos(r), si=Math.sin(r); const filas=new Float32Array(h*2); for(const [px,py] of pts){ const y=Math.round((px-cx)*si+(py-cy)*co+cy); if(y>=0&&y<h*2) filas[y]++; } let sc=0; for(let i=0;i<filas.length;i++) sc+=filas[i]*filas[i]; if(sc>bs){ bs=sc; mejor=a; } } return mejor; }
function enderezar(c){ const a=anguloInclinacion(c); if(Math.abs(a)<1.5) return c; const r=-a*Math.PI/180; const n=document.createElement("canvas"); const w=c.width,h=c.height; n.width=Math.round(Math.abs(w*Math.cos(r))+Math.abs(h*Math.sin(r))); n.height=Math.round(Math.abs(w*Math.sin(r))+Math.abs(h*Math.cos(r))); const x=n.getContext("2d",{willReadFrequently:true}); x.fillStyle="#888"; x.fillRect(0,0,n.width,n.height); x.translate(n.width/2,n.height/2); x.rotate(r); x.drawImage(c,-w/2,-h/2); return n; }
const reducirCanvas=(c,k)=>{ const n=document.createElement("canvas"); n.width=Math.max(300,Math.round(c.width*k)); n.height=Math.max(300,Math.round(c.height*k)); const x=n.getContext("2d",{willReadFrequently:true}); x.fillStyle="#fff"; x.fillRect(0,0,n.width,n.height); x.drawImage(c,0,0,n.width,n.height); return n; };
const copiaCanvas=c=>{ const n=document.createElement("canvas"); n.width=c.width; n.height=c.height; n.getContext("2d",{willReadFrequently:true}).drawImage(c,0,0); return n; };
// Une lo leído en cada pasada: lo que una pasada no vio lo completa otra.
function camposDeTextoDNI(t){ const c=parseCamposTexto(t); const campos=Object.assign({},c.campos); const dudas=new Set(c.dudas);
  const pant=parsePantallaSalud(t); let pantalla=false;
  if(pant){ pantalla=true; for(const [k,v] of Object.entries(pant)){ if(k[0]==="_"||!v) continue; campos[k]=v; if(!(pant._seguro&&(k==="apellido"||k==="nombre"))) dudas.add(k); else dudas.delete(k); } }
  let sin=pant?{}:parseDNISinEtiquetas(t); const mrz=parseMRZ(t); if(!sin.dni&&!sin.nac) sin={}; // sin número ni fecha, un «nombre» suelto es casi seguro ruido
  if(sin.apellido&&![sin.apellido,sin.nombre||""].join(" ").split(/\s+/).filter(Boolean).every(w=>w.length>=3&&/[AEIOUÁÉÍÓÚaeiouáéíóú]/.test(w))){ delete sin.apellido; delete sin.nombre; }
  for(const [k,v] of Object.entries(Object.assign({},sin,mrz))){ if(v&&!campos[k]){ campos[k]=v; dudas.add(k); } }
  return {campos,dudas,pantalla,nomPant:!!(pant&&pant.apellido)}; }
const _puntosDNI=c=>["apellido","nombre","dni","nac","sexo"].filter(k=>c[k]).length;
async function ocrDNI(cv,t1,prog){ // t1: texto de la 1.ª pasada (la de siempre). Devuelve campos unidos de hasta 3 pasadas.
  const _ini=Date.now(); let u=camposDeTextoDNI(t1); const pasos=[c=>prepararGris(reducirCanvas(c,0.6)),c=>prepararGris(reducirCanvas(c,0.4)),c=>prepararOCR(reducirCanvas(c,0.4)),c=>prepararGris(reducirCanvas(enderezar(c),0.6)),c=>prepararAdaptativo(reducirCanvas(enderezar(c),0.7)),c=>prepararAdaptativo(reducirCanvas(c,0.6)),prepararAdaptativo,prepararGris]; const conf0=(window._ocrUltimo&&window._ocrUltimo.confidence)||50; u.conf={}; Object.keys(u.campos).forEach(k=>u.conf[k]=conf0); const completo=x=>_puntosDNI(x.campos)>=(x.pantalla?4:4)&&(!x.pantalla||(x.campos.domicilio&&x.campos.telefono));
  for(let i=0;i<pasos.length&&!completo(u)&&Date.now()-_ini<22000;i++){ try{ if(prog) prog("Probando otra forma de leer la imagen ("+(i+2)+" de "+(pasos.length+1)+")…"); const w=await ocrWorker(); const r=await w.recognize(pasos[i](copiaCanvas(cv))); const v=camposDeTextoDNI(r.data.text||"");
    if(v.pantalla) u.pantalla=true; const cf=r.data.confidence||0; const pNom=s=>String(s||"").split(/\s+/).filter(w=>w.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g,"").length>=3).join("").length; const nv=pNom((v.campos.apellido||"")+" "+(v.campos.nombre||"")), na=pNom((u.campos.apellido||"")+" "+(u.campos.nombre||""));
    if(v.campos.apellido&&((v.nomPant&&(!u.nomPant||nv>na+1))||!u.campos.apellido)){ u.campos.apellido=v.campos.apellido; if(v.campos.nombre) u.campos.nombre=v.campos.nombre; u.nomPant=u.nomPant||v.nomPant; u.dudas.add("apellido"); u.dudas.add("nombre"); }
    for(const [k,val] of Object.entries(v.campos)){ if(k==="apellido"||k==="nombre") continue; if(val&&(!u.campos[k]||(/^(domicilio|telefono)$/.test(k)&&cf>(u.conf[k]||0)+4&&val!==u.campos[k]))){ u.campos[k]=val; u.conf[k]=cf; u.dudas.add(k); } } }catch(e){} }
  return u; }

// ---- Pantalla de la historia clínica (Acuario / SISA «Registro Único de Información de Salud»): captura de celular o foto de monitor ----
function partirNombreApellido(tok){ tok=cortarPegados(tok); const PART=new Set(["DE","DEL","LA","LAS","LOS","SAN","SANTA","VAN","VON","DA","DAS","DO","MC","MAC","DI"]); const n=tok.length; if(n<=1) return {apellido:tok[0]||"",nombre:""};
  let k=n-1; while(k>1&&PART.has(tok[k-1])) k--; if(n===4&&k===3) k=2;
  return {apellido:tok.slice(k).join(" ").toUpperCase(),nombre:tok.slice(0,k).join(" ").toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase())}; }
function domicilioValido(d){ d=String(d||"").trim(); if(d.length<6) return false; const ok=d.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 .,:°ºª\-\/]/g,"").length; if(ok<d.length*0.88) return false; const pal=d.split(/\s+/).filter(w=>w.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]/g,"").length>=3); if(pal.length<2) return false; const cortas=d.split(/\s+/).filter(w=>w.length<=2).length; return cortas<=d.split(/\s+/).length*0.5; }
function parsePantallaSalud(texto){ const T=String(texto||""); const lineas=T.split(/\r?\n/).map(x=>x.replace(/\s+/g," ").trim()).filter(Boolean); let J=lineas.join(" ").replace(/(?<=\d)[lI|](?=\d)/g,"1").replace(/(?<=\d)[Oo](?=\d)/g,"0");
  const nj=norm(J); if(!/[dp]ocumento nacional|[dp]ireccion particular|obra soci|registro unico de inf|[dp]ocumento nacional de/.test(nj)&&!/fecha de [pn]acimiento.{0,40}\d{4}/.test(nj)) return null;
  const o={}; let m;
  if((m=/[dp]ocumento\s+nacional\s+de\s+\S{0,3}[dg]\w{0,2}ntidad\s*[:;.,]?\s*(\d[\d.\s]{5,13})/i.exec(J))||(m=/identidad\s*[:;.,]\s*(\d[\d.\s]{5,13})/i.exec(J))){ const d=m[1].replace(/\D/g,"").slice(0,8); if(d.length>=7) o.dni=d; }
  if((m=/[pn]acimiento\s*[:;.,]?\s*(\d{1,2}\s*[\/.\-]\s*\d{1,2}\s*[\/.\-]\s*\d{4})/i.exec(J))){ const f=fechaTextoALibre(m[1]); if(f) o.nac=f; }
  { const iD=J.search(/[dp]irecci[oó]n\s+particular/i); if(iD>=0){ let r=J.slice(iD).replace(/^[dp]irecci[oó]n\s+particular\s*[:;!]?\s*/i,""); const cut=r.search(/\s*[tp]?el[eé]fono|\s*\.?efono|\s*e-?mail|\s*mail\b|sin conexi|datos\s+(materno|socio)/i); if(cut>=0) r=r.slice(0,cut);
      const e=r.search(/\b(calle|barrio|b°|manzana|mza|grupo|av\.|avenida|pasaje|psje|ruta|sector)\s*[:;]/i); if(e>=0) r=r.slice(e); const fin=/^(.*?(?:,\s*SALTA(?:\s*,\s*[A-Za-zÁÉÍÓÚ]+)?))/i.exec(r); if(fin) r=fin[1]; r=r.slice(0,110);
      let d=r.replace(/^calle\s*[:;]?\s*/i,"").replace(/(\d)[%*|]/g,"$1").replace(/[\s.,;:]+$/,"").trim(); if(domicilioValido(d)) o.domicilio=d; } }
  if((m=/(?:[tp]el[eé]fono|\.?efono)\s*(?:celular|cetular|particular|laboral|fijo)?\s*[:;]?\s*([+(\s]*\d[\d\s()+*\-]{5,28})/i.exec(J))){ let tl=m[1].replace(/[+(\s]*\+?\s*54\s*\)?\s*/,"").replace(/[()+*]/g," ").replace(/\s+/g," ").trim(); if(tl.replace(/\D/g,"").length>=7) o.telefono=tl; }
  // Nombre: línea(s) grande(s) en MAYÚSCULAS arriba de «Documento Nacional de Identidad» (termina con «()»). Viene «NOMBRE APELLIDO». En el celular puede partirse en 2 líneas.
  const palabrasNombre=ln=>{ if(/\(\s*\)/.test(ln)) ln=ln.slice(0,ln.search(/\(\s*\)/)); const w=ln.replace(/\(.*?\)/g," ").split(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/).filter(x=>x.length>=2); while(w.length>1&&w[0]!==w[0].toUpperCase()) w.shift(); return w; };
  const esMay=w=>w===w.toUpperCase();
  const lineaNombre=(ln,max)=>{ const w=palabrasNombre(ln); if(!w.length||w.length>max||!w.every(esMay)||!w.every(x=>x.length>=3||/^(DE|DA|DI|DO|LA|EL)$/.test(x))||!w.some(x=>/[AEIOUÁÉÍÓÚ]/.test(x))||w.some(x=>/(.)\1\1/.test(x))) return null; return w; };
  let idx=lineas.findIndex(x=>/[dp]ocumento\s+nacional|\S?[dg]entidad\s*[:;]?/i.test(x)); if(idx<0) idx=lineas.findIndex(x=>/identidad/i.test(x));
  if(idx>0){ let anc=-1; for(let i=idx-1;i>=Math.max(0,idx-6);i--){ if(/\(\s*\)/.test(lineas[i])&&lineaNombre(lineas[i],4)){ anc=i; break; } }
    let tok=[]; if(anc>=0){ tok=lineaNombre(lineas[anc],4); let prev=0; for(let i=anc-1;i>=Math.max(0,anc-5)&&prev<2;i--){ const w=lineaNombre(lineas[i],2); if(w&&!/registro|informacion|salud|publica|nacional|obra|social/i.test(norm(lineas[i]))){ tok=w.concat(tok); prev++; } } }
    else { for(let i=idx-1;i>=Math.max(0,idx-3);i--){ const w=lineaNombre(lineas[i],4); if(!w||/registro|informacion|salud|publica|nacional|obra|social/i.test(norm(lineas[i]))) break; tok=w.concat(tok); } }
    if(tok.length&&tok.length<=6){ const r=partirNombreApellido(tok); o.apellido=r.apellido; if(r.nombre) o.nombre=r.nombre; o._nombreCompleto=tok.join(" "); } }
  // Si ya hay un paciente con ese DNI, se usa su orden de apellido y nombre (sin duda)
  if(o.dni&&o._nombreCompleto){ const ex=(S.pacientes||[]).find(p=>p.dni===o.dni&&p.apellido&&p.nombre); if(ex){ const a=norm(ex.apellido+" "+ex.nombre).split(" ").sort().join(" "), b=norm(o._nombreCompleto).split(" ").sort().join(" "); if(a===b){ o.apellido=ex.apellido.toUpperCase(); o.nombre=ex.nombre; o._seguro=true; } } }
  return (o.dni||o.apellido||o.nac)?o:null; }

// ---- Listados impresos (pantalla o papel) con VARIAS personas: una fila = una persona ----
const VAC_PALABRAS=/\b(bcg|hepatitis|pentavalente|quintuple|triple|sabin|salk|neumo\w*|rotavirus|varicela|gripe|influenza|dosis|lote|meningo\w*|vph|dtp|covid|fiebre|dengue|sarampion|rubeola|refuerzo)\b/;
const ENCAB_LISTA=/\b(apellido|apellidos|nombres?|dni|documento|curso|grado|escuela|lista|nomina|fecha de nac\w*|domicilio|telefono|n°|nro|residentes?|geriatrico|hogar|observaciones?|firma|autorizacion)\b/;
function personasDeListado(texto,nom){ const out=[]; const L=String(texto||"").split(/\r?\n/).map(x=>x.replace(/[|¦_~]+/g," ").replace(/\s+/g," ").trim()).filter(Boolean);
  for(const raw of L){ const n=norm(raw); if(VAC_PALABRAS.test(n)) continue; const sinNum=raw.replace(/^\s*\d{1,3}\s*[\).\-]?\s+(?=[A-Za-zÁÉÍÓÚÑáéíóúñ])/,""); const q=parsearLinea(sinNum); if(!q||!q.apellido) continue;
    const letras=(q.apellido+" "+q.nombre).replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]/g,"").trim(); if(letras.replace(/\s/g,"").length<4) continue; if(ENCAB_LISTA.test(norm(letras))&&!q.dni) continue;
    if(!q.dni&&!q.nac) continue; if(q.dni&&(q.dni.length<7||q.dni.length>8)) continue; if(/\d/.test(q.apellido+q.nombre)) continue;
    const dudas=new Set(["apellido","nombre"]); const campos={apellido:q.apellido,nombre:q.nombre,dni:q.dni||"",nac:q.nac||""}; if(sinNum.includes(",")) dudas.delete("apellido"); if(q.nac) dudas.add("nac"); if(q.dni) dudas.add("dni");
    out.push({campos,dudas,vacunas:[],sueltas:[],fuentes:[nom],multi:true}); }
  return out; }

// ---- Pantalla de la historia clínica, 2.ª etapa: se ubica el bloque de datos, se recorta y se vuelve a leer ampliado (separa bien las palabras y los números) ----
const NOMBRES_COMUNES="ADRIAN,ALBERTO,ALEJANDRO,ALEJANDRA,ANA,ANDREA,ANDRES,ANGEL,ANTONIO,BEATRIZ,CARLOS,CARMEN,CLAUDIA,CRISTIAN,DANIEL,DANIELA,DARIO,DAVID,DIEGO,EDUARDO,ELENA,EMILIO,ERNESTO,ESTELA,FABIAN,FABIANA,FEDERICO,FELIPE,FERNANDO,FLORENCIA,FRANCISCO,GABRIEL,GABRIELA,GUSTAVO,HECTOR,HUGO,IGNACIO,IVAN,JAVIER,JORGE,JOSE,JUAN,JULIA,JULIO,LAURA,LEONARDO,LUCAS,LUCIA,LUIS,MANUEL,MARCELA,MARCELO,MARCOS,MARGARITA,MARIA,MARIANO,MARIO,MARTA,MARTIN,MATIAS,MAURICIO,MIGUEL,MONICA,NELSON,NICOLAS,NORMA,OSCAR,PABLO,PATRICIA,PAULA,PEDRO,RAFAEL,RAMON,RAUL,RICARDO,ROBERTO,ROSA,ROXANA,RUBEN,SANDRA,SANTIAGO,SERGIO,SILVIA,SOFIA,SUSANA,TOMAS,VANESA,VERONICA,VICTOR,VIVIANA,WALTER,YANINA".split(",");
function cortarPegados(tok){ const conocidos=new Set(NOMBRES_COMUNES); try{ (S.pacientes||[]).forEach(p=>String(p.nombre||"").toUpperCase().split(/\s+/).forEach(w=>{ if(w.length>=3) conocidos.add(w); })); }catch(e){}
  const out=[]; for(const w of tok){ let hecho=false; if(w.length>=9&&!conocidos.has(w)){ for(let i=3;i<=w.length-3&&!hecho;i++){ const a=w.slice(0,i), b=w.slice(i); if(conocidos.has(a)&&(conocidos.has(b)||b.length>=4)){ out.push(a,b); hecho=true; } } } if(!hecho) out.push(w); } return out; }
function arreglarPegado(v){ v=String(v||"").trim(); const T=v.split(/\s+/).filter(Boolean); if(!T.length) return {v,cambio:false,duda:false}; const sep=cortarPegados(T.map(x=>x.toUpperCase())); if(sep.length>T.length){ const r=[]; let i=0; T.forEach(w=>{ const n=cortarPegados([w.toUpperCase()]); let p=0; n.forEach(x=>{ r.push(w.slice(p,p+x.length)); p+=x.length; }); }); const f=r.map(x=>x.charAt(0).toUpperCase()+x.slice(1).toLowerCase()).join(" "); return {v:f,cambio:true,duda:true}; }
  return {v,cambio:false,duda:T.length===1&&T[0].length>=10}; }
function agruparLineasOCR(words){ const W=(words||[]).filter(w=>w&&w.text&&w.text.trim()&&w.bbox); const cy=w=>(w.bbox.y0+w.bbox.y1)/2, hh=w=>w.bbox.y1-w.bbox.y0; W.sort((a,b)=>cy(a)-cy(b)); const L=[];
  W.forEach(w=>{ const l=L[L.length-1]; if(l&&Math.abs(cy(w)-l.cy)<0.55*Math.max(hh(w),l.h)){ l.w.push(w); l.cy=(l.cy*(l.w.length-1)+cy(w))/l.w.length; l.h=Math.max(l.h,hh(w)); } else L.push({cy:cy(w),h:hh(w),w:[w]}); });
  return L.map(l=>{ l.w.sort((a,b)=>a.bbox.x0-b.bbox.x0); return {txt:l.w.map(w=>w.text).join(" "),x0:Math.min(...l.w.map(w=>w.bbox.x0)),x1:Math.max(...l.w.map(w=>w.bbox.x1)),y0:Math.min(...l.w.map(w=>w.bbox.y0)),y1:Math.max(...l.w.map(w=>w.bbox.y1)),h:l.h,w:l.w,xr:(()=>{ let r=l.w[0].bbox.x1; for(let i=1;i<l.w.length;i++){ if(l.w[i].bbox.x0-l.w[i-1].bbox.x1>5*l.h) break; r=l.w[i].bbox.x1; } return r; })()}; }); }
async function leerPantallaSalud(cv,prog){
  const w=await ocrWorker(); let k=Math.min(1,1000/cv.width), L=[], tq="", iDoc=-1; if(prog) prog("Paso 1 de 4: mirando la imagen…");
  for(const an of [1000,1700]){ k=Math.min(1,an/cv.width); const rq=await w.recognize(prepararGris(reducirCanvas(cv,k))); L=agruparLineasOCR(rq.data.words); tq=rq.data.text||"";
    iDoc=L.findIndex(l=>/[dp]ocument\w*\s+nacional|nacional\s+de\s+\S*ntidad|identidad\s*[:;]/i.test(l.txt)); if(iDoc>=0||k>=1||cv.width<=1000) break; if(prog) prog("Paso 1 de 4: mirando la imagen con más detalle…"); }
  if(iDoc<0) return {quick:tq,campos:null};
  let iFin=L.findIndex((l,i)=>i>iDoc&&/e-?mail|mail\s+part|@/i.test(l.txt)); if(iFin<0) iFin=L.findIndex((l,i)=>i>iDoc&&/efono/i.test(l.txt)); if(iFin<0) iFin=Math.min(L.length-1,iDoc+7); iFin=Math.min(L.length-1,iFin+0);
  const iIni=Math.max(0,iDoc-3); const zona=L.slice(iIni,iFin+1); const marg=Math.round(8/k);
  let x0=Math.max(0,Math.floor(Math.min(...zona.map(l=>l.x0))/k)-marg), x1=Math.min(cv.width,Math.ceil(Math.max(...zona.map(l=>l.xr))/k)+marg), y0=Math.max(0,Math.floor(zona[0].y0/k)-marg), y1=Math.min(cv.height,Math.ceil(zona[zona.length-1].y1/k)+marg);
  const hs=L.slice(iDoc,iFin+1).map(l=>l.h).sort((a,b)=>a-b); const hFull=(hs[Math.floor(hs.length/2)]||20)/k; const s=Math.max(0.8,Math.min(2.5,36/Math.max(8,hFull)));
  const cw=x1-x0, ch=y1-y0; if(cw<100||ch<60) return {quick:tq,campos:null};
  const mk=()=>{ const c=document.createElement("canvas"); c.width=Math.round(cw*s); c.height=Math.round(ch*s); const x=c.getContext("2d",{willReadFrequently:true}); x.fillStyle="#fff"; x.fillRect(0,0,c.width,c.height); x.drawImage(cv,x0,y0,cw,ch,0,0,c.width,c.height); return c; };
  let u=null, texto="", tablaTxt="", dniC=[], tablasTxt=[]; const mk2=(X0,Y0,W0,H0,ss)=>{ const c=document.createElement("canvas"); c.width=Math.max(8,Math.round(W0*ss)); c.height=Math.max(8,Math.round(H0*ss)); const x=c.getContext("2d",{willReadFrequently:true}); x.fillStyle="#fff"; x.fillRect(0,0,c.width,c.height); x.drawImage(cv,X0,Y0,W0,H0,0,0,c.width,c.height); return c; };
  try{ await w.setParameters({tessedit_pageseg_mode:"6"});
    for(const [i,f] of [prepararGris,prepararAdaptativo].entries()){ if(prog) prog(i?"Paso 3 de 4: reforzando la lectura…":"Paso 2 de 4: leyendo los datos ampliados…"); const r=await w.recognize(f(mk())); const v=camposDeTextoDNI(r.data.text||""); texto=texto||(r.data.text||"");
      if(v.campos&&v.campos.dni) dniC.push(v.campos.dni);
      if(!u) u=v; else { for(const [kk,val] of Object.entries(v.campos)){ if(val&&!u.campos[kk]){ u.campos[kk]=val; u.dudas.add(kk); } } }
      if(u.pantalla&&u.campos.apellido&&u.campos.dni&&u.campos.nac&&(u.campos.domicilio||u.campos.telefono)) break; }
    // DNI: se relee solo el número, ampliado, y se vota dígito por dígito
    const numW=L[iDoc].w.find(x=>{ const d=String(x.text||"").replace(/\D/g,""); return d.length>=7&&d.length<=9; });
    if(numW){ try{ const bb=numW.bbox, pad=Math.round(6/k), cx0=Math.max(0,Math.floor(bb.x0/k)-pad), cx1=Math.min(cv.width,Math.ceil(bb.x1/k)+pad), cy0=Math.max(0,Math.floor(bb.y0/k)-pad), cy1=Math.min(cv.height,Math.ceil(bb.y1/k)+pad); const ss=Math.max(1,Math.min(4,70/Math.max(8,cy1-cy0)));
      await w.setParameters({tessedit_pageseg_mode:"7",tessedit_char_whitelist:"0123456789"});
      for(const f of [prepararGris,prepararAdaptativo]){ const r=await w.recognize(f(mk2(cx0,cy0,cx1-cx0,cy1-cy0,ss))); const d=String(r.data.text||"").replace(/\D/g,""); if(d.length>=7&&d.length<=8) dniC.push(d); }
      await w.setParameters({tessedit_char_whitelist:""}); }catch(e){ try{ await w.setParameters({tessedit_char_whitelist:""}); }catch(_){} } }
    const q=parsePantallaSalud(tq); if(q&&q.dni) dniC.push(q.dni);
    if(dniC.length){ const cnt={}; dniC.forEach(d=>cnt[d.length]=(cnt[d.length]||0)+1); const len=+Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]||b-a)[0]; const C=dniC.filter(d=>d.length===len); let r=""; for(let i=0;i<len;i++){ const c2={}; C.forEach(d=>c2[d[i]]=(c2[d[i]]||0)+1); r+=Object.keys(c2).sort((a,b)=>c2[b]-c2[a])[0]; }
      if(!u) u={campos:{},dudas:new Set(),pantalla:false}; u.campos.dni=r; if(C.some(d=>d!==r)||dniC.some(d=>d.length!==len)||C.length<2){ u.dudas.add("dni"); u.notas=Object.assign(u.notas||{},{dni:"verificá el DNI"}); } else u.dudas.delete("dni"); }
    // Tabla de vacunas (Acuario «Vacunas»): se recorta lo que está debajo de los datos y se lee ampliado
    const iTab=L.findIndex((l,i)=>i>iDoc&&/vacunas?\s+dosis|dosis\s+fecha|fecha\s+op\b|prestador/i.test(l.txt)); const yIni=iTab>=0?L[iTab].y0/k:(L[iFin].y1/k+marg);
    if(cv.height-yIni>=Math.max(120,cv.height*0.12)){ if(prog) prog("Paso 4 de 4: leyendo la tabla de vacunas…"); await w.setParameters({tessedit_pageseg_mode:"3"}); const ty0=Math.max(0,Math.floor(yIni-marg)); const ss=Math.max(0.8,Math.min(2,2400/cv.width,s)); for(const f of [prepararGris,prepararAdaptativo]){ const r=await w.recognize(f(mk2(0,ty0,cv.width,cv.height-ty0,ss))); const filas=agruparLineasOCR(r.data.words).map(l=>l.txt).join("\n"); if(/dosis|lote/i.test(filas)){ tablasTxt.push(filas); } } tablaTxt=tablasTxt.join("\n"); }
  }finally{ try{ await w.setParameters({tessedit_pageseg_mode:"3",tessedit_char_whitelist:""}); }catch(e){} }
  let vacunas=[]; if(tablaTxt){ const vistos=new Map(); for(const tx of [texto,...tablasTxt]) for(const v of parseTablaAcuario(tx)){ const kk=[v.vac,v.dosis,v.fecha].join("|"); const ya=vistos.get(kk); if(!ya){ vistos.set(kk,v); vacunas.push(v); } else if(!ya.lote&&v.lote){ vacunas[vacunas.indexOf(ya)]=v; vistos.set(kk,v); } } if(!vacunas.length) vacunas=parseVacunasTexto(tablaTxt).vacunas; }
  return {quick:tq,campos:u?u.campos:null,dudas:u?u.dudas:new Set(),notas:u&&u.notas||{},pantalla:!!(u&&u.pantalla),texto:texto+(tablaTxt?"\n"+tablaTxt:""),pantallaVista:true,vacunas}; }
function parseTablaAcuario(texto){ const L=String(texto).split(/\r?\n/).map(x=>x.replace(/\s+/g," ").trim()).filter(Boolean); const out=[]; const reF=/(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{4})/;
  for(let i=0;i<L.length;i++){ const ln=L[i].replace(/(?<=\d)[Oo](?=[\d\/])/g,"0").replace(/(?<=[\d\/])[Oo](?=\d)/g,"0"); const fm=reF.exec(ln); if(!fm) continue; const n=norm(ln); if(!/dosis|refuerzo|unica|adicional/.test(n)) continue; const f=fechaTextoALibre(fm[0]); if(!f||f>iso(hoy)) continue;
    const antes=ln.slice(0,fm.index); const nomTxt=antes.replace(/\s*(\d+\s*[a-zº°]{0,3}\s*)?dosis.*$/i,"").replace(/\s*(refuerzo|adicional).*$/i,"").trim(); const sig=[L[i+1],L[i+2]].filter(x=>x&&!reF.test(x)); const nxt=sig.join(" ");
    const par=(sig.find(x=>/^\(/.test(x))||"").replace(/lote.*$/i,"").trim(); const r=vacResolver(norm((nomTxt.replace(/[^A-Za-z]/g,"").length>=3?nomTxt:"")+" | "+par)); let d=dosisDeLinea(norm(antes)); const mL=/lote\s*[:;.]?\s*([A-Za-z0-9][A-Za-z0-9\-\/.]{2,24})/i.exec(ln.slice(fm.index)+" "+nxt); const lo=mL?mL[1].replace(/[.\-]+$/,"").toUpperCase():"";
    const duda=[]; if(r.estado!=="ok") duda.push(r.nota||"revisá la vacuna"); else if(r.nota) duda.push(r.nota); if(!d) duda.push("no dice la dosis"); if(!lo) duda.push("no leí el lote"); else if(!/\d/.test(lo)||lo.length<4) duda.push("revisá el lote");
    out.push({vac:r.estado==="nada"?"":r.vac,cands:r.cands,dosis:d,fecha:f,lote:lo,vacunador:"",cond:"",duda,raw:ln}); }
  return out; }
// Código de barras PDF417 del dorso del DNI argentino
async function leerPDF417(canvas){
  if("BarcodeDetector" in window){ try{ const d=new BarcodeDetector({formats:["pdf417"]}); const r=await d.detect(canvas); if(r.length&&r[0].rawValue) return r[0].rawValue; }catch(e){} }
  try{ if(!window.ZXing) await cargarScript(OCR_BASE+"/zxing.min.js");
    const hints=new Map(); hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS,[ZXing.BarcodeFormat.PDF_417]); hints.set(ZXing.DecodeHintType.TRY_HARDER,true);
    const rd=new ZXing.MultiFormatReader(); rd.setHints(hints);
    const _t0=Date.now(); for(const esc of [1,0.7,0.5,0.35]) for(const rot of [0,180,90,270]){ if(Date.now()-_t0>4000) break; const w=Math.round(canvas.width*esc), h=Math.round(canvas.height*esc); const t=document.createElement("canvas"); const gir=rot%180!==0; t.width=gir?h:w; t.height=gir?w:h;
      const x=t.getContext("2d",{willReadFrequently:true}); x.fillStyle="#fff"; x.fillRect(0,0,t.width,t.height); x.translate(t.width/2,t.height/2); x.rotate(rot*Math.PI/180); x.drawImage(canvas,-w/2,-h/2,w,h);
      try{ const src=new ZXing.HTMLCanvasElementLuminanceSource(t); const r=rd.decode(new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(src))); if(r&&r.getText()) return r.getText(); }catch(e){} }
  }catch(e){ if(/internet/.test(e.message)) throw e; }
  return null; }
const MESES3={ene:1,feb:2,mar:3,abr:4,may:5,jun:6,jul:7,ago:8,sep:9,set:9,oct:10,nov:11,dic:12};
function fechaTextoALibre(s){ s=String(s||"").trim(); let m=/(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{2,4})/.exec(s); let d,mo,y;
  if(m){ d=+m[1]; mo=+m[2]; y=+m[3]; } else { m=/(\d{1,2})\s*([A-Za-z]{3})[A-Za-z]*\s*(?:\/\s*[A-Za-z]{3,}\s*)?(\d{4})/.exec(s); if(!m||!MESES3[norm(m[2])]) return ""; d=+m[1]; mo=MESES3[norm(m[2])]; y=+m[3]; }
  if(y<100) y=y<=((hoy.getFullYear()+1)%100)?2000+y:1900+y; if(mo<1||mo>12||d<1||d>31||y<1900||y>hoy.getFullYear()+1) return "";
  const t=new Date(y,mo-1,d); if(t.getMonth()!==mo-1) return ""; return iso(t); }
function parseDNIcodigo(t){ const a=String(t).split("@").map(x=>x.trim()); const o={}; const i=a.findIndex((x,k)=>k>=2&&/^[MFX]$/.test(x)&&/^\d{7,8}$/.test(a[k+1]||""));
  if(i>=2){ o.apellido=a[i-2]; o.nombre=a[i-1]; o.sexo=a[i]; o.dni=a[i+1]; const f=a.slice(i+2).find(x=>/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(x)); if(f) o.nac=fechaTextoALibre(f); }
  else { const d=a.find(x=>/^\d{7,8}$/.test(x)); if(d) o.dni=d; const sx=a.find(x=>/^[MFX]$/.test(x)); if(sx) o.sexo=sx; const f=a.find(x=>/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(x)); if(f) o.nac=fechaTextoALibre(f);
    const nom=a.filter(x=>/^[A-ZÁÉÍÓÚÑ ]{2,}$/.test(x)&&!/ARGENTIN/.test(x)); if(nom[0]) o.apellido=nom[0]; if(nom[1]) o.nombre=nom[1]; }
  if(o.apellido) o.apellido=o.apellido.toUpperCase(); if(o.nombre) o.nombre=o.nombre.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());
  return (o.dni||o.apellido)?o:null; }
// Etiquetas de datos del paciente en un texto (DNI de frente y dorso, historia clínica, carnet)
function parseCamposTexto(texto){ const L=String(texto).split(/\r?\n/).map(x=>x.replace(/\s+/g," ").trim()).filter(Boolean); const o={}; const dud=new Set();
  const val=(i,re)=>{ const m=re.exec(L[i]); let v=m?m[m.length-1].replace(/^[\s:\-–|]+/,"").trim():""; if(!v&&L[i+1]&&!/^[A-Za-zÁÉÍÓÚñ ]{3,40}[:]/.test(L[i+1])) v=L[i+1]; return v.replace(/\s*\/\s*[A-Za-z ]+$/,"").trim(); };
  L.forEach((ln,i)=>{ const n=norm(ln);
    let m;
    if(!o.apellido&&/^(apellidos?|surname)\b/.test(n)&&!/^apellidos? (y|,) ?nombre/.test(n)){ o.apellido=val(i,/^(?:apellidos?|surname)[^:]*[:]?\s*(.*)$/i); dud.add("apellido"); }
    else if(/^(apellido y nombre|apellido y nombres|paciente|nombre y apellido|apellido, nombre)\b/.test(n)){ const v=val(i,/^[^:]*:\s*(.*)$/); if(v){ if(v.includes(",")){ const [ap,no]=v.split(","); o.apellido=ap.trim(); o.nombre=no.trim(); } else { const p=v.split(" "); if(/^nombre y apellido/.test(n)){ o.nombre=p.slice(0,-1).join(" "); o.apellido=p.slice(-1)[0]; } else { o.apellido=p[0]; o.nombre=p.slice(1).join(" "); } dud.add("apellido"); dud.add("nombre"); } } }
    else if(!o.nombre&&/^(nombres?|name)\b/.test(n)){ o.nombre=val(i,/^(?:nombres?|name)[^:]*[:]?\s*(.*)$/i); dud.add("nombre"); }
    if(!o.dni&&(m=/(?:dni|d\.n\.i\.?|documento|n[uú]mero de documento|nro\.? doc\w*|doc\.?)[^0-9]{0,30}(\d{1,2}[\.\s]?\d{3}[\.\s]?\d{3})/i.exec(ln))){ o.dni=m[1].replace(/\D/g,""); dud.add("dni"); }
    else if(!o.dni&&/^(documento|dni|d\.n\.i)\b/.test(n)&&!/nacional de identidad/.test(n)&&(m=/^\W*(\d{1,2}[\.\s\-]?\d{3}[\.\s\-]?\d{3})\W*$/.exec(L[i+1]||""))){ o.dni=m[1].replace(/\D/g,""); dud.add("dni"); }
    if(!o.nac&&/(nacimiento|f\. ?nac|birth|nac\.)/.test(n)){ const f=fechaTextoALibre(ln)||fechaTextoALibre(L[i+1]||""); if(f){ o.nac=f; dud.add("nac"); } }
    if(!o.sexo&&(m=/\b(?:sexo|sex)\b[^A-Za-z]{0,6}(masculino|femenino|[MFX])\b/i.exec(ln))){ o.sexo=/^m/i.test(m[1])?"M":/^f/i.test(m[1])?"F":"X"; dud.add("sexo"); }
    else if(!o.sexo&&/^(sexo|sex)\b/.test(n)&&(m=/^\W*(masculino|femenino|[MFX])\W*$/i.exec(L[i+1]||""))){ o.sexo=/^m/i.test(m[1])?"M":/^f/i.test(m[1])?"F":"X"; dud.add("sexo"); }
    if(!o.domicilio&&/^(domicilio|direcci[oó]n|dom\.)\b/.test(n)){ const v=val(i,/^[^:]*:?\s*(.*)$/); if(v){ o.domicilio=v; dud.add("domicilio"); } }
    if(!o.telefono&&(m=/(?:tel[eé]fono|tel\.?|celular|cel\.?)[^0-9+]{0,12}([0-9][0-9 \-]{6,})/i.exec(ln))){ o.telefono=m[1].trim(); dud.add("telefono"); } });
  if(o.apellido) o.apellido=o.apellido.toUpperCase(); return {campos:o,dudas:dud}; }
// Vacunas en un texto: una línea con fecha + nombre de vacuna (o la vacuna de una línea anterior si la fila viene sin nombre)
// Tabla de equivalencias de siglas y nombres (historia clínica, SISA, carnet). Se lee en este orden y cada pedazo reconocido se "consume".
// [patrón, vacuna de la app (null = existe pero la app no la tiene), familia, candidatas si es genérica, etiqueta, aviso suave]
const V_TV="Triple Viral",V_DV="Doble Viral",V_HB="Hepatitis B",V_HA="Hepatitis A",V_Q="Quintuple",V_N13="Neumococo Conjugada VCN 13",V_N20="Neumococo Conjugada VCN 20",V_N23="Neumococo Polisacárida 23",V_TBC="Triple Bacteriana Celular",V_TBA="Triple Bacteriana Acelular",V_DB="Doble Bacteriana",V_MEN="Meningocócica Tetravalente Conjugada",V_SALK="IPV SALK",V_SABIN="Sabín (OPV)";
const SIGLAS_VAC=[
 [/sextuple|hexavalente|\bhexa\b|dtpa ?-? ?(?:ipv|vpi) ?-? ?hib ?-? ?hb/g,null,"hexa",0,"Sextuple / Hexavalente"],
 [/quintuple|penta ?valente|\bpenta\b|\bpen\b|dtp ?-? ?hib ?-? ?hb|dtp ?-? ?hb ?-? ?hib|cuadruple/g,V_Q,"quin"],
 [/\b(?:vc ?n? ?-? ?13|pcv ?-? ?13|vpc ?-? ?13|prevenar ?-? ?13)\b|neumoc\w*[^|]{0,30}\b13\b/g,V_N13,"neumo"],
 [/\b(?:vc ?n? ?-? ?20|pcv ?-? ?20|vpc ?-? ?20|prevenar ?-? ?20)\b|apexxnar|neumoc\w*[^|]{0,30}\b20\b/g,V_N20,"neumo"],
 [/\b(?:vc ?n? ?-? ?15|pcv ?-? ?15|vpc ?-? ?15)\b|vaxneuvance|neumoc\w*[^|]{0,30}\b15\b/g,null,"neumo",0,"Neumococo conjugada 15 (VCN 15)"],
 [/\b(?:np ?-? ?23|vpn ?-? ?23|ppsv ?-? ?23|vnp ?-? ?23|vpp ?-? ?23)\b|polisac\w*|neumoc\w*[^|]{0,30}\b23\b/g,V_N23,"neumo"],
 [/neumoc\w*|\bneumo\b|prevenar|\bvc ?n\b|\bpcv\b|\bvpc\b|\bvc\b/g,undefined,"neumo",[V_N13,V_N20],"Neumocócica","",V_N20],
 [/mening\w*[^|]{0,15}\bb\b|\bmen ?b\b|\bmenb\b|bexsero|trumenba|4cmenb/g,"Meningococo B","menb",0,"Meningococo B"],
 [/acwy|menactra|nimenrix|menveo|\bamc\b|\bmcv ?4\b|menacwy|mening\w*[^|]{0,20}tetravalente/g,V_MEN,"men"],
 [/mening\w*/g,V_MEN,"men",0,"Meningocócica","dice «meningocócica» sin aclarar ACWY o B: la tomé como tetravalente (ACWY)"],
 [/triple bacteriana acelular|\bdptace\b|\bdtpace\b|\bdpta ?ce\b|\bdtpa\b|\bdpta\b|\btdpa\b|\bdtap\b|acelular/g,V_TBA,"tb"],
 [/triple bacteriana celular|\b(?:dpt|dtp|dtpw|dtwp|dpw)\b/g,V_TBC,"tb"],
 [/triple bacteriana|triple bact\b/g,undefined,"tb",[V_TBC,V_TBA],"Triple bacteriana (no dice celular o acelular)"],
 [/doble bacteriana|\bdt\b|\btd\b|\bdta\b|doble adulto|toxoide|difteria[^|]{0,8}tetan\w*/g,V_DB,"db"],
 [/triple viral|\bsrp\b|\bmmr\b|sarampion[^|]{0,18}paperas/g,V_TV,"viral"],
 [/doble viral|\bsr\b|sarampion[^|]{0,18}rubeola/g,V_DV,"viral"],
 [/sarampion|rubeola|paperas/g,undefined,"viral",[V_TV,V_DV],"Sarampión/rubéola (no dice si triple o doble viral)"],
 [/hepatitis ?b|\bhep ?b\b|\bhbv?\b|anti ?hep\w* ?b\b/g,V_HB,"hep"],
 [/hepatitis ?a|\bhep ?a\b|\bhav?\b/g,V_HA,"hep"],
 [/hepatitis|\bhep\b/g,undefined,"hep",[V_HB,V_HA],"Hepatitis (no dice A o B)"],
 [/\bbcg\b|tuberculosis/g,"BCG","bcg"],
 [/salk|\bipv\b|\bvip\b|\bvpi\b/g,V_SALK,"polio"],
 [/sabin|bopv|\bopv\b|\bvop\b/g,V_SABIN,"polio"],
 [/polio\w*|antipolio\w*/g,undefined,"polio",[V_SALK,V_SABIN],"Polio (no dice Salk o Sabín)"],
 [/rotavirus|\brota\b|rotv/g,"Rotavirus Monovalente","rota"],
 [/\bvph\b|\bhpv\b|papiloma|gardasil/g,"VPH Nonavalente","vph"],
 [/sincicial|\bvsr\b|abrysvo|arexvy/g,"Virus Sincicial Respiratorio","vsr"],
 [/fiebre amarilla|\bfa\b|amarilla/g,"Fiebre Amarilla","fa"],
 [/dengue|qdenga|tetravalente contra/g,"Tetravalente contra el Dengue","dengue"],
 [/antirrab\w*|rabia|\batr\b/g,"Antirrábica","rabia"],
 [/antigripal|\bgripe\b|influenza|\batg\b/g,"Antigripal","gripe"],
 [/varicela|\bavc\b/g,"Varicela","varic"],
 [/covid|pfizer|comirnaty|moderna|sinopharm|astrazeneca|sputnik/g,"COVID-19","covid"]];
function vacHits(n){ let t=" "+String(n||"")+" "; const hits=[]; for(const [re,vac,fam,cands,lab,soft,def] of SIGLAS_VAC){ t=t.replace(re,s=>{ hits.push({vac,fam,cands:cands||null,gen:vac===undefined,lab:lab||vac,soft:soft||"",def:def||"",txt:s.trim()}); return " "; }); } return hits; }
// Resuelve: una sigla exacta o una descripción manda; la genérica solo se usa si no hay nada más específico de la misma vacuna; si hay dudas, queda vacío y se pregunta.
function vacResolver(n){ const hits=vacHits(n); if(!hits.length) return {estado:"nada",vac:"",cands:[],hits,nota:""};
  const fams={}; hits.forEach(h=>{ (fams[h.fam]=fams[h.fam]||[]).push(h); }); const fin=[];
  for(const f in fams){ const H=fams[f], esp=H.filter(h=>!h.gen);
    if(esp.length){ const vs=[...new Set(esp.map(h=>h.vac))]; if(vs.length===1) fin.push({vac:vs[0],lab:esp[0].lab,soft:esp[0].soft}); else vs.forEach(v=>fin.push({vac:v,lab:esp.find(h=>h.vac===v).lab,conf:true})); }
    else if(H[0].def) fin.push({vac:H[0].def,lab:H[0].lab,soft:"dice «"+H[0].txt+"» sin número: la tomé como neumococo conjugada 20 (el calendario actual). Si era la 13, cambiala"});
    else { const c=[...new Set(H.flatMap(h=>h.cands))]; fin.push({gen:true,cands:c,lab:H[0].lab}); } }
  if(fin.length===1&&!fin[0].gen&&!fin[0].conf){ const f=fin[0]; return f.vac?{estado:"ok",vac:f.vac,cands:[f.vac],hits,nota:f.soft}:{estado:"sinapp",vac:"",cands:[],hits,nota:"«"+f.lab+"» no está en la lista de la app: elegí otra o dejala sin vacuna (anotala en OTRAS del carnet)"}; }
  const c=[...new Set(fin.flatMap(f=>f.gen?f.cands:(f.vac?[f.vac]:[])))]; const nom=fin.map(f=>f.lab).filter(Boolean);
  return {estado:"amb",vac:"",cands:c,hits,nota:"no estoy seguro de cuál es la vacuna"+(fin.length>1?" (el texto dice: "+nom.join(" y ")+")":"")+(c.length?": puede ser "+c.join(" o "):"")+". Elegila vos"}; }
function vacunaDeLinea(n){ return vacResolver(n).vac; }
function hayVacunaEn(n){ return vacHits(n).length>0; }
function dosisDeLinea(n){ if(/neonat|recien nacido|\brn\b/.test(n)) return "Dosis Neonatal"; let m=/(?:^|\s)([1-4])\s*(?:°|º|ra|da|er|ro|ta|to|mo|vo|no|a|ª)?\s*dosis|dosis\s*([1-4])\b|\b([1-4])\s*(?:°|º|ª)\s/.exec(n); const k=m&&(m[1]||m[2]||m[3]); if(k) return k+(["","ra","da","ra","ta"][+k])+" Dosis"; if(/refuerzo|\bref\b/.test(n)) return "Refuerzo"; if(/unica|\bu\b dosis|dosis unica/.test(n)) return "Unica Dosis"; if(/anual/.test(n)) return "Dosis Anual"; return ""; }
function loteDeLinea(ln){ let m=/lote[\s:.nº°]*([A-Z0-9][A-Z0-9\-\/]{2,14})/i.exec(ln); if(m) return m[1].toUpperCase(); const toks=ln.replace(/\d{1,2}\s*[\/.\-]\s*\d{1,2}\s*[\/.\-]\s*\d{2,4}/g," ").split(/[\s|;,]+/);
  const c=toks.find(t=>/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z0-9\-\/]{4,14}$/.test(t)&&!/^(vcn|vc|vpc|hb|ha|dt|dtp|dtpa|dpt|ipv|bcg|hpv|vph|covid|np|pcv|srp|sr|amc|pen|vpn)\d*$/i.test(t)); return c?c.toUpperCase():""; }
function vacunadorDeLinea(ln){ if(ln.includes("|")){ const c=ln.split("|").map(x=>x.trim()).find(sg=>/^[A-Za-zÁÉÍÓÚÑáéíóúñ.' ]{4,40}$/.test(sg)&&!hayVacunaEn(norm(sg))&&!/dosis|refuerzo|unica|anual|lote/i.test(sg)); if(c) return c; } let m=/(?:aplic[oó]|aplicad[ao] por|vacunador[a]?|vacun[oó]|responsable|enfermer[oa]|profesional|agente)\s*[:.\-]?\s*([A-Za-zÁÉÍÓÚÑáéíóúñ.,' ]{3,40})\s*(?:\||$)/i.exec(ln); if(m){ const v=m[1].replace(/\d.*$/,"").trim(); if(v.length>=3) return v; }
  const lm=/lote[\s:.nº°]*[A-Z0-9][A-Z0-9\-\/]{2,14}/i.exec(ln); let resto=lm?ln.slice(lm.index+lm[0].length):ln.replace(/^.*\d{1,2}\s*[\/.\-]\s*\d{1,2}\s*[\/.\-]\s*\d{2,4}/,""); resto=resto.replace(/^[\s|;,:\-]+/,"").replace(/^(si|no)\s+/i,"").replace(/\d.*$/,"").trim();
  if(/^[A-Za-zÁÉÍÓÚÑáéíóúñ.,' ]{4,45}$/.test(resto)&&resto.split(" ").length<=6&&!hayVacunaEn(norm(resto))&&!/dosis|refuerzo|unica|lote|centro|salud|personal|esquema|adultos|riesgo|zona|region|sanitaria|factores|mayores/i.test(resto)) return resto; return ""; }
function parseVacunasTexto(texto){ const L=String(texto).split(/\r?\n/).map(x=>x.replace(/\s+/g," ").trim()).filter(Boolean); const out=[], sueltas=[]; let ult=null,ultN=-99; const reF=/\d{1,2}\s*[\/.\-]\s*\d{1,2}\s*[\/.\-]\s*\d{2,4}/;
  L.forEach((ln,i)=>{ const n=norm(ln); let r=vacResolver(n); const fechas=[...ln.matchAll(/\d{1,2}\s*[\/.\-]\s*\d{1,2}\s*[\/.\-]\s*\d{2,4}/g)].map(m=>({t:m[0],f:fechaTextoALibre(m[0])})).filter(x=>x.f);
    if(fechas.length&&(r.estado!=="ok"||r.nota)){ // la sigla y la descripción pueden venir en filas de arriba (tabla partida): se suman
      let t=n; for(let k=i-1;k>=Math.max(0,i-2);k--){ if(reF.test(L[k])||/[:]\s*$/.test(L[k])) break; t=norm(L[k])+" | "+t; } if(t!==n){ const r2=vacResolver(t); if(r2.estado!=="nada") r=r2; } if(r.estado==="nada"&&L[i+1]&&!reF.test(L[i+1])){ const r3=vacResolver(norm(L[i+1])); if(r3.estado!=="nada"){ r=Object.assign({},r3,{nota:((r3.nota?r3.nota+"; ":"")+"la vacuna la tomé de la fila de abajo, revisala")}); } } }
    const g=r.estado!=="nada"; if(g){ ult=r; ultN=i; }
    const ok=fechas.filter(x=>x.f<=iso(hoy)); if(!fechas.length){ if(g&&!/[:]\s*$/.test(ln)) sueltas.push(ln); return; }
    const rr=g?r:(i-ultN<=8?ult:null); if(!rr){ if(!/nacimiento|emision|vence|vto|fecha de (nac|emi)|tramite/.test(n)) sueltas.push(ln); return; }
    if(/nacimiento|f\. ?nac/.test(n)&&!g) return; const f=(ok[0]||fechas[0]); const duda=[]; if(!ok.length) duda.push("la fecha es futura"); if(!g) duda.push("la vacuna la tomé de la fila de arriba"); if(rr.nota) duda.push(rr.nota); let d=dosisDeLinea(n); if(!d){ for(let k=i-1;k>=Math.max(0,i-2)&&!d;k--){ if(reF.test(L[k])) break; d=dosisDeLinea(norm(L[k])); } } if(!d) duda.push("no dice la dosis");
    let lo=loteDeLinea(ln); if(!lo&&L[i+1]&&!reF.test(L[i+1])){ const m2=/lote\s*[:.]?\s*([A-Z0-9][A-Z0-9\-\/. ]{2,24})/i.exec(L[i+1]); if(m2) lo=m2[1].trim().split(/\s{1,}/)[0].toUpperCase(); }
    out.push({vac:rr.vac,cands:rr.cands,dosis:d,fecha:f.f,lote:lo,vacunador:vacunadorDeLinea(ln),cond:/personal de salud/.test(n)?"Personal de Salud":"",duda,raw:ln}); });
  return {vacunas:out,sueltas}; }
// Word (.docx): se abre el zip y se toma el texto de word/document.xml
async function textoDeDocx(file){ const buf=new Uint8Array(await file.arrayBuffer()); const dv=new DataView(buf.buffer); let p=0, xml=null;
  while(p+30<buf.length&&dv.getUint32(p,true)===0x04034b50){ const flag=dv.getUint16(p+6,true), met=dv.getUint16(p+8,true); let csz=dv.getUint32(p+18,true); const nl=dv.getUint16(p+26,true), el2=dv.getUint16(p+28,true); const name=new TextDecoder().decode(buf.slice(p+30,p+30+nl)); const ini=p+30+nl+el2;
    if(flag&8&&!csz){ let q=ini; while(q+4<buf.length&&!(dv.getUint32(q,true)===0x08074b50||dv.getUint32(q,true)===0x04034b50||dv.getUint32(q,true)===0x02014b50)) q++; csz=q-ini; }
    if(name==="word/document.xml"){ const data=buf.slice(ini,ini+csz); if(met===0) xml=new TextDecoder().decode(data); else { const ds=new DecompressionStream("deflate-raw"); const w=ds.writable.getWriter(); w.write(data); w.close(); xml=await new Response(ds.readable).text(); } break; }
    p=ini+csz; if(flag&8) p+=(dv.getUint32(p,true)===0x08074b50?16:12); }
  if(xml==null) throw new Error("No pude abrir el Word (¿es .docx?)");
  return xml.replace(/<\/w:p>\s*<\/w:tc>/g," | ").replace(/<w:tab\/>/g," | ").replace(/<\/w:tc>/g," | ").replace(/<\/w:tr>/g,"\n").replace(/<\/w:p>/g,"\n").replace(/<w:br\/>/g,"\n").replace(/<[^>]+>/g,"").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'"); }
// PDF: con texto se lee directo; si es una foto escaneada se pasa por el OCR
async function textoDePDF(file,progreso){ await cargarPDFJS(); const pdf=await pdfjsLib.getDocument({isEvalSupported:false,data:new Uint8Array(await file.arrayBuffer())}).promise; let txt="";
  for(let n=1;n<=Math.min(pdf.numPages,8);n++){ const pg=await pdf.getPage(n); const tc=await pg.getTextContent(); const por={}; tc.items.filter(i=>i.str.trim()).forEach(i=>{ const y=Math.round(i.transform[5]/4); (por[y]=por[y]||[]).push({t:i.str,x:i.transform[4]}); });
    Object.keys(por).map(Number).sort((a,b)=>b-a).forEach(y=>{ txt+=por[y].sort((a,b)=>a.x-b.x).map(c=>c.t).join(" ")+"\n"; }); }
  if(txt.replace(/\s/g,"").length>40) return {texto:txt,ocr:false};
  let o=""; for(let n=1;n<=Math.min(pdf.numPages,4);n++){ progreso&&progreso("Leyendo la página "+n+" con el lector de imágenes…"); const pg=await pdf.getPage(n); const vp=pg.getViewport({scale:2.2}); const c=document.createElement("canvas"); c.width=vp.width; c.height=vp.height; await pg.render({canvasContext:c.getContext("2d"),viewport:vp}).promise; o+=await ocrDe(c)+"\n"; }
  return {texto:o,ocr:true}; }
const CLAVES_XLS={apellido:["apellido","apellidos"],nombre:["nombre","nombres"],dni:["dni","documento","nro documento","nro. documento","nrodoc","numero de documento"],nac:["fecha de nacimiento","nacimiento","fecha nacimiento","f nac","fnac"],sexo:["sexo"],domicilio:["domicilio","direccion"],telefono:["telefono","tel","celular"],
  vac:["vacuna","vacunas"],dosis:["dosis"],fecha:["fecha","fecha de aplicacion","fecha aplicacion","fecha de vacunacion"],lote:["lote"],vacunador:["vacunador","vacunadora","aplico","aplicado por","responsable","profesional","vacunador/a","quien aplico"],an:["apellido y nombre","apellido y nombres","paciente","nombre y apellido"]};
function personasDeFilas(filas,cab,dudas){ const mapa={}; Object.entries(CLAVES_XLS).forEach(([k,al])=>{ const h=cab.find(c=>al.includes(norm(c))); if(h) mapa[k]=h; }); const grupos=new Map();
  filas.forEach(f=>{ const g=k=>mapa[k]?String(f[mapa[k]]==null?"":f[mapa[k]]).trim():""; let ap=g("apellido"), no=g("nombre"); const an=g("an"); if(an&&!ap){ if(an.includes(",")){ [ap,no]=an.split(",").map(x=>x.trim()); } else { const p=an.split(" "); ap=p[0]; no=p.slice(1).join(" "); } }
    const dni=g("dni").replace(/\.0+$/,"").replace(/\D/g,""); const clave=dni||(ap+"|"+no); if(!clave||clave==="|") return; if(!grupos.has(clave)) grupos.set(clave,{campos:{apellido:ap.toUpperCase(),nombre:no,dni,nac:mapa.nac?fechaDesde(f[mapa.nac]):"",sexo:/^[MFX]/i.test(g("sexo"))?g("sexo")[0].toUpperCase():"",domicilio:g("domicilio"),telefono:g("telefono")},dudas:new Set(),vacunas:[],fuentes:[]});
    const P=grupos.get(clave); const vt=g("vac"), fe=mapa.fecha?fechaDesde(f[mapa.fecha]):""; if(vt&&fe){ const rv=vacResolver(norm(vt)), gr=rv.vac; const duda=[]; if(!gr) duda.push(rv.nota||("no reconocí la vacuna «"+vt+"»")); else if(rv.nota) duda.push(rv.nota); const d=dosisDeLinea(norm(g("dosis")))||g("dosis"); if(!d) duda.push("no dice la dosis"); P.vacunas.push({vac:gr,dosis:d,fecha:fe,lote:g("lote").toUpperCase(),vacunador:g("vacunador"),duda,raw:vt}); } });
  return [...grupos.values()]; }
async function leerArchivoCarga(file,prog){ const nom=file.name||"archivo"; const ext=(nom.split(".").pop()||"").toLowerCase(); const res={personas:[],avisos:[],fuente:nom,esImagen:/^image\//.test(file.type)||/^(jpe?g|png|webp|heic)$/.test(ext)};
  const desdeTexto=(t,sure)=>{ const lst=personasDeListado(t,nom); if(lst.length>=3){ res.personas.push(...lst); res.avisos.push("Leí un listado de "+lst.length+" personas en "+nom+". Revisá cada una: lo amarillo es dudoso o falta (apellido y nombre, si no vienen con coma, pueden estar al revés)."); return {c:{campos:{},dudas:new Set()},v:{vacunas:[],sueltas:[]}}; } const c=parseCamposTexto(t); const v=parseVacunasTexto(t); const dni=/documento|republica argentina|mercosur|tramite|nacionalidad/.test(norm(t)); res.personas.push({campos:c.campos,dudas:c.dudas,vacunas:dni&&!v.vacunas.length?[]:v.vacunas,sueltas:v.sueltas,fuentes:[nom]}); return {c,v}; };
  if(res.esImagen){ const cv=await imagenACanvas(file); let ps=null; try{ ps=await leerPantallaSalud(cv,prog); }catch(e){ ps=null; }
    const esPant=!!(ps&&ps.campos&&ps.pantalla&&ps.campos.apellido&&(ps.campos.dni||ps.campos.nac)); const camp={}; let sure=false;
    if(!esPant&&!(ps&&ps.pantallaVista)){ prog("Buscando el código de barras del DNI…"); const cod=await leerPDF417(cv); if(cod){ const o=parseDNIcodigo(cod); if(o){ Object.assign(camp,o); sure=true; } } }
    if(esPant){ window._ocrUltimo={text:ps.texto||ps.quick}; res.personas.push({campos:ps.campos,dudas:new Set([...dudasPantalla(ps)].filter(k=>ps.campos[k]||k==="nombre")),vacunas:ps.vacunas||[],sueltas:[],notas:ps.notas||{},fuentes:[nom],codigo:false,deCodigo:[],texto:String(ps.texto||ps.quick||"").slice(0,1500)});
      res.avisos.push("Leí la pantalla de la historia clínica de "+nom+". Revisá que apellido y nombre estén bien (lo amarillo es dudoso) y completá lo que falte."); return res; }
    prog("Leyendo el texto de la imagen (puede tardar un poco)…"); const t=await ocrDe(cv); const ultimoOcr=window._ocrUltimo; let c=parseCamposTexto(t); const pareceDNI=/documento|republica argentina|mercosur|tramite|nacionalidad|domicilio|surname|apellido|idarg|<<</.test(norm(t))||t.trim().length<25||(_puntosDNI(c.campos)<3&&!parseVacunasTexto(t).vacunas.length);
    let pantalla=false; let lst=(!sure&&!/documento nacional de identidad|direccion particular|registro unico de informacion/.test(norm(t)))?personasDeListado(t,nom):[];
    if(lst.length<3&&!sure&&(t.match(/\b\d{1,2}[.\s]?\d{3}[.\s]?\d{3}\b/g)||[]).length>=3){ for(const fn of [prepararAdaptativo,prepararGris,c=>prepararGris(reducirCanvas(c,0.5))]){ try{ prog("Probando otra forma de leer el listado…"); const w=await ocrWorker(); const r=await w.recognize(fn(copiaCanvas(cv))); const l2=personasDeListado(r.data.text||"",nom); if(l2.length>lst.length) lst=l2; if(lst.length>=3&&l2.length>=(t.match(/\b\d{1,2}[.\s]?\d{3}[.\s]?\d{3}\b/g)||[]).length) break; }catch(e){} } }
    if(lst.length>=3){ res.personas.push(...lst); res.avisos.push("Leí un listado de "+lst.length+" personas en "+nom+". Revisá cada una: lo amarillo es dudoso o falta (apellido y nombre, si no vienen con coma, pueden estar al revés). Si faltan filas, sacá la foto más derecha y de a una hoja."); window._ocrUltimo=ultimoOcr; return res; }
    if(pareceDNI&&!sure){ const u=await ocrDNI(cv,t,prog); c={campos:u.campos,dudas:u.dudas}; pantalla=!!u.pantalla; window._ocrUltimo=ultimoOcr; } let v=parseVacunasTexto(t); const tf=filasPorFecha(window._ocrUltimo); if(tf){ const v2=parseVacunasTexto(tf); if(v2.vacunas.length>=v.vacunas.length) v=v2; } const esDNI=/documento|republica argentina|mercosur|tramite|nacionalidad|domicilio/.test(norm(t))&&!v.vacunas.length;
    const campos=Object.assign({},c.campos,camp); const dudas=new Set([...c.dudas].filter(k=>!(sure&&camp[k]))); res.personas.push({campos,dudas,vacunas:esDNI?[]:v.vacunas,sueltas:v.sueltas,fuentes:[nom],codigo:sure,deCodigo:Object.keys(camp),texto:String(t||"").slice(0,1500)}); if(!sure&&!lst.length&&!pantalla&&!Object.values(campos).some(Boolean)&&!v.vacunas.length) res.avisos.push("No pude reconocer datos de paciente en "+nom+" (leí "+String(t||"").trim().length+" caracteres). Probá con la captura de pantalla en vez de la foto, o con la foto de frente, bien enfocada y sin reflejos. Abajo, «Ver el texto que leí» te muestra qué vio la app.");
    if(!t.trim()&&!sure) res.avisos.push("No pude leer texto en "+nom+". Probá con una foto más derecha, con buena luz y sin sombras."); else if(pantalla) res.avisos.push("Leí la pantalla de la historia clínica de "+nom+". En la pantalla el nombre viene como «NOMBRE APELLIDO»: revisá que apellido y nombre estén en su lugar (lo amarillo es lo que hay que mirar).");
      else if(!sure&&esDNI) res.avisos.push("No encontré el código de barras del DNI en "+nom+": leí solo el texto, revisá bien los datos. Para mejor lectura, fotografiá el dorso del DNI de frente y bien enfocado.");
    return res; }
  if(ext==="pdf"){ const r=await textoDePDF(file,prog); if(r.ocr) res.avisos.push("El PDF era una imagen: lo leí con el lector de imágenes, revisalo bien."); desdeTexto(r.texto); return res; }
  if(ext==="docx"){ const t=await textoDeDocx(file); desdeTexto(t); return res; }
  if(ext==="doc") { res.avisos.push("El formato .doc viejo no se puede leer. Abrilo y guardalo como .docx o PDF."); return res; }
  if(/^(xlsx|xls|csv|txt)$/.test(ext)){ if(ext==="txt"){ desdeTexto(await file.text()); return res; }
    await cargarXLSX(); const u8=new Uint8Array(await file.arrayBuffer()); let wb; if(ext==="csv"){ let tx; try{ tx=new TextDecoder("utf-8",{fatal:true}).decode(u8); }catch(_){ tx=new TextDecoder("windows-1252").decode(u8); } wb=XLSX.read(tx,{type:"string",cellDates:true}); } else wb=XLSX.read(u8,{type:"array",cellDates:true});
    const ext2=detectarExterno(wb); if(ext2){ res.externo={tipo:ext2.tipo,filas:ext2.filas}; return res; }
    for(const sn of wb.SheetNames){ arreglarRango(wb.Sheets[sn]); const A=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:"",raw:true}); let hi=-1; for(let i=0;i<Math.min(A.length,15);i++){ const r=A[i].map(x=>norm(String(x))); const n=Object.values(CLAVES_XLS).filter(al=>r.some(x=>al.includes(x))).length; if(n>=2){ hi=i; break; } }
      if(hi>=0){ const cab=A[hi].map(x=>String(x).trim()); const filas=A.slice(hi+1).filter(r=>r.some(c=>c!=="")).map(r=>{ const o={}; cab.forEach((c,j)=>{ if(c) o[c]=r[j]; }); return o; }); const ps=personasDeFilas(filas,cab); ps.forEach(p=>{ p.fuentes=[nom]; p.dudas=new Set(); res.personas.push(p); }); }
      else { const t=A.map(r=>r.filter(c=>c!=="").map(c=>c instanceof Date?fmt(iso(c)):String(c)).join(" | ")).join("\n"); desdeTexto(t); } }
    return res; }
  res.avisos.push("No sé leer archivos «."+ext+"». Probá con foto, captura, PDF, Excel o Word (.docx)."); return res; }
// Junta lo leído de varios archivos del mismo paciente (frente + dorso del DNI + captura de vacunas)
// Misma vacuna y misma fecha (Acuario y SISA, o dos capturas) = una sola dosis; se completan los datos que falten
function sumarVacuna(U,v){ const prestada=y=>(y.duda||[]).some(d=>/fila de arriba|fila de abajo/.test(d)); if(prestada(v)&&U.vacunas.some(y=>y.fecha===v.fecha&&y.vac&&!prestada(y))) return; if(!prestada(v)) U.vacunas=U.vacunas.filter(y=>!(y.fecha===v.fecha&&prestada(y))); const x=U.vacunas.find(y=>y.fecha===v.fecha&&((y.vac&&y.vac===v.vac)||(!y.vac&&!v.vac&&y.raw===v.raw))); if(!x){ U.vacunas.push(Object.assign({},v)); return; } ["dosis","lote","vacunador","cond"].forEach(k=>{ if(!x[k]&&v[k]) x[k]=v[k]; }); x.duda=(x.duda||[]).filter(d=>!/no dice la dosis/.test(d)||!x.dosis); }
function sumarPersona(U,p,fijos){ U.sueltas=U.sueltas||[]; U.fuentes=U.fuentes||[]; U.vacunas=U.vacunas||[]; Object.entries(p.campos).forEach(([k,v])=>{ if(v&&!U.campos[k]) U.campos[k]=v; }); if(p.codigo&&p.deCodigo) p.deCodigo.forEach(k=>{ if(p.campos[k]){ U.campos[k]=p.campos[k]; fijos.add(k); } }); p.dudas.forEach(k=>U.dudas.add(k)); p.vacunas.forEach(v=>sumarVacuna(U,v)); U.sueltas.push(...(p.sueltas||[])); U.fuentes.push(...p.fuentes); U.codigo=U.codigo||p.codigo; }
function unirPersonas(listas){ const todas=listas.flat(); if(!todas.length) return [];
  if(todas.some(p=>p.multi)){ // planilla con varias personas + otros archivos (captura, DNI): lo suelto se une a la persona que coincide por DNI o nombre
    const multi=todas.filter(p=>p.multi), sueltos=todas.filter(p=>!p.multi); if(!sueltos.length) return multi;
    const U={campos:{},dudas:new Set(),vacunas:[],sueltas:[],fuentes:[],codigo:false}, fj=new Set(); sueltos.forEach(p=>sumarPersona(U,p,fj)); fj.forEach(k=>U.dudas.delete(k));
    const nk=c=>norm(((c.apellido||"")+" "+(c.nombre||"")).replace(/[,]/g," ")).split(" ").filter(Boolean).sort().join(" ");
    const par=multi.find(m=>U.campos.dni&&m.campos.dni&&m.campos.dni===U.campos.dni)||multi.find(m=>nk(U.campos)&&nk(m.campos)===nk(U.campos));
    if(par){ const f2=new Set(); sumarPersona(par,U,f2); Object.entries(U.campos).forEach(([k,v])=>{ if(v&&U.dudas.has(k)===false&&f2.has(k)) par.campos[k]=v; }); return multi; }
    const hay=Object.values(U.campos).some(Boolean)||U.vacunas.length; if(hay){ U.avisoUnir="No encontré a esta persona en la planilla (por DNI ni por nombre): la dejé aparte."; return [...multi,U]; } return multi; }
  const U={campos:{},dudas:new Set(),vacunas:[],sueltas:[],fuentes:[],codigo:false}; const fijos=new Set();
  todas.forEach(p=>{ Object.entries(p.campos).forEach(([k,v])=>{ if(v&&!U.campos[k]) U.campos[k]=v; }); if(p.codigo&&p.deCodigo) p.deCodigo.forEach(k=>{ if(p.campos[k]){ U.campos[k]=p.campos[k]; fijos.add(k); } }); p.dudas.forEach(k=>U.dudas.add(k)); p.vacunas.forEach(v=>sumarVacuna(U,v)); U.sueltas.push(...(p.sueltas||[])); U.fuentes.push(...p.fuentes); U.codigo=U.codigo||p.codigo; if(p.texto) U.texto=((U.texto||"")+"\n"+p.texto).trim(); });
  fijos.forEach(k=>U.dudas.delete(k));
  return [U]; }
// Sexo sugerido por el primer nombre (solo nombres claramente de un sexo en Argentina). Es una SUGERENCIA: queda en amarillo para confirmar.
const NOMBRES_F=new Set("maria ana laura lucia sofia valentina camila martina julieta agustina florencia carolina paula daniela romina vanesa veronica claudia silvia susana marta graciela patricia norma gabriela natalia mariana andrea jimena milagros micaela abril luna emma mia olivia isabella catalina delfina renata candela antonella bianca brenda belen candelaria celeste constanza dalila dana erica estefania eva fabiana fernanda guadalupe ines irma jazmin jessica johana josefina karina lara leila lorena lourdes luciana luisa magdalena malena marcela margarita mirta mercedes mayra melina nadia nancy nicole noelia pilar rocio rosa rosario sabrina samanta sandra sara selena shirley sol soledad tamara tatiana teresa triana victoria viviana yamila zoe ariana aylen ayelen alma amelia analia anabella angeles araceli barbara cecilia clara cristina diana elena elisa elizabeth emilia flavia gisela giselle iara ivana julia lidia liliana lilian lucrecia ludmila mabel marina monica noemi paola rafaela rebeca rita romina ruth sonia stella ursula vera wendy yesica yanina".split(" "));
const NOMBRES_M=new Set("juan jose luis carlos jorge miguel pedro pablo diego martin matias nicolas lucas facundo agustin santiago tomas franco ignacio gonzalo sebastian fernando alejandro ricardo roberto eduardo daniel marcelo gustavo hector oscar raul sergio walter javier cristian damian emiliano ezequiel federico fabian gabriel guillermo hugo ivan joaquin leandro lautaro marcos mario mauricio maximiliano nahuel oliver rodrigo ramiro santino thiago benicio bautista valentino bruno dante dylan elias enzo felipe gaston german gerardo horacio isaac jeremias julian kevin leonardo lorenzo manuel mateo maximo nelson adrian omar patricio rafael ramon renzo rolando rubén ruben salvador samuel simon teo ulises victor vicente zacarias alan alberto alexis andres angel anibal armando arturo augusto braian brian cesar claudio cristobal dario david edgardo emanuel ernesto esteban fausto francisco genaro gregorio ismael ivo jonatan lisandro luciano marco nestor norberto orlando osvaldo rogelio tobias walter".split(" "));
function sexoPorNombre(nombre){ const t=String(nombre||"").trim().split(/\s+/).filter(Boolean); for(const w of t){ const n=norm(w); const f=NOMBRES_F.has(n), m=NOMBRES_M.has(n); if(f&&!m) return "F"; if(m&&!f) return "M"; } return ""; }
// Qué campos de una pantalla de historia clínica quedan en amarillo: solo los que de verdad dejan duda
function dudasPantalla(ps){ const c=ps.campos||{}, d=new Set(ps.dudas||[]), notas=ps.notas||{};
  if(c.nac&&/^\d{4}-\d{2}-\d{2}$/.test(c.nac)&&c.nac<=iso(hoy)&&c.nac>="1900-01-01") d.delete("nac");
  if(c.domicilio&&domicilioValido(c.domicilio)) d.delete("domicilio");
  if(c.dni&&/^\d{7,8}$/.test(c.dni)&&!notas.dni) d.delete("dni");
  if(c.telefono&&/^(\d{2,4} )?\d{6,8}$/.test(c.telefono)) d.delete("telefono");
  const pal=((c.apellido||"")+" "+(c.nombre||"")).trim().split(/\s+/).filter(Boolean).length; if(pal===2){ d.delete("apellido"); d.delete("nombre"); } else { d.add("apellido"); d.add("nombre"); }
  if(!c.sexo){ const s=sexoPorNombre(c.nombre); if(s){ c.sexo=s; d.add("sexo"); ps.notas=Object.assign(notas,{sexo:"sugerido por el nombre: confirmalo"}); } }
  return d; }
const CAMPOS_PAC=[["apellido","Apellido"],["nombre","Nombre"],["dni","DNI"],["nac","Fecha de nacimiento (dd/mm/aaaa)"],["sexo","Sexo"],["domicilio","Domicilio y barrio"],["telefono","Teléfono"]];
function faltantesPaciente(p){ const f=[]; if(!p.nac) f.push("fecha de nacimiento"); if(!p.dni) f.push("DNI"); if(!p.apellido||!p.nombre) f.push("nombre completo"); if(!p.sexo) f.push("sexo"); if(!p.domicilio) f.push("domicilio"); return f; }
let _xlsxP=null;
function cargarXLSX(){ if(window.XLSX) return Promise.resolve(); if(_xlsxP) return _xlsxP; const cargar=src=>new Promise((ok,mal)=>{ const sc=document.createElement("script"); sc.src=src; sc.onload=ok; sc.onerror=()=>mal(new Error("no cargó")); document.head.appendChild(sc); });
  _xlsxP=cargar("lib/xlsx.full.min.js").then(()=>{ if(!window.XLSX) throw new Error("no cargó"); }).catch(e=>{ _xlsxP=null; throw new Error("No pude abrir el lector de Excel. Abrí la app una vez con internet y probá de nuevo."); }); return _xlsxP; }
const ACEPTA_FOTO="image/*", ACEPTA_DOC=".xlsx,.xls,.csv,.docx,.pdf,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain";
function botonCarga(opts,txt){ return el("button",{type:"button",class:"btn ghost full",onclick:()=>dialogoCargaArchivo(opts||{})},txt||"📥 Cargar desde foto, captura, Excel, Word o PDF"); }
/* ===================== CÁMARA CON GUÍA (paso B1): marco, aviso de calidad, enderezado. Todo en el celular. ===================== */
// Calidad de una imagen en grises (g: Uint8ClampedArray w×h): brillo medio, nitidez (varianza del laplaciano) y % de píxeles quemados (reflejo)
function calidadFoto(g,w,h){ let s=0,quem=0; for(let i=0;i<g.length;i++){ s+=g[i]; if(g[i]>=250) quem++; } const brillo=s/g.length, reflejo=quem/g.length;
  let n=0,m=0,m2=0; for(let y=1;y<h-1;y++){ for(let x=1;x<w-1;x++){ const i=y*w+x, l=4*g[i]-g[i-1]-g[i+1]-g[i-w]-g[i+w]; n++; m+=l; m2+=l*l; } }
  const nitidez=n?(m2/n-(m/n)*(m/n)):0; return {brillo,nitidez,reflejo}; }
function mensajeCalidad(q){ if(q.brillo<70) return {ok:false,t:"Muy oscura: buscá más luz"}; if(q.brillo>248&&q.nitidez<150) return {ok:false,t:"Demasiado brillo o reflejo: inclinala un poco"}; if(q.nitidez<150) return {ok:false,t:"Movida o desenfocada: acercate despacio y esperá a que enfoque"}; return {ok:true,t:"Lista ✔ tocá el botón"}; }
function aGrises(im){ const d=im.data, g=new Uint8ClampedArray(d.length/4); for(let i=0,j=0;i<d.length;i+=4,j++) g[j]=d[i]*0.299+d[i+1]*0.587+d[i+2]*0.114; return g; }
// Ángulo de inclinación del texto (grados, entre -8 y 8) buscando el giro que deja las líneas de texto más «rayadas»
function anguloTexto(g,w,h){ const lado=Math.max(w,h); const k=lado>420?420/lado:1; const W=Math.round(w*k), H=Math.round(h*k); const px=[]; let suma=0;
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){ suma+=g[Math.floor(y/k)*w+Math.floor(x/k)]; } const corte=(suma/(W*H))*0.8;
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){ if(g[Math.floor(y/k)*w+Math.floor(x/k)]<corte) px.push(x-W/2,y-H/2); }
  if(px.length<200) return 0; let mejor=0, mejorV=-1, v0=0;
  for(let a=-8;a<=8.01;a+=0.5){ const r=a*Math.PI/180, sn=Math.sin(r), cs=Math.cos(r); const filas=new Float64Array(H*2+4); for(let i=0;i<px.length;i+=2){ const yy=Math.round(-px[i]*sn+px[i+1]*cs+H); if(yy>=0&&yy<filas.length) filas[yy]++; }
    let mm=0; for(let i=0;i<filas.length;i++) mm+=filas[i]; mm/=filas.length; let vv=0; for(let i=0;i<filas.length;i++) vv+=(filas[i]-mm)*(filas[i]-mm); if(Math.abs(a)<0.01) v0=vv; if(vv>mejorV){ mejorV=vv; mejor=a; } }
  if(Math.abs(mejor)<1||mejorV<v0*1.08) return 0; return mejor; }
function enderezarCanvas(c){ try{ const x=c.getContext("2d",{willReadFrequently:true}); const im=x.getImageData(0,0,c.width,c.height); const a=anguloTexto(aGrises(im),c.width,c.height); if(!a) return c;
    const o=document.createElement("canvas"); o.width=c.width; o.height=c.height; const y=o.getContext("2d"); y.fillStyle="#fff"; y.fillRect(0,0,o.width,o.height); y.translate(o.width/2,o.height/2); y.rotate(-a*Math.PI/180); y.drawImage(c,-c.width/2,-c.height/2); return o; }catch(e){ return c; } }
function abrirCamaraGuia(alFoto,alFallar){
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){ alFallar&&alFallar("Este celular no deja abrir la cámara desde la app."); return; }
  const cont=el("div",{style:"position:fixed;inset:0;z-index:60;background:#000;display:flex;flex-direction:column;color:#fff"});
  const video=el("video",{autoplay:true,playsinline:true,muted:true,style:"flex:1;min-height:0;width:100%;object-fit:cover;background:#000"}); video.muted=true;
  const marco=el("div",{style:"position:absolute;left:6%;right:6%;top:10%;bottom:26%;border:3px solid #fff;border-radius:12px;box-shadow:0 0 0 9999px rgba(0,0,0,.45);pointer-events:none"});
  const aviso=el("div",{style:"position:absolute;left:0;right:0;top:calc(env(safe-area-inset-top,0px) + 8px);text-align:center;font-weight:700;padding:8px 12px;font-size:1rem"},"Abriendo cámara…");
  const ayuda=el("div",{style:"position:absolute;left:0;right:0;bottom:calc(26% + 6px);text-align:center;font-size:.85rem;opacity:.9"},"Poné el documento o la pantalla dentro del marco");
  const visor=el("div",{style:"position:relative;flex:1;min-height:0;display:flex"},video,marco,aviso,ayuda);
  let stream=null, timer=null; const cerrar=()=>{ clearInterval(timer); try{ stream&&stream.getTracks().forEach(t=>t.stop()); }catch(e){} cont.remove(); };
  const btnFoto=el("button",{type:"button",style:"width:76px;height:76px;border-radius:50%;border:5px solid #fff;background:#e33;color:#fff;font-size:0","aria-label":"Sacar foto"},"Sacar foto");
  const btnLuz=el("button",{type:"button",class:"btn ghost sm",hidden:true,style:"color:#fff;border-color:#fff"},"🔦 Luz");
  const btnCerrar=el("button",{type:"button",class:"btn ghost sm",style:"color:#fff;border-color:#fff",onclick:cerrar},"✕ Cancelar");
  const barra=el("div",{style:"display:flex;align-items:center;justify-content:space-around;padding:14px 12px calc(14px + env(safe-area-inset-bottom,0px));background:#000"},btnCerrar,btnFoto,btnLuz);
  cont.append(visor,barra); document.body.append(cont);
  const mini=document.createElement("canvas"); const mx=mini.getContext("2d",{willReadFrequently:true}); let ultimo={ok:false};
  function medir(){ if(!video.videoWidth||!marco.isConnected) return; const W=video.videoWidth,H=video.videoHeight; const r=video.getBoundingClientRect(), mr=marco.getBoundingClientRect(); const esc=Math.max(r.width/W,r.height/H); const offx=(W*esc-r.width)/2, offy=(H*esc-r.height)/2;
    const sx=Math.max(0,(mr.left-r.left+offx)/esc), sy=Math.max(0,(mr.top-r.top+offy)/esc), sw=Math.min(W-sx,mr.width/esc), sh=Math.min(H-sy,mr.height/esc); if(sw<8||sh<8) return; const k=Math.min(1,360/sw); mini.width=Math.max(8,Math.round(sw*k)); mini.height=Math.max(8,Math.round(sh*k)); mx.drawImage(video,sx,sy,sw,sh,0,0,mini.width,mini.height);
    const im=mx.getImageData(0,0,mini.width,mini.height); ultimo=mensajeCalidad(calidadFoto(aGrises(im),mini.width,mini.height)); aviso.textContent=ultimo.t; aviso.style.background=ultimo.ok?"rgba(20,140,60,.85)":"rgba(190,110,0,.85)"; marco.style.borderColor=ultimo.ok?"#4f4":"#fff"; }
  function sacar(){ if(!video.videoWidth) return; const W=video.videoWidth,H=video.videoHeight; const r=video.getBoundingClientRect(), mr=marco.getBoundingClientRect(); const esc=Math.max(r.width/W,r.height/H); const offx=(W*esc-r.width)/2, offy=(H*esc-r.height)/2;
    const m=0.03; let sx=(mr.left-r.left+offx)/esc, sy=(mr.top-r.top+offy)/esc, sw=mr.width/esc, sh=mr.height/esc; sx=Math.max(0,sx-sw*m); sy=Math.max(0,sy-sh*m); sw=Math.min(W-sx,sw*(1+2*m)); sh=Math.min(H-sy,sh*(1+2*m));
    const c=document.createElement("canvas"); c.width=Math.round(sw); c.height=Math.round(sh); c.getContext("2d").drawImage(video,sx,sy,sw,sh,0,0,c.width,c.height); const calidad=ultimo;
    const prev=el("img",{style:"flex:1;min-height:0;width:100%;object-fit:contain;background:#000"}); const dataUrl=c.toDataURL("image/jpeg",0.9); prev.src=dataUrl;
    const msg=el("div",{style:"text-align:center;padding:8px;font-weight:700;background:"+(calidad.ok?"rgba(20,140,60,.85)":"rgba(190,110,0,.85)")},calidad.ok?"Se ve bien":"Ojo: "+calidad.t+". Si no se lee, repetila.");
    const usar=el("button",{type:"button",class:"btn",onclick:()=>{ c.toBlob(b=>{ cerrar(); alFoto(new File([b],"foto_camara_"+Date.now()+".jpg",{type:"image/jpeg"})); },"image/jpeg",0.92); }},"✔ Usar esta foto");
    const otra=el("button",{type:"button",class:"btn ghost",style:"color:#fff;border-color:#fff",onclick:()=>{ cont.replaceChildren(visor,barra); }},"↺ Repetir");
    cont.replaceChildren(msg,prev,el("div",{style:"display:flex;gap:12px;justify-content:center;padding:14px 12px calc(14px + env(safe-area-inset-bottom,0px));background:#000"},otra,usar)); }
  btnFoto.onclick=sacar;
  navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:4096},height:{ideal:2160}},audio:false}).then(s=>{ stream=s; video.srcObject=s; video.play&&video.play().catch(()=>{});
    const tr=s.getVideoTracks()[0]; try{ const cap=tr.getCapabilities&&tr.getCapabilities(); if(cap&&cap.focusMode&&cap.focusMode.includes("continuous")) tr.applyConstraints({advanced:[{focusMode:"continuous"}]}).catch(()=>{}); if(cap&&cap.torch){ let on=false; btnLuz.hidden=false; btnLuz.onclick=()=>{ on=!on; tr.applyConstraints({advanced:[{torch:on}]}).catch(()=>{}); }; } }catch(e){}
    timer=setInterval(medir,500); }).catch(e=>{ cerrar(); alFallar&&alFallar(/denied|permission|NotAllowed/i.test((e&&e.name)+" "+(e&&e.message))?"No diste permiso para usar la cámara. Podés darlo en los ajustes del navegador, o usar «Elegir archivos».":"No se pudo abrir la cámara."); }); }
function dialogoCargaArchivo(opts){ opts=opts||{};
  const estado=el("div",{class:"small muted"}); const barra=el("progress",{max:1,value:0,hidden:true,style:"width:100%"}); const avisos=el("div");
  const alElegir=async e=>{ const fs=[...e.target.files]; e.target.value=""; if(!fs.length) return; await procesar(fs); };
  const inp=el("input",{type:"file",hidden:true,multiple:true,onchange:alElegir}); // sin filtro: así el celular deja elegir fotos, capturas, Excel, Word y PDF juntos
  let cancelar=null; const btnCancel=el('button',{type:'button',class:'btn ghost full',hidden:true,onclick:()=>{ if(cancelar) cancelar(); }},'✋ Cancelar y completar a mano');
  async function procesar(fs){ const listas=[], av=[], externos=[]; barra.hidden=false; btnCancel.hidden=false; let cancelado=false; const pCancel=new Promise(ok=>{ cancelar=()=>{ cancelado=true; ok('cancel'); }; }); window._ocrProg=p=>{ barra.value=p; };
    for(let i=0;i<fs.length;i++){ const f=fs[i]; estado.textContent="Archivo "+(i+1)+" de "+fs.length+": "+f.name; barra.value=0; try{ const r=await Promise.race([leerArchivoCarga(f,t=>{ if(!cancelado) estado.textContent="Archivo "+(i+1)+" de "+fs.length+": "+t; }),pCancel]); if(r==='cancel'){ matarOCR(); listas.push([{campos:{},dudas:new Set(),vacunas:[],sueltas:[],fuentes:[f.name],codigo:false,deCodigo:[],texto:''}]); av.push('Cancelaste la lectura: completá los datos a mano.'); break; } r.personas.forEach(p=>p.multi=p.multi||r.personas.length>1&&!!r.externo===false&&p.fuentes[0]===f.name&&r.personas.length>1&&/xls|csv/i.test(f.name)); listas.push(r.personas); av.push(...r.avisos); if(r.externo) externos.push({...r.externo,nombre:f.name}); }catch(err){ av.push("No pude leer "+f.name+": "+(/memory|alloc|bitmap|decode/i.test(String(err.message))?"la imagen es muy pesada o de un formato que este celular no abre. Probá con una captura de pantalla.":/cargar|internet|network|fetch/i.test(String(err.message))?"el lector de imágenes no se pudo cargar. Abrí la app una vez con internet y volvé a probar.":err.message)); } }
    barra.hidden=true; btnCancel.hidden=true; window._ocrProg=null; if(listas.flat().some(p=>p.codigo)){ for(let k=av.length-1;k>=0;k--) if(/código de barras del DNI/.test(av[k])) av.splice(k,1); } if(externos.length&&!listas.flat().length){ cerrarOverlay(); importarExterno(externos[0].tipo,externos[0].filas,externos[0].nombre); return; }
    const personas=unirPersonas(listas); if(!personas.length){ estado.textContent=""; avisos.replaceChildren(...av.map(t=>el("div",{class:"note",style:"background:var(--warn-soft);color:var(--warn)"},t)),el("p",{},"No encontré datos para cargar.")); return; }
    pantallaRevision(personas,av,fs.filter(f=>/^image\/|pdf$/i.test(f.type||"")||/\.(pdf|jpe?g|png|webp)$/i.test(f.name)),opts); }
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"},
    el("div",{class:"card"},el("h3",{},"📥 Cargar desde foto o archivo"),el("p",{},"Elegí la captura de la historia clínica, la foto del DNI (frente y dorso), el carnet, o una planilla de Excel, Word o PDF con pacientes y vacunas (columnas: apellido, nombre, DNI, nacimiento, vacuna, dosis, fecha, lote, vacunador). Podés elegir varios juntos."),
      el("div",{class:"note",style:"background:var(--accent-soft);color:var(--accent)"},el("b",{},"Fotos de vacunas (Acuario / SISA): "),"antes de sacar la foto, abrí «Vacunas» y desplegá TODAS las categorías (tocá cada una) para que se vean todas las filas. Si la foto no trae el DNI, después te dejo elegir a qué paciente sumarla. Podés sacar varias fotos de la misma persona: elegilas todas juntas, o una por una y las sumás al mismo paciente."),
      el("p",{class:"small"},el("b",{},"Todo se lee en este celular."),", no se envía ninguna foto ni dato a internet. Antes de guardar vas a ver todo lo leído para corregirlo."),
      el("button",{class:"btn big",onclick:()=>abrirCamaraGuia(f=>procesar([f]),m=>{ toast(m); })},"📷 Sacar foto con guía (recomendado)"),el("button",{class:"btn ghost big",onclick:()=>inp.click()},"📎 Elegir archivos (foto, captura, Excel, Word, PDF)"),el("p",{class:"small muted",style:"margin:6px 0 0"},"Podés elegir varios a la vez, por ejemplo la captura de la historia clínica y el Excel. La app los lee juntos y los une por DNI o nombre.")),
    el("div",{class:"card small"},el("b",{},"Qué lee bien: "),"capturas de pantalla, texto impreso, PDF con texto, Excel, CSV, Word (.docx) y el código de barras del dorso del DNI.",el("br"),el("b",{},"Qué lee mal: "),"letra a mano, fotos borrosas, torcidas, con sombras o reflejos, y carnets con sellos encima del texto. Si algo no se lee, queda en blanco para que lo completes."),
    estado,barra,btnCancel,avisos,inp);
  abrirOverlay("Cargar desde archivo",c); }
let _orgAsignar="";
function pantallaRevision(personas,avisos,archivosImg,opts){ opts=opts||{}; _orgAsignar="";
  const vistas=[]; let guardarFoto=false;
  const nombresVac=GRILLA.map(g=>g[0]);
  const cards=personas.map((P,pi)=>{ const dup=(opts.paciente&&pi===0)?S.pacientes.find(x=>x.id===opts.paciente):(P.campos.dni&&S.pacientes.find(x=>x.dni===P.campos.dni)); P.dupId=dup?dup.id:""; const campoEls={}; P.accion=dup?"sumar":"nuevo";
    const grid=el("div",{class:"form",style:"display:grid;grid-template-columns:1fr;gap:8px"},CAMPOS_PAC.map(([k,t])=>{ let inp; if(k==="sexo") inp=el("select",{},["","F","M","X"].map(x=>el("option",{value:x,selected:(P.campos.sexo||"")===x},x||"—"))); else { if(k==="nombre"&&P.campos.nombre){ const ap=arreglarPegado(P.campos.nombre); if(ap.cambio) P.campos.nombre=ap.v; if(ap.duda){ P.dudas.add("nombre"); P.notaNombre=true; } } inp=el("input",{value:k==="nac"&&P.campos.nac?fmt(P.campos.nac):(P.campos[k]||""),placeholder:k==="nac"?"dd/mm/aaaa":"",inputmode:(k==="dni"||k==="telefono")?"numeric":"text"}) };
      const falta=!(P.campos[k]); const dudoso=P.dudas.has(k); if(falta||dudoso) inp.style.outline="2px solid var(--warn)"; campoEls[k]=inp; return el("label",{class:(k==="domicilio"||k==="nac")?"full":"",style:"grid-column:1/-1;min-width:0"},t,inp,falta?el("span",{class:"small",style:"color:var(--warn)"},"no se leyó: completá ahora o después"):dudoso?el("span",{class:"small",style:"color:var(--warn)"},(P.notas&&P.notas[k])?P.notas[k]:(k==="nombre"&&P.notaNombre)?"revisá el espacio entre nombres":"revisá que esté bien leído"):null); }));
    const filas=el("div",{style:"display:flex;flex-direction:column;gap:8px"}); const vs=[];
    const nuevaFila=v=>{ const r={vac:v.vac||"",cond:v.cond||"",dosis:v.dosis||"",fecha:v.fecha||"",lote:v.lote||"",vacunador:v.vacunador||"",duda:v.duda||[],raw:v.raw||""}; vs.push(r);
      const vSel=el("select",{"aria-label":"Vacuna"},el("option",{value:""},"Elegí la vacuna…"),nombresVac.map(n=>el("option",{value:n,selected:n===r.vac},n)));
      const dSel=el("select",{"aria-label":"Dosis"}); const fillD=()=>{ const g=GRILLA.find(x=>x[0]===vSel.value); const ops=g?g[3].map(x=>x[0]):[]; if(r.dosis&&!ops.some(o=>norm(o)===norm(r.dosis))){ const k=claveDosis(r.dosis); const m=ops.find(o=>claveDosis(o)===k&&k); if(m) r.dosis=m; } dSel.replaceChildren(el("option",{value:""},"Que la app la elija"),...ops.map(o=>el("option",{value:o,selected:norm(o)===norm(r.dosis)},o))); r.dosis=dSel.value; };
      fillD(); vSel.addEventListener("change",()=>{ r.vac=vSel.value; r.dosis=""; fillD(); }); dSel.addEventListener("change",()=>{ r.dosis=dSel.value; });
      const fIn=el("input",{value:r.fecha?fmt(r.fecha):"",placeholder:"dd/mm/aaaa","aria-label":"Fecha",inputmode:"numeric",style:"flex:1.5;min-width:0",oninput:e=>{ r.fecha=fechaDesde(e.target.value)||""; }}); const lIn=el("input",{value:r.lote,placeholder:"Lote","aria-label":"Lote",style:"flex:1;min-width:0",oninput:e=>{ r.lote=e.target.value.trim().toUpperCase(); }});
      const vIn=el("input",{value:r.vacunador,placeholder:"Quién la aplicó","aria-label":"Vacunador/a",oninput:e=>{ r.vacunador=e.target.value.trim(); }}); const dudas=[...r.duda]; if(!r.vac) dudas.unshift("elegí la vacuna"); if(!r.fecha) dudas.unshift("falta la fecha");
      const fila=el("div",{class:"card",style:"padding:8px;display:flex;flex-direction:column;gap:6px"+(dudas.length?";outline:2px solid var(--warn)":"")},vSel,dSel,el("div",{style:"display:flex;gap:6px"},fIn,lIn,el("button",{type:"button",class:"btn ghost sm","aria-label":"Quitar",onclick:()=>{ vs.splice(vs.indexOf(r),1); fila.remove(); }},"✕")),vIn,
        dudas.length?el("div",{class:"small",style:"color:var(--warn)"},"Revisá: "+dudas.join(", ")+"."):null,r.raw?el("div",{class:"small muted"},"Leído: «"+r.raw.slice(0,90)+"»"):null); filas.append(fila); };
    P.vacunas.forEach(nuevaFila);
    const sinIdent=!P.campos.dni&&!P.campos.apellido&&!P.campos.nombre; const OTRO=["otro","Sumar a un paciente que ya está en la app (elegirlo)"];
    const sel=el("select",{"aria-label":"Qué hacer con esta persona"},(dup?[["sumar","Ya está en la app ("+nombreCompleto(dup)+"): sumarle estas vacunas y completar sus datos vacíos"],["nuevo","Crear una persona nueva igual"],OTRO,["no","No cargar"]]:(sinIdent?[OTRO,["nuevo","Crear paciente nuevo"],["no","No cargar"]]:[["nuevo","Crear paciente nuevo"],OTRO,["no","No cargar"]])).map(([v,t])=>el("option",{value:v},t)));
    const pickBox=el("div",{class:"note",hidden:true,style:"flex-direction:column;gap:8px"}); const pk=(v)=>{ pickBox.hidden=!v; pickBox.style.display=v?"flex":"none"; }; pk(false); const elegido=el("div",{class:"small",style:"font-weight:700"});
    function pintarPick(){ const q=el("input",{placeholder:"DNI o apellido del paciente",autocomplete:"off","aria-label":"Buscar paciente"}); const res=el("div",{style:"display:flex;flex-direction:column;gap:6px"});
      const elegir=x=>{ P.dupId=x.id; P.accion="sumar"; elegido.textContent="✔ Se suma a: "+nombreCompleto(x)+(x.dni?" · DNI "+x.dni:""); res.replaceChildren(); q.value=""; };
      const buscar=()=>{ const t=q.value.trim(); res.replaceChildren(); if(t.length<2) return; const d=t.replace(/\D/g,""); const n=norm(t); const L=S.pacientes.filter(x=>(d.length>=3&&String(x.dni||"").startsWith(d))||(n.length>=2&&norm((x.apellido||"")+" "+(x.nombre||"")).includes(n))).slice(0,8); if(!L.length){ res.append(el("div",{class:"small muted"},"No encontré a nadie. Probá con otro dato.")); return; } L.forEach(x=>res.append(el("button",{type:"button",class:"btn ghost sm",style:"justify-content:flex-start;text-align:left",onclick:()=>elegir(x)},nombreCompleto(x)+(x.dni?" · "+x.dni:"")+" · "+edadTexto(edadMeses(x.nac))))); };
      q.addEventListener("input",buscar); const ult=window._ultimoCargaId&&S.pacientes.find(x=>x.id===window._ultimoCargaId);
      pickBox.replaceChildren(el("div",{class:"small"},"Elegí a quién pertenecen estas vacunas (por ejemplo, cuando la foto no trae el DNI)."),ult?el("button",{type:"button",class:"btn sm",onclick:()=>elegir(ult)},"Seguir con el último paciente cargado: "+nombreCompleto(ult)):null,q,res,elegido); }
    pintarPick();
    sel.addEventListener("change",()=>{ pk(sel.value==="otro"); if(sel.value==="otro"){ P.accion=P.dupId&&elegido.textContent?"sumar":"otro"; } else { P.accion=sel.value; if(sel.value==="nuevo"&&!dup) P.dupId=""; } });
    if(sinIdent){ P.accion="otro"; pk(true); }
    vistas.push({P,campoEls,vs});
    return el("div",{class:"card",style:"display:flex;flex-direction:column;gap:10px"},el("h3",{style:"overflow-wrap:anywhere"},"Persona "+(pi+1)+(P.fuentes.length?" · "+P.fuentes.map(f=>f.length>26?f.slice(0,12)+"…"+f.slice(-10):f).join(", "):"")),dup?el("div",{class:"note",style:"background:var(--warn-soft);color:var(--warn)"},(opts.paciente?"Se suma a: ":"Ese DNI ya está cargado: ")+nombreCompleto(dup)+"."):null,P.avisoUnir?el("div",{class:"note",style:"background:var(--warn-soft);color:var(--warn)"},P.avisoUnir):null,
      el("label",{},"Qué hacer",sel),pickBox,grid,el("b",{},"Vacunas leídas ("+P.vacunas.length+")"),filas,el("button",{type:"button",class:"btn ghost sm",onclick:()=>nuevaFila({})},"➕ Agregar otra vacuna"),
      P.texto?el("details",{class:"small"},el("summary",{},"Ver el texto que leí"),el("pre",{style:"white-space:pre-wrap;font-size:.75rem;max-height:200px;overflow:auto"},P.texto)):null,
      (P.sueltas&&P.sueltas.length)?el("details",{class:"small"},el("summary",{},"Líneas con vacuna pero sin fecha ("+P.sueltas.length+")"),P.sueltas.slice(0,15).map(t=>el("div",{class:"muted"},t))):null); });
  const fotoCk=archivosImg.length?el("label",{class:"check"},el("input",{type:"checkbox",onchange:e=>{ guardarFoto=e.target.checked; }}),"Guardar también la foto o archivo en la ficha (queda solo en este celular)"):null;
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"},
    el("button",{class:"btn",onclick:()=>confirmarCarga(vistas,guardarFoto?archivosImg:[],opts)},"✓ Confirmar todo y guardar"),
    (opts.padrones&&opts.padrones.length)?el("div",{class:"note"},"A todas las personas que confirmes se les agrega: "+opts.padrones.map(padronNombre).join(", ")+"."):null,
    opts.escuela?el("div",{class:"note"},"Se cargan como alumnos de «"+opts.escuela+"»"+(opts.curso?" · "+opts.curso:"")+"."):null,
    (!opts.escuela&&(S.organismos||[]).length)?el("label",{class:"small"},"Asignar estas personas a un organismo (opcional)",el("select",{id:"rev-org",onchange:e=>{ _orgAsignar=e.target.value; }},el("option",{value:""},"— no asignar —"),...(S.organismos||[]).filter(o=>!o.deleted).map(o=>el("option",{value:o.id},o.nombre+" ("+((ORG_CATS.find(c=>c[0]===o.cat)||[])[1]||"")+")")))):null,
    el("div",{class:"note",style:"background:var(--accent-soft);color:var(--accent)"},"Revisá lo que leí. Lo marcado en amarillo es dudoso o falta. Podés guardar igual: el paciente queda en «Completar después»."),
    ...avisos.map(t=>el("div",{class:"note",style:"background:var(--warn-soft);color:var(--warn)"},t)),...cards,fotoCk,
    el("div",{class:"toolbar"},el("button",{class:"btn",onclick:()=>confirmarCarga(vistas,guardarFoto?archivosImg:[],opts)},"✓ Confirmar y guardar"),el("button",{class:"btn ghost",onclick:cerrarOverlay},"Cancelar")));
  abrirOverlay("Revisar lo leído",c); }
async function confirmarCarga(vistas,fotos,opts){ opts=opts||{};
  let nuevos=0,act=0,vac=0; const sinRegla=[]; const guardados=[];
  for(const {P,campoEls,vs} of vistas){ if(P.accion==="no") continue; const f={}; CAMPOS_PAC.forEach(([k])=>{ f[k]=(campoEls[k].value||"").trim(); }); f.nac=fechaDesde(f.nac)||""; f.apellido=f.apellido.toUpperCase(); f.dni=f.dni.replace(/\D/g,"");
    if(P.accion==="otro"){ sinRegla.push("Una persona no se cargó: no elegiste a qué paciente sumarla."); continue; }
    if(!f.dni&&!f.apellido&&!f.nombre&&!(P.accion==="sumar"&&P.dupId)){ sinRegla.push("Una persona sin nombre ni DNI no se cargó."); continue; }
    let p=P.accion==="sumar"?(S.pacientes.find(x=>x.id===P.dupId)||(f.dni?S.pacientes.find(x=>x.dni===f.dni):null)):null;
    if(!p){ p={id:uid(),aplicadas:{},historial:[],embarazada:false,grupos:[],riesgos:[],tipoPac:"area",docente:false,tipodoc:"DNI",cargaRapida:iso(hoy)}; Almacen.alta("pacientes",p); nuevos++; if(opts.escuela){ p.escuela=opts.escuela; p.curso=opts.curso||""; p.tipoPac="alumno"; } } else { act++; if(opts.escuela&&!p.escuela){ p.escuela=opts.escuela; p.curso=opts.curso||""; if(!p.tipoPac||p.tipoPac==="area") p.tipoPac="alumno"; } }
    ["apellido","nombre","dni","nac","sexo","domicilio","telefono"].forEach(k=>{ if(f[k]&&!p[k]) p[k]=f[k]; });
    if(opts.padrones&&opts.padrones.length){ p.padrones=[...new Set([...(p.padrones||[]),...opts.padrones])]; }
    if(_orgAsignar&&!opts.escuela){ const og=(S.organismos||[]).find(o=>o.id===_orgAsignar); if(og){ p.orgId=og.id; if(og.cat==="escuela"&&!p.escuela) p.escuela=og.nombre; } }
    vs.forEach(r=>{ if(!r.vac||!r.fecha){ sinRegla.push((r.vac||"vacuna sin nombre")+" sin "+(r.vac?"fecha":"elegir")+" (no se cargó)"); return; } const em=p.nac?edadMeses(p.nac,parseISO(r.fecha)):null; const rule=reglaExterna(p,r.vac,"",r.dosis,r.cond||"",em,r.fecha); if(!rule){ sinRegla.push(r.vac+" "+fmt(r.fecha)+": no encontré la dosis"); return; }
      p.historial=p.historial||[]; if(p.historial.some(h=>h.fecha===r.fecha&&(h.dosis===rule.id||mismaVacuna(h.dosis,rule.id)))) return;
      p.historial.push({rid:uid(),dosis:rule.id,fecha:r.fecha,lote:r.lote||"",vacunador:r.vacunador||"",lugar:"",establecimiento:S.ajustes.establecimiento||estDefault(),condicion:condSugerida(p,rule),oportuna:true,obs:"Cargado desde foto/archivo; revisar",esavi:false}); recalcular(p,rule.id); vac++; });
    guardados.push(p); window._ultimoCargaId=p.id; }
  if(fotos.length&&guardados.length&&typeof guardarAdjunto==="function"){ for(const f of fotos){ try{ await guardarAdjunto(f,"","","Cargado desde foto/archivo",{pacienteId:guardados[0].id}); }catch(e){} } }
  save(); const falt=guardados.filter(p=>p.cargaRapida).map(p=>({p,f:faltantesPaciente(p)})).filter(x=>x.f.length);
  const c=el("div",{class:"card",style:"gap:10px"},el("h3",{},"✓ Listo"),el("p",{},nuevos+" paciente(s) nuevo(s), "+act+" actualizado(s), "+vac+" vacuna(s) cargada(s)."),
    sinRegla.length?el("div",{class:"note",style:"background:var(--warn-soft);color:var(--warn)"},sinRegla.map(t=>el("div",{},t))):null,
    falt.length?el("div",{class:"note",style:"background:var(--accent-soft);color:var(--accent)"},el("b",{},"Quedan en «Completar después»: "),falt.map(x=>el("div",{},nombreCompleto(x.p)+" · falta: "+x.f.join(", ")))):null,
    el("p",{class:"small muted"},"Acordate de cargar también lo aplicado en el sistema oficial."),
    el("div",{class:"toolbar"},guardados[0]?el("button",{class:"btn",onclick:()=>{ if(opts.alTerminar){ opts.alTerminar(guardados[0]); return; } cerrarOverlay(); abrirPaciente(guardados[0].id); }},opts.alTerminar?"Seguir con este paciente":"Abrir la ficha"):null,el("button",{class:"btn ghost",onclick:()=>{ cerrarOverlay(); render(); }},"Cerrar")));
  abrirOverlay("Carga lista",c); }
function panelCompletar(){ const l=S.pacientes.filter(p=>p.cargaRapida&&faltantesPaciente(p).length); if(!l.length) return null;
  return el("div",{class:"card"},el("h3",{style:"margin:0 0 6px"},"📝 Completar después ("+l.length+")"),el("div",{class:"list"},l.slice(0,8).map(p=>el("button",{class:"row",onclick:()=>editarPaciente(p.id)},el("div",{class:"main"},el("div",{class:"name"},nombreCompleto(p).trim()||("DNI "+p.dni)),el("div",{class:"small muted"},"Falta: "+faltantesPaciente(p).join(", ")))))),l.length>8?el("p",{class:"small muted"},"y "+(l.length-8)+" más en Pacientes."):null); }

/* ===================== GUÍA DE VACUNAS (resumen del Manual de Vacunación Salta 2025) ===================== */
// g: nombre de la fila en la grilla (GRILLA[0]) para abrir la guía desde "Vacunar".
/* GUIA, GUIA_GENERAL, NORMAS, FUENTES y buscarBase() están en src/baseNormativas.js (se incrusta al compilar). */
function normasDe(n){ const out=[]; NORMAS.forEach(x=>{ const re=new RegExp(x.k); const m=n.match(new RegExp(x.k,"g")); if(re.test(n)) out.push([m?m.length:1,x]); }); out.sort((a,b)=>b[0]-a[0]||b[1].f.localeCompare(a[1].f)); return out.map(x=>x[1]); }
function fichaNorma(x,corta){ return el("div",{class:"card",style:"padding:10px;display:flex;flex-direction:column;gap:4px"},
  el("b",{},"📄 "+x.t),el("div",{class:"small muted"},x.fte+" · "+(x.f?fmt(x.f):"sin fecha")),
  el("ul",{class:"small",style:"margin:4px 0"},(corta?x.p.slice(0,4):x.p).map(s=>el("li",{},s))),
  x.ojo&&!corta?el("div",{class:"note",style:"background:var(--warn-soft);color:var(--warn)"},"⚠ Cambió: "+x.ojo.join(" ")):null,
  corta&&(x.p.length>4||x.ojo)?el("button",{class:"btn ghost sm",type:"button",onclick:()=>abrirNorma(x.id)},"Ver completa"):null); }
function abrirNorma(id){ const x=NORMAS.find(y=>y.id===id); if(x) abrirOverlay(x.t,el("div",{style:"display:flex;flex-direction:column;gap:10px"},fichaNorma(x,false),el("p",{class:"small muted"},"Resumen de la circular. Ante la duda, leé el original en la carpeta de normativas del proyecto."))); }
function abrirNormas(){ const L=[...NORMAS].sort((a,b)=>b.f.localeCompare(a.f));
  abrirOverlay("Normativas y circulares",el("div",{style:"display:flex;flex-direction:column;gap:10px"},btnDocs("normativas"),
    el("p",{class:"small muted"},"Lo que aprendió el bot de las circulares cargadas. Lo más nuevo arriba. Manda el Manual 2025, salvo donde una circular más nueva lo cambia (eso está marcado con ⚠)."),
    el("div",{class:"list"},L.map(x=>el("button",{class:"row",type:"button",style:"min-height:56px",onclick:()=>abrirNorma(x.id)},el("div",{class:"main"},el("div",{class:"name"},x.t),el("div",{class:"small muted"},(x.f?fmt(x.f):"sin fecha")+" · "+x.fte+(x.ojo?" · ⚠ cambió":"")))))),
    el("p",{class:"small muted"},NORMAS_VIEJAS))); }
function respuestaNormas(lista){ const top=lista.slice(0,2); return [el("p",{},el("b",{},"Según las circulares:")),...top.map(x=>fichaNorma(x,true)),lista.length>2?el("p",{class:"small muted"},"También habla de esto: "+lista.slice(2,5).map(x=>x.t).join(" · ")):null,el("button",{class:"btn ghost sm",type:"button",onclick:abrirNormas},"📚 Ver todas las normativas")].filter(Boolean); }
// Para la IA (Gemini): solo reglas generales, sin ningún dato de personas.
function resumenNormas(){ return NORMAS.filter(x=>x.f>="2024-01-01").map(x=>"- "+x.t+" ("+x.fte+", "+x.f+"): "+x.p.slice(0,3).join(" ")+(x.ojo?" CAMBIO: "+x.ojo[0]:"")).join("\n").slice(0,6000); }
const NORMA_FORZAR=/sospecha|manchas|circular|normativa|radiograma|novedad|que cambio|cambio en 2026|lineamiento|alerta|brote|puesta al dia|semana de las americas|inundaci|rabia|mordedura|meningitis|jeringa|menquadfi|mecoyita|nomivac|\bsisa\b|registr|recien nacido|descarte|bexsero|dosis cero|viaj|2026|implante|coclear|vcn13|vpn23|vcn20|huesped|tabla|trasplante|inmunocomprom|contacto|jardin|guarderia|gammaglobulina|qdenga|f4|formulario 4|pedido|insumo/;
function novedadDe(g){ const x=NORMAS.find(y=>y.vac===g&&y.nov); return x?el("div",{class:"note",style:"margin-top:6px"},"🆕 "+x.nov+" ",el("button",{class:"btn ghost sm",type:"button",onclick:()=>abrirNorma(x.id)},"Ver circular")):null; }
function guiaDe(nombreGrilla){ return GUIA.find(x=>x.g===nombreGrilla)||null; }
function fichaGuia(x){
  const L=(t,arr)=>arr&&arr.length?el("div",{class:"gu-sec"},el("b",{},t),el("ul",{},arr.map(s=>el("li",{},s)))):null;
  const F=(t,v)=>v?el("div",{class:"gu-f"},el("span",{},t),el("b",{},v)):null;
  return el("div",{class:"card gu-card"},el("h3",{},x.n),el("p",{class:"small muted",style:"margin:0 0 8px"},x.prev+" · "+x.tipo),
    el("div",{class:"gu-fs"},F("Vía",x.via),F("Sitio",x.sitio),F("Dosis",x.dosis),F("Aguja",x.aguja)),
    L("Esquema",x.esq), x.inter?L("Intervalos",[x.inter]):null, L("Contraindicaciones",x.contra), L("Precauciones",x.prec),
    x.efectos?L("Efectos esperables",[x.efectos]):null, x.notas?L("Importante",[x.notas]):null, x.cons?L("Conservación",[x.cons]):null);
}
function abrirGuia(nombre){
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  const q=el("input",{type:"search",placeholder:"Buscar: varicela, intervalo, frasco, ESAVI…",style:"min-height:46px"});
  const lista=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  const pintar=()=>{ const t=norm(q.value||""); const m=s=>!t||norm(JSON.stringify(s)).includes(t);
    const gen=GUIA_GENERAL.filter(m).map(([ti,arr])=>el("details",{class:"card",open:!!t},el("summary",{},el("b",{},ti)),el("ul",{},arr.map(s=>el("li",{},s)))));
    const vs=GUIA.filter(m).map(x=>el("details",{class:"gu-item",open:!!t||GUIA.filter(m).length===1},el("summary",{},el("b",{},x.n),el("span",{class:"small muted"}," · "+x.via.split(" (")[0])),fichaGuia(x)));
    lista.replaceChildren(...gen,el("div",{class:"group-h"},"Vacunas"),...vs, (!gen.length&&!vs.length)?el("p",{class:"muted"},"No encontré nada con eso."):null); };
  q.addEventListener("input",pintar);
  c.append(el("p",{class:"small muted",style:"margin:0"},"Resumen del Manual de Vacunación de Salta 2025, que manda siempre. Después van los calendarios y carnets unificados 2026 (donde actualizan o completan) y recién al final los manuales 2013, 2011 y 2008, solo si lo anterior no dice nada. Ante una duda, manda el manual y la normativa vigente."),q,lista);
  if(nombre){ const x=guiaDe(nombre); if(x){ q.value=x.n.split(" (")[0]; } }
  pintar(); abrirOverlay("Guía de vacunas",c);
}

/* ===================== ASISTENTE DE CONSULTAS (sin internet: usa la Guía y las reglas del calendario) ===================== */
const VIVAS_INY=["Triple Viral","Varicela","Fiebre Amarilla","Tetravalente contra el Dengue","Doble Viral"];
const PREG_FREC=["¿Cuántos hipertensos hay y cuántos se controlaron?","¿Cuántos casos hay sin notificar?","Casos de dengue esta semana","Cruce: ¿a quién visitar y hay stock?","Próximas dosis de esta semana","Visitas programadas o para volver","Esquemas incompletos","Novedades 2026 de las circulares","¿Cuándo va la 2ª dosis de triple viral?","Puesta al día 2026","¿Cuánto stock hay de vacunas?","¿Qué lotes vencen pronto?","Resumen de hoy","¿Qué campañas hay?","¿Qué vacunas le tocan a un nene de 5 años?","¿Qué vacunas le tocan a los 11 años?","¿Qué vacunas recibe una embarazada?","Se atrasó la 2ª dosis, ¿qué hago?","Intervalo entre triple viral y varicela","Contraindicaciones de la varicela","¿Cómo notifico un ESAVI?","Cadena de frío: ¿qué hago si se cortó la luz?","¿Cuánto dura un frasco abierto?","¿Qué le falta a un paciente? (escribí su DNI o apellido)"];
function vacunasEnTexto(t){ const n=" "+norm(t)+" "; const out=[];
  GRILLA.forEach(g=>{ const keys=[g[0],g[1],g[2],...(g[4]||[])].map(x=>norm(x)).filter(k=>k.length>=3); if(keys.some(k=>n.includes(" "+k)||n.includes(k+" "))) out.push(g[0]); });
  const extra=[["sarampion","Triple Viral"],["srp","Triple Viral"],["polio","IPV SALK"],["neumo","Neumococo Conjugada VCN 20"],["mening","Meningocócica Tetravalente Conjugada"],["gripe","Antigripal"],["hepatitis b","Hepatitis B"],["hepatitis a","Hepatitis A"],["papiloma","VPH Nonavalente"],["dtpa","Triple Bacteriana Acelular"],["triple bacteriana acelular","Triple Bacteriana Acelular"],["dtp","Triple Bacteriana Celular"],["doble adulto","Doble Bacteriana"],["dt ","Doble Bacteriana"],["tetanos","Doble Bacteriana"],["pentavalente","Quintuple"],["quintuple","Quintuple"],["rabia","Antirrábica"],["sincicial","Virus Sincicial Respiratorio"],["vsr","Virus Sincicial Respiratorio"],["amarilla","Fiebre Amarilla"],["dengue","Tetravalente contra el Dengue"]];
  extra.forEach(([k,g])=>{ if(n.includes(k)&&!out.includes(g)) out.push(g); });
  return out.filter((x,i)=>out.indexOf(x)===i); }
function edadEnTexto(t){ const n=norm(t);
  if(/recien nacid|\brn\b|al nacer/.test(n)) return 0;
  let m=/(\d+(?:[.,]\d+)?)\s*(mes|meses|m\b)/.exec(n); if(m) return Math.round(parseFloat(m[1].replace(",",".")));
  m=/(\d+)\s*(ano|anos|anio|anios|a\b)/.exec(n); if(m) return +m[1]*12;
  m=/(?:de|tiene|con)\s+(\d{1,2})\b(?!\s*(sem|dia))/.exec(n); if(m&&+m[1]<100) return +m[1]*12;
  return null; }
const cita=t=>el("div",{class:"small muted",style:"margin-top:6px"},"📖 "+t);
function respuestaEdad(A,t){
  const out=[]; const etq=A===0?"recién nacido":A<24?A+" meses":Math.floor(A/12)+" años";
  const y=Math.floor(A/12); const nac=new Date(hoy); nac.setMonth(nac.getMonth()-A); const fake={id:"_",nac:iso(nac),aplicadas:{},historial:[],grupos:[],riesgos:[]};
  const exactas=CAL.map(r=>reglaPara(fake,r)).filter(r=>!r.cond&&!r.zona&&!r.especial&&(r.cohorte? y===r.cohorte : (r.edad===A||(r.tipo==="anual"&&A>=r.edad&&(r.max==null||A<=r.max)))));
  out.push(el("p",{},el("b",{},"A los "+etq+" (calendario regular):")));
  out.push(exactas.length?el("ul",{},exactas.map(r=>el("li",{},nombreSisa(r,fake)+" · "+dosisSisa(r)+(r.cohorte?" (por cohorte: el año en que cumple "+r.cohorte+")":"")))):el("p",{class:"small"},"No hay una dosis del calendario justo a esa edad."));
  const r=resumen(fake);
  const prev=[...r.atrasada,...r.pendiente].filter(x=>!exactas.some(e=>e.id===x.id));
  if(prev.length) out.push(el("p",{class:"small"},el("b",{},"Si no tiene vacunas anteriores, también le faltaría: "),prev.map(x=>nombreSisa(x,fake)+" "+dosisSisa(x)).join(", ")+". Revisá el carnet: el esquema no se reinicia, se completa."));
  if(A>=780) out.push(el("p",{class:"small"},"65 años o más: antigripal anual, neumococo VCN20 (1 dosis), dT cada 10 años, hepatitis B si no tiene esquema."));
  out.push(cita("Calendario Nacional y Manual de Vacunación Salta 2025 (esquemas por vacuna)."));
  return out; }
function respuestaPaciente(p){ const r=resumen(p); const ed=edadCampania(p);
  const li=(arr,cls)=>arr.map(x=>el("li",{},el("span",{class:"chip "+cls},nombreSisa(x,p)+" · "+dosisSisa(x))));
  return [el("p",{},el("b",{},nombreCompleto(p))," · "+(docTxt(p)?docTxt(p)+" · ":"")+(p.nac?edadTexto(edadMeses(p.nac)):"sin fecha de nacimiento")),
    !p.nac?el("p",{class:"small"},"Cargale la fecha de nacimiento para calcular lo que le falta."):null,
    r.atrasada.length?el("div",{},el("b",{},"Atrasadas:"),el("ul",{},li(r.atrasada,"bad"))):null,
    r.pendiente.length?el("div",{},el("b",{},"Le tocan ahora:"),el("ul",{},li(r.pendiente,"warn"))):null,
    r.proxima.length?el("div",{},el("b",{},"Próximas:"),el("ul",{},li(r.proxima.slice(0,5),""))):null,
    (!r.atrasada.length&&!r.pendiente.length&&p.nac)?el("p",{class:"ok-txt"},"Está al día según lo cargado en la app."):null,
    ed?el("p",{class:"small"},"Campaña escolar "+anioCampania()+": "+(faltanCampania(p,ed).length?"le faltan "+faltanCampania(p,ed).map(x=>x.vac.split(" (")[0]).join(", "):"completa")+"."):null,
    el("div",{class:"toolbar"},el("button",{class:"btn sm",type:"button",onclick:()=>abrirPaciente(p.id)},"Abrir ficha"),(r.atrasada.length||r.pendiente.length)?el("button",{class:"btn ghost sm",type:"button",onclick:()=>vacunarVarias(p)},"💉 Vacunar"):null),
    cita("Calculado con las reglas del calendario de la app y lo registrado en su ficha.")]; }
/* ===== Gerónimo: CRUCE LOCAL de pacientes, vacunas aplicadas, visitas y stock =====
   Todo esto corre en el celular. Nombres, DNI, domicilios y visitas NUNCA salen a internet ni a la IA. */
const normDir=t=>norm(t||"").replace(/\b(calle|pasaje|pje|barrio|b|av|avenida|n|nro|numero|casa|mz|manzana|lote)\b/g," ").replace(/\s+/g," ").trim();
function visitasDePaciente(p){ const ap=norm(p.apellido||""), no=norm((p.nombre||"").split(" ")[0]||""), dir=normDir(p.domicilio);
  return (S.visitas||[]).filter(v=>!v.ejemplo&&((v.paciente&&v.paciente===p.id)||(ap&&ap.length>=3&&norm(v.personas||"").includes(ap)&&(!no||norm(v.personas||"").includes(no)))||(dir&&dir.length>=6&&normDir(v.direccion)===dir))).sort((a,b)=>(a.fecha||"").localeCompare(b.fecha||"")); }
function ultimaAtencion(p){ return (p.historial||[]).map(h=>h.fecha).filter(Boolean).sort().pop()||null; }
// ¿Necesita visita domiciliaria? Devuelve el motivo o null.
function necesitaVisita(p,r){ r=r||resumen(p); if(!r.atrasada.length&&!r.pendiente.length) return null;
  const vs=visitasDePaciente(p); const ult=vs[vs.length-1];
  const prog=vs.find(v=>v.fecha>iso(hoy)); if(prog) return {k:"programada",t:"visita programada el "+fmt(prog.fecha),v:prog};
  if(ult&&["volver","nadie"].includes(ult.resultado)) return {k:"volver",t:(ult.resultado==="volver"?"quedó para volver":"no había nadie")+" ("+fmt(ult.fecha)+")",v:ult};
  if(ult&&["rechazo","mudo","nodir"].includes(ult.resultado)) return null; // rechazó, se mudó o no se encontró: no insistir desde acá
  if(r.atrasada.length&&p.domicilio){ const ua=ultimaAtencion(p); const dias=ua?Math.round((hoy-parseISO(ua))/86400000):null; if(dias==null||dias>60) return {k:"sinvenir",t:ua?"no vino hace "+dias+" días":"sin aplicaciones registradas"}; }
  return null; }
function stockDeVac(vac,sp){ sp=sp||stockPorVacuna(); const x=sp[vac]; return x?x.t:0; }
function cruceCompleto(){ const sp=stockPorVacuna(); const hayLotes=(S.lotes||[]).length>0;
  const base=S.pacientes.filter(p=>!p.ejemplo&&!p.docente&&p.nac); const filas=[];
  base.forEach(p=>{ const r=resumen(p); if(!r.atrasada.length&&!r.pendiente.length) return; const nv=necesitaVisita(p,r);
    const dosis=[...r.atrasada.map(x=>[x,"atrasada"]),...r.pendiente.map(x=>[x,"le toca"])].map(([x,e])=>({r:x,e,stock:stockDeVac(x.vac,sp)}));
    filas.push({p,r,nv,dosis,conStock:dosis.filter(d=>d.stock>0),sinStock:dosis.filter(d=>d.stock<=0)}); });
  return {filas,hayLotes,sp}; }
function proximasDosis(dias){ const lim=addDias(hoy,dias); const out=[];
  S.pacientes.filter(p=>!p.ejemplo&&!p.docente&&p.nac).forEach(p=>CAL.forEach(r=>{ const s=estadoDosis(p,r); if((s.e==="proxima"||s.e==="futura")&&s.due&&parseISO(s.due)<=lim) out.push({p,r,due:s.due}); }));
  return out.sort((a,b)=>a.due.localeCompare(b.due)); }
function diasEnTexto(n){ if(/hoy\b/.test(n)) return 0; if(/manana/.test(n)) return 1; if(/semana/.test(n)) return 7; if(/quincena|15 dias/.test(n)) return 15; if(/mes/.test(n)) return 30; const m=/(\d{1,3})\s*dias?/.exec(n); return m?Math.min(+m[1],365):30; }
function cruceHark(q,n){
  const cita=t=>el("p",{class:"small muted"},t); const btn=(t,f)=>el("button",{class:"btn ghost sm",type:"button",onclick:f},t);
  const privado=cita("🔒 Cruce hecho en este celular. Nombres, DNI y domicilios no salen a internet ni a la IA.");
  const filaP=(p,extra)=>el("li",{},el("b",{},nombreCompleto(p)),p.domicilio?" · "+p.domicilio+(p.barrio?" ("+p.barrio+")":""):"",extra?el("div",{class:"small"},extra):null,
    el("div",{class:"toolbar",style:"margin-top:4px"},btn("Ficha",()=>abrirPaciente(p.id)),btn("📍 Visita",()=>nuevaVisita(null,p))));
  // 1) Cruce completo: dosis pendiente + necesita visita + stock
  if(/\bcruce|cruz(a|ar|ame)\b|necesitan? visita|a quien(es)? (hay que )?visitar|para visitar|visita domiciliaria|visitas? con stock|hay stock para (los|las) (pendientes|atrasad)|alcanza el stock/.test(n)){
    const {filas,hayLotes}=cruceCompleto(); const conV=filas.filter(f=>f.nv);
    const listos=conV.filter(f=>f.conStock.length), faltan=conV.filter(f=>!f.conStock.length);
    const det=f=>[f.nv.t,f.conStock.length?"✅ hay stock: "+[...new Set(f.conStock.map(d=>d.r.vac.split(" (")[0]))].join(", "):"",f.sinStock.length?"⚠ sin stock: "+[...new Set(f.sinStock.map(d=>d.r.vac.split(" (")[0]))].join(", "):""].filter(Boolean).join(" · ");
    const out=[el("p",{},el("b",{},"Cruce: dosis pendientes + visita domiciliaria + stock")),
      el("ul",{},el("li",{},filas.length+" pacientes con dosis atrasadas o que les tocan ahora"),el("li",{},conV.length+" de ellos necesitan visita (quedó para volver, no había nadie, visita programada o atrasados que no vienen hace más de 60 días)"),el("li",{},listos.length+" con stock disponible de al menos una de sus vacunas · "+faltan.length+" sin stock")),
      !hayLotes?el("div",{class:"note"},"No hay lotes cargados en Stock: no puedo saber si alcanza. Cargá el remito en Stock."):null];
    if(listos.length) out.push(el("b",{},"Para salir a visitar (hay vacuna):"),el("ul",{},listos.slice(0,15).map(f=>filaP(f.p,det(f)))));
    if(faltan.length) out.push(el("b",{},"Necesitan visita pero falta la vacuna:"),el("ul",{},faltan.slice(0,8).map(f=>filaP(f.p,det(f)))));
    if(conV.length) out.push(btn("Descargar el cruce en Excel",()=>exportarFilas(conV.map(f=>({Apellido:f.p.apellido,Nombre:f.p.nombre,DNI:f.p.dni,Domicilio:f.p.domicilio,Barrio:f.p.barrio,Teléfono:f.p.telefono,"Motivo visita":f.nv.t,"Dosis pendientes":f.dosis.map(d=>d.r.vac+" "+d.r.dosis+" ("+d.e+")").join("; "),"Con stock":f.conStock.map(d=>d.r.vac).join("; "),"Sin stock":f.sinStock.map(d=>d.r.vac).join("; ")})),"cruce_visitas_stock_"+iso(hoy))));
    if(!conV.length) out.push(el("p",{},"Nadie necesita visita según lo cargado."));
    out.push(privado,cita("Dosis según el calendario de la app (Manual 2025 y circulares 2026). Stock = lotes cargados menos aplicaciones registradas.")); return out; }
  // 2) Próximas dosis por fecha
  if(/proxim\w* dosis|dosis (proxim|que vienen|que tocan)|les? toca\w* (esta|la proxima|este|en)|vacunas? de (esta|la proxima) semana|turnos? de vacuna/.test(n)){
    const d=diasEnTexto(n); const L=proximasDosis(d); const porP=new Map(); L.forEach(x=>{ (porP.get(x.p)||porP.set(x.p,[]).get(x.p)).push(x); });
    const out=[el("p",{},el("b",{},"Próximas dosis en los próximos "+d+" días: "),L.length+" dosis de "+porP.size+" pacientes.")];
    if(porP.size) out.push(el("ul",{},[...porP].slice(0,20).map(([p,xs])=>filaP(p,xs.map(x=>fmt(x.due)+": "+x.r.vac.split(" (")[0]+" "+x.r.dosis.split(" (")[0]+" (stock "+stockDeVac(x.r.vac)+")").join(" · ")))),
      btn("Descargar en Excel",()=>exportarFilas(L.map(x=>({Fecha:fmt(x.due),Apellido:x.p.apellido,Nombre:x.p.nombre,DNI:x.p.dni,Teléfono:x.p.telefono,Domicilio:x.p.domicilio,Vacuna:x.r.vac,Dosis:x.r.dosis,"Stock hoy":stockDeVac(x.r.vac)})),"proximas_dosis_"+iso(hoy))));
    out.push(privado,cita("Fechas calculadas con edad mínima e intervalos del calendario de la app.")); return out; }
  // 3) Visitas pendientes o programadas
  if(/visitas? (programad|pendient|agendad|para volver|a hacer)|domicilios? pendientes|que visitas (tengo|hay)/.test(n)){
    const V=(S.visitas||[]).filter(v=>!v.ejemplo); const prog=V.filter(v=>v.fecha>iso(hoy)).sort((a,b)=>a.fecha.localeCompare(b.fecha)); const vol=V.filter(v=>["volver","nadie"].includes(v.resultado)&&v.fecha<=iso(hoy));
    const li=v=>el("li",{},fmt(v.fecha)+(v.hora?" "+v.hora:"")+" · "+(v.direccion||"sin dirección")+(v.personas?" · "+v.personas:"")+" · "+((RESULTADOS.find(r=>r[0]===v.resultado)||[])[1]||""));
    return [el("p",{},el("b",{},"Visitas: "),prog.length+" programadas · "+vol.length+" para volver o sin nadie en casa."),prog.length?el("div",{},el("b",{},"Programadas:"),el("ul",{},prog.slice(0,12).map(li))):null,vol.length?el("div",{},el("b",{},"Para volver:"),el("ul",{},vol.slice(-12).reverse().map(li))):null,
      btn("Abrir Visitas",()=>{ cerrarOverlay(); setTab("visitas"); }),privado].filter(Boolean); }
  // 4) Esquemas incompletos
  if(/esquemas? incomplet|incompletos|quienes? (estan|tienen) (atrasad|incomplet)|lista de atrasados/.test(n)){
    const vs=vacunasEnTexto(q); const vac=vs.length?vs[0]:null; const base=S.pacientes.filter(p=>!p.ejemplo&&!p.docente&&p.nac).map(p=>({p,r:resumen(p)})).filter(x=>x.r.atrasada.length&&(!vac||x.r.atrasada.some(d=>nombreSisa(d,x.p)===vac||norm(d.vac).includes(norm(vac).split(" ")[0]))));
    const cuenta={}; base.forEach(x=>[...new Set(x.r.atrasada.map(d=>d.vac.split(" (")[0]))].forEach(k=>{ cuenta[k]=(cuenta[k]||0)+1; }));
    return [el("p",{},el("b",{},"Esquemas incompletos"+(vac?" ("+vac+")":"")+": "),base.length+" pacientes con al menos una dosis atrasada."),
      el("p",{class:"small"},Object.entries(cuenta).sort((a,b)=>b[1]-a[1]).map(([k,c])=>k+": "+c).join(" · ")),
      el("ul",{},base.sort((a,b)=>b.r.atrasada.length-a.r.atrasada.length).slice(0,15).map(x=>filaP(x.p,x.r.atrasada.map(d=>d.vac.split(" (")[0]+" "+d.dosis.split(" (")[0]).join(", ")))),
      base.length?btn("Descargar en Excel",()=>exportarFilas(base.map(x=>({Apellido:x.p.apellido,Nombre:x.p.nombre,DNI:x.p.dni,Teléfono:x.p.telefono,Domicilio:x.p.domicilio,Atrasadas:x.r.atrasada.map(d=>d.vac+" "+d.dosis).join("; ")})),"esquemas_incompletos_"+iso(hoy))):null,privado].filter(Boolean); }
  return null; }
// Estadísticas SIN personas para la IA (solo números).
function statsAnonimas(){ try{ const {filas}=cruceCompleto(); const porVac={}; filas.forEach(f=>[...new Set(f.r.atrasada.map(d=>d.vac.split(" (")[0]))].forEach(k=>{ porVac[k]=(porVac[k]||0)+1; }));
  const V=(S.visitas||[]).filter(v=>!v.ejemplo); return "\nEstadísticas anónimas del vacunatorio (sin personas): "+S.pacientes.filter(p=>!p.ejemplo).length+" pacientes cargados; "+filas.length+" con dosis pendientes; pacientes con atrasos por vacuna: "+(Object.entries(porVac).map(([k,c])=>k+" "+c).join(", ")||"ninguna")+"; "+filas.filter(f=>f.nv).length+" necesitan visita; visitas programadas "+V.filter(v=>v.fecha>iso(hoy)).length+", para volver "+V.filter(v=>v.resultado==="volver").length+"."; }catch(e){ return ""; } }
/* ===== Gerónimo: herramientas locales (leen los datos de este celular; nada de esto sale a internet) ===== */
function herramientasHark(q,n){
  const cita=t=>el("p",{class:"small muted"},t);
  const btn=(t,f)=>el("button",{class:"btn ghost sm",type:"button",onclick:f},t);
  // Stock y lotes
  if(/\b(stock|lotes?|disponibilidad|disponibles?|vencid\w*|vencen|por vencer|vencimiento|cuantas dosis|dosis (hay|quedan|tengo))\b/.test(n)){
    S.lotes=S.lotes||[]; const v=vacDeTextoStock(n).vac; const ls=S.lotes.filter(l=>!v||l.vacuna===v);
    if(!S.lotes.length) return [el("p",{class:"sin-hark"},"Todavía no cargaste lotes. En Stock podés importar el remito o el Excel."),btn("Abrir Stock",abrirStock)];
    if(!ls.length) return [el("p",{},"No tengo lotes cargados de "+v+"."),btn("Abrir Stock",abrirStock)];
    const out=[el("p",{},el("b",{},v?"Stock de "+v+":":"Stock de vacunas:"))];
    const pv={}; ls.forEach(l=>{ const e=estadoLote(l); (pv[l.vacuna]=pv[l.vacuna]||{t:0,l:[]}); pv[l.vacuna].t+=Math.max(0,e.st); pv[l.vacuna].l.push([l,e]); });
    out.push(el("ul",{},Object.keys(pv).sort().map(k=>el("li",{},el("b",{},k+": "+pv[k].t+" dosis"),el("div",{class:"small muted"},pv[k].l.filter(x=>x[1].st>0||x[1].k==="vencido").map(([l,e])=>"Lote "+l.lote+" · vence "+fmt(l.vence)+" · "+Math.max(0,e.st)+" dosis · "+e.t).join(" | ")||"Sin dosis disponibles")))));
    const a=alertasStock(); if(a.vencidos||a.porvencer||a.poco) out.push(el("div",{class:"note",style:"background:var(--warn-soft);color:var(--warn)"},[a.vencidos&&a.vencidos+" lotes vencidos con dosis",a.porvencer&&a.porvencer+" lotes vencen en 30 días",a.poco&&a.poco+" lotes con menos de 10 dosis"].filter(Boolean).join(" · ")));
    out.push(btn("Abrir Stock",abrirStock),cita("Datos de este celular (lotes cargados menos las aplicaciones registradas).")); return out; }
  // Turnos / agenda
  if(/\b(turnos?|agendar|agenda|citas?|sacar turno|reservar)\b/.test(n)){
    const vol=(S.visitas||[]).filter(x=>x.resultado==="volver"&&!x.ejemplo);
    return [el("p",{},el("b",{},"Turnos: "),"la app todavía no tiene agenda de turnos. Hoy podés anotar un domicilio para «volver otro día» al registrar una visita."),vol.length?el("p",{},"Tenés "+vol.length+" domicilios para volver."):null,btn("Registrar una visita",()=>nuevaVisita(null)),vol.length?btn("Ver visitas",()=>{ cerrarOverlay(); setTab("visitas"); }):null,cita("Si querés una agenda de turnos dentro de la app, pedíselo a Nelson/al equipo técnico.")].filter(Boolean); }
  // Visitas / domicilios para volver
  if(/\b(domicilios?|volver|visitas? (de )?hoy|visitas pendientes)\b/.test(n)){
    const vol=(S.visitas||[]).filter(x=>x.resultado==="volver"&&!x.ejemplo), hoyV=(S.visitas||[]).filter(x=>x.fecha===iso(hoy)&&!x.ejemplo).length;
    return [el("p",{},el("b",{},"Visitas: ")+hoyV+" hoy · "+vol.length+" domicilios para volver."),vol.length?el("ul",{},vol.slice(0,8).map(x=>el("li",{},fmt(x.fecha)+" · "+(x.direccion||"sin dirección")+(x.obs?" · "+x.obs:"")))):null,btn("Abrir Visitas",()=>{ cerrarOverlay(); setTab("visitas"); })].filter(Boolean); }
  // Campañas
  if(/\bcampan\w*/.test(n)){
    return [el("p",{},el("b",{},"Campañas:")),el("ul",{},CAMPANIAS.map(c=>{ const [est]=estadoCampania(c); return el("li",{},el("b",{},c.t+": "),est+" · "+c.sub); })),cita("Las fechas de campañas 2026 hay que confirmarlas con las circulares.")]; }
  // Pendientes / atención de hoy
  if((/\bhoy\b|pendientes?|atrasad\w*|a quienes?|resumen/.test(n))&&edadEnTexto(q)==null){
    const base=S.pacientes.filter(p=>!p.ejemplo&&p.nac); const res=base.map(p=>({p,r:resumen(p)})); const atr=res.filter(x=>x.r.atrasada.length).sort((a,b)=>b.r.atrasada.length-a.r.atrasada.length);
    let dosisHoy=0; S.pacientes.forEach(p=>(p.historial||[]).forEach(h=>{ if(h.fecha===iso(hoy)) dosisHoy++; }));
    return [el("p",{},el("b",{},"Resumen de hoy:")),el("ul",{},el("li",{},dosisHoy+" dosis aplicadas hoy"),el("li",{},res.filter(x=>x.r.faltan).length+" pacientes con vacunas pendientes ("+atr.length+" con alguna atrasada)"),el("li",{},paraPasar().length+" aplicaciones pendientes de cargar en SISA / Acuario")),
      atr.length?el("div",{},el("b",{},"Los más atrasados:"),el("ul",{},atr.slice(0,5).map(x=>el("li",{},nombreCompleto(x.p)+" · "+x.r.atrasada.length+" atrasadas")))):null,
      btn("Pendientes SISA / Acuario",abrirParaPasar),cita("Datos de este celular. Los nombres se ven solo acá: no se envían a ninguna IA.")].filter(Boolean); }
  return null; }
function abrirMiHark(){ abrirAsistente(); const t=document.querySelector("#overlay h2,#overlay .ov-title,#overlay header b"); }
/* ===== Gerónimo: memoria, resumen proactivo, pendientes y stock por lenguaje natural (todo local; a Gemini solo van conteos anónimos) ===== */
const HARK_KEY="vacunatorio_hark_v1";
function harkConfig(){ const a=S.ajustes; if(a.hark===undefined){ let v={}; try{ v=JSON.parse(localStorage.getItem(HARK_KEY)||"{}"); localStorage.removeItem(HARK_KEY); }catch(e){} a.hark=v; save(true); } return a.hark; }
function harkGuardar(c){ S.ajustes.hark=c; save(true); return true; }
const harkMin=()=>{ const m=parseInt(harkConfig().stockMin,10); return m>0?m:10; };
const tareasHark=()=>{ S.ajustes.tareas=S.ajustes.tareas||[]; return S.ajustes.tareas; };
function stockPorVacuna(){ const m={}; (S.lotes||[]).forEach(l=>{ const e=estadoLote(l); const v=m[l.vacuna]=m[l.vacuna]||{t:0,venc:0,porv:0}; if(e.k!=="vencido") v.t+=Math.max(0,e.st); if(e.st>0&&e.k==="vencido") v.venc+=e.st; if(e.k==="porvencer") v.porv+=e.st; }); return m; }
// Datos de gestión SIN personas, para que la IA los lea al responder
function harkContexto(){ const H=harkConfig(); let t=""; if((H.reglas||"").trim()) t+="\nReglas fijas del equipo (respetalas siempre): "+H.reglas.trim().slice(0,900); if((H.tono||"").trim()) t+="\nTono de respuesta pedido: "+H.tono.trim().slice(0,120);
  const sp=stockPorVacuna(); const ks=Object.keys(sp); if(ks.length) t+="\nStock actual del vacunatorio (dosis por vacuna): "+ks.map(k=>k+" "+sp[k].t).join("; ")+". Stock mínimo de alerta: "+harkMin()+".";
  const ab=tareasHark().filter(x=>!x.hecho).length; if(ab) t+="\nPendientes de gestión abiertos: "+ab+"."; return t+statsAnonimas(); }
function resumenDiaNodos(){
  const min=harkMin(); const sp=stockPorVacuna(); const items=[]; const urg=[];
  Object.keys(sp).forEach(k=>{ const v=sp[k]; if(v.venc) urg.push("⛔ "+k+": "+v.venc+" dosis en lotes VENCIDOS (no usar)"); if(v.porv) items.push("⏳ "+k+": "+v.porv+" dosis vencen en 30 días"); if(v.t<min) items.push("📉 "+k+": quedan "+v.t+" dosis (mínimo "+min+")"); });
  const vol=(S.visitas||[]).filter(x=>x.resultado==="volver"&&!x.ejemplo).length; const pasar=paraPasar().length; const ab=tareasHark().filter(x=>!x.hecho);
  const base=S.pacientes.filter(p=>!p.ejemplo&&p.nac); let atr=0; base.forEach(p=>{ try{ if(resumen(p).atrasada.length) atr++; }catch(e){} });
  if(pasar) items.push("🔄 "+pasar+" aplicaciones sin cargar en SISA/Acuario");
  if(vol) items.push("📍 "+vol+" domicilios para volver");
  if(atr) items.push("🟥 "+atr+" pacientes con vacunas atrasadas");
  if(ab.length) items.push("📝 "+ab.length+" pendientes tuyos sin tachar");
  CAMPANIAS.forEach(c=>{ const [est,act]=estadoCampania(c); if(act&&c.hasta) items.push("📣 Campaña «"+c.t+"»: "+est); });
  const dias=S.ultimaCopia?Math.floor((hoy-parseISO(S.ultimaCopia))/86400000):null; if(base.length&&(dias==null||dias>=7)) items.push("💾 "+(dias==null?"Todavía no hiciste copia de seguridad":"Última copia de seguridad hace "+dias+" días"));
  const todo=[...urg,...items]; const fh=hoy.toLocaleDateString("es-AR",{weekday:"long",day:"numeric",month:"long"});
  return [el("p",{},el("b",{},"Buen día. Estado del "+fh+":")),todo.length?el("ul",{},todo.slice(0,10).map(x=>el("li",{},x))):el("p",{},"✅ Todo en orden: sin alertas de stock ni pendientes urgentes."),todo.length>10?el("p",{class:"small muted"},"y "+(todo.length-10)+" avisos más."):null,el("p",{class:"small muted"},"Calculado en este celular; no se envió nada a internet.")].filter(Boolean); }
function faltaStockNodos(){ const min=harkMin(); const sp=stockPorVacuna(); const sin=VACUNAS.filter(v=>!sp[v]), bajo=Object.keys(sp).filter(k=>sp[k].t<min).sort();
  return [el("p",{},el("b",{},"Qué falta en stock (mínimo "+min+" dosis):")),bajo.length?el("ul",{},bajo.map(k=>el("li",{},k+": "+sp[k].t+" dosis"))):el("p",{},"Ninguna vacuna cargada está bajo el mínimo."),sin.length?el("p",{class:"small muted"},"Sin lotes cargados: "+sin.join(", ")+"."):null,el("button",{class:"btn ghost sm",type:"button",onclick:abrirStock},"Abrir Stock")].filter(Boolean); }
function tareasNodos(){ const T=tareasHark(); const ab=T.filter(x=>!x.hecho), hc=T.filter(x=>x.hecho).slice(-3);
  const fila=(x,i)=>el("li",{style:"margin:6px 0"},el("span",{style:x.hecho?"text-decoration:line-through;color:var(--muted)":""},(i+1)+". "+x.t),esAdmin()?el("span",{style:"margin-left:8px"},!x.hecho?el("button",{class:"btn ghost sm",type:"button",onclick:()=>{ x.hecho=iso(hoy); save(); toast("Tachado"); abrirAsistente("pendientes de hoy"); }},"✓ Tachar"):null,el("button",{class:"btn ghost sm",type:"button",onclick:()=>{ S.ajustes.tareas=T.filter(y=>y!==x); save(); abrirAsistente("pendientes de hoy"); }},"🗑")):null);
  return [el("p",{},el("b",{},"Tus pendientes:")),ab.length?el("ul",{style:"list-style:none;padding:0"},ab.map(fila)):el("p",{},"No tenés pendientes anotados."),hc.length?el("p",{class:"small muted"},"Tachados hace poco: "+hc.map(x=>x.t).join(" · ")):null,el("p",{class:"small muted"},"Para anotar uno escribí: «agregar pendiente: llamar al depósito». Para tachar: «tachar pendiente 1».")].filter(Boolean); }
function confirmarHark(texto,aplicar,hecho){ const c=el("div",{class:"card",style:"display:flex;flex-direction:column;gap:8px"},el("p",{},texto),el("div",{class:"toolbar"},
  el("button",{class:"btn",type:"button",onclick:()=>{ aplicar(); c.replaceChildren(el("p",{},"✓ "+hecho)); }},"Confirmar"),el("button",{class:"btn ghost",type:"button",onclick:()=>c.replaceChildren(el("p",{class:"muted"},"Cancelado, no cambié nada."))},"Cancelar"))); return c; }
function comandosHark(q,n){
  if(/^(?:el )?resumen del dia$|^estado del dia$|^como estamos hoy$/.test(n)) return resumenDiaNodos();
  if(/(?:que )?falta(?:n)? en stock|stock bajo|poco stock|que vacunas faltan/.test(n)) return faltaStockNodos();
  // ---- pendientes
  const mAdd=/^\s*(?:agreg\w+|anot\w+|sum\w+|nuevo|crea\w*)\s+(?:(?:un|una|el|la)\s+)?(?:pendiente|tarea|recordatorio)\s*[:\-]?\s*(.+)$/i.exec(q)||/^\s*(?:record\w+|anot\w+)\s*(?:me)?\s*[:\-]?\s+(.{3,})$/i.exec(q);
  if(mAdd){ if(!soloAdmin("anotar pendientes")) return [el("p",{},"Solo el administrador puede anotar pendientes.")]; const t=mAdd[1].trim().slice(0,160);
    return [confirmarHark("¿Anoto este pendiente? «"+t+"»",()=>{ tareasHark().push({id:uid(),t,fecha:iso(hoy)}); save(); },"Pendiente anotado.")]; }
  const mTa=/^\s*(?:tach\w+|complet\w+|marc\w+|hech\w+)\s+(?:como\s+hech\w+\s+)?(?:(?:el|la)\s+)?(?:pendiente|tarea)?\s*(?:n[°º.]?\s*)?(.+)$/i.exec(q);
  const mDel=/^\s*(?:borr\w+|elimin\w+|quit\w+)\s+(?:(?:el|la)\s+)?(?:pendiente|tarea)\s*(?:n[°º.]?\s*)?(.+)$/i.exec(q);
  if((mTa&&/pendiente|tarea|tach/i.test(q))||mDel){ if(!soloAdmin("tachar pendientes")) return [el("p",{},"Solo el administrador puede tachar o borrar pendientes.")]; const m=mTa&&!mDel?mTa:mDel; const ab=tareasHark().filter(x=>!x.hecho); const k=m[1].trim(); let hit=[];
    if(/^\d+$/.test(k)){ const x=ab[+k-1]; if(x) hit=[x]; } else hit=ab.filter(x=>norm(x.t).includes(norm(k)));
    if(hit.length!==1) return [el("p",{},hit.length?"Hay varios que coinciden: decime el número.":"No encontré ese pendiente."),...tareasNodos()];
    const x=hit[0]; return [confirmarHark((mDel?"¿Borro":"¿Tacho")+" el pendiente «"+x.t+"»?",()=>{ if(mDel) S.ajustes.tareas=tareasHark().filter(y=>y!==x); else x.hecho=iso(hoy); save(); },mDel?"Pendiente borrado.":"Pendiente tachado.")]; }
  if(/^\s*(?:ver\s+|mis\s+|lista(?:r)?\s+)?(?:mis\s+)?(?:pendientes|tareas)\s*(?:de hoy)?\s*$/.test(n)||/^pendientes de hoy$/.test(n)) return [...tareasNodos(),...(herramientasHark("resumen de hoy","resumen de hoy")||[])];
  // ---- stock
  const num=(q.match(/\b(\d{1,5})\b/)||[])[1];
  const verbo=/^\s*(?:agreg\w+|sum\w+|ingres\w+|entraron|recib\w+|llegaron|dar? de baja|da de baja|descart\w+|baja\b|rest\w+|saca\w*|rompi\w*|perdi\w*)/.exec(norm(q));
  const ajus=/\b(?:dej\w+|ajust\w+|pon\w+)\b.*\bstock\b.*\ben\s+(\d{1,5})/.exec(n);
  if((verbo&&num&&/dosis|frasco|vacuna|lote|stock/.test(n))||ajus){
    if(!soloAdmin("cambiar el stock")) return [el("p",{},"Solo el administrador puede cambiar el stock.")];
    const vac=vacDeTextoStock(n).vac; const mL=/lote\s*[:#]?\s*([A-Za-z0-9][A-Za-z0-9\-\/]{2,})/i.exec(q); let lote=mL?mL[1].toUpperCase():"";
    const tipo=ajus?"ajustar":/baja|descart|rest|saca|rompi|perdi/.test(verbo?verbo[0]:"")?"baja":"ingreso"; const cant=parseInt(ajus?ajus[1]:num,10);
    if(!vac) return [el("p",{},"¿De qué vacuna? Por ejemplo: «sumar "+cant+" dosis de triple viral lote TV1234».")];
    const ls=(S.lotes||[]).filter(l=>l.vacuna===vac);
    if(!lote){ const act=ls.filter(l=>estadoLote(l).st>0); if(act.length===1) lote=act[0].lote; else if(ls.length===1) lote=ls[0].lote; else return [el("p",{},"¿De qué lote? "+(ls.length?"Tenés: "+ls.map(l=>l.lote+" ("+Math.max(0,estadoLote(l).st)+")").join(", ")+".":"No hay lotes de "+vac+" cargados."))]; }
    const ex=ls.find(l=>l.lote===lote);
    if(!ex){ if(tipo!=="ingreso") return [el("p",{},"No encontré el lote "+lote+" de "+vac+".")]; return [el("p",{},"El lote "+lote+" de "+vac+" es nuevo y necesito su vencimiento: completalo acá."),el("button",{class:"btn",type:"button",onclick:()=>formLote(null)},"+ Ingreso de lote")]; }
    const st=stockLote(ex).stock; const motivo=MOTIVOS_BAJA.find(m=>{ const k=norm(m).split(" ")[0]; return n.includes(k.slice(0,6)); })||"Otro";
    let delta=tipo==="ajustar"?cant-st:tipo==="baja"?-cant:cant; if(delta===0) return [el("p",{},"El stock ya es de "+st+" dosis: no hay nada que cambiar.")];
    if(st+delta<0) return [el("p",{},"No puedo: el lote "+lote+" tiene "+st+" dosis y pedís sacar "+(-delta)+".")];
    const frase=delta>0?"Sumar "+delta+" dosis":"Dar de baja "+(-delta)+" dosis"+(tipo!=="ajustar"?" (motivo: "+motivo+")":"");
    return [confirmarHark("¿"+frase+" al lote "+lote+" de "+vac+"? El stock pasaría de "+st+" a "+(st+delta)+".",()=>{ ex.movs.push(delta>0?{tipo:"ingreso",cant:delta,fecha:iso(hoy),motivo:tipo==="ajustar"?"Ajuste desde Gerónimo":""}:{tipo:"baja",cant:-delta,fecha:iso(hoy),motivo:tipo==="ajustar"?"Otro":motivo}); save(); },"Stock actualizado: "+vac+" lote "+lote+" ahora "+(st+delta)+" dosis.")]; }
  return null; }
function abrirReglasHark(){
  const H=harkConfig(); const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  const reg=el("textarea",{rows:5,placeholder:"Ej.: El vacunatorio atiende de lunes a viernes de 8 a 14. Las vacunas de campaña se aplican los miércoles.",style:"width:100%;box-sizing:border-box"},H.reglas||"");
  const min=el("input",{type:"number",min:1,inputmode:"numeric",value:H.stockMin||10}); const tono=el("input",{placeholder:"Ej.: corto y directo, con voseo",value:H.tono||"",style:"width:100%;box-sizing:border-box"});
  c.append(el("div",{class:"note bad"},"🔒 Estas reglas se guardan solo en este celular y la IA (Gemini) las lee antes de responder. NO escribas nombres, DNI ni datos de pacientes: la app lo bloquea si lo detecta."),
    el("label",{},"Reglas fijas (horarios, normas del centro…)",reg),el("label",{},"Stock mínimo de alerta (dosis por vacuna)",min),el("label",{},"Tono de las respuestas",tono),
    el("div",{class:"toolbar"},el("button",{class:"btn",onclick:()=>{ const m1=datosPersonales(reg.value+" "+tono.value); if(m1){ toast("No se guardó: "+m1); return; } if(!harkGuardar({reglas:reg.value.trim(),stockMin:parseInt(min.value,10)||10,tono:tono.value.trim()})){ toast("No se pudo guardar en este celular"); return; } toast("Reglas guardadas"); abrirAsistente(); }},"Guardar"),el("button",{class:"btn ghost",onclick:()=>abrirAsistente()},"Volver")));
  abrirOverlay("Reglas / Memoria de Gerónimo",c); }
/* Consultas con CONTEOS resueltas en el celular (padrones, control y vigilancia). Nada de esto se manda a internet. */
function conteosHark(q,n){
  const pl=(k,u,m)=>k+" "+(k===1?u:m);
  const nodoBtn=(t,f)=>el("button",{class:"btn ghost sm",type:"button",style:"min-height:44px",onclick:f},t);
  // 1) Vigilancia
  if(/\b(casos?|vigilancia|notific\w*|sospechos\w*|confirmad\w*)\b/.test(n)&&!/\b(dosis|stock|lote)\b/.test(n)){
    const pat=VIG_PAT.filter(x=>x.id!=="otra"&&[norm(x.n).split(/[ \/(]/)[0].slice(0,6),x.id==="tbc"?"tuberc":"",x.id==="sarampion"?"rubeola":"",x.id==="diarrea"?"eta":"",x.id==="hepa"?"hepatitis":""].filter(Boolean).some(k=>new RegExp("\\b"+k).test(n)));
    const hayPat=pat.length>0; if(!hayPat&&!/\b(vigilancia|casos|notificad\w*|sin notificar)\b/.test(n)) return null;
    let L=vigCasos(); if(hayPat) L=L.filter(c=>pat.some(x=>x.id===c.patologia));
    const sem=semanaEpi(iso(hoy)); const seAct=sem.anio+"-"+String(sem.se).padStart(2,"0"); const prev=semanaEpi(iso(new Date(hoy.getTime()-7*86400000))); const sePrev=prev.anio+"-"+String(prev.se).padStart(2,"0");
    let cual="en total"; if(/(esta semana|semana actual)/.test(n)){ L=L.filter(c=>vigSE(c)===seAct); cual="en la "+vigSEtxt(seAct); } else if(/(semana pasada|anterior)/.test(n)){ L=L.filter(c=>vigSE(c)===sePrev); cual="en la "+vigSEtxt(sePrev); }
    const act=L.filter(c=>c.estado!=="descartado"); const sin=act.filter(c=>!c.notificado); const R=vigResumen(L);
    const nom=hayPat?pat.map(x=>x.n).join(" / "):"todas las patologías";
    return [el("p",{},el("b",{},"Vigilancia · "+nom+" · "+cual+": "+pl(L.length,"caso","casos"))),
      L.length?el("ul",{},el("li",{},"Por estado: "+R.estado.map(([k,v])=>k+" "+v).join(", ")),el("li",{},"Sin notificar al SNVS: "+sin.length),R.barrio.length?el("li",{},"Por barrio: "+R.barrio.slice(0,6).map(([k,v])=>k+" "+v).join(", ")):null,!hayPat?el("li",{},"Por patología: "+R.pat.slice(0,6).map(([k,v])=>k+" "+v).join(", ")):null):el("p",{class:"muted"},"No hay casos cargados con ese criterio."),
      el("p",{class:"small muted"},"Es el registro del vacunatorio: no reemplaza al SNVS 2.0."),nodoBtn("🩺 Abrir Vigilancia",abrirVigilancia)]; }
  // 2) Padrones y control
  if(/(padron|cuant[oa]s|controlad|control\b|controlaron|visitar|a quienes?)/.test(n)&&!/\b(dosis|stock|lote)\b/.test(n)&&!/vacunas? (tiene|le toca|corresponde|se da|se aplica)/.test(n)){
    const G=gruposPadron().filter(g=>g.k!=="t:otra"&&norm(g.n).slice(0,6)&&n.includes(norm(g.n).slice(0,6)));
    if(!G.length) return null;
    return G.flatMap(g=>{ const L=g.L, ctl=L.filter(p=>controlInfo(p).vigente).length, sin=L.length-ctl, vis=L.filter(p=>controlInfo(p).visita).length; const e=estadoGrupo(L);
      return [el("p",{},el("b",{},g.n+": "+pl(L.length,"persona","personas")+" en el padrón")),
        L.length?el("ul",{},el("li",{},"Controlados en los últimos "+controlMeses()+" meses: "+ctl),el("li",{},"Sin control reciente: "+sin),el("li",{},"Necesitan visita: "+vis),el("li",{},"Con vacunas atrasadas: "+e.atr+" · con vacunas por aplicar: "+e.fal)):el("p",{class:"muted"},"Todavía no hay personas con esta etiqueta."),
        L.length?nodoBtn("📋 Ver quiénes son",()=>detallePadron(g)):null].filter(Boolean); }); }
  return null; }
function responder(q){
  const n=norm(q); if(!n) return [el("p",{class:"muted"},"Escribí una pregunta o tocá una de las de abajo.")];
  // 1) Paciente cargado (DNI o apellido)
  const dni=(q.match(/\b\d{7,8}\b/)||[])[0];
  let pac=dni?S.pacientes.find(p=>p.dni===dni):null;
  if(!pac&&/(paciente|falta|le toca|ficha|alumno|de )/.test(n)){ const ws=n.split(" ").filter(w=>w.length>=4&&!["vacunas","vacuna","falta","faltan","paciente","tiene","toca","alumno","ficha","cuales","quien","sobre","para"].includes(w));
    const ap=p=>norm(p.apellido||"").split(" "); pac=S.pacientes.find(p=>!p.ejemplo&&ws.some(w=>ap(p).includes(w)))||S.pacientes.find(p=>ws.some(w=>ap(p).includes(w))); }
  if(pac) return respuestaPaciente(pac);
  { const cc=conteosHark(q,n); if(cc) return cc; }
  { const cm=comandosHark(q,n); if(cm) return cm; const cr=cruceHark(q,n); if(cr) return cr; const hk=herramientasHark(q,n); if(hk) return hk; }
  // 1b) Normativas y circulares (lo más nuevo primero)
  if(/^(novedades?|normativas?|circulares?|que cambio|que hay de nuevo)\b/.test(n)||/novedades? 2026|novedades de las circulares|normativas y circulares|circulares nuevas/.test(n)) return [el("p",{},el("b",{},"Novedades de las circulares (2025-2026):")),el("ul",{},NORMAS.filter(x=>x.f>="2025-06-01").sort((a,b)=>b.f.localeCompare(a.f)).map(x=>el("li",{},el("b",{},x.t+": "),(x.nov||x.p[0])))),el("button",{class:"btn ghost sm",type:"button",onclick:abrirNormas},"📚 Ver todas las normativas")];
  { const nl=normasDe(n); if(nl.length&&NORMA_FORZAR.test(n)) return respuestaNormas(nl); }
  const vs=vacunasEnTexto(q); const A=edadEnTexto(q);
  { const fn=fechaDeVoz((q.match(/\b\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}\b/)||[""])[0].replace(/[.]/g,"/")); if(fn&&fn<=iso(hoy)&&/(nacio|nacid|nac\b|fecha)/.test(n)||(fn&&fn<=iso(hoy)&&/(falta|toca|corresponde|atras)/.test(n))){
      const fake={id:"_",nac:fn,apellido:"Consulta",nombre:"",aplicadas:{},historial:[],grupos:[],riesgos:[],embarazada:/embaraz/.test(n)};
      return [...respuestaPaciente(fake).filter(x=>x&&!(x.tagName==="DIV"&&x.className==="toolbar")),el("p",{class:"small muted"},"Calculado sin ninguna vacuna aplicada. Para descontar las que ya tiene, usá la 🧮 calculadora de esquema.")]; } }
  // 2) Temas generales
  const gen=k=>{ const s=GUIA_GENERAL.find(x=>x[0].startsWith(k)); return [el("p",{},el("b",{},s[0])),el("ul",{},s[1].map(x=>el("li",{},x))),cita("Manual de Vacunación Salta 2025 · "+s[0]+".")]; };
  if(/anafilaxia|anafilactic|adrenalina|shock/.test(n)) return gen("Anafilaxia");
  if(/falsa.? contraindic|se puede vacunar (con|si)|puedo vacunar (con|si)|resfrio|antibiotic|fiebre leve|convulsion/.test(n)&&!vs.length) return gen("Falsas");
  if(/prematur|lactancia|amamant|inmunocomprom|inmunodepri|coagulacion|hemofilia|gammaglobulina|convivient|personal de salud/.test(n)&&!vs.length) return gen("Situaciones");
  if(/corte de energia|sin luz|heladera rota|plan de contingencia/.test(n)) return gen("Corte");
  if(/como actuan|tipos de vacuna|vivas|inactivada|toxoide|inmunidad de rebano|ley 27/.test(n)&&!vs.length) return gen("Cómo actúan");
  if(/esavi|efecto adverso|reaccion|notific/.test(n)&&!vs.length) return gen("ESAVI");
  if(/cadena de frio|heladera|temperatura|corte de luz|se corto la luz|termometro|conservadora|termo|congel/.test(n)) return gen("Cadena");
  if(/frasco|vial|multidosis|reconstitu|abiert/.test(n)&&!vs.length) return gen("Frascos");
  if(/via|sitio|aguja|calibre|donde se aplica|intramuscular|subcutanea|intradermica/.test(n)&&!vs.length) return gen("Vías");
  // 3) Embarazo
  if(/embaraz|gestante|gestacion/.test(n)&&!vs.length){ const sem=(/(\d{1,2})\s*sem/.exec(n)||[])[1];
    const out=[el("p",{},el("b",{},"Embarazadas (calendario):")),el("ul",{},[
      "Antigripal: en cualquier trimestre (y puérpera hasta 10 días si no la recibió).","dTpa (triple bacteriana acelular): 1 dosis en cada embarazo, desde la semana 20.","VSR: dosis única entre la semana 32 y la 36,6.","Hepatitis B: iniciar o completar esquema (0-1-6 meses).","dT si le falta el esquema o el refuerzo."].map(x=>el("li",{},x))),
      el("p",{class:"small"},el("b",{},"NO se aplican en el embarazo: "),"triple viral, doble viral, varicela, fiebre amarilla y dengue (virus vivos).")];
    if(sem){ const s=+sem; out.push(el("p",{class:"small"},"Con "+s+" semanas: "+[s>=20?"dTpa sí":"dTpa a partir de la semana 20",(s>=32&&s<37)?"VSR sí (está en la ventana 32-36,6)":s<32?"VSR desde la semana 32":"VSR ya no (pasó la semana 36,6)","antigripal sí"].join(" · ")+".")); }
    out.push(cita("Manual 2025 · dTpa, antigripal, VSR, hepatitis B y contraindicaciones de vacunas vivas.")); return out; }
  // 4) Intervalo entre dos vacunas
  if(vs.length>=2&&/interval|separ|junt|mismo dia|entre|despues/.test(n)){ const [a,b]=vs; const va=VIVAS_INY.includes(a), vb=VIVAS_INY.includes(b);
    return [el("p",{},el("b",{},a+" y "+b)),el("p",{},va&&vb?"Las dos son a virus vivos inyectables: se aplican el MISMO DÍA (en sitios distintos) o separadas AL MENOS 28 DÍAS.":"Se pueden aplicar juntas (sitios distintos, a 2,5 cm) o con cualquier intervalo entre ellas."+((a.includes("Rotavirus")||b.includes("Rotavirus"))?" El rotavirus (oral) no requiere intervalo con ninguna.":"")),
      cita("Manual 2025 · Recomendaciones para el intervalo de administración de vacunas.")]; }
  // 5) Atraso / esquema interrumpido
  if(/atras|interrump|se paso|perdio|no vino|reinici|olvid|recuper/.test(n)){ const out=[el("p",{},el("b",{},"Esquema atrasado o interrumpido:")),el("ul",{},["NO se reinicia: se aplican las dosis que faltan, sin importar cuánto tiempo pasó.","Respetar la edad mínima y el intervalo mínimo entre dosis.","Revisar edades máximas: rotavirus (1ª hasta 14 sem 6 días, última hasta 6 meses), pentavalente hasta 4 años 11 meses, DTP hasta 6 años 11 meses, BCG hasta 6 años 11 meses."].map(x=>el("li",{},x)))];
    vs.forEach(g=>{ const x=guiaDe(g); if(x) out.push(el("div",{class:"card",style:"padding:10px"},el("b",{},x.n),x.inter?el("p",{class:"small",style:"margin:4px 0"},x.inter):null,el("ul",{class:"small"},x.esq.map(s=>el("li",{},s))))); });
    if(!vs.length) out.push(el("p",{class:"small muted"},"Decime qué vacuna (por ejemplo «se atrasó la 2ª de neumococo») y te paso su intervalo."));
    out.push(cita("Manual 2025 · Recupero de esquemas e intervalos mínimos.")); return out; }
  // 6) Pregunta por edad
  if(A!=null&&/(toca|corresponde|vacuna|recibe|aplica|lleva|calendario|nene|nena|chico|bebe|nino|nina|adulto|anos|meses)/.test(n)&&!vs.length) return respuestaEdad(A,q);
  // 7) Una vacuna: según el tema
  if(vs.length){ const x=guiaDe(vs[0]); if(x){ const pick=[];
      const tema=/contraind|no se puede|no puede/.test(n)?"contra":/cuando (va|se da|se aplica|le toca|toca)|a que edad|que edad|cuantas dosis|esquema/.test(n)?"esq":/precauc|cuidado/.test(n)?"prec":/interval|cuanto tiempo|separ|minimo/.test(n)?"inter":/via|sitio|donde|aguja|dosis|ml|cuanto se pone/.test(n)?"via":/conserv|frio|heladera|frasco|dura/.test(n)?"cons":/efecto|reaccion|fiebre|esavi/.test(n)?"efectos":/esquema|cuando|edad|toca|cuantas/.test(n)?"esq":"";
      if(tema==="contra") pick.push(el("b",{},"Contraindicaciones: "),el("ul",{},(x.contra||["No figura."]).map(s=>el("li",{},s))),x.prec?el("div",{},el("b",{},"Precauciones: "),el("ul",{},x.prec.map(s=>el("li",{},s)))):null);
      else if(tema==="prec") pick.push(el("b",{},"Precauciones: "),el("ul",{},(x.prec||["No figuran precauciones especiales."]).map(s=>el("li",{},s))));
      else if(tema==="inter") pick.push(el("p",{},x.inter||"El manual no fija un intervalo especial: usar el del esquema."),el("ul",{},x.esq.map(s=>el("li",{},s))));
      else if(tema==="via") pick.push(el("p",{},el("b",{},"Vía: "),x.via,el("br"),el("b",{},"Sitio: "),x.sitio,el("br"),el("b",{},"Dosis: "),x.dosis,el("br"),el("b",{},"Aguja: "),x.aguja));
      else if(tema==="cons") pick.push(el("p",{},x.cons||"Entre 2 y 8 °C."));
      else if(tema==="efectos") pick.push(el("p",{},x.efectos||"Ver ficha."),el("p",{class:"small"},"Si hay un evento grave, notificalo como ESAVI en SISA dentro de 48 h."));
      else if(tema==="esq") pick.push(el("ul",{},x.esq.map(s=>el("li",{},s))),x.inter?el("p",{class:"small"},el("b",{},"Intervalos y edades límite: "),x.inter):null);
      if(pick.length) return [el("p",{},el("b",{},x.n)),...pick,cita("Manual de Vacunación Salta 2025 · "+x.n+"."),novedadDe(x.g),el("button",{class:"btn ghost sm",type:"button",onclick:()=>abrirGuia(x.g)},"Ver ficha completa")].filter(Boolean);
      return [fichaGuia(x),cita("Manual de Vacunación Salta 2025 · "+x.n+"."),novedadDe(x.g)].filter(Boolean); } }
  { const nl=normasDe(n); if(nl.length) return respuestaNormas(nl); }
  // 8) Búsqueda libre en toda la base de normativas (baseNormativas.js), con la fuente de cada dato
  { const hits=buscarBase(q,5); if(hits.length) return [el("p",{class:"busq-libre"},"Esto es lo que encontré en la base de normativas:"),el("ul",{},hits.map(h=>el("li",{},el("b",{},h.titulo+": "),h.texto,el("div",{class:"small muted"},"📖 "+h.fuente)))),el("button",{class:"btn ghost sm",type:"button",onclick:abrirNormas},"📚 Ver normativas")]; }
  try{ const L=S.ajustes.sinRespuesta||[]; if(!L.some(x=>x.q===q.slice(0,200))){ S.ajustes.sinRespuesta=[...L,{f:iso(hoy),q:q.slice(0,200)}].slice(-60); save(true); } }catch(e){}
  return [el("p",{class:"sin-resp"},"No encontré una respuesta para eso en mis reglas. Probá con el nombre de la vacuna, una edad («6 meses»), «embarazada», «intervalo», «cadena de frío» o el DNI de un paciente."),el("p",{class:"small muted"},"Esta ayuda funciona sin internet y no reemplaza al manual ni al criterio del equipo de salud.")];
}
function calculadoraEsquema(){
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"}); const res=el("div",{class:"card"}); let grid=null;
  const nac=el("input",{id:"ce-nac",inputmode:"numeric",placeholder:"dd/mm/aaaa",oninput:e=>{ fechaTexto(e.target); pintar(); }});
  const fap=el("input",{type:"date",id:"ce-fap",value:iso(hoy),max:iso(hoy)}); const emb=el("input",{type:"checkbox",id:"ce-emb",onchange:()=>pintar()});
  const box=el("div"); const out=el("div");
  function fake(){ const f=fechaDesde(nac.value); if(!f||nac.value.length<10||f>iso(hoy)) return null; const p={id:"_",apellido:"Consulta",nombre:"",nac:f,aplicadas:{},historial:[],grupos:[],riesgos:[],embarazada:emb.checked};
    if(grid) grid.seleccion().forEach(x=>{ p.aplicadas[x.rule.id]=fap.value||iso(hoy); }); return p; }
  function pintar(){ const p0=fake(); if(!p0){ box.replaceChildren(el("p",{class:"small muted"},"Escribí la fecha de nacimiento.")); out.replaceChildren(); grid=null; return; }
    if(!grid){ grid=gridVacunas(p0,{fecha:()=>fap.value}); box.replaceChildren(grid.node); grid.node.addEventListener("change",calcular); } calcular(); }
  function calcular(){ const p=fake(); if(!p) return; out.replaceChildren(...respuestaPaciente(p).filter(x=>x&&!(x.tagName==="DIV"&&x.className==="toolbar"))); }
  fap.addEventListener("change",calcular);
  c.append(el("p",{class:"small muted",style:"margin:0"},"No guarda nada. Poné la fecha de nacimiento y agregá de las listas las dosis que ya tiene: te dice cuáles están atrasadas y cuáles le tocan, con las reglas del calendario 2025."),
    el("label",{},"Fecha de nacimiento",nac),el("label",{class:"check"},emb,"Embarazada"),el("label",{},"Fecha en que se aplicaron las tildadas (aprox.)",fap),box,res,out);
  pintar(); abrirOverlay("Calculadora de esquema",c);
}

// Cuando el bot de reglas no sabe (o solo encontró algo parecido), pasa la duda a la IA (Gemini) SIN datos de personas y la muestra acá mismo, en vivo.
function iaEnBot(texto,caja,auto){
  const c=gemConfig(); const motivo=datosPersonales(texto);
  const bloque=el("div",{class:"card",style:"display:flex;flex-direction:column;gap:8px;margin-top:6px"}); caja.append(bloque);
  if(motivo){ bloque.append(el("div",{class:"note bad"},"No se la mandé a la IA: "+motivo+". Reescribila sin datos de personas (por ejemplo «una nena de 6 años».)")); return; }
  if(!c.key){ bloque.append(el("p",{class:"small muted"},"Para que la IA responda estas dudas, cargá la clave de Gemini en Registro → Consulta con IA."),el("button",{class:"btn ghost sm",type:"button",onclick:()=>{ cerrarOverlay(); setTab("datos"); setTimeout(()=>document.querySelector("#gem-card")?.scrollIntoView(),80); }},"Cargar la clave")); return; }
  const salida=el("div",{style:"white-space:pre-wrap"}); const est=el("div",{class:"small muted"});
  const lanzar=async()=>{ bloque.replaceChildren(salida,est); salida.textContent="Consultando a la IA…"; const t0=Date.now(); let mod=""; const pint=()=>{ est.textContent="✨ IA"+(mod?" ("+mod+")":"")+" · "+Math.round((Date.now()-t0)/1000)+" s"; }; pint(); const rl=setInterval(pint,1000);
    try{ const op={estado:(m,w)=>{ mod=m; pint(); },progreso:tx=>{ salida.textContent=tx.replace(/\*\*/g,"").replace(/^\s*\*\s/gm,"• "); }}; const a=await preguntarIA(texto,op); salida.textContent=(op.aviso?"("+op.aviso+")\n\n":"")+a.replace(/\*\*/g,"").replace(/^\s*\*\s/gm,"• "); est.textContent="✨ Respuesta de IA. Puede equivocarse: confirmá en el Manual de Vacunación 2025. No se envió ningún dato de personas."; }
    catch(e){ salida.textContent="⚠ "+((e&&e.message)||"No pude consultar a la IA."); est.textContent=""; }
    finally{ clearInterval(rl); } };
  if(auto&&navigator.onLine!==false){ lanzar(); } else bloque.append(el("button",{class:"btn",type:"button",style:"min-height:48px",onclick:lanzar},"✨ Preguntarle a la IA (sin datos de personas)")); }
/* ===== Gerónimo: chat conversacional =====
   - chatHistory: mensajes en memoria (sigue aunque cierres la ventana y navegues por la app) y en localStorage SOLO los anónimos.
   - Preguntas por un paciente / visitas / cruces: se resuelven 100% en este celular y se marcan "loc": NO van a Gemini ni al localStorage.
   - Preguntas generales: Gemini recibe la pregunta + los últimos 10 mensajes anónimos + fragmentos de baseNormativas.js + conteos anónimos. */
const HARK_CHAT_KEY="vacunatorio_hark_chat_v1";
let chatHistory=[];
function chatCargar(){ let a=S.ajustes.hchat; if(a===undefined){ try{ a=JSON.parse(localStorage.getItem(HARK_CHAT_KEY)||"[]"); localStorage.removeItem(HARK_CHAT_KEY); }catch(e){ a=[]; } } chatHistory=(Array.isArray(a)?a:[]).filter(m=>m&&(m.r==="u"||m.r==="a")&&typeof m.t==="string").map(m=>({r:m.r,t:m.t,id:uid()})); }
let casoAnonimo=""; let chatVista=null; let chatOcupado=false;
function chatGuardar(){ S.ajustes.hchat=chatHistory.filter(m=>!m.loc&&!m.pend&&m.t).slice(-40).map(m=>({r:m.r,t:m.t.slice(0,1500)})); save(true); }
function chatBorrar(){ chatHistory=[]; casoAnonimo=""; S.ajustes.hchat=[]; save(true); }
const STOCK_RE=/\b(stock|lotes?|disponibilidad|disponibles?|vencid\w*|vencen|por vencer|vencimiento|cuantas dosis|dosis (hay|quedan|tengo))\b/, TURNOS_RE=/\b(turnos?|agendar|agenda|citas?|sacar turno|reservar)\b/;
// Datos del caso SIN identidad: edad aproximada y vacunas que faltan. Sirve para que luego la IA responda una duda técnica sobre ese caso.
function anonCaso(p){ try{ const r=resumen(p); const m=edadMeses(p.nac,hoy); const ed=m<24?m+" meses":Math.floor(m/12)+" años"; const f=a=>a.slice(0,12).map(d=>d.vac.split(" (")[0]+" "+d.dosis.split(" (")[0]).join(", ");
  return "persona de "+ed+(p.embarazada?", embarazada":"")+". Atrasadas: "+(r.atrasada.length?f(r.atrasada):"ninguna")+". Le tocan ahora: "+(r.pendiente.length?f(r.pendiente):"ninguna")+"."; }catch(e){ return ""; } }
// Resuelve en el celular lo que es de personas o de gestión. Devuelve {nodos,loc} o null si es una duda general (va a la IA).

/* ===================== ASISTENTE: índice de la Biblioteca + búsqueda por relevancia ===================== */

/* ===================== DOCUMENTOS POR CATEGORÍA (vincula la Biblioteca con las secciones) ===================== */
const CATS=[["normativas","Normativas y esquema"],["stock","Stock y remitos"],["escuelas","Escuelas"],["frio","Cadena de frío"],["informes","Informes y reportes"],["turnos","Turnos"],["pacientes","Pacientes (guías)"],["contacto","Contacto"]];
const catNombre=id=>(CATS.find(c=>c[0]===id)||[0,id])[1];
let CAT_CTX="";
// Carpetas y archivos con datos de pacientes: nunca se bajan, ni se leen para Gerónimo.
function bibSensible(path,nombre){ if(/\b(carnets?|sisa|acuario|respaldos?|pacientes?|padron|nominal|nomivac|backup)\b/.test(normBase(path||""))) return true; return nombre?/(carnet|respaldo|padron|nominal|copia antes|backup)/.test(normBase(nombre)):false; }
const bibBloq=(C,f)=>bibExcluida(C,f.p||"")||bibSensible("",f.n);
const CAT_RE=[["stock",/\b(stock|remitos?|pedidos?|f4|formulario 4|lotes?|vencimientos?|insumos)\b/],["escuelas",/\b(escuelas?|escolar|colegios?|alumnos?|docentes?|aulas?)\b/],["frio",/\b(frio|heladeras?|termometros?|temperatura|contingencia)\b/],["informes",/\b(informes?|reportes?|estadisticas?|coberturas?|mensual|indicadores)\b/],["turnos",/\b(turnos?|agenda)\b/],["contacto",/\b(contactos?|directorio|telefonos?|autoridades)\b/],["pacientes",/\b(guias?|afiches?|folletos?|flyers?|material|educativ\w+|consentimientos?)\b/],["normativas",/\b(normativ\w*|circulares?|manuales?|calendario|esquemas?|lineamientos?|radiogramas?|memorandos?|resoluciones?|disposicion|vacunacion|boletin)\b/]];
function bibCatsAuto(f){ const t=normBase((f.p||"")+" "+f.n); const out=CAT_RE.filter(([c,re])=>re.test(t)).map(x=>x[0]); if(f.catTxt&&!out.includes(f.catTxt)) out.push(f.catTxt); return out; }
const bibCats=f=>{ const C=bibCfg(); return (C.cat&&(C.cat[f.id]||(f.src&&C.cat[f.src])))||bibCatsAuto(f); };
const bibEsLocal=(C,x)=>(C.loc||[]).some(f=>f.src===x.id||(f.n===x.n&&f.p===x.p));
const bibNubeCats=x=>{ const C=bibCfg(); return (C.cat&&C.cat[x.id])||bibCatsAuto({n:x.n,p:x.p}); };
const nubeSolo=(C,cat)=>(C.nube||[]).filter(x=>!bibEsLocal(C,x)&&!bibExcluida(C,x.p)&&!bibSensible("",x.n)&&(!cat||bibNubeCats(x).includes(cat)));
const nuevosPend=(C,cat)=>nubeSolo(C,cat).filter(x=>(C.nuevos||[]).includes(x.id));
function catPorTexto(txt){ const t=normBase(txt); const R={stock:/\b(remito|lote|stock|insumos|pedido de vacunas)\b/g,frio:/\b(cadena de frio|heladera|termometro)\b/g,escuelas:/\b(escuela|alumno|docente|campana escolar)\b/g,informes:/\b(informe|cobertura|estadistica)\b/g,normativas:/\b(circular|radiograma|calendario|esquema|manual de vacunacion|resolucion)\b/g}; let best="",n=0; for(const [c,re] of Object.entries(R)){ const k=(t.match(re)||[]).length; if(k>n){ n=k; best=c; } } return n>=3?best:""; }
function categoriaActual(){ try{ const o=document.querySelector("#overlay:not([hidden]) .bar h2"); const t=normBase(o?o.textContent:""); if(t){ if(/stock|lote/.test(t)) return "stock"; if(/frio/.test(t)) return "frio"; if(/turno/.test(t)) return "turnos"; if(/informe|report/.test(t)) return "informes"; if(/contacto/.test(t)) return "contacto"; if(/normativ|circular/.test(t)) return "normativas"; if(/escuela/.test(t)) return "escuelas"; }
  return ({escuelas:"escuelas",pacientes:"pacientes",calendario:"normativas"})[TAB]||""; }catch(e){ return ""; } }
function catDePregunta(q){ const n=normBase(q); const m=/\b(?:dentro de|en la seccion de|en la seccion|en el apartado de|en)\s+(?:la\s+|el\s+|los\s+|las\s+)?(stock|remitos?|escuelas?|normativas?|circulares?|cadena de frio|heladera|informes?|reportes?|turnos?|contacto|guias?)\b/.exec(n); if(!m) return ""; const w=m[1]; if(/^(stock|remito)/.test(w)) return "stock"; if(/^escuela/.test(w)) return "escuelas"; if(/^(normativ|circular)/.test(w)) return "normativas"; if(/frio|heladera/.test(w)) return "frio"; if(/^(informe|reporte)/.test(w)) return "informes"; if(/^turno/.test(w)) return "turnos"; if(/^contacto/.test(w)) return "contacto"; if(/^guia/.test(w)) return "pacientes"; return ""; }
const docsDeCat=cat=>{ const C=bibCfg(); return (C.loc||[]).filter(f=>!bibBloq(C,f)&&bibCats(f).includes(cat)); };
function btnDocs(cat){ const C=bibCfg(); const nv=nuevosPend(C,cat).length; const b=el("button",{class:"btn ghost sm",type:"button",style:"align-self:flex-start",onclick:()=>abrirDocs(cat)},"📎 Documentos ("+docsDeCat(cat).length+")"+(nv?" · 🆕 "+nv:"")); bibRevisarNuevos().then(n=>{ if(n>=0&&b.isConnected){ const k=nuevosPend(C,cat).length; b.textContent="📎 Documentos ("+docsDeCat(cat).length+")"+(k?" · 🆕 "+k:""); } }); return b; }
function asignarA(f,despues){ const C=bibCfg(); C.cat=C.cat||{}; const act=new Set(bibCats(f)); const cb=CATS.map(([id,n])=>{ const i=el("input",{type:"checkbox",checked:act.has(id)}); i.dataset.id=id; return [i,n]; });
  const form=el("div",{class:"form"},el("p",{class:"small muted",style:"margin:0"},f.n),...cb.map(([i,n])=>el("label",{class:"check",style:"min-height:44px"},i,n)),el("div",{class:"toolbar"},el("button",{class:"btn",type:"button",onclick:()=>{ C.cat[f.id]=cb.filter(([i])=>i.checked).map(([i])=>i.dataset.id); save(); BIBIX.sucio=true; BUSC.cache=null; cerrarSheet(); toast("Guardado"); despues&&despues(); }},"Guardar"),el("button",{class:"btn ghost",type:"button",onclick:()=>{ delete C.cat[f.id]; save(); BIBIX.sucio=true; BUSC.cache=null; cerrarSheet(); toast("Vuelve a la categoría automática"); despues&&despues(); }},"Volver a automático")));
  abrirSheet("Asignar a…",form); }
function abrirDocs(cat){ const C=bibCfg(); let q=""; const zona=el("div",{});
  const inp=el("input",{type:"search",placeholder:"Buscar en estos documentos…",style:"min-height:46px;width:100%;box-sizing:border-box"}); inp.addEventListener("input",()=>{ q=inp.value; pintar(); });
  function fila(f,extra){ return el("div",{class:"row"},el("div",{class:"main"},el("div",{class:"name"},f.n),el("div",{class:"small muted"},(f.p?"📁 "+f.p+" · ":"")+bibTam(f.s)),el("div",{class:"toolbar",style:"margin-top:6px"},extra||[el("button",{class:"btn sm",type:"button",onclick:()=>bibLocalAbrir(f)},"Abrir"),el("button",{class:"btn ghost sm",type:"button",onclick:()=>asignarA(f,()=>abrirDocs(cat))},"Asignar a…"),el("button",{class:"btn ghost sm",type:"button",onclick:()=>{ C.cat=C.cat||{}; C.cat[f.id]=bibCats(f).filter(x=>x!==cat); save(); BIBIX.sucio=true; BUSC.cache=null; pintar(); toast("Quitado de esta categoría (sigue en la Biblioteca)"); }},"Quitar")]))); }
  function pintar(){ const t=normBase(q); const L=docsDeCat(cat).filter(f=>!t||normBase(f.n+" "+f.p).includes(t)).sort((a,b)=>a.n.localeCompare(b.n,"es",{numeric:true}));
    const N=nubeSolo(C,cat).filter(x=>!t||normBase(x.n+" "+x.p).includes(t)).sort((a,b)=>((C.nuevos||[]).includes(b.id)-(C.nuevos||[]).includes(a.id))||a.n.localeCompare(b.n,"es",{numeric:true})); const nv=nuevosPend(C,cat);
    const filaN=x=>el("div",{class:"row"},el("div",{class:"main"},el("div",{class:"name"},x.n),el("div",{class:"small muted"},((C.nuevos||[]).includes(x.id)?"🆕 Nuevo · ":"")+(x.p?"📁 "+x.p+" · ":"")+bibTam(x.s)+" · ☁ solo en el Drive"),el("div",{class:"toolbar",style:"margin-top:6px"},el("button",{class:"btn sm",type:"button",onclick:async()=>{ try{ toast("Bajando…"); const r=await bibWebBajar(x); save(); pintar(); bibLocalAbrir(r); }catch(e){ toast(e.message); } }},"⬇ Bajar y abrir"))));
    zona.replaceChildren(...[nv.length?el("div",{class:"note",style:"display:flex;flex-direction:column;gap:6px"},"🆕 "+nv.length+" archivos nuevos en el Drive para esta categoría",el("button",{class:"btn",type:"button",onclick:async()=>{ let k=0; for(const x of nv){ try{ toast("Bajando "+(k+1)+" de "+nv.length+"…"); await bibWebBajar(x); k++; }catch(e){ toast(e.message); break; } } save(); pintar(); toast(k+" archivos bajados"); }},"⬇ Bajar los nuevos")):null,N.length?el("div",{class:"list"},...N.map(filaN)):null,L.length?el("div",{class:"list"},...L.map(f=>fila(f))):(N.length?null:el("div",{class:"note"},C.loc&&C.loc.length?"Todavía no hay documentos en esta categoría. Se asignan solos por el nombre de la carpeta o del archivo; también podés agregarlos a mano.":"Todavía no bajaste archivos: andá a Más → Biblioteca → Sincronizar todo."))]); }
  function agregar(){ let qq=""; const z=el("div",{class:"list"}); const i2=el("input",{type:"search",placeholder:"Buscar en la Biblioteca…",style:"min-height:46px;width:100%;box-sizing:border-box"}); const pz=()=>{ const t=normBase(qq); const L=(C.loc||[]).filter(f=>!bibBloq(C,f)&&!bibCats(f).includes(cat)&&(!t||normBase(f.n+" "+f.p).includes(t))).slice(0,40); z.replaceChildren(...(L.length?L:[null]).map(f=>f?el("div",{class:"row"},el("div",{class:"main"},el("div",{class:"name"},f.n),el("div",{class:"small muted"},f.p||"")),el("button",{class:"btn sm",type:"button",onclick:()=>{ C.cat=C.cat||{}; C.cat[f.id]=[...bibCats(f),cat]; save(); BIBIX.sucio=true; BUSC.cache=null; abrirDocs(cat); }},"Agregar")):el("div",{class:"note"},"No hay más archivos para agregar."))); }; i2.addEventListener("input",()=>{ qq=i2.value; pz(); }); pz(); abrirSheet("Agregar a «"+catNombre(cat)+"»",el("div",{style:"display:flex;flex-direction:column;gap:10px"},i2,z)); }
  const cuerpo=el("div",{style:"display:flex;flex-direction:column;gap:10px"},el("div",{class:"toolbar"},el("button",{class:"btn sm",type:"button",onclick:agregar},"➕ Agregar de la Biblioteca"),el("button",{class:"btn ghost sm",type:"button",onclick:()=>abrirAsistente("",cat)},"💬 Preguntarle a Gerónimo")),inp,zona);
  pintar(); abrirSheet("📎 Documentos · "+catNombre(cat),cuerpo); bibRevisarNuevos().then(n=>{ if(n>=0&&zona.isConnected) pintar(); }); }
const BIBIX={lista:null,sucio:true};
function chunkLimpio(t){ t=String(t||""); if(t.length<80) return false; const letras=(t.match(/[a-záéíóúñüA-ZÁÉÍÓÚÑÜ]/g)||[]).length; if(letras/t.length<0.62) return false; const ws=t.split(/\s+/).filter(Boolean); if(ws.length<12) return false; const cortas=ws.filter(w=>w.length===1).length/ws.length; if(cortas>0.22) return false; const prom=ws.reduce((a,w)=>a+w.length,0)/ws.length; if(prom<3.2||prom>11) return false; if(/(.)\1{6,}/.test(t)) return false; const vocales=(t.match(/[aeiouáéíóú]/gi)||[]).length; if(vocales/letras<0.28||vocales/letras>0.7) return false; return true; }
function bibChunks(texto,pg){ const out=[]; const pars=String(texto).replace(/\r/g,"").split(/\n{2,}|(?<=[.!?:])\s*\n/).map(x=>x.replace(/\s+/g," ").trim()).filter(x=>x.length>2); let cur="";
  const empuja=()=>{ if(chunkLimpio(cur.trim())) out.push({t:cur.trim(),pg}); cur=""; };
  for(const x of pars){ if(cur.length+x.length>750){ empuja(); } if(x.length>900){ for(let i=0;i<x.length;i+=700){ const z=x.slice(i,i+800); if(chunkLimpio(z)) out.push({t:z,pg}); } } else cur+=(cur?" ":"")+x; } empuja(); return out; }
async function bibExtraer(reg,blob){
  const ext=(reg.n.split(".").pop()||"").toLowerCase(); let ch=[];
  if(ext==="pdf"){ await cargarPDFJS(); const pdf=await pdfjsLib.getDocument({isEvalSupported:false,data:new Uint8Array(await blob.arrayBuffer())}).promise;
    for(let n=1;n<=pdf.numPages&&ch.length<4000;n++){ const pg=await pdf.getPage(n); const tc=await pg.getTextContent(); const por={}; tc.items.filter(i=>i.str.trim()).forEach(i=>{ const y=Math.round(i.transform[5]/4); (por[y]=por[y]||[]).push({t:i.str,x:i.transform[4]}); });
      let txt=""; Object.keys(por).map(Number).sort((a,b)=>b-a).forEach(y=>{ txt+=por[y].sort((a,b)=>a.x-b.x).map(c=>c.t).join(" ")+"\n"; }); ch.push(...bibChunks(txt,n)); } }
  else if(ext==="docx"){ let xml=""; await leerZip(blob,async(nom,b)=>{ xml=await b.text(); },nom=>nom==="word/document.xml"); xml=xml.replace(/<\/w:p>/g,"\n\n").replace(/<w:tab\/>/g," ").replace(/<[^>]+>/g,"").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"'); ch=bibChunks(xml,0); }
  else if(ext==="xlsx"||ext==="xls"||ext==="csv"){ await cargarXLSX(); const u8=new Uint8Array(await blob.arrayBuffer()); const wb=ext==="csv"?XLSX.read(new TextDecoder("utf-8").decode(u8),{type:"string"}):XLSX.read(u8,{type:"array"}); for(const sn of wb.SheetNames){ const t=XLSX.utils.sheet_to_csv(wb.Sheets[sn],{FS:" | "}); ch.push(...bibChunks("Hoja "+sn+"\n\n"+t.split("\n").join("\n\n"),0).slice(0,800)); } }
  else if(/^(txt|md|kml|json)$/.test(ext)){ ch=bibChunks(await blob.text(),0); }
  else return null; return ch.slice(0,4000); }
async function bibIndexar(reg,blob){ try{ if(!blob){ const d=await ADJ.get("bl_"+reg.id); if(!d) return; blob=dataURLaBlob(d); } const ch=await bibExtraer(reg,blob); if(ch===null){ reg.ix=-2; return; }
    if(!ch.length){ reg.ix=-1; return; } await ADJ.put("bi_"+reg.id,JSON.stringify(ch)); reg.ix=ch.length; reg.catTxt=catPorTexto(ch.slice(0,5).map(c=>c.t).join(" ")); BIBIX.sucio=true; }catch(e){ reg.ix=undefined; } }
async function bibIndexarPendientes(prog){ const C=bibCfg(); let n=0; const L=(C.loc||[]).filter(f=>f.ix===undefined&&!bibBloq(C,f)); for(const f of L){ prog&&prog("Leyendo "+f.n+" ("+(++n)+" de "+L.length+")…"); await bibIndexar(f); } save(); return L.filter(f=>f.ix>0).length; }
async function bibIxCargar(){ if(BIBIX.lista&&!BIBIX.sucio) return BIBIX.lista; const out=[]; const vistosIx=new Set(); for(const f of (bibCfg().loc||[])){ if(!(f.ix>0)||bibBloq(bibCfg(),f)) continue; try{ const raw=await ADJ.get("bi_"+f.id); if(!raw) continue; JSON.parse(raw).filter(c=>chunkLimpio(c.t)&&!vistosIx.has(c.t.slice(0,120))&&vistosIx.add(c.t.slice(0,120))).forEach(c=>out.push({cats:bibCats(f),titulo:f.n+(c.pg?" · pág. "+c.pg:""),texto:c.t,fuente:(f.p?f.p+"/":"")+f.n+(c.pg?", pág. "+c.pg:""),tipo:"biblioteca",ref:f.id})); }catch(e){} } BIBIX.lista=out; BIBIX.sucio=false; BUSC.cache=null; return out; }

const BUSC={cache:null,SW:new Set("para como cual cuales cuando donde tiene tienen hace hacer hago hay esta este esto estos entre sobre desde hasta que una uno unos unas los las del con por segun puede pueden puedo debe deben debo hacerle quiero quiere pasa pasar siempre solo solamente despues antes todos todas algun alguna alguno ahora este esta ese esos tambien muy mas menos otra otro otros cada como son era fue ser estar tener dar dan dio dame decime decir ver vez veces cosa cosas".split(" ")),
  canon(t){ t=normBase(t); return t.replace(/\btriple viral\b|\bsrp\b|\bsarampion rubeola paperas\b/g,"tripleviral").replace(/\bhepatitis ([ab])\b/g,"hepatitis$1").replace(/\bfiebre amarilla\b/g,"fiebreamarilla").replace(/\bdoble viral\b/g,"dobleviral").replace(/\bcadena de frio\b/g,"cadenafrio").replace(/\b(salk)\b/g,"ipv").replace(/\b(antigripal|influenza|gripal)\b/g,"gripe").replace(/\b(embarazada|embarazadas|embarazo|embarazos|gestante|gestantes|gestacion|gravida)\b/g,"embarazo").replace(/\b(heladera|heladeras|refrigerador|nevera|freezer)\b/g,"heladera").replace(/\b(papiloma|hpv|vph)\b/g,"vph").replace(/\b(pentavalente|quintuple|quintuples)\b/g,"pentavalente").replace(/\b(neumococo|neumococica|neumococos|prevenar|vcn13|vcn20|vcn)\b/g,"neumococo").replace(/\b(esavi|eventos adversos|evento adverso|efecto adverso|efectos adversos|reaccion adversa)\b/g,"esavi").replace(/\b(dtpa|tdap|triple bacteriana acelular)\b/g,"dtpa"); },
  expandir(c){ const add=[]; if(/\b(perdida|perdio|atrasad\w*|atraso|retraso|plazo|recomenz\w*|reiniciar|empezar|nuevo|vencio|olvido|tarde|incompleto|incompleta|completar|solo le)\b/.test(c)) add.push("atrasado","esquema","puesta","dia","intervalo","reiniciar"); if(/\b(corte|luz|apagon|energia|temperatura|grados)\b/.test(c)) add.push("heladera","cadenafrio","corte","energia"); if(/\b(fiebre|resfrio|tos|moquita|enfermo)\b/.test(c)) add.push("falsa","contraindicacion","fiebre"); if(/\b(frasco|abierto|multidosis)\b/.test(c)) add.push("frascos","abiertos","multidosis"); return add; },
  toks(t){ const out=[]; this.canon(t).split(" ").forEach(w=>{ if(!w||this.SW.has(w)) return; if(w.length<3&&!/\d/.test(w)) return; if(w.length>5&&w.endsWith("es")) w=w.slice(0,-2); else if(w.length>3&&w.endsWith("s")&&!/\d/.test(w)) w=w.slice(0,-1); out.push(w); }); return out; },
  corpus(lib){ const base=[]; const push=(titulo,texto,fuente,tipo,bonus)=>base.push({titulo,texto,fuente,tipo,bonus:bonus||1});
    GUIA.forEach(x=>{ [["Esquema",x.esq],["Contraindicaciones",x.contra],["Precauciones",x.prec],["Intervalos",[x.inter]],["Efectos",[x.efectos]],["Notas",[x.notas]],["Conservación",[x.cons]],["Vía",[x.via&&("Vía "+x.via+". Sitio: "+x.sitio+". Dosis: "+x.dosis+". Aguja: "+x.aguja)]]].forEach(([c,arr])=>(arr||[]).filter(Boolean).forEach(t=>push(x.n+" · "+c+" ("+x.g+")",t,FUENTE_GUIA,"vacuna",1))); });
    GUIA_GENERAL.forEach(([ti,arr])=>arr.forEach(t=>push(ti,t,FUENTE_GUIA+" · "+ti,"tema",1)));
    NORMAS.forEach(x=>x.p.forEach(t=>push(x.t,t,x.fte+(x.f?" ("+x.f.split("-").reverse().join("/")+")":""),"norma",x.f>="2025"?1.12:1)));
    const all=base.concat(lib||[]); let tot=0; const df=new Map();
    all.forEach(d=>{ const tt=this.toks(d.titulo), tx=this.toks(d.texto); d.tf=new Map(); [...tt,...tt,...tx].forEach(w=>d.tf.set(w,(d.tf.get(w)||0)+1)); d.len=tt.length*2+tx.length; tot+=d.len; d.tf.forEach((_,w)=>df.set(w,(df.get(w)||0)+1)); });
    return {docs:all,df,N:all.length,avg:tot/Math.max(1,all.length)}; },
  async buscar(q,max,opt){ opt=opt||{}; const lib=await bibIxCargar(); if(!this.cache) this.cache=this.corpus(lib); const C=this.cache; const qs=[...new Set([...this.toks(q),...this.expandir(this.canon(q))])]; if(!qs.length) return [];
    const k1=1.3,b=.6; const sc=[]; C.docs.forEach(d=>{ let s=0,m=0; qs.forEach(w=>{ const f=d.tf.get(w); if(!f) return; m++; const idf=Math.log(1+(C.N-C.df.get(w)+.5)/(C.df.get(w)+.5)); s+=idf*(f*(k1+1))/(f+k1*(1-b+b*d.len/C.avg)); }); if(s>0){ let bo=d.bonus||1; if(opt.cat){ if(d.tipo==="biblioteca"){ if((d.cats||[]).includes(opt.cat)) bo*=1.7; else if(opt.estricto) return; } else if(opt.estricto) return; } sc.push({d,puntos:s*(1+m/qs.length)*bo}); } });
    sc.sort((a,b)=>b.puntos-a.puntos); const tope=sc.length?sc[0].puntos*0.4:0; const out=[],porTit={},vistos=new Set(); for(const x of sc){ if(x.puntos<tope) break; const k=x.d.texto.slice(0,60); if(vistos.has(k)) continue; if((porTit[x.d.titulo]||0)>=2) continue; vistos.add(k); porTit[x.d.titulo]=(porTit[x.d.titulo]||0)+1; out.push({puntos:Math.round(x.puntos*10)/10,titulo:x.d.titulo,texto:x.d.texto,fuente:x.d.fuente,tipo:x.d.tipo,enCat:!!(opt.cat&&(x.d.cats||[]).includes(opt.cat))}); if(out.length>=(max||8)) break; } return out; }
};
// Pregunta informal con un caso (edad + "solo le dieron las de los N meses"): la app calcula con su calendario qué falta, sin ningún dato de persona.
function casoDeTexto(q){ const n=normBase(q); if(!/\b(nen[ea]|nino|nina|ninos|chic[oa]|bebe|hij[oa]|pibe|adolescente|persona|paciente|adult[oa]|joven)\b/.test(n)) return null;
  let edM=null,m; const reSchedM=/\b(?:de|a|del)\s+los\s+(\d{1,2})\s*mes/; const sched=reSchedM.exec(n);
  m=/\b(?:de|tiene|con|un|una|tenia)\s+(\d{1,2})\s*an[oa]s?\b/.exec(n)||/\b(\d{1,2})\s*an[oa]s?\b/.exec(n); if(m) edM=+m[1]*12+2;
  else { m=/\b(?:de|tiene|con|tenia)\s+(\d{1,3})\s*mes/.exec(n.replace(reSchedM,"")); if(m) edM=+m[1]; }
  if(edM==null) return null; const solo=/\b(solo|solamente|unicamente|nada mas|nomas)\b/.test(n); const ninguna=/\b(ninguna|ninguno|sin vacunas|no tiene vacunas|no recibio|nunca se vacuno|nunca recibio)\b/.test(n);
  if(!ninguna&&!solo&&!sched&&/\b(incompleto|incompleta|atrasad[oa]s?|le faltan|completar|no tiene todas|esquema (?:atrasado|incompleto))\b/.test(n)){ const dd=new Date(hoy); dd.setMonth(dd.getMonth()-edM); const pc={id:"_",apellido:"",nombre:"",nac:iso(dd),aplicadas:{},historial:[],grupos:[],riesgos:[],embarazada:false}; const rr=resumen(pc); const nm=x=>x.vac+" "+x.dosis.split(" (")[0]; const ed1=edM<24?edM+" meses":Math.floor((edM-2)/12)+" años";
    return {pac:null,edad:ed1,hasta:null,txt:"Cálculo del calendario de la app: a los "+ed1+" una persona debería tener aplicadas (si no hay datos de lo que recibió, hay que preguntar): "+(rr.atrasada.concat(rr.pendiente).slice(0,40).map(nm).join("; ")||"todo al día")+". NO se sabe qué recibió: pedí ese dato (carnet) antes de decidir.",lista:[]}; }
  if(!ninguna&&!solo&&!sched&&/\b(que vacunas?|vacunas?\b.*\b(toca|tocan|corresponde|corresponden|ponen|aplican|dan)|calendario)\b/.test(n)){ const rs=CAL.filter(r=>!r.cond&&!r.zona&&r.edad!=null&&(edM<24?r.edad===edM:(r.edad>=Math.floor((edM-2)/12)*12&&r.edad<Math.floor((edM-2)/12)*12+12))); const ed0=edM<24?edM+" meses":Math.floor((edM-2)/12)+" años"; return {pac:null,edad:ed0,hasta:null,txt:"Cálculo del calendario de la app: a los "+ed0+" corresponde: "+(rs.length?rs.map(r=>r.vac+" "+r.dosis.split(" (")[0]).join("; "):"ninguna dosis nueva según las reglas de la app (revisá el calendario por edad)")+".",lista:rs.map(r=>r.vac+" "+r.dosis.split(" (")[0])}; }
  if(!(ninguna||(solo&&sched)||(sched&&/\b(aplicaron|aplico|dieron|recibio|puso|pusieron|vacunaron)\b/.test(n)))) return null;
  const d=new Date(hoy); d.setMonth(d.getMonth()-edM); const pac={id:"_",apellido:"",nombre:"",nac:iso(d),aplicadas:{},historial:[],grupos:[],riesgos:[],embarazada:false};
  const hastaM=ninguna?-1:sched?+sched[1]:null; if(hastaM!=null&&hastaM>=0) CAL.forEach(r=>{ if(r.edad!=null&&r.edad<=hastaM&&!r.cond&&!r.zona){ const f=new Date(d); f.setMonth(f.getMonth()+r.edad); f.setDate(f.getDate()+5); pac.aplicadas[r.id]=iso(f); } });
  const r=resumen(pac); const nom=x=>x.vac+" "+x.dosis.split(" (")[0]; const ed=edM<24?edM+" meses":Math.floor(edM/12)+" años";
  const txt="Cálculo del calendario de la app para el caso: persona de "+ed+", "+(hastaM>=0?"con aplicadas las dosis del calendario hasta los "+hastaM+" meses":"sin ninguna dosis registrada")+". ATRASADAS: "+(r.atrasada.length?r.atrasada.slice(0,30).map(nom).join("; "):"ninguna")+". LE TOCAN AHORA: "+(r.pendiente.length?r.pendiente.slice(0,30).map(nom).join("; "):"ninguna")+".";
  return {pac,txt,edad:ed,hasta:hastaM}; }
function chatLocal(q,n){
  const dni=(q.match(/\b\d{7,8}\b/)||[])[0]; let pac=dni?S.pacientes.find(p=>p.dni===dni):null;
  if(!pac&&/(paciente|falta|le toca|ficha|alumno|de )/.test(n)){ const ws=n.split(" ").filter(w=>w.length>=4&&!["vacunas","vacuna","falta","faltan","paciente","tiene","toca","alumno","ficha","cuales","quien","sobre","para"].includes(w));
    const ap=p=>norm(p.apellido||"").split(" "); pac=S.pacientes.find(p=>!p.ejemplo&&ws.some(w=>ap(p).includes(w)))||S.pacientes.find(p=>ws.some(w=>ap(p).includes(w))); }
  if(pac){ casoAnonimo=anonCaso(pac); return {nodos:respuestaPaciente(pac),loc:true,caso:true}; }
  const cm=comandosHark(q,n); if(cm) return {nodos:cm,loc:true};
  const cr=cruceHark(q,n); if(cr) return {nodos:cr,loc:true};
  const hk=herramientasHark(q,n); if(hk) return {nodos:hk,loc:!(STOCK_RE.test(n)||/\bcampan\w*/.test(n)||TURNOS_RE.test(n))};
  return null; }
function historialParaIA(ex){ const out=[]; chatHistory.filter(m=>m!==ex&&!m.loc&&!m.pend&&m.t&&!datosPersonales(m.t)).slice(-6).forEach(m=>{ const t=m.t.slice(0,700); const u=out[out.length-1]; if(u&&u.r===m.r) u.t+="\n"+t; else out.push({r:m.r,t}); }); while(out.length&&out[0].r!=="u") out.shift(); return out; }
async function fragmentosPara(q){ const ult=[...chatHistory].reverse().find(m=>m.r==="u"&&!m.loc); const ampliada=q.split(/\s+/).length<6&&ult?q+" "+ult.t:q; const catQ=catDePregunta(q), cat=catQ||CAT_CTX; let cand=[]; try{ if(catQ){ cand=await BUSC.buscar(ampliada,40,{cat:catQ,estricto:true}); } if(!cand.length) cand=await BUSC.buscar(ampliada,40,{cat}); }catch(e){ return buscarBase(ampliada,6); }
  const base=cand.filter(x=>x.tipo!=="biblioteca"), lib=cand.filter(x=>x.tipo==="biblioteca"); const topB=base.length?base[0].puntos:0;
  const out=base.slice(0,catQ&&lib.length?2:4); const minLib=Math.max(topB*(cat?0.45:0.7),6); const porDoc={}; for(const x of lib){ if(out.length>=(cat?8:7)) break; if(x.puntos<minLib) break; const d=x.fuente.split(", pág")[0]; if((porDoc[d]||0)>=(x.enCat?2:1)) continue; porDoc[d]=(porDoc[d]||0)+1; out.push(x); }
  let tot=0; return out.filter(x=>{ x.texto=x.texto.slice(0,600); tot+=x.texto.length; return tot<=3800; }); }
function burbuja(m){ const d=el("div",{class:"hk-m "+(m.r==="u"?"hk-u":"hk-a")+(m.loc?" hk-loc":"")});
  if(m.pend){ d.append(el("div",{class:"hk-pens"},"Pensando",el("span",{class:"hk-pt"},"."),el("span",{class:"hk-pt"},"."),el("span",{class:"hk-pt"},".")),m.t?el("div",{class:"hk-txt"},m.t):null,el("button",{class:"btn ghost sm",type:"button",onclick:()=>{ try{ if(GEM_AC){ GEM_AC.cancelado=true; GEM_AC.abort(); } }catch(e){} }},"Parar")); return d; }
  if(m.nodos) d.append(...m.nodos.filter(Boolean)); else d.append(el("div",{class:"hk-txt"},m.t));
  if(m.pie) d.append(el("div",{class:"small muted",style:"margin-top:6px"},m.pie));
  if(m.contrastar&&m.r==="a"&&!m.pend){ const w=m.web; d.append(!w?el("button",{class:"btn ghost sm",type:"button",style:"margin-top:8px;min-height:44px",title:"Hace 1 consulta extra a Google",onclick:()=>contrastarWeb(m)},"🌐 Contrastar con la web (SAVE, Ministerio, OPS, CDC)"):w.pend?el("div",{class:"small muted",style:"margin-top:8px"},"🌐 Buscando en la web…"):w.err?el("div",{class:"note",style:"margin-top:8px"},el("div",{style:"white-space:pre-wrap"},w.err),el("div",{class:"small",style:"margin-top:6px"},"Para contrastar a mano: ",...[["SAVE","https://save.org.ar/"],["Ministerio de Salud de la Nación","https://www.argentina.gob.ar/salud"],["Marco Vacunas","https://www.marco.care/"],["OPS","https://www.paho.org/es"]].flatMap(([t,u],i)=>[i?" · ":"",el("a",{href:u,target:"_blank",rel:"noopener noreferrer"},t+" ↗")]))):el("div",{class:"card",style:"margin-top:8px"},el("b",{},"🌐 Contraste con la web"),el("div",{class:"hk-txt",style:"white-space:pre-wrap;margin-top:4px"},w.t),w.fuentes&&w.fuentes.length?el("div",{class:"small",style:"margin-top:6px"},"Fuentes que encontró Google: ",...w.fuentes.slice(0,5).flatMap((f,i)=>[i?" · ":"",el("a",{href:f.uri,target:"_blank",rel:"noopener noreferrer"},f.title||"enlace")])):el("div",{class:"small muted",style:"margin-top:6px"},"Google no devolvió enlaces de fuentes: confirmá en el manual."),el("div",{class:"small muted",style:"margin-top:6px"},w.pie))); }
  if(m.loc&&m.r==="a") d.append(el("div",{class:"small muted",style:"margin-top:4px"},"🔒 Resuelto en este celular. No se manda a la IA ni queda guardado en el historial."));
  return d; }
async function contrastarWeb(m){ if(chatOcupado){ toast("Esperá que termine la respuesta"); return; } const ctx=m.contrastar||{}; m.web={pend:true}; chatActualizar(m); chatOcupado=true;
  const op={razonar:true,web:true,soloWeb:true,max:1200,sistema:SIS_WEB,extra:"",revisar:[ctx.q]}; /* el filtro de fechas/números se aplica a lo que escribió la persona; la respuesta de la IA lleva fechas de circulares (no son de pacientes), pero igual pasa por el escudo de nombres, DNI, domicilio y fechas de nacimiento cargados en la app */ const pre="PREGUNTA DEL VACUNADOR: "+ctx.q+"\n\nRESPUESTA BASADA EN LAS NORMATIVAS Y CIRCULARES LOCALES (a contrastar):\n"+String(m.t||"").slice(0,1800)+"\n\nBuscá en la web y contrastá.";
  try{ const a=await preguntarIA(pre,op); m.web={t:a.replace(/\*\*/g,"").replace(/^\s*\*\s/gm,"• ").trim(),fuentes:op.fuentes||[],pie:"⚙ Motor: Gemini «"+(op.usado||"?")+"» con búsqueda web · Puede equivocarse: lo médico lo confirma un profesional."}; }
  catch(e){ m.web={err:(e&&(e.web||/privacidad/.test(e.message))?e.message:"La búsqueda en la web no está disponible ahora"+(e&&e.local?" ("+String(e.message).split("Motivo:")[1].trim().split("\n")[0]+")":"")+". Te dejo la respuesta de arriba, basada en las normativas.")}; }
  chatOcupado=false; chatActualizar(m); gemEstadoPintar(); }
function chatPintar(){ if(!chatVista||!chatVista.isConnected&&!chatVista.parentNode) return; chatVista.replaceChildren(...chatHistory.map(m=>{ m.vista=burbuja(m); return m.vista; })); chatBajar(); }
function chatBajar(){ const l=chatVista&&chatVista.lastElementChild; if(l){ try{ l.scrollIntoView({block:"end",behavior:"smooth"}); }catch(e){ l.scrollIntoView(); } } }
function chatAgregar(m){ m.id=uid(); chatHistory.push(m); if(chatVista){ m.vista=burbuja(m); chatVista.append(m.vista); chatBajar(); } return m; }
function chatActualizar(m){ if(m.vista&&chatVista&&chatVista.contains(m.vista)){ const nv=burbuja(m); m.vista.replaceWith(nv); m.vista=nv; chatBajar(); } }
function textoDeNodos(ns){ return ns.filter(Boolean).map(x=>(x.textContent||"").replace(/\s+\n/g,"\n").trim()).filter(Boolean).join("\n").slice(0,1400); }

function calendarioTexto(){ const nom=id=>{ const r=CAL.find(x=>x.id===id); return r?r.vac+" "+r.dosis.split(" (")[0]:id; };
  return "CALENDARIO DE LA APP (reglas con las que se calcula lo atrasado; edades en meses cumplidos):\n"+CAL.map(r=>"- "+r.vac+" "+r.dosis+": recomendada a los "+r.edad+" m"+(r.max!=null?", hasta "+r.max+" m":"")+(r.maxDias!=null?", hasta "+r.maxDias+" días de vida":"")+(r.tras?"; mínimo "+r.tras.map(([id,d])=>d+" días después de "+nom(id)).join(" y "):"")+(r.minDias?"; edad mínima "+r.minDias+" días":"")+(r.cond?"; solo si "+r.cond:"")+(r.nacidoDesde?"; nacidos desde "+r.nacidoDesde:"")).join("\n"); }
const REGLAS_ATRASO="REGLAS GENERALES DE ESQUEMAS ATRASADOS (Manual 2025): un esquema interrumpido NO se reinicia: se completa con las dosis que faltan respetando los intervalos mínimos entre dosis; no hay intervalo máximo. Se pueden aplicar varias vacunas el mismo día en sitios distintos (las vivas atenuadas inyectables el mismo día o separadas por 28 días). Las dosis aplicadas antes de la edad mínima o con intervalo menor al mínimo no cuentan. Lo que no esté en el calendario o en los fragmentos hay que confirmarlo.";
async function chatEnviar(q){
  q=String(q||"").trim(); if(!q) return; const n=norm(q);
  const loc0=chatLocal(q,n);
  // 1) Persona / visita / cruce / comando: solo local
  if(loc0){ chatAgregar({r:"u",t:q,loc:loc0.loc}); const nodos=loc0.nodos.filter(Boolean);
    chatAgregar({r:"a",t:loc0.loc?"":textoDeNodos(nodos),nodos,loc:loc0.loc,pie:loc0.caso&&casoAnonimo?"Si querés, ahora preguntame algo técnico sobre este caso (por ejemplo «¿qué contraindicaciones tiene la primera dosis que le falta?»): a la IA solo le paso la edad y las vacunas que faltan, sin nombre ni DNI.":""}); chatGuardar(); return; }
  // 2) Duda general: la IA razona con el calendario de la app + fragmentos de la base y la Biblioteca; si no se puede, respondo con lo que encuentro
  const motivo=datosPersonales(q); const c=gemConfig(); const um=chatAgregar({r:"u",t:q,loc:!!motivo});
  const caso=motivo?null:casoDeTexto(q); const rapido=()=>{ const nodos=(caso&&caso.pac?respuestaPaciente(caso.pac).filter(x=>x&&!(x.tagName==="DIV"&&x.className==="toolbar")):caso?[el("div",{class:"hk-txt"},caso.txt.replace("Cálculo del calendario de la app: ",""))]:responder(q)).filter(Boolean); return nodos; };
  let frag0=motivo?[]:await fragmentosPara(q).catch(()=>[]); if(caso&&caso.lista) frag0=frag0.filter(f=>f.tipo==="biblioteca"||/atrasad|puesta al d|reinici|interrump/i.test(f.titulo+" "+f.texto));
  const nodosFrag0=()=>{ if(!frag0.length) return el("div",{class:"note"},"No encontré documentos relacionados."); return el("div",{class:"card",style:"margin-top:6px"},el("div",{class:"small muted"},"Son textos sueltos de las normas y de la Biblioteca que se parecen a tu pregunta; pueden no responderla."),...frag0.slice(0,4).map(f=>el("div",{style:"margin-top:6px"},el("div",{class:"hk-txt"},f.texto),el("div",{class:"small muted"},"📖 "+f.fuente)))); };
  const nodosFrag=()=>{ if(!frag0.length||caso) return null; return el("div",{class:"card",style:"margin-top:6px"},el("b",{},"Esto encontré en los documentos:"),...frag0.slice(0,4).map(f=>el("div",{style:"margin-top:6px"},el("div",{class:"hk-txt"},f.texto),el("div",{class:"small muted"},"📖 "+f.fuente)))); };
  const botonDocs=()=>{ if(!frag0.length) return null; const caja=el("div",{}); const b=el("button",{class:"btn ghost sm",type:"button",style:"margin-top:6px",onclick:()=>{ if(caja.childElementCount){ caja.replaceChildren(); b.textContent="📖 Ver documentos relacionados"; return; } const n=nodosFrag0(); caja.append(n); b.textContent="Ocultar documentos"; }},"📖 Ver documentos relacionados"); return el("div",{},b,caja); };
  const claveFalta=()=>el("div",{class:"note bad"},"⚠ Falta la clave de Gemini: por eso no puedo razonar la respuesta y te muestro lo que encuentro en los documentos y en las reglas. ",el("button",{class:"btn sm",type:"button",onclick:()=>{ cerrarSheet(); setTab("datos"); setTimeout(()=>document.querySelector("#gem-card")?.scrollIntoView(),80); }},"Cargar la clave de Gemini"));
  const local=(aviso,nodosAviso,motor)=>{ const nodos=rapido(); const nf=botonDocs(); const base=caso||!frag0.length?nodos:[]; chatAgregar({r:"a",pie:"⚙ Motor: BOT SIN IA — "+(motor||"sin motivo"),t:textoDeNodos(base)||(frag0[0]?frag0[0].texto:""),nodos:[nodosAviso||(aviso?el("div",{class:"note"},aviso):null),...(caso?[el("div",{class:"note"},"Esto calcula el calendario de la app para el caso ("+caso.edad+"):")]:[]),...base,nf].filter(Boolean),loc:!!motivo}); if(!caso&&!frag0.length&&!motivo){ try{ const L=S.ajustes.sinRespuesta||[]; if(!L.some(x=>x.q===q.slice(0,200))){ S.ajustes.sinRespuesta=[...L,{f:iso(hoy),q:q.slice(0,200)}].slice(-60); save(true); } }catch(e){} } chatGuardar(); };
  if(motivo){ local("No se la mandé a la IA: "+motivo+". Respondo con lo que tengo en el celular.",null,"bloqueo de privacidad ("+motivo+")"); return; }
  if(!c.key){ local("",claveFalta(),"falta la clave de Gemini en este celular"); return; }
  if(navigator.onLine===false){ local("Sin internet: respondo con las reglas y los documentos del celular.",null,"sin internet"); return; }
  const frag=frag0.slice(0,4).map(f=>Object.assign({},f,{texto:String(f.texto||"").slice(0,800)})); const hist=historialParaIA(um); const sinHist=hist;
  const catP=catDePregunta(q)||CAT_CTX; const prompt="PREGUNTA ACTUAL DEL VACUNADOR (puede ser informal o tener errores de tipeo): "+q+"\n\n"+(catP?"El vacunador consulta desde la sección «"+catNombre(catP)+"»: priorizá los fragmentos de documentos de esa sección.\n\n":"")+(caso?caso.txt+"\n\n":"")+calendarioTexto()+"\n\n"+REGLAS_ATRASO+"\n\n"+(frag.length?"FRAGMENTOS DE LOS DOCUMENTOS (base de normativas del vacunatorio y Biblioteca; citá la fuente de lo que uses):\n"+frag.map((f,i)=>"["+(i+1)+"] "+f.titulo+": "+f.texto+" (Fuente: "+f.fuente+")").join("\n"):"No hay fragmentos de los documentos para esta pregunta: usá solo el calendario y las reglas de arriba y decí claramente qué no podés confirmar.")+(casoAnonimo&&!caso?"\n\nCaso anónimo consultado antes en el celular (sin identidad): "+casoAnonimo:"");
  const extra="\n\nSos un asistente que RAZONA para un vacunador. Pensá paso a paso: 1) edad o grupo de la persona; 2) qué corresponde a esa edad según el calendario de arriba; 3) qué recibió (lo que dice la pregunta y el cálculo de la app); 4) qué falta o está atrasado; 5) cómo completar: dosis, intervalos mínimos, qué se puede dar el mismo día, sin reiniciar el esquema; 6) excepciones o precauciones de los fragmentos. FORMATO de la respuesta, en español simple y corto: empezá con «Conclusión:» (1 a 3 líneas con lo que hay que hacer), después «Detalle:» con una lista corta (vacuna, dosis, intervalo) y al final «Fuente:» con los documentos usados (ej.: Manual 2025, Circular N° 7/2026). Si falta un dato clave para decidir (por ejemplo qué vacunas ya recibió, la edad exacta, si está embarazada o inmunosuprimida), hacé UNA repregunta corta y mientras tanto decí lo que sí se puede afirmar. Basate solo en el calendario, las reglas y los fragmentos; si algo no está, escribí «No lo encuentro en los documentos cargados» y sugerí confirmarlo en el Manual 2025 o con el nivel superior. No inventes dosis, edades ni intervalos. Tené en cuenta la charla anterior. Nunca pidas ni uses nombres, DNI ni datos de personas.";
  const am=chatAgregar({r:"a",t:"",pend:true}); chatOcupado=true;
  try{ const op={razonar:true,web:false,preguntaMin:"PREGUNTA DEL VACUNADOR: "+q+(caso?"\n\n"+caso.txt:""),sistemaMin:"Sos Gerónimo, asistente del vacunatorio del Centro de Salud N° 41 (Tres Cerritos, Salta, Argentina). Respondé en español rioplatense, corto y claro, para un vacunador. Basate en el Manual de Vacunación de Salta 2025 y el Calendario Nacional; si te dan un cálculo del calendario de la app, usalo. Formato: «Conclusión:» (1 a 3 líneas), «Detalle:» (lista corta) y «Fuente:». Si no estás seguro, decilo y recomendá confirmar en el manual. No des diagnósticos individuales.",max:(caso?1500:900),sistema:undefined,extra,historial:sinHist,libre:[calendarioTexto(),REGLAS_ATRASO,caso?caso.txt:"",...frag.filter(f=>f.tipo!=="biblioteca").map((f,i)=>"["+(frag.indexOf(f)+1)+"] "+f.titulo+": "+f.texto+" (Fuente: "+f.fuente+")")],progreso:tx=>{ am.t=tx.replace(/\*\*/g,"").replace(/^\s*\*\s/gm,"• "); chatActualizar(am); }};
    op.revisar=[q,...sinHist.map(h=>h.t)]; const a=await preguntarIA(prompt,op); am.pend=false; am.t=a.replace(/\*\*/g,"").replace(/^\s*\*\s/gm,"• ").trim();
    const fuentes=[...new Set(frag.map(f=>f.fuente.replace(/, pág\. \d+/,"")))].slice(0,4);
    am.pie="⚙ Motor: Gemini «"+(op.usado||"?")+"» · 🧠 razonó con el calendario de la app"+(frag.length?" y "+frag.length+" fragmentos":"")+(op.aviso?" · "+op.aviso:"")+(fuentes.length?" · 📖 "+fuentes.join(" · "):"")+" · Lo médico lo confirma un profesional."; am.contrastar={q:q};
    if(caso&&caso.pac) am.nodos=[el("div",{class:"hk-txt"},am.t),el("details",{},el("summary",{class:"small",style:"cursor:pointer;padding:6px 0"},"Ver el cálculo del calendario"),...respuestaPaciente(caso.pac).filter(x=>x&&!(x.tagName==="DIV"&&x.className==="toolbar")).filter(Boolean))];
  }catch(e){ am.pend=false; am.pie="⚙ BOT LOCAL (sin IA) — "+(e&&e.local?"Gemini no disponible ("+e.tipo+")":"falló Gemini"+(e&&e.tecnico?" ("+e.tecnico+")":"")); const nodos=rapido(); am.nodos=[el("div",{class:e&&e.local?"note":"note bad",style:"white-space:pre-wrap"},(e&&e.local?"":"⚠ ")+((e&&e.message)||"No pude consultar a la IA.")),...(caso?[el("div",{class:"note"},"Esto calcula el calendario de la app para el caso ("+caso.edad+"):"),...nodos]:[botonDocs()])].filter(Boolean); am.t=textoDeNodos(am.nodos); }
  chatOcupado=false; gemEstadoPintar(); chatActualizar(am); chatGuardar(); }
function abrirAsistente(pre,cat){ CAT_CTX=cat||categoriaActual();
  const c=el("div",{style:"display:flex;flex-direction:column;gap:10px"});
  const q=el("input",{type:"text",id:"as-q",placeholder:"Escribí tu pregunta…",style:"min-height:48px;flex:1",enterkeyhint:"send",autocomplete:"off"});
  const msgs=el("div",{class:"hk-msgs",id:"as-res"}); chatVista=msgs;
  const enviar=t=>{ const v=String(t==null?q.value:t).trim(); if(!v) return; if(chatOcupado){ toast("Esperá que termine la respuesta (o tocá Parar)"); return; } q.value=""; chatEnviar(v); };
  const form=el("form",{class:"hk-form"},q,el("button",{class:"btn",type:"submit"},"Enviar"));
  form.addEventListener("submit",e=>{ e.preventDefault(); enviar(); });
  const rap=(t,txt)=>el("button",{class:"btn ghost sm",type:"button",style:"min-height:44px",onclick:()=>enviar(txt)},t);
  const caso=()=>casoAnonimo?el("div",{class:"small muted"},"🧩 Caso anónimo listo para la IA: "+casoAnonimo+" ",el("button",{class:"btn ghost sm",type:"button",onclick:()=>{ casoAnonimo=""; toast("Caso borrado"); }},"Quitar")):null;
  c.append(el("div",{class:"small gem-estado",style:"font-weight:700"},gemEstado().t),el("p",{class:"small muted",style:"margin:0"},"Soy Gerónimo. Charlá conmigo como en un chat: preguntame lo que quieras y repreguntá. Para dudas de vacunas uso la IA (Gemini) con el manual y las circulares; si preguntás por un paciente o una visita lo resuelvo solo en este celular, sin mandar nada a internet."),
    el("div",{class:"toolbar"},rap("📋 Resumen del día","resumen del día"),rap("📉 Qué falta en stock","qué falta en stock"),rap("📝 Pendientes de hoy","pendientes de hoy"),el("button",{class:"btn ghost sm",type:"button",style:"min-height:44px",onclick:abrirReglasHark},"⚙ Reglas / Memoria")),
    el("details",{},el("summary",{class:"small",style:"cursor:pointer;padding:6px 0"},"Más herramientas y preguntas frecuentes"),el("div",{style:"display:flex;flex-direction:column;gap:8px;margin-top:6px"},
      el("div",{class:"chips"},PREG_FREC.map(t=>el("button",{class:"chip",type:"button",style:"cursor:pointer;border:0;background:var(--accent-soft);color:var(--accent);padding:6px 10px;white-space:normal;text-align:left",onclick:()=>{ if(t.includes("(escribí")){ q.value="¿Qué le falta a "; q.focus(); return; } enviar(t); }},t))),
      el("button",{class:"btn ghost",type:"button",onclick:calculadoraEsquema},"🧮 Calculadora de esquema (qué está atrasado)"),el("button",{class:"btn ghost",type:"button",style:"min-height:48px",onclick:abrirNormas},"📚 Normativas y circulares ("+NORMAS.length+")"),el("button",{class:"btn ghost",type:"button",style:"min-height:48px",onclick:abrirGemini},"✨ Consulta con IA (Gemini)"),el("button",{class:"btn ghost",type:"button",onclick:()=>abrirGuia()},"📖 Ver la Guía de vacunas completa"),
      (S.ajustes.sinRespuesta||[]).length?el("button",{class:"btn ghost sm",type:"button",onclick:async()=>{ const t=S.ajustes.sinRespuesta.map(x=>x.f+" · "+x.q).join("\n"); try{ await navigator.clipboard.writeText(t); toast("Copiado. Pegalo en el chat para que lo aprenda"); }catch(e){ guardarArchivo("preguntas_sin_respuesta.txt",t,"text/plain"); } }},"Copiar las "+S.ajustes.sinRespuesta.length+" preguntas que no supe responder"):null,
      el("button",{class:"btn ghost sm",type:"button",onclick:()=>{ if(chatOcupado){ toast("Esperá que termine la respuesta"); return; } chatBorrar(); chatPintar(); toast("Charla borrada"); }},"🗑 Borrar la charla"))),
    el("div",{class:"toolbar",style:"justify-content:flex-end"},(()=>{ const b=el("button",{class:"btn ghost sm",type:"button",style:"min-height:44px"},"🗑 Nueva conversación"); let t=null; b.onclick=()=>{ if(chatOcupado){ toast("Esperá que termine la respuesta (o tocá Parar)"); return; } if(!b.dataset.s){ b.dataset.s="1"; b.textContent="Tocá de nuevo para borrar todo"; t=setTimeout(()=>{ delete b.dataset.s; b.textContent="🗑 Nueva conversación"; },3500); return; } clearTimeout(t); chatBorrar(); chatHistory.push({id:uid(),r:"a",t:"",nodos:resumenDiaNodos().filter(Boolean),loc:true}); chatPintar(); delete b.dataset.s; b.textContent="🗑 Nueva conversación"; toast("Conversación nueva: se borró lo anterior"); }; return b; })()),
    CAT_CTX?el("div",{class:"small muted",id:"cat-chip"},"📎 Priorizo los documentos de «"+catNombre(CAT_CTX)+"». Escribí «dentro de stock…» para usar solo esa sección. ",el("button",{class:"btn ghost sm",type:"button",onclick:()=>{ CAT_CTX=""; $("#cat-chip")?.remove(); }},"Quitar")):null,
    msgs,...(casoAnonimo?[caso()]:[]),form);
  [...c.childNodes].forEach(n=>{ if(n.nodeType===3&&n.textContent==="null") n.remove(); });
  if(!chatHistory.length){ const nd=resumenDiaNodos().filter(Boolean); chatHistory.push({id:uid(),r:"a",t:"",nodos:nd,loc:true}); }
  abrirSheet("🪶 Gerónimo · asistente del vacunatorio",c); chatPintar();
  if(pre) enviar(pre); else setTimeout(()=>{ q.focus(); },100);
}

function verGuiaRapida(g){ const x=guiaDe(g); if(!x){ toast("No hay ficha para esa vacuna"); return; }
  const fondo=el("div",{class:"hoja-fondo"}); const cerrar=()=>fondo.remove();
  fondo.append(el("div",{class:"hoja",style:"max-height:85vh;overflow:auto"},fichaGuia(x),el("button",{class:"btn",type:"button",onclick:cerrar},"Cerrar")));
  fondo.addEventListener("click",e=>{ if(e.target===fondo) cerrar(); }); document.body.append(fondo); }
function faltaPrevia(p,rule){ if(rule.tipo||rule.cond) return null; const idx=CAL.indexOf(rule); const ap=p.aplicadas||{};
  const prev=CAL.slice(0,idx).filter(r=>r.vac===rule.vac&&!r.tipo&&!r.cond&&!r.zona&&!ap[r.id]&&!(r.cubiertoPor&&r.cubiertoPor.some(k=>ap[k]))&&["atrasada","pendiente"].includes(estadoDosis(p,r).e));
  return prev.length?prev.map(r=>r.dosis).join(", "):null; }
function ultimoRegistro(p,id){ const h=(p.historial||[]).filter(x=>x.dosis===id).sort((a,b)=>a.fecha<b.fecha?1:-1); return h[0]||null; }
function recalcular(p,id){ const h=(p.historial||[]).filter(x=>x.dosis===id).sort((a,b)=>a.fecha<b.fecha?1:-1); p.aplicadas=p.aplicadas||{}; if(h[0]) p.aplicadas[id]=h[0].fecha; else delete p.aplicadas[id]; }
function registrarAplicacion(p,rule){
  p.historial=p.historial||[];
  const editando = !rule.tipo && (p.aplicadas||{})[rule.id];
  let r = editando ? ultimoRegistro(p,rule.id) : null;
  if(editando && !r){ r={rid:uid(),dosis:rule.id,fecha:p.aplicadas[rule.id],lote:"",vacunador:"",lugar:"",obs:"",esavi:false}; p.historial.push(r); }
  const v=r||{fecha:iso(hoy),lote:"",vacunador:S.ajustes.vacunador||"",lugar:S.ajustes.lugar||"Vacunatorio",establecimiento:S.ajustes.establecimiento||estDefault(),condicion:condSugerida(p,rule),obs:"",esavi:false};
  const previa=faltaPrevia(p,rule);
  const act=lotesActivos(rule.vac,v.fecha);
  const lotes=[...new Set([...act.map(x=>x.l.lote),...S.pacientes.flatMap(x=>(x.historial||[])).filter(h=>{const rr=regla(h.dosis); return rr&&rr.vac===rule.vac&&h.lote;}).map(h=>h.lote)])];
  if(!r && !v.lote && act.length) v.lote=act[0].l.lote;
  const form=el("form",{class:"form card"},
    el("div",{class:"full"},el("b",{},rule.vac)," · "+rule.dosis,el("div",{class:"small muted"},nombreCompleto(p)+(docTxt(p)?" · "+docTxt(p):""))),
    previa? el("div",{class:"full note",style:"background:var(--warn-soft);color:var(--warn)"},"Atención: no figura aplicada la dosis anterior ("+previa+"). Revisá el carnet antes de registrar."):null,
    el("div",{class:"full note",id:"a-temprano",hidden:true,style:"background:var(--bad-soft);color:var(--bad)"}),
    el("label",{},"Fecha de aplicación",el("input",{type:"date",id:"a-fecha",required:true,max:iso(hoy),value:v.fecha,oninput:e=>{form.querySelector("#a-edad").textContent="Edad a esa fecha: "+edadTexto(edadMeses(p.nac,parseISO(e.target.value)||hoy));}}),el("span",{id:"a-edad",class:"small"},"Edad a esa fecha: "+edadTexto(edadMeses(p.nac,parseISO(v.fecha)||hoy)))),
    el("label",{},"Condición / motivo",selCondicion("a-condicion",v.condicion||condSugerida(p,rule),p)),
    el("label",{class:"full"},"Establecimiento",el("input",{id:"a-establecimiento",value:v.establecimiento||S.ajustes.establecimiento||estDefault()})),
    el("label",{},"Lote",el("input",{id:"a-lote",value:v.lote,list:"lotes-list",autocapitalize:"characters"})),
    el("datalist",{id:"lotes-list"},lotes.map(l=>el("option",{value:l}))),
    act.length? el("div",{class:"full small muted"},"En stock: "+act.map(x=>x.l.lote+" ("+x.e.st+" dosis, vence "+fmt(x.l.vence)+")").join(" · ")) : ((S.lotes||[]).length? el("div",{class:"full small",style:"color:var(--warn)"},"No hay lotes de "+rule.vac+" con stock cargado."):null),
    el("label",{},"Vacunador/a",el("input",{id:"a-vacunador",value:v.vacunador})),
    el("label",{},"Lugar",el("select",{id:"a-lugar"},LUGARES.map(l=>el("option",{value:l,selected:v.lugar===l},l)))),
    el("label",{class:"full"},"Observaciones",el("textarea",{id:"a-obs",rows:2},v.obs||"")),
    el("label",{class:"check full"},el("input",{type:"checkbox",id:"a-esavi",checked:!!v.esavi}),"Hubo un efecto adverso (ESAVI). Recordá notificarlo por la vía oficial."),
    el("div",{class:"full toolbar"},
      el("button",{class:"btn",type:"submit"},"Guardar"),
      editando? el("button",{class:"btn danger",type:"button",onclick:()=>{ if(!soloAdmin("quitar vacunas ya registradas")) return; p.historial=p.historial.filter(x=>x!==r); recalcular(p,rule.id); save(); toast("Registro quitado"); abrirPaciente(p.id); }},"Quitar esta vacuna") : null));
  form.addEventListener("submit",e=>{
    e.preventDefault();
    const g=k=>form.querySelector("#a-"+k);
    const nuevo={rid:r?r.rid:uid(),dosis:rule.id,fecha:g("fecha").value,lote:g("lote").value.trim().toUpperCase(),vacunador:g("vacunador").value.trim(),lugar:g("lugar").value,establecimiento:g("establecimiento").value.trim(),condicion:g("condicion").value,obs:g("obs").value.trim(),esavi:g("esavi").checked};
    if(!nuevo.fecha){ toast("Poné la fecha"); return; }
    const temprano=avisoTemprano(p,rule,nuevo.fecha);
    if(temprano&&!form.dataset.okTemprano){ form.dataset.okTemprano="1"; const box=form.querySelector("#a-temprano"); if(box){ box.hidden=false; box.textContent=temprano+" Revisalo. Si es correcto, tocá Guardar otra vez."; } toast("Atención: revisá el aviso en rojo"); return; }
    const lt=(S.lotes||[]).find(l=>l.vacuna===rule.vac&&l.lote===nuevo.lote);
    if(lt&&lt.vence&&lt.vence<nuevo.fecha&&!form.dataset.okVencido){ form.dataset.okVencido="1"; toast("Atención: ese lote estaba VENCIDO en esa fecha. Tocá Guardar otra vez para confirmar."); return; }
    if(r) Object.assign(r,nuevo); else p.historial.push(nuevo);
    recalcular(p,rule.id);
    S.ajustes.vacunador=nuevo.vacunador; S.ajustes.lugar=nuevo.lugar; S.ajustes.establecimiento=nuevo.establecimiento;
    save(); toast("Vacuna registrada"); abrirPaciente(p.id);
  });
  if(!editando) form.prepend(botonCarga({paciente:p.id,alTerminar:()=>abrirPaciente(p.id)},"📥 Cargar vacunas de este paciente desde foto o archivo"));
  abrirOverlay(editando?"Editar aplicación":"Registrar aplicación",form);
}
let FECHA_REG=null;
function cardRegistroDia(v){
  FECHA_REG=FECHA_REG||iso(hoy);
  const filas=[];
  S.pacientes.forEach(p=>(p.historial||[]).forEach(h=>{ if(h.fecha===FECHA_REG){ const r=regla(h.dosis); filas.push({p,h,r}); } }));
  filas.sort((a,b)=>nombreCompleto(a.p).localeCompare(nombreCompleto(b.p)));
  const porVac={}; filas.forEach(f=>{ const k=f.r?f.r.vac:f.h.dosis; porVac[k]=(porVac[k]||0)+1; });
  const card=el("div",{class:"card",id:"reg-dia"},el("h3",{},"Registro del día"),
    el("label",{class:"small muted",style:"display:flex;flex-direction:column;gap:4px"},"Día",el("input",{type:"date",id:"reg-fecha",value:FECHA_REG,max:iso(hoy),onchange:e=>{FECHA_REG=e.target.value||iso(hoy);render();}})),
    el("div",{class:"chips"},el("span",{class:"chip ex"},filas.length+" dosis aplicadas"),Object.entries(porVac).map(([k,n])=>el("span",{class:"chip"},k+": "+n))));
  if(filas.length){
    card.append(el("div",{class:"tbl-wrap"},el("table",{},el("tr",{},["Paciente","DNI","Vacuna","Dosis","Lote","Vacunador/a","Lugar"].map(h=>el("th",{},h))),
      filas.map(f=>el("tr",{},[nombreCompleto(f.p),f.p.dni,f.r?f.r.vac:f.h.dosis,f.r?f.r.dosis:"",f.h.lote,f.h.vacunador,f.h.lugar].map(x=>el("td",{},x||"—")))))));
    card.append(el("div",{class:"toolbar"},el("button",{class:"btn ghost sm",onclick:()=>exportarFilas(filas.map(f=>({Fecha:fmt(f.h.fecha),Apellido:f.p.apellido,Nombre:f.p.nombre,DNI:f.p.dni,"Fecha nac.":fmt(f.p.nac),Vacuna:f.r?f.r.vac:f.h.dosis,Dosis:f.r?f.r.dosis:"","Edad a la aplicación":edadTexto(edadMeses(f.p.nac,parseISO(f.h.fecha))),"Condición":f.h.condicion||"",Lote:f.h.lote,"Vacunador/a":f.h.vacunador,Establecimiento:f.h.establecimiento||"",Lugar:f.h.lugar,ESAVI:f.h.esavi?"Sí":"",Observaciones:f.h.obs})),"Excel_registro_"+FECHA_REG)},"Descargar en Excel")));
  } else card.append(el("p",{class:"small muted"},"No hay vacunas registradas ese día. Se registran desde la ficha de cada paciente, con el botón Registrar."));
  v.append(card);
}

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
  v.append(el("div",{class:"toolbar"},el("h2",{style:"flex:1"},"Visitas"),el("button",{class:"btn",onclick:()=>nuevaVisita(null)},"+ Nueva visita")));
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



/* ===================== CONSULTA CON IA (GEMINI) — solo dudas generales, NUNCA datos de pacientes ===================== */
const GEM_KEY="vacunatorio_gemini_v1"; let GEM_AC=null;
const GEM_MODELOS=[["gemini-4-hydrogen","Gemini 4 Hydrogen (recomendado por Google)"],["gemini-3.5-flash-lite","Gemini 3.5 Flash-Lite"],["gemini-3.8-flash","Gemini 3.8 Flash"],["gemini-flash-latest","Gemini Flash (el más nuevo, recomendado)"],["gemini-pro-latest","Gemini Pro (el más nuevo, más completo)"],["gemini-2.5-flash","Gemini 2.5 Flash"],["gemini-2.5-flash-lite","Gemini 2.5 Flash-Lite"],["gemini-2.5-pro","Gemini 2.5 Pro"]];
const gemModelo=c=>(c.modeloManual||c.modelo||GEM_MODELOS[0][0]).trim();
// Candidatos que recomienda Google para cuentas gratis; se prueban primero aunque no figuren en la lista (si no existen, la API da 404 y sigue con el próximo)
const GEM_PRIORIDAD=["gemini-4-hydrogen","gemini-3.5-flash-lite","gemini-3.8-flash"];
const GEM_NO_CHAT=/tts|image|embed|live|audio|robotics|computer-use|learnlm|aqa|imagen|veo|native-audio|thinking-exp/i;
const gemPuntaje=id=>/hydrogen/i.test(id)?0:/flash-lite/i.test(id)?1:/flash/i.test(id)?2:/pro/i.test(id)?4:3;
const gemOrden=l=>l.slice().sort((a,b)=>(gemPuntaje(a)-gemPuntaje(b))||(/preview|exp/i.test(a)-/preview|exp/i.test(b))||(/latest/.test(b)-/latest/.test(a))||b.localeCompare(a));
function gemElegirDefecto(l){ const o=gemOrden(l); return o.find(m=>/flash-latest|flash-lite-latest/.test(m))||o[0]||null; }
// Trae de Google los modelos vigentes para esta clave (solo los que sirven para generateContent)
async function listarModelosGemini(key){
  let todos=[],tok=""; for(let i=0;i<4;i++){ const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200"+(tok?"&pageToken="+encodeURIComponent(tok):""),{headers:{"x-goog-api-key":key}});
    const j=await r.json().catch(()=>({})); if(!r.ok) throw new Error((j.error&&j.error.message)||("Error "+r.status)); todos=todos.concat(j.models||[]); tok=j.nextPageToken; if(!tok) break; }
  const l=todos.filter(m=>(m.supportedGenerationMethods||[]).includes("generateContent")&&/gemini/i.test(m.name)&&!GEM_NO_CHAT.test(m.name)).map(m=>m.name.replace(/^models\//,""));
  if(!l.length) throw new Error("Google no devolvió modelos");
  const n=gemConfig(); n.lista=gemOrden([...new Set(l)]); n.listaT=Date.now(); gemGuardar(n); return n.lista; }
// La clave se guarda en los datos cifrados por el PIN (S.ajustes.gemKey). La copia del localStorage NO se borra hasta una sesión posterior en la que la clave ya vuelve desde los datos cifrados (así no se pierde si la app se recarga antes de que termine de guardar).
function gemConfig(){ let o={}; try{ o=JSON.parse(localStorage.getItem(GEM_KEY)||"{}"); }catch(e){}
  try{ if(S&&S.ajustes&&VAULT.dk){ const k=S.ajustes.gemKey; if(o.key){ if(!k){ S.ajustes.gemKey=o.key; window.__gemSet=o.key; save(true); } else { delete o.key; localStorage.setItem(GEM_KEY,JSON.stringify(o)); } /* la clave ya está en la bóveda cifrada: se borra de acá */ } const kk=S.ajustes.gemKey; if(kk) o.key=kk; else if(o.key) {} } }catch(e){} return o; }
// «Probar» (lo toca la persona): prueba el modelo principal y, solo si ese falla, el secundario (máximo 2 pedidos). Guarda cuál anda y descarta el que no.
async function gemPruebaUno(m,key){ const t0=Date.now(); try{ const ac=new AbortController(); const t=setTimeout(()=>ac.abort(),12000); const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(m)+":generateContent",{method:"POST",signal:ac.signal,headers:{"Content-Type":"application/json","x-goog-api-key":key},body:JSON.stringify({contents:[{role:"user",parts:[{text:"Respondé solo: OK"}]}],generationConfig:{maxOutputTokens:16}})}); clearTimeout(t); let j={}; try{ j=await r.json(); }catch(e){} gemRegistrar(m,r.ok?200:r.status,Date.now()-t0,r.ok?j.usageMetadata:null,gemMsg(j,r.status===429)); return {ok:r.ok,status:r.status,j}; }catch(e){ gemRegistrar(m,"red",Date.now()-t0,null,""); return {ok:false,status:"red",j:{}}; } }
// «Diagnóstico»: 2 pedidos de prueba (uno chico y otro del tamaño del chat) para ver QUÉ cuota de Google falla. Lo toca la persona.
async function gemDiagnostico(){ const c=gemConfig(); const m=gemElegirModelos(c,c.lista||[]).p; const out=[]; if(!c.key||!m) return ["Falta la clave o la lista de modelos: tocá «Actualizar modelos»."]; out.push("Modelo que usa Gerónimo: "+m+" · confirmados por «Probar»: "+((c.listaOk||[]).join(", ")||"ninguno")+" · descartados: "+((c.descartados||[]).join(", ")||"ninguno")+" · ajuste «pensar»: "+(gemUsaPens(m)?"sí":"no se manda"));
  const pasos=[["Pedido chico","Decí OK"],["Pedido del tamaño del chat (≈"+Math.round((calendarioTexto().length+RESUMEN_MANUAL.length)/3.5)+" tokens)","Decí solo OK. Contexto de referencia:\n"+RESUMEN_MANUAL+"\n"+calendarioTexto()]];
  for(const [et,txt] of pasos){ const t0=Date.now(); try{ const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(m)+":streamGenerateContent?alt=sse",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":c.key},body:JSON.stringify({systemInstruction:{parts:[{text:"Respondé solo: OK"}]},contents:[{role:"user",parts:[{text:txt}]}],generationConfig:Object.assign({maxOutputTokens:16},gemUsaPens(m)?{thinkingConfig:{thinkingBudget:0}}:{})})}); const tx=await r.text(); let j={}; if(!r.ok){ try{ j=JSON.parse(tx); }catch(e){} } let um=null; if(r.ok){ const mm=tx.match(/"promptTokenCount"\s*:\s*(\d+)/); um=mm?+mm[1]:null; }
      gemRegistrar(m,r.ok?200:r.status,Date.now()-t0,r.ok&&um!=null?{promptTokenCount:um}:null,gemMsg(j,r.status===429)); out.push((r.ok?"✅ ":"❌ ")+et+" · "+m+": "+(r.ok?"anda"+(um!=null?" ("+um+" tokens de entrada)":""):"error "+r.status+" · "+(gemMsg(j,true)||"sin detalle"))); }catch(e){ out.push("❌ "+et+": no hubo conexión"); break; } }
  { /* Paso web: 1 pedido mínimo con google_search (formato REST oficial: tools:[{google_search:{}}]) sobre el modelo Flash que usa el botón «Contrastar con la web». Muestra el error completo. */
    const l=(c.lista||[]).filter(x=>!GEM_NO_CHAT.test(x)&&/flash/i.test(x)&&!/lite/i.test(x)&&!/(^|-)pro(-|$)/i.test(x)); const o=gemOrden(l); const sp=o.filter(x=>!/preview|exp/i.test(x)); const mw=(sp.length?sp:o)[0]||m; const t0=Date.now();
    try{ const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(mw)+":generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":c.key},body:JSON.stringify({contents:[{role:"user",parts:[{text:"Buscá en la web y decime en una línea qué es el Calendario Nacional de Vacunación de Argentina."}]}],tools:[{google_search:{}}],generationConfig:{maxOutputTokens:64}})}); const j=await r.json().catch(()=>({}));
      gemRegistrar(mw,r.ok?200:r.status,Date.now()-t0,null,gemMsg(j,r.status===429));
      if(r.ok){ const gm=((j.candidates||[])[0]||{}).groundingMetadata; out.push("✅ Búsqueda web (google_search) · "+mw+": anda"+(gm?" (devolvió fuentes)":" (respondió, pero no usó fuentes esta vez)")); }
      else{ const e=j.error||{}; const det=[]; (e.details||[]).forEach(d=>{ (d.violations||[]).forEach(v=>{ det.push([v.quotaMetric&&"quotaMetric="+v.quotaMetric,v.quotaId&&"quotaId="+v.quotaId,v.quotaDimensions&&"modelo="+(v.quotaDimensions.model||"")].filter(Boolean).join(" ")); }); if(d.retryDelay) det.push("retryDelay="+d.retryDelay); });
        out.push("❌ Búsqueda web (google_search) · "+mw+": error "+r.status+" "+(e.status||"")+" · «"+String(e.message||"sin detalle").slice(0,400)+"»"+(det.length?" · "+det.join(" | "):"")+" · Formato enviado: tools:[{google_search:{}}] (el de la documentación). Esto no prueba que tu plan gratis NO la incluya: solo que Google dijo que se superó un cupo de búsqueda."); }
    }catch(e){ out.push("❌ Búsqueda web: no hubo conexión"); } }
  return out; }
async function gemProbar(key){ const c0=gemConfig(); let l=c0.lista||[]; if(!gemListaVigente(c0)) l=await listarModelosGemini(key); const c=gemConfig(); const mm=gemElegirModelos(Object.assign({},c,{listaOk:[],descartados:[]}),l); const ok=[],malos=[]; let ult=null;
  for(const m of [mm.p,mm.s].filter(Boolean)){ const r=await gemPruebaUno(m,key); if(r.ok){ ok.push(m); break; } ult=r; if(r.status===401||r.status===403||r.status==="red") break; malos.push(m); }
  const n=gemConfig(); n.listaOk=ok; n.descartados=malos; gemGuardar(n);
  if(ok.length) gemPausar(null); else if(ult){ if(ult.status===429){ const w=gemClasif429(ult.j); gemPausar({tipo:w.tipo,hasta:Date.now()+(["dia","cuota0"].includes(w.tipo)?Math.min((w.seg||6*3600)*1000,24*3600000):w.tipo==="desconocido"?600000:Math.min(Math.max(w.seg,15)*1000,600000)),msg:w.msg}); } else if(ult.status===401||ult.status===403) gemPausar({tipo:"clave",hasta:Date.now()+31536e6,msg:gemMsg(ult.j)}); }
  return ok; }
function gemGuardar(c){ try{ const o=Object.assign({},c); try{ if(S&&S.ajustes&&VAULT.dk&&o.key){ if(S.ajustes.gemKey!==o.key){ S.ajustes.gemKey=o.key; window.__gemSet=o.key; save(true); } delete o.key; } }catch(e){} localStorage.setItem(GEM_KEY,JSON.stringify(o)); return true; }catch(e){ return false; } }
// Devuelve un motivo si el texto parece traer datos de personas; si no, "".
const LIBRES_PRIV=new Set(["vacuna","vacunas","dosis","refuerzo","triple","viral","gripe","dengue","hepatitis","varicela","sarampion","rubeola","papera","polio","salk","sabin","quintuple","pentavalente","meningococo","neumococo","rotavirus","embarazada","embarazo","adulto","adulta","bebe","nino","nina","menor","mayor","calendario","atrasada","atrasado","esquema","intervalo","cuando","como","para","entre","tiene","puede","debe","anos","meses","semanas","dias","aplicar","aplica","aplicacion","contraindicacion","contraindicaciones","amarilla","fiebre","tetanos","difteria","tos","convulsa","pertussis","cadena","frio","paciente","persona","segunda","primera","tercera","ultima","unica","antigripal","indicada","indicado","oportuna"]);
// ESCUDO: antes de salir hacia Gemini se revisa TODO lo que se manda. Si aparece un DNI, teléfono, nombre, apellido, domicilio o fecha de nacimiento de alguien cargado en la app, no sale nada.
function escudoNominal(texto){ const t=String(texto||""); const lim=x=>String(x||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""); const n=lim(t); const sinSep=n.replace(/[.\s\-]/g,""); const pal=new Set(n.split(/[^a-zñ0-9]+/).filter(Boolean));
  const fechas=new Set(); for(const p of (S.pacientes||[])){ const dni=String(p.dni||"").replace(/\D/g,""); if(dni.length>=6&&sinSep.includes(dni)) return "aparece un DNI cargado en la app"; const tel=String(p.telefono||"").replace(/\D/g,""); if(tel.length>=7&&sinSep.includes(tel)) return "aparece un teléfono cargado en la app";
    for(const w of [...lim(p.apellido).split(/[^a-zñ]+/),...lim(p.nombre).split(/[^a-zñ]+/)]) if(w.length>=4&&!LIBRES_PRIV.has(w)&&pal.has(w)) return "aparece «"+w+"», que es un nombre o apellido cargado en la app";
    const dom=lim(p.domicilio).replace(/\s+/g," ").trim(); if(dom.length>=8&&n.replace(/\s+/g," ").includes(dom)) return "aparece un domicilio cargado en la app";
    if(p.nac){ const [y,mm,d]=String(p.nac).split("-"); if(y&&mm&&d){ if(t.includes(p.nac)||t.includes(d+"/"+mm+"/"+y)||t.includes(+d+"/"+(+mm)+"/"+y)||t.includes(d+"-"+mm+"-"+y)) return "aparece una fecha de nacimiento cargada en la app"; } } }
  for(const v of (S.visitas||[])){ const dir=lim(v.direccion).replace(/\s+/g," ").trim(); if(!v.ejemplo&&dir.length>=8&&n.replace(/\s+/g," ").includes(dir)) return "aparece un domicilio de visita cargado en la app"; }
  return ""; }
function datosPersonales(t){
  if(/\b\d{1,2}[.\s]?\d{3}[.\s]?\d{3}\b/.test(t)||/\b\d{7,9}\b/.test(t)) return "parece un número de DNI o de teléfono";
  if(/[\w.+-]+@[\w-]+\.\w+/.test(t)) return "parece un correo";
  if(/\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b/.test(t)) return "trae una fecha completa (poné solo la edad, por ejemplo «6 meses»)";
  const toks=x=>String(x||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").split(/[^a-zñ]+/).filter(w=>w.length>=4); const palabras=new Set(toks(t)); if(!palabras.size) return "";
  const libres=LIBRES_PRIV;
  for(const p of S.pacientes){ for(const campo of [p.apellido,p.nombre]){ for(const w of toks(campo)){ if(palabras.has(w)&&!libres.has(w)) return "«"+w+"» coincide con un apellido o nombre cargado en la app"; } } }
  return ""; }
const RESUMEN_MANUAL="Resumen fijo del Manual de Vacunación Salta 2025 (principal) y manuales 2008, 2011 y 2013 (solo si no contradicen): Todas las vacunas 2 a 8 °C; congelación daña vacunas con aluminio. Vivas inyectables (triple/doble viral, varicela, fiebre amarilla, dengue): mismo día o 28 días de intervalo; el resto sin restricción; esquema interrumpido no se reinicia. Vías: IM 90° (23 G), SC 45° (25 G), BCG intradérmica 15° (27 G), rotavirus oral; menores de 12 meses o sin caminar: muslo. Multidosis abiertas 28 días (DPT, dT, hepatitis B); BCG y fiebre amarilla reconstituidas 6 h. Falsas contraindicaciones: fiebre leve, antibióticos, lactancia, convivir con embarazada, alergia leve, convulsión febril, desnutrición, corticoides en dosis bajas. Precaución: enfermedad aguda moderada o grave. Embarazo: dTpa desde la semana 20, antigripal, VSR 32 a 36,6; vivas contraindicadas. Inmunocomprometidos: sin vivas, sí inactivadas. Prematuros: edad cronológica; neumococo con 1800 g. Anafilaxia: adrenalina IM 0,01 ml/kg de 1:1000, máx 0,3 a 0,5 ml. ESAVI: graves 48 h, no graves 7 días, notificar en SISA. Si algo depende de circulares 2026 o no figura, decir que se confirme en el manual.\n";
function resumenCalendario(){ const v=new Map(); CAL.forEach(r=>{ (v.get(r.vac)||v.set(r.vac,[]).get(r.vac)).push(r.dosis); }); return RESUMEN_MANUAL+[...v].map(([k,d])=>"- "+k+": "+[...new Set(d)].join(", ")).join("\n"); }
/* ===== GERÓNIMO v2: control de uso de Gemini (solo en este celular). Es una ESTIMACIÓN DE ACTIVIDAD de la app, no el contador oficial de Google. No guarda textos de preguntas. ===== */
const GEM_USO="vacunatorio_gemini_uso_v2";
const SIS_WEB="Te llamás Gerónimo, asistente del vacunatorio del Centro de Salud N° 41 (Tres Cerritos, Salta, Argentina). Tu tarea ahora es CONTRASTAR una respuesta (basada en las normativas y circulares locales de la app) con fuentes actuales de la web. Buscá y priorizá fuentes oficiales: Ministerio de Salud de la Nación, Ministerio de Salud de Salta, SAVE (Sociedad Argentina de Vacunología y Epidemiología), OPS/OMS y CDC. Respondé en español rioplatense, corto y claro, con este formato: «Veredicto:» (Coincide / Difiere en algo / No encontré nada confiable); «Normativas locales:» (qué dice la respuesta recibida); «En la web:» (qué dicen las fuentes, con el nombre de la fuente y el año o fecha); «Diferencias:» (solo si las hay; resaltalas). Citá solo fuentes que realmente aparezcan en la búsqueda; no inventes enlaces ni datos. Ante una diferencia, recomendá confirmar con el Manual de Vacunación de Salta 2025 y la circular vigente. No des diagnósticos individuales.";
const LOCAL_TXT="Gerónimo está funcionando en modo local. El servicio de inteligencia artificial de Google no está disponible temporalmente. Podés continuar utilizando las funciones del vacunatorio.";
const hoyClave=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
function gemUso(){ let u={}; try{ u=JSON.parse(localStorage.getItem(GEM_USO)||"{}"); }catch(e){} u.dias=u.dias||{}; u.ult=u.ult||[]; return u; }
function gemUsoGuardar(u){ try{ const ks=Object.keys(u.dias).sort(); while(ks.length>14) delete u.dias[ks.shift()]; localStorage.setItem(GEM_USO,JSON.stringify(u)); }catch(e){} }
function gemDia(u){ const k=hoyClave(); return u.dias[k]||(u.dias[k]={cons:0,ok:0,fail:0,e429:0,e503:0,e400:0,e401:0,red:0,tin:0,to:0,tok:0}); }
function gemConsulta(){ const u=gemUso(); gemDia(u).cons++; gemUsoGuardar(u); }
function gemRegistrar(modelo,status,ms,usage,msg){ const u=gemUso(),d=gemDia(u); if(status!==200&&msg) u.ultErr={t:Date.now(),m:modelo,s:status,msg:msg}; if(status===200) d.ok++; else{ d.fail++; if(status===429) d.e429++; else if(status===503||status===500||status===502||status===504) d.e503++; else if(status===400) d.e400++; else if(status===401||status===403) d.e401++; else d.red++; }
  let ti=null,to=null; if(usage&&typeof usage==="object"){ ti=usage.promptTokenCount!=null?usage.promptTokenCount:null; to=usage.candidatesTokenCount!=null?(usage.candidatesTokenCount+(usage.thoughtsTokenCount||0)):null; if(ti!=null){ d.tin+=ti; d.tok++; } if(to!=null) d.to+=to; }
  u.ult.push({t:Date.now(),m:modelo,s:status,ms:ms,ti:ti,to:to}); u.ult=u.ult.slice(-20); gemUsoGuardar(u); }
// Pausa: mientras dure no se llama a Gemini (el bot responde en modo local)
function gemPausar(p){ const u=gemUso(); if(!p) delete u.pausa; else u.pausa=p; gemUsoGuardar(u); gemEstadoPintar(); }
function gemPausaActiva(){ const p=gemUso().pausa; return p&&p.hasta>Date.now()?p:null; }
const gemHora=t=>new Date(t).toLocaleTimeString("es-AR",{hour:"2-digit",minute:"2-digit"});
function gemDuracion(ms){ const m=Math.round(ms/60000); return m>=90?"unas "+Math.round(m/60)+" horas":m>=2?m+" minutos":"menos de 2 minutos"; }
function gemLimiteDia(){ const l=parseInt(gemConfig().limiteDia,10); return l>0?l:60; }
// Lee el error completo de Google: tipo de límite y cuánto esperar
// Solo los modelos 2.5 aceptan thinkingBudget; los 3.x dan error 400 («invalid argument»), por eso con ellos no se manda ese ajuste
function gemUsaPens(m){ return /gemini-2\.5/i.test(m)&&/flash|lite/i.test(m)&&!/pro/i.test(m)&&!((gemConfig().sinPens||[]).includes(m)); }
function gemClasif429(j){ const t=JSON.stringify(j||{}); let seg=0; const m=t.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/)||t.match(/retry in (\d+(?:\.\d+)?)s/i); if(m) seg=Math.ceil(parseFloat(m[1]));
  let tipo="min"; if(/limit:\s*0/.test(t)) tipo="cuota0"; else if(/PerDay|per day|daily/i.test(t)) tipo="dia"; else if(/token/i.test(t)&&/PerMinute|per minute/i.test(t)) tipo="tokens"; else if(seg>120) tipo="dia"; else if(/PerMinute|per minute/i.test(t)||seg>0) tipo="min"; else tipo="desconocido";
  return {tipo,seg,msg:gemMsg(j,true)}; }
// Qué cuota falló según los detalles del error de Google (quotaId / quotaMetric / modelo), si los trae
function gemCuotaTxt(j){ try{ const t=[]; const d=(j&&j.error&&j.error.details)||[]; d.forEach(x=>{ (x.violations||[]).forEach(v=>{ const q=[v.quotaId,v.quotaMetric&&String(v.quotaMetric).split("/").pop(),v.quotaDimensions&&v.quotaDimensions.model].filter(Boolean); if(q.length) t.push(q.join(" · ")); }); }); return t.length?"Cuota que falló: "+[...new Set(t)].join(" | ")+". ":""; }catch(e){ return ""; } }
function gemMsg(j,conCuota){ try{ const m=String((j&&j.error&&j.error.message)||"").replace(/\s+/g," ").replace(/AIza[\w-]{10,}/g,"[clave]"); const c=conCuota?(gemCuotaTxt(j)||"Google no indicó qué cuota falló. "):""; return (c+m).slice(0,400); }catch(e){ return ""; } }
function gemDetalle(p){ const h=p.hasta&&p.tipo!=="clave"?" Vuelve a probar solo a las "+gemHora(p.hasta)+" (en "+gemDuracion(p.hasta-Date.now())+").":"";
  return ({dia:"Se acabó el cupo gratis del día de tu clave."+h,cuota0:"Tu clave no tiene cupo gratis para este modelo (Google devolvió límite 0). Hace falta otra clave: aistudio.google.com → Create API key en un proyecto nuevo, y pegarla en Registro → Consulta con IA.",factura:"Google dice que hay un problema de facturación o de plan con esta clave."+h,min:"Google pidió esperar un momento por muchas consultas juntas."+h,desconocido:"Google dijo que se superó un límite, pero no aclaró si es por minuto o por día."+h,tokens:"Se alcanzó el límite de texto por minuto de Google."+h,sat:"Google está saturado en este momento."+h,clave:"Google rechazó la clave (error 401/403). Revisala en Registro → Consulta con IA.",red:"No pude conectar con Google."+h,tiempo:"Google no respondió a tiempo."+h,limite:"Llegaste al límite de consultas por día que tenés puesto en Registro → Consulta con IA. Mañana se renueva, o subilo ahí.",sin_modelo:"No encontré un modelo de Gemini disponible para tu clave. En Registro → Consulta con IA tocá «Actualizar modelos»."}[p.tipo])||"La IA no está disponible ahora."; }
function gemLocal(tipo,hasta,extra,msg){ const p={tipo,hasta}; const e=new Error(LOCAL_TXT+"\nMotivo: "+gemDetalle(p)+(extra?" "+extra:"")+(msg?"\nGoogle respondió: «"+msg.slice(0,300)+"»":"")); e.local=true; e.tipo=tipo; return e; }
function gemEstado(){ const c=gemConfig(); if(!c.key) return {k:"local",t:"⚪ Funcionamiento local (falta la clave de Gemini)"}; if(navigator.onLine===false) return {k:"local",t:"⚪ Funcionamiento local (sin internet)"};
  const p=gemPausaActiva(); if(p){ if(p.tipo==="clave") return {k:"local",t:"⚪ Funcionamiento local (Google rechazó la clave)"}; if(["dia","cuota0","factura"].includes(p.tipo)) return {k:"sin",t:"🔴 IA sin cuota disponible"+(p.tipo==="dia"?" hasta las "+gemHora(p.hasta):"")}; return {k:"lim",t:"🟡 IA temporalmente limitada hasta las "+gemHora(p.hasta)}; }
  return {k:"ok",t:"🟢 IA disponible (sin límites conocidos)"}; }
function gemEstadoPintar(){ try{ const e=gemEstado(); document.querySelectorAll(".gem-estado").forEach(x=>{ x.textContent=e.t; x.dataset.k=e.k; }); }catch(x){} }
addEventListener("online",gemEstadoPintar); addEventListener("offline",gemEstadoPintar);
// Modelos: los nombres salen SOLO de la lista que Google devuelve para esta clave (guardada 24 h)
const gemListaVigente=c=>!!(c.lista&&c.lista.length&&c.listaT&&Date.now()-c.listaT<24*3600000);
function gemElegirModelos(c,l){ const malos=c.descartados||[]; const ok=(l||[]).filter(m=>!GEM_NO_CHAT.test(m)&&!/(^|-)pro(-|$)/i.test(m)&&!malos.includes(m)); const o=gemOrden(ok); const sinPrev=a=>a.filter(m=>!/preview|exp/i.test(m)); const lite=o.filter(m=>/flash-lite/i.test(m)); const fl=o.filter(m=>/flash/i.test(m)&&!/lite/i.test(m));
  let p=null; if(c.modeloManual) p=c.modeloManual; else if(c.listaOk&&c.listaOk.length&&ok.includes(c.listaOk[0])) p=c.listaOk[0]; else if(c.fijo&&c.modelo&&ok.includes(c.modelo)) p=c.modelo; else if(ok.includes("gemini-3.5-flash-lite")) p="gemini-3.5-flash-lite"; else p=sinPrev(lite)[0]||lite[0]||sinPrev(fl)[0]||fl[0]||null;
  const resto=(lite.length&&/lite/i.test(p||"")?fl:lite.concat(fl)).filter(m=>m!==p); const s=sinPrev(resto)[0]||resto[0]||null; return {p,s}; }
async function gemModelosConsulta(c){ let l=c.lista||[]; if(!gemListaVigente(c)&&!(c.listaT&&Date.now()-c.listaT<3600000)){ try{ l=await listarModelosGemini(c.key); }catch(e){ if(/API key|PERMISSION|permission|invalid|not valid/i.test(String(e.message))){ gemPausar({tipo:"clave",hasta:Date.now()+31536e6}); throw gemLocal("clave"); } if(!l.length){ if(c.modelo) return {p:c.modelo,s:null}; throw gemLocal("sin_modelo"); } } }
  return gemElegirModelos(gemConfig(),l); }
async function preguntarGemini(pregunta,op={}){
  const c=gemConfig(); let min=!!c.liviano&&op.preguntaMin!=null; if(!c.key) throw new Error("Falta la clave: pegala en Registro → Consulta con IA (Gemini).");
  { const m1=(op.revisar||[pregunta]).map(x=>datosPersonales(String(x||""))).find(Boolean); if(m1) throw new Error("Bloqueado por privacidad: "+m1+". No se mandó nada a la IA."); }
  if(navigator.onLine===false) throw gemLocal("red",0,"Sin internet.");
  { const p0=gemPausaActiva(); if(p0) throw gemLocal(p0.tipo,p0.hasta,"",p0.msg); const d0=gemDia(gemUso()); if(d0.cons>=gemLimiteDia()) throw gemLocal("limite"); }
  const sistema="Te llamás Gerónimo: sos el asistente del vacunatorio del Centro de Salud N° 41 «Gerónimo Angeletti» (Tres Cerritos, Salta). Presentate así solo si te lo preguntan. Sos un asistente de consultas de vacunación para el equipo de salud de un vacunatorio en Salta, Argentina. Respondé en español rioplatense, corto y claro, para un vacunador. Basate en este orden: 1) Manual de Vacunación de Salta 2025 (manda siempre); 2) Calendario Nacional y normativas 2026, solo donde actualizan o completan el 2025; 3) manuales 2013, 2011 y 2008 solo si lo anterior no dice nada, y avisalo. Si dos fuentes chocan, gana la de número más bajo. Si no estás seguro, o si el tema depende de una circular 2026, decilo y recomendá confirmar en el manual. No des diagnósticos ni indicaciones para un paciente puntual. Calendario de la app, para que lo uses de referencia:\n"+(op.razonar?RESUMEN_MANUAL:resumenCalendario())+"\nNormativas y circulares de Salta y Nación (resumen del equipo; donde actualizan al manual 2025, mandan estas; citá la circular y la fecha):\n"+resumenNormas()+"\nRegla: en cada respuesta sobre esquemas, dosis o normativas, terminá con «Fuente:» y el manual o la circular (número y fecha) de donde sale. Nunca te van a mandar datos de personas; si los recibís, no los uses."+harkContexto();
  { let todo=(op.historial||[]).map(h=>h.t).join("\n")+"\n"+pregunta; (op.libre||[]).forEach(x=>{ if(x&&x.length>20) todo=todo.split(x).join(" "); }); const m2=escudoNominal(todo); if(m2) throw new Error("Bloqueado por privacidad: "+m2+". No se mandó nada a la IA."); }
  const usaPens=gemUsaPens;
  const extraerSSE=buf=>{ let t="",err=null,u=null,g=[]; buf.split("\n").forEach(l=>{ if(!/^data:/.test(l)) return; try{ const j=JSON.parse(l.slice(5)); if(j.error) err=j; if(j.usageMetadata) u=j.usageMetadata; (((j.candidates||[])[0]||{}).groundingMetadata||{}).groundingChunks&&((j.candidates[0].groundingMetadata.groundingChunks)||[]).forEach(c=>{ const w=c&&c.web; if(w&&w.uri&&/^https?:/i.test(w.uri)&&!g.some(x=>x.uri===w.uri)) g.push({uri:w.uri,title:String(w.title||"").slice(0,80)}); }); const ps=((((j.candidates||[])[0]||{}).content||{}).parts)||[]; t+=ps.map(x=>x.text||"").join(""); }catch(e){} }); return {t,err,u,g}; };
  // Respuesta en vivo (streaming): si no llega NADA en unos segundos se corta y se prueba otro modelo; si llega, se va mostrando el texto a medida que sale.
  const llamar=async(modelo,web,sinPens)=>{ const ac=new AbortController(); GEM_AC=ac; const ms=window.GEM_TEST_MS||(op.razonar?45000:web?25000:15000); const corte=()=>{ ac.timedOut=true; ac.abort(); }; let tm=setTimeout(corte,ms); const tope=setTimeout(corte,window.GEM_TEST_MS||(op.razonar?150000:70000));
    try{ op.estado&&op.estado(modelo,web); const resp=await llamarReal(modelo,web,ac.signal,sinPens); if(!resp.ok) return resp; if(!(resp.body&&resp.body.getReader)) return resp;
      const rd=resp.body.getReader(), dec=new TextDecoder(); let buf="";
      for(;;){ const x=await rd.read(); if(x.done) break; clearTimeout(tm); tm=setTimeout(corte,window.GEM_TEST_MS||(op.razonar?40000:20000)); buf+=dec.decode(x.value,{stream:true}); if(op.progreso&&/^\s*data:/.test(buf)){ const e=extraerSSE(buf); if(e.t) op.progreso(e.t); } }
      if(/^\s*data:/.test(buf)){ const e=extraerSSE(buf); if(e.err) return {ok:false,status:(e.err.error&&e.err.error.code)||500,json:async()=>e.err}; return {ok:true,status:200,usage:e.u,fuentes:e.g,json:async()=>({candidates:[{content:{parts:[{text:e.t}]}}]})}; }
      let j={}; try{ j=JSON.parse(buf); }catch(e){} return {ok:true,status:200,json:async()=>j};
    }catch(e){ return {ok:false,status:ac.cancelado?"cancelado":ac.timedOut?"tiempo":"red",json:async()=>({})}; } finally{ clearTimeout(tm); clearTimeout(tope); } };
  const llamarReal=(modelo,web,signal,sinPens)=>fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(modelo)+":streamGenerateContent?alt=sse",{method:"POST",signal,headers:{"Content-Type":"application/json","x-goog-api-key":c.key},
    body:JSON.stringify(Object.assign({systemInstruction:{parts:[{text:(min?op.sistemaMin:(op.sistema||sistema)+(op.extra||""))+(web?"\nPodés buscar en la web fuentes oficiales (Ministerio de Salud de la Nación, Ministerio de Salud de Salta, circulares y alertas vigentes) para lo que no esté en el calendario. Citá la fuente y la fecha si la encontrás.":"")}]},contents:[...(min?[]:(op.historial||[]).map(h=>({role:h.r==="u"?"user":"model",parts:[{text:h.t}]}))),{role:"user",parts:[{text:min?op.preguntaMin:pregunta}]}],generationConfig:Object.assign({temperature:op.razonar?0.3:0.2,maxOutputTokens:op.max||(op.razonar?900:700)},usaPens(modelo)&&!sinPens?{thinkingConfig:{thinkingBudget:(op.razonar&&!min&&!/lite/i.test(modelo)?512:0)}}:{})},web?{tools:[{google_search:{}}]}:{}))});
  // ---- v2: 1 pedido por pregunta; 2 como máximo y solo si hace falta (error 503/404 → otro modelo, 400 → sin «pensar», 429 corto → esperar y repetir). NUNCA cascada ni cambio de modelo por cuota. ----
  const quiereWeb=op.web!==undefined?!!op.web:!!c.web;
  const dormir=ms=>new Promise(ok=>setTimeout(ok,window.GEM_TEST_MS?50:ms));
  const mods=await gemModelosConsulta(c); if(!mods.p) throw gemLocal("sin_modelo");
  let llamadas=0, r=null, jj=null, usado=mods.p; const probados=[];
  // El paso de «contrastar con la web» usa un Flash completo de la lista REAL de la clave (el más nuevo; si da 404, prueba el siguiente UNA vez): la búsqueda web gratis suele no andar con los Flash-Lite. No cambia el modelo del chat normal.
  if(op.soloWeb){ const l=(c.lista||[]).filter(m=>!(c.descartados||[]).includes(m)&&!GEM_NO_CHAT.test(m)&&/flash/i.test(m)&&!/lite/i.test(m)&&!/(^|-)pro(-|$)/i.test(m)); const o=gemOrden(l); const sp=o.filter(m=>!/preview|exp/i.test(m)); const cands=(sp.length?sp:o).slice(0,2); op.candWeb=cands; if(cands[0]) mods.p=cands[0]; }
  let webUsada=quiereWeb; const uno=async(m,sinPens,web)=>{ llamadas++; usado=m; const t0=Date.now(); webUsada=web===undefined?quiereWeb:web; r=await llamar(m,webUsada,!!sinPens); jj=null; if(!r.ok){ try{ jj=await r.json(); }catch(e){} } probados.push(m+":"+r.status); gemRegistrar(m,r.ok?200:r.status,Date.now()-t0,r.ok?r.usage:null,gemMsg(jj,r.status===429)); return r; };
  const saturado=(st,j)=>st===503||st===500||st===502||st===504||/high demand|overloaded|UNAVAILABLE/i.test(JSON.stringify(j||{}));
  gemConsulta();
  await uno(mods.p,false);
  if(!r.ok&&r.status!=="cancelado"&&!op.soloWeb){
    if(r.status===400&&usaPens(mods.p)&&!/billing|FAILED_PRECONDITION|location is not supported/i.test(JSON.stringify(jj||{}))){ await uno(mods.p,true); if(r.ok){ const n=gemConfig(); n.sinPens=[...new Set([...(n.sinPens||[]),mods.p])]; gemGuardar(n); } }
    else if(r.status===429&&quiereWeb&&llamadas<2){ await uno(mods.p,false,false); }
    else if(r.status===429&&!min&&op.preguntaMin!=null&&llamadas<2&&["desconocido","tokens"].includes(gemClasif429(jj).tipo)){ min=true; await uno(mods.p,false); if(r.ok){ const n=gemConfig(); n.liviano=true; gemGuardar(n); } }
    else if(r.status===429){ const w=gemClasif429(jj); if((w.tipo==="min"||w.tipo==="tokens")&&w.seg>0&&w.seg<=20){ await dormir(w.seg*1000+500); await uno(mods.p,false); } }
    else if(saturado(r.status,jj)){ await dormir(2000); await uno(mods.s||mods.p,false); }
    else if(r.status===404&&mods.s){ const n=gemConfig(); n.listaT=0; gemGuardar(n); await uno(mods.s,false); } }
  if(r.status==="cancelado") throw new Error("Cancelaste la consulta.");
  if(op.soloWeb&&!r.ok&&r.status===404&&op.candWeb&&op.candWeb[1]&&llamadas<2){ const n=gemConfig(); n.descartados=[...new Set([...(n.descartados||[]),op.candWeb[0]])]; gemGuardar(n); await uno(op.candWeb[1],false); }
  if(!r.ok&&op.soloWeb){ const st=r.status; const gm=gemMsg(jj,st===429); const e=new Error("La búsqueda en la web no está disponible ahora"+(st===429?" con tu clave gratis (Google dijo que se superó un cupo de búsqueda; puede ser que tu plan gratis no lo incluya, pero no está confirmado. En Diagnóstico podés ver el detalle)":st==="tiempo"?" (Google tardó demasiado)":st==="red"?" (sin conexión)":" (error "+st+")")+". Te dejo la respuesta de arriba, basada en las normativas."+(gm?"\nGoogle respondió: «"+gm.slice(0,300)+"»":"")); e.web=true; e.tecnico="pedidos: "+probados.join(", "); throw e; }
  if(!r.ok){ const st=r.status; let e;
    if(st===429){ const w=gemClasif429(jj); const dura=["dia","cuota0"].includes(w.tipo)?Math.min((w.seg||6*3600)*1000,24*3600000):w.tipo==="desconocido"?10*60000:Math.min(Math.max(w.seg,15)*1000,10*60000); const p={tipo:w.tipo,hasta:Date.now()+dura,msg:w.msg}; gemPausar(p); e=gemLocal(w.tipo,p.hasta,"",w.msg); }
    else if(saturado(st,jj)){ const p={tipo:"sat",hasta:Date.now()+120000,msg:gemMsg(jj)}; gemPausar(p); e=gemLocal("sat",p.hasta,"",gemMsg(jj)); }
    else if((st===400||st===403)&&/billing|FAILED_PRECONDITION|location is not supported/i.test(JSON.stringify(jj||{}))){ const p={tipo:"factura",hasta:Date.now()+3600000,msg:gemMsg(jj)}; gemPausar(p); e=gemLocal("factura",p.hasta,"",p.msg); }
    else if(st===401||st===403){ gemPausar({tipo:"clave",hasta:Date.now()+31536e6,msg:gemMsg(jj)}); e=gemLocal("clave",0,"",gemMsg(jj)); }
    else if(st==="tiempo"||st==="red"){ const p={tipo:st,hasta:Date.now()+20000}; gemPausar(p); e=gemLocal(st,p.hasta); }
    else{ e=new Error(st===400?"Gemini rechazó la consulta (error 400). Probá con otra redacción.":st===404?"El modelo de Gemini ya no existe. En Registro → Consulta con IA tocá «Actualizar modelos».":"Gemini dio un error ("+st+"). Probá de nuevo en unos minutos."); }
    e.tecnico="pedidos: "+probados.join(", "); throw e; }
  const j=await r.json().catch(()=>({})); gemPausar(null);
  let apagoWeb=quiereWeb&&!webUsada; if(apagoWeb){ const n=gemConfig(); n.web=false; gemGuardar(n); }
  op.aviso=(min?"Respondí en modo liviano (pedido corto) porque Google rechazó el pedido completo. ":"")+(apagoWeb?"Google no dejó usar la búsqueda en la web con tu clave: la apagué y respondí sin buscar.":webUsada?"con búsqueda web":""); op.liviano=min; op.usado=usado+(webUsada?" + web":""); op.pedidos=llamadas; op.fuentes=(r&&r.fuentes)||[];
  const t=(((j.candidates||[])[0]||{}).content||{}).parts; const txt=(t||[]).map(x=>x.text||"").join("").trim(); if(!txt) throw new Error("Gemini no devolvió respuesta. Probá con otra pregunta.");
  return txt; }
function abrirGemini(){
  const c=gemConfig();
  const cont=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  cont.append(el("div",{class:"note bad"},"⚠ Esta consulta sale por internet a Google (Gemini) y puede buscar en la web. NO escribas nombres, DNI ni datos de pacientes: la app lo bloquea si lo detecta. Es una ayuda para dudas generales y NO reemplaza el manual ni el criterio del equipo de salud."));
  if(!c.key){ cont.append(el("div",{class:"card"},el("p",{},"Todavía no cargaste la clave de Gemini."),el("button",{class:"btn",style:"min-height:48px",onclick:()=>{ cerrarOverlay(); setTab("datos"); setTimeout(()=>document.querySelector("#gem-card")?.scrollIntoView(),80); }},"Cargar la clave (te explico cómo)"))); abrirOverlay("Consulta con IA (Gemini)",cont); return; }
  const q=el("textarea",{id:"gem-q",rows:4,placeholder:"Ej.: ¿Cuál es el intervalo mínimo entre la 1ª y la 2ª dosis de hepatitis B en un adulto?",style:"width:100%;box-sizing:border-box"});
  const res=el("div",{class:"card",hidden:true,style:"white-space:pre-wrap"}); const aviso=el("div",{class:"note bad",hidden:true});
  const btn=el("button",{class:"btn",type:"button",style:"min-height:48px",onclick:async()=>{
    const t=q.value.trim(); if(!t) return; const m=datosPersonales(t); aviso.hidden=!m; if(m){ aviso.textContent="No lo envié: "+m+". Reescribilo sin datos de personas (por ejemplo «una nena de 6 años»)."; res.hidden=true; return; }
    btn.disabled=true; cancel.hidden=false; res.hidden=false; res.textContent="Consultando a Gemini…"; const t0=Date.now(); let modTxt=""; const pint=()=>{ btn.textContent="Consultando"+(modTxt?" ("+modTxt+")":"")+"… "+Math.round((Date.now()-t0)/1000)+" s"; }; pint(); const reloj=setInterval(pint,1000);
    try{ const op={estado:(m,w)=>{ modTxt=m+(w?", con web":""); pint(); },progreso:tx=>{ res.textContent=tx.replace(/\*\*/g,"").replace(/^\s*\*\s/gm,"• "); }}; const a=await preguntarIA(t,op); res.textContent=(op.aviso?"("+op.aviso+")\n\n":"")+a.replace(/\*\*/g,"").replace(/^\s*\*\s/gm,"• "); res.append(el("div",{class:"small muted",style:"margin-top:10px"},"✨ Respuesta de IA. Puede equivocarse: confirmá en el Manual de Vacunación 2025.")); }
    catch(e){ res.textContent="⚠ "+((e&&e.message)||"Algo salió mal. Probá de nuevo."); }
    finally{ clearInterval(reloj); btn.disabled=false; btn.textContent="Preguntar a Gemini"; cancel.hidden=true; } }},"Preguntar a Gemini");
  const cancel=el("button",{class:"btn ghost",type:"button",hidden:true,style:"min-height:48px",onclick:()=>{ if(GEM_AC){ GEM_AC.cancelado=true; GEM_AC.abort(); } }},"Cancelar consulta");
  cont.append(q,aviso,btn,cancel,res,el("button",{class:"btn ghost",style:"min-height:48px",onclick:()=>abrirAsistente()},"Volver al bot sin internet"));
  abrirOverlay("Consulta con IA (Gemini)",cont);
}
function cardGemini(){
  const c=gemConfig(); const key=el("input",{type:"password",id:"gem-key",placeholder:c.key?"Clave guardada (pegá otra para cambiarla)":"Pegá acá tu clave de Gemini",autocomplete:"off",style:"width:100%;box-sizing:border-box"});
  const web=el("input",{type:"checkbox",id:"gem-web",checked:!!c.web});
  const limIn=el("input",{type:"number",min:"1",inputmode:"numeric",value:String(gemLimiteDia()),style:"width:100%;box-sizing:border-box",onchange:()=>{ const n=gemConfig(); n.limiteDia=Math.max(1,parseInt(limIn.value,10)||60); gemGuardar(n); toast("Límite guardado: "+n.limiteDia+" por día"); }});
  const panelIA=()=>{ const u=gemUso(),d=gemDia(u),L=gemLimiteDia(),e=gemEstado(),ult=u.ult.slice(-5).reverse(); const nd="no disponible";
    return el("div",{class:"card",id:"gem-panel"},el("h4",{style:"margin:0 0 6px"},"ESTADO DE GERÓNIMO"),el("div",{class:"gem-estado",style:"font-weight:700"},e.t),
      el("h4",{style:"margin:12px 0 6px"},"ESTADÍSTICAS DE HOY"),
      el("div",{class:"small"},"Consultas del día: "+d.cons+" (límite que vos pusiste: "+L+")"+(d.cons>=Math.ceil(L*.8)?" ⚠ cerca del límite":"")),
      el("div",{class:"small"},"Exitosas: "+d.ok+" · Fallidas: "+d.fail+" (límite 429: "+d.e429+" · saturado 503: "+d.e503+" · rechazos 400/401/403: "+(d.e400+d.e401)+" · conexión: "+d.red+")"),
      el("div",{class:"small"},"Tokens (texto) que informó Google: "+(d.tok?"enviados "+d.tin+" · recibidos "+d.to:nd)),
      el("div",{class:"small"},"Último modelo usado: "+(ult[0]?ult[0].m:nd)+" · tiempo de la última respuesta: "+(ult[0]&&ult[0].ms!=null?(ult[0].ms/1000).toFixed(1)+" s":nd)),
      u.ultErr?el("div",{class:"small",style:"margin-top:4px"},"Último error de Google ("+gemHora(u.ultErr.t)+", "+u.ultErr.m+", código "+u.ultErr.s+"): «"+u.ultErr.msg.slice(0,200)+"»"):null,
      ult.length?el("details",{},el("summary",{class:"small",style:"cursor:pointer;padding:6px 0"},"Últimos pedidos a Google"),...ult.map(x=>el("div",{class:"small muted"},gemHora(x.t)+" · "+x.m+" · "+(x.s===200?"bien":"error "+x.s)+" · "+(x.ms/1000).toFixed(1)+" s"+(x.ti!=null?" · "+x.ti+"/"+(x.to==null?"?":x.to)+" tokens":"")))):null,
      el("p",{class:"small muted",style:"margin:8px 0 0"},"Es una estimación de la actividad de este celular, no el contador oficial de cuota de Google. Para ver el consumo real: aistudio.google.com."),
      gemPausaActiva()?el("button",{class:"btn ghost sm",type:"button",style:"margin-top:8px",onclick:()=>{ gemPausar(null); toast("Pausa quitada: la próxima consulta vuelve a probar con Google"); render(); }},"Quitar la pausa y volver a probar"):null); };
  const man=el("input",{id:"gem-man",placeholder:"Otro modelo (opcional), ej.: gemini-flash-latest",value:c.modeloManual||"",autocomplete:"off",autocapitalize:"off",style:"width:100%;box-sizing:border-box"});
  const mod=el("select",{id:"gem-mod"});
  const llenar=(lista,sel)=>{ mod.innerHTML=""; const base=lista&&lista.length?lista.map(k=>[k,(GEM_MODELOS.find(x=>x[0]===k)||[k,k])[1]]):GEM_MODELOS; const tiene=base.some(x=>x[0]===sel); (tiene||!sel?base:[[sel,sel+" (guardado)"]].concat(base)).forEach(([k,t])=>mod.append(el("option",{value:k},t))); mod.value=sel||base[0][0]; };
  llenar(c.lista,c.modelo||(c.lista?gemElegirDefecto(c.lista):GEM_MODELOS[0][0]));
  mod.onchange=()=>{ const n=gemConfig(); n.modelo=mod.value; n.fijo=true; n.modeloManual=""; man.value=""; gemGuardar(n); toast("Modelo guardado: "+mod.value); };
  const actualizar=async(avisar)=>{ try{ const k=gemConfig().key; if(!k) return; { const n0=gemConfig(); if(avisar&&n0.listaT&&Date.now()-n0.listaT<3600000){ toast("La lista ya se actualizó hace "+Math.max(1,Math.round((Date.now()-n0.listaT)/60000))+" min. Probá más tarde."); return; } } const l=await listarModelosGemini(k); const n=gemConfig(); const sel=l.includes(n.modelo)?n.modelo:(n.modeloManual?n.modelo:gemElegirDefecto(l)); n.modelo=sel; gemGuardar(n); llenar(l,sel); if(avisar) toast("Modelos actualizados: "+l.length+". Elegido: "+sel); }catch(e){ if(avisar) toast("No pude traer la lista: "+(e.message||"").slice(0,100)); } };
  return el("div",{class:"card",id:"gem-card"},el("h3",{},"Consulta con IA (Gemini)"),
    el("p",{class:"small muted"},"Para dudas generales de vacunas. Usa internet y la clave de Google. Nunca se envían nombres, DNI ni datos de pacientes. La clave queda solo en este celular (no va en las copias ni en el Excel)."),
    el("details",{},el("summary",{style:"min-height:48px;display:flex;align-items:center;font-weight:700"},"¿Cómo saco la clave? (gratis)"),
      el("ol",{class:"small",style:"padding-left:20px"},el("li",{},"Abrí aistudio.google.com con tu cuenta de Google."),el("li",{},"Tocá «Get API key» (Obtener clave de API)."),el("li",{},"Tocá «Create API key» (Crear clave)."),el("li",{},"Copiala y pegala acá abajo."),el("li",{},"No se la pases a nadie ni la mandes por WhatsApp."))),
    el("a",{class:"btn ghost",style:"min-height:48px;display:inline-flex;align-items:center",href:"https://aistudio.google.com/apikey",target:"_blank",rel:"noopener noreferrer"},"Abrir Google AI Studio"),
    el("div",{class:"note"+(c.key?"":" bad"),id:"gem-clave-estado",style:"font-weight:700"},c.key?"✅ Clave guardada en este celular (termina en …"+String(c.key).slice(-4)+"). El campo de abajo queda vacío a propósito: pegá otra clave solo si querés cambiarla.":"⚠ Todavía no hay clave guardada. Pegala en el campo de abajo y tocá «Guardar»."),
    panelIA(),el("label",{},"Límite de consultas a la IA por día (aviso al 80 %; es un freno de la app, no de Google)",limIn),key,el("label",{},"Modelo",mod),el("label",{},"Escribir el nombre del modelo a mano",man),
    el("label",{class:"check",style:"min-height:48px"},web,"Buscar en la web (puede tener un cupo gratis aparte; si no hay cupo, responde sin buscar)"),
    el("div",{class:"toolbar"},el("button",{class:"btn",style:"min-height:48px",onclick:()=>{ const n=gemConfig(); const key0=!!key.value.trim(); if(key.value.trim()){ n.key=key.value.trim(); gemPausar(null); delete n.lista; delete n.listaT; n.listaOk=[]; n.descartados=[]; } n.modelo=mod.value; n.modeloManual=man.value.trim(); n.web=web.checked; if(gemGuardar(n)){ key.value=""; toast("Guardado en este celular"); if(n.key&&!n.lista&&!key0) listarModelosGemini(n.key).then(()=>render()).catch(()=>{}); if(n.key&&key0){ toast("Probando qué modelos andan con tu clave…"); gemProbar(n.key).then(ok=>{ toast(ok.length?"Anda con: "+ok.slice(0,3).join(", "):"Ningún modelo respondió ahora (puede ser el cupo). Probá más tarde."); render(); }); } render(); } else toast("No se pudo guardar"); }},"Guardar"),
      c.key?el("button",{class:"btn ghost",style:"min-height:48px",onclick:()=>{ try{ localStorage.removeItem(GEM_KEY); delete S.ajustes.gemKey; save(true); }catch(e){} gemPausar(null); toast("Clave borrada"); render(); }},"Borrar la clave"):null,
      c.key?el("button",{class:"btn ghost",style:"min-height:48px",onclick:async()=>{ toast("Diagnóstico: hago 2 pedidos de prueba…"); const o=await gemDiagnostico(); abrirOverlay("Diagnóstico de Gemini",el("div",{class:"card",style:"white-space:pre-wrap"},o.join("\n\n"),el("p",{class:"small muted"},"Es una prueba con texto de calendario, sin datos de pacientes. Mandame una captura de esta pantalla."))); }},"Diagnóstico"):null,
      c.key?el("button",{class:"btn ghost",style:"min-height:48px",onclick:async()=>{ const n=gemConfig(); n.modelo=mod.value; n.modeloManual=man.value.trim(); gemGuardar(n); toast("Probando los modelos…"); const ok=await gemProbar(n.key); const ue=gemUso().ultErr; toast(ok.length?"Anda con: "+ok[0]:"Ningún modelo respondió."+(ue&&ue.msg?" Google dijo: «"+ue.msg.slice(0,120)+"»":"")); render(); }},"Probar"):null,
      c.key?el("button",{class:"btn ghost",style:"min-height:48px",onclick:()=>actualizar(true)},"Actualizar modelos"):null));
}


/* ===================== REVISAR PACIENTE: cruce LOCAL de vacunas y datos faltantes (+ consulta anónima opcional a Gemini) ===================== */
function datosFaltantes(p){ const f=[]; const v=(k,t)=>{ if(!String(p[k]||"").trim()) f.push(t); };
  v("apellido","Apellido"); v("nombre","Nombre"); v("dni","Documento"); v("nac","Fecha de nacimiento"); v("sexo","Sexo"); v("domicilio","Domicilio"); v("telefono","Teléfono");
  if(!p.tipoPac) f.push("Tipo de paciente"); if(p.tipoPac==="adulto"&&!p.geriatrico) f.push("Geriátrico"); if(["alumno","docente","personal"].includes(p.tipoPac)&&!p.escuela) f.push("Escuela");
  if(p.lat==null&&!p.docente) f.push("Ubicación en el mapa (visita)");
  if(p.escuela&&!p.docente&&!(p.autorizacion||{}).estado) f.push("Autorización de madre, padre o tutor");
  if(p.escuela&&!p.verif) f.push("Cómo se verificó el carnet");
  (p.historial||[]).forEach(h=>{ const r=regla(h.dosis); const n=r?corto(r):h.dosis; if(!h.lote) f.push("Lote de "+n+" ("+fmt(h.fecha)+")"); if(!h.condicion) f.push("Condición de "+n+" ("+fmt(h.fecha)+")"); });
  const nS=(p.historial||[]).filter(h=>!h.pasado).length, nA=(p.historial||[]).filter(h=>!h.pasadoAcu).length; if(nS) f.push(nS+" aplicación(es) sin cargar en SISA"); if(nA) f.push(nA+" aplicación(es) sin cargar en Acuario");
  return f; }
// Resumen SIN identificar: no lleva nombre, DNI, domicilio, teléfono ni fechas exactas.
function resumenAnonimo(p){ const m=edadMeses(p.nac); const ed=m<24?m+" meses":Math.floor(m/12)+" años";
  const rs=(p.riesgos||[]).map(k=>(RIESGOS.find(x=>x[0]===k)||[k,k])[1]).concat((p.grupos||[]).map(k=>(GRUPOS_P.find(x=>x[0]===k)||[k,k])[1])); if(p.embarazada) rs.push("embarazada"); if(p.riesgoOtro) rs.push("otra condición de riesgo");
  const ap=(p.historial||[]).slice().sort((a,b)=>a.fecha<b.fecha?-1:1).map(h=>{ const r=regla(h.dosis); const em=edadMeses(p.nac,parseISO(h.fecha)); return "- "+(r?r.vac+" "+r.dosis:h.dosis)+": aplicada a los "+(em<24?em+" meses":Math.floor(em/12)+" años")+" de edad"; });
  return "Fecha actual: "+hoy.toLocaleDateString("es-AR",{month:"long",year:"numeric"})+". Persona de "+ed+(p.sexo?", sexo "+p.sexo:"")+", en Salta, Argentina.\nCondiciones de riesgo: "+(rs.join("; ")||"ninguna informada")+".\nVacunas aplicadas:\n"+(ap.join("\n")||"- ninguna registrada"); }
function revisionPaciente(p){
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"}); const r=resumen(p); const df=datosFaltantes(p);
  const li=(arr,cls)=>arr.map(x=>el("li",{},el("span",{class:"chip "+cls},nombreSisa(x,p)+" · "+dosisSisa(x))));
  c.append(el("p",{},el("b",{},nombreCompleto(p))," · "+(p.nac?edadTexto(edadMeses(p.nac)):"sin fecha de nacimiento")),
    el("div",{class:"note"},"Esta revisión se hace en tu celular, con los datos completos. No sale nada por internet."),
    el("div",{class:"card"},el("h3",{},"Vacunas"),!p.nac?el("p",{},"Falta la fecha de nacimiento para calcular."):null,
      r.atrasada.length?el("div",{},el("b",{},"Atrasadas:"),el("ul",{},li(r.atrasada,"bad"))):null,
      r.pendiente.length?el("div",{},el("b",{},"Le tocan ahora:"),el("ul",{},li(r.pendiente,"warn"))):null,
      r.proxima.length?el("div",{},el("b",{},"Próximas:"),el("ul",{},li(r.proxima.slice(0,5),""))):null,
      (p.nac&&!r.atrasada.length&&!r.pendiente.length)?el("p",{class:"ok-txt"},"Al día según lo cargado."):null),
    el("div",{class:"card"},el("h3",{},"Datos para completar ("+df.length+")"),df.length?el("ul",{},df.map(x=>el("li",{},x))):el("p",{class:"ok-txt"},"Está todo completo."),
      el("div",{class:"toolbar"},el("button",{class:"btn",style:"min-height:48px",onclick:()=>{ cerrarOverlay(); editarPaciente(p.id); }},"Completar ahora"))));
  if(p.nac) c.append(el("div",{class:"card"},el("h3",{},"Consultar la web (IA, sin identificar)"),el("p",{class:"small muted"},"Para lo que no está en los manuales (circulares nuevas, brotes, casos especiales). Vas a ver exactamente qué se envía antes de enviarlo."),
    el("button",{class:"btn ghost",style:"min-height:48px",onclick:()=>consultaAnonima(p)},"✨ Preparar consulta con Gemini")));
  abrirOverlay("Revisar paciente",c);
}
function consultaAnonima(p){
  const g=gemConfig(); const texto=resumenAnonimo(p);
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  const area=el("textarea",{rows:9,style:"width:100%;box-sizing:border-box"},texto); const res=el("div",{class:"card",hidden:true,style:"white-space:pre-wrap"}); const aviso=el("div",{class:"note bad",hidden:true});
  c.append(el("div",{class:"note bad"},"Esto es TODO lo que se va a enviar a Google (Gemini). No lleva nombre, DNI, domicilio, teléfono ni fechas exactas: solo la edad, las condiciones de riesgo y a qué edad se aplicó cada vacuna. Podés editarlo antes de enviar."),area);
  if(!g.key){ c.append(el("button",{class:"btn",style:"min-height:48px",onclick:()=>{ cerrarOverlay(); setTab("datos"); setTimeout(()=>document.querySelector("#gem-card")?.scrollIntoView(),80); }},"Primero cargá una clave de IA")); abrirOverlay("Consulta sin identificar",c); return; }
  const btn=el("button",{class:"btn",style:"min-height:48px",onclick:async()=>{ const m=datosPersonales(area.value); aviso.hidden=!m; if(m){ aviso.textContent="No lo envié: "+m+". Sacalo del texto."; return; }
    btn.disabled=true; btn.textContent="Consultando… (puede tardar hasta 1 minuto y medio)"; cancel.hidden=false; res.hidden=false; res.textContent="Consultando a Gemini…";
    try{ const op={max:1500,web:!!gemConfig().web}; const a=await preguntarIA("Datos de la persona (sin identificar):\n"+area.value+"\n\nPedido: 1) Según el Calendario Nacional de Argentina y las normas vigentes de Salta, ¿qué vacunas le faltan o están atrasadas y cuáles le corresponden ahora? 2) ¿Hay alguna circular, campaña o alerta vigente (2025-2026) que le aplique y no esté en el manual? 3) Si necesitás un dato más (por ejemplo un intervalo o una fecha) decí cuál. Respondé con una lista corta.",op);
      res.textContent=(op.aviso?"("+op.aviso+")\n\n":"")+a.replace(/\*\*/g,"").replace(/^\s*\*\s/gm,"• "); res.append(el("div",{class:"small muted",style:"margin-top:10px"},"✨ Respuesta de IA con búsqueda en la web. Puede equivocarse: confirmala con el manual y la historia clínica. La decisión es del equipo de salud.")); }
    catch(e){ res.textContent="⚠ "+((e&&e.message)||"Algo salió mal. Probá de nuevo."); } finally{ btn.disabled=false; btn.textContent="Enviar a Gemini"; cancel.hidden=true; } }},"Enviar a Gemini");
  const cancel=el("button",{class:"btn ghost",type:"button",hidden:true,style:"min-height:48px",onclick:()=>{ if(GEM_AC){ GEM_AC.cancelado=true; GEM_AC.abort(); } }},"Cancelar consulta");
  c.append(aviso,el("div",{class:"toolbar"},btn,el("button",{class:"btn ghost",style:"min-height:48px",onclick:()=>revisionPaciente(p)},"Volver")),cancel,res);
  abrirOverlay("Consulta sin identificar",c);
}



/* ===================== REDISEÑO: vistas "Más", estado de red, alertas de Gerónimo, bottom sheet, tablas como tarjetas ===================== */
function alternarTema(){ if(!VAULT.dk) return; const o=["auto","light","dark"]; S.ajustes.tema=o[(o.indexOf(S.ajustes.tema||"auto")+1)%3]; save(true); aplicarTema(); toast("Modo "+({auto:"automático (como el celular)",light:"claro",dark:"oscuro"})[S.ajustes.tema]); }
function irADatos(titulo){ setTab("datos"); setTimeout(()=>{ const h=[...document.querySelectorAll("#view h3")].find(x=>x.textContent===titulo); if(h) h.scrollIntoView({block:"start"}); },60); }

const ICP={vac:'<path d="M14 4l6 6M17 7l-9 9-3 1 1-3 9-9M10 10l4 4M4 20l2-2"/>',pac:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-4 3.5-6 6.5-6s5.7 2 6.5 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14c2.5.2 4 2 4.5 5"/>',reg:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM8.5 12h7M8.5 16h7"/>',stock:'<path d="M3 8l9-5 9 5v9l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v9"/>',inf:'<path d="M5 20V11M12 20V4M19 20v-7"/>',rep:'<path d="M12 3v12m0 0l-4-4m4 4l4-4"/><path d="M4 17v3h16v-3"/>',cfg:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',seg:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',esc:'<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11.5V16c1.5 1.5 3 2 5 2s3.5-.5 5-2v-4.5"/>',cal:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M12 12h2M8 16h2M12 16h2"/>',res:'<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 14h8v7H8z"/>',nor:'<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1z"/><path d="M12 6v14"/>',gui:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',luna:'<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',nube:'<path d="M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 8.5 4.8 4.8 0 0 1 17.5 18z"/><path d="M12 11v5m0 0l-2-2m2 2l2-2"/>',blq:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'};
const IMGP={"aplicar": "data:image/webp;base64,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", "pacientes": "data:image/webp;base64,UklGRnwqAABXRUJQVlA4WAoAAAAQAAAA0QAAVwEAQUxQSJ0DAAABoENbmyK5+aqaFlOhGYXRHkVmpkyxFJmZ2RFDqEiZIUcxM4VmO9rMPDORprH++gTLe7Z+c0cEFDaSJEmRlbt7/x09Fgkx69gkNgCwZP2zn20/0KNwwUXYO7D9s2fXLwEAEycW85w4tUC8YuPmfV/92u33C+GCjBT9fvfXr/Zt3rgiBmwazyNRlgLpja8fHu8IgxDpjB9+/cYUSLNofrBpBFz66JYfT5OkiHMi4hcmXib+1SR5+sctj14KRKmdj1cpzM0v7O+SbJraiV/4r724umlIdve/cLNBOucv4gQYe/9LRzZVLQxIpK4a0n35/hiQxHOJiYGrHjhGSlV7Bie+roQ89sBVQGzm7tMMhu/YSRalY6DiyoLceccwzBx9lrHA4tf6LCrPgMVXBfuvLQasmRNMPHacUgsDF6mFx8diMxfEGHj0ZzbCAEYa/vzoAOJZk2HRxwUliCVFWHy8CNksGcJlWxzFM5DxQrflMgzNsldvpXPnGsxzjluvxtCsuuoLNjWDmrrhF6tmcdnkBvhm+gUmwYqJDfGtQGJm0gjLJzbMtxzRDM4i+8Cfb5jPf5DBzqD2wUoaBjqNVA/aac9YrPvDiw81Xvwf62DN1CRYeoruXIN9jqeWIpm6dvQ1Nuca8Gv42qhNpv6ON/ecMOgR17t5ym+Y2Sv3sWLgU3HflTab4p+buJelDz2+5L1IJn3DDGtPSMngp5QTazHxKUqG3p/wrMDT+0NJdJ5BXPOlK6hACvflNRg8zwBebsRpgJPmZQwAiHHhPhZUIQX3XYgYyPBYj5UOVOw9hgw2ij5h7XXA1/wkimxsrvmBJZVIyR+uMXGKt0o2WtCwfAtplB2ieC3wwkNZhBXjvqYaqf34CmBDl5rA7gaYTTWdHjjWm0yyn170QDz3J4u+nfCZinzit4vu+YmOisTxp3ue7mhD5+ltfYomCPvbtujDlj05vSZ45ns6QmUiHSoU+QtUsvWf1n9a/2n9p/Wf1n9a/2n9p/Wf1n9a/2n95/8Z+LvOikUjuxyNDIA0sjTSyKRJI9spjYy0NLIG08jsTCP7No0M6TSy2NPINFAjG0SNjB01sqpUyHxTIztRhQxSNbJ81cjEViFbXo2MhhWyTtbIDFohe2uFDLs1siBXyFRdIZt4jYzvFbLy12c5AYXWLVBogQSFVmJQaMkHhdaWUGgRC41Wy9BnWQ6F1v/QZ6ERhVY00WfpFH3WaFF2MRiFVp0BAFZQOCC4JgAA0J4AnQEq0gBYAT5hLJJGpCIorqdTq0nQDAliO39a5oAcBTAG32HOEPEBClYV11ehNDl7vzwrV/mP8L+1/7r7sfDns7znugf0L61P2M94H6W/8396+AL9Wf+h/k/XQ9gfmI/qH+u/bb3mP9z6rv8D6g/+E/3/Wa+hf5c37z/Cv/WP+Z+5f//96j//+wB/9vbd34r6JfBx4w/jHtue3/SXe4/BX63/DcXfyv/0fUI/Jf5h/mfzO/t/JjgB/Qv65/wv7x/eP2b+I763zk8QH8w+PmoCf0H/L/sJ7tX+D+2no//O/9F+2HwI/rZ/0eBr/YguyJMTb/BDJ4z7jGay74wUSVK60g+j5tzKmhEz91oAtH7mPt5eCjCTRXDkBKBbfOkYXL8VJDg75UUYp5vKsuPKlrfcNdAj0FlHQq6FfADTGlo2a1MZ31KR3ma/7n+8Kic4Xyc8k1WppU9xXlVcZdd9Lj0X3epRH9p1X7p9dlrMloAS5efX3vMUsRe8d7HgskKElRCa3eEsAU0qILh4uwG6DUVGwhBXVBi0AjiV1kAYYHVo6IJO1wKSmhqBHBbh0KgzU4flXyVubuKzXsK2wwY8vZIjsL80JSJhGKCTgkYJt/Uc7N8x/qyY22MZhj5565eiiN3JfHpFh2aQ1EfJEt4DofvDcWTlUjGhJJdo6V8OlmbGFtia4+4699zMSk87DQq46d5S5fPL7M/C83hCDmZtxDT88Rf6Iip+tYH1kAuwtNOEB65l7If9d/TfjfG13PUft8TTfKT6FXlpc0ztiTlM1OBMN5qAuZCM+Scn61xEYaW8X5x5Yr87p9HhsmU1Y/RQgGBHaBPCfbORFz4Lr2TwEKnX7dExpjFdbyTB9JgPs4Ht/1GIEckXkqdYyvoyb+N6ByXJY98zazA2cZkBYjmBpFwAVI7giQbtIAC4JB8H/Ae5DM2mUe1RgQVeD/WyPuGmsx0bIKH//VVwfDAdSu7fIRtPc5jqgK05OHDr258tF1XdFY55xS5s2Et0GA7YF0ubbLCWauKsYNE7MpFj3ZLMg0m0nczz4t0KbfEtQpBM+XUrsF3/rGIY/nxm6gVzu1cgCnePmdcxzA9/eZox/oOsYjitOFN+ufkt+3RYSnuz5py3PNX7W4YON8LQDm/zNLTk5g8ng+ThDowQapbXmpKSIQGyN1hKwCoXBSfu1O+xFyRtk7PVmknbdxpnr40wWo37stbmViczMgFFd3qNPUn+PL6RQO8Bcjc1VHPJ5hHFeyNmHTMf4Gf70Ao7KtMrL9kJPw2hCCQq0dDY2sxNxzwtJZc1NGBDEPEn9sCZc416lLhAV1GFjoUc5Pj/uFqxsah9puPn61q9no3Qjz+eOa+gKOhee0/bUctbMHSP2RfhFxGu8HHlpOmCYQXJ5YShnuFt2T026n9BZ0Brk+mx2yhYleyB3mDxJjqHc4oH7wtE4IooC80i66akFrLUSByiAkP3TGvGMXciATzJPLrwmhJUsWyd9Pyyxj+zS7xdTIwwtxU10qDow312csoY1Qy3hSlj/JJiHayQUQruWqtq98MECuKmYeL3xIFI1rgASeE3YjGpL+Rz/y72XpC27KLPm7JpCdaTCMAXbpjhfEhF97FI/ee70VNScgDLe209hTHH4cpknujFKRd3iD/JuylJXO2WatbfHMZdV3zryppQPf+L2N3bG4JI5iFNfZ8Ec5n7IAD+x0PP8q11WydOOv0q/J34NwN18sXA/K7pKrU+hsr38BMoH1T58Edd5cBnb9hmaXDLKjUK5qvFUc890PhqURy+UlXSUnOznfgav6cGaJ+kJrSgysRyJ0Dyq90/66Uy4VrbVTM+ggROxHMYjh0OjBzs/h/Ng8M52wcCV5yFf5IU1L9eg0JX9g2IIhd66eIb6hRueXjAGvUXfZ9Xrh8zymwFC73vitaz9HTCT5zUlmnr27oJlcsKvDkQCKVeUrFarI3D3NsRHADbc5RpmPv3h87bs5h879uj7UvQUAkeS0hq9wmuhvrEr0s3sTA29zxuuFGmzgnrVxapBzCR3ZSbWc/wYkSB0SPw747bezEMEl1AuBoQ+BeSZdWCy1/eO+LZwFZiq71da6bQDi3OJQ5aNej6huA32pELjWGeRG6rTjyBsH0qHtr4JACsjUrcuhLPprGBpalydjNr1NvXIEECmoGnpESQmRFvfJfYejYqmzKt0k9uoYBwCzs0HXDGrF8UBJAeX+N+rKZDqysWVVrE3WUKZq1Fn4/AH9eZR8GUL7DddrvZaV39WTjDNiWJXBTkMtIBAb/pqPpY3krNACXk5jisUfMQY34i+h9/yUC+nOLVxWQAW+KB8mXArjJemcS/1rP8Qfdw3dSFd1obwYAacqg9foLnBAsPsk9yRSTHjhIeH/Uqg4dpeHUIK6jI0rNrYTMkVvRTMvx779+B1TDMP8p6l+fkOPsGl7BbK5swG0CQ8Ec+cwOyemMtwwj0UW4/yXsnjE8MpCv0JhS/hhyQU4+32itNizKOSFwYOyHE0A6GA7KKeCRFJ/eAQti+fSJNtrX9/8eQKfCTMTsHhHvdROmdtRnU9cv0pefJIsuH1w7kqtJrOepaQuFTccJJd+SEcy9sz//88DuqlUrqqha6dH/dZVvGsjRx2vH5RX/UW707zDSYVdXf8fsGR1mwfyiAbdlUBb0LjYJqej7zchijqTSrWjUs1ne9/2wZ+a72aCgpRQKKuKWLpPy9eyKBm2GMBTGADgI3xs6gb3zW8vyqNiqff5hgDOQ665ZvRN58KrzDr8Ce8hy2exYk6NzIBsbWtS5U6RFowkmtj6H3b4yqAejeK/KgsFX5rhvWaBFs99Ko9z0VfpNqFjpFk+3n85HJScMjlCTz8L4F2OLDAYJxFckoQUpFB/fdljdXzQDmtuArY1h5o90suP8uUOm2YiKClJNEx7ZKr428nvLMVz6576AEXPh+sE3KscBhCowzkldbA/wR3P6IbG6ykcemxRKV6MrEHArqPVp9/u1dt9K6WwEwrQRAVnCA+EBTctwd9vF0Zqa4C5rjrgxYWbD8kSJoiuS0HMcmuEWvjQTis7kAcfaT98kepIfVSQFnJ/09JxxKkWLcFGTubWwGAuodPEfRR/Iemv+ohA9zMQbQHvqq7/3J+jOSru7W8TGaukfl3wOn7M1qIpKWxHk0MeW74YbBjaFCiyabt3an5dEwFouVEDE4tSXNziTDY0pfN4iUxJEbrWXgO6gHMYYIVcQcK4Nejhd43LavUooq4K91GPBiUVRWxaFbFqVsHCCitQOSTmC1gefoROQCoss5igMriVouv7tqxTzdTOamYZPoPkER43lYd+6H21OpQ7m6ODBflQMLETgDnJG2dCwYV2jgfdodxcaS1oRncY2tP3koobimzFLYbFii7T8nkRPXDVWfmB9yKAAtVVjDFFpQbP14kA1vrXSXLLSfUeat+CbnG0LSZfP46yvlU3QiqIse52lq87/j4U45KhT0m+TeaiBnAFn8FMdirXN+zbretkep7YKTIhhrbDmtMBWq/2nxJkJoZakxDUDJ9FUTEQTybZr8gdu4cMxFg1+WwQeFdDCaVsGbg8w5Dsn+DIIFuFv/5sAB532RRadICPMkA86HzpHTCYwB4SSTtM+ezOB0BiHlDHvWfdfIcKC1FayXSLASc/lnqshdsxirBUJPZWzdHk9lYbqv3u11S4KvPHcJ/7ZtERYa9Mki3mEspzFL9BYkT92Sa5FSwidRUAS890CeTvnXYkkhNf64Af6EWmBMUryKoVj7InMadQabCc94czhXxZt2UMwSNKKV3UX6bO+5+m8jm5WoWxBY31BjizbBHXn5l2zK8768aAf02qHrxxtKn0nLyhjejEHPrAF7UcHhSth4lerJ2LTbF65qnlexwxt/x4VcFllYl8kHowAf/jpfWsP2HwdJOcH4+i2aCxnB4doUQEt15ofIsQRDYn4LD4i/ciAnKJGaFRvIZHB87sqCcSuOt9fvUIVjsJGTr+lr1VL4Nxxl0pWPDWB2WLQe6jPdy+9nsNaaBIExB2ENVo1ElvRhnZN+xvc22SR7YjSmoiBTUkxSHB/hxIPMcSm7gS4SIHiINcOR7bXmRAFcvREnW6ILGr4pvblIGWpr/I2MtNPi8j5UaqdRIdWTkIUmaFiSez+v8vmKyJ3y6f0sSEWfwZumMHtMTIg+8by+9OO25R2TQ+nHKmf6ZkFykPyRAKSw/buNGE0N5VCjhx2PKBy/Q6TOupqgLOVnFdbmgVFrEkf9+szCaHMA0vdDTAZ86OPA/0FPxoLzVRzSjveoa1KViqL8wEPwrSRXavlTQdMUCdeB3wovDw3GmkAZtyLvaSUpq8wR5kJ3ZTBwl5ZdWlAkwVuOfGqvpMdOpFmgjnZpNpTMJmsU1qQZbhxDLtdPGyDCdGIOteETg3nhcbV4KlhMJS4uzp09AmjAoD2XyPLwNgO5npMf0pqKSY3Gd7bNjpeaaaa3w4N+lY9o5BDdmaADR6vHClxVctlvJZMiHOEgqMyeyzpKQHSFBfop1PtDxelS7niAL8oXhzw0lcl+qcLhGKfz7KL1odOVOtkUE4Lxr2KK+SSWNn8MbmP+UrYdPTvzmyLrJUyS2hF98/ccV42JpxqoiYTILfwZAYNGPWM5vXyoz/HUaD9dsE0PRO/KNNOkL8oR1+k6yGc/5SuA++4K5lj2LaGpRIatwHOJPAEHOGpkMOb5tRGtiIjScs+rMWcu/0EGIeNDuYmBlPPQlNGmbMnos/qsxItPdAwhhE2NdYPXarV5tpCPZiChy3Ql+KCFgtQDnQsULdTtdZWOalG91nC8eScvfKU7zyMaRCCXxNw6oLnfqztpVlBhwKQGa5F1OsWNHk1ul+9VBIWTmbP9Z4/iz8bXPjExvXqP4kOnf9ycTSPX9Fh6vuRAh+04fFC772eoRIACOOd1CS90mVm1D9yyz6DAHtTG3F3G4p2AQHZAV8KpS3PUy7kKXt0LXp8XbyhQvOIFyQ+LVtYfllESwbYQz7Trvkkq1t7p3usCzTvDgL2cEWvnRoTsAC4CsaZke6ZWo7eF7RkjvUH0SRVXTp4zoIt17JbjOHWN6GSuZaMWTSTNQzpC6AUyCAgjUZZsEYzZtbnTk7JRctVR9DoTjei457YRxgKpqn7FRNuo1AE9ex2L6zt3r4Wu5gJa32O7iZn7QqBL0JHDUgwF5uqb+ZiKTJI+sHdA4OH2qQ08p5Bt+uAWYBfCIo4k6pDPUogufSrnT5dxKqSGibopcR8yycq4idlD5RM9AoyZdbaPWcFcKJN9EKm1iVQX/S4nTxBTeiVYsarWOp9YHKvVDUiDFY173eVszgfQQm1a1Ta89Vax8rwsnH2B0r/FtZ5XcOOECVSj6GDmwz2J1OmYcL8236FjBJ7J5/b+jqb68mSVKRIbh3J2c+pbyphOzABxSsiefIK+vKLiV1TtIPDJutzUbCYU+o/TKIkh/vLw8MZPB8ijA6bfZsFW4a8QAlwZYpyRJka8Etgf/UIK9QlIzdeF4AFdIZwWmqBnUsZYY7Wh2UEoXw+6EiBPuUYHwL0ijFiVhegDj/Wrt+QAXS0uisLrjuNBsFNZbzO1RPdhu7l/80jrp0DcgXSDJS/E0AhHYZn/GknPaNdQmLJG+H+fdkuBD8E7/elct4Kl6PhBQ3m6Cg57Om0y+QyQyUWzPzsFkogeH+9YXtQABt6EigP+HwxBZSzXTvtiSuBrAEl0k0AGFJ5ykkKzfU8auvASqzQ0CSXw3xN2ScKLQuoJgaP+OQW5Cpym/gOT/gbU+LczVznNSjfsjqG30tlqF1BrKVy6i1o3XXSF0FLbgJeOW4Qu2t4WhmUeKV5bATuxu7uGZkSfinZRBshqQm0HQPYC++7122bVxKnbeMxX3rwWeRLA/kP/qDOZHys4O+/fygiYmUgd+W1pErS/Zb2RwCwFCL5DcHDkAblpetX6cvpZcEbjUBZo7LXS2iWWVVOYnqCx36ZJZzT0LBEymlNylHHeSkEzu/NCnAL1NiRcyPUAt1+aNadOgfn9KFBJynIsQsrYhjO6gHVhnNlCFI/D8brsYnhFZn4fSX2uicwlxLVClqtOvjYQHaog79LaR0sEEf8gOi0lUtUiagIjGh7PIrYEcAw54YhztFnGFi12U0vpHKpaJmAMBTq8ZKrXAHfjKyell6imWhVqO8y2TLnOgAYoZ3MWkcZ6fOwxdjcm3uD6NCZSdLHoXwzlw7CHC2vA1BX6Nu9BDiJYEEe81s9C/EGCg0h4w+PjJ7SApfAs1NvVLcTEhtUdGtNIAvXzHxMWRi7cdMZ+Qf7f/TK/0rsPfhylTB+iEUfE3jWskrmN4rruVYMYOb8twgTI3NfE+YLnsFH4/v5sFu1vhtHRaGH8jryZDDUcQbrSfMyhgVrLeO7IZQapYyi1XeIGG0xNvWoGG+dcrBktsVZwqyB8ZV9SmpbI3//Zms7lAlOtCXyPjiUXkMZaR6JIzQBEcL7/jpv+XImdMDB6Ada/lnhi19IqN6JDleMOzjzv2639F4r1UOWrRCBkkmmkvzGRamHaVsFijH8xEeWnugENLH1yr39S7Rc5ZInwxo8A/dcBgiD6CFQKLJiaQ6pNKZ44BtglHt65mTLOlpkzfG9RA2oIU7nYnt7RcBT65itovbkNLdLGntLTrGKnODIistjEL5Gf0+vIrVkUv81oTet28RHpCDyQvQjRxYp61sebccXWMmlyPnH63RADiVu4d0Ys80rcpbQP2EuDeBzdQGpj/R8yg9WZDIk/D4Rxy2asu5RqrhEW+/0KJy4kJpZpoevtrkMLtYmcI10QAaPIPcR+JPBUKVIeoOjXbF6SUw07lqOBpLusmra1RaaniGnhHSJldH1K7GAk+8wYjWWiBEqNoL4c+DfTV5gb+piYq9X0FpKVtqqpiz8ddAQi7B7ot7PXilz8EUZU2Y9R+A5Ce/iKjBro/qvHXyT/DAKv8RYnRUZlBOj6f6KiR2VFjhOH9/lrqzFEcOUxfzYprVbDMZkwlv0y36FIwAvZCRsvqjbXzRo2JzD5fbwxQcnQ6wm6Li1TqF8hiJDY065oD3jnbbjF2nutFkSCGWAxbtZ979q92pODxczR+zK8jG7QIFLWHy649h3lBvGkeVisQfKbtFA4mHYWM++B8JCRbUQzSj+olFQ88x7I0m8IUJwX0kNKrCE/9pRI1Hq6Qku9Z8TokEFanB4iMWXDV+80BVVPUFaB9DgHsID8Hr6hsGriAlwgaOz/aFP4ln8h0b44/efvjExv6PAlFVndRttjl0aHvoJUH0ukvO3aAsq8qt+Ze/PPcmf1CphC0lmKXV5q74RDi6zdxJHwHWQvEdONkwF94TvVm0+Md7wkQvCBDiPPJZMb+VX6ZfY1uNlybPI3HC788XWfFLupmJ0tawB0xitQQgxOvZOk/UFs2/mhgs3eMKoWc8nb9HYbsd477xsb9Bfod/bWKktwMtPNs7qD6isEtErA5Ve8pjxcmVipuUjkzocIf1999MMiHf3dP5NvW5FkrPRpiO8hUatBvz516M7fzGZYX1T3EW3OMtLWwEVhNe4h+sn3/q4Q1Lmi8ULTQc0wKfS78oCgtKwkJ2cLiQmM/IWSY1vJErQFQzk9/9ESFQbH9rxR1L89MQ9zzMRjuydU/gF2VcbckJIt2gPWPClYBcazC/s25yB0CQ9b7Yxy4dg43BTd790nqMZx+LDC4itMYGhy1lInGrVrC87U6sJSbNZ8sD4QGU/tqQrpCzhkQKGoUX6X1ogVMHkDb4fVQVDZfqzt7gRJEwZ304uREIBbzzAs828yqR2NxnUjSmj7YjdfTS4yxIj9xQDuKPeMgF48yfrluHJ/X+zw4QJq/NFzATi20I6JhCinbN06kPytInUQGFQBlevwGmXyVaU0boBd5XW0zhWT3sLd+RK9bXpBFwUsjBln1Oj9b22QpuFcHj+tKcYXCHWBzuRcVF9khXDel/oZXuanKxmy4FmaEsmJ9rOJQmhCnMJ5gM0gpixEPC0TihNNEEmv83B9hXZN1gvf7QAhV5nan80qWffvsrdaURoKzKoFpfVJcviHCgUxUgTH26XQRm1DtxwVfhfNMQEGB37nkCIFl0epvj2yd0PInTNMygiJOnkhdgFv/y/uoFaNwt6v7wPV8XstzPDQSEuUXzj5rAaOIx3JPoGp7LyTDC5Sc9LArA1JYzERNW6q4UGQUKbXiSMKx04AnNpdV9XS/1MRWJKdzhZXJt1cjUnDMmvIAXcWfeXRHqV6IKzWSwUj6PrKfmA+Dm6LDAogJJCYv9sHFpC6M2p+6wKeLyT1nawoidOOpIFuip4jLMOGxkT+GLmf5ollLRQCy1Nn86cYjMLkuj7XrVg0yEh2E3EcxAm2eWoBHoyL3ecWgysNXufdLTj9KujWGzzIiIQnoiOYQOVRbAoAw38DHeDVKe5I3+rNjfNSdfY1SdKTb9V2UQWbdcZYFEy514M7roAZGlXq12V7SppwRdGKCergabP61EGrE+x8ZtxHunk/pshDvL76y/P82ejeWQdyBjwUBVaHRdXMggZ/L7D3ARjdHIFm7VGWIO6MFk3i4wh+hEd2/XBth7nqRRWlZJN3PPRReRSwLl8qb26JLmxW0ywuwmaGWFw/0IXgetIpqEFilyIvDP7Rf4ro0wGAvRasY+Le6wstHVe06DRsba7Ksp7UyAdDAfntpdkTEZkcrvo7bLvBQKo3V5AD5AXxe4TkXJXDp7QkJUcEJHKezqACKLG/zUzurNBFEbgYHXushr7WTNGYTJeY1/kt/6hbQ+dqCfAfEhqPfUcH7bpYiW7AB0q71NFWW3JI/BheUIKGBpTwVqG0ZyP8kHs4z7TtUcD3pDRxZix4LUU/Mkwcq2tmMvJnHv1YDAe37dZ4NhQvJZiM7nqmrinp/tva0uatFWSzXgxOO5q8CZxfhctBhKOof7dQyD+BHoE4gZJHhtErz8G/MI0kJEC+uc+BXG8NTVHbRuIwt1Fi+fzoCTc+mWDoEBbgAXJA4JENGUH0AL41tX43h5coeELD8lmLQYyobUia0HIjrtlysI9pObCBTnXa5VUGsYfqwrCL6Ok05zW6ipONTh79Ql7I/jxkFV0gyTnfSdmUB13tvEoR7qn37T+cl9V2jNau2M+8la0Z+2iRxFELi2lPbK91rLuk37RL6de7LrkG7UwN3oezdKYovudMqVq5iUAipIMisGhRWwvbcr8mO2ugcJbSCIwSdtOnWV+RHSgAAEoCGafUKzqdrdHVTLZIGu9r5iPDN5drYWidhuQDwnAeW1+2EoX5adtVpeDFvz+pDGETCi0UezUVc18ysdlRU/HcmiByhHs/xkClrZRGpXtFuDdoz1syxxp44nt16Uc141872WrkmPMVUvq5ztMCjcevRL2uUYhm6aTp91BCNnHYQ6QNKzYNpUv7IZRq7NIvmf2M9PftAV5BMUMEW7WhYGOPpxUThzyXOxVYfRUQtBb2t/VFa9EfSFvv55kuijDXPU84i1XVrsnQVlfQ994qHFOL7uXxkLlzE+Oy+jZX3WJfK8wTODXD1GD6wjiLd8keVuB/GUy6/L+EOFgH1rqpaoX1cJIM/XrZoa9K1Xl1sKRKyqBs/kcNdJJNy8HzAPvGcwq0OV0Mh9+R5SKqNiMMBSYUP4vjG7M9Afa1nfX4rA2Fl9CkxtSWAPLzoWopqcx41Id2DLIDgYnOqd4p60R8mgUy4HBrk1QM37giErFxZeYbyGKtqvANTXkcDVLhpDcZKuR+Eh4L1GTXzEGoUDCxksu4byJXoQFdXKaEcc23jsSRazKpF/3lUioffU02JsSn8fLNszk2QTZlUgOFoDk18A/Xu6AjbRInbdm+Qsf3Pi0UFHp4OY69yQoybnvGnvJumNc+fZGQ4rNh4ruWaW04HID4hsIk/4zBs6pPzOwyKLwmPKW9r6u48TYJK1Gf9xdc7t9wAENn+vbcqgJCc+nysMFFzn3oGCjD4lDcUVVr0V4srarB/838yRUoloVhTJCgt3syoAEUNaGvQPBg8qiLPRs/FDi8MJ9lWyCQzP+6BrVrOioARcjA7Pu60ke7CutYYQdQ5CFpDECUVZtSxhvmypf05TluxRrqf8GM+AKFmd5JIyx0j1kz6uVd8qwalEOTjOcWKa3TBxiBf9akOuBcslnTo/7zSJgpKu4SskbrnHXyWJHO0Pyd/z3azsTYp/nL9oe7OSAe7+gxJgKiVuc//8TXcjWtH7p3msD0lEKl/3h/rucx+QDqVDWCYf+6t8MV/Mgvr8ZL4K0gXym/360mKsGdICYx+gYNiIQYKj/ecTDgW9ox/MrarvH+B6T8wiYjWhTFqmO3T+/N7E44L70P6DZJzqfwMvZ+t6Vfo5qbzU6oyp6kYNOzxNtaaAE45XQL4HtN4yPuRWDFJNe0ZQob0Ex1nst9plZAb0MsyNjPxE353L5V+OzFyLuXLmcZIVrVrkt/i+93S5g+hxFrMu4dU+E+n+PFgncpbDAO3/nlR9EOok8ea6J8G3+d6taWCvIv+GD4MLFkxaKH/KgUc11uafiXiO5sfszZ1aNKSBPvx23mmtGX2gTdQlFDo07GFEKIbkh5+RX/mb2kKq5AY3pvdrIM5K5yN7kHSwNeXxNz2GHKYAoaebGSMZ4DcKXhFYnTikjYElQJuPivO7ioowJVCO315e+2hMXElw4zdo2DZISGy6A83H4NjzAH5o61wxs8Qe4MkcD9nttDAs2ZzfA9MEndRUDEWzO1NRuTOxeWrYa9GPwWkozeGrZ3NY91tuQP/Xff0dMCfYMSMrffpuU8/I6oYze/xy6VOwTbGP95ZCeFdh2ipmKbxzSpecAYzdFqY0ACA/Yy1hqfhJOukWzeJ0yCD/xfGe4C3LqGHf+7LjbEBIvT90VyKDd/+Zqh/89hgRjkRqYHWfcwcZvoxjuOxK16aw3xNnw7eGD9DnuV3E0Z+Q1WqASbeuqikufVawuTmQtOPxnx8wDXqVK0WSuMcOmH8r2fwLsZG+ynXfz57scNa/taogXT/k3zfe+urCoB5+uUgDQR9bO1Hfr0V2zHCSAmWAUjTDxIL6pN5N7gNbiH83GUy0OeP7adv+YR87t3YHqaIi5MrEV2MRKAzsI28JZmkO+5/mF+DoMbA9pFq4xIYnR/lJgzIc9s8nyUK2ZQwhwwYijeEDBNXFuphoC0wcE3tf5yQlkRzlVz8MFN1VcJ+g8L8z3P83putvs9Rn55R0gHTgFUsnrlqBa/Ba2BEXzrAzBXli3MaSZNwf0pYZTgj4fhR9/cO0gDdDwT1/q1p0+e8v5Qa0Wu4YBJ3GptWHeqP93/9H8DzyzC58pFtKeE1kl50bcZsjNAf5EXRfkM+Se3fQe+ibaZwZlq8IHNkOw4oUMDk6BY9845zRGxDV6KRgFyytqX/Q/gJDkrntipITteC432cSFcANx8UvguKM7BZdfuLupAEbY/GjP7m9g5m7W/vpB66bndouVHDJPNkr2p8RuZPgOayOUnxdmlUG2tOp3eLPhHH1cnACT4u3kaLGRH/BQ40qtJ/6I+Q0rOiqzF3XpWnXsDNwuLoBbqQJGhHmmDLD89Cj3nHZIa6MGVv8KqMhaqf2vFSmYFgzzCpQN3sApxNyX5M7CrjmaqOww/78ZdQubSGKO6MPlQcFAIWHyAujUiBdESsaTidaPJPCBzDyz+CWIM0dweEZmdrVipr5xxpApV8SXFFJTOCi/3K3TfNbs9SesrhEjX2X0M39OSlj1ubxDjpwk/vFZC6LXSWqFysNNz6l+dUwu3skojP2F5iUdTkpC+mtO8KiybtXsfKMZKwPM+Hyqy4FzTm7HLt7vyXr4vOnnUaITK81iIqC4DtXrJHHvD7MUfTKy2F+qYjfeqUUA363/rVUHtQqxOVZ5OQmEX3LX1arlVmyY1giRuitJVe7WPY5I+U7e2NYsqhjzBc7ekQ7E3QXJ69d/BoI4wRn7Nln/I6P5CzRFhgvLugdxfRqOepMy0kUIhfvoXagi64fa6T3OzQYfV/lTO0RXeXTvZhRkWh04q5fSDcF9foZc+tdoNmvNbhW5wnCHI65pHxgqyf86AUASHp6E0gxolIGlfFpauLGSjhGpevXNc/BSQTTb8YwdqmStrItvLnN5eiZJ1mxrGn+yqWpNTWDNifIbXV8+eq+oWc0rkix/xzNZz7m9qLw58jVyohnugRwytvaBh177tM3duGEzhWC+WZyn6JbdY7+VdiOqyy/V4It3QNsfD79C1HXiAm/ygQ/s5zCkHEm+F7pPL4ERuYFwAqngG+4LKmEHAW1DCLffMLMiMdIf4T5NjYf7XC3XhcJVf3mOY+1sVx/ib1HKxnqieQxsawzGZ8Xz+CL7sWvPEL6lB20FtNveJGiUQ/RW3gcrX4PBwj/SCOev4+dobm3SWAPqar5CxQfrx/XYjEOUoKJW48revB/sFLcVRtNSClcSDwpZsLfTHtruGyvbykzOWIbpejzCFCsdKMR0ILv8Siv4S0JayCJ6RHfo/T0hvX/f/z58g/U11KCylTVqMvqvwXgpDfB0MZex5P1pBdJ3KRvom55+SGBh9ANBtvI0xKTwQFB7k6kK5+d2xjnluyzXzOKyUVHc+YmhiNvfjnt5nk4ZCP5u/5Vg6AKiIUUM0mXPv6zvf06yTXDeHqkP4WXIzPGic7UWkmJEhFBn3I6xT70yLRTcY8wbn6eIBGQA7LctlzXqaB0+0iww9rg9C+AwMdAh/VJ8qoYQ6y4z6zaIbUcQ7f71f4RQVGt93+HnmXQn9QMkjM406YuK+LIA+iOO+BpJeAUKcKT2aISP6I8YsBRLvd+9/ROa7z6iK6uv1vrf+3Oc087c1BTNHnkLDqzLotvrbhcBTqBaOf48CuyXE5I1Gl6UzM/3fDvTwqPe+QJt1ccsj663MiOoeGWZkm9v3C70KHt2s5of4IaYziX/S1v0c/tuzGO35QB0himQG10nEJKEVWgBB7sAmQyBAbSqsW3+vMwzLZUO0mdxIY5m0JPsFoV0a3o86wVGgelGfNXO22LPRA06IsLXQOBX75yWyfV+4tgB4zg+dkAAAGxYIIJ5z02E0Al+6eERoaM39oq8qrEQ05bKjlxdupBL996Ad2Y/g78NV13MnKdEM5uxwVkmbNiRlf17DlufOrAEMg19TEy9FUw9dwEr6x/HHGbZ0FqTHXtAmn9wzHozw25m9XC2DfKNyKf3RE1vwAAAA", "registros": "data:image/webp;base64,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", "stock": "data:image/webp;base64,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", "informes": "data:image/webp;base64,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", "reportes": "data:image/webp;base64,UklGRsofAABXRUJQVlA4WAoAAAAQAAAA0QAA6QAAQUxQSEADAAABCsq2bZuSrbVP6Np12763ypr57KJLfu8fbOMLbNv2e2WrGDp7tfbCES33eo45944IR5DkptGuFOmYGTRvDGyXQYDi5Hl7z7v9mae+1ZwTzuC36Znb4955k4sdZ8No7QpRgJmLjt34ync64f0dboyLZgpQiG7E3bTNlz71i5L0jWZK+cQUUkrRk+QvT126edoom2IZWHTmg1Wlr5O5TnijTnplejAuEpSLo1CBwKor31HmXTcLwkZQprhKUC4MXRVg5TUfKevVXANjpLryo2uioDJcZSWZeflHylT3GiCjnpQfXT5TStkw99PJwdeVtQaD5Qjy9YPi0vDuWmXGtb8yb3gGzIg507UzpOCGk5ls/0jZ3oWtIT/aLtkwokBc/LvmYAAN8PeLJYuDJyp3K3MG0iDvrsiA4Yqy8CFtegbTSHxooRTdYLnmQ60FNEnUmNYMFBFr39MqA+tErB1gwwxr3m1leONdSNZv7+a3ZZBjPvprXWnyQ60Mczw0Ga6/Ld2nNQbaYJR+SknO14YPtRB5vpR6PynGjt812EmCv0dJvfbdTf1Ecwbc4CdTXdZdk3BDK8MeSWJXlbHvVx96+bRPyt32vTTtdW0w8I58fRoK3fbxskbuQy/kMUmpM93iz3xdg+860mLXHq4oV2vdh1+oa+p49p/cks9b1YLyeXSp/Q2aK9uqCSVKwQki5n+gJlSyrnE+Cq16St6qNpQ8/lEg0+7XGo0wmKK4TDbVmrkVQqptkozuEq3SDCdegkxmPKM1OwQ+kwSLfvZNO5Tw8yLBic59tmKPIdn1vmaJ4GM2/QVrFojzfvC5JYJP83a20paI56BhiyLOuVWbtijx1hfsER6zR/ia1myFiQYZf4GSHPuvsf8a+6+x/xr7r7H/Gsenv+smG1o0IdSiKa4WTdq1aBqyRROrLZoqbtHkd4um81tEUGAQ5YJJJBIW0WJYRPRhEXWJRWQsFtHLGESYYxEFkEGkRhbRNBlEPGUQlZZF5GAG0Z0ZROBmESWdQSR7BtEGGkSEaBG1o0FklQbRbxpEKGoRRapBpK/20NgaRMxrENWwQeTJ9tBBG0RwbQ9lt0Ek5PbQqhtEFG8s9b1BZP4AVlA4IGQcAAAwfACdASrSAOoAPmEqkUWkIqQUujasQAYEsx1uhPuUZd8OiAYA7Ydc3kH19+e86m2/578nf3j6A8YvqD+H52/tX8D8wHy+/3vql/S3sCfqT+wHYH/dH1I/tf+4vvH/8f1af4f1Df7v/metU/cf2Fv269N79zvhm/s//U/cb2iv//7AGs7/QB6l/t13HPcM9tssW+t/MfmJ+XGoR+P/yz/MfmVyk4Bfy7+q8TPiAfqz/w+QzoDfzv+/+iX9U+iH9B/0H7V/AX/O/7X/2OxX6O/7iIDa5ijULhbzvlc7FV3anNmNrs2cz0NXZ3VdQHvYlFjTG5S5oaRtoTDi5D4Cu1ekTwB/xKYOKVMzDfLP5Wa3bn2z/BkQECLhLTslYX+kzV3ph6vW2+hQrrkAhwfljTNXDYY1egsWNcmNnE4+/FMpsQEtYCn6AaEeG7uAHGon/HoBtZH4XjU1Yt7FLoH9EdJAkxeZGQF7ko9YLAOtPLIyanDq+CWivDrvMjk5O98RPbY3vhTY/NZTBGQjgT8FduRHBNQGcFyBJYYPgSnF6eAlIl6OKERfi95WON1suarVWKk9JNcfcaJ57jNA5TMtl5RC/rU71pvDhBURjrDMy+fiWlDk5ECNrLDj+I/xZjiouEPMk/15Hna1Xrvdh4lf+AFpRlZyArrMjP935ybIWA3rvfwmTQwuLswODQKPmdQ4KDkfNXOwqJWCeFgB4u0NrBrjTuxYOnpXOcUhzbG8W7m7JVj+sErd+oDkAa1ENxHElpUtXIxzl4/rPCY1RT74bd4vlTb5+jryw7X/pXMLcT5+AL8/BMV/QHhNMxy4QaWqAyFLHt11AxeYYaR34Deowvz0qnHNE/eAZXAB0SJMVV3vK09VCru8l0AzrjYcoOnfkWvlTedQjKfxPS3bVku5cPEaUaSa9QfWlLPhiuipspif/zqQnWF2pUtuvO60BFJQDoJgc5TwDgYI+iQisRFiW6gRpfjhOKVGJ6NmjYoNvuSHYy4B6mmvwC3MPNBsoB3vVE/2+1pJbOPYc48I45bcoj+DCfDnyT5O3s6dU790d70MB+mHquc2gWPYMr/+3uzVmA/qwoZVzK4rAO6PK/DE3EkPyTMzWsNbpx4rTHofDcezz/gQWEIQRIUWLpPD+rc0vxhB7Ndqz7R6/59xqPNtiQcMqQni/e9cNOceKKcegIHJI7i2KiK3zQlYWTCkC5Ldf0mZZHFj0prc8XpM/9KIFlX/d4ppypcCOHUe2TbOJ/EiuAshOl5NmzCrbTalR6c4eKRgxgz8t3fMb/0Yc6FBIHCa0u4wh+hA+BpKz/B7iJAKCHu/Z6MPp2ctJugA/r9Uf/0bacTXHc13vjBQawD1Khv28sBQNRGvCswM1g45F62oni/o+A7UidD3g7DOMPfFf6kncfNCIG2uemF5fRrpIoqhOmY6Jo78CHb2g2JZs5njIhWjYNNeCaV+0qkrM8BsgeaVxgWfHvjpcq+/Ahri6AYGoXMg+G5My1Mbu3qTRU06+9Z/a5YGrAOhAw7eI37456E6YJH65QDIfgbayB1fS07wv1IartiJ1sAERIn7seNo9XYr0Y+yuNrA4/ZNuihomgxOFIrIs9Bmh0+2t4PZ4Wv/mGJsDJvpf8dd6ZFuQ3v/Frj45VwYlUPyqd0TTUbgFNwRfsF14wc3FWngjcE6PlamBINWakLbwod0lviElgPMv+EFK/C4KkilOTKBOrIAPYt86j84YqmS4wMvV2RWfctSMEjQzh533pCWH0EQvD3n2v3tKRIOf09HNsfMVSCuAsL5eYZJvvSvB4BM/G9bcWb0WKBbcmzRkzwwkm6ggqASGhH6Y0I6dwy5YeT4WlGpi2EszcU2vhyvaYpuVjgQyEIKec35rcxxFHBSZO3NXhf1Ay/GH+ST66sf1eZGnSYYKYjB7ECN/ACuvJmN78DAKfUpHjBvbLKhDAUsx+J30Yuo2PxMFxeHDr05di9czZYM14fsyiH/d/1AF8iz6xd9hq6p+DB+g+drT+y7bz9B71dM9NTS6DIXy7P6Wl5klCKv0o5gOJe7qS493QHZpIgmzU6OBP1luzv+xlablRDiuLqcLX6LJ4ohgw5Qlk6ffess/E20THJ2gB+jKbF3PxqHwrpabpljQtEFtonFP76mwj3Av89dhMKLp0ltA7c5LVKv1BMcWQ2ZdP+SfPGHxSn+pM/V44MGy3mVbydoqZn0Id+N3NsPLEIvbTjR4nLd/GG1kfmFzlYVQzChic2aSvXsdZRZtVJ2e2kd8m27orX2zS8YCHTeTiAWRi9SpWx3Jc2/jTkNSBuLhlZMM2kGcqydnsLjTR7PzDJl+5VjCyciMk1lnTvq2q2kMm0GD8/tmz0qE4jzVGLoIyobQpxPuHengPCUr49wJXEIuEKQXBjtIEpHjZxSKxuajwxaV43oyWN2G8NBDlk7gpQqDi53yKzp52bCx8DCuqahjNHL0imL+pJoYpSCEUb7bs5xopLeNAw6L5byyqGi3IWhEhXA2j45JP6cFXRuDJ0MbgK0ogc34Cl8Ud0vVWzB7XyacViUswrL/lNrXG57G6b3bjLAPLG+5IS4Ebx7V5CKrx2CFcAXabYFzIM/WigYc+zPPC4Vi0L4WWnStjo8BNJe7R45MPsqPB9UIXzO3OIT+Yhujls8nmSsxuIX7JqbJ94eDyoo/o+PdoyLxTd+CsxyBcidmROr6gPCcleCgKjyb79CuY97AqgjiNSiMmm+sF29mfiD50tj2MLDTHvR+1i6t9pCFLB5y9qKGkZqPfqBSQUyUodtG8wSg5bt/U8aNdbf4PHkMLiDE6eKqMIlzR5oMLRdqWDx6WTSIPGC223YmrhbbD1V4YnMnPbQJGlwe7M+ZkqiKDBGvqICJLGDFaymoJDmcTAWNVzI+mWCvBSrRdIUccEYFnpsHIhxrExIAdWYvT4jSjnPQ/GK1bwmiNm26vI6shM1pVNMEM3e7ixQXUgaTx7iRjDutqtDSmybDD6Camq/Qz4+KxTHUWONw+eqC9+C6tS25ow9Ccrcpa6ufWlpwHMj6cl1LvKxurwVRKoAcJSTUYKHNvoy2SNsyWeSfK1bXza7opd/pcSjcIaXkaE1RZNoHWO5LyAawGFzp3Smc+epGNYIV3HdG8wG9Koh16MHlb/uZV6jnA9FEOuvs1neqz6GTvuDZ8OhbA2NmT2jz/NhQpy6UI4u+LRCvnNT1CM966Y7g1zrbjfQhNLwnlNlhj0z7Vrp/mZA26+c73YfYzd4ifPWMtKfEUlJpsUpEPYDYfoaHiiXI3zFTK3ZFLX7MT3EbgaounmDCxC0tpYjDkZT9Q8bDtvB4lLPXjLeIlvE1kiAs/i4LRYFAZ/lrT8cL6V9RE9ttKMPH6m0WudTN8ZvGS1Upa1JPRSNl/Bar/kMLMy9VWBrt8dE/ZsG89hWYwZQZtiRWtt8UIjwn4cJhm65MraWXguO003TsOjRRR+a5N3ij6vcG3go4+k8muQsjQ0xm51rA6aMmo0PdPrny7GMWHaKnrzCx7ygN+HF/OvsGKA4/jUqaR6jjHBOhC54jIR0iq+8vIYYBKi7MdQa5pGTcYQQf6vPtS2pLpL3BpcXFk9HJ4+KAqD4p2aoNCIXb6E4twyoAoREEnBKnOvC65/AD96k+3v2XbZDU1Z+56lneF4OWyI0y6WSw4omD5tZyIqMGvpDHKerN/EL+cbmCCdUDyO6ll+yK3LLhJByEsPrM88OmPldooeG9xpsruWl4Vj2EGfG7PuU0tT2oWZ/sCN6yRJiZVx1MQWz1tByJ8S9nbKPj7Zn8zPmtVls4MlTJa+8id3q/bqN1uwxNQAqNhHL2+jyGBBW1LmrZ6yKhdD6TvFh6aD/E6roqhymcI+J/EIm/EBbJBjtb3ZoACirCgiFNYst+EsxaNIPcZB70OhK7Fzklgj2xyTok5w3obB7EhkNDUOKaptgzFHavCOTeqWjfE6lRmUKNz9nH5G0BQYpGZNg94BcUn4aBxMuWqhejzMfOGtb0IhajSUZMZP0fX4BFyPJrhRSY63WKas4XSqQ/PHB6JjPaUm9FFzRTX2T65Xst/j4ieoqLVzhNDprlK9bvd6Px5fS31IcbI3gbD+gbdMUlgYmis+qIfLjflLpYG8ODXUmNiX5y9D//ZtJp5egGPq5FPKHBJA4QlTuwvsRQ0q1rKljh68ID8Vh1qcHK2F0UfJpbTYlJqXI0Ms9GHEuc7AZXQqbSGb+zS0C8X3DJudgXN4wSpjBbUL7VZIaji2dDmwWPqFynD3qsejsHyQsfV9NOvfiIGAz+kpupeBzNTwBftWknHwXbCzT77Kt6f8+GbTMUzc+FIpaYzF+/Sdr9l1Mnm/9T+ASNTLNeLfGTpuvZKAp+T5DC/H1Ts2dIo6HCYv98Sz/wbeEvgIPTrSRImDrNFEvp99lvxpn3ZU1SwAaECAz29+4Hzl1PPVe85WiywpdViLYHnsUohGysIS6HVmn2N0z7Y7QMT9Z0HWdcPwcOarbRn28Yaq5ddUIy3WublUvGYbBlz95l2Exowip3qRLs6Mh8fJWON15IpCtL5vJQT6t1fl6eAgNLFspLBRoypFQnxVFKFVwsI9L76mNa9+20oeBNQvjVXF3Z8L3YjShDaA2cstw/hGtbQujGeFUvdbKcJHJ5/jb0mHEb8S2NqwHOFVNKM7LPaAsM2y8OY8irUAyWr8q8uZoI2cvnjsdNzb3FSCLvTNBF101XjX7QA7Q8zYJnU2Ndm3g6gbokHxoWL+r/RsalNVJqkJlzcqmSBx69en9g+YJb3rCav6cYrx8PDYI64jLtyyY6xHxIxwd/n2ygKOJO6iYhoDOKddrf/xYTe8O16RN8CmxPIuA4Xi6PHCTZLgeA+on4A10mioWV7O/1a9UrcZfQCBRlIWoCtcjXHc4ObYck1RCowllazkv+W38EhB3Bn0gZcK/2r0R7xc2GMcp4tGlYvAtXJ/zxsY82b7RXDn69KBm+I4PuYGQVkOC9pg7IJk4B7IC6zV+JFSHxWySpo5100LzMiTtWVCLz0J0NwZUEzMSyDTfQDZuV6Ka1JLOShvSwFR3NVfJeSEx9EEbOeaDQ5qbV43RIkDPe6Dsnyn2FDWNsfWVwoFU91TO+gMNUKU/DWY3gc1RNlmvFNMqFlV8niO6ksiqrsmCbXkMC9yPRDC/ijeUTFJEw8/tHIWmNv8PHnq4m0A2uJNxEZ9EJXE92avl/oFLNCiuM1ILvEU7FOR8OtYgoK2YCyCDfkq4+sVwDiINgHDMOh0URqWhmHafvTldZq3dPt5NEeaMhzRl/jQc+Ki39gYFtcs3KOuotuRoCyjZYISUITPcaPiJL10WubiI2JlcvN8PyUWiS2v1BUbLNLmoXHfBwhdEefwP27GhPm4NTHYQVxGOYZHk+z59Cf6lHPOanDv8ueR7m+rHfgSs0i3lqxmnI9gZvQDt+h9/2Q2oRDKrtmuLTRVABk7mTalvgdE69e2u1ti5l4eE3Lk85Wu50LxyJ5apTdT/8fxH31rd/cIrkD7T2RN1xD3qzYh/fFQBIakiMWMFltD3n9t0U//sM4rxLH7Dz80wMluBFVhFUs70JFINU94L7YWZg0SSm1Z/iHcCNzrgLvgEazA/oF0cV2jobiUJkNjuOLc/lZOIgyZmouddlTD8IkIUzoV6YSwUHTvI3ZIHYyOVpmRoNAEWJStYQPSn1Nbg6VDt2Gaq2dLuhq5A4hh9zD2PhEz47CupzPQTgRAYmP6JhK58IKp3r402UfMATTNjzfxuz6vbETMKsB9vmv6eNONzCIjDv5mvO7x4HmKeQSdt2dtoQqI2as1Af79AJoOiwiAqOMEvaIJ3W7sYMvBGyzX9GmPyVwaCk00i86dP41+ZnKdXp3McFKrxi26NsaQhGiM76NgngnxdEr8egGRkFXLFEo9qPTpcxXxjnZDsLMnX2kW5DcRQ2gLVbILi8C14QOO03Xu9JVdIoZLM36oENbb2x2k3n0K2oJP/+8G12j2Cu+35vhNsWwIvQxvix0Qw8kB30n88U1fkBVQ4GR2cYea7+DT6O7sXhQulqeLl5CIylMI4lR49kWG6hyGenyNHMXIdTi+MrSQljsJyQJaJaWQIiubjEURhyPPU4j6Gb1pDouufATeHOIl4zKjcZpMNil/DjpvKqtJjSzVaL+Ily+/cVH/gIqh0oDao4GgX+upaMf4RPDZIk8cV5iDV9lZfCFuB+spbP88nhwDbBqhuK66zAQr3DWAe119EnJLI0/+evEB8gPKGg6RgmaNNpCaH8ZEDLKkZLzFNRXl3u1HmV62cqADaOR5e/93LtkDN15sRXHtFZdN3xoMCzM6ymFBak92N5xdV+wc1GdPnnEeqPVKS7SZEuQFXkneNfO0LvB1ZpxrYT3kZm5GvFnTVd92R0Bs/oLGTTnddYm7dLNvBBfV1ltjP7osblHUO5cwHdDg1n4KK+pUKPBAGpUJlVCUY1sHom5vqXJFLTPLHEysVzMzyxMzJsF3mpM/3xmG3QUnwoAtP7hA0sg7hUqXygi6lwpvHTNHfclzMwMjRwVTngW9Wu7RvVn+N49lZk3uB4qtNeIPYl2q2eHOE0MqjwwWESN13KvOCNmZfgFH7+sswyi60TdQGcjndWWMLQ0ZKDPqrzqu0JTIaJ4IxTMHyW7ewrqpWLhphFuXelHcCqu1bgBEVEkFR8gKyrARf1Aycwk4IAGTIJAQOjSFgdcRT5Wyihtg57NaNifxFgtkTriagpq0BFd7J5zvIN+P9jLMQrk2BmnxhY8yLFZh/vwha5JAscFQ7Ww9TTgR4LTdRgAZj3n/hADUiSQGE53/7zuf0lS/mhQJYiEOb/8JhsXv9eYfEE90QSTfjmNqbiLPvR8VylLPUHdltLLYp/8GbV1H+/+im9z6XU1nB26fJ8pSB6d2Kt3QU+IEugBzIqK429f7fCTJYjPgrQAMPUlyHhbwZRW1dMGizWBW/IDQoW+d4iudMsVt/cqBsiDErcWyzTE1Xbxp4A6xPWlwCtKNyuok52/kB3faqUDIIbikTHOsC/EV+zW+wfwugcc13v1et06PZT4XR0OqcPeToBMjO1lrjChCn2y2QKCc9RClkxstqZDjWK/LLGp9TbUiT+tzHdnO+MOrhXLeLXTJnbuAD6MUVlT9txuAs32zS2edshpqf3zezftb22QHpXGAj/MHJOAY32V9xdLrMNBIaCGT52FUzVSfHDwQSROUbdCGRG3M7mUwTGXmUdIzLjjkWux2DjiL0pjRnAKiBs4qIvwiYegLf2hf+q5K7SoM6IrgVQrQSZRSf1GXb8mtK2/21iBo+8i2dAlH6FvBRhBV+/4PfZ8hHX8PXcSEm+AJo6Hv3uV+/O3PLjBZC54vCCmh6rAHw8nXkdAjpBhme0gYvPyL4hPmN21L4IdirLZBHfSRHzgyVUcREqNaTJ+zGFEYB2yAHnNMk1GmZd62dnsBiefok1NHNrd0ha870q2waMA+cMqqpaLeE6w/+ApgPs6/gZERN09t5VzVcIcX1D41D/KpdvYE4c/wOB15ZAmpaPR+SyxtDg4DZ+QeBSJ/l1tGnVH7m1GoOqakvF1Bj2cfxnqqe9hR72GAM/hVQp4yigaslj0ujnNqHatImrUYveboE5my7WRCp90M8GDP8eLrHaw/59Of/H/LOVko1FqZGtkAeaUiTC56++RXrz+hGuQDtR3U+73ZlN6td3fv+jKaS+BxBeBI/BvxlfWSnZUV/XKfAOL/wP6/Txo0g7Q1dmGSc1PxBDKtvWRSzPI792blsE6Mz8+tX74Gx/Du5b/He+BwSnqz8DVen3z1f0A5gDq6PSs3ZEVSjuG4Uwzz4p6t2Jwy3UVVmlGSsYLT7cmZJfmgH/GPQALO95wf5zrLCsQ85TmHB+uq0yzvfgW3ieuf7ttD6pGJMG1oBf8qY6rt4RD/rtykULqdtV6UrDdTC4JkT2QSb3HkzKv8HYkngs81wxcvIsToxP1Xn4641DyirYupv1BQd/yofA2o7kosd6gjO8hTSVl75npfRUZPTX528jBsAXq3peSDlGDVVV+kH7gD87La6R9kFzUlkc2SXEcgUpF8iFv/oMu9g1Acb4VX/kMZdEd6gCExKy3qVbPkZMZ688muNEwvbatl6DyOJ19Oqy2Pd+TyCWN624OdX1XkqvOVT/B9/9Fq2JWRgNoZ5jLpdp5LCbN2UiBj5lQSo8oDKj26be+bJ5XXccDcGF4EzUxb8biq/WgVxlHrg8e3Hn3eXtPFxXpk1bV/vNZA8ooYJDiVKXAJacK25tv59Qz7+M2PlKlr9yiuzUIZt//pRvQ+V+3S3pWRVPhVxDIydevUPs/Gnw1ZrE64isuHOhph3M9cHy5lTo2LDR0GWxttFONvQfq8cLnx4tiJFdlckIv+H8+4uotZmnA9tV6Avxk1LUwykYpsTOwNAsvJSc3fLsqO+Cy2PUdYS2jO2FMRCGsIT3ymv26J5N/LjmHH+9vKWDkoK5HMltjXC7cUOczs5xkOneyRq4gAw3DcMhrK64twGmfiJ34xf+7hTiM+MX/u1QOhHro1n7F9RYNTr2Fw8mb4DJigRcF7HL5QPCOfvVzTluFsEO9HTI5mZf2x6I2Glo5JpF54Zlz1guvUkXf8lcbGocIhIiNYdHMkuKHsN2r9jVCLjWJX49EeqNJXkt4JzCStWhyHLj10R5193kVfJRYhfVw2ScGrtjf/6SGmHhbvkLnkg9DWEXu+9jVZ2eFuGMv9357JUtDXLtqUVwRDKS8uD7/GXH+/E1yz7L69u3PhWJHFZFEQwYrZmGZZPJKg7cnIDpRqYbEc6EErkWw7J4RzJO4qYVDHxtnOpOae9XYIYE2OQb1H5rSu+gi1vG1+UvYYtbG0lDh/4GnHQpk/gdnq0B0acbdFTb+t/9Gc5X3yBaV0UCUFJTpMChucuNXB3JE0AGQtmg+SZjSWxm0Aqv0+5InQWe4ELtX/Z2P9+jh+7MJw7YX6fzMj5CbV6MWOYPXEVF4uL8L4Vv2dCWiXfwpq9Z+36A0tHEm3/fsbVO0h6/v9PqFW07iLFHfctd+ao7Ph4NR0CayygX+/82sxGbH5fH8zgeHvy1qkwr269aRsIJu3w3LXrQF0py5TqVWI/WbJ4bwwcq0KkxFW/+GeFxZxgA0o709fUT4oyHUstOP5R2jOSy2vAvGqYWxbUqCPpCXcidLs4vgUfCWzdw3u6yOAEwn3NS/pccYVsQ8wreLOjHeQ1rGhX62BEZ8YDgoEMh7GQHl6W2Zhbmf+lOMwh5bfDV4I4RvqoxJvqLXQ+rebeQTOAUPs0PGc/3OrmZ4UO7g8uENqqdy4QjSi9rAS9xGL+p8yF3SqCWNPJhmoknuFare/mH1tTHawvxwU1QAXbF2NihR+Fm/TOHrdcRY0o2R+OMtjIm4kd3wuWqxdHJ4WVET0vb3EQJjf/UURn5y+dWTd7TvSuybb/V4DfS9Biajnctz83qzhvHNRw70LRNpyAU395O9i3mB/OYCrVDeSunTGQSPQF9+Oam7/IUuZm0ddUw33q+txr/mM4uSwlfZy+keI8Y5fhMBa3QrD/nPSD6GkxSymDQw5/IITSExf5Rb7mAlolQ/7mZFw3qX6TDAxE9+TP6KOVj7RrO40+z/6jyHljWYp46OIGcw3pAFxKa9DE7vQFAc8QTNruE/UBt9qH7va4AAAAAA==", "config": "data:image/webp;base64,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", "seguridad": "data:image/webp;base64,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", "turnos": "data:image/webp;base64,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", "frio": "data:image/webp;base64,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", "avisos": "data:image/webp;base64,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", "contacto": "data:image/webp;base64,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"};
/*MASICO*/const MASICO={"vac": "<defs><linearGradient id=\"vw\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#b9d9f1\"/></linearGradient><linearGradient id=\"vb\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2b7fd6\"/><stop offset=\"1\" stop-color=\"#0b3f86\"/></linearGradient><linearGradient id=\"vt\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#46dbe0\"/><stop offset=\"1\" stop-color=\"#0c8aa0\"/></linearGradient><linearGradient id=\"vm\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".45\" stop-color=\"#c9d6e3\"/><stop offset=\".55\" stop-color=\"#e9f0f7\"/><stop offset=\"1\" stop-color=\"#7f93a8\"/></linearGradient><linearGradient id=\"vg\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0\"/></linearGradient></defs><g transform=\"rotate(-45 32 32)\"><rect x=\"5\" y=\"31\" width=\"12\" height=\"2.600\" rx=\"1.300\" fill=\"url(#vm)\"/><rect x=\"16\" y=\"28.500\" width=\"5\" height=\"7.600\" rx=\"1.500\" fill=\"url(#vm)\"/><rect x=\"20\" y=\"25\" width=\"26\" height=\"14\" rx=\"4.500\" fill=\"url(#vw)\"/><rect x=\"22\" y=\"31\" width=\"13\" height=\"6\" rx=\"2.500\" fill=\"url(#vt)\"/><rect x=\"37\" y=\"25\" width=\"1.800\" height=\"4\" fill=\"#8fbde3\"/><rect x=\"40\" y=\"25\" width=\"1.800\" height=\"6\" fill=\"#8fbde3\"/><rect x=\"43\" y=\"25\" width=\"1.800\" height=\"4\" fill=\"#8fbde3\"/><rect x=\"19\" y=\"21\" width=\"3.600\" height=\"22\" rx=\"1.800\" fill=\"url(#vb)\"/><rect x=\"46\" y=\"29\" width=\"9\" height=\"6\" rx=\"2\" fill=\"url(#vm)\"/><rect x=\"54\" y=\"22\" width=\"4\" height=\"20\" rx=\"2\" fill=\"url(#vb)\"/></g>", "tur": "<defs><linearGradient id=\"tw\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#b9d9f1\"/></linearGradient><linearGradient id=\"tb\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2b7fd6\"/><stop offset=\"1\" stop-color=\"#0b3f86\"/></linearGradient><linearGradient id=\"tt\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#46dbe0\"/><stop offset=\"1\" stop-color=\"#0c8aa0\"/></linearGradient><linearGradient id=\"tm\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".45\" stop-color=\"#c9d6e3\"/><stop offset=\".55\" stop-color=\"#e9f0f7\"/><stop offset=\"1\" stop-color=\"#7f93a8\"/></linearGradient><linearGradient id=\"tg\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0\"/></linearGradient></defs><rect x=\"7\" y=\"12\" width=\"46\" height=\"44\" rx=\"8\" fill=\"url(#tw)\"/><path d=\"M7 20a8 8 0 0 1 8-8h30a8 8 0 0 1 8 8v6H7z\" fill=\"url(#tb)\"/><rect x=\"17\" y=\"7\" width=\"5\" height=\"11\" rx=\"2.500\" fill=\"url(#tt)\"/><rect x=\"38\" y=\"7\" width=\"5\" height=\"11\" rx=\"2.500\" fill=\"url(#tt)\"/><rect x=\"14\" y=\"30\" width=\"7\" height=\"6\" rx=\"2\" fill=\"url(#tt)\"/><rect x=\"14\" y=\"40\" width=\"7\" height=\"6\" rx=\"2\" fill=\"url(#tt)\"/><rect x=\"24\" y=\"30\" width=\"7\" height=\"6\" rx=\"2\" fill=\"url(#tt)\"/><rect x=\"24\" y=\"40\" width=\"7\" height=\"6\" rx=\"2\" fill=\"url(#tt)\"/><rect x=\"34\" y=\"30\" width=\"7\" height=\"6\" rx=\"2\" fill=\"url(#tt)\"/><rect x=\"34\" y=\"40\" width=\"7\" height=\"6\" rx=\"2\" fill=\"url(#tt)\"/><circle cx=\"47\" cy=\"45\" r=\"13\" fill=\"#0b3f86\"/><circle cx=\"47\" cy=\"45\" r=\"10.500\" fill=\"url(#tw)\"/><path d=\"M47 38v7.500l5 3\" fill=\"none\" stroke=\"url(#tb)\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>", "pac": "<defs><linearGradient id=\"aw\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#b9d9f1\"/></linearGradient><linearGradient id=\"ab\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2b7fd6\"/><stop offset=\"1\" stop-color=\"#0b3f86\"/></linearGradient><linearGradient id=\"at\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#46dbe0\"/><stop offset=\"1\" stop-color=\"#0c8aa0\"/></linearGradient><linearGradient id=\"am\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".45\" stop-color=\"#c9d6e3\"/><stop offset=\".55\" stop-color=\"#e9f0f7\"/><stop offset=\"1\" stop-color=\"#7f93a8\"/></linearGradient><linearGradient id=\"ag\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0\"/></linearGradient></defs><circle cx=\"16\" cy=\"27\" r=\"6\" fill=\"url(#at)\"/><path d=\"M4 50c0-9 5-14 12-14 3 0 5 .8 6.500 2V50z\" fill=\"url(#at)\"/><circle cx=\"48\" cy=\"27\" r=\"6\" fill=\"url(#at)\"/><path d=\"M60 50c0-9-5-14-12-14-3 0-5 .8-6.500 2V50z\" fill=\"url(#at)\"/><circle cx=\"32\" cy=\"22\" r=\"9.500\" fill=\"url(#aw)\"/><path d=\"M13 56c0-14 7-22 19-22s19 8 19 22z\" fill=\"url(#aw)\"/><path d=\"M13 56c0-14 7-22 19-22s19 8 19 22z\" fill=\"url(#ag)\" opacity=\".6\"/>", "reg": "<defs><linearGradient id=\"qw\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#b9d9f1\"/></linearGradient><linearGradient id=\"qb\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2b7fd6\"/><stop offset=\"1\" stop-color=\"#0b3f86\"/></linearGradient><linearGradient id=\"qt\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#46dbe0\"/><stop offset=\"1\" stop-color=\"#0c8aa0\"/></linearGradient><linearGradient id=\"qm\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".45\" stop-color=\"#c9d6e3\"/><stop offset=\".55\" stop-color=\"#e9f0f7\"/><stop offset=\"1\" stop-color=\"#7f93a8\"/></linearGradient><linearGradient id=\"qg\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0\"/></linearGradient></defs><rect x=\"11\" y=\"9\" width=\"42\" height=\"49\" rx=\"8\" fill=\"url(#qb)\"/><rect x=\"14.500\" y=\"12.500\" width=\"35\" height=\"42\" rx=\"5\" fill=\"url(#qw)\"/><rect x=\"23\" y=\"5\" width=\"18\" height=\"9\" rx=\"4\" fill=\"url(#qm)\"/><circle cx=\"32\" cy=\"9.500\" r=\"2\" fill=\"url(#qb)\"/><path d=\"M20 28l2.600 2.600 4.600-5.400\" fill=\"none\" stroke=\"url(#qt)\" stroke-width=\"2.800\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect x=\"31\" y=\"26\" width=\"14\" height=\"3.600\" rx=\"1.800\" fill=\"url(#qb)\"/><path d=\"M20 38l2.600 2.600 4.600-5.400\" fill=\"none\" stroke=\"url(#qt)\" stroke-width=\"2.800\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect x=\"31\" y=\"36\" width=\"14\" height=\"3.600\" rx=\"1.800\" fill=\"url(#qb)\"/><path d=\"M20 48l2.600 2.600 4.600-5.400\" fill=\"none\" stroke=\"url(#qt)\" stroke-width=\"2.800\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect x=\"31\" y=\"46\" width=\"14\" height=\"3.600\" rx=\"1.800\" fill=\"url(#qb)\"/>", "stk": "<defs><linearGradient id=\"ow\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#b9d9f1\"/></linearGradient><linearGradient id=\"ob\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2b7fd6\"/><stop offset=\"1\" stop-color=\"#0b3f86\"/></linearGradient><linearGradient id=\"ot\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#46dbe0\"/><stop offset=\"1\" stop-color=\"#0c8aa0\"/></linearGradient><linearGradient id=\"om\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".45\" stop-color=\"#c9d6e3\"/><stop offset=\".55\" stop-color=\"#e9f0f7\"/><stop offset=\"1\" stop-color=\"#7f93a8\"/></linearGradient><linearGradient id=\"og\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0\"/></linearGradient></defs><rect x=\"21\" y=\"6\" width=\"22\" height=\"11\" rx=\"3.500\" fill=\"url(#ob)\"/><rect x=\"24\" y=\"16\" width=\"16\" height=\"6\" rx=\"2\" fill=\"url(#om)\"/><rect x=\"15\" y=\"21\" width=\"34\" height=\"38\" rx=\"9\" fill=\"url(#ow)\"/><rect x=\"15\" y=\"31\" width=\"34\" height=\"19\" fill=\"url(#ob)\"/><rect x=\"29\" y=\"34\" width=\"6\" height=\"13\" rx=\"1.500\" fill=\"#fff\"/><rect x=\"25.500\" y=\"37.500\" width=\"13\" height=\"6\" rx=\"1.500\" fill=\"#fff\"/><rect x=\"19\" y=\"24\" width=\"5\" height=\"30\" rx=\"2.500\" fill=\"url(#og)\" opacity=\".8\"/>", "fri": "<defs><linearGradient id=\"fw\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#b9d9f1\"/></linearGradient><linearGradient id=\"fb\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2b7fd6\"/><stop offset=\"1\" stop-color=\"#0b3f86\"/></linearGradient><linearGradient id=\"ft\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#46dbe0\"/><stop offset=\"1\" stop-color=\"#0c8aa0\"/></linearGradient><linearGradient id=\"fm\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".45\" stop-color=\"#c9d6e3\"/><stop offset=\".55\" stop-color=\"#e9f0f7\"/><stop offset=\"1\" stop-color=\"#7f93a8\"/></linearGradient><linearGradient id=\"fg\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0\"/></linearGradient></defs><rect x=\"20\" y=\"7\" width=\"16\" height=\"38\" rx=\"8\" fill=\"url(#fw)\"/><circle cx=\"28\" cy=\"46\" r=\"13\" fill=\"url(#fw)\"/><rect x=\"25\" y=\"17\" width=\"6\" height=\"28\" rx=\"3\" fill=\"url(#fb)\"/><circle cx=\"28\" cy=\"46\" r=\"8\" fill=\"url(#fb)\"/><rect x=\"22.500\" y=\"10\" width=\"2.600\" height=\"14\" rx=\"1.300\" fill=\"#fff\" opacity=\".8\"/><path d=\"M40.0 38.0L54.0 38.0\" stroke=\"#fff\" stroke-width=\"2.400\" stroke-linecap=\"round\"/><path d=\"M43.5 31.93782217350893L50.5 44.06217782649107\" stroke=\"#fff\" stroke-width=\"2.400\" stroke-linecap=\"round\"/><path d=\"M50.5 31.937822173508927L43.5 44.06217782649107\" stroke=\"#fff\" stroke-width=\"2.400\" stroke-linecap=\"round\"/>", "inf": "<defs><linearGradient id=\"iw\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#b9d9f1\"/></linearGradient><linearGradient id=\"ib\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2b7fd6\"/><stop offset=\"1\" stop-color=\"#0b3f86\"/></linearGradient><linearGradient id=\"it\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#46dbe0\"/><stop offset=\"1\" stop-color=\"#0c8aa0\"/></linearGradient><linearGradient id=\"im\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".45\" stop-color=\"#c9d6e3\"/><stop offset=\".55\" stop-color=\"#e9f0f7\"/><stop offset=\"1\" stop-color=\"#7f93a8\"/></linearGradient><linearGradient id=\"ig\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0\"/></linearGradient></defs><rect x=\"7\" y=\"42\" width=\"9\" height=\"14\" rx=\"2.500\" fill=\"url(#iw)\"/><rect x=\"19\" y=\"34\" width=\"9\" height=\"22\" rx=\"2.500\" fill=\"url(#iw)\"/><rect x=\"31\" y=\"26\" width=\"9\" height=\"30\" rx=\"2.500\" fill=\"url(#iw)\"/><rect x=\"43\" y=\"18\" width=\"9\" height=\"38\" rx=\"2.500\" fill=\"url(#iw)\"/><path d=\"M8 36l12-9 10 6 20-17\" fill=\"none\" stroke=\"url(#it)\" stroke-width=\"4.500\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M42 14h12v12\" fill=\"none\" stroke=\"url(#it)\" stroke-width=\"4.500\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>", "rep": "<defs><linearGradient id=\"yw\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#b9d9f1\"/></linearGradient><linearGradient id=\"yb\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2b7fd6\"/><stop offset=\"1\" stop-color=\"#0b3f86\"/></linearGradient><linearGradient id=\"yt\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#46dbe0\"/><stop offset=\"1\" stop-color=\"#0c8aa0\"/></linearGradient><linearGradient id=\"ym\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".45\" stop-color=\"#c9d6e3\"/><stop offset=\".55\" stop-color=\"#e9f0f7\"/><stop offset=\"1\" stop-color=\"#7f93a8\"/></linearGradient><linearGradient id=\"yg\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0\"/></linearGradient></defs><path d=\"M10 10a5 5 0 0 1 5-5h22l15 15v34a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5z\" fill=\"url(#yw)\"/><path d=\"M37 5l15 15H42a5 5 0 0 1-5-5z\" fill=\"#8fbde3\"/><rect x=\"16\" y=\"20\" width=\"16\" height=\"3.200\" rx=\"1.600\" fill=\"url(#yb)\"/><rect x=\"16\" y=\"28\" width=\"22\" height=\"3.200\" rx=\"1.600\" fill=\"url(#yb)\"/><rect x=\"16\" y=\"36\" width=\"12\" height=\"3.200\" rx=\"1.600\" fill=\"url(#yb)\"/><circle cx=\"44\" cy=\"46\" r=\"13\" fill=\"#0b3f86\"/><circle cx=\"44\" cy=\"46\" r=\"10.500\" fill=\"url(#yt)\"/><path d=\"M44 46V35.500A10.500 10.500 0 1 1 33.500 46z\" fill=\"url(#yb)\"/><path d=\"M44 46l7.400 7.400\" stroke=\"#fff\" stroke-width=\"2\" stroke-linecap=\"round\"/>", "cfg": "<defs><linearGradient id=\"hw\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#b9d9f1\"/></linearGradient><linearGradient id=\"hb\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2b7fd6\"/><stop offset=\"1\" stop-color=\"#0b3f86\"/></linearGradient><linearGradient id=\"ht\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#46dbe0\"/><stop offset=\"1\" stop-color=\"#0c8aa0\"/></linearGradient><linearGradient id=\"hm\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".45\" stop-color=\"#c9d6e3\"/><stop offset=\".55\" stop-color=\"#e9f0f7\"/><stop offset=\"1\" stop-color=\"#7f93a8\"/></linearGradient><linearGradient id=\"hg\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0\"/></linearGradient></defs><path d=\"M49.6 28.4 L57.8 28.6 L57.8 35.4 L49.6 35.6 L47.0 41.9 L52.6 47.8 L47.8 52.6 L41.9 47.0 L35.6 49.6 L35.4 57.8 L28.6 57.8 L28.4 49.6 L22.1 47.0 L16.2 52.6 L11.4 47.8 L17.0 41.9 L14.4 35.6 L6.2 35.4 L6.2 28.6 L14.4 28.4 L17.0 22.1 L11.4 16.2 L16.2 11.4 L22.1 17.0 L28.4 14.4 L28.6 6.2 L35.4 6.2 L35.6 14.4 L41.9 17.0 L47.8 11.4 L52.6 16.2 L47.0 22.1z\" fill=\"url(#hw)\" stroke=\"#0b3f86\" stroke-width=\"2\" stroke-linejoin=\"round\"/><circle cx=\"32\" cy=\"32\" r=\"12\" fill=\"url(#hb)\"/><circle cx=\"32\" cy=\"32\" r=\"7.500\" fill=\"url(#hw)\"/>", "avi": "<defs><linearGradient id=\"mw\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#b9d9f1\"/></linearGradient><linearGradient id=\"mb\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2b7fd6\"/><stop offset=\"1\" stop-color=\"#0b3f86\"/></linearGradient><linearGradient id=\"mt\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#46dbe0\"/><stop offset=\"1\" stop-color=\"#0c8aa0\"/></linearGradient><linearGradient id=\"mm\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".45\" stop-color=\"#c9d6e3\"/><stop offset=\".55\" stop-color=\"#e9f0f7\"/><stop offset=\"1\" stop-color=\"#7f93a8\"/></linearGradient><linearGradient id=\"mg\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0\"/></linearGradient></defs><rect x=\"14\" y=\"38\" width=\"9\" height=\"16\" rx=\"3.500\" fill=\"url(#mb)\" transform=\"rotate(-12 18 46)\"/><path d=\"M12 26L38 12v40L12 38z\" fill=\"url(#mw)\"/><rect x=\"6\" y=\"25\" width=\"11\" height=\"14\" rx=\"3.500\" fill=\"url(#mb)\"/><ellipse cx=\"38\" cy=\"32\" rx=\"5\" ry=\"20\" fill=\"url(#mt)\"/><ellipse cx=\"38\" cy=\"32\" rx=\"2.600\" ry=\"13\" fill=\"#0c8aa0\" opacity=\".5\"/><path d=\"M48 24q5 8 0 16M53 18q9 14 0 28\" fill=\"none\" stroke=\"#fff\" stroke-width=\"3\" stroke-linecap=\"round\"/>", "con": "<defs><linearGradient id=\"uw\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#b9d9f1\"/></linearGradient><linearGradient id=\"ub\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2b7fd6\"/><stop offset=\"1\" stop-color=\"#0b3f86\"/></linearGradient><linearGradient id=\"ut\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#46dbe0\"/><stop offset=\"1\" stop-color=\"#0c8aa0\"/></linearGradient><linearGradient id=\"um\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".45\" stop-color=\"#c9d6e3\"/><stop offset=\".55\" stop-color=\"#e9f0f7\"/><stop offset=\"1\" stop-color=\"#7f93a8\"/></linearGradient><linearGradient id=\"ug\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0\"/></linearGradient></defs><path d=\"M12 58c0-13 8-19 20-19s20 6 20 19z\" fill=\"url(#uw)\"/><path d=\"M28 40l4 8 4-8\" fill=\"url(#ub)\"/><ellipse cx=\"32\" cy=\"26\" rx=\"10\" ry=\"11.500\" fill=\"#f4dcc8\"/><path d=\"M21.500 27a10.500 12 0 0 1 21 0c-3-1-8-5-10-9-3 4-8 8-11 9z\" fill=\"url(#ub)\"/><path d=\"M17 28a15 15 0 0 1 30 0\" fill=\"none\" stroke=\"url(#ub)\" stroke-width=\"4\" stroke-linecap=\"round\"/><rect x=\"12.500\" y=\"26\" width=\"7\" height=\"12\" rx=\"3.500\" fill=\"url(#ub)\"/><rect x=\"44.500\" y=\"26\" width=\"7\" height=\"12\" rx=\"3.500\" fill=\"url(#ub)\"/><path d=\"M16 37c0 6 6 9 13 9\" fill=\"none\" stroke=\"url(#ub)\" stroke-width=\"2.200\" stroke-linecap=\"round\"/><circle cx=\"30\" cy=\"46\" r=\"2.600\" fill=\"url(#ut)\"/>", "esc": "<defs><linearGradient id=\"ew\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#b9d9f1\"/></linearGradient><linearGradient id=\"eb\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2b7fd6\"/><stop offset=\"1\" stop-color=\"#0b3f86\"/></linearGradient><linearGradient id=\"et\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#46dbe0\"/><stop offset=\"1\" stop-color=\"#0c8aa0\"/></linearGradient><linearGradient id=\"em\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".45\" stop-color=\"#c9d6e3\"/><stop offset=\".55\" stop-color=\"#e9f0f7\"/><stop offset=\"1\" stop-color=\"#7f93a8\"/></linearGradient><linearGradient id=\"eg\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0\"/></linearGradient></defs><polygon points=\"6,28 32,40 32,45 6,33\" fill=\"#8fbde3\"/><polygon points=\"58,28 32,40 32,45 58,33\" fill=\"#5f9bd0\"/><path d=\"M17 36v9c0 5 29 5 30 0v-9l-15 7z\" fill=\"url(#eb)\"/><polygon points=\"32,14 58,28 32,42 6,28\" fill=\"url(#ew)\"/><polygon points=\"32,14 45,21 32,28 19,21\" fill=\"url(#eg)\" opacity=\".9\"/><path d=\"M52 30v14\" stroke=\"url(#et)\" stroke-width=\"2.6\" stroke-linecap=\"round\"/><circle cx=\"52\" cy=\"46\" r=\"3.4\" fill=\"url(#et)\"/><circle cx=\"32\" cy=\"28\" r=\"2.2\" fill=\"url(#eb)\"/>", "cal": "<defs><linearGradient id=\"cw\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#b9d9f1\"/></linearGradient><linearGradient id=\"cb\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2b7fd6\"/><stop offset=\"1\" stop-color=\"#0b3f86\"/></linearGradient><linearGradient id=\"ct\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#46dbe0\"/><stop offset=\"1\" stop-color=\"#0c8aa0\"/></linearGradient><linearGradient id=\"cm\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".45\" stop-color=\"#c9d6e3\"/><stop offset=\".55\" stop-color=\"#e9f0f7\"/><stop offset=\"1\" stop-color=\"#7f93a8\"/></linearGradient><linearGradient id=\"cg\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0\"/></linearGradient></defs><rect x=\"14\" y=\"10\" width=\"42\" height=\"42\" rx=\"7\" fill=\"#8fbde3\" transform=\"rotate(7 35 31)\"/><rect x=\"9\" y=\"12\" width=\"46\" height=\"44\" rx=\"8\" fill=\"url(#cw)\"/><path d=\"M9 20a8 8 0 0 1 8-8h30a8 8 0 0 1 8 8v6H9z\" fill=\"url(#cb)\"/><rect x=\"19\" y=\"7\" width=\"5\" height=\"11\" rx=\"2.5\" fill=\"url(#ct)\"/><rect x=\"40\" y=\"7\" width=\"5\" height=\"11\" rx=\"2.5\" fill=\"url(#ct)\"/><rect x=\"16\" y=\"32\" width=\"9\" height=\"9\" rx=\"2.5\" fill=\"#e3f1fb\"/><path d=\"M18 36.6l2.2 2.2 3.8-4.6\" fill=\"none\" stroke=\"url(#ct)\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect x=\"30\" y=\"32\" width=\"9\" height=\"9\" rx=\"2.5\" fill=\"#e3f1fb\"/><path d=\"M32 36.6l2.2 2.2 3.8-4.6\" fill=\"none\" stroke=\"url(#ct)\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect x=\"16\" y=\"44\" width=\"9\" height=\"9\" rx=\"2.5\" fill=\"#e3f1fb\"/><path d=\"M18 48.6l2.2 2.2 3.8-4.6\" fill=\"none\" stroke=\"url(#ct)\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect x=\"30\" y=\"44\" width=\"9\" height=\"9\" rx=\"2.5\" fill=\"#e3f1fb\"/><rect x=\"42\" y=\"34\" width=\"8\" height=\"3\" rx=\"1.5\" fill=\"#9cc6e8\"/><rect x=\"42\" y=\"46\" width=\"8\" height=\"3\" rx=\"1.5\" fill=\"#9cc6e8\"/>", "calc": "<defs><linearGradient id=\"kw\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#b9d9f1\"/></linearGradient><linearGradient id=\"kb\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2b7fd6\"/><stop offset=\"1\" stop-color=\"#0b3f86\"/></linearGradient><linearGradient id=\"kt\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#46dbe0\"/><stop offset=\"1\" stop-color=\"#0c8aa0\"/></linearGradient><linearGradient id=\"km\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".45\" stop-color=\"#c9d6e3\"/><stop offset=\".55\" stop-color=\"#e9f0f7\"/><stop offset=\"1\" stop-color=\"#7f93a8\"/></linearGradient><linearGradient id=\"kg\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0\"/></linearGradient></defs><rect x=\"13\" y=\"9\" width=\"38\" height=\"48\" rx=\"8\" fill=\"#0a3472\"/><rect x=\"13\" y=\"6\" width=\"38\" height=\"48\" rx=\"8\" fill=\"url(#kb)\"/><rect x=\"13\" y=\"6\" width=\"38\" height=\"20\" rx=\"8\" fill=\"url(#kg)\" opacity=\".35\"/><rect x=\"19\" y=\"12\" width=\"26\" height=\"12\" rx=\"3.5\" fill=\"#d9f6f8\"/><path d=\"M23 20h8M23 16.5h14\" stroke=\"url(#kt)\" stroke-width=\"2\" stroke-linecap=\"round\"/><rect x=\"19\" y=\"31\" width=\"8\" height=\"7\" rx=\"2.4\" fill=\"url(#kw)\"/><rect x=\"19\" y=\"40\" width=\"8\" height=\"7\" rx=\"2.4\" fill=\"url(#kw)\"/><rect x=\"28\" y=\"31\" width=\"8\" height=\"7\" rx=\"2.4\" fill=\"url(#kw)\"/><rect x=\"28\" y=\"40\" width=\"8\" height=\"7\" rx=\"2.4\" fill=\"url(#kw)\"/><rect x=\"37\" y=\"31\" width=\"8\" height=\"7\" rx=\"2.4\" fill=\"url(#kw)\"/><rect x=\"37\" y=\"40\" width=\"8\" height=\"7\" rx=\"2.4\" fill=\"url(#kw)\"/><rect x=\"37\" y=\"40\" width=\"8\" height=\"7\" rx=\"2.4\" fill=\"url(#kt)\"/><rect x=\"19\" y=\"49\" width=\"26\" height=\"0\" fill=\"none\"/><rect x=\"37\" y=\"31\" width=\"8\" height=\"7\" rx=\"2.4\" fill=\"url(#kt)\"/>", "res": "<defs><linearGradient id=\"rw\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#b9d9f1\"/></linearGradient><linearGradient id=\"rb\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2b7fd6\"/><stop offset=\"1\" stop-color=\"#0b3f86\"/></linearGradient><linearGradient id=\"rt\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#46dbe0\"/><stop offset=\"1\" stop-color=\"#0c8aa0\"/></linearGradient><linearGradient id=\"rm\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".45\" stop-color=\"#c9d6e3\"/><stop offset=\".55\" stop-color=\"#e9f0f7\"/><stop offset=\"1\" stop-color=\"#7f93a8\"/></linearGradient><linearGradient id=\"rg\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0\"/></linearGradient></defs><rect x=\"5\" y=\"38\" width=\"40\" height=\"19\" rx=\"6\" fill=\"#8fbde3\"/><rect x=\"5\" y=\"35\" width=\"40\" height=\"19\" rx=\"6\" fill=\"url(#rw)\"/><rect x=\"10\" y=\"42\" width=\"20\" height=\"4\" rx=\"2\" fill=\"url(#rb)\"/><circle cx=\"37\" cy=\"44.5\" r=\"3\" fill=\"url(#rt)\"/><rect x=\"10\" y=\"49\" width=\"12\" height=\"2\" rx=\"1\" fill=\"#9cc6e8\"/><path d=\"M34 34a8 8 0 0 1-.6-16A11 11 0 0 1 54.600 20.500 7.500 7.500 0 0 1 54 34z\" fill=\"#0a6f86\" transform=\"translate(0 2.5)\"/><path d=\"M34 34a8 8 0 0 1-.6-16A11 11 0 0 1 54.600 20.500 7.500 7.500 0 0 1 54 34z\" fill=\"url(#rt)\"/><path d=\"M44 29V19m0 0l-4 4m4-4l4 4\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>", "seg": "<defs><linearGradient id=\"sw\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#b9d9f1\"/></linearGradient><linearGradient id=\"sb\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2b7fd6\"/><stop offset=\"1\" stop-color=\"#0b3f86\"/></linearGradient><linearGradient id=\"st\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#46dbe0\"/><stop offset=\"1\" stop-color=\"#0c8aa0\"/></linearGradient><linearGradient id=\"sm\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".45\" stop-color=\"#c9d6e3\"/><stop offset=\".55\" stop-color=\"#e9f0f7\"/><stop offset=\"1\" stop-color=\"#7f93a8\"/></linearGradient><linearGradient id=\"sg\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0\"/></linearGradient></defs><path d=\"M32 5l22 8v17c0 14-10 23-22 29C20 53 10 44 10 30V13z\" fill=\"#08596b\" transform=\"translate(0 3)\"/><path d=\"M32 5l22 8v17c0 14-10 23-22 29C20 53 10 44 10 30V13z\" fill=\"url(#st)\"/><path d=\"M32 5l22 8v17c0 14-10 23-22 29z\" fill=\"#0a7f94\" opacity=\".35\"/><path d=\"M32 9l18 6.500V30c0 11-8 18.500-18 24C22 48.500 14 41 14 30V15.500z\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".55\" stroke-width=\"1.6\"/><path d=\"M26 20h12v8h8v12H38v8H26v-8h-8V28h8z\" transform=\"translate(0 -3) scale(1)\" fill=\"#06505f\" opacity=\".35\"/><path d=\"M27 17h10v9h9v10h-9v9H27v-9h-9V26h9z\" fill=\"url(#sw)\" transform=\"translate(0 0)\"/>", "nor": "<defs><linearGradient id=\"nw\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#b9d9f1\"/></linearGradient><linearGradient id=\"nb\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2b7fd6\"/><stop offset=\"1\" stop-color=\"#0b3f86\"/></linearGradient><linearGradient id=\"nt\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#46dbe0\"/><stop offset=\"1\" stop-color=\"#0c8aa0\"/></linearGradient><linearGradient id=\"nm\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".45\" stop-color=\"#c9d6e3\"/><stop offset=\".55\" stop-color=\"#e9f0f7\"/><stop offset=\"1\" stop-color=\"#7f93a8\"/></linearGradient><linearGradient id=\"ng\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0\"/></linearGradient></defs><path d=\"M32 21C24 16 14 16 5 19v34c9-3 19-3 27 2 8-5 18-5 27-2V19c-9-3-19-3-27 2z\" fill=\"url(#nb)\"/><path d=\"M32 17C24 12 15 12 8 15v35c8-2.500 17-2.500 24 2z\" fill=\"url(#nw)\"/><path d=\"M32 17c8-5 17-5 24-2v35c-7-4.500-16-4.500-24-2z\" fill=\"#d3e6f5\"/><path d=\"M13 22c5-1.500 11-.5 15 2M13 29c5-1.500 11-.5 15 2M13 36c5-1.500 11-.5 15 2\" stroke=\"#7fb0da\" stroke-width=\"2.200\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M36 24c4-2 9-3 13-2M36 30c4-2 7-2.500 8-2.500\" stroke=\"#9cc6e8\" stroke-width=\"2.200\" fill=\"none\" stroke-linecap=\"round\"/><circle cx=\"45\" cy=\"40\" r=\"6.500\" fill=\"url(#nt)\"/><path d=\"M42 40l2.200 2.200 4-4.500\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.200\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M32 17v35\" stroke=\"#7fb0da\" stroke-width=\"1.200\"/>", "nube": "<defs><linearGradient id=\"dw\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#b9d9f1\"/></linearGradient><linearGradient id=\"db\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2b7fd6\"/><stop offset=\"1\" stop-color=\"#0b3f86\"/></linearGradient><linearGradient id=\"dt\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#46dbe0\"/><stop offset=\"1\" stop-color=\"#0c8aa0\"/></linearGradient><linearGradient id=\"dm\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".45\" stop-color=\"#c9d6e3\"/><stop offset=\".55\" stop-color=\"#e9f0f7\"/><stop offset=\"1\" stop-color=\"#7f93a8\"/></linearGradient><linearGradient id=\"dg\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0\"/></linearGradient></defs><path d=\"M20 44a11 11 0 0 1-1.500-21.900A15 15 0 0 1 47.500 24 10.500 10.500 0 0 1 46 44z\" fill=\"#8fbde3\" transform=\"translate(0 4)\"/><path d=\"M20 44a11 11 0 0 1-1.500-21.900A15 15 0 0 1 47.500 24 10.500 10.500 0 0 1 46 44z\" fill=\"url(#dw)\"/><path d=\"M20 44a11 11 0 0 1-1.500-21.900A15 15 0 0 1 33 12v32z\" fill=\"url(#dg)\" opacity=\".5\"/><path d=\"M33 22v14m0 0l-6-6m6 6l6-6\" fill=\"none\" stroke=\"url(#dt)\" stroke-width=\"4.200\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect x=\"19\" y=\"50\" width=\"28\" height=\"6\" rx=\"3\" fill=\"url(#db)\"/><rect x=\"39\" y=\"51.500\" width=\"5\" height=\"3\" rx=\"1.500\" fill=\"#46dbe0\"/>", "gui": "<defs><linearGradient id=\"gw\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#b9d9f1\"/></linearGradient><linearGradient id=\"gb\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2b7fd6\"/><stop offset=\"1\" stop-color=\"#0b3f86\"/></linearGradient><linearGradient id=\"gt\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#46dbe0\"/><stop offset=\"1\" stop-color=\"#0c8aa0\"/></linearGradient><linearGradient id=\"gm\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".45\" stop-color=\"#c9d6e3\"/><stop offset=\".55\" stop-color=\"#e9f0f7\"/><stop offset=\"1\" stop-color=\"#7f93a8\"/></linearGradient><linearGradient id=\"gg\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0\"/></linearGradient></defs><rect x=\"12\" y=\"10\" width=\"38\" height=\"48\" rx=\"6\" fill=\"#0a3472\"/><rect x=\"13\" y=\"7\" width=\"38\" height=\"48\" rx=\"6\" fill=\"url(#gb)\"/><path d=\"M13 13a6 6 0 0 1 6-6h4v48h-4a6 6 0 0 1-6-6z\" fill=\"#0b3f86\"/><rect x=\"45\" y=\"9\" width=\"6\" height=\"44\" rx=\"2\" fill=\"#e3f1fb\" opacity=\".0\"/><circle cx=\"34\" cy=\"26\" r=\"11\" fill=\"url(#gw)\"/><circle cx=\"34\" cy=\"21.500\" r=\"2.600\" fill=\"url(#gt)\"/><rect x=\"31.500\" y=\"25.500\" width=\"5\" height=\"10\" rx=\"2.500\" fill=\"url(#gt)\"/><rect x=\"26\" y=\"42\" width=\"20\" height=\"3.200\" rx=\"1.600\" fill=\"#fff\" opacity=\".85\"/><rect x=\"26\" y=\"48\" width=\"13\" height=\"3.200\" rx=\"1.600\" fill=\"#fff\" opacity=\".55\"/><path d=\"M13 55h38v1.500a3 3 0 0 1-3 3H19a6 6 0 0 1-6-4.500z\" fill=\"#d3e6f5\"/>", "blq": "<defs><linearGradient id=\"lw\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#b9d9f1\"/></linearGradient><linearGradient id=\"lb\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2b7fd6\"/><stop offset=\"1\" stop-color=\"#0b3f86\"/></linearGradient><linearGradient id=\"lt\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#46dbe0\"/><stop offset=\"1\" stop-color=\"#0c8aa0\"/></linearGradient><linearGradient id=\"lm\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".45\" stop-color=\"#c9d6e3\"/><stop offset=\".55\" stop-color=\"#e9f0f7\"/><stop offset=\"1\" stop-color=\"#7f93a8\"/></linearGradient><linearGradient id=\"lg\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0\"/></linearGradient></defs><path d=\"M20 30V21a12 12 0 0 1 24 0v9\" fill=\"none\" stroke=\"#5b7088\" stroke-width=\"7.500\" stroke-linecap=\"round\"/><path d=\"M20 30V21a12 12 0 0 1 24 0v9\" fill=\"none\" stroke=\"url(#lm)\" stroke-width=\"5.500\" stroke-linecap=\"round\"/><rect x=\"12\" y=\"32\" width=\"40\" height=\"26\" rx=\"8\" fill=\"#3c5873\"/><rect x=\"12\" y=\"29\" width=\"40\" height=\"26\" rx=\"8\" fill=\"url(#lm)\"/><rect x=\"12\" y=\"29\" width=\"40\" height=\"13\" rx=\"8\" fill=\"url(#lg)\" opacity=\".55\"/><circle cx=\"32\" cy=\"40\" r=\"4.800\" fill=\"url(#lb)\"/><path d=\"M32 43l-2.400 7h4.800z\" fill=\"url(#lb)\"/><circle cx=\"32\" cy=\"40\" r=\"1.800\" fill=\"#46dbe0\"/>"};/*FINMASICO*/
function tilePaisImg(k,t,fn){ const b=el("button",{class:"pais-i",type:"button","aria-label":t,onclick:fn}); const i=el("img",{src:IMGP[k],alt:"",draggable:false}); b.append(i); return b; }
const MARCO_WA="https://wa.me/15177770287";
function abrirMarcoWA(){ toast("No escribas nombres ni DNI de pacientes"); try{ window.open(MARCO_WA,"_blank","noopener"); }catch(e){ location.href=MARCO_WA; } }
function tileMas(k,t,fn){ const b=el("button",{class:"mas-c",type:"button","aria-label":t,onclick:fn}); b.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true">'+MASICO[k]+'</svg>'; b.append(el("span",{},t)); return b; }
function tilePais(k,t,fn){ const b=el("button",{class:"pais-b",type:"button",onclick:fn}); b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+ICP[k]+'</svg>'; b.append(el("span",{},t)); return b; }

/* ===== TURNOS, CADENA DE FRÍO, AVISOS, CONTACTO (simples y locales) ===== */
const horaAhora=()=>{ const d=new Date(); return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"); };
function abrirTurnos(){
  S.turnos=S.turnos||[]; const hoyS=iso(new Date()); let ver="proximos";
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  const pintar=()=>{
    const T=S.turnos.slice().sort((a,b)=>(a.fecha+(a.hora||""))<(b.fecha+(b.hora||""))?-1:1);
    const hoy=T.filter(t=>t.fecha===hoyS);
    const lista=ver==="hoy"?hoy:ver==="proximos"?T.filter(t=>t.fecha>=hoyS):T.filter(t=>t.fecha<hoyS).reverse();
    const sin=T.filter(t=>t.fecha<hoyS&&!t.estado).length;
    const fila=t=>el("div",{class:"row"},el("div",{class:"main"},el("div",{class:"name"},(t.hora||"")+" · "+t.paciente),el("div",{class:"small muted"},fmt(t.fecha)+(t.vacuna?" · "+t.vacuna:"")+(t.nota?" · "+t.nota:"")),
      el("div",{class:"toolbar",style:"margin-top:6px"},
        el("button",{class:"btn sm"+(t.estado==="asistio"?"":" ghost"),onclick:()=>{ t.estado=t.estado==="asistio"?"":"asistio"; save(); pintar(); }},"✔ Asistió"),
        el("button",{class:"btn sm"+(t.estado==="falto"?" danger":" ghost"),onclick:()=>{ t.estado=t.estado==="falto"?"":"falto"; save(); pintar(); }},"✖ No asistió"),
        t.pacId&&S.pacientes.some(p=>p.id===t.pacId)?el("button",{class:"btn ghost sm",onclick:()=>{ cerrarOverlay(); flujoRegistro(S.pacientes.find(p=>p.id===t.pacId)); }},"💉 Aplicar"):null,
        el("button",{class:"btn ghost sm",onclick:()=>{ if(confirm("¿Borrar este turno?")){ Almacen.delete("turnos",t); pintar(); } }},"Borrar"))));
    c.replaceChildren(btnDocs("turnos"),
      el("div",{class:"chips"},el("span",{class:"chip ex"},"Hoy: "+hoy.length+" turnos"),sin?el("span",{class:"chip warn"},sin+" pasados sin marcar"):null),
      el("div",{class:"toolbar"},...[["hoy","Hoy"],["proximos","Próximos"],["pasados","Pasados"]].map(([k,t])=>el("button",{class:"btn sm"+(ver===k?"":" ghost"),onclick:()=>{ ver=k; pintar(); }},t)),el("button",{class:"btn sm",style:"margin-left:auto",onclick:()=>nuevo()},"+ Nuevo turno")),
      lista.length?el("div",{class:"list"},...lista.map(fila)):el("div",{class:"note"},"No hay turnos en esta lista."));
  };
  const nuevo=()=>{
    const q=el("input",{type:"search",placeholder:"Buscar paciente (DNI o apellido) o escribir un nombre",autocomplete:"off"});
    const sel=el("select",{},el("option",{value:""},"— elegir del padrón —"));
    const fecha=el("input",{type:"date",value:hoyS}), hora=el("input",{type:"time",value:"09:00"});
    const vac=el("select",{},el("option",{value:""},"— vacuna (opcional) —"),...VACUNAS.map(v=>el("option",{value:v},v)));
    const nota=el("input",{type:"text",placeholder:"Nota (opcional)"});
    q.addEventListener("input",()=>{ const t=norm(q.value), d=q.value.replace(/\D/g,""); sel.replaceChildren(el("option",{value:""},"— elegir del padrón —")); if(t.length<2) return;
      S.pacientes.filter(p=>!p.ejemplo&&(norm(p.apellido+" "+p.nombre).includes(t)||(d.length>=3&&(p.dni||"").includes(d)))).slice(0,15).forEach(p=>sel.append(el("option",{value:p.id},nombreCompleto(p)+(p.dni?" · "+p.dni:"")))); });
    const f=el("form",{class:"form"},el("label",{},"Paciente",q,sel),el("label",{},"Fecha",fecha),el("label",{},"Hora",hora),el("label",{},"Vacuna",vac),el("label",{},"Nota",nota),
      el("div",{class:"toolbar"},el("button",{class:"btn",type:"submit"},"Guardar turno"),el("button",{class:"btn ghost",type:"button",onclick:()=>cerrarSheet()},"Cancelar")));
    f.addEventListener("submit",e=>{ e.preventDefault(); const p=S.pacientes.find(x=>x.id===sel.value); const nombre=p?nombreCompleto(p):q.value.trim(); if(!nombre){ toast("Elegí o escribí el paciente"); return; } if(!fecha.value){ toast("Falta la fecha"); return; }
      Almacen.save("turnos",{id:uid(),fecha:fecha.value,hora:hora.value,pacId:p?p.id:"",paciente:nombre,vacuna:vac.value,nota:nota.value.trim(),estado:""}); cerrarSheet(); pintar(); toast("Turno guardado"); });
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
  cuerpo.append(el("div",{class:"toolbar"},el("button",{class:"btn",type:"button",onclick:()=>imp.click()},"📥 Importar planilla (Excel)"),imp,el("button",{class:"btn ghost",type:"button",onclick:()=>orgPegarTexto()},"📋 Pegar texto"),el("button",{class:"btn ghost",type:"button",onclick:()=>abrirOrganismo(null)},"+ Nuevo organismo")),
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
  pintarAdj(); abrirOverlay(nuevo?"Nuevo organismo":o.nombre,cuerpo,[el("button",{class:"btn ghost sm",type:"button",onclick:abrirOrganismos},"Lista")]); }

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
function vigAlertas(){ const out=[]; const act=vigCasos().filter(c=>c.estado!=="descartado");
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
    el("div",{class:"toolbar"},el("button",{class:"btn",type:"button",onclick:()=>abrirCaso(null,pintar)},"➕ Nuevo caso"),el("button",{class:"btn ghost",type:"button",onclick:()=>{ const L=vigCasos(); exportarFilas(L.map(x=>Object.assign({Patología:vigNombrePat(x),Estado:(VIG_ESTADOS.find(e=>e[0]===x.estado)||[0,""])[1],Semana:vigSEtxt(vigSE(x)),Nombre:x.nombre||"",DNI:x.dni||"",Edad:x.edad||"",Sexo:x.sexo||"",Domicilio:x.domicilio||"",Barrio:x.barrio||"",Teléfono:x.telefono||"","Inicio de síntomas":x.inicio?fmt(x.inicio):"","Fecha de consulta":x.consulta?fmt(x.consulta):"","Muestra":x.muestra||"","Fecha de muestra":x.fmuestra?fmt(x.fmuestra):"",Resultado:x.resultado||"",Evolución:x.evolucion||"","Notificado al SNVS":x.notificado?"Sí":"No","Fecha de notificación":x.fnotif?fmt(x.fnotif):"",Observaciones:x.obs||""},Object.fromEntries(vigPat(x.patologia).extra.map(([k,t])=>[t,(x.extra||{})[k]||""])))),"vigilancia_"+iso(hoy)); }},"⬇ Excel")),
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
      tarjeta("📍 Visitas",fila(num(D.visitas,"visitas hechas"),num(D.visitasVolver,"para volver o sin encontrar")),lista(D.visitasRes)),
      tarjeta("📦 Stock",fila(num(D.stockBajo.length,"vacunas con stock bajo",D.stockBajo.length?rojo:""),num(D.vencidos.length,"con dosis vencidas",D.vencidos.length?rojo:""),num(D.porVencer.length,"por vencer")),D.stockBajo.length?el("div",{class:"small"},"Stock bajo: "+D.stockBajo.join(", ")):null,D.porVencer.length?el("div",{class:"small"},"Por vencer: "+D.porVencer.join(", ")):null),
      tarjeta("❄️ Cadena de frío",fila(num(D.frioLecturas,"lecturas"),num(D.frioFuera,"fuera de 2–8 °C",D.frioFuera?rojo:""),num(D.frioDias,"días con alerta",D.frioDias?rojo:"")))); }
  c.append(el("p",{class:"small muted"},"Todo se calcula en este celular y solo muestra números, sin nombres de pacientes."),el("label",{},"Período",sel),
    el("div",{class:"toolbar"},el("button",{class:"btn",type:"button",onclick:()=>salaPDF(D)},"📄 Bajar PDF"),el("button",{class:"btn ghost",type:"button",onclick:()=>exportarFilas(salaFilas(D),"sala_de_situacion_"+SALA_P+"_"+iso(hoy))},"⬇ Excel")),cuerpo);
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
  v.append(el("h2",{},"Más"));
  const it=(ico,t,sub,f)=>el("button",{class:"row mas-it",type:"button",onclick:f},el("span",{class:"mas-ico","aria-hidden":"true"},ico),el("div",{class:"main"},el("div",{class:"name"},t),el("div",{class:"small muted"},sub)),el("span",{class:"muted","aria-hidden":"true"},"›"));
  v.append(el("div",{class:"pais mas"},
    tileMas("org",centroPorId(centroActualId()).corto,()=>abrirCentro(false)),
    tileMas("org","Organismos",abrirOrganismos),
    tileMas("vac","Padrones",abrirPadrones),
    tileMas("avi","Vigilancia",abrirVigilancia),
    tileMas("inf","Sala de situación",abrirSala),
    tileMas("esc","Escuelas",()=>setTab("escuelas")),
    tileMas("cal","Esquema",()=>setTab("calendario")),
    tileMas("calc","Calculadora",calculadoraEsquema),
    tileMas("res","Respaldos",()=>irADatos("Copia de seguridad")),
    tileMas("seg","Seguridad",()=>irADatos("Seguridad y usuarios")),
    tileMas("nor","Normativas",()=>abrirNormas()),
    tileMas("nube","Biblioteca (Drive)",abrirBiblioteca),
    tileMas("gui","Guía de vacunas",()=>abrirGuia()),
    tileMas("marco","Marco (WhatsApp)",abrirMarcoWA),
    tileMas("blq","Bloquear ahora",()=>bloquear())));
  v.append(el("div",{class:"list"},it("◐","Modo claro / oscuro","Cambia el aspecto de la app",alternarTema),it("🎤","Micrófonos de dictado: "+(S.ajustes.micros?"encendidos":"apagados"),S.ajustes.micros?"Tocá para apagarlos":"Tocá para mostrar un micrófono chico al costado de cada campo",()=>{ S.ajustes.micros=!S.ajustes.micros; save(true); toast(S.ajustes.micros?"Micrófonos encendidos: se ven al abrir cada pantalla":"Micrófonos apagados"); document.querySelectorAll(".vozwrap").forEach(w=>{ const i=w.querySelector("input,textarea"); if(i){ w.replaceWith(i); } }); render(); })));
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
/* ===================== SEGURIDAD: PIN con sal, bloqueo por intentos, cierre por inactividad, invitado de solo agregar ===================== */
const LKEY="vtc_bloqueo";
const lkGet=()=>{ try{ return JSON.parse(localStorage.getItem(LKEY))||{n:0,hasta:0}; }catch(e){ return {n:0,hasta:0}; } };
const lkSet=o=>{ try{ localStorage.setItem(LKEY,JSON.stringify(o)); }catch(e){} };
function esperaSeg(){ return Math.max(0,Math.ceil((lkGet().hasta-Date.now())/1000)); }
function falloPin(){ const o=lkGet(); o.n=(o.n||0)+1; if(o.n>=5){ const esc=[30,60,300,900,3600]; o.hasta=Date.now()+1000*esc[Math.min(o.n-5,4)]; } lkSet(o); }
function okPin(){ try{ localStorage.removeItem(LKEY); }catch(e){} }
const aHex=u=>[...new Uint8Array(u)].map(x=>x.toString(16).padStart(2,"0")).join("");
const deHex=h=>new Uint8Array((h.match(/../g)||[]).map(x=>parseInt(x,16)));
async function derivarPin(t,salt){ const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(t),"PBKDF2",false,["deriveBits"]); return aHex(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt,iterations:150000},k,256)); }
async function hashPin(t){ try{ const salt=crypto.getRandomValues(new Uint8Array(16)); return "pb1:"+aHex(salt)+":"+await derivarPin(t,salt); }catch(e){ return hash(t); } }
async function pinOk(t,guardado){ if(!guardado) return false; if(guardado.startsWith("pb1:")){ const [,sal,h]=guardado.split(":"); try{ return (await derivarPin(t,deHex(sal)))===h; }catch(e){ return false; } } return (await hash(t))===guardado; }
function pinDebil(v){ return /^(\d)\1+$/.test(v)||"01234567890".includes(v)||"09876543210".includes(v)||["1212","2580","1122","4321"].includes(v); }
let PIN_OK_HASTA=0;
function pedirPinAdmin(accion,titulo){ if(!S.pinHash||Date.now()<PIN_OK_HASTA){ accion(); return; }
  const inp=el("input",{type:"password",inputmode:"numeric",autocomplete:"off",placeholder:"Tu PIN de administrador",id:"pin-confirm"}); const msg=el("p",{class:"small"});
  const ok=async()=>{ const e=esperaSeg(); if(e>0){ msg.textContent="Demasiados intentos. Esperá "+e+" segundos."; return; } if(await pinOk(inp.value,S.pinHash)){ okPin(); PIN_OK_HASTA=Date.now()+60000; accion(); } else { falloPin(); inp.value=""; msg.textContent="PIN incorrecto"; } };
  inp.onkeydown=e=>{ if(e.key==="Enter") ok(); };
  abrirOverlay(titulo||"Confirmá con tu PIN",el("div",{class:"card"},el("p",{},"Por seguridad, para esta acción tenés que poner de nuevo tu PIN de administrador."),inp,msg,el("div",{class:"toolbar"},el("button",{class:"btn",onclick:ok},"Confirmar"),el("button",{class:"btn ghost",onclick:cerrarOverlay},"Cancelar")))); setTimeout(()=>inp.focus(),50); }
function soloAdmin(que){ if(esAdmin()) return true; toast("Solo el administrador puede "+(que||"hacer eso")); return false; }
// El invitado solo puede AGREGAR: pacientes nuevos, vacunas nuevas, visitas nuevas. Lo que ya estaba cargado al entrar no se puede borrar ni cambiar.
const vKey=x=>{ const o=Object.assign({},x); delete o.pasadoAcu; return JSON.stringify(o); };
const hKey=x=>{ const o=Object.assign({},x); delete o.pasado; delete o.pasadoAcu; return JSON.stringify(o); };
function snapInvitado(){ const b={pa:new Map(),vi:new Map(),lotes:JSON.stringify(S.lotes||[]),org:JSON.stringify([S.organismos||[],(S.adjOrg||[]).map(a=>a.id)]),aj:{},adj:new Set((S.adjuntos||[]).map(a=>a&&a.id)),pin:S.pinHash};
  S.pacientes.forEach(p=>{ const r=JSON.parse(JSON.stringify(p)); const h=new Set((p.historial||[]).map(hKey)); delete r.historial; delete r.aplicadas; b.pa.set(p.id,{r,s:JSON.stringify(r),h}); });
  (S.visitas||[]).forEach(v=>b.vi.set(v.id,vKey(v)));
  CLAVES_AJ_ADMIN.forEach(k=>{ b.aj[k]=JSON.stringify(S.ajustes[k]===undefined?null:S.ajustes[k]); }); return b; }
const CLAVES_AJ_ADMIN=["area","logo","pinInvitado","establecimiento","lugar","matricula","fa","dengue"];
function cambioPermitido(b,n){ if(b==null||b===""||b===false) return true; if(Array.isArray(b)) return Array.isArray(n)&&b.every(x=>n.some(y=>JSON.stringify(y)===JSON.stringify(x))); if(typeof b==="object") return !!n&&typeof n==="object"&&Object.keys(b).every(k=>cambioPermitido(b[k],n[k])); return b===n; }
function violacionInvitado(){ const b=window.__invBase; if(!b) return "";
  if(S.pinHash!==b.pin) return "cambiar el PIN";
  const cur=new Map(S.pacientes.map(p=>[p.id,p]));
  for(const [id,o] of b.pa){ const p=cur.get(id); if(!p) return "borrar pacientes"; const r=Object.assign({},p); delete r.historial; delete r.aplicadas; if(JSON.stringify(r)!==o.s&&!cambioPermitido(o.r,JSON.parse(JSON.stringify(r)))) return "modificar los datos de un paciente que ya estaba cargado";
    const hs=new Set((p.historial||[]).map(hKey)); for(const h of o.h) if(!hs.has(h)) return "quitar ni cambiar vacunas ya registradas"; }
  const vi=new Map((S.visitas||[]).map(v=>[v.id,vKey(v)])); for(const [id,j] of b.vi) if(vi.get(id)!==j) return "borrar ni modificar visitas ya cargadas";
  if(JSON.stringify(S.lotes||[])!==b.lotes) return "modificar el stock de vacunas";
  if(JSON.stringify([S.organismos||[],(S.adjOrg||[]).map(a=>a.id)])!==b.org) return "modificar los organismos";
  for(const k of CLAVES_AJ_ADMIN){ const act=JSON.stringify(S.ajustes[k]===undefined?null:S.ajustes[k]); if(act!==b.aj[k]&&(k==="pinInvitado"||!cambioPermitido(JSON.parse(b.aj[k]),JSON.parse(act)))) return "cambiar los ajustes del centro"; }
  const ad=new Set((S.adjuntos||[]).map(a=>a&&a.id)); for(const id of b.adj) if(!ad.has(id)) return "borrar archivos adjuntos";
  return ""; }
/* ===================== BÓVEDA: datos cifrados en el celular (AES-GCM, clave derivada del PIN) =====================
   - Los datos (S) se guardan CIFRADOS en vacunatorio_tc_v2. Hay una clave de datos al azar (DK) que nunca se guarda sola:
     se guarda envuelta con el PIN del administrador, con el PIN de invitados y con una clave de recuperación.
   - El PIN correcto es lo que abre la bóveda (si el PIN está mal, el descifrado falla). Sin PIN ni clave de recuperación no se pueden leer. */
const KEYV2="vacunatorio_tc_v2", ITER=250000;
const VAULT={dk:null,raw:null,env:null,t:null,sucio:false,cola:Promise.resolve()};
const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
const b64=u=>{ let s=""; new Uint8Array(u).forEach(x=>{ s+=String.fromCharCode(x); }); return btoa(s); };
const deb64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const b64u=u=>b64(u).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
async function kekDe(texto,salt,iter){ const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(texto),"PBKDF2",false,["deriveKey"]); return crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations:iter},k,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]); }
async function envolver(texto,raw){ const salt=rnd(16), iv=rnd(12); const kek=await kekDe(texto,salt,ITER); return {s:b64(salt),iv:b64(iv),ct:b64(await crypto.subtle.encrypt({name:"AES-GCM",iv},kek,raw)),it:ITER}; }
async function desenvolver(texto,w){ try{ const kek=await kekDe(texto,deb64(w.s),w.it||ITER); return new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM",iv:deb64(w.iv)},kek,deb64(w.ct))); }catch(e){ return null; } }
const dkImportar=raw=>crypto.subtle.importKey("raw",raw,"AES-GCM",false,["encrypt","decrypt"]);
async function cifrarTxt(txt,dk){ const iv=rnd(12); return {e:1,iv:b64(iv),ct:b64(await crypto.subtle.encrypt({name:"AES-GCM",iv},dk||VAULT.dk,new TextEncoder().encode(txt)))}; }
async function descifrarTxt(o,dk){ return new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:deb64(o.iv)},dk||VAULT.dk,deb64(o.ct))); }
const ALFA_REC="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function genClaveRec(){ const b=rnd(25); const s=[...b].map(x=>ALFA_REC[x&31]).join(""); return s.match(/.{5}/g).join("-"); }
const normRec=t=>String(t||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
function bovedaEstado(){ try{ if(localStorage.getItem(KEYV2)) return "v2"; if(localStorage.getItem(KEY)) return "v1"; }catch(e){} return "nuevo"; }
function bovedaEnv(){ try{ return JSON.parse(localStorage.getItem(KEYV2)); }catch(e){ return null; } }
async function bovedaCargar(env,raw){ const dk=await dkImportar(raw); const txt=await descifrarTxt(env.data,dk); const d=JSON.parse(txt); Object.assign(S,d); VAULT.dk=dk; VAULT.raw=raw; VAULT.env=env; try{ await dbSiMasNueva(dk); }catch(e){} }
async function bovedaAbrir(pin){ const env=bovedaEnv(); if(!env) return null; for(const [n,rol] of [["admin","admin"],["guest","invitado"]]){ const w=env.w&&env.w[n]; if(!w) continue; const raw=await desenvolver(pin,w); if(raw){ await bovedaCargar(env,raw); return rol; } } return null; }
async function bovedaCrear(pin){ const raw=rnd(32); const rec=genClaveRec(); const dk=await dkImportar(raw); S.pinHash=await hashPin(pin); delete S.ajustes.pinInvitado;
  const env={v:2,w:{admin:await envolver(pin,raw),rec:await envolver(normRec(rec),raw)},h:{}}; const txt=JSON.stringify(S); env.data=await cifrarTxt(txt,dk);
  localStorage.setItem(KEYV2,JSON.stringify(env));
  const back=bovedaEnv(); const r2=await desenvolver(pin,back.w.admin); if(!r2||(await descifrarTxt(back.data,await dkImportar(r2)))!==txt){ localStorage.removeItem(KEYV2); throw new Error("No se pudo verificar el cifrado"); }
  VAULT.dk=dk; VAULT.raw=raw; VAULT.env=env; return rec; }
async function adjuntosACifrar(){ for(const a of (S.adjuntos||[])){ try{ const x=await ADJ.op("readonly",st=>st.get(a.id)); if(typeof x==="string") await ADJ.put(a.id,x); }catch(e){} } }
function bovedaFlush(){ if(!VAULT.dk) return VAULT.cola; clearTimeout(VAULT.t); if(!VAULT.sucio) return VAULT.cola; VAULT.sucio=false; try{ Almacen.sellar(); }catch(e){} S.guardadoEn=Date.now(); const txt=JSON.stringify(S);
  VAULT.cola=VAULT.cola.then(async()=>{ let okL=true; try{ VAULT.env.data=await cifrarTxt(txt); localStorage.setItem(KEYV2,JSON.stringify(VAULT.env)); }catch(e){ okL=false; }
    let okD=false; try{ okD=await dbEspejo(txt); }catch(e){}
    if(!okL&&!okD) toast("No se pudo guardar en este celular. Hacé una copia de seguridad."); }); return VAULT.cola; }
function bovedaPersistir(){ VAULT.sucio=true; return bovedaFlush(); }
function save(silencio){ if(window.__invBase){ const v=violacionInvitado(); if(v){ toast("Solo el administrador puede "+v+". No se guardó ese cambio."); setTimeout(()=>bloquear(),1800); return; } }
  try{ normalizarIds(); }catch(e){}
  if(!VAULT.dk) return; VAULT.sucio=true; clearTimeout(VAULT.t); VAULT.t=setTimeout(bovedaFlush,120); if(!silencio) avisoGuardado(); }
/* ===================== COPIA CIFRADA A DRIVE (Etapa 2.5) ===================== */
// Sube un archivo .vtc (cifrado con una contraseña tuya) por el MISMO script de Google que ya usa la Biblioteca (dirección + clave). El script lo guarda en una carpeta «Copias Vacunatorio (app)» de ese Drive.
const DR_SCRIPT=`
// ===== AGREGAR AL FINAL del script de la Biblioteca (no borres lo que ya está) =====
// Permite que la app suba la copia CIFRADA de seguridad a una carpeta de este Drive.
// Usa la misma CLAVE y la función salida_ que ya existen arriba.
const CARPETA_COPIAS = "Copias Vacunatorio (app)";
const MAX_COPIAS = 30;

function doPost(e) {
  try {
    const p = JSON.parse(e.postData.contents);
    if (p.k !== CLAVE) return salida_({ ok: false, error: "clave" });
    if (p.a !== "subir" || !p.nombre || !p.texto) return salida_({ ok: false, error: "pedido" });
    if (!/^Copia_cifrada_[0-9-]+\\.vtc$/.test(p.nombre)) return salida_({ ok: false, error: "nombre" });
    const it = DriveApp.getFoldersByName(CARPETA_COPIAS);
    const carpeta = it.hasNext() ? it.next() : DriveApp.createFolder(CARPETA_COPIAS);
    const igual = carpeta.getFilesByName(p.nombre);
    while (igual.hasNext()) igual.next().setTrashed(true);
    carpeta.createFile(p.nombre, p.texto, "application/json");
    const todos = [];
    const fs = carpeta.getFiles();
    while (fs.hasNext()) { const f = fs.next(); todos.push({ f: f, t: f.getDateCreated().getTime() }); }
    todos.sort(function (a, b) { return b.t - a.t; });
    todos.slice(MAX_COPIAS).forEach(function (x) { x.f.setTrashed(true); });
    return salida_({ ok: true, nombre: p.nombre, total: Math.min(todos.length, MAX_COPIAS) });
  } catch (err) {
    return salida_({ ok: false, error: String(err) });
  }
}
`;
async function driveSubir(nombre,texto){ const W=bibWeb(); if(!W.url||!W.clave) throw new Error("Falta conectar el Drive del Centro (Biblioteca → Drive del Centro: dirección y clave)."); if(navigator.onLine===false) throw new Error("Sin internet.");
  let r; try{ r=await fetch(W.url,{method:"POST",body:JSON.stringify({k:W.clave,a:"subir",nombre:nombre,texto:texto})}); }catch(e){ throw new Error("No se pudo conectar con el script de Google."); }
  let j; try{ j=await r.json(); }catch(e){ throw new Error("El script todavía no tiene la parte de copias. Tocá «Cómo activarlo»."); }
  if(!j.ok) throw new Error(j.error==="clave"?"La clave no coincide con la del script.":j.error==="pedido"||j.error==="nombre"?"El script no entendió el pedido (¿versión vieja?). Tocá «Cómo activarlo».":"Error: "+j.error); return j; }
function driveAyuda(){ const pre=el("pre",{style:"white-space:pre-wrap;font-size:.72rem;max-height:240px;overflow:auto;background:var(--card2,#0002);padding:8px;border-radius:8px"},DR_SCRIPT);
  abrirOverlay("Activar copias en Drive",el("div",{class:"card"},
    el("ol",{class:"small",style:"padding-left:1.2em;display:flex;flex-direction:column;gap:6px"},
      el("li",{},"Tocá «Copiar código»."),el("li",{},"Abrí tu script de Google (script.google.com, el de la Biblioteca)."),el("li",{},"Andá al final del código, pegá lo copiado y guardá (💾). No borres lo que ya está."),el("li",{},"Arriba a la derecha: Implementar → Administrar implementaciones → ✏ editar → Versión: «Nueva versión» → Implementar. La dirección sigue siendo la misma."),el("li",{},"Si Google pide permisos, aceptalos. Volvé acá y tocá «Copia cifrada a Drive».")),
    el("div",{class:"toolbar"},el("button",{class:"btn",type:"button",onclick:async()=>{ try{ await navigator.clipboard.writeText(DR_SCRIPT); toast("Código copiado"); }catch(e){ toast("No se pudo copiar: seleccionalo con el dedo"); } }},"Copiar código"),el("button",{class:"btn ghost",type:"button",onclick:()=>cerrarOverlay()},"Cerrar")),pre)); }
function driveCargaUtil(){ return JSON.stringify({version:3,fecha:iso(new Date()),pacientes:S.pacientes||[],visitas:S.visitas||[],lotes:S.lotes||[],turnos:S.turnos||[],frio:S.frio||[],organismos:S.organismos||[],casos:S.casos||[],papelera:S.papelera||[],logo:null,archivos:{},soloDatos:true}); }
async function driveCopiar(){ if(ROL!=="admin"||!VAULT.dk) throw new Error("Entrá con el PIN de administrador.");
  S.ajustes=S.ajustes||{}; let pw=S.ajustes.driveCopiaPw;
  if(!pw){ pw=await pedirTexto("Contraseña de las copias en Drive","Elegí una contraseña (mínimo 8 caracteres) para cifrar las copias que van a tu Drive. Sin ella NO se pueden abrir. Anotala en un lugar seguro aparte; la app la recuerda en este celular.",{repetir:true,min:8}); cerrarOverlay(); if(pw==null) return null; S.ajustes.driveCopiaPw=pw; save(); }
  const txt=await cifrarCopia(driveCargaUtil(),pw); const nombre="Copia_cifrada_"+iso(new Date())+".vtc"; const j=await driveSubir(nombre,txt);
  S.ajustes.driveCopiaFecha=iso(new Date()); save(); return {nombre:j.nombre||nombre,bytes:txt.length}; }
function driveLinea(){ const f=(S.ajustes||{}).driveCopiaFecha; return f?"Última copia en Drive: "+f+".":"Todavía no hiciste copia en Drive."; }
/* ===== ALMACÉN (pasos 0 y 1): marca de versión + copia previa + lectura ordenada de los datos. Todavía NADIE lo usa para guardar. ===== */
const ESQUEMA=33, KEYPREV=KEYV2+"_prev";
function almacenPrevia(){ try{ if(ROL!=="admin"||!S||(S.esquema||0)>=ESQUEMA) return; const raw=localStorage.getItem(KEYV2); if(raw) localStorage.setItem(KEYPREV,raw); S.esquema=ESQUEMA; S.esquemaFecha=iso(new Date()); S.esquemaPrevia=!!raw; }catch(e){ /* sin lugar: no se marca y se reintenta la próxima vez */ } }
const Almacen=(function(){
  const LISTAS={pacientes:"pacientes",visitas:"visitas",lotes:"lotes",turnos:"turnos",frio:"frio",organismos:"organismos",casos:"casos"};
  const vivo=x=>x&&x.deleted!==true;
  const lista=e=>{ const k=LISTAS[e]; if(!k) throw new Error("Entidad desconocida: "+e); return Array.isArray(S[k])?S[k]:[]; };
  return {
    entidades:()=>Object.keys(LISTAS).concat(["ajustes"]),
    getAll(e){ if(e==="ajustes") return [S.ajustes||{}]; return lista(e).filter(vivo); },
    getById(e,id){ if(e==="ajustes") return S.ajustes||null; return lista(e).find(x=>x&&x.id===id&&vivo(x))||null; },
    exportAll(){ const o={}; this.entidades().forEach(e=>{ o[e]=JSON.parse(JSON.stringify(this.getAll(e))); }); return o; },
    contar(e){ return this.getAll(e).length; },
    info(){ let b=0,prev=false; try{ const r=localStorage.getItem(KEYPREV); prev=!!r; b=r?r.length:0; }catch(e){} return {esquema:S.esquema||0,fecha:S.esquemaFecha||"",copiaPrevia:prev,bytesPrevia:b}; },
    // Paso 2: sellado. Cada registro lleva id, updated_at (ms) y deleted. Los ids viejos se conservan; UUID solo en los nuevos.
    _h:new Map(),
    sellar(){ try{ if(window.__invBase||ROL!=="admin"||!S) return 0; let n=0; const ahora=Date.now();
      for(const e of ["pacientes","visitas","lotes","turnos","frio","organismos","casos"]){ if(!Array.isArray(S[e])) continue;
        for(const x of S[e]){ if(!x||typeof x!=="object") continue; if(e==="pacientes"&&!x.centroId) x.centroId=centroActualId(); if(!x.id) x.id=uid(); if(typeof x.deleted!=="boolean") x.deleted=false;
          const ua=x.updated_at; delete x.updated_at; const h=JSON.stringify(x); const k=e+":"+x.id; const antes=this._h.get(k);
          if(typeof ua==="number"&&(antes===undefined||antes===h)) x.updated_at=ua; else { x.updated_at=ahora; n++; }
          this._h.set(k,h); } }
      const a=S.ajustes; if(a&&typeof a==="object"){ const ua=a.updated_at; delete a.updated_at; const h=JSON.stringify(a); const antes=this._h.get("ajustes");
        if(typeof ua==="number"&&(antes===undefined||antes===h)) a.updated_at=ua; else { a.updated_at=ahora; n++; } this._h.set("ajustes",h); }
      return n; }catch(err){ return 0; } },
    borrarPrevia(){ try{ localStorage.removeItem(KEYPREV); return true; }catch(e){ return false; } },
    // Paso 3: escrituras. Agregar o actualizar un registro; borrar manda a la papelera (S.papelera) y restaurar lo devuelve.
    save(e,rec){ const L=lista(e); if(!Array.isArray(S[LISTAS[e]])) S[LISTAS[e]]=[]; if(!rec||typeof rec!=="object") throw new Error("Registro inválido");
      if(!rec.id) rec.id=uid(); if(typeof rec.deleted!=="boolean") rec.deleted=false; if(e==="pacientes"&&!rec.centroId) rec.centroId=centroActualId();
      const i=S[LISTAS[e]].findIndex(x=>x===rec||(x&&x.id===rec.id)); if(i>=0){ if(S[LISTAS[e]][i]!==rec) S[LISTAS[e]][i]=rec; } else S[LISTAS[e]].push(rec);
      save(); return rec; },
    alta(e,rec){ lista(e); if(!Array.isArray(S[LISTAS[e]])) S[LISTAS[e]]=[]; if(!rec||typeof rec!=="object") throw new Error("Registro inválido"); if(!rec.id) rec.id=uid(); if(typeof rec.deleted!=="boolean") rec.deleted=false; if(e==="pacientes"&&!rec.centroId) rec.centroId=centroActualId(); rec.updated_at=Date.now(); if(!S[LISTAS[e]].includes(rec)) S[LISTAS[e]].push(rec); return rec; },
    _mover(e,quien){ lista(e); const L=S[LISTAS[e]]||[]; const i=L.findIndex(x=>x===quien||(x&&typeof quien==="string"&&x.id===quien)); if(i<0) return false;
      const r=L.splice(i,1)[0]; r.deleted=true; r.updated_at=Date.now(); S.papelera=Array.isArray(S.papelera)?S.papelera:[]; S.papelera.push(Object.assign({_ent:e},r)); return true; },
    delete(e,quien){ const ok=this._mover(e,quien); if(ok) save(); return ok; },
    deleteMany(e,quienes){ let n=0; for(const q of quienes) if(this._mover(e,q)) n++; if(n) save(); return n; },
    restore(e,id){ lista(e); const P=Array.isArray(S.papelera)?S.papelera:[]; const i=P.findIndex(x=>x&&x._ent===e&&x.id===id); this.motivo=""; if(i<0){ this.motivo="no-esta"; return false; }
      if(e==="pacientes"&&P[i].dni&&(S.pacientes||[]).some(x=>x&&x.dni===P[i].dni)){ this.motivo="dni-repetido"; return false; }
      const r=P.splice(i,1)[0]; delete r._ent; r.deleted=false; r.updated_at=Date.now(); if(!Array.isArray(S[LISTAS[e]])) S[LISTAS[e]]=[]; S[LISTAS[e]].push(r); save(); return true; },
    papelera(e){ const P=Array.isArray(S.papelera)?S.papelera:[]; return e?P.filter(x=>x&&x._ent===e):P.slice(); }
  };
})();
window.Almacen=Almacen;
/* Aviso uniforme «✓ Guardado»: solo si la persona tocó algo hace poco y no salió ya otro aviso. */
document.addEventListener("pointerdown",()=>{ window.__ult=Date.now(); },true); document.addEventListener("keydown",()=>{ window.__ult=Date.now(); },true);
function avisoGuardado(){ clearTimeout(avisoGuardado._t); avisoGuardado._t=setTimeout(()=>{ if(document.body.classList.contains("bloqueado")) return; if(Date.now()-(window.__ult||0)>6000) return; if(Date.now()-(toast._u||0)<2500) return; toast("✓ Guardado"); },700); }
addEventListener("pagehide",()=>{ bovedaFlush(); });
document.addEventListener("visibilitychange",()=>{ if(document.hidden) bovedaFlush(); });
// Copia cifrada con contraseña (archivo .vtc)
async function cifrarCopia(txt,clave){ const salt=rnd(16), iv=rnd(12); const kek=await kekDe(clave,salt,ITER); return JSON.stringify({vtc:"copia-cifrada",v:1,it:ITER,s:b64(salt),iv:b64(iv),ct:b64(await crypto.subtle.encrypt({name:"AES-GCM",iv},kek,new TextEncoder().encode(txt)))}); }
async function descifrarCopia(o,clave){ try{ const kek=await kekDe(clave,deb64(o.s),o.it||ITER); return new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:deb64(o.iv)},kek,deb64(o.ct))); }catch(e){ return null; } }
function pedirTexto(titulo,aviso,opts){ opts=opts||{}; return new Promise(ok=>{ const a=el("input",{type:"password",id:"txt-1",autocomplete:"new-password",placeholder:opts.ph||"Contraseña",style:"min-height:48px"}); const b=opts.repetir?el("input",{type:"password",id:"txt-2",autocomplete:"new-password",placeholder:"Repetí la contraseña",style:"min-height:48px"}):null; const msg=el("p",{class:"small",style:"color:var(--bad)"});
  const dale=()=>{ const v=a.value; if(opts.min&&v.length<opts.min){ msg.textContent="Mínimo "+opts.min+" caracteres."; return; } if(b&&b.value!==v){ msg.textContent="No coinciden."; return; } ok(v); };
  abrirOverlay(titulo,el("div",{class:"card"},el("p",{},aviso),a,b,msg,el("div",{class:"toolbar"},el("button",{class:"btn",type:"button",onclick:dale},"Aceptar"),el("button",{class:"btn ghost",type:"button",onclick:()=>{ cerrarOverlay(); ok(null); }},"Cancelar")))); setTimeout(()=>a.focus(),60); }); }
async function leerCopiaArchivo(f){ const t=await f.text(); let d=JSON.parse(t); if(d&&d.vtc==="copia-cifrada"){ for(let i=0;i<3;i++){ const pw=await pedirTexto("Copia cifrada","Escribí la contraseña con la que se hizo esta copia."+(i?" (Era incorrecta, probá de nuevo)":"")); if(pw==null) throw new Error("cancelado"); const x=await descifrarCopia(d,pw); if(x){ return JSON.parse(x); } } throw new Error("contraseña"); } return d; }
/* ===== Huella del celular (WebAuthn). Con la extensión PRF abre la bóveda sola; si el celular no la tiene, la huella solo reemplaza el PIN en el bloqueo por inactividad ===== */
async function huellaDisponible(){ try{ return !!(window.PublicKeyCredential&&navigator.credentials&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); }catch(e){ return false; } }
async function huellaPedir(h){ const ents=Object.entries(h||{}); if(!ents.length) return null; const por={}; ents.forEach(([n,e])=>{ por[b64u(deb64(e.id))]={first:deb64(e.salt)}; });
  const prf=ents.length===1?{eval:{first:deb64(ents[0][1].salt)}}:{evalByCredential:por};
  const a=await navigator.credentials.get({publicKey:{challenge:rnd(32),allowCredentials:ents.map(([n,e])=>({type:"public-key",id:deb64(e.id)})),userVerification:"required",timeout:60000,extensions:{prf}}});
  const id=b64u(new Uint8Array(a.rawId)); const par=ents.find(([n,e])=>b64u(deb64(e.id))===id); if(!par) return null; const r=a.getClientExtensionResults&&a.getClientExtensionResults(); const pr=r&&r.prf&&r.prf.results&&r.prf.results.first;
  return {nombre:par[0],entry:par[1],prf:pr?new Uint8Array(pr):null}; }
function llaveDB(){ return new Promise((ok,mal)=>{ const r=indexedDB.open("vtc_llave",1); r.onupgradeneeded=()=>r.result.createObjectStore("k"); r.onsuccess=()=>ok(r.result); r.onerror=()=>mal(r.error); }); }
async function llaveGuardar(n,k){ const db=await llaveDB(); return new Promise((ok,mal)=>{ const tx=db.transaction("k","readwrite"); tx.objectStore("k").put(k,n); tx.oncomplete=()=>ok(); tx.onerror=()=>mal(tx.error); }); }
async function llaveLeer(n){ const db=await llaveDB(); return new Promise((ok,mal)=>{ const tx=db.transaction("k","readonly"); const r=tx.objectStore("k").get(n); tx.oncomplete=()=>ok(r.result); tx.onerror=()=>mal(tx.error); }); }
async function llaveBorrar(n){ try{ const db=await llaveDB(); await new Promise(ok=>{ const tx=db.transaction("k","readwrite"); tx.objectStore("k").delete(n); tx.oncomplete=()=>ok(); tx.onerror=()=>ok(); }); }catch(e){} }
// Abre la bóveda con la huella: con PRF la clave sale de la huella; sin PRF la clave queda guardada en el celular (no exportable) y la huella la libera.
async function huellaAbrirBoveda(env){ const r=await huellaPedir(env.h); if(!r) return null; let raw=null;
  if(r.entry.prf&&r.prf&&r.entry.w){ const k=await crypto.subtle.importKey("raw",r.prf,"AES-GCM",false,["decrypt"]); raw=new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM",iv:deb64(r.entry.w.iv)},k,deb64(r.entry.w.ct))); }
  else if(r.entry.local&&r.entry.w){ const K=await llaveLeer(r.nombre); if(!K) return null; raw=new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM",iv:deb64(r.entry.w.iv)},K,deb64(r.entry.w.ct))); }
  if(!raw) return null; await bovedaCargar(env,raw); return r.nombre==="admin"?"admin":"invitado"; }
async function huellaActivar(nombre){ if(!VAULT.dk) throw new Error("bloqueado"); const salt=rnd(32);
  const cred=await navigator.credentials.create({publicKey:{rp:{name:"Vacunatorio CS 41"},user:{id:rnd(16),name:"vacunatorio-"+nombre,displayName:nombre==="admin"?"Administrador":"Invitado"},challenge:rnd(32),pubKeyCredParams:[{type:"public-key",alg:-7},{type:"public-key",alg:-257}],authenticatorSelection:{authenticatorAttachment:"platform",userVerification:"required",residentKey:"discouraged"},timeout:60000,extensions:{prf:{eval:{first:salt}}}}});
  const entry={id:b64(new Uint8Array(cred.rawId)),salt:b64(salt),prf:false};
  try{ const r=await huellaPedir({[nombre]:entry}); if(r&&r.prf){ const k=await crypto.subtle.importKey("raw",r.prf,"AES-GCM",false,["encrypt"]); const iv=rnd(12); entry.w={iv:b64(iv),ct:b64(await crypto.subtle.encrypt({name:"AES-GCM",iv},k,VAULT.raw))}; entry.prf=true; } }catch(e){}
  if(!entry.prf){ const K=await crypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]); await llaveGuardar(nombre,K); const iv=rnd(12); entry.w={iv:b64(iv),ct:b64(await crypto.subtle.encrypt({name:"AES-GCM",iv},K,VAULT.raw))}; entry.local=true; }
  VAULT.env.h=VAULT.env.h||{}; VAULT.env.h[nombre]=entry; await bovedaPersistir(); return entry.prf?"prf":"local"; }
function huellaQuitar(nombre){ if(VAULT.env&&VAULT.env.h&&VAULT.env.h[nombre]){ delete VAULT.env.h[nombre]; llaveBorrar(nombre); return bovedaPersistir(); } }
/* ===== Pantalla de bloqueo con teclado numérico ===== */
let LK_KEY=null, LK_TM=null;
document.addEventListener("keydown",e=>{ if(LK_KEY&&!$("#lock").hidden&&!/INPUT|TEXTAREA/.test((e.target||{}).tagName||"")) LK_KEY(e); });
function lkPantalla(...nodos){ clearInterval(LK_TM); LK_KEY=null; const lk=$("#lock"); lk.hidden=false; document.body.classList.add("bloqueado"); const sp=$("#splash"); if(sp) sp.remove(); lk.replaceChildren(el("div",{class:"lk-box"},el("div",{class:"lk-ico"},el("img",{src:"icon-192.png",alt:"Vacunatorio C.S. N° 41",width:84,height:84,style:"border-radius:20px;display:block;box-shadow:0 4px 14px rgba(0,0,0,.3)"})),...nodos.filter(Boolean))); }
function lkTeclado(o){ let pin=""; const dots=el("div",{class:"lk-dots"}); const msg=el("p",{class:"small",id:"lock-msg",role:"alert"}); const min=o.min||4, max=o.max||8; const ok=el("button",{class:"btn lk-ok",id:"lock-ok",type:"button",disabled:true},o.boton||"Entrar");
  const pintar=()=>{ dots.replaceChildren(...Array.from({length:Math.max(pin.length,min)},(_,i)=>el("i",{class:i<pin.length?"on":""}))); ok.disabled=pin.length<min||esperaSeg()>0; };
  const add=d=>{ if(pin.length<max&&esperaSeg()===0){ pin+=d; pintar(); } }, del=()=>{ pin=pin.slice(0,-1); pintar(); };
  const enviar=async()=>{ if(ok.disabled) return; ok.disabled=true; const p=pin; let r; try{ r=await o.aceptar(p); }catch(e){ r="Algo falló ("+((e&&e.message)||e)+"). Tus datos no se tocaron: probá de nuevo."; } if(r!==undefined){ pin=""; msg.textContent=r||""; pintar(); } };
  const tecla=(t,f,cl)=>el("button",{class:"lk-k"+(cl?" "+cl:""),type:"button","aria-label":t==="⌫"?"Borrar":t,onclick:f},t);
  const pad=el("div",{class:"lk-pad"},...[1,2,3,4,5,6,7,8,9].map(n=>tecla(String(n),()=>add(String(n)))),el("span"),tecla("0",()=>add("0")),tecla("⌫",del,"del"));
  ok.onclick=enviar; pintar();
  lkPantalla(el("h2",{style:"font-family:var(--f-display);margin:0"},o.titulo),o.sub?el("p",{class:"small",style:"margin:0"},o.sub):null,dots,msg,pad,ok,...(o.extra||[]).filter(Boolean));
  LK_KEY=e=>{ if(/^\d$/.test(e.key)) add(e.key); else if(e.key==="Backspace") del(); else if(e.key==="Enter") enviar(); };
  const tick=()=>{ const e=esperaSeg(); if(e>0){ msg.textContent="Demasiados intentos. Esperá "+(e>=60?Math.ceil(e/60)+" min":e+" s")+"."; } else if(/Demasiados/.test(msg.textContent)) msg.textContent=""; pintar(); }; LK_TM=setInterval(tick,1000); tick(); }
function lkCrearPin(titulo,alTener,sub){ lkTeclado({titulo,sub:sub||"Elegí de 4 a 8 números (mejor 6). Es la llave que protege los datos. Te lo pido dos veces.",boton:"Seguir",aceptar:async p1=>{ if(pinDebil(p1)) return "Ese PIN es muy fácil de adivinar (1234, 0000…). Elegí otro."; lkTeclado({titulo:"Repetí el mismo PIN",sub:"Escribilo otra vez, igual que recién.",boton:"Confirmar",aceptar:async p2=>{ if(p2!==p1){ lkCrearPin(titulo,alTener,sub); return undefined; } await alTener(p1); }}); } }); }
function nodoClaveRec(rec,continuar){ const chk=el("input",{type:"checkbox",id:"rec-ok"}); const go=el("button",{class:"btn",type:"button",id:"rec-seguir",disabled:true,onclick:()=>{ if(chk.checked) continuar(); else toast("Primero marcá la casilla: confirmá que guardaste la clave"); }},"Continuar"); const aviso=el("div",{class:"small muted",id:"rec-aviso",style:"text-align:center"},"Marcá la casilla para poder continuar.");
  const sync=()=>{ go.disabled=!chk.checked; go.setAttribute("aria-disabled",String(!chk.checked)); aviso.hidden=chk.checked; }; ["change","input","click"].forEach(ev=>chk.addEventListener(ev,sync)); setTimeout(sync,0); setTimeout(sync,300);
  return el("div",{class:"lk-rec"},el("h2",{style:"font-family:var(--f-display);margin:0"},"Tu clave de recuperación"),
    el("p",{class:"small",style:"margin:0"},"Los datos están cifrados con tu PIN. Si te olvidás el PIN, esta clave es la ÚNICA forma de recuperarlos (además de una copia cifrada con contraseña). Sin PIN y sin clave, nadie puede leerlos."),
    el("div",{class:"lk-clave",id:"rec-clave"},rec),
    el("div",{class:"toolbar",style:"justify-content:center"},el("button",{class:"btn ghost sm",type:"button",onclick:async()=>{ try{ await navigator.clipboard.writeText(rec); toast("Copiada"); }catch(e){ toast("No se pudo copiar: anotala o descargá el archivo"); } }},"Copiar"),el("button",{class:"btn ghost sm",type:"button",onclick:()=>descargarArchivo("Clave_de_recuperacion_vacunatorio.txt","Clave de recuperación del Vacunatorio CS N° 41 Tres Cerritos\n"+rec+"\n\nGuardala en un lugar seguro (no en este mismo celular). Con ella se puede volver a entrar si se olvida el PIN.","text/plain")},"Descargar")),
    el("label",{class:"check"},chk,"Ya la guardé en un lugar seguro"),aviso,go); }
function bloquear(){ return Promise.resolve(bovedaFlush()).then(()=>{ const h=VAULT.env&&VAULT.env.h&&VAULT.env.h[ROL==="admin"?"admin":"guest"]; if(VAULT.dk&&h&&!h.prf&&!h.local) bloquearSuave(); else location.reload(); }); }
function bloquearSuave(){ cerrarOverlayQuieto(); $("#view").replaceChildren(); window.__invBase=null; lkSuave(); }
function cerrarOverlayQuieto(){ cerrarSheet(); const o=$("#overlay"); o.hidden=true; o.replaceChildren(); document.body.style.overflow=""; document.querySelectorAll(".hoja-fondo").forEach(x=>x.remove()); }
function lkSuave(){ const env=VAULT.env; const hay=env.h&&Object.keys(env.h).length;
  lkTeclado({titulo:"Ingresá tu PIN",aceptar:async pin=>{ const e=esperaSeg(); if(e>0) return "Esperá."; for(const [n,rol] of [["admin","admin"],["guest","invitado"]]){ const w=env.w[n]; if(w&&await desenvolver(pin,w)){ okPin(); ROL=rol; return entrarApp(false); } } falloPin(); return "PIN incorrecto"; },
    extra:[hay?el("button",{class:"btn ghost",type:"button",id:"lk-huella",onclick:async()=>{ try{ const r=await huellaPedir(env.h); if(r){ okPin(); ROL=r.nombre==="admin"?"admin":"invitado"; entrarApp(false); } }catch(e){ toast("No se pudo usar la huella. Usá el PIN."); } }},"👆 Usar huella"):null]}); }
async function lkEntrar(){ const env=bovedaEnv(); let hayV1=false; try{ hayV1=!!localStorage.getItem(KEY); }catch(e){}
  const usable=!!(env.h&&Object.values(env.h).some(x=>x.prf||x.local)); const hayH=!!(env.h&&Object.keys(env.h).length); let dispH=false; try{ dispH=usable&&await huellaDisponible(); }catch(e){}
  let intentando=false; const intentar=async()=>{ if(intentando) return; intentando=true; try{ const rol=await huellaAbrirBoveda(env); if(rol){ okPin(); ROL=rol; await entrarApp(false); } }catch(e){} intentando=false; };
  const btn=dispH?el("button",{class:"btn ghost",type:"button",id:"lk-huella",onclick:intentar},"👆 Entrar con huella"):null;
  lkTeclado({titulo:"Ingresá tu PIN",sub:(dispH?"Primero probamos con tu huella; si no la reconoce, escribí el PIN.":"Es el PIN que creaste al proteger los datos.")+((hayH&&!usable)?" Tu huella se usa al volver de un bloqueo; al abrir la app de cero este celular pide el PIN.":""),aceptar:async pin=>{ const e=esperaSeg(); if(e>0) return "Esperá."; const rol=await bovedaAbrir(pin); if(!rol){ falloPin(); const r=5-lkGet().n; return esperaSeg()>0?"":"PIN incorrecto"+(r>0&&r<=3?" (te quedan "+r+" intentos antes de esperar)":""); } okPin(); ROL=rol; await entrarApp(false); },
    extra:[btn,el("button",{class:"btn ghost sm",type:"button",id:"lk-olvide",onclick:lkRecuperar},"Olvidé mi PIN"),hayV1?el("button",{class:"btn ghost sm",type:"button",id:"lk-rehacer",onclick:lkRehacer},"Nunca creé un PIN / empezar de nuevo con mis datos"):null]});
  if(dispH) setTimeout(intentar,350); }
function lkRehacer(){ lkPantalla(el("h2",{style:"font-family:var(--f-display);margin:0"},"Empezar de nuevo con tus datos"),el("p",{class:"small",style:"margin:0"},"Tus datos anteriores siguen guardados en este celular. Vas a crear un PIN nuevo y se vuelven a proteger. No se pierde ningún paciente."),el("button",{class:"btn lk-ok",id:"rehacer-ok",type:"button",onclick:()=>{ try{ localStorage.removeItem(KEYV2); }catch(e){} location.reload(); }},"Sí, crear PIN nuevo"),el("button",{class:"btn ghost sm",type:"button",onclick:lkEntrar},"Volver")); }
function lkRecuperar(){ const env=bovedaEnv(); const inp=el("input",{id:"rec-in",placeholder:"XXXXX-XXXXX-XXXXX-XXXXX-XXXXX",autocapitalize:"characters",autocomplete:"off",style:"min-height:48px;text-align:center;letter-spacing:.1em"}); const msg=el("p",{class:"small",id:"lock-msg"});
  const ir=async()=>{ if(esperaSeg()>0){ msg.textContent="Esperá un momento."; return; } const raw=await desenvolver(normRec(inp.value),env.w.rec); if(!raw){ falloPin(); msg.textContent="Esa clave no abre los datos."; return; } okPin(); await bovedaCargar(env,raw); ROL="admin";
    lkCrearPin("Elegí un PIN nuevo",async pin=>{ VAULT.env.w.admin=await envolver(pin,VAULT.raw); S.pinHash=await hashPin(pin); delete VAULT.env.h.admin; await bovedaPersistir(); save(); await bovedaFlush(); await entrarApp(false,"Entraste con la clave de recuperación: PIN nuevo guardado. Revisá la huella y el PIN de invitados en Registro."); }); };
  lkPantalla(el("h2",{style:"font-family:var(--f-display);margin:0"},"Recuperar con la clave"),el("p",{class:"small",style:"margin:0"},"Escribí la clave de recuperación de 25 letras y números que guardaste. Después elegís un PIN nuevo."),inp,msg,el("button",{class:"btn",id:"rec-ir",type:"button",onclick:ir},"Recuperar"),el("button",{class:"btn ghost sm",type:"button",onclick:lkEntrar},"Volver")); }
// Paso previo a cifrar: copia de seguridad con un botón (hace falta un toque para poder compartir/descargar)
function pantallaCopia(pin){ const go=async(conCopia)=>{ if(conCopia){ try{ const txt=await armarCopia(); await guardarArchivo("Copia_antes_de_cifrar_"+iso(hoy)+".json",txt); }catch(e){} } await migrarYEntrar(pin,true,true); };
  lkPantalla(el("h2",{style:"font-family:var(--f-display);margin:0"},"Antes de proteger los datos"),el("p",{class:"small",style:"margin:0"},"Vamos a cifrar todo con tu PIN. Por las dudas, guardá primero una copia de seguridad (queda en tu celular o en Drive). Es un solo toque."),
    el("button",{class:"btn lk-ok",id:"copia-ir",type:"button",onclick:e=>{ e.target.disabled=true; go(true); }},"💾 Guardar copia y seguir"),el("button",{class:"btn ghost sm",id:"copia-no",type:"button",onclick:()=>go(false)},"Seguir sin copia")); }
async function ofrecerHuella(alFin){ let disp=false; try{ disp=await huellaDisponible(); }catch(e){} if(!disp){ alFin(); return; }
  const msg=el("p",{class:"small",id:"lock-msg",role:"alert"});
  lkPantalla(el("h2",{style:"font-family:var(--f-display);margin:0"},"¿Entrar con tu huella?"),el("p",{class:"small",style:"margin:0"},"Podés usar la huella del celular en lugar de escribir el PIN. El PIN y la clave de recuperación siguen sirviendo siempre. Se activa con un toque (puede pedir la huella dos veces)."),msg,
    el("button",{class:"btn lk-ok",id:"huella-si",type:"button",onclick:async e=>{ e.target.disabled=true; try{ const prf=await huellaActivar("admin"); toast("Huella activada: la app te la pide al abrir y, si no te reconoce, usás el PIN"); alFin(); }catch(er){ e.target.disabled=false; msg.textContent="No se activó la huella ("+((er&&er.name)||"cancelado")+"). Probá de nuevo o tocá «Ahora no»: se puede activar después en Registro → Seguridad."; } }},"👆 Activar huella"),
    el("button",{class:"btn ghost sm",id:"huella-no",type:"button",onclick:alFin},"Ahora no")); }
async function migrarYEntrar(pin,habia,copiaHecha){ try{
    const invAntes=!!(S.ajustes&&S.ajustes.pinInvitado); const rec=await bovedaCrear(pin); await adjuntosACifrar(); ROL="admin";
    lkPantalla(nodoClaveRec(rec,()=>ofrecerHuella(()=>entrarApp(!habia,invAntes?"Cifrado listo. El PIN de invitados hay que volver a ponerlo en Registro.":"Datos cifrados y protegidos."))));
  }catch(e){ lkPantalla(el("h2",{},"No se pudo proteger"),el("p",{class:"small"},"Algo falló al cifrar: "+((e&&e.message)||e)+". Tus datos siguen como estaban."),el("button",{class:"btn",type:"button",onclick:()=>location.reload()},"Reintentar")); } }
async function entrarApp(nuevo,aviso){ document.body.classList.remove("bloqueado"); $("#lock").hidden=true; clearInterval(LK_TM); LK_KEY=null; try{ localStorage.removeItem(KEY); }catch(e){}
  aplicarTema(); (S.pacientes||[]).forEach(p=>(p.historial||[]).forEach(h=>{ if(h.condicion) h.condicion=condNueva(h.condicion); })); chatCargar();
  if(nuevo){ S.pacientes=ejemplos(); const d=(n)=>{const x=new Date(hoy); x.setDate(x.getDate()-n); return iso(x);};
    S.visitas=[{id:uid(),fecha:d(1),hora:"10:15",lat:-24.7698,lng:-65.3941,direccion:"EJEMPLO: Los Ceibos 100",resultado:"vacunado",personas:"EJEMPLO Ríos, Mateo",vacunas:"Antigripal",vacunador:"",obs:"",ejemplo:true},
      {id:uid(),fecha:d(1),hora:"10:40",lat:-24.7712,lng:-65.3918,direccion:"EJEMPLO: Los Jazmines 250",resultado:"nadie",personas:"",vacunas:"",vacunador:"",obs:"Dejar aviso",ejemplo:true},
      {id:uid(),fecha:d(3),hora:"11:05",lat:-24.7689,lng:-65.3925,direccion:"EJEMPLO: Las Rosas 75",resultado:"volver",personas:"EJEMPLO Vargas, Rosa",vacunas:"",vacunador:"",obs:"Volver el martes",ejemplo:true}]; }
  if(!nuevo) almacenPrevia(); else if(ROL==='admin'){ S.esquema=ESQUEMA; S.esquemaFecha=iso(new Date()); }
  if(ROL==='admin'){ centroMigrar(); orgSembrar(); }
  save(true); await bovedaFlush(); window.__invBase=ROL==="invitado"?snapInvitado():null; pintarLogo(); pintarCentro(); render(); aplicarRol(); ULT_TOQUE=Date.now();
  if(aviso) toast(aviso); else if(ROL==="invitado") toast("Entraste como Invitado: podés agregar, no borrar ni modificar"); setTimeout(avisoDiario,1500); if(window.__desdeBaseNueva&&ROL==="admin"){ window.__desdeBaseNueva=false; setTimeout(()=>toast("Se recuperaron datos más nuevos de la base nueva del celular."),2500); } setTimeout(()=>{ dbCopiar().catch(()=>{}); },4000); if(ROL==="admin"&&(S.ajustes||{}).driveCopiaPw&&(S.ajustes||{}).driveCopiaFecha!==iso(new Date())) setTimeout(()=>toast("Falta la copia de hoy a Drive: Más → Respaldos → «Copia cifrada a Drive»."),6000); if(ROL==="admin"&&!(S.ajustes||{}).centroElegido) setTimeout(()=>abrirCentro(true),2200); }
// Cierra solo (vuelve a pedir PIN) si no se toca nada durante 5 minutos o si la app queda 1 minuto en segundo plano
let ULT_TOQUE=Date.now(), OCULTO_DESDE=0;
["pointerdown","keydown","touchstart","scroll"].forEach(ev=>addEventListener(ev,()=>{ ULT_TOQUE=Date.now(); },{passive:true,capture:true}));
setInterval(()=>{ if(VAULT.dk&&$("#lock").hidden&&Date.now()-ULT_TOQUE>5*60000) bloquear(); },15000);
document.addEventListener("visibilitychange",()=>{ if(document.hidden) OCULTO_DESDE=Date.now(); else if(VAULT.dk&&OCULTO_DESDE&&Date.now()-OCULTO_DESDE>60000&&$("#lock").hidden) bloquear(); });

/* ===================== USUARIOS: administrador e invitados (PIN en este celular) ===================== */
function cardUsuarios(){
  const inv=el("input",{type:"password",id:"pin-inv",inputmode:"numeric",placeholder:"PIN para invitados (4 a 8 números)",autocomplete:"new-password",style:"width:100%;box-sizing:border-box"});
  const pinN=el("input",{type:"password",id:"pin-new",inputmode:"numeric",placeholder:"PIN nuevo (4 a 8 números)",autocomplete:"new-password",style:"width:100%;box-sizing:border-box"});
  const h=(VAULT.env&&VAULT.env.h)||{}; const refrescar=()=>{ render(); };
  const huella=(nombre,quien)=>el("div",{class:"toolbar"},h[nombre]?el("span",{class:"small"},"👆 Huella activa"+(h[nombre].prf?" (abre los datos)":h[nombre].local?" (abre la app; la clave queda guardada en este celular)":" (solo reemplaza el PIN al volver de un bloqueo; activala de nuevo)")):null,
    h[nombre]?el("button",{class:"btn ghost sm",type:"button",onclick:async()=>{ await huellaQuitar(nombre); toast("Huella desactivada"); refrescar(); }},"Desactivar huella"):
      el("button",{class:"btn ghost",type:"button",style:"min-height:48px",onclick:async()=>{ if(!(await huellaDisponible())){ toast("Este celular no tiene huella o bloqueo de pantalla disponible para la app"); return; } try{ const prf=await huellaActivar(nombre); toast(prf?"Huella activada: abre los datos sin PIN":"Huella activada para volver de un bloqueo; al abrir la app se pide el PIN"); refrescar(); }catch(e){ toast("No se activó la huella ("+((e&&e.name)||"cancelado")+")"); } }},"👆 Activar mi huella"));
  return el("div",{class:"card"},el("h3",{},"Seguridad y usuarios"),
    el("p",{class:"small"},"🔐 Los datos de este celular están cifrados con tu PIN."),
    el("p",{class:"small muted"},"Vos sos el administrador: ves y hacés todo. Los compañeros entran con otro PIN (o con su huella) como Invitados: registran dosis, cargan pacientes nuevos y consultan, pero NO pueden borrar ni modificar lo que ya estaba cargado, ni tocar el stock, ni restaurar copias."),
    el("b",{},"Mi PIN de administrador"),pinN,
    el("div",{class:"toolbar"},el("button",{class:"btn",style:"min-height:48px",onclick:()=>{ const v=pinN.value.trim(); if(!/^\d{4,8}$/.test(v)){ toast("El PIN tiene que tener de 4 a 8 números"); return; } if(pinDebil(v)){ toast("Ese PIN es muy fácil de adivinar. Elegí otro, mejor de 6 números."); return; } pedirPinAdmin(async()=>{ VAULT.env.w.admin=await envolver(v,VAULT.raw); S.pinHash=await hashPin(v); save(); await bovedaPersistir(); toast("PIN cambiado"); refrescar(); },"Confirmá tu PIN actual"); }},"Cambiar mi PIN")),
    el("b",{},"Mi huella"),huella("admin"),
    el("b",{},"Clave de recuperación"),
    el("p",{class:"small muted"},"Si te olvidás el PIN, con la clave de recuperación (o con una copia cifrada y su contraseña) volvés a entrar. Si perdiste la clave, generá una nueva: la anterior deja de servir."),
    el("div",{class:"toolbar"},el("button",{class:"btn ghost",style:"min-height:48px",onclick:()=>pedirPinAdmin(async()=>{ const rec=genClaveRec(); VAULT.env.w.rec=await envolver(normRec(rec),VAULT.raw); await bovedaPersistir(); abrirOverlay("Clave de recuperación nueva",nodoClaveRec(rec,()=>{ cerrarOverlay(); })); },"Confirmá tu PIN")},"Generar clave de recuperación nueva")),
    el("b",{},"Invitados"),
    S.ajustes.pinInvitado?el("p",{class:"small"},"✓ El PIN de invitados está activo."):el("p",{class:"small muted"},"Todavía no hay PIN de invitados."),
    inv,
    el("div",{class:"toolbar"},el("button",{class:"btn",style:"min-height:48px",onclick:async()=>{ const v=inv.value.trim(); if(!/^\d{4,8}$/.test(v)){ toast("El PIN tiene que tener de 4 a 8 números"); return; } if(pinDebil(v)){ toast("Ese PIN es muy fácil de adivinar. Elegí otro."); return; } if(await pinOk(v,S.pinHash)){ toast("Tiene que ser distinto al tuyo"); return; } S.ajustes.pinInvitado=await hashPin(v); VAULT.env.w.guest=await envolver(v,VAULT.raw); save(); await bovedaPersistir(); render(); toast(S.ajustes.pinInvitado?"PIN de invitados guardado":""); }},S.ajustes.pinInvitado?"Cambiar / restablecer PIN de invitados":"Poner PIN de invitados"),
      S.ajustes.pinInvitado?el("button",{class:"btn ghost",style:"min-height:48px",onclick:async()=>{ delete S.ajustes.pinInvitado; delete VAULT.env.w.guest; delete VAULT.env.h.guest; save(); await bovedaPersistir(); render(); toast("Invitados desactivados (sin PIN ni huella)"); }},"Quitar PIN y huella de invitados"):null,
      h.guest?el("button",{class:"btn ghost",style:"min-height:48px",onclick:async()=>{ await huellaQuitar("guest"); render(); toast("Huella de invitados restablecida"); }},"Restablecer huella de invitados"):null,
      el("button",{class:"btn ghost",style:"min-height:48px",onclick:()=>bloquear()},"🔒 Bloquear ahora")),
    el("div",{class:"note"},el("b",{},"Qué protege y qué no. "),"Protege: los datos se guardan cifrados (AES-256) y la app no muestra nada hasta poner el PIN o la huella; se bloquea sola a los 5 minutos sin tocarla o a 1 minuto de dejarla en segundo plano; tras 5 PIN incorrectos obliga a esperar; el invitado solo puede AGREGAR. No protege: si alguien tiene tu celular desbloqueado y sabe tu PIN. Con un PIN de 4 números, quien copie el archivo de datos podría probar todas las combinaciones: usá 6 o más. Lo que ya está registrado en la app hay que cargarlo también en NomiVac (es el registro legal)."));
}
function cardHuellaInvitado(){ const h=(VAULT.env&&VAULT.env.h)||{}; return el("div",{class:"toolbar"},h.guest?el("span",{class:"small"},"👆 Tu huella está activa"):null,h.guest?el("button",{class:"btn ghost sm",type:"button",onclick:async()=>{ await huellaQuitar("guest"); render(); }},"Desactivar mi huella"):
  el("button",{class:"btn ghost",type:"button",style:"min-height:48px",onclick:async()=>{ if(!(await huellaDisponible())){ toast("Este celular no tiene huella disponible para la app"); return; } try{ const prf=await huellaActivar("guest"); toast("Huella activada"); render(); }catch(e){ toast("No se activó la huella"); } }},"👆 Activar mi huella")); }

/* Groq se quitó: solo Gemini. Si quedó una clave de Groq guardada en el celular, se borra sola. */
try{ localStorage.removeItem("vacunatorio_groq_v1"); }catch(e){}
function preguntarIA(pregunta,op={}){ return preguntarGemini(pregunta,op); }

/* ===================== INICIO: COHORTES Y CAMPAÑAS ===================== */
// Cohortes del año: nacidos (año - edad). 5 y 11 = esquema del calendario; 6 y 12 = recupero de lo que no se aplicó el año anterior.
const COHORTES=[[5,5,"5 años · ingreso escolar",false],[11,11,"11 años",false],[6,5,"6 años · recupero del ingreso",true],[12,11,"12 años · recupero de los 11",true]];
function verListaPacientes(titulo,lista,sub,nota,detalle){
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"},el("p",{class:"muted"},sub),nota?el("div",{class:"note"},nota):null);
  if(!lista.length) c.append(el("div",{class:"card"},el("p",{},"No hay pacientes cargados en este grupo.")));
  else {
    c.append(el("div",{class:"toolbar"},el("button",{class:"btn ghost",style:"min-height:48px",onclick:()=>exportarFilas(lista.map(p=>({Apellido:p.apellido,Nombre:p.nombre,DNI:p.dni,"Fecha nac.":fmt(p.nac),Domicilio:p.domicilio,Barrio:p.barrio,Teléfono:p.telefono,Escuela:p.escuela,"Le falta":detalle(p)})),slug(titulo)+"_"+iso(hoy))},"Descargar lista en Excel")));
    c.append(el("div",{class:"list"},lista.slice(0,300).map(p=>el("button",{class:"row",style:"min-height:56px",onclick:()=>abrirPaciente(p.id)},el("div",{class:"main"},el("div",{class:"name"},nombreCompleto(p)),el("div",{class:"small muted"},[docTxt(p),p.nac&&edadTexto(edadMeses(p.nac)),p.escuela].filter(Boolean).join(" · ")),el("div",{class:"small"},detalle(p)||"Al día"))))));
    if(lista.length>300) c.append(el("p",{class:"small muted"},"Se muestran 300 de "+lista.length+". El Excel trae todos."));
  }
  abrirOverlay(titulo,c);
}
function panelCohortes(){
  const Y=hoy.getFullYear(); const reales=S.pacientes.filter(p=>!p.ejemplo&&!p.docente); const base=reales.length?reales:S.pacientes.filter(p=>!p.docente);
  const sec=el("section",{"aria-label":"Cohortes "+Y},el("h3",{style:"margin:6px 0"},"Cohortes "+Y),el("div",{class:"hscroll"},COHORTES.map(([edad,tipo,tit,recup])=>{
    const nac=Y-edad; const g=base.filter(p=>anioNac(p)===nac); const falta=p=>faltanCampania(p,tipo); const con=g.filter(p=>falta(p).length);
    const nombres=CAL.filter(x=>CAMP[tipo].includes(x.id)).map(x=>x.vac.split(" (")[0]);
    const det=p=>falta(p).map(x=>x.vac.split(" (")[0]+" "+x.dosis.split(" (")[0]).join(", ");
    return el("div",{class:"hcard card"},el("div",{class:"small muted"},"Nacidos en "+nac),el("b",{style:"font-size:1.05rem"},tit),
      el("div",{style:"font-size:1.8rem;font-weight:800;line-height:1.1;color:"+(con.length?"var(--bad)":"var(--ok,#1f7a3a)")},con.length,el("span",{class:"small muted",style:"font-weight:600;font-size:.8rem"}," de "+g.length+" con vacunas faltantes")),
      el("div",{class:"small muted"},nombres.join(", ")+(tipo===11?". Fiebre amarilla solo en zona de riesgo.":"")),
      el("button",{class:"btn",style:"min-height:48px",onclick:()=>verListaPacientes(tit+" · nacidos "+nac,[...con,...g.filter(p=>!con.includes(p))],"Primero los que tienen vacunas faltantes.",recup?"Recupero: son los chicos que cumplieron "+(edad-1)+" años el año pasado y no completaron el esquema de ese año.":"",det)},"Ver pacientes")); })));
  return sec; }
// Fechas y criterios según circulares 2026 de Salta (ver NORMAS): gripe Circ. 4/2026 (inicio 11/03), VSR Circ. 2/2025 + Radiograma 5377/2026,
// fiebre amarilla Circ. 7/2026, puesta al día Circ. 11/2026 (23/11 al 07/12). Dengue y hepatitis A: no hay circular 2026 en el material cargado.
const CAMPANIAS=[
 {t:"Gripe "+hoy.getFullYear(),color:"#f5b800",txt:"#2a2200",desde:[3,11],aplica:(p,r)=>[...r.atrasada,...r.pendiente].some(x=>x.familia==="gripe"),nota:"Quienes tienen indicada la antigripal y no la recibieron este año. Circular 4/2026: inicio 11/03/2026; 6 a 24 meses (2 dosis la primera vez), gestantes, puérperas hasta 10 días, 65 y más, y 2 a 64 años con factores de riesgo (no hace falta orden médica). Quien se vacunó con cepa 2025, incluso en enero o febrero de 2026, recibe la cepa 2026.",sub:"Desde el 11/03."},
 {t:"VSR embarazadas",color:"#7b1fa2",txt:"#fff",desde:[1,12],hasta:[10,31],aplica:(p,r)=>[...r.atrasada,...r.pendiente].some(x=>x.id==="emb_vsr"),nota:"Gestantes entre la semana 32 y la 36,6 sin la dosis. Circular 2/2025: inicio 12/01/2026. Radiograma 5377/2026: en octubre se siguió solo hasta terminar el stock; donde no hay stock, la estrategia terminó.",sub:"12/01 al 31/10 (hasta agotar stock)."},
 {t:"Dengue 15 a 39 años",color:"#e8731a",txt:"#fff",aplica:(p)=>{ const m=p.nac?edadMeses(p.nac):null; const ap=p.aplicadas||{}; return m!=null&&m>=180&&m<=479&&!ap.dengue; },nota:"Se cuentan por edad. Circulares 2024 (las últimas del material): 2 dosis separadas 3 meses, solo en departamentos priorizados (Orán, San Martín, Rivadavia, Anta, Gral. Güemes, Metán, Rosario de la Frontera). En Capital solo se habilitó en 2024 para personal de salud, educación y seguridad de 25 a 39 años. No hay circular 2026 de dengue en lo que se cargó.",sub:"Zona priorizada."},
 {t:"Hepatitis A · brote Embarcación",color:"#c62828",txt:"#fff",aplica:(p)=>{ const y=anioNac(p); const ap=p.aplicadas||{}; return y!=null&&y>=1993&&y<=2004&&!ap.hepa&&!ap.hepa_r1; },nota:"Nacidos 1993 a 2004 sin dosis cargada. OJO: se revisaron 250 archivos de normativas y circulares (2017 a 2026) y ninguno habla de un brote de hepatitis A en Embarcación. No está en el calendario ni en el manual 2025 (la hepatitis A universal es para nacidos desde 2004). Confirmalo con el Programa antes de usar esta lista.",sub:"Nacidos 1993-2004 · sin circular."},
 {t:"Fiebre amarilla",color:"#c62828",txt:"#fff",aplica:(p)=>{ const m=p.nac?edadMeses(p.nac):null; const ap=p.aplicadas||{}; return m!=null&&m>=12&&m<720&&!ap.fa1; },nota:"Sin dosis cargada, de 12 meses a 59 años. Circular 7/2026 (alerta OPS): residentes o trabajadores de San Martín, Rivadavia, Anta, Orán, Islas de Cañas, Los Toldos, Mecoyita y Abra de Mecoyita: 1ª dosis a los 12 meses, refuerzo a la cohorte de 11 años, única dosis hasta 59 años. Nuevo: personal de laboratorio de toda la provincia (única dosis). Viajeros: 10 días antes. Capital no es zona de riesgo.",sub:"Zona de riesgo y laboratorio."},
 {t:"Puesta al día",color:"#1565c0",txt:"#fff",desde:[11,23],hasta:[12,7],aplica:(p,r)=>r.atrasada.length>0,nota:"Todos los que tienen alguna vacuna atrasada. Circular 11/2026 (Radiograma 5697): prioridad menores de 1 año, niños de 1 año (sobre todo 2ª triple viral a los 15 meses), gestantes, ingreso escolar (nacidos 2021) y 11 años (nacidos 2015); también adultos (dT, hepatitis B, 2 dosis de doble/triple viral si nacieron desde 1965) y mayores de 65 (antigripal, neumococo).",sub:"Del 23/11 al 07/12."}];
function estadoCampania(c){ const Y=hoy.getFullYear(); const d=c.desde?new Date(Y,c.desde[0]-1,c.desde[1]):null, h=c.hasta?new Date(Y,c.hasta[0]-1,c.hasta[1]):null;
  if(d&&hoy<d) return ["Empieza el "+fmt(iso(d)),false]; if(h&&hoy>h) return ["Terminó el "+fmt(iso(h)),false]; if(h){ const n=Math.round((h-hoy)/86400000); return ["Activa · "+(n===0?"termina hoy":"quedan "+n+" días"),true]; } return ["Activa",true]; }
function panelCampanias(){
  const base=S.pacientes.filter(p=>!p.ejemplo&&!p.docente); const lista=base.length?base:S.pacientes.filter(p=>!p.docente); const memo=new Map(); const R=p=>{ let x=memo.get(p); if(!x){ x=p.nac?resumen(p):{atrasada:[],pendiente:[],proxima:[],faltan:0}; memo.set(p,x); } return x; };
  return el("section",{"aria-label":"Campañas activas"},el("h3",{style:"margin:6px 0"},"Campañas activas"),el("div",{class:"hscroll"},CAMPANIAS.map(c=>{ const [est,act]=estadoCampania(c); const ap=lista.filter(p=>{ try{ return c.aplica(p,R(p)); }catch(e){ return false; } });
    return el("div",{class:"hcard card",style:"opacity:"+(act?1:.7)},el("span",{class:"pill",style:"background:"+c.color+";color:"+c.txt},c.t),el("div",{class:"small muted"},est+" · "+c.sub),
      el("div",{style:"font-size:1.8rem;font-weight:800;line-height:1.1"},ap.length,el("span",{class:"small muted",style:"font-weight:600;font-size:.8rem"}," pacientes que aplican")),
      el("button",{class:"btn",style:"min-height:48px",onclick:()=>verListaPacientes(c.t,ap,est+" · "+c.sub,c.nota,p=>c.t.startsWith("Hepatitis")?"Hepatitis A: sin dosis":c.t.startsWith("VSR")?"VSR (embarazo)":c.t.startsWith("Gripe")?"Antigripal":c.t.startsWith("Dengue")?"Dengue 1ª dosis":c.t.startsWith("Fiebre")?"Fiebre amarilla":R(p).atrasada.map(x=>x.vac).filter((v,i,a)=>a.indexOf(v)===i).join(", "))},"Ver pacientes que aplican")); })));
}

/* ===================== PESTAÑA: ESCUELAS ===================== */
const VERIF=["","Presentó carnet","No tiene carnet","Revisado en SISA / NomiVac","Revisado en Acuario","Revisado en SAFESA"];
const CAMP={5:["tv2","tv_esc","dtp_esc","ipv_esc","varic2"],11:["dtpa11","vph","mening11"]};
const ESC={vista:"alumnos",escuela:"",cohorte:"",estado:"",q:"",anio:null};
const anioNac=p=>p.nac?+p.nac.slice(0,4):null;
function listaEscuelas(){ return [...new Set([...S.pacientes.map(x=>x.escuela),...(S.adjuntos||[]).map(x=>x.escuela)].filter(Boolean))].sort(); }
function anioCampania(){ return ESC.anio || (hoy.getMonth()>=9? hoy.getFullYear()+1 : hoy.getFullYear()); }
function faltanCampania(p,edad){ const ap=p.aplicadas||{}; return CAL.filter(r=>CAMP[edad].includes(r.id)&&!ap[r.id]&&!["ok","nocorresponde","fuera"].includes(estadoDosis(p,r).e)); }
function edadCampania(p){ const y=anioNac(p), a=anioCampania(); return y===a-5?5:y===a-11?11:null; }
function filaAlumno(p,c){
  const ed=edadCampania(p); const fc=ed?faltanCampania(p,ed):[]; const ap=p.aplicadas||{}; const r=resumen(p);
  const est=p.esquema==="completo"?["ok","Esquema completo"]:p.esquema==="incompleto"?["bad","Faltan"+(p.faltanTxt?": "+p.faltanTxt:"")]:r.faltan?["bad","Le faltan "+r.faltan]:["ok","Al día"];
  const au=(p.autorizacion||{}).estado; const fotos=(S.adjuntos||[]).filter(a=>a.pacienteId===p.id).length;
  return el("button",{class:"row",onclick:()=>formAlumno(p.id)},el("div",{class:"main"},
    el("div",{class:"name"},nombreCompleto(p)),
    el("div",{class:"small muted"},[docTxt(p),p.nac?fmt(p.nac)+" ("+edadTexto(edadMeses(p.nac))+")":"sin fecha de nac.",p.domicilio,p.barrio&&"B° "+p.barrio,p.telefono&&"Tel. "+p.telefono,p.tutor&&"Tutor: "+p.tutor].filter(Boolean).join(" · ")),
    el("div",{class:"chips"},el("span",{class:"chip "+est[0]},est[1]),
      ed?CAL.filter(x=>CAMP[ed].includes(x.id)).map(x=>el("span",{class:"chip "+(ap[x.id]?"ok":"warn")},(ap[x.id]?"✓ ":"✗ ")+x.vac.split(" (")[0])):null,
      el("span",{class:"chip "+(au==="si"?"ok":au==="no"?"bad":"")},au==="si"?"Autorizó":au==="no"?"No autorizó":"Autorización pendiente"),fotos?el("span",{class:"chip ex"},"📷 "+fotos):null,
      el("span",{class:"chip "+(p.verif?"ex":"")},p.verif||"Sin revisar carnet"))),
    el("span",{class:"badge "+(est[0]==="ok"?"ok":"bad")},est[0]==="ok"?"✓":(fc.length||r.faltan||"!")));
}
function faltaAlumno(p){ if(p.esquema==="completo") return false; if(p.esquema==="incompleto") return true; const e=edadCampania(p); return resumen(p).faltan>0 || (e?faltanCampania(p,e).length>0:false); }

function vEscuelas(v){
  const docs=S.pacientes.filter(p=>p.docente&&p.escuela!==undefined);
  v.append(el("div",{class:"toolbar"},el("h2",{style:"flex:1"},"Escuelas"),btnDocs("escuelas")));
  v.append(el("input",{id:"esc-f-q",type:"search",value:ESC.q,placeholder:"Buscar alumno o docente: apellido, nombre o DNI","aria-label":"Buscar en escuelas",oninput:e=>{ESC.q=e.target.value;clearTimeout(ESC._t);ESC._t=setTimeout(()=>{render();const x=$("#esc-f-q");if(x){x.focus();x.setSelectionRange(x.value.length,x.value.length);}},300);}}));
  v.append(barraRapida({escuela:ESC.escuela}));
  v.append(el("div",{class:"toolbar"},
    el("button",{class:"btn",onclick:()=>formAlumno(null,ESC.escuela)},"+ Alumno"),
    el("button",{class:"btn ghost",onclick:()=>cargarLista(ESC.escuela||"")},"+ Lista de alumnos (pegar)"),el("button",{class:"btn ghost",onclick:()=>cargarLista(ESC.escuela||"","",{abrir:true})},"📥 Lista desde foto o archivo"),
    el("button",{class:"btn ghost",onclick:()=>formDocente(null)},"+ Docente"),
    el("button",{class:"btn ghost",onclick:()=>formAdjuntar(ESC.escuela,"",false)},"Subir planilla PDF")));
  avisoEjemplos(v);
  // Campaña del año
  const A=anioCampania();
  const alumnos=S.pacientes.filter(p=>p.escuela&&!p.docente);
  const camp=[5,11].map(ed=>{ const l=alumnos.filter(p=>anioNac(p)===A-ed); const f=l.filter(p=>faltanCampania(p,ed).length); return {ed,l,f}; });
  v.append(el("div",{class:"card"},
    el("div",{class:"toolbar"},el("h3",{style:"flex:1"},"Campaña escolar"),el("select",{id:"esc-anio",onchange:e=>{ESC.anio=+e.target.value; render();}},[hoy.getFullYear(),hoy.getFullYear()+1].map(y=>el("option",{value:y,selected:y===A},"Año "+y)))),
    el("div",{class:"stats"},camp.map(c=>el("button",{class:"stat",style:"cursor:pointer;text-align:left",onclick:()=>{ESC.vista="alumnos";ESC.cohorte=String(A-c.ed);ESC.estado="faltan";render();}},
      el("b",{},c.f.length+" de "+c.l.length),el("span",{},(c.ed===5?"Ingreso escolar":"11 años")+": nacidos en "+(A-c.ed)+" a los que les falta vacunar")))),
    el("p",{class:"small muted"},el("b",{},"Ingreso escolar, 4 vacunas")," (nacidos en "+(A-5)+"): triple viral, triple bacteriana (DTP), IPV y varicela. ",el("b",{},"11 años, 3 vacunas")," (nacidos en "+(A-11)+"): dTpa, VPH y meningococo. Tocá un número para ver la lista con nombres. En la ficha de cada chico, «Vacunar varias juntas» las carga todas en un paso.")));
  // Avisos
  const pendTrans=(S.adjuntos||[]).filter(a=>!a.transcripta&&!a.pacienteId).length, docInc=docs.filter(p=>p.esquema==="incompleto"||(!p.esquema&&resumen(p).faltan)).length, sinNac=alumnos.filter(p=>!p.nac).length, sinVer=alumnos.filter(p=>!p.verif).length;
  const avisos=[pendTrans&&[pendTrans+(pendTrans===1?" planilla (foto o PDF) sin pasar a la app":" planillas (fotos o PDF) sin pasar a la app"),"planillas"],docInc&&[docInc+" docentes con esquema incompleto","docentes"],sinNac&&[sinNac+" alumnos sin fecha de nacimiento (no se puede calcular qué les falta)","alumnos"],sinVer&&alumnos.length&&[sinVer+" alumnos sin revisar carnet o sistema","alumnos"]].filter(Boolean);
  if(avisos.length) v.append(el("div",{class:"card"},el("h3",{},"Avisos"),el("div",{class:"chips"},avisos.map(([t,vi])=>el("button",{class:"chip warn",style:"border:0;cursor:pointer",onclick:()=>{ESC.vista=vi;render();}},t)))));
  // Sub-pestañas
  const seg=[["alumnos","Alumnos ("+alumnos.length+")"],["docentes","Docentes ("+docs.length+")"],["planillas","Planillas ("+(S.adjuntos||[]).length+")"],["enlaces","SISA / Acuario"]];
  v.append(el("div",{class:"chips",role:"tablist",style:"margin:6px 0"},seg.map(([k,t])=>el("button",{class:"chip"+(ESC.vista===k?" ex":""),role:"tab","aria-selected":ESC.vista===k?"true":"false",style:"border:0;cursor:pointer;font-size:.9rem;padding:8px 14px",onclick:()=>{ESC.vista=k;render();}},t))));
  if(ESC.vista==="enlaces"){ cardEnlaces(v); return; }
  if(ESC.vista==="planillas"){ vPlanillas(v); return; }
  // Filtros
  const escs=listaEscuelas();
  const base=ESC.vista==="docentes"?docs:alumnos;
  const anios=[...new Set(base.map(anioNac).filter(Boolean))].sort((a,b)=>b-a);
  [A-5,A-11].forEach(y=>{ if(ESC.vista==="alumnos"&&!anios.includes(y)) anios.push(y); }); anios.sort((a,b)=>b-a);
  v.append(el("div",{class:"form card"},
    el("label",{},"Escuela",el("select",{id:"esc-f-esc",onchange:e=>{ESC.escuela=e.target.value;render();}},el("option",{value:""},"Todas"),escs.map(x=>el("option",{value:x,selected:ESC.escuela===x},x)))),
    ESC.vista==="alumnos"? el("label",{},"Año de nacimiento",el("select",{id:"esc-f-coh",onchange:e=>{ESC.cohorte=e.target.value;render();}},el("option",{value:""},"Todos"),anios.map(y=>el("option",{value:y,selected:ESC.cohorte===String(y)},y+(y===A-5?" (ingreso escolar "+A+")":y===A-11?" (11 años en "+A+")":""))))):null,
    el("label",{},"Estado",el("select",{id:"esc-f-est",onchange:e=>{ESC.estado=e.target.value;render();}},[["","Todos"],["faltan","Les falta vacunar"],["completos","Al día"]].map(([k,t])=>el("option",{value:k,selected:ESC.estado===k},t)))),
));
  const q=norm(ESC.q);
  const falta=p=>ESC.vista==="docentes"?(p.esquema==="incompleto"||(!p.esquema&&resumen(p).faltan>0)):faltaAlumno(p);
  const lista=base.filter(p=>(!ESC.escuela||p.escuela===ESC.escuela)&&(!ESC.cohorte||String(anioNac(p))===ESC.cohorte)&&(!ESC.estado||(ESC.estado==="faltan"?falta(p):!falta(p)))&&(!q||norm(nombreCompleto(p)+" "+(p.dni||"")).includes(q)));
  if(!base.length){ v.append(el("div",{class:"card"},el("p",{},ESC.vista==="docentes"?"Todavía no cargaste docentes. Tocá «+ Docente».":"Todavía no hay alumnos. Tocá «Cargar lista de alumnos», «Importar Excel» o sacá una foto de la planilla para pasarla después."))); return; }
  if(ESC.vista==="docentes"){ vDocentes(v,lista); return; }
  const esc={}; lista.forEach(p=>{ (esc[p.escuela]=esc[p.escuela]||{})[p.curso||"Sin curso"]=(esc[p.escuela][p.curso||"Sin curso"]||[]).concat(p); });
  if(!lista.length) v.append(el("div",{class:"card"},el("p",{},"Ningún alumno coincide con el filtro.")));
  Object.keys(esc).sort().forEach(e=>{
    const cursos=esc[e]; const todos=Object.values(cursos).flat(); const f=todos.filter(faltaAlumno);
    const card=el("div",{class:"card"},el("h3",{},e),
      el("div",{class:"chips"},el("span",{class:"chip"},todos.length+" alumnos"),el("span",{class:"chip ok"},(todos.length-f.length)+" al día"),el("span",{class:"chip bad"},f.length+" con faltantes"),
        el("span",{class:"chip"},todos.filter(p=>p.verif==="Presentó carnet").length+" con carnet"),el("span",{class:"chip"},todos.filter(p=>/^Revisado/.test(p.verif||"")).length+" revisados en sistema")));
    Object.keys(cursos).sort().forEach(c=>{
      const al=cursos[c].sort((a,b)=>nombreCompleto(a).localeCompare(nombreCompleto(b))); const ff=al.filter(faltaAlumno); const pc=Math.round(100*(al.length-ff.length)/al.length);
      card.append(el("details",{open:ff.length>0&&lista.length<=60},
        el("summary",{},c+" · "+(al.length-ff.length)+" de "+al.length+" al día ("+pc+"%)"),
        el("div",{class:"bar-cob",style:"margin-top:6px","aria-hidden":"true"},el("span",{style:"width:"+pc+"%"})),
        ff.length? el("div",{class:"small",style:"margin-top:8px"},el("b",{},"Faltan vacunar: "),ff.map(p=>{ const ed=edadCampania(p); const fc=ed?faltanCampania(p,ed):[]; return nombreCompleto(p)+(fc.length?" ("+fc.map(x=>x.vac.split(" (")[0]).join(", ")+")":""); }).join(" · ")):null,
        el("div",{class:"toolbar",style:"margin-top:8px"},el("button",{class:"btn ghost sm",onclick:()=>cargarLista(e,c)},"+ Alumnos a este curso"),el("button",{class:"btn ghost sm",onclick:()=>cargarLista(e,c,{abrir:true})},"📥 Lista desde foto o archivo"),el("button",{class:"btn ghost sm",onclick:()=>formAdjuntar(e,c,true)},"📷 Foto de la lista"),el("button",{class:"btn ghost sm",onclick:()=>certificadosEscuela(e,c)},"📄 Certificados")),
        el("div",{class:"chips",style:"margin-top:8px"},el("span",{class:"chip ok"},al.filter(p=>(p.autorizacion||{}).estado==="si").length+" autorizados"),el("span",{class:"chip bad"},al.filter(p=>(p.autorizacion||{}).estado==="no").length+" no autorizaron"),el("span",{class:"chip"},al.filter(p=>!(p.autorizacion||{}).estado||(p.autorizacion||{}).estado==="pendiente").length+" sin autorización")),
        el("div",{class:"list",style:"margin-top:8px"},al.map(p=>filaAlumno(p,c)))));
    });
    card.append(el("div",{class:"toolbar"},el("button",{class:"btn sm",onclick:()=>cargarLista(e,"")},"+ Agregar curso"),
      el("button",{class:"btn ghost sm",onclick:()=>certificadosEscuela(e,"")},"📄 Certificados de los vacunados"),
      el("label",{class:"btn ghost sm"},"⬆ Subir lista (Excel o PDF) a esta escuela",el("input",{type:"file",accept:".xlsx,.xls,.csv,.txt,.pdf,application/pdf",hidden:true,onchange:ev=>{ if(ev.target.files[0]){ IMPORT_FORZAR={escuela:e}; leerArchivo(ev.target.files[0]); } ev.target.value=""; }})),
      el("button",{class:"btn ghost sm",onclick:()=>exportarEscuela(e,cursos)},"Descargar planilla"),
      f.length? el("button",{class:"btn ghost sm",onclick:()=>exportarFilas(f.map(p=>Object.assign(filaExport(p),{"Falta para la campaña":(edadCampania(p)?faltanCampania(p,edadCampania(p)).map(corto).join(", "):"")})),("faltan_"+e).replace(/[^\wáéíóúñÁÉÍÓÚÑ ]+/g,"").replace(/\s+/g,"_"))},"Descargar lista de faltantes"):null));
    v.append(card);
  });
}
function certificadosEscuela(e,c){
  const al=S.pacientes.filter(p=>!p.docente&&p.escuela===e&&(!c||(p.curso||"Sin curso")===c));
  const hoyV=vacunadosEn(al,iso(hoy),iso(hoy)), conVac=vacunadosEn(al,"","");
  const cu=el("div",{style:"display:flex;flex-direction:column;gap:12px"},
    el("p",{},"Se arma un solo PDF con una hoja por alumno, con las vacunas como figuran en SISA. Después lo mandás por WhatsApp, Drive o lo imprimís."),
    el("button",{class:"btn big",disabled:!hoyV.length,onclick:()=>{ cerrarOverlay(); certificadosPDF(hoyV.sort((a,b)=>nombreCompleto(a).localeCompare(nombreCompleto(b))),"Certificados_"+slug(e)+(c?"_"+slug(c):"")+"_hoy",{desde:iso(hoy),hasta:iso(hoy),pendientes:false}); }},"Vacunados hoy ("+hoyV.length+")"),
    el("button",{class:"btn ghost",disabled:!conVac.length,onclick:()=>{ cerrarOverlay(); certificadosPDF(conVac.sort((a,b)=>nombreCompleto(a).localeCompare(nombreCompleto(b))),"Certificados_"+slug(e)+(c?"_"+slug(c):""),{pendientes:false}); }},"Todos los que tienen vacunas ("+conVac.length+")"),
    el("p",{class:"small muted"},"Si alguien no aparece, no tiene vacunas registradas todavía. No se envían solos: los compartís vos."));
  abrirOverlay("Certificados · "+e+(c?" · "+c:""),cu); }
function vPlanillas(v){
  const ads=(S.adjuntos||[]).filter(a=>!ESC.escuela||a.escuela===ESC.escuela).sort((a,b)=>a.fecha<b.fecha?1:-1);
  v.append(el("div",{class:"card"},el("h3",{},"Fotos y PDF de planillas"),
    el("p",{class:"small muted"},"Guardá la planilla tal como te la dan (foto con la cámara o PDF) y pasala a la app más tranquilo en el centro de salud."),
    el("div",{class:"toolbar"},el("button",{class:"btn",onclick:()=>formAdjuntar(ESC.escuela,"",true)},"📷 Sacar foto"),el("button",{class:"btn ghost",onclick:()=>formAdjuntar(ESC.escuela,"",false)},"Subir PDF o foto"))));
  if(!ads.length){ v.append(el("div",{class:"card"},el("p",{class:"muted"},"Todavía no guardaste planillas."))); return; }
  const l=el("div",{class:"list"});
  ads.forEach(a=>{ const th=el("div",{style:"width:56px;height:56px;border-radius:10px;background:var(--gray-soft);display:grid;place-items:center;font-weight:800;flex:none;overflow:hidden"},a.tipo==="pdf"?"PDF":"📷");
    if(a.tipo==="foto") ADJ.get(a.id).then(d=>{ if(d) th.replaceChildren(el("img",{src:d,alt:"",style:"width:100%;height:100%;object-fit:cover"})); }).catch(()=>{});
    l.append(el("button",{class:"row",onclick:()=>verAdjunto(a)},el("div",{class:"main",style:"display:flex;gap:12px;align-items:center"},th,el("div",{},el("div",{class:"name"},a.pacienteId?(a.nota||"Documento"):([a.escuela,a.curso].filter(Boolean).join(" · ")||a.nombre)),el("div",{class:"small muted"},fmt(a.fecha)+" · "+a.nombre+(a.nota?" · "+a.nota:"")))),
      el("span",{class:"chip "+(a.pacienteId?"ex":a.transcripta?"ok":"warn")},a.pacienteId?"Ficha":a.transcripta?"Pasada":"Sin pasar"))); });
  v.append(l);
}

/* ===================== FICHA DE ALUMNO (todos los campos a la vista) ===================== */
function formAlumno(id,escuela,curso){
  const existe=id&&S.pacientes.find(x=>x.id===id);
  const p=existe||{id:uid(),apellido:"",nombre:"",dni:"",nac:"",sexo:"",domicilio:"",barrio:"",telefono:"",tutor:"",escuela:escuela||ESC.escuela||"",curso:curso||"",embarazada:false,aplicadas:{},historial:[],grupos:[],riesgos:[]};
  const au=p.autorizacion||{};
  const inp=(k,t,attrs={},req)=>el("label",{},t+(req?" *":""),el("input",Object.assign({id:"al-"+k,value:p[k]||""},attrs)));
  const fechaIn=el("input",{id:"al-nac",inputmode:"numeric",placeholder:"dd/mm/aaaa",autocomplete:"off",value:p.nac?fmt(p.nac):"",oninput:e=>{ fechaTexto(e.target); pintarVac(); }});
  const vacBox=el("div",{class:"full"}); const fap=el("input",{type:"date",id:"al-fap",value:iso(hoy),max:iso(hoy)});
  let grid=null;
  function pintarVac(){
    const nac=fechaDesde(fechaIn.value); if(!nac||fechaIn.value.length<10){ grid=null; vacBox.replaceChildren(el("p",{class:"small muted"},"Escribí la fecha de nacimiento y acá elegís condición, vacuna y dosis de las listas.")); return; }
    const t=Object.assign({},p,{nac}); const ed=edadCampania(t); const ap=t.aplicadas||{};
    const pre=new Set(ed?CAL.filter(x=>CAMP[ed].includes(x.id)&&!ap[x.id]&&!["ok","nocorresponde","fuera"].includes(estadoDosis(t,x).e)).map(x=>x.id):[]);
    grid=gridVacunas(t,{preMarcar:pre,fecha:()=>fap.value});
    vacBox.replaceChildren(
      el("div",{class:"small",style:"font-weight:800;margin-bottom:6px"},ed?(ed===5?"Ingreso escolar (nacido en "+anioNac(t)+"): le tocan 4 vacunas":"11 años (nacido en "+anioNac(t)+"): le tocan 3 vacunas"):"Edad: "+edadTexto(edadMeses(nac))),
      el("label",{class:"small",style:"display:flex;flex-direction:column;max-width:14em;margin-bottom:8px"},"Fecha de aplicación",fap),
      grid.node);
    grid.revisar();
  }
  fap.addEventListener("change",()=>grid&&grid.revisar());
  const form=el("form",{class:"form card"},
    el("div",{class:"full sec-h"},"1 · Datos principales"),
    inp("apellido","Apellido",{required:true,autocapitalize:"characters",autocomplete:"off"},true), inp("nombre","Nombre",{required:true,autocomplete:"off"},true),
    inp("dni","DNI",{inputmode:"numeric",oninput:e=>{e.target.value=e.target.value.replace(/\D/g,"");}},true),
    el("label",{},"Fecha de nacimiento *",fechaIn), inp("domicilio","Domicilio",{placeholder:"Calle y número"},true),
    el("div",{class:"full sec-h"},"2 · Más datos (podés completarlos después)"),
    el("label",{},"Sexo",el("select",{id:"al-sexo"},[["","—"],["F","Femenino"],["M","Masculino"],["X","X / otro"]].map(([k,t])=>el("option",{value:k,selected:p.sexo===k},t)))),
    inp("barrio","Barrio donde vive"), inp("telefono","Teléfono",{inputmode:"tel"}), inp("tutor","Madre, padre o tutor"),
    selInstitucion("al-escuela","escuela",p.escuela||"","Escuela","escuelas",true).nodo, inp("curso","Curso / grado",{placeholder:"Ej.: Sala de 5 A, 6° grado B"}),
    el("div",{class:"full sec-h"},"3 · Vacunas"),
    vacBox,
    el("label",{},"Esquema",el("select",{id:"al-esquema"},[["","Que lo calcule la app"],["completo","Esquema completo"],["incompleto","Faltan vacunas"]].map(([k,t])=>el("option",{value:k,selected:(p.esquema||"")===k},t)))),
    inp("faltanTxt","¿Qué le falta?",{placeholder:"Opcional"}),
    el("label",{class:"full"},"¿Cómo se verificó?",el("select",{id:"al-verif"},VERIF.map(x=>el("option",{value:x,selected:(p.verif||"")===x},x||"— elegir —")))),
    el("div",{class:"full"},el("div",{class:"small muted",style:"margin-bottom:6px"},"Revisalo en el sistema mientras cargás:"),botonesSistemas()),
    el("div",{class:"full sec-h"},"4 · Autorización de madre, padre o tutor"),
    el("label",{},"Autorización",el("select",{id:"al-aut"},AUTORIZ.map(([k,t])=>el("option",{value:k,selected:(au.estado||"")===k},t)))),
    el("label",{},"Quién firmó",el("input",{id:"al-firmo",value:au.firmo||p.tutor||""})),
    el("div",{class:"full toolbar"},el("label",{class:"btn ghost sm"},"📷 Foto de la autorización",el("input",{type:"file",id:"al-cam",accept:"image/*",capture:"environment",hidden:true,onchange:async e=>{ const f=e.target.files[0]; e.target.value=""; if(!f) return; const a=await guardarAdjunto(f,p.escuela||"",p.curso||"","Autorización de "+(form.querySelector("#al-apellido").value||"alumno"),{clase:"autorizacion",pacienteId:p.id}); if(a){ const s=form.querySelector("#al-aut"); if(!s.value) s.value="si"; fotoInfo.textContent="✓ Foto guardada ("+((S.adjuntos||[]).filter(x=>x.pacienteId===p.id).length)+")"; } }})),
      el("span",{class:"small",id:"al-fotoinfo"},(S.adjuntos||[]).some(x=>x.pacienteId===p.id)?"✓ Tiene "+(S.adjuntos||[]).filter(x=>x.pacienteId===p.id).length+" foto(s)":"")),
    el("label",{class:"full"},"Observaciones",el("input",{id:"al-obs",value:p.obs||""})),
    el("div",{class:"full toolbar"},el("button",{class:"btn",type:"submit",onclick:()=>{otro=false;}},"Guardar alumno"),el("button",{class:"btn ghost",type:"submit",onclick:()=>{otro=true;}},"Guardar y cargar otro"),
      existe?el("button",{class:"btn ghost",type:"button",onclick:()=>abrirPaciente(p.id)},"Ver ficha completa"):null));
  const fotoInfo=form.querySelector("#al-fotoinfo"); let otro=false;
  pintarVac();
  form.addEventListener("submit",e=>{ e.preventDefault();
    const g=k=>form.querySelector("#al-"+k).value.trim();
    const nac=fechaDesde(fechaIn.value); if(!nac||nac>iso(hoy)){ toast("Revisá la fecha de nacimiento (dd/mm/aaaa)"); fechaIn.focus(); return; }
    let obj=existe; const dni=g("dni");
    if(!obj&&dni){ obj=S.pacientes.find(x=>x.dni===dni); if(obj){ (S.adjuntos||[]).forEach(a=>{ if(a.pacienteId===p.id) a.pacienteId=obj.id; }); toast("Ese DNI ya estaba cargado: se actualizó su ficha"); } }
    const nuevo=!obj; if(nuevo) obj=p;
    ["apellido","nombre","dni","domicilio","sexo","barrio","telefono","tutor","escuela","curso","esquema","faltanTxt","verif","obs"].forEach(k=>obj[k]=g(k));
    obj.apellido=obj.apellido.toUpperCase(); obj.nac=nac;
    obj.autorizacion=Object.assign({},obj.autorizacion||{},{estado:g("aut"),firmo:g("firmo")}); if(obj.autorizacion.estado&&!obj.autorizacion.fecha) obj.autorizacion.fecha=iso(hoy);
    const f=fap.value||iso(hoy); obj.historial=obj.historial||[]; obj.aplicadas=obj.aplicadas||{}; let n=0;
    (grid?grid.seleccion():[]).forEach(x=>{ if(obj.historial.some(h=>h.dosis===x.rule.id&&h.fecha===f)) return;
      obj.historial.push(registroDe(obj,x,f,{lugar:"Escuela",obs:obj.escuela?"Vacunación en "+obj.escuela:""})); recalcular(obj,x.rule.id); n++; });
    if(nuevo) Almacen.alta("pacientes",obj); save();
    toast("Alumno guardado"+(n?" con "+n+(n===1?" vacuna":" vacunas"):""));
    if(otro){ formAlumno(null,obj.escuela,obj.curso); setTimeout(()=>{ const x=$("#al-apellido"); if(x) x.focus(); },60); }
    else { cerrarOverlay(); ESC.vista="alumnos"; setTab("escuelas"); }
  });
  abrirOverlay(existe?"Alumno":"Nuevo alumno",existe?form:el("div",{style:"display:flex;flex-direction:column;gap:12px"},botonCarga({escuela:p.escuela,curso:p.curso},"📥 Cargar el alumno desde foto, captura, Excel, Word o PDF"),form));
}

/* ===================== DOCENTES ===================== */
const VAC_DOCENTE=["dt","hb_adol","hb2","hb3","tv1","tv2","gripe_estr"];
function vDocentes(v,lista){
  const porEsc={}; lista.forEach(p=>(porEsc[p.escuela||"Sin escuela"]=porEsc[p.escuela||"Sin escuela"]||[]).push(p));
  if(!lista.length) v.append(el("div",{class:"card"},el("p",{},"Ningún docente coincide con el filtro.")));
  Object.keys(porEsc).sort().forEach(e=>{ const ds=porEsc[e].sort((a,b)=>nombreCompleto(a).localeCompare(nombreCompleto(b)));
    const inc=ds.filter(p=>p.esquema==="incompleto"||(!p.esquema&&resumen(p).faltan>0)).length;
    v.append(el("div",{class:"card"},el("h3",{},e),el("div",{class:"chips"},el("span",{class:"chip"},ds.length+" docentes"),el("span",{class:"chip ok"},(ds.length-inc)+" completos"),el("span",{class:"chip bad"},inc+" incompletos")),
      el("div",{class:"list"},ds.map(p=>{ const hoyV=(p.historial||[]).filter(h=>h.lugar==="Escuela").map(h=>(regla(h.dosis)||{vac:h.dosis}).vac.split(" (")[0]+" "+fmt(h.fecha));
        const est=p.esquema==="completo"?["ok","Esquema completo"]:p.esquema==="incompleto"?["bad","Faltan"+(p.faltanTxt?": "+p.faltanTxt:"")]:resumen(p).faltan?["warn","Según la app le faltan "+resumen(p).faltan]:["ok","Al día según la app"];
        return el("button",{class:"row",onclick:()=>formDocente(p.id)},el("div",{class:"main"},el("div",{class:"name"},nombreCompleto(p)),
          el("div",{class:"small muted"},[docTxt(p),p.nac&&edadTexto(edadMeses(p.nac)),p.cargo,p.domicilio].filter(Boolean).join(" · ")),
          el("div",{class:"chips"},el("span",{class:"chip "+est[0]},est[1]),p.verif?el("span",{class:"chip ex"},p.verif):el("span",{class:"chip"},"Sin revisar carnet"),hoyV.slice(0,4).map(t=>el("span",{class:"chip"},"✓ "+t)))),
          el("span",{class:"badge "+(est[0]==="ok"?"ok":est[0])},est[0]==="ok"?"✓":"!")); })),
      el("div",{class:"toolbar"},el("button",{class:"btn sm",onclick:()=>formDocente(null,e==="Sin escuela"?"":e)},"+ Docente en esta escuela"),
        el("button",{class:"btn ghost sm",onclick:()=>exportarFilas(ds.map(p=>({Apellido:p.apellido,Nombre:p.nombre,DNI:p.dni,"Fecha nac.":fmt(p.nac),Domicilio:p.domicilio,Barrio:p.barrio||"","Teléfono":p.telefono,Escuela:p.escuela,Cargo:p.cargo||"",Esquema:p.esquema==="completo"?"Completo":p.esquema==="incompleto"?"Incompleto":"",Faltan:p.faltanTxt||"","Vacunas aplicadas en la escuela":(p.historial||[]).filter(h=>h.lugar==="Escuela").map(h=>{const r=regla(h.dosis)||{vac:h.dosis,dosis:""}; return r.vac+" "+r.dosis+" ("+fmt(h.fecha)+")";}).join(", "),"Verificación":p.verif||""})),("Escuelas_docentes_"+e).replace(/[^\wáéíóúñÁÉÍÓÚÑ ]+/g,"").replace(/\s+/g,"_"))},"Descargar lista"))));
  });
}
function formDocente(id,escuela){
  const p=id? S.pacientes.find(x=>x.id===id) : {id:uid(),apellido:"",nombre:"",dni:"",nac:"",sexo:"",domicilio:"",barrio:"",telefono:"",escuela:escuela||ESC.escuela||"",curso:"",cargo:"",embarazada:false,aplicadas:{},historial:[],docente:true,grupos:[],riesgos:[]};
  const inp=(k,t,attrs={},req)=>el("label",{},t+(req?" *":""),el("input",Object.assign({id:"d-"+k,value:p[k]||"",required:!!req},attrs)));
  const fechaIn=el("input",{id:"d-nac",inputmode:"numeric",placeholder:"dd/mm/aaaa",required:true,value:p.nac?fmt(p.nac):"",oninput:e=>fechaTexto(e.target)});
  const dfap=el("input",{type:"date",id:"d-fap",value:iso(hoy),max:iso(hoy)});
  const dgrid=gridVacunas(p.nac?p:Object.assign({},p,{nac:""}),{fecha:()=>dfap.value}); const vacs=dgrid.node;
  const form=el("form",{class:"form card"},
    inp("apellido","Apellido",{autocapitalize:"characters",autocomplete:"off"},true), inp("nombre","Nombre",{autocomplete:"off"},true),
    inp("dni","DNI",{inputmode:"numeric",oninput:e=>{e.target.value=e.target.value.replace(/\D/g,"");}},true),
    el("label",{},"Fecha de nacimiento *",fechaIn), inp("domicilio","Domicilio",{},true), selInstitucion("d-escuela","escuela",p.escuela||"","Escuela","escuelas",true).nodo,
    el("details",{class:"full",open:!!id},el("summary",{},"Más datos (opcional)"),el("div",{class:"form",style:"margin-top:10px"},
      inp("barrio","Barrio"), inp("telefono","Teléfono",{inputmode:"tel"}), inp("cargo","Cargo",{placeholder:"Ej.: maestra de 1° grado, portero"}),
      el("label",{},"Sexo",el("select",{id:"d-sexo"},[["","—"],["F","Femenino"],["M","Masculino"],["X","X / otro"]].map(([k,t])=>el("option",{value:k,selected:p.sexo===k},t)))))),
    el("div",{class:"full"},el("b",{},"Vacunas que se aplicó hoy"),el("div",{class:"small muted"},"Elegí de las listas las dosis que le pusiste, con su lote y condición. Se registran en su ficha y descuentan del stock.")),
    el("div",{class:"full"},vacs),
    el("label",{},"Fecha de aplicación",dfap),
    el("label",{},"Esquema",el("select",{id:"d-esquema"},[["","Que lo calcule la app"],["completo","Esquema completo"],["incompleto","Faltan vacunas"]].map(([k,t])=>el("option",{value:k,selected:(p.esquema||"")===k},t)))),
    el("label",{},"¿Qué le falta?",el("input",{id:"d-faltan",value:p.faltanTxt||"",placeholder:"Ej.: 3ª hepatitis B"})),
    el("label",{class:"full"},"¿Cómo se verificó?",el("select",{id:"d-verif"},VERIF.map(x=>el("option",{value:x,selected:(p.verif||"")===x},x||"— elegir —")))),
    el("div",{class:"full"},el("div",{class:"small muted",style:"margin-bottom:6px"},"Revisar en el sistema:"),botonesSistemas()),
    el("div",{class:"full toolbar"},el("button",{class:"btn",type:"submit"},"Guardar docente"),id?el("button",{class:"btn ghost",type:"button",onclick:()=>abrirPaciente(p.id)},"Ver ficha completa"):null));
  form.addEventListener("submit",e=>{ e.preventDefault();
    const nac=fechaDesde(fechaIn.value); if(!nac||nac>iso(hoy)){ toast("Revisá la fecha de nacimiento (dd/mm/aaaa)"); return; }
    const g=k=>form.querySelector("#d-"+k).value.trim();
    const dni=g("dni"); let yaEstaba=false; if(!id&&dni){ const ex=S.pacientes.find(x=>x.dni===dni); if(ex){ p.id=ex.id; yaEstaba=true; } }
    let obj=S.pacientes.find(x=>x.id===p.id); const nuevo=!obj; if(nuevo){ obj=p; }
    ["apellido","nombre","dni","domicilio","barrio","telefono","escuela","cargo","sexo"].forEach(k=>obj[k]=g(k)); obj.apellido=obj.apellido.toUpperCase(); obj.nac=nac; obj.docente=true;
    obj.esquema=g("esquema"); obj.faltanTxt=g("faltan"); obj.verif=g("verif");
    const fap=g("fap")||iso(hoy); obj.historial=obj.historial||[]; obj.aplicadas=obj.aplicadas||{};
    let n=0; dgrid.seleccion().forEach(x=>{ if(!obj.historial.some(h=>h.dosis===x.rule.id&&h.fecha===fap)){ obj.historial.push(registroDe(obj,x,fap,{lugar:"Escuela",obs:obj.escuela?"Vacunación en "+obj.escuela:""})); recalcular(obj,x.rule.id); n++; } });
    if(nuevo) Almacen.alta("pacientes",obj); save(); cerrarOverlay(); ESC.vista="docentes"; setTab("escuelas"); toast((yaEstaba?"Ese DNI ya estaba: se actualizó su ficha":"Docente guardado")+(n?" con "+n+(n===1?" vacuna":" vacunas"):""));
  });
  abrirOverlay(id?"Docente":"Nuevo docente",form);
}

/* ===================== CARGA DE LISTAS DE ALUMNOS ===================== */
function parsearLinea(l){
  let t=l.replace(/^\s*\d{1,3}[\).\-]\s+/,"").trim(); if(!t) return null; // quita "1) " o "1. "
  let nac="", dni="";
  const fm=/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/.exec(t); if(fm){ nac=fechaDesde(fm[0]); t=t.replace(fm[0]," "); }
  const dm=/\b(\d{1,2}\.?\d{3}\.?\d{3})\b/.exec(t); if(dm){ dni=dm[1].replace(/\D/g,""); t=t.replace(dm[0]," "); }
  t=t.replace(/\s+/g," ").replace(/^[,;\-\s]+|[,;\-\s]+$/g,"").trim(); if(!t) return null;
  let ap="", no="";
  if(t.includes(",")){ [ap,no]=t.split(",").map(x=>x.trim()); }
  else { const w=t.split(" "); const mayus=w.filter(x=>x.length>1&&x===x.toUpperCase()&&/[A-ZÁÉÍÓÚÑ]/.test(x));
    if(mayus.length&&mayus.length<w.length){ ap=mayus.join(" "); no=w.filter(x=>!mayus.includes(x)).join(" "); } else { ap=w.shift(); no=w.join(" "); } }
  const cap=x=>x.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());
  return {apellido:ap.toUpperCase(),nombre:cap(no),dni,nac};
}
async function textoListaArchivo(file,prog){ const nom=file.name||"", ext=(nom.split(".").pop()||"").toLowerCase();
  if(/^image\//.test(file.type)||/^(jpe?g|png|webp|heic)$/.test(ext)){ const cv=await imagenACanvas(file); prog("Leyendo el texto de la imagen (puede tardar)…"); return await ocrDe(cv); }
  if(ext==="pdf"){ const r=await textoDePDF(file,prog); return r.texto; } if(ext==="docx") return await textoDeDocx(file); if(ext==="txt") return await file.text();
  if(/^(xlsx|xls|csv)$/.test(ext)){ await cargarXLSX(); const u8=new Uint8Array(await file.arrayBuffer()); let wb; if(ext==="csv"){ let tx; try{ tx=new TextDecoder("utf-8",{fatal:true}).decode(u8); }catch(_){ tx=new TextDecoder("windows-1252").decode(u8); } wb=XLSX.read(tx,{type:"string",cellDates:true}); } else wb=XLSX.read(u8,{type:"array",cellDates:true}); const out=[];
    for(const sn of wb.SheetNames){ arreglarRango(wb.Sheets[sn]); const A=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:"",raw:true}); let hi=-1; for(let i=0;i<Math.min(A.length,15);i++){ const r=A[i].map(x=>norm(String(x))); const n=Object.values(CLAVES_XLS).filter(al=>r.some(x=>al.includes(x))).length; if(n>=2){ hi=i; break; } }
      if(hi>=0){ const cab=A[hi].map(x=>String(x).trim()); const filas=A.slice(hi+1).filter(r=>r.some(c=>c!=="")).map(r=>{ const o={}; cab.forEach((c,j)=>{ if(c) o[c]=r[j]; }); return o; }); personasDeFilas(filas,cab).forEach(q=>{ const c=q.campos; out.push([c.apellido+(c.nombre?", "+c.nombre:""),c.dni,c.nac?fmt(c.nac):""].filter(Boolean).join(" ")); }); }
      else A.forEach(r=>{ const t=r.filter(c=>c!=="").map(c=>c instanceof Date?fmt(iso(c)):String(c)).join(" "); if(t.trim()) out.push(t); }); }
    return out.join("\n"); }
  throw new Error("no sé leer archivos «."+ext+"»"); }
function cargarLista(escuela,curso,op){ op=op||{};
  const escs=[...new Set(S.pacientes.map(x=>x.escuela).filter(Boolean))];
  const c=el("div",{style:"display:flex;flex-direction:column;gap:14px"});
  const estL=el("div",{class:"small muted"}); const alElegirL=async e=>{ const fs=[...e.target.files]; e.target.value=""; if(!fs.length) return; const partes=[]; for(let i=0;i<fs.length;i++){ try{ estL.textContent="Archivo "+(i+1)+" de "+fs.length+": leyendo…"; partes.push(await textoListaArchivo(fs[i],t=>{ estL.textContent=t; })); }catch(err){ toast("No pude leer "+fs[i].name+": "+err.message); } }
    const ta=c.querySelector("#cl-txt"), nuevo=partes.join("\n").split(/\r?\n/).map(x=>x.trim()).filter(Boolean).join("\n"); if(!nuevo){ estL.textContent="No encontré texto para cargar. Probá con una foto más derecha y con buena luz."; return; } ta.value=(ta.value.trim()?ta.value.trim()+"\n":"")+nuevo; estL.textContent="Listo: revisá lo leído abajo (corregí lo que haga falta) y tocá «Revisar lista»."; ta.scrollIntoView({behavior:"smooth"}); };
  const inpL=el("input",{type:"file",hidden:true,multiple:true,onchange:alElegirL});
  const form=el("div",{class:"form card"},
    el("label",{},"Escuela",el("input",{id:"cl-esc",list:"cl-escs",value:escuela||"",placeholder:"Ej.: Escuela N° 4.123"})),
    el("datalist",{id:"cl-escs"},escs.map(e=>el("option",{value:e}))),
    el("label",{},"Curso / grado",el("input",{id:"cl-curso",value:curso||"",placeholder:"Ej.: 1° grado A"})),
    el("div",{class:"full card",style:"gap:8px"},el("b",{},"📥 Subir la lista ya hecha"),el("div",{class:"small muted"},"Foto de la planilla, captura, Excel, Word o PDF. Se lee en este celular y queda abajo para que la revises antes de guardar. Los alumnos se cargan con la escuela y el curso de arriba."),
      el("button",{class:"btn",type:"button",onclick:()=>inpL.click()},"📎 Elegir archivos (foto, Excel, Word, PDF)"),estL,inpL),
    el("label",{class:"full"},"Alumnos: uno por renglón",el("textarea",{id:"cl-txt",rows:9,placeholder:"PÉREZ Juan 45123456 15/03/2019\nGÓMEZ, Ana Belén 46222333\nRÍOS Mateo",style:"font-family:inherit"})),
    el("p",{class:"full small muted"},"Escribí o pegá la lista. En cada renglón: apellido y nombre, y si lo tenés, DNI y fecha de nacimiento. Podés copiar la lista desde WhatsApp, un Word o un Excel. En el paso siguiente podés completar domicilio, barrio y teléfono."),
    el("div",{class:"full toolbar"},el("button",{class:"btn",type:"button",onclick:revisar},"Revisar lista")));
  const rev=el("div"); c.append(form,rev);
  function revisar(){
    const esc=c.querySelector("#cl-esc").value.trim(), cur=c.querySelector("#cl-curso").value.trim();
    if(!esc||!cur){ toast("Completá escuela y curso"); return; }
    const filas=c.querySelector("#cl-txt").value.split(/\r?\n/).map(parsearLinea).filter(Boolean);
    if(!filas.length){ toast("Escribí al menos un alumno"); return; }
    const tb=el("table",{},el("tr",{},["Apellido","Nombre","DNI","Nacimiento","Domicilio","Barrio","Teléfono",""].map(h=>el("th",{},h))));
    filas.forEach((f,i)=>{ const ex=S.pacientes.find(p=>(f.dni&&p.dni===f.dni)||(norm(p.apellido)===norm(f.apellido)&&norm(p.nombre)===norm(f.nombre)));
      f.ex=ex; const inp=(k,w,attrs={})=>el("input",Object.assign({value:k==="nac"?(f.nac?fmt(f.nac):""):f[k],style:"min-height:40px;padding:6px 8px;width:"+w,oninput:e=>{ if(k==="nac"){ fechaTexto(e.target); f.nac=fechaDesde(e.target.value)||""; } else f[k]=e.target.value.trim(); }},attrs));
      tb.append(el("tr",{},el("td",{},inp("apellido","9em")),el("td",{},inp("nombre","9em")),el("td",{},inp("dni","7em",{inputmode:"numeric"})),el("td",{},inp("nac","7em",{inputmode:"numeric",placeholder:"dd/mm/aaaa"})),el("td",{},inp("domicilio","9em")),el("td",{},inp("barrio","7em")),el("td",{},inp("telefono","7em",{inputmode:"tel"})),
        el("td",{},ex?el("span",{class:"chip ex"},"Ya cargado"):el("span",{class:"chip ok"},"Nuevo")))); });
    const sinF=filas.filter(f=>!f.nac&&!(f.ex&&f.ex.nac)).length;
    rev.replaceChildren(el("div",{class:"card"},el("h3",{},filas.length+" alumnos para "+cur),el("p",{class:"small muted"},"Corregí lo que haga falta antes de guardar."),el("div",{class:"tbl-wrap"},tb),
      sinF?el("p",{class:"small",style:"color:var(--warn);font-weight:700"},sinF+" sin fecha de nacimiento: se guardan igual, pero hasta que la cargues no se calcula qué vacunas les faltan."):null,
      el("div",{class:"toolbar"},el("button",{class:"btn",type:"button",onclick:()=>{ let n=0,a=0;
        filas.forEach(f=>{ if(!f.apellido) return; if(f.ex){ f.ex.escuela=esc; f.ex.curso=cur; if(f.dni&&!f.ex.dni) f.ex.dni=f.dni; if(f.nac&&!f.ex.nac) f.ex.nac=f.nac; ["domicilio","barrio","telefono"].forEach(k=>{ if(f[k]&&!f.ex[k]) f.ex[k]=f[k]; }); a++; }
          else { S.pacientes.push({id:uid(),apellido:f.apellido,nombre:f.nombre,dni:f.dni,nac:f.nac,sexo:"",domicilio:f.domicilio||"",barrio:f.barrio||"",telefono:f.telefono||"",escuela:esc,curso:cur,embarazada:false,aplicadas:{},historial:[]}); n++; } });
        save(); cerrarOverlay(); setTab("escuelas"); toast(n+" alumnos nuevos, "+a+" ya estaban (actualizados)"); }},"Guardar "+filas.length+" alumnos"))));
    rev.scrollIntoView({behavior:"smooth"});
  }
  abrirOverlay("Cargar lista del curso",c); 
}
/* ===================== EXCEL / COPIAS ===================== */
let downloads=null;
(async()=>{ try{ downloads = window.claude?.use ? await window.claude.use("downloads") : null; }catch(e){ downloads=null; } })();

function tipoDe(nombre,tipo){ return tipo||(/\.csv$/i.test(nombre)?"text/csv":/\.json$/i.test(nombre)?"application/json":/\.xlsx$/i.test(nombre)?"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":/\.pdf$/i.test(nombre)?"application/pdf":/\.jpe?g$/i.test(nombre)?"image/jpeg":/\.png$/i.test(nombre)?"image/png":"text/plain"); }
function puedeCompartir(nombre,data,tipo){ try{ if(!navigator.canShare||!navigator.share) return null; const f=new File([data instanceof Blob?data:new Blob([data],{type:tipoDe(nombre,tipo)})],nombre,{type:tipoDe(nombre,tipo)}); return navigator.canShare({files:[f]})?f:null; }catch(e){ return null; } }
async function compartirArchivo(f){ try{ await navigator.share({files:[f],title:f.name}); toast("Elegí Drive para guardarlo en la nube"); return true; }catch(e){ if(e&&e.name==="AbortError"){ toast("No se compartió"); return false; } toast("No se pudo abrir Drive. Se descarga al celular."); return null; } }
// Pregunta dónde guardar: Drive (compartir), el celular (descarga) o las dos cosas.
function guardarArchivo(nombre, data, tipo){
  const f=puedeCompartir(nombre,data,tipo); if(!f) return descargarArchivo(nombre,data,tipo);
  return new Promise(res=>{
    const fondo=el("div",{class:"hoja-fondo"}); const cerrar=()=>{ fondo.remove(); res(); };
    const accion=(fn)=>async()=>{ fondo.remove(); await fn(); res(); };
    fondo.append(el("div",{class:"hoja",role:"dialog","aria-label":"Guardar archivo"},
      el("b",{},"¿Dónde lo guardo?"),el("div",{class:"small muted",style:"word-break:break-all"},nombre),
      el("button",{class:"btn big",onclick:accion(async()=>{ if(await compartirArchivo(f)===null) await descargarArchivo(nombre,data,tipo); })},"☁ Guardar en Drive"),
      el("button",{class:"btn ghost",onclick:accion(()=>descargarArchivo(nombre,data,tipo))},"⬇ Descargar al celular"),
      el("button",{class:"btn ghost",onclick:accion(async()=>{ await descargarArchivo(nombre,data,tipo); await compartirArchivo(f); })},"Las dos cosas"),
      el("button",{class:"btn ghost sm",onclick:cerrar},"Cancelar")));
    fondo.addEventListener("click",e=>{ if(e.target===fondo) cerrar(); });
    document.body.append(fondo);
  });
}
async function descargarArchivo(nombre, data, tipo){
  if(downloads){ try{ await downloads.save({filename:nombre, data}); toast("Archivo listo: "+nombre); return; }catch(e){ if(e&&e.code==="dismissed"||e&&e.code==="declined"){toast("Descarga cancelada");return;} } }
  // Descarga normal del navegador (app instalada, Chrome, Samsung Internet)
  try{ const blob=data instanceof Blob?data:new Blob([data],{type:tipo||(/\.csv$/i.test(nombre)?"text/csv;charset=utf-8":/\.json$/i.test(nombre)?"application/json":"text/plain;charset=utf-8")});
    if(document.querySelector('link[rel="manifest"]')){ const u=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=u; a.download=nombre; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),4000); toast("Descargando "+nombre); return; } }catch(e){}
  // Alternativa: mostrar el contenido para copiar
  const txt = typeof data==="string"? data : null;
  const box=el("div",{class:"card"},el("p",{},"Este navegador no permite descargar el archivo. Copiá el texto y pegalo en un archivo nuevo."),
    txt? el("textarea",{id:"copia-txt",rows:12,readonly:true},txt) : el("p",{class:"muted"},"No disponible."),
    txt? el("button",{class:"btn",onclick:async()=>{ try{ await navigator.clipboard.writeText(txt); toast("Copiado"); }catch(e){ $("#copia-txt").select(); toast("Seleccioná y copiá"); } }},"Copiar") : null);
  abrirOverlay(nombre, box);
}
async function hojaXLSX(filas, nombreHoja){ try{ await cargarXLSX(); }catch(e){}
  if(!window.XLSX) return null;
  const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(filas), nombreHoja.slice(0,30));
  const out=XLSX.write(wb,{bookType:"xlsx",type:"array"});
  return new Blob([out],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}
function aCSVcoma(filas){ if(!filas.length) return ""; const h=Object.keys(filas[0]); const q=v=>'"'+String(v??"").replace(/"/g,'""')+'"'; return [h.map(q).join(","),...filas.map(f=>h.map(k=>q(f[k])).join(","))].join("\n"); }
function aCSV(filas){ if(!filas.length) return ""; const h=Object.keys(filas[0]); const q=v=>'"'+String(v??"").replace(/"/g,'""')+'"'; return [h.map(q).join(";"),...filas.map(f=>h.map(k=>q(f[k])).join(";"))].join("\n"); }
function filaExport(p){ const r=resumen(p); return {Apellido:p.apellido,Nombre:p.nombre,DNI:p.dni,"ID sin DNI":p.idInt||"","Fecha nac.":fmt(p.nac),Edad:edadTexto(edadMeses(p.nac)),Domicilio:p.domicilio,Barrio:p.barrio||"","Teléfono":p.telefono,Tutor:p.tutor||"",Escuela:p.escuela,Curso:p.curso,"Verificación":p.verif||"",Atrasadas:r.atrasada.map(corto).join(", "),"Le tocan ahora":r.pendiente.map(corto).join(", ")}; }
async function exportarFilas(filas,base){ const b=await hojaXLSX(filas,base); if(b) return guardarArchivo(base+".xlsx",b); return guardarArchivo(base+".csv",aCSV(filas)); }
function exportarPendientes(lista){ exportarFilas(lista.map(x=>filaExport(x.p)),"Excel_faltantes_"+iso(hoy)); }
function exportarEscuela(e,cursos){ const filas=[]; Object.keys(cursos).sort().forEach(c=>cursos[c].forEach(p=>filas.push(Object.assign({Curso:c},filaExport(p),{Estado:resumen(p).faltan?"Faltan vacunas":"Al día"})))); exportarFilas(filas,("Escuelas_"+e).replace(/[^\wáéíóúñÁÉÍÓÚÑ ]+/g,"").replace(/\s+/g,"_")); }

const ALIAS={
  apellido:["apellido","apellidos","ape"],
  nombre:["nombre","nombres"],
  padron:["padron","padrones","condicion","condiciones","padron de riesgo","condicion cronica","condiciones cronicas","patologia","patologias","diagnostico","etiqueta","etiquetas"],
  nombrecompleto:["apellido y nombre","apellidoynombre","nombre y apellido","nombre completo","paciente"],
  dni:["dni","documento","nro documento","nro_doc","numero documento","n documento","doc"],
  nac:["fecha nacimiento","fecha de nacimiento","fec nac","fecha_nac","fechanac","nacimiento","f nac","fnac"],
  sexo:["sexo","genero","género"],
  domicilio:["domicilio","direccion","dirección","calle"],
  barrio:["barrio","b°","localidad barrio"],
  telefono:["telefono","teléfono","tel","celular"],
  escuela:["escuela","establecimiento educativo","colegio","institucion","institución"],
  curso:["curso","grado","año","division","división","sala"],
  centro:["centro","centro de salud","cs","establecimiento de salud"],
  vacuna:["vacuna","vacunas","biologico","biológico","nombre vacuna","inmunobiologico"],
  dosis:["dosis","nro dosis","numero dosis","orden dosis","dosis aplicada"],
  fechaap:["fecha aplicacion","fecha de aplicacion","fecha vacunacion","fecha de vacunacion","fecha aplicación","fecha"],
  lote:["lote","nro lote","numero lote"],
  establecimiento:["establecimiento","efector","centro de salud","establecimiento aplicacion"],
};
const VAC_CLAVES=[["bcg","BCG"],["hepatitis b|hbv|hepatitis_b|hep b","Hepatitis B"],["hepatitis a|hav|hep a","Hepatitis A"],["neumo","Neumococo"],["quintuple|pentavalente|cuadruple","Quíntuple"],["ipv|salk|polio","IPV"],["rota","Rotavirus"],["mening","Meningococo"],["gripe|antigripal|influenza","Antigripal"],["triple viral|srp|sarampion","Triple viral"],["varicela","Varicela"],["fiebre amarilla|fa ","Fiebre amarilla"],["dtpa|acelular","Triple bacteriana acelular"],["triple bacteriana celular|dtp","Triple bacteriana celular"],["vph|hpv|papiloma","VPH"],["doble adult|dt ","Doble adultos"],["dengue","Dengue"],["vsr|sincicial","VSR"]];
function reglaDesde(p,vacTxt,dosisTxt){
  const v=" "+norm(vacTxt)+" "; const par=VAC_CLAVES.find(([k])=>k.split("|").some(x=>v.includes(x))); if(!par) return null;
  let cands=CAL.filter(r=>r.vac.startsWith(par[1])); if(!cands.length) return null;
  const d=norm(dosisTxt||"");
  const num=(/(\d)/.exec(d)||[])[1] || (/primera/.test(d)?"1":/segunda/.test(d)?"2":/tercera/.test(d)?"3":"");
  const pref = /ref/.test(d)?"refuerzo": /unica/.test(d)?"unica": num?num:"";
  const okEdad=cands.filter(r=>estadoDosis(p,r).e!=="nocorresponde");
  if(okEdad.length) cands=okEdad;
  if(pref){ const m=cands.find(r=>norm(r.dosis).startsWith(pref)); if(m) return m; }
  return cands.find(r=>!(p.aplicadas||{})[r.id]) || cands[0];
}
const norm=s=>String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[_.\-°º]+/g," ").replace(/\s+/g," ").trim();
function mapear(headers){ const map={}; headers.forEach(h=>{ const n=norm(h); for(const[k,al] of Object.entries(ALIAS)){ if(!map[k] && al.some(a=>norm(a)===n)) map[k]=h; } }); return map; }

let IMPORT=null, IMPORT_FORZAR=null;
const PDFJS_URL="lib/pdf.min.mjs", PDFJS_WORKER="lib/pdf.worker.min.mjs";
let _pdfjsP=null;
function cargarPDFJS(){ if(window.pdfjsLib) return Promise.resolve(); if(_pdfjsP) return _pdfjsP; _pdfjsP=import("./"+PDFJS_URL).then(m=>{ const L=m.default&&m.default.getDocument?m.default:m; window.pdfjsLib=L; L.GlobalWorkerOptions.workerSrc=new URL(PDFJS_WORKER,location.href).href; }).catch(e=>{ _pdfjsP=null; throw new Error("No pude abrir el lector de PDF"); }); return _pdfjsP; }
// Lee un PDF con texto (no escaneado): arma filas agrupando por renglón y asignando cada texto a la columna del título más cercana.
async function filasDePDF(file){
  await cargarPDFJS();
  const pdf=await pdfjsLib.getDocument({isEvalSupported:false,data:new Uint8Array(await file.arrayBuffer())}).promise; const renglones=[];
  for(let n=1;n<=pdf.numPages;n++){ const pg=await pdf.getPage(n); const tc=await pg.getTextContent(); const items=tc.items.filter(i=>i.str.trim()).map(i=>({t:i.str.trim(),x:i.transform[4],y:Math.round(i.transform[5]/3)*3}));
    const por={}; items.forEach(i=>{ (por[i.y]=por[i.y]||[]).push(i); }); Object.keys(por).map(Number).sort((a,b)=>b-a).forEach(y=>renglones.push(por[y].sort((a,b)=>a.x-b.x))); }
  if(!renglones.length) return {filas:[],sinTexto:true};
  // título = primer renglón donde se reconocen 2 o más columnas
  let hi=-1; for(let i=0;i<renglones.length&&i<40;i++){ if(Object.keys(mapear(renglones[i].map(c=>c.t))).length>=2){ hi=i; break; } }
  if(hi<0) return {filas:[],sinTitulos:true};
  const cols=renglones[hi].map(c=>({t:c.t,x:c.x})); const filas=[];
  renglones.slice(hi+1).forEach(r=>{ if(Object.keys(mapear(r.map(c=>c.t))).length>=2) return; const o={}; cols.forEach(c=>o[c.t]="");
    r.forEach(c=>{ let best=cols[0],d=1e9; cols.forEach(k=>{ const dd=Math.abs(k.x-c.x); if(dd<d){ d=dd; best=k; } }); o[best.t]=(o[best.t]?o[best.t]+" ":"")+c.t; });
    if(Object.values(o).filter(Boolean).length>=2) filas.push(o); });
  return {filas};
}
function filasConTitulos(ws){ try{ arreglarRango(ws); }catch(e){}
  const A=XLSX.utils.sheet_to_json(ws,{header:1,defval:"",raw:true}); let hi=-1;
  for(let i=0;i<Math.min(A.length,40);i++){ if(Object.keys(mapear(A[i].map(c=>String(c==null?"":c).trim()).filter(Boolean))).length>=2){ hi=i; break; } }
  if(hi<=0) return XLSX.utils.sheet_to_json(ws,{defval:"",raw:true});
  const vistos={}; const H=A[hi].map((c,j)=>{ let t=String(c==null?"":c).trim()||("col"+(j+1)); if(vistos[t]){ vistos[t]++; t=t+" ("+vistos[t]+")"; } else vistos[t]=1; return t; });
  return A.slice(hi+1).filter(f=>f.some(c=>String(c==null?"":c).trim())).map(f=>{ const o={}; H.forEach((h,j)=>{ o[h]=f[j]==null?"":f[j]; }); return o; }); }
function abrirImportarPacientes(){ if(!soloAdmin("importar pacientes")) return; const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  c.append(el("p",{class:"muted"},"Cargá varios pacientes de una vez desde un Excel o CSV (también PDF con texto) o pegando texto. Antes de guardar ves una lista para revisar: no se guarda nada solo, y si un DNI ya existe solo se completan los campos vacíos."),
    el("p",{class:"small muted"},"Columnas: "+PLANILLA_COLS.join(", ")+"."),
    el("button",{class:"btn ghost",type:"button",onclick:()=>exportarFilas([{Apellido:"EJEMPLO (borrar esta fila)",Nombre:"Juan",DNI:"00000000","Fecha de nacimiento":"15/03/2019",Sexo:"M",Domicilio:"Calle Ejemplo 123",Barrio:"Barrio Ejemplo",Teléfono:"",Escuela:"",Curso:""}],"modelo_planilla_pacientes")},"⬇ 1) Bajar la planilla modelo"),
    el("label",{class:"btn"},"⬆ 2) Elegir mi planilla (Excel, CSV o PDF)",el("input",{type:"file",accept:".xlsx,.xls,.csv,.txt,.pdf,application/pdf",hidden:true,onchange:e=>{ const f=e.target.files[0]; e.target.value=""; if(!f) return; IMPORT_FORZAR=null; cerrarOverlay(); leerArchivo(f); }})),
    el("button",{class:"btn ghost",type:"button",onclick:()=>{ cerrarOverlay(); pegarPacientes(); }},"📋 O pegar texto"),
    el("div",{class:"sec-h",style:"margin-top:6px"},"¿Tenés una copia de otro celular?"),
    el("p",{class:"small muted"},"Es el archivo que se baja con «Copia sin cifrar (planilla)» (.json) o «Copia cifrada» (.vtc). Antes de unir ves un resumen y podés destildar lo que no quieras."),
    el("label",{class:"btn"},"🔀 Unir copia de otro celular",el("input",{type:"file",accept:".json,.vtc,application/json,*/*",hidden:true,onchange:async e=>{ const f=e.target.files[0]; e.target.value=""; if(!f) return; try{ const d=await leerCopiaArchivo(f); if(!Array.isArray(d.pacientes)) throw 0; cerrarOverlay(); abrirUnirCopia(d,f.name); }catch(_){ toast("Ese archivo no es una copia válida (o la contraseña no era)"); } }})));
  abrirOverlay("Importar o unir pacientes",c); }
const PLANILLA_COLS=["Apellido","Nombre","DNI","Fecha de nacimiento","Sexo","Domicilio","Barrio","Teléfono","Escuela","Curso"];
function partirLinea(l,sep){ const out=[]; let cur="", q=false; for(let i=0;i<l.length;i++){ const ch=l[i];
    if(q){ if(ch==='"'){ if(l[i+1]==='"'){ cur+='"'; i++; } else q=false; } else cur+=ch; }
    else if(ch==='"'&&!cur.trim()) q=true; else if(ch===sep){ out.push(cur.trim()); cur=""; } else cur+=ch; }
  out.push(cur.trim()); return out; }
function detectarSeparador(lineas){ const m=lineas.slice(0,15); const cuenta=ch=>m.reduce((a,l)=>a+(l.split(ch).length-1),0);
  // barra vertical y tabulación mandan; después punto y coma; la coma es el último recurso (también aparece dentro de direcciones)
  for(const ch of ["|","\t",";"]){ if(cuenta(ch)>=m.length) return ch; }
  return cuenta(",")>0?",":"|"; }
function pegarPacientes(){ const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  const ta=el("textarea",{rows:10,placeholder:PLANILLA_COLS.join(" | ")+"\nEJEMPLO PEREZ | Ana | 00000000 | 15/03/2019 | F | Calle Ejemplo 1 | Barrio | | Escuela Ejemplo | 1° A",style:"width:100%;font-size:.85rem"});
  c.append(el("p",{class:"muted"},"Pegá una fila por paciente, con las mismas columnas que la planilla modelo, separadas por barra vertical ( | ), tabulación, punto y coma o coma (la app detecta cuál usaste). Si pegás la fila de títulos, la app la reconoce; si no, usa este orden: "+PLANILLA_COLS.join(", ")+". Después ves la lista de revisión antes de guardar."),ta,
    el("div",{class:"toolbar"},el("button",{class:"btn",type:"button",onclick:()=>{ const L=String(ta.value||"").split(/\r?\n/).map(l=>l.trim()).filter(Boolean); const sep=detectarSeparador(L); const A=L.map(l=>partirLinea(l,sep)); if(!A.length){ toast("Pegá al menos una fila"); return; }
      const conT=Object.keys(mapear(A[0])).length>=2; const H=conT?A[0].map((h,j)=>h||("col"+(j+1))):PLANILLA_COLS.slice(0,Math.max(...A.map(f=>f.length))); const filas=(conT?A.slice(1):A).map(f=>{ const o={}; H.forEach((h,j)=>{ o[h]=f[j]||""; }); return o; });
      if(!filas.length){ toast("No encontré filas con datos"); return; } IMPORT_FORZAR=null; IMPORT={filas,headers:H,map:mapear(H),nombre:"texto pegado"}; vistaImport(); }},"Revisar"),el("button",{class:"btn ghost",type:"button",onclick:cerrarOverlay},"Cancelar")));
  abrirOverlay("Pegar pacientes",c); }
function leerArchivo(file){
  if(/\.(kml|kmz)$/i.test(file.name)){ leerMapa(file); return; }
  if(/\.pdf$/i.test(file.name)||file.type==="application/pdf"){
    toast("Leyendo el PDF…");
    filasDePDF(file).then(r=>{ if(r.sinTexto){ toast("Este PDF es una foto o está escaneado: no tiene texto para leer. Subilo como foto en Escuelas y yo lo transcribo."); return; }
      if(r.sinTitulos||!r.filas.length){ toast("No encontré una tabla con títulos (Apellido, Nombre, DNI…) en el PDF. Probá con Excel."); return; }
      IMPORT={filas:r.filas,headers:Object.keys(r.filas[0]),map:mapear(Object.keys(r.filas[0])),nombre:file.name}; vistaImport(); })
      .catch(e=>{ toast("Para leer PDF hace falta internet la primera vez."); });
    return; }
  const rd=new FileReader();
  const esCSV=/\.(csv|txt)$/i.test(file.name);
  rd.onload=async()=>{
    try{
      let filas; try{ await cargarXLSX(); }catch(e){}
      if(window.XLSX){
        let wb;
        if(esCSV) wb=XLSX.read(rd.result,{type:"string",raw:true}); // raw: las fechas dd/mm/aaaa quedan como texto (si no, se leen al revés, mes/día)
        else { const u8=new Uint8Array(rd.result); let k=0; while(k<u8.length&&k<64&&u8[k]<=32) k++;
          if(u8[k]===60){ let txt; try{ txt=new TextDecoder("utf-8",{fatal:true}).decode(u8); }catch(_){ txt=new TextDecoder("windows-1252").decode(u8); } wb=XLSX.read(txt,{type:"string",raw:true}); }
          else wb=XLSX.read(u8,{type:"array",cellDates:true}); }
        if(wb.SheetNames.includes("Pacientes")&&wb.SheetNames.includes("Vacunas")){ const hj={}; ["Pacientes","Vacunas","Visitas"].forEach(k=>{ if(wb.Sheets[k]) hj[k]=XLSX.utils.sheet_to_json(wb.Sheets[k],{defval:"",raw:true}); }); IMPORT_FORZAR=null; cerrarOverlay(); importarLibroCompleto(hj,file.name); return; }
        { const hv=wb.SheetNames.includes("Visitas")?wb.SheetNames.indexOf("Visitas"):0; const fv=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[hv]],{defval:"",raw:true}); const ks=fv[0]?Object.keys(fv[0]).map(k=>norm(k)):[];
          if(!wb.SheetNames.includes("Pacientes")&&ks.includes("fecha")&&(ks.includes("direccion")||ks.includes("latitud"))&&(ks.includes("resultado")||ks.includes("tipo"))&&!ks.includes("dni")){ IMPORT_FORZAR=null; cerrarOverlay(); importarLibroCompleto({Visitas:fv},file.name); return; } }
        const ext=detectarExterno(wb); if(ext){ IMPORT_FORZAR=null; cerrarOverlay(); importarExterno(ext.tipo,ext.filas,file.name); return; }
        filas=filasConTitulos(wb.Sheets[wb.SheetNames[0]]);
      } else if(esCSV){
        const lines=rd.result.split(/\r?\n/).filter(l=>l.trim()); const sep=(lines[0].match(/;/g)||[]).length>=(lines[0].match(/,/g)||[]).length?";":",";
        const sp=l=>partirLinea(l,sep); const h=sp(lines[0]);
        filas=lines.slice(1).map(l=>{const c=sp(l),o={}; h.forEach((k,i)=>o[k]=c[i]||""); return o;});
      } else { toast("Para leer Excel hace falta internet la primera vez. Probá con un archivo CSV."); return; }
      if(!filas.length){ toast("La planilla está vacía"); return; }
      if(filas[0]&&("ID interno" in filas[0])){ importarLibroCompleto({Pacientes:filas},file.name); return; }
      if(filas[0]&&("Código" in filas[0])&&("Fecha de aplicación" in filas[0])){ importarLibroCompleto({Vacunas:filas},file.name); return; }
      if(filas[0]&&("ID visita" in filas[0])){ importarLibroCompleto({Visitas:filas},file.name); return; }
      IMPORT={filas, headers:Object.keys(filas[0]), map:mapear(Object.keys(filas[0])), nombre:file.name};
      vistaImport();
    }catch(e){ toast("No pude leer el archivo. ¿Es un Excel o CSV?"); }
  };
  if(esCSV) rd.readAsText(file,"utf-8"); else rd.readAsArrayBuffer(file);
}
function vistaImport(){
  if(!soloAdmin("importar planillas que actualizan pacientes")) return;
  const I=IMPORT; const c=el("div",{style:"display:flex;flex-direction:column;gap:14px"});
  c.append(el("p",{},I.filas.length+" filas en «"+I.nombre+"». Revisá qué columna corresponde a cada dato:"));
  const form=el("div",{class:"form card"});
  const etiquetas={apellido:"Apellido",nombre:"Nombre",nombrecompleto:"Apellido y nombre juntos",dni:"DNI",nac:"Fecha de nacimiento",sexo:"Sexo",domicilio:"Domicilio",barrio:"Barrio",telefono:"Teléfono",escuela:"Escuela",curso:"Curso / grado",centro:"Centro de salud",padron:"Padrón / condición (opcional)",vacuna:"Vacuna aplicada (opcional)",dosis:"Dosis (opcional)",fechaap:"Fecha de aplicación (opcional)",lote:"Lote (opcional)",establecimiento:"Establecimiento (opcional)"};
  if(I.map.fechaap && I.map.fechaap===I.map.nac) delete I.map.fechaap;
  Object.entries(etiquetas).forEach(([k,t])=>{
    form.append(el("label",{},t,el("select",{id:"m-"+k,onchange:e=>{I.map[k]=e.target.value||undefined; prev();}},el("option",{value:""},"— no está —"),...I.headers.map(h=>el("option",{value:h,selected:I.map[k]===h},h)))));
  });
  c.append(form);
  const padSel=new Set(); const padCaja=el("div",{class:"chips",style:"gap:6px"});
  function pintarPadSel(){ padCaja.replaceChildren(...padronCatalogo().filter(t=>t.id!=="otra").map(t=>{ const on=padSel.has(t.id); return el("button",{type:"button",class:"chip"+(on?" ex":""),style:"min-height:36px;cursor:pointer;border:1px solid var(--line,#8884)","aria-pressed":on?"true":"false",onclick:()=>{ if(padSel.has(t.id)) padSel.delete(t.id); else padSel.add(t.id); pintarPadSel(); prev(); }},(on?"✔ ":"")+t.n); })); }
  c.append(el("div",{class:"card",style:"display:flex;flex-direction:column;gap:8px"},el("b",{},"📋 ¿Esta planilla es un padrón?"),el("div",{class:"small muted"},"Tocá la etiqueta que corresponde a TODAS las personas de la planilla (por ejemplo «Hipertensión»). Si ya están en la app, solo se les agrega la etiqueta. Si la planilla trae una columna con la condición de cada una, elegila arriba en «Padrón / condición»."),padCaja)); pintarPadSel();
  const pv=el("div",{class:"card"}); c.append(pv);
  const padDeFila=f=>{ const out=new Set(); if(!I.map.padron) return out; const t=norm(String(f[I.map.padron]??"")); if(!t) return out; padronCatalogo().forEach(x=>{ if(x.id==="otra") return; const n=norm(x.n); if(n&&(t===n||t.includes(n))) out.add(x.id); }); return out; };
  function convertir(f){
    const g=k=>I.map[k]?String(f[I.map[k]]??"").trim():"";
    let ap=g("apellido"), no=g("nombre");
    if(!ap && g("nombrecompleto")){ const t=g("nombrecompleto"); if(t.includes(",")){[ap,no]=t.split(",").map(s=>s.trim());} else { const w=t.split(/\s+/); ap=w.shift()||""; no=w.join(" "); } }
    return {apellido:ap.toUpperCase(),nombre:no,dni:g("dni").replace(/\D/g,""),nac:I.map.nac?fechaDesde(f[I.map.nac]):"",sexo:g("sexo").slice(0,1).toUpperCase(),domicilio:g("domicilio"),barrio:g("barrio"),telefono:g("telefono"),escuela:g("escuela")||(IMPORT_FORZAR&&IMPORT_FORZAR.escuela)||"",curso:g("curso"),centro:g("centro")};
  }
  const IMP_CAMPOS=[["apellido","apellido"],["nombre","nombre"],["dni","DNI"],["nac","fecha de nacimiento"],["sexo","sexo"],["domicilio","domicilio"],["barrio","barrio"],["telefono","teléfono"],["escuela","escuela"],["curso","curso"]];
  function armar(conv){ const items=[]; const porDni=new Map(); const clave=p=>norm((p.apellido||"")+"|"+(p.nombre||"")+"|"+(p.nac||""));
    conv.forEach((p,i)=>{ if(/^ejemplo/i.test(p.apellido||"")||/^(apellidos?|apellido y nombre)$/i.test(norm(p.apellido||"").trim())) return; let ex=p.dni&&S.pacientes.find(x=>x.dni===p.dni);
      if(!ex&&!p.apellido&&!p.nombre) return;
      const datos={}; IMP_CAMPOS.forEach(([k])=>{ if(p[k]) datos[k]=p[k]; }); const cTxt=centroDeTexto(p.centro);
      if(p.dni&&porDni.has(p.dni)){ const it=porDni.get(p.dni); it.filas.push(i); it.juntadas++; Object.keys(datos).forEach(k=>{ if(!it.datos[k]) it.datos[k]=datos[k]; }); return; }
      const it={datos,filas:[i],ex,juntadas:0,estado:"nuevo",completa:[],difiere:[],centroId:cTxt}; if(p.dni) porDni.set(p.dni,it);
      if(ex){ it.estado="ya"; IMP_CAMPOS.forEach(([k,t])=>{ if(!datos[k]||k==="dni") return; if(!String(ex[k]||"").trim()) it.completa.push(k); else if(norm(String(ex[k]))!==norm(String(datos[k]))) it.difiere.push(t+": en la app «"+ex[k]+"», en la planilla «"+datos[k]+"»"); }); }
      else if(!p.dni){ const ck=clave(p); const dupApp=S.pacientes.find(x=>!x.ejemplo&&clave(x)===ck&&ck!=="||")||items.find(y=>!y.ex&&!y.datos.dni&&clave(y.datos)===ck); if(dupApp) it.estado="dup"; }
      items.push(it); });
    return items; }
  function prev(){
    const conv=I.filas.map(convertir); const items=armar(conv); const sinFecha=items.filter(it=>!it.datos.nac&&!it.ex).length; const conVac=!!I.map.vacuna;
    items.forEach(it=>{ const hayVac=conVac&&it.filas.some(ix=>String(I.filas[ix][I.map.vacuna]??"").trim()); const hayPad=padSel.size>0||it.filas.some(ix=>padDeFila(I.filas[ix]).size>0); it.chk=el("input",{type:"checkbox",checked:it.estado==="nuevo"||(it.estado==="ya"&&(it.completa.length>0||hayVac||hayPad)),"aria-label":"Importar esta fila"}); it.chk.addEventListener("change",act);
      const etiq=it.estado==="nuevo"?(it.datos.dni?"🆕 Nuevo":"🆕 Nuevo sin DNI: recibe ID propio (SD-)"):it.estado==="ya"?"✔ Ya está":"⚠ Posible duplicado: mismo apellido, nombre y fecha; destildado, tildalo si es otra persona";
      it.nodo=el("div",{class:"card",style:"padding:10px"},el("label",{class:"check",style:"font-weight:800"},it.chk,((it.datos.apellido||"")+" "+(it.datos.nombre||"")).trim()||("DNI "+it.datos.dni)),
        el("div",{class:"small muted"},["DNI "+(it.datos.dni||"—"),it.datos.nac?fmt(it.datos.nac):"sin fecha",it.datos.escuela,it.datos.curso].filter(Boolean).join(" · ")),
        el("div",{class:"small",style:it.estado==="dup"?"color:var(--warn);font-weight:700":""},etiq),
        it.estado==="ya"?el("div",{class:"small"},it.completa.length?"Se completa: "+it.completa.map(k=>IMP_CAMPOS.find(x=>x[0]===k)[1]).join(", ")+".":(hayPad?"Se le agrega la etiqueta de padrón.":"No hay datos nuevos para completar.")):null,hayPad?el("div",{class:"small",style:"color:var(--accent)"},"Padrón: "+[...new Set([...padSel,...it.filas.flatMap(ix=>[...padDeFila(I.filas[ix])])])].map(padronNombre).join(", ")):null,
        it.difiere.length?el("div",{class:"small",style:"color:var(--warn)"},"No se cambia (distinto en la app): "+it.difiere.join("; ")):null,
        it.juntadas?el("div",{class:"small muted"},"Se juntaron "+(it.juntadas+1)+" filas con el mismo DNI."):null); });
    const btn=el("button",{class:"btn",type:"button"},""); const resumen=el("p",{class:"small muted"},"");
    function act(){ const sel=items.filter(it=>it.chk.checked); const nn=sel.filter(it=>!it.ex).length, cc=sel.length-nn; btn.disabled=!sel.length; btn.textContent=sel.length?"Guardar "+nn+" nuevos"+(cc?" y completar "+cc:""):"Marcá al menos uno"; }
    const nNu=items.filter(it=>it.estado==="nuevo").length, nYa=items.filter(it=>it.estado==="ya").length, nDup=items.filter(it=>it.estado==="dup").length;
    resumen.textContent=conv.length+" filas leídas: "+nNu+" nuevos, "+nYa+" que ya están, "+nDup+" posibles duplicados"+(conv.length-items.length-items.reduce((a,it)=>a+it.juntadas,0)>0?", "+(conv.length-items.length-items.reduce((a,it)=>a+it.juntadas,0))+" sin nombre o de ejemplo (no se importan)":"")+". No se guarda nada hasta que toques Guardar.";
    btn.onclick=()=>{ let nuevos=0, act2=0, vacs=0, sinVac=0, etiq=0;
      const vacunar=(ex,fila)=>{ if(!I.map.vacuna) return; const vt=String(fila[I.map.vacuna]??"").trim(); if(!vt) return;
        const fa=I.map.fechaap?fechaDesde(fila[I.map.fechaap]):""; const r=ex.nac?reglaDesde(ex,vt,I.map.dosis?String(fila[I.map.dosis]??""):""):null;
        if(!r||!fa){ sinVac++; return; }
        ex.historial=ex.historial||[];
        if(!ex.historial.some(h=>h.dosis===r.id&&h.fecha===fa)){ ex.historial.push({rid:uid(),dosis:r.id,fecha:fa,lote:I.map.lote?String(fila[I.map.lote]??"").trim().toUpperCase():"",vacunador:"",lugar:"",establecimiento:I.map.establecimiento?String(fila[I.map.establecimiento]??"").trim():"",condicion:"",obs:"Importado de "+I.nombre,esavi:false}); recalcular(ex,r.id); vacs++; } };
      items.forEach(it=>{ if(!it.chk.checked) return; let ex=it.ex;
        const tagsIt=new Set(padSel); it.filas.forEach(ix=>padDeFila(I.filas[ix]).forEach(t=>tagsIt.add(t)));
        if(ex){ it.completa.forEach(k=>{ ex[k]=it.datos[k]; }); if(it.completa.length){ ex.updated_at=Date.now(); act2++; } }
        else { ex=Object.assign({id:uid(),embarazada:false,aplicadas:{},historial:[]},it.datos); if(it.centroId) ex.centroId=it.centroId; Almacen.alta("pacientes",ex); nuevos++; }
        if(tagsIt.size){ const antes=(ex.padrones||[]).length; ex.padrones=[...new Set([...(ex.padrones||[]),...tagsIt])]; if(ex.padrones.length>antes){ ex.updated_at=Date.now(); etiq++; if(it.ex&&!it.completa.length) act2++; } }
        it.filas.forEach(ix=>vacunar(ex,I.filas[ix])); });
      normalizarIds(); save(); IMPORT=null; const fz=IMPORT_FORZAR; IMPORT_FORZAR=null; cerrarOverlay(); setTab(fz?"escuelas":"pacientes"); toast(nuevos+" nuevos, "+act2+" completados"+(etiq?", "+etiq+" con etiqueta de padrón":"")+(I.map.vacuna?", "+vacs+" vacunas cargadas"+(sinVac?" ("+sinVac+" sin reconocer)":""):"")); };
    act();
    pv.replaceChildren(el("h3",{},"Revisá antes de guardar"),resumen,
      sinFecha?el("p",{class:"small",style:"color:var(--warn)"},sinFecha+" nuevos sin fecha de nacimiento válida: se importan igual, pero no se puede calcular qué vacunas les faltan."):null,
      el("div",{style:"max-height:55vh;overflow:auto;display:flex;flex-direction:column;gap:8px"},items.map(it=>it.nodo)),el("div",{class:"toolbar"},btn)); }
  prev();
  abrirOverlay("Importar planilla",c);
}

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
  v.append(el("h2",{},"Registro, Excel y copias"));
  v.append(el("p",{class:"small muted",style:"margin:-6px 0 10px"},"Versión de la app: "+(window.APP_VER||"vista previa")+". Se actualiza sola cuando la abrís con internet."));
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
  v.append(el("h2",{},"Calendario que usa la app"),btnDocs("normativas"));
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
const logoActual=()=>(S.ajustes&&S.ajustes.logo)||LOGO_DEFECTO;
function pedirLogo(){ const i=el("input",{type:"file",accept:"image/*",hidden:true,onchange:e=>{ if(e.target.files[0]) subirLogo(e.target.files[0]); i.remove(); }}); document.body.append(i); i.click(); }
function pintarLogo(){ const L0=logoActual(); const sl=document.getElementById("splash-logo"); if(sl&&L0) sl.replaceChildren(el("img",{src:L0,alt:"Logo del centro de salud"}));
  const box=document.getElementById("logo-box"); if(!box) return; const L=L0;
  if(L){ const img=el("img",{id:"logo-hdr",src:L,alt:"Logo"}); box.replaceWith(img); img.id="logo-box"; img.className=""; img.style.cssText="width:44px;height:44px;border-radius:12px;background:#fff;object-fit:contain;padding:3px;flex:none"; }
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
function aplicarTema(){ const t=S.ajustes.tema||"auto"; if(t==="auto") document.documentElement.removeAttribute("data-theme"); else document.documentElement.setAttribute("data-theme",t); const b=$("#btn-tema"); if(b){ b.textContent=t==="dark"?"☾":t==="light"?"☀":"◐"; b.title="Modo: "+({auto:"automático",light:"claro",dark:"oscuro"})[t]; } }
async function iniciar(){
  { const hf=document.getElementById("hark-fab"); if(hf) hf.onclick=()=>abrirAsistente(); }
  { const mf=document.getElementById("marco-fab"); if(mf) mf.onclick=()=>abrirMarcoWA(); }
  try{ if(navigator.storage&&navigator.storage.persist) navigator.storage.persist(); }catch(e){}
  $("#btn-tema").onclick=alternarTema; $("#btn-lock").onclick=()=>{ if(VAULT.dk) bloquear(); }; actualizarRed();
  document.addEventListener("click",e=>{ if(VAULT.dk&&e.target.closest&&e.target.closest("#logo-box")){ if(logoActual()) setTab("datos"); else pedirLogo(); } });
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
