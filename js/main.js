import { setupAnalytics } from "./analytics.js";
import { bsDateFor, getYearNumbers, shiftMonth, todayInKathmandu } from "./calendar.js";
import { years } from "./data/years.js";
import { holidayDataByYear } from "./data/holidays/index.js";
import { findHistory } from "./history.js";
import { setupThemeToggle } from "./theme.js";
import { populateSelectors, renderHistory, renderMonth, renderWeekdays } from "./ui.js";

const state = { year: getYearNumbers(years).at(-1), month: 0 };

function renderCurrentMonth() {
  renderMonth({
    year: state.year,
    month: state.month,
    holidayData: holidayDataByYear[state.year] || {},
    today: todayInKathmandu(),
    years
  });
}

function selectToday() {
  const today = bsDateFor(todayInKathmandu(), years);
  if (today) {
    state.year = today.year;
    state.month = today.month;
  } else {
    state.year = getYearNumbers(years)[0];
    state.month = 0;
  }
  renderCurrentMonth();
}

function moveMonth(offset) {
  const next = shiftMonth(state.year, state.month, offset, years);
  if (!next) return;
  state.year = next.year;
  state.month = next.month;
  renderCurrentMonth();
}

async function showHistory() {
  const today = bsDateFor(todayInKathmandu(), years);
  if (!today) return;
  // Loaded separately so the event list does not delay the calendar.
  const { default: historyData } = await import("./data/history.js");
  renderHistory(findHistory(historyData, today));
}

setupThemeToggle();
populateSelectors(years);
renderWeekdays();
document.getElementById("previous").addEventListener("click", () => moveMonth(-1));
document.getElementById("next").addEventListener("click", () => moveMonth(1));
document.getElementById("go-today").addEventListener("click", selectToday);
document.getElementById("year-select").addEventListener("change", event => {
  state.year = Number(event.target.value);
  renderCurrentMonth();
});
document.getElementById("month-select").addEventListener("change", event => {
  state.month = Number(event.target.value);
  renderCurrentMonth();
});

selectToday();
showHistory();
setupAnalytics();
