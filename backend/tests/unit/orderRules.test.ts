import assert from "node:assert/strict";
import { test } from "node:test";
import { getDeliveryPaymentError } from "../../src/utils/orderRules";

// Un pedido con tarjeta se paga en línea antes de entregar; solo el efectivo se cobra en la puerta.
// Si una tarjeta llega sin pagar a la entrega, no debe poder entregarse (si no, quedaría como cobrado sin que nadie pague).

test("tarjeta sin pagar: no se puede entregar", () => {
  const error = getDeliveryPaymentError({
    paymentMethodString: "CARD",
    paymentStatus: "PENDING",
    payphoneTransactionId: null,
  });
  assert.ok(error, "debería devolver un mensaje de error");
});

test("tarjeta pagada con PayPhone: se puede entregar", () => {
  assert.equal(
    getDeliveryPaymentError({ paymentMethodString: "CARD", paymentStatus: "PENDING", payphoneTransactionId: "pp_123" }),
    null
  );
});

test("tarjeta aprobada: se puede entregar", () => {
  assert.equal(
    getDeliveryPaymentError({ paymentMethodString: "CARD", paymentStatus: "APPROVED", payphoneTransactionId: null }),
    null
  );
});

test("efectivo sin pagar: se puede entregar (se cobra al entregar)", () => {
  assert.equal(
    getDeliveryPaymentError({ paymentMethodString: "CASH", paymentStatus: "PENDING", payphoneTransactionId: null }),
    null
  );
});

test("efectivo sin forma de pago escrita: se puede entregar", () => {
  // Un pedido en efectivo puede llegar sin la forma de pago escrita (vacía). No debe bloquearse.
  assert.equal(
    getDeliveryPaymentError({ paymentMethodString: "", paymentStatus: "PENDING", payphoneTransactionId: null }),
    null
  );
  assert.equal(
    getDeliveryPaymentError({ paymentMethodString: null as unknown as string, paymentStatus: "PENDING", payphoneTransactionId: null }),
    null
  );
});

test("transferencia sin verificar: no se puede entregar", () => {
  const error = getDeliveryPaymentError({
    paymentMethodString: "TRANSFER",
    paymentStatus: "PENDING",
    payphoneTransactionId: null,
  });
  assert.ok(error, "la transferencia sin verificar tampoco debe entregarse");
});
