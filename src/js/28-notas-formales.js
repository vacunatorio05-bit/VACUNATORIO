/* ===================== NOTAS FORMALES E INFORMES EN WORD (.docx) ===================== */
// Arma un .docx mínimo (zip sin comprimir). Cuando Nelson pase su plantilla de Word se reemplaza el encabezado.
function crc32Bytes(u8){ let c, crc=~0; if(!crc32Bytes.t){ crc32Bytes.t=[]; for(let n=0;n<256;n++){ c=n; for(let k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; crc32Bytes.t[n]=c; } } for(let i=0;i<u8.length;i++) crc=crc32Bytes.t[(crc^u8[i])&255]^(crc>>>8); return (~crc)>>>0; }
function zipSinComprimir(arch){ const enc=new TextEncoder(); const partes=[], central=[]; let off=0; const u16=n=>[n&255,(n>>8)&255], u32=n=>[n&255,(n>>8)&255,(n>>16)&255,(n>>24)&255];
  arch.forEach(([nombre,texto])=>{ const nb=enc.encode(nombre), d=enc.encode(texto), crc=crc32Bytes(d);
    const loc=new Uint8Array([0x50,0x4b,3,4,...u16(20),...u16(0),...u16(0),...u16(0),...u16(33),...u32(crc),...u32(d.length),...u32(d.length),...u16(nb.length),...u16(0)]);
    partes.push(loc,nb,d);
    central.push(new Uint8Array([0x50,0x4b,1,2,...u16(20),...u16(20),...u16(0),...u16(0),...u16(0),...u16(33),...u32(crc),...u32(d.length),...u32(d.length),...u16(nb.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),nb);
    off+=loc.length+nb.length+d.length; });
  let cs=0; central.forEach(x=>{ cs+=x.length; });
  const fin=new Uint8Array([0x50,0x4b,5,6,...u16(0),...u16(0),...u16(arch.length),...u16(arch.length),...u32(cs),...u32(off),...u16(0)]);
  return new Blob([...partes,...central,fin],{type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"}); }
const xmlEsc=t=>String(t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
function parrafoDocx(t,o){ o=o||{}; return '<w:p><w:pPr><w:jc w:val="'+(o.alin||"both")+'"/><w:spacing w:after="'+(o.despues==null?160:o.despues)+'"/></w:pPr><w:r><w:rPr>'+(o.neg?"<w:b/>":"")+'<w:sz w:val="'+(o.tam||24)+'"/></w:rPr><w:t xml:space="preserve">'+xmlEsc(t)+"</w:t></w:r></w:p>"; }
function docxDeParrafos(ps){ const body=ps.join("")+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1418"/></w:sectPr>';
  return zipSinComprimir([["[Content_Types].xml",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
    ["_rels/.rels",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ["word/document.xml",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body+"</w:body></w:document>"]]); }
function fechaLargaNota(d){ const M=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"]; return "Salta, "+d.getDate()+" de "+M[d.getMonth()]+" de "+d.getFullYear()+"."; }
function datosParaInforme(mes){ const ap=aplicacionesTodas(mes+"-01",mes+"-31"); const por={}; ap.forEach(x=>{ const r=regla(x.h.dosis); const v=(r&&r.vac)||x.h.dosis||"—"; por[v]=(por[v]||0)+1; }); return {total:ap.length,por}; }
function notaFormalWord(){ const c=centroPorId(centroActualId()); const C=(S.ajustes&&S.ajustes.contacto)||{};
  const dest=el("input",{placeholder:"Ej.: Al Sr. Gerente General del Hospital …"}), asunto=el("input",{placeholder:"Para qué es la nota (opcional)"}), cuerpo=el("textarea",{rows:8,placeholder:"Escribí el cuerpo. Ya viene «Tengo el agrado de dirigirme a usted a fin de…»"}), firma=el("input",{placeholder:"Nombre y cargo de quien firma",value:(S.ajustes&&S.ajustes.firmaNota)||(C.resp||"")});
  const mes=el("input",{type:"month",value:iso(hoy).slice(0,7)});
  const conEst=el("input",{type:"checkbox"});
  const f=el("div",{class:"form"},el("label",{class:"full"},"Destinatario",dest),el("label",{class:"full"},"Asunto",asunto),el("label",{class:"full"},"Cuerpo de la nota",cuerpo),el("label",{class:"check full"},conEst,"Agregar estadística de vacunación del mes"),el("label",{},"Mes",mes),el("label",{class:"full"},"Firma",firma),
    el("div",{class:"full toolbar"},el("button",{class:"btn",type:"button",onclick:()=>{ if(!dest.value.trim()||!cuerpo.value.trim()){ toast("Falta el destinatario o el cuerpo"); return; } S.ajustes.firmaNota=firma.value.trim(); save();
      const ps=[parrafoDocx("CENTRO DE SALUD N° "+(centroActualId()==="c55"?"55":"41")+" · "+c.nombre.replace(/^Centro\s*\d+\s*/i,"").trim()+" · SALTA",{neg:true,alin:"center",tam:26,despues:40}),parrafoDocx("Área Operativa Norte · Hospital Público Materno Infantil · Gobierno de Salta"+(C.tel?" · Tel. "+C.tel:""),{alin:"center",tam:20,despues:360}),
        parrafoDocx(fechaLargaNota(hoy),{alin:"right"}),...dest.value.split(/\n/).map(l=>parrafoDocx(l.trim(),{alin:"left",despues:20})),parrafoDocx("S                         D",{alin:"left",despues:240}),
        ...(asunto.value.trim()?[parrafoDocx("Asunto: "+asunto.value.trim(),{neg:true,alin:"left"})]:[]),
        ...cuerpo.value.split(/\n\n+|\n/).filter(x=>x.trim()).map(x=>parrafoDocx(x.trim()))];
      if(conEst.checked){ const d=datosParaInforme(mes.value); ps.push(parrafoDocx("Vacunación del mes "+mes.value+": "+d.total+" dosis aplicadas."+(d.total?" Detalle: "+Object.entries(d.por).sort((a,b)=>b[1]-a[1]).map(([v,n])=>v+" "+n).join(", ")+".":""))); }
      ps.push(parrafoDocx("Agradezco desde ya vuestra gestión, quedando a su disposición para ampliar la información que considere necesaria. Lo saludo cordialmente,"),parrafoDocx("",{despues:600}),...firma.value.split(/\n|,\s*/).filter(Boolean).map(l=>parrafoDocx(l.trim(),{alin:"center",despues:20})));
      guardarArchivo("nota_formal_"+iso(hoy)+".docx",docxDeParrafos(ps),"application/vnd.openxmlformats-officedocument.wordprocessingml.document"); toast("Nota armada en Word"); }},"Bajar en Word (.docx)")));
  f.prepend(botonFotoCampos(f,"Si tenés la nota en foto, PDF o Word, la leo y completo el cuerpo."));
  abrirOverlay("Nota formal en Word",el("div",{style:"display:flex;flex-direction:column;gap:12px"},el("p",{class:"small muted"},"Arma una nota con el formato de las que mandan desde el Centro (membrete, fecha, destinatario, cuerpo y firma). Cuando pases tu plantilla de Word, la reemplazo."),f)); }
function informeEstadisticoWord(){ const mes=iso(hoy).slice(0,7); const d=datosParaInforme(mes); const c=centroPorId(centroActualId());
  const ps=[parrafoDocx("INFORME DE VACUNACIÓN · "+mes,{neg:true,alin:"center",tam:28}),parrafoDocx(c.nombre+" · "+fechaLargaNota(hoy),{alin:"center",tam:20,despues:300}),parrafoDocx("Total de dosis aplicadas en el mes: "+d.total+".",{neg:true}),...Object.entries(d.por).sort((a,b)=>b[1]-a[1]).map(([v,n])=>parrafoDocx("• "+v+": "+n,{alin:"left",despues:40})),parrafoDocx("",{despues:300}),parrafoDocx("Datos del registro del vacunatorio. Solo totales, sin datos de pacientes.",{tam:20})];
  guardarArchivo("informe_vacunacion_"+mes+".docx",docxDeParrafos(ps),"application/vnd.openxmlformats-officedocument.wordprocessingml.document"); toast("Informe armado en Word"); }
