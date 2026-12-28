// The customer gets one e-mail at each step of the order: accepted, and on the way when the driver leaves
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { adminSession, api, catalogVariant, configError, newCustomer, newDriver, ownerSession, SLUG } from "./helpers.mjs";

const opts = { skip: configError || (process.env.TEST_OWNER_USER && process.env.TEST_ADMIN_USER ? false : "Faltan TEST_OWNER_USER y TEST_ADMIN_USER.") };
let admin, owner, customer, driver, restaurant, variant;

const ok = (res, status = 200) => {
  assert.equal(res.status, status, res.text.slice(0, 300));
  return res.json;
};
const emailsOf = async (orderId) => {
  const { logs } = ok(await api("GET", `/api/notifications/logs?limit=100&search=${encodeURIComponent(customer.user.username)}`, { token: admin.token }));
  const number = `GE-${String(orderId).padStart(5, "0")}`;
  return logs.filter((e) => e.subject.includes(number)).map((e) => e.type);
};
// They are sent after answering
async function waitFor(orderId, type) {
  for (let i = 0; i < 40; i++) {
    if ((await emailsOf(orderId)).includes(type)) return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.fail(`No se envió ${type}: ${await emailsOf(orderId)}`);
}
const times = (list, type) => list.filter((t) => t === type).length;

before(async () => {
  if (opts.skip) return;
  [admin, owner, customer] = await Promise.all([adminSession(), ownerSession(), newCustomer("mail")]);
  ({ restaurant, variant } = await catalogVariant());
  driver = await newDriver(admin, "mail");
  ok(await api("POST", "/api/delivery/recharge", { token: admin.token, body: { driverId: driver.user.id, amount: 10 } }));
  ok(await api("POST", "/api/delivery/location", { token: driver.token, body: { latitude: restaurant.mapLatitude, longitude: restaurant.mapLongitude } }));
});

test("al cliente le llega un correo cuando aceptan su pedido y otro cuando sale del local", opts, async () => {
  const body = {
    type: "DELIVERY", customerName: "Prueba correos", paymentMethod: "CASH", deliveryAddress: "Calle de prueba", deliveryPhone: "0991112233",
    deliveryLat: restaurant.mapLatitude + 0.004, deliveryLng: restaurant.mapLongitude + 0.004, shippingToDriver: true, items: [{ variantId: variant.id, quantity: 1 }],
  };
  const { order } = ok(await api("POST", `/api/restaurants/public/catalog/${SLUG}/order`, { token: customer.token, body, from: "10.8.9.2" }), 201);
  const change = (status) => api("PUT", `/api/orders/${order.id}/status`, { token: owner.token, body: { status } });
  ok(await change("PREPARING"));
  await waitFor(order.id, "ORDER_ACCEPTED");
  // It is the same moment: a second e-mail would say the same
  assert.equal(times(await emailsOf(order.id), "ORDER_PREPARING"), 0);

  ok(await change("READY"));
  ok(await api("POST", `/api/delivery/take/${order.id}`, { token: driver.token, body: { shippingToDriver: true } }));
  await waitFor(order.id, "DRIVER_ASSIGNED");
  assert.equal(times(await emailsOf(order.id), "ORDER_ON_THE_WAY"), 0, "Todavía no sale del local.");

  ok(await api("POST", `/api/delivery/start/${order.id}`, { token: driver.token, body: {} }));
  await waitFor(order.id, "ORDER_ON_THE_WAY");
  ok(await api("POST", `/api/delivery/complete/${order.id}`, { token: driver.token, body: { pin: order.deliveryPin } }));
});
