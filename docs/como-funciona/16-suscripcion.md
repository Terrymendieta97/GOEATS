# Suscripción

> **Borrador.** Falta que Joseph lo compare con la pantalla, lo reescriba con sus palabras y llene "Cómo lo probé".

## 1. Para qué sirve

El restaurante paga por usar GoEats, por mes o por año. **No hay comisión por pedido.** Hay una etapa gratis al principio, y si el pago vence y pasan unos días de espera, el local se suspende hasta que pague.

## 2. Quién la usa

| Persona | Qué hace |
|---|---|
| Administrador (GoEats) | Pone los precios, la promoción, la etapa gratis y los días de espera. Ve quién está gratis, al día, vencido o suspendido, y puede regalar días |
| Dueño | Ve hasta cuándo está al día, paga y revisa sus pagos. Decide si una sucursal paga aparte |
| Encargado, cajero, mesero, cocina | Nada. Si el local se suspende, ven el aviso de que hay que pagar |

## 3. Cómo funciona, paso a paso

### Las etapas de un local

1. **Gratis.** Al aprobarse, el local entra en la etapa gratis. Puede ser sin fecha de fin, hasta una fecha igual para todos, o una cantidad de meses desde su aprobación.
2. **Al día.** Pagó, y tiene tiempo por delante. El tiempo pagado va siempre **después** del gratis, así que nunca se pierde.
3. **Vencido.** Se acabó el tiempo. Todavía funciona, durante los días de espera.
4. **Suspendido.** Pasaron los días de espera sin pagar. El local se apaga hasta que pague.

### El pago

- El dueño paga con PayPhone o por transferencia, por mes o por año.
- **No se renueva solo** ni se guarda la tarjeta.
- **Pagar antes suma tiempo:** el nuevo va encima de lo que queda.
- El cobro es el mismo día del mes (si pagó un 31, el mes que no tiene 31 cobra el último día).

### Los topes de cada mes

Aparte del tiempo, cada plan tiene un tope de **pedidos completados** y de **facturas electrónicas** al mes (hora de Ecuador):

| Plan | Al mes | Pedidos y facturas |
|---|---|---|
| Gratis | $0 | 100 y 100 |
| Básico | $12 / $120 al año | 300 y 300 |
| Crecimiento | $25 / $250 al año | 800 y 800 |
| Ilimitado | $45 / $450 al año | Sin tope |

- Solo cuentan los **pedidos aprobados y terminados** y las **facturas emitidas**. Los pendientes, cancelados o rechazados no gastan cupo. Los reintentos al SRI no cuentan doble.
- Cuando faltan 10 o menos, sale un aviso en vivo con un botón para subir de plan.
- Al llegar al tope de pedidos, uno nuevo responde `402`; los que están en curso terminan igual. Al tope de facturas, la caja puede seguir vendiendo con nota de venta.

### Las sucursales

Por defecto una sucursal **comparte** el plan, el tiempo y el cupo de su central. El dueño puede ponerla como **plan independiente**, y entonces paga y cuenta aparte.

## 4. Reglas

- **No hay comisión por pedido:** el restaurante recibe el 100 % de la comida.
- **Al cambiar la etapa gratis,** un local que estaba gratis tiene por lo menos 7 días de aviso.
- **El tiempo pagado no se pierde** aunque cambien los precios o la etapa gratis.
- **La suspensión es a las 5:00 de Ecuador,** nunca en medio de un servicio.
- **No se suspende** mientras haya un pedido en curso (espera hasta 24 horas) ni mientras haya un pago en revisión.
- **Un local suspendido por falta de pago** (`PLAN_PAUSED`) es distinto de uno bloqueado a mano por el administrador (`SUSPENDED`): ver el documento 15.
- **GoEats no emite la factura** de la suscripción: eso lo define el equipo con el contador.

## 5. Por dentro

| Parte | Archivos |
|---|---|
| Reglas de tiempo (gratis, pago, pausa) | `backend/src/modules/restaurant-plan/planRules.ts` |
| Reglas de los topes del mes | `backend/src/modules/restaurant-plan/usageRules.ts` y `usage.service.ts` |
| Cobro, suspensión y avisos | `backend/src/modules/restaurant-plan/restaurantPlan.service.ts` |
| Rutas | `/api/restaurant-plan` |
| Corte de un local suspendido | `backend/src/middlewares/auth.ts` (respuesta `402 PLAN_PAUSED`) |
| Pantallas | `frontend/src/components/settings/PlanTab.tsx`, `PlanGate.tsx`, `admin/RestaurantPlansPanel.tsx` y `QuotaAlertBanner.tsx` |
| Tablas | Columnas de `Restaurant` y `PlatformSetting`, y `RestaurantPlanTier` |
| Pruebas | `backend/tests/unit/restaurantPlan.test.ts`, `usageRules.test.ts`, y `backend/tests/api/suscripcion.test.mjs` |

## 6. Si algo sale mal

| Qué pasa | Qué hace el sistema |
|---|---|
| El pago vence | El local sigue funcionando los días de espera |
| Pasan los días de espera | Se suspende a las 5:00, si no hay un pedido en curso |
| Hay un comprobante en revisión | No se suspende hasta que se decida |
| Un local nuevo quiere pagar lo que no debe | Se rechaza: todavía es gratis |
| El local está suspendido | Solo se ve la pantalla de pago; al aprobarse, se abre solo |

## 7. Cómo lo probé

_Lo llena Joseph: fecha, cuenta usada, pasos y resultado._

**Comprobado en vivo (28/12/2026).** Entré como dueño a Ajustes → Suscripción y vi la etapa del local, hasta cuándo está al día y el cupo del mes ("Pedidos completados este mes: 1", que contó la venta que hice). Las cifras coinciden con lo que dice este documento.

Falta probar como administrador: regalar unos días y ver que cambia la fecha, y cambiar la etapa gratis a una fecha para ver el aviso de 7 días.

- [x] Ver en Ajustes hasta cuándo está al día el local de prueba
- [ ] Como administrador, regalar unos días y ver que cambia la fecha
- [ ] Como administrador, cambiar la etapa gratis a una fecha y ver el aviso de 7 días
- [ ] Ver el aviso de cupo cuando quedan pocos pedidos

## 8. Lo que comprobé con pruebas

El 28/12/2026, en la base de pruebas. Las reglas de tiempo y los topes tienen sus pruebas de unidad, y `suscripcion.test.mjs` comprueba el pago, la espera y la suspensión. Pasan.

Puntos confirmados:
- Un local nuevo entra gratis y no puede pagar lo que no debe.
- Vencido no se suspende hasta que pasan los días de espera; después sí, y pagar lo vuelve a abrir.
- Con un comprobante en revisión no se suspende.
- Un pedido en curso retrasa la suspensión un día.
- Un solo pago cubre la central y sus sucursales, y el tiempo se reparte.

## 9. Dudas o cosas pendientes

1. **GoEats no emite la factura de la suscripción.** Hay que definirlo con el contador antes de cobrar de verdad.
2. **Falta cuenta de PayPhone Business y cuenta bancaria** de GoEats para recibir los pagos.
3. **Falta confirmar con Google y Apple** si aceptan este pago dentro de la app GoEats Socios.
4. **Falta probar el cobro con PayPhone real;** en las pruebas es simulado.
