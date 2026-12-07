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
  { const ab=document.getElementById("accion-bar"); if(ab&&TAB!=="pendientes"){ ab.hidden=true; document.body.classList.remove("con-barra"); } else if(ab){ ab.hidden=false; document.body.classList.add("con-barra"); } }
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
function abrirSemaforo(nivel,d){
  const av=avisosApp().filter(a=>nivel==="bad"?a.n==="bad":nivel==="warn"?a.n==="warn":a.n==="");
  const col=nivel==="bad"?"#c0392b":nivel==="warn"?"#f29a1f":"#15803d";
  const fila=(t,s,fn,ic)=>el("button",{class:"row",type:"button",onclick:fn},el("span",{class:"qa-ic",style:"background:"+col},ic),el("div",{class:"main"},el("div",{class:"name"},t),s?el("div",{class:"small muted"},s):null),el("span",{class:"muted",style:"font-size:1.3rem"},"›"));
  const irLista=f=>()=>{ cerrarOverlay(); filtroPend=f; if(TAB!=="pendientes") setTab("pendientes"); else render(); setTimeout(()=>document.getElementById("f-pend")?.scrollIntoView({behavior:"smooth"}),80); };
  const filas=[];
  if(nivel==="bad"&&d.atr) filas.push(fila(d.atr+(d.atr===1?" paciente con vacunas atrasadas":" pacientes con vacunas atrasadas"),"Ver la lista completa",irLista("todos"),"!"));
  if(nivel==="warn"&&d.pen) filas.push(fila(d.pen+(d.pen===1?" paciente al que le toca ahora":" pacientes a los que les toca ahora"),"Ver la lista completa",irLista("todos"),"⚠"));
  if(nivel==="warn"&&d.campF) filas.push(fila(d.campF+" alumnos sin vacunar (campaña "+d.A+")","Abrir Escuelas",()=>{ cerrarOverlay(); ESC.vista="alumnos"; ESC.estado="faltan"; setTab("escuelas"); },"⚠"));
  if(nivel==="ok") filas.push(fila(d.al+(d.al===1?" paciente al día":" pacientes al día"),"No tienen nada atrasado ni pendiente",()=>{ cerrarOverlay(); setTab("pacientes"); },"✓"));
  av.forEach(a=>filas.push(fila(a.t,a.s,()=>{ cerrarOverlay(); a.f(); },nivel==="bad"?"!":nivel==="warn"?"⚠":"i")));
  abrirOverlay(nivel==="bad"?"Urgente":nivel==="warn"?"Para revisar":"Al día",el("div",{style:"display:flex;flex-direction:column;gap:12px"},filas.length?el("div",{class:"list"},...filas):el("div",{class:"card"},el("p",{},nivel==="ok"?"Todavía no hay pacientes al día.":"Nada para mostrar en este grupo. ✅"))));
}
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
    el("p",{class:"small",style:"position:relative;z-index:1;margin-top:10px;opacity:.95"},dosisHoy+" dosis aplicadas hoy ("+dosisMes+" en el mes) · "+S.pacientes.filter(p=>!p.ejemplo).length+" pacientes en el padrón")));
  { const av=avisosApp(); const nb=av.filter(a=>a.n==="bad").length, nw=av.filter(a=>a.n==="warn").length+(campF?1:0);
    const blq=(cls,num,tit,sub,nivel)=>el("button",{class:"sem "+cls,type:"button",onclick:()=>abrirSemaforo(nivel,{atr,pen,al,campF,A})},el("b",{class:"num"},num),el("span",{class:"tit"},tit),el("span",{class:"sub"},sub),el("i",{class:"go","aria-hidden":"true"},"›"));
    v.append(el("section",{class:"semaforo","aria-label":"Semáforo del día"},
      blq("rojo",atr,"Urgente · con vacunas atrasadas",nb?"y "+nb+(nb===1?" alerta urgente":" alertas urgentes"):"sin alertas urgentes","bad"),
      blq("ambar",pen,"Para revisar · les toca ahora",nw?"y "+nw+(nw===1?" cosa para revisar":" cosas para revisar"):"nada más para revisar","warn"),
      blq("verde",al,"Al día",dosisHoy+" dosis aplicadas hoy","ok"))); }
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
