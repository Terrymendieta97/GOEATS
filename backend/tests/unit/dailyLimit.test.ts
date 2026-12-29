import assert from "node:assert/strict";
import { test } from "node:test";
import { prisma } from "../../src/config/database";
import { checkDailyLimits } from "../../src/utils/dailyLimit";

// It runs inside the transaction of each order. Asking for another connection from there left the server stuck
// with as many orders at once as connections: 4 on a small server
test("el límite del día se revisa con la conexión del pedido, sin pedir otra", async () => {
  const outside = async () => { throw new Error("consultó la base por fuera de la transacción"); };
  Object.assign(prisma.menuItemVariant, { findMany: outside });
  Object.assign(prisma.orderItem, { findMany: outside, groupBy: outside });

  let reads = 0;
  const tx = { menuItemVariant: { findMany: async () => { reads++; return []; } } };
  await checkDailyLimits(tx as never, [{ variantId: 1, quantity: 2 }], [{ variantId: 1, quantity: 1 }]);
  assert.ok(reads > 0);
});
