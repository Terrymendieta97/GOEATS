# GoEats: diagnóstico y línea de trabajo

22 de diciembre de 2026

## 1. Conclusión

GoEats es un MVP amplio y con buena base, pero **todavía no debe operar con dinero real**. Cubre mesa, cocina, caja, domicilio y motorizado, y la seguridad entre restaurantes está bien resuelta. Fallan cuatro cosas que un restaurante no perdona: la factura, el inventario, el cobro con tarjeta y los avisos cuando la app está cerrada.

El orden propuesto es: corregir el dinero, salir con un piloto pequeño en Loja, darle al motorizado una app de verdad y después diferenciarse.

## 2. Qué se revisó

Se trabajó sobre una copia temporal, con una base de datos desechable. El código del proyecto no se modificó.

| Comprobación | Resultado |
|---|---|
| Tipos del backend (`tsc`) | Sin errores |
| Compilación de la web | Correcta. Un solo archivo JavaScript de 1,77 MB (458 KB comprimido) |
| Pruebas de API del proyecto | 19 de 19 |
| Migraciones contra el esquema | Coinciden |
| Reglas de estilo de la web (ESLint) | 366 errores, 292 por uso de `any` |
| Dependencias de producción | Backend: 1 crítica y 7 altas. Web: 1 alta y 1 moderada |
| Pedido a domicilio completo | Funciona de punta a punta, con las fallas de la sección 4 |
| 12 vistas en celular y escritorio | Sin errores de página ni desborde horizontal |

**No se comprobó:**

- La app Flutter en ejecución, porque Flutter no está instalado. Se leyeron sus flujos principales de código.
- El envío real al SRI, un celular físico, la carga con muchos usuarios y el sitio publicado.
- Todas las pantallas a fondo. `POS.tsx`, `Settings.tsx` y `SuperAdmin.tsx` se revisaron por búsquedas y no línea por línea.

## 3. Lo que ya está bien

- **Aislamiento entre restaurantes:** el local sale de la sesión, no del navegador.
- **Dinero calculado en el servidor:** precios, envío, promociones y planes.
- **Concurrencia cuidada:** dos motorizados no toman el mismo pedido y una mesa no se cobra dos veces.
- **Reglas de pedido claras:** los estados no se pueden saltar y toda cancelación lleva motivo.
- **Entrega con código**, revisión de entregas sin código y saldo reservado por el efectivo en camino.
- **Marca con personalidad** en la portada y el catálogo.

## 4. Fallas encontradas

### Críticas: resolver antes de cobrar a un cliente real

| # | Falla | Evidencia | Dónde |
|---|---|---|---|
| C1 | **La factura sale por más de lo cobrado.** El menú ya incluye IVA y la factura lo vuelve a sumar | Venta de $15,80: factura de $18,17 | `backend/src/services/sri/sri-billing.service.ts` |
| C2 | **La factura ignora el descuento** | Venta de $14,80 con descuento: factura de $18,17 | El mismo archivo (`descuento: 0`) |
| C3 | **Ningún local puede facturar.** No hay pantalla ni ruta para guardar los datos del emisor y la firma. Sin firma, la factura queda como "FIRMADA" | No existe código que cree un `Issuer` | `sri-billing.service.ts`, `Settings.tsx` |
| C4 | **Los pedidos a domicilio no descuentan inventario** | 5 unidades entregadas: el insumo siguió en 100. En caja sí bajó | Solo descuenta `sales.controller.ts` |
| C5 | **Los pedidos a domicilio no generan venta ni factura.** Los reportes los suman aparte | 0 ventas registradas tras la entrega | `delivery.controller.ts`, `completeDelivery` |
| C6 | **No hay cobro con tarjeta.** Es un simulador que acepta cualquier identificador; está apagado por defecto | Lectura de código | `restaurants.controller.ts`, `saas.controller.ts` |

### Altas

| # | Falla | Consecuencia |
|---|---|---|
| A1 | La cédula se guarda en texto plano | `REQUISITOS_GOEATS.md` (RNF-01) dice que va cifrada. No es así |
| A2 | La comisión de pedidos por transferencia solo se calcula en un informe. No hay cuenta por cobrar, pagos ni cierre por local | GoEats paga al motorizado y no tiene cómo registrar que el local pagó |
| A3 | El límite diario por plato no se aplica | Con límite 1 se aceptó un pedido de 5 |
| A4 | El GPS del motorizado depende de la página abierta | Al bloquear el teléfono o abrir otra app, el navegador puede cortar el seguimiento |
| A5 | No hay avisos con la app cerrada. `sw.js` los recibiría, pero nada suscribe ni envía | Se pierden pedidos en cocina, reparto y cliente |
| A6 | La sesión se cierra tras 1 hora sin tocar la pantalla y a las 8 horas siempre | Afecta a cocina y a motorizados en plena jornada |
| A7 | No hay recuperación de contraseña | Cada olvido termina en soporte manual |
| A8 | La caja no funciona sin internet | Un corte detiene el local |
| A9 | La app Flutter no puede pedir a domicilio: no envía la ubicación y el servidor responde error 400. Tampoco recibe cambios en vivo, porque se conecta sin sesión y escucha eventos con otros nombres | Hoy no es publicable |
| A10 | Al activar o pausar un motorizado, la respuesta incluye el hash de su contraseña | Solo la ve el administrador, pero no debe salir del servidor |
| A11 | Dependencias con vulnerabilidades (`bcrypt`/`tar`, `nodemailer`, `prisma`, `react-router`) | Hay que actualizar y evaluar cuáles son explotables aquí |

### Medias

- **Dinero en `Float`:** debe pasar a decimal exacto antes de acumular historial.
- **Un solo servidor:** límites de intentos, pedidos duplicados y sesiones cerradas viven en memoria. Con dos servidores dejan de ser fiables.
- **Imágenes y comprobantes dentro de la base:** la encarecen y la vuelven lenta.
- **Listas sin paginar:** pedidos, ventas y movimientos de billetera descargan todo el historial.
- **Mapas con servicios públicos gratuitos** (OSRM, Nominatim, ipwho): sin garantía de servicio.
- **Envío calculado en línea recta:** en Loja, con cuestas y ríos, subestima el recorrido real.
- **SRI:** una respuesta "EN PROCESO" se guarda como "RECHAZADA", no hay cola de reintentos y la fecha depende de la zona horaria del servidor.
- **Impresión por el navegador:** no hay impresión térmica directa por área.
- **Archivos muy grandes:** `Settings.tsx` (4.538 líneas), `SuperAdmin.tsx` (3.388), `POS.tsx` (3.150). Además hay unas 15.000 líneas de CSS y 2.804 estilos escritos en línea.
- **Sin integración continua ni registro de errores**, y las pruebas no cubren factura, inventario, caja ni billetera.
- **Documentos que se contradicen:** `docs/repartidores/` habla de deuda hasta $50, mientras el código exige saldo prepago.

### De experiencia

- El aviso "Avisos de cocina" aparece en todas las pantallas del dueño, incluso Reportes y Ajustes.
- "Vaciar Sistema (Reset)" está junto a "Salir" en el panel del administrador. El servidor lo bloquea, pero no debería mostrarse.
- El texto de la barra "Guardar Todos los Cambios" casi no se lee.
- En el panel del administrador, 93 de 100 controles visibles miden menos de 44 px de alto o 24 px de ancho.
- El catálogo de muestra no tiene fotos de platos, lo que más ayuda a decidir una compra.
- El motorizado sin pedidos ve una pantalla vacía. Faltan ganancias del día, zonas con demanda y un botón de conectado.
- Faltan 7 archivos de fuentes de la marca; se ve una fuente sustituta.

## 4B. Comparación con el sistema de referencia (22 de diciembre)

`goeats-main` contiene la rama `main` del proyecto, más antigua que la carpeta de trabajo, y `LIMPIO`: el sistema PHP completo de un solo restaurante. Se compararon sus acciones, tablas e informes con el código actual. Fue lectura de código; el sistema PHP no se ejecutó.

De la versión `main` no se perdió ninguna función: solo se quitó la ruta `complete-profile`, y se añadieron direcciones, incidencias, calificaciones y reservas.

### Falta o está incompleto

| # | Función del sistema PHP | Hoy | Prioridad |
|---|---|---|---|
| P1 | Pago mixto, parte en efectivo y parte en tarjeta | La caja guarda un solo método | Alta |
| P2 | Precuenta para la mesa antes de cobrar | No existe | Alta |
| P3 | Impresión por área: cocina y bar, cada una con su impresora | Solo comanda por la ventana de impresión del navegador. La tabla de impresoras existe, sin uso | Alta |
| P4 | Comprobante impreso de la venta y reimpresión | No existe en caja | Alta |
| P5 | Opciones del plato con un máximo ("elige 2 salsas") | Solo quitar ingredientes y escribir una nota | Alta |
| P6 | Inventario de productos sin receta, como una gaseosa | Solo se descuentan insumos con receta | Alta |
| P7 | Anular una compra y devolver su inventario | No existe | Alta |
| P8 | Compra con tipo y fecha del documento, observaciones y cuotas | Solo número de documento y una fecha de vencimiento | Media |
| P9 | Entradas y salidas con varios insumos y anulación | De una en una, sin anular | Media |
| P10 | Kardex valorizado por insumo | Lista de movimientos; las ventas quedan con costo 0 | Media |
| P11 | Informes: forma de pago, impuestos, descuentos, clientes, compras, proveedores, cajas, ingresos, egresos, remuneraciones y balance | Hay panel, ventas, productos, y meseros con cocina | Media |
| P12 | Exportar a Excel | No existe | Media |
| P13 | Gasto con comprobante y empleado, y anulación | Importe, descripción y categoría | Media |
| P14 | Domicilio pedido por teléfono y tomado en caja | El servidor lo admite; la caja solo muestra Mesa y Llevar | Media |
| P15 | Meta de venta por día | El panel la muestra, pero no hay dónde escribirla | Media |
| P16 | Crear y editar áreas de producción | Se crean al registrar el local y no se pueden cambiar | Media |
| P17 | Turnos, sucursales y almacenes | No existen | Baja: Fase 4 |
| P18 | Series por tipo de documento y tiraje de notas de venta | No existe | Según el contador |

**Aclaración sobre A3.** El "límite" del PHP es el máximo de opciones que puede marcar el cliente, no una cantidad diaria. El sistema nuevo lo convirtió en límite diario y tampoco lo aplica. Conviene tener los dos: máximo de opciones (P5) y límite diario que funcione.

**Texto equivocado.** El menú dice que los platos con área "pagan 12 % de IVA" y sin área 0 %. El cobro usa el IVA del local, 15 % por defecto, para todos.

### Lo que no se debe copiar
Los comprobantes SUNAT y el impuesto a las bolsas son de Perú. Tampoco conviene migrar el código PHP: se toma la función y se construye sobre el sistema actual.

### Lo que el sistema nuevo ya supera
Varios restaurantes, tiempo real, motorizados con billetera e incidencias, reservas, unión de mesas, promociones, calificaciones, Plus, varias direcciones por cliente y permisos por puesto.

## 5. Qué significa "el mejor"

Competir en todo el mundo a la vez no es una estrategia. La ventaja posible es unir en un solo sistema lo que hoy un restaurante compra por separado: caja, cocina, factura y reparto propio.

| Para quién | Promesa | Cómo se mide |
|---|---|---|
| Restaurante | Mesa, mostrador y domicilio cuadran en una sola caja, con factura | Diferencia de caja; facturas autorizadas al primer intento |
| Cliente | Sabe cuánto paga y cuándo llega, y se cumple | Entregas a tiempo; pedidos cancelados; clientes que repiten |
| Motorizado | Sabe cuánto gana antes de aceptar y cobra sin discutir | Ganancia por hora; minutos de espera en el local |
| GoEats | Gana en cada pedido, incluido el envío del plan Plus | Margen por pedido |

## 6. Línea de trabajo

Cada fase se cierra solo cuando cumple su condición de salida.

### Fase 0. Base segura para trabajar
- Trabajar desde el repositorio de Git: esta carpeta no lo es, así que no hay historial ni forma de deshacer.
- Pruebas automáticas en cada cambio, registro de errores y copias de seguridad con restauración probada.
- Actualizar las dependencias vulnerables y corregir A10.

**Salida:** ningún cambio entra sin pasar las pruebas y una copia se restauró con éxito.

### Fase 1. Dinero, factura e inventario correctos
- Un único cierre de venta para caja, para llevar y domicilio (C4, C5, A3).
- Corregir IVA y descuentos de la factura, crear la pantalla del emisor y la firma cifrada, y añadir cola de reintentos (C1 a C3).
- Regla del 22 de diciembre: el cliente paga el envío al motorizado, el local no paga comisión y no hay propinas. Sustituye a A2.
- Pago mixto en caja (P1), porque cambia la forma de registrar la venta.

**Salida:** 100 pedidos de prueba mixtos cuadran al centavo entre pedido, caja, billetera, inventario y factura, y el SRI autoriza en su ambiente de pruebas.

### Fase 1B. Lo que un restaurante usa cada día
- Precuenta, comprobante y comanda separada por área (P2 a P4).
- Opciones de plato con máximo y precio adicional, y límite diario que se cumpla (P5, A3).
- Productos sin receta, anulación de compras y movimientos, y kardex con costo (P6 a P10).
- Informes que faltan y exportación (P11, P12); gastos, domicilio desde caja, metas y áreas (P13 a P16).
- Cifrar la cédula conservando la búsqueda y la regla de cuenta única (A1).

**Salida:** un restaurante que usa el sistema PHP trabaja una semana en GoEats sin volver al anterior.

### Fase 2. Piloto real en Loja
- Pago con PayPhone confirmado desde el servidor, con reversos. Sin comisión del local, la división de pagos deja de ser necesaria.
- Avisos con la app cerrada, recuperación de contraseña y sesiones acordes a cada puesto (A5 a A7).
- Pocos locales y motorizados conocidos, con soporte cercano.

**Salida:** dos semanas seguidas sin descuadres ni pedidos perdidos.

### Fase 3. App del motorizado
- App nativa con GPS en segundo plano, avisos con sonido y botón de conectado (A4).
- Oferta con ganancia, distancia y tiempo antes de aceptar; navegación; foto de entrega; ganancias del día.
- Asignación por cercanía, tiempo de cocina y carga, y agrupación de pedidos cercanos.
- Botón de emergencia y documentos del vehículo.

**Salida:** el seguimiento sigue activo con la pantalla bloqueada durante una jornada completa.

### Fase 4. Restaurante que no se detiene
- Caja que sigue sin internet y sincroniza después (A8).
- Impresión térmica directa, sin la ventana del navegador; dividir cuenta y combos.
- Costo real por plato, alertas de insumos y margen por producto.
- Varias sucursales con un mismo dueño, turnos y almacenes (P17).

**Salida:** un local opera un turno completo con el internet desconectado.

### Fase 5. Diferenciarse
- Hora de entrega calculada con datos propios y no con una fórmula fija.
- Pedidos por WhatsApp que entran a la misma cocina.
- Predicción de demanda, de compras y de motorizados necesarios.
- Fidelidad propia de cada restaurante, con su lista de clientes.

**Salida:** cada función mejora un indicador de la sección 5; la que no, se retira.

### Fase 6. Crecer
- Archivos fuera de la base, estado compartido entre servidores y pruebas de carga.
- Segunda ciudad, y después impuestos, moneda e idioma configurables por país.

**Salida:** abrir una ciudad nueva no requiere cambiar código.

## 7. Decisiones que faltan

| Decisión | Recomendación |
|---|---|
| ¿Quién recibe el dinero del cliente? | Decidido el 22 de diciembre: el local recibe la comida y el motorizado cobra el envío al entregar |
| ¿Saldo prepago o deuda hasta $50? | Mantener prepago, que es lo que hace el código, y corregir los documentos |
| ¿Qué pasa con la app Flutter? | Reutilizarla para el motorizado. El cliente puede seguir en la web instalable |
| ¿Quién paga el envío gratis del Plus? | Poner tope de pedidos o distancia, y medir su margen antes de promocionarlo |
| ¿Quién emite cada factura? | El local por la comida. Falta definir con un contador quién factura el envío |

## 8. Lo que no conviene hacer ahora

- Reescribir el sistema: la base sirve.
- Rediseñar todo: los archivos grandes se dividen cuando toque modificarlos.
- Añadir inteligencia artificial antes de tener datos reales fiables.
- Abrir más ciudades antes de que la primera cuadre.

## 9. Referencias externas

- La prensa informa que desde enero de 2026 los comprobantes electrónicos se transmiten al SRI en el momento de emitirlos, lo que hace imprescindible la cola de reintentos: [Primicias](https://www.primicias.ec/economia/transmision-facturas-electronicas-sri-obligatoria-enero2026-112780/), [El Comercio](https://www.elcomercio.com/actualidad/negocios/sri-exigira-emision-inmediata-facturas-electronicas-enero-2026/). Falta confirmar el texto vigente en el SRI.
- PayPhone documenta el [pago por redirección](https://docs.payphone.app/boton-de-pago-por-redireccion), la [división de pagos](https://docs.payphone.app/split-de-pagos) y los [reversos](https://docs.payphone.app/reversar-pago).
