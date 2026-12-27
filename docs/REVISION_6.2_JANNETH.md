# Revisión 6.2: web pública

> Hecha con ayuda de IA el 26 de diciembre de 2026, todo en local. Falta que Janneth repita en pantalla los errores y pruebe en teléfonos reales. El error 1 ya está corregido en local; el 2, no.

**Cómo se probó:** web y servidor de la rama `janneth`, sin iniciar sesión y sin elegir ubicación. En el navegador de la computadora, a 320, 390, 768 y 1440 px de ancho. Un programa midió los textos de cada página completa, y se miraron capturas de las cuatro páginas. Las preguntas y pestañas cerradas no se abrieron.

## Resultado

| Punto de la lista | Resultado | Cómo se comprobó |
|---|---|---|
| Sin textos cortados | **Con error** | Ver la tabla de abajo |
| Precios iguales a los del administrador | Bien | Los planes Plus, el envío y el plan del restaurante coinciden con la base local. No se cambió ningún precio para probar |
| Privacidad y eliminar cuenta: que las lea un abogado | **Pendiente** | No hay textos cortados. Falta el abogado |
| Android y iPhone reales, con letra grande | **A medias** | En un Android real se confirmó el error 1. Faltan las otras páginas, la letra grande y un iPhone. En la computadora se simuló la letra un 30 % más grande |

| Página | 320 | 390 | 768 | 1440 |
|---|---|---|---|---|
| Portada | Detalle menor | Bien | Detalle menor | Bien |
| Para restaurantes | Bien | Bien | Bien | Bien |
| Para motorizados | Bien | Bien | Bien | Bien |
| Plus | Error 1, corregido | Error 1, corregido | Bien | Bien |
| Ayuda (no estaba en la lista) | **Error 2** | **Error 2** | Bien | Bien |

También se midieron la lista de locales, privacidad, eliminar cuenta y crear cuenta: sin textos cortados.

## Precios comparados

| Dato | Administrador | Página |
|---|---|---|
| Plus mensual, semestral y anual | $4.99, $24.99 y $39.99 | Igual |
| Envío | $1.00 más $0.50 por km | Igual. A 3 km: $2.50 |
| Costo al motorizado por pedido | $0.50 | Igual |
| Bono al motorizado con Plus | $0.10 | Igual |
| Plan del restaurante | $10 al mes o $100 al año | Igual |
| Cada sucursal | $5 al mes o $50 al año | Igual |

## Errores

### 1. En Plus, la columna "Con Plus" sale cortada en el celular

- **Nivel:** Importante (texto cortado en celular).
- **Pantalla y cuenta:** `/plus`, tabla "Qué cambia con Plus". Sin cuenta y también con la sesión iniciada.
- **Pasos:** abrir la página a 390 o a 320 px de ancho, y bajar hasta la tabla.
- **Qué pasó:** la tabla mide 422 px y no cabe. No se ven el "$0.00", "Un precio menor" ni el "$0.10". Tampoco se puede deslizar hacia el lado.
- **Qué debía pasar:** ver las dos columnas completas.
- **Causa:** las celdas no dejan bajar el texto a otra línea (`white-space: nowrap`, `frontend/src/styles/site.css:215`) y la página esconde lo que se sale (`frontend/src/styles/site.css:14`).
- **Ojo:** pasa cuando no hay un plato en promoción que mostrar y salen las frases largas. Con precios cortos, simulados, a 390 px sí cabe.
- **Confirmado en un Android real:** 26 de diciembre de 2026, con la sesión iniciada. La captura muestra la columna cortada igual que en la computadora. Falta anotar el modelo del teléfono.
- **Archivo:** `site.css` está en la lista de Janneth.
- **Corrección (26 de diciembre de 2026):** una línea en `site.css`, dentro de los estilos de hasta 760 px. Las frases largas ahora bajan a otra línea. No cambian textos ni precios.
- **Comprobado en la computadora:** la tabla cabe en 10 anchos, de 320 a 1440 px, también con un plato en promoción simulado. Con la letra un 30 % más grande cabe desde 360 px; a 320 px todavía se corta. Janneth confirmó en su Android, el mismo día, que la tabla se ve completa.

### 2. En Ayuda, el correo sale cortado en el celular

- **Nivel:** Importante (texto cortado en celular).
- **Pantalla y cuenta:** `/support`, pestaña Contactos. Sin cuenta.
- **Pasos:** abrir la página a 390 o a 320 px de ancho.
- **Qué pasó:** a 390 px el correo termina en puntos suspensivos. A 320 px casi no se lee.
- **Qué debía pasar:** ver el correo completo, para poder copiarlo.
- **Causa:** el texto va en una sola línea y se recorta (`frontend/src/components/SupportModal.tsx`, estilos `nowrap` y `ellipsis` del correo).
- **Ojo:** `SupportModal.tsx` no está en la lista de archivos de Janneth. Avisar antes en el grupo.

## Repaso con la versión nueva del ingeniero (26 de diciembre)

Se midieron la portada, la lista de restaurantes, para restaurantes y la carta de un local, a 320, 390 y 768 px. No hay textos cortados en ellas. Después se vio "Para restaurantes" con PostgreSQL: salen los cuatro planes y todo cabe a 390 px. Falta un teléfono real.

Los precios del restaurante de la tabla de arriba son de la versión anterior: ahora hay cuatro planes. Hay que volver a compararlos con el administrador.

## Detalles menores

- En la portada, el texto gris del buscador, "Busca un plato o un local", sale cortado a 320 y a 768 px. Es el mismo detalle anotado en la 6.1 cerca de 1024 px.
- Con la letra un 30 % más grande, a 390 px no apareció ningún corte nuevo. A 320 px se recortan además "¿Dónde te entregamos?" y algunos nombres de locales, y en Plus se corta también la columna "Sin Plus".

## Falta en teléfonos reales

1. Poner la letra del teléfono en grande, en un Android y en un iPhone.
2. Abrir la portada, restaurantes, motorizados y Plus, y bajar hasta el final.
3. Anotar el modelo del teléfono y guardar captura de lo que salga cortado.
