import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, Crown, ExternalLink, Search, Store, Truck, X, ZoomIn } from "lucide-react";
import { apiRequest } from "../../utils/api";
import { placesText, planDay } from "../../utils/restaurantPlan";
import {
  countPendingByType,
  filterPaymentOrders,
  pickNextPendingId,
  relativeTimeEs,
  type PaymentStatusFilter,
  type PaymentTypeFilter,
  type QueuePaymentOrder,
} from "../../utils/paymentsQueue";
import "./payments-queue.css";

interface PaymentsQueuePanelProps {
  orders: QueuePaymentOrder[];
  loading: boolean;
  failed: boolean;
  initialTypeFilter?: PaymentTypeFilter;
  initialRestaurantId?: number | null;
  onRefresh: () => Promise<void> | void;
}

const QUICK_REJECT_REASONS = [
  "Comprobante borroso o ilegible",
  "Monto no coincide con el plan",
  "Transferencia no recibida en el banco",
  "Pago duplicado",
];

const money = (value: number) => `$${Number(value || 0).toFixed(2)}`;

const shortDate = (iso: string) =>
  new Date(iso).toLocaleString("es-EC", { dateStyle: "medium", timeStyle: "short" });

const typeLabel = (type: string) =>
  type === "RECHARGE"
    ? "Recarga motorizado"
    : type === "RESTAURANT_PLAN"
      ? "Plan restaurante"
      : "GoEats Plus";

const typePillClass = (type: string) =>
  type === "RECHARGE" ? "is-recharge" : type === "RESTAURANT_PLAN" ? "is-plan" : "is-plus";

const statusTag = (status: string): [string, string] => {
  if (status === "PENDING") return ["Por revisar", "is-wait"];
  if (status === "APPROVED") return ["Aprobado", "is-good"];
  if (status === "CANCELLED") return ["Cancelado", ""];
  return ["Rechazado", "is-bad"];
};

const payerDisplayName = (order: QueuePaymentOrder) =>
  order.type === "RESTAURANT_PLAN"
    ? order.restaurant?.name || order.user.restaurant?.name || order.user.name
    : order.user.name;

export const PaymentsQueuePanel: React.FC<PaymentsQueuePanelProps> = ({
  orders,
  loading,
  failed,
  initialTypeFilter = "ALL",
  initialRestaurantId = null,
  onRefresh,
}) => {
  const [typeFilter, setTypeFilter] = useState<PaymentTypeFilter>(initialTypeFilter);
  const [statusFilter, setStatusFilter] = useState<PaymentStatusFilter>("PENDING");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [warningConfirmed, setWarningConfirmed] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [zoomSrc, setZoomSrc] = useState<string | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  // Sync incoming filter when user jumps from Inicio or Planes de restaurantes
  useEffect(() => {
    setTypeFilter(initialTypeFilter);
    setStatusFilter("PENDING");
  }, [initialTypeFilter]);

  useEffect(() => {
    if (!initialRestaurantId) return;
    const match = orders.find(
      (o) =>
        o.status === "PENDING" &&
        o.type === "RESTAURANT_PLAN" &&
        (o.restaurantId === initialRestaurantId || o.restaurant?.id === initialRestaurantId)
    );
    if (match) {
      setTypeFilter("RESTAURANT_PLAN");
      setStatusFilter("PENDING");
      setSelectedId(match.id);
    }
  }, [initialRestaurantId, orders]);

  const counts = useMemo(() => countPendingByType(orders), [orders]);

  const filtered = useMemo(
    () => filterPaymentOrders(orders, typeFilter, statusFilter, search),
    [orders, typeFilter, statusFilter, search]
  );

  // Keep a valid item selected whenever the list changes
  useEffect(() => {
    if (filtered.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !filtered.some((o) => o.id === selectedId)) {
      setSelectedId(filtered[0].id);
    }
  }, [filtered, selectedId]);

  const selected = useMemo(
    () => filtered.find((o) => o.id === selectedId) ?? null,
    [filtered, selectedId]
  );

  // Reset per-order confirmation & reject state when switching selection
  useEffect(() => {
    setWarningConfirmed(false);
    setRejectOpen(false);
    setRejectReason("");
  }, [selectedId]);

  // Auto-dismiss success toast after 4.5s
  useEffect(() => {
    if (!toast || !toast.ok) return;
    const t = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(t);
  }, [toast]);

  const showToast = (ok: boolean, text: string) => setToast({ ok, text });

  const handleApprove = useCallback(
    async (order: QueuePaymentOrder) => {
      if (busyId !== null) return;
      if (order.warning && !warningConfirmed) return;
      const nextId = pickNextPendingId(filtered, order.id);
      setBusyId(order.id);
      try {
        const res = await apiRequest(`/saas/orders/${order.id}/approve`, {
          method: "POST",
          body: JSON.stringify({ confirmWarning: !!order.warning }),
        });
        if (res.success) {
          showToast(
            true,
            `${typeLabel(order.type)} de ${payerDisplayName(order)} (${money(order.amount)}) aprobado.`
          );
          setSelectedId(nextId);
          await onRefresh();
        }
      } catch (err: any) {
        showToast(false, err.message || "No se pudo aprobar el pago.");
      } finally {
        setBusyId(null);
      }
    },
    [busyId, filtered, onRefresh, warningConfirmed]
  );

  const handleReject = useCallback(
    async (order: QueuePaymentOrder) => {
      if (busyId !== null) return;
      const nextId = pickNextPendingId(filtered, order.id);
      setBusyId(order.id);
      try {
        const cleanReason = rejectReason.trim();
        const res = await apiRequest(`/saas/orders/${order.id}/reject`, {
          method: "POST",
          body: JSON.stringify(cleanReason ? { reason: cleanReason } : {}),
        });
        if (res.success) {
          showToast(
            true,
            `${typeLabel(order.type)} de ${payerDisplayName(order)} rechazado${cleanReason ? ` (${cleanReason})` : ""}.`
          );
          setRejectOpen(false);
          setRejectReason("");
          setSelectedId(nextId);
          await onRefresh();
        }
      } catch (err: any) {
        showToast(false, err.message || "No se pudo rechazar el pago.");
      } finally {
        setBusyId(null);
      }
    },
    [busyId, filtered, onRefresh, rejectReason]
  );

  // Keyboard shortcuts for rapid triage on desktop (ArrowUp/ArrowDown, 'A' to approve safe pending)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (zoomSrc) {
        if (e.key === "Escape") setZoomSrc(null);
        return;
      }
      if (filtered.length === 0) return;
      const idx = filtered.findIndex((o) => o.id === selectedId);
      if (e.key === "ArrowDown") {
        e.preventDefault();
        const next = filtered[Math.min(filtered.length - 1, Math.max(0, idx + 1))];
        if (next) setSelectedId(next.id);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prev = filtered[Math.max(0, idx - 1)];
        if (prev) setSelectedId(prev.id);
      } else if (
        (e.key === "a" || e.key === "A") &&
        !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && // Ctrl+A selects text; holding the key would approve several
        selected &&
        selected.status === "PENDING" &&
        !selected.warning &&
        !rejectOpen &&
        busyId === null
      ) {
        e.preventDefault();
        void handleApprove(selected);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [busyId, filtered, handleApprove, rejectOpen, selected, selectedId, zoomSrc]);

  const remainingPendingInView = filtered.filter((o) => o.status === "PENDING").length;

  const currentPlanEnd =
    selected?.restaurant?.planPaidUntil ||
    selected?.restaurant?.planFreeUntil ||
    selected?.user.restaurant?.planPaidUntil ||
    selected?.user.restaurant?.planFreeUntil ||
    null;

  return (
    <div className="pq-wrap" data-testid="payments-queue">
      {toast && (
        <div className={`pq-toast ${toast.ok ? "is-ok" : "is-err"}`} role="status" data-testid="pq-toast">
          <span>{toast.text}</span>
          <button type="button" className="pq-toast-close" onClick={() => setToast(null)} aria-label="Cerrar aviso">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Barra de filtros por categoría, estado y buscador */}
      <div className="pq-bar" data-tour="admin-payments-queue">
        <div className="pq-tabs" role="tablist" aria-label="Categoría de pagos">
          {(
            [
              ["ALL", "Todos", null, counts.ALL],
              ["RESTAURANT_PLAN", "Planes de restaurantes", Store, counts.RESTAURANT_PLAN],
              ["RECHARGE", "Recargas motorizados", Truck, counts.RECHARGE],
              ["PLUS_SUBSCRIPTION", "Clientes Plus", Crown, counts.PLUS_SUBSCRIPTION],
            ] as const
          ).map(([key, label, Icon, pendingCount]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={typeFilter === key}
              className={`pq-tab${typeFilter === key ? " is-active" : ""}`}
              data-testid={`pq-tab-${key}`}
              onClick={() => setTypeFilter(key)}
            >
              {Icon && <Icon size={15} aria-hidden="true" />}
              <span>{label}</span>
              <span className={`pq-badge${pendingCount === 0 ? " is-zero" : ""}`}>{pendingCount}</span>
            </button>
          ))}
        </div>

        <div className="pq-controls">
          <div className="pq-status-group" role="group" aria-label="Estado del pago">
            {(
              [
                ["PENDING", "Pendientes"],
                ["APPROVED", "Aprobados"],
                ["REJECTED", "Rechazados"],
                ["ALL", "Todos"],
              ] as [PaymentStatusFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className="pq-status-btn"
                aria-pressed={statusFilter === key}
                data-testid={`pq-status-${key}`}
                onClick={() => setStatusFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="pq-search">
            <Search size={16} color="#71717a" aria-hidden="true" />
            <input
              type="search"
              placeholder="Buscar local, usuario, cédula o monto..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Buscar pagos"
            />
            {search && (
              <button
                type="button"
                className="pq-toast-close"
                onClick={() => setSearch("")}
                aria-label="Limpiar búsqueda"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </label>
        </div>
      </div>

      {/* Estado vacío / carga */}
      {filtered.length === 0 ? (
        <p className="adm-empty" data-testid="pq-empty">
          {loading
            ? "Cargando pagos..."
            : failed
              ? "No se pudieron cargar los pagos."
              : statusFilter === "PENDING"
                ? "Todo al día. No hay pagos pendientes en esta vista."
                : "No se encontraron pagos con estos filtros."}
        </p>
      ) : (
        <div className="pq-split">
          {/* Columna izquierda: cola compacta */}
          <div className="pq-list-col">
            <div className="pq-list-head">
              <span>
                {filtered.length} {filtered.length === 1 ? "solicitud" : "solicitudes"}
              </span>
              {remainingPendingInView > 0 && <span>{remainingPendingInView} por aprobar</span>}
            </div>
            <ul className="pq-list">
              {filtered.map((order) => {
                const [sLabel, sTone] = statusTag(order.status);
                const isSelected = order.id === selected?.id;
                return (
                  <li key={order.id} data-testid={`payment-${order.id}`}>
                    <button
                      type="button"
                      className={`pq-item${isSelected ? " is-selected" : ""}`}
                      onClick={() => setSelectedId(order.id)}
                    >
                      <div className="pq-item-top">
                        <span className="pq-item-name">{payerDisplayName(order)}</span>
                        <span className="pq-item-amount">{money(order.amount)}</span>
                      </div>
                      <div className="pq-item-sub">
                        <span className={`pq-type-pill ${typePillClass(order.type)}`}>{typeLabel(order.type)}</span>
                        {order.status !== "PENDING" && <span className={`adm-tag ${sTone}`}>{sLabel}</span>}
                        {order.warning && order.status === "PENDING" && (
                          <span className="pq-warn-pill">
                            <AlertTriangle size={12} aria-hidden="true" /> Revisar alerta
                          </span>
                        )}
                      </div>
                      <div className="pq-item-sub">
                        <span>@{order.user.username}</span>
                        <span>·</span>
                        <span>{order.planTier?.name || order.planName}</span>
                        <span>·</span>
                        <span>{relativeTimeEs(order.createdAt)}</span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Columna derecha: visor rápido y decisión */}
          <div className="pq-detail" data-testid="pq-detail">
            {!selected ? (
              <div className="pq-empty-detail">Selecciona un pago de la lista para revisarlo.</div>
            ) : (
              <>
                <div className="pq-detail-head">
                  <div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
                      <span className={`pq-type-pill ${typePillClass(selected.type)}`}>{typeLabel(selected.type)}</span>
                      <span className={`adm-tag ${statusTag(selected.status)[1]}`}>{statusTag(selected.status)[0]}</span>
                      <span className="adm-tag">{selected.paymentMethod === "CARD" ? "Tarjeta PayPhone" : "Transferencia"}</span>
                    </div>
                    <h2 className="pq-detail-title">{payerDisplayName(selected)}</h2>
                    <p className="pq-detail-sub">
                      @{selected.user.username} · Solicitud #{selected.id} · {shortDate(selected.createdAt)} ({relativeTimeEs(selected.createdAt)})
                    </p>
                  </div>
                  <div className="pq-detail-money">
                    <strong>{money(selected.amount)}</strong>
                    <span>{selected.billingCycle === "ANNUAL" ? "Ciclo anual" : selected.billingCycle === "MONTHLY" ? "Ciclo mensual" : "Pago único"}</span>
                  </div>
                </div>

                {/* Contexto clave según tipo de solicitud */}
                <div className="pq-context-grid">
                  {selected.type === "RESTAURANT_PLAN" && (
                    <>
                      <div className="pq-ctx-cell">
                        <span>Plan solicitado</span>
                        <strong>{selected.planTier?.name || selected.planName}</strong>
                      </div>
                      <div className="pq-ctx-cell">
                        <span>Límites mensuales</span>
                        <strong>
                          {selected.planTier
                            ? selected.planTier.maxOrdersPerMonth === null
                              ? "Pedidos y facturas ilimitados"
                              : `${selected.planTier.maxOrdersPerMonth} pedidos / ${selected.planTier.maxInvoicesPerMonth ?? selected.planTier.maxOrdersPerMonth} facturas`
                            : selected.planName}
                        </strong>
                      </div>
                      <div className="pq-ctx-cell">
                        <span>Locales incluidos</span>
                        <strong>
                          {selected.restaurant?.independentPlan
                            ? "Sucursal independiente"
                            : selected.branches
                              ? placesText(selected.branches)
                              : "1 local"}
                        </strong>
                      </div>
                      <div className="pq-ctx-cell">
                        <span>Vigencia actual</span>
                        <strong>{currentPlanEnd ? `Hasta ${planDay(currentPlanEnd)}` : "Sin fecha límite"}</strong>
                      </div>
                    </>
                  )}

                  {selected.type === "RECHARGE" && (
                    <>
                      <div className="pq-ctx-cell">
                        <span>Motorizado</span>
                        <strong>{selected.user.name}</strong>
                      </div>
                      <div className="pq-ctx-cell">
                        <span>Saldo actual</span>
                        <strong>{money(selected.user.walletBalance ?? 0)}</strong>
                      </div>
                      <div className="pq-ctx-cell">
                        <span>Saldo tras aprobar</span>
                        <strong style={{ color: "#15803d" }}>
                          {money((selected.user.walletBalance ?? 0) + selected.amount)}
                        </strong>
                      </div>
                    </>
                  )}

                  {selected.type === "PLUS_SUBSCRIPTION" && (
                    <>
                      <div className="pq-ctx-cell">
                        <span>Cliente</span>
                        <strong>{selected.user.name}</strong>
                      </div>
                      <div className="pq-ctx-cell">
                        <span>Suscripción</span>
                        <strong>{selected.planName}</strong>
                      </div>
                      <div className="pq-ctx-cell">
                        <span>Estado actual</span>
                        <strong>{selected.user.isPlus ? "Ya tiene Plus activo" : "Sin Plus"}</strong>
                      </div>
                    </>
                  )}

                  {selected.user.phone && (
                    <div className="pq-ctx-cell">
                      <span>Teléfono</span>
                      <a href={`tel:${selected.user.phone}`}>{selected.user.phone}</a>
                    </div>
                  )}
                </div>

                {/* Alerta antifraude */}
                {selected.warning && selected.status === "PENDING" && (
                  <div className="pq-warning-box" role="alert" data-testid="pq-warning">
                    <div className="pq-warning-title">
                      <AlertTriangle size={16} aria-hidden="true" />
                      <span>Verifica antes de aprobar</span>
                    </div>
                    <span>{selected.warning}</span>
                    <label className="pq-warning-check">
                      <input
                        type="checkbox"
                        checked={warningConfirmed}
                        onChange={(e) => setWarningConfirmed(e.target.checked)}
                      />
                      <span>Confirmo que verifiqué este cobro en el banco o PayPhone Business</span>
                    </label>
                  </div>
                )}

                {/* Comprobante */}
                {selected.paymentMethod === "CARD" ? (
                  <p className="adm-note">
                    Pago con tarjeta PayPhone{selected.payphoneTransactionId ? ` (transacción ${selected.payphoneTransactionId})` : ""}. Compáralo en tu cuenta de PayPhone Business antes de aprobar.
                  </p>
                ) : selected.paymentReceipt ? (
                  <div className="pq-receipt-box">
                    <div className="pq-receipt-bar">
                      <span>Comprobante de transferencia</span>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          type="button"
                          className="adm-btn"
                          style={{ padding: "4px 10px", fontSize: 12 }}
                          onClick={() => setZoomSrc(selected.paymentReceipt ?? null)}
                        >
                          <ZoomIn size={14} aria-hidden="true" /> Ampliar
                        </button>
                        <a
                          href={selected.paymentReceipt}
                          target="_blank"
                          rel="noreferrer"
                          className="adm-btn"
                          style={{ padding: "4px 10px", fontSize: 12, textDecoration: "none" }}
                        >
                          <ExternalLink size={14} aria-hidden="true" /> Abrir
                        </a>
                      </div>
                    </div>
                    <div
                      className="pq-receipt-img-wrap"
                      onClick={() => setZoomSrc(selected.paymentReceipt ?? null)}
                      title="Clic para ampliar el comprobante"
                    >
                      <img
                        className="pq-receipt-img"
                        src={selected.paymentReceipt}
                        alt={`Comprobante de ${payerDisplayName(selected)}`}
                      />
                    </div>
                  </div>
                ) : selected.status === "PENDING" ? (
                  <p className="adm-note is-bad">No subió la foto del comprobante.</p>
                ) : (
                  <p className="adm-meta">El comprobante solo se muestra para solicitudes pendientes de revisión.</p>
                )}

                {/* Motivos rápidos de rechazo inline */}
                {selected.status === "PENDING" && rejectOpen && (
                  <div className="pq-reject-panel" data-testid="pq-reject-panel">
                    <p className="pq-reject-title">Motivo del rechazo (se notifica al usuario):</p>
                    <div className="pq-reject-chips">
                      {QUICK_REJECT_REASONS.map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          className={`pq-reject-chip${rejectReason === reason ? " is-active" : ""}`}
                          onClick={() => setRejectReason(reason)}
                        >
                          {reason}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      className="input-field"
                      maxLength={240}
                      placeholder="O escribe otro motivo (opcional)..."
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                    />
                    <div className="pq-reject-foot">
                      <button
                        type="button"
                        className="adm-btn"
                        disabled={busyId === selected.id}
                        onClick={() => {
                          setRejectOpen(false);
                          setRejectReason("");
                        }}
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        className="adm-btn is-danger"
                        disabled={busyId === selected.id}
                        data-testid="pq-confirm-reject"
                        onClick={() => void handleReject(selected)}
                      >
                        {busyId === selected.id ? "Rechazando..." : "Confirmar rechazo"}
                      </button>
                    </div>
                  </div>
                )}

                {/* Barra de decisión */}
                {selected.status === "PENDING" && (
                  <div className="pq-actions">
                    <span className="pq-shortcut-hint">
                      <kbd>↑</kbd> <kbd>↓</kbd> navegar {!selected.warning && <>· <kbd>A</kbd> aprobar</>}
                    </span>
                    <div className="pq-actions-right">
                      {!rejectOpen && (
                        <button
                          type="button"
                          className="adm-btn is-danger"
                          disabled={busyId === selected.id}
                          data-testid="pq-reject-btn"
                          onClick={() => setRejectOpen(true)}
                        >
                          Rechazar
                        </button>
                      )}
                      <button
                        type="button"
                        className="adm-btn is-main"
                        disabled={busyId === selected.id || (!!selected.warning && !warningConfirmed)}
                        data-testid="pq-approve-btn"
                        onClick={() => void handleApprove(selected)}
                      >
                        <Check size={16} aria-hidden="true" />
                        {busyId === selected.id
                          ? "Aprobando..."
                          : remainingPendingInView > 1
                            ? "Aprobar y siguiente"
                            : selected.type === "RECHARGE"
                              ? "Aprobar y acreditar"
                              : "Aprobar pago"}
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Zoom del comprobante */}
      {zoomSrc && (
        <div className="pq-lightbox" onClick={() => setZoomSrc(null)} role="dialog" aria-label="Comprobante ampliado">
          <button
            type="button"
            className="pq-lightbox-close"
            onClick={() => setZoomSrc(null)}
            aria-label="Cerrar imagen"
          >
            <X size={20} aria-hidden="true" />
          </button>
          <img src={zoomSrc} alt="Comprobante ampliado" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
};
