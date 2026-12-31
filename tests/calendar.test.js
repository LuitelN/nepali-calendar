import test from "node:test";
import assert from "node:assert/strict";
import {
  bsDateFor,
  englishDateFor,
  getMonthLength,
  getYearDays,
  getYearNumbers,
  isoDate,
  shiftMonth,
  timeInKathmandu,
  todayInKathmandu,
} from "../js/calendar.js";
import { years } from "../js/data/years.js";

test("the supported year table covers BS 1990 through BS 2083", () => {
  assert.deepEqual(
    getYearNumbers(),
    Array.from({ length: 94 }, (_, index) => 1990 + index),
  );
  assert.equal(years[1990].newYear, "1933-04-13");
  assert.equal(years[2083].newYear, "2026-04-14");
  assert.equal(years[2084], undefined);
});

test("every supported year has twelve valid month lengths", () => {
  for (const year of getYearNumbers()) {
    assert.equal(
      years[year].days.length,
      12,
      `BS ${year} should have twelve months`,
    );
    for (const length of years[year].days) {
      assert.ok(
        Number.isInteger(length) && length >= 29 && length <= 32,
        `Invalid month length in BS ${year}`,
      );
    }
    assert.ok(
      [365, 366].includes(getYearDays(year)),
      `Unexpected year length for BS ${year}`,
    );
  }
});

test("year starts remain continuous, with the 2083 anchor and 2084 boundary", () => {
  for (const year of getYearNumbers().slice(0, -1)) {
    const nextStart = new Date(
      Date.parse(`${years[year].newYear}T00:00:00Z`) +
        getYearDays(year) * 86400000,
    );
    assert.equal(
      isoDate(nextStart),
      years[year + 1].newYear,
      `BS ${year} should end on the next year's start`,
    );
  }

  const endOf2083 = new Date(
    Date.parse(`${years[2083].newYear}T00:00:00Z`) +
      getYearDays(2083) * 86400000,
  );
  assert.equal(isoDate(endOf2083), "2027-04-14");
});

test("BS and Gregorian conversion agree at year and month boundaries", () => {
  assert.deepEqual(bsDateFor(new Date("2026-04-14T00:00:00Z")), {
    year: 2083,
    month: 0,
    day: 1,
  });
  assert.deepEqual(bsDateFor(new Date("2027-04-13T00:00:00Z")), {
    year: 2083,
    month: 11,
    day: 30,
  });
  assert.deepEqual(bsDateFor(new Date("2027-04-14T00:00:00Z")), null);
  assert.equal(isoDate(englishDateFor(2083, 0, 1)), "2026-04-14");
  assert.equal(isoDate(englishDateFor(2083, 11, 30)), "2027-04-13");
  assert.throws(() => englishDateFor(2083, 11, 31), RangeError);
});

test("each month round-trips its first and last day", () => {
  for (const year of getYearNumbers()) {
    for (let month = 0; month < 12; month += 1) {
      for (const day of [1, getMonthLength(year, month)]) {
        assert.deepEqual(bsDateFor(englishDateFor(year, month, day)), {
          year,
          month,
          day,
        });
      }
    }
  }
});

test("month navigation crosses year boundaries and stops at supported limits", () => {
  assert.deepEqual(shiftMonth(2082, 11, 1), { year: 2083, month: 0 });
  assert.deepEqual(shiftMonth(2083, 0, -1), { year: 2082, month: 11 });
  assert.equal(shiftMonth(2083, 11, 1), null);
  assert.equal(shiftMonth(1990, 0, -1), null);
});

test("the clock is 5:45 ahead of UTC and rolls over with the date", () => {
  // Some Intl versions put a narrow no-break space before AM and PM.
  const at = (iso) => {
    const now = new Date(iso);
    return `${isoDate(todayInKathmandu(now))} ${timeInKathmandu(now).replace(/\s/g, " ")}`;
  };
  assert.equal(at("2026-12-30T00:00:00Z"), "2026-12-30 5:45:00 AM");
  assert.equal(at("2026-12-30T06:15:09Z"), "2026-12-30 12:00:09 PM");
  assert.equal(at("2026-12-30T18:14:59Z"), "2026-12-30 11:59:59 PM");
  assert.equal(at("2026-12-30T18:15:00Z"), "2026-12-31 12:00:00 AM");
});
