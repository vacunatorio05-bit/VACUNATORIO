// Junta los archivos de src/js/ (en orden) en public/app.js. Todavía es un solo script clásico: partir en módulos viene después.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
export function juntar() {
  const dir = "src/js";
  return readdirSync(dir).filter((f) => f.endsWith(".js")).sort().map((f) => readFileSync(`${dir}/${f}`, "utf8")).join("");
}
export function unir() {
  const txt = juntar();
  writeFileSync("public/app.js", txt);
  return txt.length;
}
if (process.argv[1] && process.argv[1].endsWith("unir.mjs")) console.log("ok public/app.js", unir());
