// Junta los archivos de src/js/ (en orden) en public/app.js.
// Los .js son partes del script clásico. Los .mjs son módulos ES reales (con import/export): se empaquetan con rolldown
// y sus nombres exportados quedan disponibles para el resto de la app, en el mismo lugar del orden.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { rolldown } from "rolldown";
const dir = "src/js";
async function modulo(f) {
  const id = "__mod_" + f.replace(/\W/g, "_");
  const b = await rolldown({ input: `${dir}/${f}`, logLevel: "silent" });
  const { output } = await b.generate({ format: "iife", name: id, minify: false });
  const nombres = [...readFileSync(`${dir}/${f}`, "utf8").matchAll(/^export\s*\{([^}]*)\}/gm)].flatMap((m) => m[1].split(",").map((x) => x.trim()).filter(Boolean));
  return `${output[0].code}\n${nombres.map((n) => `var ${n}=${id}.${n};`).join("")}\n`;
}
export async function juntar() {
  const archivos = readdirSync(dir).filter((f) => f.endsWith(".js") || f.endsWith(".mjs")).sort();
  const partes = [];
  for (const f of archivos) partes.push(f.endsWith(".mjs") ? await modulo(f) : readFileSync(`${dir}/${f}`, "utf8"));
  return partes.join("");
}
export async function unir() {
  const txt = await juntar();
  writeFileSync("public/app.js", txt);
  return txt.length;
}
if (process.argv[1]?.endsWith("unir.mjs")) console.log("ok public/app.js", await unir());
