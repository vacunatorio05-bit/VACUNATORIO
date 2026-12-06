import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cargarApp } from "./cargar-app.mjs";

let app, w, g;
beforeAll(async () => { app = await cargarApp(); w = app.w; g = app.g; });
afterAll(() => app && app.cerrar());

describe("cifrado de copias (.vtc)", () => {
  const datos = JSON.stringify({ pacientes: [{ id: "1", apellido: "PRUEBA SECRETO", nombre: "Ana" }] });

  it("va cifrada: no se lee el texto original", async () => {
    const c = await w.cifrarCopia(datos, "clave-de-prueba-1");
    expect(c).not.toContain("SECRETO");
    expect(JSON.parse(c).vtc).toBe("copia-cifrada");
  });
  it("con la contraseña correcta vuelve igual", async () => {
    const c = JSON.parse(await w.cifrarCopia(datos, "clave-de-prueba-1"));
    expect(await w.descifrarCopia(c, "clave-de-prueba-1")).toBe(datos);
  });
  it("con otra contraseña no abre", async () => {
    const c = JSON.parse(await w.cifrarCopia(datos, "clave-de-prueba-1"));
    expect(await w.descifrarCopia(c, "otra-clave-9999")).toBeNull();
  });
  it("dos copias iguales no dan el mismo texto cifrado", async () => {
    const a = await w.cifrarCopia(datos, "clave-de-prueba-1");
    const b = await w.cifrarCopia(datos, "clave-de-prueba-1");
    expect(a).not.toBe(b);
  });
});

describe("llave de la bóveda (PIN)", () => {
  it("el PIN correcto abre y el incorrecto no", async () => {
    const raw = w.crypto.getRandomValues(new w.Uint8Array(32));
    const env = await w.envolver("482915", raw);
    expect(await w.desenvolver("482915", env)).toEqual(raw);
    expect(await w.desenvolver("111111", env)).toBeNull();
  });
});
