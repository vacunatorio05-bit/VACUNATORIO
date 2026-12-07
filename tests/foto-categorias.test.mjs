import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cargarApp } from "./cargar-app.mjs";

let app, w;
beforeAll(async () => { app = await cargarApp(); w = app.w; });
afterAll(() => app && app.cerrar());

describe("turnos leídos de una foto", () => {
  it("hora, nombre y vacuna", () => {
    const r = w.turnosParse("09:30 PEREZ Ana  Triple viral\n10.15 GOMEZ Luis\nTURNOS DEL DIA");
    expect(r.length).toBe(2);
    expect(r[0].hora).toBe("09:30");
    expect(r[0].nombre).toMatch(/PEREZ Ana/);
    expect(r[1].hora).toBe("10:15");
  });
  it("fecha en el renglón", () => {
    const r = w.turnosParse("15/12/2026 08:00 RAMOS Sofia");
    expect(r[0].fecha).toBe("2026-12-15");
  });
});

describe("organismos leídos de una foto", () => {
  it("nombre, dirección y teléfono", () => {
    const t = w.organismosFotoTexto("Hogar San Jose - Calle 1 100  387-4001122");
    expect(t).toMatch(/^Hogar San Jose \|/);
    expect(t).toMatch(/387-4001122$/);
  });
});

describe("visitas leídas de una foto", () => {
  it("dirección y personas; ignora títulos", () => {
    const r = w.visitasParse("RECORRIDA DEL SECTOR\nCalle Mitre 120, Perez Ana\nBelgrano 45 - Gomez Luis\nmanzana 7 lote 3");
    expect(r.length).toBe(3);
    expect(r[0].direccion).toMatch(/Mitre 120/);
    expect(r[0].personas).toMatch(/Perez/);
    expect(r[1].direccion).toMatch(/Belgrano 45/);
  });
});
