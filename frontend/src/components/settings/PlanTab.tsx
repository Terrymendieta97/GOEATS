// The owner sees monthly quota usage, branch plan mode, available tiers and payments
import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useLive } from "../../hooks/useLive";
import { apiRequest } from "../../utils/api";
import { showDate } from "../../utils/dates";
import { describePlan, placesText, planDay, planMoney, type PlanOffer, type PlanState } from "../../utils/restaurantPlan";
import { errorText, useLoad } from "../../utils/useLoad";
import { useNow } from "../../utils/useNow";
import { appConfirm } from "../AppDialogs";
import { PlusCheckout } from "../PlusCheckout";
import { Block, LoadError, Loading } from "./parts";
import "../../styles/plus.css";

interface Payment {
  id: number;
  planName: string;
  amount: number;
  paymentMethod: "CARD" | "TRANSFER" | "GIFT";
  status: string;
  createdAt: string;
  coversFrom: string | null;
  coversUntil: string | null;
  branches: number | null;
}

interface TierWithPrice {
  id: number;
  code: string;
  name: string;
  description: string | null;
  sortOrder: number;
  isFree: boolean;
  isActive: boolean;
  monthlyPrice: number;
  annualPrice: number;
  branchMonthlyPrice: number;
  branchAnnualPrice: number;
  maxOrdersPerMonth: number | null;
  maxInvoicesPerMonth: number | null;
  monthly: { regular: number; amount: number };
  annual: { regular: number; amount: number };
}

interface MetricUsage {
  used: number;
  limit: number | null;
  remaining: number | null;
  reached: boolean;
  warn: boolean;
}

type MyPlan = PlanState & {
  restaurantId: number;
  restaurantName: string;
  billingOwnerId: number;
  billingOwnerName: string;
  isBranch: boolean;
  independentPlan: boolean;
  centralName: string | null;
  launchPromoApplied: boolean;
  tier: TierWithPrice;
  tiers: TierWithPrice[];
  usage: {
    unlimited: boolean;
    unlimitedReason: "LAUNCH_PROMO" | "FREE_STAGE" | "UNLIMITED_TIER" | null;
    orders: MetricUsage;
    invoices: MetricUsage;
    shouldWarn: boolean;
    nextTier: TierWithPrice | null;
  };
  branches: number;
  offer: PlanOffer & { central: Pick<PlanOffer, "monthly" | "annual"> };
  payments: Payment[];
};

const PAYMENT_TAG: Record<string, [string, string]> = {
  PENDING: ["En revisión", "is-wait"],
  APPROVED: ["Aprobado", "is-good"],
  CANCELLED: ["Cancelado", ""],
  REJECTED: ["Rechazado", "is-bad"],
};
const METHOD = { CARD: "Tarjeta", TRANSFER: "Transferencia", GIFT: "Regalo de GoEats" };
const CYCLES = [
  { key: "MONTHLY" as const, label: "Mensual", every: "por 1 mes" },
  { key: "ANNUAL" as const, label: "Anual", every: "por 12 meses" },
];

const UsageBar: React.FC<{ label: string; metric: MetricUsage }> = ({ label, metric }) => {
  const pct = metric.limit ? Math.min(100, Math.round((metric.used / metric.limit) * 100)) : 0;
  const barColor = metric.reached ? "var(--brand-red)" : metric.warn ? "#d97706" : "#16a34a";
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, fontWeight: 700 }}>
        <span>{label}</span>
        <span>
          {metric.limit === null
            ? `${metric.used} (ilimitado)`
            : `${metric.used} / ${metric.limit}${metric.remaining !== null ? ` · quedan ${metric.remaining}` : ""}`}
        </span>
      </div>
      {metric.limit !== null && (
        <div style={{ height: 10, borderRadius: 999, background: "#eceae6", overflow: "hidden" }}>
          <div style={{ width: `${pct}%`, height: "100%", background: barColor, transition: "width 0.25s ease" }} />
        </div>
      )}
    </div>
  );
};

export const PlanTab: React.FC = () => {
  const [params] = useSearchParams();
  const upgradeParam = params.get("upgrade");
  const load = useCallback((): Promise<MyPlan> => apiRequest("/restaurant-plan/mine"), []);
  const { data, error, reload } = useLoad(load, ["restaurant", "plans"]);
  useLive({ events: ["saas-order-changed", "plan-usage-updated"] }, reload);
  const now = useNow();
  const [cycle, setCycle] = useState<"MONTHLY" | "ANNUAL">("MONTHLY");
  const [selectedTierId, setSelectedTierId] = useState<number | null>(null);
  const [switchingMode, setSwitchingMode] = useState(false);
  const [modeError, setModeError] = useState("");
  const [round, setRound] = useState(0);

  const paidTiers = data?.tiers.filter((t) => !t.isFree && t.isActive) ?? [];

  useEffect(() => {
    if (!data || paidTiers.length === 0) return;
    if (upgradeParam) {
      const target = paidTiers.find((t) => t.code === upgradeParam);
      if (target) {
        setSelectedTierId(target.id);
        return;
      }
    }
    if (selectedTierId === null) {
      setSelectedTierId(data.usage.nextTier?.id ?? paidTiers[0].id);
    }
  }, [data, upgradeParam, paidTiers.length]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!data) return error ? <LoadError text={error} onRetry={reload} /> : <Loading />;
  const { offer, payments, usage } = data;
  const state = describePlan(data, now);
  const pending = payments.find((p) => p.status === "PENDING");
  const activePaidTier = paidTiers.find((t) => t.id === (selectedTierId ?? data.usage.nextTier?.id)) ?? paidTiers[0];
  const chosenPrice = activePaidTier ? (cycle === "ANNUAL" ? activePaidTier.annual : activePaidTier.monthly) : offer.monthly;
  const amount = chosenPrice.amount;

  const cancel = async (id: number) => {
    if (!(await appConfirm("¿Cancelar este pago? Hazlo solo si te equivocaste de comprobante.", "Cancelar pago"))) return;
    try {
      await apiRequest(`/restaurant-plan/payments/${id}/cancel`, { method: "POST" });
      setRound((n) => n + 1);
      await reload();
    } catch (err) {
      alert(errorText(err));
    }
  };

  const toggleBranchMode = async (independent: boolean) => {
    const text = independent
      ? "Esta sucursal pasará a tener su propio plan, cupo mensual y pago por separado (deja de sumarse al pago y cupo de la central)."
      : `Esta sucursal volverá a compartir el plan y el cupo mensual de ${data.centralName ?? "la central"}.`;
    if (!(await appConfirm(text, independent ? "Usar plan independiente" : "Compartir plan de la central"))) return;
    setSwitchingMode(true);
    setModeError("");
    try {
      await apiRequest(`/restaurant-plan/branches/${data.restaurantId}/mode`, {
        method: "PUT",
        body: JSON.stringify({ independentPlan: independent }),
      });
      await reload();
    } catch (err) {
      setModeError(errorText(err));
    } finally {
      setSwitchingMode(false);
    }
  };

  return (
    <>
      <Block title="Tu plan actual">
        <div role="status" data-testid="plan-state" className="plan-state">
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            <span className={`adm-tag is-${state.tone}`}>{state.tone === "bad" ? "Falta pagar" : state.tone === "wait" ? "Por terminar" : "Al día"}</span>
            <span className="adm-tag">{data.tier.name}</span>
            {data.launchPromoApplied && usage.unlimitedReason === "LAUNCH_PROMO" && (
              <span className="adm-tag is-good">Beneficio lanzamiento: 1 año gratis</span>
            )}
          </div>
          <strong>
            {usage.unlimitedReason === "LAUNCH_PROMO" && data.endsAt
              ? `1 año gratis ilimitado hasta el ${planDay(data.endsAt)}`
              : state.title}
          </strong>
          <p className="set-note">{state.text}</p>
          {!data.isBranch && data.branches > 0 && (
            <p className="set-note">Plan compartido con: {placesText(data.branches).toLowerCase()}.</p>
          )}
        </div>

        <div style={{ display: "grid", gap: 14, marginTop: 18 }}>
          <UsageBar label="Pedidos completados este mes" metric={usage.orders} />
          <UsageBar label="Facturas electrónicas este mes" metric={usage.invoices} />
          <p className="set-note" style={{ margin: 0 }}>
            Solo cuentan pedidos aprobados y culminados. Las facturas se emiten al cerrar la venta del comensal.
          </p>
        </div>
      </Block>

      {data.isBranch && (
        <Block
          title="Plan de esta sucursal"
          text="Puedes compartir el plan y el cupo de tu central o manejar un plan independiente solo para esta sucursal."
        >
          <div className="set-picks" role="group" aria-label="Modo de plan de la sucursal">
            <button type="button" className="set-pick" disabled={switchingMode} aria-pressed={!data.independentPlan} onClick={() => data.independentPlan && toggleBranchMode(false)}>
              Compartido con {data.centralName ?? "la central"}
            </button>
            <button type="button" className="set-pick" disabled={switchingMode} aria-pressed={data.independentPlan} onClick={() => !data.independentPlan && toggleBranchMode(true)}>
              Plan independiente
            </button>
          </div>
          {modeError && <p className="adm-note is-bad" role="alert">{modeError}</p>}
        </Block>
      )}

      {paidTiers.length > 0 && (!data.isBranch || data.independentPlan) && (
        <Block title="Subir o renovar tu plan" text="Elige el nivel según tus pedidos y facturas al mes. El cambio se aplica apenas se aprueba el pago.">
          {offer.promo && <p className="adm-note is-good">Promoción: {offer.promo.percent} % menos hasta el {planDay(offer.promo.endsAt)}.</p>}

          <div className="set-picks" role="group" aria-label="Frecuencia de pago" style={{ marginBottom: 14 }}>
            {CYCLES.map((c) => (
              <button key={c.key} type="button" className="set-pick" aria-pressed={cycle === c.key} onClick={() => setCycle(c.key)}>
                {c.label}
              </button>
            ))}
          </div>

          <div className="pk-plans plan-options" role="group" aria-label="Niveles de plan">
            {paidTiers.map((t) => {
              const p = cycle === "ANNUAL" ? t.annual : t.monthly;
              const isCurrent = data.tier.id === t.id && !usage.unlimitedReason;
              const isRecommended = data.usage.nextTier?.id === t.id;
              return (
                <button key={t.id} type="button" aria-pressed={activePaidTier?.id === t.id} onClick={() => setSelectedTierId(t.id)}>
                  <b>
                    {t.name}
                    {isRecommended ? " · Recomendado" : isCurrent ? " · Actual" : ""}
                  </b>
                  <strong>
                    {planMoney(p.amount)} {p.amount < p.regular && <s>{planMoney(p.regular)}</s>}
                  </strong>
                  <small>
                    {t.maxOrdersPerMonth === null ? "Pedidos ilimitados" : `Hasta ${t.maxOrdersPerMonth} pedidos/mes`}
                    {" · "}
                    {t.maxInvoicesPerMonth === null ? "Facturas ilimitadas" : `${t.maxInvoicesPerMonth} facturas/mes`}
                  </small>
                </button>
              );
            })}
          </div>

          {activePaidTier && (
            pending ? (
              <div className="adm-note" style={{ marginTop: 14 }}>
                <span>{pending.paymentMethod === "CARD" ? "Estamos revisando tu pago con tarjeta. No pagues otra vez." : "Estamos revisando tu comprobante. No tienes que hacer nada más."}</span>
                {pending.paymentMethod === "TRANSFER" && <button type="button" className="adm-btn" onClick={() => cancel(pending.id)}>Cancelar pago</button>}
              </div>
            ) : (
              <div className="pk-buy">
                <PlusCheckout
                  key={`${activePaidTier.id}:${cycle}:${amount}:${round}`}
                  plan={{ id: activePaidTier.id, name: `${activePaidTier.name} (${cycle === "ANNUAL" ? "anual" : "mensual"})`, type: "RESTAURANT_PLAN", amount }}
                  shop={{
                    card: ["/restaurant-plan/pay", { plan: cycle, planTierId: activePaidTier.id, amount }],
                    transfer: ["/restaurant-plan/transfer", { plan: cycle, planTierId: activePaidTier.id, amount }],
                    paid: ["Tu plan está activo", "Tu pago fue aprobado y tu nuevo cupo ya está disponible."],
                    sent: "Lo revisamos y tu plan se actualiza solo apenas se apruebe.",
                  }}
                  onChanged={reload}
                />
              </div>
            )
          )}
        </Block>
      )}

      <Block title="Tus pagos">
        {payments.length === 0 ? (
          <p className="adm-empty">Todavía no hay pagos.</p>
        ) : (
          <ul className="adm-list">
            {payments.map((payment) => {
              const [tag, tone] = PAYMENT_TAG[payment.status] ?? PAYMENT_TAG.REJECTED;
              return (
                <li key={payment.id} className="adm-row">
                  <div className="adm-row-main">
                    <div className="adm-row-name">{payment.planName} <span className={`adm-tag ${tone}`}>{tag}</span></div>
                    <div className="adm-meta">
                      <span>{showDate(payment.createdAt)}</span>
                      <span>{METHOD[payment.paymentMethod]}</span>
                      {!!payment.branches && <span>{placesText(payment.branches)}</span>}
                      {payment.coversFrom && payment.coversUntil && <span>Cubre del {showDate(payment.coversFrom)} al {showDate(payment.coversUntil)}</span>}
                    </div>
                  </div>
                  <div className="adm-money">{planMoney(payment.amount)}</div>
                </li>
              );
            })}
          </ul>
        )}
      </Block>
    </>
  );
};
