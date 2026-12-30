# Cuentas

## 1. Para qué sirve

Cada persona tiene una sola cuenta en GoEats, y con ella pide comida y también puede trabajar.
Aquí se explica cómo se crea, cómo se entra y qué hacer si se olvida la contraseña.

## 2. Quién la usa

| Quién | Cómo nace su cuenta | Con qué entra | Qué no puede |
|---|---|---|---|
| Cliente | La crea en la web. Queda activa al instante | Correo, cédula o pasaporte. También Google o Facebook, si están configurados | Entrar a los paneles de trabajo |
| Motorizado | Se registra y espera la aprobación de GoEats | Usuario, correo o identificación | Entrar antes de ser aprobado, o usar Google y Facebook |
| Dueño | Registra su restaurante y espera la aprobación | Usuario, correo o identificación | Lo mismo que el motorizado |
| Caja, mesero, cocina y encargado | Los crea el restaurante en Ajustes, Personal | Usuario, o correo si tiene | Pedir comida con esa cuenta |
| Administrador | Se crea aparte, no hay registro público | Usuario o correo | — |

El dueño y el motorizado también pueden pedir con su misma cuenta.

## 3. Cómo funciona, paso a paso

**Crear una cuenta de cliente**

1. Toca **Crear cuenta** y elige **Cliente**.
2. Escribe su cédula, o su pasaporte y el país. GoEats revisa ahí mismo si ya tiene cuenta.
3. Escribe nombre, correo, celular y contraseña.
4. Marca en el mapa dónde recibe. Si llegó desde el QR de una mesa, este paso no aparece.
5. Después de cada paso revisa sus datos y confirma. Al terminar ya está dentro.

El motorizado llena identificación, datos, vehículo y usuario. El restaurante llena identificación, responsable, datos del local y usuario. Los dos ven "¡Solicitud enviada!" y esperan.

**Entrar**

1. Escribe su correo, cédula o usuario, y su contraseña. El pasaporte también sirve, sin el país.
2. GoEats lo lleva a su pantalla: el cliente a los restaurantes, la caja y el mesero al punto de venta, la cocina a sus pedidos, el motorizado a sus entregas y el dueño a sus reportes.

**Si a la cuenta le falta la cédula**

1. Al entrar sale la ventana **Completa tu cuenta**.
2. Escribe su cédula, o elige **Pasaporte** y su país, y toca **Guardar**.
3. Si no quiere hacerlo, solo puede tocar **Cerrar sesión**. El botón "Más tarde" ya no existe.

La ventana sale al cliente, al dueño y al motorizado. No sale en la carta de un local ni en soporte, privacidad o eliminar cuenta.

**Recuperar la contraseña**

1. En el ingreso toca **¿Olvidaste tu contraseña?** y escribe su correo, cédula o usuario.
2. Le llega un enlace que dura 30 minutos y sirve una vez.
3. Escribe dos veces la contraseña nueva. Se cierran sus sesiones en los demás aparatos.

Al personal del local, el dueño puede ponerle una contraseña nueva en Ajustes, Personal.

## 4. Reglas

| Regla | Por qué |
|---|---|
| Una cédula o un pasaporte sirve para una sola cuenta | Una persona, una cuenta |
| El RUC no sirve para registrarse | El RUC sale de la misma cédula: permitiría una segunda cuenta. Se agrega después, para la factura |
| No se acepta pasaporte de Ecuador | Quien es de Ecuador usa su cédula |
| La persona no puede cambiar su identificación | Solo la corrige el administrador, con un motivo que queda guardado |
| Un correo sirve para una sola cuenta nueva | El correo también sirve para entrar |
| Contraseña de 8 caracteres o más, con letras y números | Para que no sea fácil de adivinar |
| Una cuenta suspendida mantiene ocupada su cédula | Nadie vuelve con una cuenta nueva |
| Una cuenta sin identificación debe completarla al entrar. No se puede dejar para después | Cada persona tiene una sola cuenta |

**Intentos fallidos, en 15 minutos:** 8 por cuenta desde una misma conexión, 30 por cuenta en total y 50 por conexión. Cambiar entre correo y cédula no da más intentos.

**Correos de recuperación:** 3 por cuenta cada hora.

**Sesión en la web:** dura 8 horas. Después hay que volver a entrar.

## 5. Por dentro

| Acción | Pantalla | Ruta | Función del servidor |
|---|---|---|---|
| Revisar la identificación | `frontend/src/pages/Auth.tsx` | `POST /api/auth/check-identity` | `checkIdentity` |
| Crear cliente | `Auth.tsx` | `POST /api/auth/register-customer` | `registerCustomer` |
| Crear motorizado | `Auth.tsx` | `POST /api/auth/register-driver` | `registerDriver` |
| Crear restaurante | `Auth.tsx` | `POST /api/auth/register-owner` | `registerOwner` |
| Entrar | `Auth.tsx` | `POST /api/auth/login` | `login` |
| Google o Facebook | `Auth.tsx` | `POST /api/auth/social-login` | `socialLogin` |
| Pedir el enlace | `ForgotPassword.tsx` | `POST /api/auth/forgot-password` | `forgotPassword` |
| Revisar el enlace | `ResetPassword.tsx` | `POST /api/auth/reset-password/check` | `checkResetLink` |
| Guardar la contraseña | `ResetPassword.tsx` | `POST /api/auth/reset-password` | `resetPassword` |
| Completar una cuenta antigua | `components/AccountGate.tsx` | `POST /api/auth/identity` | `completeIdentity` |

**Dónde está en el servidor** (`backend/src/`)

- `modules/auth/auth.controller.ts`: registro e ingreso.
- `modules/auth/account.ts`: busca la cuenta por usuario, correo, cédula o pasaporte.
- `modules/auth/passwordRecovery.controller.ts` y `passwordReset.ts`: recuperación.
- `modules/identity/`: reglas de una persona, una cuenta.
- `utils/identity.ts` y `utils/validation.ts`: revisan cédula, pasaporte, correo y contraseña.

**Tablas**

- `User`: la cuenta. `username`, `cedula` y `passport` no se pueden repetir en la base.
- `CustomerAddress`: la primera ubicación del cliente, creada junto con la cuenta.
- `IdentityChange`: cada corrección de identificación, con quién la hizo y cuándo.

La contraseña nunca se guarda como se escribe: se guarda cifrada con `bcrypt`, y no se puede leer de vuelta. El enlace de recuperación no se guarda: va firmado con la contraseña actual, y por eso deja de servir cuando esta cambia.

**Pruebas**

- API: `backend/tests/api/registro.test.mjs`, `identidad.test.mjs` y `recuperar-clave.test.mjs`.
- Unitarias: `backend/tests/unit/identity.test.ts`, `passwordReset.test.ts` y `frontend/tests/identity.test.mjs`.

## 6. Si algo sale mal

| Qué pasa | Qué hace el sistema |
|---|---|
| La cédula ya tiene cuenta | Avisa y ofrece entrar o recuperar la contraseña. No dice de quién es |
| El correo ya tiene cuenta | Avisa y regresa al paso del correo |
| Datos o contraseña incorrectos | Dice "Los datos o la contraseña no son correctos", sin aclarar cuál falló |
| Demasiados intentos | Pide esperar unos minutos |
| El motorizado o el restaurante aún no está aprobado | Dice que la solicitud está en revisión |
| El enlace venció o ya se usó | Lo explica y permite pedir otro |
| El correo no tiene cuenta | Responde igual que si la tuviera, para no revelar quién usa GoEats |
| El servidor no puede enviar correos | Lo dice y manda a Soporte |


## 7. Dudas o errores

- **Para confirmar en el grupo:** la pantalla ya exige la identificación desde el primer día, pero el servidor todavía da 15 días antes de bloquear (`IDENTITY_GRACE_DAYS`, en `identity.service.ts`). Preguntar si se deja así.
- **Menor, sin corregir:** en modo desarrollo, el ingreso muestra "Accesos de prueba" con cuentas que no existen (`cajero`, `cocina`, `mesero`, `owner`). Los botones Cliente y Motorizado intentan crear la cuenta con claves de menos de 8 caracteres (`cliente` y `driver`), y el servidor las rechaza. Está en `Auth.tsx`, función `sandboxLogin`. No sale en la versión publicada.
- **Probado el 29 de diciembre de 2026:** recuperar la contraseña con un correo real. Primero hay que conectar un correo en Administrador, Correos. Si no hay ninguno, la pantalla responde que todavía no se pueden enviar correos.
- **Si está conectado y el correo no llega:** revisar el registro del servidor. En una computadora salía "DNS lookup for smtp.gmail.com timed out": Node no encontraba la dirección de Gmail. Era la red de esa computadora, no el código.
- **Límite conocido:** GoEats revisa que el número de cédula sea válido, no que sea de esa persona. Quien tiene cédula y pasaporte podría crear dos cuentas.
