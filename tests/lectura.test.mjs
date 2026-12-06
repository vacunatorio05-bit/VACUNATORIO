import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cargarApp } from "./cargar-app.mjs";

let app, w;
beforeAll(async () => { app = await cargarApp(); w = app.w; });
afterAll(() => app && app.cerrar());

describe("sexo sugerido por el nombre", () => {
  it("nombres claros", () => {
    expect(w.sexoPorNombre("Lucía Belén")).toBe("F");
    expect(w.sexoPorNombre("Benicio Rodrigo")).toBe("M");
    expect(w.sexoPorNombre("Agustín")).toBe("M");
  });
  it("nombre raro o vacío: no inventa", () => {
    expect(w.sexoPorNombre("Xyzqw")).toBe("");
    expect(w.sexoPorNombre("")).toBe("");
  });
});

describe("amarillo solo donde hay duda real", () => {
  const base = () => ({ campos: { apellido: "PEREZ", nombre: "Ana", dni: "30111222", nac: "2019-03-15", domicilio: "Los Pinos 100, Tres Cerritos, SALTA", telefono: "387 5009493" }, dudas: new w.Set(["apellido", "nombre", "dni", "nac", "domicilio", "telefono"]), notas: {} });
  it("2 palabras bien leídas: sin amarillo salvo el sexo sugerido", () => {
    const d = [...w.dudasPantalla(base())];
    expect(d).toEqual(["sexo"]);
  });
  it("3 palabras en el nombre: queda amarillo para revisar el corte", () => {
    const ps = base(); ps.campos.nombre = "Ana Maria";
    const d = w.dudasPantalla(ps);
    expect(d.has("apellido") && d.has("nombre")).toBe(true);
  });
  it("DNI con aviso de verificación: queda amarillo", () => {
    const ps = base(); ps.notas = { dni: "verificá el DNI" };
    expect(w.dudasPantalla(ps).has("dni")).toBe(true);
  });
  it("fecha futura: queda amarillo", () => {
    const ps = base(); ps.campos.nac = "2999-01-01";
    expect(w.dudasPantalla(ps).has("nac")).toBe(true);
  });
});
