import React from "react";
import { Banknote, Check, CreditCard, Landmark } from "lucide-react";
import { ReceiptInput } from "../ReceiptInput";
import { PAYMENT_LABEL, type PaymentMethod } from "../../utils/checkoutSteps";

interface BankAccount {
  id: number | string;
  bankName: string;
  accountType: string;
  accountNumber: string;
  ownerName: string;
  ownerId: string;
  ownerEmail?: string;
  qrCodeImage?: string;
}

interface Props {
  method: PaymentMethod;
  onMethod: (method: PaymentMethod) => void;
  cashText: string;
  cardEnabled: boolean;
  cardTransactionId?: string;
  onPayCard?: () => void;
  cardSummary?: {
    foodTotal: number;
    shippingNote?: string;
  } | null;
  // Only the restaurant's real accounts; without them, transfer is not offered
  accounts: BankAccount[];
  accountId: string;
  onAccount: (id: string) => void;
  transferText: React.ReactNode;
  receipt: string;
  onReceipt: (dataUrl: string) => void;
}

export const PaymentPicker: React.FC<Props> = (p) => {
  const account = p.accounts.find((a) => String(a.id) === p.accountId);
  const options = [
    { id: "CASH" as const, Icon: Banknote, text: p.cashText, off: false },
    ...(p.accounts.length ? [{ id: "TRANSFER" as const, Icon: Landmark, text: "A la cuenta del restaurante. Subes la foto del comprobante.", off: false }] : []),
    {
      id: "CARD" as const,
      Icon: CreditCard,
      text: p.cardEnabled
        ? "Pagas ahora en línea con PayPhone, sin recargos."
        : "Este local aún no activa PayPhone.",
      off: !p.cardEnabled,
    },
  ];

  return (
    <>
      <ul className="ck-places" role="radiogroup" aria-label="Forma de pago">
        {options.map(({ id, Icon, text, off }) => (
          <li key={id} className={p.method === id ? "ck-place is-on" : "ck-place"}>
            <button type="button" className="ck-place-main" role="radio" aria-checked={p.method === id} disabled={off} onClick={() => p.onMethod(id)}>
              <Icon size={20} aria-hidden="true" />
              <span>
                <strong>{PAYMENT_LABEL[id]}</strong>
                <span>{text}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {p.method === "CARD" && p.cardSummary && (
        <div className="ck-transfer" data-testid="payphone-breakdown">
          <p>
            <strong>Se abrirá PayPhone al confirmar tu pedido.</strong> No guardamos los datos de tu tarjeta.
          </p>
          <dl className="ck-account">
            <div>
              <dt><strong>Total a pagar en PayPhone</strong></dt>
              <dd><strong>${p.cardSummary.foodTotal.toFixed(2)}</strong></dd>
            </div>
          </dl>
          {p.cardSummary.shippingNote && <p style={{ marginTop: 8, fontSize: 13 }}>{p.cardSummary.shippingNote}</p>}
        </div>
      )}

      {p.method === "TRANSFER" && p.accounts.length > 0 && (
        <div className="ck-transfer">
          <p data-testid="payment-split">{p.transferText}</p>
          {p.accounts.length > 1 && (
            <div className="input-group">
              <label htmlFor="ck-account">Cuenta del restaurante</label>
              <select id="ck-account" className="input-field" value={p.accountId} onChange={(e) => p.onAccount(e.target.value)}>
                {p.accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.bankName}, {a.accountType === "Ahorros" ? "ahorros" : "corriente"}</option>
                ))}
              </select>
            </div>
          )}
          {account && (
            <dl className="ck-account">
              <div><dt>Banco</dt><dd>{account.bankName}</dd></div>
              <div><dt>Cuenta {account.accountType === "Ahorros" ? "de ahorros" : "corriente"}</dt><dd>{account.accountNumber}</dd></div>
              <div><dt>Titular</dt><dd>{account.ownerName}</dd></div>
              <div><dt>RUC o cédula</dt><dd>{account.ownerId}</dd></div>
              {account.ownerEmail && <div><dt>Correo</dt><dd>{account.ownerEmail}</dd></div>}
              {account.qrCodeImage && <img src={account.qrCodeImage} alt="Código QR para pagar" />}
            </dl>
          )}
          <div className="input-group">
            <label htmlFor="ck-receipt">Foto del comprobante</label>
            <ReceiptInput id="ck-receipt" className="input-field" onPhoto={p.onReceipt} />
          </div>
          {p.receipt && <p className="ck-ok"><Check size={18} aria-hidden="true" /> Comprobante cargado.</p>}
        </div>
      )}
    </>
  );
};
