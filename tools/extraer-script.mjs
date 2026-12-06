// Saca el <script> más grande de src/app.html a .tmp/app.js (para revisarlo y probarlo).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

export function extraer(ruta = "src/app.html") {
  const html = readFileSync(ruta, "utf8");
  const bloques = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  return bloques.sort((a, b) => b.length - a.length)[0] || "";
}

if (process.argv[1] && process.argv[1].endsWith("extraer-script.mjs")) {
  mkdirSync(".tmp", { recursive: true });
  writeFileSync(".tmp/app.js", extraer());
  console.log("ok .tmp/app.js");
}
