import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isPrivateReceiptRef,
  storePublicImage,
  storeReceipt,
  resolveReceipt,
  materializeImage,
} from "../../src/services/imageStorage";

// Estas pruebas no tocan la red: usan valores que NO son fotos nuevas (data:),
// así que el servicio los devuelve igual, haya o no Cloudinary configurado.

test("reconoce un comprobante privado de Cloudinary", () => {
  assert.equal(isPrivateReceiptRef("cloudinary:private:goeats/comprobantes/abc|png"), true);
  assert.equal(isPrivateReceiptRef("data:image/png;base64,AAAA"), false);
  assert.equal(isPrivateReceiptRef(null), false);
  assert.equal(isPrivateReceiptRef(""), false);
});

test("una foto que ya es enlace no se vuelve a subir", async () => {
  const link = "https://res.cloudinary.com/x/image/upload/logo.png";
  assert.equal(await storePublicImage(link), link);
});

test("un valor vacío se deja igual (quitar la foto)", async () => {
  assert.equal(await storePublicImage(""), "");
  assert.equal(await storePublicImage(null), null);
  assert.equal(await storePublicImage(undefined), undefined);
});

test("un comprobante que no es foto nueva se deja igual", async () => {
  // Un enlace cualquiera no es data:, así que no se sube.
  const value = "algo-que-no-es-data";
  assert.equal(await storeReceipt(value), value);
});

test("resolver un comprobante viejo (guardado en la base) lo devuelve igual", async () => {
  const oldReceipt = "data:image/png;base64,AAAABBBB";
  assert.equal(await resolveReceipt(oldReceipt), oldReceipt);
  assert.equal(await resolveReceipt(null), null);
});

test("materializeImage deja igual una foto que ya es texto (data URI)", async () => {
  const dataUri = "data:image/png;base64,AAAA";
  assert.equal(await materializeImage(dataUri), dataUri);
  assert.equal(await materializeImage(null), null);
});

test("materializeImage no baja nada de un enlace ajeno", async () => {
  assert.equal(await materializeImage("https://otro-sitio.example/logo.png"), null);
});
