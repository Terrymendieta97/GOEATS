// The administrator sets the price, the promotion and the free stage, and sees how each restaurant is doing
import React, { useCallback, useState } from "react";
import { useLive } from "../../hooks/useLive";
import { apiRequest } from "../../utils/api";
import { inputDay, placesText, planDay, planMoney, type PlanState } from "../../utils/restaurantPlan";
import { errorText, useLoad } from "../../utils/useLoad";
import { appConfirm } from "../AppDialogs";
import { Block, Field, LoadError, Loading, ModalFoot } from "../settings/parts";
import { AdminModal } from "./AdminModal";
import "../../styles/settings.css";

interface Settings {
  monthlyPrice: number;
  annualPrice: number;
  branchMonthlyPrice: number;
  branchAnnualPrice: number;
  promoPercent: number;
  promoEndsAt: string | null;
  freeMode: "OPEN" | "DATE" | "MONTHS";
  freeUntil: string | null;
  freeMonths: number;
  graceDays: number;
}
interface PlanTier {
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
}

interface LaunchPromo {
  enabled: boolean;
  joinUntil: string | null;
  freeMonths: number;
  lowQuotaWarningAt: number;
  open: boolean;
}

interface UsageMetric {
  used: number;
  limit: number | null;
  remaining: number | null;
  reached: boolean;
  warn: boolean;
}

type Row = PlanState & {
  id: number;
  name: string;
  isBranch?: boolean;
  independentPlan?: boolean;
  launchPromoApplied?: boolean;
  tier?: { id: number; code: string; name: string };
  usage?: { unlimited: boolean; unlimitedReason: string | null; orders: UsageMetric; invoices: UsageMetric };
  owner: { name: string; phone: string | null } | null;
  branches: number;
  pendingPayment: boolean;
};

interface Data {
  settings: Settings;
  launchPromo: LaunchPromo;
  tiers: PlanTier[];
  income30Days: number;
  restaurants: Row[];
}
type Form = Record<keyof Settings, string>;

const FREE_MODES: [Settings["freeMode"], string, string][] = [
  ["OPEN", "Sin fecha de fin", "Todos gratis hasta que tú lo cambies. Nadie paga."],
  ["DATE", "Hasta una fecha", "La misma fecha para todos los locales."],
  ["MONTHS", "Meses por local", "Cada local nuevo cuenta desde su aprobación. Los actuales, desde hoy."],
];
const TAG: Record<Row["status"], [string, string]> = { FREE: ["Gratis", ""], PAID: ["Al día", "is-good"], OVERDUE: ["Vencido", "is-wait"], PAUSED: ["Suspendido", "is-bad"] };
const FILTERS: [Row["status"] | "ALL", string][] = [["ALL", "Todos"], ["OVERDUE", "Vencidos"], ["PAUSED", "Suspendidos"], ["PAID", "Al día"], ["FREE", "Gratis"]];

const toForm = (s: Settings): Form => ({
  monthlyPrice: String(s.monthlyPrice), annualPrice: String(s.annualPrice), branchMonthlyPrice: String(s.branchMonthlyPrice), branchAnnualPrice: String(s.branchAnnualPrice), promoPercent: String(s.promoPercent), promoEndsAt: inputDay(s.promoEndsAt),
  freeMode: s.freeMode, freeUntil: inputDay(s.freeUntil), freeMonths: String(s.freeMonths), graceDays: String(s.graceDays),
});

type Message = { ok: boolean; text: string } | null;
const SettingsForm: React.FC<{ settings: Settings; onSaved: () => Promise<void>; message: Message; setMessage: (message: Message) => void }> = ({ settings, onSaved, message, setMessage }) => {
  const [form, setForm] = useState(() => toForm(settings));
  const [saving, setSaving] = useState(false);
  const before = toForm(settings);
  const dirty = (Object.keys(form) as (keyof Form)[]).some((key) => form[key] !== before[key]);
  const set = (change: Partial<Form>) => {
    setForm((current) => ({ ...current, ...change }));
    setMessage(null);
  };
  const saved = Number(form.monthlyPrice) * 12 - Number(form.annualPrice);
  const number = (key: keyof Form, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input type="number" required className="input-field" value={form[key]} onChange={(e) => set({ [key]: e.target.value })} {...props} />
  );

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const freeChanged = form.freeMode !== before.freeMode || form.freeUntil !== before.freeUntil || form.freeMonths !== before.freeMonths;
    if (freeChanged && form.freeMode !== "OPEN" && !(await appConfirm("Esto pone fecha de fin a los locales que hoy son gratis. Al terminar deben pagar o se suspenden. Cada dueño lo ve en su cuenta y tiene por lo menos 7 días.", "Guardar"))) return;
    setSaving(true);
    setMessage(null);
    try {
      const body = {
        monthlyPrice: Number(form.monthlyPrice), annualPrice: Number(form.annualPrice), branchMonthlyPrice: Number(form.branchMonthlyPrice), branchAnnualPrice: Number(form.branchAnnualPrice), promoPercent: Number(form.promoPercent), promoEndsAt: form.promoEndsAt || null,
        freeMode: form.freeMode, freeUntil: form.freeUntil || null, freeMonths: Number(form.freeMonths), graceDays: Number(form.graceDays),
      };
      await apiRequest("/restaurant-plan/settings", { method: "PUT", body: JSON.stringify(body) });
      await onSaved();
      setMessage({ ok: true, text: "Guardado. La web y los dueños ya lo ven." });
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} data-testid="plan-settings">
      <Block title="Etapa gratis" text="Para tu campaña de lanzamiento.">
        <div className="set-picks" role="group" aria-label="Cómo termina la etapa gratis">
          {FREE_MODES.map(([mode, label]) => (
            <button key={mode} type="button" className="set-pick" aria-pressed={form.freeMode === mode} onClick={() => set({ freeMode: mode })}>{label}</button>
          ))}
        </div>
        <p className="set-note">{FREE_MODES.find(([mode]) => mode === form.freeMode)?.[2]}</p>
        {form.freeMode === "DATE" && (
          <Field label="Gratis hasta el"><input type="date" required className="input-field" value={form.freeUntil} onChange={(e) => set({ freeUntil: e.target.value })} /></Field>
        )}
        {form.freeMode === "MONTHS" && <Field label="Meses gratis">{number("freeMonths", { min: 1, max: 24, step: 1 })}</Field>}
      </Block>
      <Block title="Precio" text="Lo que paga cada local después de la etapa gratis.">
        <div className="adm-form is-two">
          <Field label="Al mes, en dólares">{number("monthlyPrice", { min: 1, step: 0.01 })}</Field>
          <Field label="Al año, en dólares" hint={saved > 0 ? `El local ahorra ${planMoney(saved)} al año.` : undefined}>{number("annualPrice", { min: 1, step: 0.01 })}</Field>
        </div>
      </Block>
      <Block title="Precio por sucursal" text="Lo que suma cada sucursal aprobada y abierta al pago de su central. Con 0 no se cobra.">
        <div className="adm-form is-two">
          <Field label="Al mes, en dólares">{number("branchMonthlyPrice", { min: 0, step: 0.01 })}</Field>
          <Field label="Al año, en dólares">{number("branchAnnualPrice", { min: 0, step: 0.01 })}</Field>
        </div>
      </Block>
      <Block title="Promoción" text="Un descuento en los dos planes y en las sucursales, por un tiempo. Con 0 no hay promoción.">
        <div className="adm-form is-two">
          <Field label="Descuento, en %">{number("promoPercent", { min: 0, max: 90, step: 1 })}</Field>
          {Number(form.promoPercent) > 0 && <Field label="Hasta el"><input type="date" required className="input-field" value={form.promoEndsAt} onChange={(e) => set({ promoEndsAt: e.target.value })} /></Field>}
        </div>
      </Block>
      <Block title="Si no paga" text="El local se suspende solo, de madrugada. Con un pedido en curso espera hasta un día, y con un comprobante sin revisar no se suspende.">
        <Field label="Días de espera antes de suspender">{number("graceDays", { min: 0, max: 30, step: 1 })}</Field>
      </Block>
      {message && <p className={`adm-note ${message.ok ? "is-good" : "is-bad"}`} role="status">{message.text}</p>}
      <div className="set-actions">
        <button type="submit" className="adm-btn is-main" disabled={saving || !dirty}>{saving ? "Guardando..." : "Guardar cambios"}</button>
        {dirty && <button type="button" className="adm-btn" disabled={saving} onClick={() => set(before)}>Descartar</button>}
      </div>
    </form>
  );
};

const LaunchPromoForm: React.FC<{ promo: LaunchPromo; onSaved: () => Promise<void> }> = ({ promo, onSaved }) => {
  const [enabled, setEnabled] = useState(promo.enabled);
  const [joinUntil, setJoinUntil] = useState(inputDay(promo.joinUntil));
  const [freeMonths, setFreeMonths] = useState(String(promo.freeMonths || 12));
  const [lowQuotaWarningAt, setLowQuotaWarningAt] = useState(String(promo.lowQuotaWarningAt ?? 10));
  const [applyToExisting, setApplyToExisting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<Message>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await apiRequest("/restaurant-plan/launch-promo", {
        method: "PUT",
        body: JSON.stringify({
          enabled,
          joinUntil: enabled ? joinUntil || null : null,
          freeMonths: Number(freeMonths),
          lowQuotaWarningAt: Number(lowQuotaWarningAt),
          applyToExisting,
        }),
      });
      await onSaved();
      setApplyToExisting(false);
      setMsg({
        ok: true,
        text: enabled
          ? `Campaña guardada.${res.appliedCount ? ` Se aplicó a ${res.appliedCount} locales actuales.` : ""}`
          : "Campaña de lanzamiento desactivada. Los nuevos locales entrarán directo a los planes.",
      });
    } catch (err) {
      setMsg({ ok: false, text: errorText(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} data-testid="launch-promo-form">
      <Block
        title="Campaña de lanzamiento: 1 año gratis"
        text="Todos los restaurantes que se unan hasta la fecha límite reciben 1 año gratis sin límites. Quienes ingresen después entran directamente con los planes."
      >
        <div className="set-picks" role="group" aria-label="Estado de la campaña de lanzamiento">
          <button type="button" className="set-pick" aria-pressed={enabled} onClick={() => setEnabled(true)}>Activa</button>
          <button type="button" className="set-pick" aria-pressed={!enabled} onClick={() => setEnabled(false)}>Apagada</button>
        </div>
        <div className="adm-form is-two" style={{ marginTop: 12 }}>
          {enabled && (
            <>
              <Field label="Quienes se unan hasta el">
                <input type="date" required className="input-field" value={joinUntil} onChange={(e) => setJoinUntil(e.target.value)} />
              </Field>
              <Field label="Meses gratis al unirse" hint="12 meses = 1 año gratis.">
                <input type="number" required min={1} max={24} step={1} className="input-field" value={freeMonths} onChange={(e) => setFreeMonths(e.target.value)} />
              </Field>
            </>
          )}
          <Field label="Avisar en pantalla cuando falten" hint="Ej. 10 = avisa desde que quedan 10 pedidos o facturas.">
            <input type="number" required min={1} max={50} step={1} className="input-field" value={lowQuotaWarningAt} onChange={(e) => setLowQuotaWarningAt(e.target.value)} />
          </Field>
        </div>
        {enabled && (
          <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 12, fontWeight: 600, cursor: "pointer" }}>
            <input type="checkbox" checked={applyToExisting} onChange={(e) => setApplyToExisting(e.target.checked)} />
            <span>Aplicar también 1 año gratis a los locales actuales que siguen en etapa gratuita</span>
          </label>
        )}
        {msg && <p className={`adm-note ${msg.ok ? "is-good" : "is-bad"}`} role="status">{msg.text}</p>}
        <div className="set-actions">
          <button type="submit" className="adm-btn is-main" disabled={saving}>{saving ? "Guardando..." : "Guardar campaña"}</button>
        </div>
      </Block>
    </form>
  );
};

const TiersForm: React.FC<{ tiers: PlanTier[]; onSaved: () => Promise<void> }> = ({ tiers, onSaved }) => {
  const [draft, setDraft] = useState<PlanTier[]>(() => tiers.map((t) => ({ ...t })));
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<Message>(null);

  const patch = (code: string, change: Partial<PlanTier>) => {
    setDraft((list) => list.map((t) => (t.code === code ? { ...t, ...change } : t)));
    setMsg(null);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await apiRequest("/restaurant-plan/tiers", { method: "PUT", body: JSON.stringify({ tiers: draft }) });
      await onSaved();
      setMsg({ ok: true, text: "Planes guardados. Ya están visibles para todos los restaurantes." });
    } catch (err) {
      setMsg({ ok: false, text: errorText(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} data-testid="plan-tiers-form">
      <Block
        title="Planes por pedidos y facturas mensuales"
        text="Plan Gratis más 3 planes pagos. El último plan siempre es ilimitado en pedidos completados y facturas electrónicas."
      >
        <div style={{ display: "grid", gap: 16 }}>
          {draft.map((tier) => {
            const isFree = tier.code === "FREE";
            const isUnlimited = tier.code === "UNLIMITED";
            return (
              <div key={tier.code} style={{ border: "1px solid var(--po-line)", borderRadius: 14, padding: 16, background: "#ffffff" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 10 }}>
                  <strong>{tier.name}</strong>
                  <span className={`adm-tag ${isUnlimited ? "is-good" : isFree ? "" : "is-wait"}`}>
                    {isFree ? "Plan gratuito" : isUnlimited ? "Ilimitado" : `Nivel ${tier.sortOrder}`}
                  </span>
                </div>
                <div className="adm-form is-two">
                  <Field label="Nombre del plan">
                    <input className="input-field" required maxLength={80} value={tier.name} onChange={(e) => patch(tier.code, { name: e.target.value })} />
                  </Field>
                  <Field label="Descripción corta">
                    <input className="input-field" maxLength={300} value={tier.description ?? ""} onChange={(e) => patch(tier.code, { description: e.target.value })} />
                  </Field>
                  <Field label="Pedidos completados / mes">
                    {isUnlimited ? (
                      <input className="input-field" disabled value="Ilimitados" />
                    ) : (
                      <input
                        type="number"
                        required
                        min={1}
                        step={1}
                        className="input-field"
                        value={tier.maxOrdersPerMonth ?? 100}
                        onChange={(e) => patch(tier.code, { maxOrdersPerMonth: Number(e.target.value) })}
                      />
                    )}
                  </Field>
                  <Field label="Facturas electrónicas / mes">
                    {isUnlimited ? (
                      <input className="input-field" disabled value="Ilimitadas" />
                    ) : (
                      <input
                        type="number"
                        required
                        min={1}
                        step={1}
                        className="input-field"
                        value={tier.maxInvoicesPerMonth ?? 100}
                        onChange={(e) => patch(tier.code, { maxInvoicesPerMonth: Number(e.target.value) })}
                      />
                    )}
                  </Field>
                  {!isFree && (
                    <>
                      <Field label="Precio mensual ($)">
                        <input type="number" required min={0} step={0.01} className="input-field" value={tier.monthlyPrice} onChange={(e) => patch(tier.code, { monthlyPrice: Number(e.target.value) })} />
                      </Field>
                      <Field label="Precio anual ($)">
                        <input type="number" required min={0} step={0.01} className="input-field" value={tier.annualPrice} onChange={(e) => patch(tier.code, { annualPrice: Number(e.target.value) })} />
                      </Field>
                      <Field label="Sucursal compartida / mes ($)">
                        <input type="number" required min={0} step={0.01} className="input-field" value={tier.branchMonthlyPrice} onChange={(e) => patch(tier.code, { branchMonthlyPrice: Number(e.target.value) })} />
                      </Field>
                      <Field label="Sucursal compartida / año ($)">
                        <input type="number" required min={0} step={0.01} className="input-field" value={tier.branchAnnualPrice} onChange={(e) => patch(tier.code, { branchAnnualPrice: Number(e.target.value) })} />
                      </Field>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {msg && <p className={`adm-note ${msg.ok ? "is-good" : "is-bad"}`} role="status" style={{ marginTop: 12 }}>{msg.text}</p>}
        <div className="set-actions" style={{ marginTop: 12 }}>
          <button type="submit" className="adm-btn is-main" disabled={saving}>{saving ? "Guardando..." : "Guardar planes"}</button>
        </div>
      </Block>
    </form>
  );
};

export const RestaurantPlansPanel: React.FC<{ onOpenRestaurantPayment?: (restaurantId: number) => void }> = ({ onOpenRestaurantPayment }) => {
  const load = useCallback((): Promise<Data> => apiRequest("/restaurant-plan"), []);
  const { data, error, reload } = useLoad(load, ["restaurants-list", "accounts", "plans"]);
  useLive({ events: ["saas-order-changed"] }, reload);
  const [filter, setFilter] = useState<Row["status"] | "ALL">("ALL");
  const [message, setMessage] = useState<Message>(null); // Here, because the form starts again with what was saved
  const [gift, setGift] = useState<Row | null>(null);
  const [days, setDays] = useState("30");
  const [saving, setSaving] = useState(false);
  const [giftError, setGiftError] = useState("");

  if (!data) return error ? <LoadError text={error} onRetry={reload} /> : <Loading />;
  const count = (status: Row["status"] | "ALL") => data.restaurants.filter((r) => status === "ALL" || r.status === status).length;
  const rows = data.restaurants.filter((r) => filter === "ALL" || r.status === filter);

  const giveDays = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gift) return;
    setSaving(true);
    setGiftError("");
    try {
      await apiRequest(`/restaurant-plan/restaurants/${gift.id}/gift`, { method: "POST", body: JSON.stringify({ days: Number(days) }) });
      setGift(null);
      await reload();
    } catch (err) {
      setGiftError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <section className="adm-block">
        <dl className="adm-now is-three plan-now">
          <div><dt>Cobrado en 30 días</dt><dd>{planMoney(data.income30Days)}</dd></div>
          <div><dt>Vencidos</dt><dd>{count("OVERDUE")}</dd></div>
          <div><dt>Suspendidos</dt><dd>{count("PAUSED")}</dd></div>
        </dl>
      </section>

      <section className="adm-block">
        <div className="adm-block-head"><h2>Locales</h2></div>
        <div className="adm-chips" style={{ marginBottom: 16 }}>
          {FILTERS.map(([key, label]) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>{label} <b>{count(key)}</b></button>)}
        </div>
        {rows.length === 0 ? (
          <p className="adm-empty">No hay locales aquí.</p>
        ) : (
          <ul className="adm-list plan-rows">
            {rows.map((row) => (
              <li key={row.id} className="adm-row" data-testid={`plan-${row.id}`}>
                <div className="adm-row-main">
                  <div className="adm-row-name">
                    {row.name}
                    <span className={`adm-tag ${TAG[row.status][1]}`}>{TAG[row.status][0]}</span>
                    {row.tier && <span className="adm-tag">{row.tier.name}</span>}
                    {row.launchPromoApplied && <span className="adm-tag is-good">1 año gratis</span>}
                    {row.independentPlan && <span className="adm-tag">Sucursal independiente</span>}
                    {row.pendingPayment && <span className="adm-tag is-wait">Pago por revisar</span>}
                  </div>
                  <div className="adm-meta">
                    {row.owner && <span>{row.owner.name}</span>}
                    {row.branches > 0 && <span>{placesText(row.branches)}</span>}
                    {row.usage && (
                      <span>
                        Pedidos mes: <strong>{row.usage.orders.used}{row.usage.orders.limit !== null ? ` / ${row.usage.orders.limit}` : " (ilimitado)"}</strong>
                        {" · "}
                        Facturas mes: <strong>{row.usage.invoices.used}{row.usage.invoices.limit !== null ? ` / ${row.usage.invoices.limit}` : " (ilimitado)"}</strong>
                      </span>
                    )}
                    {row.owner?.phone && <a href={`tel:${row.owner.phone}`}>{row.owner.phone}</a>}
                    <span>{!row.endsAt ? "Sin fecha de fin" : row.status === "OVERDUE" || row.status === "PAUSED" ? `Venció el ${planDay(row.endsAt)}` : `Hasta el ${planDay(row.endsAt)}`}</span>
                    {row.status === "OVERDUE" && row.pauseAt && <span>Se suspende el {planDay(row.pauseAt)}</span>}
                  </div>
                </div>
                <div className="adm-row-end">
                  {row.pendingPayment && onOpenRestaurantPayment && (
                    <button type="button" className="adm-btn is-dark" onClick={() => onOpenRestaurantPayment(row.id)}>
                      Revisar pago
                    </button>
                  )}
                  {row.endsAt && (
                    <button type="button" className="adm-btn" onClick={() => { setGift(row); setDays("30"); setGiftError(""); }}>
                      Regalar días
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <LaunchPromoForm key={JSON.stringify(data.launchPromo)} promo={data.launchPromo} onSaved={reload} />
      <TiersForm key={JSON.stringify(data.tiers)} tiers={data.tiers} onSaved={reload} />
      <SettingsForm key={JSON.stringify(data.settings)} settings={data.settings} onSaved={reload} message={message} setMessage={setMessage} />

      {gift && (
        <AdminModal title="Regalar días" subtitle={gift.name} width={420} onClose={() => setGift(null)}>
          <form onSubmit={giveDays} className="adm-form">
            <Field label="Días" hint={gift.status === "PAUSED" ? "El local se abre ahora mismo y los días cuentan desde hoy." : "Se suman al tiempo que ya tiene."}>
              <input type="number" required min={1} max={365} step={1} className="input-field" value={days} onChange={(e) => setDays(e.target.value)} />
            </Field>
            {giftError && <p className="adm-note is-bad" role="alert">{giftError}</p>}
            <ModalFoot saving={saving} label="Regalar" onCancel={() => setGift(null)} />
          </form>
        </AdminModal>
      )}
    </>
  );
};
