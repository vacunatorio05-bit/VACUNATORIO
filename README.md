# Vacunatorio Tres Cerritos

App para celular (se instala desde el navegador) para el vacunatorio del Centro de Salud del barrio Tres Cerritos, Salta Capital.

- Padrón de pacientes y vacunas faltantes según el Calendario Nacional de Vacunación.
- Registro de aplicaciones (lote, vacunador, establecimiento, condición, ESAVI).
- Escuelas por curso, visitas domiciliarias con GPS y mapa.
- Importa y exporta Excel. Funciona sin internet.

**Privacidad:** los datos de pacientes se guardan solo en el celular. Este repositorio contiene únicamente el programa. No es una app oficial del Ministerio de Salud ni reemplaza la carga en NomiVac/SISA.

## Para programadores
El código está en `src/js/` (lógica, por temas; `tools/unir.mjs` los junta en `public/app.js`), `src/estilo.css` (estilos), `src/index.html` (página) y `public/baseNormativas.js`. `npm run armar` (Vite) genera `index.html`, `sw.js` y `manifest.json` en la raíz (GitHub Pages).


## Fuentes y orden de prioridad (fijado)

1. Manual de Vacunación 2025 (Salta): manda siempre.
2. Normativas y calendarios 2026 (carnets unificados oficiales, circulares): solo donde actualizan o completan el 2025.
3. Manuales 2013, 2011 y 2008: solo si lo anterior no dice nada.

Si dos fuentes chocan, gana la de número más bajo. Cada cambio de regla se anota con fuente y página.

## Revisión y pruebas (Etapa 3)
`npm install` una vez, y después `npm run revisar` corre: sintaxis, revisor de código (Biome) y pruebas (Vitest, con datos inventados). Antes de publicar tiene que decir «Todo en orden».
