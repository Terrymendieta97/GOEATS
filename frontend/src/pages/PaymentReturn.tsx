import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Check, Clock, X } from "lucide-react";
import { AuthShell } from "../components/auth/AuthShell";
import { apiRequest } from "../utils/api";

type Status = "checking" | "PAID" | "CANCELED" | "EXPIRED" | "OPEN" | "CONFIRMING" | "REVIEW" | "bad";

const RETRY_MS = 3000;
const TEXT: Record<Exclude<Status, "checking">, [string, string]> = {
  PAID: ["Pago aprobado", "Vuelve a GoEats: tu cuenta ya está actualizada."],
  CANCELED: ["Pago cancelado", "No se te cobró nada. Puedes intentarlo otra vez cuando quieras."],
  EXPIRED: ["El pago se venció", "No se te cobró nada. Puedes intentarlo otra vez cuando quieras."],
  OPEN: ["No se completó el pago", "PayPhone no nos confirmó un cobro. Vuelve a GoEats e inténtalo otra vez."],
  CONFIRMING: ["Confirmando tu pago", "PayPhone está tardando en responder. Seguimos preguntando nosotros; no pagues otra vez."],
  REVIEW: ["Estamos revisando tu pago", "PayPhone no nos confirmó el pago. Lo revisamos nosotros; no pagues otra vez."],
  bad: ["No encontramos ese pago", "Vuelve a GoEats y revisa tu plan desde tu cuenta."],
};

// Where PayPhone leaves the customer: /pago/payphone?id=...&clientTransactionId=...
// It confirms at once: a payment not confirmed in 5 minutes is given back by PayPhone
export const PaymentReturn: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const id = params.get("id") ?? "";
  const clientTransactionId = params.get("clientTransactionId") ?? params.get("clientTransactionID") ?? "";
  const [status, setStatus] = useState<Status>("checking");
  const [home, setHome] = useState("/customer/dashboard");
  const [paymentType, setPaymentType] = useState<string>("");

  useEffect(() => {
    let timer = 0;
    let closed = false;
    const confirm = async () => {
      let next: Status = "bad";
      let again = false;
      try {
        const payment = await fetchReturn(id, clientTransactionId);
        next = payment.status;
        again = next === "CONFIRMING";
        if (!closed) {
          setPaymentType(payment.type);
          if (payment.type === "RESTAURANT_PLAN") setHome("/settings?tab=suscripcion");
          else if (payment.type === "FOOD_ORDER") setHome("/customer/dashboard");
        }
      } catch (error) {
        // Without signal it keeps trying: the money depends on this answer
        const code = (error as { status?: number }).status ?? 0;
        if (code !== 400 && code !== 404) {
          next = "CONFIRMING";
          again = true;
        }
      }
      if (closed) return;
      setStatus(next);
      if (again) timer = window.setTimeout(confirm, RETRY_MS);
    };
    confirm();
    return () => {
      closed = true;
      window.clearTimeout(timer);
    };
  }, [id, clientTransactionId]);

  const [rawTitle, rawText] = status === "checking" ? ["Confirmando tu pago...", "Espera un momento, no cierres esta ventana."] : TEXT[status];
  const title = status === "PAID" && paymentType === "FOOD_ORDER" ? "¡Pedido pagado!" : rawTitle;
  const text =
    status === "PAID" && paymentType === "FOOD_ORDER"
      ? "Tu pago con PayPhone fue aprobado y tu pedido ya entró a cocina. Puedes seguirlo en vivo en tu cuenta."
      : rawText;
  const good = status === "PAID";
  const waiting = status === "checking" || status === "CONFIRMING" || status === "REVIEW";
  return (
    <AuthShell backLabel="Mi cuenta" onBack={() => navigate(home)}>
      <div className="au-done" role="status">
        <span className={`au-done-icon${good ? "" : " is-off"}`}>{good ? <Check size={28} /> : waiting ? <Clock size={28} /> : <X size={28} />}</span>
        <h1>{title}</h1>
        <p>{text}</p>
        {status !== "checking" && (
          <>
            <Link className="au-btn au-btn-primary" to={home}>Volver a GoEats</Link>
            {window.opener && <button type="button" className="au-btn au-btn-ghost" onClick={() => window.close()}>Cerrar esta ventana</button>}
          </>
        )}
      </div>
    </AuthShell>
  );
};

async function fetchReturn(id: string, clientTransactionId: string): Promise<{ status: Exclude<Status, "checking">; type: string }> {
  const res = await apiRequest("/payments/payphone/return", { method: "POST", body: JSON.stringify({ id, clientTransactionId }) });
  return res.payment;
}
