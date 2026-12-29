// Access control: sessions, roles and isolation between restaurants
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { api, login, configError, newCustomer, ownerSession, catalogVariant, SLUG, TEST_PASSWORD } from "./helpers.mjs";

let customer;
let owner;

before(async () => {
  if (configError) return;
  customer = await newCustomer("seg");
  owner = await ownerSession();
});

test("una contraseña equivocada no inicia sesión", { skip: configError }, async () => {
  const res = await api("POST", "/api/auth/login", { body: { username: "admin", password: "no-es-la-clave" } });
  assert.equal(res.status, 401);
  assert.equal(res.json?.token, undefined);
});

// The time of the answer must not tell who has an account
test("el ingreso fallido tarda lo mismo exista o no la cuenta", { skip: configError }, async () => {
  const names = [customer.user.username, `nadie${Date.now()}`];
  const times = [[], []];
  // Taking turns: whatever else the server is doing slows both alike
  for (let i = 0; i < 11; i++) {
    for (const [n, username] of names.entries()) {
      const start = performance.now();
      const res = await api("POST", "/api/auth/login", { body: { username, password: "no-es-la-clave" }, from: `10.8.${n + 1}.${i + 1}` });
      times[n].push(performance.now() - start);
      assert.equal(res.status, 401, res.text.slice(0, 200));
      assert.equal(res.json.message, "Los datos o la contraseña no son correctos.");
    }
  }
  const [exists, missing] = times.map((list) => list.sort((a, b) => a - b)[5]);
  assert.ok(missing > exists * 0.6 && missing < exists * 1.6, `con cuenta ${Math.round(exists)} ms, sin cuenta ${Math.round(missing)} ms`);
});

test("dos usuarios no se diferencian solo por una mayúscula", { skip: configError }, async () => {
  const stamp = Date.now();
  const create = (username) => api("POST", "/api/auth/register-staff", { token: owner.token, body: { username, password: TEST_PASSWORD, name: "Caja Prueba", role: "CAJERO" } });
  assert.equal((await create(`caja_${stamp}`)).status, 201);
  assert.equal((await create(`Caja_${stamp}`)).status, 400);
  // "_" is a letter like any other: it does not stand for another one
  assert.equal((await create(`cajax${stamp}`)).status, 201);
  assert.equal((await login(`CAJA_${stamp}`, TEST_PASSWORD)).user.username, `caja_${stamp}`);
});

test("un comodín no sirve para entrar", { skip: configError }, async () => {
  const { username } = customer.user;
  for (const typed of [`${username.slice(0, -1)}%`, `${username.slice(0, -1)}_`, `%${username}`]) {
    const res = await api("POST", "/api/auth/login", { body: { username: typed, password: TEST_PASSWORD }, from: "10.8.9.1" });
    assert.equal(res.status, 401, typed);
  }
});

test("muchos intentos se bloquean, aunque se cambie entre usuario, correo y cédula", { skip: configError }, async () => {
  const person = await newCustomer("bloqueo");
  const ip = "10.8.50.1";
  // El usuario del cliente es su propio correo; rotamos entre correo y cédula para identificar la misma cuenta
  const forms = [person.user.username, person.user.cedula].filter(Boolean);
  let blocked = false;
  // El límite es por cuenta, no por lo que se escriba para llegar a ella
  for (let i = 0; i < 10 && !blocked; i++) {
    const res = await api("POST", "/api/auth/login", { body: { username: forms[i % forms.length], password: "no-es-la-clave" }, from: ip });
    blocked = res.status === 429;
  }
  assert.ok(blocked, "nunca se bloqueó");
  // Bloqueado incluso con la contraseña correcta
  assert.equal((await api("POST", "/api/auth/login", { body: { username: person.user.username, password: TEST_PASSWORD }, from: ip })).status, 429);
});

test("sin sesión no se ven los pedidos del local", { skip: configError }, async () => {
  const res = await api("GET", "/api/orders");
  assert.equal(res.status, 401);
});

test("un token alterado no sirve", { skip: configError }, async () => {
  const forged = customer.token.slice(0, -4) + "AAAA";
  const res = await api("GET", "/api/orders/customer/my-orders", { token: forged });
  assert.equal(res.status, 401);
});

test("un cliente no entra a pantallas del personal", { skip: configError }, async () => {
  for (const path of ["/api/orders", "/api/tables/dining-areas", "/api/reservations", "/api/kitchen/history"]) {
    const res = await api("GET", path, { token: customer.token });
    assert.ok(res.status === 403 || res.status === 400, `${path} respondió ${res.status}`);
  }
});

test("un cliente no usa rutas del administrador", { skip: configError }, async () => {
  const res = await api("GET", "/api/delivery/unassigned", { token: customer.token });
  assert.equal(res.status, 403);
});

test("el catálogo público no expone datos privados del local", { skip: configError }, async () => {
  const res = await api("GET", `/api/restaurants/public/catalog/${SLUG}`);
  assert.equal(res.status, 200);
  const text = JSON.stringify(res.json);
  for (const secret of ["password", "sriCertificate", "smtpPass", "certificatePassword"]) {
    assert.ok(!text.includes(secret), `el catálogo incluye ${secret}`);
  }
});

test("un dueño no ve pedidos de otro restaurante", { skip: configError || !process.env.TEST_OTHER_OWNER_USER }, async () => {
  assert.ok(owner, "Falta TEST_OWNER_USER");
  const other = await login(process.env.TEST_OTHER_OWNER_USER, process.env.TEST_OTHER_OWNER_PASSWORD);
  // Make sure the test owner's restaurant has at least one order to look for
  const { variant } = await catalogVariant();
  const created = await api("POST", `/api/restaurants/public/catalog/${SLUG}/order`, {
    token: customer.token,
    body: { type: "TAKEOUT", customerName: "Prueba automática", deliveryPhone: "0991112233", paymentMethod: "CASH", items: [{ variantId: variant.id, quantity: 1 }] },
  });
  assert.equal(created.status, 201, created.text.slice(0, 200));
  const orderId = created.json.order.id;
  const mine = await api("GET", `/api/orders/${orderId}`, { token: owner.token });
  assert.equal(mine.status, 200, "el dueño del local debe ver su pedido");
  const res = await api("GET", `/api/orders/${orderId}`, { token: other.token });
  assert.ok(res.status === 404 || res.status === 403, `respondió ${res.status}`);

  // Billing data of the customer: only the restaurant that received the order
  const billing = await api("GET", `/api/orders/${orderId}/billing-customer`, { token: owner.token });
  assert.equal(billing.status, 200);
  const foreign = await api("GET", `/api/orders/${orderId}/billing-customer`, { token: other.token });
  assert.ok(foreign.status === 404 || foreign.status === 403, `datos de facturación ajenos: ${foreign.status}`);
  const byCustomer = await api("GET", `/api/orders/${orderId}/billing-customer`, { token: customer.token });
  assert.equal(byCustomer.status, 403);
});

test("cambiar la clave pide la actual y cierra las otras sesiones", { skip: configError }, async () => {
  const person = await newCustomer("clave");
  assert.equal((await api("PUT", "/api/auth/profile", { token: person.token, body: { password: "Nueva12345x" } })).status, 400);
  const changed = await api("PUT", "/api/auth/profile", { token: person.token, body: { password: "Nueva12345x", currentPassword: "Prueba.1234" } });
  assert.equal(changed.status, 200, changed.text.slice(0, 200));
  assert.equal((await api("GET", "/api/auth/profile", { token: person.token })).status, 401);
  assert.equal((await api("GET", "/api/auth/profile", { token: changed.json.token })).status, 200);
});

test("el dueño solo crea cajero, cocina y mesero", { skip: configError || !process.env.TEST_OWNER_USER }, async () => {
  const res = await api("POST", "/api/auth/register-staff", {
    token: owner.token,
    body: { username: `moto${Date.now() % 1e7}`, password: "Prueba.1234", name: "Moto", email: `moto${Date.now()}@example.test`, role: "MOTORIZADO" },
  });
  assert.equal(res.status, 400);
});
