import React, { useEffect, useState } from "react";
import { Check, CreditCard, Eye, Mail, RefreshCw, Search, Send } from "lucide-react";
import { apiRequest } from "../../utils/api";

interface EmailLog {
  id: number;
  recipientEmail: string;
  type: string;
  template: string;
  subject: string;
  status: "PENDING" | "SENDING" | "SENT" | "FAILED";
  error: string | null;
  sentAt: string | null;
  createdAt: string;
}

interface EmailStats {
  total: number;
  sent: number;
  failed: number;
  pending: number;
}

interface EmailIntegration {
  provider: "SMTP" | "GMAIL" | "RESEND";
  host: string;
  port: number;
  secure: boolean;
  user: string;
  fromName: string;
  fromAddress: string;
  hasSecret: boolean;
  isReady: boolean;
  source: "DB" | "ENV" | "NONE";
}

interface PayphoneIntegration {
  enabled: boolean;
  storeId: string;
  hasToken: boolean;
  envConfigured: boolean;
}

interface TemplateEntry {
  key: string;
  role: "CUSTOMER" | "RESTAURANT" | "DRIVER";
  label: string;
  description: string;
}

export const EmailNotificationsTab: React.FC = () => {
  const [logs, setLogs] = useState<EmailLog[]>([]);
  const [stats, setStats] = useState<EmailStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  // Email config form
  const [emailCfg, setEmailCfg] = useState<EmailIntegration>({
    provider: "SMTP",
    host: "",
    port: 465,
    secure: true,
    user: "",
    fromName: "GoEats",
    fromAddress: "",
    hasSecret: false,
    isReady: false,
    source: "NONE",
  });
  const [emailSecretInput, setEmailSecretInput] = useState("");
  const [savingEmail, setSavingEmail] = useState(false);
  const [emailMsg, setEmailMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // PayPhone platform config form
  const [payCfg, setPayCfg] = useState<PayphoneIntegration>({
    enabled: false,
    storeId: "",
    hasToken: false,
    envConfigured: false,
  });
  const [payTokenInput, setPayTokenInput] = useState("");
  const [savingPay, setSavingPay] = useState(false);
  const [testingPay, setTestingPay] = useState(false);
  const [payMsg, setPayMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Templates gallery & live preview
  const [templates, setTemplates] = useState<TemplateEntry[]>([]);
  const [tplRole, setTplRole] = useState<"CUSTOMER" | "RESTAURANT" | "DRIVER">("CUSTOMER");
  const [selectedTplKey, setSelectedTplKey] = useState<string>("CUSTOMER_WELCOME");
  const [previewHtml, setPreviewHtml] = useState<string>("");
  const [previewSubject, setPreviewSubject] = useState<string>("");
  const [loadingPreview, setLoadingPreview] = useState(false);

  // Test email
  const [testEmail, setTestEmail] = useState("");
  const [sendingTest, setSendingTest] = useState(false);
  const [testMsg, setTestMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Retry logs
  const [retryingId, setRetryingId] = useState<number | null>(null);
  const [retryingAll, setRetryingAll] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [logsRes, statsRes, intRes, tplRes] = await Promise.all([
        apiRequest(`/notifications/logs?status=${filterStatus}&search=${encodeURIComponent(searchTerm)}`),
        apiRequest("/notifications/stats"),
        apiRequest("/notifications/integrations"),
        apiRequest("/notifications/templates"),
      ]);
      setLogs(logsRes.logs || []);
      setStats(statsRes.stats || null);
      if (intRes.email) setEmailCfg(intRes.email);
      if (intRes.payphone) setPayCfg(intRes.payphone);
      if (Array.isArray(tplRes.templates)) setTemplates(tplRes.templates);
      setFailed(false);
    } catch (err) {
      console.error("Error loading email/integrations:", err);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, [filterStatus]);

  // Load live preview whenever selected template changes
  useEffect(() => {
    if (!selectedTplKey) return;
    let cancelled = false;
    setLoadingPreview(true);
    apiRequest("/notifications/templates/preview", {
      method: "POST",
      body: JSON.stringify({ templateKey: selectedTplKey }),
    })
      .then((res) => {
        if (cancelled) return;
        setPreviewSubject(res.subject || "");
        setPreviewHtml(res.html || "");
      })
      .catch(() => {
        if (!cancelled) setPreviewHtml("");
      })
      .finally(() => {
        if (!cancelled) setLoadingPreview(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedTplKey]);

  const roleTemplates = templates.filter((t) => t.role === tplRole);

  useEffect(() => {
    if (roleTemplates.length > 0 && !roleTemplates.some((t) => t.key === selectedTplKey)) {
      setSelectedTplKey(roleTemplates[0].key);
    }
  }, [tplRole, templates]);

  const handleSaveEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEmail(true);
    setEmailMsg(null);
    try {
      const res = await apiRequest("/notifications/email-config", {
        method: "PUT",
        body: JSON.stringify({
          provider: emailCfg.provider,
          host: emailCfg.host,
          port: Number(emailCfg.port),
          secure: emailCfg.secure,
          user: emailCfg.user,
          fromName: emailCfg.fromName,
          fromAddress: emailCfg.fromAddress,
          secret: emailSecretInput.trim() || undefined,
        }),
      });
      setEmailSecretInput("");
      setEmailMsg({ ok: true, text: res.message || "Configuración guardada." });
      await loadAll();
    } catch (err: any) {
      setEmailMsg({ ok: false, text: err.message || "No se pudo guardar la configuración de correo." });
    } finally {
      setSavingEmail(false);
    }
  };

  const handleSavePayphone = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPay(true);
    setPayMsg(null);
    try {
      const res = await apiRequest("/notifications/payphone-config", {
        method: "PUT",
        body: JSON.stringify({
          enabled: payCfg.enabled,
          storeId: payCfg.storeId,
          token: payTokenInput.trim() || undefined,
        }),
      });
      setPayTokenInput("");
      setPayMsg({ ok: true, text: res.message || "PayPhone guardado." });
      await loadAll();
    } catch (err: any) {
      setPayMsg({ ok: false, text: err.message || "No se pudo guardar PayPhone." });
    } finally {
      setSavingPay(false);
    }
  };

  const handleTestPayphone = async () => {
    setTestingPay(true);
    setPayMsg(null);
    try {
      const res = await apiRequest("/notifications/payphone-test", {
        method: "POST",
        body: JSON.stringify({
          storeId: payCfg.storeId.trim() || undefined,
          token: payTokenInput.trim() || undefined,
        }),
      });
      setPayMsg({ ok: true, text: res.message || "Conexión exitosa con PayPhone." });
    } catch (err: any) {
      setPayMsg({ ok: false, text: err.message || "No se pudo conectar con PayPhone." });
    } finally {
      setTestingPay(false);
    }
  };

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testEmail.trim()) return;
    setSendingTest(true);
    setTestMsg(null);
    try {
      const res = await apiRequest("/notifications/test-email", {
        method: "POST",
        body: JSON.stringify({ to: testEmail.trim(), templateKey: selectedTplKey, role: tplRole }),
      });
      setTestMsg({ ok: true, text: res.message || "Correo de prueba enviado." });
      await loadAll();
    } catch (err: any) {
      setTestMsg({ ok: false, text: err.message || "Error al enviar el correo de prueba." });
    } finally {
      setSendingTest(false);
    }
  };

  const handleRetry = async (id: number) => {
    setRetryingId(id);
    try {
      await apiRequest(`/notifications/retry/${id}`, { method: "POST" });
      await loadAll();
    } catch (err: any) {
      alert("Error al reintentar: " + err.message);
    } finally {
      setRetryingId(null);
    }
  };

  const handleRetryAll = async () => {
    setRetryingAll(true);
    try {
      const res = await apiRequest("/notifications/retry-all", { method: "POST" });
      if (res.message) alert(res.message);
      await loadAll();
    } catch (err: any) {
      alert("Error al reintentar: " + err.message);
    } finally {
      setRetryingAll(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* 1. Conexión del servicio de correos */}
      <section className="adm-block">
        <div className="adm-block-head" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <div>
            <h2 style={{ display: "flex", alignItems: "center", gap: 8, margin: 0 }}>
              <Mail size={18} aria-hidden="true" /> Servicio de correos (Transaccionales y Facturas SRI)
            </h2>
            <p className="adm-meta" style={{ margin: "4px 0 0" }}>
              Configura aquí la clave de tu proveedor (SMTP, Gmail o Resend). Se guarda cifrada y sirve para todos los correos de GoEats y envío de facturas PDF/XML.
            </p>
          </div>
          <span className={`adm-tag ${emailCfg.isReady ? "is-good" : "is-wait"}`}>
            {emailCfg.isReady ? `Conectado (${emailCfg.provider})` : "Pendiente de clave"}
          </span>
        </div>

        <form onSubmit={handleSaveEmail} className="adm-form is-two" style={{ marginTop: 14 }}>
          <label className="adm-field">
            Proveedor de correo
            <select
              className="input-field"
              value={emailCfg.provider}
              onChange={(e) => {
                const p = e.target.value as EmailIntegration["provider"];
                setEmailCfg((c) => ({
                  ...c,
                  provider: p,
                  host: p === "GMAIL" ? "smtp.gmail.com" : p === "RESEND" ? "api.resend.com" : c.host,
                  port: p === "GMAIL" ? 465 : p === "RESEND" ? 443 : c.port,
                  secure: true,
                }));
              }}
            >
              <option value="SMTP">SMTP estándar (Zoho, Brevo, Hostinger, SES, cPanel)</option>
              <option value="GMAIL">Gmail (Contraseña de aplicación de 16 dígitos)</option>
              <option value="RESEND">Resend (API Key)</option>
            </select>
          </label>

          <label className="adm-field">
            Nombre del remitente
            <input
              type="text"
              className="input-field"
              placeholder="GoEats"
              value={emailCfg.fromName}
              onChange={(e) => setEmailCfg((c) => ({ ...c, fromName: e.target.value }))}
            />
          </label>

          {emailCfg.provider === "SMTP" && (
            <>
              <label className="adm-field">
                Servidor SMTP (Host)
                <input
                  type="text"
                  className="input-field"
                  placeholder="Ej. smtp.zoho.com o smtp-relay.brevo.com"
                  value={emailCfg.host}
                  onChange={(e) => setEmailCfg((c) => ({ ...c, host: e.target.value }))}
                />
              </label>
              <label className="adm-field">
                Puerto SMTP
                <input
                  type="number"
                  className="input-field"
                  value={emailCfg.port}
                  onChange={(e) => setEmailCfg((c) => ({ ...c, port: Number(e.target.value) || 465 }))}
                />
              </label>
            </>
          )}

          {emailCfg.provider !== "RESEND" && (
            <label className="adm-field">
              Usuario / Correo de acceso
              <input
                type="email"
                className="input-field"
                placeholder="notificaciones@goeats.ec"
                value={emailCfg.user}
                onChange={(e) => setEmailCfg((c) => ({ ...c, user: e.target.value }))}
              />
            </label>
          )}

          <label className="adm-field">
            Correo remitente (From)
            <input
              type="email"
              className="input-field"
              placeholder="hola@goeats.ec"
              value={emailCfg.fromAddress}
              onChange={(e) => setEmailCfg((c) => ({ ...c, fromAddress: e.target.value }))}
            />
          </label>

          <label className="adm-field is-wide">
            {emailCfg.provider === "RESEND"
              ? "API Key de Resend"
              : emailCfg.provider === "GMAIL"
                ? "Contraseña de aplicación de Gmail"
                : "Contraseña / Clave SMTP"}
            <input
              type="password"
              autoComplete="off"
              className="input-field"
              placeholder={emailCfg.hasSecret ? "•••••••••••••••••••• (guardada y cifrada; escribe solo para reemplazar)" : "Pega aquí tu clave o API Key"}
              value={emailSecretInput}
              onChange={(e) => setEmailSecretInput(e.target.value)}
            />
          </label>

          {emailMsg && (
            <p className={`adm-note is-wide ${emailMsg.ok ? "is-good" : "is-bad"}`} role="status">
              {emailMsg.text}
            </p>
          )}

          <div className="is-wide" style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <button type="submit" className="adm-btn is-main" disabled={savingEmail}>
              {savingEmail ? "Guardando..." : "Guardar conexión de correo"}
            </button>
          </div>
        </form>
      </section>

      {/* 2. Conexión de PayPhone de la plataforma GoEats */}
      <section className="adm-block">
        <div className="adm-block-head" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <div>
            <h2 style={{ display: "flex", alignItems: "center", gap: 8, margin: 0 }}>
              <CreditCard size={18} aria-hidden="true" /> PayPhone de la plataforma GoEats
            </h2>
            <p className="adm-meta" style={{ display: "block", margin: "4px 0 0" }}>
              Cuenta PayPhone Business de GoEats para cobrar suscripciones <strong>GoEats Plus</strong> y <strong>Planes de restaurantes</strong> con tarjeta. (Cada restaurante configura su propio PayPhone en sus Ajustes).
            </p>
          </div>
          <span className={`adm-tag ${payCfg.enabled && payCfg.hasToken && payCfg.storeId ? "is-good" : payCfg.envConfigured ? "is-good" : ""}`}>
            {payCfg.enabled && payCfg.hasToken && payCfg.storeId ? "Activo (Panel)" : payCfg.envConfigured ? "Activo (.env)" : "Desactivado"}
          </span>
        </div>

        <form onSubmit={handleSavePayphone} className="adm-form is-two" style={{ marginTop: 14 }}>
          <label className="adm-check is-wide">
            <input
              type="checkbox"
              checked={payCfg.enabled}
              onChange={(e) => setPayCfg((c) => ({ ...c, enabled: e.target.checked }))}
            />
            <span>Activar cobros con tarjeta PayPhone en GoEats (Plus y Planes de restaurantes)</span>
          </label>

          <label className="adm-field">
            Store ID de PayPhone
            <input
              type="text"
              className="input-field"
              placeholder="Ej. 12345678-abcd-..."
              value={payCfg.storeId}
              onChange={(e) => setPayCfg((c) => ({ ...c, storeId: e.target.value }))}
            />
          </label>

          <label className="adm-field">
            Token de PayPhone
            <input
              type="password"
              autoComplete="off"
              className="input-field"
              placeholder={payCfg.hasToken ? "•••••••••••••••••••• (guardado y cifrado)" : "Pega aquí el token de PayPhone Business"}
              value={payTokenInput}
              onChange={(e) => setPayTokenInput(e.target.value)}
            />
          </label>

          {payMsg && (
            <p className={`adm-note is-wide ${payMsg.ok ? "is-good" : "is-bad"}`} role="status">
              {payMsg.ok && <Check size={15} aria-hidden="true" style={{ marginRight: 6, verticalAlign: "middle" }} />}
              {payMsg.text}
            </p>
          )}

          <div className="is-wide" style={{ display: "flex", gap: 10, justifyContent: "flex-end", flexWrap: "wrap" }}>
            <button type="button" className="adm-btn" disabled={testingPay} onClick={() => void handleTestPayphone()}>
              {testingPay ? "Probando..." : "Probar conexión con PayPhone"}
            </button>
            <button type="submit" className="adm-btn is-main" disabled={savingPay}>
              {savingPay ? "Guardando..." : "Guardar PayPhone"}
            </button>
          </div>
        </form>
      </section>

      {/* 3. Galería y vista previa de plantillas GoEats */}
      <section className="adm-block">
        <div className="adm-block-head">
          <h2 style={{ display: "flex", alignItems: "center", gap: 8, margin: 0 }}>
            <Eye size={18} aria-hidden="true" /> Plantillas de correo GoEats (Clientes, Restaurantes y Motorizados)
          </h2>
          <p className="adm-meta" style={{ margin: "4px 0 0" }}>
            Todas las plantillas siguen la línea gráfica oficial de GoEats (fondo blanco limpio, palabra GoEats y botón principal rojo). Previsualiza cualquiera y envíate una prueba.
          </p>
        </div>

        <div className="adm-chips" style={{ marginTop: 12, marginBottom: 14 }}>
          {(
            [
              ["CUSTOMER", "Clientes"],
              ["RESTAURANT", "Restaurantes"],
              ["DRIVER", "Motorizados"],
            ] as const
          ).map(([r, label]) => (
            <button key={r} type="button" aria-pressed={tplRole === r} onClick={() => setTplRole(r)}>
              {label} <b>{templates.filter((t) => t.role === r).length}</b>
            </button>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "minmax(240px, 310px) minmax(0, 1fr)", gap: 16, alignItems: "start" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 460, overflowY: "auto" }}>
            {roleTemplates.map((tpl) => {
              const active = tpl.key === selectedTplKey;
              return (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => setSelectedTplKey(tpl.key)}
                  style={{
                    textAlign: "left",
                    padding: "10px 12px",
                    borderRadius: 10,
                    border: active ? "1px solid #18181b" : "1px solid #e7e5e4",
                    background: active ? "#18181b" : "#ffffff",
                    color: active ? "#ffffff" : "#18181b",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ fontSize: 13.5, fontWeight: 700 }}>{tpl.label}</div>
                  <div style={{ fontSize: 12, opacity: active ? 0.85 : 0.7, marginTop: 2 }}>{tpl.description}</div>
                </button>
              );
            })}
          </div>

          <div style={{ border: "1px solid #e7e5e4", borderRadius: 14, overflow: "hidden", background: "#fafaf9" }}>
            <div style={{ padding: "10px 14px", background: "#ffffff", borderBottom: "1px solid #e7e5e4", fontSize: 13 }}>
              <strong>Asunto:</strong> {loadingPreview ? "Cargando vista previa..." : previewSubject || "—"}
            </div>
            <iframe
              title="Vista previa del correo GoEats"
              srcDoc={previewHtml}
              sandbox=""
              style={{ width: "100%", height: 420, border: 0, display: "block", background: "#fafaf9" }}
            />
          </div>
        </div>

        <form onSubmit={handleSendTest} style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", marginTop: 14 }}>
          <input
            type="email"
            required
            className="input-field"
            style={{ flex: "1 1 260px", maxWidth: 360 }}
            placeholder="Tu correo para recibir una prueba de esta plantilla..."
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
          />
          <button type="submit" className="adm-btn is-dark" disabled={sendingTest}>
            <Send size={15} aria-hidden="true" /> {sendingTest ? "Enviando..." : "Enviar prueba de esta plantilla"}
          </button>
        </form>
        {testMsg && (
          <p className={`adm-note ${testMsg.ok ? "is-good" : "is-bad"}`} role="status" style={{ marginTop: 10 }}>
            {testMsg.text}
          </p>
        )}
      </section>

      {/* 4. Historial de correos enviados */}
      <section className="adm-block">
        <div className="adm-block-head" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <h2>Historial de envíos {stats ? `(${stats.sent} enviados · ${stats.failed} fallidos)` : ""}</h2>
          {stats && stats.failed > 0 && (
            <button type="button" className="adm-btn" disabled={retryingAll} onClick={handleRetryAll}>
              <RefreshCw size={15} aria-hidden="true" /> {retryingAll ? "Reintentando..." : `Reintentar ${stats.failed} fallidos`}
            </button>
          )}
        </div>

        <div className="adm-tools" style={{ marginTop: 10 }}>
          <div className="adm-chips">
            {([["ALL", "Todos"], ["SENT", "Enviados"], ["FAILED", "Fallidos"], ["PENDING", "Pendientes"]] as const).map(([st, label]) => (
              <button key={st} type="button" aria-pressed={filterStatus === st} onClick={() => setFilterStatus(st)}>
                {label}
              </button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); void loadAll(); }} style={{ display: "flex", gap: 8 }}>
            <label className="adm-search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                className="input-field"
                placeholder="Buscar destinatario o asunto..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </label>
            <button type="submit" className="adm-btn">Buscar</button>
          </form>
        </div>

        {loading ? (
          <p className="adm-empty">Cargando historial...</p>
        ) : failed ? (
          <p className="adm-empty">No se pudo cargar el historial de correos.</p>
        ) : logs.length === 0 ? (
          <p className="adm-empty">Todavía no hay correos en esta vista.</p>
        ) : (
          <ul className="adm-list" style={{ marginTop: 10 }}>
            {logs.map((log) => (
              <li key={log.id} className="adm-row">
                <div className="adm-row-main">
                  <div className="adm-row-name">
                    {log.subject}
                    <span className={`adm-tag ${log.status === "SENT" ? "is-good" : log.status === "FAILED" ? "is-bad" : "is-wait"}`}>
                      {log.status === "SENT" ? "Enviado" : log.status === "FAILED" ? "Fallido" : "Pendiente"}
                    </span>
                  </div>
                  <div className="adm-meta">
                    <span>{log.recipientEmail}</span>
                    <span>{log.template}</span>
                    <span>{new Date(log.createdAt).toLocaleString("es-EC", { dateStyle: "short", timeStyle: "short" })}</span>
                  </div>
                  {log.error && <p className="adm-meta" style={{ color: "#b91c1c", marginTop: 4 }}>{log.error}</p>}
                </div>
                {log.status === "FAILED" && (
                  <div className="adm-row-end">
                    <button type="button" className="adm-btn" disabled={retryingId === log.id} onClick={() => void handleRetry(log.id)}>
                      {retryingId === log.id ? "Reintentando..." : "Reintentar"}
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
