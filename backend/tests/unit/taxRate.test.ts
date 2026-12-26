import assert from "node:assert/strict";
import test from "node:test";
import { isValidTaxRate, parseEcuadorDateBoundary, resolveEffectiveTaxRate } from "../../src/utils/taxRate";
import { generateInvoiceXml } from "../../src/services/sri/xml-generator";
import { getInvoiceAmounts } from "../../src/services/sri/invoiceLines";

test("acepta las tarifas oficiales del SRI incluyendo 8% turístico y 0%", () => {
  for (const rate of [0, 5, 8, 12, 15]) {
    assert.equal(isValidTaxRate(rate), true);
  }
  assert.equal(isValidTaxRate(10), false);
  assert.equal(isValidTaxRate(-1), false);
});

test("IVA temporal de feriado (8%) se activa dentro del rango Ecuador y vuelve solo a 15% al terminar", () => {
  const start = parseEcuadorDateBoundary("2026-02-14", "start");
  const end = parseEcuadorDateBoundary("2026-02-17", "end");
  const cfg = { taxRate: 15, tempTaxRate: 8, tempTaxStartsAt: start, tempTaxEndsAt: end };

  // Antes del feriado (13 feb 23:59 hora Ecuador)
  const before = resolveEffectiveTaxRate(cfg, new Date("2026-02-13T23:59:00.000-05:00"));
  assert.equal(before.effectiveTaxRate, 15);
  assert.equal(before.isTempTaxActive, false);

  // Durante el feriado (15 feb 12:00 hora Ecuador)
  const during = resolveEffectiveTaxRate(cfg, new Date("2026-02-15T12:00:00.000-05:00"));
  assert.equal(during.effectiveTaxRate, 8);
  assert.equal(during.isTempTaxActive, true);

  // Después del feriado (18 feb 00:00:01 hora Ecuador) -> regresa automáticamente a 15%
  const after = resolveEffectiveTaxRate(cfg, new Date("2026-02-18T00:00:01.000-05:00"));
  assert.equal(after.effectiveTaxRate, 15);
  assert.equal(after.isTempTaxActive, false);
});

test("XML SRI con IVA 8% genera codigoPorcentaje 8 y tarifa 8.00", () => {
  const amounts = getInvoiceAmounts({ items: [{ price: 10.8, quantity: 1 }], discount: 0, total: 10.8, taxRate: 8 });
  assert.ok(amounts);
  const xml = generateInvoiceXml({
    claveAcceso: "0".repeat(49),
    secuencial: "000000001",
    ambiente: 1,
    establecimiento: "001",
    puntoEmision: "001",
    fechaEmision: new Date("2026-02-15T12:00:00.000-05:00"),
    taxRate: 8,
    amounts,
    items: [{ name: "Rollos", code: "R1", quantity: 1 }],
    payments: [{ code: "01", total: 10.8 }],
    emisor: {
      ruc: "1100000000001",
      razonSocial: "MAKU SUSHI",
      nombreComercial: "MAKU SUSHI",
      direccion: "Loja",
      obligadoContabilidad: false,
      regimen: "GENERAL",
    },
    comprador: {
      nombres: "CONSUMIDOR FINAL",
      tipoIdentificacion: "07",
      identificacion: "9999999999999",
      email: "",
    },
  });
  assert.match(xml, /<codigoPorcentaje>8<\/codigoPorcentaje>/);
  assert.match(xml, /<tarifa>8\.00<\/tarifa>/);
});
