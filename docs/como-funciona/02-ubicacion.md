# 02. Ubicación

> Borrador hecho con ayuda de IA a partir del código, el 26 de diciembre de 2026. Falta que Janneth lo compare con la pantalla, lo reescriba con sus palabras y llene la sección 7.

## 1. Para qué sirve

El cliente marca en un mapa dónde quiere recibir, y GoEats le muestra solo los restaurantes que llegan hasta ahí.
Así nadie arma un pedido que el local no puede entregar.

## 2. Quién la usa

| Quién | Qué puede hacer | Qué no puede |
|---|---|---|
| Visitante sin cuenta | Marcar un punto, que se guarda solo en su aparato | Guardar varias ubicaciones |
| Cliente, dueño y motorizado con cuenta | Guardar hasta 5, elegir la principal, cambiarlas y borrarlas | Ver o cambiar las de otra persona |
| Caja, mesero, cocina y encargado | No ven el ícono de ubicación, porque no piden con esa cuenta | — |
| Dueño, para su local | Marcar el punto del restaurante en Ajustes, Ubicación | — |

## 3. Cómo funciona, paso a paso

**La pantalla inicial**

Quien entra a la portada o a la lista de restaurantes sin haber elegido un lugar ve primero "La comida que te gusta, a tu puerta". Los restaurantes no se cargan hasta que elige.

1. Elige su lugar de una de estas formas:
   - escribe su calle y ciudad, y toca una de las sugerencias;
   - toca **Usar mi ubicación actual**;
   - toca **Elegir en el mapa**, marca su puerta y toca **Confirmar esta ubicación**;
   - con cuenta, toca **Mis direcciones guardadas**.
2. Si escribió la dirección, toca **Ver restaurantes**.
3. La pantalla no vuelve a salir en ese aparato, porque el lugar queda guardado.

No sale a caja, mesero, cocina, encargado ni administrador. Tampoco en la carta de un local, el QR de una mesa, el ingreso ni las páginas informativas.

**Elegir dónde recibir**

1. Toca el ícono del pin en la barra. Un punto rojo avisa que todavía no ha elegido.
2. Marca el lugar de una de estas formas:
   - elige su ciudad en la lista y después busca su calle;
   - toca **Estoy aquí**, para usar el GPS;
   - toca el mapa. Si está muy lejos, el primer toque solo acerca el mapa.
3. Si hace falta, arrastra el pin hasta la puerta.
4. Con cuenta, revisa la dirección, agrega una referencia y le pone nombre: Casa, Trabajo u otro.
5. La lista cambia y muestra solo los locales que llegan.

**Qué locales aparecen**

1. El servidor envía la lista de locales, con el punto de cada uno y el límite de kilómetros.
2. El teléfono mide la distancia en línea recta entre cada local y el cliente.
3. Muestra los que están dentro del límite. La carta de cada local abre siempre con su enlace.
4. Si una marca tiene varias sucursales, sale una sola tarjeta: la abierta más cercana.

**Al pedir**, el servidor vuelve a medir la distancia. No confía en la cuenta que hizo el teléfono.

## 4. Reglas

| Regla | Por qué |
|---|---|
| El límite es de 10 km en línea recta. Se cambia con `DELIVERY_MAX_KM` | Es la distancia máxima de entrega |
| Se guardan hasta 5 ubicaciones | Es el máximo definido, en la web y en el servidor |
| Siempre hay una principal. Si se borra, la más antigua toma su lugar | Con ella se decide qué locales se ven |
| Un local sin punto en el mapa no aparece a quien ya eligió ubicación | No se sabe si llega |
| El enlace propio y el QR de un local abren siempre | Se puede comer ahí o retirar |
| La lista de restaurantes no recibe el punto del cliente | Privacidad: la cuenta se hace en su teléfono |
| Una posición con más de 500 m de error no marca el punto | Una computadora sin GPS puede señalar otra ciudad |
| Sin ninguna ubicación, el mapa abre en todo el Ecuador | GoEats no es de una sola ciudad |
| En el mapa se elige la ciudad antes de buscar la calle. Solo salen ciudades con locales | Para no confundir calles del mismo nombre |
| Un cruce se busca con "y", como "Bolívar y Rocafuerte, Loja" | Muchas direcciones del país son esquinas |

**Sobre la privacidad:** la lista no recibe el punto, pero otros servicios sí. Para poner nombre a la calle, el mapa envía el punto a Nominatim. Al buscar, envía el texto y el centro de la búsqueda a Photon y a Nominatim. Si se busca un cruce, también puede enviar los nombres de las calles a Overpass. Las ubicaciones de una cuenta y la de cada pedido a domicilio sí se guardan en GoEats.

## 5. Por dentro

| Acción | Pantalla | Ruta | Función del servidor |
|---|---|---|---|
| Lista de locales | `pages/Home.tsx`, `pages/Aggregator.tsx` | `GET /api/restaurants/public/list` | `getPublicRestaurantList` |
| Ver mis ubicaciones | `components/site/MyPlaces.tsx` | `GET /api/orders/customer/addresses` | `getMyAddresses` |
| Agregar | `MyPlaces.tsx`, `pages/CustomerLocationSetup.tsx` | `POST /api/orders/customer/addresses` | `createAddress` |
| Cambiar | `MyPlaces.tsx`, `CustomerLocationSetup.tsx` | `PUT /api/orders/customer/addresses/:id` | `updateAddress` |
| Hacer principal | `MyPlaces.tsx` | `POST /api/orders/customer/addresses/:id/default` | `setDefaultAddress` |
| Borrar | `MyPlaces.tsx` | `DELETE /api/orders/customer/addresses/:id` | `deleteAddress` |
| Revisar la distancia al pedir | `pages/PublicCatalog.tsx` | `POST /api/restaurants/public/catalog/:slug/order` | `createPublicOrder` |

**Piezas de la web** (`frontend/src/`)

- `components/site/LocationGate.tsx`: la pantalla inicial y su mapa grande.
- `utils/locationGate.ts`: decide a quién le sale.
- `components/site/PlaceBar.tsx`: el ícono del pin, la barra y la ventana para elegir.
- `components/MapPicker.tsx`: el mapa, el buscador y **Estoy aquí**.
- `components/checkout/PlaceFields.tsx`: mapa, dirección, referencia y nombre.
- `hooks/usePlace.ts`: decide qué ubicación vale: la principal de la cuenta o, si no hay, la del aparato (`goeats_place`).
- `utils/nearby.ts` y `utils/shipping.ts`: filtran por distancia y la calculan.
- `utils/streetSearch.ts`: busca ciudades, calles y cruces. `map/goeatsMap.ts`: crea el mapa y los pines.

**Servidor** (`backend/src/`): `modules/orders/addresses.controller.ts`, `modules/restaurants/restaurants.controller.ts` y `utils/shipping.ts`.

**Tablas**

- `CustomerAddress`: las ubicaciones guardadas. `isDefault` marca la principal.
- `User`: guarda una copia de la principal en los campos `delivery...`.
- `Restaurant`: `mapLatitude` y `mapLongitude` son el punto del local.

**Pruebas**

- `frontend/tests/nearby.test.mjs`: qué locales salen según la distancia.
- `frontend/tests/locationGate.test.mjs`: a quién le sale la pantalla inicial.
- `frontend/tests/map.test.mjs`: dibujo del mapa y enlaces.
- `backend/tests/api/ubicaciones.test.mjs`: máximo de 5, borrar y no tocar las de otra persona.

## 6. Si algo sale mal

| Qué pasa | Qué hace el sistema |
|---|---|
| Ningún local llega | Lo dice y muestra **Cambiar ubicación** |
| No hay GPS o no se dio permiso | Pide buscar la calle o tocar el mapa |
| El GPS solo da una zona aproximada | Acerca el mapa, avisa y no marca el punto |
| El buscador no responde | Pide tocar el mapa |
| No se encuentra el nombre de la calle | El punto vale igual, y la persona escribe la dirección |
| Intenta guardar la sexta ubicación | No deja y pide borrar una |
| Pide desde más de 10 km | El servidor rechaza el pedido y dice a cuántos km está |

## 7. Cómo lo probé

_La llena Janneth: fecha, pasos y resultado._

## 8. Dudas o errores

- **Error comprobado, nivel Importante:** en la pantalla inicial, si el GPS solo da una zona aproximada, el aviso queda tapado por el mapa. La persona no sabe por qué no se marcó su casa. Ver `docs/REVISION_6.1_JANNETH.md`, error 6.
- **Para confirmar con el ingeniero:** en el mapa no se puede buscar una calle si la ciudad no está en la lista. Quien vive en otra ciudad solo puede tocar el mapa.
- **Para revisar con el abogado:** la política de privacidad no nombra a Overpass, que ahora también recibe búsquedas de cruces.
- **Diferencia entre documentos:** `REVISION_DEL_EQUIPO.md` dice que en Loja solo sale El Artesanal. Con los datos de muestra actuales también sale Maku Sushi. Hay que preguntarle a Deyvi si es a propósito.
- **Por decidir:** los ejemplos "24 de Mayo y Mercadillo" de los campos de dirección son calles de Loja. La regla dice que nada quede fijo en una ciudad. Preguntar si los ejemplos también cuentan.
- **Sin probar:** el GPS en un teléfono real. Desde el celular, con la IP de la computadora, no funciona porque la página no es https.
