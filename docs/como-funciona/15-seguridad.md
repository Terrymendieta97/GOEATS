# Seguridad

> **Borrador.** Falta que Joseph lo compare con la pantalla, lo reescriba con sus palabras y llene "Cómo lo probé".

## 1. Para qué sirve

Que cada persona vea y haga solo lo suyo: un local no conoce los datos de otro, un mesero no cobra ni mira las ventas, y nadie cambia un precio desde el navegador. También protege las contraseñas y los datos de los clientes.

## 2. Quién la usa

La seguridad no es una pantalla: está en todo el servidor. Afecta a todos.

| Puesto | Hasta dónde llega |
|---|---|
| Administrador (GoEats) | Todo |
| Dueño | Su local y sus sucursales |
| Encargado | Solo su sucursal, como el dueño |
| Cajero | Su local: cobra, inventario y clientes. No toca personal ni recetas |
| Mesero | Mesas y pedidos de su local |
| Cocina | Los platos por preparar de su local |
| Cliente y motorizado | Lo suyo; no pertenecen a ningún local |

## 3. Cómo funciona, paso a paso

Cada pedido a la API pasa por tres filtros antes de llegar a los datos:

1. **¿Quién eres?** El token de la sesión dice el usuario, su puesto y su local. Si falta o está vencido, la respuesta es 401.
2. **¿Es tu local?** Para las rutas de un restaurante, el local sale del token, no de lo que mande el navegador. Un dueño solo entra a sus sucursales. Si no, 403.
3. **¿Te toca este puesto?** Cada ruta dice qué puestos la pueden usar. Si el tuyo no está, 403.

Después, cada consulta busca el dato **con el número del local incluido** (`where: { id, restaurantId }`), así que pedir el id de otro local no devuelve nada.

- **El token** se firma con una clave secreta del servidor y dura un turno (8 horas). Cambiar la contraseña invalida los demás.
- **El precio y el total** los calcula el servidor con su propio menú. Lo que mande el navegador (precio, total, propina, descuento) se ignora.
- **Las contraseñas** se guardan cifradas con bcrypt, nunca en texto. Comparar una tarda a propósito.
- **Los datos delicados** (la firma del SRI, el token de PayPhone) se guardan cifrados con una segunda clave y nunca salen en una respuesta.

## 4. Reglas

- **El local sale del token, no del navegador.** Nadie entra a un local ajeno cambiando un número.
- **El menos privilegiado es el que manda:** una ruta sin el puesto correcto responde 403 aunque se llame directo a la API.
- **El precio lo pone el servidor.**
- **Los intentos de contraseña se bloquean:** 8 por conexión y cuenta, 30 por cuenta y 50 por conexión, cada 15 minutos. El bloqueo es por cuenta, así que cambiar entre correo, usuario y cédula no lo evita.
- **El ingreso tarda lo mismo** exista o no la cuenta, y responde igual.
- **Ninguna respuesta** trae contraseñas, llaves ni la firma del SRI.
- **Nunca se sube** el `.env`, contraseñas ni datos de clientes reales. El repositorio es público.
- **Las pruebas** nunca corren contra la base compartida.

## 5. Por dentro

| Parte | Archivos |
|---|---|
| ¿Quién eres? | `backend/src/middlewares/auth.ts` |
| ¿Es tu local? | `backend/src/middlewares/tenant.ts` y `backend/src/utils/branches.ts` |
| ¿Te toca este puesto? | `backend/src/middlewares/rbac.ts` (`authorize` y `ownerOnly`) |
| Ingreso, bloqueo y comodines | `backend/src/modules/auth/auth.controller.ts` y `account.ts` |
| Token y cierre de sesión | `backend/src/config/session.ts` |
| Contraseñas | bcrypt |
| Datos cifrados | `backend/src/utils/secrets.ts` (AES-256-GCM) |
| Ocultar secretos del local | `backend/src/utils/safeRestaurant.ts` |
| Pruebas | `backend/tests/api/seguridad.test.mjs` y `permisos.test.mjs` |

## 6. Si algo sale mal

| Qué pasa | Qué hace el sistema |
|---|---|
| Un token alterado o vencido | 401 |
| Pedir el pedido de otro local | 404 o 403 |
| Un mesero intenta cobrar o ver reportes | 403 |
| Un precio o total cambiado desde el navegador | Se ignora: manda el del servidor |
| Muchas contraseñas equivocadas | Se bloquea unos minutos |
| Se adivina un usuario con `%` | No entra: los comodines se tratan como letras |

## 7. Cómo lo probé

_Lo llena Joseph: fecha, cuenta usada, pasos y resultado._

**Comprobado en vivo (28/12/2026).** Entrando con distintas cuentas vi que cada puesto solo ve lo suyo: el mesero no tiene Ventas ni Reportes en su menú, el cajero no entra a la cocina y el dueño no cobra ni toma pedidos de mesa. Los demás casos (abrir el pedido de otro local con otra cuenta, cambiar un precio en el navegador antes de pedir y equivocar la contraseña muchas veces) están cubiertos por las pruebas automáticas de la sección 8.

- [ ] Entrar como mesero e intentar abrir Ventas o Reportes
- [ ] Copiar el enlace de un pedido de un local y abrirlo con la cuenta de otro
- [ ] Cambiar un precio en el navegador antes de pedir
- [ ] Equivocar la contraseña muchas veces seguidas

## 8. Lo que comprobé con pruebas

El 28/12/2026, atacando el servidor en la base de pruebas. Cada punto tiene su prueba en `seguridad.test.mjs` o `permisos.test.mjs`.

| Lista 6.6 | Resultado |
|---|---|
| Un local no ve datos de otro (403) | Cumple: un dueño no ve el pedido ni la facturación de otro local |
| Mesero, cocina y cliente no cobran, no ven reportes ni cambian el menú | Cumple, aunque llamen directo a la API |
| Precios, envío, propina y descuento cambiados | Cumple: manda el servidor |
| Muchos intentos se bloquean, también cambiando correo/cédula | Cumple |
| Ninguna respuesta trae contraseñas ni la firma del SRI | Cumple: el catálogo y la lista de clientes salen limpios |

## 9. Problemas que encontré

### El más grave: hay datos reales en el repositorio público

La carpeta `legacy/` guarda el sistema anterior en PHP, y con él:
- **Certificados de firma electrónica** (`.pfx`), incluido uno de producción con un RUC real.
- **Copias de la base** (`.sql`) con usuarios, correos y clientes reales.

El repositorio es **público**, así que cualquiera puede descargarlos. Esto viene de antes de nuestro trabajo, pero sigue ahí.

**Para explicárselo al equipo:** una firma electrónica robada deja que otro emita facturas a nombre de ese negocio. Hay que quitar esos archivos y, como ya están en el historial, cambiar la firma por una nueva. Es una decisión del dueño del repositorio, Terry.

- **`.gitignore` no cubre `.pfx`.** Ignora `.p12` y `.pem`, pero no `.pfx`. Convendría agregarlo para que no vuelva a entrar.

### Para revisar

1. **En el historial de git** quedó una contraseña de correo (SMTP) que el código traía por defecto en `email.ts`, de octubre y noviembre. El código de ahora ya no la tiene, pero sigue en los commits viejos. Conviene cambiar esa contraseña.
2. **Las categorías y platos del menú, y las mesas, no piden un orden** al servidor. No es un riesgo, pero puede hacer que algo cambie de sitio en pantalla. (Ver el documento 13.)
3. **Falta probar en el servidor publicado** con HTTPS: que las conexiones vayan cifradas y que los permisos sigan igual fuera de la computadora de desarrollo.
