export type PaymentTypeFilter = "ALL" | "RESTAURANT_PLAN" | "RECHARGE" | "PLUS_SUBSCRIPTION";
export type PaymentStatusFilter = "PENDING" | "APPROVED" | "REJECTED" | "ALL";

export interface QueuePaymentOrder {
  id: number;
  type: string;
  planName: string;
  amount: number;
  paymentMethod: string;
  paymentReceipt?: string | null;
  payphoneTransactionId?: string | null;
  status: string;
  restaurantId?: number | null;
  planTierId?: number | null;
  billingCycle?: string | null;
  branches?: number | null;
  warning?: string | null;
  createdAt: string;
  planTier?: {
    id: number;
    code: string;
    name: string;
    maxOrdersPerMonth: number | null;
    maxInvoicesPerMonth: number | null;
  } | null;
  restaurant?: {
    id: number;
    name: string;
    planFreeUntil?: string | null;
    planPaidUntil?: string | null;
    independentPlan?: boolean;
  } | null;
  user: {
    id: number;
    name: string;
    username: string;
    email?: string | null;
    phone?: string | null;
    role: string;
    cedula?: string | null;
    walletBalance?: number;
    isPlus?: boolean;
    restaurant?: {
      id?: number;
      name: string;
      planFreeUntil?: string | null;
      planPaidUntil?: string | null;
      independentPlan?: boolean;
    } | null;
  };
}

export interface PendingCounts {
  ALL: number;
  RESTAURANT_PLAN: number;
  RECHARGE: number;
  PLUS_SUBSCRIPTION: number;
}

export function countPendingByType(orders: QueuePaymentOrder[]): PendingCounts {
  const counts: PendingCounts = {
    ALL: 0,
    RESTAURANT_PLAN: 0,
    RECHARGE: 0,
    PLUS_SUBSCRIPTION: 0,
  };
  for (const order of orders) {
    if (order.status !== "PENDING") continue;
    counts.ALL += 1;
    if (order.type === "RESTAURANT_PLAN") counts.RESTAURANT_PLAN += 1;
    else if (order.type === "RECHARGE") counts.RECHARGE += 1;
    else if (order.type === "PLUS_SUBSCRIPTION") counts.PLUS_SUBSCRIPTION += 1;
  }
  return counts;
}

export function filterPaymentOrders(
  orders: QueuePaymentOrder[],
  typeFilter: PaymentTypeFilter,
  statusFilter: PaymentStatusFilter,
  query: string
): QueuePaymentOrder[] {
  const q = query.trim().toLowerCase();
  return orders
    .filter((order) => {
      if (typeFilter !== "ALL" && order.type !== typeFilter) return false;
      if (statusFilter === "PENDING" && order.status !== "PENDING") return false;
      if (statusFilter === "APPROVED" && order.status !== "APPROVED") return false;
      if (statusFilter === "REJECTED" && order.status !== "REJECTED" && order.status !== "CANCELLED") return false;
      if (!q) return true;
      const haystack = [
        order.user.name,
        order.user.username,
        order.user.email,
        order.user.phone,
        order.user.cedula,
        order.restaurant?.name,
        order.user.restaurant?.name,
        order.planName,
        order.planTier?.name,
        order.amount.toFixed(2),
        String(order.id),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    })
    .sort((a, b) => {
      const pendingDiff = Number(b.status === "PENDING") - Number(a.status === "PENDING");
      if (pendingDiff !== 0) return pendingDiff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
}

/**
 * Given the current filtered list and the order ID that was just processed (approved/rejected),
 * returns the ID of the next pending order to focus automatically, or null if none remain.
 */
export function pickNextPendingId(list: QueuePaymentOrder[], processedId: number): number | null {
  const pending = list.filter((o) => o.status === "PENDING");
  const idx = pending.findIndex((o) => o.id === processedId);
  const remaining = pending.filter((o) => o.id !== processedId);
  if (remaining.length === 0) return null;
  if (idx >= 0 && idx < remaining.length) return remaining[idx].id;
  return remaining[0].id;
}

export function relativeTimeEs(iso: string, nowMs = Date.now()): string {
  const diffMin = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 60000));
  if (diffMin < 1) return "Ahora mismo";
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Hace ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  return diffDays === 1 ? "Hace 1 día" : `Hace ${diffDays} días`;
}
