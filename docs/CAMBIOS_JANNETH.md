# Cambios de Janneth

> Borrador hecho con ayuda de IA el 26 de diciembre de 2026. Janneth lo revisa antes de la entrega.

## 1. Qué se corrigió

| Error | Archivos | Cómo se probó |
|---|---|---|
| Al pagar por transferencia no salían el banco, la cédula o RUC ni el código QR, y siempre decía "corriente" | `components/checkout/PaymentPicker.tsx` | En pantalla, con dos cuentas inventadas: una de ahorros con imagen de QR y otra corriente. Se hizo un pedido completo por transferencia. El arreglo lo pasó Deyvi |
| El cliente confirmaba un total y se le cobraba otro, si una promoción terminaba en ese momento | `pages/PublicCatalog.tsx` | En pantalla, con PostgreSQL: se cambió un precio mientras el cliente revisaba. No se guardó nada hasta que confirmó el total nuevo |
| La página del pedido no pasaba sola a "va en camino" | `pages/PublicCatalog.tsx` | En pantalla y sin recargar, con PostgreSQL |
| En Plus, la columna "Con Plus" salía cortada en el celular | `styles/site.css` | En 10 anchos y en un Android real, en la versión anterior. A 390 px, también en la nueva |

Los archivos están en `frontend/src/`. Con todos los cambios sobre la rama `equipo`, la web compila y pasan sus 63 pruebas.

**Pruebas del servidor en la rama `equipo`, con PostgreSQL:** 254 de 255 pasan. La que falla ya fallaba sin estos cambios y es de una parte del servidor que aquí no se tocó. Todo se probó en una copia, con datos inventados.

## 2. Qué se revisó y funciona

- La pantalla inicial de ubicación aparece, busca y cabe en el celular.
- La cédula es obligatoria: ya no sale "Más tarde".
- Portada, restaurantes, para restaurantes y la carta de un local: sin textos cortados a 320, 390 y 768 px.
- Crear cuenta, entrar, pedir a domicilio y para llevar, pedir desde la mesa y seguir el pedido. Está en `REVISION_6.1_JANNETH.md`; se hizo con la versión anterior.

**Documentos nuevos:** `como-funciona/01` a `06`, cinco manuales en `manuales/` y las dos revisiones.

## 3. Qué se encontró y no se corrigió

| Nivel | Qué pasa | De quién es |
|---|---|---|
| Importante | El aviso del GPS impreciso queda tapado por el mapa | Janneth |
| Importante | "Recibes aquí" marca una ubicación que no se está usando | Janneth |
| Importante | Buscar "Bolivar Loja", sin coma, muestra otras ciudades | Deyvi |
| Importante | En Ayuda, el correo sale cortado en el celular | Deyvi |
| Menor | Un pedido entregado sigue diciendo "Total a pagar" | Janneth |
| Menor | En el mapa, un texto del buscador sale cortado a 390 px | Janneth |
| Menor | Los créditos del mapa sacan a la persona de GoEats | Deyvi |

Los pasos de cada uno están en `REVISION_6.1_JANNETH.md` y `REVISION_6.2_JANNETH.md`.

## 4. Para el documento del sistema

Este texto lo agrega Deyvi a `SISTEMA_GOEATS_DOCUMENTACION.md`:

- **Si el precio cambia al confirmar (26/12/2026):** la carta envía el total que el cliente ve (`expectedTotal`). Si no coincide, el servidor no guarda el pedido; la página muestra el total nuevo y pide confirmarlo.
