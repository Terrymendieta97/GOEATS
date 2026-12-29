import assert from "node:assert/strict";
import { test } from "node:test";
import { cityInText, metersBetween, pairIntersections, parseIntersectionQuery } from "../src/utils/streetSearch.ts";

test("detecta intersecciones ecuatorianas con y sin ciudad al final", () => {
  assert.deepEqual(parseIntersectionQuery("10 de agosto y 24 de mayo"), {
    streetA: "10 de agosto",
    streetB: "24 de mayo",
    city: null,
  });
  assert.deepEqual(parseIntersectionQuery("10 de agosto y 24 de mayo, Loja"), {
    streetA: "10 de agosto",
    streetB: "24 de mayo",
    city: "Loja",
  });
  assert.deepEqual(parseIntersectionQuery("Av. Amazonas con Naciones Unidas, Quito"), {
    streetA: "Avenida Amazonas",
    streetB: "Naciones Unidas",
    city: "Quito",
  });
  assert.equal(parseIntersectionQuery("Loja"), null);
});

test("empareja segmentos cercanos de dos calles en la misma esquina e ignora calles lejanas", () => {
  const listA = [
    { id: "a1", lat: -3.9971, lng: -79.2015, label: "10 de Agosto, Loja" },
    { id: "a2", lat: -1.249, lng: -78.616, label: "10 de Agosto, Ambato" },
  ];
  const listB = [
    { id: "b1", lat: -3.9973, lng: -79.2017, label: "24 de Mayo, Loja" },
  ];
  const matches = pairIntersections(listA, listB, "Loja");
  assert.equal(matches.length, 1);
  assert.equal(matches[0].label, "10 de Agosto y 24 de Mayo, Loja");
  assert.equal(matches[0].isIntersection, true);
  assert.ok(metersBetween(matches[0], listA[0]) < 100);
});

test("la ciudad escrita al final, sin coma, manda la búsqueda", () => {
  const cities = [{ name: "Loja", lat: -3.99, lng: -79.2 }, { name: "Quito", lat: -0.18, lng: -78.47 }];
  assert.equal(cityInText("Bolivar Loja", cities), "Loja");
  assert.equal(cityInText("10 de Agosto Quito", cities), "Quito");
  assert.equal(cityInText("Avenida Quito", cities), null);
  assert.equal(cityInText("Loja", cities), null);
  assert.equal(cityInText("Bolivar", cities), null);
});
