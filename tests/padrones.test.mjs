import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cargarApp } from "./cargar-app.mjs";

let app, w;
beforeAll(async () => { app = await cargarApp(); w = app.w; });
afterAll(() => app && app.cerrar());

describe("padrones (etiquetas)", () => {
  it("la lista base trae las etiquetas pedidas", () => {
    const nombres = w.padronCatalogo().map((t) => t.n);
    for (const n of ["Hipertensión", "Diabetes", "Asma", "EPOC", "Obesidad", "Embarazo", "Inmunosuprimido"]) expect(nombres).toContain(n);
  });
  it("padronesDe junta las etiquetas manuales y las del tipo de paciente", () => {
    const p = { tipoPac: "alumno", escuela: "Escuela X", padrones: ["hipertension", "otra"], padronOtro: "celíaco" };
    const t = w.padronesDe(p);
    expect(t).toContain("Alumno · Escuela X");
    expect(t).toContain("Hipertensión");
    expect(t).toContain("Otra: celíaco");
  });
  it("una persona sin etiquetas no da nada", () => {
    expect(w.padronesDe({ tipoPac: "area" })).toEqual([]);
  });
});
