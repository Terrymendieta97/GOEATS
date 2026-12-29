# Plus y promociones

## 1. Para qué sirve

Cada local pone platos en promoción para atraer clientes, con un precio para todos y otro menor para clientes Plus.
GoEats Plus es un plan que paga el cliente: su envío cuesta $0 y paga menos en esos platos.

## 2. Quién la usa

| Quién | Qué puede hacer | Qué no puede |
|---|---|---|
| Cliente | Ver las promociones, comprar, renovar y cancelar Plus | Activar Plus sin pagar |
| Dueño y motorizado | Lo mismo, porque también piden comida con su cuenta | Pagar Plus junto con la suscripción del local o las recargas: van aparte |
| Dueño y encargado, en Menú | Poner, cambiar y quitar la promoción de un plato | Poner un precio Plus igual o mayor que el de promoción |
| Caja | Aplicar el precio Plus a una cuenta con la cédula o el pasaporte del cliente | Aplicarlo a quien no tiene Plus activo |
| Administrador | Cambiar los planes y el mínimo de promociones, aprobar transferencias, dar o quitar Plus | — |

Encargado, mesero, cocina y caja usan cuentas del local. Con ellas no se compra Plus.

## 3. Cómo funciona, paso a paso

**El local pone una promoción**

1. En Menú, el dueño toca el lápiz junto al precio de un plato.
2. Escribe el precio de promoción, el precio para Plus y hasta qué día vale.
3. La promoción termina sola al final de ese día, y el plato vuelve a su precio normal.

Ejemplo inventado: un plato de $8.00 en promoción a $6.00, y a $5.00 con Plus.

| Quién compra | Paga |
|---|---|
| Cliente sin Plus | $6.00. Además ve "Con Plus $5.00" |
| Cliente con Plus | $5.00 |
| Cualquiera, al terminar la promoción | $8.00 |

**El cliente compra Plus**

1. Abre `/plus` o Mis pedidos y elige un plan.
2. Paga con tarjeta o por transferencia.
3. **Con tarjeta:** se abre PayPhone en otra ventana. Plus se activa cuando PayPhone le confirma el pago al servidor.
4. **Por transferencia:** sube la foto del comprobante. Plus se activa cuando el administrador lo aprueba.
5. La pantalla se actualiza sola.

**El cliente pide con Plus**

1. La carta ya le muestra sus precios.
2. A domicilio, el envío dice "Gratis con Plus".
3. GoEats le paga al motorizado el envío completo y un bono, en su saldo.

**Cupones y campañas**

| | Promoción | Cupón |
|---|---|---|
| Dónde está | En el precio del plato | En el total del pedido |
| Quién lo recibe | Todos, y más barato con Plus | Quien lo aplica |
| Se juntan | No: el cupón se salta los platos en promoción | Se puede usar en el mismo pedido, sobre los otros platos |

1. El dueño o el encargado crea el cupón en Ajustes, Cupones. **Público:** sale en la carta. **Secreto:** solo sirve con el código o el enlace.
2. El administrador crea **campañas** de GoEats. Cada local decide si participa, y el descuento lo pone el local.
3. Participar en campañas y tener cupones públicos hace que el local salga más arriba en la lista y en Recomendados.

**En la caja del local**

1. Si la cuenta tiene platos en promoción, aparece el botón "Cliente Plus".
2. Caja escribe la cédula o el pasaporte.
3. El servidor revisa que tenga Plus y baja el precio solo de esos platos.

## 4. Reglas

| Regla | Por qué |
|---|---|
| El precio de promoción es menor que el normal, y el de Plus es menor que el de promoción | Plus siempre tiene que dar algo mejor |
| Una promoción necesita fecha de fin, de hasta 90 días | Para que el dueño la revise |
| El precio lo pone el servidor | Nadie puede cambiarlo desde su aparato |
| Cada local debe tener un mínimo de platos en promoción. Empieza en 1 y el administrador lo cambia, de 1 a 20 | Regla de GoEats para todos los locales |
| Cuentan platos, no tamaños, y solo con los dos precios y fecha vigente | Un plato con dos tamaños en promoción es uno |
| Un local nuevo no sale en la lista hasta cumplir el mínimo. Después ya no se quita | Entra con algo que ofrecer, y no desaparece por olvidar renovar |
| Plus dura lo que dice el plan: 1, 3, 6 o 12 meses. No se renueva solo | Se paga una vez por periodo |
| Renovar antes suma el tiempo nuevo al que queda | No se pierden días |
| Solo puede haber una solicitud de Plus en revisión | Para no enviar dos veces el mismo comprobante |
| El pedido guarda si el cliente era Plus al pedir | Si Plus vence antes de entregar, el motorizado cobra igual |
| Un cupón no descuenta platos en promoción, el regalo de cumpleaños ni el envío | No se suman dos descuentos, y el envío es del motorizado |
| Un cupón puede tener fechas, días, horas, pedido mínimo, tope y límite de usos | El local decide cuánto regala y cuándo |
| Cada campaña suma 25 puntos para salir más arriba. Cada cupón público propio suma 8, hasta 16 | Premia a los locales que ofrecen descuentos |
| Tomar un pedido Plus no le cuesta al motorizado | Ese envío lo paga GoEats |

Los precios de los planes y el bono los pone el administrador. Por eso no se escriben aquí.

## 5. Por dentro

| Acción | Pantalla | Ruta | Función del servidor |
|---|---|---|---|
| Ver los planes sin cuenta | `pages/PlusPromo.tsx` | `GET /api/site/terms` | `getTerms` |
| Pagar con tarjeta | `components/PlusCheckout.tsx` | `POST /api/payments` | `startPayment` |
| Enviar un comprobante | `components/PlusCheckout.tsx` | `POST /api/saas/purchase` | `submitSaaSOrder` |
| Ver mis compras y hasta cuándo vale | `pages/CustomerDashboard.tsx` | `GET /api/saas/my` | `getMySaaSOrders` |
| Cancelar mi Plus | `pages/CustomerDashboard.tsx` | `POST /api/orders/customer/toggle-plus` | `togglePlusSubscription` |
| Aprobar una transferencia | `pages/SuperAdmin.tsx` | `POST /api/saas/orders/:id/approve` | `approveSaaSOrder` |
| Dar o quitar Plus | `pages/SuperAdmin.tsx` | `POST /api/saas/customers/:id/toggle-plus` | `toggleCustomerPlus` |
| Poner una promoción | `pages/Menu.tsx` | `PUT /api/menu/variants/:id` | `updateVariant` |
| Ver si al local le falta promoción | `components/PromoNotice.tsx` | `GET /api/promotions/mine` | `getPromoStatus` |
| Cambiar el mínimo | `components/admin/PromotionsPanel.tsx` | `PUT /api/promotions/settings` | `setMinPromoDishes` |
| Crear un cupón | `components/settings/CouponsTab.tsx` | `POST /api/coupons` | `createRestaurantCoupon` |
| Participar en una campaña | `components/settings/CouponsTab.tsx` | `POST /api/coupons/campaigns/:id/participate` | `participateInCampaign` |
| Crear una campaña | `components/admin/AdminCouponsTab.tsx` | `POST /api/coupons/admin` | `createAdminCoupon` |
| Precio Plus en caja | `pages/POS.tsx` | `POST /api/orders/:id/plus` | `applyPlusPrices` |

**Reglas en el servidor** (`backend/src/`)

- `utils/promotions.ts`: `getEffectivePrice` decide qué precio paga cada uno. `readPromo` revisa lo que escribe el dueño.
- `utils/plus.ts`: `getPlusEnd` calcula hasta cuándo vale. `hasPlus` lo apaga si ya venció. También se revisa cada hora.
- `modules/promotions/promotions.service.ts`: el mínimo, la entrada de los locales nuevos y los correos de aviso.
- `modules/payments/payments.service.ts`: confirma con PayPhone y activa una sola vez.
- `modules/coupons/couponCalc.ts`: las reglas del cupón (`evaluateCoupon`) y los puntos para salir más arriba (`computeVisibilityBoost`).
- `modules/delivery/deliveryMoney.ts`: lo que gana el motorizado en un pedido Plus.

En la web, `components/PlusSync.tsx` avisa a las pantallas del cliente cuando Plus se activa o termina.

**Tablas**

- `MenuItemVariant`: `promoPrice`, `plusPromoPrice` y `promoEndsAt`.
- `User.isPlus`: si tiene Plus ahora.
- `SaaSPlan`: los planes. `SaaSOrder`: cada compra. `PaymentIntent`: cada intento con tarjeta.
- `PlatformSetting.minPromoDishes`: el mínimo. `Restaurant.needsFirstPromo`: el local nuevo que aún no entra en la lista.
- `Order.isPlusOrder`: si el pedido fue Plus.
- `Coupon`, `CouponParticipation` y `CouponRedemption`: el cupón o la campaña, los locales que participan y cada uso.

**Pruebas**

- API: `backend/tests/api/promo.test.mjs`, `pago.test.mjs` y `cupones.test.mjs`.
- Unitarias del servidor: `backend/tests/unit/promotions.test.ts`, `deliveryMoney.test.ts` y `couponCalc.test.ts`.
- Unitaria de la web: `frontend/tests/site.test.mjs`, para la calculadora de ahorro.

## 6. Si algo sale mal

| Qué pasa | Qué hace el sistema |
|---|---|
| Falta el precio Plus o no es menor | No guarda la promoción y dice por qué |
| La promoción está por terminar o ya terminó | Avisa al dueño en su pantalla. Si el correo está configurado, escribe 3 días antes y al terminar |
| El cliente cierra o cancela PayPhone | No se activa nada y puede intentar otra vez |
| PayPhone no responde | El servidor vuelve a preguntar solo. Si sigue la duda, lo revisa el administrador |
| PayPhone confirma otro valor | No activa Plus y lo deja para el administrador |
| El precio del plan cambió con la página abierta | Con tarjeta, no abre el pago y pide revisar el precio nuevo |
| Envía otro comprobante mientras espera | Dice que ya tiene una solicitud en revisión |
| La promoción o Plus termina mientras el cliente revisa su pedido | No guarda el pedido. Muestra el total nuevo y pide confirmarlo |
| El cupón no se puede usar | Dice el motivo: no existe, venció, ya se usó o falta para el mínimo |
| Plus vence | La cuenta vuelve a los precios normales. Con el correo configurado, avisa 3 días antes |
| La cédula en caja no tiene Plus | Lo dice y no cambia ningún precio |

## 7. Dudas o errores

Los dos primeros se comprobaron el 26 de diciembre de 2026 con las funciones del servidor, en una base desechable.

- **Error comprobado, nivel por confirmar:** el Plus que da el administrador se apaga solo si el cliente ya tuvo un plan que venció. `utils/plus.ts` dice que el Plus dado a mano no tiene fin, pero la fecha se calcula con sus compras viejas. A quien nunca compró no le pasa.
- **Error comprobado, nivel por confirmar:** al cancelar, la pantalla dice que el tiempo pagado se pierde. Pero si el cliente vuelve a comprar, ese tiempo se suma. En la prueba canceló un plan anual con 11 meses por delante, compró uno mensual y quedó con un año. Preguntar a Deyvi cuál de las dos es la regla.
- **Corregido:** si la promoción terminaba mientras el cliente revisaba su pedido, se guardaba otro total. Ver `docs/REVISION_6.1_JANNETH.md`, error 1.
- **Corregido:** la tabla de `/plus` salía cortada en el celular. Ver `docs/REVISION_6.2_JANNETH.md`, error 1.
- **Para confirmar con Deyvi:** el periodo de un plan es texto libre. El servidor y la página lo leen con reglas distintas: con "semestral", el servidor da 6 meses y la página lo muestra como 1. Con los textos de hoy (mes, 6 meses, año) coinciden.
- **Para confirmar con Deyvi:** en Mis pedidos, el plan semestral promete "soporte VIP". No encontré esa función en el código. Es un texto que cambia el administrador.
