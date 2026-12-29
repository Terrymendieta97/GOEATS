import { Request, Response, NextFunction } from "express";
import { OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "../../config/database";
import { dropPublicList } from "../../config/publicList";
import { isPromoComplete } from "../../utils/promotions";
import { AttemptLimiter, sendTooManyAttempts } from "../../utils/rateLimit";
import {
  computeVisibilityBoost,
  CouponCartItem,
  evaluateCoupon,
  formatCouponBadge,
  getCouponAmount,
  getEligibleSubtotal,
  isCouponActiveNow,
  normalizeCouponCode,
  roundMoney,
} from "./couponCalc";

type DbClient = Prisma.TransactionClient | typeof prisma;

const MAX_USES = 1_000_000;
const MAX_MONEY = 10_000;
// Nobody finds out a secret code by trying one after another
const wrongCodes = new AttemptLimiter(30, 10 * 60 * 1000);

export const ONE_COUPON_MESSAGE = "Este pedido ya tiene un cupón. Solo se usa uno por pedido.";

/** The coupon ran out, or this person already used it, while the order was being saved. */
export class CouponUsedUpError extends Error {}

function parseDateOrNull(raw: unknown): Date | null {
  if (!raw) return null;
  const d = raw instanceof Date ? raw : new Date(String(raw));
  return Number.isNaN(d.getTime()) || d.getFullYear() > 2200 ? null : d;
}

function parseIntOrNull(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const n = parseInt(String(raw), 10);
  return Number.isInteger(n) ? n : null;
}

function parseFloatOrNull(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? roundMoney(n) : null;
}

function readCouponPayload(body: Record<string, unknown>, ownerType: "RESTAURANT" | "PLATFORM") {
  const code = normalizeCouponCode(body.code);
  if (code.length < 3) {
    return { error: "El código debe tener al menos 3 letras o números (ej. MAKU10)." };
  }
  const title = String(body.title ?? "").trim().slice(0, 100);
  if (title.length < 2) {
    return { error: "Escribe un título corto para el cupón." };
  }
  const discountType = body.discountType === "FIXED" ? "FIXED" : "PERCENT";
  const discountValue = parseFloatOrNull(body.discountValue);
  if (discountValue === null || discountValue <= 0) {
    return { error: "El valor del descuento debe ser mayor a 0." };
  }
  if (discountType === "PERCENT" && (discountValue < 1 || discountValue > 80)) {
    return { error: "El porcentaje de descuento debe estar entre 1% y 80%." };
  }
  if (discountType === "FIXED" && discountValue > 500) {
    return { error: "El monto fijo de descuento no puede superar $500." };
  }
  const maxDiscount = discountType === "PERCENT" ? parseFloatOrNull(body.maxDiscount) : null;
  if (maxDiscount !== null && maxDiscount <= 0) {
    return { error: "El tope máximo de descuento debe ser mayor a 0." };
  }
  const minOrderAmount = Math.max(0, parseFloatOrNull(body.minOrderAmount) ?? 0);
  if (minOrderAmount > MAX_MONEY || (maxDiscount ?? 0) > MAX_MONEY) {
    return { error: `Los montos no pueden superar $${MAX_MONEY}.` };
  }
  const maxUses = parseIntOrNull(body.maxUses);
  if (maxUses !== null && maxUses < 1) {
    return { error: "El límite total de usos debe ser al menos 1." };
  }
  const maxUsesPerUser = Math.max(1, parseIntOrNull(body.maxUsesPerUser) ?? 1);
  if ((maxUses ?? 0) > MAX_USES || maxUsesPerUser > MAX_USES) {
    return { error: "El límite de usos es demasiado alto. Déjalo vacío si no quieres límite." };
  }
  const startsAt = parseDateOrNull(body.startsAt);
  const endsAt = parseDateOrNull(body.endsAt);
  if (startsAt && endsAt && endsAt <= startsAt) {
    return { error: "La fecha de fin debe ser posterior a la fecha de inicio." };
  }
  const validFromHour = parseIntOrNull(body.validFromHour);
  const validToHour = parseIntOrNull(body.validToHour);
  if (
    (validFromHour !== null && (validFromHour < 0 || validFromHour > 23)) ||
    (validToHour !== null && (validToHour < 0 || validToHour > 23))
  ) {
    return { error: "Las horas válidas deben estar entre 0 y 23." };
  }

  const validDays =
    typeof body.validDays === "string" && body.validDays.trim().length > 0
      ? body.validDays
          .split(",")
          .map((d) => parseInt(d.trim(), 10))
          .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
          .join(",")
      : null;

  return {
    data: {
      code,
      title,
      description: typeof body.description === "string" ? body.description.trim().slice(0, 240) || null : null,
      ownerType,
      applyAllBranches: ownerType === "RESTAURANT" ? Boolean(body.applyAllBranches) : false,
      discountType,
      discountValue,
      maxDiscount,
      minOrderAmount,
      isPublic: body.isPublic !== false,
      firstOrderOnly: Boolean(body.firstOrderOnly),
      city: ownerType === "PLATFORM" && typeof body.city === "string" ? body.city.trim().slice(0, 60) || null : null,
      startsAt,
      endsAt,
      validDays: validDays || null,
      validFromHour,
      validToHour,
      maxUses,
      maxUsesPerUser,
      isActive: body.isActive !== false,
      templateKey: typeof body.templateKey === "string" ? body.templateKey.trim().slice(0, 32) || null : null,
    },
  };
}

/**
 * Shared server-side coupon validator used by /api/coupons/validate, createPublicOrder (Online), and createSale (POS).
 */
export async function resolveAndValidateCoupon(
  db: DbClient,
  params: {
    code: string;
    restaurantId: number;
    items: CouponCartItem[];
    userId?: number | null;
    customerKey?: string | null;
    now?: Date;
  }
) {
  const code = normalizeCouponCode(params.code);
  if (!code) {
    return { valid: false as const, reason: "Escribe un código de cupón válido.", discountAmount: 0, eligibleSubtotal: 0, excludedPromoSubtotal: 0, excludedPromoCount: 0, coupon: null };
  }

  const coupon = await db.coupon.findUnique({ where: { code } });
  if (!coupon) {
    return { valid: false as const, reason: "No encontramos ese código de cupón.", discountAmount: 0, eligibleSubtotal: 0, excludedPromoSubtotal: 0, excludedPromoCount: 0, coupon: null };
  }

  const restaurant = await db.restaurant.findUnique({
    where: { id: params.restaurantId },
    select: { id: true, parentId: true, address: true },
  });
  if (!restaurant) {
    return { valid: false as const, reason: "Restaurante no encontrado.", discountAmount: 0, eligibleSubtotal: 0, excludedPromoSubtotal: 0, excludedPromoCount: 0, coupon: null };
  }

  // Check branch ownership if coupon is RESTAURANT + applyAllBranches
  let sameOwnerBranch = false;
  if (coupon.ownerType === "RESTAURANT" && coupon.restaurantId && coupon.restaurantId !== restaurant.id && coupon.applyAllBranches) {
    const couponRest = await db.restaurant.findUnique({
      where: { id: coupon.restaurantId },
      select: { id: true, parentId: true },
    });
    if (couponRest) {
      const rootA = restaurant.parentId ?? restaurant.id;
      const rootB = couponRest.parentId ?? couponRest.id;
      sameOwnerBranch = rootA === rootB;
    }
  }

  // Check restaurant participation if coupon is PLATFORM (SuperAdmin campaign)
  let restaurantParticipates = false;
  if (coupon.ownerType === "PLATFORM") {
    const part = await db.couponParticipation.findUnique({
      where: { couponId_restaurantId: { couponId: coupon.id, restaurantId: restaurant.id } },
      select: { id: true },
    });
    restaurantParticipates = Boolean(part);
  }

  // Check per-user redemption count
  let userRedemptionsCount = 0;
  if (params.userId) {
    userRedemptionsCount = await db.couponRedemption.count({
      where: { couponId: coupon.id, userId: params.userId },
    });
  } else if (params.customerKey) {
    userRedemptionsCount = await db.couponRedemption.count({
      where: { couponId: coupon.id, customerKey: params.customerKey },
    });
  }

  // Check firstOrderOnly
  let isCustomerFirstOrder = true;
  if (coupon.firstOrderOnly && params.userId) {
    const prevOrders = await db.order.count({
      where: {
        customerId: params.userId,
        status: { not: OrderStatus.CANCELLED },
        ...(coupon.ownerType === "RESTAURANT" ? { restaurantId: restaurant.id } : {}),
      },
    });
    isCustomerFirstOrder = prevOrders === 0;
  }

  const evalResult = evaluateCoupon({
    coupon,
    items: params.items,
    restaurantId: restaurant.id,
    restaurantCity: restaurant.address,
    sameOwnerBranch,
    restaurantParticipates,
    userRedemptionsCount,
    isCustomerFirstOrder,
    now: params.now,
  });

  return {
    ...evalResult,
    coupon,
  };
}

/**
 * Atomically consumes a coupon inside an active Prisma transaction (prevents race conditions on maxUses
 * and on the uses of each customer).
 */
export async function consumeCouponInTx(
  tx: Prisma.TransactionClient,
  params: {
    couponId: number;
    restaurantId: number;
    orderId?: number | null;
    saleId?: number | null;
    userId?: number | null;
    customerKey?: string | null;
    discountAmount: number;
    orderSubtotal: number;
    channel: "ONLINE" | "POS";
  }
) {
  // From here on the row is locked: whoever orders with the same coupon waits, and then counts this use too
  const coupon = await tx.coupon.update({
    where: { id: params.couponId },
    data: { usedCount: { increment: 1 } },
    select: { isActive: true, maxUses: true, maxUsesPerUser: true, usedCount: true },
  });
  if (!coupon.isActive || (coupon.maxUses != null && coupon.usedCount > coupon.maxUses)) {
    throw new CouponUsedUpError("Este cupón acaba de alcanzar su límite de usos.");
  }
  const who = params.userId ? { userId: params.userId } : params.customerKey ? { customerKey: params.customerKey } : null;
  if (who && (await tx.couponRedemption.count({ where: { couponId: params.couponId, ...who } })) >= coupon.maxUsesPerUser) {
    throw new CouponUsedUpError("Ya usaste este cupón el máximo de veces permitido.");
  }

  await tx.couponRedemption.create({
    data: {
      couponId: params.couponId,
      restaurantId: params.restaurantId,
      orderId: params.orderId ?? null,
      saleId: params.saleId ?? null,
      userId: params.userId ?? null,
      customerKey: params.customerKey ?? null,
      discountAmount: roundMoney(params.discountAmount),
      orderSubtotal: roundMoney(params.orderSubtotal),
      channel: params.channel,
    },
  });
}

/** The order was cancelled: its coupon can be used again. Call it after claiming the order, so it runs once. */
export async function releaseCoupon(tx: Prisma.TransactionClient, orderId: number) {
  const used = await tx.couponRedemption.findFirst({ where: { orderId, saleId: null }, select: { id: true, couponId: true } });
  if (!used) return;
  await tx.couponRedemption.delete({ where: { id: used.id } });
  await tx.coupon.updateMany({ where: { id: used.couponId, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } });
}

/** The staff changed the dishes of an order that has a coupon: the discount follows the new dishes. */
export async function recalcOrderCoupon(
  tx: Prisma.TransactionClient,
  order: { id: number; couponId: number | null; couponDiscount: number },
  items: CouponCartItem[]
) {
  if (!order.couponId || !(order.couponDiscount > 0)) return 0;
  const eligible = getEligibleSubtotal(items);
  const coupon = await tx.coupon.findUnique({ where: { id: order.couponId } });
  // A coupon deleted meanwhile keeps what it gave
  const discount = coupon ? getCouponAmount(coupon, eligible) : Math.min(order.couponDiscount, eligible);
  await tx.couponRedemption.updateMany({
    where: { orderId: order.id, saleId: null },
    data: { discountAmount: discount, orderSubtotal: roundMoney(items.reduce((sum, item) => sum + item.subtotal, 0)) },
  });
  return discount;
}

// ---------- PUBLIC & VALIDATION ENDPOINTS ----------

export async function getPublicRestaurantCoupons(req: Request, res: Response, next: NextFunction) {
  try {
    const restaurantId = parseInt(req.params.restaurantId, 10);
    if (!Number.isInteger(restaurantId) || restaurantId <= 0) {
      return res.status(400).json({ success: false, message: "Restaurante inválido." });
    }

    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true, parentId: true },
    });
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Restaurante no encontrado." });
    }

    const rootId = restaurant.parentId ?? restaurant.id;
    const siblingBranches = await prisma.restaurant.findMany({
      where: { OR: [{ id: rootId }, { parentId: rootId }] },
      select: { id: true },
    });
    const branchIds = siblingBranches.map((b) => b.id);

    const now = new Date();
    const [ownCoupons, participations] = await Promise.all([
      prisma.coupon.findMany({
        where: {
          ownerType: "RESTAURANT",
          isActive: true,
          isPublic: true,
          OR: [
            { restaurantId },
            { restaurantId: { in: branchIds }, applyAllBranches: true },
          ],
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.couponParticipation.findMany({
        where: {
          restaurantId,
          coupon: { ownerType: "PLATFORM", isActive: true, isPublic: true },
        },
        include: { coupon: true },
      }),
    ]);

    const combined = [
      ...ownCoupons,
      ...participations.map((p) => p.coupon),
    ].filter((c) => isCouponActiveNow(c, now));

    const coupons = combined.map((c) => ({
      id: c.id,
      code: c.code,
      title: c.title,
      description: c.description,
      ownerType: c.ownerType,
      discountType: c.discountType,
      discountValue: c.discountValue,
      maxDiscount: c.maxDiscount,
      minOrderAmount: c.minOrderAmount,
      firstOrderOnly: c.firstOrderOnly,
      badge: formatCouponBadge(c),
    }));

    return res.status(200).json({ success: true, coupons });
  } catch (error) {
    next(error);
  }
}

export async function validateCouponEndpoint(req: Request, res: Response, next: NextFunction) {
  try {
    const { code, restaurantId, items, orderId } = req.body ?? {};
    const wait = wrongCodes.retryAfter(req.ip || "unknown");
    if (wait > 0) return sendTooManyAttempts(res, wait, "Probaste muchos códigos seguidos. Espera unos minutos.");

    // The bill of the register: only for the staff of that place (req.restaurantId, see the route)
    if (orderId && !req.restaurantId) {
      return res.status(401).json({ success: false, message: "Entra con tu cuenta para cobrar." });
    }
    const parsedRestId = orderId ? (req.restaurantId as number) : parseInt(String(restaurantId ?? ""), 10);
    if (!Number.isInteger(parsedRestId) || parsedRestId <= 0) {
      return res.status(400).json({ success: false, message: "Restaurante requerido." });
    }

    let cartItems: CouponCartItem[] = [];
    let customerId = req.user?.userId ?? null;

    if (orderId) {
      // POS validation directly from an existing Order
      const id = Number(orderId);
      const order = Number.isInteger(id) && id > 0 && id < 2 ** 31
        ? await prisma.order.findFirst({
            where: { id, restaurantId: parsedRestId },
            include: { items: { include: { variant: true } } },
          })
        : null;
      if (!order) {
        return res.status(404).json({ success: false, message: "Pedido no encontrado." });
      }
      if (order.couponId) {
        return res.status(200).json({ success: true, valid: false, message: ONE_COUPON_MESSAGE, discountAmount: 0 });
      }
      customerId = order.customerId;
      cartItems = order.items.map((it) => ({
        subtotal: roundMoney(it.price * it.quantity),
        isPromo: isPromoComplete(it.variant),
        isGift: Boolean(it.giftFor),
      }));
    } else if (Array.isArray(items) && items.length > 0) {
      // Online cart validation: look up variant promo state from DB so browser can't spoof it
      const variantIds = items
        .map((i: any) => parseInt(String(i?.variantId), 10))
        .filter((id: number) => Number.isInteger(id) && id > 0 && id < 2 ** 31);
      const variants = await prisma.menuItemVariant.findMany({
        where: { id: { in: variantIds } },
      });
      const byId = new Map(variants.map((v) => [v.id, v]));
      cartItems = items.map((i: any) => {
        const v = byId.get(parseInt(String(i?.variantId), 10));
        const qty = Math.min(99, Math.max(1, Number(i?.quantity) || 1));
        const unit = Number(i?.unitPrice ?? v?.price ?? 0);
        return {
          subtotal: roundMoney(unit * qty),
          isPromo: v ? isPromoComplete(v) : Boolean(i?.isPromo),
          isGift: Boolean(i?.isGift),
        };
      });
    } else {
      return res.status(400).json({ success: false, message: "Agrega productos antes de aplicar un cupón." });
    }

    const result = await resolveAndValidateCoupon(prisma, {
      code: String(code ?? ""),
      restaurantId: parsedRestId,
      items: cartItems,
      userId: customerId,
    });

    if (!result.valid || !result.coupon) {
      if (!result.coupon) wrongCodes.hit(req.ip || "unknown");
      return res.status(200).json({
        success: true,
        valid: false,
        message: result.reason,
        eligibleSubtotal: result.eligibleSubtotal,
        excludedPromoSubtotal: result.excludedPromoSubtotal,
        excludedPromoCount: result.excludedPromoCount,
        discountAmount: 0,
      });
    }

    return res.status(200).json({
      success: true,
      valid: true,
      coupon: {
        id: result.coupon.id,
        code: result.coupon.code,
        title: result.coupon.title,
        ownerType: result.coupon.ownerType,
        badge: formatCouponBadge(result.coupon),
      },
      discountAmount: result.discountAmount,
      eligibleSubtotal: result.eligibleSubtotal,
      excludedPromoSubtotal: result.excludedPromoSubtotal,
      excludedPromoCount: result.excludedPromoCount,
    });
  } catch (error) {
    next(error);
  }
}

// ---------- RESTAURANT ENDPOINTS ----------

export async function getRestaurantCoupons(req: Request, res: Response, next: NextFunction) {
  try {
    const restaurantId = req.restaurantId as number;
    const coupons = await prisma.coupon.findMany({
      where: { ownerType: "RESTAURANT", restaurantId },
      orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
      include: {
        redemptions: {
          select: { discountAmount: true, orderSubtotal: true },
        },
      },
    });

    const formatted = coupons.map(({ redemptions, ...c }) => ({
      ...c,
      badge: formatCouponBadge(c),
      stats: {
        uses: c.usedCount,
        totalSales: roundMoney(redemptions.reduce((sum, r) => sum + r.orderSubtotal, 0)),
        totalDiscount: roundMoney(redemptions.reduce((sum, r) => sum + r.discountAmount, 0)),
      },
    }));

    return res.status(200).json({ success: true, coupons: formatted });
  } catch (error) {
    next(error);
  }
}

export async function createRestaurantCoupon(req: Request, res: Response, next: NextFunction) {
  try {
    const restaurantId = req.restaurantId as number;
    const parsed = readCouponPayload(req.body ?? {}, "RESTAURANT");
    if ("error" in parsed) {
      return res.status(400).json({ success: false, message: parsed.error });
    }

    const exists = await prisma.coupon.findUnique({ where: { code: parsed.data.code }, select: { id: true } });
    if (exists) {
      return res.status(409).json({ success: false, message: `El código ${parsed.data.code} ya está en uso. Prueba otro nombre.` });
    }

    const coupon = await prisma.coupon.create({
      data: {
        ...parsed.data,
        restaurantId,
        createdById: req.user?.userId ?? null,
      },
    });
    dropPublicList();

    return res.status(201).json({ success: true, coupon: { ...coupon, badge: formatCouponBadge(coupon) } });
  } catch (error) {
    next(error);
  }
}

export async function updateRestaurantCoupon(req: Request, res: Response, next: NextFunction) {
  try {
    const restaurantId = req.restaurantId as number;
    const id = parseInt(req.params.id, 10);
    const existing = await prisma.coupon.findFirst({ where: { id, ownerType: "RESTAURANT", restaurantId } });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Cupón no encontrado." });
    }

    // Allow quick toggle of isActive or isPublic without full payload
    if (Object.keys(req.body ?? {}).every((k) => k === "isActive" || k === "isPublic")) {
      const updated = await prisma.coupon.update({
        where: { id },
        data: {
          ...(req.body.isActive !== undefined ? { isActive: Boolean(req.body.isActive) } : {}),
          ...(req.body.isPublic !== undefined ? { isPublic: Boolean(req.body.isPublic) } : {}),
        },
      });
      dropPublicList();
      return res.status(200).json({ success: true, coupon: updated });
    }

    const parsed = readCouponPayload({ ...existing, ...(req.body ?? {}) }, "RESTAURANT");
    if ("error" in parsed) {
      return res.status(400).json({ success: false, message: parsed.error });
    }
    if (parsed.data.code !== existing.code) {
      const clash = await prisma.coupon.findUnique({ where: { code: parsed.data.code }, select: { id: true } });
      if (clash) return res.status(409).json({ success: false, message: `El código ${parsed.data.code} ya existe.` });
    }

    const updated = await prisma.coupon.update({
      where: { id },
      data: parsed.data,
    });
    dropPublicList();
    return res.status(200).json({ success: true, coupon: updated });
  } catch (error) {
    next(error);
  }
}

export async function deleteRestaurantCoupon(req: Request, res: Response, next: NextFunction) {
  try {
    const restaurantId = req.restaurantId as number;
    const id = parseInt(req.params.id, 10);
    const existing = await prisma.coupon.findFirst({ where: { id, ownerType: "RESTAURANT", restaurantId } });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Cupón no encontrado." });
    }
    await prisma.coupon.delete({ where: { id } });
    dropPublicList();
    return res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
}

// ---------- RESTAURANT CAMPAIGN OPT-IN (BOOST DE VISIBILIDAD) ----------

export async function getRestaurantCampaigns(req: Request, res: Response, next: NextFunction) {
  try {
    const restaurantId = req.restaurantId as number;
    const now = new Date();

    const [restaurant, platformCoupons, myParticipations, ownPublicCoupons] = await Promise.all([
      prisma.restaurant.findUnique({ where: { id: restaurantId }, select: { id: true, address: true } }),
      prisma.coupon.findMany({
        where: { ownerType: "PLATFORM", isActive: true },
        orderBy: { createdAt: "desc" },
        include: {
          _count: { select: { participations: true } },
          redemptions: {
            where: { restaurantId },
            select: { discountAmount: true, orderSubtotal: true },
          },
        },
      }),
      prisma.couponParticipation.findMany({
        where: { restaurantId },
        select: { couponId: true, acceptedAt: true },
      }),
      prisma.coupon.count({
        where: { ownerType: "RESTAURANT", restaurantId, isActive: true, isPublic: true },
      }),
    ]);

    const joinedMap = new Map(myParticipations.map((p) => [p.couponId, p.acceptedAt]));
    const restAddr = (restaurant?.address ?? "").toLowerCase();

    const activeCampaigns = platformCoupons
      .filter((c) => isCouponActiveNow(c, now))
      .filter((c) => !c.city || !restAddr || restAddr.includes(c.city.toLowerCase()));

    const joinedActiveCount = activeCampaigns.filter((c) => joinedMap.has(c.id)).length;
    const visibilityBoost = computeVisibilityBoost(joinedActiveCount, ownPublicCoupons);

    const campaigns = activeCampaigns.map(({ _count, redemptions, ...c }) => ({
      ...c,
      badge: formatCouponBadge(c),
      participating: joinedMap.has(c.id),
      acceptedAt: joinedMap.get(c.id) ?? null,
      participantsCount: _count.participations,
      myStats: {
        uses: redemptions.length,
        totalSales: roundMoney(redemptions.reduce((s, r) => s + r.orderSubtotal, 0)),
        totalDiscount: roundMoney(redemptions.reduce((s, r) => s + r.discountAmount, 0)),
      },
    }));

    return res.status(200).json({
      success: true,
      campaigns,
      summary: {
        joinedActiveCount,
        totalAvailableCount: campaigns.length,
        ownPublicCoupons,
        visibilityBoost,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function participateInCampaign(req: Request, res: Response, next: NextFunction) {
  try {
    const restaurantId = req.restaurantId as number;
    const couponId = parseInt(req.params.id, 10);
    const coupon = await prisma.coupon.findFirst({
      where: { id: couponId, ownerType: "PLATFORM", isActive: true },
    });
    if (!coupon) {
      return res.status(404).json({ success: false, message: "Campaña no encontrada o inactiva." });
    }

    await prisma.couponParticipation.upsert({
      where: { couponId_restaurantId: { couponId, restaurantId } },
      update: {},
      create: { couponId, restaurantId, acceptedById: req.user?.userId ?? null },
    });
    dropPublicList();

    return res.status(200).json({
      success: true,
      message: `¡Listo! Ya participas en la campaña ${coupon.code}. Tu local subió en visibilidad.`,
    });
  } catch (error) {
    next(error);
  }
}

export async function leaveCampaign(req: Request, res: Response, next: NextFunction) {
  try {
    const restaurantId = req.restaurantId as number;
    const couponId = parseInt(req.params.id, 10);
    await prisma.couponParticipation.deleteMany({
      where: { couponId, restaurantId },
    });
    dropPublicList();
    return res.status(200).json({ success: true, message: "Saliste de la campaña." });
  } catch (error) {
    next(error);
  }
}

// ---------- SUPERADMIN CAMPAIGN ENDPOINTS ----------

export async function getAdminCoupons(req: Request, res: Response, next: NextFunction) {
  try {
    const coupons = await prisma.coupon.findMany({
      where: { ownerType: "PLATFORM" },
      orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
      include: {
        participations: {
          include: { restaurant: { select: { id: true, name: true, slug: true } } },
          orderBy: { acceptedAt: "desc" },
        },
        redemptions: {
          select: { discountAmount: true, orderSubtotal: true },
        },
      },
    });

    const formatted = coupons.map(({ participations, redemptions, ...c }) => ({
      ...c,
      badge: formatCouponBadge(c),
      participantsCount: participations.length,
      participants: participations.map((p) => ({
        restaurantId: p.restaurant.id,
        name: p.restaurant.name,
        slug: p.restaurant.slug,
        acceptedAt: p.acceptedAt,
      })),
      stats: {
        uses: c.usedCount,
        totalSales: roundMoney(redemptions.reduce((sum, r) => sum + r.orderSubtotal, 0)),
        totalDiscount: roundMoney(redemptions.reduce((sum, r) => sum + r.discountAmount, 0)),
      },
    }));

    return res.status(200).json({ success: true, coupons: formatted });
  } catch (error) {
    next(error);
  }
}

export async function createAdminCoupon(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = readCouponPayload(req.body ?? {}, "PLATFORM");
    if ("error" in parsed) {
      return res.status(400).json({ success: false, message: parsed.error });
    }

    const exists = await prisma.coupon.findUnique({ where: { code: parsed.data.code }, select: { id: true } });
    if (exists) {
      return res.status(409).json({ success: false, message: `El código ${parsed.data.code} ya existe.` });
    }

    const coupon = await prisma.coupon.create({
      data: {
        ...parsed.data,
        restaurantId: null,
        createdById: req.user?.userId ?? null,
      },
    });
    dropPublicList();

    return res.status(201).json({ success: true, coupon: { ...coupon, badge: formatCouponBadge(coupon) } });
  } catch (error) {
    next(error);
  }
}

export async function updateAdminCoupon(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = await prisma.coupon.findFirst({ where: { id, ownerType: "PLATFORM" } });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Campaña no encontrada." });
    }

    if (Object.keys(req.body ?? {}).every((k) => k === "isActive" || k === "isPublic")) {
      const updated = await prisma.coupon.update({
        where: { id },
        data: {
          ...(req.body.isActive !== undefined ? { isActive: Boolean(req.body.isActive) } : {}),
          ...(req.body.isPublic !== undefined ? { isPublic: Boolean(req.body.isPublic) } : {}),
        },
      });
      dropPublicList();
      return res.status(200).json({ success: true, coupon: updated });
    }

    const parsed = readCouponPayload({ ...existing, ...(req.body ?? {}) }, "PLATFORM");
    if ("error" in parsed) {
      return res.status(400).json({ success: false, message: parsed.error });
    }
    if (parsed.data.code !== existing.code) {
      const clash = await prisma.coupon.findUnique({ where: { code: parsed.data.code }, select: { id: true } });
      if (clash) return res.status(409).json({ success: false, message: `El código ${parsed.data.code} ya existe.` });
    }

    const updated = await prisma.coupon.update({
      where: { id },
      data: parsed.data,
    });
    dropPublicList();
    return res.status(200).json({ success: true, coupon: updated });
  } catch (error) {
    next(error);
  }
}

export async function deleteAdminCoupon(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = await prisma.coupon.findFirst({ where: { id, ownerType: "PLATFORM" } });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Campaña no encontrada." });
    }
    await prisma.coupon.delete({ where: { id } });
    dropPublicList();
    return res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
}
