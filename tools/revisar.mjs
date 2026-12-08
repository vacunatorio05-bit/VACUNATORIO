// Revisión completa antes de publicar: sintaxis, revisor de código (Biome) y pruebas (Vitest).
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { extraer } from "./extraer-script.mjs";
import { unir } from "./unir.mjs";

await unir();

const paso = (titulo, cmd) => {
  process.stdout.write(`• ${titulo}... `);
  try { execSync(cmd, { stdio: "pipe" }); console.log("OK"); }
  catch (e) { console.log("FALLA\n" + (e.stdout || "") + (e.stderr || "")); process.exit(1); }
};

mkdirSync(".tmp", { recursive: true });
writeFileSync(".tmp/app.js", extraer());
paso("sintaxis del código", "node --check .tmp/app.js");
paso("revisor de código (Biome)", "npx biome lint .tmp/app.js tools tests");
paso("pruebas automáticas (Vitest)", "npx vitest run");
console.log("Todo en orden.");
