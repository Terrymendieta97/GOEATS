# Facturas

> **Borrador.** Falta que Joseph lo compare con la pantalla, lo reescriba con sus palabras y llene "Cómo lo probé".

## 1. Para qué sirve

Convierte una venta en factura electrónica y la envía al SRI. El local cobra sin esperar: si el SRI está caído, la factura sale después.

## 2. Quién la usa

| Persona | Qué puede hacer | Qué no |
|---|---|---|
| Dueño | Guarda los datos del RUC, sube la firma, factura y reintenta | No cambia el RUC si ya hay facturas enviadas o autorizadas con él |
| Encargado de una sucursal | Factura las ventas de su local | No cambia los datos de facturación ni la firma |
| Cajero | Factura al cobrar o después, ve el estado y descarga el PDF | No ve los datos del RUC ni la firma |
| Mesero y cocina | Nada | El servidor los rechaza |
| Cliente | Recibe la factura por correo cuando se autoriza, si tiene correo registrado | |

## 3. Cómo funciona, paso a paso

**Una sola vez:** en Ajustes, Facturación, el dueño llena los datos del RUC y sube su firma electrónica (archivo `.p12` y su clave).

**En cada factura:**

1. **Se cobra.** La venta queda guardada. Si se pidió factura, se crea en ese momento. También se puede pedir después, en Ventas.
2. **Toma su número.** El servidor le da el siguiente número y arma el archivo XML con la clave de acceso de 49 dígitos.
3. **Se firma** con la firma del dueño.
4. **Se envía al SRI.** El SRI dice si la recibió.
5. **Se pregunta si la autorizó.** Son dos pasos: recibir no es autorizar.
6. **Autorizada.** Se envía por correo al cliente y se puede descargar el PDF.

### Los estados

| En Ventas dice | Estado | Qué significa |
|---|---|---|
| Enviando al SRI | `PENDIENTE` | Todavía no la recibe |
| Falta la firma | `SIN_FIRMA` | No hay firma o está vencida. Sale sola al subir una válida |
| En el SRI | `EN_PROCESO` | Ya la recibió. Solo se pregunta, no se envía otra vez |
| Autorizada | `AUTORIZADA` | Es válida (si es del ambiente real) |
| Devuelta | `DEVUELTA` | No la recibió por un error en los datos o en la firma |
| Rechazada | `RECHAZADA` | La recibió y no la autorizó |
| Sin respuesta del SRI | `PENDIENTE` o `EN_PROCESO`, sin próximo intento | Se acabaron los intentos automáticos |

### Los reintentos

El servidor revisa la cola cada 30 segundos. Si el SRI no responde, espera 1, 5, 15 y 60 minutos, y luego prueba cada hora durante 24 horas. Si no lo logra, se detiene y avisa al correo de facturación. Después se puede reintentar a mano.

### Ejemplo

Una venta de $15,80 con IVA del 15 % es una factura de $13,74 de base y $2,06 de IVA. Suma $15,80, lo mismo que se cobró.

## 4. Reglas

- **La factura suma exactamente lo cobrado,** también con descuento. Si los platos no suman, no se crea.
- **Cobrar nunca espera al SRI.**
- **Una venta, una factura.** Al reintentar se usa el mismo registro.
- **El número no se repite.** Se da con el restaurante bloqueado, así dos cajas no toman el mismo.
- **Más de $50 no va a consumidor final.** Hay que elegir un cliente con cédula o RUC. El sistema lo pide antes de cobrar.
- **Una venta de $0 no se factura.** Los regalos sin precio no aparecen.
- **El envío no va en la factura:** es del motorizado.
- **Por defecto son facturas de prueba.** Las reales necesitan dos permisos: el del servidor (`SRI_PRODUCTION_ENABLED`) y el del dueño.
- **Cada sucursal usa el RUC y la firma de la central,** pero con su propio número de establecimiento. Sin ese número no factura.
- **El plan tiene un límite de facturas al mes.** Al llegar, se puede seguir vendiendo sin factura.
- **La firma se guarda cifrada** y nunca se devuelve a la pantalla.

## 5. Por dentro

| Parte | Archivos |
|---|---|
| Pantallas | `frontend/src/pages/Sales.tsx`, `components/CheckoutDialog.tsx`, `components/InvoicingSettings.tsx`, `components/settings/BranchInvoicing.tsx` |
| Crear la factura y dar el número | `backend/src/modules/billing/issueInvoice.ts`: `issueInvoice` |
| Cola, envío y consulta | `billing/invoiceQueue.ts`: `processWaitingInvoices` |
| Tiempos de espera | `billing/retryDelay.ts`: `getRetryDelayMinutes` |
| Datos del RUC y firma | `billing/billing.controller.ts` |
| Quién factura en una sucursal | `billing/invoicer.ts`: `readInvoicer` |
| PDF y correo | `billing/invoiceDocument.ts` |
| Base e IVA por plato | `backend/src/services/sri/invoiceLines.ts`: `getInvoiceAmounts` |
| XML, firma y conexión con el SRI | `services/sri/xml-generator.ts`, `sri-signer.ts`, `sri-client.ts` |
| Tablas | `Invoice`, `InvoiceItem`, `Issuer`, `Sale`, `Client` |
| Pruebas | `backend/tests/unit/invoice.test.ts`, `tests/unit/taxRate.test.ts`, `tests/api/factura.test.mjs` |

Rutas principales: `POST /api/sales/:id/invoice`, `GET /api/sales/invoices/:id/pdf` y `/api/billing/issuer`.

**Por qué no se envía dos veces:** antes de enviarla, el servidor la reserva por 2 minutos. Otro servidor la ve ocupada y no la toca. El archivo firmado se guarda antes de enviarlo: si se pierde la respuesta, se envía el mismo archivo y el SRI contesta que ya lo tiene.

## 6. Si algo sale mal

| Qué pasa | Qué hace el sistema |
|---|---|
| El SRI está caído | La venta queda hecha y la factura espera en la cola |
| Se perdió la respuesta del SRI | Pregunta por la misma clave. No crea otra |
| Falta la firma o venció | La factura espera. Al subir una firma válida sale sola |
| Devuelta o rechazada | Muestra el motivo en Ventas y avisa al correo de facturación. Se corrige y se reintenta |
| Se piden varias a la vez | Reciben números seguidos y distintos |
| El servidor se apaga a la mitad | La reserva vence en 2 minutos y se retoma |

## 7. Cómo lo probé

_Lo llena Joseph: fecha, cuenta usada, pasos y resultado._

**Comprobado en vivo (28/12/2026).** Al cobrar una venta, la pantalla ofrece la factura, pero pide configurar el RUC y la firma del local antes de emitir; sin esos datos no deja facturar. El caso de la firma caída (la factura queda esperando y, al volver, sale con el mismo número y se envía una sola vez) y la numeración seguida están cubiertos por las pruebas automáticas de `factura.test.mjs`, que pasan las 11.

Falta, con un local ya configurado con RUC y firma: factura de una venta normal, con descuento y venta de más de $50 sin cliente.

- [ ] Factura de una venta normal
- [ ] Factura con descuento
- [ ] Venta de más de $50 sin cliente
- [ ] Factura sin firma: queda esperando

## 8. Dudas o errores que encontré

1. **Falta la prueba con el SRI de verdad.** Las pruebas automáticas usan un SRI simulado. Para autorizar una en el ambiente de pruebas real se necesita la firma de un restaurante.
2. **El límite de $50 para consumidor final** está por confirmar con el contador.
3. **Las sucursales** deben constar en el RUC con su establecimiento y dirección. También lo confirma el contador.
4. **Notas de crédito:** no encontré cómo anular una factura autorizada. ¿Se hace desde la página del SRI?
