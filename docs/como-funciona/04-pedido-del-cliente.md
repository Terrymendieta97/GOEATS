# Pedido del cliente

## 1. Para qué sirve

Lleva al cliente desde el carrito hasta tener su comida: en su casa, retirando en el local o en la mesa.
El local recibe el pedido al instante, y el cliente ve cómo avanza.

## 2. Quién la usa

| Quién | Qué hace en el pedido | Qué no puede |
|---|---|---|
| Cliente | Pide, sigue su pedido y lo cancela antes de que lo acepten | Cancelarlo después: debe llamar al local |
| Persona en la mesa | Pide sin crear cuenta, con el QR | Pedir sin la clave del QR |
| Caja o dueño | Acepta el pedido, revisa la transferencia y cobra | Cerrar un domicilio: lo cierra el motorizado |
| Cocina | Marca el pedido como listo | Aceptarlo o cobrarlo |
| Motorizado | Lo toma, lo retira y lo entrega con el código | Entregarlo con un código equivocado |

Dueños y motorizados también pueden pedir con su cuenta. Caja, mesero y cocina no.

## 3. Cómo funciona, paso a paso

**A domicilio y para llevar**

1. **Pedido:** revisa platos, cantidades, ingredientes que quita y notas.
2. **Entrega:** elige a domicilio o retirar. Aquí se le pide entrar con su cuenta, y sus platos se conservan. Escribe nombre y teléfono; a domicilio, también elige la ubicación.
3. **Pago:** elige efectivo, transferencia o tarjeta. Con transferencia ve el banco, la cuenta, el titular, la cédula o RUC y el código QR del local, si lo tiene, y sube la foto del comprobante.
4. **Revisar:** ve todo junto, con un botón **Cambiar** en cada parte, y toca **Confirmar pedido**.

**Qué pasa después**

| Paso | Domicilio | Para llevar | Estado en la base |
|---|---|---|---|
| 1 | Espera que el local lo acepte | Igual | `PENDING` |
| 2 | Cocina lo prepara | Igual | `PREPARING` |
| 3 | Está listo y se ofrece a los motorizados | Está listo para retirar | `READY` |
| 4 | Un motorizado lo toma | — | `DELIVERING` |
| 5 | El cliente da su código y lo recibe | Paga en caja y lo retira | `DELIVERED` |

El local puede elegir que los pedidos en efectivo se acepten solos. Entonces pasan directo a cocina.

**En la mesa, con el QR**

1. Escanea el código. La página ya sabe qué mesa es.
2. Elige sus platos. Solo hay dos pasos: **Pedido** y **Revisar**.
3. Toca **Enviar a cocina**. No necesita cuenta ni elige forma de pago.
4. Si alguien más pide desde la misma mesa, sus platos se suman a la misma cuenta.
5. Desde ahí puede llamar al mesero, si el local lo activó, y pedir la cuenta.

Si el local cobra antes de cocinar, el pedido de la mesa espera a que se pague en caja. Si el dueño eligió "Solo ver el menú", la mesa ve la carta y el pedido lo toma el mesero.

**Usar un cupón**

Solo a domicilio o para llevar. En la mesa no se puede desde el celular.

1. En el resumen del pedido está el cuadro **Cupón de descuento**.
2. Si el local tiene cupones públicos, sale un botón por cada uno, como **Aplicar ARTESANAL3 (-$3.00)**. Se aplica con un toque.
3. Si es un código secreto, lo escribe y toca **Aplicar**.
4. El resumen muestra cuánto se descuenta y el total nuevo.
5. Con **Quitar**, el total vuelve a ser el de antes.

Si cambia el carrito, la página vuelve a revisar el cupón. Si ya no llega al mínimo, lo quita y dice cuánto falta.

**Agregar platos a un pedido ya hecho**

- A domicilio: solo en efectivo y antes de que el local lo acepte.
- Para llevar: solo en efectivo, sin pagar y sin entregar.
- En la mesa: mientras la cuenta siga abierta.

Si ya no se puede, la página ofrece hacer un pedido aparte.

## 4. Reglas

| Regla | Por qué |
|---|---|
| El cliente paga el envío al motorizado. El local recibe toda la comida | Regla del negocio. No hay comisión ni propinas |
| El total lo calcula el servidor | Los precios del navegador no cuentan |
| Domicilio y para llevar piden cuenta. La mesa no | El local y el motorizado necesitan saber a quién atienden |
| A domicilio hace falta el punto en el mapa y estar a 10 km o menos | El motorizado tiene que poder llegar |
| Con el local cerrado no se pide a domicilio ni para llevar | Nadie lo prepararía. En la mesa no se revisa, porque el personal ya atiende |
| No se puede saltar un paso | Ningún pedido llega incompleto |
| El mismo pedido enviado dos veces en 8 segundos se guarda una vez | Evita duplicados por doble toque |
| Un domicilio se cierra con un código de 4 números que ve el cliente | Prueba que llegó a la persona correcta |
| Una transferencia espera a que la caja revise el comprobante | Una foto no prueba que el dinero llegó |
| Un cupón por pedido. No baja el envío ni descuenta los platos en promoción | El envío es del motorizado, y la promoción ya es un descuento |
| El pedido mínimo del cupón cuenta solo los platos sin promoción | Son los únicos que se descuentan |
| El servidor vuelve a revisar el cupón al confirmar | Pudo vencer o agotarse mientras el cliente revisaba |
| Si el pedido se cancela, el cliente recupera su cupón. Si no salió a recibirlo, no | No pierde el cupón por algo que no se entregó |
| Con alcohol, el cliente confirma que tiene 18 años o más | El pedido avisa que se pida la cédula |
| La clave del QR se guarda 8 horas en el celular | Para que no se pida días después desde la casa |

**Tarjeta:** cada local cobra con su propia cuenta de PayPhone. Si no la activó, la opción dice "Este local aún no activa PayPhone." y no se puede elegir. Si la activó, el botón final dice **Pagar con PayPhone**: se paga solo la comida, sin recargo, y el envío se paga en efectivo al motorizado. El pedido no entra a cocina hasta que PayPhone confirma.

**Tiempos**

| Situación | Cuánto | Qué pasa |
|---|---|---|
| El local no acepta | 5 minutos | Se le avisa al local |
| El local no acepta | 15 minutos | El pedido se cancela solo |
| Listo, sin motorizado | 1 minuto | Se ofrece a todos, no solo a los cercanos |
| Listo, sin motorizado | 10 minutos | Se avisa al local y al cliente |
| Listo, sin motorizado | 60 minutos | Se cancela solo |
| Aceptado, pero nunca queda listo | 3 horas | Se cancela solo. Si es para llevar y ya se cobró, se da por entregado |
| Carrito guardado sin pedir | 4 horas | Se borra del aparato |

## 5. Por dentro

| Acción | Pantalla | Ruta | Función del servidor |
|---|---|---|---|
| Enviar el pedido o agregar platos | `pages/PublicCatalog.tsx` | `POST /api/restaurants/public/catalog/:slug/order` | `createPublicOrder` |
| Revisar un cupón | `pages/PublicCatalog.tsx` | `POST /api/coupons/validate` | `validateCouponEndpoint` |
| Llamar al mesero o pedir la cuenta | `pages/PublicCatalog.tsx`, con los botones de `components/TableService.tsx` | `POST /api/restaurants/public/catalog/:slug/call-waiter` | `callWaiterFromTable` |
| Seguir el pedido de la mesa | `pages/PublicCatalog.tsx` | `GET /api/restaurants/public/catalog/:slug/order-status/:orderId` | `getTableOrderStatus` |
| Ver mis pedidos | `pages/CustomerDashboard.tsx` | `GET /api/orders/customer/my-orders` | `getMyOrders` |
| Cancelar | `pages/CustomerDashboard.tsx` | `POST /api/orders/customer/:id/cancel` | `cancelMyOrder` |
| Aceptar o marcar listo | `pages/Orders.tsx`, `pages/Kitchen.tsx` | `PUT /api/orders/:id/status` | `updateOrderStatus` |
| Tomar el domicilio | `pages/DeliveryDashboard.tsx` | `POST /api/delivery/take/:id` | `takeOrder` |
| Entregar con el código | `pages/DeliveryDashboard.tsx` | `POST /api/delivery/complete/:id` | `completeDelivery` |

**Piezas de la web** (`frontend/src/`)

- `utils/checkoutSteps.ts`: los pasos y su orden.
- `components/checkout/AddressPicker.tsx` y `PaymentPicker.tsx`: ubicación y forma de pago.
- `utils/tableKey.ts`: guarda la clave del QR.
- `utils/orderMoney.ts`: separa lo del local y lo del motorizado.

**Servidor** (`backend/src/`)

- `modules/restaurants/restaurants.controller.ts`: crea el pedido del cliente.
- `utils/orderRules.ts`: qué cambio de estado se permite y a quién.
- `utils/orderDedup.ts`: evita pedidos repetidos.
- `modules/coupons/couponCalc.ts`: las reglas del cupón y cuánto descuenta. La función principal es `evaluateCoupon`.
- `utils/tableQrKey.ts`: revisa la clave de la mesa.
- `modules/orders/acceptanceWatcher.ts`, `modules/orders/staleOrders.ts` y `modules/delivery/dispatch.ts`: los tiempos.

**Tablas**

- `Order`: el pedido, con tipo, estado, total, envío, pago y código de entrega.
- `OrderItem`: cada plato, con cantidad, precio y lo que se eligió.
- `Table` y `TableQrKey`: la mesa y la clave de su QR.
- `Coupon` y `CouponRedemption`: el cupón y cada vez que se usó. El pedido guarda `couponCode` y `couponDiscount`.

**Avisos en vivo:** el servidor avisa por Socket.io a caja y cocina cuando entra un pedido, y al cliente cuando cambia de estado. Nadie tiene que recargar.

**Pruebas:** en `backend/tests/api/`, `pedidos.test.mjs`, `mesa.test.mjs`, `domicilio.test.mjs`, `grupo.test.mjs`, `rastreo.test.mjs` y `cupones.test.mjs`. En `backend/tests/unit/`, `couponCalc.test.ts`.

## 6. Si algo sale mal

| Qué pasa | Qué hace el sistema |
|---|---|
| Falta un dato | Lleva al paso donde falta y lo dice |
| Un plato se agota antes de confirmar | Lo quita del carrito y avisa |
| El código del cupón no existe | "No encontramos ese código de cupón." |
| El cupón venció | "Este cupón ya venció." |
| Ya lo usó | "Ya usaste este cupón el máximo de veces permitido." |
| No llega al mínimo | Dice cuánto se necesita en platos sin promoción y cuánto falta |
| Todos los platos están en promoción | "Este cupón solo aplica a productos que no están en promoción." |
| Prueba muchos códigos equivocados seguidos | Le pide esperar unos minutos |
| Toca confirmar dos veces | Guarda uno solo |
| Se corta la señal en el seguimiento | Deja lo último que se sabía y se pone al día al volver |
| El QR es viejo o le cambiaron la clave | Pide escanear otra vez y deja solo el menú |
| El cliente cancela a tiempo un pago por transferencia | Queda marcado para que el local devuelva el dinero |
| El código de entrega no coincide | No deja cerrar el pedido |
| Quiere cancelar cuando ya lo aceptaron | Le pide llamar al local |

## 7. Dudas o errores

- **Corregido:** al pagar por transferencia no salían el banco, la cédula ni el QR del local. Ver `docs/CAMBIOS_JANNETH.md`.
- **Sin probar:** el pago con PayPhone. Se leyó en el código; hace falta una cuenta de pruebas.
- **Corregido:** si una promoción terminaba mientras el cliente estaba en Revisar, se guardaba un total distinto al que vio. Ahora el pedido no se guarda: la página muestra el total nuevo y pide confirmarlo. Ver `docs/REVISION_6.1_JANNETH.md`, error 1.
- **Corregido:** la página del pedido no cambiaba sola a "en camino" cuando el motorizado retiraba la comida. Ahora sí. Ver `docs/REVISION_6.1_JANNETH.md`, error 2.
- **Por corregir al unir:** con un cupón, la página manda el total sin el descuento y el servidor no guarda el pedido. Lo encontró la revisión del equipo el 28 de diciembre de 2026. El arreglo está listo y se pone junto con los cambios del equipo.
- **Corregido:** un pedido entregado seguía diciendo "Total a pagar". Ahora dice "Total pagado".
- **Límite conocido:** quien tenga una foto del QR de una mesa puede pedir desde fuera, hasta que el dueño cambie el código.
- **Dos celulares en la misma mesa:** Janneth hizo la prueba el 26 de diciembre de 2026, en la mesa 1 y por el wifi local. En la base hay dos envíos con menos de 2 segundos de diferencia y una sola cuenta: 5 líneas, 6 platos, total $56.20. La suma de los platos coincide con el total.
- **Para confirmar con Deyvi:** la cuenta de la mesa no dice quién pidió cada plato. Solo guarda el nombre de la primera persona. Preguntar si es lo que se quiere.
