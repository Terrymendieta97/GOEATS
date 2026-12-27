import assert from "node:assert/strict";
import test from "node:test";
import { evaluateRouteMatch, formatShortDistance } from "../../src/modules/delivery/routeMatch";

const activeOrder = {
  id: 100,
  restaurantId: 1,
  pickedUpAt: null,
  deliveryLat: -3.9931,
  deliveryLng: -79.2042,
  restaurant: {
    id: 1,
    name: "Maku Sushi",
    mapLatitude: -4.001,
    mapLongitude: -79.205,
  },
};

test("mismo local + entrega cercana (<= 1.5 km) da coincidencia máxima", () => {
  const candidate = {
    id: 101,
    restaurantId: 1,
    deliveryLat: -3.996, // ~320 m from active dropoff
    deliveryLng: -79.2045,
    restaurant: { id: 1, name: "Maku Sushi", mapLatitude: -4.001, mapLongitude: -79.205 },
  };
  const match = evaluateRouteMatch(candidate, [activeOrder]);
  assert.equal(match.matched, true);
  assert.equal(match.sameRestaurant, true);
  assert.match(match.badge, /^Mismo local · Entrega a \d+ m$/);
  assert.ok(match.score > 90);
});

test("local cercano (<= 1 km) + entrega en mismo sector (<= 1.5 km) coincide", () => {
  const candidate = {
    id: 102,
    restaurantId: 2,
    deliveryLat: -3.995,
    deliveryLng: -79.206,
    restaurant: { id: 2, name: "Burger House", mapLatitude: -4.003, mapLongitude: -79.206 }, // ~250m from Maku
  };
  const match = evaluateRouteMatch(candidate, [activeOrder]);
  assert.equal(match.matched, true);
  assert.equal(match.sameRestaurant, false);
  assert.match(match.badge, /^Local a \d+ m · Entrega a \d+ m$/);
});

test("pedido al otro lado de la ciudad (4+ km) NO coincide", () => {
  const farCandidate = {
    id: 103,
    restaurantId: 9,
    deliveryLat: -3.95, // ~4.8 km away
    deliveryLng: -79.25,
    restaurant: { id: 9, name: "Otro Local", mapLatitude: -3.96, mapLongitude: -79.24 },
  };
  const match = evaluateRouteMatch(farCandidate, [activeOrder]);
  assert.equal(match.matched, false);
});

test("formatShortDistance muestra metros bajo 1 km y km desde 1 km", () => {
  assert.equal(formatShortDistance(0.32), "300 m");
  assert.equal(formatShortDistance(0.02), "50 m");
  assert.equal(formatShortDistance(1.42), "1.4 km");
});
