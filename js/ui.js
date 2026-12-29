import { DEVANAGARI_DIGITS, MONTHS, WEEKDAYS, WEEKLY_HOLIDAYS } from "./config.js";
import { englishDateFor, getMonthLength, getYearNumbers, isoDate } from "./calendar.js";
import { tithiAtSunrise } from "./tithi.js";

function toDevanagari(value) {
  return String(value).replace(/\d/g, digit => DEVANAGARI_DIGITS[digit]);
}

function formatEnglishDate(date) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC"
  }).format(date);
}

function formatEnglishRange(first, last) {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  });
  return `${formatter.format(first)} – ${formatter.format(last)}`;
}

function holidayEntries(holidayData, month) {
  const prefix = `${month}-`;
  return Object.entries(holidayData)
    .filter(([key]) => key.startsWith(prefix))
    .flatMap(([key, entries]) => entries.map(entry => ({
      ...entry,
      day: Number(key.slice(prefix.length))
    })))
    .sort((a, b) => a.day - b.day);
}

export function renderWeekdays() {
  document.getElementById("weekdays").innerHTML = WEEKDAYS.map((day, index) =>
    `<div class="weekday${WEEKLY_HOLIDAYS.includes(index) ? " weekend" : ""}" role="columnheader">${day}</div>`
  ).join("");
}

export function renderMonth({ year, month, holidayData, today, years }) {
  const data = years[year];
  const firstDate = englishDateFor(year, month, 1, years);
  const lastDate = englishDateFor(year, month, getMonthLength(year, month, years), years);
  const firstWeekday = firstDate.getUTCDay();
  const todayIso = isoDate(today);
  const monthName = MONTHS[month];
  const grid = document.getElementById("calendar-grid");

  document.getElementById("month-title").textContent = `${monthName.ne} ${toDevanagari(year)}`;
  document.getElementById("date-range").textContent = formatEnglishRange(firstDate, lastDate);
  document.getElementById("holiday-title").textContent = `${monthName.ne}का बिदाहरू`;
  document.getElementById("year-select").value = String(year);
  document.getElementById("month-select").value = String(month);

  const cells = [];
  for (let index = 0; index < firstWeekday; index += 1) {
    cells.push('<div class="day empty" role="gridcell" aria-hidden="true"></div>');
  }

  for (let day = 1; day <= data.days[month]; day += 1) {
    const date = englishDateFor(year, month, day, years);
    const entries = holidayData[`${month}-${day}`] || [];
    const weekend = WEEKLY_HOLIDAYS.includes(date.getUTCDay());
    const isToday = isoDate(date) === todayIso;
    const classes = ["day"];
    if (weekend) classes.push("weekend");
    if (entries.some(entry => !entry.who)) classes.push("public-holiday");
    if (isToday) classes.push("today");

    const showMonth = day === 1 || day === firstWeekday + 1;
    const labels = entries.map(entry =>
      `<div class="holiday-label${entry.who ? " limited" : ""}">${entry.nameNe}${entry.who ? ` · ${entry.who}` : ""}</div>`
    ).join("");
    const ariaHoliday = entries.length ? `, ${entries.map(entry => entry.name).join(", ")}` : "";
    cells.push(
      `<div class="${classes.join(" ")}" role="gridcell" aria-label="${monthName.ne} ${toDevanagari(day)}${ariaHoliday}${isToday ? ", today" : ""}">` +
        `<div class="english-date"><span>${formatEnglishDate(date)}</span>${showMonth ? `<span class="month-hint">${monthName.ne}</span>` : ""}</div>` +
        `<div class="bs-date">${toDevanagari(day)}</div>` +
        `<div class="tithi">${tithiAtSunrise(date)}</div>${labels}` +
      `</div>`
    );
  }

  while (cells.length % 7 !== 0) {
    cells.push('<div class="day empty" role="gridcell" aria-hidden="true"></div>');
  }
  grid.innerHTML = cells.join("");
  renderHolidayList(holidayData, month, year);
  updateNavigation(year, month, years);
}

function renderHolidayList(holidayData, month, year) {
  const entries = holidayEntries(holidayData, month);
  const list = document.getElementById("holiday-list");
  list.innerHTML = entries.length
    ? entries.map(entry => {
      const englishDate = englishDateFor(year, month, entry.day);
      return `<li><time datetime="${isoDate(englishDate)}">${toDevanagari(entry.day)} ${MONTHS[month].ne}</time>` +
        `<span>${entry.nameNe}${entry.who ? `<span class="limited-note"> — ${entry.who}</span>` : ""}</span></li>`;
    }).join("")
    : "<li>यो महिनाका लागि सूचीबद्ध सरकारी बिदा छैन।</li>";
}

export function renderHistory(history) {
  document.getElementById("history").hidden = !history;
  if (!history) return;

  const { month, day, entries, isToday } = history;
  document.getElementById("history-note").hidden = isToday;
  document.getElementById("history-list").innerHTML = entries.map(entry => {
    const date = new Date(`${entry.date}T00:00:00Z`);
    return `<li><div><time datetime="${entry.date}">${toDevanagari(day)} ${MONTHS[month].ne} ${toDevanagari(entry.year)}</time> ${entry.nameNe}</div>` +
      `<div lang="en"><time datetime="${entry.date}">${formatEnglishDate(date)} ${date.getUTCFullYear()}</time> ${entry.name} ` +
      `<a href="${entry.url}" target="_blank" rel="noreferrer">Source</a></div></li>`;
  }).join("");
}

function updateNavigation(year, month, years) {
  const yearNumbers = getYearNumbers(years);
  document.getElementById("previous").disabled = year === yearNumbers[0] && month === 0;
  document.getElementById("next").disabled = year === yearNumbers.at(-1) && month === MONTHS.length - 1;
}

export function populateSelectors(years) {
  const yearSelect = document.getElementById("year-select");
  const monthSelect = document.getElementById("month-select");
  yearSelect.innerHTML = getYearNumbers(years)
    .map(year => `<option value="${year}">${toDevanagari(year)}</option>`)
    .join("");
  monthSelect.innerHTML = MONTHS
    .map((month, index) => `<option value="${index}">${month.ne} (${month.en})</option>`)
    .join("");
}
