import React, { useCallback, useEffect, useState } from "react";
import { Check, Copy, Plus, Share2, Tag, Trash2, TrendingUp } from "lucide-react";
import { apiRequest } from "../../utils/api";
import { copyText } from "../../utils/copyText";
import { appConfirm } from "../AppDialogs";

interface CouponItem {
  id: number;
  code: string;
  title: string;
  description: string | null;
  discountType: "PERCENT" | "FIXED";
  discountValue: number;
  maxDiscount: number | null;
  minOrderAmount: number;
  isPublic: boolean;
  firstOrderOnly: boolean;
  applyAllBranches: boolean;
  startsAt: string | null;
  endsAt: string | null;
  validDays: string | null;
  validFromHour: number | null;
  validToHour: number | null;
  maxUses: number | null;
  maxUsesPerUser: number;
  usedCount: number;
  isActive: boolean;
  badge: string;
  stats?: { uses: number; totalSales: number; totalDiscount: number };
}

interface CampaignItem {
  id: number;
  code: string;
  title: string;
  description: string | null;
  discountType: "PERCENT" | "FIXED";
  discountValue: number;
  maxDiscount: number | null;
  minOrderAmount: number;
  city: string | null;
  firstOrderOnly: boolean;
  badge: string;
  participating: boolean;
  participantsCount: number;
  myStats: { uses: number; totalSales: number; totalDiscount: number };
}

interface CampaignSummary {
  joinedActiveCount: number;
  totalAvailableCount: number;
  ownPublicCoupons: number;
  visibilityBoost: number;
}

const TEMPLATES = [
  {
    key: "welcome",
    label: "Primera compra",
    hint: "Atrae clientes nuevos con 15% en su primer pedido",
    defaults: {
      code: "NUEVO15",
      title: "15% en tu primer pedido",
      discountType: "PERCENT" as const,
      discountValue: "15",
      maxDiscount: "4",
      minOrderAmount: "10",
      isPublic: true,
      firstOrderOnly: true,
      validDays: "",
      validFromHour: "",
      validToHour: "",
      maxUses: "100",
      maxUsesPerUser: "1",
    },
  },
  {
    key: "happy_hour",
    label: "Horas flojas",
    hint: "Llena cocina de Lun a Jue de 14:00 a 17:00",
    defaults: {
      code: "TARDE20",
      title: "20% en horas de la tarde",
      discountType: "PERCENT" as const,
      discountValue: "20",
      maxDiscount: "5",
      minOrderAmount: "8",
      isPublic: true,
      firstOrderOnly: false,
      validDays: "1,2,3,4",
      validFromHour: "14",
      validToHour: "17",
      maxUses: "200",
      maxUsesPerUser: "3",
    },
  },
  {
    key: "big_ticket",
    label: "Ticket alto",
    hint: "Sube tu venta promedio: -$3 en compras desde $20",
    defaults: {
      code: "AHORRA3",
      title: "$3 de descuento desde $20",
      discountType: "FIXED" as const,
      discountValue: "3",
      maxDiscount: "",
      minOrderAmount: "20",
      isPublic: true,
      firstOrderOnly: false,
      validDays: "",
      validFromHour: "",
      validToHour: "",
      maxUses: "150",
      maxUsesPerUser: "2",
    },
  },
  {
    key: "social",
    label: "Redes / Influencer",
    hint: "Cupón secreto para WhatsApp o Instagram",
    defaults: {
      code: "REDES10",
      title: "10% exclusivo redes sociales",
      discountType: "PERCENT" as const,
      discountValue: "10",
      maxDiscount: "4",
      minOrderAmount: "10",
      isPublic: false,
      firstOrderOnly: false,
      validDays: "",
      validFromHour: "",
      validToHour: "",
      maxUses: "100",
      maxUsesPerUser: "2",
    },
  },
];

// Each code exists once in all of GoEats, so the ones of the templates carry the name of the place: ARTESANALTARDE20
const codePrefix = (slug?: string) => {
  const words = (slug || "").toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean);
  return (words.find((word) => word.length > 3) || words.join("")).slice(0, 10);
};

// The server counts the days from Sunday (0)
const WEEK_DAYS: [string, string][] = [["1", "Lun"], ["2", "Mar"], ["3", "Mié"], ["4", "Jue"], ["5", "Vie"], ["6", "Sáb"], ["0", "Dom"]];
const dayList = (days: string | null) => (days ? days.split(",").filter(Boolean) : []);

// When it works, in one line: a coupon that only works some days must say so in the list
const couponLimits = (c: { validDays: string | null; validFromHour: number | null; validToHour: number | null; endsAt: string | null; firstOrderOnly: boolean }) => {
  const days = dayList(c.validDays);
  const names = WEEK_DAYS.filter(([value]) => days.includes(value)).map(([, name]) => name);
  return [
    names.length > 0 && names.length < 7 && names.join(", "),
    c.validFromHour != null && c.validToHour != null && `de ${c.validFromHour}:00 a ${c.validToHour}:00`,
    c.firstOrderOnly && "solo primera compra",
    c.endsAt && `hasta el ${new Date(c.endsAt).toLocaleDateString("es-EC", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Guayaquil" })}`,
  ].filter(Boolean).join(" · ");
};

export const CouponsTab: React.FC<{ slug?: string; restaurantName?: string; onDone: (text: string) => void }> = ({
  slug,
  restaurantName,
  onDone,
}) => {
  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [summary, setSummary] = useState<CampaignSummary>({
    joinedActiveCount: 0,
    totalAvailableCount: 0,
    ownPublicCoupons: 0,
    visibilityBoost: 0,
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Form state
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [discountValue, setDiscountValue] = useState("15");
  const [maxDiscount, setMaxDiscount] = useState("4");
  const [minOrderAmount, setMinOrderAmount] = useState("10");
  const [isPublic, setIsPublic] = useState(true);
  const [firstOrderOnly, setFirstOrderOnly] = useState(false);
  const [applyAllBranches, setApplyAllBranches] = useState(false);
  const [endsAt, setEndsAt] = useState("");
  const [validDays, setValidDays] = useState("");
  const [validFromHour, setValidFromHour] = useState("");
  const [validToHour, setValidToHour] = useState("");
  const [maxUses, setMaxUses] = useState("100");
  const [maxUsesPerUser, setMaxUsesPerUser] = useState("1");
  const [templateKey, setTemplateKey] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [mineRes, campRes] = await Promise.all([
        apiRequest("/coupons/mine"),
        apiRequest("/coupons/campaigns"),
      ]);
      if (mineRes.success) setCoupons(mineRes.coupons || []);
      if (campRes.success) {
        setCampaigns(campRes.campaigns || []);
        if (campRes.summary) setSummary(campRes.summary);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const applyTemplate = (tpl: (typeof TEMPLATES)[number]) => {
    setTemplateKey(tpl.key);
    setCode(codePrefix(slug) + tpl.defaults.code);
    setTitle(tpl.defaults.title);
    setDiscountType(tpl.defaults.discountType);
    setDiscountValue(tpl.defaults.discountValue);
    setMaxDiscount(tpl.defaults.maxDiscount);
    setMinOrderAmount(tpl.defaults.minOrderAmount);
    setIsPublic(tpl.defaults.isPublic);
    setFirstOrderOnly(tpl.defaults.firstOrderOnly);
    setValidDays(tpl.defaults.validDays);
    setValidFromHour(tpl.defaults.validFromHour);
    setValidToHour(tpl.defaults.validToHour);
    setMaxUses(tpl.defaults.maxUses);
    setMaxUsesPerUser(tpl.defaults.maxUsesPerUser);
    setShowForm(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiRequest("/coupons", {
        method: "POST",
        body: JSON.stringify({
          code,
          title,
          discountType,
          discountValue: Number(discountValue),
          maxDiscount: discountType === "PERCENT" && maxDiscount ? Number(maxDiscount) : null,
          minOrderAmount: minOrderAmount ? Number(minOrderAmount) : 0,
          isPublic,
          firstOrderOnly,
          applyAllBranches,
          endsAt: endsAt ? new Date(`${endsAt}T23:59:59-05:00`).toISOString() : null,
          validDays: validDays.trim() || null,
          validFromHour: validFromHour !== "" ? Number(validFromHour) : null,
          validToHour: validToHour !== "" ? Number(validToHour) : null,
          maxUses: maxUses ? Number(maxUses) : null,
          maxUsesPerUser: maxUsesPerUser ? Number(maxUsesPerUser) : 1,
          templateKey,
        }),
      });
      if (res.success) {
        setShowForm(false);
        setCode("");
        setTitle("");
        setTemplateKey(null);
        onDone("Cupón creado");
        await loadAll();
      }
    } catch (err: any) {
      alert(err.message || "No se pudo crear el cupón.");
    } finally {
      setSaving(false);
    }
  };

  const toggleCampaign = async (camp: CampaignItem) => {
    setBusyId(camp.id);
    try {
      const method = camp.participating ? "DELETE" : "POST";
      const res = await apiRequest(`/coupons/campaigns/${camp.id}/participate`, { method });
      if (res.success) {
        onDone(camp.participating ? "Saliste de la campaña" : "¡Participando! Tu local sube en Recomendados");
        await loadAll();
      }
    } catch (err: any) {
      alert(err.message || "No se pudo actualizar tu participación.");
    } finally {
      setBusyId(null);
    }
  };

  const toggleCouponActive = async (c: CouponItem) => {
    setBusyId(c.id);
    try {
      await apiRequest(`/coupons/${c.id}`, {
        method: "PUT",
        body: JSON.stringify({ isActive: !c.isActive }),
      });
      onDone(c.isActive ? "Cupón pausado" : "Cupón activado");
      await loadAll();
    } catch (err: any) {
      alert(err.message || "No se pudo actualizar el cupón.");
    } finally {
      setBusyId(null);
    }
  };

  const deleteCoupon = async (c: CouponItem) => {
    if (!(await appConfirm(`¿Eliminar el cupón ${c.code}?`))) return;
    setBusyId(c.id);
    try {
      await apiRequest(`/coupons/${c.id}`, { method: "DELETE" });
      onDone("Cupón eliminado");
      await loadAll();
    } catch (err: any) {
      alert(err.message || "No se pudo eliminar.");
    } finally {
      setBusyId(null);
    }
  };

  const magicLinkFor = (couponCode: string) => {
    const origin = window.location.origin;
    return slug ? `${origin}/r/${slug}?cupon=${encodeURIComponent(couponCode)}` : `${origin}/restaurants?cupon=${encodeURIComponent(couponCode)}`;
  };

  const handleCopyLink = async (c: CouponItem) => {
    await copyText(magicLinkFor(c.code));
    setCopiedCode(c.code);
    onDone("Enlace mágico copiado");
    window.setTimeout(() => setCopiedCode(null), 2200);
  };

  const handleWhatsAppShare = (c: CouponItem) => {
    const link = magicLinkFor(c.code);
    const msg = `¡Aprovecha ${c.badge} en ${restaurantName || "nuestro local"} con el cupón ${c.code}! (${c.title}). Pide directo aquí y el descuento se aplica solo: ${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  };

  if (loading) return <p className="adm-empty">Cargando cupones y campañas...</p>;

  return (
    <div style={{ display: "grid", gap: "20px" }}>
      {/* Bloque 1: Campañas de GoEats (Boost de visibilidad en Recomendados) */}
      <section className="adm-card" style={{ padding: "20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", flexWrap: "wrap", marginBottom: "14px" }}>
          <div>
            <h2 style={{ margin: "0 0 4px", fontSize: "18px", display: "flex", alignItems: "center", gap: "8px" }}>
              <TrendingUp size={18} color="#d92d20" /> Campañas de GoEats · Sube al Top
            </h2>
            <p style={{ margin: 0, fontSize: "14px", color: "#4b5563" }}>
              Participar es 100% opcional. Mientras más campañas activas aceptes, más arriba aparece tu local en <strong>Recomendados</strong>. Solo aplican a platos que no estén en promoción.
            </p>
          </div>
          <div style={{ background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "12px", padding: "10px 14px", textAlign: "right" }}>
            <div style={{ fontSize: "12px", color: "#6b7280", fontWeight: 600 }}>Tu impulso de visibilidad</div>
            <div style={{ fontSize: "20px", fontWeight: 800, color: summary.visibilityBoost > 0 ? "#15803d" : "#111827" }}>
              +{summary.visibilityBoost} pts
            </div>
            <div style={{ fontSize: "12px", color: "#4b5563" }}>
              {summary.joinedActiveCount} de {summary.totalAvailableCount} campañas activas
            </div>
          </div>
        </div>

        {campaigns.length === 0 ? (
          <p className="adm-empty" style={{ margin: 0 }}>
            No hay campañas activas de GoEats en tu ciudad en este momento. Mientras tanto, puedes crear tus propios cupones abajo.
          </p>
        ) : (
          <div style={{ display: "grid", gap: "12px", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))" }}>
            {campaigns.map((camp) => (
              <div
                key={camp.id}
                style={{
                  border: camp.participating ? "1.5px solid #16a34a" : "1px solid #e5e7eb",
                  background: camp.participating ? "#f0fdf4" : "#ffffff",
                  borderRadius: "14px",
                  padding: "14px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ fontWeight: 800, fontSize: "15px", letterSpacing: "0.03em" }}>{camp.code}</span>
                  <span style={{ background: "#111827", color: "#ffffff", borderRadius: "999px", padding: "3px 10px", fontSize: "12px", fontWeight: 700 }}>
                    {camp.badge}
                  </span>
                </div>
                <div style={{ fontWeight: 600, fontSize: "14px", color: "#111827" }}>{camp.title}</div>
                {camp.description && <p style={{ margin: 0, fontSize: "13px", color: "#4b5563" }}>{camp.description}</p>}
                <div style={{ fontSize: "12px", color: "#6b7280" }}>
                  {camp.minOrderAmount > 0 ? `Mínimo $${camp.minOrderAmount.toFixed(2)}` : "Sin monto mínimo"}
                  {camp.city ? ` · ${camp.city}` : " · Todo Ecuador"}
                  {camp.firstOrderOnly ? " · 1ra compra" : ""}
                </div>
                {camp.participating && (
                  <div style={{ fontSize: "12px", color: "#15803d", fontWeight: 600 }}>
                    Participando · {camp.myStats.uses} usos · ${camp.myStats.totalSales.toFixed(2)} en ventas
                  </div>
                )}
                <button
                  type="button"
                  disabled={busyId === camp.id}
                  onClick={() => toggleCampaign(camp)}
                  className={`adm-btn${camp.participating ? "" : " is-main"}`}
                  style={{ marginTop: "auto", width: "100%" }}
                >
                  {busyId === camp.id
                    ? "Guardando..."
                    : camp.participating
                      ? "Dejar campaña"
                      : "Aceptar y participar (+25 pts)"}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Bloque 2: Plantillas rápidas 1 clic + Botón crear cupón propio */}
      <section className="adm-card" style={{ padding: "20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "14px" }}>
          <div>
            <h2 style={{ margin: "0 0 4px", fontSize: "18px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Tag size={18} /> Tus cupones propios
            </h2>
            <p style={{ margin: 0, fontSize: "14px", color: "#4b5563" }}>
              Aplica solo a platos que no estén en promoción. Funcionan en pedidos online y en caja (POS).
            </p>
          </div>
          <button
            type="button"
            className="adm-btn is-main"
            onClick={() => {
              // The days and hours of a template do not stay in a coupon made by hand
              setTemplateKey(null);
              setValidDays("");
              setValidFromHour("");
              setValidToHour("");
              setShowForm((prev) => !prev);
            }}
          >
            {!showForm && <Plus size={16} />} {showForm ? "Cerrar formulario" : "Nuevo cupón"}
          </button>
        </div>

        {/* Plantillas en 1 clic */}
        <div style={{ display: "grid", gap: "10px", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", marginBottom: "16px" }}>
          {TEMPLATES.map((tpl) => (
            <button
              key={tpl.key}
              type="button"
              onClick={() => applyTemplate(tpl)}
              style={{
                textAlign: "left",
                background: "#f9fafb",
                border: "1px solid #e5e7eb",
                borderRadius: "12px",
                padding: "12px",
                cursor: "pointer",
              }}
            >
              <div style={{ fontWeight: 700, fontSize: "14px", color: "#111827", marginBottom: "3px" }}>{tpl.label}</div>
              <div style={{ fontSize: "12px", color: "#4b5563", lineHeight: 1.35 }}>{tpl.hint}</div>
            </button>
          ))}
        </div>

        {showForm && (
          <form
            onSubmit={handleCreate}
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: "14px",
              padding: "16px",
              background: "#ffffff",
              marginBottom: "18px",
              display: "grid",
              gap: "12px",
            }}
          >
            <div style={{ display: "grid", gap: "12px", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
              <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                Código del cupón
                <input
                  className="input-field"
                  required
                  placeholder="Ej. MAKU15"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))}
                />
              </label>
              <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                Título visible
                <input
                  className="input-field"
                  required
                  placeholder="Ej. 15% en platos sin promoción"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                Tipo de descuento
                <select className="input-field" value={discountType} onChange={(e) => setDiscountType(e.target.value as "PERCENT" | "FIXED")}>
                  <option value="PERCENT">Porcentaje (%)</option>
                  <option value="FIXED">Monto fijo ($)</option>
                </select>
              </label>
              <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                {discountType === "PERCENT" ? "Porcentaje (%)" : "Descuento ($)"}
                <input
                  className="input-field"
                  type="number"
                  step="0.01"
                  min="1"
                  max={discountType === "PERCENT" ? "80" : "500"}
                  required
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                />
              </label>
              {discountType === "PERCENT" && (
                <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                  Tope máximo ($) (opcional)
                  <input
                    className="input-field"
                    type="number"
                    step="0.01"
                    min="0.5"
                    placeholder="Ej. 5.00"
                    value={maxDiscount}
                    onChange={(e) => setMaxDiscount(e.target.value)}
                  />
                </label>
              )}
              <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                Pedido mínimo ($)
                <input
                  className="input-field"
                  type="number"
                  step="0.01"
                  min="0"
                  value={minOrderAmount}
                  onChange={(e) => setMinOrderAmount(e.target.value)}
                />
              </label>
              <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                Límite total de usos
                <input
                  className="input-field"
                  type="number"
                  min="1"
                  placeholder="Sin límite"
                  value={maxUses}
                  onChange={(e) => setMaxUses(e.target.value)}
                />
              </label>
              <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                Usos por cliente
                <input
                  className="input-field"
                  type="number"
                  min="1"
                  value={maxUsesPerUser}
                  onChange={(e) => setMaxUsesPerUser(e.target.value)}
                />
              </label>
              <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                Vence el (opcional)
                <input className="input-field" type="date" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
              </label>
              <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                Hora inicio (0–23, opcional)
                <input className="input-field" type="number" min="0" max="23" placeholder="Ej. 14" value={validFromHour} onChange={(e) => setValidFromHour(e.target.value)} />
              </label>
              <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                Hora fin (0–23, opcional)
                <input className="input-field" type="number" min="0" max="23" placeholder="Ej. 17" value={validToHour} onChange={(e) => setValidToHour(e.target.value)} />
              </label>
            </div>

            <fieldset style={{ border: "none", margin: 0, padding: 0, minWidth: 0, display: "flex", flexWrap: "wrap", gap: "6px 14px", fontSize: "14px" }}>
              <legend style={{ padding: 0, marginBottom: "6px", fontSize: "13px", fontWeight: 600 }}>Días que vale (sin marcar, todos)</legend>
              {WEEK_DAYS.map(([value, name]) => (
                <label key={value} style={{ display: "flex", alignItems: "center", gap: "6px", minHeight: "32px", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={dayList(validDays).includes(value)}
                    onChange={(e) => {
                      const rest = dayList(validDays).filter((day) => day !== value);
                      setValidDays((e.target.checked ? [...rest, value] : rest).join(","));
                    }}
                  />
                  <span>{name}</span>
                </label>
              ))}
            </fieldset>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", fontSize: "14px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
                <span><strong>Público</strong> (se muestra en tu tienda para aplicar con 1 toque)</span>
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                <input type="checkbox" checked={firstOrderOnly} onChange={(e) => setFirstOrderOnly(e.target.checked)} />
                <span>Solo primera compra en mi local</span>
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                <input type="checkbox" checked={applyAllBranches} onChange={(e) => setApplyAllBranches(e.target.checked)} />
                <span>Aplicar en todas mis sucursales</span>
              </label>
            </div>

            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button type="button" className="adm-btn" onClick={() => setShowForm(false)}>Cancelar</button>
              <button type="submit" className="adm-btn is-main" disabled={saving}>
                {saving ? "Creando..." : "Guardar cupón"}
              </button>
            </div>
          </form>
        )}

        {/* Lista de cupones propios con métricas y enlace mágico */}
        {coupons.length === 0 ? (
          <p className="adm-empty">Aún no tienes cupones propios. Elige una plantilla arriba para crear el primero en 10 segundos.</p>
        ) : (
          <div style={{ display: "grid", gap: "12px" }}>
            {coupons.map((c) => (
              <div
                key={c.id}
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: "14px",
                  padding: "14px 16px",
                  background: c.isActive ? "#ffffff" : "#f9fafb",
                  opacity: c.isActive ? 1 : 0.72,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                  flexWrap: "wrap",
                }}
              >
                <div style={{ minWidth: "220px", flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "4px" }}>
                    <strong style={{ fontSize: "16px", letterSpacing: "0.03em" }}>{c.code}</strong>
                    <span style={{ background: "#111827", color: "#fff", borderRadius: "999px", padding: "2px 9px", fontSize: "12px", fontWeight: 700 }}>
                      {c.badge}
                    </span>
                    <span style={{ background: c.isPublic ? "#ecfdf3" : "#f3f4f6", color: c.isPublic ? "#027a48" : "#4b5563", borderRadius: "999px", padding: "2px 8px", fontSize: "11px", fontWeight: 600 }}>
                      {c.isPublic ? "Público" : "Secreto"}
                    </span>
                    {!c.isActive && (
                      <span style={{ background: "#fef2f2", color: "#b91c1c", borderRadius: "999px", padding: "2px 8px", fontSize: "11px", fontWeight: 600 }}>
                        Pausado
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: "14px", color: "#111827", marginBottom: "4px" }}>{c.title}</div>
                  {couponLimits(c) && <div style={{ fontSize: "12px", color: "#4b5563", marginBottom: "4px" }}>Vale: {couponLimits(c)}</div>}
                  <div style={{ fontSize: "12px", color: "#6b7280" }}>
                    Usos: <strong>{c.usedCount}{c.maxUses ? ` / ${c.maxUses}` : ""}</strong>
                    {" · "}Ventas generadas: <strong>${(c.stats?.totalSales ?? 0).toFixed(2)}</strong>
                    {" · "}Descuento otorgado: <strong>${(c.stats?.totalDiscount ?? 0).toFixed(2)}</strong>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <button type="button" className="adm-btn" onClick={() => handleCopyLink(c)}>
                    {copiedCode === c.code ? <Check size={14} /> : <Copy size={14} />}
                    {copiedCode === c.code ? "Copiado" : "Enlace mágico"}
                  </button>
                  <button type="button" className="adm-btn" onClick={() => handleWhatsAppShare(c)}>
                    <Share2 size={14} /> WhatsApp
                  </button>
                  <button type="button" className="adm-btn" disabled={busyId === c.id} onClick={() => toggleCouponActive(c)}>
                    {c.isActive ? "Pausar" : "Activar"}
                  </button>
                  <button type="button" className="adm-btn" disabled={busyId === c.id} onClick={() => deleteCoupon(c)} aria-label={`Eliminar ${c.code}`}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
