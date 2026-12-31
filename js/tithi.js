import { KATHMANDU } from "./config.js";
import { LANGUAGES, LOCALIZED_TITHIS } from "./data/translations.js";
import { getLanguage } from "./language.js";

export function tithiAtSunrise(date, language = getLanguage()) {
  const astronomy = globalThis.Astronomy;
  if (!astronomy) return LANGUAGES[language].unavailableTithi;

  const observer = new astronomy.Observer(
    KATHMANDU.latitude,
    KATHMANDU.longitude,
    0,
  );
  const midnightUtc = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
  const sunrise = astronomy.SearchRiseSet(
    astronomy.Body.Sun,
    observer,
    +1,
    midnightUtc,
    1,
    0,
  );
  if (!sunrise) return LANGUAGES[language].unavailableTithi;

  // The lunar phase is 0–360 degrees; each 12-degree segment is one tithi.
  const index = Math.floor(astronomy.MoonPhase(sunrise) / 12) % 30;
  if (index === 0) return LANGUAGES[language].newMoon;
  if (index === 15) return LANGUAGES[language].fullMoon;
  const names = LOCALIZED_TITHIS[language];
  return index < 15
    ? `${LANGUAGES[language].amanta} ${names[index]}`
    : `${LANGUAGES[language].krishna} ${names[30 - index]}`;
}
