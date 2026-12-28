# Administrador, ajustes y menú

**Escrito por:** Deyvi Masache  **Fecha:** 26/12/2026

## Para qué sirve
- **Administrador:** es la pantalla de GoEats. Desde ahí se aprueban locales y motorizados, se revisan pagos y se ponen los precios.
- **Ajustes y Menú:** es donde cada dueño configura su local.

## Quién la usa
| Puesto | Puede | No puede |
|---|---|---|
| Administrador de GoEats | Todo lo de la primera tabla de abajo | |
| Dueño | Todos los ajustes de su local, su menú y su personal | Ver o cambiar otro local |
| Encargado | Lo mismo, solo en su sucursal | Sucursales y Suscripción |
| Mesero, caja, cocina, motorizado y cliente | | Entrar al administrador |

## Las secciones del administrador
| Sección | Para qué |
|---|---|
| Inicio | Lo pendiente, con lo más urgente primero |
| Entregas | Pedidos sin motorizado, en camino o con problemas |
| Restaurantes | Aprobar, rechazar o suspender locales |
| Suscripciones | Los 4 planes de los restaurantes, la etapa gratis y la campaña de 1 año gratis |
| Motorizados | Aprobar, pausar, recargar y liquidar su saldo |
| Pagos | Una sola bandeja para recargas, membresías Plus y planes de restaurantes |
| Clientes | Buscar una cuenta, cambiar Plus y corregir la cédula |
| Tarifas de envío | Cuánto paga el cliente y cuánto se descuenta al motorizado |
| Planes y recargas | Lo que compran clientes y motorizados |
| Cupones | Las campañas de GoEats, para todo el país o para una ciudad |
| Promociones y Categorías | La regla de promociones y los tipos de comida |
| Correos | La cuenta que envía los correos, PayPhone de GoEats, las plantillas y qué correos salieron |
| Avisos | Si los avisos al teléfono están saliendo |

## Las secciones de Ajustes
Mi local, Ubicación y horario, Atención, Cocina, Cobros, Cupones, Mesas y QR, Personal, Cajas, Facturación, Clientes e Inventario. Solo el dueño ve además Sucursales y Suscripción.

## Cómo funciona, paso a paso
### Aprobar un pago
1. La persona sube su comprobante y aparece en Pagos. A la izquierda está la lista y a la derecha el comprobante.
2. El administrador lo compara con la cuenta del banco.
3. Si aprueba, el saldo o el plan se activa solo y pasa al siguiente. Si rechaza, no se acredita nada; puede elegir un motivo.

Con el teclado: flechas para moverse y **la tecla A aprueba al instante, sin preguntar**.

### Los planes de los restaurantes
| Plan | Precio de ejemplo | Pedidos al mes | Facturas al mes |
|---|---|---|---|
| Gratis | $0 | 100 | 100 |
| Básico | $12 al mes o $120 al año | 300 | 300 |
| Crecimiento | $25 al mes o $250 al año | 800 | 800 |
| Ilimitado | $45 al mes o $450 al año | Sin tope | Sin tope |

1. Cuenta cada **venta terminada** del mes, con hora de Ecuador. Lo cancelado no cuenta.
2. Cuando quedan 10 o menos, al local le sale un aviso arriba con el botón para subir de plan.
3. Al llegar al tope de pedidos, la caja no puede crear otro, pero sí cobrar los abiertos. Al llegar al de facturas, sigue vendiendo sin factura electrónica.
4. **Mientras dura la etapa gratis no hay topes:** todos son ilimitados.
5. Una sucursal comparte el plan y el tope de su central, y sube el precio: el Básico pasa de $12 a $17 con una. Al abrirla, los días ya pagados se reparten entre los dos locales y la fecha de fin se acerca. Dentro de la sucursal, en Suscripción, se puede elegir "Plan independiente".

### Cobrar con tarjeta en el local (PayPhone)
1. El dueño abre su cuenta de PayPhone Business y copia el Store ID y el token en Ajustes, Cobros.
2. Toca "Probar conexión", activa los pagos con tarjeta y guarda. El token queda cifrado y no se vuelve a mostrar.
3. El cliente paga lo mismo que dice la carta. El dinero va directo al local, y PayPhone le descuenta su comisión (cerca del 5,75 %).

### IVA de un feriado
1. En Ajustes, Cobros, el dueño marca "Programar IVA temporal", elige el porcentaje y las fechas, y guarda.
2. Rige desde las 00:00 del primer día hasta las 23:59 del último. Después vuelve solo al IVA de siempre.
3. Solo cambia las ventas nuevas. El precio de la carta no cambia: ya incluye el IVA.

### Un local que no factura (solo pedidos)
1. En Ajustes, Facturación, el dueño apaga la facturación. El administrador también puede, en Restaurantes, Opciones.
2. La caja deja de ver "Factura": todo se cobra con **ticket interno** y no se envía nada al SRI.
3. Se puede volver a encender cuando quiera. Las ventas de antes no cambian.

### Cupones y campañas
1. En Ajustes, Cupones, el dueño crea un cupón con una plantilla o desde cero: porcentaje o valor fijo, tope, pedido mínimo, usos, días y horas.
2. Un cupón **público** sale en la carta para aplicarlo con un toque. Uno **secreto** solo sirve a quien tiene el código o el "Enlace mágico".
3. El administrador crea **campañas** en Cupones. Cada local decide si participa, y mientras más campañas acepta, más arriba sale en Recomendados.
4. El cliente lo usa al pedir en línea. En caja se escribe en "Aplicar cupón", al cobrar.
5. En Pedidos y al cobrar sale cuánto descontó el cupón.

### Pedidos en mi ruta (motorizado)
1. El motorizado enciende "Pedidos en mi ruta" en su pantalla.
2. Si lleva un pedido y sale otro del mismo local o de uno cercano, con entrega por la misma zona, le aparece una tarjeta con lo que gana.
3. "Sumar pedido" lo toma y descuenta su costo, como cualquier otro. "Ahora no" lo quita de la pantalla.

### Los tutoriales
El botón **Guía**, arriba a la derecha, abre recorridos que van pantalla por pantalla, según el puesto: dueño, encargado, caja, mesero, cocina, motorizado y administrador. También salen la primera vez que alguien entra.

### El correo y PayPhone de GoEats
1. En Correos, el administrador elige el proveedor (SMTP, Gmail o Resend), escribe el usuario y la clave, y guarda. La clave queda cifrada y no se vuelve a mostrar.
2. Manda un correo de prueba para saber si salió.
3. Ahí mismo va el PayPhone **de GoEats**, para cobrar Plus y los planes. El de cada local es otro y va en sus Ajustes.

### Agregar personal
1. El dueño entra a Ajustes, Personal, "Agregar persona".
2. Elige el puesto y escribe un usuario y una contraseña de 8 letras o más.
3. Si la persona deja el trabajo, la desactiva: ya no puede entrar.

### Crear un plato
1. En Menú se crea la categoría y luego el plato con su precio.
2. Con el lápiz se pone la promoción: precio para todos, precio menor para Plus y hasta qué día.
3. Con el ojo se oculta sin borrarlo.

## Reglas
- **Un pago se aprueba una sola vez,** aunque dos personas toquen a la vez. Si parece repetido, pide confirmar.
- **Rechazar o suspender un local lleva un motivo,** y el dueño lo recibe por correo. Al rechazar un pago, el motivo es opcional.
- **Desactivar un local** lo esconde y deja fuera al dueño y a su equipo. Se abre con "Activar".
- **No se pausa a un motorizado que lleva un pedido:** primero se libera o se le pasa a otro.
- **Un cupón descuenta solo los platos que no están en promoción,** nunca el envío del motorizado. Es uno por pedido y va en la cuenta completa, no en cuentas separadas.
- **Si el pedido se cancela, el cliente recupera su cupón.** Si no aparece a recibirlo, no.
- **El dinero del envío es del motorizado y el de la comida es del restaurante.** GoEats cobra la suscripción al local y un costo por pedido al motorizado.
- **"Vaciar el sistema" no se usa nunca.** Solo aparece en desarrollo.

## Por dentro
| Qué | Dónde |
|---|---|
| Pantallas | `pages/SuperAdmin.tsx` y `components/admin/`; `pages/Settings.tsx` y `components/settings/`; `pages/Menu.tsx` y `components/menu/` |
| Servidor | `modules/saas` (pagos y planes), `restaurant-plan` (suscripción), `delivery` (motorizados y tarifas), `restaurants`, `promotions`, `menu` y `auth` (personal) |
| Quién puede entrar | Cada dirección del servidor revisa el puesto. Esconder el botón no es la seguridad |
| Cupones y campañas | `modules/coupons`; pantallas `settings/CouponsTab.tsx` y `admin/AdminCouponsTab.tsx` |
| Pedidos en mi ruta | `delivery/routeMatch.ts` y `components/RouteSuggestionCard.tsx` |
| Planes, topes, PayPhone del local e IVA | `restaurant-plan/usage.service.ts`, `payments/payphone.ts` y `utils/taxRate.ts` |
| Pruebas | `tests/api`: `suscripcion`, `pago`, `promo`, `domicilio`, `seguridad` e `identidad` |

## Cómo lo probé
26/12/2026, en una computadora con Windows y base local. En pantalla, en tamaño de computadora y de celular.

| Prueba | Resultado |
|---|---|
| Recorrer las secciones del administrador y del dueño | Sin errores y nada se sale de la pantalla |
| Recargar $5 a un motorizado con doble toque | Suma una sola vez |
| Pausar y activar a un motorizado | En pausa no entra; activo, sí |
| Crear una persona con doble toque y desactivarla | Se crea una; desactivada no entra |
| Contraseña de 3 letras | No deja |
| Plato de $1.00 con promoción de $0.80 | El cliente ve $0.80 |
| Pedido a domicilio completo | Caja acepta, cocina lo prepara y el motorizado lo entrega con el código. Todo aparece sin recargar |
| Código de entrega equivocado | No entrega |
| Enviar un pedido y cobrarlo con doble toque | Un pedido y una venta |
| Salida de caja y reserva con doble toque | Se guarda una de cada una |
| Tope de 3 pedidos (puesto para la prueba) | La caja no crea el cuarto y sí cobra los abiertos. El aviso sale al instante |
| Comprar un plan, aprobarlo y ver la fecha | Queda "Al día" por un mes, con su nuevo tope |
| Un pedido con tarjeta, en modo de demostración | Pagado, entra a cocina. Cancelado, se cancela solo |
| IVA temporal de 8 % para hoy | La venta sale con 8 %. Al día siguiente vuelve a 15 % por la fecha guardada (no esperé al día siguiente) |
| Regalar 7 días a un local | La fecha se corre 7 días. No acepta 0, negativos ni más de 365, y el dueño no puede regalarse |
| Campaña de 1 año gratis | El local nuevo y los que ya estaban quedan un año sin topes. Los que habían pagado no cambian |
| Sucursal con plan compartido e independiente | Compartida, sube el precio y acerca la fecha. Independiente, tiene la suya. Al cerrarla, la central recupera sus días |

| Modo solo pedidos, encendido y apagado | La caja ve solo "Ticket interno", o las opciones de factura de antes |
| Los tutoriales: 7 puestos, en computadora y celular | Todos llegan al final, sin pantallas en blanco |
| Guardar el correo y mandar la prueba, con un buzón falso en mi computadora | Llega, y la clave nunca vuelve a la pantalla |
| 232 direcciones del servidor con cada puesto y sin cuenta | Nadie entra donde no le toca. El dueño de otro local no pudo ver ni cambiar nada |
| 60 pedidos y 60 cobros a la vez | Ninguno perdido ni repetido. La caja cuadra al centavo |

Las doce últimas las probé con la versión del ingeniero unida a la mía, en PostgreSQL.

**Falta:** pagos con tarjeta de verdad, correos reales y facturas del SRI. Necesitan las cuentas de la empresa.

## Dudas o errores que encontré
En los cupones que el ingeniero subió el 27/12. Todos tienen arreglo probado; se pone al unir las partes:
- **Grave:** la caja no podía cobrar un pedido que llegaba con cupón: mostraba $27.80 y el servidor pedía $22.24.
- **Grave, para Joseph:** en una cuenta dividida, el cupón se descontaba en cada parte. Una cuenta de $55.60 con 20 % se pagó con $27.80.
- **Grave, para Joseph:** un pedido podía juntar dos cupones, y la cuenta llegó a $0.
- **Importante, para Joseph:** al cambiar los platos en caja, el cliente perdía su descuento. Y si el local cancelaba el pedido, perdía el cupón.
- **Importante, para Joseph:** con varios pedidos a la vez, un cupón de un solo uso se usaba dos veces.
- **Medio, para Joseph:** se podían probar códigos sin límite.
- **Medio, para Janneth:** con el "Enlace mágico", si el primer plato no llegaba al mínimo, el cupón se perdía.
- **Para el ingeniero:** en caja, un cupón de "primera compra" lo puede usar cualquiera si no se identifica al cliente.

En lo nuevo del ingeniero. Los seis primeros ya tienen arreglo probado; se pone al unir las partes:
- **Grave, para Joseph:** varios pedidos a la vez dejaban el servidor sin responder 5 segundos y todos fallaban. En un servidor pequeño bastaban 4.
- **Importante, para Joseph:** con el correo guardado en esta pantalla, solo salía el de prueba y los de los pedidos. No se podía recuperar la contraseña, reintentar un correo ni recibir los de Soporte.
- **Importante:** en un local de solo pedidos, la caja seguía viendo "Factura" y "Enviar al SRI".
- **Grave:** cuando un local dejaba de ser ilimitado, Ajustes, Suscripción quedaba en blanco y el dueño no podía pagar.
- **Grave:** en Pagos, Ctrl+A aprobaba el pago abierto, y dejar presionada la A aprobaba varios.
- **Menor:** en Cobros, las casillas salían pegadas al texto.
- **Grave, para Joseph:** si el cliente elige tarjeta y no paga, el pedido le llega al local como uno normal. Si lo acepta y se entrega a domicilio, queda "aprobado" y suma una venta que nadie cobró.
- **Para Joseph:** el tope de pedidos solo frena a la caja. Los pedidos de clientes por la web siguen entrando.
- **Para el ingeniero:** al terminar la etapa gratis, el local no pasa al plan Gratis: se suspende a los 5 días. Hoy nadie llega a usar los 100 pedidos gratis.
- **Para el ingeniero:** durante la etapa gratis sin fecha, el dueño puede pagar un plan que no necesita.
- **Para el ingeniero:** en Suscripciones quedaron los precios de antes ("Precio" y "Precio por sucursal"). Ya no se cobran, pero todavía deciden cuántos días se quitan al abrir una sucursal. Con el plan Ilimitado, a 30 días pagados les quedan 20, y por sus precios deberían quedar unos 24.
- **Para el ingeniero:** una sucursal que pasa a "Plan independiente" recibe su propia etapa gratis, y con la campaña activa, un año. Falta confirmar si es lo que quiere.

De mi primera revisión:
- **Arreglado:** tocar dos veces "Guardar" en Menú creaba la categoría o el plato repetido.
- **Arreglado, importante:** al editar un precio, escribir 0.05 guardaba $5.00.
- **Arreglado:** si se cortaba el internet al crear un plato, quedaba repetido y uno sin precio. Ahora se crea uno y avisa que le falta el precio.
- **Arreglado:** en Reservas, con la pantalla abierta de un día a otro, se proponía la fecha de ayer.
- **Arreglado:** tocar dos veces al agregar una subcategoría mostraba un error falso.
- **Arreglado:** al activar a un motorizado en pausa decía "APROBAR".
- **Arreglado:** en Pedidos, el dueño veía "Cobrar" aunque solo la caja puede cobrar.
- **Arreglado:** "Dar Plus" y "Quitar Plus" actuaban al primer toque, sin preguntar.
- **Pendiente (Joseph):** el Plus regalado se apaga solo si el cliente ya tuvo uno vencido.
- **Para saber:** un local sin horario recibe pedidos en línea a toda hora. Está avisado en el manual del dueño.
