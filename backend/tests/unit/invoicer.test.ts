import assert from "node:assert/strict";
import test from "node:test";
import { INVOICING_DISABLED, readInvoicer } from "../../src/modules/billing/invoicer";

const sampleIssuer = {
  id: 1,
  ruc: "1100000000001",
  razonSocial: "MAKU SUSHI",
  nombreEmpresa: "MAKU SUSHI",
  direccion: "Loja",
  email: "info@maku.ec",
  celular: "0999999999",
  establecimiento: "001",
  puntoEmision: "001",
  regimen: "REGIMEN GENERAL",
  obligadoContabilidad: false,
  startSecuencial: "000000001",
  ambiente: 1,
  firmaElectronica: "enc",
  codigoSri: "enc",
  firmaVence: null,
  logo: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

test("readInvoicer bloquea facturación cuando invoicingEnabled es false aunque tenga RUC/firma", () => {
  const res = readInvoicer({
    parentId: null,
    invoicingEnabled: false,
    address: "Loja",
    invoiceEstab: null,
    invoicePoint: null,
    invoiceStart: null,
    invoiceAddress: null,
    issuer: sampleIssuer,
    parent: null,
  });
  assert.equal(res.invoicer, null);
  assert.equal(res.error, INVOICING_DISABLED);
});

test("readInvoicer permite facturación cuando invoicingEnabled es true", () => {
  const res = readInvoicer({
    parentId: null,
    invoicingEnabled: true,
    address: "Loja",
    invoiceEstab: null,
    invoicePoint: null,
    invoiceStart: null,
    invoiceAddress: null,
    issuer: sampleIssuer,
    parent: null,
  });
  assert.equal(res.error, null);
  assert.equal(res.invoicer?.establecimiento, "001");
});
