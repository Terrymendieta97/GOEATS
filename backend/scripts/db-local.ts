// Prepara la base PostgreSQL local de pruebas:
//   1. Verifica que PostgreSQL esté escuchando en el host/puerto de DATABASE_URL.
//   2. Crea la base si no existe (usando psql).
//   3. Aplica las migraciones de Prisma y genera el cliente.
//   4. Corre el seed solo si la base no tiene usuarios.
// Uso: npm run db:local
// Variable opcional: PG_BIN (carpeta bin de PostgreSQL si no está en PATH).
import "dotenv/config";
import fs from "fs";
import net from "net";
import path from "path";
import { spawnSync } from "child_process";
import { assertLocalDatabase, parseDatabaseUrl } from "../src/config/databaseUrl";

const backendDir = path.join(__dirname, "..");
const isWindows = process.platform === "win32";
const exe = (name: string) => (isWindows ? `${name}.exe` : name);

function findPgBin(): string {
  const candidates = [
    process.env.PG_BIN,
    ...(isWindows
      ? ["18", "17", "16", "15", "14"].map((v) => `C:\\Program Files\\PostgreSQL\\${v}\\bin`)
      : ["/usr/lib/postgresql/18/bin", "/usr/lib/postgresql/17/bin", "/usr/lib/postgresql/16/bin", "/opt/homebrew/bin", "/usr/local/bin"]),
  ].filter(Boolean) as string[];

  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, exe("psql")))) return dir;
  }
  const which = spawnSync(isWindows ? "where" : "which", [exe("psql")], { encoding: "utf8" });
  if (which.status === 0) return path.dirname(which.stdout.split(/\r?\n/)[0].trim());

  throw new Error(
    "No encontré psql (PostgreSQL). Instala PostgreSQL 16+ o pon la carpeta bin en PG_BIN dentro de backend/.env."
  );
}

function isListening(host: string, port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port });
    socket.once("connect", () => {
      socket.end();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

function run(command: string, args: string[], label: string, extraEnv: Record<string, string> = {}): void {
  const viaShell = isWindows && command === "npx";
  const result = spawnSync(viaShell ? [command, ...args].join(" ") : command, viaShell ? [] : args, {
    cwd: backendDir,
    stdio: "inherit",
    shell: viaShell,
    env: { ...process.env, ...extraEnv },
  });
  if (result.status !== 0) throw new Error(`Falló: ${label}`);
}

async function main() {
  assertLocalDatabase("db:local");
  const url = parseDatabaseUrl(process.env.DATABASE_URL)!;
  const host = url.hostname || "127.0.0.1";
  const port = Number(url.port || 5432);
  const user = decodeURIComponent(url.username || "postgres");
  const password = decodeURIComponent(url.password || "");
  const database = url.pathname.replace(/^\//, "");
  if (!/^[A-Za-z0-9_]+$/.test(database)) throw new Error("El nombre de la base solo puede tener letras, números y _.");

  if (!(await isListening(host, port))) {
    throw new Error(`PostgreSQL no está escuchando en ${host}:${port}. Inicia el servicio de PostgreSQL e intenta de nuevo.`);
  }

  const bin = findPgBin();
  console.log(`PostgreSQL: ${bin}`);
  const psql = path.join(bin, exe("psql"));
  const pgEnv: Record<string, string> = password ? { PGPASSWORD: password } : {};

  const check = spawnSync(psql, ["-h", host, "-p", String(port), "-U", user, "-d", "postgres", "-tAc", `SELECT 1 FROM pg_database WHERE datname='${database}'`], {
    encoding: "utf8",
    env: { ...process.env, ...pgEnv },
  });
  if (check.status !== 0) throw new Error(`No se pudo conectar a PostgreSQL como ${user}: ${check.stderr || check.stdout}`);

  if (check.stdout.trim() !== "1") {
    console.log(`Creando la base "${database}"...`);
    run(psql, ["-h", host, "-p", String(port), "-U", user, "-d", "postgres", "-c", `CREATE DATABASE "${database}" ENCODING 'UTF8'`], "crear la base", pgEnv);
  } else {
    console.log(`La base "${database}" ya existe.`);
  }

  console.log("Aplicando migraciones...");
  run("npx", ["prisma", "migrate", "deploy"], "prisma migrate deploy");
  run("npx", ["prisma", "generate"], "prisma generate");

  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();
  const users = await prisma.user.count();
  await prisma.$disconnect();

  if (users === 0) {
    console.log("Base vacía: cargando datos demo...");
    run("npx", ["ts-node", "prisma/seeds/seed.ts"], "seed");
  } else {
    console.log(`La base ya tiene ${users} usuarios: no se vuelve a sembrar.`);
  }

  console.log(`\nBase PostgreSQL local lista en ${host}:${port}/${database}.`);
}

main().catch((error) => {
  console.error(`Error: ${error instanceof Error ? error.message : error}`);
  process.exit(1);
});
