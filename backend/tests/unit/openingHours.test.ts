import assert from "node:assert/strict";
import test from "node:test";
import { getClosedMessage, parseWeeklyHours } from "../../src/utils/openingHours";

const week = (closed: boolean) => parseWeeklyHours(JSON.stringify({ v: 1, days: Array(7).fill({ closed, open: "09:00", close: "18:00" }) }))!;

test("el aviso de local cerrado termina en un solo punto", () => {
  // 10 p.m. in Ecuador
  assert.equal(getClosedMessage(week(false), new Date("2026-12-29T03:00:00Z")), "El restaurante está cerrado. Cerrado · abre mañana 9:00 a.m.");
  assert.equal(getClosedMessage(week(true)), "El restaurante está cerrado. Cerrado por ahora.");
});
