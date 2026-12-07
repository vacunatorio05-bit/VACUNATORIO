// Después de `vite build`: pone la versión, genera sw.js y copia lo armado a la raíz (lo que sirve GitHub Pages).
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";

const hash = createHash("sha1");
const lee = (f) => readFileSync(f);
const archivos = ["dist/index.html", "dist/app.js", "dist/baseNormativas.js", ...readdirSync("dist/assets").map((f) => "dist/assets/" + f), "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
archivos.forEach((f) => hash.update(lee(f)));
const VER = hash.digest("hex").slice(0, 10);

const assets = readdirSync("dist/assets").map((f) => JSON.stringify("assets/" + f)).join(",");
rmSync("assets", { recursive: true, force: true });
mkdirSync("assets", { recursive: true });
cpSync("dist/assets", "assets", { recursive: true });
for (const f of ["app.js", "baseNormativas.js"]) cpSync("dist/" + f, f);
writeFileSync("index.html", readFileSync("dist/index.html", "utf8").replaceAll("__VER__", VER));
writeFileSync("sw.js", readFileSync("tools/sw.plantilla.js", "utf8").replaceAll("__VER__", VER).replace("__ASSETS__", assets));
execSync("node --check sw.js", { stdio: "inherit" });
if (!existsSync("manifest.json")) throw new Error("falta manifest.json");
console.log("ok " + VER);
