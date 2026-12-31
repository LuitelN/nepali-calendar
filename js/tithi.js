import { KATHMANDU } from "./config.js";
import { LANGUAGES, LOCALIZED_TITHIS } from "./data/translations.js";
import { getLanguage } from "./language.js";

const NEPAL_OFFSET_MS = (5 * 60 + 45) * 60 * 1000;

export function startOfNepalDayUtc(date) {
  const utcMidnight = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
  return new Date(utcMidnight - NEPAL_OFFSET_MS);
}

export function sunriseAtKathmandu(date, astronomy = globalThis.Astronomy) {
  if (!astronomy) return null;

  const observer = new astronomy.Observer(
    KATHMANDU.latitude,
    KATHMANDU.longitude,
    0,
  );
  return astronomy.SearchRiseSet(
    astronomy.Body.Sun,
    observer,
    +1,
    startOfNepalDayUtc(date).getTime() / 86400000 + 2440587.5,
    1,
    0,
  );
}

export function tithiAtSunrise(date, language = getLanguage()) {
  const astronomy = globalThis.Astronomy;
  if (!astronomy) return LANGUAGES[language].unavailableTithi;

  const sunrise = sunriseAtKathmandu(date, astronomy);
  if (!sunrise) return LANGUAGES[language].unavailableTithi;

  const index = Math.floor(astronomy.MoonPhase(sunrise) / 12) % 30;
  if (index === 0) return LANGUAGES[language].newMoon;
  if (index === 15) return LANGUAGES[language].fullMoon;
  const names = LOCALIZED_TITHIS[language];
  return index < 15
    ? `${LANGUAGES[language].amanta} ${names[index]}`
    : `${LANGUAGES[language].krishna} ${names[30 - index]}`;
}
