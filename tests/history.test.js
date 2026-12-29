import test from "node:test";
import assert from "node:assert/strict";
import { bsDateFor, isoDate } from "../js/calendar.js";
import historyData from "../js/data/history.js";
import { findHistory } from "../js/history.js";

const all = Object.entries(historyData).flatMap(([key, entries]) => entries.map(entry => ({ key, ...entry })));

test("every history entry is complete and has a valid date", () => {
  for (const { key, year, date, name, nameNe, url } of all) {
    const [month, day] = key.split("-").map(Number);
    assert.ok(month >= 0 && month <= 11 && day >= 1 && day <= 32, `Invalid key ${key}`);
    assert.equal(isoDate(new Date(`${date}T00:00:00Z`)), date, `Invalid date in ${key}`);
    assert.ok([56, 57].includes(year - Number(date.slice(0, 4))), `Year mismatch in ${key}: ${date}`);
    assert.ok(name && /[\u0900-\u097F]/.test(nameNe), `Missing text in ${key}`);
    assert.doesNotMatch(name + nameNe, /[<>&]/, `Unescaped markup in ${key}`);
    assert.match(url, /^https:\/\/[^\s"<>]+$/, `Invalid source in ${key}`);
  }
});

test("entries within the calendar's years sit under the matching BS date", () => {
  for (const { key, year, date } of all) {
    const bs = bsDateFor(new Date(`${date}T00:00:00Z`));
    if (bs) assert.equal(`${bs.year}/${bs.month}-${bs.day}`, `${year}/${key}`, date);
  }
});

test("landmark events are filed under their official BS dates", () => {
  const years = key => historyData[key].map(entry => entry.year);
  assert.ok(years("0-12").includes(2072), "2015 earthquake, 12 Baisakh");
  assert.ok(years("5-3").includes(2072), "Constitution Day, 3 Ashwin");
  assert.ok(years("8-27").includes(1779), "Prithvi Jayanti, 27 Poush");
  assert.ok(years("10-7").includes(2007), "Democracy Day, 7 Falgun");
});

test("a day with events returns all of them", () => {
  const data = { "0-12": ["a", "b"], "8-1": ["c"] };
  assert.deepEqual(findHistory(data, { month: 0, day: 12 }), { month: 0, day: 12, entries: ["a", "b"], isToday: true });
});

test("a day without events uses the nearest earlier day, wrapping the year", () => {
  const data = { "0-12": ["a"], "8-1": ["c"] };
  assert.deepEqual(findHistory(data, { month: 8, day: 14 }), { month: 8, day: 1, entries: ["c"], isToday: false });
  assert.equal(findHistory(data, { month: 0, day: 1 }).month, 8);
  assert.equal(findHistory({}, { month: 0, day: 1 }), null);
});
