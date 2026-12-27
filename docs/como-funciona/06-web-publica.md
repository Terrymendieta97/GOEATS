# 06. Web pública

> Borrador hecho con ayuda de IA a partir del código, el 26 de diciembre de 2026. Falta que Janneth lo compare con la pantalla, lo reescriba con sus palabras y llene la sección 7.

## 1. Para qué sirve

Son las páginas que cualquiera ve sin tener cuenta: buscar comida, conocer el sistema para restaurantes y unirse como motorizado.
Aquí el local consigue clientes, y GoEats consigue locales y motorizados.

## 2. Quién la usa

| Quién | Qué puede hacer | Qué no puede |
|---|---|---|
| Visitante sin cuenta | Buscar, elegir dónde recibe, ver cartas y precios, escribir a soporte | Comprar Plus |
| Cliente con cuenta | Lo mismo, con sus ubicaciones guardadas y su pedido en curso en la portada | — |
| Dueño de un restaurante | Ver cómo funciona, cuánto cuesta y registrar su local | Aparecer en la lista antes de que lo aprueben y ponga su promoción |
| Motorizado | Calcular cuánto gana y registrarse | Repartir antes de que GoEats active su cuenta |
| Administrador | Cambiar los precios y tarifas que se ven aquí | Cambiar los demás textos: están en el código |

## 3. Cómo funciona, paso a paso

**Las páginas**

| Dirección | Para qué |
|---|---|
| `/` | Buscar, elegir por antojo, ver platos en promoción y entrar a un local |
| `/restaurants` | La lista completa, por categorías |
| `/para-restaurantes` | Qué incluye el sistema, cuánto cuesta y cómo registrarse |
| `/para-motorizados` | Calculadora de ganancia, cómo es una entrega y requisitos |
| `/plus` | Qué da Plus, cuánto se ahorra y los planes |
| `/support` | Escribir a GoEats |
| `/privacidad` | Qué datos se guardan y para qué |
| `/eliminar-cuenta` | Qué se borra, qué se conserva y el botón para hacerlo |

**Alguien entra a pedir**

1. Abre la portada. Si todavía no eligió un lugar, sale primero la pantalla que pide la ubicación. Ver `02-ubicacion.md`.
2. Escribe su dirección, usa su ubicación actual o marca el mapa.
3. La lista deja solo los locales que llegan hasta ahí.
4. Busca un plato o un local, o toca un antojo, como Pizza.
5. Entra a la carta del local.

**Un restaurante se une**

1. Lee la página y toca "Registrar mi restaurante".
2. GoEats revisa sus datos y lo aprueba.
3. Sube su carta y pone su promoción. Desde ahí sale en la lista.

**Los planes del restaurante**

`/para-restaurantes` muestra los planes activos que tiene el administrador, con su precio y su tope de pedidos completados y de facturas al mes. Si hay una campaña de lanzamiento abierta, la anuncia. Las sucursales pueden compartir el plan del local central o tener uno propio.

**Las calculadoras**

- **Motorizado:** elige la distancia y ve cuánto le queda, con un pedido normal o uno Plus.
- **Restaurante:** elige el valor de la comida y ve que recibe todo.
- **Plus:** elige pedidos y distancia, y ve si le conviene.

## 4. Reglas

| Regla | Por qué |
|---|---|
| Los precios y tarifas que cambia el administrador salen del servidor | Si los cambia, la web también |
| Si no se pueden leer, esa parte no sale o dice que está cargando | Para no mostrar un número inventado |
| Con ubicación, solo salen los locales que llegan. El máximo es 10 km en línea recta, si no se configura otro | Es el mismo límite que se revisa al pedir |
| La distancia se calcula en el teléfono. La lista de locales no recibe el punto del cliente | Privacidad |
| Primero salen los locales abiertos y al final los cerrados | Que lo primero se pueda pedir |
| La portada muestra hasta 12 platos en promoción, 3 por marca como máximo | Para que no los ocupe un solo local |
| No salen platos agotados, vencidos ni de locales cerrados | No se podrían pedir ahora |
| Una marca con varias sucursales sale una sola vez | Con ubicación, dice cuál atiende |
| Un local suspendido o sin aprobar no aparece | Todavía no puede vender |
| Cualquiera puede borrar su cuenta, escribiendo ELIMINAR | Las tiendas de apps piden una página para hacerlo |

## 5. Por dentro

| Acción | Pantalla | Ruta | Función del servidor |
|---|---|---|---|
| Ver los locales | `pages/Home.tsx` y `pages/Aggregator.tsx` | `GET /api/restaurants/public/list` | `getPublicRestaurantList` |
| Ver platos en promoción | `pages/Home.tsx` | `GET /api/site/promos` | `getPromoDishes` |
| Ver precios y tarifas | `Home`, `PlusPromo`, `ForRestaurants` y `ForDrivers` | `GET /api/site/terms` | `getTerms` |
| Escribir a soporte | `components/SupportModal.tsx`, desde `pages/SupportPage.tsx` | `POST /api/support/ticket` | `createTicket` |
| Eliminar la cuenta | `pages/DeleteAccount.tsx` | `DELETE /api/auth/account` | `deleteMyAccount` |

`pages/Privacy.tsx` es solo texto: no pide nada al servidor.

**Piezas de la web** (`frontend/src/`)

- `components/site/SiteChrome.tsx`: cabecera, pie, buscador, preguntas y pasos.
- `components/site/useStore.ts`: trae locales, promociones y precios, y los mantiene al día.
- `components/site/storeRules.ts`: búsqueda, antojos y calculadoras.
- `components/site/PlaceBar.tsx` y `hooks/usePlace.ts`: dónde recibe el cliente.
- `utils/nearby.ts`: qué locales llegan.
- `utils/seo.ts`: título y descripción de cada página para Google.
- `styles/site.css`: el diseño. Sus clases empiezan con `st-`.

`frontend/scripts/sitemap.mjs` hace la lista de páginas para los buscadores.

**Servidor:** `backend/src/modules/site/` y `backend/src/utils/publicRestaurant.ts`, que dice qué locales se pueden ver.

**Tablas:** esta parte solo lee `Restaurant`, `RestaurantPlanTier`, `MenuItemVariant`, `SaaSPlan`, `DeliveryRate` y `PlatformSetting`. El mensaje a soporte no se guarda en ninguna tabla: sale por correo.

**Pruebas**

- API: `backend/tests/api/sitio.test.mjs`. Borrar la cuenta: `app.test.mjs`.
- Unitarias de la web: `frontend/tests/site.test.mjs` y `nearby.test.mjs`.

## 6. Si algo sale mal

| Qué pasa | Qué hace el sistema |
|---|---|
| No carga la lista de locales | Pide revisar la conexión. Si ya había una en pantalla, la deja |
| Nadie entrega en esa ubicación | Lo dice y ofrece cambiarla |
| La búsqueda no encuentra nada | Lo dice y ofrece ver todos los locales |
| Una foto de la portada no carga | Usa la siguiente, o una foto propia de GoEats |
| Falta el nombre, el correo o el detalle en soporte | Pide completarlos |
| Envía más de 5 mensajes a soporte en una hora | Pide intentar más tarde |
| Quiere borrar la cuenta con un pedido en curso, un pago en revisión o saldo a favor | No la borra y dice por qué |
| El único dueño de un local quiere borrar su cuenta | No la borra: el local quedaría sin dueño |
| Una dirección no existe | Lleva a la portada |

## 7. Cómo lo probé

_La llena Janneth: fecha, pasos y resultado._

## 8. Dudas o errores

- **Visto en el código, falta probar:** el formulario de soporte responde que el mensaje se envió sin esperar al correo. Si el correo falla, la persona no se entera, y el mensaje no queda guardado (`support.controller.ts`). Preguntar a Deyvi si se guarda en una tabla.
- **Error comprobado, nivel Importante:** en `/support`, el correo de contacto sale cortado en el celular. Ver `docs/REVISION_6.2_JANNETH.md`, error 2.
- **Texto que no siempre se cumple:** `/para-restaurantes` dice que todos los locales tienen al menos una promoción. Un local que ya entró en la lista sigue ahí aunque se le termine. Preguntar si se cambia el texto.
- **Para confirmar con Deyvi:** `/eliminar-cuenta` no está en la lista de páginas para buscadores (`utils/seo.ts` y `sitemap.mjs`). Su título es solo "GoEats" y se marca para que Google no la muestre. Preguntar si es a propósito.
- **Para revisar con el abogado:** la política de privacidad no nombra a PayPhone, que cobra Plus, la suscripción del local y ahora también la comida.
- **Pendiente:** que un abogado lea los textos de privacidad y de eliminar cuenta.
- **Pendiente:** ver las páginas en un iPhone y con la letra del teléfono en grande.
