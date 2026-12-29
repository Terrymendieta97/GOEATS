import React, { useState } from "react";
import { Check, Info, Plus } from "lucide-react";
import { apiRequest } from "../../utils/api";
import { errorText } from "../../utils/useLoad";
import type { BankAccount, LocalForm, SetLocal } from "../../utils/useLocalSettings";
import { AdminModal } from "../admin/AdminModal";
import { appConfirm } from "../AppDialogs";
import { Block, Field, ModalFoot, PhotoField } from "./parts";

const NEW_ACCOUNT: BankAccount = { id: "", bankName: "", accountType: "Ahorros", accountNumber: "", ownerName: "", ownerId: "", ownerEmail: "", qrCodeImage: "" };
const digits = (text: string) => text.replace(/\D/g, "");
const PAYPHONE_REF_RATE = 5.75; // 5% + 15% IVA referencial en Ecuador

function previewNetToRestaurant(saleTotal: number, rate = PAYPHONE_REF_RATE) {
  const cents = Math.round(saleTotal * 100);
  const feeCents = Math.round(cents * (rate / 100));
  return { fee: feeCents / 100, net: (cents - feeCents) / 100 };
}

interface Props {
  restaurantId: number;
  isBranch?: boolean;
  effectiveTaxRate?: number;
  isTempTaxActive?: boolean;
  form: LocalForm;
  set: SetLocal;
  accounts: BankAccount[];
  hasPayphoneToken: boolean;
  saveAccounts: (next: BankAccount[]) => Promise<void>;
  onDone: (text: string) => void;
}

export const PaymentsTab: React.FC<Props> = ({ restaurantId, isBranch = false, effectiveTaxRate, isTempTaxActive = false, form, set, accounts, hasPayphoneToken, saveAccounts, onDone }) => {
  const [editing, setEditing] = useState<BankAccount | null>(null);
  const [saving, setSaving] = useState(false);
  const [testingPayphone, setTestingPayphone] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);
  const edit = (patch: Partial<BankAccount>) => setEditing((current) => current && { ...current, ...patch });

  const store = async (next: BankAccount[], text: string) => {
    setSaving(true);
    try {
      await saveAccounts(next);
      setEditing(null);
      onDone(text);
    } catch (err) {
      alert(errorText(err, "No se pudo guardar la cuenta."));
    } finally {
      setSaving(false);
    }
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    const next = editing.id ? accounts.map((account) => (account.id === editing.id ? editing : account)) : [...accounts, { ...editing, id: Date.now().toString() }];
    void store(next, "Cuenta guardada");
  };

  const remove = async () => {
    if (!editing || !(await appConfirm(`¿Eliminar la cuenta de ${editing.bankName}? Los clientes ya no podrán transferir a ella.`, "Eliminar"))) return;
    void store(accounts.filter((account) => account.id !== editing.id), "Cuenta eliminada");
  };

  const testPayphone = async () => {
    setTestingPayphone(true);
    setTestResult(null);
    try {
      const res = await apiRequest(`/restaurants/${restaurantId}/payphone/test`, {
        method: "POST",
        body: JSON.stringify({
          payphoneToken: form.payphoneToken.trim() || undefined,
          payphoneStoreId: form.payphoneStoreId.trim() || undefined,
        }),
      });
      setTestResult({ ok: true, text: res.message || "Conexión exitosa con PayPhone." });
    } catch (err) {
      setTestResult({ ok: false, text: errorText(err, "No se pudo conectar con PayPhone.") });
    } finally {
      setTestingPayphone(false);
    }
  };

  const example = previewNetToRestaurant(10);
  const canTest = Boolean((form.payphoneToken.trim() || hasPayphoneToken) && form.payphoneStoreId.trim());

  return (
    <>
      <div data-tour="payments-banks">
      <Block title="Cuentas para transferencias" text="El cliente las ve al pagar y sube su comprobante.">
        {accounts.length === 0 ? (
          <p className="adm-empty">Todavía no hay cuentas. Sin una, el cliente no puede pagar por transferencia.</p>
        ) : (
          <ul className="adm-list">
            {accounts.map((account) => (
              <li key={account.id} className="adm-row">
                <div className="adm-row-main">
                  <span className="adm-row-name">{account.bankName || "Cuenta sin banco"}</span>
                  <p className="adm-meta">
                    <span>{account.accountType} {account.accountNumber}</span>
                    <span>{account.ownerName}</span>
                    {account.qrCodeImage && <span>Con código QR</span>}
                  </p>
                </div>
                <div className="adm-row-end">
                  <button type="button" className="adm-btn" aria-label={`Editar ${account.bankName}`} onClick={() => setEditing({ ...NEW_ACCOUNT, ...account })}>Editar</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="set-actions">
          <button type="button" className="adm-btn is-dark" onClick={() => setEditing(NEW_ACCOUNT)}><Plus size={17} aria-hidden="true" /> Agregar cuenta</button>
        </div>
      </Block>
      </div>

      <div data-tour="payments-payphone">
      <Block
        title="Pagos con tarjeta (PayPhone)"
        text="Recibe pagos con tarjeta de crédito o débito directo en tu cuenta de PayPhone Business."
      >
        <div className="adm-note" style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 16 }}>
          <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
          <div>
            <strong>Aviso importante sobre la comisión de PayPhone:</strong> PayPhone descuenta una comisión aproximada del <strong>5% + IVA (5.75%)</strong> por cada cobro con tarjeta
            (ejemplo: en un pedido de <strong>$10.00</strong>, tu local recibe <strong>${example.net.toFixed(2)}</strong> netos y PayPhone te emite factura por la comisión de <strong>${example.fee.toFixed(2)}</strong>).
            Por ley en Ecuador no se puede añadir un recargo al cliente por pagar con tarjeta: el cliente siempre paga el mismo precio de tu carta y tu factura SRI cuadra exactamente por ese valor.
            Si deseas cubrir este costo, proyéctalo dentro de tus precios de carta o trabaja solo con efectivo y transferencia (0% comisión).
          </div>
        </div>

        <label className="set-check" style={{ marginBottom: 14 }}>
          <input
            type="checkbox"
            checked={form.payphoneEnabled}
            onChange={(e) => set({ payphoneEnabled: e.target.checked })}
          />
          <span>
            <strong>Activar pagos con tarjeta vía PayPhone</strong>
            <small>Cuando está activo y con credenciales válidas, tus clientes verán la opción «Tarjeta / PayPhone» al mismo precio de tu carta.</small>
          </span>
        </label>

        <div className="adm-form is-two">
          <Field
            label="Store ID (ID de tienda PayPhone)"
            hint="Lo encuentras en developer.payphone.app → Aplicaciones → tu tienda."
          >
            <input
              className="input-field"
              type="text"
              autoComplete="off"
              placeholder="Ej. 12345678-abcd-..."
              value={form.payphoneStoreId}
              onChange={(e) => {
                set({ payphoneStoreId: e.target.value });
                setTestResult(null);
              }}
            />
          </Field>

          <Field
            label="Token de PayPhone"
            hint={
              hasPayphoneToken
                ? "Ya tienes un token guardado y cifrado. Escribe otro solo si deseas reemplazarlo."
                : "Cópialo desde developer.payphone.app → Token de autenticación."
            }
          >
            <input
              className="input-field"
              type="password"
              autoComplete="off"
              placeholder={hasPayphoneToken ? "••••••••••••••••••••" : "Pega aquí tu token de PayPhone"}
              value={form.payphoneToken}
              onChange={(e) => {
                set({ payphoneToken: e.target.value });
                setTestResult(null);
              }}
            />
          </Field>
        </div>

        {testResult && (
          <p className={`adm-note ${testResult.ok ? "is-good" : "is-bad"}`} role="status" style={{ marginTop: 12 }}>
            {testResult.ok && <Check size={16} aria-hidden="true" style={{ verticalAlign: "middle", marginRight: 6 }} />}
            {testResult.text}
          </p>
        )}

        <div className="set-actions" style={{ marginTop: 14 }}>
          <button
            type="button"
            className="adm-btn"
            disabled={!canTest || testingPayphone}
            onClick={() => void testPayphone()}
          >
            {testingPayphone ? "Probando conexión..." : "Probar conexión con PayPhone"}
          </button>
        </div>
      </Block>
      </div>

      <div data-tour="payments-iva">
      <Block title="IVA y feriados turísticos" text="Los precios de tu carta ya incluyen el IVA. Cambiar el IVA solo aplica a ventas nuevas; las facturas anteriores no se alteran.">
        {isTempTaxActive && typeof effectiveTaxRate === "number" && (
          <p className="adm-note is-good" role="status" style={{ marginBottom: 14 }}>
            <strong>IVA temporal activo hoy: {effectiveTaxRate} %</strong> (del {form.tempTaxStartsAt} al {form.tempTaxEndsAt}, hora de Ecuador). Al terminar volverá automáticamente a {form.taxRate} %.
          </p>
        )}

        <Field label="IVA habitual del local">
          <select className="input-field" value={form.taxRate} onChange={(e) => set({ taxRate: Number(e.target.value) })}>
            <option value={15}>15 % (tarifa general)</option>
            <option value={8}>8 % (tarifa turística / feriados)</option>
            <option value={12}>12 %</option>
            <option value={5}>5 %</option>
            <option value={0}>0 % (no cobra IVA / RIMPE Negocio Popular)</option>
          </select>
        </Field>

        <label className="set-check" style={{ marginTop: 14 }}>
          <input
            type="checkbox"
            checked={form.tempTaxEnabled}
            onChange={(e) => {
              const checked = e.target.checked;
              const todayEc = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Guayaquil" }).format(new Date());
              set({
                tempTaxEnabled: checked,
                tempTaxRate: checked ? (form.tempTaxRate ?? 8) : form.tempTaxRate,
                tempTaxStartsAt: checked ? (form.tempTaxStartsAt || todayEc) : form.tempTaxStartsAt,
                tempTaxEndsAt: checked ? (form.tempTaxEndsAt || todayEc) : form.tempTaxEndsAt,
              });
            }}
          />
          <span>
            <strong>Programar IVA temporal por feriado (ej. 8 %)</strong>
            <small>Se aplica solo durante las fechas elegidas (hora de Ecuador) y regresa automáticamente a tu IVA habitual al terminar.</small>
          </span>
        </label>

        {form.tempTaxEnabled && (
          <div className="adm-form is-two" style={{ marginTop: 12 }}>
            <Field label="IVA durante el feriado" wide>
              <select className="input-field" value={form.tempTaxRate} onChange={(e) => set({ tempTaxRate: Number(e.target.value) })}>
                <option value={8}>8 % (feriado turístico SRI)</option>
                <option value={0}>0 %</option>
                <option value={5}>5 %</option>
                <option value={12}>12 %</option>
                <option value={15}>15 %</option>
              </select>
            </Field>
            <Field label="Desde (00:00 Ecuador)">
              <input
                type="date"
                className="input-field"
                value={form.tempTaxStartsAt}
                onChange={(e) => set({ tempTaxStartsAt: e.target.value })}
              />
            </Field>
            <Field label="Hasta (23:59 Ecuador)">
              <input
                type="date"
                className="input-field"
                min={form.tempTaxStartsAt || undefined}
                value={form.tempTaxEndsAt}
                onChange={(e) => set({ tempTaxEndsAt: e.target.value })}
              />
            </Field>
          </div>
        )}

        {!isBranch && (
          <label className="set-check" style={{ marginTop: 14 }}>
            <input
              type="checkbox"
              checked={form.applyTaxToBranches}
              onChange={(e) => set({ applyTaxToBranches: e.target.checked })}
            />
            <span>
              <strong>Aplicar esta configuración de IVA también a todas mis sucursales</strong>
              <small>Copia tu IVA habitual y tu IVA temporal de feriado a tus sucursales al guardar.</small>
            </span>
          </label>
        )}
      </Block>
      </div>

      {editing && (
        <AdminModal title={editing.id ? "Editar cuenta" : "Nueva cuenta"} onClose={() => setEditing(null)}>
          <form onSubmit={submit}>
            <div className="adm-form is-two">
              <Field label="Banco" wide>
                <input className="input-field" required placeholder="Banco Pichincha" value={editing.bankName} onChange={(e) => edit({ bankName: e.target.value })} />
              </Field>
              <Field label="Tipo de cuenta">
                <select className="input-field" value={editing.accountType} onChange={(e) => edit({ accountType: e.target.value })}>
                  {[...new Set(["Ahorros", "Corriente", editing.accountType])].map((type) => <option key={type}>{type}</option>)}
                </select>
              </Field>
              <Field label="Número de cuenta">
                <input className="input-field" required inputMode="numeric" value={editing.accountNumber} onChange={(e) => edit({ accountNumber: digits(e.target.value) })} />
              </Field>
              <Field label="Titular" wide>
                <input className="input-field" required value={editing.ownerName} onChange={(e) => edit({ ownerName: e.target.value })} />
              </Field>
              <Field label="Cédula o RUC del titular">
                <input className="input-field" required inputMode="numeric" value={editing.ownerId} onChange={(e) => edit({ ownerId: digits(e.target.value) })} />
              </Field>
              <Field label="Correo (opcional)">
                <input className="input-field" type="email" value={editing.ownerEmail} onChange={(e) => edit({ ownerEmail: e.target.value })} />
              </Field>
              <div className="is-wide">
                <PhotoField label="Código QR del banco (opcional)" value={editing.qrCodeImage || ""} maxSide={900} onChange={(qrCodeImage) => edit({ qrCodeImage })} />
              </div>
            </div>
            <ModalFoot saving={saving} onCancel={() => setEditing(null)} onDelete={editing.id ? remove : undefined} />
          </form>
        </AdminModal>
      )}
    </>
  );
};
