# Mis cambios

Este es el resumen de mi parte, contado en simple. Son tres listas: lo que arreglé, lo que revisé y quedó bien, y lo que encontré y todavía no se arregla.

---

## 1. Lo que arreglé

Cada arreglo tiene su prueba, para que si alguien lo vuelve a tocar, se note enseguida si se daña.

1. **Los platos de un pedido se cambiaban de lugar.** Cuando la cocina marcaba un plato como listo, los platos del pedido se reordenaban solos en la pantalla. Ahora se quedan siempre en el mismo orden.

2. **El botón "Todo listo" de la cocina.** Probé que funciona bien aunque entren otros pedidos al mismo tiempo.

3. **Dos cuentas con el mismo nombre.** Antes se podía crear `caja1` y `Caja1` como si fueran distintas, y al entrar se confundían. Ahora el sistema las toma como la misma y no deja repetir.

4. **Se podía entrar sin saber el usuario completo.** Escribiendo el símbolo `%` alguien lograba entrar a una cuenta sin conocer su nombre entero. Esto era peligroso. Ya no se puede: ese símbolo ahora se trata como una letra normal.

5. **El ingreso delataba quién tiene cuenta.** Antes respondía más rápido si la cuenta no existía, y con eso alguien podía averiguar qué correos están registrados. Ahora tarda lo mismo en los dos casos.

6. **Corregir el inventario borraba el costo.** Al ajustar cuánto había de un insumo, su costo se iba a $0. Ahora el insumo conserva su costo.

7. **Dos pagos a un proveedor al mismo tiempo.** Si se registraban dos abonos a la vez, uno se perdía y la deuda bajaba de menos. Ahora cuentan los dos.

8. **Borrar un insumo o proveedor que ya tenía compras.** Antes salía un error raro con texto técnico. Ahora el sistema explica con palabras claras que no se puede borrar porque ya tiene compras anotadas.

9. **Muchos pedidos al mismo tiempo se perdían.** Cuando 20 clientes pedían a la vez, casi todos los pedidos fallaban. Era el error más serio. Ahora entran todos: probé con 50 a la vez y se guardaron los 50.

10. **Un local suspendido aparecía como "Rechazado".** Suspender un local que ya trabajaba no es lo mismo que rechazar una solicitud nueva. Ahora el sistema lo trata como suspendido, y el mensaje y el correo al dueño lo dicen bien.

11. **Un mensaje con dos puntos seguidos.** El aviso de "local cerrado" terminaba con dos puntos pegados. Corregido.

12. **Dos correos que nadie enviaba.** El cliente no recibía el correo de "pedido aceptado" ni el de "pedido en camino". Ahora los dos salen en su momento.

---

## 2. Lo que revisé y quedó bien

Esto no lo cambié: lo probé a fondo y funciona como debe.

- **Las cuentas de dinero.** El domicilio, la caja y las ventas dan los números correctos, incluso cuando se cobra en partes o se cancela un pedido.
- **La factura cuando el SRI está caído.** Si el sistema del gobierno no responde, la factura queda en espera y se cobra igual. Cuando el SRI vuelve, la factura sale con el mismo número y se envía una sola vez.
- **Cada persona solo hace lo suyo.** Un local no puede ver los datos de otro. El mesero, la cocina y el cliente no pueden cobrar, ver los reportes ni cambiar el menú, aunque lo intenten por otro camino.
- **Los precios no se pueden cambiar con trampa.** Si alguien intenta mandar un precio falso desde el navegador, el sistema usa el suyo.
- **El candado de contraseñas.** Después de varios intentos fallidos, el sistema bloquea un rato, aunque se cambie entre correo, usuario y cédula.
- **El sistema aguanta mucha gente a la vez.** Diez motorizados tratando de tomar el mismo pedido: lo toma uno solo. Cien pantallas conectadas a la vez: les llegan todos los avisos.

---

## 3. Lo que encontré y todavía no se arregla

Lo ordené de lo más grave a lo menos grave. Varios no se arreglan solos: necesitan que el equipo o Terry decidan.

### Grave

- **Hay datos reales en el proyecto, que es público.** En una carpeta vieja del sistema anterior quedaron guardadas firmas electrónicas y copias de la base con correos y clientes reales. Como el proyecto es público, cualquiera los puede descargar. Hay que quitarlos, y como ya quedaron en el historial, además hay que cambiar esa firma. Lo decide Terry, que es el dueño del proyecto.

- **El Plus regalado se apaga solo.** Cuando el administrador le regala Plus a un cliente, se apaga en cuanto el cliente hace un pedido. Para arreglarlo bien hay que guardar un dato nuevo, y eso hay que avisarlo al equipo antes de hacerlo.

### Medio

- **En la pantalla del administrador, un local suspendido todavía dice "Rechazado".** Yo lo arreglé por el lado del servidor, pero el texto en la pantalla es de la parte de la web, que no es mi parte. Hay que avisarle a quien la maneja.

- **Los botones de los correos no funcionan para un cliente real.** Todos los correos tienen botones que apuntan a la computadora de desarrollo. Hay que cambiarlos por la dirección de verdad antes de que el sistema salga al público.

### Leve

- **Una contraseña vieja de correo quedó en el historial.** Ya no está en el código de ahora, pero sí en versiones anteriores. Conviene cambiar esa contraseña.

- **Algunas listas pueden cambiar de orden.** Las categorías del menú, los platos y las mesas no piden un orden fijo, así que algo podría cambiar de sitio al editarlo. No es un riesgo, pero conviene arreglarlo.

- **Un mensaje nombra un botón que no existe.** Si el motorizado intenta entregar antes de retirar la comida, el sistema le dice que presione "Empezar traslado", pero ese botón se llama "Ya retiré la comida".

### Dudas de negocio (las decide el equipo)

- Una compra al contado con la caja cerrada no queda anotada como gasto, y nadie avisa.
- El interés de una compra a crédito se guarda, pero no se suma a la deuda.
- El servidor acepta importes imposibles: un descuento mayor que la compra, o un abono más grande que la deuda. La pantalla sí lo impide, pero el servidor no.
- No encontré cómo anular una venta cobrada por equivocación en caja.
- Si el cliente no sale a recibir un pedido en efectivo, el motorizado ya pagó la comida y el sistema no se la devuelve.

---

_Todo esto lo probé en una base de datos de prueba en mi computadora, nunca en la del equipo. Falta verlo en pantalla y probarlo en el sistema ya publicado._
