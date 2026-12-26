# 🎨 Mapa de Arquitectura del Frontend

> **Ruta base:** `frontend/`  
> **Tecnologías:** React 19 + Vite 8 + TypeScript + CSS Vanilla + Lucide Icons + Leaflet (OpenFreeMap) + Recharts  
> **Punto de Entrada:** [`frontend/src/App.tsx`](../../frontend/src/App.tsx)

---

## 🖥️ Páginas y Pantallas del Sistema

| Vista / Pantalla | Archivo | Rol de Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| **Panel del Repartidor** | [`src/pages/DeliveryDashboard.tsx`](../../frontend/src/pages/DeliveryDashboard.tsx) | `MOTORIZADO` | Órdenes disponibles, pantalla de pedido activo estilo Zaymi ("Pagar Proveedor", "Cobrar Cliente"), historial de billetera y estado de deuda. |
| **Panel de SuperAdmin** | [`src/pages/SuperAdmin.tsx`](../../frontend/src/pages/SuperAdmin.tsx) | `SUPER_ADMIN` | Gestión de restaurantes SaaS, tarifas de delivery, cortes de liquidación (cada 5h) y recarga de saldo/desbloqueo de motorizados. |
| **Punto de Venta (POS)** | [`src/pages/POS.tsx`](../../frontend/src/pages/POS.tsx) | `RESTAURANT_OWNER`, `CAJERO`, `MOZO` | Grilla de mesas, selección rápida de platos, comensales, pedidos mostrador y delivery, y facturación SRI. |
| **Cocina (KDS)** | [`src/pages/Kitchen.tsx`](../../frontend/src/pages/Kitchen.tsx) | `PRODUCCION`, `RESTAURANT_OWNER` | Monitor en tiempo real para despachar pedidos por orden de llegada con alertas audibles. |
| **Caja y Movimientos** | [`src/pages/Cash.tsx`](../../frontend/src/pages/Cash.tsx) | `CAJERO`, `RESTAURANT_OWNER` | Apertura de turnos, arqueos, egresos/gastos y conciliación de ventas. |
| **Agregador Público** | [`src/pages/Aggregator.tsx`](../../frontend/src/pages/Aggregator.tsx) | Público | Marketplace web de restaurantes afiliados con categorías y buscador. |
| **Catálogo Digital Restaurante** | [`src/pages/PublicCatalog.tsx`](../../frontend/src/pages/PublicCatalog.tsx) | Público / QR | Menú online por restaurante, cajas de rollos/variedades, combos, pedidos para entrega a domicilio o QR en mesa. |
| **Inicio y Entrada de Ubicación** | [`src/pages/Home.tsx`](../../frontend/src/pages/Home.tsx) / [`src/components/site/LocationGate.tsx`](../../frontend/src/components/site/LocationGate.tsx) | Público / Cliente | Pantalla inicial estilo Uber Eats (dirección o inicio de sesión + mapa grande interactivo con cursor GoEats) antes de mostrar locales cercanos. |
| **Para Restaurantes** | [`src/pages/ForRestaurants.tsx`](../../frontend/src/pages/ForRestaurants.tsx) | Público | Página comercial con comparativa en vivo de los 4 planes (Gratis + 3 pagos) y banner de campaña de 1 año gratis. |
| **Suscripciones y Alertas de Cupo** | [`src/components/admin/RestaurantPlansPanel.tsx`](../../frontend/src/components/admin/RestaurantPlansPanel.tsx), [`src/components/settings/PlanTab.tsx`](../../frontend/src/components/settings/PlanTab.tsx), [`src/components/QuotaAlertBanner.tsx`](../../frontend/src/components/QuotaAlertBanner.tsx) | `SUPER_ADMIN` / `RESTAURANT_OWNER` / Personal | Gestión de campaña 1 año gratis y 4 planes, consumo mensual, modo compartido/independiente por sucursal y aviso en vivo cuando faltan ≤ 10 pedidos/facturas. |
| **Facturación SRI (Ajustes)** | [`src/components/InvoicingSettings.tsx`](../../frontend/src/components/InvoicingSettings.tsx), [`src/components/settings/BranchInvoicing.tsx`](../../frontend/src/components/settings/BranchInvoicing.tsx) | `RESTAURANT_OWNER` | Datos del RUC, carga de firma `.p12`, ambiente Pruebas/Producción y numeración independiente por sucursal. |
| **Puerta de Identidad** | [`src/components/AccountGate.tsx`](../../frontend/src/components/AccountGate.tsx) | Compradores | Modal obligatorio de cédula ecuatoriana o pasaporte (sin "Más tarde"). |

---

## ⚡ Contextos Globales
- **Autenticación:** [`frontend/src/context/AuthContext.tsx`](../../frontend/src/context/AuthContext.tsx) (Gestiona usuario actual, token JWT y cierre de sesión).
- **WebSockets:** [`frontend/src/context/SocketContext.tsx`](../../frontend/src/context/SocketContext.tsx) (Conexión persistente en tiempo real para eventos de pedidos).
