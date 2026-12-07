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
function lkPantalla(...nodos){ clearInterval(LK_TM); LK_KEY=null; const lk=$("#lock"); lk.hidden=false; document.body.classList.add("bloqueado"); const sp=$("#splash"); if(sp) sp.remove(); lk.replaceChildren(el("div",{class:"lk-box"},el("div",{class:"lk-ico"},el("img",{src:"icon-192.png",alt:"Vacunatorio C.S. N° 41",width:140,height:140,style:"border-radius:30px;display:block;box-shadow:0 4px 14px rgba(0,0,0,.3)"})),...nodos.filter(Boolean))); }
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

