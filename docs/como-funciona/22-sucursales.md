# Sucursales

**Escrito por:** Deyvi Masache  **Fecha:** 26/12/2026

## Para qué sirve
Un dueño con varios locales los maneja con **una sola cuenta**. El primer local es la **central** y los demás son sus sucursales. Cada una empieza con el menú de la central y luego lleva sus propios pedidos, mesas, caja y personal.

## Quién la usa
| Puesto | Puede | No puede |
|---|---|---|
| Dueño | Crear, corregir, cerrar y abrir sucursales, y trabajar en cualquiera | Aprobarlas |
| Encargado | Manejar su sucursal: pedidos, menú, personal y caja | Ver las otras, la central o la suscripción |
| Mesero, caja y cocina | Trabajar en su local | Entrar a otro |
| Administrador de GoEats | Aprobar o rechazar, con un motivo | |

## Cómo funciona, paso a paso
### Crear una
1. El dueño entra a Ajustes, Sucursales, "Crear sucursal".
2. Escribe nombre, teléfono y dirección, y marca el punto en el mapa. Si el mapa está lejos, primero se acerca: así nadie marca una calle equivocada.
3. Queda "Por aprobar". Todavía no la ve ningún cliente.
4. El administrador la revisa y la aprueba. Si la rechaza, escribe el motivo; el dueño lo lee, toca "Corregir y enviar" y la pide otra vez.

### Trabajar en ella
1. El dueño toca "Trabajar aquí", o elige el local arriba del menú de la izquierda.
2. Desde ese momento todo lo que ve y cambia es de esa sucursal.
3. En Personal puede crear un **encargado**. Ese puesto solo existe en las sucursales.

### El menú
1. Los platos marcados "De la central" se cambian en la central, y el cambio llega solo.
2. En la sucursal se puede cambiar el precio, poner una promoción u ocultar el plato. La central no se toca.
3. "Volver a lo de la central" quita esos cambios.
4. La sucursal también puede crear platos solo para ella.

## Reglas
- **Hasta 50 sucursales** por dueño. Una sucursal no puede tener sucursales.
- **No se cierra con trabajo pendiente:** primero se terminan los pedidos y se cierra la caja.
- **Cerrar no borra nada:** el menú, las ventas y el personal se guardan, y deja de cobrarse.
- **Si la cerró GoEats, el dueño no la puede abrir:** tiene que escribir a Soporte.
- **Para salir en la lista de restaurantes** necesita un plato en promoción, como cualquier local.
- **Cómo la ven los clientes:** junto a la marca o como un local aparte. Lo elige el dueño.
- **Reportes** muestra al dueño la suma de todos sus locales y el detalle del local donde está.

## Por dentro
| Qué | Dónde |
|---|---|
| Pantallas | `components/settings/BranchesTab.tsx`, `TeamTabs.tsx` (personal), `pages/Menu.tsx` y `pages/Reports.tsx` |
| Servidor | `backend/src/modules/branches/`: `branches.routes.ts` y `menuMirror.ts` (copia el menú de la central) |
| Tablas de la base | `Restaurant` con `parentId` (de qué central es), `ownListing` y `closedByOwner` |
| Cómo sabe en qué local estás | La pantalla manda el número del local en `x-restaurant-id`, y el servidor revisa que sea tuyo |
| Pruebas | `tests/api/sucursales.test.mjs` y `sucursales-dinero.test.mjs` |

## Qué pasa si algo sale mal
| Si pasa esto | El sistema hace esto |
|---|---|
| No marcó el punto en el mapa | Avisa "Marca en el mapa dónde está la sucursal" y no la crea |
| Toca dos veces "Crear sucursal" | Se crea una sola |
| Alguien cambia el número del local para entrar a otro | Responde "No puedes entrar a este local" |
| Quiere cerrarla con pedidos o caja abierta | No deja y dice qué falta terminar |

## Cómo lo probé
26/12/2026, en una computadora con Windows y base local. Todo desde la pantalla, con las cuentas del dueño y del administrador.

| Prueba | Resultado |
|---|---|
| Crear con doble toque y punto en el mapa | Una sola, "Por aprobar", y su carta no abre |
| Aprobarla | El dueño ya puede trabajar en ella |
| Rechazarla sin motivo | No deja |
| Rechazarla con motivo, corregir y enviar | El dueño lee el motivo y vuelve a "Por aprobar" |
| Cambiar el precio de $7.90 a $9.25 en la sucursal | La central sigue en $7.90 |
| Ocultar un plato en la sucursal | En la central se sigue vendiendo |
| Entrar como encargado | Ve lo suyo. No ve sucursales, suscripción ni la central |
| Cerrarla con la caja abierta | No deja y lo explica |
| Cerrar y abrir de nuevo | Cerrada, su carta no abre. Abierta, vuelve |

**Falta:** probar en pantalla que no deja cerrarla con pedidos sin terminar. Con la caja abierta sí lo probé.

## Dudas o errores que encontré
- **Arreglado:** al aprobar decía "aparece para los clientes", pero sin promoción no sale en la lista. Ahora lo explica.
