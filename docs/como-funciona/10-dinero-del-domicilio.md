# Dinero del domicilio

> **Borrador.** Falta que Joseph lo compare con la pantalla, lo reescriba con sus palabras y llene "Cómo lo probé".

## 1. Para qué sirve

Decide quién paga a quién en cada entrega. El restaurante recibe toda la comida, el motorizado cobra el envío y GoEats le cobra un cargo pequeño por tomar el pedido.

## 2. Quién la usa

| Persona | Qué puede hacer | Qué no |
|---|---|---|
| Cliente | Paga la comida en efectivo, o en línea antes de recibir. Paga el envío al motorizado, en la puerta | No cambia el precio del envío: lo calcula el servidor |
| Motorizado | Toma, retira y entrega pedidos. Ve su billetera | No toma pedidos sin saldo para el cargo, ni uno que hizo él mismo |
| Restaurante | Recibe el 100 % de la comida | No cobra el envío. No cancela cuando el motorizado ya retiró |
| Administrador | Recarga, liquida, cambia tarifas, asigna pedidos y revisa entregas sin código | El sistema le avisa si un saldo no cuadra, pero no lo corrige solo |

## 3. Cómo funciona, paso a paso

1. **El cliente pide.** El servidor calcula el envío: precio base + precio por km × distancia en línea recta. Con $1,00 de base y $0,50 por km, a 3 km son $2,50.
2. **La cocina lo marca listo.** Durante 1 minuto solo lo ven los motorizados cercanos (5 km en la tarifa de prueba). Después, todos.
3. **El motorizado lo toma.** Se le descuenta el cargo ($0,50) y quedan fijos dos valores: lo que paga en el local y lo que gana.
4. **Retira la comida y toca "Empezar traslado".** Si es en efectivo, paga la comida en el local y ese dinero entra en la caja del restaurante.
5. **Entrega.** Cobra al cliente lo que falta y escribe el código que el cliente ve en su pantalla.
6. **El sistema cierra el pedido.** Crea la venta, sin el envío, y mueve la billetera solo si hace falta.

### Ejemplo: $20 de comida, envío de $2,50 y bono Plus de $0,50

| Pago | Cliente paga al local | Motorizado paga al local | Motorizado cobra al cliente | Motorizado gana | Cargo por tomar | Billetera al entregar |
|---|---|---|---|---|---|---|
| Efectivo | $0 | $20 | $22,50 | $2,50 | $0,50 | $0 |
| Transferencia | $20 | $0 | $2,50 | $2,50 | $0,50 | $0 |
| Plus en efectivo | $0 | $20 | $20 | $3,00 | $0 | + $3,00 |
| Plus por transferencia | $20 | $0 | $0 | $3,00 | $0 | + $3,00 |

En los cuatro casos el local recibe $20. La ganancia no resta el cargo: en un pedido normal le quedan $2,00 limpios.

**La fórmula de la billetera al entregar:** lo que gana + lo que pagó en el local − lo que cobró.
En efectivo: 2,50 + 20 − 22,50 = 0. Ya tiene su ganancia en la mano, por eso la billetera no se mueve.

**Ojo con el bono:** la base de prueba trae $0,10, no $0,50. Ahí el Plus de este ejemplo da $2,60.

## 4. Reglas

- **El envío es del motorizado** y se paga al recibir, aunque la comida se haya pagado en línea.
- **Sin comisión al local y sin propinas.** Si una web antigua envía propina, se ignora.
- **En Plus el cliente no paga envío.** GoEats le paga al motorizado la tarifa por la distancia real y un bono.
- **Cuenta si era Plus al pedir,** no al entregar. Así no cambia si el plan vence en el camino.
- **El saldo no baja de cero al tomar un pedido.** Si no alcanza, no lo puede tomar.
- **Hasta 2 pedidos a la vez,** o hasta 4 si confirma que puede.
- **Hasta 10 km** entre el local y el cliente, salvo que se configure otra distancia.
- **Todo se calcula en centavos,** para no perder dinero al redondear.

## 5. Por dentro

| Parte | Archivos |
|---|---|
| Pantalla del motorizado | `frontend/src/pages/DeliveryDashboard.tsx`, `components/ActiveDelivery.tsx`, `components/DriverOrderActions.tsx` |
| Pantalla del administrador | `frontend/src/pages/SuperAdmin.tsx` |
| Reglas del dinero | `backend/src/modules/delivery/deliveryMoney.ts`: `getDeliveryPayout` (quién paga qué), `getTakeCost` (el cargo) y `getSettlement` (la billetera) |
| Precio del envío | `backend/src/utils/shipping.ts` |
| Tomar y entregar | `delivery.controller.ts`: `performTake` y `completeDelivery` |
| Retirar, pasar, cancelar, cliente que no sale | `deliveryIncidents.controller.ts` |
| Devolver el cargo | `deliveryWallet.ts`: `refundTakeCommission` |
| A quién se ofrece | `dispatch.ts` |
| Tablas | `Order`, `User` (`walletBalance`), `WalletTransaction`, `DeliveryRate`, `DeliveryIncident`, `Income` |
| Pruebas | `backend/tests/unit/deliveryMoney.test.ts`, `backend/tests/api/domicilio.test.mjs` |

Rutas principales: `POST /api/delivery/take/:id`, `/start/:id`, `/complete/:id`, `/pass/:id`, `/cancel/:id` y `/no-show/:id`.

**Por qué no se paga dos veces:** al tomar, el servidor bloquea la fila del motorizado y asigna el pedido solo si sigue libre. Al entregar, lo cierra solo si sigue en camino. El segundo toque no encuentra nada que cambiar.

## 6. Si algo sale mal

| Qué pasa | Qué hace el sistema |
|---|---|
| Dos motorizados lo toman a la vez | Uno lo consigue. Al otro le dice que ya no está disponible |
| Pasa el pedido antes de retirar | Vuelve a la lista y se le devuelve el cargo, una sola vez |
| Lo cancela antes de retirar | El pedido se cancela, se devuelve el cargo y el administrador revisa el motivo |
| El cliente no sale | Se cancela sin venta. El dinero no se mueve: decide el administrador |
| El cliente no tiene el código | Puede entregar escribiendo el motivo. En Plus, su pago espera la revisión |
| Código equivocado 5 veces | Se bloquea hasta 15 minutos |
| Nadie lo toma | Al minuto se avisa al administrador, a los 10 minutos al local y al cliente, y a los 60 se cancela |

## 7. Cómo lo probé

_Lo llena Joseph: fecha, cuenta usada, pasos y resultado._

**Comprobado en vivo (28/12/2026).** Hice un pedido a domicilio completo de prueba (Pedido #GE-00002), entrando como cliente, como dueño y como motorizado:

- Un plato de $3,90 y envío de $1,61 por 1,2 km.
- El cliente pagó **$5,51** en efectivo al motorizado.
- El motorizado le pagó **$3,90** al local y se quedó con **$1,61**.
- GoEats le descontó **$0,50** de su saldo por tomar el pedido.
- El pedido quedó **ENTREGADO** con el código de 4 números, y se generaron los cinco correos: recibido, aceptado, repartidor asignado, en camino y entregado.

Falta repetirlo con mis palabras y probar también transferencia y Plus.

- [ ] Domicilio en efectivo
- [ ] Domicilio por transferencia
- [ ] Domicilio con Plus
- [ ] La billetera es igual a la suma de sus movimientos

## 8. Dudas o errores que encontré

Las primeras salen de leer el código; las dos últimas, de probar en pantalla.

1. **El bono Plus no es igual en todos lados.** Los datos de prueba ponen $0,10, y si no hay ninguna tarifa el servidor crea una con $0,50. ¿Cuál es el valor real?
2. **Efectivo y cliente que no sale:** el motorizado ya pagó la comida y el sistema no se la devuelve. En la revisión solo queda una nota. ¿Quién le paga y dónde se registra?
3. **El administrador cancela después del retiro:** se devuelve el cargo de $0,50, pero no lo que el motorizado pagó en el local. Es la misma pregunta.
4. **Un documento no coincide con el código:** `repartidores/02_flujo_operativo.md` dice que el pedido pasa a "en camino" (`DELIVERING`) al empezar el traslado. En el código pasa al tomarlo; "Empezar traslado" solo guarda la hora de retiro (`pickedUpAt`).
5. **Avisa tarde que la dirección está fuera de alcance.** Si el cliente queda a más de 10 km, la pantalla primero muestra el precio del envío, que puede ser enorme (vi $214,86 a 427 km), y recién al tocar "Continuar" dice "fuera de alcance". Mejor avisar antes de mostrar ese precio. Comprobado en pantalla.
6. **La dirección del local que ve el motorizado queda vieja.** El mapa y los botones "Cómo llegar" lo mandan al punto correcto, pero el texto de la dirección del local sigue mostrando el anterior. Es solo cosmético. Comprobado en pantalla.
