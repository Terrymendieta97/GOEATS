# Manual del administrador

Para quien maneja GoEats: aprueba locales y motorizados, revisa pagos y pone los precios.

## 1. Empieza siempre por Inicio
**Inicio** junta lo que espera por ti, con lo más urgente arriba. Toca una fila y te lleva a resolverla. Si dice "Todo al día", no hay nada pendiente.

<table><tr>
<td><img src="img/admin-inicio.png" width="330" alt="Inicio con lo pendiente en orden"><br>Lo pendiente, en orden</td>
<td><img src="img/admin-entregas.png" width="330" alt="Un pedido listo que espera motorizado"><br>Un pedido que espera motorizado</td>
</tr></table>

## 2. Lo de cada día
### Un pedido listo sin motorizado
1. En **Entregas**, elige un motorizado de la lista. Ahí ves su saldo.
2. Toca **Asignar**. El pedido pasa a **En camino**.
3. Si después no puede llevarlo, toca **Quitar motorizado** y escribe el motivo. El pedido vuelve a la lista y a él se le devuelve lo descontado.

### Un pago por revisar
1. En **Pagos**, toca **Revisar pago** y mira la foto del comprobante.
2. **Abre la cuenta del banco y busca ese dinero.** La foto sola no basta.
3. Si llegó, toca **Aprobar**: el saldo o el plan se activa solo. Si no llegó, toca **Rechazar** y no se acredita nada. Aquí no se pide el motivo: escríbele a la persona.

### Un local o un motorizado nuevo
1. En **Restaurantes**, toca **Revisar solicitud**. Mira nombre, dirección, teléfono y correo.
2. Toca **Aprobar restaurante**, o **Rechazar** y escribe el motivo. Se le envía por correo.
3. Los motorizados están en **Motorizados**. Revisa su cédula y su placa, y toca **Aprobar**.

### Una incidencia
En **Entregas, Incidencias** lees qué pasó con un pedido y quién lo llevaba. Cuando esté resuelto, toca **Marcar revisada**.

<table><tr>
<td><img src="img/admin-pago.png" width="215" alt="Un comprobante con los botones Rechazar y Aprobar"><br>Un pago por revisar</td>
<td><img src="img/admin-aprobar.png" width="300" alt="La solicitud de un local nuevo"><br>La solicitud de un local</td>
</tr></table>

## 3. El saldo de los motorizados
El motorizado cobra el envío al cliente. GoEats le descuenta de su saldo un valor fijo por cada pedido.

- **Recargar:** cuando te pagó directamente a ti, por ejemplo en efectivo.
- **Liquidar:** cuando le devuelves su saldo. **Primero haz la transferencia y después confirma:** su saldo queda en $0.00.
- **Pausar:** deja de recibir pedidos hasta que toques **Activar**.

## 4. Los precios
| Dónde | Qué cambias |
|---|---|
| Tarifas de envío | Lo que paga el cliente por el envío y lo que se le descuenta al motorizado |
| Suscripciones | Lo que paga cada local, la etapa gratis y los días de espera si no paga |
| Planes y recargas | Los planes Plus de los clientes y las recargas de los motorizados |
| Promociones | Cuántos platos en promoción debe tener cada local, como mínimo |

**Cuidado con la etapa gratis:** mientras diga **Sin fecha de fin**, ningún local paga. Si pones una fecha, al llegar ese día los locales deben pagar o se suspenden.

## Si pasa esto, haz esto

| Si pasa esto | Haz esto |
|---|---|
| Al aprobar una recarga avisa que ya se le acreditó ese dinero | Busca en el banco si hay dos depósitos. Si es uno solo, toca **Cancelar** y rechaza el pago |
| No me deja pausar a un motorizado | Lleva un pedido. En Entregas toca **Quitar motorizado** y después páusalo |
| Un local tiene que cerrar por unos días | En Restaurantes toca **Opciones** y **Desactivar**. Tampoco entra su equipo. Se abre con **Activar** |
| Un local no cumple | En **Opciones** toca **Suspender** y escribe el motivo. Para abrirlo: **Volver a aprobar** |
| Un cliente escribió mal su cédula | En Clientes toca **Identificación**, corrígela y escribe el motivo |
| Quiero regalar Plus | En Clientes toca **Dar Plus**. No tiene fecha de fin: dura hasta que se lo quites |
| Dicen que no les llegan los correos | En Correos mira si dice "Con error" y toca **Reintentar los que fallaron** |
| Veo "Vaciar el sistema" | **No lo toques nunca:** borra todo. Solo sirve para pruebas |
