export interface CouponLike {
  id: number;
  code: string;
  title: string;
  description?: string | null;
  ownerType: string; // "RESTAURANT" | "PLATFORM"
  restaurantId: number | null;
  applyAllBranches: boolean;
  discountType: string; // "PERCENT" | "FIXED"
  discountValue: number;
  maxDiscount: number | null;
  minOrderAmount: number;
  isPublic: boolean;
  firstOrderOnly: boolean;
  city: string | null;
  startsAt: Date | null;
  endsAt: Date | null;
  validDays: string | null;
  validFromHour: number | null;
  validToHour: number | null;
  maxUses: number | null;
  maxUsesPerUser: number;
  usedCount: number;
  isActive: boolean;
}

export interface CouponCartItem {
  subtotal: number;
  isPromo: boolean;
  isGift?: boolean;
}

export interface CouponValidationContext {
  coupon: CouponLike;
  items: CouponCartItem[];
  restaurantId: number;
  restaurantCity?: string | null;
  sameOwnerBranch?: boolean;
  restaurantParticipates?: boolean;
  userRedemptionsCount?: number;
  isCustomerFirstOrder?: boolean;
  now?: Date;
}

export interface CouponValidationResult {
  valid: boolean;
  reason?: string;
  eligibleSubtotal: number;
  excludedPromoSubtotal: number;
  excludedPromoCount: number;
  discountAmount: number;
}

export function normalizeCouponCode(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .toUpperCase()
    .slice(0, 40);
}

export function roundMoney(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Returns { dayOfWeek: 0..6 (0=Sun), hour: 0..23 } in Ecuador local time (UTC-5, no DST).
 */
export function getEcuadorDayHour(now: Date = new Date()): { dayOfWeek: number; hour: number } {
  const ecMs = now.getTime() - 5 * 60 * 60 * 1000;
  const ec = new Date(ecMs);
  return {
    dayOfWeek: ec.getUTCDay(),
    hour: ec.getUTCHours(),
  };
}

export function isCouponActiveNow(coupon: CouponLike, now: Date = new Date()): boolean {
  if (!coupon.isActive) return false;
  if (coupon.startsAt && now < coupon.startsAt) return false;
  if (coupon.endsAt && now > coupon.endsAt) return false;
  if (coupon.maxUses != null && coupon.usedCount >= coupon.maxUses) return false;
  return true;
}

export function formatCouponBadge(coupon: Pick<CouponLike, "discountType" | "discountValue" | "maxDiscount">): string {
  if (coupon.discountType === "PERCENT") {
    const pct = Math.round(coupon.discountValue);
    return `-${pct}%`;
  }
  return `-$${Number(coupon.discountValue).toFixed(2)}`;
}

/**
 * Computes a deterministic visibility boost score for a restaurant in public listings & Recomendados.
 * Each active SuperAdmin campaign participation gives a strong boost (+25 pts),
 * and having active public restaurant coupons gives a smaller organic boost (+8 pts, capped at +16).
 */
export function computeVisibilityBoost(activeCampaignParticipations: number, activePublicRestaurantCoupons: number): number {
  const campaigns = Math.max(0, Math.floor(activeCampaignParticipations));
  const ownPublic = Math.min(2, Math.max(0, Math.floor(activePublicRestaurantCoupons)));
  return campaigns * 25 + ownPublic * 8;
}

/** What the coupon takes off: its percentage with its cap, or its fixed amount. Never more than the dishes it applies to. */
export function getCouponAmount(
  coupon: Pick<CouponLike, "discountType" | "discountValue" | "maxDiscount">,
  eligibleSubtotal: number
): number {
  let amount = roundMoney(coupon.discountValue);
  if (coupon.discountType === "PERCENT") {
    amount = roundMoney((eligibleSubtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscount != null && coupon.maxDiscount > 0) amount = Math.min(amount, roundMoney(coupon.maxDiscount));
  }
  return Math.min(amount, eligibleSubtotal);
}

/** Dishes that are not in promotion nor a gift: the only ones a coupon applies to. */
export function getEligibleSubtotal(items: CouponCartItem[]): number {
  return roundMoney(items.reduce((sum, item) => (item.isPromo || item.isGift ? sum : sum + Math.max(0, Number(item.subtotal) || 0)), 0));
}

export function evaluateCoupon(ctx: CouponValidationContext): CouponValidationResult {
  const { coupon, items, now = new Date() } = ctx;

  let eligibleSubtotal = 0;
  let excludedPromoSubtotal = 0;
  let excludedPromoCount = 0;

  for (const item of items) {
    const sub = Math.max(0, Number(item.subtotal) || 0);
    if (item.isPromo || item.isGift) {
      excludedPromoSubtotal += sub;
      excludedPromoCount += 1;
    } else {
      eligibleSubtotal += sub;
    }
  }
  eligibleSubtotal = roundMoney(eligibleSubtotal);
  excludedPromoSubtotal = roundMoney(excludedPromoSubtotal);

  const fail = (reason: string): CouponValidationResult => ({
    valid: false,
    reason,
    eligibleSubtotal,
    excludedPromoSubtotal,
    excludedPromoCount,
    discountAmount: 0,
  });

  if (!coupon.isActive) {
    return fail("Este cupón ya no está activo.");
  }
  if (coupon.startsAt && now < coupon.startsAt) {
    return fail("Este cupón todavía no inicia.");
  }
  if (coupon.endsAt && now > coupon.endsAt) {
    return fail("Este cupón ya venció.");
  }
  if (coupon.maxUses != null && coupon.usedCount >= coupon.maxUses) {
    return fail("Este cupón ya alcanzó su límite de usos.");
  }

  // Scope check: Restaurant coupon vs SuperAdmin opt-in campaign
  if (coupon.ownerType === "RESTAURANT") {
    const matchesRestaurant =
      coupon.restaurantId === ctx.restaurantId ||
      (coupon.applyAllBranches && Boolean(ctx.sameOwnerBranch));
    if (!matchesRestaurant) {
      return fail("Este cupón no aplica en este restaurante.");
    }
  } else if (coupon.ownerType === "PLATFORM") {
    if (!ctx.restaurantParticipates) {
      return fail("Este restaurante no participa en esta campaña de GoEats.");
    }
    if (coupon.city && ctx.restaurantCity) {
      const targetCity = coupon.city.trim().toLowerCase();
      const restCity = ctx.restaurantCity.trim().toLowerCase();
      if (targetCity && !restCity.includes(targetCity)) {
        return fail(`Este cupón aplica solo en ${coupon.city}.`);
      }
    }
  }

  // Day-of-week and hour-of-day check in Ecuador time
  const { dayOfWeek, hour } = getEcuadorDayHour(now);
  if (coupon.validDays && coupon.validDays.trim().length > 0) {
    const allowedDays = coupon.validDays
      .split(",")
      .map((d) => parseInt(d.trim(), 10))
      .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
    if (allowedDays.length > 0 && !allowedDays.includes(dayOfWeek)) {
      return fail("Este cupón no está vigente hoy.");
    }
  }
  if (coupon.validFromHour != null && coupon.validToHour != null) {
    const from = coupon.validFromHour;
    const to = coupon.validToHour;
    const inRange = from <= to ? hour >= from && hour < to : hour >= from || hour < to;
    if (!inRange) {
      return fail(`Este cupón aplica de ${String(from).padStart(2, "0")}:00 a ${String(to).padStart(2, "0")}:00.`);
    }
  }

  if (coupon.firstOrderOnly && ctx.isCustomerFirstOrder === false) {
    return fail("Este cupón es solo para tu primera compra.");
  }

  if (
    coupon.maxUsesPerUser > 0 &&
    ctx.userRedemptionsCount != null &&
    ctx.userRedemptionsCount >= coupon.maxUsesPerUser
  ) {
    return fail("Ya usaste este cupón el máximo de veces permitido.");
  }

  // Strict rule: ONLY non-promoted items are eligible
  if (eligibleSubtotal <= 0) {
    return fail("Este cupón solo aplica a productos que no están en promoción.");
  }

  if (coupon.minOrderAmount > 0 && eligibleSubtotal < coupon.minOrderAmount) {
    const missing = roundMoney(coupon.minOrderAmount - eligibleSubtotal);
    return fail(
      `Necesitas al menos $${coupon.minOrderAmount.toFixed(2)} en platos sin promoción (te faltan $${missing.toFixed(2)}).`
    );
  }

  const discountAmount = getCouponAmount(coupon, eligibleSubtotal);
  if (discountAmount <= 0) {
    return fail("El cupón no genera descuento para este pedido.");
  }

  return {
    valid: true,
    eligibleSubtotal,
    excludedPromoSubtotal,
    excludedPromoCount,
    discountAmount,
  };
}
