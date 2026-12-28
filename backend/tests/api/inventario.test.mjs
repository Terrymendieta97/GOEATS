// Counting keeps the cost, payments at the same time all count, and what has purchases is not deleted
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { adminSession, api, configError, login, testCedula, TEST_PASSWORD } from "./helpers.mjs";

const opts = { skip: configError };
const stamp = Date.now();
let owner, local, kind, unit, session;

const ok = (res, status = 200) => {
  assert.equal(res.status, status, res.text.slice(0, 300));
  return res.json;
};
const mine = (method, path, body) => api(method, `/api${path}`, { token: owner.token, restaurantId: local, body });
const newSupply = async (name, cost) => ok(await mine("POST", "/inventory/supplies", { name, categoryId: kind, unitId: unit, stock: 10, cost, minStock: 1 }), 201).supply.id;
const readSupply = async (id) => ok(await mine("GET", "/inventory/supplies")).supplies.find((s) => s.id === id);
let turn = 0;
const newSupplier = async () => ok(await mine("POST", "/purchases/suppliers", { ruc: String(1790000000001 + ++turn), businessName: `Proveedor ${turn}` }), 201).supplier.id;
const buy = async (supplierId, supplyId, type = "CONTADO") => ok(await mine("POST", "/purchases", { supplierId, type, items: [{ supplyId, quantity: 10, price: 2 }] }), 201).purchase;
const readCredit = async (purchaseId) => ok(await mine("GET", "/purchases/credits")).credits.find((c) => c.purchaseId === purchaseId);
const pay = (credit, amount) => mine("POST", `/purchases/credits/${credit.id}/pay`, { amount });
const creditExpenses = async () => ok(await mine("GET", `/cash/sessions/${session}/transactions`)).transactions.expenses.filter((e) => e.category === "Crédito").map((e) => e.amount);

before(async () => {
  if (opts.skip) return;
  const admin = await adminSession();
  const username = `inv${stamp}`;
  ok(await api("POST", "/api/auth/register-owner", { body: { username, password: TEST_PASSWORD, name: "Dueño Inventario", email: `${username}@example.test`, phone: "0991234567", cedula: testCedula(), restaurantName: `Inventario ${stamp}`, slug: `inv-${stamp}`, address: "Calle Uno" } }), 201);
  local = ok(await api("GET", "/api/restaurants", { token: admin.token })).restaurants.find((r) => r.slug === `inv-${stamp}`).id;
  ok(await api("POST", `/api/restaurants/${local}/approve`, { token: admin.token, body: {} }));
  owner = await login(username, TEST_PASSWORD);
  kind = ok(await mine("GET", "/inventory/categories")).categories[0].id;
  unit = ok(await mine("GET", "/inventory/units")).units[0].id;
  const { register } = ok(await mine("POST", "/cash/registers", { name: "Caja" }), 201);
  session = ok(await mine("POST", "/cash/sessions/open", { cashRegisterId: register.id, openAmount: 100 }), 201).session.id;
});

test("corregir el conteo no cambia el costo del insumo", opts, async () => {
  const id = await newSupply("Arroz", 2);
  const more = ok(await mine("POST", "/inventory/movements", { supplyId: id, type: "IN", quantity: 3, reason: "AJUSTE_MANUAL" }), 201).movement;
  let now = await readSupply(id);
  assert.deepEqual([now.stock, now.cost, more.costUnit], [13, 2, 2]);
  const less = ok(await mine("POST", "/inventory/movements", { supplyId: id, type: "OUT", quantity: 1, reason: "DESPERDICIO" }), 201).movement;
  now = await readSupply(id);
  assert.deepEqual([now.stock, now.cost, less.costUnit], [12, 2, 2]);
  // Sent on purpose, the cost does change
  ok(await mine("POST", "/inventory/movements", { supplyId: id, type: "IN", quantity: 1, reason: "AJUSTE_MANUAL", costUnit: 3 }), 201);
  assert.equal((await readSupply(id)).cost, 3);
  assert.equal((await mine("POST", "/inventory/movements", { supplyId: id, type: "IN", quantity: 1, reason: "AJUSTE_MANUAL", costUnit: -1 })).status, 400);
});

test("los abonos hechos a la vez cuentan todos", opts, async () => {
  const purchase = await buy(await newSupplier(), await newSupply("Salmón", 1), "CREDITO");
  const credit = await readCredit(purchase.id);
  for (const res of await Promise.all([pay(credit, 5), pay(credit, 5), pay(credit, 5)])) ok(res);
  const partial = await readCredit(purchase.id);
  assert.deepEqual([partial.paidAmount, partial.status], [15, "PENDING"]);
  assert.deepEqual(await creditExpenses(), [5, 5, 5]);
  // The last part, tapped twice: it is paid once
  const last = (await Promise.all([pay(credit, 5), pay(credit, 5)])).map((r) => r.status).sort();
  assert.deepEqual(last, [200, 400]);
  const paid = await readCredit(purchase.id);
  assert.deepEqual([paid.paidAmount, paid.status], [20, "PAID"]);
  assert.deepEqual(await creditExpenses(), [5, 5, 5, 5]);
});

test("lo que tiene compras no se borra y lo explica; lo demás sí", opts, async () => {
  const supplyId = await newSupply("Aceite", 1), supplierId = await newSupplier();
  await buy(supplierId, supplyId);
  for (const [path, word] of [[`/inventory/supplies/${supplyId}`, /insumo/], [`/purchases/suppliers/${supplierId}`, /proveedor/]]) {
    const res = await mine("DELETE", path);
    assert.equal(res.status, 409, res.text.slice(0, 200));
    assert.match(res.json.message, word);
    assert.doesNotMatch(res.text, /prisma|stack/i);
  }
  assert.ok(await readSupply(supplyId));
  ok(await mine("DELETE", `/inventory/supplies/${await newSupply("Lata", 1)}`));
  ok(await mine("DELETE", `/purchases/suppliers/${await newSupplier()}`));
});
