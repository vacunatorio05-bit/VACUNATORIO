// Carga src/app.html en un navegador simulado (jsdom) para probar funciones sueltas. Datos siempre inventados.
import { readFileSync } from "node:fs";
import { webcrypto } from "node:crypto";
import { JSDOM, VirtualConsole } from "jsdom";

export async function cargarApp() {
  const html = readFileSync("src/app.html", "utf8").replace(/<script src="[^"]*"><\/script>/g, "");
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
