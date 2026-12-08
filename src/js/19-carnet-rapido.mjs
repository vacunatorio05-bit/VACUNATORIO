/* Carnet rápido: elegir foto/captura/PDF/Excel/Word -> revisar -> carnet listo. Datos solo en el celular. */
function carnetListo(p){
  const c=el("div",{class:"card",style:"gap:12px"},el("h3",{},"Carnet de "+nombreCompleto(p)),
    el("p",{class:"small muted"},"Se genera en el celular. Después lo mandás por WhatsApp o lo imprimís desde el menú de compartir."),
    el("button",{class:"btn",style:"min-height:52px",onclick:()=>carnetPDF(p)},luc("scroll-text"),"Carnet de vacunación (PDF)"),
    el("button",{class:"btn ghost",style:"min-height:52px",onclick:()=>{ cerrarOverlay(); constanciaDialogo(p); }},luc("file-text"),"Constancia de vacunación"),
    el("button",{class:"btn ghost",onclick:()=>{ cerrarOverlay(); abrirPaciente(p.id); }},"Abrir la ficha"),
    el("button",{class:"btn ghost",onclick:cerrarOverlay},"Cerrar"));
  abrirOverlay("Carnet listo",c); }
function carnetRapido(){ dialogoCargaArchivo({carnet:true}); }

export { carnetListo, carnetRapido };
