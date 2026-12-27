import React from "react";
import { MapPin, Navigation, Plus, X } from "lucide-react";
import type { DriverOrder } from "../utils/driverOrder";

interface Props {
  order: DriverOrder;
  busy: boolean;
  canTake: boolean;
  onAccept: () => void;
  onDismiss: () => void;
}

/**
 * Ultra-clear, 3-second readable card for drivers on a motorcycle.
 * Big touch targets (48px+), high contrast, only 4 essential facts.
 */
export const RouteSuggestionCard: React.FC<Props> = ({
  order,
  busy,
  canTake,
  onAccept,
  onDismiss,
}) => {
  const earn = order.financialBreakdown?.driverEarnings ?? order.shippingCost;
  const badge = order.routeMatch?.badge || "Pedido en tu ruta";

  return (
    <section
      className="drv-route-card"
      role="region"
      aria-label="Pedido adicional en tu ruta"
      data-testid={`route-suggestion-${order.id}`}
    >
      <div className="drv-route-top">
        <span className="drv-route-pill">
          <Navigation size={14} aria-hidden="true" />
          {badge}
        </span>
        <span className="drv-route-earn">+${earn.toFixed(2)}</span>
      </div>

      <div className="drv-route-place">
        <strong>{order.restaurant.name}</strong>
        <span>
          <MapPin size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
          {order.deliveryAddress || "Ver dirección al tomar"}
        </span>
      </div>

      <div className="drv-route-actions">
        <button
          type="button"
          className="drv-route-skip"
          disabled={busy}
          onClick={onDismiss}
        >
          <X size={18} aria-hidden="true" /> Ahora no
        </button>
        <button
          type="button"
          className="drv-route-accept"
          disabled={busy || !canTake}
          onClick={onAccept}
          data-testid={`route-accept-${order.id}`}
        >
          <Plus size={18} aria-hidden="true" />
          {busy ? "Sumando..." : canTake ? "Sumar pedido" : "Sin saldo"}
        </button>
      </div>
    </section>
  );
};
