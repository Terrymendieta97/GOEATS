# 🗺️ Mapa de Arquitectura del Backend

> **Ruta base:** `backend/`  
> **Framework:** Express 4.21 + TypeScript + Prisma ORM 6.19 + Socket.io 4.8  
> **Punto de Entrada:** [`backend/src/index.ts`](../../backend/src/index.ts)

---

## 🗄️ Esquema de Base de Datos (Prisma)
- **Archivo:** [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma)
- **Entidades Clave:**
  - `User`: Usuarios del sistema (con roles `SUPER_ADMIN`, `RESTAURANT_OWNER`, `CAJERO`, `PRODUCCION`, `MOZO`, `CUSTOMER`, `MOTORIZADO`). Contiene `walletBalance` y `maxDebtLimit`.
  - `Restaurant`: Restaurantes multi-tenant. El local recibe el 100 % de la comida; `deliveryCommissionPercentage` queda solo como historial.
  - `Order`: Pedidos unificados (Dine-in, Takeout, Delivery). Contiene `shippingCost`, `deliveryDriverId`, y estados `PENDING`, `PREPARING`, `READY`, `DELIVERING`, `DELIVERED`.
  - `WalletTransaction`: Registro contable de abonos, deducciones de comisiones y pagos a motorizados.
  - `DeliveryRate`: Tarifas dinámicas de envío base, costo por km y bonos para motorizados.
  - `Issuer` e `Invoice`: Emisor SRI por local central (con `establecimiento`, `puntoEmision` y `direccion` propios por sucursal), firma `.p12` cifrada, cola de reintentos y PDF RIDE.
  - `RestaurantPlanTier` y `PlatformSetting`: 4 niveles de planes por pedidos completados y facturas mensuales (`FREE`, `BASIC`, `GROWTH`, `UNLIMITED`), campaña de lanzamiento de 1 año gratis por fecha límite y modo compartido o independiente en sucursales (`Restaurant.independentPlan`).

---

## 🛣️ Módulos y Rutas de la API

| Módulo | Directorio | Archivo Rutas | Archivo Controlador | Funcionalidad |
| :--- | :--- | :--- | :--- | :--- |
| **Delivery / Repartidores** | `src/modules/delivery/` | [`delivery.routes.ts`](../../backend/src/modules/delivery/delivery.routes.ts) | [`delivery.controller.ts`](../../backend/src/modules/delivery/delivery.controller.ts) | Aceptar pedidos, finalizar, cálculo de deuda antifraude, liquidaciones y tarifas. |
| **Órdenes** | `src/modules/orders/` | [`orders.routes.ts`](../../backend/src/modules/orders/orders.routes.ts) | [`orders.controller.ts`](../../backend/src/modules/orders/orders.controller.ts) | Creación de pedidos POS/Delivery, cambio de estados y websockets. |
| **Restaurantes** | `src/modules/restaurants/` | [`restaurants.routes.ts`](../../backend/src/modules/restaurants/restaurants.routes.ts) | [`restaurants.controller.ts`](../../backend/src/modules/restaurants/restaurants.controller.ts) | CRUD de restaurantes, configuración de comisión y catálogo público. |
| **Caja y Sesiones** | `src/modules/cash/` | [`cash.routes.ts`](../../backend/src/modules/cash/cash.routes.ts) | [`cash.controller.ts`](../../backend/src/modules/cash/cash.controller.ts) | Apertura/cierre de cajas físicas, ingresos y egresos. |
| **Ventas y SRI** | `src/modules/sales/` | [`sales.routes.ts`](../../backend/src/modules/sales/sales.routes.ts) | [`sales.controller.ts`](../../backend/src/modules/sales/sales.controller.ts) | Emisión de comprobantes electrónicos, firma digital XAdES-BES y RIDE PDF. |
| **Cocina (KDS)** | `src/modules/kitchen/` | [`kitchen.routes.ts`](../../backend/src/modules/kitchen/kitchen.routes.ts) | [`kitchen.controller.ts`](../../backend/src/modules/kitchen/kitchen.controller.ts) | Pantalla de cocina con estados PENDING, PREPARING, READY. |
| **Facturación (Emisor)** | `src/modules/billing/` | [`billing.routes.ts`](../../backend/src/modules/billing/billing.routes.ts) | [`billing.controller.ts`](../../backend/src/modules/billing/billing.controller.ts) | Configuración de RUC, firma `.p12` cifrada, numeración por sucursal y cola de envío al SRI (`invoiceQueue.ts`). |
| **Planes y Cupos SaaS** | `src/modules/restaurant-plan/` | [`restaurantPlan.routes.ts`](../../backend/src/modules/restaurant-plan/restaurantPlan.routes.ts) | [`restaurantPlan.service.ts`](../../backend/src/modules/restaurant-plan/restaurantPlan.service.ts) / [`usage.service.ts`](../../backend/src/modules/restaurant-plan/usage.service.ts) | 4 planes por pedidos/facturas mensuales, campaña 1 año gratis, sucursales compartidas/independientes y evento Socket.io `plan-usage-updated`. |

---

## 🔒 Middlewares
- **Autenticación:** [`backend/src/middlewares/auth.ts`](../../backend/src/middlewares/auth.ts) (Valida JWT y carga `req.user`).
- **Aislamiento Multi-Tenant:** [`backend/src/middlewares/tenant.ts`](../../backend/src/middlewares/tenant.ts) (Inyecta `req.restaurantId`).
- **Control de Roles (RBAC):** [`backend/src/middlewares/rbac.ts`](../../backend/src/middlewares/rbac.ts) (Autorización por roles).
