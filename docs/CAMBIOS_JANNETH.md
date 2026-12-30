# Cambios de Janneth

## 1. Qué se corrigió

| Error | Archivos | Cómo se probó |
|---|---|---|
| Al pagar por transferencia no salían el banco, la cédula o RUC ni el código QR, y siempre decía "corriente" | `components/checkout/PaymentPicker.tsx` | En pantalla, con dos cuentas inventadas: una de ahorros con imagen de QR y otra corriente. Se hizo un pedido completo por transferencia. El arreglo lo pasó Deyvi |
| El cliente confirmaba un total y se le cobraba otro, si una promoción terminaba en ese momento | `pages/PublicCatalog.tsx` | En pantalla, con PostgreSQL: se cambió un precio mientras el cliente revisaba. No se guardó nada hasta que confirmó el total nuevo |
| La página del pedido no pasaba sola a "va en camino" | `pages/PublicCatalog.tsx` | En pantalla y sin recargar, con PostgreSQL |
| En Plus, la columna "Con Plus" salía cortada en el celular | `styles/site.css` | En 10 anchos y en un Android real, en la versión anterior. A 390 px, también en la nueva |
| Si el GPS daba una zona aproximada, el mapa tapaba el aviso que lo explicaba | `components/site/LocationGate.tsx`, `styles/location-gate.css` | En pantalla a 390 px, simulando una ubicación con 5 km de error. El aviso se lee entero sobre el mapa |
| "Recibes aquí" marcaba una ubicación que la página no estaba usando, y tocarla no hacía nada | `components/site/MyPlaces.tsx` | En pantalla, cambiando la principal como si fuera otro aparato. Al tocarla, la página pasa a usarla |
| Un pedido entregado seguía diciendo "Total a pagar" | `pages/PublicCatalog.tsx` | En pantalla: el entregado dice "Total pagado", y el cancelado, que no hay que pagarlo |
| En el mapa, un texto del buscador salía cortado a 390 px | `components/MapPicker.tsx` | En pantalla a 390 px: ahora dice "Primero elige tu ciudad" y cabe |
| Con un cupón no se podía pedir: la página mandaba el total sin el descuento. Lo encontró la revisión del equipo, que pasó el arreglo | `pages/PublicCatalog.tsx` | En pantalla a 390 px: dos pedidos a domicilio, con código secreto y con cupón público, y agregar platos a uno de ellos |

Los archivos están en `frontend/src/`. Con todos los cambios sobre la rama `equipo`, la web compila y pasan sus 65 pruebas.

**Pruebas del servidor en la rama `equipo`, con PostgreSQL:** 254 de 255 pasan. La que falla ya fallaba sin estos cambios y es de una parte del servidor que aquí no se tocó. Todo se probó en una copia, con datos inventados.

## 2. Qué se revisó y funciona

- La pantalla inicial de ubicación aparece, busca y cabe en el celular.
- La cédula es obligatoria: ya no sale "Más tarde".
- Portada, restaurantes, para restaurantes y la carta de un local: sin textos cortados a 320, 390 y 768 px.
- Crear cuenta, entrar, pedir a domicilio y para llevar, pedir desde la mesa y seguir el pedido. Está en `REVISION_6.1_JANNETH.md`; se hizo con la versión anterior.

**Documentos nuevos:** `como-funciona/01` a `06`, cinco manuales en `manuales/` y las dos revisiones.

## 3. Qué se encontró y no se corrigió

Todo lo que pidió la revisión del equipo está corregido.

**Probado el 29 de diciembre de 2026, en local:**

- El ingreso con Google, con el ID hecho desde el Gmail de GoEats y una cuenta real, en `localhost:5173`. Desde el celular, por la dirección del wifi, Google lo bloquea porque esa dirección no está autorizada.
- Recuperar la contraseña con un correo real. El correo se conectó en Administrador, Correos.
- Abrir la página, entrar con una cuenta y hacer un pedido a domicilio en un Android. El pedido quedó guardado, con un total de $8.94: $7.70 de comida y $1.24 de envío.

**Pedido con cupón:** probado en pantalla, a tamaño de celular (390 px), hasta el pedido confirmado. Se hizo el 28 de diciembre de 2026, en una copia de la base.

**Por repetir en un teléfono real:** "Estoy aquí" y el botón atrás. En local, el GPS del celular no funciona por la dirección del wifi.

Lo de Deyvi que estaba en esta lista ya está corregido: buscar "Bolivar Loja" sin coma, el correo cortado en Ayuda y los créditos del mapa.

Los pasos de cada error están en `REVISION_6.1_JANNETH.md` y `REVISION_6.2_JANNETH.md`.

## 4. Para el documento del sistema

Este texto lo agrega Deyvi a `SISTEMA_GOEATS_DOCUMENTACION.md`:

- **Si el precio cambia al confirmar (26/12/2026):** la carta envía el total que el cliente ve (`expectedTotal`). Si no coincide, el servidor no guarda el pedido; la página muestra el total nuevo y pide confirmarlo.
