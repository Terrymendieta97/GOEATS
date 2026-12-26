import assert from "node:assert/strict";
import test from "node:test";
import {
  countPendingByType,
  filterPaymentOrders,
  pickNextPendingId,
  relativeTimeEs,
} from "./paymentsQueue.ts";

const sampleOrders = [
  {
    id: 1,
    type: "RESTAURANT_PLAN",
    planName: "Plan Básico (Mensual)",
    amount: 25,
    paymentMethod: "TRANSFER",
    status: "PENDING",
    createdAt: "2026-12-26T17:00:00.000Z",
    restaurant: { id: 10, name: "Maku Sushi" },
    planTier: { id: 2, code: "BASIC", name: "Básico", maxOrdersPerMonth: 300, maxInvoicesPerMonth: 300 },
    user: { id: 2, name: "Dueño Maku", username: "owner", role: "RESTAURANT_OWNER" },
  },
  {
    id: 2,
    type: "RECHARGE",
    planName: "Recarga $10",
    amount: 10,
    paymentMethod: "TRANSFER",
    status: "PENDING",
    createdAt: "2026-12-26T17:10:00.000Z",
    user: { id: 3, name: "Carlos Moto", username: "driver", role: "MOTORIZADO", walletBalance: 5 },
  },
  {
    id: 3,
    type: "PLUS_SUBSCRIPTION",
    planName: "Plus mensual",
    amount: 4.99,
    paymentMethod: "TRANSFER",
    status: "PENDING",
    createdAt: "2026-12-26T17:20:00.000Z",
    user: { id: 4, name: "Ana Cliente", username: "cliente", role: "CUSTOMER", isPlus: false },
  },
  {
    id: 4,
    type: "RECHARGE",
    planName: "Recarga $20",
    amount: 20,
    paymentMethod: "TRANSFER",
    status: "APPROVED",
    createdAt: "2026-12-26T16:00:00.000Z",
    user: { id: 3, name: "Carlos Moto", username: "driver", role: "MOTORIZADO", walletBalance: 25 },
  },
  {
    id: 5,
    type: "PLUS_SUBSCRIPTION",
    planName: "Plus anual",
    amount: 45,
    paymentMethod: "TRANSFER",
    status: "REJECTED",
    createdAt: "2026-12-25T16:00:00.000Z",
    user: { id: 5, name: "Luis", username: "luis", role: "CUSTOMER", isPlus: false },
  },
];

test("countPendingByType counts pending orders per category accurately", () => {
  const counts = countPendingByType(sampleOrders);
  assert.deepEqual(counts, {
    ALL: 3,
    RESTAURANT_PLAN: 1,
    RECHARGE: 1,
    PLUS_SUBSCRIPTION: 1,
  });
});

test("filterPaymentOrders filters by type, status, and search term", () => {
  const pendingAll = filterPaymentOrders(sampleOrders, "ALL", "PENDING", "");
  assert.deepEqual(pendingAll.map((o) => o.id), [3, 2, 1]);

  const plans = filterPaymentOrders(sampleOrders, "RESTAURANT_PLAN", "PENDING", "maku");
  assert.deepEqual(plans.map((o) => o.id), [1]);

  const approved = filterPaymentOrders(sampleOrders, "RECHARGE", "APPROVED", "");
  assert.deepEqual(approved.map((o) => o.id), [4]);

  const rejected = filterPaymentOrders(sampleOrders, "ALL", "REJECTED", "luis");
  assert.deepEqual(rejected.map((o) => o.id), [5]);
});

test("pickNextPendingId automatically advances to the next pending order in queue", () => {
  const queue = filterPaymentOrders(sampleOrders, "ALL", "PENDING", "");
  // Queue order is [3, 2, 1]
  assert.equal(pickNextPendingId(queue, 3), 2);
  assert.equal(pickNextPendingId(queue, 2), 1);
  assert.equal(pickNextPendingId(queue, 1), 3);
  assert.equal(pickNextPendingId([queue[0]], queue[0].id), null);
});

test("relativeTimeEs formats elapsed time cleanly in Spanish", () => {
  const now = new Date("2026-12-26T18:00:00.000Z").getTime();
  assert.equal(relativeTimeEs("2026-12-26T17:59:40.000Z", now), "Ahora mismo");
  assert.equal(relativeTimeEs("2026-12-26T17:45:00.000Z", now), "Hace 15 min");
  assert.equal(relativeTimeEs("2026-12-26T15:00:00.000Z", now), "Hace 3 h");
  assert.equal(relativeTimeEs("2026-12-24T18:00:00.000Z", now), "Hace 2 días");
});
