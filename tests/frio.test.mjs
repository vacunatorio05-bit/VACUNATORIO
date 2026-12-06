import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cargarApp } from "./cargar-app.mjs";

let app, w;
beforeAll(async () => { app = await cargarApp(); w = app.w; });
afterAll(() => app && app.cerrar());

describe("planilla de temperaturas leída por OCR", () => {
  it("fecha con año y dos temperaturas por renglón", () => {
    const r = w.frioParse("FECHA MAÑANA TARDE\n03/12/2026  4,5  5.2\n04/12/2026  3.8  6.0");
    expect(r.length).toBe(4);
    expect(r[0]).toMatchObject({ fecha: "2026-12-03", turno: "mañana", temp: 4.5 });
    expect(r[1]).toMatchObject({ fecha: "2026-12-03", turno: "tarde", temp: 5.2 });
  });
  it("fecha sin año y una sola temperatura", () => {
    const r = w.frioParse("2/11   4.1");
    expect(r.length).toBe(1);
    expect(r[0].turno).toBe("mañana");
  });
  it("renglones sin fecha o sin temperatura se ignoran", () => {
    expect(w.frioParse("Heladera 1\nControl de temperatura\n05/12/2026 firma").length).toBe(0);
  });
  it("temperaturas enteras", () => {
    const r = w.frioParse("07/12/2026 4 6");
    expect(r.map((x) => x.temp)).toEqual([4, 6]);
  });
});
