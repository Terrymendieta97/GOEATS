import crypto from "crypto";
import { OrderStatus, PaymentIntent } from "@prisma/client";
import { Server } from "socket.io";
import { prisma } from "../../config/database";
import { notifyDeliveryBoard, notifySaasOrder } from "../../config/realtime";
import { hideDeliveryPin } from "../../utils/orderRules";
import { releaseCoupon } from "../coupons/coupons.controller";
import { announceTickets, syncKitchenTicket } from "../kitchen/kitchenTickets";
import { afterPlanPayment, grantPlanTime, RESTAURANT_PLAN } from "../restaurant-plan/restaurantPlan.service";
import { Confirmation, getPlatformPayGatewayAsync, getRestaurantPayGateway, PayGateway } from "./payphone";

const MINUTE_MS = 60 * 1000;
const WATCH_EVERY_MS = 30 * 1000;
const REUSE_MS = 8 * MINUTE_MS; // The form of PayPhone lasts 10 minutes
const EXPIRES_MS = 20 * MINUTE_MS;
const RETRY_AFTER_MS = 20 * 1000;
// PayPhone gives the money back when a payment is not confirmed in 5 minutes: after this there is nothing left to ask
const GIVE_UP_MS = 10 * MINUTE_MS;

export const PLUS = "PLUS_SUBSCRIPTION";
export const FOOD_ORDER = "FOOD_ORDER";

export interface FoodOrderCharge {
  orderId: number;
  restaurantId: number;
  restaurantName: string;
  chargeCents: number;
  cardFeeCents: number;
}

export async function startFoodOrderCardPayment(
  gateway: PayGateway,
  userId: number,
  charge: FoodOrderCharge,
  webBase: string
) {
  const intent = await prisma.paymentIntent.create({
    data: {
      clientTransactionId: `GE-${crypto.randomBytes(16).toString("hex")}`,
      userId,
      type: FOOD_ORDER,
      restaurantId: charge.restaurantId,
      orderId: charge.orderId,
      planName: `Pedido #${charge.orderId} - ${charge.restaurantName}`,
      amountCents: charge.chargeCents,
      cardFeeCents: charge.cardFeeCents,
    },
  });
  try {
    const payUrl = await gateway.prepare({
      clientTransactionId: intent.clientTransactionId,
      amountCents: charge.chargeCents,
      reference: `Pedido #${charge.orderId} ${charge.restaurantName}`,
      returnUrl: `${webBase}/pago/payphone`,
    });
    return await prisma.paymentIntent.update({ where: { id: intent.id }, data: { payUrl } });
  } catch (error) {
    await prisma.paymentIntent.update({ where: { id: intent.id }, data: { status: "EXPIRED" } });
    throw error;
  }
}

async function resolveGatewayForIntent(intent: Pick<PaymentIntent, "type" | "restaurantId">): Promise<PayGateway | null> {
  if (intent.type === FOOD_ORDER && intent.restaurantId) {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: intent.restaurantId },
      select: { payphoneEnabled: true, payphoneToken: true, payphoneStoreId: true, taxRate: true, tempTaxRate: true, tempTaxStartsAt: true, tempTaxEndsAt: true },
    });
    return restaurant ? getRestaurantPayGateway(restaurant) : null;
  }
  return getPlatformPayGatewayAsync();
}

export interface Purchase {
  type: typeof PLUS | typeof RESTAURANT_PLAN;
  planName: string;
  amount: number;
  reference: string;
  restaurantId?: number;
  branches?: number; // Restaurant plan: the branches in that price
}

export async function startCardPayment(gateway: PayGateway, userId: number, { type, planName, amount, reference, restaurantId, branches }: Purchase, webBase: string) {
  const amountCents = Math.round(amount * 100);
  // The same purchase opened twice is the same charge: nobody pays two times for a double tap
  const open = await prisma.paymentIntent.findFirst({
    where: { userId, type, restaurantId, branches, planName, amountCents, status: "OPEN", payUrl: { not: null }, createdAt: { gt: new Date(Date.now() - REUSE_MS) } },
    orderBy: { id: "desc" },
  });
  if (open) return open;

  const intent = await prisma.paymentIntent.create({
    data: { clientTransactionId: `GE-${crypto.randomBytes(16).toString("hex")}`, userId, type, restaurantId, branches, planName, amountCents },
  });
  try {
    const payUrl = await gateway.prepare({
      clientTransactionId: intent.clientTransactionId,
      amountCents,
      reference,
      returnUrl: `${webBase}/pago/payphone`,
    });
    return await prisma.paymentIntent.update({ where: { id: intent.id }, data: { payUrl } });
  } catch (error) {
    await prisma.paymentIntent.update({ where: { id: intent.id }, data: { status: "EXPIRED" } });
    throw error;
  }
}

const isDuplicate = (error: unknown) => (error as { code?: string })?.code === "P2002";

// The customer came back from PayPhone. Only what PayPhone answers to the server counts, never what the address says
export async function confirmPayment(io: Server | undefined, clientTransactionId: string, payphoneId: string) {
  const intent = await prisma.paymentIntent.findUnique({ where: { clientTransactionId } });
  if (!intent) return null;
  const gateway = await resolveGatewayForIntent(intent);
  if (!gateway) return null;
  try {
    // Only one confirmation at a time, even if the page is loaded twice. An expired one still counts if it was paid
    const claimed = await prisma.paymentIntent.updateMany({
      where: { id: intent.id, status: { in: ["OPEN", "EXPIRED", "CANCELED"] } },
      data: { status: "CONFIRMING", payphoneId, checkedAt: new Date(), attempts: { increment: 1 } },
    });
    // Another load of the page got here first: its answer is newer than what was read above
    if (claimed.count === 0) return prisma.paymentIntent.findUnique({ where: { id: intent.id } });
  } catch (error) {
    if (isDuplicate(error)) return intent; // That number already belongs to another payment
    throw error;
  }
  return askGateway(io, gateway, { ...intent, payphoneId, status: "CONFIRMING", attempts: intent.attempts + 1 }, intent.status);
}

async function askGateway(io: Server | undefined, gateway: PayGateway, intent: PaymentIntent, before = "OPEN") {
  let answer: Confirmation;
  try {
    answer = await gateway.confirm(intent.payphoneId as string, intent.clientTransactionId);
  } catch (error) {
    console.error(`[Payments] ${intent.clientTransactionId} not confirmed yet:`, error instanceof Error ? error.message : error);
    return intent; // Stays CONFIRMING and the watcher asks again
  }
  await settle(io, gateway, intent, answer, before);
  return prisma.paymentIntent.findUnique({ where: { id: intent.id } });
}

async function settle(io: Server | undefined, gateway: PayGateway, intent: PaymentIntent, answer: Confirmation, before: string) {
  const mine = answer.result !== "unknown" && answer.clientTransactionId === intent.clientTransactionId;
  if (answer.result === "paid" && mine) {
    const amountCents = gateway.demo ? intent.amountCents : answer.amountCents;
    return finish(io, intent, amountCents === intent.amountCents && answer.currency === "USD" ? "PAID" : "REVIEW");
  }
  if (answer.result === "canceled" && mine) {
    await prisma.paymentIntent.updateMany({ where: { id: intent.id, status: "CONFIRMING" }, data: { status: "CANCELED", payphoneId: null, attempts: 0 } });
    if (intent.type === FOOD_ORDER && intent.orderId) {
      const orderId = intent.orderId;
      await prisma.$transaction(async (tx) => {
        const { count } = await tx.order.updateMany({
          where: { id: orderId, paymentStatus: "PENDING" },
          data: { status: OrderStatus.CANCELLED, paymentStatus: "CANCELLED" },
        });
        if (count > 0) await releaseCoupon(tx, orderId);
      });
    } else {
      notifySaasOrder(io, intent.userId); // The screen that waits learns it too
    }
    return;
  }
  // PayPhone doesn't recognize the payment. If an earlier question was left without an answer it may have been charged: a person checks
  if (intent.attempts > 1) return finish(io, intent, "REVIEW");
  await prisma.paymentIntent.updateMany({ where: { id: intent.id, status: "CONFIRMING" }, data: { status: before, payphoneId: null, attempts: 0 } });
}

// PAID gives what was bought at once. REVIEW leaves the purchase waiting for the administrator. Either happens only once
async function finish(io: Server | undefined, intent: PaymentIntent, status: "PAID" | "REVIEW") {
  if (intent.type === FOOD_ORDER && intent.orderId) {
    let ticketed = false;
    const paidOrder = await prisma.$transaction(async (tx) => {
      const claimed = await tx.paymentIntent.updateMany({ where: { id: intent.id, status: "CONFIRMING" }, data: { status } });
      if (claimed.count === 0) return null;
      if (status === "PAID") {
        await tx.order.updateMany({
          where: { id: intent.orderId as number, paymentStatus: "PENDING" },
          data: {
            paymentStatus: "APPROVED",
            payphoneTransactionId: intent.payphoneId,
            status: OrderStatus.PREPARING,
          },
        });
        ticketed = await syncKitchenTicket(tx, intent.orderId as number, { isNew: true });
        return tx.order.findUnique({
          where: { id: intent.orderId as number },
          include: {
            items: { orderBy: { id: "asc" }, include: { variant: { include: { menuItem: true } } } },
            customer: { select: { id: true, name: true, role: true, isPlus: true } },
          },
        });
      }
      await tx.order.updateMany({
        where: { id: intent.orderId as number, paymentStatus: "PENDING" },
        data: { payphoneTransactionId: intent.payphoneId },
      });
      return null;
    });
    if (paidOrder && io) {
      if (ticketed) announceTickets(io, paidOrder.restaurantId);
      notifyDeliveryBoard(io);
      const { paymentReceipt: _receipt, ...lightOrder } = paidOrder;
      io.to(`restaurant-${paidOrder.restaurantId}`).emit("new-order", { ...hideDeliveryPin(lightOrder), hasReceipt: false });
      io.to(`order-${paidOrder.id}`).emit("order-status-updated", hideDeliveryPin(lightOrder));
    }
    return;
  }

  const done = await prisma.$transaction(async (tx) => {
    const claimed = await tx.paymentIntent.updateMany({ where: { id: intent.id, status: "CONFIRMING" }, data: { status } });
    if (claimed.count === 0) return null;
    const order = await tx.saaSOrder.create({
      data: {
        userId: intent.userId,
        type: intent.type,
        restaurantId: intent.restaurantId,
        branches: intent.branches,
        planName: intent.planName,
        amount: intent.amountCents / 100,
        paymentMethod: "CARD",
        payphoneTransactionId: intent.payphoneId,
        status: status === "PAID" ? "APPROVED" : "PENDING",
      },
    });
    await tx.paymentIntent.update({ where: { id: intent.id }, data: { saasOrderId: order.id } });
    if (status === "PAID" && intent.type === RESTAURANT_PLAN) await grantPlanTime(tx, order);
    else if (status === "PAID") await tx.user.update({ where: { id: intent.userId }, data: { isPlus: true } });
    return order;
  });
  if (!done) return;
  notifySaasOrder(io, intent.userId);
  if (status === "PAID" && intent.type === RESTAURANT_PLAN) afterPlanPayment(io, done, true);
}

// Payments whose confirmation got no answer, and the ones nobody finished
export async function watchPayments(io: Server | undefined, now = Date.now()) {
  const waiting = await prisma.paymentIntent.findMany({
    where: { status: "CONFIRMING", checkedAt: { lt: new Date(now - RETRY_AFTER_MS) } },
    take: 50,
  });
  for (const intent of waiting) {
    const gateway = await resolveGatewayForIntent(intent);
    if (!gateway) continue;
    // One server at a time asks for each payment
    const claimed = await prisma.paymentIntent.updateMany({
      where: { id: intent.id, status: "CONFIRMING", checkedAt: intent.checkedAt },
      data: { checkedAt: new Date(now), attempts: { increment: 1 } },
    });
    if (claimed.count === 0) continue;
    const latest = { ...intent, attempts: intent.attempts + 1 };
    const result = await askGateway(io, gateway, latest);
    if (result?.status === "CONFIRMING" && now - intent.createdAt.getTime() > EXPIRES_MS + GIVE_UP_MS) await finish(io, latest, "REVIEW");
  }
  await prisma.paymentIntent.updateMany({ where: { status: "OPEN", createdAt: { lt: new Date(now - EXPIRES_MS) } }, data: { status: "EXPIRED" } });
}

export function startPaymentWatcher(io: Server) {
  let busy = false;
  const timer = setInterval(async () => {
    if (busy) return;
    busy = true;
    try {
      await watchPayments(io);
    } catch (error) {
      console.error("[Payments] Could not check the open payments:", error);
    } finally {
      busy = false;
    }
  }, WATCH_EVERY_MS);
  timer.unref();
  return timer;
}
