import assert from "node:assert/strict";
import { test } from "node:test";
import { needsLocationGate } from "../src/utils/locationGate.ts";

const LOJA = { lat: -3.9927, lng: -79.2023, address: "Calle Rocafuerte, Loja" };

test("visitante sin dirección ve la pantalla inicial de ubicación", () => {
  assert.equal(needsLocationGate({ place: null }), true);
  assert.equal(needsLocationGate({ place: null, role: undefined }), true);
});

test("visitante con dirección elegida entra directo al catálogo", () => {
  assert.equal(needsLocationGate({ place: LOJA }), false);
});

test("cliente, dueño y motorizado sin dirección ven la pantalla; con dirección entran directo", () => {
  for (const role of ["CUSTOMER", "RESTAURANT_OWNER", "MOTORIZADO"]) {
    assert.equal(needsLocationGate({ place: null, role }), true);
    assert.equal(needsLocationGate({ place: LOJA, role }), false);
  }
});

test("personal del local y superadmin nunca quedan bloqueados por la pantalla de ubicación", () => {
  for (const role of ["SUPER_ADMIN", "CAJERO", "MOZO", "PRODUCCION", "ENCARGADO"]) {
    assert.equal(needsLocationGate({ place: null, role }), false);
  }
});
