// Carga src/index.html + public/app.js en un navegador simulado (jsdom) para probar funciones sueltas. Datos siempre inventados.
import { readFileSync } from "node:fs";
import { webcrypto } from "node:crypto";
import { juntar } from "../tools/unir.mjs";
import { JSDOM, VirtualConsole } from "jsdom";

export async function cargarApp() {
  const script = (f) => "<script>" + readFileSync(f, "utf8").replaceAll("</script", "<\\/script") + "</script>";
  const css = "<style>" + readFileSync("src/estilo.css", "utf8") + "</style>";
  const html = readFileSync("src/index.html", "utf8").replace(/<link rel="stylesheet" href="\.\/estilo\.css">/, css).replace(/<script src="baseNormativas\.js[^"]*"><\/script>/, script("public/baseNormativas.js")).replace(/<script src="app\.js[^"]*"><\/script>/, "<script>" + (await juntar()).replaceAll("</script", "<\\/script") + "</script>");
  const errores = [];
  const vc = new VirtualConsole();
  vc.on("jsdomError", (e) => errores.push(String((e && e.message) || e)));
  const dom = new JSDOM(html, {
    url: "http://localhost/",
    runScripts: "dangerously",
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(w) {
      Object.defineProperty(w, "crypto", { value: webcrypto, configurable: true });
      w.matchMedia = w.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
      w.scrollTo = () => {};
      w.TextEncoder = TextEncoder;
      w.TextDecoder = TextDecoder;
    },
  });
  await new Promise((r) => setTimeout(r, 300));
  const w = dom.window;
  const g = (n) => w.eval(n);
  return { w, g, errores, cerrar: () => dom.window.close() };
}
