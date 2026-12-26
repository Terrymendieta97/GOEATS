// Monthly order & invoice quota rules (Ecuador time, UTC-5, no DST) + launch promo eligibility.
// Pure functions with no database dependency so they are fast and deterministic to test.

const ECUADOR_OFFSET_MS = 5 * 60 * 60 * 1000;

export interface PlanTierLike {
  id: number;
  code: string;
  name: string;
  description?: string | null;
  sortOrder: number;
  isFree: boolean;
  isActive: boolean;
  monthlyPrice: number;
  annualPrice: number;
  branchMonthlyPrice: number;
  branchAnnualPrice: number;
  maxOrdersPerMonth: number | null;
  maxInvoicesPerMonth: number | null;
}

export interface MetricUsage {
  used: number;
  limit: number | null; // null = unlimited
  remaining: number | null;
  reached: boolean;
  warn: boolean;
}

export interface UsageSnapshot {
  monthStart: Date;
  monthEnd: Date;
  unlimited: boolean;
  unlimitedReason: "LAUNCH_PROMO" | "FREE_STAGE" | "UNLIMITED_TIER" | null;
  orders: MetricUsage;
  invoices: MetricUsage;
  shouldWarn: boolean;
  nextTier: PlanTierLike | null;
}

/** Calendar month bounds in America/Guayaquil (UTC-5, Ecuador never observes DST). */
export function ecuadorMonthBounds(now = new Date()): { start: Date; end: Date } {
  const ec = new Date(now.getTime() - ECUADOR_OFFSET_MS);
  const year = ec.getUTCFullYear();
  const month = ec.getUTCMonth();
  const start = new Date(Date.UTC(year, month, 1, 5, 0, 0, 0));
  const end = new Date(Date.UTC(year, month + 1, 1, 5, 0, 0, 0));
  return { start, end };
}

export function isLaunchPromoJoinOpen(
  settings: { launchPromoEnabled: boolean; launchPromoJoinUntil: Date | null },
  now = new Date()
): boolean {
  return settings.launchPromoEnabled && !!settings.launchPromoJoinUntil && now <= settings.launchPromoJoinUntil;
}

export function evaluateMetric(used: number, limit: number | null, warnAt = 10): MetricUsage {
  if (limit === null) {
    return { used, limit: null, remaining: null, reached: false, warn: false };
  }
  const remaining = Math.max(0, limit - used);
  return {
    used,
    limit,
    remaining,
    reached: used >= limit,
    warn: remaining <= warnAt,
  };
}

export function findNextTier<T extends Pick<PlanTierLike, "sortOrder" | "isActive">>(
  tiers: T[],
  current: Pick<PlanTierLike, "sortOrder"> | null
): T | null {
  const currentOrder = current?.sortOrder ?? -1;
  const active = tiers.filter((t) => t.isActive && t.sortOrder > currentOrder).sort((a, b) => a.sortOrder - b.sortOrder);
  return active[0] ?? null;
}

export function evaluateUsage(params: {
  usedOrders: number;
  usedInvoices: number;
  tier: PlanTierLike | null;
  allTiers: PlanTierLike[];
  planFreeUntil: Date | null;
  freeMode: string;
  launchPromoApplied: boolean;
  warnAt?: number;
  now?: Date;
}): UsageSnapshot {
  const now = params.now ?? new Date();
  const warnAt = params.warnAt ?? 10;
  const { start, end } = ecuadorMonthBounds(now);

  const inLaunchFree = params.launchPromoApplied && !!params.planFreeUntil && params.planFreeUntil > now;
  const inOpenFree = params.freeMode === "OPEN" && !params.planFreeUntil;
  const inTimedFree = !!params.planFreeUntil && params.planFreeUntil > now;
  const tierUnlimited = !!params.tier && params.tier.maxOrdersPerMonth === null && params.tier.maxInvoicesPerMonth === null;

  let unlimitedReason: UsageSnapshot["unlimitedReason"] = null;
  if (inLaunchFree) unlimitedReason = "LAUNCH_PROMO";
  else if (inOpenFree || inTimedFree) unlimitedReason = "FREE_STAGE";
  else if (tierUnlimited) unlimitedReason = "UNLIMITED_TIER";

  const unlimited = unlimitedReason !== null;
  const orderLimit = unlimited ? null : (params.tier?.maxOrdersPerMonth ?? 100);
  const invoiceLimit = unlimited ? null : (params.tier?.maxInvoicesPerMonth ?? 100);

  const orders = evaluateMetric(params.usedOrders, orderLimit, warnAt);
  const invoices = evaluateMetric(params.usedInvoices, invoiceLimit, warnAt);
  const nextTier = unlimited ? null : findNextTier(params.allTiers, params.tier);

  return {
    monthStart: start,
    monthEnd: end,
    unlimited,
    unlimitedReason,
    orders,
    invoices,
    shouldWarn: orders.warn || invoices.warn,
    nextTier,
  };
}
