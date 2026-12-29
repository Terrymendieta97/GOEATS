import test from "node:test";
import assert from "node:assert/strict";
import {
  computeVisibilityBoost,
  CouponLike,
  evaluateCoupon,
  formatCouponBadge,
  getCouponAmount,
  getEligibleSubtotal,
  normalizeCouponCode,
} from "../../src/modules/coupons/couponCalc";

function makeCoupon(overrides: Partial<CouponLike> = {}): CouponLike {
  return {
    id: 1,
    code: "MAKU15",
    title: "15% en platos sin promoción",
    description: null,
    ownerType: "RESTAURANT",
    restaurantId: 10,
    applyAllBranches: false,
    discountType: "PERCENT",
    discountValue: 15,
    maxDiscount: 5,
    minOrderAmount: 0,
    isPublic: true,
    firstOrderOnly: false,
    city: null,
    startsAt: null,
    endsAt: null,
    validDays: null,
    validFromHour: null,
    validToHour: null,
    maxUses: 100,
    maxUsesPerUser: 1,
    usedCount: 0,
    isActive: true,
    ...overrides,
  };
}

test("excluye productos en promoción y aplica cupón solo a platos normales en carrito mixto", () => {
  const coupon = makeCoupon({ discountType: "PERCENT", discountValue: 20, maxDiscount: null });
  const res = evaluateCoupon({
    coupon,
    restaurantId: 10,
    items: [
      { subtotal: 12, isPromo: true }, // en promo: excluido
      { subtotal: 10, isPromo: false }, // normal: elegible
    ],
  });
  assert.equal(res.valid, true);
  assert.equal(res.eligibleSubtotal, 10);
  assert.equal(res.excludedPromoSubtotal, 12);
  assert.equal(res.excludedPromoCount, 1);
  assert.equal(res.discountAmount, 2);
});

test("rechaza el cupón cuando todo el carrito está en promoción o es regalo", () => {
  const coupon = makeCoupon();
  const res = evaluateCoupon({
    coupon,
    restaurantId: 10,
    items: [
      { subtotal: 15, isPromo: true },
      { subtotal: 5, isPromo: false, isGift: true },
    ],
  });
  assert.equal(res.valid, false);
  assert.match(res.reason || "", /no están en promoción/i);
  assert.equal(res.discountAmount, 0);
});

test("respeta el tope máximo de descuento en porcentaje y pedido mínimo elegible", () => {
  const coupon = makeCoupon({ discountType: "PERCENT", discountValue: 25, maxDiscount: 4, minOrderAmount: 15 });
  const tooLow = evaluateCoupon({
    coupon,
    restaurantId: 10,
    items: [
      { subtotal: 20, isPromo: true },
      { subtotal: 10, isPromo: false },
    ],
  });
  assert.equal(tooLow.valid, false);

  const ok = evaluateCoupon({
    coupon,
    restaurantId: 10,
    items: [{ subtotal: 30, isPromo: false }],
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.discountAmount, 4); // 25% de 30 = 7.50, topado a 4.00
});

test("campaña de SuperAdmin solo aplica si el restaurante aceptó participar", () => {
  const campaign = makeCoupon({
    code: "LOJAEATS",
    ownerType: "PLATFORM",
    restaurantId: null,
    discountType: "FIXED",
    discountValue: 3,
    city: "Loja",
  });

  const notJoined = evaluateCoupon({
    coupon: campaign,
    restaurantId: 10,
    restaurantCity: "Av. 10 de Agosto, Loja",
    restaurantParticipates: false,
    items: [{ subtotal: 15, isPromo: false }],
  });
  assert.equal(notJoined.valid, false);

  const joined = evaluateCoupon({
    coupon: campaign,
    restaurantId: 10,
    restaurantCity: "Av. 10 de Agosto, Loja",
    restaurantParticipates: true,
    items: [{ subtotal: 15, isPromo: false }],
  });
  assert.equal(joined.valid, true);
  assert.equal(joined.discountAmount, 3);
});

test("respeta horario de horas valle en hora Ecuador y límite por cliente", () => {
  const happyHour = makeCoupon({
    validDays: "1,2,3,4", // Lun-Jue
    validFromHour: 14,
    validToHour: 17,
    maxUsesPerUser: 1,
  });
  // 2026-12-28 es Lunes; 20:00 UTC = 15:00 hora Ecuador
  const validTime = new Date("2026-12-28T20:00:00Z");
  const outsideTime = new Date("2026-12-28T23:00:00Z"); // 18:00 hora Ecuador

  assert.equal(
    evaluateCoupon({ coupon: happyHour, restaurantId: 10, items: [{ subtotal: 20, isPromo: false }], now: validTime }).valid,
    true
  );
  assert.equal(
    evaluateCoupon({ coupon: happyHour, restaurantId: 10, items: [{ subtotal: 20, isPromo: false }], now: outsideTime }).valid,
    false
  );
  assert.equal(
    evaluateCoupon({
      coupon: happyHour,
      restaurantId: 10,
      items: [{ subtotal: 20, isPromo: false }],
      userRedemptionsCount: 1,
      now: validTime,
    }).valid,
    false
  );
});

test("boost de visibilidad premia más participaciones en campañas de SuperAdmin", () => {
  assert.equal(computeVisibilityBoost(0, 0), 0);
  assert.equal(computeVisibilityBoost(0, 1), 8);
  assert.equal(computeVisibilityBoost(1, 0), 25);
  assert.equal(computeVisibilityBoost(3, 1), 83);
  assert.ok(computeVisibilityBoost(2, 0) > computeVisibilityBoost(1, 2));
  assert.equal(normalizeCouponCode("  mákú 10! "), "MAKU10");
  assert.equal(formatCouponBadge({ discountType: "PERCENT", discountValue: 15, maxDiscount: 5 }), "-15%");
  assert.equal(formatCouponBadge({ discountType: "FIXED", discountValue: 3.5, maxDiscount: null }), "-$3.50");
});

test("al cambiar los platos, el descuento sigue al cupón y nunca pasa de los platos que sí aplican", () => {
  const percent = { discountType: "PERCENT", discountValue: 20, maxDiscount: 5 };
  const fixed = { discountType: "FIXED", discountValue: 8, maxDiscount: null };
  const eligible = getEligibleSubtotal([
    { subtotal: 20, isPromo: false },
    { subtotal: 9, isPromo: true },
    { subtotal: 4, isPromo: false, isGift: true },
  ]);
  assert.equal(eligible, 20);
  assert.equal(getCouponAmount(percent, eligible), 4);
  assert.equal(getCouponAmount(percent, 100), 5, "el tope");
  assert.equal(getCouponAmount(fixed, eligible), 8);
  assert.equal(getCouponAmount(fixed, 6), 6, "no más que los platos");
  assert.equal(getCouponAmount(fixed, 0), 0);
});
