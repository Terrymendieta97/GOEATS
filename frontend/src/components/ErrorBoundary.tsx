import React from "react";

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[GoEats ErrorBoundary]", error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.href = "/";
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        style={{
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          background: "#ffffff",
          color: "#111827",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "420px",
            border: "1px solid #e5e7eb",
            borderRadius: "20px",
            padding: "28px 24px",
            textAlign: "center",
            boxShadow: "0 10px 30px rgba(0, 0, 0, 0.06)",
            background: "#ffffff",
          }}
        >
          <p
            style={{
              margin: "0 0 8px",
              fontSize: "13px",
              fontWeight: 700,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
              color: "#6b7280",
            }}
          >
            GoEats
          </p>
          <h1 style={{ margin: "0 0 10px", fontSize: "22px", fontWeight: 700, color: "#111827" }}>
            Algo salió mal al mostrar esta pantalla
          </h1>
          <p style={{ margin: "0 0 22px", fontSize: "15px", lineHeight: 1.5, color: "#4b5563" }}>
            Tus datos y pedidos están seguros. Recarga la página para continuar normalmente.
          </p>
          <div style={{ display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={this.handleReload}
              style={{
                background: "#d92d20",
                color: "#ffffff",
                border: "none",
                borderRadius: "12px",
                padding: "12px 20px",
                fontSize: "15px",
                fontWeight: 700,
                cursor: "pointer",
                minHeight: "44px",
              }}
            >
              Recargar página
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              style={{
                background: "#f9fafb",
                color: "#111827",
                border: "1px solid #d1d5db",
                borderRadius: "12px",
                padding: "12px 18px",
                fontSize: "15px",
                fontWeight: 600,
                cursor: "pointer",
                minHeight: "44px",
              }}
            >
              Ir al inicio
            </button>
          </div>
        </div>
      </div>
    );
  }
}
