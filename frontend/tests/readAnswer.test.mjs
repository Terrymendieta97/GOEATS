import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import { readAnswer } from "../src/utils/readAnswer.ts";

const BODY = JSON.stringify({ success: true, orders: [{ id: 1, total: 7.9 }] });
let server, base;
before(async () => {
  server = createServer((req, res) => {
    const status = Number(req.url.split("/")[2] ?? 200);
    if (req.url.startsWith("/cut")) {
      res.writeHead(status, { "content-type": "application/json", "content-length": BODY.length });
      res.write(BODY.slice(0, 20), () => res.destroy());
      return;
    }
    res.writeHead(status, { "content-type": req.url.startsWith("/page") ? "text/html" : "application/json" });
    res.end(req.url.startsWith("/page") ? "<!doctype html><title>GoEats</title>" : BODY);
  }).listen(0, "127.0.0.1");
  await new Promise((ready) => server.once("listening", ready));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());
const read = async (path) => readAnswer(await fetch(base + path));

test("una respuesta completa se lee tal cual", async () => {
  assert.equal((await read("/json/200")).orders[0].total, 7.9);
});
test("si se corta la señal a media respuesta es un error, no una lista vacía", async () => {
  await assert.rejects(read("/cut/200"), TypeError);
});
test("si contesta una página en vez de datos, también es un error", async () => {
  await assert.rejects(read("/page/200"), TypeError);
});
test("un error del servidor sin datos sigue avisando por su código", async () => {
  assert.deepEqual(await read("/page/502"), {});
  assert.deepEqual(await read("/cut/500"), {});
});
