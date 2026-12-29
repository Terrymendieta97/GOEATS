# Publicación

**Escrito por:** Deyvi Masache  **Fecha:** 26/12/2026

## Para qué sirve
Publicar es pasar lo que funciona en la computadora a internet, para que lo usen los clientes. Son **tres piezas** y se cambian en orden: la base de datos, el servidor y la web. Las apps van aparte (`24-apps-de-android.md`).

## Quién la usa
| Quién | Qué hace |
|---|---|
| Quien publica | Hace los pasos, uno por uno |
| Otra persona del equipo | Mira y comprueba. Nadie publica solo |
| Dueño de GoEats | Entrega las cuentas, el dominio y las claves, y decide el día |

## Qué hay publicado hoy
| Pieza | Dónde | Nota |
|---|---|---|
| Web | Render: `goeats.onrender.com` | Sale de la rama `desarrollo` del repositorio anterior |
| Servidor | Render: `goeats-api.onrender.com` | Plan gratis: se duerme a los 15 minutos sin uso |
| Base de datos | TiDB Cloud (MySQL) | Plan gratis, con datos de muestra |

Es la **versión anterior**. Render no publica solo: alguien toca "Manual Deploy".

> **La versión nueva usa PostgreSQL y no puede conectarse a esa base.** Necesita una base **nueva y vacía**. Si alguien une la versión nueva a `desarrollo` y publica, el servidor no arranca.

Una **migración** es un archivo que le agrega a la base las tablas y columnas nuevas. La versión nueva tiene 7.

## Cómo funciona, paso a paso
### Antes del día
- [ ] Todas las pruebas en BIEN: `node herramientas/pruebas.cjs`.
- [ ] Puestos los arreglos de Joseph para PostgreSQL (búsquedas y cocina).
- [ ] Elegido de qué repositorio y rama se publica, y dónde va la base.
- [ ] Ensayar todo esto en un ambiente de pruebas, con su **propia** base.
- [ ] Anotar qué versión está publicada, para poder volver.

### La primera vez, con una base nueva
1. Crear la base PostgreSQL y copiar su dirección en `DATABASE_URL`, con `?sslmode=require&sslaccept=strict` al final.
2. Desde `backend`:
   ```powershell
   npx prisma migrate deploy
   npm run prisma:seed:base
   npx ts-node scripts/create-admin.ts
   ```
   El primero crea las tablas. El segundo carga comprobantes, unidades, categorías y los 4 planes de restaurantes; no crea cuentas. El tercero crea el administrador: pide `ADMIN_USERNAME`, `ADMIN_EMAIL` y `ADMIN_PASSWORD`, de 12 letras o más.
3. Publicar el servidor y la web (pasos 4 y 5 de abajo).
4. El administrador entra y **revisa los precios**: los planes de restaurantes, los planes Plus, las recargas y la tarifa de envío empiezan con valores de ejemplo.

**Nunca `prisma:seed`** en una base real: carga restaurantes y cuentas de muestra.

### Cada vez que se actualiza
1. **Avisar** y elegir una hora sin pedidos.
2. **Sacar una copia de la base** y guardarla fuera del proyecto. Pide la clave al ejecutarla:
   ```powershell
   pg_dump -Fc -f goeats.dump "postgresql://USUARIO@SERVIDOR/goeats?sslmode=require"
   pg_restore -l goeats.dump
   ```
   El segundo comando muestra lo que hay dentro: si da error o no sale nada, la copia no sirve. `pg_dump` debe ser de la misma versión que la base o más nuevo.
3. **Actualizar la base**, desde `backend` y con permiso del dueño:
   ```powershell
   npx prisma migrate status
   npx prisma migrate deploy
   ```
   El primero dice cuántas faltan. El segundo las aplica. Al final `migrate status` debe decir "Database schema is up to date!".
4. **Publicar el servidor.** En Render: "Manual Deploy".
5. **Publicar la web.** En Render: "Manual Deploy".
6. **Comprobar de verdad:** abrir la carta de un restaurante, entrar con una cuenta y hacer un pedido completo hasta cobrarlo. **`/health` no alcanza:** responde bien aunque la base esté sin actualizar. La lista de restaurantes tampoco.

### Restaurar una copia
Siempre en una base **nueva y vacía**, nunca encima de otra:
```powershell
pg_restore --no-owner --exit-on-error -d "postgresql://USUARIO@SERVIDOR/goeats_nueva?sslmode=require" goeats.dump
```
Si termina sin mensajes, quedó completa. Después se cambia `DATABASE_URL` a la base nueva.

## Las variables
Son los datos que cambian según dónde corre el sistema. Se ponen en el panel de Render, nunca en el código. La lista completa está en `PASO_A_PRODUCCION.md`, sección 3. Lo que cambia frente a lo publicado hoy:

| Dónde | Variable | Qué poner |
|---|---|---|
| Servidor | `DATABASE_URL` | `postgresql://…?sslmode=require&sslaccept=strict`. Lo primero cifra; lo segundo comprueba que el servidor sea el verdadero |
| Servidor y web | `NODE_VERSION` | `24` (se puso 22 el 23 de noviembre) |
| Servidor | `APP_URL` | La dirección de la web. La usan los enlaces de los correos |
| Servidor | `APP_MINIMUM_VERSION`, `APP_LATEST_VERSION` | `1.0.0` |
| Servidor | Correo, Firebase y PayPhone | Cuando existan las cuentas. Sin ellas, lo demás funciona. Este PayPhone es el de GoEats (Plus y planes): el de cada restaurante lo pone su dueño en Ajustes |
| Servidor | `JWT_SECRET`, `DATA_ENCRYPTION_KEY` | Nuevas, porque la base es nueva. Después no se cambian |
| Web | `VITE_DELIVERY_SIMULATOR` | `false` (hoy `true`: deja simular recorridos) |
| Web | `VITE_SITE_URL` | La dirección de la web, para Google |

Lo que empieza con `VITE_` queda **a la vista de todos**: ahí nunca va una clave. Si cambia, hay que publicar la web otra vez.

## Reglas
- **Primero la base, después el servidor, al final la web.** Al revés, todo responde error.
- **En la base compartida o real, solo `migrate deploy`.** Nunca `migrate dev`, `migrate reset` ni `db push`: pueden borrar todo.
- **Una sola copia del servidor, siempre encendida.** Si se duerme, no salen los avisos ni las facturas en espera. Para clientes reales, el plan gratis no sirve.
- **`DATA_ENCRYPTION_KEY` se guarda en dos lugares.** Si se pierde, lo cifrado no se recupera.
- **Producción usa una base nueva**, sin locales ni cuentas de muestra.
- **`ALLOW_DATABASE_RESET` y `ALLOW_SIMULATED_PAYMENTS` siempre en `false`.**
- **Ninguna clave en el repositorio:** es público.

## Cómo volver atrás
| Situación | Qué hacer |
|---|---|
| Falla el primer cambio a PostgreSQL | Publicar la versión anterior con su `DATABASE_URL` de TiDB. Esa base no se tocó |
| Falla una actualización, sin ventas nuevas | Publicar la versión anterior del servidor y de la web. La base se queda como está: las migraciones solo agregan |
| Ya se vendió con la versión nueva | Es mejor corregir y volver a publicar. La anterior no entiende lo nuevo (por ejemplo, el IVA de feriado) |
| No hay otra salida | Restaurar la copia y publicar la versión anterior. Se pierde lo vendido desde la copia |

Por eso la prueba del paso 6 se hace **enseguida**, antes de avisar a los locales.

## Por dentro
| Qué | Dónde |
|---|---|
| Cambios de la base | `backend/prisma/migrations/` |
| Datos iniciales y administrador | `backend/prisma/seeds/base.ts` y `backend/scripts/create-admin.ts` |
| Variables que revisa al arrancar | `backend/src/config/env.ts` y `databaseUrl.ts` |
| Quién puede llamar al servidor | `backend/src/config/cors.ts`, con `CORS_ORIGINS` |
| Armado de la web | `npm run build` en `frontend`, queda en `dist/` |
| Dirección de la web para Google | `frontend/index.html` (7 lugares) y `frontend/public/robots.txt` (1). Se cambian a mano cuando haya dominio |
| Lista completa y etapas | `docs/PASO_A_PRODUCCION.md` |

## Qué pasa si algo sale mal
| Si pasa esto | Haz esto |
|---|---|
| El servidor no arranca | Leer el registro en Render: dice qué falta. Se detiene a propósito sin `JWT_SECRET` (32 letras o más) o sin `DATA_ENCRYPTION_KEY` |
| La carta no abre, pero `/health` está bien | Falta actualizar la base: `migrate status` |
| Una migración falla (error P3018) | No repetir: dará P3009. PostgreSQL deshace sola la que falló. Corregir la causa, marcarla con `npx prisma migrate resolve --rolled-back NOMBRE` y volver a aplicar |
| "DATABASE_URL no es válida" | Quedó la dirección vieja, que empieza con `mysql://` |
| "La base remota necesita conexión cifrada" | Falta `?sslmode=require&sslaccept=strict` |
| La web abre pero no carga nada | Revisar `VITE_API_URL` en la web y `CORS_ORIGINS` en el servidor |
| La primera visita tarda cerca de un minuto | El servidor gratis estaba dormido |

## Dónde poner la base
Para el ambiente de pruebas alcanza un plan gratis. Para clientes reales, no: ninguno guarda copias como hace falta.

| Servicio, plan gratis | Límite que importa |
|---|---|
| Render | Se borra a los 30 días (más 14 de gracia). Sin copias. 1 GB |
| Neon | 1 GB. Se duerme a los 5 minutos y despierta solo. Se puede volver atrás hasta 6 horas |
| Supabase | 500 MB. Se pausa tras una semana sin uso. Sin copias |

Visto en sus páginas el 26/12/2026. **Recomiendo Neon para las pruebas:** no caduca. Decide el ingeniero.

## Cómo lo probé
26/12/2026, en una computadora con Windows y PostgreSQL 18, con bases creadas solo para el ensayo. No toqué nada publicado.

| Prueba | Resultado |
|---|---|
| Base vacía: migrar, datos iniciales y administrador | Funciona. Las 3 migraciones tardan 4 segundos. Con una clave corta no crea el administrador |
| Actualizar una base con 1.423 pedidos y 847 ventas, de 1 a 3 migraciones | 5 segundos. Las 59 tablas quedaron idénticas |
| Las pruebas de cobro y caja sobre la base actualizada | Pasan las 23 con la versión nueva, y las 23 con la anterior |
| Sacar la copia y restaurarla en otra base | Las 59 tablas quedan idénticas |
| Usar una copia cortada | `pg_restore` da error: se nota |
| Restaurar encima de una base con datos | Se detiene con error y no mezcla |
| Servidor nuevo con la base sin actualizar | `/health` y la lista responden bien, pero la carta da error 500 |
| Provocar una migración que falla | P3018, y P3009 al repetir. No dejó nada a medias. Se arregló sin usar la copia |
| Arrancar sin claves, con una corta o con la base sin cifrar | No arranca y dice qué falta |
| Conectarse a un servidor con certificado falso | Con `require` y con `verify-full` **se conecta**. Con `sslaccept=strict` lo rechaza |
| Todas las pruebas del servidor (257) | Pasan 256. Falla a veces "cuentas separadas": ver abajo |

**Falta ensayar** en un ambiente de pruebas en internet.

## Dudas o errores que encontré
- **Para Joseph:** el servidor acepta una base en internet sin comprobar su certificado. Conviene que `databaseUrl.ts` exija `sslaccept=strict`, como hacía antes. Mientras tanto, se pone a mano.
- **Para Joseph:** los platos de una cuenta cambian de posición, porque PostgreSQL no guarda el orden. Falta `orderBy` en esas consultas.
- **Por decidir con el ingeniero:** el repositorio y la rama de donde sale lo publicado, y el servicio para la base.
- **Falta del dueño:** cuentas para el ambiente de pruebas, dominio, correo y un servidor que no se duerma.
