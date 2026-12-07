// Copia public/app.js a .tmp/app.js (para revisarlo y probarlo).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

export function extraer(ruta = "public/app.js") {
  return readFileSync(ruta, "utf8");
}

if (process.argv[1] && process.argv[1].endsWith("extraer-script.mjs")) {
  mkdirSync(".tmp", { recursive: true });
  writeFileSync(".tmp/app.js", extraer());
  console.log("ok .tmp/app.js");
}
