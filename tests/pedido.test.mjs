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
    expect(w.eval("C2_FILAS.length")).toBe(60);
    w.eval(`S.c2=[]`);
    const sa = w.eval("c2SemanaAnterior()");
    expect(w.eval("c2Pendiente()").id).toBe(sa.id);
    w.eval(`S.c2=[{id:"${sa.id}",anio:${sa.anio},se:${sa.se},v:2,filas:{12:{g:[1,0,2,0,0,0,0,0,0,0,0,0,0,0],t:3}},enviada:iso(hoy)}]`);
    expect(w.eval("c2Pendiente()")).toBe(null);
    expect(w.eval(`c2Total(S.c2[0].filas[12])`)).toBe(3);
    const t = w.responder("cargué la planilla c2")
      .map((x) => (x && x.textContent) || "").join(" ");
    expect(t).toContain("Planilla C2");
  });
});

describe("Sala de situación: comparación y semáforo (datos inventados)", () => {
  it("clasifica como el Boletín Nacional", () => {
    expect(w.eval("salaSemaforo(5,3)").k).toBe("poca");
    expect(w.eval("salaSemaforo(100,50)").k).toBe("alto");
    expect(w.eval("salaSemaforo(130,100)").k).toBe("aumento");
    expect(w.eval("salaSemaforo(105,100)").k).toBe("esperado");
    expect(w.eval("salaSemaforo(60,100)").k).toBe("bajo");
    expect(w.eval("salaSemaforo(40,0)").k).toBe("aumento");
  });
  it("el período anterior tiene la misma duración", () => {
    const r = w.eval('salaRangos("mes")');
    const dias = (x) => Math.round((new Date(x[1]) - new Date(x[0])) / 86400000) + 1;
    expect(dias(r.ant)).toBe(dias(r.act));
    expect(r.aa[0].slice(0, 4)).toBe(String(Number(r.act[0].slice(0, 4)) - 1));
  });
});

describe("Sala de situación: series por semana (datos inventados)", () => {
  it("devuelve 12 semanas seguidas y cuenta dosis y casos", () => {
    const hoy = w.eval("iso(hoy)");
    w.eval(`S.pacientes=[{id:"p1",apellido:"Prueba",nombre:"Uno",nac:"2020-01-01",historial:[{dosis:CAL[0].id,fecha:"${hoy}"},{dosis:CAL[0].id,fecha:"${hoy}"}]}]; S.casos=[{id:"c1",patologia:"varicela",estado:"confirmado",inicio:"${hoy}"}]`);
    const s = w.eval("salaSeries(12)");
    expect(s.length).toBe(12);
    expect(s[11].dosis).toBe(2);
    expect(s[11].casos).toBe(1);
  });
});

describe("Alertas epidemiológicas y gripe (datos inventados)", () => {
  it("las alertas quedan ordenadas por fecha y Gerónimo las lista", () => {
    w.eval(`S.alertasEpi=[{id:"a1",fecha:"2026-11-18",titulo:"Alerta sarampión",fuente:"Epidemiología"},{id:"a2",fecha:"2026-12-01",titulo:"Alerta IRA"}]`);
    expect(w.eval("alertasEpi()[0].titulo")).toBe("Alerta IRA");
    const t = w.responder("alertas epidemiológicas").map((x) => (x && x.textContent) || "").join(" ");
    expect(t).toContain("Alerta sarampión");
  });
  it("tablero de gripe cuenta dosis antigripales del año", () => {
    const hoy = w.eval("iso(hoy)");
    w.eval(`S.pacientes=[{id:"p1",apellido:"Prueba",nombre:"Uno",nac:"1950-01-01",historial:[{dosis:"gripe_65",fecha:"${hoy}"}]}]`);
    const g = w.eval("salaGripe()");
    expect(g.dosis).toBe(1);
    expect(g.personas).toBe(1);
  });
});

describe("Población estimada y tasas (datos inventados)", () => {
  it("usa la planilla 2026 del Centro 41 y permite corregirla", () => {
    w.eval(`S.ajustes=S.ajustes||{}; delete S.ajustes.poblacion; S.ajustes.centroActual="c41"`);
    expect(w.eval("poblacionCentro().total")).toBe(20564);
    expect(w.eval("tasa100k(5,20564)")).toBe(24.3);
    w.eval(`S.ajustes.poblacion={c41:{g:[],total:10000,mef:0}}`);
    expect(w.eval("poblacionCentro().total")).toBe(10000);
    expect(w.eval("poblacionCentro().editada")).toBe(true);
    expect(w.eval("tasa100k(5,10000)")).toBe(50);
    w.eval(`delete S.ajustes.poblacion`);
  });
});

describe("planilla de stock (datos inventados)", () => {
  it("fuente y filas por lote", () => {
    const hoy = w.eval("iso(hoy)");
    w.eval(`S.lotes=[{id:"p1",categoria:"insumo",vacuna:"PRODUCTO A",unidad:"cajas",lote:"L1",vence:"2027-05-01",desde:"${hoy}",movs:[{tipo:"ingreso",cant:10,fecha:"${hoy}",ref:"Remito 123",ts:Date.now()},{tipo:"baja",cant:3,fecha:"${hoy}",motivo:"Consumo",ts:Date.now()}]},{id:"p2",categoria:"insumo",vacuna:"PRODUCTO B",lote:"",vence:"",desde:"${hoy}",movs:[{tipo:"ingreso",cant:5,fecha:"${hoy}"}]}]`);
    const f = w.filasPlanilla("insumo");
    expect(f.length).toBe(2);
    const a = f.find((x) => x.Producto === "PRODUCTO A");
    expect(a.Saldo).toBe(7);
    expect(a.Fuente).toBe("Remito 123");
    expect(f.find((x) => x.Producto === "PRODUCTO B").Fuente).toContain("Anterior");
    expect(w.filasMovimientos("insumo").length).toBe(3);
  });
});

describe("remitos cargados (datos inventados)", () => {
  it("agrupa por remito", () => {
    const hoy = w.eval("iso(hoy)");
    w.eval(`S.lotes=[{id:"r1",categoria:"insumo",vacuna:"A",lote:"L",vence:"2027-01-01",movs:[{tipo:"ingreso",cant:4,fecha:"${hoy}",ref:"remito1.pdf",ts:1}]},{id:"r2",categoria:"insumo",vacuna:"B",lote:"M",vence:"2027-01-01",movs:[{tipo:"ingreso",cant:6,fecha:"${hoy}",ref:"remito1.pdf",ts:2}]}]`);
    const r = w.filasRemitos("");
    expect(r.length).toBe(1);
    expect(r[0].Unidades).toBe(10);
    expect(r[0].Renglones).toBe(2);
  });
});

describe("F4 (datos inventados)", () => {
  it("junta vacunas, solventes y descartables", () => {
    const hoy = w.eval("iso(hoy)");
    w.eval(`S.pacientes=[];S.lotes=[{id:"v1",categoria:"vacuna",vacuna:"BCG",lote:"X1",vence:"2027-01-01",movs:[{tipo:"ingreso",cant:20,fecha:"${hoy}"}]},{id:"i1",categoria:"insumo",vacuna:"Solvente BCG",lote:"S1",vence:"2027-01-01",movs:[{tipo:"ingreso",cant:20,fecha:"${hoy}"}]},{id:"i2",categoria:"insumo",vacuna:"Jeringa 25G x 1",lote:"J1",vence:"2027-01-01",movs:[{tipo:"ingreso",cant:100,fecha:"${hoy}"}]}]`);
    const f = w.filasF4();
    expect(f.vac.find((x) => x.n === "BCG").stock).toBe(20);
    expect(f.vac.find((x) => x.n === "BCG - SOLVENTE").stock).toBe(20);
    expect(f.desc.find((x) => x.n.startsWith("JERINGA 25G")).stock).toBe(100);
    expect(f.gam.length).toBe(4);
  });
});

describe("F4 con presentaciones (datos inventados)", () => {
  it("separa hepatitis y gripe", () => {
    const hoy = w.eval("iso(hoy)");
    w.eval(`S.pacientes=[];S.lotes=[{id:"a",categoria:"vacuna",vacuna:"Hepatitis A",var:"Pediátrica",lote:"A1",vence:"2027-01-01",movs:[{tipo:"ingreso",cant:10,fecha:"${hoy}"}]},{id:"b",categoria:"vacuna",vacuna:"Hepatitis A",var:"Adulto",lote:"A2",vence:"2027-01-01",movs:[{tipo:"ingreso",cant:7,fecha:"${hoy}"}]},{id:"c",categoria:"vacuna",vacuna:"Antigripal",var:"Adyuvantada",lote:"G1",vence:"2027-01-01",movs:[{tipo:"ingreso",cant:5,fecha:"${hoy}"}]},{id:"d",categoria:"vacuna",vacuna:"Antigripal",var:"Pediátrica",lote:"G2",vence:"2027-01-01",movs:[{tipo:"ingreso",cant:3,fecha:"${hoy}"}]}]`);
    const f = w.filasF4();
    const g = (n) => f.vac.find((x) => x.n === n).stock;
    expect(g("HEPATITIS A PEDIÁTRICA")).toBe(10);
    expect(g("HEPATITIS A ADULTO")).toBe(7);
    expect(g("GRIPE ADYUVANTADA")).toBe(5);
    expect(g("GRIPE PEDIÁTRICA")).toBe(3);
    expect(g("GRIPE ADULTO")).toBe("");
  });
});

describe("C2 igual a Acuario (datos inventados)", () => {
  it("migra semanas viejas y arma el mes", () => {
    w.eval(`S.c2=[{id:"2026-10",anio:2026,se:10,filas:{10:{g:[],t:4}}}]`);
    const r = w.c2Semana("2026-10");
    expect(r.v).toBe(2);
    expect(r.filas[12].t).toBe(4);
    const f = w.c2FilasDe([r]);
    expect(f[12]["DIAGNÓSTICO"]).toBe("Diarrea");
    expect(f[12].Total).toBe(4);
    expect(f[58]["DIAGNÓSTICO"]).toBe("Rabia Animal");
    expect(f[59]["DIAGNÓSTICO"]).toContain("Varicela");
  });
});

describe("botones que pasan el evento (datos inventados)", () => {
  it("abrirStock con un evento sigue mostrando vacunas", () => {
    w.eval(`S.lotes=[]`);
    expect(() => w.eval(`abrirStock({type:"click"})`)).not.toThrow();
  });
});

describe("limpieza y papelera (datos inventados)", () => {
  it("vacía una sección a la papelera y la recupera", () => {
    w.eval(`S.turnos=[{id:"t1",fecha:"2026-12-10",nombre:"PRUEBA"}];S.papelera=[]`);
    expect(w.eval(`Almacen.deleteMany("turnos",S.turnos.slice())`)).toBe(1);
    expect(w.eval("S.turnos.length")).toBe(0);
    expect(w.eval(`Almacen.papelera("turnos").length`)).toBe(1);
    expect(w.eval(`Almacen.restore("turnos","t1")`)).toBe(true);
    expect(w.eval("S.turnos.length")).toBe(1);
    expect(w.eval(`etiquetaPapelera({_ent:"turnos",fecha:"2026-12-10",nombre:"PRUEBA"})`)).toContain("PRUEBA");
  });
});

describe("dictado por voz (datos inventados)", () => {
  it("pasa palabras a números y pone mayúsculas", () => {
    expect(w.numerosDeVoz("treinta y siete")).toBe("37");
    expect(w.numerosDeVoz("tres ocho siete cero uno")).toBe("38701");
    expect(w.numerosDeVoz("cuarenta y dos 55")).toBe("4255");
    expect(w.mayusculasDeVoz("avenida san martín")).toBe("Avenida San Martín");
  });
});

describe("dosis por vacuna (datos inventados)", () => {
  it("neumococo muestra 1ra, 2da, 3ra, refuerzo y única", () => {
    const g = w.eval(`GRILLA.find(x=>x[0]==="Neumococo Conjugada VCN 13")`);
    const o = w.dosisOpciones(g);
    expect(o).toEqual(["1ra Dosis", "2da Dosis", "3ra Dosis", "4ta Dosis", "Refuerzo", "Unica Dosis"]);
    expect(w.nDosisDe("3ra Dosis")).toBe("3");
    expect(w.nDosisDe("Refuerzo")).toBe("R");
    expect(w.nDosisDe("Unica Dosis")).toBe("U");
    const hb = w.dosisOpciones(w.eval(`GRILLA.find(x=>x[0]==="Hepatitis B")`));
    expect(hb).toContain("Dosis Neonatal");
    expect(hb).toContain("Refuerzo");
    expect(w.quienAplicaDef()).toContain("Centro de Salud N°");
  });
});

describe("carga universal (datos inventados)", () => {
  it("completa DNI, teléfono y dirección desde el texto", () => {
    const f = w.document.createElement("div");
    f.innerHTML = '<label>DNI<input></label><label>Teléfono<input></label><label>Domicilio y barrio<input></label><label>Fecha de nacimiento<input></label>';
    const t = "Documento Nacional de Identidad: 11222333\nFecha de nacimiento: 01/02/1990 (36 años)\nDirección Particular:\nCalle: PRUEBA 123 Piso: 1. SALTA\nTeléfono Celular : (+54) (+387) 5001122";
    const n = w.camposDeTexto(f, t);
    const v = [...f.querySelectorAll("input")].map((i) => i.value);
    expect(n).toBe(4);
    expect(v[0]).toBe("11222333");
    expect(v[1]).toBe("3875001122");
    expect(v[2]).toContain("PRUEBA 123");
    expect(v[3]).toBe("01/02/1990");
  });
});

describe("notas formales en Word (datos inventados)", () => {
  it("arma un docx válido", async () => {
    const b = w.docxDeParrafos([w.parrafoDocx("Hola", {})]);
    const buf = new Uint8Array(await b.arrayBuffer());
    expect(buf[0]).toBe(0x50);
    expect(buf[1]).toBe(0x4b);
    const txt = Buffer.from(buf).toString("latin1");
    expect(txt).toContain("word/document.xml");
    expect(txt).toContain("Hola");
    expect(w.fechaLargaNota(new Date(2026, 11, 3))).toBe("Salta, 3 de diciembre de 2026.");
  });
});

describe("dirección y teléfono de la pantalla Acuario (datos inventados)", () => {
  it("toma «Calle:» aunque falte «Dirección Particular» y el teléfono con (+54) (+387)", () => {
    const t = "PERSONA PRUEBA ()\nDocumento Nacional de Identidad: 11222333\nFecha de nacimiento: 01/02/2000 (26 años)\nObra Social: Sin Informar Número de Afiliado: 0\nCalle: MANZANA 10 CASA 5 Nro: 12. CP: 4400. Barrio Prueba, SALTA, CAPITAL.\nTeléfono Celular : (+54) (+387) 5551234\nEmail Particular: prueba@example.com";
    const r = w.parsePantallaSalud(t);
    expect(r.domicilio).toContain("MANZANA 10");
    expect(r.telefono).toBe("387 5551234");
  });
});

describe("Gerónimo y los documentos de Vigilancia / Sala de situación", () => {
  it("clasifica boletines y fichas como «vigilancia»", () => {
    expect(w.bibCatsAuto({ n: "boletin_1572026.pdf", p: "SALA DE SITUCION" })).toContain("vigilancia");
    expect(w.bibCatsAuto({ n: "ficha_hantavirus_2026.pdf", p: "SALA DE SITUCION" })).toContain("vigilancia");
    expect(w.bibCatsAuto({ n: "Modelo Informe Epidemiológico.docx", p: "SALA DE SITUCION" })).toContain("vigilancia");
  });
  it("reconoce preguntas de vigilancia", () => {
    expect(w.eval('VIG_Q.test(normBase("¿Cómo notifico un caso sospechoso de coqueluche?"))')).toBe(true);
    expect(w.eval('VIG_Q.test(normBase("¿Qué vacuna le toca a un bebé de 2 meses?"))')).toBe(false);
  });
});

describe("cruce Acuario y SISA (datos inventados)", () => {
  it("empareja por DNI y detecta lo que falta en cada plataforma", () => {
    const A = [{ campos: { apellido: "PRUEBA", nombre: "Ana", dni: "11222333", nac: "2000-02-01", domicilio: "CALLE 1 NRO 2", telefono: "387 5551234" }, dudas: new Set(), vacunas: [] }];
    const S = [{ campos: { apellido: "PRUEBA", nombre: "Ana", dni: "11.222.333", nac: "2000-02-01" }, dudas: new Set(), vacunas: [] }];
    w.__A = A; w.__S = S;
    const pares = w.eval("crucePares(__A,__S)");
    expect(pares.length).toBe(1);
    expect(pares[0].a && pares[0].s).toBeTruthy();
    expect(w.eval("cruceFaltan(__S[0])").join(",")).toContain("dirección");
    expect(w.eval("cruceFaltan(__A[0])").length).toBe(0);
    expect(w.eval('cruceIgual("domicilio",cruceNorm("domicilio","GRUPO 480 BLOCK Nro: 61 Piso 1"),cruceNorm("domicilio","Grupo 480 block nro 61. piso: 1"))')).toBe(true);
  });
  it("arma las preguntas del asistente", () => {
    w.__P = { a: { campos: { apellido: "PRUEBA", nombre: "Ana", dni: "11222333", domicilio: "CALLE 1", telefono: "3875551234" }, dudas: new Set(), vacunas: [{ vac: "Triple viral", fecha: "2020-01-01", lote: "AB12", dosis: "1ra Dosis" }] }, s: { campos: { apellido: "PRUEBA", nombre: "Ana", dni: "11222334" }, dudas: new Set(), vacunas: [] } };
    const q = w.eval("(()=>{ const r={campos:{},vacunas:[]}; return crucePreguntas(__P,r).map(x=>x.tipo+':'+x.k); })()");
    expect([...q]).toContain("elegir:dni");
    expect([...q]).toContain("unico:domicilio");
    expect([...q]).toContain("vacSola:vac");
  });
});

describe("lectura de la tabla de Acuario (datos inventados)", () => {
  it("corrige O/0 en lotes y el número de dosis mal leído", () => {
    expect(w.arreglarLote("FO1")).toBe("F01");
    expect(w.arreglarLote("2338L027E")).toBe("2338L027E");
    expect(w.arreglarLote("COPA")).toBe("COPA");
    expect(w.arreglarDosisOCR("ATG Tra Dosis 03/04/2020")).toContain("1ra Dosis");
  });
  it("no mezcla el lote de una fila con el de la siguiente", () => {
    const t = "ATG Refuerzo 25/06/2015\n=====\nVCN-13 1ra Dosis 19/03/2020\n(Antineumocócica) Lote: 009976 Si";
    const r = w.parseTablaAcuario(t);
    expect(r.length).toBe(2);
    expect(r[0].lote).toBe("");
    expect(r[1].lote).toBe("009976");
  });
  it("puntúa mejor una dirección limpia", () => {
    expect(w.puntosDom("GRUPO 480 BLOCK Nro: 61. Piso: 1 CP: 4400. Castañares, SALTA, CAPITAL")).toBeGreaterThan(w.puntosDom("GRUPO 480 BLOCK Nro: 61. Castañares, Tarn Car (150 c0omeom"));
  });
  it("asistente de revisión pregunta lo que falta y lo dudoso", () => {
    w.__V = [{ P: {}, campoEls: { apellido: { value: "" }, nombre: { value: "Ana" }, dni: { value: "1234" }, nac: { value: "01/02/2000" }, telefono: { value: "3875551234" }, domicilio: { value: "Calle 1" } },
      vs: [{ vac: "", fecha: "", lote: "", raw: "ANTIGRIPAL", _ui: { vSel: {} } }, { vac: "BCG", fecha: "2020-01-01", lote: "A1", _ui: { vSel: {} } }] }];
    const q = w.eval("preguntasRevision(__V)").map(x => x.id);
    expect(q.length).toBe(5);
    expect(w.eval("preguntasRevision(__V).map(x=>x.texto).join('|')")).toMatch(/apellido.*DNI.*vacuna.*fecha.*lote .*raro/s);
  });
  it("vacuna de la tabla: nunca por una sigla suelta", () => {
    expect(w.eval('vacTabla("Neumocóccica","(FA)").vac')).toBe("Neumococo Conjugada VCN 20");
    expect(w.eval('vacTabla("Neumoc6ccica","(FA 12)").vac')).toBe("Neumococo Conjugada VCN 20");
    expect(w.eval('vacTabla("","(FA)").vac')).toBe("");
    expect(w.eval('vacTabla("Fiebre amarilla","").vac')).toBe("Fiebre Amarilla");
  });
  it("segundo lector: confirma, corrige lotes y no inventa vacunas", () => {
    const txt = "vacunas dosis fecha op prestador\nATG Refuerzo 25/06/2015 Si PRUEBA,A\n(Antigripal) Lote: 003256\nVCN-13 1raDosls 19/03/2020 Si PRUEBA,B\n(Antineumococica) Lote: 009976\nNP23 1raDosis 20/06/2020 Si\n(Neumococcica Pollsacarida 23) Lote: T012340 PRUEBA\n";
    w.__T = txt;
    const filas = w.eval("parseTablaAcuario(arreglarDosisOCR(__T))");
    expect(filas.map(f => f.lote).join(",")).toBe("003256,009976,T012340");
    expect(filas[1].dosis).toBe("1ra Dosis");
    w.__P = { vacunas: [
      { vac: "Antigripal", dosis: "Refuerzo", fecha: filas[0].fecha, lote: "003256", duda: [] },
      { vac: "", dosis: "", fecha: filas[1].fecha, lote: "OO9976", duda: ["no dice la dosis"] },
    ] };
    w.__F = filas;
    const r = w.eval("fusionarVacunasPaddle(__P,__F)");
    expect(r.confirmadas).toBe(1);
    expect(r.agregadas).toBe(1);
    const v = w.eval("__P.vacunas");
    expect(v[1].lote).toBe("009976");
    expect(v[1].dosis).toBe("1ra Dosis");
    expect(v[1].duda.join(" ")).toMatch(/dos lectores/);
    expect(v.length).toBe(3);
  });
  it("segundo lector: arma las filas aunque la foto esté torcida", () => {
    // dos filas inclinadas unos 5 grados: sin enderezar, «B» quedaría más abajo que la fila siguiente
    const k = Math.tan(0.087); const bx = (x, y, w) => [[x, y + x * k], [x + w, y + (x + w) * k], [x + w, y + 20 + (x + w) * k], [x, y + 20 + x * k]];
    w.__L = [{ t: "(Antigripal) Lote: 003256", b: bx(10, 100, 300) }, { t: "ATG Refuerzo 25/06/2015", b: bx(10, 40, 250) }, { t: "Si DIAZ", b: bx(600, 40, 100) }, { t: "x", b: bx(10, 160, 40) }];
    expect(w.eval("filasDePaddle(__L)").split("\n")).toEqual(["ATG Refuerzo 25/06/2015 Si DIAZ", "(Antigripal) Lote: 003256", "x"]);
  });
  it("Gerónimo contesta vigilancia: semana, qué se notifica y fichas", () => {
    const txt = q => w.eval(`(function(){ const r=responder(${JSON.stringify(q)}); return (Array.isArray(r)?r:[r]).map(x=>x&&x.textContent?x.textContent:String(x)).join(" "); })()`);
    expect(txt("en que semana epidemiologica estamos")).toMatch(/Estamos en la SE \d+\/\d{4}/);
    expect(txt("¿qué tengo que notificar si hay un caso sospechoso de sarampión?")).toMatch(/Plazo:.*inmediata/);
    expect(txt("dame la ficha de coqueluche")).toMatch(/Coqueluche/);
    expect(txt("qué eventos se notifican semanalmente")).toMatch(/Dengue/);
    expect(txt("cuantos casos de dengue hay esta semana")).toMatch(/casos?/);
  });
});
