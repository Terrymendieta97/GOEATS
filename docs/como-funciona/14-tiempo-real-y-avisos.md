# Tiempo real y avisos

> **Borrador.** Falta que Joseph lo compare con la pantalla, lo reescriba con sus palabras y llene "Cómo lo probé".

## 1. Para qué sirve

Las pantallas se actualizan solas: si entra un pedido, la caja y la cocina lo ven sin recargar. Y si la persona no está mirando la pantalla, le llega un aviso al teléfono o un correo.

## 2. Quién la usa

| Persona | Qué ve cambiar solo | Qué avisos le llegan al teléfono |
|---|---|---|
| Cliente | Su pedido, y el menú del local que mira | Aceptado, con motorizado, en camino, entregado, cancelado y calificar |
| Caja y dueño | Pedidos, mesas, caja y ventas de su local | Pedido nuevo, cancelado por el cliente y pedido sin motorizado |
| Mesero | Mesas y pedidos | Plato listo y pedido hecho desde el QR |
| Cocina con pantalla | Los platos por preparar | Pedido nuevo en cocina |
| Motorizado | La lista de pedidos y su saldo | Pedido disponible y pedido cancelado |
| Administrador | Locales, cuentas, pagos y reparto | |
| Alguien sin cuenta | Solo lo público, y el pedido de su mesa | Ninguno |

Nadie recibe los cambios internos de otro local.

## 3. Cómo funciona, paso a paso

Son tres caminos distintos:

| Camino | Cuándo sirve | Si falla |
|---|---|---|
| **Tiempo real** | Con GoEats abierto | La pantalla vuelve a pedir los datos cada 20 segundos |
| **Aviso al teléfono** | Con GoEats cerrado o en segundo plano | Se reintenta solo |
| **Correo** | Para que quede constancia | Queda como fallido y el administrador lo reintenta |

### Tiempo real

1. Al entrar, la pantalla abre una conexión con el servidor y muestra su sesión.
2. El servidor la pone en sus **salas**: la de su local, la suya personal y la de su aparato.
3. Alguien guarda un cambio, por ejemplo el precio de un plato.
4. El servidor avisa a la sala **qué cambió** ("menú").
5. Cada pantalla que muestra eso vuelve a pedirlo, con sus propios permisos.

Ese aviso general lleva solo el tema, nunca los datos. Los pedidos y el reparto usan además avisos propios, que sí llevan datos y van solo a la sala del local, a la del pedido o a la de la persona.

### Aviso al teléfono

1. Cada 2 segundos el servidor mira qué pedidos cambiaron.
2. Decide a quién le toca cada aviso.
3. Lo **guarda** y después lo envía. Si el servidor se reinicia, no se pierde.
4. Antes de enviarlo vuelve a mirar el pedido: si ya no hace falta, no lo manda.
5. Si Firebase falla, reintenta a los 5, 15, 45 y 120 segundos.

Un pedido nuevo insiste a la caja a los 0, 1, 3 y 5 minutos, hasta que alguien responde.

### Correos de un pedido a domicilio

| Momento | Correo al cliente |
|---|---|
| Hace el pedido | Pedido recibido |
| El local lo acepta | **Pedido aceptado** |
| Un motorizado lo toma | Motorizado asignado, con el código de entrega |
| El motorizado presiona "Ya retiré la comida" | **Pedido en camino** |
| Se entrega | Pedido entregado |
| Se cancela | Pedido cancelado, con el motivo |

Los dos en negrita se conectaron el 28/12/2026 (ver la sección 8).

### Sesiones por aparato

Cada ingreso crea un **aparato**. En "Avisos y aparatos" la persona ve dónde está abierta su cuenta y puede cerrarla.

| | Web | Apps |
|---|---|---|
| Cuánto dura | 8 horas | 90 días sin uso |
| Sin tocarla | Se cierra tras 1 hora, menos en cocina y motorizado | No se cierra |

## 4. Reglas

- **Un cambio rechazado no avisa a nadie.**
- **El aviso del teléfono no muestra** direcciones, teléfonos, motivos ni el código de entrega, porque se ve con la pantalla bloqueada.
- **El mismo aviso no llega dos veces** al mismo aparato.
- **Cerrar un aparato, desactivar la cuenta o suspender el local** corta la conexión en ese momento.
- **Cambiar la contraseña** cierra los demás aparatos.
- **Sin cuenta:** hasta 60 conexiones nuevas por minuto desde la misma dirección.
- **Al crear una ruta que guarda algo** hay que ponerle `announce("tema")`. Si no, las demás pantallas no se enteran.

## 5. Por dentro

| Parte | Archivos |
|---|---|
| Conexión y salas | `backend/src/config/socket.ts` y `backend/src/config/realtime.ts` |
| Aviso de "qué cambió" | `backend/src/config/live.ts` |
| Pantallas | `frontend/src/context/SocketContext.tsx` y `frontend/src/hooks/useLive.ts` |
| A quién se avisa y qué dice | `backend/src/modules/push/notices.ts` |
| Guardar, enviar y reintentar | `backend/src/modules/push/pushQueue.ts` y `pushRules.ts` |
| Correos | `backend/src/modules/notifications/notification.service.ts` y `email-templates.ts` |
| Sesiones por aparato | `backend/src/modules/devices/` y `backend/src/middlewares/auth.ts` |
| Tablas | `Device`, `PushMessage`, `OrderPushState`, `EmailNotification` |
| Pruebas | En `backend/tests/api/`: `live`, `devices`, `push`, `mesa` y `correos`. En `backend/tests/unit/`: `notices`, `pushRules` y `devices` |

## 6. Si algo sale mal

| Qué pasa | Qué hace el sistema |
|---|---|
| Se va internet | Muestra "Sin conexión. Reconectando…" y conserva lo que había. Al volver se pone al día |
| El servidor se reinicia | Las pantallas se conectan de nuevo y los avisos guardados se envían |
| Firebase no está configurado | Los avisos al teléfono quedan apagados y lo demás funciona |
| El correo no está configurado | El pedido sigue igual y el correo queda como fallido |
| Alguien usa una sesión vencida | El servidor rechaza la conexión |
| La app se desinstaló | Se deja de avisar a ese aparato |

**Cuánto aguanta:** con 100 pantallas a la vez llegaron los 1500 avisos y ninguna se desconectó. Está en `docs/PRUEBAS_DE_ESTRES.md`.

## 7. Cómo lo probé

_Lo llena Joseph: fecha, cuenta usada, pasos y resultado._

**Comprobado en vivo (28/12/2026).** En el pedido a domicilio de prueba:

- Marqué "Todo listo" en la cocina y el pedido cambió de estado en el momento, sin recargar la página.
- Se generaron los cinco correos del pedido (recibido, aceptado, repartidor asignado, en camino y entregado). Quedan guardados en el registro del sistema; en el servidor real se le envían al cliente.

Falta probar: quitar y volver el internet (que salga "Reconectando" y se ponga al día) y cerrar un aparato desde otro.

- [ ] Hacer un pedido con la caja abierta en otra ventana: aparece solo
- [ ] Marcar un plato listo en cocina: el mesero lo ve
- [ ] Quitar internet y volver: sale "Reconectando" y se pone al día
- [ ] Cerrar un aparato desde otro: sale en ese momento
- [ ] Ver los correos de un pedido en la pantalla de Correos del administrador

## 8. Dudas o errores que encontré

### Corregidos el 28/12/2026

Había dos correos escritos que nadie enviaba. Tienen su prueba en `backend/tests/api/correos.test.mjs`.

| Correo | Cuándo sale ahora |
|---|---|
| Pedido aceptado | Cuando el local acepta. Reemplaza al de "se está preparando", porque aceptar ya lo manda a cocina y serían dos correos en el mismo instante |
| Pedido en camino | Cuando el motorizado presiona "Ya retiré la comida" |

El de aceptado decía "Tiempo estimado: 30 - 45 minutos" en todos los pedidos, sin calcularlo. Se quitó.

### Por decidir con el equipo

1. **Los botones de los correos abren `http://localhost:5173`.** Fuera de la computadora de desarrollo no funcionan. Hay que usar la dirección publicada.
2. **Un correo fallido no se reintenta solo.** El administrador tiene que presionar el botón. ¿Está bien así?
3. **Un pedido pagado con PayPhone entra ya aceptado** y no manda el correo de aceptado.
4. **Falta probar** con Firebase, un correo y teléfonos reales.
5. **Un mensaje nombra un botón que no existe.** Si el motorizado intenta entregar antes de retirar, el servidor dice "presiona Empezar traslado", pero el botón se llama "Ya retiré la comida".
