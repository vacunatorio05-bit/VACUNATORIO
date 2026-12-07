// Vite arma la página (junta y comprime el CSS). El código de la app (public/app.js) sigue siendo un script clásico:
// en el paso 3.3 se parte en módulos. La publicación final la completa tools/publicar.mjs.
import { defineConfig } from "vite";

export default defineConfig({
  root: "src",
  base: "./",
  publicDir: "../public",
  build: { outDir: "../dist", emptyOutDir: true, assetsInlineLimit: 0, cssMinify: true },
});
