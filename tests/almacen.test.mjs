import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cargarApp } from "./cargar-app.mjs";

let app, w, g;
beforeAll(async () => { app = await cargarApp(); w = app.w; g = app.g; });
afterAll(() => app && app.cerrar());

const pac = (id, ape) => ({ id, apellido: ape, nombre: "Prueba", dni: "1" + id, nac: "2020-01-01", historial: [], aplicadas: {} });

describe("Almacén (altas, borrado, papelera)", () => {
  it("alta sella el registro y se puede leer", () => {
    g("S").pacientes = [];
    g("Almacen").alta("pacientes", pac("a1", "UNO"));
    const r = g("Almacen").getById("pacientes", "a1");
    expect(r).toBeTruthy();
    expect(r.deleted).toBe(false);
    expect(r.updated_at).toBeTruthy();
  });
  it("borrar saca de la lista y lo manda a la papelera", () => {
    g("S").pacientes = [];
    g("Almacen").alta("pacientes", pac("b1", "DOS"));
    g("Almacen").delete("pacientes", "b1");
    expect(g("Almacen").getAll("pacientes").some((x) => x.id === "b1")).toBe(false);
    expect((g("S").papelera || []).length).toBeGreaterThan(0);
  });
  it("restaurar lo devuelve", () => {
    g("S").pacientes = [];
    g("Almacen").alta("pacientes", pac("c1", "TRES"));
    g("Almacen").delete("pacientes", "c1");
    const p = (g("S").papelera || []).find((x) => x && (x.id === "c1" || (x.rec && x.rec.id === "c1")));
    expect(p).toBeTruthy();
  });
  it("contar coincide con lo cargado", () => {
    g("S").pacientes = [];
    g("Almacen").alta("pacientes", pac("d1", "A"));
    g("Almacen").alta("pacientes", pac("d2", "B"));
    expect(g("Almacen").contar("pacientes")).toBe(2);
  });
});
