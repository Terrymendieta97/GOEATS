# Carta y opciones

## 1. Para qué sirve

La carta es el menú del local en el celular, con sus precios y lo que el cliente puede elegir en cada plato.
El restaurante la arma una vez, y sirve para domicilio, para llevar, la mesa y la caja.

## 2. Quién la usa

| Quién | Qué puede hacer | Qué no puede |
|---|---|---|
| Cliente | Ver la carta, elegir opciones y quitar ingredientes | Cambiar precios |
| Mesero | Ver la carta y elegir opciones al tomar un pedido | Cambiar la carta |
| Caja | Ver la carta y elegir opciones al vender | Abrir la pantalla Menú |
| Dueño y encargado | Crear, cambiar y borrar platos, precios, listas y agotados | Vender algo que incumple las reglas de la sección 4 |
| Cocina | Leer en el pedido lo que se eligió | Ver o cambiar la carta en Menú |

Una sucursal usa la carta y las listas de su central. No edita las listas: solo marca lo que se le agotó.

## 3. Cómo funciona, paso a paso

**Cómo está armada la carta**

1. Una **categoría** agrupa platos: Hamburguesas, Bebidas.
2. Un **plato** tiene nombre, descripción y foto.
3. Una **presentación** es el tamaño que se vende, con su precio: Personal, Familiar.

**Lo que el cliente puede cambiar**

| Qué | Ejemplo | Quién lo decide |
|---|---|---|
| Quitar un ingrediente | Sin cebolla | El cliente, de una lista que escribe el local |
| Elegir en un grupo | Tipo de fréjol, bebida | El cliente, con el máximo que pone el local |
| Lista para elegir | Rollos, gaseosas | Se escribe una vez y la usan varios platos |
| Caja para armar | Caja de 15 bocados con 3 rollos | El cliente reparte los bocados |
| Combo | Hamburguesa con papas incluidas | El local. El cliente no cambia lo fijo |

**El cliente elige un plato**

1. Toca el plato. Si no tiene nada que elegir, entra directo al carrito.
2. Si tiene opciones, se abre una ventana con sus grupos.
3. Elige. La ventana avisa si le falta algo obligatorio.
4. El precio suma los extras y el plato pasa al carrito.

**Una caja para armar**

1. El cliente abre una categoría, como Tempura o Fríos, y toca los rollos que quiere.
2. Cada rollo entra con sus bocados, por ejemplo 5.
3. Tiene que elegir todos los rollos diferentes que caben.
4. Si la caja trae más bocados, completa lo que falta repitiendo los que ya eligió.

Ejemplo: una caja de 20 bocados que acepta 3 rollos. Elige 3, que suman 15, y repite uno para llegar a 20.

**Los cupones en la carta**

1. En la lista de restaurantes, el local con un cupón público muestra una etiqueta, como "Cupón -10%".
2. El cupón no cambia los precios de la carta: se aplica al revisar el pedido. Los pasos están en `04-pedido-del-cliente.md`.
3. Un enlace del local puede traer el código: `/r/nombre-del-local?cupon=CODIGO`. La carta lo aplica sola cuando hay platos en el carrito.

## 4. Reglas

| Regla | Por qué |
|---|---|
| El precio lo pone el servidor. Los precios que mande el navegador se ignoran | Nadie puede cambiarlos desde su aparato |
| No se puede pedir sin elegir lo obligatorio | Cocina necesita saberlo |
| El extra de una variedad se suma una sola vez, sin importar los bocados | Es la regla de precio definida para las cajas |
| Los bocados deben sumar justo lo que trae la caja | Para que no falten ni sobren |
| Si se agota una parte fija del combo, el combo tampoco se vende | No se podría entregar completo |
| Un combo no puede incluir otro combo | Se incluyen sus productos uno por uno |
| Un plato puede tener días, horas, fecha final y locales de venta | Por ejemplo, un almuerzo de lunes a viernes |
| Fuera de su horario, el plato se ve pero no se pide | El cliente sabe cuándo volver |
| El límite diario empieza de nuevo cada día, con la hora de Ecuador. Un pedido cancelado devuelve lo suyo | Para no vender más de lo que hay |
| Lo que lleva alcohol pide confirmar 18 años o más | Al entregar hay que pedir la cédula |
| Un cupón descuenta solo los platos que no están en promoción | El plato en promoción ya tiene su descuento |
| "Cajas y combos" es un adicional que se enciende en Ajustes, Mi local | Un restaurante normal no ve herramientas que no usa |

**Máximos por plato:** 8 grupos, 20 opciones escritas en cada grupo, 12 ingredientes para quitar y 10 productos en un combo.

**Máximos por restaurante:** 20 listas, con 60 opciones cada una.

Apagar "Cajas y combos" solo esconde las herramientas en Menú. Lo que ya se vendía así se sigue vendiendo.

## 5. Por dentro

| Acción | Pantalla | Ruta | Función del servidor |
|---|---|---|---|
| Ver la carta | `pages/PublicCatalog.tsx` | `GET /api/restaurants/public/catalog/:slug` | `getPublicRestaurantCatalog` |
| Crear un plato | `pages/Menu.tsx` | `POST /api/menu/items` | `createMenuItem` |
| Cambiar un plato | `pages/Menu.tsx` | `PUT /api/menu/items/:id` | `updateMenuItem` |
| Cambiar una presentación | `pages/Menu.tsx` | `PUT /api/menu/variants/:id` | `updateVariant` |
| Crear una lista | `components/menu/ChoiceLists.tsx` | `POST /api/menu/lists` | `createList` |
| Ver los cupones públicos del local | `pages/PublicCatalog.tsx` | `GET /api/coupons/public/:restaurantId` | `getPublicRestaurantCoupons` |
| Marcar agotado | `components/menu/ChoiceLists.tsx` | `PUT /api/menu/choices/:id/sold-out` | `setSoldOut` |

**Piezas de la web** (`frontend/src/`)

- `components/DishOptionsDialog.tsx`: la ventana para elegir. Es la misma en la carta, la mesa, la caja y el mesero.
- `components/BoxSizes.tsx`: compara los tamaños de una caja.
- `components/DishGroupsEditor.tsx`: donde el local escribe los grupos.
- `components/menu/ComboEditor.tsx` y `SaleRulesEditor.tsx`: combos, días y horas.

**Reglas en el servidor** (`backend/src/utils/`)

- `dishOptions.ts`: obligatorios, máximos, bocados y precio de los extras. La función principal es `resolveChoices`.
- `choiceLists.ts`: junta el plato con sus listas y agotados. `chooseDish` revisa cada plato al pedir.
- `combos.ts`: lo que trae siempre un combo.
- `saleRules.ts`: días, horas y locales.
- `dailyLimit.ts`: cuánto queda para hoy.

**Tablas**

- `MenuCategory`, `MenuItem` y `MenuItemVariant`: categoría, plato y presentación.
- `ChoiceList` y `ListChoice`: las listas y sus opciones.
- `ChoiceSoldOut`: qué se agotó y en qué local.
- `OrderItem.choices`: lo que eligió el cliente. Se guarda en el pedido, y no cambia aunque la carta cambie después.

Los grupos y los combos se guardan como texto JSON en `MenuItemVariant.options`. Los días y horas van en `MenuItem.saleRules`.

**Pruebas**

- API: `backend/tests/api/opciones.test.mjs`, `variedades.test.mjs` y `combos.test.mjs`.
- Unitarias del servidor: `backend/tests/unit/dishChoices.test.ts`, `bites.test.ts` y `combos.test.ts`.
- Unitarias de la web: `frontend/tests/bites.test.mjs` y `frontend/tests/combos.test.mjs`.

## 6. Si algo sale mal

| Qué pasa | Qué hace el sistema |
|---|---|
| Falta elegir algo obligatorio | Dice qué grupo falta y en qué plato |
| Una opción se agotó mientras elegía | Pide elegir otra |
| Los bocados no suman | Dice cuántos trae la caja y cuántos eligió |
| El plato está fuera de su horario | Dice cuándo está disponible |
| El plato llegó a su límite del día | No deja pedir más de lo que queda |
| La carta cambia con la página abierta | Se actualiza sola, quita del carrito lo que ya no hay y avisa si cambió un precio |
| El dueño quiere borrar algo que un combo usa | No deja |

## 7. Dudas o errores

- **Diferencia dentro de la documentación:** la sección "Opciones de los platos" dice que lo elegido no descuenta inventario. Las opciones que salen de una lista ya pueden tener su receta (`ChoiceIngredient`), como explica después "Inventario por variedad y por combo". Conviene corregir la primera.
- **Para confirmar con Deyvi:** la caja no puede abrir la pantalla Menú (`App.tsx`), pero el servidor sí le permite crear platos y cambiar precios si se llama directo a la API (`menu.routes.ts`). Preguntar si es a propósito. La lista 6.6 de la revisión solo menciona a mesero, cocina y cliente.
