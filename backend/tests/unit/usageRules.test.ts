import assert from "node:assert/strict";
import { test } from "node:test";
import { ecuadorMonthBounds, evaluateUsage, isLaunchPromoJoinOpen, type PlanTierLike } from "../../src/modules/restaurant-plan/usageRules";

const TIERS: PlanTierLike[] = [
  { id: 1, code: "FREE", name: "Gratis", sortOrder: 0, isFree: true, isActive: true, monthlyPrice: 0, annualPrice: 0, branchMonthlyPrice: 0, branchAnnualPrice: 0, maxOrdersPerMonth: 100, maxInvoicesPerMonth: 100 },
  { id: 2, code: "BASIC", name: "Básico", sortOrder: 1, isFree: false, isActive: true, monthlyPrice: 12, annualPrice: 120, branchMonthlyPrice: 5, branchAnnualPrice: 50, maxOrdersPerMonth: 300, maxInvoicesPerMonth: 300 },
  { id: 3, code: "GROWTH", name: "Crecimiento", sortOrder: 2, isFree: false, isActive: true, monthlyPrice: 25, annualPrice: 250, branchMonthlyPrice: 8, branchAnnualPrice: 80, maxOrdersPerMonth: 800, maxInvoicesPerMonth: 800 },
  { id: 4, code: "UNLIMITED", name: "Ilimitado", sortOrder: 3, isFree: false, isActive: true, monthlyPrice: 45, annualPrice: 450, branchMonthlyPrice: 12, branchAnnualPrice: 120, maxOrdersPerMonth: null, maxInvoicesPerMonth: null },
];

test("mes en hora de Ecuador no cambia antes de medianoche local", () => {
  // 2026-12-31 23:30 en Ecuador = 2027-01-01 04:30 UTC -> sigue siendo diciembre 2026
  const lateDec = new Date("2027-01-01T04:30:00.000Z");
  const bounds = ecuadorMonthBounds(lateDec);
  assert.equal(bounds.start.toISOString(), "2026-12-01T05:00:00.000Z");
  assert.equal(bounds.end.toISOString(), "2027-01-01T05:00:00.000Z");
});

test("avisa cuando faltan 10 o menos pedidos/facturas y sugiere el siguiente plan", () => {
  const now = new Date("2026-12-15T15:00:00.000Z");
  const calm = evaluateUsage({ usedOrders: 89, usedInvoices: 50, tier: TIERS[0], allTiers: TIERS, planFreeUntil: null, freeMode: "DATE", launchPromoApplied: false, warnAt: 10, now });
  assert.equal(calm.shouldWarn, false);
  assert.equal(calm.orders.remaining, 11);

  const warn = evaluateUsage({ usedOrders: 90, usedInvoices: 50, tier: TIERS[0], allTiers: TIERS, planFreeUntil: null, freeMode: "DATE", launchPromoApplied: false, warnAt: 10, now });
  assert.equal(warn.shouldWarn, true);
  assert.equal(warn.orders.remaining, 10);
  assert.equal(warn.orders.reached, false);
  assert.equal(warn.nextTier?.code, "BASIC");

  const full = evaluateUsage({ usedOrders: 100, usedInvoices: 100, tier: TIERS[0], allTiers: TIERS, planFreeUntil: null, freeMode: "DATE", launchPromoApplied: false, warnAt: 10, now });
  assert.equal(full.orders.reached, true);
  assert.equal(full.invoices.reached, true);
  assert.equal(full.orders.remaining, 0);
});

test("beneficiario de campaña de 1 año gratis y plan Ilimitado nunca tienen tope", () => {
  const now = new Date("2026-12-15T15:00:00.000Z");
  const launch = evaluateUsage({
    usedOrders: 950,
    usedInvoices: 950,
    tier: TIERS[0],
    allTiers: TIERS,
    planFreeUntil: new Date("2027-12-15T15:00:00.000Z"),
    freeMode: "DATE",
    launchPromoApplied: true,
    now,
  });
  assert.equal(launch.unlimited, true);
  assert.equal(launch.unlimitedReason, "LAUNCH_PROMO");
  assert.equal(launch.orders.reached, false);
  assert.equal(launch.shouldWarn, false);

  const unlimitedTier = evaluateUsage({
    usedOrders: 5000,
    usedInvoices: 5000,
    tier: TIERS[3],
    allTiers: TIERS,
    planFreeUntil: null,
    freeMode: "DATE",
    launchPromoApplied: false,
    now,
  });
  assert.equal(unlimitedTier.unlimited, true);
  assert.equal(unlimitedTier.unlimitedReason, "UNLIMITED_TIER");
  assert.equal(unlimitedTier.nextTier, null);
});

test("campaña de 1 año gratis aplica solo hasta la fecha límite de ingreso", () => {
  const cutoff = new Date("2027-02-01T04:59:59.999Z");
  assert.equal(isLaunchPromoJoinOpen({ launchPromoEnabled: true, launchPromoJoinUntil: cutoff }, new Date("2027-01-31T20:00:00.000Z")), true);
  assert.equal(isLaunchPromoJoinOpen({ launchPromoEnabled: true, launchPromoJoinUntil: cutoff }, new Date("2027-02-01T05:00:00.000Z")), false);
  assert.equal(isLaunchPromoJoinOpen({ launchPromoEnabled: false, launchPromoJoinUntil: cutoff }, new Date("2027-01-15T12:00:00.000Z")), false);
});
