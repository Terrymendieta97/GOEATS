import React from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { AuthShell } from "../components/auth/AuthShell";

// Stands in for PayPhone while there is no account. It never asks for a card.
// It has its own file so the apps leave it out
export const PaymentDemo: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const clientTransactionId = params.get("clientTransactionId");
  const amount = Number(params.get("amount")) / 100;
  if (!clientTransactionId || !(amount > 0)) return <Navigate to="/plus" replace />;
  // The last number tells the server what to answer: 1 approved, 2 canceled
  const finish = (last: 1 | 2) => {
    const id = `${Math.floor(1e8 + Math.random() * 9e8)}${last}`;
    navigate(`/pago/payphone?${new URLSearchParams({ id, clientTransactionId })}`, { replace: true });
  };
  return (
    <AuthShell backLabel="Cancelar" onBack={() => finish(2)}>
      <div className="au-done">
        <h1>Pago de demostración</h1>
        <p>Aquí irá la página de PayPhone. <strong>No se cobra nada</strong> y no te pedimos ninguna tarjeta.</p>
        <p>Total: <strong>${amount.toFixed(2)}</strong></p>
        <button type="button" className="au-btn au-btn-primary" onClick={() => finish(1)}>Simular pago aprobado</button>
        <button type="button" className="au-btn au-btn-ghost" onClick={() => finish(2)}>Simular pago cancelado</button>
      </div>
    </AuthShell>
  );
};
