import assert from "node:assert/strict";
import test from "node:test";
import { calculatePayphoneNet, clampCommissionPercent } from "../../src/modules/payments/cardFee";
import { getInvoiceAmounts } from "../../src/services/sri/invoiceLines";

test("cliente paga exacto el precio de carta y el local calcula su neto tras comisión PayPhone (5.75%)", () => {
  const res = calculatePayphoneNet(10, 5.75);
  assert.equal(res.chargeTotal, 10);
  assert.equal(res.commissionAmount, 0.58);
  assert.equal(res.netToRestaurant, 9.42);
  assert.equal(res.commissionCents + res.netCents, res.chargeCents);
});

test("comisión 0% o monto 0 deja el 100% limpio", () => {
  assert.equal(calculatePayphoneNet(15.5, 0).commissionAmount, 0);
  assert.equal(calculatePayphoneNet(15.5, 0).netToRestaurant, 15.5);
  assert.equal(calculatePayphoneNet(0, 5.75).chargeTotal, 0);
});

test("clampCommissionPercent limita entre 0 y 15%", () => {
  assert.equal(clampCommissionPercent(-3), 0);
  assert.equal(clampCommissionPercent(25), 15);
  assert.equal(clampCommissionPercent(5.756), 5.76);
});

test("factura SRI cuadra al centavo con el total cobrado en PayPhone sin recargo al cliente", () => {
  const items = [{ price: 15.8, quantity: 1 }];
  const invoice = getInvoiceAmounts({
    items,
    discount: 0,
    total: 15.8,
    taxRate: 15,
  });
  assert.ok(invoice, "la factura debe cuadrar exactamente con el cobro de PayPhone");
  assert.equal(invoice.total, 15.8);
  assert.equal(invoice.lines.length, 1);
});
