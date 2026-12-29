# Apps de Android

**Escrito por:** Deyvi Masache  **Fecha:** 26/12/2026

## Para qué sirve
Hay dos apps: **GoEats**, para pedir comida, y **GoEats Socios**, para trabajar. Llevan las mismas pantallas de la web y usan el mismo servidor y la misma base. La app agrega lo que una página no puede hacer: avisar con el teléfono bloqueado, mandar la ubicación con la pantalla apagada, usar la cámara e imprimir.

## Quién la usa
| App | Quién entra | Para qué |
|---|---|---|
| GoEats | Clientes. También dueños y motorizados, con su misma cuenta | Pedir comida |
| GoEats Socios | Dueño, encargado, caja, mesero, cocina y motorizado | Trabajar |
| Ninguna | Administrador de GoEats | Trabaja solo en la web |

## Cómo funciona, paso a paso
### Al abrir la app
1. Pregunta al servidor si esta versión todavía sirve. Si es muy vieja, pide actualizar y no deja seguir.
2. Revisa si ya habías entrado. La sesión se guarda cifrada en el teléfono y se renueva sola.
3. Sin internet muestra "Sin conexión" y entra sola cuando vuelve.

### La ubicación del motorizado (Socios)
1. Al tomar un pedido, la app pide una llave que **solo** sirve para mandar la ubicación.
2. Cada 10 segundos el teléfono manda dónde está, aunque la pantalla esté apagada o tenga Waze abierto.
3. Mientras tanto se ve un aviso fijo: "GoEats está compartiendo tu ubicación".
4. Al terminar el pedido, el servidor contesta que ya no hace falta y se apaga sola.

### Un pedido nuevo en el restaurante (Socios)
Suena al llegar y en los minutos 1, 3 y 5, hasta que alguien lo responda. Con la app cerrada suena por Firebase, el servicio de Google que entrega los avisos.

## Cómo armar la app
Hace falta Node, el SDK de Android 37 y **Java 21** (con Java 25 falla). En PowerShell, desde `frontend`:

```powershell
$env:JAVA_HOME="C:\ruta\a\jdk-21"
$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"
$env:VITE_API_URL="https://SERVIDOR/api"
$env:VITE_WEB_URL="https://DOMINIO"
$env:GOEATS_WEB_HOST="DOMINIO"
npm run app -- socios
cd apps\socios\android
.\gradlew.bat assembleDebug
```

Para la otra app se cambia `socios` por `goeats`. El instalador queda en `app\build\outputs\apk\debug\app-debug.apk`. La primera vez tarda unos minutos; después, menos de uno.

**Para instalarla en un teléfono**, hay dos formas:
- Con cable: activar "Depuración por USB" en el teléfono y usar `.\gradlew.bat installDebug`.
- Sin cable: pasar el archivo `app-debug.apk` al teléfono, abrirlo y aceptar instalar de origen desconocido.

**Para probar contra tu computadora**, sin https: en las direcciones va la IP de la PC (`http://192.168.x.x:5000/api` y `http://192.168.x.x:5173`) y se arma con `npm run app -- socios --prueba`. El teléfono tiene que estar en el mismo Wi-Fi. Esa app no sirve para la tienda.

**Para Google Play** se usa `.\gradlew.bat bundleRelease`, con la llave de firma. La llave la crea y la guarda el dueño, fuera del proyecto; `GOEATS_SIGNING` dice dónde está el archivo con sus datos.

## Reglas
- **Cada cambio en las pantallas obliga a repetir `npm run app`.** La app lleva una copia adentro: lo que se publica en la web no cambia la app instalada.
- **El servidor debe tener https.** `npm run app` se detiene si la dirección es local o sin https.
- **`npm run app` también se detiene** si encuentra pagos simulados, cuentas de prueba o llaves dentro de la app.
- **Los nombres internos `ec.goeats.app` y `ec.goeats.socios` no se pueden cambiar** después de publicar.
- **En cada envío a Google Play se sube en uno** el número `build` de `apps/version.json`.
- **Sin entrada con Google o Facebook** dentro de las apps: se entra con usuario y contraseña.
- **La ubicación solo se comparte con un pedido en curso.** La llave no abre nada más y dura 8 horas.
- **Nunca se suben al repositorio** `google-services.json`, la llave de firma ni sus claves: es público.

## Por dentro
| Qué | Dónde |
|---|---|
| Cómo se hacen dos apps con un solo código | Capacitor 9: `frontend/capacitor.config.ts` |
| Armado y revisión | `frontend/scripts/build-app.mjs` |
| Proyectos de Android | `frontend/apps/goeats/android` y `frontend/apps/socios/android` |
| Versión de las dos | `frontend/apps/version.json` |
| Lo que hace el teléfono | `frontend/src/platform/` |
| Ubicación con la pantalla apagada | `TrackingService.java`, en `apps/socios` |
| Imprimir, guardar archivos y batería | `PhonePlugin.java`, en `apps/socios` |
| Avisos | `frontend/src/push/pushNative.ts` y `backend/src/modules/push/` |
| Servidor | `delivery/tracking.controller.ts` (ubicación) y `app/app.routes.ts` (versión mínima) |
| Pruebas | `frontend/tests/app.test.mjs`; en el servidor, `app`, `push` y `rastreo` |

## Qué pasa si algo sale mal
| Si pasa esto | El sistema hace esto |
|---|---|
| No hay internet | "Sin conexión", y entra sola al volver |
| La versión es muy vieja | "Hay una versión nueva". El botón "Actualizar" sale cuando se pone el enlace de la tienda en `VITE_STORE_GOEATS` y `VITE_STORE_SOCIOS` |
| Se pierde la señal en el camino | Sigue intentando cada 10 segundos. El servidor descarta los puntos de más de 30 segundos |
| El servidor nunca más contesta | La ubicación se apaga sola a las 4 horas |
| Falta `google-services.json` | La app abre y funciona, pero sin avisos |
| Entra con la cuenta equivocada | Le dice cuál es su app |
| El teléfono ahorra batería y calla los avisos | "Avisos y aparatos" explica qué tocar según la marca |

## Cómo lo probé
26/12/2026, en una computadora con Windows y un emulador con Android 17, contra el servidor local.

| Prueba | Resultado |
|---|---|
| Armar las dos apps | Compilan sin errores |
| Armar la versión firmada, con una llave de prueba | Compila y abre. Pesa unos 10 MB. En Socios, la ubicación también funciona |
| Entrar, cerrar la app y abrirla | La sesión sigue abierta |
| Botón Atrás en un restaurante y en el inicio | Vuelve a la lista; en el inicio sale de la app |
| Escribir con el teclado abierto | El campo no queda tapado |
| Quitar la conexión y devolverla | "Sin conexión", y entró sola |
| Exigir una versión más nueva | Pide actualizar y no deja seguir |
| Pedido en curso con la pantalla apagada | El servidor recibió los dos cambios de lugar |
| Terminar el pedido | La ubicación se apagó en 2 segundos |
| "Estoy aquí" en la app del cliente | Pide permiso, marca el lugar y encuentra la calle |
| Pedir para llevar con transferencia y "Tomar foto" | Abre la cámara, y la foto le llega al restaurante |
| Pedir a domicilio, aceptarlo y marcarlo listo en el restaurante | El teléfono del cliente cambia solo en menos de un segundo |
| Entrega completa en Socios: tomar, retirar y entregar con el código | Pedido entregado, y se descontaron $0,50 del saldo |

**Falta probar en teléfonos reales:** avisos (necesitan Firebase), sonido, impresión, pago de Plus, batería y 20 minutos de entrega con Waze. La lista completa está en `GUIA_APPS_PARA_EL_EQUIPO.md`, paso 5.

**iPhone no está empezado.** Necesita una Mac.

## Dudas o errores que encontré
- **Arreglado:** la cabecera quedaba debajo de la hora y la batería, y los botones de arriba se tapaban. Ahora la app empieza debajo de esa franja.
- **Ten en cuenta:** la app solo pide permiso de avisos cuando hay Firebase. Sin ese permiso, desde Android 13 no se ve arriba el aviso fijo de la ubicación, pero la ubicación sí se comparte.
- **Falta decidir:** si se entrega como archivo para instalar o por Google Play, y quién paga la cuenta (25 USD, una vez).
- **Falta del dueño:** el proyecto de Firebase, el dominio con https y la llave de firma.
