import { Prisma, RestaurantPlanTier, RestaurantStatus } from "@prisma/client";
import type { Server } from "socket.io";
import { prisma } from "../../config/database";
import { publishAdmin, publishRestaurant } from "../../config/live";
import { addPlanMonths, endOfDay } from "./planRules";
import { ecuadorMonthBounds, evaluateUsage, type UsageSnapshot } from "./usageRules";

const DEFAULT_PLAN_TIERS = [
  { code: "FREE", name: "Gratis", description: "Ideal para empezar: hasta 100 pedidos completados y 100 facturas al mes.", sortOrder: 0, isFree: true, monthlyPrice: 0, annualPrice: 0, branchMonthlyPrice: 0, branchAnnualPrice: 0, maxOrdersPerMonth: 100, maxInvoicesPerMonth: 100 },
  { code: "BASIC", name: "Básico", description: "Para locales en crecimiento con hasta 300 pedidos completados y 300 facturas al mes.", sortOrder: 1, isFree: false, monthlyPrice: 12, annualPrice: 120, branchMonthlyPrice: 5, branchAnnualPrice: 50, maxOrdersPerMonth: 300, maxInvoicesPerMonth: 300 },
  { code: "GROWTH", name: "Crecimiento", description: "Para restaurantes con alto movimiento: hasta 800 pedidos completados y 800 facturas al mes.", sortOrder: 2, isFree: false, monthlyPrice: 25, annualPrice: 250, branchMonthlyPrice: 8, branchAnnualPrice: 80, maxOrdersPerMonth: 800, maxInvoicesPerMonth: 800 },
  { code: "UNLIMITED", name: "Ilimitado", description: "Sin topes: pedidos completados ilimitados y facturación electrónica ilimitada.", sortOrder: 3, isFree: false, monthlyPrice: 45, annualPrice: 450, branchMonthlyPrice: 12, branchAnnualPrice: 120, maxOrdersPerMonth: null, maxInvoicesPerMonth: null },
];

type Db = Prisma.TransactionClient | typeof prisma;

const OPEN = { isActive: true, status: { in: [RestaurantStatus.APPROVED, RestaurantStatus.ACTIVE] } };

export async function getPlanTiers(db: Db = prisma): Promise<RestaurantPlanTier[]> {
  let tiers = await db.restaurantPlanTier.findMany({ orderBy: { sortOrder: "asc" } });
  if (tiers.length === 0) {
    for (const tier of DEFAULT_PLAN_TIERS) {
      await db.restaurantPlanTier.upsert({ where: { code: tier.code }, update: {}, create: tier });
    }
    tiers = await db.restaurantPlanTier.findMany({ orderBy: { sortOrder: "asc" } });
  }
  return tiers;
}

export interface BillingScope {
  ownerId: number;
  centralId: number;
  isBranch: boolean;
  independentPlan: boolean;
  sharedIds: number[];
}

/**
 * Resolves which restaurant owns the subscription and which restaurant IDs share its monthly quota.
 * - Central + non-independent branches share the central's plan & quota.
 * - An independent branch owns its own plan & quota separately.
 */
export async function resolveBillingScope(restaurantId: number, db: Db = prisma): Promise<BillingScope> {
  const place = await db.restaurant.findUniqueOrThrow({
    where: { id: restaurantId },
    select: { id: true, parentId: true, independentPlan: true },
  });
  if (place.parentId && place.independentPlan) {
    return { ownerId: place.id, centralId: place.parentId, isBranch: true, independentPlan: true, sharedIds: [place.id] };
  }
  const centralId = place.parentId ?? place.id;
  const sharedBranches = await db.restaurant.findMany({
    where: { parentId: centralId, independentPlan: false, ...OPEN },
    select: { id: true },
  });
  return {
    ownerId: centralId,
    centralId,
    isBranch: !!place.parentId,
    independentPlan: false,
    sharedIds: [centralId, ...sharedBranches.map((b) => b.id)],
  };
}

export interface MonthlyUsageReport extends UsageSnapshot {
  ownerId: number;
  isBranch: boolean;
  independentPlan: boolean;
  invoicingEnabled: boolean;
  tier: RestaurantPlanTier;
  launchPromoApplied: boolean;
  planFreeUntil: Date | null;
}

export async function getMonthlyUsage(restaurantId: number, now = new Date(), db: Db = prisma): Promise<MonthlyUsageReport> {
  const [scope, tiers, settings, currentRestaurant] = await Promise.all([
    resolveBillingScope(restaurantId, db),
    getPlanTiers(db),
    db.platformSetting.findUnique({ where: { id: 1 } }),
    db.restaurant.findUnique({ where: { id: restaurantId }, select: { invoicingEnabled: true } }),
  ]);
  const owner = await db.restaurant.findUniqueOrThrow({
    where: { id: scope.ownerId },
    select: { planTierId: true, planFreeUntil: true, planPaidUntil: true, launchPromoApplied: true },
  });

  const freeTier = tiers.find((t) => t.isFree) ?? tiers[0];
  // If paid plan expired and not in free stage, fall back to FREE tier limits
  const paidTier = owner.planTierId ? tiers.find((t) => t.id === owner.planTierId) ?? freeTier : freeTier;
  const activeTier = !paidTier.isFree && owner.planPaidUntil && owner.planPaidUntil < now ? freeTier : paidTier;

  const { start, end } = ecuadorMonthBounds(now);
  const [usedOrders, usedInvoices] = await Promise.all([
    // Only approved & completed sales count toward the monthly order quota
    db.sale.count({ where: { restaurantId: { in: scope.sharedIds }, createdAt: { gte: start, lt: end } } }),
    // 1 invoice per completed sale (unique saleId avoids double-counting SRI retries)
    db.invoice.count({ where: { sale: { restaurantId: { in: scope.sharedIds } }, createdAt: { gte: start, lt: end } } }),
  ]);

  const snapshot = evaluateUsage({
    usedOrders,
    usedInvoices,
    tier: activeTier,
    allTiers: tiers,
    planFreeUntil: owner.planFreeUntil,
    freeMode: settings?.restaurantFreeMode ?? "OPEN",
    launchPromoApplied: owner.launchPromoApplied,
    warnAt: settings?.lowQuotaWarningAt ?? 10,
    now,
  });

  return {
    ...snapshot,
    ownerId: scope.ownerId,
    isBranch: scope.isBranch,
    independentPlan: scope.independentPlan,
    invoicingEnabled: currentRestaurant?.invoicingEnabled !== false,
    tier: activeTier,
    launchPromoApplied: owner.launchPromoApplied,
    planFreeUntil: owner.planFreeUntil,
  };
}

/** Emits real-time quota updates to the restaurant (and shared branches) after a completed sale or invoice. */
export async function emitUsageUpdate(io: Server | null | undefined, restaurantId: number) {
  if (!io) return;
  try {
    const scope = await resolveBillingScope(restaurantId);
    const usage = await getMonthlyUsage(restaurantId);
    const payload = {
      ownerId: usage.ownerId,
      invoicingEnabled: usage.invoicingEnabled,
      tier: { id: usage.tier.id, code: usage.tier.code, name: usage.tier.name },
      unlimited: usage.unlimited,
      unlimitedReason: usage.unlimitedReason,
      orders: usage.orders,
      invoices: usage.invoices,
      shouldWarn: usage.shouldWarn,
      nextTier: usage.nextTier
        ? {
            id: usage.nextTier.id,
            code: usage.nextTier.code,
            name: usage.nextTier.name,
            monthlyPrice: usage.nextTier.monthlyPrice,
            annualPrice: usage.nextTier.annualPrice,
            maxOrdersPerMonth: usage.nextTier.maxOrdersPerMonth,
            maxInvoicesPerMonth: usage.nextTier.maxInvoicesPerMonth,
          }
        : null,
    };
    for (const id of scope.sharedIds) {
      io.to(`restaurant-${id}`).emit("plan-usage-updated", payload);
    }
  } catch (error) {
    console.warn("[Plan] Could not emit usage update:", (error as Error)?.message);
  }
}

export async function checkOrderQuota(restaurantId: number) {
  const usage = await getMonthlyUsage(restaurantId);
  if (!usage.orders.reached) return { ok: true as const, usage };
  return {
    ok: false as const,
    status: 402,
    code: "ORDER_LIMIT_REACHED",
    message: `Alcanzaste el límite de ${usage.orders.limit} pedidos completados este mes en tu plan ${usage.tier.name}.${usage.nextTier ? ` Sube al plan ${usage.nextTier.name} para seguir recibiendo pedidos.` : ""}`,
    usage,
  };
}

export async function checkInvoiceQuota(restaurantId: number) {
  const usage = await getMonthlyUsage(restaurantId);
  if (!usage.invoices.reached) return { ok: true as const, usage };
  return {
    ok: false as const,
    status: 402,
    code: "INVOICE_LIMIT_REACHED",
    message: `Alcanzaste el límite de ${usage.invoices.limit} facturas electrónicas este mes en tu plan ${usage.tier.name}. Puedes seguir vendiendo con nota de venta o subir de plan para facturar.`,
    usage,
  };
}

export interface TierInput {
  id?: number;
  code: string;
  name: string;
  description?: string | null;
  monthlyPrice: number;
  annualPrice: number;
  branchMonthlyPrice: number;
  branchAnnualPrice: number;
  maxOrdersPerMonth: number | null;
  maxInvoicesPerMonth: number | null;
  isActive?: boolean;
}

export function validateTiersInput(tiers: unknown): string | null {
  if (!Array.isArray(tiers) || tiers.length !== 4) return "Debes configurar los 4 niveles (Gratis y 3 planes pagos).";
  const codes = new Set<string>();
  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i] as TierInput;
    if (!t || typeof t.code !== "string" || !t.code.trim()) return "Falta el código de uno de los planes.";
    if (codes.has(t.code)) return "No puede haber dos planes con el mismo código.";
    codes.add(t.code);
    if (typeof t.name !== "string" || t.name.trim().length < 2 || t.name.trim().length > 80) return `El nombre del plan ${t.code} no es válido.`;
    for (const price of [t.monthlyPrice, t.annualPrice, t.branchMonthlyPrice, t.branchAnnualPrice]) {
      if (typeof price !== "number" || !Number.isFinite(price) || price < 0 || price > 10000) return `Revisa los precios del plan ${t.name}.`;
    }
    const isUnlimited = t.code === "UNLIMITED";
    if (!isUnlimited) {
      if (t.maxOrdersPerMonth !== null && (!Number.isInteger(t.maxOrdersPerMonth) || t.maxOrdersPerMonth < 1)) {
        return `El tope de pedidos de ${t.name} debe ser un número entero mayor a 0.`;
      }
      if (t.maxInvoicesPerMonth !== null && (!Number.isInteger(t.maxInvoicesPerMonth) || t.maxInvoicesPerMonth < 1)) {
        return `El tope de facturas de ${t.name} debe ser un número entero mayor a 0.`;
      }
    }
  }
  return null;
}

export async function savePlanTiers(io: Server | null | undefined, tiers: TierInput[]) {
  await prisma.$transaction(async (tx) => {
    for (let i = 0; i < tiers.length; i++) {
      const t = tiers[i];
      const isFree = t.code === "FREE";
      const isUnlimited = t.code === "UNLIMITED";
      await tx.restaurantPlanTier.upsert({
        where: { code: t.code },
        update: {
          name: t.name.trim(),
          description: t.description?.trim() || null,
          sortOrder: i,
          isFree,
          isActive: t.isActive ?? true,
          monthlyPrice: isFree ? 0 : Math.round(t.monthlyPrice * 100) / 100,
          annualPrice: isFree ? 0 : Math.round(t.annualPrice * 100) / 100,
          branchMonthlyPrice: isFree ? 0 : Math.round(t.branchMonthlyPrice * 100) / 100,
          branchAnnualPrice: isFree ? 0 : Math.round(t.branchAnnualPrice * 100) / 100,
          maxOrdersPerMonth: isUnlimited ? null : t.maxOrdersPerMonth,
          maxInvoicesPerMonth: isUnlimited ? null : t.maxInvoicesPerMonth,
        },
        create: {
          code: t.code,
          name: t.name.trim(),
          description: t.description?.trim() || null,
          sortOrder: i,
          isFree,
          isActive: t.isActive ?? true,
          monthlyPrice: isFree ? 0 : Math.round(t.monthlyPrice * 100) / 100,
          annualPrice: isFree ? 0 : Math.round(t.annualPrice * 100) / 100,
          branchMonthlyPrice: isFree ? 0 : Math.round(t.branchMonthlyPrice * 100) / 100,
          branchAnnualPrice: isFree ? 0 : Math.round(t.branchAnnualPrice * 100) / 100,
          maxOrdersPerMonth: isUnlimited ? null : t.maxOrdersPerMonth,
          maxInvoicesPerMonth: isUnlimited ? null : t.maxInvoicesPerMonth,
        },
      });
    }
  });
  publishAdmin(io, "plans", "accounts");
}

export async function saveLaunchPromo(
  io: Server | null | undefined,
  input: { enabled: boolean; joinUntil: string | null; freeMonths: number; lowQuotaWarningAt?: number; applyToExisting?: boolean },
  now = new Date()
) {
  const joinUntil = input.enabled ? endOfDay(input.joinUntil) : null;
  if (input.enabled && !joinUntil) throw new Error("Elige la fecha límite de ingreso para la campaña de 1 año gratis.");
  const freeMonths = Math.max(1, Math.min(24, Math.round(input.freeMonths || 12)));
  const lowQuotaWarningAt = Math.max(1, Math.min(50, Math.round(input.lowQuotaWarningAt ?? 10)));

  const updatedIds = await prisma.$transaction(async (tx) => {
    await tx.platformSetting.upsert({
      where: { id: 1 },
      create: { id: 1, launchPromoEnabled: input.enabled, launchPromoJoinUntil: joinUntil, launchPromoFreeMonths: freeMonths, lowQuotaWarningAt },
      update: { launchPromoEnabled: input.enabled, launchPromoJoinUntil: joinUntil, launchPromoFreeMonths: freeMonths, lowQuotaWarningAt },
    });
    if (!input.enabled || !input.applyToExisting) return [];
    const existing = await tx.restaurant.findMany({
      where: { parentId: null, ...OPEN, planPaidUntil: null },
      select: { id: true, planStartedAt: true },
    });
    for (const r of existing) {
      const start = r.planStartedAt ?? now;
      const freeUntil = addPlanMonths(start, freeMonths);
      await tx.restaurant.update({
        where: { id: r.id },
        data: { planStartedAt: start, planFreeUntil: freeUntil, launchPromoApplied: true, planPausedAt: null },
      });
    }
    return existing.map((r) => r.id);
  });

  for (const id of updatedIds) publishRestaurant(io, id, "restaurant");
  publishAdmin(io, "plans", "accounts");
  return { appliedCount: updatedIds.length };
}
