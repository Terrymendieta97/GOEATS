# Ventas y caja

> **Borrador.** Falta que Joseph lo compare con la pantalla, lo reescriba con sus palabras y llene "Cómo lo probé".

## 1. Para qué sirve

Cada pedido vendido deja una sola venta, con su forma de pago. Al cerrar la caja, el sistema dice cuánto efectivo debe haber y si falta o sobra.

## 2. Quién la usa

| Puesto | Qué puede hacer | Qué no |
|---|---|---|
| Dueño y encargado | Todo: crear cajas, abrir, cobrar, anotar entradas y salidas, y cerrar cualquier caja | No cobran dos veces el mismo pedido |
| Cajero | Abrir, cobrar y anotar entradas y salidas | No descuenta más del 20 %. Solo cierra la caja que abrió |
| Mesero | Ver si hay una caja abierta | No cobra, no abre ni cierra caja |
| Cocina y cliente | Nada en caja | El servidor los rechaza aunque llamen directo |

## 3. Cómo funciona, paso a paso

### Un día de caja

1. **Abrir.** Se elige la caja y se escribe con cuánto efectivo empieza. Si algún motorizado dejó dinero con la caja cerrada, entra en este momento.
2. **Cobrar.** En efectivo, tarjeta, transferencia o una mezcla. Las partes deben sumar el total.
3. **Anotar.** Las entradas y salidas que no son ventas, como comprar hielo.
4. **Cerrar.** Se cuentan los billetes. El sistema compara y dice si cuadra, falta o sobra.

**Efectivo que debe haber** = con lo que empezó + ventas en efectivo + entradas − salidas.

Ejemplo: empieza con $50. Vende $30 ($10 en efectivo y $20 con tarjeta), un motorizado deja $20 y se gastan $5 en hielo.
50 + 10 + 20 − 5 = **$75**. Los $20 de la tarjeta no están en el cajón.

### Cuándo se crea la venta

| Pedido | Cuándo | ¿Entra en la caja? |
|---|---|---|
| Cobrado en caja (mesa o para llevar) | Al cobrar | Solo la parte en efectivo |
| Para llevar, pagado en línea | Al entregarlo | No |
| Domicilio en efectivo | Cuando el motorizado entrega | Lo que pagó el motorizado, desde que retiró |
| Domicilio pagado en línea | Cuando el motorizado entrega | No |

### Descuento

Se escribe el valor en dólares y el motivo. El precio ya incluye el IVA, así que el descuento baja la base y el IVA.
Ejemplo con IVA del 15 %: una cuenta de $20 con $2 de descuento queda en $18, que son $15,65 de base y $2,35 de IVA.

### Cuentas separadas

Solo para pedidos de mesa. Se divide **por platos** (enteros, por unidades o compartidos entre varios) o en **partes iguales**, hasta 30 personas.
Cada pago es una venta aparte, con su factura si la piden. La mesa sigue ocupada hasta el último pago, que cobra lo que queda. Así la suma es exacta.
Ejemplo: $10 entre 3 son $3,33, $3,34 y $3,33.

## 4. Reglas

- **Un pedido, una venta.** La base no permite dos ventas del mismo pedido.
- **La venta es solo la comida.** El envío es del motorizado.
- **Sin caja abierta no se cobra.**
- **El total lo calcula el servidor.** Si lo que envía la pantalla no suma, rechaza el cobro.
- **Un descuento siempre lleva motivo.** El cajero llega hasta el 20 %; más, solo el dueño o el encargado.
- **Una mesa se cobra cuando la cocina termina.** Hay dos excepciones: el local que cobra antes de preparar y el que trabaja con comandas impresas.
- **Un pedido cobrado en caja no se cancela.**
- **Vender baja el inventario** en ese momento. Puede quedar en negativo: no frena la venta.

## 5. Por dentro

| Parte | Archivos |
|---|---|
| Pantallas | `frontend/src/components/CheckoutDialog.tsx` (cobrar), `components/SplitBillDialog.tsx` (cuentas separadas), `pages/Cash.tsx` (caja), `pages/Sales.tsx` (ventas) |
| Cobrar | `backend/src/modules/sales/sales.controller.ts`: `emitSale` |
| Crear la venta y bajar el inventario | `sales/closeOrder.ts`: `closeOrder` |
| Total, IVA y reparto del pago | `sales/saleMoney.ts` |
| Cuentas separadas | `sales/splitBill.ts` |
| Abrir, cerrar, entradas y salidas | `backend/src/modules/cash/cash.controller.ts` |
| Dinero que deja el motorizado | `cash/cashSession.ts`: `recordDriverCash` |
| Cuándo se puede cobrar | `backend/src/utils/orderRules.ts`: `getChargeError` |
| Tablas | `Sale`, `CashRegister`, `CashSession`, `Income`, `Expense`, `Order`, `InventoryMovement` |
| Pruebas | `backend/tests/unit/saleMoney.test.ts`, `tests/unit/splitBill.test.ts`, `tests/api/cierre.test.mjs` |

Rutas principales: `POST /api/sales`, `POST /api/cash/sessions/open`, `/sessions/close`, `/incomes` y `/expenses`.

**Por qué no se cobra dos veces:** el servidor bloquea el restaurante mientras cobra, así que los cobros van de uno en uno. Cuando llega el segundo, vuelve a leer el pedido, ve que ya tiene venta y se detiene. La venta, el inventario y el estado del pedido se guardan juntos o no se guarda nada.

## 6. Si algo sale mal

| Qué pasa | Qué hace el sistema |
|---|---|
| Doble toque en "Cobrar" | Queda una sola venta y el inventario baja una vez |
| Alguien cambia el pedido mientras se cobra | No cobra y pide revisarlo |
| Cobran y cancelan a la vez | Gana uno: o hay venta o está cancelado |
| Un motorizado retira con la caja cerrada | Su dinero espera y entra en la siguiente caja |
| Quedan pedidos sin cobrar al cerrar | Avisa cuántos son y pregunta si se cierra igual |
| Se cancela un pedido ya cocinado | No hay venta. Los platos listos se registran como desperdicio |
| El SRI no responde | La venta queda hecha. La factura se envía después |

## 7. Cómo lo probé

_Lo llena Joseph: fecha, cuenta usada, pasos y resultado._

**Comprobado en vivo (28/12/2026).** Entré como dueño, mesero y cajero e hice una venta de mesa completa:

- Abrí la caja con $50 de fondo.
- El mesero tomó un pedido en la Mesa 1 (Arroz Relleno $3,90 + Chaulafán $8,50 = $12,40).
- La cocina lo marcó listo y el cajero lo cobró en efectivo: con $20 el sistema dio **$7,60 de vuelto**, correcto.
- La venta quedó registrada y sumó en "Ventas del Día".

También vi que cada puesto solo ve lo suyo: el mesero no tiene Caja ni Ventas, y el cajero no entra a la cocina. Falta probar con mis palabras: descuento, pago dividido, cuentas separadas, cierre de caja y doble toque en cobrar.

- [ ] Venta con descuento
- [ ] Pago dividido en efectivo y tarjeta
- [ ] Cuentas separadas
- [ ] Cierre de caja con una entrada y una salida
- [ ] Doble toque en cobrar

## 8. Dudas o errores que encontré

Salen de leer el código. Falta comprobarlas en pantalla.

1. **Deshacer un cobro:** no encontré cómo anular una venta hecha en caja. Si el cajero se equivoca, ¿qué debe hacer?
2. **Eliminar una caja que ya se usó:** el servidor intenta borrarla sin revisar si tiene aperturas anteriores. Puede responder con un error poco claro.
3. **Reembolsos:** al cancelar un pedido ya pagado queda "por devolver" (`REFUND_PENDING`) y luego se marca como devuelto (`REFUNDED`). Eso no anota ninguna salida en la caja: si se devuelve en efectivo, hay que registrarla a mano o el cierre no cuadra.
