/* ===================== CARGA UNIVERSAL: foto, captura o archivo en cualquier formulario ===================== */
async function textoDeCualquierArchivo(file,prog){ const nom=file.name||"foto"; const ext=(nom.split(".").pop()||"").toLowerCase(); prog=prog||(()=>{});
  if(/^image\//.test(file.type)||/^(jpe?g|png|webp|heic)$/.test(ext)){ prog("Leyendo la imagen…"); return await ocrDe(await imagenACanvas(file)); }
  if(ext==="pdf"){ prog("Leyendo el PDF…"); const r=await textoDePDF(file,prog); return r.texto||""; }
  if(ext==="docx") return await textoDeDocx(file);
  if(/^(xlsx|xls|csv)$/.test(ext)){ await cargarXLSX(); const u8=new Uint8Array(await file.arrayBuffer()); let wb; if(ext==="csv"){ let tx; try{ tx=new TextDecoder("utf-8",{fatal:true}).decode(u8); }catch(_){ tx=new TextDecoder("windows-1252").decode(u8); } wb=XLSX.read(tx,{type:"string",cellDates:true}); } else wb=XLSX.read(u8,{type:"array",cellDates:true});
    return wb.SheetNames.map(sn=>{ arreglarRango(wb.Sheets[sn]); return XLSX.utils.sheet_to_csv(wb.Sheets[sn],{FS:" | "}); }).join("\n"); }
  return await file.text(); }
function claveCampo(inp){ const lab=inp.closest("label"); return norm([inp.id,inp.name,inp.placeholder,inp.getAttribute("aria-label"),lab?lab.textContent:""].join(" ")); }
// Completa los campos VACÍOS del formulario con lo que encuentra en el texto leído (DNI, teléfono, fechas, «Etiqueta: valor», notas).
function camposDeTexto(host,texto){ let n=0; const T=String(texto||""); const lineas=T.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const valorDe=re=>{ for(const l of lineas){ const m=re.exec(l); if(m&&m[1]&&m[1].trim().length>=2) return m[1].trim().replace(/[|¦]+/g," ").replace(/\s+/g," "); } return ""; };
  const fechas=[...T.matchAll(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})\b/g)].map(m=>m[3]+"-"+String(m[2]).padStart(2,"0")+"-"+String(m[1]).padStart(2,"0"));
  host.querySelectorAll("input,textarea").forEach(inp=>{ const t=(inp.getAttribute("type")||"text").toLowerCase(); if(inp.value||inp.disabled||inp.readOnly||["checkbox","radio","file","hidden","button","submit","password"].includes(t)) return; const k=claveCampo(inp); let v="";
    if(/\bdni\b|documento|nro doc/.test(k)){ const m=/\b(\d{1,2}\.?\d{3}\.?\d{3})\b/.exec(T.replace(/(\d)\s+(?=\d{3}\b)/g,"$1")); v=m?m[1].replace(/\./g,""):""; }
    else if(/tel|cel|whats/.test(k)){ let d=valorDe(/(?:tel[eé]fono|tel\.?|celular|cel\.?)[^:\d]{0,12}[:\-]?\s*([\d\s\-+()]{7,})/i).replace(/\D/g,""); if(!d){ const m=/(?:\+?54\s?9?\s?)?\(?(?:0?387|0?\d{3,4})\)?[\s\-]?(?:15[\s\-]?)?\d{3}[\s\-]?\d{3,4}/.exec(T); d=m?m[0].replace(/\D/g,""):""; } d=d.replace(/^54(9)?(?=\d{10})/,""); v=d; }
    else if(t==="date"||/fecha|nac/.test(k)){ const mn=/nacimiento[^\d]{0,12}(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/i.exec(T); const f=mn?mn[3]+"-"+String(mn[2]).padStart(2,"0")+"-"+String(mn[1]).padStart(2,"0"):(/nac/.test(k)?"":fechas[0]); if(f) v=t==="date"?f:fmt(f); }
    else if(/apellido/.test(k)) v=valorDe(/apellidos?\s*[:\-]\s*(.+)/i);
    else if(/nombre|paciente|persona/.test(k)) v=valorDe(/(?:nombres?|paciente)\s*[:\-]\s*(.+)/i);
    else if(/domicilio|direcc|calle|barrio|localidad/.test(k)) v=valorDe(/(?:domicilio|direcci[oó]n|calle)\s*[:\-]\s*(.+)/i);
    else if(/nota|observ|detalle|descrip|coment|motivo/.test(k)&&inp.tagName==="TEXTAREA") v=T.trim().slice(0,900);
    else { const et=(inp.closest("label")?inp.closest("label").firstChild.textContent:"").trim(); if(et.length>=3){ const esc=et.replace(/[.*+?^${}()|[\]\\]/g,m=>"\\"+m); v=valorDe(new RegExp(esc+"\\s*[:\\-]\\s*(.+)","i")); } }
    if(v){ inp.value=v; inp.style.outline="2px solid var(--warn)"; inp.dispatchEvent(new Event("input",{bubbles:true})); inp.dispatchEvent(new Event("change",{bubbles:true})); n++; } });
  return n; }
function botonFotoCampos(host,aviso){ const estado=el("div",{class:"small muted",hidden:true});
  const leer=async file=>{ if(!file) return; estado.hidden=false; estado.textContent="Leyendo…"; try{ const tx=await textoDeCualquierArchivo(file,m=>{ estado.textContent=m; }); const n=camposDeTexto(host,tx); estado.textContent=n?"Completé "+n+" campo(s): están marcados en amarillo, revisalos antes de guardar.":(tx.trim()?"Leí el archivo pero no encontré datos para estos campos. Completalos a mano.":"No pude leer nada. Probá con otra foto más derecha y con buena luz."); }catch(e){ estado.textContent="No pude leer el archivo: "+(e&&e.message||e); } };
  const foto=el("input",{type:"file",accept:"image/*",capture:"environment",hidden:true,onchange:e=>{ const f=e.target.files[0]; e.target.value=""; leer(f); }});
  const arch=el("input",{type:"file",accept:".pdf,.doc,.docx,.xlsx,.xls,.csv,.txt,image/*",hidden:true,onchange:e=>{ const f=e.target.files[0]; e.target.value=""; leer(f); }});
  return el("div",{class:"full",style:"display:flex;flex-direction:column;gap:6px;grid-column:1/-1"},el("div",{style:"display:flex;gap:8px;flex-wrap:wrap"},el("button",{type:"button",class:"btn ghost sm",onclick:()=>foto.click()},"📷 Sacar foto"),el("button",{type:"button",class:"btn ghost sm",onclick:()=>arch.click()},"📎 Captura o archivo (PDF, Word, Excel)")),foto,arch,estado,aviso?el("div",{class:"small muted"},aviso):null); }
