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

- Lo nuevo del ingeniero en mi parte (planes, topes, bandeja de pagos, PayPhone del local e IVA de feriados), con PostgreSQL. Está en `como-funciona/23-administrador-y-ajustes.md` y en los dos manuales.

- La publicación con PostgreSQL, ensayada otra vez en bases aparte. Reescribí `como-funciona/25-publicacion.md` y `BASE_DE_DATOS_EQUIPO.md`, y corregí `PASO_A_PRODUCCION.md`.

## Arreglos que se ponen después de unir
Son en pantallas que el ingeniero acaba de crear y que mi copia todavía no tiene. Están probados y guardados en `arreglos-deyvi.patch`.

| Error | Archivos | Cómo lo probé |
|---|---|---|
| Grave: al dejar de ser ilimitado, Suscripción quedaba en blanco y el dueño no podía pagar | `components/settings/PlanTab.tsx` | En pantalla, en computadora y celular |
| Grave: en Pagos, Ctrl+A o dejar presionada la A aprobaba pagos | `components/admin/PaymentsQueuePanel.tsx` | En pantalla, con las teclas |
| Las casillas de Cobros salían pegadas al texto | `styles/settings.css` | En pantalla |
| Importante: en un local de solo pedidos, la caja seguía viendo "Factura" y "Enviar factura electrónica al SRI" | `components/CheckoutDialog.tsx`, `pages/Sales.tsx` | En pantalla, con el modo encendido y apagado |
| En el celular, la campanita tapaba el botón Guía | `App.tsx`, `styles/panel.css` | En pantalla, a 320, 360 y 390 de ancho |
| Dos listas sin nombre para quien usa lector de pantalla | `pages/Orders.tsx`, `pages/POS.tsx` | Con el recorrido automático |
| "Este grupo ya tiene una cuenta" también saldrá en una mesa sola: ahora dice "Esta mesa" | `pages/POS.tsx` | En pantalla, con dos meseros |
| Palabras separadas de más en Correos | `components/admin/EmailNotificationsTab.tsx` | En pantalla |

### De los cupones (27 de diciembre)
Guardados en `arreglos-deyvi-2.patch`. Va después del de Joseph (`arreglos-joseph-3.patch`).

| Error | Archivos | Cómo lo probé |
|---|---|---|
| Grave: la caja no podía cobrar un pedido que llegaba con cupón | `pages/POS.tsx` | En pantalla: $27.80 menos $5.56, venta de $22.24 |
| "Aplicar cupón" salía también al cobrar una parte de la cuenta, o con otro cupón ya puesto | `components/CheckoutDialog.tsx` | En pantalla, con la cuenta entera y dividida |
| Pedidos no decía que el total ya tenía un cupón | `pages/Orders.tsx` | En pantalla |
| Las plantillas proponían el mismo código a todos los locales, y solo servía al primero | `components/settings/CouponsTab.tsx` | En pantalla: ahora lleva el nombre del local |
| La plantilla "Horas flojas" vale de lunes a jueves, pero el formulario no mostraba los días | `components/settings/CouponsTab.tsx` | En pantalla, en computadora y celular |
| Al borrar un cupón o una campaña salía la ventana gris del navegador | `CouponsTab.tsx`, `admin/AdminCouponsTab.tsx` | En pantalla |

### De la unión con Joseph y Janneth (28 de diciembre)
| Error | Archivos | Cómo lo probé |
|---|---|---|
| En Restaurantes, un local suspendido decía "Rechazado" | `pages/SuperAdmin.tsx` | En pantalla: suspender y volver a aprobar |
| Buscar "Bolivar Loja", sin coma, mostraba otras ciudades | `utils/streetSearch.ts` | En pantalla y con una prueba nueva |
| El correo de Ayuda salía cortado en el celular | `components/SupportModal.tsx` | A 320, 390 y 768 px |
| Los créditos del mapa sacaban a la persona de GoEats | `map/brandLayer.ts` | En pantalla: ahora se abren aparte |

### De las apps (29 de diciembre)
| Error | Archivos | Cómo lo probé |
|---|---|---|
| Las apps no se podían armar: llevaban adentro la pantalla de pago de demostración y `npm run app` se detenía | `App.tsx`, `pages/PaymentReturn.tsx`, `pages/PaymentDemo.tsx` (nuevo) | Se arman las dos, y en la web la demostración sigue funcionando |
| Con `--prueba`, la app abría pero no podía hablar con el servidor de la computadora | `capacitor.config.ts`, `scripts/build-app.mjs` | En el emulador: entrar con el motorizado de muestra |

### De la señal, el contraste y el teclado (29 de diciembre)
| Error | Archivos | Cómo lo probé |
|---|---|---|
| **Grave:** si la señal se cortaba a media respuesta, la pantalla se caía con "Algo salió mal". Pasaba en las 11 del restaurante, la cocina y el motorizado. El administrador mostraba listas vacías como si fueran ciertas | `utils/readAnswer.ts` (nuevo), `utils/api.ts` | Cortando de verdad las respuestas, antes y después. Con `tests/readAnswer.test.mjs`: sin el arreglo fallan 2 de 4 |
| Seis pantallas no avisaban que falló la carga y decían cosas falsas: "Todo tranquilo", "No hay mesas", "Crea una categoría para empezar" | `Kitchen`, `DeliveryDashboard`, `TablesPage`, `Cash`, `Menu`, `AdminCouponsTab` | Ahora sale el aviso con **Reintentar**, y al volver la señal se recuperan |
| Un gris y un verde se leían poco sobre blanco | `index.css`, `panel.css`, `polish.css`, `modern.css`, `Reports`, `OpenBadge`, `SupportModal` | Midiendo el contraste de cada texto: pasan de 3,4 a más de 4,5 |
| Con el teclado no se veía en qué botón estabas, y no se podía elegir una mesa ni una categoría | `panel.css`, `TablesPage`, `Menu` | Con la tecla Tab y Enter, y también con el mouse |

También probé que, si se corta justo al enviar un pedido de mesa, no se repite.

Desde este día todos mis arreglos para después de unir van en un solo archivo: `arreglos-deyvi-final.patch`.

## Revisión del 27 de diciembre
Sobre lo que el ingeniero subió a las 9:03 a. m. (cupones, campañas y pedidos en ruta), unido a mi parte y a los parches.

- **Pruebas automáticas:** 268 de la API, 166 del servidor y 64 de la web. Pasan todas, y la web compila.
- **En pantalla:** cupón en caja, pedidos, cuentas separadas, Ajustes del dueño, campañas del administrador y pedidos en ruta del motorizado.
- **El dinero cuadra:** con cupón a domicilio, el motorizado paga $22.24 en el local, cobra $23.55 y gana su envío completo.
- **Para Joseph** (`arreglos-joseph-3.patch`): cupón repetido en cuentas divididas, dos cupones en un pedido, descuento que se perdía, cupón de un uso usado dos veces y códigos sin límite de intentos. Con siete pruebas nuevas: sin el arreglo fallan todas.
- **Para Janneth** (`arreglo-janneth-2.patch`): el "Enlace mágico" perdía el cupón si el primer plato no llegaba al mínimo.

## Auditoría del 26 de diciembre
Sobre la versión del ingeniero de las 2:47 p. m. unida a la mía, con PostgreSQL y bases de prueba.

- **Pruebas automáticas:** 261 de la API, 155 del servidor y 64 de la web. Pasan todas, y la web compila.
- **Recorrido:** mesero, cocina, caja, motorizado, dueño y administrador, en computadora y celular.
- **Permisos:** 232 de las 248 direcciones, con cada puesto y sin cuenta. Nadie entra donde no le toca. Salté las de entrar, borrar la cuenta y vaciar el sistema.
- **Todos a la vez:** pedidos, cobros, caja, mesas y motorizados. Nada se repite y la caja cuadra al centavo.
- **Carga:** 200 personas a la vez en siete pantallas, sin ningún error.

## Qué encontré y no arreglé
- **Para Joseph, con arreglo y pruebas ya hechos** (`arreglos-joseph-2.patch`):
  - **Grave:** varios pedidos a la vez dejaban el servidor sin responder 5 segundos y todos fallaban. En un servidor de 1 procesador bastaban 4 (`utils/dailyLimit.ts` y `push/notices.service.ts`).
  - **Importante:** dos meseros que envían a la misma mesa libre abrían dos cuentas, y la caja solo veía una al tocar la mesa (`orders.controller.ts`).
  - **Importante:** con el correo guardado en la pantalla Correos no se podía recuperar la contraseña, reintentar ni recibir los de Soporte (`notification.service.ts`).
  - **Medio:** mesas, platos y pedidos cambiaban de lugar al usarlos, porque PostgreSQL no guarda el orden si no se le pide (15 archivos).
- **Menor, para Joseph:** el servidor acepta una categoría de 60 000 letras y una mesa para -3 personas (`menu.controller.ts`, `tables.controller.ts`).
- **Grave, para Joseph:** un pedido con tarjeta que el cliente no pagó le llega al local como uno normal. Lo acepté y lo entregué a domicilio: quedó como "aprobado" y sumó una venta de $20 que nadie cobró (`delivery.controller.ts`, línea 444).
- **Para Joseph:** el tope de pedidos solo frena a la caja; los pedidos de clientes por la web siguen entrando (`restaurants.controller.ts`, cerca de la línea 1206).
- **Para el ingeniero:** cuatro dudas de los planes, en `como-funciona/23-administrador-y-ajustes.md`.
- **Grave, para Joseph:** dos platos marcados listos a la vez dejan el pedido atascado en cocina (`kitchen.controller.ts`). Le pasé el arreglo y su prueba.
- **Bloquea, para Joseph:** en TiDB fallan 26 de 255 pruebas del servidor: las comandas (`kitchenTickets.ts`, línea 57) y los cobros hechos a la vez (`database.ts`). Con dos líneas pasan todas. No toqué el servidor: el arreglo, ya probado, es para Joseph.
- **Importante, para Janneth:** al pagar por transferencia el cliente no ve el banco, la cédula ni el QR del local, y siempre dice "corriente" (`PaymentPicker.tsx`). Le dejé el arreglo probado.
- **Importante, para Joseph:** "Todo listo" a la vez que entra otro pedido puede responder error 500 (`orders.controller.ts`, línea 452). Al tocar otra vez funciona.
- **Menor, para Joseph:** si el local está cerrado, el mensaje termina con dos puntos seguidos: "abre mañana 9:00 a.m.." (`restaurants.controller.ts`, línea 757).
- **Medio, para Joseph:** si un cliente tuvo Plus y se le venció, el Plus que le regala el administrador se apaga solo en la siguiente revisión, que corre cada hora (`utils/plus.ts`, `expirePlusIfDue`). Lo comprobé en la base local.
- **Menor, para Joseph:** "Suspender" un local lo deja como "Rechazado", y el dueño lee que su solicitud fue rechazada.
- **Para preguntar al ingeniero:** al rechazar un pago no se pide el motivo, y a un motorizado que se registró en la página no se le puede rechazar: solo aprobar o dejar en espera.
