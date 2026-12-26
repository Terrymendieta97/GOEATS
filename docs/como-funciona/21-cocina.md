# Cocina

**Escrito por:** Deyvi Masache  **Fecha:** 26/12/2026

## Para qué sirve
La cocina recibe los pedidos de las mesas, para llevar y a domicilio, en orden y sin papeles que se pierdan. El local elige si los ve en una **pantalla** o si le salen **impresos** (comandas).

## Quién la usa
| Puesto | Puede | No puede |
|---|---|---|
| Cocina | Ver los pedidos, marcar listo, llamar al mesero y ver el historial | Entrar a Mesas, cobrar o cambiar platos |
| Caja y dueño | Lo mismo que cocina | |
| Mesero | Marcar como servido lo que ya está listo | Marcar un plato como listo |
| Solo el dueño | Elegir entre pantalla y comandas | |

## Cómo funciona, paso a paso
### Con pantalla
1. Llega un pedido: suena y aparece una tarjeta con la mesa o el cliente, los platos y los minutos que quedan.
2. La cocina toca el visto de cada plato, o "Todo listo".
3. Si se equivoca, tiene 10 segundos para tocar "Deshacer".
4. Cuando **todos** los platos están listos, el pedido pasa a "Listos" y el sistema avisa: al mesero si es de mesa, o a los motorizados si es a domicilio.

### Solo con comandas
1. El dueño entra a Ajustes, Cocina, e imprime una comanda de prueba. Sin esa prueba no se puede activar.
2. Se elige qué equipo del local imprime.
3. Sale una comanda por cada pedido nuevo, y otra **solo con lo que cambió** si se agrega, se quita o se cambia algo.
4. Como nadie marca los platos, la mesa se puede cobrar en cualquier momento. Para llevar y domicilio, la caja toca "Está listo".

## Reglas
- **El tiempo es aproximado:** 10 minutos, más 2 por cada plato extra, hasta 30. Si se pasa, la tarjeta dice "tarde".
- **Lo que se agrega después tiene su propio tiempo:** no hace ver atrasado lo nuevo.
- **La pantalla muestra las últimas 12 horas.** Los pedidos olvidados se cierran desde Pedidos.
- **Un pedido que la caja aún no acepta no llega a cocina.**
- **Una comanda no sale dos veces:** dos equipos no pueden tomar la misma.

## Por dentro
| Qué | Dónde |
|---|---|
| Pantallas | `Kitchen.tsx`, `KitchenHistory.tsx`; comanda en `utils/comanda.ts`; tiempo en `utils/kitchenTime.ts` |
| Servidor | `backend/src/modules/kitchen/` (platos, comandas y diferencias) y `backend/src/modules/printing/` (fila de impresión) |
| Tablas de la base | `OrderItem.status` y `readyAt`, `Restaurant.kitchenMode`, `KitchenTicket`, `PrintJob`, `Printer` |
| Tiempo real | El servidor avisa por socket y la pantalla se actualiza sola |
| Pruebas | `tests/api/cocina.test.mjs` (llega con la parte de Joseph), `tests/api/comandas.test.mjs`, y en `tests/unit`: `kitchenMode`, `ticketDiff` y `printQueue` |

## Qué pasa si algo sale mal
| Si pasa esto | El sistema hace esto |
|---|---|
| Se corta el internet | La pantalla avisa "Sin conexión: los pedidos nuevos no están llegando" |
| Una comanda no sale en 1 minuto | Caja, mesero y dueño ven "Hay N comandas sin imprimir" |
| Se envió a imprimir y no hubo respuesta | Vuelve a salir marcada "POSIBLE COPIA" |
| La impresora estuvo apagada más de 30 minutos | No imprime sola lo viejo: alguien decide |
| Se acabó el papel | GoEats no lo puede saber. Se usa "Imprimir copia" |

## Cómo lo probé
26/12/2026, en una computadora con Windows y base local.

| Prueba | Resultado |
|---|---|
| Pedido de mesa unida en la pantalla | Sale "Mesas 1 + 2" y la mesa de cada plato |
| "Todo listo" y "Deshacer" | El pedido pasa a Listos y aparece el botón para deshacer |
| Cuatro platos listos en el mismo instante, 5 veces | El pedido se queda atascado. Con el arreglo que se pasó a Joseph queda listo siempre |
| Activar comandas sin la prueba | No deja |
| Pedido nuevo y luego un plato agregado | Dos comandas: una nueva y una de agregado. Nada repetido |
| Cobrar con comandas sin marcar platos | Deja cobrar |

**Falta:** una impresora real, una tableta Android y un iPad.

## Dudas o errores que encontré
- **Pendiente, importante (Joseph):** si dos personas marcan listos dos platos del mismo pedido al mismo tiempo, el pedido se queda "en preparación" para siempre. Ningún motorizado ve ese domicilio y la caja no puede cobrar esa mesa. Pasó en 15 de 15 intentos. El arreglo y su prueba ya están hechos: los cambios de un mismo pedido van por turno.
- **Pendiente, importante (Joseph):** si se toca "Todo listo" justo cuando entra otro pedido, a veces sale un error. Al tocar otra vez funciona.
- **Pendiente (Joseph):** en TiDB, la base que usamos en internet, las comandas fallan por una línea de `kitchenTickets.ts`. Hay que corregirla antes de publicar.
