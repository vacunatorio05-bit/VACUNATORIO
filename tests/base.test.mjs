import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cargarApp } from "./cargar-app.mjs";

let app, w, g;
beforeAll(async () => { app = await cargarApp(); w = app.w; g = app.g; });
afterAll(() => app && app.cerrar());

describe("la app carga", () => {
  it("sin errores de código al abrir", () => {
    expect(app.errores).toEqual([]);
  });
  it("tiene las funciones principales", () => {
    for (const f of ["parseISO", "edadMeses", "cifrarCopia", "descifrarCopia", "envolver", "desenvolver", "resumen", "estadoDosis"]) {
      expect(typeof w[f], f).toBe("function");
    }
  });
});

describe("fechas y edades", () => {
  it("parseISO lee fechas y rechaza basura", () => {
    const d = w.parseISO("2020-03-15");
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2020, 2, 15]);
    expect(w.parseISO("")).toBeNull();
    expect(w.parseISO("hola")).toBeNull();
  });
  it("edadMeses cuenta meses completos", () => {
    const ref = new w.Date(2026, 5, 10);
    expect(w.edadMeses("2026-01-10", ref)).toBe(5);
    expect(w.edadMeses("2026-01-11", ref)).toBe(4);
    expect(w.edadMeses("2025-06-10", ref)).toBe(12);
    expect(w.edadMeses("", ref)).toBeNull();
  });
});

describe("calendario de vacunas", () => {
  it("un bebé recién nacido tiene vacunas por aplicar y ninguna atrasada", () => {
    const nac = w.iso(g("hoy"));
    const r = w.resumen({ id: "t1", apellido: "PRUEBA", nombre: "Bebe", nac, historial: [], aplicadas: {} });
    expect(r.faltan).toBeGreaterThan(0);
    expect(r.atrasada.length).toBe(0);
  });
  it("un niño de 5 años sin nada aplicado tiene vacunas atrasadas", () => {
    const y = g("hoy").getFullYear() - 5;
    const r = w.resumen({ id: "t2", apellido: "PRUEBA", nombre: "Nene", nac: y + "-01-15", historial: [], aplicadas: {} });
    expect(r.atrasada.length).toBeGreaterThan(0);
  });
  it("una fecha de nacimiento vacía no rompe nada", () => {
    expect(() => w.resumen({ id: "t3", apellido: "X", nombre: "Y", nac: "", historial: [], aplicadas: {} })).not.toThrow();
  });
});
