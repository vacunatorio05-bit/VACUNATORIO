// Corre PaddleOCR en una página aparte de la app (necesita una función del navegador que la app principal tiene bloqueada).
// No sale a internet: solo lee los archivos de esta misma carpeta y contesta por mensaje a la app.
(function(){
  var ocr=null, base=location.href.replace(/[^\/]*$/,"");
  function listo(){
    if(ocr) return ocr;
    var L=window.PaddleOCRLib; L.ort.env.wasm.wasmPaths=base; L.ort.env.wasm.numThreads=1;
    ocr=L.Ocr.create({models:{detectionPath:base+"ch_PP-OCRv4_det_infer.onnx",recognitionPath:base+"ch_PP-OCRv4_rec_infer.onnx",dictionaryPath:base+"ppocr_keys_v1.txt"}});
    ocr.catch(function(){ ocr=null; });
    return ocr;
  }
  window.addEventListener("message",async function(e){
    if(e.origin!==location.origin||!e.data||e.data.tipo!=="leer") return;
    var id=e.data.id;
    try{
      var o=await listo();
      var url=URL.createObjectURL(new Blob([e.data.png],{type:"image/png"}));
      try{ var r=await o.detect(url); var L=Array.isArray(r)?r:(r.texts||r.lines||[]);
        e.source.postMessage({tipo:"texto",id:id,lineas:L.map(function(x){ return {t:String(x.text||x),m:x.mean||0,b:x.box||null}; })},location.origin);
      } finally { URL.revokeObjectURL(url); }
    }catch(err){ e.source.postMessage({tipo:"error",id:id,error:String(err&&err.message||err)},location.origin); }
  });
  window.parent.postMessage({tipo:"listo"},location.origin);
})();
