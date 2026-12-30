# Revisión 6.1: cliente

> Hecha el 25 y 26 de diciembre de 2026, todo en local. Falta revisar en otras pantallas, como un iPhone. Se hizo con la versión anterior, en MySQL. Los seis errores están corregidos; en el 5 queda un detalle menor.

**Cómo se probó:** web y servidor de la rama `janneth`, con una base desechable y datos inventados. Navegador de escritorio, también a 390 px de ancho. No se usó un teléfono real.

## Resultado

| Punto de la lista | Resultado | Cómo se comprobó |
|---|---|---|
| Cuenta con cédula y con pasaporte; cédula repetida | Bien | En pantalla. La repetida avisa y no muestra datos |
| Entrar con correo, cédula y usuario | Bien | Solo por el servidor |
| Recuperar la contraseña con un correo real | Bien | El 29 de diciembre de 2026, con una cuenta y un correo reales: llegó el enlace, se cambió la contraseña y se entró con la nueva |
| Loja, Quito y donde no llega nadie | Bien | En pantalla. En Loja salen El Artesanal y Maku Sushi; en Quito, 13; en Guayaquil se explica y se puede cambiar |
| "Estoy aquí" | **A medias** | En pantalla, simulando la ubicación. Falta un teléfono real |
| Pedido a domicilio en efectivo y por transferencia | Bien | El cliente en pantalla; caja, cocina y motorizado por el servidor |
| Botón atrás en cada paso | Bien | Con el atrás del navegador. El carrito se conserva. Falta un teléfono real |
| Seguir el pedido sin recargar | Corregido en local | Ver el error 2 |
| Plato agotado o local cerrado | Bien | En pantalla y en el servidor |
| Precio Plus igual en carta, carrito y total | Bien | En pantalla: $5.00 en los tres y en el pedido guardado |

**Pruebas automáticas del servidor:** 12 archivos, 88 pruebas. Pasaron 87 a la primera. La otra falló al correr varios archivos a la vez sobre la misma base; su archivo, repetido solo, pasó completo (7 de 7).

## Errores

### 1. El cliente confirma un total y se le cobra otro

- **Nivel:** Bloquea (cobro distinto al mostrado).
- **Pantalla y cuenta:** carta del local, paso Revisar. Cliente sin Plus.
- **Pasos:** poner un plato de $8 en promoción a $6, por terminar. Agregarlo, llegar a Revisar y esperar a que termine la promoción. Confirmar.
- **Qué pasó:** la pantalla decía $7.11 y el pedido se guardó con $9.11, sin aviso previo.
- **Qué debía pasar:** avisar que el total cambió y pedir confirmar de nuevo.
- **Causa:** el servidor ya sabe frenar el pedido si recibe `expectedTotal`, pero `handleCheckout` no lo envía (`frontend/src/pages/PublicCatalog.tsx:1009`). Al terminar una promoción, la página tampoco se actualiza.
- **Corrección (26 de diciembre de 2026):** la página envía el total que muestra. Si ya no coincide, el servidor no guarda el pedido, la página actualiza los precios y pide confirmar otra vez. El cambio está en `handleCheckout`, en `PublicCatalog.tsx`; el servidor no se tocó.
- **Comprobado en pantalla, en una copia aparte:** mostraba $7.33, frenó sin guardar nada, pasó a $11.23 y se guardó con $11.23. También si Plus vence justo al confirmar. Domicilio, para llevar, agregar platos y mesa por QR siguen igual. Falta repetirlo en un teléfono y probar en pantalla el regalo de cumpleaños.
- **Queda por decidir con Deyvi:** si el cliente ya transfirió el total anterior, su comprobante es por menos. La página avisa el total nuevo, pero no pide otro comprobante.

### 2. "En camino" no aparece en la página del pedido

- **Nivel:** Importante.
- **Pantalla y cuenta:** seguimiento en la página del local, después de pedir a domicilio. Cliente.
- **Pasos:** dejar abierta la página del pedido. El motorizado lo toma y luego marca que retiró la comida.
- **Qué pasó:** se quedó en "Carlos va a retirarlo", y después saltó a "¡Entregado!". Al mismo tiempo, Mis pedidos sí decía "Tu pedido va en camino". Al recargar se corrige.
- **Qué debía pasar:** cambiar solo a "Tu pedido va en camino".
- **Causa:** el servidor avisa con `pickedUp: true`, pero `handleStatusUpdate` no lo usaba (`frontend/src/pages/PublicCatalog.tsx:754`).
- **Corrección (26 de diciembre de 2026):** la página ya usa ese aviso. Es una línea en `handleStatusUpdate`, en `PublicCatalog.tsx`; el servidor no se tocó.
- **Comprobado en pantalla, en una copia aparte y sin recargar:** "va a retirarlo", "va en camino" y "¡Entregado!" salen solos. También si le quitan el pedido a un motorizado y lo toma otro. Falta repetirlo en un teléfono.

### 3. Buscar "Loja" no muestra la ciudad de Loja

- **Nivel:** Importante (paso confuso al crear la cuenta).
- **Pantalla y cuenta:** registro, paso "¿Dónde te entregamos?". Sin cuenta.
- **Pasos:** sin tocar el mapa, escribir "Loja" o "Bolivar Loja".
- **Qué pasó:** salen calles de Ambato, Riobamba y Nueva Loja. Con "Bernardo Valdivieso Loja" sí sale bien.
- **Qué debía pasar:** mostrar primero la ciudad o la calle que se escribió.
- **Causa:** los resultados se ordenan por cercanía al centro del mapa, que al empezar está en el centro del país (`frontend/src/utils/streetSearch.ts:87`). Puede pasar con otras ciudades.
- **Con la versión nueva del ingeniero:** "Loja" ya sale primero. "Bolivar Loja", sin coma, todavía muestra Ambato, San Miguel y Nueva Loja.
- **Corregido por Deyvi**, según la revisión del equipo del 28 de diciembre de 2026. Janneth todavía no lo repitió en pantalla.

### 4. "Recibes aquí" marca una ubicación que no se está usando

- **Nivel:** Importante.
- **Pantalla y cuenta:** restaurantes, ventana "Mis ubicaciones". Cliente con dos ubicaciones.
- **Pasos:** tener la página abierta en Loja. Cambiar la ubicación principal desde otro aparato (se simuló por el servidor). Recargar, abrir "Cambiar" y tocar la que dice "Recibes aquí".
- **Qué pasó:** la ventana marcaba Quito, la página seguía en Loja y tocar Quito no cambió nada. Se arregla tocando otra y volviendo.
- **Qué debía pasar:** que las dos digan lo mismo, o que tocarla la aplique.
- **Causa:** si la ubicación ya es la principal, `choose` no actualiza la que recuerda el aparato (`frontend/src/components/site/MyPlaces.tsx:70`).
- **Corrección (28 de diciembre de 2026):** `choose` ahora compara la principal con la que usa la página. Si son distintas, la aplica.
- **Comprobado en pantalla, en una copia de la base:** la página usaba Casa y la ventana marcaba Trabajo. Al tocar Trabajo, la página pasó a usarla.

### 5. Detalles menores

- Un pedido ya entregado sigue diciendo "Total a pagar: $7.11 en efectivo al recibir" (`PublicCatalog.tsx:2053`). **Corregido el 28 de diciembre:** dice "Total pagado". Si se canceló, dice que no hay que pagarlo.
- En el registro, en una ventana de unos 1024 px, el texto "Busca tu calle y ciudad" sale cortado.
- Los créditos del mapa ("OpenFreeMap", "OpenStreetMap") se abren en la misma página. Si alguien los toca al crear su cuenta, sale de GoEats y pierde lo que escribió. Pasó en pantalla el 26 de diciembre. Está en `frontend/src/map/brandLayer.ts:237`, fuera de la lista de Janneth. **Corregido por Deyvi**, según la revisión del equipo.

### 6. El aviso del GPS impreciso queda tapado por el mapa

- **Nivel:** Importante (paso confuso al empezar).
- **Pantalla y cuenta:** pantalla inicial de ubicación, en el celular. Sin cuenta.
- **Pasos:** tocar **Usar mi ubicación actual** en un aparato que solo da una zona aproximada. Se simuló un error de 5 km.
- **Qué pasó:** se abre el mapa de todo el país, sin explicar nada. El aviso está escrito, pero detrás del mapa.
- **Qué debía pasar:** leer el aviso dentro del mapa.
- **Causa:** el aviso se dibuja en la página y el mapa se abre encima (`handleLocate`, en `frontend/src/components/site/LocationGate.tsx`). Por cómo está escrito, pasaría igual si el GPS falla.
- **Corrección (28 de diciembre de 2026):** el aviso se dibuja dentro del mapa y se quita al marcar un punto.
- **Comprobado en pantalla a 390 px**, simulando 5 km de error. Falta un teléfono real.
- **Detalle menor:** en ese mapa, a 390 px, sale cortado el texto "Primero elige tu ciudad o toca 'Estoy aquí'". **Corregido:** ahora dice "Primero elige tu ciudad".

## Lo que falta

- [x] Probar los cupones en la versión unida: público, secreto, vencido, ya usado, por debajo del mínimo y con platos en promoción. Hecho en pantalla a 390 px, en una copia de la base.
- [x] Recuperar la contraseña con un correo real. Hecho el 29 de diciembre de 2026.
- [x] Entrar con Google con una cuenta real, desde la computadora. Hecho el 29 de diciembre de 2026.
- [x] Abrir GoEats y entrar con una cuenta en un Android real. Hecho el 29 de diciembre de 2026.
- [x] Hacer un pedido completo a tamaño de celular (390 px), en la computadora. Hecho el 28 de diciembre de 2026.
- [x] Hacer un pedido a domicilio en un Android real. Hecho el 29 de diciembre de 2026.
- [ ] "Estoy aquí" y botón atrás en un teléfono real.
- [ ] Repetir los errores 1 y 2 en pantalla y guardar una captura.
