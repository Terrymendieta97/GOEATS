import assert from "node:assert/strict";
import { test, mock } from "node:test";
import { daysAgo, today } from "../src/utils/dates.ts";

test("los reportes abren con el día de Ecuador, también después de las 7 p.m.", () => {
  // 26 Dec, 8:30 p.m. in Ecuador: in UTC it is already the 27th
  mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-27T01:30:00Z") });
  assert.equal(today(), "2026-12-26");
  assert.equal(daysAgo(7), "2026-12-19");
  mock.timers.reset();
});
