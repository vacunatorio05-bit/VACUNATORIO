/* ===================== INFORMES: todo lo que tiene la app, en un solo lugar ===================== */
function estadisticaVacunados(){ const filas={}; (S.pacientes||[]).forEach(p=>(p.historial||[]).forEach(h=>{ if(!h.fecha) return; const r=regla(h.dosis); const v=(r&&r.vac)||h.dosis||"—"; const m=h.fecha.slice(0,7); const k=m+"|"+v; filas[k]=(filas[k]||0)+1; }));
  return Object.keys(filas).sort().map(k=>{ const [m,v]=k.split("|"); return {Mes:m,Vacuna:v,"Dosis aplicadas":filas[k]}; }); }
function abrirInformes(){
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  c.append(el("p",{class:"small muted"},"Todo lo que se puede informar, por tema. Los Excel salen solo con números y totales, sin datos de pacientes."));
  c.append(n4Grupo("Vacunación",el("div",{class:"n4-grp"},
    n4Row("chart-column","Informe mensual de vacunas","Por vacuna, lugar y condición",abrirInforme),
    n4Row("file-spreadsheet","Estadística de dosis por mes","Excel: mes, vacuna y cantidad",()=>{ const f=estadisticaVacunados(); if(!f.length){ toast("Todavía no hay aplicaciones registradas"); return; } exportarFilas(f,"estadistica_vacunacion_"+iso(hoy)); }),
    n4Row("school","Escuelas y campañas","Quién falta vacunar",()=>setTab("escuelas")),
    n4Row("list-checks","Padrones","Crónicos y otros grupos",abrirPadrones))));
  c.append(n4Grupo("Stock y pedidos",el("div",{class:"n4-grp"},
    n4Row("package","Planilla de stock","Con fuente y fechas",()=>abrirPlanilla("")),
    n4Row("calculator","Pedido mensual","Primer Nivel, F4 y TBC",()=>abrirPedido("primer")),
    n4Row("thermometer-snowflake","Cadena de frío","Temperaturas y registros",abrirFrio))));
  c.append(n4Grupo("Vigilancia y Centro",el("div",{class:"n4-grp"},
    n4Row("activity","Vigilancia","Casos y notificación",abrirVigilancia),
    n4Row("scroll-text","Planilla C2","Semanal y resumen del mes",()=>abrirC2()),
    n4Row("layout-dashboard","Sala de situación","PDF y Excel del Centro",abrirSala),
    n4Row("calendar-range","Turnos","Agenda del Centro",abrirTurnos))));
  c.append(n4Grupo("Todo junto",el("div",{class:"n4-grp"},
    n4Row("file-spreadsheet","Exportar todo","Excel y PDF de la app",exportarTodo))));
  c.append(n4Grupo("Notas e informes en Word",el("div",{class:"n4-grp"},
    n4Row("file-text","Nota formal","Para organismos, con membrete y firma",notaFormalWord),
    n4Row("file-text","Informe de vacunación del mes","Totales por vacuna",informeEstadisticoWord))),el("div",{class:"note"},"Cuando me pases tu plantilla de Word, uso su formato en lugar de este."));
  abrirOverlay("Informes",c); }
