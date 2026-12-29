import assert from "node:assert/strict";
import { test } from "node:test";
import { plusShouldExpire } from "../../src/utils/plus";

const now = new Date("2026-12-29T12:00:00.000Z");
const past = new Date("2026-06-01T00:00:00.000Z");
const future = new Date("2027-06-01T00:00:00.000Z");

// El Plus que regala el admin a mano no tiene fin: no debe apagarse solo,
// aunque el cliente haya tenido antes un Plus pagado ya vencido (ese es el bug).
test("Plus regalado por el admin no se apaga, aunque haya un Plus pagado viejo vencido", () => {
  assert.equal(plusShouldExpire({ isPlus: true, plusGiftedAt: now, end: past, now }), false);
});

test("Plus pagado vencido sí se apaga", () => {
  assert.equal(plusShouldExpire({ isPlus: true, plusGiftedAt: null, end: past, now }), true);
});

test("Plus pagado vigente no se apaga", () => {
  assert.equal(plusShouldExpire({ isPlus: true, plusGiftedAt: null, end: future, now }), false);
});

test("Plus regalado sin compras (sin fin) no se apaga", () => {
  assert.equal(plusShouldExpire({ isPlus: true, plusGiftedAt: now, end: null, now }), false);
});

test("un cliente sin Plus nunca 'se apaga'", () => {
  assert.equal(plusShouldExpire({ isPlus: false, plusGiftedAt: null, end: past, now }), false);
});
