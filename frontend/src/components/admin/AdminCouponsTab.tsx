import React, { useCallback, useEffect, useState } from "react";
import { Plus, Store, Tag, Trash2 } from "lucide-react";
import { apiRequest } from "../../utils/api";
import { appConfirm } from "../AppDialogs";
import { LoadError } from "../settings/parts";

interface AdminCoupon {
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
  city: string | null;
  endsAt: string | null;
  maxUses: number | null;
  maxUsesPerUser: number;
  usedCount: number;
  isActive: boolean;
  badge: string;
  participantsCount: number;
  participants: Array<{ restaurantId: number; name: string; slug: string; acceptedAt: string }>;
  stats: { uses: number; totalSales: number; totalDiscount: number };
}

export const AdminCouponsTab: React.FC = () => {
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [discountValue, setDiscountValue] = useState("15");
  const [maxDiscount, setMaxDiscount] = useState("5");
  const [minOrderAmount, setMinOrderAmount] = useState("12");
  const [city, setCity] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [firstOrderOnly, setFirstOrderOnly] = useState(false);
  const [maxUses, setMaxUses] = useState("500");
  const [maxUsesPerUser, setMaxUsesPerUser] = useState("1");
  const [endsAt, setEndsAt] = useState("");

  const loadCoupons = useCallback(async () => {
    try {
      const res = await apiRequest("/coupons/admin");
      if (res.success) setCoupons(res.coupons || []);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCoupons();
  }, [loadCoupons]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiRequest("/coupons/admin", {
        method: "POST",
        body: JSON.stringify({
          code,
          title,
          description: description.trim() || null,
          discountType,
          discountValue: Number(discountValue),
          maxDiscount: discountType === "PERCENT" && maxDiscount ? Number(maxDiscount) : null,
          minOrderAmount: minOrderAmount ? Number(minOrderAmount) : 0,
          city: city.trim() || null,
          isPublic,
          firstOrderOnly,
          maxUses: maxUses ? Number(maxUses) : null,
          maxUsesPerUser: maxUsesPerUser ? Number(maxUsesPerUser) : 1,
          endsAt: endsAt ? new Date(`${endsAt}T23:59:59-05:00`).toISOString() : null,
        }),
      });
      if (res.success) {
        setShowForm(false);
        setCode("");
        setTitle("");
        setDescription("");
        setCity("");
        await loadCoupons();
      }
    } catch (err: any) {
      alert(err.message || "No se pudo crear la campaña.");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (c: AdminCoupon) => {
    try {
      await apiRequest(`/coupons/admin/${c.id}`, {
        method: "PUT",
        body: JSON.stringify({ isActive: !c.isActive }),
      });
      await loadCoupons();
    } catch (err: any) {
      alert(err.message || "No se pudo actualizar.");
    }
  };

  const removeCoupon = async (c: AdminCoupon) => {
    if (!(await appConfirm(`¿Eliminar la campaña ${c.code}?`))) return;
    try {
      await apiRequest(`/coupons/admin/${c.id}`, { method: "DELETE" });
      await loadCoupons();
    } catch (err: any) {
      alert(err.message || "No se pudo eliminar.");
    }
  };

  if (loading) return <p className="adm-empty">Cargando campañas...</p>;

  return (
    <div style={{ display: "grid", gap: "18px" }}>
      <section className="adm-card" style={{ padding: "20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "14px" }}>
          <div>
            <h2 style={{ margin: "0 0 4px", fontSize: "18px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Tag size={18} color="#d92d20" /> Campañas y Cupones GoEats
            </h2>
            <p style={{ margin: 0, fontSize: "14px", color: "#4b5563" }}>
              Los restaurantes deciden si aceptan participar. Cada participación activa sube su posición en <strong>Recomendados</strong> y el listado principal.
            </p>
          </div>
          <button type="button" className="adm-btn is-main" onClick={() => setShowForm((v) => !v)}>
            {!showForm && <Plus size={16} />} {showForm ? "Cerrar" : "Nueva campaña"}
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleCreate}
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: "14px",
              padding: "16px",
              marginBottom: "16px",
              display: "grid",
              gap: "12px",
            }}
          >
            <div style={{ display: "grid", gap: "12px", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
              <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                Código
                <input
                  className="input-field"
                  required
                  placeholder="Ej. LOJAEATS"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))}
                />
              </label>
              <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                Nombre de la campaña
                <input
                  className="input-field"
                  required
                  placeholder="Ej. Lanzamiento Loja 15%"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                Ciudad (vacío = todo Ecuador)
                <input className="input-field" placeholder="Ej. Loja" value={city} onChange={(e) => setCity(e.target.value)} />
              </label>
              <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                Tipo
                <select className="input-field" value={discountType} onChange={(e) => setDiscountType(e.target.value as "PERCENT" | "FIXED")}>
                  <option value="PERCENT">Porcentaje (%)</option>
                  <option value="FIXED">Monto fijo ($)</option>
                </select>
              </label>
              <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                Valor ({discountType === "PERCENT" ? "%" : "$"})
                <input className="input-field" type="number" step="0.01" min="1" required value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} />
              </label>
              {discountType === "PERCENT" && (
                <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                  Tope máximo ($)
                  <input className="input-field" type="number" step="0.01" min="0.5" value={maxDiscount} onChange={(e) => setMaxDiscount(e.target.value)} />
                </label>
              )}
              <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                Pedido mínimo ($)
                <input className="input-field" type="number" step="0.01" min="0" value={minOrderAmount} onChange={(e) => setMinOrderAmount(e.target.value)} />
              </label>
              <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                Límite global de usos
                <input className="input-field" type="number" min="1" value={maxUses} onChange={(e) => setMaxUses(e.target.value)} />
              </label>
              <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                Usos por cliente
                <input className="input-field" type="number" min="1" value={maxUsesPerUser} onChange={(e) => setMaxUsesPerUser(e.target.value)} />
              </label>
              <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                Vence el (opcional)
                <input className="input-field" type="date" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
              </label>
            </div>
            <label style={{ display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
              Descripción para los restaurantes (opcional)
              <input className="input-field" placeholder="Ej. Campaña de fin de semana con difusión en redes GoEats." value={description} onChange={(e) => setDescription(e.target.value)} />
            </label>
            <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", fontSize: "14px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
                <span>Visible en vitrina y 1 toque en carrito</span>
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <input type="checkbox" checked={firstOrderOnly} onChange={(e) => setFirstOrderOnly(e.target.checked)} />
                <span>Solo primer pedido en GoEats</span>
              </label>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button type="button" className="adm-btn" onClick={() => setShowForm(false)}>Cancelar</button>
              <button type="submit" className="adm-btn is-main" disabled={saving}>{saving ? "Creando..." : "Publicar campaña"}</button>
            </div>
          </form>
        )}

        {failed && <LoadError text="No se pudieron cargar las campañas." onRetry={loadCoupons} />}

        {coupons.length === 0 ? (
          !failed && <p className="adm-empty">No has creado campañas todavía. Crea la primera para que los restaurantes puedan sumarse y destacar en Recomendados.</p>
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
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                      <strong style={{ fontSize: "16px" }}>{c.code}</strong>
                      <span style={{ background: "#111827", color: "#fff", borderRadius: "999px", padding: "2px 9px", fontSize: "12px", fontWeight: 700 }}>{c.badge}</span>
                      <span style={{ fontSize: "12px", color: "#4b5563" }}>{c.city || "Todo Ecuador"}</span>
                      {!c.isActive && <span style={{ fontSize: "11px", color: "#b91c1c", fontWeight: 700 }}>Pausada</span>}
                    </div>
                    <div style={{ fontSize: "14px", marginTop: "4px" }}>{c.title}</div>
                    <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "4px" }}>
                      Locales participando: <strong>{c.participantsCount}</strong>
                      {" · "}Usos: <strong>{c.usedCount}{c.maxUses ? ` / ${c.maxUses}` : ""}</strong>
                      {" · "}Ventas impulsadas: <strong>${c.stats.totalSales.toFixed(2)}</strong>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <button type="button" className="adm-btn" onClick={() => setExpandedId(expandedId === c.id ? null : c.id)}>
                      <Store size={14} /> Locales ({c.participantsCount})
                    </button>
                    <button type="button" className="adm-btn" onClick={() => toggleActive(c)}>
                      {c.isActive ? "Pausar" : "Activar"}
                    </button>
                    <button type="button" className="adm-btn" onClick={() => removeCoupon(c)} aria-label={`Eliminar ${c.code}`}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                {expandedId === c.id && (
                  <div style={{ marginTop: "12px", paddingTop: "10px", borderTop: "1px solid #e5e7eb", fontSize: "13px" }}>
                    {c.participants.length === 0 ? (
                      <span style={{ color: "#6b7280" }}>Ningún restaurante se ha sumado todavía.</span>
                    ) : (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                        {c.participants.map((p) => (
                          <span key={p.restaurantId} style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#166534", borderRadius: "999px", padding: "4px 10px", fontWeight: 600 }}>
                            {p.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
