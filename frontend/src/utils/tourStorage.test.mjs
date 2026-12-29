import assert from "node:assert/strict";
import test from "node:test";
import {
  filterGuideContent,
  guideStorageKey,
  markTourCompleted,
  readGuideProgress,
  toggleChecklistItem,
  writeGuideProgress,
} from "./tourStorage.ts";

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

test("persists guide progress independently per user and role", () => {
  const store = makeMemoryStorage();
  const key = guideStorageKey(7, "RESTAURANT_OWNER");
  assert.equal(key, "goeats_guide_v1:7:RESTAURANT_OWNER");

  let progress = readGuideProgress(7, "RESTAURANT_OWNER", store);
  assert.deepEqual(progress, { completedTours: [], checkedItems: [], dismissedWelcome: false });

  progress = markTourCompleted(progress, "owner-quickstart");
  progress = toggleChecklistItem(progress, "owner-menu");
  writeGuideProgress(7, "RESTAURANT_OWNER", progress, store);

  const loaded = readGuideProgress(7, "RESTAURANT_OWNER", store);
  assert.deepEqual(loaded.completedTours, ["owner-quickstart"]);
  assert.deepEqual(loaded.checkedItems, ["owner-menu"]);
  assert.equal(loaded.dismissedWelcome, true);

  // Another role for the same user starts clean
  const otherRole = readGuideProgress(7, "CAJERO", store);
  assert.deepEqual(otherRole.completedTours, []);
});

test("toggleChecklistItem toggles on and off cleanly", () => {
  let p = { completedTours: [], checkedItems: [], dismissedWelcome: false };
  p = toggleChecklistItem(p, "step-1");
  assert.deepEqual(p.checkedItems, ["step-1"]);
  p = toggleChecklistItem(p, "step-1");
  assert.deepEqual(p.checkedItems, []);
});

test("filterGuideContent matches tutorials and FAQs by keyword", () => {
  const pack = {
    role: "RESTAURANT_OWNER",
    roleTitle: "Dueño",
    welcomeTitle: "Hola",
    welcomeSubtitle: "Sub",
    defaultTourId: "t1",
    checklist: [],
    tours: [
      { id: "t1", title: "Cobros e IVA 8%", summary: "PayPhone y feriado", duration: "2 min", steps: [] },
      { id: "t2", title: "Menú y rollos", summary: "Carta diaria", duration: "2 min", steps: [] },
    ],
    faqs: [
      { id: "f1", question: "¿Cómo cambio el IVA a 8%?", answer: "En Ajustes Cobros" },
      { id: "f2", question: "¿Cómo agrego meseros?", answer: "En Ajustes Personal" },
    ],
  };

  const res = filterGuideContent(pack, "iva");
  assert.deepEqual(res.tours.map((t) => t.id), ["t1"]);
  assert.deepEqual(res.faqs.map((f) => f.id), ["f1"]);
});
