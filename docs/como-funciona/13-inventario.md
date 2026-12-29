# Inventario

> **Borrador.** Falta que Joseph lo compare con la pantalla, lo reescriba con sus palabras y llene "Cómo lo probé".

## 1. Para qué sirve

Lleva la cuenta de los insumos del local. Las compras suman y cada venta resta lo que dice la receta.

## 2. Quién la usa

| Persona | Qué puede hacer | Qué no |
|---|---|---|
| Dueño y encargado | Crean insumos, recetas y proveedores. Anotan compras, pagos y cambios | |
| Cajero | Ve el inventario. Anota compras, pagos a proveedores y cambios | No crea ni borra insumos o proveedores, ni cambia recetas |
| Mesero y cocina | Nada | El servidor los rechaza |

## 3. Cómo funciona, paso a paso

1. **Se crea el insumo:** nombre, unidad, cuánto hay, el mínimo y el costo.
2. **Se escribe la receta** de cada plato: qué insumos lleva y cuánto.
3. **Se anota la compra.** Suma al inventario y el costo del insumo pasa a ser el de esa compra.
4. **Se vende.** Al crear la venta se resta la receta.
5. **Se corrige.** Si algo se dañó o el conteo no coincide, se anota el cambio.

Cada paso deja un **movimiento** con la cantidad, el motivo y el costo de ese momento.

| Motivo | Suma o resta | Cuándo |
|---|---|---|
| Compra (`COMPRA`) | Suma | Al anotar una compra |
| Venta (`VENTA`) | Resta | Al crear la venta |
| Desperdicio (`DESPERDICIO`) | Resta | Al cancelar un pedido ya cocinado, o al anotar algo dañado |
| Corrección de conteo (`AJUSTE_MANUAL`) | Suma o resta | Al crear el insumo con existencia, o al corregir el conteo |

### Qué descuenta una venta

- La receta del plato × la cantidad.
- La de cada variedad o bebida elegida.
- La de cada parte de un combo.

**Ejemplo con bocados:** la receta de una variedad dice 200 g de arroz para 10 bocados. Si el cliente pide 5 bocados, se restan 100 g.

### Compras

- **Al contado:** si hay una caja abierta, también se anota como gasto en ella.
- **A crédito:** queda en "Por pagar". Se paga completa o por partes, y cada pago sale de la caja abierta.

## 4. Reglas

- **El inventario nunca frena una venta.** Puede quedar en negativo; eso avisa que falta anotar una compra.
- **Se descuenta una sola vez,** junto con la venta.
- **Cancelar antes de cocinar no resta nada.** Después de cocinar, los platos listos son desperdicio.
- **Cada local tiene su inventario y sus recetas.** Una sucursal puede copiar las de la central; los insumos nuevos empiezan en 0.
- **Quitar un ingrediente** ("sin cebolla") no cambia lo que se descuenta.
- **Una receta** lleva hasta 40 insumos, sin repetir.
- **Para pagar un crédito** la caja tiene que estar abierta.

## 5. Por dentro

| Parte | Archivos |
|---|---|
| Pantallas | `frontend/src/components/settings/InventoryTab.tsx`, `components/settings/RecipesPart.tsx`, `components/menu/RecipeEditor.tsx` |
| Insumos y movimientos | `backend/src/modules/inventory/inventory.controller.ts` |
| Compras, proveedores y créditos | `backend/src/modules/purchases/purchases.controller.ts` |
| Guardar y copiar recetas | `backend/src/modules/menu/recipes.controller.ts` |
| Cuánto gasta un pedido | `backend/src/utils/recipes.ts`: `suppliesUsed` |
| Restar al vender o cancelar | `backend/src/modules/sales/closeOrder.ts`: `deductSupplies` y `recordWaste` |
| Tablas | `Supply`, `InventoryMovement`, `RecipeIngredient`, `ChoiceIngredient`, `Purchase`, `PurchaseItem`, `PurchaseCredit`, `Supplier` |
| Pruebas | `backend/tests/unit/recipes.test.ts`, `tests/api/recetas.test.mjs`, `tests/api/cierre.test.mjs`, `tests/api/inventario.test.mjs` |

Rutas principales: `/api/inventory/supplies`, `/api/inventory/movements`, `/api/purchases` y `/api/purchases/credits/:id/pay`.

## 6. Si algo sale mal

| Qué pasa | Qué hace el sistema |
|---|---|
| Se cobra dos veces a la vez | Hay una venta y se descuenta una vez |
| Se vende más de lo que hay | Vende igual y queda en negativo |
| Un plato no tiene receta | Se vende y no descuenta nada. "Recetas" muestra cuáles faltan |
| La receta tiene un error | No la guarda y conserva la anterior |
| Se hacen dos abonos a la vez | Cuentan los dos. Si el primero ya paga todo, el segundo se rechaza |
| Se borra un insumo o proveedor con compras | No lo borra y explica por qué |
| Se compra con la caja cerrada | El inventario sube, pero no se anota el gasto (ver la sección 8) |

## 7. Cómo lo probé

_Lo llena Joseph: fecha, cuenta usada, pasos y resultado._

**Comprobado en vivo (28/12/2026).** Entré como dueño y revisé que el inventario tiene sus seis secciones: insumos, recetas, compras, movimientos, proveedores y cuentas por pagar. No alcancé a registrar una compra ni una venta que mueva el stock.

Falta probar: compra que sube el inventario, venta que baja según la receta, cancelar antes y después de cocinar, y un combo o plato con variedades.

- [ ] Compra: sube el inventario
- [ ] Venta: baja lo que dice la receta
- [ ] Cancelar antes y después de cocinar
- [ ] Vender un combo o un plato con variedades

## 8. Dudas o errores que encontré

Comprobados el 27/12/2026 llamando al servidor en la base de pruebas. Falta verlos en pantalla.

### Corregidos el 28/12/2026

Cada uno tiene su prueba en `backend/tests/api/inventario.test.mjs`.

| Qué pasaba | Por qué | Cómo quedó |
|---|---|---|
| Con "Al contar, había más", un insumo de $2 pasaba a costar $0 | La pantalla no envía el costo y el servidor guardaba 0 | Si no llega un costo, el insumo conserva el suyo |
| Con dos abonos de $5 a la vez, la deuda bajaba $5 y no $10 | Los dos leían la deuda antes de que el otro terminara | Van por turno, y la deuda se lee cuando toca el turno |
| Borrar un insumo o un proveedor con compras daba un error técnico (500) con rutas del servidor | La base no deja borrar algo que una compra todavía usa | Se revisa antes y se explica: "ya tiene compras anotadas y no se puede eliminar" |

El primer arreglo no recupera los costos que ya quedaron en $0. Se corrigen editando el insumo o anotando su próxima compra.

### Por decidir con el equipo

1. **Una compra al contado con la caja cerrada** no queda como gasto en ninguna caja, y nadie avisa. ¿Es a propósito?
2. **El interés de una compra a crédito** se guarda, pero no se suma a la deuda. ¿Debería?
3. **El servidor acepta importes imposibles:** un descuento mayor que la compra deja un total negativo, y un abono de $500 pasa en una deuda de $20. La pantalla sí lo impide.
