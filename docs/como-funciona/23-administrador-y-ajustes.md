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
| Suscripciones | Cuánto pagan los restaurantes y la etapa gratis |
| Motorizados | Aprobar, pausar, recargar y liquidar su saldo |
| Pagos | Revisar recargas, membresías Plus y suscripciones |
| Clientes | Buscar una cuenta, cambiar Plus y corregir la cédula |
| Tarifas de envío | Cuánto paga el cliente y cuánto se descuenta al motorizado |
| Planes y recargas | Lo que compran clientes y motorizados |
| Promociones y Categorías | La regla de promociones y los tipos de comida |
| Correos y Avisos | Si los correos y los avisos al teléfono están saliendo |

## Las secciones de Ajustes
Mi local, Ubicación y horario, Atención, Cocina, Cobros, Mesas y QR, Personal, Cajas, Facturación, Clientes e Inventario. Solo el dueño ve además Sucursales y Suscripción.

## Cómo funciona, paso a paso
### Aprobar un pago
1. La persona sube su comprobante y aparece en Pagos.
2. El administrador lo compara con la cuenta del banco.
3. Si aprueba, el saldo o el plan se activa solo. Si rechaza, no se acredita nada.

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
- **Rechazar o suspender un local lleva un motivo,** y el dueño lo recibe por correo. Al rechazar un pago no se pide.
- **Desactivar un local** lo esconde y deja fuera al dueño y a su equipo. Se abre con "Activar".
- **No se pausa a un motorizado que lleva un pedido:** primero se libera o se le pasa a otro.
- **El dinero del envío es del motorizado y el de la comida es del restaurante.** GoEats cobra la suscripción al local y un costo por pedido al motorizado.
- **"Vaciar el sistema" no se usa nunca.** Solo aparece en desarrollo.

## Por dentro
| Qué | Dónde |
|---|---|
| Pantallas | `pages/SuperAdmin.tsx` y `components/admin/`; `pages/Settings.tsx` y `components/settings/`; `pages/Menu.tsx` y `components/menu/` |
| Servidor | `modules/saas` (pagos y planes), `restaurant-plan` (suscripción), `delivery` (motorizados y tarifas), `restaurants`, `promotions`, `menu` y `auth` (personal) |
| Quién puede entrar | Cada dirección del servidor revisa el puesto. Esconder el botón no es la seguridad |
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

**Falta:** pagos con tarjeta, correos reales y facturas del SRI. Necesitan las cuentas de la empresa.

## Dudas o errores que encontré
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
