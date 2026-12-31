import { TIME_ZONE } from "./config.js";
import { years } from "./data/years.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const TIME_FORMAT = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit"
});

function parseIsoDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new RangeError(`Invalid ISO date: ${value}`);
  const [, yearPart, monthPart, dayPart] = match;
  const year = Number(yearPart);
  const month = Number(monthPart);
  const day = Number(dayPart);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new RangeError(`Invalid ISO date: ${value}`);
  }
  return date;
}

function utcDay(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError("Expected a valid Date.");
  }
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function assertYear(year, yearData) {
  const data = yearData[year];
  if (!data) throw new RangeError(`Unsupported Bikram Sambat year: ${year}`);
  return data;
}

export function getYearNumbers(yearData = years) {
  return Object.keys(yearData).map(Number).sort((a, b) => a - b);
}

export function getYearDays(year, yearData = years) {
  return assertYear(year, yearData).days.reduce((total, length) => total + length, 0);
}

export function getMonthLength(year, monthIndex, yearData = years) {
  const data = assertYear(year, yearData);
  if (!Number.isInteger(monthIndex) || monthIndex < 0 || monthIndex >= data.days.length) {
    throw new RangeError(`Invalid month index: ${monthIndex}`);
  }
  return data.days[monthIndex];
}

export function englishDateFor(year, monthIndex, day, yearData = years) {
  const data = assertYear(year, yearData);
  const monthLength = getMonthLength(year, monthIndex, yearData);
  if (!Number.isInteger(day) || day < 1 || day > monthLength) {
    throw new RangeError(`Invalid day ${day} for BS ${year}, month ${monthIndex + 1}.`);
  }

  const offset = data.days.slice(0, monthIndex).reduce((total, length) => total + length, 0) + day - 1;
  return new Date(parseIsoDate(data.newYear).getTime() + offset * DAY_MS);
}

export function bsDateFor(englishDate, yearData = years) {
  const timestamp = utcDay(englishDate);
  // Test year intervals in UTC so local daylight-saving offsets cannot shift the date.
  for (const year of getYearNumbers(yearData)) {
    const data = yearData[year];
    const start = parseIsoDate(data.newYear).getTime();
    const offset = Math.floor((timestamp - start) / DAY_MS);
    const totalDays = getYearDays(year, yearData);
    if (offset < 0 || offset >= totalDays) continue;

    let remaining = offset;
    for (let month = 0; month < data.days.length; month += 1) {
      if (remaining < data.days[month]) return { year, month, day: remaining + 1 };
      remaining -= data.days[month];
    }
  }
  return null;
}

export function shiftMonth(year, monthIndex, offset, yearData = years) {
  const yearNumbers = getYearNumbers(yearData);
  const yearPosition = yearNumbers.indexOf(year);
  if (yearPosition < 0 || !Number.isInteger(monthIndex) || monthIndex < 0 || monthIndex > 11) {
    throw new RangeError("Cannot navigate from an unsupported BS month.");
  }
  if (!Number.isInteger(offset)) throw new TypeError("Month offset must be an integer.");

  const target = yearPosition * 12 + monthIndex + offset;
  if (target < 0 || target >= yearNumbers.length * 12) return null;
  return { year: yearNumbers[Math.floor(target / 12)], month: target % 12 };
}

export function todayInKathmandu(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric"
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return new Date(Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day)));
}

export function timeInKathmandu(now = new Date()) {
  return TIME_FORMAT.format(now);
}

export function isoDate(date) {
  return new Date(utcDay(date)).toISOString().slice(0, 10);
}
