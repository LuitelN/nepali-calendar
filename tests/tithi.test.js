import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { startOfNepalDayUtc, sunriseAtKathmandu } from "../js/tithi.js";

function loadAstronomy() {
  const context = { console };
  context.globalThis = context;
  context.self = context;
  context.window = context;
  vm.runInNewContext(
    fs.readFileSync(
      new URL("../js/vendor/astronomy.browser.min.js", import.meta.url),
      "utf8",
    ),
    context,
  );
  return context.Astronomy;
}

function nepalDate(utcDate) {
  const nepalTime = new Date(utcDate.getTime() + (5 * 60 + 45) * 60 * 1000);
  return nepalTime.toISOString().slice(0, 10);
}

for (const requestedDate of ["2026-06-15", "2026-01-15"]) {
  test(`Kathmandu sunrise for ${requestedDate} falls on the requested Nepal date`, () => {
    const date = new Date(`${requestedDate}T00:00:00Z`);
    const searchStart = startOfNepalDayUtc(date);
    assert.equal(nepalDate(searchStart), requestedDate);

    const astronomy = loadAstronomy();
    const sunrise = sunriseAtKathmandu(date, astronomy);
    assert.ok(sunrise);
    const sunriseUtc = new Date((sunrise.ut - 2440587.5) * 86400000);
    assert.equal(nepalDate(sunriseUtc), requestedDate);
  });
}
