import { KATHMANDU, TITHIS } from "./config.js";

export function tithiAtSunrise(date) {
  const astronomy = globalThis.Astronomy;
  if (!astronomy) return "तिथि उपलब्ध छैन";

  const observer = new astronomy.Observer(KATHMANDU.latitude, KATHMANDU.longitude, 0);
  const midnightUtc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const sunrise = astronomy.SearchRiseSet(astronomy.Body.Sun, observer, +1, midnightUtc, 1, 0);
  if (!sunrise) return "तिथि उपलब्ध छैन";

  // The lunar phase is 0–360 degrees; each 12-degree segment is one tithi.
  const index = Math.floor(astronomy.MoonPhase(sunrise) / 12) % 30;
  if (index === 0) return "औंसी";
  if (index === 15) return "पूर्णिमा";
  return index < 15 ? `शुक्ल ${TITHIS[index]}` : `कृष्ण ${TITHIS[30 - index]}`;
}
