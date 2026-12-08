/* Botón «atrás» del celular: cierra la ventana o vuelve a la pantalla anterior en vez de salir de la app.
   Cada capa abierta (pantalla secundaria, ventana, hoja) suma un paso al historial del navegador. No toca datos, PIN ni cifrado. */
const ATRAS={hist:0,ign:false,salida:0,listo:false};
function atrasProfundidad(){
  const lk=document.getElementById("lock"); if(lk&&!lk.hidden) return null; // pantalla de PIN: no tocar el historial
  let d=({pendientes:0,escuelas:2,calendario:2})[TAB]; if(d==null) d=1;
  const o=document.getElementById("overlay"); if(o&&!o.hidden) d++;
  if(document.getElementById("sheet")) d++;
  d+=document.querySelectorAll(".hoja-fondo").length;
  return d;
}
function atrasSync(){
  if(!ATRAS.listo) return; const d=atrasProfundidad(); if(d==null) return;
  if(d>ATRAS.hist){ while(ATRAS.hist<d){ ATRAS.hist++; try{ history.pushState({n:ATRAS.hist},""); }catch(e){} } }
  else if(d<ATRAS.hist){ const k=ATRAS.hist-d; ATRAS.hist=d; ATRAS.ign=true; try{ history.go(-k); }catch(e){ ATRAS.ign=false; } }
}
function atrasCerrarUna(){
  const hf=document.querySelectorAll(".hoja-fondo"); if(hf.length){ hf[hf.length-1].click(); if(hf[hf.length-1].isConnected) hf[hf.length-1].remove(); return; }
  if(document.getElementById("sheet")){ cerrarSheet(); return; }
  const o=document.getElementById("overlay"); if(o&&!o.hidden){ cerrarOverlay(); return; }
  if(TAB==="escuelas"||TAB==="calendario"){ setTab("mas"); return; }
  if(TAB!=="pendientes") setTab("pendientes");
}
window.addEventListener("popstate",e=>{
  if(!ATRAS.listo) return; const n=(e.state&&typeof e.state.n==="number")?e.state.n:-1;
  if(ATRAS.ign){ ATRAS.ign=false; return; }
  const lk=document.getElementById("lock"); if(lk&&!lk.hidden){ try{ history.pushState({n:ATRAS.hist},""); }catch(x){} return; }
  if(n<0){ // se quiso salir desde Inicio
    if(Date.now()-ATRAS.salida<2500){ ATRAS.listo=false; history.back(); return; }
    ATRAS.salida=Date.now(); ATRAS.hist=0; try{ history.pushState({n:0},""); }catch(x){} toast("Tocá atrás otra vez para salir"); return; }
  ATRAS.hist=n; atrasCerrarUna(); atrasSync();
});
(function(){
  try{ history.replaceState({n:-1},""); history.pushState({n:0},""); ATRAS.listo=true; }catch(e){ return; }
  const _st=setTab; setTab=function(t){ _st(t); atrasSync(); };
  const o=document.getElementById("overlay"); if(o) new MutationObserver(atrasSync).observe(o,{attributes:true,attributeFilter:["hidden"]});
  new MutationObserver(atrasSync).observe(document.body,{childList:true});
  const lk=document.getElementById("lock"); if(lk) new MutationObserver(atrasSync).observe(lk,{attributes:true,attributeFilter:["hidden"]});
})();

export { ATRAS, atrasProfundidad, atrasSync, atrasCerrarUna };
