# Cambios de Deyvi

Al unir las tres partes, esto se pasa a `SISTEMA_GOEATS_DOCUMENTACION.md`.

## Qué arreglé
| Error | Archivos | Cómo lo probé |
|---|---|---|
| Desde Mesas, el cobro se abría con la comida todavía en cocina y el servidor lo rechazaba al final | `pages/POS.tsx` | En pantalla, con la cuenta de caja |
| Al entrar por "Cobrar mesa" decía "Elige una mesa" en vez del número | `pages/POS.tsx` | En pantalla, con una mesa sola y con mesas unidas |
| En Reportes, después de las 7 p. m. salía la fecha del día siguiente | `pages/Reports.tsx`, `utils/dates.ts` | `frontend/tests/dates.test.mjs` |
| Títulos distintos al menú, trato de "usted" y "26 De Diciembre" | `pages/TablesPage.tsx`, `pages/Menu.tsx`, `pages/Reports.tsx`, `styles/modern.css` | En pantalla |
| Tocar dos veces "Guardar" en Menú creaba la categoría o el plato repetido | `pages/Menu.tsx` | En pantalla, con doble toque |
| Al editar un precio, 0.05 se guardaba como $5.00 | `pages/Menu.tsx` | En pantalla: 0.05, 0.75, 1.05 y 1.00 |
| Tocar dos veces al agregar una subcategoría mostraba un error falso | `pages/SuperAdmin.tsx` | En pantalla, con doble toque |
| Al activar un motorizado en pausa decía "APROBAR", y al aprobar una sucursal decía que ya salía en la lista | `pages/SuperAdmin.tsx` | En pantalla |
| Títulos "Menú" y "Pedidos", preguntas sin "usted" y "29 De Diciembre" en Reservas | `pages/Menu.tsx`, `Orders.tsx`, `POS.tsx`, `Reservations.tsx` | En pantalla |
| Si se cortaba el internet al crear un plato, quedaba repetido y uno sin precio | `pages/Menu.tsx` | En pantalla, cortando la conexión a mitad |
| En Reservas, con la pantalla abierta de un día a otro, se proponía la fecha de ayer | `pages/Reservations.tsx` | En pantalla, adelantando el reloj |
| "Menú (Carta)" en la barra y dos frases con "usted" en Menú | `App.tsx`, `pages/Menu.tsx` | En pantalla |
| En Pedidos, el dueño veía "Cobrar" y al tocarlo la app lo mandaba a Reportes sin explicar nada. Cobra solo la caja | `pages/Orders.tsx` | En pantalla: el dueño ya no lo ve y la caja sigue cobrando |
| "Dar Plus" y "Quitar Plus" actuaban al primer toque. Ahora preguntan antes | `pages/SuperAdmin.tsx` | En pantalla: cancelar no cambia nada |
| Al desactivar un local no avisaba que el dueño y su equipo tampoco pueden entrar | `pages/SuperAdmin.tsx` | En pantalla |
| Aviso de Mesas para el dueño y dos títulos de Reportes que no se entendían ("Rendimiento de Meseros (Mozo)", "Para llevar por la app") | `pages/TablesPage.tsx`, `pages/Reports.tsx` | En pantalla |
| En las dos apps, la cabecera quedaba debajo de la hora y la batería del teléfono | `vite.config.ts`, `capacitor.config.ts` | En un emulador, antes y después. La web no cambia |
| El revisor de código (ESLint) contaba archivos que genera Android al armar las apps | `eslint.config.js` | Sigue en 275 después de armarlas |

## Qué revisé y funciona
- Mesas, QR y mesas unidas: `como-funciona/20-mesas-y-qr.md`.
- Cocina con pantalla y con comandas: `como-funciona/21-cocina.md`.
- Sucursales: `como-funciona/22-sucursales.md`.
- Administrador, ajustes, menú, caja, reservas y entregas: `como-funciona/23-administrador-y-ajustes.md`.

- Un local nuevo de principio a fin: registro, aprobación, ajustes, menú, promoción, personal, pedido en línea, cobro, gasto y cierre de caja. De ahí salió `manuales/dueno.md`.
- Doble clic real en caja, inventario, salones y reservas: se guarda una sola vez.

- Las dos apps de Android, armadas y abiertas en un emulador: `como-funciona/24-apps-de-android.md`.

- La publicación, ensayada en bases aparte: actualizar una base como la publicada, volver atrás, restaurar la copia e instalar desde cero. Todo en `como-funciona/25-publicacion.md`. Corregí dos datos de `PASO_A_PRODUCCION.md`: cuándo se puede volver atrás, y que los planes y tarifas empiezan con valores de ejemplo.

- El trabajo del administrador: aprobar, rechazar, desactivar y suspender un local; aprobar y pausar motorizados; asignar y quitar un pedido; incidencias; pagos; recargar y liquidar. De ahí salió `manuales/administrador.md`.

## Qué encontré y no arreglé
- **Grave, para Joseph:** dos platos marcados listos a la vez dejan el pedido atascado en cocina (`kitchen.controller.ts`). Le pasé el arreglo y su prueba.
- **Bloquea, para Joseph:** en TiDB fallan 26 de 255 pruebas del servidor: las comandas (`kitchenTickets.ts`, línea 57) y los cobros hechos a la vez (`database.ts`). Con dos líneas pasan todas. No toqué el servidor: el arreglo, ya probado, es para Joseph.
- **Importante, para Janneth:** al pagar por transferencia el cliente no ve el banco, la cédula ni el QR del local, y siempre dice "corriente" (`PaymentPicker.tsx`). Le dejé el arreglo probado.
- **Importante, para Joseph:** "Todo listo" a la vez que entra otro pedido puede responder error 500 (`orders.controller.ts`, línea 452). Al tocar otra vez funciona.
- **Menor, para Joseph:** si el local está cerrado, el mensaje termina con dos puntos seguidos: "abre mañana 9:00 a.m.." (`restaurants.controller.ts`, línea 757).
- **Medio, para Joseph:** si un cliente tuvo Plus y se le venció, el Plus que le regala el administrador se apaga solo en la siguiente revisión, que corre cada hora (`utils/plus.ts`, `expirePlusIfDue`). Lo comprobé en la base local.
- **Menor, para Joseph:** "Suspender" un local lo deja como "Rechazado", y el dueño lee que su solicitud fue rechazada.
- **Para preguntar al ingeniero:** al rechazar un pago no se pide el motivo, y a un motorizado que se registró en la página no se le puede rechazar: solo aprobar o dejar en espera.
