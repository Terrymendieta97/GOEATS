// Suspending a restaurant that already worked is not the same as rejecting a request
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { adminSession, api, configError, testCedula, TEST_PASSWORD } from "./helpers.mjs";

const opts = { skip: configError };
const stamp = Date.now();
const reason = "Motivo de la prueba";
let admin;

const ok = (res, status = 200) => {
  assert.equal(res.status, status, res.text.slice(0, 300));
  return res.json;
};
const enter = (username) => api("POST", "/api/auth/login", { body: { username, password: TEST_PASSWORD } });
const act = (id, action, body = {}) => api("POST", `/api/restaurants/${id}/${action}`, { token: admin.token, body });
const read = async (id) => ok(await api("GET", "/api/restaurants", { token: admin.token })).restaurants.find((r) => r.id === id);
async function apply(tag) {
  const username = `sus${tag}${stamp}`;
  ok(await api("POST", "/api/auth/register-owner", { body: { username, password: TEST_PASSWORD, name: "Dueño Suspendido", email: `${username}@example.test`, phone: "0991234567", cedula: testCedula(), restaurantName: `Local ${tag} ${stamp}`, slug: username, address: "Calle Uno" } }), 201);
  const { id } = ok(await api("GET", "/api/restaurants", { token: admin.token })).restaurants.find((r) => r.slug === username);
  return { id, username };
}

before(async () => {
  if (!opts.skip) admin = await adminSession();
});

test("suspender un local que ya trabajaba lo deja suspendido, y se puede volver a abrir", opts, async () => {
  const { id, username } = await apply("a");
  ok(await act(id, "approve"));
  ok(await enter(username));
  const res = ok(await act(id, "reject", { reason }));
  assert.match(res.message, /suspendido/);
  assert.deepEqual([(await read(id)).status, (await read(id)).isActive], ["SUSPENDED", false]);
  const out = await enter(username);
  assert.equal(out.status, 403);
  assert.match(out.json.message, /suspendida/);
  // Saving it again does not turn it into a rejected request
  ok(await act(id, "reject", { reason }));
  assert.equal((await read(id)).status, "SUSPENDED");

  ok(await act(id, "approve"));
  ok(await enter(username));
  ok(await act(id, "reject", { reason })); // It does not stay open for the other tests
});

test("rechazar una solicitud nueva sigue siendo un rechazo", opts, async () => {
  const { id, username } = await apply("b");
  assert.match(ok(await act(id, "reject", { reason })).message, /rechazado/);
  assert.equal((await read(id)).status, "REJECTED");
  assert.match((await enter(username)).json.message, /rechazada/);
});
