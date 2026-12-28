// Lista 6.6: cada puesto solo hace lo suyo, aunque llame directo a la API
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { api, configError, login, ownerSession, TEST_PASSWORD } from "./helpers.mjs";

const opts = { skip: configError || (process.env.TEST_OWNER_USER ? false : "Falta TEST_OWNER_USER.") };
let owner, waiter, cook;
const stamp = Date.now();

const ok = (res, status = 200) => {
  assert.equal(res.status, status, res.text.slice(0, 200));
  return res.json;
};
async function staff(role, tag) {
  const username = `p${tag}${stamp}`;
  ok(await api("POST", "/api/auth/register-staff", { token: owner.token, body: { username, password: TEST_PASSWORD, name: `Prueba ${tag}`, role } }), 201);
  return login(username, TEST_PASSWORD);
}

before(async () => {
  if (opts.skip) return;
  owner = await ownerSession();
  [waiter, cook] = [await staff("MOZO", "mozo"), await staff("PRODUCCION", "coci")];
});

test("ni mesero ni cocina ven los reportes de ventas", opts, async () => {
  for (const who of [waiter, cook]) {
    assert.equal((await api("GET", "/api/reports/sales", { token: who.token })).status, 403);
    assert.equal((await api("GET", "/api/reports/dashboard", { token: who.token })).status, 403);
  }
});

test("ni mesero ni cocina cobran ni facturan", opts, async () => {
  const body = { orderId: 1, docTypeId: 1 };
  for (const who of [waiter, cook]) {
    assert.equal((await api("POST", "/api/sales", { token: who.token, body })).status, 403);
    assert.equal((await api("GET", "/api/sales", { token: who.token })).status, 403);
  }
});

test("el mesero no cambia el menú y la cocina no entra al menú", opts, async () => {
  const dish = { name: `Plato ${stamp}`, price: 3, categoryId: 1 };
  assert.equal((await api("POST", "/api/menu/items", { token: waiter.token, body: dish })).status, 403);
  assert.equal((await api("POST", "/api/menu/items", { token: cook.token, body: dish })).status, 403);
  // La cocina ni siquiera lista el menú para editarlo
  assert.equal((await api("GET", "/api/menu/categories", { token: cook.token })).status, 403);
});

test("solo el dueño crea insumos, proveedores y personal", opts, async () => {
  for (const who of [waiter, cook]) {
    assert.equal((await api("POST", "/api/inventory/supplies", { token: who.token, body: { name: "X", unit: "u", stock: 1 } })).status, 403);
    assert.equal((await api("POST", "/api/auth/register-staff", { token: who.token, body: { username: `x${stamp}`, password: TEST_PASSWORD, name: "X", role: "CAJERO" } })).status, 403);
  }
});

test("el dueño no toca las pantallas de GoEats", opts, async () => {
  assert.equal((await api("GET", "/api/delivery/drivers", { token: owner.token })).status, 403);
  assert.equal((await api("GET", "/api/saas/customers", { token: owner.token })).status, 403);
  assert.equal((await api("GET", "/api/restaurants", { token: owner.token })).status, 403);
});

test("una respuesta de la lista de clientes no trae la contraseña", opts, async () => {
  const res = await api("GET", "/api/clients", { token: owner.token });
  assert.equal(res.status, 200);
  assert.ok(!JSON.stringify(res.json).toLowerCase().includes("password"));
});
