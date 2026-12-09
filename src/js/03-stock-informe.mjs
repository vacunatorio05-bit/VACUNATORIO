/* ===================== STOCK Y LOTES ===================== */
// Categorías del stock. Lo que no trae categoría (todo lo cargado hasta ahora) es «vacuna».
const CATEGORIAS_STOCK=[["vacuna","Vacunas"],["medicamento","Medicamentos"],["tbc","Medicamentos de TBC"],["insumo","Insumos de enfermería"]];
const catStock=l=>(l&&l.categoria)||"vacuna";
const VACUNAS=[...new Set(CAL.map(r=>r.vac))].sort((a,b)=>a.localeCompare(b));
const MOTIVOS_SALIDA=["Entregado / usado","Vencimiento","Rotura o pérdida","Envío a otro centro","Otro"];
const MOTIVOS_BAJA=["Vencimiento","Ruptura de cadena de frío","Frasco abierto / dosis perdidas","Rotura","Envío a otro centro","Otro"];
const vacDe=id=>{const r=regla(id); return r?r.vac:"";};
function usadas(l){ if(catStock(l)!=="vacuna") return 0; let n=0; S.pacientes.forEach(p=>(p.historial||[]).forEach(h=>{ if(h.lote&&h.lote===l.lote&&vacDe(h.dosis)===l.vacuna&&(!l.desde||h.fecha>=l.desde)) n++; })); return n; }
function stockLote(l){ const ent=(l.movs||[]).filter(m=>m.tipo==="ingreso").reduce((a,m)=>a+m.cant,0); const baj=(l.movs||[]).filter(m=>m.tipo==="baja").reduce((a,m)=>a+m.cant,0); const u=usadas(l); return {ingresos:ent,bajas:baj,usadas:u,stock:ent-baj-u}; }
function estadoLote(l){ const st=stockLote(l).stock; const v=parseISO(l.vence); const dias=v?Math.round((v-hoy)/86400000):null;
  if(st<=0) return {k:"agotado",t:"Agotado",c:"",dias,st};
  if(dias!=null&&dias<0) return {k:"vencido",t:"Vencido",c:"bad",dias,st};
  if(dias!=null&&dias<=30) return {k:"porvencer",t:"Vence en "+dias+" días",c:"warn",dias,st};
  if(st<10) return {k:"poco",t:"Poco stock",c:"warn",dias,st};
  return {k:"ok",t:"En uso",c:"ok",dias,st}; }
function alertasStock(cat){ const a={vencidos:0,porvencer:0,poco:0}; const cats=cat?[cat]:CATEGORIAS_STOCK.map(x=>x[0]);
  cats.forEach(c=>{ (S.lotes||[]).filter(l=>catStock(l)===c).forEach(l=>{ const e=estadoLote(l); if(e.k==="vencido")a.vencidos++; if(e.k==="porvencer")a.porvencer++; if(c==="vacuna"&&e.k==="poco")a.poco++; });
    if(c!=="vacuna") a.poco+=resumenProductos(c).filter(g=>g.consumo>0&&g.saldo<g.consumo).length; });
  return a; }
function chipsAlertas(a,cat){ const v=cat==="vacuna", u=v?"lotes":"productos"; if(!(a.vencidos||a.porvencer||a.poco)) return null;
  return el("div",{class:"chips"},a.vencidos?el("span",{class:"chip bad"},a.vencidos+" "+u+" vencidos con stock"):null,a.porvencer?el("span",{class:"chip warn"},a.porvencer+" "+u+" vencen en 30 días"):null,a.poco?el("span",{class:"chip warn"},v?a.poco+" lotes con menos de 10 dosis":a.poco+" para pedir (saldo menor al consumo)"):null); }
function lotesActivos(vac,fecha){ return (S.lotes||[]).filter(l=>catStock(l)==="vacuna"&&l.vacuna===vac).map(l=>({l,e:estadoLote(l)})).filter(x=>x.e.st>0&&(!x.l.vence||x.l.vence>=(fecha||iso(hoy)))).sort((a,b)=>(a.l.vence||"9")<(b.l.vence||"9")?-1:1); }
const VAR_VAC={"Hepatitis A":["Pediátrica","Adulto"],"Hepatitis B":["Pediátrica","Adulto"],"Antigripal":["Pediátrica","Adulto","Adyuvantada"]};
function varDeTexto(vac,t){ if(!VAR_VAC[vac]) return ""; t=String(t||""); if(/adyuv/i.test(t)&&VAR_VAC[vac].includes("Adyuvantada")) return "Adyuvantada"; if(/pedi[aá]tric|\bped\b|infantil|100\s*(?:mcg|ug|µg)|0[.,]25|0[.,]5\s*ml/i.test(t)) return "Pediátrica"; if(/adulto|\b20\s*(?:mcg|ug|µg)|1\s*ml/i.test(t)) return "Adulto"; return ""; }
function nombreProd(l){ return l.vacuna+(l.var?" · "+l.var:""); }
function sello(m){ m.ts=Date.now(); return m; }
let STOCK_CAT="vacuna";
function abrirStock(cat){
  if(typeof cat==="string"&&cat) STOCK_CAT=cat; cat=STOCK_CAT;
  S.lotes=S.lotes||[];
  const c=el("div",{style:"display:flex;flex-direction:column;gap:14px"});
  const cuenta=k=>S.lotes.filter(l=>catStock(l)===k).length;
  c.append(el("div",{style:"display:grid;grid-template-columns:1fr 1fr;gap:8px"},CATEGORIAS_STOCK.map(([k,n])=>el("button",{class:"btn"+(k===cat?"":" ghost"),type:"button","aria-pressed":k===cat?"true":"false",onclick:()=>abrirStock(k)},n+(cuenta(k)?" ("+cuenta(k)+")":"")+(()=>{ const x=alertasStock(k); const t=x.vencidos+x.porvencer+x.poco; return t?" ⚠ "+t:""; })()))));
  if(cat!=="vacuna"){
    const nom=(CATEGORIAS_STOCK.find(x=>x[0]===cat)||[])[1]||"";
    const ls=S.lotes.filter(l=>catStock(l)===cat);
    const ca=chipsAlertas(alertasStock(cat),cat); if(ca) c.append(ca);
    c.append(el("div",{class:"toolbar"},el("button",{class:"btn",onclick:()=>formLote(null,cat)},"+ Ingreso"),el("button",{class:"btn ghost sm",onclick:()=>abrirPlanilla(cat)},"📋 Planilla"),el("button",{class:"btn ghost sm",onclick:()=>abrirPedido(cat)},"🧮 Pedido mensual"),el("button",{class:"btn ghost sm",onclick:()=>importarPedido(cat)},"📷 Cargar con foto o archivos"),ls.length?el("button",{class:"btn ghost sm",onclick:()=>exportarStockCat(cat)},"Descargar en Excel"):null));
    if(!ls.length) c.append(el("div",{class:"card"},el("p",{},"Todavía no cargaste nada en «"+nom+"». Tocá «Ingreso» para sumar un producto: nombre, cantidad y, si tiene, lote y vencimiento."),el("p",{class:"small muted"},"Las vacunas no se mezclan con esto: tienen su propia pestaña.")));
    const por={}; ls.forEach(l=>(por[l.vacuna]=por[l.vacuna]||[]).push(l));
    Object.keys(por).sort((x,y)=>x.localeCompare(y)).forEach(nm=>{
      const xs=por[nm].sort((x,y)=>(x.vence||"9")<(y.vence||"9")?-1:1);
      const total=xs.reduce((t,l)=>t+Math.max(0,estadoLote(l).st),0);
      const un=xs[0].unidad||"unidades";
      const list=el("div",{class:"list"},el("div",{class:"group-h"},nm+" · "+total+" "+un));
      xs.forEach(l=>{ const e=estadoLote(l), st=stockLote(l);
        list.append(el("button",{class:"row",onclick:()=>formLote(l)},el("div",{class:"main"},el("div",{class:"name"},l.lote?"Lote "+l.lote:"Sin lote"),
          el("div",{class:"small muted"},(l.vence?"Vence "+fmt(l.vence)+" · ":"")+"ingresaron "+st.ingresos+(st.bajas?" · salidas "+st.bajas:"")),
          el("div",{class:"chips"},el("span",{class:"chip "+e.c},e.t))),el("span",{class:"badge "+(e.c||"ok")},Math.max(0,e.st)))); });
      c.append(list); });
    c.prepend(btnDocs("stock")); abrirOverlay("Stock · "+nom,c); return;
  }
  const a=alertasStock("vacuna");
  c.append(el("div",{class:"toolbar"},el("button",{class:"btn",onclick:()=>formLote(null)},"+ Ingreso"),el("button",{class:"btn ghost sm",onclick:()=>abrirPlanilla("vacuna")},"📋 Planilla"),el("button",{class:"btn ghost sm",onclick:()=>abrirPedido("vacuna")},"🧮 Pedido mensual"),el("button",{class:"btn ghost sm",onclick:()=>importarPedido("vacuna")},"📷 Cargar con foto o archivos"),S.lotes.length?el("button",{class:"btn ghost sm",onclick:exportarStock},"Descargar en Excel"):null));
  { const ca=chipsAlertas(a,"vacuna"); if(ca) c.append(ca); }
  c.append(el("p",{class:"small muted"},"El stock baja solo cada vez que registrás una aplicación con ese número de lote. Las dosis perdidas o descartadas se cargan con «Dar de baja»."));
  const lv=S.lotes.filter(l=>catStock(l)==="vacuna");
  if(!lv.length){ c.append(el("div",{class:"card"},el("p",{},"Todavía no cargaste lotes. Tocá «Ingreso de lote» cuando recibas vacunas: vacuna, número de lote, vencimiento y cantidad de dosis."))); }
  const porVac={}; lv.forEach(l=>(porVac[l.vacuna]=porVac[l.vacuna]||[]).push(l));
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
  c.prepend(btnDocs("stock")); abrirOverlay("Stock · Vacunas",c);
}
function formLote(l,catNueva){
  if(!soloAdmin("cambiar el stock")) return;
  const nuevo=!l; const cat=nuevo?(catNueva||"vacuna"):catStock(l); const esV=cat==="vacuna";
  const d=l||{creado:Date.now(),id:uid(),categoria:cat,vacuna:esV?VACUNAS[0]:"",unidad:"unidades",lote:"",vence:"",desde:iso(hoy),movs:[]};
  const un=esV?"dosis":(d.unidad||"unidades");
  const st=nuevo?null:stockLote(d);
  const form=el("form",{class:"form card"},
    esV? el("label",{class:"full"},"Vacuna",el("select",{id:"l-vacuna",disabled:!nuevo},VACUNAS.map(v=>el("option",{value:v,selected:d.vacuna===v},v)))):
      el("label",{class:"full"},"Nombre del producto",el("input",{id:"l-vacuna",required:true,value:d.vacuna,readonly:!nuevo,placeholder:cat==="insumo"?"Ej.: Agua destilada":"Ej.: Ibuprofeno 400 mg"})),
    esV||!nuevo?null:el("label",{},"Se cuenta en",el("select",{id:"l-unidad"},(cat==="tbc"?["comprimidos","frascos","ampollas","unidades","cajas","envases","blísteres","rollos","pares","litros"]:["unidades","comprimidos","ampollas","frascos","cajas","envases","blísteres","rollos","pares","litros"]).map(u=>el("option",{value:u},u)))),
    esV?el("label",{class:"full",id:"l-varlab",hidden:!VAR_VAC[d.vacuna]},"Presentación (pediátrica, adulto, adyuvantada)",el("select",{id:"l-var"},[el("option",{value:""},"— elegir —"),...((VAR_VAC[d.vacuna])||[]).map(v=>el("option",{value:v,selected:d.var===v},v))])):null,
    el("label",{},"Número de lote",el("input",{id:"l-lote",required:esV,value:d.lote,autocapitalize:"characters",readonly:!nuevo})),
    el("label",{},"Vencimiento",el("input",{id:"l-vence",type:"date",required:esV,value:d.vence})),
    esV||!nuevo?null:el("label",{class:"check full"},el("input",{id:"l-sinlote",type:"checkbox",onchange:e=>{ const x=e.target.checked; form.querySelector("#l-lote").disabled=x; form.querySelector("#l-vence").disabled=x; }}),"Sin lote (termos, planillas, cosas que no traen lote)"),
    nuevo? el("label",{},esV?"Dosis recibidas":"Cantidad recibida",el("input",{id:"l-cant",type:"number",min:1,required:true,inputmode:"numeric"})):null,
    nuevo? el("label",{},"Fecha de ingreso",el("input",{id:"l-fecha",type:"date",value:iso(hoy),max:iso(hoy)})):null,
    el("div",{class:"full toolbar"},el("button",{class:"btn",type:"submit"},nuevo?"Guardar":"Guardar cambios")));
  { const vs=form.querySelector("#l-vacuna"), vl=form.querySelector("#l-var"), lab=form.querySelector("#l-varlab"); if(esV&&vs&&vl&&nuevo) vs.addEventListener("change",()=>{ const o=VAR_VAC[vs.value]||[]; vl.replaceChildren(el("option",{value:""},"— elegir —"),...o.map(v=>el("option",{value:v},v))); lab.hidden=!o.length; }); }
  form.addEventListener("submit",e=>{ e.preventDefault();
    if(nuevo){ const lote=form.querySelector("#l-lote").value.trim().toUpperCase(); const vac=form.querySelector("#l-vacuna").value.trim(); const sl=form.querySelector("#l-sinlote"); const sinLote=!!(sl&&sl.checked);
      if(!sinLote&&(!lote||!form.querySelector("#l-vence").value)){ toast("Falta el lote o el vencimiento. Si no tiene, tildá «Sin lote»."); return; }
      if(!vac){toast("Poné el nombre");return;}
      const cant=parseInt(form.querySelector("#l-cant").value,10); if(!(cant>0)){toast("Poné la cantidad");return;}
      const fi=form.querySelector("#l-fecha").value||iso(hoy);
      const ex=S.lotes.find(x=>catStock(x)===cat&&norm(x.vacuna)===norm(vac)&&x.lote===lote);
      if(ex){ ex.movs.push(sello({tipo:"ingreso",cant,fecha:fi})); toast("Se sumaron "+cant+" al que ya estaba"); }
      else { const vsel=form.querySelector("#l-var"); const vr=vsel&&!form.querySelector("#l-varlab").hidden?vsel.value:""; if(esV&&VAR_VAC[vac]&&!vr){ toast("Elegí la presentación (pediátrica, adulto…)"); return; }
      const o={var:vr||undefined,creado:d.creado,sinLote:sinLote||undefined,id:d.id,categoria:cat,vacuna:vac,lote,vence:form.querySelector("#l-vence").value,desde:fi,movs:[sello({tipo:"ingreso",cant,fecha:fi})]}; if(!esV){ const u=form.querySelector("#l-unidad"); o.unidad=u?u.value:"unidades"; } Almacen.save("lotes",o); toast("Cargado"); }
    } else { d.vence=form.querySelector("#l-vence").value; const vsel=form.querySelector("#l-var"); if(vsel&&VAR_VAC[d.vacuna]) d.var=vsel.value||undefined; toast("Guardado"); }
    save(); abrirStock(cat); });
  const c=el("div",{style:"display:flex;flex-direction:column;gap:14px"},form);
  if(!nuevo){
    c.append(el("div",{class:"card"},el("h3",{},"Stock actual: "+st.stock+" "+un),el("p",{class:"small muted"},"Ingresaron "+st.ingresos+(esV?", se aplicaron "+st.usadas+" (registradas con este lote), bajas "+st.bajas+".":", salidas "+st.bajas+".")),
      el("div",{class:"toolbar"},el("button",{class:"btn ghost sm",onclick:()=>movLote(d,"ingreso")},"Sumar"),el("button",{class:"btn danger sm",onclick:()=>movLote(d,"baja")},esV?"Dar de baja dosis":"Registrar salida"))));
    if(d.movs.length) c.append(el("div",{class:"card"},el("h3",{},"Movimientos"),el("div",{class:"tbl-wrap"},el("table",{},el("tr",{},["Fecha","Tipo","Cantidad","Motivo"].map(h=>el("th",{},h))),d.movs.slice().reverse().map(m=>el("tr",{},[fmt(m.fecha),m.tipo==="ingreso"?"Ingreso":(esV?"Baja":"Salida"),m.cant,m.motivo||""].map(x=>el("td",{},x)))))),
      el("div",{class:"toolbar"},el("button",{class:"btn danger sm",onclick:()=>{ if(st.usadas){toast("No se puede borrar: tiene aplicaciones registradas");return;} pedirPinAdmin(()=>{ Almacen.delete("lotes",d); abrirStock(cat); toast("Borrado (va a la papelera)"); },"Borrar"); }},"Borrar"))));
  }
  if(nuevo) form.prepend(botonFotoCampos(form,"Mejor para varios productos: usá «Cargar con foto o archivos» en la pestaña. Acá completo este ingreso."));
  abrirOverlay(nuevo?(esV?"Ingreso de lote":"Ingreso · "+(CATEGORIAS_STOCK.find(x=>x[0]===cat)||[])[1]):d.vacuna+(d.lote?" · "+d.lote:""),c);
}
function movLote(l,tipo){
  if(!soloAdmin("cambiar el stock")) return;
  const form=el("form",{class:"form card"},
    el("label",{},catStock(l)==="vacuna"?"Dosis":"Cantidad",el("input",{id:"m-cant",type:"number",min:1,required:true,inputmode:"numeric"})),
    el("label",{},"Fecha",el("input",{id:"m-fecha",type:"date",value:iso(hoy),max:iso(hoy)})),
    tipo==="baja"? el("label",{class:"full"},"Motivo",el("select",{id:"m-motivo"},(catStock(l)==="vacuna"?MOTIVOS_BAJA:MOTIVOS_SALIDA).map(m=>el("option",{value:m},m)))):null,
    el("div",{class:"full toolbar"},el("button",{class:"btn",type:"submit"},"Guardar")));
  form.addEventListener("submit",e=>{ e.preventDefault(); const cant=parseInt(form.querySelector("#m-cant").value,10); if(!(cant>0)) return;
    l.movs.push(sello({tipo,cant,fecha:form.querySelector("#m-fecha").value||iso(hoy),motivo:tipo==="baja"?form.querySelector("#m-motivo").value:""})); save(); toast(tipo==="baja"?"Salida registrada":"Sumado"); formLote(l); });
  abrirOverlay((tipo==="baja"?"Salida · ":"Sumar · ")+(l.lote||l.vacuna),form);
}
function exportarStockCat(cat){ exportarFilas((S.lotes||[]).filter(l=>catStock(l)===cat).map(l=>{const st=stockLote(l),e=estadoLote(l); return {Producto:l.vacuna,Unidad:l.unidad||"unidades",Lote:l.lote,Vencimiento:fmt(l.vence),Ingresaron:st.ingresos,Salidas:st.bajas,Stock:st.stock,Estado:e.t};}),"stock_"+cat+"_"+iso(hoy)); }
function exportarStock(){ exportarFilas((S.lotes||[]).filter(l=>catStock(l)==="vacuna").map(l=>{const st=stockLote(l),e=estadoLote(l); return {Vacuna:l.vacuna,Lote:l.lote,Vencimiento:fmt(l.vence),Ingresaron:st.ingresos,Aplicadas:st.usadas,Bajas:st.bajas,Stock:st.stock,Estado:e.t};}),"stock_vacunas_"+iso(hoy)); }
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
  const procesarStock=async fs=>{ if(!fs.length) return; const filas=[],avisos=[]; est.hidden=false;
    for(const f of fs){ try{ const r=await leerStockArchivo(f,m=>{ est.textContent=m; }); est.textContent="Leí "+f.name; filas.push(...r.filas); avisos.push(...r.avisos); if(!r.filas.length) avisos.push("No encontré lotes en "+f.name+". Para Excel necesito columnas «Vacuna», «Lote», «Vencimiento» y «Cantidad» (o «Stock»)."); }catch(err){ avisos.push("No pude leer "+f.name+": "+(err&&err.message||err)); } }
    est.hidden=true; revisarStock(filas,avisos); };
  const inp=el("input",{type:"file",multiple:true,hidden:true,accept:".xlsx,.xls,.csv,.docx,.pdf,.txt,image/*",onchange:e=>{ const fs=[...e.target.files]; e.target.value=""; procesarStock(fs); }});
  c.append(el("p",{},"Elegí uno o varios archivos: el remito en PDF (o Word o foto) y/o el Excel donde llevás el stock día a día. Yo leo vacuna, lote, vencimiento y cantidad, y antes de guardar vos revisás todo."),
    el("button",{class:"btn big",type:"button",onclick:()=>abrirCamaraGuia(f=>procesarStock([f]),m=>toast(m))},"📷 Sacar foto del remito con guía"),el("button",{class:"btn ghost",onclick:()=>inp.click()},"📥 Elegir archivos (PDF, Excel, Word, foto)"),inp,est,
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
    if(!ex){ ex={var:r.var||undefined,creado:Date.now(),id:uid(),categoria:"vacuna",vacuna:r.vac,lote:r.lote,vence:r.vence||"",desde:f,movs:[]}; S.lotes.push(ex); res.nuevos++; if(r.cant>0) ex.movs.push(sello({tipo:"ingreso",cant:r.cant,fecha:f,ref:r.ref||""})); return; }
    if(r.vence&&!ex.vence) ex.vence=r.vence; if(r.var&&!ex.var) ex.var=r.var;
    if(r.modo==="ajustar"){ const d=r.cant-stockLote(ex).stock; if(d>0) ex.movs.push(sello({tipo:"ingreso",cant:d,fecha:f,motivo:"Ajuste al stock del Excel",ref:r.ref||""})); else if(d<0) ex.movs.push(sello({tipo:"baja",cant:-d,fecha:f,motivo:"Otro",ref:r.ref||""})); if(d) res.ajustes++; }
    else if(r.cant>0){ ex.movs.push(sello({tipo:"ingreso",cant:r.cant,fecha:f,ref:r.ref||""})); res.sumas++; } });
  save(); return res; }


// ---- Importar el pedido oficial (Excel de pedido de medicamentos e insumos) ----
// Columnas: A código, B descripción, C concentración, D stock existente. Desde «AGUA DESTILADA» en adelante son insumos de enfermería.
function filasDePedido(A){
  let hi=A.findIndex(r=>r.some(c=>/stock existente/i.test(String(c))));
  if(hi<0) return [];
  const out=[]; let cat="medicamento";
  for(let i=hi+1;i<A.length;i++){ const r=A[i]; const cod=String(r[0]||"").trim(); let desc=String(r[1]||"").trim();
    if(!desc&&cod&&/[a-záéíóú]{4,}/i.test(cod)&&!/^[A-Z0-9.\-]{2,14}$/.test(cod)) desc=cod;
    if(!desc||/^firma/i.test(desc)) continue;
    if(/^agua destilada/i.test(desc)) cat="insumo";
    const st=numeroStock(r[3]); out.push({cat,nombre:desc.replace(/\s+/g," "),codigo:/^[A-Z0-9.\-]{2,14}$/.test(cod)?cod:"",stock:st}); }
  return out; }
// ---- Control y pedido mensual: ingreso, salida, saldo y cuánto pedir (a solicitar = consumo estimado − saldo) ----
const mesDe=()=>iso(hoy).slice(0,7);
function usadasEnFecha(l,desde,hasta){ if(catStock(l)!=="vacuna") return 0; let n=0; S.pacientes.forEach(p=>(p.historial||[]).forEach(h=>{ if(h.lote&&h.lote===l.lote&&vacDe(h.dosis)===l.vacuna&&(!l.desde||h.fecha>=l.desde)&&h.fecha>=desde&&h.fecha<=hasta) n++; })); return n; }
function resumenProductos(cat){ const mes=mesDe(), d90=iso(new Date(hoy.getTime()-90*86400000)), por={};
  (S.lotes||[]).filter(l=>catStock(l)===cat).forEach(l=>(por[nombreProd(l)]=por[nombreProd(l)]||[]).push(l));
  return Object.keys(por).sort((a,b)=>a.localeCompare(b)).map(nombre=>{ const ls=por[nombre]; let saldo=0,ing=0,bajMes=0,apMes=0,sal90=0,otras=0;
    ls.forEach(l=>{ const e=estadoLote(l); if(e.k!=="vencido") saldo+=Math.max(0,e.st);
      (l.movs||[]).forEach(m=>{ const f=m.fecha||""; if(m.tipo==="ingreso"&&f.startsWith(mes)) ing+=m.cant; if(m.tipo==="baja"){ if(f.startsWith(mes)){ bajMes+=m.cant; if(m.motivo!=="Consumo del mes") otras+=m.cant; } if(f>=d90) sal90+=m.cant; } });
      apMes+=usadasEnFecha(l,mes+"-01",mes+"-31"); sal90+=usadasEnFecha(l,d90,iso(hoy)); });
    const salMes=bajMes+apMes, auto=Math.round(sal90/3)||salMes, man=ls.find(l=>l.consumo!=null&&l.consumo!=="");
    const consumo=man?Number(man.consumo):auto; return {nombre,lotes:ls,codigo:(ls.find(l=>l.codigo)||{}).codigo||"",unidad:ls[0].unidad||(cat==="vacuna"?"dosis":"unidades"),saldo,ing,salMes,apMes,otras,auto,manual:!!man,consumo,pedir:Math.max(0,consumo-saldo)}; }); }
function setSalioMes(g,n){ const mes=mesDe(); g.lotes.forEach(l=>{ l.movs=(l.movs||[]).filter(m=>!(m.tipo==="baja"&&m.motivo==="Consumo del mes"&&(m.fecha||"").startsWith(mes))); });
  const cant=Math.max(0,n-g.otras-g.apMes); if(cant>0) g.lotes[0].movs.push(sello({tipo:"baja",cant,fecha:iso(hoy),motivo:"Consumo del mes"})); save(); }
function setConsumo(g,n){ g.lotes.forEach(l=>{ if(n==null) delete l.consumo; else l.consumo=n; }); save(); }
function filasPedido(cat){ return resumenProductos(cat).map(g=>cat==="tbc"?{"Descripción":g.nombre,"Total mensual":g.consumo,"Stock del servicio":g.saldo,"Total a solicitar":g.pedir}:{"Codificación":g.codigo,"Descripción":g.nombre,"Stock existente al día del pedido":g.saldo,"Consumo estimado mensual":g.consumo,"Cantidad solicitada":g.pedir,"Alerta":""}); }
// Excel del pedido con el mismo formato del formulario oficial (Primer Nivel): primero medicamentos y después insumos.
async function exportarPedidoOficial(){
  try{ await cargarXLSX(); }catch(e){} if(!window.XLSX){ toast("No pude armar el Excel en este celular"); return; }
  const grupos=[...resumenProductos("medicamento"),...resumenProductos("insumo")]; const usados=new Set();
  const buscar=(cod,nom)=>grupos.find(g=>!usados.has(g)&&((cod&&g.codigo&&g.codigo.toUpperCase()===String(cod).toUpperCase())||norm(g.nombre)===norm(nom)));
  const filas=CATALOGO_PEDIDO.map(([cod,nom,conc])=>{ const g=buscar(cod,nom); if(g) usados.add(g); return [cod,nom,conc,g?g.saldo:"",g?g.consumo:"",g&&g.pedir?g.pedir:"",""]; });
  grupos.filter(g=>!usados.has(g)).forEach(g=>filas.push([g.codigo,g.nombre,"",g.saldo,g.consumo,g.pedir||"","(no está en el listado oficial)"]));
  const A=[[],[],[],[],[],[],[],["AREA OPERATIVA","ZONA","EFECTOR","","NOMBRE"],["PRIMER NIVEL","NODO CASTAÑARES","C.S.Nº",41],["Fecha  de pedido: ",new Date(hoy.getFullYear(),hoy.getMonth(),hoy.getDate()),"","","","Mensual"],["","","","Este color alerta cuando la cantidad solicitada supera al stock y consumo estimado"],[],[],[],
    ["Codificación","Descripcion codificación","Concentración-C/receta y sticker (*)","Stock existente al día del pedido","Consumo estimado mensual","Cantidad Solicitada (unidades)","Alerta","1º ENTREGA","2º ENTREGA","OBSERVACIONES"]];
  A[0][7]="Inicio: 01/10/2020"; A[1][7]="Revisión: 007 - 14/08/2023"; A[2][7]="Instructivo Código II-001"; A[3][0]="Formulario Oficial para la provision de insumos para Primer Nivel de Atención"; A[5][0]="Recuerde que este pedido debe entregarse junto con el Formulario B de Remediar cuando corresponda";
  filas.forEach(f=>{ const n=A.length+1; A.push([f[0],f[1],f[2],f[3],f[4],f[5],f[5]!==""&&f[4]!==""&&f[3]!==""&&f[5]>(f[4]-f[3])?"SI":f[6]]); });
  const ws=XLSX.utils.aoa_to_sheet(A,{cellDates:true}); ws["!cols"]=[{wch:15},{wch:49},{wch:12},{wch:9},{wch:9},{wch:9},{wch:5},{wch:9},{wch:9},{wch:14}];
  const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,"PRIMER NIVEL");
  guardarArchivo("pedido_medicamentos_insumos_"+mesDe()+".xlsx",new Blob([XLSX.write(wb,{bookType:"xlsx",type:"array",cellDates:true})],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}));
  toast("Excel armado con el formato del formulario oficial"); }

// ---- F4 (vacunas y solventes, gammaglobulinas, descartables): Excel prolijo con las mismas secciones del formulario ----
const F4_VAC=[["BCG",/^bcg/i],["HEPATITIS B 100ug (Pediátrica)",/hepatitis b.*pedi/i],["PENTAVALENTE",/qu[ií]ntuple|pentavalente/i],["ROTAVIRUS",/rotavirus/i],["SALK",/salk|ipv/i],["NEUMOCÓCICA 20",/neumococo conjugada/i],["MENINGOCÓCICA A+C+Y+W135",/acwy/i],["HEPATITIS A PEDIÁTRICA",/hepatitis a.*pedi/i],["HEPATITIS B (ADULTO)",/hepatitis b.*adulto/i],["HEPATITIS A ADULTO",/hepatitis a.*adulto/i],["SRP (TRIPLE VIRAL)",/triple viral/i],["VARICELA",/varicela/i],["ANTIAMARÍLICA",/fiebre amarilla/i],["DPT (TRIPLE BACTERIANA)",/celular \(dtp\)/i],["dTpa (TRIPLE BACTERIANA ACELULAR)",/dtpa/i],["VPH",/^vph/i],["dTa (DOBLE ADULTO)",/doble adultos/i],["DOBLE VIRAL",/doble viral/i],["GRIPE PEDIÁTRICA",/antigripal.*pedi/i],["GRIPE ADULTO",/antigripal.*adulto/i],["GRIPE ADYUVANTADA",/antigripal.*adyuv/i],["ANTIRRÁBICA HUMANA",/antirr/i],["VIRUS SINCICIAL RESPIRATORIO (VSR)",/vsr/i],["DENGUE",/dengue/i],["COVID-19",/covid/i]];
const F4_SOLV=[["BCG - SOLVENTE",/bcg/i],["SRP (TRIPLE VIRAL) - SOLVENTE",/triple viral|srp/i],["SOLVENTE VARICELA",/varicela/i],["ANTIAMARÍLICA - SOLVENTE",/amar[ií]lica|fiebre amarilla/i],["SOLVENTE DOBLE VIRAL",/doble viral/i],["ANTIRRÁBICA HUMANA - SOLVENTE",/antirr/i],["HAEMOPHILUS B (Hib) - SOLVENTE",/hib|haemophilus/i]];
const F4_DESC=[["JERINGA 27G con agujas",/27\s*g/i],["JERINGA 25G con agujas",/25\s*g/i],["JERINGA 23G con agujas",/23\s*g/i],["DESCARTADORES DE 2,2 LTS",/descart\w*.*2[,.]?2/i],["DESCARTADORES DE 4 LTS",/descart\w*.*\b4\b/i],["PAQUETES FRÍOS",/paquetes? fr/i],["TERMOS DE 23 LTS",/termo.*23/i],["TERMOS CHICOS",/termo(?!.*23)(?!metro)/i],["TERMÓMETROS DE ALCOHOL",/term[oó]metro.*alcohol/i],["TERMÓMETRO DIGITAL",/term[oó]metro.*digital/i],["PLANILLA NOMIVAC",/planilla/i],["CERTIFICADOS DE VACUNAS",/certificado/i]];
function filasF4(){ const gv=resumenProductos("vacuna"), gi=resumenProductos("insumo"); const out={vac:[],gam:[],desc:[]}; const usados=new Set();
  const suma=(gs)=>gs.reduce((a,g)=>({saldo:a.saldo+g.saldo,pedir:a.pedir+g.pedir,ap:a.ap+g.apMes}),{saldo:0,pedir:0,ap:0});
  F4_VAC.forEach(([n,re,obs])=>{ const gs=gv.filter(g=>re.test(g.nombre)); gs.forEach(g=>usados.add(g)); const t=suma(gs); out.vac.push({n,stock:gs.length?t.saldo:"",pedir:gs.length?t.pedir:"",reg:gs.length?t.ap:"",obs:gs.length?(obs||""):"sin cargar en la app"}); });
  F4_SOLV.forEach(([n,re])=>{ const gs=gi.filter(g=>/solvente|diluyente/i.test(g.nombre)&&re.test(g.nombre)); const t=suma(gs); out.vac.push({n,stock:gs.length?t.saldo:"",pedir:gs.length?t.pedir:"",reg:"",obs:gs.length?"":"sin cargar en la app"}); });
  gv.filter(g=>!usados.has(g)).forEach(g=>out.vac.push({n:g.nombre.toUpperCase(),stock:g.saldo,pedir:g.pedir,reg:g.apMes,obs:/hepatitis|antigripal/i.test(g.nombre)&&!/·/.test(g.nombre)?"Falta elegir la presentación (pediátrica/adulto) en el lote":"(no está en el formulario)"}));
  ["GAMMA GLOBULINA ANTIRRÁBICA","GAMMA ANTITETÁNICA","GAMMA VARICELA ZÓSTER","GAMMA HEPATITIS B"].forEach(n=>{ const gs=[...gv,...gi,...resumenProductos("medicamento")].filter(g=>norm(g.nombre).includes(norm(n.replace("GAMMA ","").replace("GLOBULINA ","")))&&/gamma|inmunoglobulina/i.test(g.nombre)); const t=suma(gs); out.gam.push({n,stock:gs.length?t.saldo:"",pedir:gs.length?t.pedir:"",obs:gs.length?"":"sin cargar en la app"}); });
  F4_DESC.forEach(([n,re])=>{ const gs=gi.filter(g=>re.test(g.nombre)&&!/solvente/i.test(g.nombre)); const t=suma(gs); out.desc.push({n,stock:gs.length?t.saldo:"",pedir:gs.length?t.pedir:"",obs:gs.length?"":"sin cargar en la app"}); });
  return out; }
async function exportarF4(){ try{ await cargarXLSX(); }catch(e){} if(!window.XLSX){ toast("No pude armar el Excel en este celular"); return; }
  const f=filasF4(); const mes=["ENERO","FEBRERO","MARZO","ABRIL","MAYO","JUNIO","JULIO","AGOSTO","SEPTIEMBRE","OCTUBRE","NOVIEMBRE","DICIEMBRE"][hoy.getMonth()];
  const A=[["F4 · PEDIDO DE VACUNAS, SOLVENTES Y DESCARTABLES"],["ESTABLECIMIENTO:",(S.ajustes.establecimiento||"CENTRO DE SALUD N° 41"),"","PEDIDO CORRESPONDIENTE AL MES DE:",mes,"AÑO:",hoy.getFullYear()],[],
    ["B-1 VACUNAS Y SOLVENTES","B-2 DOSIS EN STOCK","B-3 DOSIS A SOLICITAR","B-4 DOSIS REG. EN SISTEMA (SISA NOMIVAC)","B-5 OBSERVACIONES"],...f.vac.map(r=>[r.n,r.stock,r.pedir,r.reg,r.obs]),[],
    ["C-1 GAMMAGLOBULINAS","C-2 DOSIS EN STOCK","C-3 DOSIS A SOLICITAR","","C-5 OBSERVACIONES"],...f.gam.map(r=>[r.n,r.stock,r.pedir,"",r.obs]),[],
    ["D-1 DESCARTABLES Y OTROS INSUMOS","D-2 STOCK","D-3 SOLICITUD","","D-4 OBSERVACIONES"],...f.desc.map(r=>[r.n,r.stock,r.pedir,"",r.obs]),[],
    ["FECHA SOLICITUD DEL PEDIDO",fmt(iso(hoy))],["FIRMA Y ACLARACIÓN DEL RESPONSABLE DEL PEDIDO",""]];
  const ws=XLSX.utils.aoa_to_sheet(A); ws["!cols"]=[{wch:42},{wch:18},{wch:20},{wch:34},{wch:44}]; const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,"F4");
  guardarArchivo("F4_pedido_"+mesDe()+".xlsx",new Blob([XLSX.write(wb,{bookType:"xlsx",type:"array"})],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})); toast("F4 armado: revisalo antes de mandarlo"); }
const PEDIDOS=[["primer","Primer Nivel · medicamentos e insumos"],["vacuna","F4 · vacunas y solventes"],["tbc","TBC · aparte"]];
function gruposPedido(cat){ return cat==="primer"?[...resumenProductos("medicamento"),...resumenProductos("insumo")]:resumenProductos(cat); }
function abrirPedido(cat){ if(typeof cat!=="string") cat=""; cat=(cat==="medicamento"||cat==="insumo")?"primer":(cat||(STOCK_CAT==="medicamento"||STOCK_CAT==="insumo"?"primer":STOCK_CAT));
  const c=el("div",{style:"display:flex;flex-direction:column;gap:12px"});
  c.append(el("div",{style:"display:grid;grid-template-columns:1fr 1fr;gap:8px"},PEDIDOS.map(([k,n])=>el("button",{class:"btn"+(k===cat?"":" ghost"),type:"button",onclick:()=>abrirPedido(k)},n))));
  const gs=gruposPedido(cat);
  c.append(el("p",{class:"small muted"},cat==="primer"?"Medicamentos e insumos van juntos en un solo pedido, como los manda el sistema. 1) Cargá los remitos. 2) Escribí cuánto salió este mes. 3) Yo calculo cuánto pedir: consumo estimado − saldo.":cat==="vacuna"?"Las salidas son las aplicaciones que registrás (más las bajas). Podés corregir el consumo estimado.":"1) Cargá los remitos con foto. 2) Escribí cuánto salió este mes. 3) Yo calculo el saldo y cuánto pedir: consumo estimado − saldo."+(cat==="tbc"?" En TBC escribí el total mensual de cada medicamento en «Consumo estimado».":"")));
  if(!gs.length){ c.append(el("div",{class:"card"},el("p",{},"Todavía no hay productos en esta categoría. Cargalos con un remito o con «+ Ingreso»."))); }
  else c.append(el("div",{class:"toolbar"},cat==="primer"?el("button",{class:"btn",onclick:exportarPedidoOficial},"Descargar pedido oficial (Excel)"):cat==="vacuna"?el("button",{class:"btn",onclick:exportarF4},"Descargar F4 (Excel)"):el("button",{class:"btn ghost sm",onclick:()=>exportarFilas(filasPedido(cat),"pedido_"+cat+"_"+mesDe())},cat==="tbc"?"Descargar pedido TBC (Excel)":"Descargar pedido en Excel"),el("button",{class:"btn ghost sm",onclick:()=>{ const t=gs.filter(g=>g.pedir>0).map(g=>g.nombre+": "+g.pedir).join("\n"); if(navigator.clipboard) navigator.clipboard.writeText(t||"Nada para pedir").then(()=>toast("Lista copiada")); }},"Copiar lo que hay que pedir")));
  gs.forEach(g=>{ const res=el("b",{style:"font-size:1.1rem"}); const chip=el("span",{class:"chip"});
    const pintar=()=>{ res.textContent="Pedir: "+g.pedir+" "+g.unidad; chip.className="chip "+(g.pedir>0?(g.saldo<=0?"bad":"warn"):"ok"); chip.textContent=g.pedir>0?(g.saldo<=0?"Sin stock":"Hay que pedir"):"Alcanza"; };
    const calc=()=>{ g.pedir=Math.max(0,g.consumo-g.saldo); pintar(); };
    const salio=cat==="vacuna"?el("div",{class:"small"},"Salieron este mes: "+g.salMes+" (automático)"):el("label",{class:"small"},"Salió este mes ",el("input",{type:"number",min:0,inputmode:"numeric",style:"width:90px",value:g.salMes,onchange:e=>{ if(!soloAdmin("cambiar el stock")){ e.target.value=g.salMes; return; } const n=Math.max(0,parseInt(e.target.value,10)||0); setSalioMes(g,n); abrirPedido(cat); }}));
    const cons=el("label",{class:"small"},"Consumo estimado (por mes) ",el("input",{type:"number",min:0,inputmode:"numeric",style:"width:90px",value:g.consumo,onchange:e=>{ const v=e.target.value.trim(); if(!soloAdmin("cambiar el stock")){ e.target.value=g.consumo; return; } if(v===""){ setConsumo(g,null); g.manual=false; g.consumo=g.auto; e.target.value=g.consumo; } else { g.consumo=Math.max(0,parseInt(v,10)||0); g.manual=true; setConsumo(g,g.consumo); } calc(); }}));
    pintar(); c.append(el("div",{class:"card",style:"display:flex;flex-direction:column;gap:6px"},el("div",{class:"name"},g.nombre),
      el("div",{class:"small muted"},"Entró este mes "+g.ing+" · Saldo "+g.saldo+" "+g.unidad+(g.manual?" · consumo cargado a mano":" · consumo = promedio de los últimos 3 meses")),
      salio,cons,el("div",{style:"display:flex;align-items:center;gap:10px;flex-wrap:wrap"},res,chip))); });
  c.prepend(btnDocs("stock")); abrirOverlay("Pedido mensual · "+(PEDIDOS.find(x=>x[0]===cat)||[])[1],c); }

// Lectura de remitos, listas y pedidos de medicamentos/insumos: foto, captura, PDF, Word, texto o Excel.
function filasProductoDeTexto(t,cat,ref){ const out=[],vistos=new Set();
  t.split(/\n/).map(x=>x.trim()).filter(Boolean).forEach(L=>{
    if(!/[A-Za-zÁÉÍÓÚáéíóúÑñ]{4,}/.test(L)||/^(total|firma|fecha|remito|pedido|p[aá]gina|hoja|c\.?s\.?|efector|zona|area|stock|cantidad|descripci)/i.test(L)||L.length<5) return;
    let vence=""; let m=/(?:vto|venc\w*|vence|expira\w*)\.?\s*[:\-]?\s*(\d{1,2}[\/\-.]\d{2,4}(?:[\/\-.]\d{2,4})?)/i.exec(L); if(m) vence=venceDesde(m[1]);
    let lote=""; m=/lote\s*(?:n[°ºo.]*)?\s*[:\-]?\s*([A-Za-z0-9][A-Za-z0-9\-\/]{2,})/i.exec(L); if(m) lote=m[1].toUpperCase();
    let cant=0; m=/(?:cantidad|cant\.?|stock)\s*[:\-]?\s*(\d[\d.]*)/i.exec(L)||/(\d[\d.]*)\s*(?:unid\w*|u\b|comp\w*|amp\w*|frascos?|cajas?|env\w*|pares?|rollos?)\s*$/i.exec(L);
    let nombre=L.replace(/(?:vto|venc\w*|vence|expira\w*)\.?\s*[:\-]?\s*\d{1,2}[\/\-.]\d{2,4}(?:[\/\-.]\d{2,4})?/ig,"").replace(/lote\s*(?:n[°ºo.]*)?\s*[:\-]?\s*[A-Za-z0-9][A-Za-z0-9\-\/]{2,}/ig,"");
    if(m){ cant=numeroStock(m[1]); nombre=nombre.replace(m[0],""); }
    else { const mm=/^(.*?[A-Za-zñÑ\)])[\s:.\-x×|;]+(\d{1,6})\s*$/.exec(nombre.trim())||/^(.*\S)\s{2,}(\d{1,6})\s*$/.exec(nombre.trim()); if(mm){ nombre=mm[1]; cant=parseInt(mm[2],10); } }
    nombre=nombre.replace(/^[\s\d.\-)·•*]+(?=[A-Za-zÁÉÍÓÚ])/,"").replace(/[\s|;:\-–]+$/,"").replace(/\s+/g," ").trim();
    if(nombre.length<4) return; const k=norm(nombre)+"|"+lote; if(vistos.has(k)) return; vistos.add(k);
    out.push({cat,nombre,codigo:"",stock:cant,lote,vence,modo:"sumar",nota:cant?"":"no encontré la cantidad",ref}); });
  return out; }
function filasProductoDeTabla(A,cat,ref){
  const K={nombre:["producto","descripcion","descripcion codificacion","insumo","medicamento","articulo","detalle","nombre"],stock:["stock","stock existente","existencia","saldo"],cant:["cantidad","cant","ingreso","recibido","cantidad solicitada"],lote:["lote","nro lote","n lote"],vence:["vencimiento","vence","vto","fecha de vencimiento"]};
  for(let i=0;i<Math.min(A.length,25);i++){ const r=A[i].map(x=>norm(String(x))); const m={}; Object.entries(K).forEach(([k,al])=>{ const j=r.findIndex(h=>h&&al.some(a=>h===a||h.startsWith(a+" "))); if(j>=0) m[k]=j; });
    if(m.nombre!=null&&(m.stock!=null||m.cant!=null)){ const out=[];
      A.slice(i+1).forEach(x=>{ const nm=String(x[m.nombre]||"").trim(); if(!nm||/^firma/i.test(nm)) return; const useS=m.stock!=null&&x[m.stock]!==""; const v=useS?x[m.stock]:(m.cant!=null?x[m.cant]:""); if(v===""||v==null) return;
        out.push({cat,nombre:nm.replace(/\s+/g," "),codigo:"",stock:numeroStock(v),lote:m.lote!=null?String(x[m.lote]||"").trim().toUpperCase():"",vence:m.vence!=null?venceDesde(x[m.vence]):"",modo:useS?"ajustar":"sumar",nota:"",ref}); });
      return out; } }
  return null; }
// ---- Remitos de OCASA (vacunas, medicamentos, TBC e insumos): se reparten solos por categoría ----
const RE_COD_STOCK=/\b[A-Z][A-Z0-9]{2,8}\.\d{1,3}\b/;
function codigoRemito(t){ const m=RE_COD_STOCK.exec(String(t).toUpperCase()); return m?m[0].replace(/^([A-Z])O(\d)/,"$10$2").replace(/^([A-Z]\d{2}[A-Z]{2})([O])(\d)/,"$10$3"):""; }
function catDeProductoRemito(cod,nombre){ const n=norm(nombre), c=String(cod||"").toUpperCase().replace(/O/g,"0").replace(/Z/g,"2");
  if(/solvente|diluyente|jeringa|aguja|descart|cortopunz/.test(n)) return "insumo";
  if(/^J07/.test(c)||/^JO7/.test(String(cod||"").toUpperCase())||/\bvacuna\b|\bvac\b|antigripal/.test(n)) return "vacuna";
  if(/^J04/.test(c)||/isoniazida|rifampicina|pirazinamida|etambutol|rifapentina|estreptomicina|bedaquilina/.test(n)) return "tbc";
  if(/^N?I?R\d?C\d/.test(c)||/^NI\.?R|^IR\d|^FA\./.test(c)) return "insumo";
  if(/^V07/.test(c)) return "insumo";
  if(/^[A-Z]\d{2}[A-Z]{2}\d{2}/.test(c)) return "medicamento";
  if(/vacuna|vac\b|antigripal|triple|sabin|hexavalente|pentavalente|neumo|hepatitis|dtp|covid|rotavirus|bcg|hpv/.test(n)) return "vacuna";
  if(/gasa|guante|barbijo|algodon|tira|lanceta|alcohol|apositos?|venda|sonda|tubo|jabon|termometro|cinta|bolsa/.test(n)) return "insumo";
  return "medicamento"; }
function filasRemitoOCASA(texto,ref){
  const L=String(texto||"").split(/\n/).map(x=>x.replace(/\s+/g," ").trim()).filter(Boolean);
  if(!/ocasa|courier|remitimos a ud/i.test(texto)) return [];
  const RT=/(\d{1,5})\s+((?=[A-Za-z0-9\-\/]*\d)[A-Za-z0-9][A-Za-z0-9\-\/]{2,})\s+(\d{2}[.\/]\d{2}[.\/]\d{4})/, RT2=/((?=[A-Za-z0-9\-\/]*\d)[A-Za-z0-9][A-Za-z0-9\-\/]{3,})\s+(\d{2}[.\/]\d{2}[.\/]\d{4})/;
  const FIN=/valor declarado|observaciones|ref it|hoja n|cai n|firma|aclaraci|recibe|entrega \(|organizaci|r\.?n\.?p|echeverria|documento no|conforme|^i\.?v\.?a|c\.?u\.?i\.?t/i, SKIP=/fecha de (emisi|vto)|emisi.n|cai\b/i;
  let ini=L.findIndex(x=>/vencimiento/i.test(x)); const trip=[];
  L.forEach((x,i)=>{ if(SKIP.test(x)||(ini>=0&&i<=ini&&!RT.test(x))) return; let m=RT.exec(x),qty=0,lote="",fe=""; if(m){ qty=parseInt(m[1],10); lote=m[2]; fe=m[3]; } else if((m=RT2.exec(x))){ lote=m[1]; fe=m[2]; } else return; trip.push({i,qty,lote:lote.toUpperCase(),fe,resto:x.replace(m[0],"")}); });
  const out=[];
  trip.forEach((t,k)=>{ const sig=k+1<trip.length?trip[k+1].i:L.length; const bloque=[t.resto];
    const tieneNombre=/[A-Za-z]{4,}/.test(t.resto.replace(/\b(N\/?A|NIA|NA|triplcado)\b/ig,""));
    for(let j=t.i+1;j<sig&&bloque.length<5;j++){ if(FIN.test(L[j])) break; if(!tieneNombre||!codigoRemito(L[j])||!codigoRemito(t.resto)) bloque.push(L[j]); else break; }
    let txt=bloque.join(" ").replace(/\b(N\/?A|NIA|NA|TRIPLCADO|OBSERVACIONES)\b/ig," ").replace(/^\s*\d{8}\s+/,"").replace(/\s\d{8}\s/g," ");
    const cod=codigoRemito(txt); let nombre=txt; if(cod){ const m2=RE_COD_STOCK.exec(txt.toUpperCase()); if(m2) nombre=txt.slice(m2.index+m2[0].length); }
    nombre=nombre.replace(/[|!\\]/g," ").replace(/\/\s*/g," ").replace(/\s+/g," ").trim().replace(/^[\s\-.:]+|[\s\-.:]+$/g,"");
    if(nombre.length<3) return; const cat=catDeProductoRemito(cod,nombre);
    const fe=venceDesde(t.fe.replace(/\./g,"/"))||"";
    let nom=nombre, nota=t.qty?"":"no encontré la cantidad";
    if(cat==="vacuna"){ const rv=vacDeTextoStock(norm(nombre)); if(rv.vac) nom=rv.vac; else nota=(nota?nota+"; ":"")+"elegí la vacuna"; }
    out.push({cat,nombre:nom,detalle:nombre,codigo:cod,stock:t.qty,lote:t.lote,vence:fe,modo:"sumar",nota,ref}); });
  return out; }

function filasDeTextoProductos(t,cat,nom){ const r=filasRemitoOCASA(t,nom); if(r.length) return r;
  if(cat==='vacuna') return filasStockDeTexto(t,nom).map(x=>({cat:'vacuna',nombre:x.vac,codigo:'',stock:x.cant,lote:x.lote,vence:x.vence,modo:'sumar',nota:x.nota||'',ref:nom}));
  return filasProductoDeTexto(t,cat,nom); }
async function leerProductosArchivo(file,cat,prog){ const nom=file.name||"archivo"; const ext=(nom.split(".").pop()||"").toLowerCase(); const res={filas:[],avisos:[]};
  if(/^image\//.test(file.type)||/^(jpe?g|png|webp|heic)$/.test(ext)){ prog("Leyendo la foto…"); const cv=await imagenACanvas(file); res.filas=filasDeTextoProductos(await ocrDe(cv),cat,nom); res.avisos.push("Leí la foto con el lector de imágenes: revisá bien nombres y cantidades."); return res; }
  if(ext==="pdf"){ const r=await textoDePDF(file,prog); if(r.ocr) res.avisos.push("El PDF era una imagen: lo leí con el lector de imágenes, revisalo bien."); res.filas=filasDeTextoProductos(r.texto,cat,nom); return res; }
  if(ext==="docx"){ res.filas=filasDeTextoProductos(await textoDeDocx(file),cat,nom); return res; }
  if(ext==="txt"){ res.filas=filasDeTextoProductos(await file.text(),cat,nom); return res; }
  if(/^(xlsx|xls|csv)$/.test(ext)){ await cargarXLSX(); const u8=new Uint8Array(await file.arrayBuffer()); let wb; if(ext==="csv"){ let tx; try{ tx=new TextDecoder("utf-8",{fatal:true}).decode(u8); }catch(_){ tx=new TextDecoder("windows-1252").decode(u8); } wb=XLSX.read(tx,{type:"string",cellDates:true}); } else wb=XLSX.read(u8,{type:"array",cellDates:true});
    for(const sn of wb.SheetNames){ arreglarRango(wb.Sheets[sn]); const A=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:"",raw:true}); let f=filasDePedido(A); if(f.length){ f.forEach(x=>{ x.modo="ajustar"; x.lote=""; x.vence=""; x.ref=nom; x.compacto=true; if(cat!=="medicamento"&&cat!=="insumo") x.cat=cat; }); res.avisos.push("Reconocí el Excel de pedido: el «Stock existente» queda como stock de cada producto."); } else if(cat==="vacuna"){ f=(filasStockDeTabla(A,nom)||[]).map(x=>({cat:"vacuna",nombre:x.vac,codigo:"",stock:x.cant,lote:x.lote,vence:x.vence,modo:x.modo,nota:x.nota||"",ref:nom})); } else f=filasProductoDeTabla(A,cat,nom)||[]; res.filas.push(...f); }
    return res; }
  res.avisos.push("No sé leer archivos «."+ext+"». Probá con Excel, PDF, Word o una foto."); return res; }
function importarPedido(cat){
  if(!soloAdmin("cambiar el stock")) return; cat=cat||"medicamento";
  const cola=[]; const est=el("div",{class:"note",hidden:true}); const lista=el("div",{class:"list"}); const btn=el("button",{class:"btn big",hidden:true});
  const pintar=()=>{ lista.replaceChildren(); cola.forEach((f,i)=>lista.append(el("div",{class:"row"},el("div",{class:"main"},el("div",{class:"name"},f.name||"foto")),el("button",{class:"btn ghost sm",type:"button",onclick:()=>{ cola.splice(i,1); pintar(); }},"✕")))); btn.hidden=!cola.length; btn.textContent="▶ Enviar todo ("+cola.length+")"; };
  const sumar=fs=>{ cola.push(...fs); pintar(); };
  const inp=el("input",{type:"file",multiple:true,hidden:true,accept:".xlsx,.xls,.csv,.docx,.pdf,.txt,image/*",onchange:e=>{ const fs=[...e.target.files]; e.target.value=""; sumar(fs); }});
  btn.onclick=async()=>{ const filas=[],avisos=[]; est.hidden=false; for(const f of cola){ try{ const r=await leerProductosArchivo(f,cat,m=>{ est.textContent=m; }); filas.push(...r.filas); avisos.push(...r.avisos); if(!r.filas.length) avisos.push("No encontré productos en "+(f.name||"la foto")+"."); }catch(err){ avisos.push("No pude leer "+(f.name||"la foto")+": "+(err&&err.message||err)); } }
    est.hidden=true; revisarPedido(filas,avisos,cat); };
  const nom=(CATEGORIAS_STOCK.find(x=>x[0]===cat)||[])[1]||"";
  abrirOverlay("Cargar con foto o archivos · "+nom,el("div",{style:"display:flex;flex-direction:column;gap:12px"},
    el("p",{},"Sacá fotos, hacé capturas o elegí archivos (PDF, Word, Excel, foto): podés ir sumando varios a la cola y después tocar «Enviar todo». Antes de guardar revisás cada producto."),
    el("button",{class:"btn big",type:"button",onclick:()=>abrirCamaraGuia(f=>sumar([f]),m=>toast(m))},"📷 Sacar foto con guía"),el("button",{class:"btn ghost",type:"button",onclick:()=>inp.click()},"📥 Elegir archivos o capturas"),inp,lista,btn,est,
    el("p",{class:"small muted"},"El Excel oficial de pedido se reconoce solo. Los archivos se leen en el celular, no se suben a ningún lado.")));
}
function revisarPedido(filas,avisos,catBase){
  S.lotes=S.lotes||[]; avisos=avisos||[]; let conCero=false; const detalle=!filas.some(r=>r.compacto);
  filas.forEach(r=>{ r.on=detalle||r.stock>0; });
  const c=el("div",{style:"display:flex;flex-direction:column;gap:10px"});
  if(avisos.length) c.append(el("div",{class:"note"},avisos.map(a=>el("div",{},a))));
  if(!filas.length){ c.append(el("button",{class:"btn",onclick:()=>importarPedido(catBase)},"Probar con otro archivo")); abrirOverlay("Cargar productos",c); return; }
  const resumen=el("p",{class:"small muted"}); const lista=el("div",{class:detalle?"":"list",style:detalle?"display:flex;flex-direction:column;gap:8px":""}); const btn=el("button",{class:"btn"});
  const visibles=()=>filas.filter(r=>detalle||conCero||r.stock>0);
  const cuenta=()=>{ btn.textContent="Guardar "+visibles().filter(r=>r.on).length+" productos"; };
  const pintar=()=>{ lista.replaceChildren(); const vis=visibles(); resumen.textContent=vis.length+" productos"+(detalle?"":(conCero?" (incluye los de stock 0)":" con stock"))+". Destildá los que no quieras.";
    vis.forEach(r=>{ const chk=el("input",{type:"checkbox",checked:r.on,onchange:e=>{ r.on=e.target.checked; cuenta(); }});
      if(!detalle){ lista.append(el("div",{class:"row",style:"align-items:center;gap:8px"},chk,el("div",{class:"main"},el("div",{class:"name"},r.nombre),el("div",{class:"small muted"},(CATEGORIAS_STOCK.find(x=>x[0]===r.cat)||[])[1]+(r.codigo?" · "+r.codigo:""))),el("input",{type:"number",min:0,value:r.stock,style:"width:80px",inputmode:"numeric",onchange:e=>{ r.stock=parseInt(e.target.value,10)||0; }}))); return; }
      lista.append(el("div",{class:"card",style:"display:flex;flex-direction:column;gap:6px"},el("label",{class:"check"},chk,el("b",{},"Producto"),r.nota?el("span",{class:"small muted"}," · "+r.nota):null),
        el("div",{class:"form"},
          r.cat==="vacuna"? el("label",{class:"full"},"Vacuna",el("select",{onchange:e=>{ r.nombre=e.target.value; }},[el("option",{value:""},"— elegir —"),...VACUNAS.map(v=>el("option",{value:v,selected:r.nombre===v},v))])):el("label",{class:"full"},"Nombre",el("input",{value:r.nombre,onchange:e=>{ r.nombre=e.target.value.trim(); }})),r.detalle&&r.cat==="vacuna"?el("p",{class:"small muted full"},"El remito dice: "+r.detalle):null,
          r.cat==="vacuna"&&VAR_VAC[r.nombre]?el("label",{class:"full"},"Presentación",el("select",{onchange:e=>{ r.var=e.target.value; }},[el("option",{value:""},"— elegir —"),...VAR_VAC[r.nombre].map(v=>el("option",{value:v,selected:(r.var||varDeTexto(r.nombre,r.detalle))===v},v))])):null,
          el("label",{},"Categoría",el("select",{onchange:e=>{ r.cat=e.target.value; pintar(); }},CATEGORIAS_STOCK.map(([k,n])=>el("option",{value:k,selected:r.cat===k},n)))),
          el("label",{},"Cantidad",el("input",{type:"number",min:0,inputmode:"numeric",value:r.stock,onchange:e=>{ r.stock=parseInt(e.target.value,10)||0; }})),
          el("label",{},"Lote",el("input",{value:r.lote||"",autocapitalize:"characters",onchange:e=>{ r.lote=e.target.value.trim().toUpperCase(); }})),
          el("label",{},"Vencimiento",el("input",{type:"date",value:r.vence||"",onchange:e=>{ r.vence=e.target.value; }})),
          el("label",{class:"check full"},el("input",{type:"checkbox",checked:!!r.sinLote,onchange:e=>{ r.sinLote=e.target.checked; }}),"Sin lote (no trae lote ni vencimiento)"),
          el("label",{class:"full"},"Qué hago con esa cantidad",el("select",{onchange:e=>{ r.modo=e.target.value; }},[["sumar","Sumarla al stock (ingreso)"],["ajustar","Dejar el stock en esa cantidad"]].map(o=>el("option",{value:o[0],selected:(r.modo||"sumar")===o[0]},o[1]))))))); });
    cuenta(); };
  if(!detalle) c.append(el("label",{class:"check"},el("input",{type:"checkbox",onchange:e=>{ conCero=e.target.checked; filas.forEach(r=>{ if(r.stock===0) r.on=conCero; }); pintar(); }}),"Incluir también los de stock 0 (para tener la lista completa)"));
  c.append(resumen,lista,el("div",{class:"toolbar"},btn,el("button",{class:"btn ghost",onclick:()=>abrirStock()},"Cancelar")));
  btn.onclick=()=>{ const ok=visibles().filter(r=>r.on); if(!ok.length){ toast("No hay nada tildado"); return; } if(ok.some(r=>!r.nombre||(r.cat==="vacuna"&&!VACUNAS.includes(r.nombre)))){ toast("Falta el nombre o elegir la vacuna en alguna fila"); return; } if(ok.some(r=>r.cat==="vacuna"&&!r.lote)){ toast("Falta el lote en alguna vacuna"); return; } if(detalle&&ok.some(r=>r.cat==="vacuna"&&VAR_VAC[r.nombre]&&!(r.var||varDeTexto(r.nombre,r.detalle)))){ toast("Elegí la presentación (pediátrica, adulto…) en las vacunas que la tienen"); return; } if(detalle&&ok.some(r=>r.cat!=="vacuna"&&!r.sinLote&&(!r.lote||!r.vence))){ toast("Falta lote o vencimiento en algún producto. Si no tiene, tildá «Sin lote»."); return; } const res=aplicarPedido(ok); cerrarOverlay(); toast("Stock cargado: "+res.nuevos+" nuevos, "+res.ajustes+" con cambios"); abrirStock(ok[0].cat); };
  pintar(); abrirOverlay("Revisar productos ("+filas.length+")",c);
}
function aplicarPedido(rows){ const res={nuevos:0,ajustes:0};
  rows.forEach(r=>{ if(r.cat==="vacuna"){ const x=aplicarStock([{var:r.var||varDeTexto(r.nombre,r.detalle)||undefined,vac:r.nombre,lote:(r.lote||"").toUpperCase(),vence:r.vence||"",cant:r.stock,modo:r.modo||"sumar",ref:r.ref||""}]); res.nuevos+=x.nuevos; res.ajustes+=x.sumas+x.ajustes; return; } const f=iso(hoy), lote=(r.lote||"").toUpperCase(); let ex=S.lotes.find(x=>catStock(x)===r.cat&&norm(x.vacuna)===norm(r.nombre)&&(x.lote||"")===lote);
    if(!ex){ ex={creado:Date.now(),sinLote:r.sinLote||undefined,id:uid(),categoria:r.cat,vacuna:r.nombre,unidad:r.cat==="tbc"?"comprimidos":"unidades",codigo:r.codigo||"",lote,vence:r.vence||"",desde:f,movs:[]}; S.lotes.push(ex); res.nuevos++; if(r.stock>0) ex.movs.push(sello({tipo:"ingreso",cant:r.stock,fecha:f,motivo:r.modo==="ajustar"?"Stock cargado desde archivo":"",ref:r.ref||""})); return; }
    if(r.vence&&!ex.vence) ex.vence=r.vence;
    if(r.modo==="ajustar"){ const d=r.stock-stockLote(ex).stock; if(d>0) ex.movs.push(sello({tipo:"ingreso",cant:d,fecha:f,motivo:"Ajuste al stock del archivo",ref:r.ref||""})); else if(d<0) ex.movs.push(sello({tipo:"baja",cant:-d,fecha:f,motivo:"Otro",ref:r.ref||""})); if(d) res.ajustes++; }
    else if(r.stock>0){ ex.movs.push(sello({tipo:"ingreso",cant:r.stock,fecha:f,ref:r.ref||""})); res.ajustes++; } });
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


// ---- Planilla de stock: una fila por lote, con fuente y quién/cuándo lo cargó o cambió ----
function fmtTs(t){ if(!t) return ""; const d=new Date(t); const p=n=>String(n).padStart(2,"0"); return p(d.getDate())+"/"+p(d.getMonth()+1)+"/"+d.getFullYear()+" "+p(d.getHours())+":"+p(d.getMinutes()); }
function fuenteLote(l){ const ms=(l.movs||[]).filter(m=>m.tipo==="ingreso"); const refs=[...new Set(ms.map(m=>m.ref).filter(Boolean))]; if(refs.length) return refs.join(" · "); if(ms.some(m=>m.ts)) return "Carga a mano"; return "Anterior (sin dato de origen)"; }
function filasPlanilla(cat){ return (S.lotes||[]).filter(l=>!cat||catStock(l)===cat).map(l=>{ const st=stockLote(l), e=estadoLote(l); const ms=l.movs||[]; const ult=ms.filter(m=>m.ts).sort((a,b)=>b.ts-a.ts)[0];
  const nomCat=(CATEGORIAS_STOCK.find(x=>x[0]===catStock(l))||[])[1]||"";
  return {cat:catStock(l),Categoría:nomCat,Código:l.codigo||"",Producto:nombreProd(l),Unidad:catStock(l)==="vacuna"?"dosis":(l.unidad||"unidades"),Lote:l.lote||(l.sinLote?"Sin lote":""),Vencimiento:l.vence?fmt(l.vence):"",venceISO:l.vence||"",Ingresos:st.ingresos,Salidas:st.bajas+st.usadas,Saldo:st.stock,Estado:e.t,Fuente:fuenteLote(l),
    Creado:l.creado?fmtTs(l.creado):(l.desde?fmt(l.desde)+" (anterior)":""),Modificado:ult?fmtTs(ult.ts):(l.updated_at&&l.creado&&l.updated_at-l.creado>60000?fmtTs(l.updated_at):"")}; }); }
function filasMovimientos(cat){ const out=[]; (S.lotes||[]).filter(l=>!cat||catStock(l)===cat).forEach(l=>(l.movs||[]).forEach(m=>out.push({Fecha:m.fecha?fmt(m.fecha):"",Categoría:(CATEGORIAS_STOCK.find(x=>x[0]===catStock(l))||[])[1]||"",Producto:l.vacuna,Lote:l.lote||(l.sinLote?"Sin lote":""),Vencimiento:l.vence?fmt(l.vence):"",Tipo:m.tipo==="ingreso"?"Ingreso":"Salida",Cantidad:m.cant,Motivo:m.motivo||"",Fuente:m.tipo==="ingreso"?(m.ref||(m.ts?"Carga a mano":"Anterior (sin dato de origen)")):"",Registrado:m.ts?fmtTs(m.ts):"",_o:m.ts||0}))); out.sort((a,b)=>(b._o-a._o)); out.forEach(x=>delete x._o); return out; }
function sacarAux(fs){ return fs.map(x=>{ const o=Object.assign({},x); delete o.cat; delete o.venceISO; return o; }); }
let PLAN_CAT="", PLAN_BUSCA="", PLAN_ORD="producto";
function filasRemitos(cat){ const g={}; (S.lotes||[]).filter(l=>!cat||catStock(l)===cat).forEach(l=>(l.movs||[]).filter(m=>m.tipo==="ingreso"&&m.ref).forEach(m=>{ const k=m.ref; const x=g[k]=g[k]||{Remito:k,Fecha:m.fecha||"",Cargado:m.ts||0,Renglones:0,Unidades:0}; x.Renglones++; x.Unidades+=m.cant; if(m.fecha&&m.fecha>x.Fecha) x.Fecha=m.fecha; if(m.ts>x.Cargado) x.Cargado=m.ts; })); return Object.values(g).sort((a,b)=>b.Cargado-a.Cargado).map(x=>({Remito:x.Remito,Fecha:x.Fecha?fmt(x.Fecha):"",Renglones:x.Renglones,Unidades:x.Unidades,Cargado:x.Cargado?fmtTs(x.Cargado):""})); }
function abrirRemitos(){ const fs=filasRemitos(PLAN_CAT); abrirOverlay("Remitos cargados",el("div",{style:"display:flex;flex-direction:column;gap:10px"},
  fs.length?el("div",{class:"list"},fs.map(x=>el("div",{class:"row"},el("div",{class:"main"},el("div",{class:"name"},x.Remito),el("div",{class:"small muted"},x.Renglones+" renglones · "+x.Unidades+" unidades · ingreso "+x.Fecha+(x.Cargado?" · cargado "+x.Cargado:"")))))):el("p",{class:"muted"},"Todavía no hay remitos con nombre de archivo cargados."),
  el("div",{class:"toolbar"},fs.length?el("button",{class:"btn",type:"button",onclick:()=>exportarFilas(fs,"remitos_cargados_"+iso(hoy))},"Descargar en Excel"):null,el("button",{class:"btn ghost",type:"button",onclick:()=>abrirPlanilla()},"Volver a la planilla")))); }
function abrirPlanilla(cat){ if(typeof cat==="string") PLAN_CAT=cat;
  const c=el("div",{style:"display:flex;flex-direction:column;gap:10px"});
  const q=el("input",{type:"search",placeholder:"Buscar producto, lote o remito",value:PLAN_BUSCA,"aria-label":"Buscar"});
  const ord=el("select",{"aria-label":"Ordenar",onchange:e=>{ PLAN_ORD=e.target.value; pintar(); }},[["producto","Ordenar: producto"],["vence","Ordenar: vencimiento"],["saldo","Ordenar: saldo"],["creado","Ordenar: lo último cargado"]].map(o=>el("option",{value:o[0],selected:PLAN_ORD===o[0]},o[1])));
  const chips=el("div",{class:"chips"},[["","Todo"],...CATEGORIAS_STOCK].map(([k,n])=>el("button",{class:"btn sm"+(PLAN_CAT===k?"":" ghost"),type:"button",onclick:()=>abrirPlanilla(k)},n)));
  const tabla=el("div",{style:"overflow-x:auto"}); const cnt=el("p",{class:"small muted"});
  const COLS=["Categoría","Producto","Lote","Vencimiento","Ingresos","Salidas","Saldo","Estado","Fuente","Creado","Modificado"];
  const lista=()=>{ let fs=filasPlanilla(PLAN_CAT); const b=norm(q.value||""); PLAN_BUSCA=q.value||""; if(b) fs=fs.filter(x=>norm([x.Producto,x.Lote,x.Fuente,x.Código].join(" ")).includes(b));
    fs.sort((a,b2)=>PLAN_ORD==="vence"?(a.venceISO||"9").localeCompare(b2.venceISO||"9"):PLAN_ORD==="saldo"?b2.Saldo-a.Saldo:PLAN_ORD==="creado"?String(b2.Creado).localeCompare(String(a.Creado)):a.Producto.localeCompare(b2.Producto)); return fs; };
  const pintar=()=>{ const fs=lista(); cnt.textContent=fs.length+" filas · cada fila es un lote. Fuente = remito o archivo del que salió."; tabla.replaceChildren(el("table",{class:"tabla",style:"border-collapse:collapse;font-size:13px;min-width:900px"},
    el("thead",{},el("tr",{},COLS.map(h=>el("th",{style:"text-align:left;padding:6px;border-bottom:2px solid var(--borde,#999);white-space:nowrap"},h)))),
    el("tbody",{},fs.map(x=>el("tr",{},COLS.map(h=>el("td",{style:"padding:6px;border-bottom:1px solid var(--borde,#ccc);vertical-align:top"+(h==="Saldo"||h==="Estado"?";font-weight:700":"")},String(x[h]==null?"":x[h]))))))));
    if(!fs.length) tabla.replaceChildren(el("p",{class:"muted"},"No hay nada para mostrar.")); };
  q.addEventListener("input",pintar);
  c.append(chips,el("div",{class:"form"},el("label",{class:"full"},"Buscar",q),el("label",{},"Ordenar",ord)),cnt,tabla,
    el("div",{class:"toolbar"},el("button",{class:"btn",type:"button",onclick:()=>exportarFilas(sacarAux(lista()),"planilla_stock_"+(PLAN_CAT||"todo")+"_"+iso(hoy))},"Descargar planilla (Excel)"),el("button",{class:"btn ghost",type:"button",onclick:()=>exportarFilas(filasMovimientos(PLAN_CAT),"movimientos_stock_"+(PLAN_CAT||"todo")+"_"+iso(hoy))},"Descargar movimientos (Excel)"),el("button",{class:"btn ghost",type:"button",onclick:()=>planillaPDF(sacarAux(lista()))},"Bajar PDF"),el("button",{class:"btn ghost",type:"button",onclick:abrirRemitos},"🧾 Remitos cargados")),
    el("p",{class:"small muted"},"Lo cargado antes de esta versión figura como «anterior»: no se guardó de dónde vino. Todo lo nuevo queda con fuente y fecha."));
  pintar(); abrirOverlay("Planilla de stock",c); }
async function planillaPDF(fs){ try{ await cargarJsPDF(); }catch(e){ toast(e.message); return; }
  const doc=new window.jspdf.jsPDF({unit:"mm",format:"a4",orientation:"landscape"}); const cols=[["Producto",62],["Lote",24],["Vence",20],["Ing.",12],["Sal.",12],["Saldo",14],["Estado",30],["Fuente",58],["Creado",30]]; let y=14;
  const cab=()=>{ doc.setFont("helvetica","bold"); doc.setFontSize(12); doc.text("Planilla de stock · "+(S.ajustes.establecimiento||"Centro de Salud")+" · "+fmt(iso(hoy)),10,y); y+=7; doc.setFontSize(8); let x=10; cols.forEach(([n,w])=>{ doc.text(n,x,y); x+=w; }); y+=2; doc.line(10,y,287,y); y+=4; doc.setFont("helvetica","normal"); };
  cab(); fs.forEach(r=>{ if(y>196){ doc.addPage(); y=14; cab(); } const v=[r.Producto,r.Lote,r.Vencimiento,r.Ingresos,r.Salidas,r.Saldo,r.Estado,r.Fuente,r.Creado]; let x=10; let h=4; v.forEach((t,i)=>{ const ls=doc.splitTextToSize(String(t==null?"":t),cols[i][1]-2); doc.text(ls[0]===undefined?"":ls.slice(0,2),x,y); h=Math.max(h,Math.min(ls.length,2)*3.6); x+=cols[i][1]; }); y+=h+1; });
  guardarArchivo("planilla_stock_"+iso(hoy)+".pdf",doc.output("blob")); }

export { exportarF4, filasF4, abrirPlanilla, abrirRemitos, filasRemitos, filasPlanilla, filasMovimientos, fuenteLote, sello, CATEGORIAS_STOCK, catStock, VACUNAS, MOTIVOS_BAJA, MOTIVOS_SALIDA, vacDe, usadas, stockLote, estadoLote, alertasStock, lotesActivos, abrirStock, exportarStockCat, formLote, movLote, exportarStock, CLAVES_STOCK, venceDesde, MAPA_STOCK, vacDeTextoStock, numeroStock, filasStockDeTabla, filasStockDeTexto, leerStockArchivo, importarStock, abrirPedido, exportarPedidoOficial, chipsAlertas, resumenProductos, setSalioMes, setConsumo, importarPedido, filasDePedido, filasProductoDeTexto, filasRemitoOCASA, filasDeTextoProductos, filasProductoDeTabla, leerProductosArchivo, revisarPedido, aplicarPedido, revisarStock, aplicarStock, avisoTemprano, contraindicacion, GRUPOS_EDAD, abrirInforme };
