# Mesas y código QR

**Escrito por:** Deyvi Masache  **Fecha:** 26/12/2026

## Para qué sirve
El local ve en una pantalla qué mesas están libres u ocupadas y cuánto debe cada una. El cliente puede escanear el código de su mesa para ver el menú, pedir, llamar al mesero o pedir la cuenta.

## Quién la usa
| Puesto | Puede | No puede |
|---|---|---|
| Mesero | Abrir mesas, agregar platos, unir, separar y cambiar de mesa | Cobrar, ver o imprimir los códigos QR |
| Caja | Lo mismo con las mesas, cobrar, dividir la cuenta e imprimir los QR | Crear mesas, cambiar el código QR o decidir si se pide por QR |
| Dueño | Ver las mesas, crear y borrar mesas, elegir qué hace el QR y cambiar un código | Cobrar desde Mesas (se hace con la cuenta de caja) |
| Cocina | No entra a Mesas | |
| Cliente | Ver el menú, pedir, llamar al mesero y pedir la cuenta desde su mesa | Pedir sin escanear el código |

## Cómo funciona, paso a paso
1. El mesero toca una mesa libre, o el cliente escanea el QR. La mesa pasa a **Ocupada**.
2. Los platos llegan a cocina. Todo lo que se pida después en esa mesa se suma a **la misma cuenta**.
3. Cocina marca los platos listos y el mesero los sirve.
4. La caja entra a Mesas, toca la mesa y luego "Cobrar mesa".
5. Al pagar, la mesa queda libre sola.

**Grupos grandes:** "Unir mesas" junta varias en una sola cuenta ("Mesas 1 + 2"). Cada plato recuerda qué mesa lo pidió. Al cobrar, las mesas se separan solas.

**Cambiar de mesa:** la cuenta pasa completa a la mesa nueva y la anterior queda libre.

**Cuentas separadas:** ver el ejemplo de esta carpeta.

## Reglas
- **Una mesa, una cuenta.** Si dos meseros abren la misma mesa a la vez, solo se crea una.
- **Se cobra cuando la cocina termina.** Hay dos excepciones: si el local cobra antes de comer, o si la cocina trabaja solo con comandas.
- **Si se unen mesas que ya tenían cuenta,** el sistema pregunta si se juntan o se dejan separadas. Juntarlas no se puede deshacer.
- **El dueño elige qué hace el QR:** "Ver el menú y pedir" o "Solo ver el menú". No hace falta imprimirlo de nuevo.
- **Cada QR lleva una clave secreta.** Así nadie pide desde su casa escribiendo el número de mesa. El celular la recuerda 8 horas.

## Por dentro
| Qué | Dónde |
|---|---|
| Pantallas | `TablesPage.tsx` (mesas), `POS.tsx` (vender y cobrar), `JoinTablesDialog.tsx` (unir), `TableService.tsx` (lo que ve el cliente en la mesa) |
| Servidor | `backend/src/modules/tables/` (mesas, claves y grupos), `utils/tableQrKey.ts`; el pedido por QR entra por `restaurants.controller.ts` |
| Tablas de la base | `DiningArea` (salones), `Table` (`joinedToId` une las mesas), `TableQrKey` (clave), `Order.mergedIntoId`, `OrderItem.forTable` |
| Pruebas | `tests/api/mesa.test.mjs` y `tests/api/grupo.test.mjs` |

## Qué pasa si algo sale mal
| Si pasa esto | El sistema hace esto |
|---|---|
| El QR es viejo, falso o de una mesa borrada | Muestra solo el menú y pide escanear otra vez |
| Alguien usa una foto del QR desde fuera | Puede pedir hasta que el dueño toque "Cambiar el código" y lo imprima de nuevo |
| El dueño quita los pedidos por QR mientras un cliente mira el menú | El servidor no acepta el pedido y la página pasa a "solo menú" |
| Se cancela el pedido de la mesa | La mesa queda libre |

## Cómo lo probé
26/12/2026, en una computadora con Windows y base local, con las cuentas de dueño, caja, mesero y cocina. El celular se simuló en el navegador.

| Prueba | Resultado |
|---|---|
| Unir mesas 1 y 2, y pedir por QR desde cada una | Una sola cuenta, con la mesa en cada plato |
| Pedir sin clave o con una clave falsa | No deja pedir |
| Dividir $36.20 entre tres | $12.07 + $12.07 + $12.06 = $36.20 |
| Cobrar en pantalla de principio a fin | Venta hecha y mesas libres |
| Dos meseros abren la misma mesa a la vez | Una sola cuenta |
| Cambiar de mesa, juntar cuentas y separar | Bien |
| QR en "solo ver el menú" | Sin botones para agregar; mesero y cuenta quedan abajo |
| Permisos de mesero, caja y cocina | Lo que no les toca responde "sin permiso" |

**Falta:** escanear un código impreso con un celular real.

## Dudas o errores que encontré
- **Corregido:** desde Mesas, la caja podía abrir el cobro con la comida todavía en cocina y al final el servidor lo rechazaba. Ahora avisa desde el inicio "En cocina. Se cobra cuando todo esté listo".
- **Corregido:** al entrar por "Cobrar mesa", la pantalla decía "Elige una mesa" en vez del número de la mesa.
- **Límite conocido:** después de cobrar un grupo, el historial muestra solo la mesa principal.
