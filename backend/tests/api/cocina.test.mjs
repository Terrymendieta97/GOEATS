// Two people in the kitchen finishing dishes of the same order at the same instant.
// The order must end up ready: otherwise no driver sees it and the register can't charge it.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { api, configError, ownerSession, SLUG } from "./helpers.mjs";

const opts = { skip: configError || (process.env.TEST_OWNER_USER ? false : "Falta TEST_OWNER_USER.") };
let owner;
let variants;

const ok = (res, status = 200) => {
  assert.equal(res.status, status, res.text.slice(0, 300));
  return res.json;
};
const mine = (method, path, body) => api(method, `/api${path}`, { token: owner.token, body });
const place = async (dishes) =>
  ok(await mine("POST", "/orders", { type: "TAKEOUT", customerName: `Cocina ${Date.now()}`, items: variants.slice(0, dishes).map(({ id }) => ({ variantId: id, quantity: 1 })) }), 201).order;
const placeNamed = async (name) =>
  ok(await mine("POST", "/orders", { type: "TAKEOUT", customerName: `${name} ${Date.now()}`, items: variants.slice(0, 2).map(({ id }) => ({ variantId: id, quantity: 1 })) }), 201).order;
const mark = (item, status) => mine("PUT", `/kitchen/items/${item.id}/status`, { status });
const read = async (id) => ok(await mine("GET", `/orders/${id}`)).order;
const cancel = (id) => mine("POST", `/orders/${id}/cancel`, { cancelReason: "Prueba de cocina" });

before(async () => {
  if (opts.skip) return;
  owner = await ownerSession();
  const catalog = ok(await api("GET", `/api/restaurants/public/catalog/${SLUG}`));
  // The simple dishes only: one with required options can't be ordered without choosing them
  variants = catalog.menuCategories.flatMap((c) => c.items).filter((i) => !/prueba/i.test(i.name)).map((i) => i.variants[0]).slice(0, 4);
  assert.ok(variants.length >= 4, "El catálogo necesita 4 platos.");
});

test("cuatro platos listos en el mismo instante dejan el pedido listo", opts, async () => {
  for (let round = 0; round < 5; round++) {
    const order = await place(4);
    for (const res of await Promise.all(order.items.map((item) => mark(item, "READY")))) ok(res);
    const after = await read(order.id);
    assert.deepEqual(after.items.map((i) => i.status), ["READY", "READY", "READY", "READY"]);
    assert.equal(after.status, "READY");
    assert.ok(after.readyAt, "Sin la hora de listo, no se ofrece a los motorizados.");
    await cancel(order.id);
  }
});

test("un plato listo y otro que vuelve a cocina a la vez: el pedido no queda listo", opts, async () => {
  const order = await place(2);
  ok(await mark(order.items[0], "READY"));
  for (const res of await Promise.all([mark(order.items[1], "READY"), mark(order.items[0], "PENDING")])) ok(res);
  const after = await read(order.id);
  assert.deepEqual(after.items.map((i) => i.status).sort(), ["PENDING", "READY"]);
  assert.equal(after.status, "PREPARING");
  await cancel(order.id);
});

test("los platos conservan su lugar aunque la cocina los termine en otro orden", opts, async () => {
  const order = await place(4);
  const ids = order.items.map((i) => i.id).sort((a, b) => a - b);
  const same = (items, where) => assert.deepEqual(items.map((i) => i.id), ids, where);
  for (const position of [0, 2, 1]) {
    ok(await mark({ id: ids[position] }, "READY"));
    same((await read(order.id)).items, "pedido");
    same(ok(await mine("GET", "/orders")).orders.find((o) => o.id === order.id).items, "lista de pedidos");
    same(ok(await mine("GET", "/kitchen/pending")).items.filter((i) => i.orderId === order.id), "pantalla de cocina");
  }
  await cancel(order.id);
});

test("Todo listo funciona mientras entran otros pedidos", opts, async () => {
  let open = await Promise.all(Array.from({ length: 10 }, (_, i) => placeNamed(`Listo ${i}`)));
  const all = [...open];
  for (let round = 0; round < 3; round++) {
    const [ready, entered] = await Promise.all([
      Promise.all(open.map((o) => mine("PUT", `/orders/${o.id}/status`, { status: "READY" }))),
      Promise.all(open.map((_, i) => placeNamed(`Entra ${round}-${i}`))),
    ]);
    ready.forEach((res) => ok(res));
    open = entered;
    all.push(...entered);
  }
  for (const o of all) await cancel(o.id);
});
