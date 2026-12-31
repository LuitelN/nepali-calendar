import { KATHMANDU, TITHIS } from "./config.js";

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

export function tithiAtSunrise(date) {
  const astronomy = globalThis.Astronomy;
  if (!astronomy) return "तिथि उपलब्ध छैन";

  const sunrise = sunriseAtKathmandu(date, astronomy);
  if (!sunrise) return "तिथि उपलब्ध छैन";

  const index = Math.floor(astronomy.MoonPhase(sunrise) / 12) % 30;
  if (index === 0) return "औंसी";
  if (index === 15) return "पूर्णिमा";
  return index < 15 ? `शुक्ल ${TITHIS[index]}` : `कृष्ण ${TITHIS[30 - index]}`;
}
