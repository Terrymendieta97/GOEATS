# Base de datos del equipo

**Actualizado:** 26/12/2026. GoEats ahora usa **PostgreSQL** (antes MySQL y TiDB Cloud).

| Base | Para qué | Quién la cambia |
|---|---|---|
| **Local (en tu PC)** | Trabajar y probar. Es la que usamos hoy | Cada uno la suya |
| **De pruebas en internet** | Probar entre todos y con las apps. **Todavía no existe**: falta elegir dónde | Solo el responsable (Deyvi) aplica migraciones |

La base vieja de TiDB Cloud sigue conectada a la web publicada, que es la versión anterior. **La versión nueva no se conecta a ella**, y sus datos eran de muestra: no hay que pasar nada.

---

## 1. Armar tu base local

Necesitas **PostgreSQL 16 o más nuevo**, con el servicio encendido (probado en la 18).

1. Si no lo tienes, instálalo desde https://www.postgresql.org/download/. Pide una clave para el usuario `postgres`: anótala, la usas en el paso 3. El puerto se queda en `5432`.
2. Si aún no tienes `backend/.env`, copia `backend/.env.example` como `backend/.env`.
3. Pon la línea de la base con tu clave:
   ```
   DATABASE_URL="postgresql://postgres:TU_CLAVE@127.0.0.1:5432/goeats?schema=public"
   ```
   Si tu clave tiene símbolos como `@`, `:`, `/` o `#`, escríbelos codificados (`@` es `%40`, `#` es `%23`).
4. Deja vacíos `SMTP_HOST`, `SMTP_USER` y `SMTP_PASS`, para no enviar correos reales.
5. Desde `backend`:
   ```bash
   npm install
   npm run db:local
   npm run db:check
   ```

`db:local` crea la base si no existe, aplica las migraciones que falten y carga los datos de muestra **solo si está vacía**. Se puede repetir sin problema. `db:check` debe terminar en `Todo listo.`

Si no encuentra `psql`, agrega en el `.env` la carpeta `bin` de tu instalación:
```
PG_BIN="C:\Program Files\PostgreSQL\18\bin"
```

## 2. Conectarse a una base en internet

Para cuando exista la de pruebas. Deyvi pasa los datos **por mensaje privado**.

```
DATABASE_URL="postgresql://USUARIO:CLAVE@SERVIDOR/goeats?sslmode=require&sslaccept=strict"
```

- **`sslmode=require`** cifra la conexión. Sin eso, el servidor no arranca.
- **`sslaccept=strict`** comprueba que el servidor sea el verdadero. **Hay que ponerlo a mano:** sin él, ni `verify-full` lo revisa. Comprobado: se conectó a un servidor con un certificado falso.
- Los que usen la misma base deben tener la misma `DATA_ENCRYPTION_KEY`. Con otra no se puede leer lo cifrado, por ejemplo los teléfonos de las reservas.

## 3. Reglas para no pisarnos

| Se puede | No se puede |
|---|---|
| Vaciar tu base local cuando quieras | Correr `prisma migrate dev`, `migrate reset` o `db push` en una base que no sea la tuya: pueden borrar todo |
| Crear migraciones nuevas en tu base **local** (solo Joseph) | Subir el `.env` a git (ya está en `.gitignore`) |
| Pedirle a Deyvi que aplique una migración en la de pruebas | Pasar claves por el grupo o por correo |

**Lo que ya protege el proyecto:**

- El servidor no arranca con una base en internet si la conexión no va cifrada.
- `scripts/reset.ts`, el botón "Vaciar Sistema" y `db:local` se niegan a correr si la base no es local.
- En una base en internet, el seed no crea cuentas con claves conocidas: pide `SEED_ADMIN_PASSWORD`, `SEED_DRIVER_PASSWORD` y `SEED_OWNER_PASSWORD`.

## 4. Cuando cambia el esquema (`schema.prisma`)

Solo lo cambia Joseph, para que no haya dos migraciones chocando.

1. En su base **local**: `npx prisma migrate dev --name que_cambia`.
2. Sube juntos el cambio del esquema y la carpeta nueva de `prisma/migrations`, y avisa al grupo.
3. Los demás traen los cambios y corren `npm run db:local`.
4. En la base de pruebas la aplica Deyvi: `npx prisma migrate deploy`.

**Nunca edites una migración que otro ya aplicó:** crea una nueva.

## 5. Diferencias con MySQL que ya nos hicieron fallar

| En PostgreSQL | Qué hacer en el código |
|---|---|
| Buscar "maria" **no** encuentra "Maria" | Agregar `mode: "insensitive"` a la búsqueda |
| Una lista sin orden cambia de posición cuando se edita una fila | Poner siempre `orderBy`, por ejemplo `{ id: "asc" }` |
| En una consulta escrita a mano, los nombres con mayúsculas van entre comillas | `"Order"`, `"restaurantId"` |

## 6. Problemas comunes

| Mensaje | Qué hacer |
|---|---|
| `PostgreSQL no está escuchando` | El servicio está apagado. En Windows: Servicios, `postgresql-x64-18`, Iniciar |
| `No encontré psql` | Instala PostgreSQL o pon `PG_BIN` en el `.env` |
| `No se pudo conectar a PostgreSQL como postgres` | La clave del `.env` no es la que pusiste al instalar |
| `DATABASE_URL no es válida` | Quedó la línea vieja, que empieza con `mysql://` |
| `La base remota necesita conexión cifrada` | Falta `?sslmode=require&sslaccept=strict` al final |
| `Migraciones pendientes` | En tu base: `npx prisma migrate deploy`. En la de pruebas, avísale a Deyvi |
| `DATABASE_URL es obligatoria` | No existe `backend/.env` o le falta esa línea. En Windows, revisa que no se haya guardado como `.env.txt` |
| `EADDRINUSE` en el puerto 5000 (Mac) | macOS usa ese puerto para AirPlay: Configuración del Sistema > General > AirDrop y Handoff > apaga **Receptor AirPlay**. No cambies el puerto |

Para publicar, copiar o restaurar una base: [como-funciona/25-publicacion.md](como-funciona/25-publicacion.md).
