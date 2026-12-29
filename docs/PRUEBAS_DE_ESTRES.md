# Pruebas de estrés

> **Borrador.** Falta que Joseph lo repase y lo escriba con sus palabras.

## Resumen (28/12/2026)

| Prueba | Antes del arreglo | Después |
|---|---|---|
| 10 clientes piden a la vez | 10 guardados | 10 guardados |
| 20 clientes piden a la vez | **1 guardado** | 20 guardados |
| 50 clientes piden a la vez | **9 guardados** | 50 guardados |
| 10 motorizados toman el mismo pedido | Lo toma uno solo | Lo toma uno solo |
| 100 pantallas en tiempo real | Llegan todos los avisos | Llegan todos los avisos |

**Lo primero que falló** fue guardar pedidos a la vez. Se corrigió el mismo día; la causa está en la sección 2. No se buscó el máximo: 50 clientes es lo más que se probó.

## 1. Lecturas a la vez (26/12/2026)

**Computadora:** Mac con Apple M2 y 8 GB de memoria, Node 24 y PostgreSQL 18. El servidor, la base y la prueba corrieron en la misma máquina.
**Comando:** `node herramientas/pruebas.cjs carga`. Cada fila dura 4 segundos. "Lento" es el tiempo que no superó el 95 % de las respuestas.

| Consulta | Personas a la vez | Por segundo | Normal | Lento | Errores |
|---|---|---|---|---|---|
| Lista de locales | 20 | 7093 | 2 ms | 5 ms | 0 |
| Lista de locales | 100 | 7861 | 12 ms | 15 ms | 0 |
| Lista de locales | 300 | 7887 | 35 ms | 46 ms | 0 |
| Carta | 20 | 384 | 51 ms | 66 ms | 0 |
| Carta | 100 | 403 | 254 ms | 282 ms | 0 |
| Carta | 300 | 440 | 762 ms | 851 ms | 0 |
| Pedidos del dueño | 20 | 41 | 525 ms | 677 ms | 0 |
| Pedidos del dueño | 100 | 54 | 2367 ms | 2520 ms | 0 |

**Qué se ve**
- Nada falló: todas las respuestas fueron correctas.
- La lista de locales es rápida porque el servidor la guarda 30 segundos en memoria.
- Lo más lento es "Pedidos del dueño". La prueba pide `/orders` sin filtros y recibe todo el historial: más de 400 pedidos cada vez.
- Las pantallas no lo piden así: usan `active=1` (solo los abiertos) o `closed=N` (los últimos). Medidas el 28/12/2026, son mucho más rápidas:

| Consulta | Personas a la vez | Por segundo | Normal | Lento | Errores |
|---|---|---|---|---|---|
| Pedidos abiertos (`active=1`) | 20 | 565 | 34 ms | 54 ms | 0 |
| Pedidos abiertos (`active=1`) | 100 | 533 | 190 ms | 216 ms | 0 |
| Pedidos recientes (`closed=30`) | 20 | 227 | 86 ms | 129 ms | 0 |
| Pedidos recientes (`closed=30`) | 100 | 246 | 429 ms | 512 ms | 0 |

## 2. Clientes pidiendo a la vez (28/12/2026)

Cada cliente tiene su cuenta y manda un pedido a domicilio, en efectivo, al mismo local. Después se cuentan los pedidos en la base.

| Clientes a la vez | Guardados antes | Última respuesta antes | Guardados después | Última respuesta después |
|---|---|---|---|---|
| 10 | 10 | 50 ms | 10 | 52 ms |
| 20 | 1 | 5,1 s | 20 | 76 ms |
| 50 | 9 | 10,2 s | 50 | 207 ms |

Antes del arreglo la cantidad cambiaba en cada corrida: en otra se guardaron 14 de 50. Ningún pedido se duplicó ni quedó a medias. El cliente veía "No pudimos guardar tu pedido. Revisa los datos e inténtalo otra vez", aunque sus datos estén bien.

**Por qué pasaba.** El servidor tiene un número fijo de conexiones a la base. Para guardar un pedido tomaba una y, sin soltarla, pedía otra para revisar el límite diario de platos. Si llegaban muchos pedidos juntos, todos tenían una conexión y esperaban la segunda. Nadie avanzaba hasta que se cumplían los 5 segundos de límite.

**El arreglo.** En `backend/src/utils/dailyLimit.ts`, `checkDailyLimits` y `withComboParts` ahora usan la conexión del pedido (`tx`) en vez de pedir otra (`prisma`). La misma revisión se usa al crear un pedido desde la caja o el mesero, y al agregar platos.

**Cómo se comprobó la causa.** Antes de cambiar el código se repitió la prueba con 80 conexiones, y entraron los 50 pedidos en 245 ms. Subir ese número solo alejaba el problema; lo correcto era no pedir la segunda conexión.

**Prueba automática.** `backend/tests/api/limite.test.mjs` manda 40 pedidos a la vez: sin límite se guardan los 40, y con un límite de 5 se guardan exactamente 5. Fallaba antes del arreglo.

**Ojo con el servidor publicado.** Si no se configura otro valor, Prisma abre el doble de los núcleos del procesador más una. Antes del arreglo, un servidor con menos núcleos que esta computadora se habría trabado con menos pedidos a la vez. Después del arreglo tampoco se ha medido ahí.

## 3. Motorizados tomando el mismo pedido (28/12/2026)

Diez motorizados con saldo tocan "Tomar" en el mismo pedido. Se repitió con 5 pedidos.

- En las 5 rondas lo tomó **uno solo**. Los otros 9 recibieron "ya no está disponible o ya fue tomado".
- El motorizado guardado en la base es el que recibió el sí, y solo a él se le cobró, una vez.
- La respuesta más lenta tardó 34 ms.

## 4. Pantallas en tiempo real (28/12/2026)

Cien pantallas del mismo local conectadas mientras entran 15 pedidos, uno tras otro. Se hizo dos veces.

| Qué se midió | Normal | Lento | Peor | Faltaron |
|---|---|---|---|---|
| Llega el aviso | 13 ms | 16 ms | 16 ms | 0 de 1500 |
| Llega el aviso y cada pantalla vuelve a pedir la lista | 508 ms | 617 ms | 638 ms | 0 de 1500 |

La segunda fila depende de cuántos pedidos abiertos haya, porque cada pantalla los descarga todos. Aquí el local tenía unos 110. Antes del arreglo había unos 50, por los pedidos que fallaban, y el tiempo normal fue 333 ms.

El tiempo cuenta desde que el cliente envía el pedido. Las pantallas reales esperan además 0,4 segundos para juntar varios avisos.

## 5. Cómo repetirlas

`node herramientas/pruebas.cjs carga` corre todo en la base `goeats_pruebas` de la computadora, nunca en la compartida. Las pruebas de estrés están en `herramientas/estres.cjs`, y al terminar cancelan los pedidos que crearon.

**Límites de esta medición**
- El servidor, la base y la prueba comparten la misma computadora. En internet se suma el tiempo de la red.
- El servidor de prueba anota cada consulta en un archivo, y eso lo hace algo más lento.
- Los pedidos fueron a domicilio y en efectivo, a un solo local. No se probaron tarjeta ni transferencia.
