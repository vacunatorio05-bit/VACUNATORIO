import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cargarApp } from "./cargar-app.mjs";

let app, w;
beforeAll(async () => { app = await cargarApp(); w = app.w; });
afterAll(() => app && app.cerrar());

describe("pedido mensual (datos inventados)", () => {
  it("saldo, salida del mes y cantidad a pedir", () => {
    const hoy = w.eval("iso(hoy)");
    w.eval(`S.lotes=[{id:"t1",categoria:"medicamento",vacuna:"PRODUCTO DE PRUEBA 10 MG",unidad:"comprimidos",lote:"",vence:"",desde:"${hoy}",movs:[{tipo:"ingreso",cant:100,fecha:"${hoy}"}]}]`);
    let g = w.resumenProductos("medicamento")[0];
    expect(g.saldo).toBe(100);
    w.setSalioMes(g, 30);
    g = w.resumenProductos("medicamento")[0];
    expect(g.saldo).toBe(70);
    expect(g.salMes).toBe(30);
    w.setConsumo(g, 100);
    g = w.resumenProductos("medicamento")[0];
    expect(g.consumo).toBe(100);
    expect(g.pedir).toBe(30);
    w.setSalioMes(g, 50); // corregir lo que salió: reemplaza, no suma
    g = w.resumenProductos("medicamento")[0];
    expect(g.saldo).toBe(50);
    expect(g.pedir).toBe(50);
  });
  it("lo que no tiene categoría no se mezcla con las vacunas", () => {
    expect(w.resumenProductos("vacuna").length).toBe(0);
  });
});
