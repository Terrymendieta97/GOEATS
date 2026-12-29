import assert from "node:assert/strict";
import { before, test } from "node:test";
import { api, configError, newCustomer, ownerSession, SLUG } from "./helpers.mjs";

// A coupon takes off what it says, once: not on every part of a bill, not twice in the same order,
// and it goes back to the customer when the order is cancelled
const opts = { skip: configError || (process.env.TEST_OWNER_USER ? false : "Faltan TEST_OWNER_USER y TEST_OWNER_PASSWORD.") };
const stamp = Date.now().toString(36).toUpperCase();
const cents = (n) => Math.round(n * 100) / 100;
let owner, dish, table;
const mine = (method, path, body, token = owner.token) => api(method, `/api${path}`, { token, body });
const ok = (res, status = 200) => { assert.equal(res.status, status, res.text.slice(0, 300)); return res.json; };
const newCoupon = async (name, body = {}) =>
  ok(await mine("POST", "/coupons", { code: `${name}${stamp}`, title: "Prueba", discountType: "PERCENT", discountValue: 20, ...body }), 201).coupon;
const uses = async (id) => ok(await mine("GET", "/coupons/mine")).coupons.find((c) => c.id === id).usedCount;
const online = (customer, couponCode, quantity = 2, body = {}) =>
  api("POST", `/api/restaurants/public/catalog/${SLUG}/order`, {
    token: customer.token,
    from: `10.9.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`,
    body: { type: "TAKEOUT", customerName: "Cliente", deliveryPhone: "0991234567", paymentMethod: "CASH", items: [{ variantId: dish.id, quantity }], couponCode, ...body },
  });
const read = async (id) => ok(await mine("GET", "/orders")).orders.find((o) => o.id === id);
const cook = async (id) => { for (const item of (await read(id)).items) await mine("PUT", `/kitchen/items/${item.id}/status`, { status: "READY" }); };
const charge = (orderId, amount, body = {}) => mine("POST", "/sales", { orderId, docTypeId: 4, paymentCash: cents(amount), ...body });

before(async () => {
  if (opts.skip) return;
  owner = await ownerSession();
  const { category } = ok(await mine("POST", "/menu/categories", { name: `Cupones ${stamp}` }), 201);
  const { menuItem } = ok(await mine("POST", "/menu/items", { name: `Plato ${stamp}`, categoryId: category.id }), 201);
  dish = ok(await mine("POST", "/menu/variants", { name: "Único", price: 10, menuItemId: menuItem.id }), 201).variant;
  const area = ok(await mine("POST", "/tables/dining-areas", { name: `Cupones ${stamp}` }), 201).diningArea;
  table = ok(await mine("POST", "/tables", { number: `C${stamp.slice(-4)}`, capacity: 4, diningAreaId: area.id }), 201).table;
  const { registers } = ok(await mine("GET", "/cash/registers"));
  await mine("POST", "/cash/sessions/open", { cashRegisterId: registers[0].id, openAmount: 0 });
});

test("si el pedido se cancela, el cliente recupera su cupón", opts, async () => {
  const coupon = await newCoupon("CANCELA");
  const customer = await newCustomer("cup1");
  const { order } = ok(await online(customer, coupon.code), 201);
  assert.equal(order.total, 16);
  assert.equal(await uses(coupon.id), 1);
  assert.equal((await online(customer, coupon.code, 3)).status, 400, "ya lo usó");
  ok(await mine("PUT", `/orders/${order.id}/status`, { status: "CANCELLED", cancelReason: "Se acabó el plato" }));
  assert.equal(await uses(coupon.id), 0);
  assert.equal(ok(await online(customer, coupon.code, 3), 201).order.total, 24);
});

test("varios pedidos a la vez del mismo cliente usan el cupón una sola vez", opts, async () => {
  const coupon = await newCoupon("CARRERA");
  const customer = await newCustomer("cup2");
  const all = await Promise.all([1, 2, 3, 4, 5, 6].map((quantity) => online(customer, coupon.code, quantity)));
  assert.equal(all.filter((res) => res.status === 201).length, 1, all.map((res) => res.status).join(" "));
  assert.equal(await uses(coupon.id), 1);
});

test("al cambiar los platos en caja, el descuento se mantiene y la venta cuadra", opts, async () => {
  const coupon = await newCoupon("CAMBIA");
  const { order } = ok(await online(await newCustomer("cup3"), coupon.code), 201);
  ok(await mine("PUT", `/orders/${order.id}`, { items: [{ variantId: dish.id, quantity: 3 }] }));
  const changed = await read(order.id);
  assert.deepEqual([changed.total, changed.couponDiscount], [24, 6]);
  ok(await mine("PUT", `/orders/${order.id}/status`, { status: "PREPARING" }));
  await cook(order.id);
  const { sale } = ok(await charge(order.id, 24), 201);
  assert.deepEqual([sale.total, sale.discount], [24, 6]);
});

test("en una cuenta dividida el cupón no se usa en cada parte", opts, async () => {
  const coupon = await newCoupon("DIVIDE");
  const { order } = ok(await mine("POST", "/orders", { type: "DINE_IN", tableId: table.id, customerName: "Mesa", items: [1, 2].map(() => ({ variantId: dish.id, quantity: 1 })) }), 201);
  await cook(order.id);
  const [first] = (await read(order.id)).items;
  const part = await charge(order.id, 6, { couponCode: coupon.code, split: { items: [{ id: first.id }] } });
  assert.equal(part.status, 409, part.text.slice(0, 200));
  assert.equal(await uses(coupon.id), 0);
  assert.equal(ok(await charge(order.id, 16, { couponCode: coupon.code }), 201).sale.total, 16, "la cuenta completa sí");
});

test("un pedido no junta dos cupones", opts, async () => {
  const [one, two] = [await newCoupon("UNO", { discountValue: 50 }), await newCoupon("DOS", { discountValue: 50 })];
  const { order } = ok(await online(await newCustomer("cup4"), one.code), 201);
  ok(await mine("PUT", `/orders/${order.id}/status`, { status: "PREPARING" }));
  await cook(order.id);
  assert.equal(ok(await mine("POST", "/coupons/validate", { code: two.code, orderId: order.id })).valid, false);
  assert.equal((await charge(order.id, 0, { couponCode: two.code })).status, 409);
  assert.equal(ok(await charge(order.id, 10), 201).sale.total, 10);
});

test("nadie averigua códigos probando, ni el monto de una cuenta ajena", opts, async () => {
  const coupon = await newCoupon("SECRETO", { isPublic: false });
  const { order } = ok(await mine("POST", "/orders", { type: "TAKEOUT", customerName: `Secreto ${stamp}`, items: [{ variantId: dish.id, quantity: 1 }] }), 201);
  const customer = await newCustomer("cup5");
  const restaurantId = owner.user.restaurantId;
  const ask = (body, token, from = "10.8.0.1") => api("POST", "/api/coupons/validate", { token, from, body });
  assert.equal((await ask({ code: coupon.code, orderId: order.id, restaurantId })).status, 401);
  assert.equal((await ask({ code: coupon.code, orderId: order.id, restaurantId }, customer.token)).status, 403);
  assert.equal(ok(await ask({ code: coupon.code, orderId: order.id }, owner.token)).discountAmount, 2);

  const items = [{ variantId: dish.id, quantity: 1 }];
  const tries = [];
  for (let i = 0; i < 31; i++) tries.push((await ask({ code: `NADA${i}`, restaurantId, items }, undefined, "10.8.0.2")).status);
  assert.deepEqual([tries[0], tries.at(-1)], [200, 429]);
  assert.equal(ok(await ask({ code: coupon.code, restaurantId, items }, undefined, "10.8.0.3")).valid, true, "los demás siguen igual");
});

test("los datos imposibles se rechazan con un mensaje", opts, async () => {
  const bad = { code: `MAL${stamp}`, title: "Prueba", discountType: "PERCENT", discountValue: 10 };
  for (const extra of [{ maxUses: 99999999999 }, { maxUsesPerUser: 99999999999 }, { minOrderAmount: 1e300 }]) {
    assert.equal((await mine("POST", "/coupons", { ...bad, ...extra })).status, 400, JSON.stringify(extra));
  }
  const restaurantId = owner.user.restaurantId;
  assert.equal((await mine("POST", "/coupons/validate", { code: "NADA", restaurantId, items: [null] })).status, 200);
  assert.equal((await mine("POST", "/coupons/validate", { code: "NADA", orderId: "99999999999" })).status, 404);
});
