import { setupAnalytics } from "./analytics.js";
import {
  bsDateFor,
  getYearNumbers,
  isoDate,
  shiftMonth,
  timeInKathmandu,
  todayInKathmandu,
} from "./calendar.js";
import { years } from "./data/years.js";
import { holidayDataByYear } from "./data/holidays/index.js";
import { findHistory } from "./history.js";
import { setupInstallReminder } from "./install-reminder.js";
import { setupThemeToggle } from "./theme.js";
import {
  applyStaticTranslations,
  populateSelectors,
  renderHistory,
  renderMonth,
  renderWeekdays,
} from "./ui.js";
import {
  formatClock,
  formatDigits,
  getLanguage,
  setupLanguageToggle,
} from "./language.js";
import { LANGUAGES } from "./data/translations.js";

const state = { year: getYearNumbers(years).at(-1), month: 0 };
let lastKathmanduDay = isoDate(todayInKathmandu());

function renderCurrentMonth() {
  renderWeekdays(state.year);
  renderMonth({
    year: state.year,
    month: state.month,
    holidayData: holidayDataByYear[state.year] || {},
    holidayDataAvailable: Boolean(holidayDataByYear[state.year]),
    today: todayInKathmandu(),
    years,
  });
}

function selectToday() {
  const today = bsDateFor(todayInKathmandu(), years);
  if (today) {
    state.year = today.year;
    state.month = today.month;
  } else {
    const lastYear = getYearNumbers(years).at(-1);
    state.year = lastYear;
    state.month = years[lastYear].days.length - 1;
  }
  applyCalendarStatus();
  renderCurrentMonth();
}

function moveMonth(offset) {
  const next = shiftMonth(state.year, state.month, offset, years);
  if (!next) return;
  state.year = next.year;
  state.month = next.month;
  renderCurrentMonth();
}

function refreshForNewDay() {
  const currentDay = isoDate(todayInKathmandu());
  if (currentDay === lastKathmanduDay) return;
  lastKathmanduDay = currentDay;
  renderCurrentMonth();
  showHistory();
}

function tick() {
  document.getElementById("clock").textContent = formatClock(
    timeInKathmandu(),
    getLanguage(),
  );
  refreshForNewDay();
  // Wait for the next whole second so the clock does not drift.
  setTimeout(tick, 1000 - (Date.now() % 1000));
}

async function showHistory() {
  const today = bsDateFor(todayInKathmandu(), years);
  if (!today) return;
  // Loaded separately so the event list does not delay the calendar.
  const { default: historyData } = await import("./data/history.js");
  renderHistory(findHistory(historyData, today));
}

function applyCalendarStatus() {
  const status = document.getElementById("calendar-status");
  if (!status) return;
  const today = todayInKathmandu();
  const todayBs = bsDateFor(today, years);
  if (!todayBs && today.getUTCFullYear() >= 2027) {
    status.textContent = LANGUAGES[getLanguage()].bs2084Unavailable;
    status.hidden = false;
  } else {
    status.hidden = true;
  }
}

setupThemeToggle();
setupLanguageToggle();
applyStaticTranslations();
setupInstallReminder();
populateSelectors(years);
renderWeekdays();

window.addEventListener("languagechange", () => {
  applyStaticTranslations();
  populateSelectors(years);
  document.getElementById("year-select").value = String(state.year);
  document.getElementById("month-select").value = String(state.month);
  renderWeekdays(state.year);
  applyCalendarStatus();
  renderCurrentMonth();
  showHistory();
});

document
  .getElementById("previous")
  .addEventListener("click", () => moveMonth(-1));
document.getElementById("next").addEventListener("click", () => moveMonth(1));
document.getElementById("go-today").addEventListener("click", selectToday);
document.getElementById("year-select").addEventListener("change", (event) => {
  state.year = Number(event.target.value);
  renderCurrentMonth();
});
document.getElementById("month-select").addEventListener("change", (event) => {
  state.month = Number(event.target.value);
  renderCurrentMonth();
});

selectToday();
showHistory();
tick();
applyCalendarStatus();

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refreshForNewDay();
});
window.addEventListener("pageshow", refreshForNewDay);

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch((error) => {
    console.error("Service worker registration failed:", error);
  });
}
setupAnalytics();
