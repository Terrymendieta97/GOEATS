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
| Web | Render: `goeats.onrender.com` | Sale de la rama `desarrollo` |
| Servidor | Render: `goeats-api.onrender.com` | Plan gratis: se duerme a los 15 minutos sin uso |
| Base de datos | TiDB Cloud | Plan gratis, compartida por el equipo |

Es la **versión anterior**, con datos de muestra. Render no publica solo: alguien toca "Manual Deploy".

> **No unir la versión nueva a `desarrollo` todavía.** La base publicada tiene 6 migraciones y la nueva necesita 29. Si alguien publica antes de actualizar la base, la web queda sin funcionar.

Una **migración** es un archivo que le agrega a la base las tablas y columnas nuevas.

## Cómo funciona, paso a paso
### Antes del día
- [ ] Todas las pruebas en BIEN: `node herramientas/pruebas.cjs`.
- [ ] Puesto el arreglo de Joseph para TiDB (dos líneas). Sin él, las comandas fallan y se puede cobrar dos veces.
- [ ] Ensayar todo esto en un ambiente de pruebas, con su **propia** base.
- [ ] Anotar qué versión está publicada, para poder volver.

### El día
1. **Avisar** y elegir una hora sin pedidos.
2. **Sacar una copia de la base.** El plan gratis de TiDB guarda una sola copia automática, de un día, y no deja pedir otra. Hay que exportar los datos y guardar el archivo fuera del proyecto:
   ```powershell
   mysqldump --skip-lock-tables --no-tablespaces --set-gtid-purged=OFF --ssl-mode=REQUIRED -h SERVIDOR -P 4000 -u USUARIO -p --result-file=copia.sql goeats
   ```
   **No usar `--single-transaction`:** en TiDB la copia sale cortada, con una sola tabla. El archivo está completo si su última línea dice "Dump completed".
3. **Actualizar la base**, desde `backend` y con permiso del dueño:
   ```powershell
   npx prisma migrate status
   npx prisma migrate deploy
   ```
   El primero dice cuántas faltan. El segundo las aplica. Al final `migrate status` debe decir "Database schema is up to date!".
4. **Publicar el servidor.** En Render: servicio `goeats-api`, "Manual Deploy".
5. **Publicar la web.** En Render: sitio `goeats`, "Manual Deploy".
6. **Comprobar de verdad:** abrir la lista de restaurantes, entrar con una cuenta y hacer un pedido completo hasta cobrarlo. **`/health` no alcanza:** responde bien aunque la base esté sin actualizar.

### La primera vez, con una base nueva
Después de `migrate deploy`, desde `backend`:
1. `npm run prisma:seed:base` carga comprobantes, unidades y categorías. No crea cuentas.
2. `npx ts-node scripts/create-admin.ts` crea el administrador. Pide `ADMIN_USERNAME`, `ADMIN_EMAIL` y `ADMIN_PASSWORD`, de 12 letras o más.
3. El administrador entra y **revisa los precios**: los planes Plus, las recargas y la tarifa de envío se crean solos con valores de ejemplo.

**Nunca `prisma:seed`** en una base real: carga restaurantes y cuentas de muestra.

## Las variables
Son los datos que cambian según dónde corre el sistema. Se ponen en el panel de Render, nunca en el código. La lista completa está en `PASO_A_PRODUCCION.md`, sección 3. Lo que cambia frente a lo publicado hoy:

| Dónde | Variable | Qué poner |
|---|---|---|
| Servidor y web | `NODE_VERSION` | `24` (se puso 22 el 23 de noviembre) |
| Servidor | `APP_URL` | La dirección de la web. La usan los enlaces de los correos |
| Servidor | `APP_MINIMUM_VERSION`, `APP_LATEST_VERSION` | `1.0.0` |
| Servidor | Correo, Firebase y PayPhone | Cuando existan las cuentas. Sin ellas, lo demás funciona |
| Servidor | `JWT_SECRET`, `DATA_ENCRYPTION_KEY` | **Las mismas de hoy** si se conserva la base |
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
| Falla apenas se publica, sin ventas nuevas | Publicar la versión anterior del servidor y de la web. La base se queda como está |
| Ya se vendió o se crearon encargados con la versión nueva | **La versión anterior falla:** no muestra las ventas ni deja cobrar. Es mejor corregir y volver a publicar |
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
| El servidor no arranca | Leer el registro en Render. Se detiene a propósito si falta `JWT_SECRET` o `DATA_ENCRYPTION_KEY`, o si la primera tiene menos de 32 letras |
| Todo responde error, pero `/health` está bien | Falta actualizar la base: `migrate status` |
| Una migración falla a la mitad (error P3018) | No repetir: dará P3009 y no avanza. Restaurar la copia, corregir la causa y empezar de nuevo |
| La web abre pero no carga nada | Revisar `VITE_API_URL` en la web y `CORS_ORIGINS` en el servidor |
| La primera visita tarda cerca de un minuto | El servidor gratis estaba dormido |

## Cómo lo probé
26/12/2026, en una computadora con Windows, con bases aparte creadas para el ensayo: primero en MySQL 9.4 y después en TiDB 8.5.3, la misma versión de la base publicada. No toqué nada publicado.

| Prueba | Resultado |
|---|---|
| Copiar una base como la publicada y aplicarle las 23 migraciones que faltan | 14 segundos. Las 44 tablas que ya existían quedaron idénticas |
| Actualizar con una sesión, un pedido y una caja abiertos | Siguen abiertos y el pedido se pudo cobrar |
| Servidor nuevo con la base sin actualizar | `/health` bien, pero la lista, la carta y el ingreso dan error 500 |
| Volver a la versión anterior, sin ventas nuevas | Funciona: pedir, cobrar, ventas y reportes |
| Volver a la versión anterior, con una venta sin caja y un encargado | Falla: no cobra, no muestra las ventas ni la lista de locales del administrador |
| Restaurar la copia y volver a la versión anterior | Funciona completo |
| Provocar una migración que falla | P3018, y P3009 al repetir. Se arregló restaurando la copia |
| Base vacía: migrar, datos iniciales y administrador | Funciona. Con una clave corta no crea el administrador |
| Arrancar sin claves o con una corta | No arranca y dice cuál falta |
| **TiDB:** aplicar las 23 migraciones | 9 segundos. Las 44 tablas que ya existían quedaron idénticas |
| **TiDB:** pedir, cobrar, ventas y reportes con la versión nueva | Funciona |
| **TiDB:** sacar la copia y restaurarla | Las 58 tablas quedan idénticas, con la orden del paso 2 |
| **TiDB:** las 255 pruebas del servidor, como está hoy | **Fallan 26** |
| **TiDB:** con los arreglos para Joseph | Pasan las 257, dos veces seguidas. En MySQL también |

**Falta ensayar** en un ambiente de pruebas en internet.

## Dudas o errores que encontré
- **Corregido en `PASO_A_PRODUCCION.md`:** decía que al volver atrás la base siempre puede quedarse como está, y que los planes de Plus empiezan vacíos.
- **Bloquea, para Joseph:** en TiDB fallan las comandas de cocina, y dos personas a la vez pueden cobrar la misma cuenta o vender el último plato. MySQL lo evita solo; en TiDB hay que pedirlo en `database.ts`. El arreglo está probado y listo para que Joseph lo ponga.
- **Falta del dueño:** cuentas para el ambiente de pruebas, dominio, correo y un servidor que no se duerma.
