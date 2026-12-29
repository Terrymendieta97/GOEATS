// Real-time quota warning banner shown in POS/Sales/Orders/Reports when <= 10 orders or invoices remain
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { apiRequest } from "../utils/api";

interface Metric {
  used: number;
  limit: number | null;
  remaining: number | null;
  reached: boolean;
  warn: boolean;
}

interface NextTier {
  id: number;
  code: string;
  name: string;
  monthlyPrice: number;
  maxOrdersPerMonth: number | null;
  maxInvoicesPerMonth: number | null;
}

interface UsagePayload {
  tier: { id: number; code: string; name: string };
  unlimited: boolean;
  invoicingEnabled?: boolean;
  orders: Metric;
  invoices: Metric;
  shouldWarn: boolean;
  nextTier: NextTier | null;
}

const STAFF_ROLES = new Set(["RESTAURANT_OWNER", "ENCARGADO", "CAJERO", "MOZO"]);

export const QuotaAlertBanner: React.FC = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [usage, setUsage] = useState<UsagePayload | null>(null);

  const visible = !!user && STAFF_ROLES.has(user.role) && !!user.restaurantId;

  useEffect(() => {
    if (!visible) {
      setUsage(null);
      return;
    }
    let cancelled = false;
    apiRequest("/restaurant-plan/usage")
      .then((res) => {
        if (!cancelled && res.usage) setUsage(res.usage);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [visible, user?.restaurantId]);

  useEffect(() => {
    if (!visible || !socket) return;
    const onUsage = (payload: UsagePayload) => setUsage(payload);
    socket.on("plan-usage-updated", onUsage);
    return () => {
      socket.off("plan-usage-updated", onUsage);
    };
  }, [visible, socket]);

  if (!visible || !usage || usage.unlimited || !usage.shouldWarn) return null;

  const isOwner = user?.role === "RESTAURANT_OWNER";
  const parts: string[] = [];
  if (usage.orders.warn && usage.orders.limit !== null && usage.orders.remaining !== null) {
    parts.push(
      usage.orders.reached
        ? `Llegaste al límite de ${usage.orders.limit} pedidos completados este mes`
        : usage.orders.remaining === 1
          ? `Te queda 1 pedido completado este mes (${usage.orders.used}/${usage.orders.limit})`
          : `Te quedan ${usage.orders.remaining} pedidos completados este mes (${usage.orders.used}/${usage.orders.limit})`
    );
  }
  if (usage.invoicingEnabled !== false && usage.invoices.warn && usage.invoices.limit !== null && usage.invoices.remaining !== null) {
    parts.push(
      usage.invoices.reached
        ? `Llegaste al límite de ${usage.invoices.limit} facturas electrónicas este mes`
        : usage.invoices.remaining === 1
          ? `Te queda 1 factura electrónica este mes (${usage.invoices.used}/${usage.invoices.limit})`
          : `Te quedan ${usage.invoices.remaining} facturas electrónicas este mes (${usage.invoices.used}/${usage.invoices.limit})`
    );
  }
  if (parts.length === 0) return null;

  const urgent = usage.orders.reached || (usage.invoicingEnabled !== false && usage.invoices.reached);
  const upgradeTo = usage.nextTier
    ? `/settings?tab=suscripcion&upgrade=${encodeURIComponent(usage.nextTier.code)}`
    : "/settings?tab=suscripcion";

  return (
    <div
      role="status"
      data-testid="quota-alert-banner"
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "10px 16px",
        padding: "12px 18px",
        margin: "0 0 12px",
        borderRadius: 12,
        border: `1.5px solid ${urgent ? "var(--brand-red)" : "#e0a800"}`,
        background: urgent ? "#fff5f5" : "#fffbeb",
        color: "#141210",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
        <AlertTriangle size={20} style={{ flex: "none", color: urgent ? "var(--brand-red)" : "#b45309" }} aria-hidden="true" />
        <div style={{ fontSize: 14, lineHeight: 1.4 }}>
          <strong style={{ marginRight: 6 }}>Plan {usage.tier.name}:</strong>
          <span>{parts.join(" · ")}.</span>
          {!isOwner && <span> Avisa al dueño para subir de plan.</span>}
        </div>
      </div>
      {isOwner && (
        <Link
          to={upgradeTo}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            minHeight: 40,
            padding: "0 16px",
            borderRadius: 10,
            background: "var(--brand-red)",
            color: "#ffffff",
            fontWeight: 700,
            fontSize: 14,
            textDecoration: "none",
            whiteSpace: "nowrap",
          }}
        >
          <span>{usage.nextTier ? `Subir a ${usage.nextTier.name}` : "Ver planes"}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
};
