import { WEEKLY_HOLIDAYS } from "./config.js";
import {
  AD_MONTHS,
  HOLIDAY_SCOPE_TRANSLATIONS,
  LANGUAGES,
  LOCALIZED_MONTHS,
  LOCALIZED_WEEKDAYS,
} from "./data/translations.js";
import {
  englishDateFor,
  getMonthLength,
  getYearNumbers,
  isoDate,
} from "./calendar.js";
import { formatDigits, getLanguage, toDevanagari } from "./language.js";
import { tithiAtSunrise } from "./tithi.js";

function formatGregorianDate(date, language = getLanguage()) {
  if (language === "ne") {
    const month = AD_MONTHS.ne[date.getUTCMonth()];
    return `${toDevanagari(date.getUTCDate())} ${month} ${toDevanagari(date.getUTCFullYear())}`;
  }
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatGregorianRange(first, last, language = getLanguage()) {
  return `${formatGregorianDate(first, language)} – ${formatGregorianDate(last, language)}`;
}

function holidayEntries(holidayData, month) {
  const prefix = `${month}-`;
  return Object.entries(holidayData)
    .filter(([key]) => key.startsWith(prefix))
    .flatMap(([key, entries]) =>
      entries.map((entry) => ({
        ...entry,
        day: Number(key.slice(prefix.length)),
      })),
    )
    .sort((a, b) => a.day - b.day);
}

function holidayName(entry, language) {
  return language === "ne" ? entry.nameNe : entry.name;
}

function holidayScope(who, language) {
  if (!who) return "";
  return language === "ne" ? HOLIDAY_SCOPE_TRANSLATIONS[who] || who : who;
}

export function applyStaticTranslations() {
  const language = getLanguage();
  const text = LANGUAGES[language];
  document.getElementById("brand").textContent = text.brand;
  document
    .getElementById("calendar-controls")
    .setAttribute("aria-label", text.calendarLabel);
  document.getElementById("year-label").textContent = text.yearSelect;
  document
    .getElementById("year-select")
    .setAttribute("aria-label", text.yearSelect);
  document.getElementById("month-label").textContent = text.monthSelect;
  document
    .getElementById("month-select")
    .setAttribute("aria-label", text.monthSelect);
  document
    .getElementById("previous")
    .setAttribute("aria-label", text.previousMonth);
  document.getElementById("next").setAttribute("aria-label", text.nextMonth);
  document.getElementById("go-today").textContent = text.today;
  document.getElementById("clock-label").textContent = text.timeZone;
  document.getElementById("visits-label").textContent = text.visits;
  document.getElementById("history-reads-label").textContent =
    text.historyReads;
  document.getElementById("history-title").textContent = text.historyTitle;
  document.getElementById("history-note").textContent = text.historyNote;
  document.getElementById("holiday-footnote-prefix").textContent =
    text.holidayFootnotePrefix;
  document.getElementById("ministry-notice-link").textContent =
    text.ministryNotice;
  document.getElementById("holiday-footnote-middle").textContent =
    text.holidayFootnoteMiddle;
  document.getElementById("theme-credit-label").textContent = text.themeToggle;
  document.getElementById("theme-credit-by").textContent = text.themeCreditBy;
  document.getElementById("previous").title = text.previousMonth;
  document.getElementById("next").title = text.nextMonth;
  document.getElementById("go-today").title = text.today;
  const themeToggle = document.getElementById("theme-toggle");
  themeToggle?.setAttribute("label", text.themeLabel);
  themeToggle?.setAttribute("light", text.themeLight);
  themeToggle?.setAttribute("system", text.themeSystem);
  themeToggle?.setAttribute("dark", text.themeDark);
}

export function renderWeekdayHeader(container, names, year = 2083) {
  container.innerHTML = names
    .map((day, index) => {
      const isWeeklyHoliday = index === 6 || (year >= 2083 && index === 0);
      return `<div class="weekday${isWeeklyHoliday ? " weekend" : ""}" role="columnheader" aria-label="${day.full}">
        <span class="weekday-full" aria-hidden="true">${day.full}</span>
        <span class="weekday-short" aria-hidden="true">${day.short}</span>
      </div>`;
    })
    .join("");
}

export function renderWeekdays(year = 2083) {
  const language = getLanguage();
  renderWeekdayHeader(
    document.getElementById("weekdays"),
    LOCALIZED_WEEKDAYS[language],
    year,
  );
}

export function renderMonth({
  year,
  month,
  holidayData,
  holidayDataAvailable = true,
  today,
  years,
}) {
  const language = getLanguage();
  const text = LANGUAGES[language];
  const data = years[year];
  const firstDate = englishDateFor(year, month, 1, years);
  const lastDate = englishDateFor(
    year,
    month,
    getMonthLength(year, month, years),
    years,
  );
  const firstWeekday = firstDate.getUTCDay();
  const todayIso = isoDate(today);
  const monthName = LOCALIZED_MONTHS[month][language];
  const grid = document.getElementById("calendar-grid");

  document.getElementById("month-title").textContent =
    `${monthName} ${formatDigits(year, language)}`;
  document.getElementById("date-range").textContent = formatGregorianRange(
    firstDate,
    lastDate,
    language,
  );
  document.getElementById("holiday-title").textContent =
    language === "ne"
      ? `${monthName}${text.holidayTitleSuffix}`
      : `${monthName}${text.holidayTitleSuffix}`;
  document.getElementById("year-select").value = String(year);
  document.getElementById("month-select").value = String(month);

  const cells = [];
  for (let index = 0; index < firstWeekday; index += 1) {
    cells.push(
      '<div class="day empty" role="gridcell" aria-hidden="true"></div>',
    );
  }

  for (let day = 1; day <= data.days[month]; day += 1) {
    const date = englishDateFor(year, month, day, years);
    const entries = holidayData[`${month}-${day}`] || [];
    const weekend =
      date.getUTCDay() === 6 || (year >= 2083 && date.getUTCDay() === 0);
    const isToday = isoDate(date) === todayIso;
    const classes = ["day"];
    if (weekend) classes.push("weekend");
    if (entries.some((entry) => !entry.who)) classes.push("public-holiday");
    if (isToday) classes.push("today");

    const showMonth = day === 1 || day === firstWeekday + 1;
    const labels = entries
      .map((entry) => {
        const scope = holidayScope(entry.who, language);
        return `<div class="holiday-label${entry.who ? " limited" : ""}">${holidayName(entry, language)}${scope ? ` · ${scope}` : ""}</div>`;
      })
      .join("");
    const ariaHoliday = entries.length
      ? `, ${entries.map((entry) => holidayName(entry, language)).join(", ")}`
      : "";
    const todayText = isToday ? `, ${text.todayLabel}` : "";
    const adDate = formatGregorianDate(date, language);
    cells.push(
      `<div class="${classes.join(" ")}" role="gridcell" aria-label="${monthName} ${formatDigits(day, language)}${ariaHoliday}${todayText}">` +
        `<div class="english-date"><span>${adDate}</span>${showMonth ? `<span class="month-hint">${monthName}</span>` : ""}</div>` +
        `<div class="bs-date">${formatDigits(day, language)}</div>` +
        `<div class="tithi">${tithiAtSunrise(date, language)}</div>${labels}` +
        `</div>`,
    );
  }

  while (cells.length % 7 !== 0) {
    cells.push(
      '<div class="day empty" role="gridcell" aria-hidden="true"></div>',
    );
  }
  grid.innerHTML = cells.join("");
  renderHolidayList(holidayData, month, year, holidayDataAvailable);
  updateNavigation(year, month, years);
}

function renderHolidayList(holidayData, month, year, holidayDataAvailable) {
  const language = getLanguage();
  const text = LANGUAGES[language];
  const entries = holidayEntries(holidayData, month);
  const list = document.getElementById("holiday-list");
  list.innerHTML = entries.length
    ? entries
        .map((entry) => {
          const englishDate = englishDateFor(year, month, entry.day);
          const scope = holidayScope(entry.who, language);
          return (
            `<li><time datetime="${isoDate(englishDate)}">${formatDigits(entry.day, language)} ${LOCALIZED_MONTHS[month][language]}</time>` +
            `<span>${holidayName(entry, language)}${scope ? `<span class="limited-note"> — ${scope}</span>` : ""}</span></li>`
          );
        })
        .join("")
    : `<li>${holidayDataAvailable ? text.noHolidays : text.noHolidayData}</li>`;
}

export function renderHistory(history) {
  const language = getLanguage();
  const text = LANGUAGES[language];
  document.getElementById("history").hidden = !history;
  if (!history) return;

  const { month, day, entries, isToday } = history;
  document.getElementById("history-note").hidden = isToday;
  document.getElementById("history-list").innerHTML = entries
    .map((entry) => {
      const date = new Date(`${entry.date}T00:00:00Z`);
      const bsDate = `${formatDigits(day, language)} ${LOCALIZED_MONTHS[month][language]} ${formatDigits(entry.year, language)}`;
      const adDate = formatGregorianDate(date, language);
      const name = language === "ne" ? entry.nameNe : entry.name;
      return (
        `<li><div><time datetime="${entry.date}">${bsDate} · ${adDate}</time> ${name} ` +
        `<a href="${entry.url}" target="_blank" rel="noreferrer">${text.source}</a></div></li>`
      );
    })
    .join("");
}

function updateNavigation(year, month, years) {
  const yearNumbers = getYearNumbers(years);
  document.getElementById("previous").disabled =
    year === yearNumbers[0] && month === 0;
  document.getElementById("next").disabled =
    year === yearNumbers.at(-1) && month === 11;
}

export function populateSelectors(years) {
  const language = getLanguage();
  const yearSelect = document.getElementById("year-select");
  const monthSelect = document.getElementById("month-select");
  yearSelect.innerHTML = getYearNumbers(years)
    .map(
      (year) =>
        `<option value="${year}">${formatDigits(year, language)}</option>`,
    )
    .join("");
  monthSelect.innerHTML = LOCALIZED_MONTHS.map(
    (month, index) => `<option value="${index}">${month[language]}</option>`,
  ).join("");
}
