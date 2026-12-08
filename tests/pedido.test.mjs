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
  it("alertas: para pedir, vencidos y por vencer en medicamentos e insumos", () => {
    const hoy = w.eval("iso(hoy)");
    const en = (d) => w.eval(`iso(new Date(hoy.getTime()+${d}*86400000))`);
    w.eval(`S.lotes=[
      {id:"a",categoria:"medicamento",vacuna:"PROD A",lote:"",vence:"",desde:"${hoy}",consumo:50,movs:[{tipo:"ingreso",cant:20,fecha:"${hoy}"}]},
      {id:"b",categoria:"insumo",vacuna:"PROD B",lote:"L1",vence:"${en(10)}",desde:"${hoy}",movs:[{tipo:"ingreso",cant:30,fecha:"${hoy}"}]},
      {id:"c",categoria:"tbc",vacuna:"PROD C",lote:"L2",vence:"${en(-5)}",desde:"${hoy}",movs:[{tipo:"ingreso",cant:5,fecha:"${hoy}"}]}]`);
    expect(w.alertasStock("medicamento").poco).toBe(1);
    expect(w.alertasStock("insumo").porvencer).toBe(1);
    expect(w.alertasStock("tbc").vencidos).toBe(1);
    const t = w.alertasStock();
    expect(t.poco + t.porvencer + t.vencidos).toBe(3);
  });
  it("el listado oficial del pedido tiene los 198 productos", () => {
    expect(w.eval("CATALOGO_PEDIDO.length")).toBe(198);
  });
});

describe("Gerónimo y el stock de medicamentos, TBC e insumos (datos inventados)", () => {
  const texto = (arr) => arr.map((x) => (x && x.textContent) || "").join(" | ");
  it("responde qué hay que pedir, saldo de un producto y vencimientos", () => {
    const hoy = w.eval("iso(hoy)");
    const en = (d) => w.eval(`iso(new Date(hoy.getTime()+${d}*86400000))`);
    w.eval(`S.lotes=[
      {id:"a",categoria:"medicamento",vacuna:"IBUPROFENO 400 MG COMP",unidad:"comprimidos",lote:"",vence:"",desde:"${hoy}",consumo:100,movs:[{tipo:"ingreso",cant:40,fecha:"${hoy}"}]},
      {id:"b",categoria:"insumo",vacuna:"GASA ESTERIL 10X10",unidad:"unidades",lote:"L1",vence:"${en(10)}",desde:"${hoy}",movs:[{tipo:"ingreso",cant:30,fecha:"${hoy}"}]},
      {id:"c",categoria:"tbc",vacuna:"ISONIAZIDA 300 MG COMP",unidad:"comprimidos",lote:"L2",vence:"${en(200)}",desde:"${hoy}",consumo:60,movs:[{tipo:"ingreso",cant:60,fecha:"${hoy}"}]}]`);
    const pedir = texto(w.responder("qué tengo que pedir este mes"));
    expect(pedir).toContain("IBUPROFENO");
    expect(pedir).toContain("pedir 60");
    expect(pedir).not.toContain("ISONIAZIDA");
    const saldo = texto(w.responder("cuántas gasas tengo"));
    expect(saldo).toContain("GASA ESTERIL 10X10: 30");
    const venc = texto(w.responder("qué insumos vencen"));
    expect(venc).toContain("GASA");
    const tbc = texto(w.responder("stock de tbc"));
    expect(tbc).toContain("ISONIAZIDA");
  });
});

describe("Gerónimo atento a toda la app (datos inventados)", () => {
  const texto = (arr) => arr.filter(Boolean).map((x) => x.textContent || "").join(" | ");
  it("turnos, heladeras, aplicaciones y resumen del día", () => {
    const hoy = w.eval("iso(hoy)");
    w.eval(`S.turnos=[{id:"t1",fecha:"${hoy}",hora:"10:30",paciente:"PACIENTE DE PRUEBA",vacuna:"Gripe"}];
      S.ajustes=S.ajustes||{}; S.ajustes.heladeras=[{id:"h1",nombre:"Heladera 1"}];
      S.frio=[{id:"f1",fecha:"${hoy}",turno:"mañana",temp:9.5,heladeraId:"h1"}];
      S.pacientes=[{id:"p1",apellido:"Prueba",nombre:"Uno",nac:"2020-01-01",historial:[{dosis:CAL[0].id,fecha:"${hoy}"}]}]`);
    expect(texto(w.responder("turnos de hoy"))).toContain("10:30");
    const frio = texto(w.responder("cómo están las heladeras"));
    expect(frio).toContain("9.5");
    expect(frio).toContain("FUERA DE RANGO");
    expect(texto(w.responder("cuántas dosis se aplicaron hoy"))).toContain("1 dosis");
    expect(texto(w.responder("resumen del día"))).toContain("turno");
    expect(texto(w.responder("resumen del día"))).toContain("fuera de rango");
  });
});

describe("Planilla C2 semanal (datos inventados)", () => {
  it("rango de la semana, total por grupos y pendiente", () => {
    expect(w.eval("c2Rango(2026,49)")).toEqual(["2026-12-06", "2026-12-12"]);
    expect(w.eval("C2_FILAS.length")).toBe(46);
    w.eval(`S.c2=[]`);
    const sa = w.eval("c2SemanaAnterior()");
    expect(w.eval("c2Pendiente()").id).toBe(sa.id);
    w.eval(`S.c2=[{id:"${sa.id}",anio:${sa.anio},se:${sa.se},filas:{10:{g:[1,0,2,0,0,0,0,0,0,0,0,0,0,0],t:3}},enviada:iso(hoy)}]`);
    expect(w.eval("c2Pendiente()")).toBe(null);
    expect(w.eval(`c2Total(S.c2[0].filas[10])`)).toBe(3);
    const t = w.responder("cargué la planilla c2")
      .map((x) => (x && x.textContent) || "").join(" ");
    expect(t).toContain("Planilla C2");
  });
});
