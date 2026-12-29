import crypto from "crypto";
import { env } from "../config/env";

// Un solo lugar para guardar fotos en Cloudinary.
// Regla de oro: si faltan las llaves o Cloudinary falla, la foto se guarda como antes
// (dentro de la base de datos). Así nada se rompe ni se pierde un pedido.

const CLOUD = env.CLOUDINARY_CLOUD_NAME;
const API_KEY = env.CLOUDINARY_API_KEY;
const API_SECRET = env.CLOUDINARY_API_SECRET;

// Marca para reconocer un comprobante privado guardado en Cloudinary.
// En la base queda "cloudinary:private:<identificador>|<formato>".
const PRIVATE_MARK = "cloudinary:private:";

export function cloudinaryReady() {
  return Boolean(CLOUD && API_KEY && API_SECRET);
}

export function isPrivateReceiptRef(value: string | null | undefined): value is string {
  return typeof value === "string" && value.startsWith(PRIVATE_MARK);
}

function isDataImage(value: unknown): value is string {
  return typeof value === "string" && value.startsWith("data:");
}

// Firma: sha1 de los parámetros ordenados (clave=valor&...) más el secreto.
// Es la misma forma de firmar para subir y para descargar.
function sign(params: Record<string, string>) {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return crypto.createHash("sha1").update(toSign + API_SECRET).digest("hex");
}

// Si Cloudinary no responde en este tiempo, se sigue sin él: nadie espera de más por una foto
const WAIT_MS = 8000;

type UploadType = "upload" | "private";

async function upload(dataUri: string, folder: string, type: UploadType) {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const toSign: Record<string, string> = { folder, timestamp };
  if (type === "private") toSign.type = "private";
  const form = new FormData();
  form.append("file", dataUri);
  form.append("api_key", API_KEY);
  form.append("timestamp", timestamp);
  form.append("folder", folder);
  if (type === "private") form.append("type", "private");
  form.append("signature", sign(toSign));
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, { method: "POST", body: form, signal: AbortSignal.timeout(WAIT_MS) });
  if (!res.ok) throw new Error(`Cloudinary subida ${res.status}: ${await res.text().catch(() => "")}`);
  return (await res.json()) as { secure_url: string; public_id: string; format: string };
}

// Foto pública (logo, portada, foto de plato, foto de opción).
// Devuelve la URL de Cloudinary. Si no hay que subir (ya es un enlace, está vacío, no es una foto nueva
// o Cloudinary no está configurado) devuelve el mismo valor. Si Cloudinary falla, también devuelve el
// valor original, para que el guardado no se rompa.
export async function storePublicImage<T>(value: T, folder = "goeats/fotos"): Promise<T | string> {
  if (!isDataImage(value) || !cloudinaryReady()) return value;
  try {
    const result = await upload(value, folder, "upload");
    return result.secure_url;
  } catch (err) {
    console.error("Cloudinary (foto pública) falló, se guarda en la base:", (err as Error).message);
    return value;
  }
}

// Comprobante privado (del banco de la gente). Devuelve la marca para guardar en la base.
// Si Cloudinary no está listo o falla, devuelve el valor original (la foto se guarda en la base),
// para no perder el pedido.
export async function storeReceipt<T>(value: T): Promise<T | string> {
  if (!isDataImage(value) || !cloudinaryReady()) return value;
  try {
    const result = await upload(value, "goeats/comprobantes", "private");
    return `${PRIVATE_MARK}${result.public_id}|${result.format}`;
  } catch (err) {
    console.error("Cloudinary (comprobante) falló, se guarda en la base:", (err as Error).message);
    return value;
  }
}

// Baja un comprobante privado de Cloudinary (solo el servidor puede, con la firma).
// Devuelve la foto lista para mostrar (data URI). Si es un comprobante viejo guardado en la base,
// lo devuelve igual. Si algo falla, devuelve null (no muestra foto, pero no rompe la pantalla).
export async function resolveReceipt(value: string | null | undefined): Promise<string | null> {
  if (!value) return null;
  if (!isPrivateReceiptRef(value)) return value; // comprobante viejo guardado en la base
  if (!cloudinaryReady()) return null;
  try {
    const rest = value.slice(PRIVATE_MARK.length);
    const sep = rest.lastIndexOf("|");
    const publicId = sep >= 0 ? rest.slice(0, sep) : rest;
    const format = (sep >= 0 ? rest.slice(sep + 1) : "png") || "png";
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const params = { format, public_id: publicId, timestamp, type: "private" };
    const query = new URLSearchParams({ ...params, api_key: API_KEY, signature: sign(params) });
    const url = `https://api.cloudinary.com/v1_1/${CLOUD}/image/download?${query.toString()}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(WAIT_MS) });
    if (!res.ok) throw new Error(`Cloudinary descarga ${res.status}`);
    const buffer = Buffer.from(await res.arrayBuffer());
    const mime = format === "jpg" ? "jpeg" : format;
    return `data:image/${mime};base64,${buffer.toString("base64")}`;
  } catch (err) {
    console.error("Cloudinary (bajar comprobante) falló:", (err as Error).message);
    return null;
  }
}

// Convierte una foto a texto base64 (data URI) si es un enlace https.
// La factura en PDF espera el logo como texto; si quedó guardado como enlace, hay que bajarlo primero.
export async function materializeImage(value: string | null | undefined): Promise<string | null> {
  if (!value) return null;
  if (value.startsWith("data:")) return value;
  if (!/^https:\/\//i.test(value)) return value; // una ruta propia u otra cosa: se deja igual
  if (!CLOUD || !value.startsWith(`https://res.cloudinary.com/${CLOUD}/`)) return null; // solo de nuestra nube, nunca de un enlace ajeno
  try {
    const res = await fetch(value, { signal: AbortSignal.timeout(WAIT_MS) });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") || "image/png";
    const buffer = Buffer.from(await res.arrayBuffer());
    return `data:${type};base64,${buffer.toString("base64")}`;
  } catch {
    return null;
  }
}
